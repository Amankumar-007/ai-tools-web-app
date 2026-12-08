import { NextResponse } from 'next/server';

import { checkAlias, checkTargetUrl, MAX_LINKS_PER_USER, randomCode } from '@/lib/daily-tools/shortlink';
import { readJsonLimited } from '@/lib/security/body';
import { getAdminDb } from '@/lib/supabase-admin';

export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };
const fail = (status: number, error: string) => NextResponse.json({ error }, { status, headers: NO_STORE });

/** Middleware has already verified the token (this route is not public) and set x-tomato-uid. */
function uidOf(req: Request): string | null {
  const uid = req.headers.get('x-tomato-uid');
  return uid && /^[0-9a-f-]{36}$/i.test(uid) ? uid : null;
}

function configured(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);
}

/** The signed-in user's own links, newest first. */
export async function GET(req: Request) {
  const uid = uidOf(req);
  if (!uid) return fail(401, 'Please sign in.');
  if (!configured()) return fail(503, 'The URL shortener is not available yet.');
  const { data, error } = await getAdminDb()
    .from('short_links')
    .select('code, url, created_at, clicks, last_click, disabled')
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) { console.error('[short-links] list failed:', error.code); return fail(500, 'Could not load your links.'); }
  return NextResponse.json({ links: data ?? [] }, { headers: NO_STORE });
}

/** Create a link: { url, alias? } -> { code }. */
export async function POST(req: Request) {
  const uid = uidOf(req);
  if (!uid) return fail(401, 'Please sign in to create short links.');
  if (!configured()) return fail(503, 'The URL shortener is not available yet.');

  const read = await readJsonLimited<{ url?: unknown; alias?: unknown }>(req, 4 * 1024);
  if (!read.ok) return fail(read.status, read.error);
  const { url, alias } = read.data ?? {};
  if (typeof url !== 'string') return fail(400, 'Paste the long link you want to shorten.');
  const target = checkTargetUrl(url);
  if (!target.ok) return fail(400, target.error);
  if (alias !== undefined && alias !== '' && typeof alias !== 'string') return fail(400, 'Invalid custom ending.');
  if (typeof alias === 'string' && alias) {
    const a = checkAlias(alias);
    if (!a.ok) return fail(400, a.error);
  }

  const db = getAdminDb();
  const { count, error: countError } = await db.from('short_links').select('code', { count: 'exact', head: true }).eq('user_id', uid);
  if (countError) { console.error('[short-links] count failed:', countError.code); return fail(500, 'Could not create the link. Please try again.'); }
  if ((count ?? 0) >= MAX_LINKS_PER_USER) return fail(429, `You have reached ${MAX_LINKS_PER_USER} short links. Delete some old ones first.`);

  // Custom ending: one attempt (taken = tell the user). Random code: retry on the rare collision.
  const attempts = typeof alias === 'string' && alias ? [alias] : [randomCode(), randomCode(), randomCode(8)];
  for (const code of attempts) {
    const { error } = await db.from('short_links').insert({ code, url: target.url, user_id: uid });
    if (!error) return NextResponse.json({ code, url: target.url }, { status: 201, headers: NO_STORE });
    if (error.code !== '23505') { console.error('[short-links] insert failed:', error.code); return fail(500, 'Could not create the link. Please try again.'); }
    if (typeof alias === 'string' && alias) return fail(409, 'That custom ending is already taken. Try another.');
  }
  return fail(500, 'Could not create the link. Please try again.');
}

/** Delete one of your own links: ?code=abc */
export async function DELETE(req: Request) {
  const uid = uidOf(req);
  if (!uid) return fail(401, 'Please sign in.');
  if (!configured()) return fail(503, 'The URL shortener is not available yet.');
  const code = new URL(req.url).searchParams.get('code') ?? '';
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(code)) return fail(400, 'Invalid link.');
  const { error } = await getAdminDb().from('short_links').delete().eq('code', code).eq('user_id', uid);
  if (error) { console.error('[short-links] delete failed:', error.code); return fail(500, 'Could not delete the link.'); }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
