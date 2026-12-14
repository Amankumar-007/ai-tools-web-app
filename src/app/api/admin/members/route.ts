import { allAuthUsers, forgetUserCache, payments, toMember } from '@/lib/admin/data';
import { adminContext, ok, readBody, UUID } from '@/lib/admin/guard';
import { serviceDb } from '@/lib/admin/service-db';
import { PLAN_NAMES, type PlanId } from '@/lib/billing/plans';
import { dayKey } from '@/lib/growth/config';

export const runtime = 'nodejs';

const PAGE = 50;

/** GET ?q=&plan=&page= : members with their plan, paging and search done here. */
export async function GET(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 100);
  const plan = url.searchParams.get('plan') || 'all';
  const page = Math.max(1, Math.min(1000, Number(url.searchParams.get('page')) || 1));
  try {
    const users = await allAuthUsers(url.searchParams.get('refresh') === '1');
    if (!users) return ok({ configured: false, members: [], total: 0, page, pages: 1 });
    let members = users.map(toMember);
    if (q) members = members.filter((m) => m.email.toLowerCase().includes(q) || (m.name || '').toLowerCase().includes(q) || m.id.startsWith(q));
    if (plan === 'paid') members = members.filter((m) => m.plan !== 'free');
    else if (plan === 'banned') members = members.filter((m) => m.bannedUntil && Date.parse(m.bannedUntil) > Date.now());
    else if (plan !== 'all') members = members.filter((m) => m.plan === plan);
    members.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const total = members.length;

    // Per-user detail for one member: payments and today's usage.
    const detail = url.searchParams.get('uid');
    let extra: Record<string, unknown> | undefined;
    if (detail && UUID.test(detail)) {
      const db = serviceDb()!;
      const [pays, use, credits] = await Promise.all([
        payments(5000).then((list) => list?.filter((p) => p.uid === detail) ?? []),
        db.from('growth_usage').select('kind, day, count').eq('uid', detail).order('day', { ascending: false }).limit(60),
        db.from('growth_profiles').select('credits, streak, longest_streak, referral_code').eq('uid', detail).maybeSingle(),
      ]);
      extra = { payments: pays, usage: use.data ?? [], growth: credits.data ?? null };
    }
    return ok({ configured: true, members: members.slice((page - 1) * PAGE, page * PAGE), total, page, pages: Math.max(1, Math.ceil(total / PAGE)), detail: extra });
  } catch (e) {
    return ok({ error: e instanceof Error ? e.message : 'Could not load members.' }, 500);
  }
}

/**
 * POST { action, uid, ... }
 *  suspend { hours }   : block sign-in (Supabase ban). Existing sessions end within the hour.
 *  unsuspend
 *  grant-plan { plan: pro|premium, days }  : complimentary plan on the account (a later payment/refund
 *                       recalculates the plan from the payment ledger)
 *  end-plan            : back to Free now
 *  credits { amount }  : add (or remove, if negative) bonus AI credits
 *  reset-usage         : clear today's chat/tool counters
 */
export async function POST(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const db = serviceDb();
  if (!db) return ok({ error: 'Set SUPABASE_SERVICE_ROLE_KEY first.' }, 503);
  const body = await readBody(request);
  const action = String(body?.action || '');
  const uid = String(body?.uid || '');
  if (!UUID.test(uid)) return ok({ error: 'Pick a member.' }, 400);

  const { data: found, error: findError } = await db.auth.admin.getUserById(uid);
  if (findError || !found.user) return ok({ error: 'Member not found.' }, 404);
  const user = found.user;
  const now = Math.floor(Date.now() / 1000);

  try {
    switch (action) {
      case 'suspend': {
        const hours = Math.max(1, Math.min(876_000, Math.floor(Number(body?.hours) || 876_000)));
        const { error } = await db.auth.admin.updateUserById(uid, { ban_duration: `${hours}h` });
        if (error) throw new Error(error.message);
        await ctx.log('member.suspend', user.email ?? uid, { hours });
        break;
      }
      case 'unsuspend': {
        const { error } = await db.auth.admin.updateUserById(uid, { ban_duration: 'none' });
        if (error) throw new Error(error.message);
        await ctx.log('member.unsuspend', user.email ?? uid);
        break;
      }
      case 'grant-plan': {
        const plan = String(body?.plan) as PlanId;
        const days = Math.floor(Number(body?.days));
        if (plan !== 'pro' && plan !== 'premium') return ok({ error: 'Choose Pro or Premium.' }, 400);
        if (!Number.isFinite(days) || days < 1 || days > 3660) return ok({ error: 'Days must be 1 to 3660.' }, 400);
        const meta = (user.app_metadata ?? {}) as Record<string, unknown>;
        const next = { plan, plan_status: 'active', plan_period_end: now + days * 86_400, plan_interval: 'comp', plan_updated_at: now, plan_granted_by: ctx.admin.email };
        const { error } = await db.auth.admin.updateUserById(uid, { app_metadata: { ...meta, ...next } });
        if (error) throw new Error(error.message);
        await ctx.log('member.grant-plan', user.email ?? uid, { plan: PLAN_NAMES[plan], days });
        break;
      }
      case 'end-plan': {
        const meta = (user.app_metadata ?? {}) as Record<string, unknown>;
        const { error } = await db.auth.admin.updateUserById(uid, { app_metadata: { ...meta, plan_status: 'ended', plan_period_end: now, plan_updated_at: now } });
        if (error) throw new Error(error.message);
        await ctx.log('member.end-plan', user.email ?? uid);
        break;
      }
      case 'credits': {
        const amount = Math.trunc(Number(body?.amount));
        if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 10_000) return ok({ error: 'Amount must be between -10000 and 10000 (not 0).' }, 400);
        const { data, error } = await db.rpc('admin_grant_credits', { p_uid: uid, p_amount: amount });
        if (error) throw new Error(`${error.message} (run supabase-community.sql)`);
        await ctx.log('member.credits', user.email ?? uid, { amount, balance: data });
        break;
      }
      case 'reset-usage': {
        const { error } = await db.from('growth_usage').delete().eq('uid', uid).eq('day', dayKey());
        if (error) throw new Error(error.message);
        await ctx.log('member.reset-usage', user.email ?? uid);
        break;
      }
      default:
        return ok({ error: 'Unknown action.' }, 400);
    }
  } catch (e) {
    return ok({ error: e instanceof Error ? e.message : 'Action failed.' }, 500);
  }
  forgetUserCache();
  return ok({ ok: true });
}
