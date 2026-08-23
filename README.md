# San Coiffure — Bahçeşehir

Luxury editorial website + admin dashboard for **San Kuaför Bahçeşehir**.
Built with Next.js 16 (App Router, React 19), exported as a **static
site**, backed by a **plain PHP + MySQL backend** (`hostinger-backend/`) —
the whole thing runs on ordinary Hostinger shared/business hosting with no
external service (no Supabase, no Node.js on the server) required at all.

## How it fits together

```
next build  →  out/                    static HTML/CSS/JS, no server needed
                     │
                     │  fetch('/api/...')  (same-origin)
                     ▼
hostinger-backend/api/*.php  →  MySQL   PHP + MySQL, plain Hostinger hosting
```

`out/` and `hostinger-backend/` deploy together into **one** `public_html`
(see `hostinger-backend/README.md` for the exact folder layout) — that's
what makes API calls same-origin with no CORS setup. The frontend's
`src/lib/supabase/client.ts` (name kept from an earlier Supabase-based
iteration of this project) is a small shim exposing the same
`.from(table).select()...`/`.rpc()`/`.auth.*`/`.storage.*` shape every
page/component already calls, just backed by `fetch()` to the PHP backend
instead. `src/lib/supabase/types.ts` still defines every table/RPC's exact
shape — read that alongside `hostinger-backend/schema.sql` for the real
data model.

## Stack

- **Next.js 16** (App Router, static export — `output: 'export'` in `next.config.ts`)
- **Tailwind CSS v4** — design tokens in `src/app/globals.css`
- **Framer Motion** — the site's motion system (`src/lib/motion.ts`)
- **PHP 8 + MySQL/MariaDB** (`hostinger-backend/`) — the entire backend: auth, all admin CRUD, the booking hold mechanism, file uploads
- **TypeScript** throughout the frontend

## Project structure

```
src/app/(site)/          Public marketing site (home, /randevu, /galeri)
src/app/admin/login/     Admin sign-in
src/app/admin/(protected)/  Admin dashboard — client-side auth guard (src/lib/admin/use-admin.tsx)
src/components/          UI split by area: ui/, home/, booking/, admin/
src/lib/admin/           Client auth hook/guard, client-callable actions, action-result type
src/lib/supabase/        Browser API client (shim over the PHP backend), types
hostinger-backend/       The entire backend — see its own README.md
  schema.sql               MySQL schema + starter seed data
  api/                      PHP endpoints (table.php, rpc_*.php, auth, upload)
  cron-reminders.php        Scheduled hold-cleanup job
  uploads/                  Where staff photos / gallery images land
```

## 1. Local development (frontend)

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. The dev server proxies nothing — API calls
go to `/api/...` on whatever origin serves the page, so for full local
testing point a local PHP server at `hostinger-backend/` too (see that
folder's README for exact commands) or just build against a real deployed
backend.

## 2. Set up the backend

Full instructions — creating the database, the first Owner login,
deployment folder layout, and the optional cron job — are in
**`hostinger-backend/README.md`**. Short version:

1. Import `hostinger-backend/schema.sql` into a MySQL database via
   phpMyAdmin (hPanel → Databases).
2. Copy `hostinger-backend/api/config.example.php` → `config.php`, fill in
   the database credentials.
3. Insert one `admin_users` row directly in the database to create the
   first Owner login (exact SQL in that README).

## 3. Build and deploy

```bash
npm run build
```

Produces a static site in `out/`. Upload **its contents** (not the `out`
folder itself) into `public_html`, alongside `hostinger-backend/api/`,
`hostinger-backend/uploads/`, and `hostinger-backend/cron-reminders.php` —
`hostinger-backend/README.md` §4 has the exact layout. There is no
server-side build step on the host: build locally (or in CI), upload the
result. To publish a change: rebuild, re-upload `out/`'s contents
(overwrite).

`public/.htaccess` (copied into `out/` automatically by the build) makes
Apache resolve clean URLs like `/admin` to the matching generated
`admin.html` — don't skip uploading it, extensionless routes 404 on Apache
without it.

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
  isn't implemented against a real provider yet — see
  `hostinger-backend/README.md`'s note on this and
  `src/lib/admin/actions/settings.ts`'s `sendTestWhatsAppMessage`.
- **Booking hold mechanism** (`hostinger-backend/api/endpoints/rpc_create_appointment_hold.php`
  + `rpc_confirm_appointment_hold.php`, `src/lib/booking/actions.ts`) is
  fully real: a slot is reserved the moment it's picked, re-validated
  independently at confirm time, and released automatically if the visitor
  never finishes — see `hostinger-backend/README.md` §5 for the (optional)
  scheduled cleanup job.

## 5. Roles

| Role  | Can do |
|-------|--------|
| Owner | Everything, incl. permanent deletes and the revenue report |
| Admin | All day-to-day operations; no permanent deletes, no revenue report |
| Staff | Only their own appointments/schedule — enforced server-side (`hostinger-backend/api/table.php`), not just the UI |

Full functional spec this dashboard implements: see the original
`adminpanelspec.md` supplied with the project brief.
