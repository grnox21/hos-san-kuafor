# Backend — PHP + MySQL (for Hostinger, no external services)

This is the entire backend for the San Coiffure site: a MySQL schema plus a
small set of plain PHP endpoints, built specifically to run on ordinary
Hostinger shared/business hosting (PHP + MySQL, phpMyAdmin, Cron Jobs) with
**nothing external** — no Supabase, no Node.js, no separate account of any
kind. The static site in the project root's `out/` (after `npm run build`)
talks to this over plain `fetch()` calls.

## 1. Create the database

1. **hPanel → Databases → MySQL Databases** → create a database and a user
   with full privileges on it. Note the database name, username, password,
   and host (almost always `localhost` on shared hosting).
2. **hPanel → Databases → phpMyAdmin** → open your new database → **Import**
   → choose `schema.sql` from this folder → Go. This creates every table
   and seeds the starter services/site settings (safe to re-run — seed
   rows use `INSERT IGNORE`).

## 2. Configure

```bash
cp api/config.example.php api/config.php
```

Edit `api/config.php` and fill in the four database values from step 1,
plus `APP_SECRET` and `CRON_SECRET` (any two long random strings —
generate them with e.g. `php -r "echo bin2hex(random_bytes(32));"`). Never
commit `api/config.php` with real values (it's already in `.gitignore`).

## 3. Create the first Owner account

There's no public sign-up — an Owner has to be created once, directly in
the database:

1. Generate a password hash (run this on your own machine or hPanel's
   Terminal, not in the browser):
   ```bash
   php -r "echo password_hash('YourStrongPassword123', PASSWORD_BCRYPT), PHP_EOL;"
   ```
2. **phpMyAdmin → your database → SQL tab**, run (paste the hash from step
   1, and generate a UUID any way you like — e.g. `SELECT UUID();` first):
   ```sql
   INSERT INTO admin_users (id, email, password_hash, role)
   VALUES (UUID(), 'owner@your-email.com', '<paste hash here>', 'owner');
   ```
3. Sign in at `https://your-domain/admin/login`.

Every other Admin/Staff account: **Ekip → Hesap Aç** in the dashboard does
this automatically once you're signed in as Owner/Admin (unlike a plain
Supabase static export, this works fully here — no manual DB step needed
for staff logins).

## 4. Deploy — folder layout

Everything (frontend + backend) lives in **one** `public_html`, so
frontend↔backend calls are same-origin (no CORS setup needed):

```
public_html/
├── index.html, _next/, admin/, ...    ← contents of the site's out/ (npm run build)
├── .htaccess                          ← from the site's public/ (clean URLs)
├── api/                               ← THIS folder's api/, uploaded as-is
│   └── config.php                     ← the one file you edit (step 2)
├── uploads/
│   ├── staff-photos/
│   └── gallery/
└── cron-reminders.php                 ← THIS folder's cron-reminders.php
```

Upload via hPanel File Manager or FTP/SFTP:
1. The **contents** of the site's `out/` directory → `public_html/`.
2. This `hostinger-backend/api/` folder → `public_html/api/`.
3. This `hostinger-backend/uploads/` folder (with its two empty
   subfolders) → `public_html/uploads/` — must be writable by PHP (the
   default permissions from a File Manager upload are normally fine; if
   uploads fail, set `uploads/staff-photos/` and `uploads/gallery/` to
   755 or 775 in File Manager's permissions dialog).
4. This `hostinger-backend/cron-reminders.php` → `public_html/cron-reminders.php`.

That's the whole deployment — refer back to the project root's `README.md`
for how to build the frontend's `out/` in the first place.

## 5. Reminder / hold-cleanup cron (optional but recommended)

`/randevu` reserves a slot the instant a visitor picks it (a "hold" —
expires in 5 minutes) so nobody else can grab it while they fill in their
details; confirming clears it. A scheduled job releases holds nobody
confirmed in time. **hPanel → Advanced → Cron Jobs** → add a job every 5–10
minutes running:

```
php /home/<your-hosting-username>/public_html/cron-reminders.php
```

(Adjust the path to wherever `public_html` actually is on your account —
hPanel's Cron Jobs screen usually shows the exact home path.) Running it
via the PHP CLI this way needs no secret. If your cron UI only offers "hit
a URL" instead of running a script, use `CRON_SECRET` from `config.php`:

```
curl "https://your-domain/cron-reminders.php?secret=<CRON_SECRET>"
```

Skipping this is not launch-blocking: expired holds already stop blocking
availability on their own (every availability check ignores a hold once it
has expired) — skipping it just means stale hold rows accumulate in the
`appointments` table instead of being cleaned up.

## What's real vs. placeholder (backend-specific)

- Every admin CRUD operation, the full booking hold→confirm flow, staff
  login creation, and file uploads are fully real and working against
  MySQL — see `api/table.php` (generic per-table CRUD, with the
  authorization rules that used to be Postgres RLS policies re-implemented
  by hand in its `$TABLES` map) and `api/endpoints/rpc_*.php` (the booking
  domain logic — slot availability, hold creation/confirmation, the staff
  revenue report).
- **WhatsApp notifications** are not implemented against a real provider
  (same as before this backend existed) — the settings screen and its
  toggles work, but no message actually sends. Real provider credentials
  would go only in `api/config.php` (never the database, never a client
  bundle) and get read by a new `api/endpoints/whatsapp_send_test.php` you
  write once you have a provider to test against — see the comment atop
  `src/lib/admin/actions/settings.ts`'s `sendTestWhatsAppMessage`.

## Security model, in one paragraph

There is no database-level Row Level Security here (MySQL doesn't have
Postgres's RLS) — `api/table.php`'s `$TABLES` map is the single source of
truth for who can read/write what, re-implementing the original Postgres
policies by hand (see the comment at the top of that file). Every request
carries a PHP session cookie (`api/lib/auth.php`); every table operation
checks the caller's role against that map before touching the database, a
`staff`-role caller is further narrowed to only their own rows on
appointments/working_hours/break_times/blocked_times. If you add a new
table or a new permission rule, it must be added there — nothing is
implicitly protected just because the frontend doesn't expose a button for
it.
