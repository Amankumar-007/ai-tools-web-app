'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, CircleSlash, CreditCard, Heart, Link2, MessageSquare, UserPlus, Users, Wallet, Zap } from 'lucide-react';
import { Card, CountUp, DayBars, Donut, EASE, Heatmap, fmtInt, fmtMoney, Notice, SectionHeader, Segmented, Stagger, Stat, trend, useAdminData } from './ui';

interface OverviewData {
  configured: { supabase: boolean; community: 'supabase' | 'dev-file' | 'none' };
  errors: string[];
  users: { total: number; new7d: number; new30d: number; active7d: number; paid: number; byPlan: Record<'free' | 'pro' | 'premium', number> } | null;
  signupsPerDay: { day: string; count: number }[];
  revenue: { currency: string; total: number; last30d: number; payments: number; refunded: number; perDay: { day: string; amount: number }[] } | null;
  usagePerDay: { day: string; chat: number; tool: number }[];
  usageToday: { chat: number; tool: number; activeUsers: number } | null;
  shortLinks: { total: number; clicks: number; disabled: number } | null;
  community: { profiles: number; banned: number; posts: number; hiddenPosts: number; postsToday: number; comments: number; likes: number; postsPerDay: { day: string; count: number }[] } | null;
  health: { billingReady: boolean; durableRateLimits: boolean; twoFactor: boolean; supabaseJwtLocal: boolean };
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

type Metric = 'members' | 'revenue' | 'usage' | 'posts';
type Range = '7' | '14' | '30';

function Check({ ok, label, hint, i }: { ok: boolean; label: string; hint: string; i: number }) {
  return (
    <motion.li className="flex items-start gap-3 py-2.5" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.25 + i * 0.05 }}>
      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
        {ok ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : <CircleSlash className="h-3.5 w-3.5" aria-hidden />}
      </span>
      <div>
        <p className="text-sm font-medium text-slate-800">{label} <span className="sr-only">{ok ? '(on)' : '(off)'}</span></p>
        {!ok && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </motion.li>
  );
}

