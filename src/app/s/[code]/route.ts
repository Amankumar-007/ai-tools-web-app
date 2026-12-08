import { NextResponse } from 'next/server';

import { getAdminDb } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'strict-origin-when-cross-origin' };

/**
 * Short link redirect: /s/abc123 -> the saved long URL. Temporary (302) on purpose, so a link that is disabled for
 * abuse stops working at once instead of living on in browser caches. Unknown or disabled codes go to the shortener
 * page with a notice rather than a bare 404.
 */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const origin = new URL(req.url).origin;
  const missing = () => NextResponse.redirect(`${origin}/tools/url-shortener?missing=1`, { status: 302, headers: HEADERS });

  if (!/^[A-Za-z0-9_-]{3,32}$/.test(code) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return missing();
  const { data, error } = await getAdminDb().rpc('short_link_hit', { p_code: code });
  if (error) { console.error('[short-link] lookup failed:', error.code); return missing(); }
  const url = typeof data === 'string' ? data : null;
  if (!url || !/^https?:\/\//i.test(url)) return missing();
  return NextResponse.redirect(url, { status: 302, headers: HEADERS });
}
