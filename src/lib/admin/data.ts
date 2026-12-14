import 'server-only';

import type { User } from '@supabase/supabase-js';
import { effectivePlan, planEndsAt, type PlanId, type PlanMetadata } from '@/lib/billing/plans';
import { bucketByDay, lastDays } from '@/lib/community/days';
import { getCommunityStore, type CommunityStats } from '@/lib/community/store';
import { dayKey } from '@/lib/growth/config';
import { serviceDb } from './service-db';

/** Read-only queries behind the admin dashboard. Only data sources the site already has, plus the community tables. */

export interface AdminMember {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  confirmed: boolean;
  provider: string;
  plan: PlanId;
  planEnd: number | null;
  planInterval: string | null;
  bannedUntil: string | null;
}

export interface PaymentRow {
  paymentId: string;
  orderId: string;
  uid: string;
  email?: string | null;
  plan: string;
  period: string;
  amount: number;
  currency: string;
  periodStart: number;
  periodEnd: number;
  status: string;
  applied: boolean;
  createdAt: string;
}

const g = globalThis as unknown as { __tomatoAdminUsers?: { at: number; users: User[] } };

/** Every auth user (paged through the admin API), cached for 30 seconds. */
export async function allAuthUsers(force = false): Promise<User[] | null> {
  const db = serviceDb();
  if (!db) return null;
  if (!force && g.__tomatoAdminUsers && Date.now() - g.__tomatoAdminUsers.at < 30_000) return g.__tomatoAdminUsers.users;
  const users: User[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  g.__tomatoAdminUsers = { at: Date.now(), users };
  return users;
}

export function forgetUserCache() {
  g.__tomatoAdminUsers = undefined;
}

export function toMember(u: User): AdminMember {
  const meta = (u.app_metadata ?? {}) as PlanMetadata & { plan_interval?: unknown; provider?: unknown };
  const um = (u.user_metadata ?? {}) as Record<string, unknown>;
  const name = [um.full_name, um.name].find((v) => typeof v === 'string') as string | undefined;
  return {
    id: u.id,
    email: u.email ?? '',
    name: name ?? null,
    createdAt: u.created_at,
    lastSignInAt: u.last_sign_in_at ?? null,
    confirmed: Boolean(u.email_confirmed_at || u.confirmed_at),
    provider: typeof meta.provider === 'string' ? meta.provider : 'email',
    plan: effectivePlan(meta),
    planEnd: planEndsAt(meta),
    planInterval: typeof meta.plan_interval === 'string' ? meta.plan_interval : null,
    bannedUntil: (u as User & { banned_until?: string | null }).banned_until ?? null,
  };
}

export async function payments(limit = 1000): Promise<PaymentRow[] | null> {
  const db = serviceDb();
  if (!db) return null;
  const { data, error } = await db
    .from('growth_payments')
    .select('payment_id, order_id, uid, plan, period, amount, currency, period_start, period_end, status, applied, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`growth_payments: ${error.message}`);
  return (data ?? []).map((r) => ({
    paymentId: r.payment_id, orderId: r.order_id, uid: r.uid, plan: r.plan, period: r.period, amount: r.amount, currency: r.currency,
    periodStart: Number(r.period_start), periodEnd: Number(r.period_end), status: r.status, applied: r.applied, createdAt: r.created_at,
  }));
}

export interface UsageRow { uid: string; kind: 'chat' | 'tool'; day: string; count: number }

export async function usage(days = 30): Promise<UsageRow[] | null> {
  const db = serviceDb();
  if (!db) return null;
  const since = lastDays(days)[0];
  const { data, error } = await db.from('growth_usage').select('uid, kind, day, count').gte('day', since).order('day', { ascending: true }).limit(20000);
  if (error) throw new Error(`growth_usage: ${error.message}`);
  return (data ?? []) as UsageRow[];
}

export interface ShortLinkRow { code: string; url: string; userId: string; createdAt: string; clicks: number; lastClick: string | null; disabled: boolean }

export async function shortLinks(limit = 1000, q = ''): Promise<ShortLinkRow[] | null> {
  const db = serviceDb();
  if (!db) return null;
  let query = db.from('short_links').select('code, url, user_id, created_at, clicks, last_click, disabled').order('created_at', { ascending: false }).limit(limit);
  if (q) query = query.or(`code.ilike.%${q.replace(/[%,()*]/g, '')}%,url.ilike.%${q.replace(/[%,()*]/g, '')}%`);
  const { data, error } = await query;
  if (error) throw new Error(`short_links: ${error.message}`);
  return (data ?? []).map((r) => ({ code: r.code, url: r.url, userId: r.user_id, createdAt: r.created_at, clicks: Number(r.clicks), lastClick: r.last_click, disabled: r.disabled }));
}

export interface Overview {
  configured: { supabase: boolean; community: 'supabase' | 'dev-file' | 'none' };
  errors: string[];
  users: { total: number; new7d: number; new30d: number; active7d: number; paid: number; byPlan: Record<PlanId, number> } | null;
  signupsPerDay: { day: string; count: number }[];
  revenue: { currency: string; total: number; last30d: number; payments: number; refunded: number; perDay: { day: string; amount: number }[] } | null;
  usagePerDay: { day: string; chat: number; tool: number }[];
  usageToday: { chat: number; tool: number; activeUsers: number } | null;
  shortLinks: { total: number; clicks: number; disabled: number } | null;
  community: CommunityStats | null;
}

export async function overview(): Promise<Overview> {
  const errors: string[] = [];
  const safe = async <T,>(label: string, fn: () => Promise<T>): Promise<T | null> => {
    try { return await fn(); } catch (e) { errors.push(`${label}: ${e instanceof Error ? e.message : String(e)}`); return null; }
  };
  const store = getCommunityStore();
  const [users, pays, use, links, community] = await Promise.all([
    safe('users', () => allAuthUsers()),
    safe('payments', () => payments(5000)),
    safe('usage', () => usage(30)),
    safe('short links', () => shortLinks(5000)),
    safe('community', async () => (store ? store.stats() : null)),
  ]);

  const now = Date.now();
  const members = users?.map(toMember) ?? null;
  const byPlan: Record<PlanId, number> = { free: 0, pro: 0, premium: 0 };
  members?.forEach((m) => { byPlan[m.plan] += 1; });

  const days = lastDays(30);
  const paid = pays?.filter((p) => p.status === 'paid') ?? [];
  const currency = paid[0]?.currency ?? 'inr';
  const perDayMoney = new Map(days.map((d) => [d, 0]));
  for (const p of paid) {
    const d = p.createdAt.slice(0, 10);
    if (perDayMoney.has(d) && p.currency === currency) perDayMoney.set(d, (perDayMoney.get(d) || 0) + p.amount);
  }

  const usageMap = new Map(days.map((d) => [d, { chat: 0, tool: 0 }]));
  for (const r of use ?? []) {
    const slot = usageMap.get(String(r.day).slice(0, 10));
    if (slot) slot[r.kind] += r.count;
  }
  const today = dayKey();
  const todayRows = (use ?? []).filter((r) => String(r.day).slice(0, 10) === today);

  return {
    configured: { supabase: serviceDb() !== null, community: store?.kind ?? 'none' },
    errors,
    users: members && {
      total: members.length,
      new7d: members.filter((m) => now - Date.parse(m.createdAt) < 7 * 86_400_000).length,
      new30d: members.filter((m) => now - Date.parse(m.createdAt) < 30 * 86_400_000).length,
      active7d: members.filter((m) => m.lastSignInAt && now - Date.parse(m.lastSignInAt) < 7 * 86_400_000).length,
      paid: byPlan.pro + byPlan.premium,
      byPlan,
    },
    signupsPerDay: bucketByDay(members?.map((m) => m.createdAt) ?? []),
    revenue: pays && {
      currency,
      total: paid.filter((p) => p.currency === currency).reduce((n, p) => n + p.amount, 0),
      last30d: paid.filter((p) => p.currency === currency && now - Date.parse(p.createdAt) < 30 * 86_400_000).reduce((n, p) => n + p.amount, 0),
      payments: paid.length,
      refunded: (pays ?? []).filter((p) => p.status === 'refunded').length,
      perDay: days.map((day) => ({ day, amount: perDayMoney.get(day) || 0 })),
    },
    usagePerDay: days.map((day) => ({ day, ...(usageMap.get(day) || { chat: 0, tool: 0 }) })),
    usageToday: use && {
      chat: todayRows.filter((r) => r.kind === 'chat').reduce((n, r) => n + r.count, 0),
      tool: todayRows.filter((r) => r.kind === 'tool').reduce((n, r) => n + r.count, 0),
      activeUsers: new Set(todayRows.map((r) => r.uid)).size,
    },
    shortLinks: links && { total: links.length, clicks: links.reduce((n, l) => n + l.clicks, 0), disabled: links.filter((l) => l.disabled).length },
    community,
  };
}
