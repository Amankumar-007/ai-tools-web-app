'use client';

import { useState } from 'react';
import { fmtDate, Notice, Pill, SectionHeader, Table, useAdminData } from './ui';

interface Entry { id?: string | number; at: string; actor: string; action: string; target: string | null; ip: string | null; details: Record<string, unknown> | null }

const tone = (action: string) => (action.includes('failed') || action.includes('locked') ? 'red' : action.startsWith('login') || action.startsWith('gate') ? 'green' : action.includes('delete') || action.includes('ban') || action.includes('suspend') ? 'amber' : 'slate');

export default function Audit() {
  const [action, setAction] = useState('');
  const { data, error, loading, reload } = useAdminData<{ entries: Entry[]; store: string; error?: string }>(`/api/admin/audit${action ? `?action=${action}` : ''}`);
  return (
    <div>
      <SectionHeader title="Audit log" description="Admin sign-ins (good and bad), lockouts, keyword use, and every change made from this dashboard. Append-only." onRefresh={reload} loading={loading}>
        <select value={action} onChange={(e) => setAction(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100">
          <option value="">All events</option>
          <option value="login.success">Sign-ins</option>
          <option value="login.failed">Failed sign-ins</option>
          <option value="login.locked">Lockouts</option>
          <option value="gate.opened">Keyword used</option>
        </select>
      </SectionHeader>
      {(error || data?.error) && <Notice tone="error">{error || data?.error}</Notice>}
      {data?.store === 'none' && <Notice tone="warn">No audit store: entries only go to the server log. Set SUPABASE_SERVICE_ROLE_KEY and run supabase-community.sql.</Notice>}
      {data?.store === 'dev-file' && <Notice tone="info">Local development store (.data/admin-audit-dev.json).</Notice>}
      <Table head={['When', 'Who', 'Event', 'Target', 'IP', 'Details']} empty={data?.entries.length === 0}>
        {data?.entries.map((e, i) => (
          <tr key={e.id ?? i}>
            <td className="px-4 py-3 whitespace-nowrap text-slate-600">{fmtDate(e.at, true)}</td>
            <td className="px-4 py-3">{e.actor}</td>
            <td className="px-4 py-3"><Pill tone={tone(e.action)}>{e.action}</Pill></td>
            <td className="max-w-[200px] truncate px-4 py-3 font-mono text-xs text-slate-600" title={e.target ?? ''}>{e.target ?? '—'}</td>
            <td className="px-4 py-3 font-mono text-xs text-slate-500">{e.ip ?? '—'}</td>
            <td className="max-w-[260px] truncate px-4 py-3 font-mono text-[11px] text-slate-500" title={e.details ? JSON.stringify(e.details) : ''}>{e.details ? JSON.stringify(e.details) : ''}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
