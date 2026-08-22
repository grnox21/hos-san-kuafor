-- ============================================================================
-- Booking hold mechanism (bookingsystemspec.md §4)
--
-- A "hold" is an ordinary appointments row created the instant a visitor
-- picks a time slot — before their contact info is known — with
-- hold_expires_at set a few minutes out. While hold_expires_at is in the
-- future, the slot counts as busy everywhere availability is computed. If
-- the visitor never confirms, the hold is simply a row nobody finished;
-- once hold_expires_at passes, availability treats it as free again and a
-- cleanup pass removes it. Confirming clears hold_expires_at, which is what
-- makes the appointment "real" — a plain pending/confirmed/completed row
-- exactly like one an admin created directly, with the same statuses and
-- the same server-side re-validation at confirm time (§4, last bullet).
-- ============================================================================

alter table appointments
  add column hold_expires_at timestamptz,
  add column reminder_sent_at timestamptz;

-- Customer info is only known once a hold is confirmed — no longer NOT NULL.
alter table appointments
  alter column customer_name drop not null,
  alter column customer_phone drop not null;

create index appointments_hold_expires_idx on appointments (hold_expires_at) where hold_expires_at is not null;
create index appointments_reminder_idx on appointments (start_at) where reminder_sent_at is null and hold_expires_at is null;

-- ---------------------------------------------------------------------------
-- Availability now needs to also exclude *expired, unconfirmed* holds. Redefine
-- both booking RPCs from 0001_init.sql with that extra condition.
-- ---------------------------------------------------------------------------

