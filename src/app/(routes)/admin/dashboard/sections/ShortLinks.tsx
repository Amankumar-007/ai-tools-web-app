'use client';

import { useEffect, useState } from 'react';
import { Button, fmtDate, fmtInt, NotConfigured, Notice, Pill, postAction, SearchBox, SectionHeader, Table, useAdminData } from './ui';

interface Link { code: string; url: string; userId: string; email: string | null; createdAt: string; clicks: number; lastClick: string | null; disabled: boolean }

export default function ShortLinks({ toast }: { toast: (msg: string) => void }) {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => { const t = setTimeout(() => setQuery(q), 300); return () => clearTimeout(t); }, [q]);
  const { data, error, loading, reload } = useAdminData<{ configured: boolean; links: Link[] }>(`/api/admin/short-links?q=${encodeURIComponent(query)}`);

  const act = async (action: string, code: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    const r = await postAction('/api/admin/short-links', { action, code });
    toast(r.ok ? `Link ${action}d` : r.error || 'Failed');
    if (r.ok) reload();
  };

  return (
    <div>
      <SectionHeader title="Short links" description="Every link made with the URL shortener. Disable a link to stop it redirecting (abuse, phishing)." onRefresh={reload} loading={loading}>
        <SearchBox value={q} onChange={setQ} placeholder="Code or destination" />
      </SectionHeader>
      {error && <Notice tone="error">{error}</Notice>}
      {data && !data.configured && <NotConfigured what="Short links" />}
      <Table head={['Code', 'Destination', 'Owner', 'Clicks', 'Created', 'Status', '']} empty={data?.configured && data.links.length === 0}>
        {data?.links.map((l) => (
          <tr key={l.code}>
            <td className="px-4 py-3 font-mono text-xs"><a href={`/s/${l.code}`} target="_blank" rel="noopener noreferrer" className="text-sky-700 hover:underline">/s/{l.code}</a></td>
            <td className="max-w-[280px] truncate px-4 py-3 text-slate-600" title={l.url}>{l.url}</td>
            <td className="px-4 py-3 text-slate-600">{l.email ?? '—'}</td>
            <td className="px-4 py-3 tabular-nums">{fmtInt(l.clicks)}<p className="text-[11px] text-slate-400">{l.lastClick ? `last ${fmtDate(l.lastClick)}` : 'never clicked'}</p></td>
            <td className="px-4 py-3 text-slate-600">{fmtDate(l.createdAt)}</td>
            <td className="px-4 py-3">{l.disabled ? <Pill tone="red">Disabled</Pill> : <Pill tone="green">Live</Pill>}</td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-1.5">
                {l.disabled ? <Button onClick={() => act('enable', l.code)}>Enable</Button> : <Button onClick={() => act('disable', l.code)}>Disable</Button>}
                <Button tone="danger" onClick={() => act('delete', l.code, `Delete /s/${l.code} for good?`)}>Delete</Button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
