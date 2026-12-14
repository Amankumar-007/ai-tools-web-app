import { allAuthUsers, shortLinks } from '@/lib/admin/data';
import { adminContext, ok, readBody } from '@/lib/admin/guard';
import { serviceDb } from '@/lib/admin/service-db';

export const runtime = 'nodejs';

/** GET ?q= : every short link (newest first) with its owner's email. */
export async function GET(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 100);
  try {
    const [links, users] = await Promise.all([shortLinks(1000, q), allAuthUsers().catch(() => null)]);
    if (!links) return ok({ configured: false, links: [] });
    const emails = new Map((users ?? []).map((u) => [u.id, u.email ?? null]));
    return ok({ configured: true, links: links.map((l) => ({ ...l, email: emails.get(l.userId) ?? null })) });
  } catch (e) {
    return ok({ error: e instanceof Error ? e.message : 'Could not load links.' }, 500);
  }
}

/** POST { action: disable|enable|delete, code } */
export async function POST(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const db = serviceDb();
  if (!db) return ok({ error: 'Set SUPABASE_SERVICE_ROLE_KEY first.' }, 503);
  const body = await readBody(request);
  const code = String(body?.code || '');
  const action = String(body?.action || '');
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(code)) return ok({ error: 'Bad code.' }, 400);
  const { data: link } = await db.from('short_links').select('code, url').eq('code', code).maybeSingle();
  if (!link) return ok({ error: 'Link not found.' }, 404);
  const result =
    action === 'disable' ? await db.from('short_links').update({ disabled: true }).eq('code', code)
    : action === 'enable' ? await db.from('short_links').update({ disabled: false }).eq('code', code)
    : action === 'delete' ? await db.from('short_links').delete().eq('code', code)
    : null;
  if (!result) return ok({ error: 'Unknown action.' }, 400);
  if (result.error) return ok({ error: result.error.message }, 500);
  await ctx.log(`short-link.${action}`, code, { url: link.url });
  return ok({ ok: true });
}
