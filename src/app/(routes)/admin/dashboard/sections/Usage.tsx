'use client';

import { motion } from 'framer-motion';
import { fmtInt, riseItem, Stagger, NotConfigured, Notice, Pill, SectionHeader, Table, useAdminData } from './ui';

interface Row { uid: string; email: string | null; plan: 'free' | 'pro' | 'premium'; chat: number; tool: number; chatLimit: number; toolLimit: number }
interface UsageData { configured: boolean; day?: string; limits: Record<string, { chatPerDay: number; toolPerDay: number; burstMultiplier: number }>; today: Row[]; top30d: Row[] }

function Meter({ used, limit }: { used: number; limit: number }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 rounded-full bg-slate-100"><div className={`h-1.5 rounded-full ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-[#257de0]'}`} style={{ width: `${pct}%` }} /></div>
      <span className="text-xs tabular-nums text-slate-600">{fmtInt(used)} / {fmtInt(limit)}</span>
    </div>
  );
}

export default function Usage() {
  const { data, error, loading, reload } = useAdminData<UsageData>('/api/admin/usage');
  return (
    <div>
      <SectionHeader title="Usage and quotas" description="Daily AI allowance per plan (resets at midnight IST) and who is using it. Limits live in src/lib/billing/plans.ts or PLAN_* env vars." onRefresh={reload} loading={loading} />
      {error && <Notice tone="error">{error}</Notice>}
      {data && !data.configured && <NotConfigured what="Usage data" />}

      {data && (
        <Stagger className="mb-5 grid gap-4 sm:grid-cols-3">
          {Object.entries(data.limits).map(([plan, l]) => (
            <motion.div variants={riseItem} whileHover={{ y: -3 }} key={plan} className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_12px_32px_-18px_rgba(16,24,40,0.18)]">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{plan}</p>
              <p className="mt-1 text-sm text-slate-800"><b className="tabular-nums">{fmtInt(l.chatPerDay)}</b> chats · <b className="tabular-nums">{fmtInt(l.toolPerDay)}</b> tool runs a day</p>
              <p className="text-xs text-slate-500">burst ×{l.burstMultiplier} on per-minute limits</p>
            </motion.div>
          ))}
        </Stagger>
      )}

      <h2 className="mb-2 text-sm font-semibold text-slate-900">Today {data?.day ? `(${data.day})` : ''}</h2>
      <Table head={['Member', 'Plan', 'Chat', 'Tools']} empty={data?.configured && data.today.length === 0}>
        {data?.today.map((r) => (
          <tr key={r.uid}>
            <td className="px-4 py-3">{r.email ?? <span className="font-mono text-xs">{r.uid}</span>}</td>
            <td className="px-4 py-3"><Pill tone={r.plan === 'free' ? 'slate' : r.plan === 'pro' ? 'blue' : 'violet'}>{r.plan}</Pill></td>
            <td className="px-4 py-3"><Meter used={r.chat} limit={r.chatLimit} /></td>
            <td className="px-4 py-3"><Meter used={r.tool} limit={r.toolLimit} /></td>
          </tr>
        ))}
      </Table>

      <h2 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Heaviest users, last 30 days</h2>
      <Table head={['Member', 'Plan', 'Chat messages', 'Tool runs']} empty={data?.configured && data.top30d.length === 0}>
        {data?.top30d.map((r) => (
          <tr key={r.uid}>
            <td className="px-4 py-3">{r.email ?? <span className="font-mono text-xs">{r.uid}</span>}</td>
            <td className="px-4 py-3 capitalize">{r.plan}</td>
            <td className="px-4 py-3 tabular-nums">{fmtInt(r.chat)}</td>
            <td className="px-4 py-3 tabular-nums">{fmtInt(r.tool)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
