# San Coiffure — Bahçeşehir

Luxury editorial website + admin dashboard for **San Kuaför Bahçeşehir**. Built with Next.js 16 (App Router, React 19) and Supabase (Postgres, Auth, Storage).

**Static export**: `next build` produces plain HTML/CSS/JS in `out/` — no
Node.js server involved at all. That directory's *contents* (not the
folder itself) are what you upload to a plain host's `public_html`. There
is no build step on the server; you build locally (or in CI) and upload
the result. See "Deploying" below.

Every piece that used to run server-side (Server Actions, the `/admin`
auth guard, data fetching) now runs in the visitor's browser, calling
Supabase directly with the public anon key. Row Level Security in
`supabase/migrations/0001_init.sql` is what actually enforces who can read
or write what — that hasn't changed; only *where* the calls originate
from has (browser instead of a Next.js server). See "What changed" below
for the handful of things this trades away.

## Stack

- **Next.js 16** (App Router, static export — `output: 'export'` in `next.config.ts`)
- **Tailwind CSS v4** — design tokens in `src/app/globals.css`
- **Framer Motion** — the site's motion system (`src/lib/motion.ts`)
- **Supabase** — Postgres database, Auth (admin logins), Storage (staff photos, gallery) — called directly from the browser everywhere
- **TypeScript** throughout

## Project structure

```
src/app/(site)/          Public marketing site (home, /randevu, /galeri)
src/app/admin/login/     Admin sign-in
src/app/admin/(protected)/  Admin dashboard — client-side auth guard (src/lib/admin/use-admin.tsx)
src/components/          UI split by area: ui/, home/, booking/, admin/
src/lib/admin/           Client auth hook/guard, client-callable actions, action-result type
src/lib/supabase/        Typed browser client, client-side queries, types
supabase/migrations/     SQL — schema, RLS policies, RPCs, storage buckets
supabase/functions/      Optional Supabase Edge Function (hold-cleanup/reminder cron — see below)
supabase/seed.sql        Starter services + site settings (safe to re-run)
```

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run the files in `supabase/migrations/` **in order**
   (`0001_init.sql`, `0002_storage.sql`, `0003_booking_holds.sql`), then run
   `supabase/seed.sql`.
3. In **Project Settings → API**, copy the Project URL, `anon` public key,
   and `service_role` secret key.
4. Copy `.env.example` to `.env.local` and fill in the three Supabase
   values (the `service_role` key is server-only — never expose it to the
   browser, never commit it).

The public site, `/randevu` booking flow, and the entire `/admin` dashboard
all work with just the anon key (public RLS policies for the marketing
site + booking RPCs; `admin_users`-role-checked RLS for the dashboard).
The `.env.example` `SUPABASE_SERVICE_ROLE_KEY` line is only used by the
optional Edge Function described under "Reminder / hold-cleanup" below —
**never** put it in `.env.local` / the site's own environment variables,
since this is a static site with no server to keep it secret on.

### Create the first Owner account

The schema has no public sign-up — an Owner has to be created once,
directly in Supabase:

1. **Authentication → Users → Add user** — create the owner's email/password
   (check "Auto Confirm User").
2. **SQL Editor**, run (replace the UUID with the user's `id` from step 1):
   ```sql
   insert into admin_users (auth_user_id, role) values ('<uuid>', 'owner');
   ```
3. Sign in at `/admin/login`.

Every other Admin/Staff account is created the same manual way (steps 1–2
above, with `role` = `'admin'` or `'staff'` — a `staff` row also needs
`staff_id` set to that person's row in `staff_members`). The dashboard's
**Ekip → Hesap Aç** button used to do this for staff logins automatically;
it can't in the static build, because creating a Supabase Auth user needs
the service-role key, which can never be shipped to a browser. See "What
changed" below.

## 2. Local development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. Without Supabase configured, the marketing
site still renders (with its designed empty states) and `/admin/login`
shows a setup notice instead of crashing.

## 3. Deploying (static export → any plain host, e.g. Hostinger public_html)

There is **no server-side build step on the host at all** — you build the
static site locally (or in CI) and upload the *result*.

1. Copy `.env.example` to `.env.local`, fill in `NEXT_PUBLIC_SUPABASE_URL`
   and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (these two get baked into the built
   JS — that's expected and safe, they're meant to be public). Leave
   `SUPABASE_SERVICE_ROLE_KEY` **unset** — see the warning in §1.
2. Build:
   ```bash
   npm install
   npm run build
   ```
   This produces a static site in `out/`.
3. Upload the **contents** of `out/` (not the `out` folder itself) into
   your host's web root — on Hostinger shared/business hosting, that's
   `public_html`, via File Manager or FTP/SFTP. `out/.htaccess` (Apache
   rewrite rules so clean URLs like `/admin` resolve to `admin.html`) goes
   up with everything else — don't skip it, extensionless routes 404
   without it on Apache.
4. Point the domain's DNS at that hosting target (already the case if
   Hostinger is both the domain registrar and the host).

To publish a content or code change: edit, `npm run build` again, re-upload
`out/`'s contents (overwrite). There's no "redeploy" button — a stale
`out/` on the server is just whatever was last uploaded.

If your Hostinger plan happens to also offer a **Node.js Application**
feature (hPanel → Advanced → Node.js) and a full Next.js server is ever
wanted back instead of this static build, that's a real alternative
architecture, not a config flag on this one — it would mean reverting
`output: 'export'` in `next.config.ts` and moving the client-side
actions/auth-guard/data-fetching in `src/lib/admin/`, `src/lib/booking/`,
and the page components back to Server Actions/Server Components. Not
attempted here since a plain static host was the explicit target.

### Reminder / hold-cleanup job (optional)

`/randevu` reserves a slot the instant a visitor picks it (a "hold" —
`hold_expires_at` a few minutes out) so nobody else can grab it while the
visitor fills in their details; confirming re-validates and clears it.
Two follow-up jobs used to run on a schedule via a Next.js API route; a
static site has no server to host that route on any more, so they moved to
a **Supabase Edge Function** instead — `supabase/functions/cron-reminders/`
(same logic, ported to Deno):

1. Release holds nobody confirmed in time, so their slots free up again.
2. Send each upcoming appointment its one pre-visit reminder — never twice.

This step is optional, not required to launch: even without it, expired
holds already stop blocking availability on their own (the booking RPCs
ignore any hold once `hold_expires_at` has passed) — skipping it just
means stale hold rows accumulate in the `appointments` table instead of
being cleaned up, and reminders (a bookkeeping flag only right now — see
"What changed" below, no real WhatsApp send exists yet either way) don't
get marked sent. To wire it up:

```bash
supabase functions deploy cron-reminders   # needs the Supabase CLI, logged in and linked
supabase secrets set CRON_SECRET=<any long random string>
```

Then point any scheduler — Supabase's own Cron (Dashboard → Edge Functions
→ cron-reminders → add a schedule) or an external one — at
`https://<project-ref>.functions.supabase.co/cron-reminders?secret=<CRON_SECRET>`
every 5–10 minutes.

