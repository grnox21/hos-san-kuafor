# San Coiffure — Bahçeşehir

Luxury editorial website + admin dashboard for **San Kuaför Bahçeşehir**. Built with Next.js 16 (App Router, React 19) and Supabase (Postgres, Auth, Storage).

## Stack

- **Next.js 16** (App Router, Server Components by default, Turbopack)
- **Tailwind CSS v4** — design tokens in `src/app/globals.css`
- **Framer Motion** — the site's motion system (`src/lib/motion.ts`)
- **Supabase** — Postgres database, Auth (admin logins), Storage (staff photos, gallery)
- **TypeScript** throughout

## Project structure

```
src/app/(site)/          Public marketing site (home, /randevu, /galeri)
src/app/admin/login/     Admin sign-in (outside the auth guard)
src/app/admin/(protected)/  Admin dashboard — every route requires a session
src/components/          UI split by area: ui/, home/, booking/, admin/
src/lib/admin/           Admin auth guard, server actions, action-result type
src/lib/supabase/        Typed clients (browser/server/admin), queries, types
supabase/migrations/     SQL — schema, RLS policies, RPCs, storage buckets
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

The public site and `/randevu` booking flow work as soon as the anon key is
set (they read services/staff/gallery with public RLS policies and book
through two SECURITY DEFINER RPCs). The `/admin` dashboard additionally
needs the service-role key for creating staff logins and cleaning up
Storage on delete.

### Create the first Owner account

The schema has no public sign-up — an Owner has to be created once,
directly in Supabase:

1. **Authentication → Users → Add user** — create the owner's email/password
   (check "Auto Confirm User").
2. **SQL Editor**, run (replace the UUID with the user's `id` from step 1):
   ```sql
   insert into admin_users (auth_user_id, role) values ('<uuid>', 'owner');
   ```
3. Sign in at `/admin/login`. From there, the Owner can add Admin and Staff
   accounts through **Ekip → Hesap Aç** (staff logins) — Admin-role accounts
   still need the same manual `admin_users` insert today; wiring an
   in-dashboard "invite Admin" flow is a reasonable next step.

## 2. Local development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. Without Supabase configured, the marketing
site still renders (with its designed empty states) and `/admin/login`
shows a setup notice instead of crashing.

## 3. Deploying to Hostinger

This app needs a Node.js server (Server Components, Server Actions, the
`/admin` auth middleware) — it is **not** a static site. Hostinger supports
this via:

- **Hostinger Cloud hosting** (Startup/Professional/Enterprise) with the
  Node.js Application feature in hPanel. That feature runs `node
  <startup file>` directly rather than `next start`, so this repo ships
  `server.js` at the root for exactly that — set it as the startup file.
  Steps:
  1. **hPanel → Websites → your site → Advanced → Node.js → Create
     Application.**
  2. Node.js version: 20 or 22. Application mode: **Production**.
  3. Application root: the folder this repo is deployed into (get the code
     there via hPanel's Git integration, or `git clone` over SSH — Cloud
     plans include SSH access).
  4. Application startup file: `server.js`.
  5. Add every variable from `.env.local` in that screen's **Environment
     variables** section.
  6. Hostinger auto-runs `npm install`; you still need `npm run build` once
     after every deploy (before the app is (re)started) — run it over SSH,
     or in the "Run NPM script" control if your hPanel version has one.
  7. Save/Restart the application, then point the domain (or a subdomain)
     at it from the same Node.js screen.
- **A Hostinger VPS**: `npm ci && npm run build`, then run `npm run start`
  (or `node server.js`) behind a process manager (pm2/systemd) and a
  reverse proxy (nginx) for TLS — the standard Next.js production
  deployment, full SSH control.

Point the domain's DNS at the hosting target and set `NEXT_PUBLIC_*` /
`SUPABASE_*` env vars on the server exactly as in `.env.local`.

### Reminder / hold-cleanup cron

`/randevu` reserves a slot the instant a visitor picks it (a "hold" —
`hold_expires_at` a few minutes out) so nobody else can grab it while the
visitor fills in their details; confirming re-validates and clears it.
Two follow-up jobs need to run on a schedule and aren't covered by the app
server itself:

1. Release holds nobody confirmed in time, so their slots free up again.
2. Send each upcoming appointment its one pre-visit reminder — never twice.

Both are handled by `GET /api/cron/reminders`. Set `CRON_SECRET` in your env
(any long random string), then point a scheduler at
`https://your-domain/api/cron/reminders?secret=<CRON_SECRET>` every 5–10
minutes — Hostinger's **Cron Jobs** panel (`curl` the URL) or a Supabase
Scheduled Function both work. Without this configured, expired holds still
stop blocking availability (RPCs ignore them once `hold_expires_at` has
passed) but stale hold rows won't be cleaned up and reminders won't be sent.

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
  is stubbed pending real credentials — see
  `src/lib/admin/actions/settings.ts` and
  `src/lib/notifications/notify.ts` (the single call-out point both the
  booking-confirm flow and the reminder cron use).
- **Booking hold mechanism** (`supabase/migrations/0003_booking_holds.sql`,
  `src/lib/booking/actions.ts`, `/api/cron/reminders`) is fully real: a
  slot is reserved server-side the moment it's picked, re-validated
  independently at confirm time, and released automatically if the visitor
  never finishes — see "Reminder / hold-cleanup cron" above.

## 5. Roles

| Role  | Can do |
|-------|--------|
| Owner | Everything, incl. permanent deletes and the revenue report |
| Admin | All day-to-day operations; no permanent deletes, no revenue report |
| Staff | Only their own appointments/schedule — enforced by Postgres RLS, not just the UI |

Full functional spec this dashboard implements: see the original
`adminpanelspec.md` supplied with the project brief.
