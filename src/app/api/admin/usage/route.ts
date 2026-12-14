import { allAuthUsers, toMember, usage } from '@/lib/admin/data';
import { adminContext, ok } from '@/lib/admin/guard';
import { planLimits, PLAN_ORDER } from '@/lib/billing/plans';
import { dayKey } from '@/lib/growth/config';

export const runtime = 'nodejs';

/** Daily AI quota use: today's heaviest users (against their plan's limit) and the plan limits in force. */
export async function GET(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const limits = Object.fromEntries(PLAN_ORDER.map((p) => [p, planLimits(p)]));
  try {
    const [rows, users] = await Promise.all([usage(30), allAuthUsers().catch(() => null)]);
    if (!rows) return ok({ configured: false, limits, today: [], top30d: [] });
    const members = new Map((users ?? []).map((u) => [u.id, toMember(u)]));
    const today = dayKey();

    const todayBy = new Map<string, { chat: number; tool: number }>();
    const monthBy = new Map<string, { chat: number; tool: number }>();
    for (const r of rows) {
      const m = monthBy.get(r.uid) ?? { chat: 0, tool: 0 };
      m[r.kind] += r.count;
      monthBy.set(r.uid, m);
      if (String(r.day).slice(0, 10) === today) {
        const t = todayBy.get(r.uid) ?? { chat: 0, tool: 0 };
        t[r.kind] += r.count;
        todayBy.set(r.uid, t);
      }
    }
    const describe = (uid: string, v: { chat: number; tool: number }) => {
      const m = members.get(uid);
      const plan = m?.plan ?? 'free';
      return { uid, email: m?.email ?? null, plan, chat: v.chat, tool: v.tool, chatLimit: planLimits(plan).chatPerDay, toolLimit: planLimits(plan).toolPerDay };
    };
    const todayList = [...todayBy].map(([uid, v]) => describe(uid, v)).sort((a, b) => b.chat + b.tool - (a.chat + a.tool)).slice(0, 100);
    const top30d = [...monthBy].map(([uid, v]) => describe(uid, v)).sort((a, b) => b.chat + b.tool - (a.chat + a.tool)).slice(0, 50);
    return ok({ configured: true, day: today, limits, today: todayList, top30d });
  } catch (e) {
    return ok({ error: e instanceof Error ? e.message : 'Could not load usage.' }, 500);
  }
}