## What changed moving to a static export

A handful of things that needed a server no longer have one to run on.
Everything else — the whole public site, the full booking flow, and the
entire admin dashboard's day-to-day use — works exactly as before, just
called straight from the browser instead of through Next.js Server Actions
(same RLS-enforced Supabase access either way). What's different:

- **Creating a staff login** (Ekip → Hesap Aç in the dashboard) needs
  `auth.admin.createUser`, a service-role-only API that can never run in a
  browser. Do it manually instead — see "Create the first Owner account"
  above (same steps, any role).
- **Deleting a staff photo or gallery image** removes the database row
  (so it disappears from the site immediately) but no longer also purges
  the file from Supabase Storage — that cleanup used the service-role
  client too. Harmless — the orphaned file just sits in the bucket,
  unlinked — but worth an occasional manual clear-out from the Supabase
  Dashboard → Storage if it matters.
- **The reminder/hold-cleanup job** moved from a Next.js API route to an
  optional Supabase Edge Function — see above.
- **Content fetched from Supabase (services, staff, gallery, working
  hours, etc.) is fetched live in each visitor's browser**, not baked into
  the HTML at build time — so admin edits show up on the next page load
  everywhere, with no rebuild/re-upload needed. (Only actual code changes
  need a rebuild.)
- A couple of pages (`/randevu`, `/galeri`) had to move their `<title>`/
  meta description into a small sibling `layout.tsx` (still baked in at
  build time) since the page itself became a Client Component; per-page
  `<title>`s on the admin dashboard's pages were dropped (they all just
  show the site's default title) — cosmetic only, not indexed pages.

## 4. What's real vs. placeholder right now

- **Real business data** (name, address, phone, Google rating/review,
  category) comes from the salon's Google Business listing — see
  `src/lib/site-config.ts`, which flags the couple of fields (exact weekly
  hours, Instagram handle) that weren't in the source data with `TODO(owner)`
  comments. Edit them there, or once live, through **Site Ayarları** /
  **Çalışma Saatleri** in the dashboard.
- **Hero and supporting photography** were generated with Higgsfield to a
  single consistent art direction (black-and-white editorial, no text/logos
  baked in) and live in `public/images/`. The homepage's "Seçilmiş
  Çalışmalar" strip is intentionally **not** admin-editable per spec — it's
  a code-level array in `src/components/home/selected-work.tsx` — replace
  its placeholder numbered plates with real campaign photography from the
  same visual universe when available.
- **Team and Gallery** are empty until the Owner/Admin adds real staff and
  photos through the dashboard — no fabricated staff or portfolio images
  were invented for a real business.
- **WhatsApp notifications**: the settings screen and its toggles are fully
  wired to the database; the actual provider call (Meta Cloud API/Twilio)
  was never implemented pending real credentials, and isn't reachable at
  all from this static build even once configured — see
  `src/lib/admin/actions/settings.ts`'s `sendTestWhatsAppMessage` and
  the "What changed" note above (provider credentials need a server to
  stay secret on; a Supabase Edge Function is the natural place for this
  too, following the same pattern as `cron-reminders`).
- **Booking hold mechanism** (`supabase/migrations/0003_booking_holds.sql`,
  `src/lib/booking/actions.ts`) is fully real: a slot is reserved the
  moment it's picked (via a SECURITY DEFINER RPC, safe to call with the
  anon key), re-validated independently at confirm time, and released
  automatically if the visitor never finishes — see "Reminder /
  hold-cleanup job" above for the (optional) scheduled cleanup half.

## 5. Roles

| Role  | Can do |
|-------|--------|
| Owner | Everything, incl. permanent deletes and the revenue report |
| Admin | All day-to-day operations; no permanent deletes, no revenue report |
| Staff | Only their own appointments/schedule — enforced by Postgres RLS, not just the UI |

Full functional spec this dashboard implements: see the original
`adminpanelspec.md` supplied with the project brief.