export default function Overview({ onGo, adminName = 'Admin' }: { onGo?: (section: string) => void; adminName?: string }) {
  const { data: d, error, loading, reload } = useAdminData<OverviewData>('/api/admin/overview');
  const [metric, setMetric] = useState<Metric>('members');
  const [range, setRange] = useState<Range>('30');

  const series = useMemo(() => ({
    signups: d?.signupsPerDay.map((x) => x.count) ?? [],
    revenue: d?.revenue?.perDay.map((x) => x.amount) ?? [],
    usage: d?.usagePerDay.map((x) => x.chat + x.tool) ?? [],
    posts: d?.community?.postsPerDay.map((x) => x.count) ?? [],
  }), [d]);

  const chart = useMemo(() => {
    const n = Number(range);
    if (metric === 'members') return { data: (d?.signupsPerDay ?? []).slice(-n), series: [{ key: 'count', name: 'New members' }] };
    if (metric === 'revenue') return { data: (d?.revenue?.perDay ?? []).slice(-n), series: [{ key: 'amount', name: 'Revenue' }], money: d?.revenue?.currency ?? 'inr' };
    if (metric === 'usage') return { data: (d?.usagePerDay ?? []).slice(-n), series: [{ key: 'chat', name: 'Chat messages' }, { key: 'tool', name: 'Tool runs' }] };
    return { data: (d?.community?.postsPerDay ?? []).slice(-n), series: [{ key: 'count', name: 'Posts' }] };
  }, [d, metric, range]);

  const heat = useMemo(() => {
    const days = (d?.usagePerDay ?? []).map((x) => ({ day: x.day, value: x.chat + x.tool })).slice(-28);
    return { days, total: days.reduce((n, x) => n + x.value, 0), peak: days.reduce((n, x) => Math.max(n, x.value), 0) };
  }, [d]);
  // Clock-based text is made in the browser only, so server and browser HTML always match.
  const [clock, setClock] = useState({ hello: 'Welcome back', today: '' });
  useEffect(() => setClock({ hello: greeting(), today: new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) }), []);

  const chartTotal = chart.data.reduce((n, row) => n + chart.series.reduce((m, s) => m + Number(row[s.key as keyof typeof row] ?? 0), 0), 0);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
          <h1 className="text-[28px] font-semibold tracking-tight text-slate-900">{clock.hello}, {adminName}</h1>
          <p className="mt-1 min-h-5 text-sm text-slate-500">{clock.today}</p>
        </motion.div>
        <SectionHeader title="" onRefresh={reload} loading={loading} />
      </div>
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: 0.08 }} className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white"><Zap className="h-3.5 w-3.5" aria-hidden /></span>
        Run TomatoAI from one place: members and plans, payments, AI usage and the community. Press <kbd className="rounded-md border border-slate-200 px-1.5 text-xs">/</kbd> to jump to any section.
      </motion.div>
      {error && <Notice tone="error">{error}</Notice>}
      {d && !d.configured.supabase && (
        <Notice tone="warn">Supabase service role is not set, so member, payment, usage and short-link numbers are empty. Set <code>SUPABASE_SERVICE_ROLE_KEY</code> and run the SQL files.</Notice>
      )}
      {d?.errors.length ? <Notice tone="warn">Some data could not be read: {d.errors.join(' · ')}</Notice> : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(300px,0.9fr)]">
        <Stagger className="grid gap-4 sm:grid-cols-2 xl:col-span-2">
          <Stat label="Total members" icon={<Users className="h-4 w-4" />} value={d?.users?.total} delta={trend(series.signups)} sub={d?.users ? `+${fmtInt(d.users.new30d)} in the last 30 days` : 'not connected'} onDetails={() => onGo?.('members')} />
          <Stat label="Paying members" icon={<Zap className="h-4 w-4" />} value={d?.users?.paid} sub={d?.users ? `Pro ${fmtInt(d.users.byPlan.pro)} · Premium ${fmtInt(d.users.byPlan.premium)}` : '—'} onDetails={() => onGo?.('members')} />
          <Stat label="Revenue (30 days)" icon={<Wallet className="h-4 w-4" />} display={d?.revenue ? <CountUp value={d.revenue.last30d} format={(n) => fmtMoney(n, d.revenue!.currency)} /> : '—'} delta={trend(series.revenue)} sub={d?.revenue ? `${fmtMoney(d.revenue.total, d.revenue.currency)} all time` : 'no ledger yet'} onDetails={() => onGo?.('payments')} />
          <Stat label="Community posts" icon={<MessageSquare className="h-4 w-4" />} value={d?.community?.posts} delta={trend(series.posts)} sub={d?.community ? `${fmtInt(d.community.postsToday)} today · ${fmtInt(d.community.likes)} likes` : '—'} onDetails={() => onGo?.('community')} />
        </Stagger>
        <Card title="AI usage, last 4 weeks" delay={0.12} action={<button onClick={() => onGo?.('usage')} className="text-xs font-semibold text-blue-600 hover:underline">Details</button>}>
          <div className="mb-4 flex items-baseline gap-6">
            <p><span className="text-[26px] font-semibold tabular-nums text-slate-900"><CountUp value={heat.total} /></span> <span className="text-xs text-slate-400">runs</span></p>
            <p><span className="text-[26px] font-semibold tabular-nums text-slate-900"><CountUp value={heat.peak} /></span> <span className="text-xs text-slate-400">busiest day</span></p>
          </div>
          <Heatmap days={heat.days} unit="AI runs" />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          delay={0.1}
          title={<span className="flex items-baseline gap-3">Activity <span className="text-sm font-normal text-slate-400 tabular-nums">{chart.money ? fmtMoney(chartTotal, chart.money) : fmtInt(chartTotal)} in {range} days</span></span>}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Segmented id="metric" value={metric} onChange={setMetric} options={[{ value: 'members', label: 'Members' }, { value: 'revenue', label: 'Revenue' }, { value: 'usage', label: 'AI usage' }, { value: 'posts', label: 'Posts' }]} />
              <Segmented id="range" value={range} onChange={setRange} options={[{ value: '7', label: '7d' }, { value: '14', label: '14d' }, { value: '30', label: '30d' }]} />
            </div>
          }
        >
          <AnimatePresence mode="wait">
            <motion.div key={`${metric}-${range}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28, ease: EASE }}>
              <DayBars data={chart.data} series={chart.series} money={chart.money} height={280} />
            </motion.div>
          </AnimatePresence>
        </Card>

        <Card title="Members by plan" delay={0.16}>
          {d?.users ? <Donut centerLabel="members" rows={[{ label: 'Free', value: d.users.byPlan.free }, { label: 'Pro', value: d.users.byPlan.pro }, { label: 'Premium', value: d.users.byPlan.premium }]} /> : <Donut centerLabel="members" rows={[{ label: 'Free', value: 0 }, { label: 'Pro', value: 0 }, { label: 'Premium', value: 0 }]} />}
        </Card>
      </div>

      <Stagger className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="New members (7 days)" value={d?.users?.new7d} icon={<UserPlus className="h-4 w-4" />} sub={d?.users ? `${fmtInt(d.users.new30d)} in 30 days` : '—'} />
        <Stat label="AI chats today" value={d?.usageToday?.chat} delta={trend(series.usage)} sub={d?.usageToday ? `${fmtInt(d.usageToday.tool)} tool runs · ${fmtInt(d.usageToday.activeUsers)} people` : '—'} />
        <Stat label="Short links" value={d?.shortLinks?.total} icon={<Link2 className="h-4 w-4" />} sub={d?.shortLinks ? `${fmtInt(d.shortLinks.clicks)} clicks · ${fmtInt(d.shortLinks.disabled)} disabled` : '—'} />
        <Stat label="Community members" value={d?.community?.profiles} icon={<Users className="h-4 w-4" />} sub={d?.community ? `${fmtInt(d.community.banned)} banned · ${fmtInt(d.community.hiddenPosts)} hidden` : '—'} />
      </Stagger>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card title="Payments" delay={0.12}>
          <ul className="space-y-4">
            <li className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><CreditCard className="h-5 w-5" /></span><div><p className="text-xs text-slate-400">Paid purchases</p><p className="font-semibold tabular-nums"><CountUp value={d?.revenue?.payments ?? null} /></p></div></li>
            <li className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><Heart className="h-5 w-5" /></span><div><p className="text-xs text-slate-400">Refunded</p><p className="font-semibold tabular-nums"><CountUp value={d?.revenue?.refunded ?? null} /></p></div></li>
            <li className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><MessageSquare className="h-5 w-5" /></span><div><p className="text-xs text-slate-400">Community comments</p><p className="font-semibold tabular-nums"><CountUp value={d?.community?.comments ?? null} /></p></div></li>
          </ul>
        </Card>
        <Card title="Security and setup" className="xl:col-span-2" delay={0.18}>
          {d && (
            <ul className="grid gap-x-8 sm:grid-cols-2">
              <Check i={0} ok={d.configured.supabase} label="Supabase service role" hint="Set SUPABASE_SERVICE_ROLE_KEY so members, payments and moderation work." />
              <Check i={1} ok={d.health.twoFactor} label="Two-factor admin sign-in" hint="Set ADMIN_TOTP_SECRET (node scripts/admin-setup.cjs prints one)." />
              <Check i={2} ok={d.health.durableRateLimits} label="Durable rate limits and lockouts" hint="Set UPSTASH_REDIS_REST_URL / _TOKEN; otherwise limits are per server instance." />
              <Check i={3} ok={d.health.billingReady} label="Razorpay billing" hint="Set the RAZORPAY_* keys (GROWTH.md)." />
              <Check i={4} ok={d.configured.community === 'supabase'} label="Community stored in Supabase" hint={d.configured.community === 'dev-file' ? 'Using the local development file store.' : 'Run supabase-community.sql.'} />
              <Check i={5} ok={d.health.supabaseJwtLocal} label="Local token verification" hint="Optional: SUPABASE_JWT_SECRET checks sign-ins without a network call." />
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
