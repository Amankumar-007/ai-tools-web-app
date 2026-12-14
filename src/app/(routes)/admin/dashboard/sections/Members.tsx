'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button, fmtDate, fmtInt, fmtMoney, NotConfigured, Notice, Pill, postAction, SearchBox, SectionHeader, Table, useAdminData } from './ui';

interface Member {
  id: string; email: string; name: string | null; createdAt: string; lastSignInAt: string | null; confirmed: boolean; provider: string;
  plan: 'free' | 'pro' | 'premium'; planEnd: number | null; planInterval: string | null; bannedUntil: string | null;
}
interface Detail {
  payments: { paymentId: string; plan: string; period: string; amount: number; currency: string; status: string; createdAt: string }[];
  usage: { kind: string; day: string; count: number }[];
  growth: { credits: number; streak: number; longest_streak: number; referral_code: string } | null;
}
interface MembersData { configured: boolean; members: Member[]; total: number; page: number; pages: number; detail?: Detail; error?: string }

const planTone = { free: 'slate', pro: 'blue', premium: 'violet' } as const;
const suspended = (m: Member) => Boolean(m.bannedUntil && Date.parse(m.bannedUntil) > Date.now());

export default function Members({ toast }: { toast: (msg: string) => void }) {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [plan, setPlan] = useState('all');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Member | null>(null);
  useEffect(() => { const t = setTimeout(() => { setQuery(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const url = `/api/admin/members?q=${encodeURIComponent(query)}&plan=${plan}&page=${page}${open ? `&uid=${open.id}` : ''}`;
  const { data, error, loading, reload } = useAdminData<MembersData>(url);

  const act = async (body: Record<string, unknown>, done: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    const r = await postAction('/api/admin/members', body);
    toast(r.ok ? done : r.error || 'Failed');
    if (r.ok) reload();
  };

  return (
    <div>
      <SectionHeader title="Members and plans" description="Everyone with an account: plan, status, payments and today's usage. Every change is written to the audit log." onRefresh={reload} loading={loading}>
        <SearchBox value={q} onChange={setQ} placeholder="Search email, name or id" />
        <select value={plan} onChange={(e) => { setPlan(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100">
          <option value="all">All plans</option><option value="free">Free</option><option value="pro">Pro</option><option value="premium">Premium</option><option value="paid">Paying</option><option value="banned">Suspended</option>
        </select>
      </SectionHeader>
      {error && <Notice tone="error">{error}</Notice>}
      {data && !data.configured && <NotConfigured what="The member list" />}

      <div className="flex flex-col gap-4 xl:flex-row">
        <div className="min-w-0 flex-1">
          <Table head={['Member', 'Plan', 'Joined', 'Last sign-in', 'Status', '']} empty={data?.configured && data.members.length === 0}>
            {data?.members.map((m) => (
              <tr key={m.id} className={`cursor-pointer hover:bg-slate-50 ${open?.id === m.id ? 'bg-slate-50' : ''}`} onClick={() => setOpen(m)}>
                <td className="px-4 py-3"><p className="font-medium text-slate-900">{m.email || '(no email)'}</p><p className="text-xs text-slate-500">{m.name || '—'} · {m.provider}</p></td>
                <td className="px-4 py-3"><Pill tone={planTone[m.plan]}>{m.plan.toUpperCase()}</Pill>{m.planEnd && <p className="mt-1 text-xs text-slate-500">until {fmtDate(m.planEnd)}{m.planInterval === 'comp' ? ' (comp)' : ''}</p>}</td>
                <td className="px-4 py-3 text-slate-600">{fmtDate(m.createdAt)}</td>
                <td className="px-4 py-3 text-slate-600">{fmtDate(m.lastSignInAt, true)}</td>
                <td className="px-4 py-3">{suspended(m) ? <Pill tone="red">Suspended</Pill> : m.confirmed ? <Pill tone="green">Active</Pill> : <Pill tone="amber">Unconfirmed</Pill>}</td>
                <td className="px-4 py-3 text-right text-xs text-slate-400">Manage →</td>
              </tr>
            ))}
          </Table>
          {data && data.pages > 1 && (
            <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
              <span>{fmtInt(data.total)} members</span>
              <div className="flex items-center gap-2">
                <Button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-3.5 w-3.5" /> Prev</Button>
                <span>Page {data.page} of {data.pages}</span>
                <Button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next <ChevronRight className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          )}
        </div>

        {open && (
          <aside className="w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:w-96">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{open.email}</p><p className="truncate font-mono text-[11px] text-slate-400">{open.id}</p></div>
              <button onClick={() => setOpen(null)} className="text-slate-400 hover:text-slate-700" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>

            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Plan</h3>
            <div className="mb-4 flex flex-wrap gap-2">
              <Button onClick={() => { const days = window.prompt('Give Pro for how many days?', '30'); if (days) void act({ action: 'grant-plan', uid: open.id, plan: 'pro', days: Number(days) }, 'Pro granted'); }}>Give Pro</Button>
              <Button onClick={() => { const days = window.prompt('Give Premium for how many days?', '30'); if (days) void act({ action: 'grant-plan', uid: open.id, plan: 'premium', days: Number(days) }, 'Premium granted'); }}>Give Premium</Button>
              <Button tone="danger" onClick={() => act({ action: 'end-plan', uid: open.id }, 'Plan ended', `End ${open.email}'s paid plan now? They go back to Free.`)}>End plan</Button>
            </div>
            <p className="-mt-2 mb-4 text-[11px] text-slate-500">A complimentary plan is written to the account. A later payment or refund recalculates the plan from the payment ledger.</p>

            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Quota</h3>
            <div className="mb-4 flex flex-wrap gap-2">
              <Button onClick={() => { const n = window.prompt('Add how many bonus AI credits? (negative removes)', '20'); if (n) void act({ action: 'credits', uid: open.id, amount: Number(n) }, 'Credits updated'); }}>Bonus credits</Button>
              <Button onClick={() => act({ action: 'reset-usage', uid: open.id }, "Today's usage reset", "Reset today's chat and tool counters?")}>Reset today</Button>
            </div>

            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Access</h3>
            <div className="mb-5 flex flex-wrap gap-2">
              {suspended(open) || data?.members.find((m) => m.id === open.id && suspended(m))
                ? <Button onClick={() => act({ action: 'unsuspend', uid: open.id }, 'Account restored')}>Restore sign-in</Button>
                : <Button tone="danger" onClick={() => act({ action: 'suspend', uid: open.id }, 'Account suspended', `Suspend ${open.email}? They cannot sign in until restored (open sessions end within the hour).`)}>Suspend account</Button>}
            </div>

            {data?.detail && (
              <>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Growth</h3>
                <p className="mb-4 text-sm text-slate-700">{data.detail.growth ? `${fmtInt(data.detail.growth.credits)} credits · streak ${data.detail.growth.streak} (best ${data.detail.growth.longest_streak}) · code ${data.detail.growth.referral_code}` : 'No activity yet.'}</p>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Payments</h3>
                {data.detail.payments.length === 0 ? <p className="mb-4 text-sm text-slate-500">None.</p> : (
                  <ul className="mb-4 space-y-1 text-sm">{data.detail.payments.map((p) => <li key={p.paymentId} className="flex justify-between gap-2"><span>{p.plan} / {p.period} · {fmtDate(p.createdAt)}</span><span className="tabular-nums">{fmtMoney(p.amount, p.currency)} <Pill tone={p.status === 'paid' ? 'green' : 'amber'}>{p.status}</Pill></span></li>)}</ul>
                )}
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Recent usage</h3>
                {data.detail.usage.length === 0 ? <p className="text-sm text-slate-500">None.</p> : (
                  <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">{data.detail.usage.map((u, i) => <li key={i} className="flex justify-between"><span>{u.day} · {u.kind}</span><span className="tabular-nums">{u.count}</span></li>)}</ul>
                )}
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
