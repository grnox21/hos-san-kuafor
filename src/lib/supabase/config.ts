/**
 * With the PHP/MySQL backend there's no build-time "is it configured" env
 * var to check — the frontend always points at /api/... on its own origin,
 * and either that backend is reachable (once hostinger-backend/api/config.php
 * is filled in and the schema imported — see hostinger-backend/README.md)
 * or a request to it fails, which every caller already handles gracefully
 * (see src/lib/supabase/queries-client.ts's try/catch, LoginForm's error
 * state). Kept as a function (rather than deleting every call site) in case
 * a build-time check is worth reintroducing later.
 */
export function isSupabaseConfigured() {
  return true;
}
