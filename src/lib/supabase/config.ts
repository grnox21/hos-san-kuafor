/** True once NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY are set (see .env.example). */
export function isSupabaseConfigured() {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}
