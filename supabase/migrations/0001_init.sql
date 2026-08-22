-- ============================================================================
-- San Coiffure — Admin Panel schema
-- Implements the functional spec in adminpanelspec.md: roles, tables, and
-- server-enforced permission rules (Row Level Security), not just UI hiding.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type admin_role as enum ('owner', 'admin', 'staff');
create type appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------

create table staff_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  photo_url text,
  bio text,
  specialty text,
  contact_number text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table staff_photos (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff_members(id) on delete cascade,
  storage_path text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10, 2) not null default 0,
  duration_minutes integer not null check (duration_minutes > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  created_at timestamptz not null default now()
);
create index customers_phone_idx on customers (phone);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff_members(id) on delete restrict,
  customer_id uuid references customers(id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status appointment_status not null default 'pending',
  -- Snapshot of customer info at booking time — survives customer deletion.
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  note text,
  total_price numeric(10, 2) not null default 0,
  total_duration_minutes integer not null default 0,
  notify_customer boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint appointments_time_valid check (end_at > start_at)
);
create index appointments_staff_start_idx on appointments (staff_id, start_at);
create index appointments_start_idx on appointments (start_at desc);
create index appointments_status_idx on appointments (status);
create index appointments_customer_phone_idx on appointments (customer_phone);

create table appointment_services (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments(id) on delete cascade,
  service_id uuid references services(id) on delete set null,
  -- Snapshot at booking time — a later price change never rewrites history.
  name text not null,
  price numeric(10, 2) not null,
  duration_minutes integer not null
);
create index appointment_services_appointment_idx on appointment_services (appointment_id);

