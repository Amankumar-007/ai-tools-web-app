import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

/**
 * Service-role Supabase client, or null when SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_URL are not set.
 * Unlike getAdminDb() this never falls back to the public key: admin data and the community tables are
 * locked to the service role by row-level security, so the anon key could not read them anyway.
 */
export function serviceDb(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  return client;
}

/** Local development keeps data in .data/*.json when Supabase is not configured. Never in production. */
export function devFallbackAllowed(): boolean {
  return process.env.NODE_ENV !== 'production';
}
