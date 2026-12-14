'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button, fmtDate, fmtInt, fmtMoney, NotConfigured, Notice, Pill, SearchBox, SectionHeader, Stagger, Stat, Table, useAdminData } from './ui';

interface Payment { paymentId: string; orderId: string; uid: string; email: string | null; plan: string; period: string; amount: number; currency: string; periodStart: number; periodEnd: number; status: string; applied: boolean; createdAt: string }
interface PaymentsData { configured: boolean; billingReady: boolean; payments: Payment[] }

function csv(rows: Payment[]) {
  const head = ['created_at', 'payment_id', 'order_id', 'email', 'plan', 'period', 'amount', 'currency', 'status', 'period_end'];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((p) => [p.createdAt, p.paymentId, p.orderId, p.email, p.plan, p.period, (p.amount / 100).toFixed(2), p.currency, p.status, new Date(p.periodEnd * 1000).toISOString()].map(esc).join(','));
  const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `payments-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Payments() {
  const { data, error, loading, reload } = useAdminData<PaymentsData>('/api/admin/payments');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const rows = useMemo(() => (data?.payments ?? []).filter((p) => (status === 'all' || p.status === status) && (!q || `${p.email} ${p.paymentId} ${p.orderId}`.toLowerCase().includes(q.toLowerCase()))), [data, q, status]);
  const paid = (data?.payments ?? []).filter((p) => p.status === 'paid');
  const currency = paid[0]?.currency ?? 'inr';
  const now = Date.now() / 1000;

  return (
    <div>
      <SectionHeader title="Payments" description="The Razorpay payment ledger (source of truth for paid plans). Read-only: refunds are made in Razorpay and arrive by webhook." onRefresh={reload} loading={loading}>
        <SearchBox value={q} onChange={setQ} placeholder="Email, payment or order id" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100">
          <option value="all">All</option><option value="paid">Paid</option><option value="refunded">Refunded</option><option value="superseded">Superseded</option>
        </select>
        <Button onClick={() => csv(rows)} disabled={!rows.length}><Download className="h-3.5 w-3.5" /> CSV</Button>
      </SectionHeader>
      {error && <Notice tone="error">{error}</Notice>}
      {data && !data.configured && <NotConfigured what="The payment ledger" />}
      {data && !data.billingReady && <Notice tone="info">Billing is switched off until the Razorpay keys are set (GROWTH.md).</Notice>}

      <Stagger className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Taken (all time)" display={fmtMoney(paid.filter((p) => p.currency === currency).reduce((n, p) => n + p.amount, 0), currency)} sub={`${fmtInt(paid.length)} paid purchases`} />
        <Stat label="Active paid periods" display={fmtInt(paid.filter((p) => p.periodEnd > now).length)} />
        <Stat label="Refunded" display={fmtInt((data?.payments ?? []).filter((p) => p.status === 'refunded').length)} />
        <Stat label="Not yet applied" display={fmtInt((data?.payments ?? []).filter((p) => p.status === 'paid' && !p.applied).length)} sub="should be 0; the webhook retries" />
      </Stagger>

      <Table head={['Date', 'Member', 'Plan', 'Amount', 'Period ends', 'Status', 'Payment id']} empty={data?.configured && rows.length === 0}>
        {rows.map((p) => (
          <tr key={p.paymentId}>
            <td className="px-4 py-3 whitespace-nowrap text-slate-600">{fmtDate(p.createdAt, true)}</td>
            <td className="px-4 py-3">{p.email ?? <span className="font-mono text-xs">{p.uid}</span>}</td>
            <td className="px-4 py-3 capitalize">{p.plan} / {p.period}</td>
            <td className="px-4 py-3 tabular-nums">{fmtMoney(p.amount, p.currency)}</td>
            <td className="px-4 py-3 text-slate-600">{fmtDate(p.periodEnd)}</td>
            <td className="px-4 py-3"><Pill tone={p.status === 'paid' ? 'green' : p.status === 'refunded' ? 'red' : 'amber'}>{p.status}</Pill>{!p.applied && p.status === 'paid' && <span className="ml-1"><Pill tone="amber">pending</Pill></span>}</td>
            <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.paymentId}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
