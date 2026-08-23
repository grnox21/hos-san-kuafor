<?php
/**
 * Copy this file to config.php (same folder) and fill in your real values.
 * config.php is the only file you need to edit — everything else works
 * as-is. Never commit config.php with real credentials to a public repo.
 *
 * Where to find these on Hostinger: hPanel → Databases → MySQL Databases
 * (host is almost always "localhost" on shared hosting).
 */

// --- Database ---------------------------------------------------------
define('DB_HOST', 'localhost');
define('DB_NAME', 'your_database_name');
define('DB_USER', 'your_database_user');
define('DB_PASS', 'your_database_password');

// --- Session / security -------------------------------------------------
// Any long random string — used to sign nothing sensitive right now, but
// changing it invalidates every existing login session. Generate one with
// e.g. `php -r "echo bin2hex(random_bytes(32));"` on your own machine.
define('APP_SECRET', 'change-this-to-a-long-random-string');

// Shared secret the cron-reminders.php script checks before doing anything
// (see ../README.md "Reminder / hold-cleanup cron"). Any long random string.
define('CRON_SECRET', 'change-this-to-a-different-long-random-string');

// --- CORS -----------------------------------------------------------------
// Set to your site's exact origin (scheme + host, no trailing slash) if the
// frontend is ever served from a different domain than this API — e.g.
// "https://sankuaforbahcesehir.com". Leave null for same-origin deployment
// (the common case: frontend and this api/ folder both live under the same
// domain's public_html), which needs no CORS headers at all.
define('ALLOWED_ORIGIN', null);