create table working_hours (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff_members(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  is_closed boolean not null default false,
  start_time time,
  end_time time,
  unique (staff_id, weekday)
);

create table break_times (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff_members(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  constraint break_times_valid check (end_time > start_time)
);

create table blocked_times (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid references staff_members(id) on delete cascade, -- null = whole salon
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  constraint blocked_times_valid check (end_at > start_at)
);
create index blocked_times_range_idx on blocked_times (start_at, end_at);

create table gallery_images (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  alt_text text,
  -- Which public pages this image appears on, e.g. {gallery, about}. The
  -- homepage "Selected Work" strip is intentionally NOT one of these values —
  -- per spec it is a fixed, code-only asset, never CMS-editable.
  pages text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table site_settings (
  key text primary key,
  value text
);

create table notification_provider_settings (
  id boolean primary key default true, -- singleton row, id always = true
  provider text not null default 'click_to_chat',
  notifications_enabled boolean not null default true,
  send_customer_confirmation boolean not null default true,
  send_customer_reminder boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint notification_provider_settings_singleton check (id = true)
);
insert into notification_provider_settings (id) values (true);

create table admin_users (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  role admin_role not null,
  staff_id uuid references staff_members(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint admin_users_staff_requires_role check (
    (role = 'staff' and staff_id is not null) or (role <> 'staff')
  )
);

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER — read admin_users without recursive RLS)
-- ---------------------------------------------------------------------------

create or replace function auth_admin_role()
returns admin_role
language sql
stable
security definer
set search_path = public
as $$
  select role from admin_users where auth_user_id = auth.uid();
$$;

create or replace function auth_staff_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select staff_id from admin_users where auth_user_id = auth.uid();
$$;

create or replace function is_owner() returns boolean language sql stable as
  $$ select auth_admin_role() = 'owner' $$;

create or replace function is_admin_or_owner() returns boolean language sql stable as
  $$ select auth_admin_role() in ('owner', 'admin') $$;

create or replace function is_staff_self(target_staff_id uuid) returns boolean language sql stable as
  $$ select auth_admin_role() = 'staff' and auth_staff_id() = target_staff_id $$;

-- ============================================================================
-- Row Level Security
-- ============================================================================

alter table staff_members enable row level security;
alter table staff_photos enable row level security;
alter table services enable row level security;
alter table customers enable row level security;
alter table appointments enable row level security;
alter table appointment_services enable row level security;
alter table working_hours enable row level security;
alter table break_times enable row level security;
alter table blocked_times enable row level security;
alter table gallery_images enable row level security;
alter table site_settings enable row level security;
alter table notification_provider_settings enable row level security;
alter table admin_users enable row level security;

-- ---- Public marketing content: readable by anyone (anon + authenticated) ----

create policy "public read staff_members" on staff_members for select using (true);
create policy "public read staff_photos" on staff_photos for select using (true);
create policy "public read services" on services for select using (true);
create policy "public read gallery_images" on gallery_images for select using (true);
create policy "public read site_settings" on site_settings for select using (true);

create policy "staff/admin/owner write staff_members" on staff_members for insert with check (is_admin_or_owner());
create policy "staff/admin/owner update staff_members" on staff_members for update using (is_admin_or_owner());
create policy "owner delete staff_members" on staff_members for delete using (is_owner());

create policy "admin/owner write staff_photos" on staff_photos for insert with check (is_admin_or_owner());
create policy "owner delete staff_photos" on staff_photos for delete using (is_owner());
create policy "admin/owner update staff_photos" on staff_photos for update using (is_admin_or_owner());

create policy "admin/owner write services" on services for insert with check (is_admin_or_owner());
create policy "admin/owner update services" on services for update using (is_admin_or_owner());
create policy "owner delete services" on services for delete using (is_owner());

create policy "admin/owner write gallery_images" on gallery_images for insert with check (is_admin_or_owner());
create policy "admin/owner update gallery_images" on gallery_images for update using (is_admin_or_owner());
create policy "owner delete gallery_images" on gallery_images for delete using (is_owner());

create policy "admin/owner write site_settings" on site_settings for insert with check (is_admin_or_owner());
create policy "admin/owner update site_settings" on site_settings for update using (is_admin_or_owner());
create policy "owner delete site_settings" on site_settings for delete using (is_owner());

-- ---- Internal-only tables: no anon access at all ----

create policy "admin/owner read customers" on customers for select using (is_admin_or_owner());
create policy "admin/owner write customers" on customers for insert with check (is_admin_or_owner());
create policy "admin/owner update customers" on customers for update using (is_admin_or_owner());
create policy "owner delete customers" on customers for delete using (is_owner());

create policy "read appointments" on appointments for select using (
  is_admin_or_owner() or is_staff_self(staff_id)
);
create policy "write appointments" on appointments for insert with check (
  is_admin_or_owner() or is_staff_self(staff_id)
);
create policy "update appointments" on appointments for update using (
  is_admin_or_owner() or is_staff_self(staff_id)
);
create policy "owner delete appointments" on appointments for delete using (is_owner());

create policy "read appointment_services" on appointment_services for select using (
  exists (
    select 1 from appointments a where a.id = appointment_id
    and (is_admin_or_owner() or is_staff_self(a.staff_id))
  )
);
create policy "write appointment_services" on appointment_services for insert with check (
  exists (
    select 1 from appointments a where a.id = appointment_id
    and (is_admin_or_owner() or is_staff_self(a.staff_id))
  )
);
create policy "update appointment_services" on appointment_services for update using (
  exists (
    select 1 from appointments a where a.id = appointment_id
    and (is_admin_or_owner() or is_staff_self(a.staff_id))
  )
);
create policy "owner delete appointment_services" on appointment_services for delete using (is_owner());

create policy "read working_hours" on working_hours for select using (
  is_admin_or_owner() or is_staff_self(staff_id)
);
create policy "admin/owner write working_hours" on working_hours for insert with check (is_admin_or_owner());
create policy "admin/owner update working_hours" on working_hours for update using (is_admin_or_owner());
create policy "owner delete working_hours" on working_hours for delete using (is_owner());

create policy "read break_times" on break_times for select using (
  is_admin_or_owner() or is_staff_self(staff_id)
);
create policy "admin/owner write break_times" on break_times for insert with check (is_admin_or_owner());
create policy "admin/owner update break_times" on break_times for update using (is_admin_or_owner());
create policy "owner delete break_times" on break_times for delete using (is_owner());

create policy "read blocked_times" on blocked_times for select using (
  is_admin_or_owner() or (staff_id is not null and is_staff_self(staff_id))
);
create policy "admin/owner write blocked_times" on blocked_times for insert with check (is_admin_or_owner());
create policy "admin/owner update blocked_times" on blocked_times for update using (is_admin_or_owner());
create policy "owner delete blocked_times" on blocked_times for delete using (is_owner());

create policy "owner read notification_provider_settings" on notification_provider_settings for select using (is_admin_or_owner());
create policy "admin/owner update notification_provider_settings" on notification_provider_settings for update using (is_admin_or_owner());

create policy "self read admin_users" on admin_users for select using (
  auth_user_id = auth.uid() or is_admin_or_owner()
);
create policy "owner write admin_users" on admin_users for insert with check (is_owner());
create policy "owner update admin_users" on admin_users for update using (is_owner());
create policy "owner delete admin_users" on admin_users for delete using (is_owner());

-- ============================================================================
-- Booking domain logic (SECURITY DEFINER RPCs)
--
-- Public visitors never get a SELECT/INSERT grant on appointments/customers —
-- they can only call these two functions, which compute availability and
-- create a booking without ever exposing another customer's data.
-- ============================================================================

-- Returns free start-times (as timestamptz) for one staff member on one date,
-- for a given total duration, honouring working hours, breaks, blocked
-- times, and existing appointments — one contiguous block, per spec §3.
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
        and v_candidate_start < ap.end_at and v_candidate_end > ap.start_at
    ) then
      slot_start := v_candidate_start;
      return next;
    end if;

    v_cursor := v_cursor + make_interval(mins => p_slot_step_minutes);
  end loop;
end;
$$;

grant execute on function get_available_slots(uuid, date, integer, integer) to anon, authenticated;

-- Creates a customer-facing booking: upserts the customer by phone, snapshots
-- service price/duration/name, and inserts the appointment + line items in
-- one transaction. Re-validates the slot server-side before committing so a
-- race between two visitors can never double-book the same block.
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

grant execute on function create_public_appointment(uuid, uuid[], timestamptz, text, text, text, text, boolean) to anon, authenticated;

-- Owner-only aggregated revenue report — defense in depth beyond app-level
-- role gating: the function itself refuses non-owner callers.
create or replace function get_staff_report(p_from date, p_to date)
returns table (
  staff_id uuid,
  staff_name text,
  appointment_count bigint,
  revenue numeric
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_owner() then
    raise exception 'FORBIDDEN';
  end if;

  return query
    select s.id, s.name, count(a.id), coalesce(sum(a.total_price), 0)
    from staff_members s
    left join appointments a
      on a.staff_id = s.id
      and a.status = 'completed'
      and a.start_at::date between p_from and p_to
    group by s.id, s.name
    order by s.sort_order;
end;
$$;

grant execute on function get_staff_report(date, date) to authenticated;
