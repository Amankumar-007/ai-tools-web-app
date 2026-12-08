import { createClient } from '@supabase/supabase-js';
import { fetchWithTimeout } from '@/lib/auth-errors';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * The ONE Supabase client for the browser. (There used to be a second one in lib/supabase.ts. Two clients on the same
 * login token refresh it separately and can sign people out at random, so lib/supabase.ts now re-exports this one.)
 * Requests give up after 20 seconds with a clear error instead of hanging when the network swallows them.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: fetchWithTimeout(20_000) },
});
