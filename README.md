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
   (`0001_init.sql`, then `0002_storage.sql`), then run `supabase/seed.sql`.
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

- **Hostinger Cloud/Business hosting** with the Node.js application feature
  in hPanel: point it at this repo, set the start command to
  `npm run build && npm run start`, and add the environment variables from
  `.env.local` in hPanel's Node.js environment-variables screen.
- **A Hostinger VPS**: `npm ci && npm run build`, then run `npm run start`
  behind a process manager (pm2/systemd) and a reverse proxy (nginx) for
  TLS — the standard Next.js production deployment.

Point the domain's DNS at the hosting target and set `NEXT_PUBLIC_*` /
`SUPABASE_*` env vars on the server exactly as in `.env.local`.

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
  `src/lib/admin/actions/settings.ts`.

## 5. Roles

| Role  | Can do |
|-------|--------|
| Owner | Everything, incl. permanent deletes and the revenue report |
| Admin | All day-to-day operations; no permanent deletes, no revenue report |
| Staff | Only their own appointments/schedule — enforced by Postgres RLS, not just the UI |

Full functional spec this dashboard implements: see the original
`adminpanelspec.md` supplied with the project brief.