create or replace function get_available_slots(
  p_staff_id uuid,
  p_date date,
  p_duration_minutes integer,
  p_slot_step_minutes integer default 15
)
returns table (slot_start timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_weekday smallint := extract(dow from p_date);
  v_wh working_hours%rowtype;
  v_cursor time;
  v_day_end time;
  v_candidate_start timestamptz;
  v_candidate_end timestamptz;
begin
  select * into v_wh from working_hours where staff_id = p_staff_id and weekday = v_weekday;

  if v_wh is null or v_wh.is_closed or v_wh.start_time is null or v_wh.end_time is null then
    return;
  end if;

  v_cursor := v_wh.start_time;
  v_day_end := v_wh.end_time;

  while v_cursor + make_interval(mins => p_duration_minutes) <= v_day_end loop
    v_candidate_start := (p_date::timestamp + v_cursor) at time zone 'Europe/Istanbul';
    v_candidate_end := v_candidate_start + make_interval(mins => p_duration_minutes);

    if not exists (
      select 1 from break_times bt
      where bt.staff_id = p_staff_id and bt.weekday = v_weekday
        and v_cursor < bt.end_time and (v_cursor + make_interval(mins => p_duration_minutes))::time > bt.start_time
    ) and not exists (
      select 1 from blocked_times bl
      where (bl.staff_id = p_staff_id or bl.staff_id is null)
        and v_candidate_start < bl.end_at and v_candidate_end > bl.start_at
    ) and not exists (
      select 1 from appointments ap
      where ap.staff_id = p_staff_id
        and ap.status not in ('cancelled', 'no_show')
        and (ap.hold_expires_at is null or ap.hold_expires_at > now())
        and v_candidate_start < ap.end_at and v_candidate_end > ap.start_at
    ) then
      slot_start := v_candidate_start;
      return next;
    end if;

    v_cursor := v_cursor + make_interval(mins => p_slot_step_minutes);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Create a hold: reserves the slot, no customer info required yet.
-- ---------------------------------------------------------------------------

create or replace function create_appointment_hold(
  p_staff_id uuid,
  p_service_ids uuid[],
  p_start_at timestamptz
)
returns table (appointment_id uuid, hold_expires_at timestamptz, total_price numeric, total_duration_minutes integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appointment_id uuid;
  v_total_price numeric(10,2) := 0;
  v_total_duration integer := 0;
  v_end_at timestamptz;
  v_hold_expires timestamptz := now() + interval '5 minutes';
  v_svc services%rowtype;
begin
  if p_service_ids is null or array_length(p_service_ids, 1) is null then
    raise exception 'SERVICE_REQUIRED';
  end if;

  for v_svc in select * from services where id = any(p_service_ids) and is_active loop
    v_total_price := v_total_price + v_svc.price;
    v_total_duration := v_total_duration + v_svc.duration_minutes;
  end loop;

  if v_total_duration <= 0 then
    raise exception 'INVALID_SERVICES';
  end if;

  v_end_at := p_start_at + make_interval(mins => v_total_duration);

  if exists (
    select 1 from appointments ap
    where ap.staff_id = p_staff_id
      and ap.status not in ('cancelled', 'no_show')
      and (ap.hold_expires_at is null or ap.hold_expires_at > now())
      and p_start_at < ap.end_at and v_end_at > ap.start_at
  ) or exists (
    select 1 from blocked_times bl
    where (bl.staff_id = p_staff_id or bl.staff_id is null)
      and p_start_at < bl.end_at and v_end_at > bl.start_at
  ) then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  insert into appointments (
    staff_id, start_at, end_at, status, total_price, total_duration_minutes, hold_expires_at
  ) values (
    p_staff_id, p_start_at, v_end_at, 'pending', v_total_price, v_total_duration, v_hold_expires
  ) returning id into v_appointment_id;

  insert into appointment_services (appointment_id, service_id, name, price, duration_minutes)
  select v_appointment_id, id, name, price, duration_minutes from services where id = any(p_service_ids);

  return query select v_appointment_id, v_hold_expires, v_total_price, v_total_duration;
end;
$$;

grant execute on function create_appointment_hold(uuid, uuid[], timestamptz) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Confirm a hold: fills in customer info, re-validates availability from
-- scratch (a second, independent check — not just trusting the hold still
-- being there), then clears hold_expires_at to make it a real booking.
-- ---------------------------------------------------------------------------

create or replace function confirm_appointment_hold(
  p_appointment_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_note text,
  p_notify_customer boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt appointments%rowtype;
  v_customer_id uuid;
begin
  select * into v_appt from appointments where id = p_appointment_id for update;

  if v_appt is null then
    raise exception 'HOLD_NOT_FOUND';
  end if;

  if v_appt.hold_expires_at is null then
    raise exception 'ALREADY_CONFIRMED';
  end if;

  if v_appt.hold_expires_at < now() then
    delete from appointments where id = p_appointment_id;
    raise exception 'HOLD_EXPIRED';
  end if;

  -- Independent re-check at confirm time (spec §4): a conflicting row could
  -- only appear here from an admin/staff booking made during the hold window.
  if exists (
    select 1 from appointments ap
    where ap.id <> p_appointment_id
      and ap.staff_id = v_appt.staff_id
      and ap.status not in ('cancelled', 'no_show')
      and (ap.hold_expires_at is null or ap.hold_expires_at > now())
      and v_appt.start_at < ap.end_at and v_appt.end_at > ap.start_at
  ) or exists (
    select 1 from blocked_times bl
    where (bl.staff_id = v_appt.staff_id or bl.staff_id is null)
      and v_appt.start_at < bl.end_at and v_appt.end_at > bl.start_at
  ) then
    delete from appointments where id = p_appointment_id;
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  select id into v_customer_id from customers where phone = p_customer_phone limit 1;
  if v_customer_id is null then
    insert into customers (full_name, phone, email)
    values (p_customer_name, p_customer_phone, p_customer_email)
    returning id into v_customer_id;
  end if;

  update appointments set
    customer_id = v_customer_id,
    customer_name = p_customer_name,
    customer_phone = p_customer_phone,
    customer_email = p_customer_email,
    note = p_note,
    notify_customer = p_notify_customer,
    hold_expires_at = null
  where id = p_appointment_id;

  return p_appointment_id;
end;
$$;

grant execute on function confirm_appointment_hold(uuid, text, text, text, text, boolean) to anon, authenticated;

-- Lets a visitor free their own hold early (picked a different slot, or left
-- the booking flow) instead of waiting out the full expiry window.
create or replace function release_appointment_hold(p_appointment_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from appointments
  where id = p_appointment_id and hold_expires_at is not null;
$$;

grant execute on function release_appointment_hold(uuid) to anon, authenticated;

-- Garbage-collects holds nobody confirmed in time. Called by the reminder/
-- cleanup cron route (service-role — see src/app/api/cron/reminders).
create or replace function release_expired_holds()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  delete from appointments where hold_expires_at is not null and hold_expires_at < now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_public_appointment (0001_init.sql) stays as-is for the admin/staff
-- "book instantly, no hold" path (src/lib/admin/actions/appointments.ts) —
-- trusted operators don't need the multi-minute hold UX. It already excludes
-- cancelled/no_show rows; add the same "ignore expired holds" nuance so it
-- stays consistent with the public flow.
-- ---------------------------------------------------------------------------

create or replace function create_public_appointment(
  p_staff_id uuid,
  p_service_ids uuid[],
  p_start_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_note text,
  p_notify_customer boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_appointment_id uuid;
  v_total_price numeric(10,2) := 0;
  v_total_duration integer := 0;
  v_end_at timestamptz;
  v_svc services%rowtype;
begin
  if p_service_ids is null or array_length(p_service_ids, 1) is null then
    raise exception 'SERVICE_REQUIRED';
  end if;

  for v_svc in select * from services where id = any(p_service_ids) and is_active loop
    v_total_price := v_total_price + v_svc.price;
    v_total_duration := v_total_duration + v_svc.duration_minutes;
  end loop;

  if v_total_duration <= 0 then
    raise exception 'INVALID_SERVICES';
  end if;

  v_end_at := p_start_at + make_interval(mins => v_total_duration);

  if exists (
    select 1 from appointments ap
    where ap.staff_id = p_staff_id and ap.status not in ('cancelled', 'no_show')
      and (ap.hold_expires_at is null or ap.hold_expires_at > now())
      and p_start_at < ap.end_at and v_end_at > ap.start_at
  ) or exists (
    select 1 from blocked_times bl
    where (bl.staff_id = p_staff_id or bl.staff_id is null)
      and p_start_at < bl.end_at and v_end_at > bl.start_at
  ) then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  select id into v_customer_id from customers where phone = p_customer_phone limit 1;
  if v_customer_id is null then
    insert into customers (full_name, phone, email)
    values (p_customer_name, p_customer_phone, p_customer_email)
    returning id into v_customer_id;
  end if;

  insert into appointments (
    staff_id, customer_id, start_at, end_at, status,
    customer_name, customer_phone, customer_email, note,
    total_price, total_duration_minutes, notify_customer
  ) values (
    p_staff_id, v_customer_id, p_start_at, v_end_at, 'pending',
    p_customer_name, p_customer_phone, p_customer_email, p_note,
    v_total_price, v_total_duration, p_notify_customer
  ) returning id into v_appointment_id;

  insert into appointment_services (appointment_id, service_id, name, price, duration_minutes)
  select v_appointment_id, id, name, price, duration_minutes from services where id = any(p_service_ids);

  return v_appointment_id;
end;
$$;
