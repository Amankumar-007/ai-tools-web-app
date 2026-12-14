'use client';

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Info, Loader2, RefreshCw, Search } from 'lucide-react';

/** Every admin call: same-origin cookie + the CSRF header the middleware requires on writes. */
export async function adminFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Admin-CSRF', '1');
  if (init.body && typeof init.body === 'string') headers.set('Content-Type', 'application/json');
  const res = await fetch(url, { ...init, headers, credentials: 'same-origin', cache: 'no-store' });
  if (res.status === 404 && url.startsWith('/api/admin/')) {
    // Session gone (expired or signed out elsewhere): leave the admin area.
    window.location.assign('/');
  }
  return res;
}

export function useAdminData<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch(url);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setError(body.error || `Request failed (${res.status})`);
      else setData(body as T);
    } catch {
      setError('Network error.');
    }
    setLoading(false);
  }, [url]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, loading, reload: load };
}

export async function postAction(url: string, body: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await adminFetch(url, { method: 'POST', body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true } : { ok: false, error: data.error || `Failed (${res.status})` };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

// ── Formatting ──────────────────────────────────────────────────────

export const fmtInt = (n: number | null | undefined) => (n == null ? '—' : Math.round(n).toLocaleString('en-IN'));
export function fmtMoney(minor: number, currency = 'inr') {
  return new Intl.NumberFormat(currency === 'inr' ? 'en-IN' : 'en-US', { style: 'currency', currency: currency.toUpperCase(), maximumFractionDigits: 0 }).format(minor / 100);
}
export function fmtDate(value: string | number | null | undefined, withTime = false) {
  if (value == null || value === '') return '—';
  const d = typeof value === 'number' ? new Date(value * 1000) : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', withTime ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric' });
}
export function timeAgo(value: string) {
  const s = Math.max(1, Math.floor((Date.now() - Date.parse(value)) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** Percent change of the last `n` days against the `n` before them; null when there is nothing to compare. */
export function trend(series: number[], n = 7): number | null {
  if (series.length < n * 2) return null;
  const now = series.slice(-n).reduce((a, b) => a + b, 0);
  const before = series.slice(-n * 2, -n).reduce((a, b) => a + b, 0);
  if (before === 0) return null; // nothing to compare against (also hides 0% on empty data)
  return ((now - before) / before) * 100;
}

// ── Motion ──────────────────────────────────────────────────────────

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Children fade and rise in one after another. */
export function Stagger({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } }}>
      {children}
    </motion.div>
  );
}

export const riseItem = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE } },
};

export function Rise({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

/** Counts up to `value` (ease-out, ~0.9 s). Instantly shows the value for people who prefer less motion. */
export function CountUp({ value, format = fmtInt }: { value: number | null | undefined; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (value == null) return;
    if (reduce) { setShown(value); return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce]);
  if (value == null) return <>—</>;
  return <>{format(shown)}</>;
}

// ── Building blocks ─────────────────────────────────────────────────

const SURFACE = 'rounded-3xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(16,24,40,0.10)]';

export function Card({ title, action, children, className = '', delay = 0 }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.section className={`${SURFACE} ${className}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: EASE, delay }}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-6 pt-4">{children}</div>
    </motion.section>
  );
}

export function TrendPill({ value }: { value: number | null | undefined }) {
  if (value == null || !Number.isFinite(value)) return null;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${up ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`} title="Last 7 days against the 7 before">
      <Icon className="h-3 w-3" aria-hidden />{Math.abs(value).toFixed(1)}%
      <span className="sr-only">{up ? 'up' : 'down'} on last week</span>
    </span>
  );
}

export function Stat({ label, value, display, sub, icon, delta, onDetails }: { label: string; value?: number | null; display?: ReactNode; sub?: ReactNode; icon?: ReactNode; delta?: number | null; onDetails?: () => void }) {
  // With onDetails the card gets the footer strip: context on the left, "Details →" on the right.
  if (onDetails) {
    return (
      <motion.div variants={riseItem} whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} className={`${SURFACE} group flex flex-col overflow-hidden transition-shadow hover:shadow-[0_1px_2px_rgba(16,24,40,0.04),0_20px_40px_-18px_rgba(22,131,245,0.30)]`}>
        <div className="flex-1 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-600">{label}</span>
            <span className="text-slate-300 transition-colors group-hover:text-blue-500">{icon}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <span className="text-[32px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">{display ?? <CountUp value={value} />}</span>
            {delta !== undefined && <TrendPill value={delta} />}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
          <span className="truncate text-xs text-slate-500">{sub}</span>
          <button onClick={onDetails} className="group/btn inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-600 shadow-sm transition hover:border-blue-500 hover:bg-blue-50 active:scale-[0.96]">
            Details <ArrowRight className="h-3 w-3 transition-transform group-hover/btn:translate-x-0.5" aria-hidden />
          </button>
        </div>
      </motion.div>
    );
  }
  return (
    <motion.div variants={riseItem} whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} className={`${SURFACE} group p-5 transition-shadow hover:shadow-[0_1px_2px_rgba(16,24,40,0.04),0_20px_40px_-18px_rgba(22,131,245,0.28)]`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-medium text-slate-500">{label}</span>
        {delta !== undefined ? <TrendPill value={delta} /> : <span className="text-slate-300 transition-colors group-hover:text-blue-500">{icon}</span>}
      </div>
      <div className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-slate-900 tabular-nums">{display ?? <CountUp value={value} />}</div>
      {sub && <div className="mt-1 text-xs text-slate-400">{sub}</div>}
    </motion.div>
  );
}

// ── Heatmap: one blue hue, light → dark, cells pop in one after another ──

const HEAT = ['#eef5ff', '#cfe3fd', '#a5cdfb', '#5aa6f7', '#1683f5', '#0b5fc4'];

/** Calendar of the last 28 days (4 weeks × 7 days). Darker = more. Hover shows the exact number. */
export function Heatmap({ days, unit }: { days: { day: string; value: number }[]; unit: string }) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const cells = days.slice(-28);
  while (cells.length < 28) cells.unshift({ day: '', value: 0 });
  const max = Math.max(1, ...cells.map((c) => c.value));
  const level = (v: number) => (v <= 0 ? 0 : Math.min(5, 1 + Math.floor((v / max) * 4.999)));
  const weekday = (d: string) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }) : '');
  const h = hover == null ? null : cells[hover];
  return (
    <div>
      <div className="grid grid-cols-[auto_repeat(7,minmax(0,1fr))] items-center gap-1.5">
        <span />
        {cells.slice(0, 7).map((c, i) => <span key={i} className="text-center text-[10px] font-medium text-slate-400">{weekday(c.day).slice(0, 2)}</span>)}
        {[0, 1, 2, 3].map((row) => (
          <Fragment key={row}>
            <span className="pr-1 text-right text-[10px] tabular-nums text-slate-400">{cells[row * 7].day ? shortDay(cells[row * 7].day) : ''}</span>
            {cells.slice(row * 7, row * 7 + 7).map((c, col) => {
              const i = row * 7 + col;
              return (
                <motion.button
                  key={i}
                  type="button"
                  aria-label={c.day ? `${shortDay(c.day)}: ${fmtInt(c.value)} ${unit}` : 'no data'}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.08 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24, delay: reduce ? 0 : (row + col) * 0.035 }}
                  className={`aspect-square w-full rounded-lg outline-none ring-blue-300 focus-visible:ring-2 ${hover === i ? 'ring-2 ring-offset-1' : ''}`}
                  style={{ background: HEAT[level(c.value)] }}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
      <div className="mt-3 flex min-h-[20px] items-center justify-between gap-2 text-[11px] text-slate-400">
        <AnimatePresence mode="wait">
          <motion.span key={h?.day ?? 'none'} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
            {h?.day ? <><b className="text-slate-700">{fmtInt(h.value)}</b> {unit} on {shortDay(h.day)}</> : 'Hover a day'}
          </motion.span>
        </AnimatePresence>
        <span className="flex items-center gap-1" aria-hidden>Less {HEAT.map((c) => <span key={c} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />)} More</span>
      </div>
    </div>
  );
}

export function SectionHeader({ title, description, onRefresh, loading, children }: { title: string; description?: string; onRefresh?: () => void; loading?: boolean; children?: ReactNode }) {
  return (
    <div className={`${title ? 'mb-6' : ''} flex flex-wrap items-end justify-between gap-3`}>
      {title && (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {onRefresh && (
          <button onClick={onRefresh} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-700 active:scale-[0.97]" aria-label="Refresh">
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Refresh
          </button>
        )}
      </div>
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error'; children: ReactNode }) {
  const styles = { info: 'border-blue-100 bg-blue-50/70 text-blue-900', warn: 'border-amber-200/70 bg-amber-50/80 text-amber-900', error: 'border-rose-200 bg-rose-50 text-rose-900' }[tone];
  const Icon = tone === 'info' ? Info : AlertTriangle;
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className={`mb-4 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </motion.div>
  );
}

export function NotConfigured({ what }: { what: string }) {
  return (
    <Notice tone="warn">
      {what} needs the Supabase service role. Set <code className="rounded bg-white/70 px-1">SUPABASE_SERVICE_ROLE_KEY</code> on the server and run the SQL files (see SECURITY.md, &ldquo;Admin and community&rdquo;).
    </Notice>
  );
}

export function Pill({ tone = 'slate', children }: { tone?: 'slate' | 'green' | 'amber' | 'red' | 'blue' | 'violet'; children: ReactNode }) {
  const styles = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-800',
    red: 'bg-rose-50 text-rose-700',
    blue: 'bg-sky-50 text-sky-700',
    violet: 'bg-blue-50 text-blue-700',
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles}`}>{children}</span>;
}

export function Button({ children, onClick, tone = 'default', disabled, title }: { children: ReactNode; onClick?: () => void; tone?: 'default' | 'danger' | 'primary'; disabled?: boolean; title?: string }) {
  const styles = {
    default: 'border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:text-blue-700',
    danger: 'border-rose-200 bg-white text-rose-600 hover:bg-rose-50',
    primary: 'border-transparent bg-blue-600 text-white hover:bg-blue-700',
  }[tone];
  return (
    <button type="button" title={title} disabled={disabled} onClick={onClick} className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium shadow-sm transition active:scale-[0.96] disabled:opacity-50 ${styles}`}>
      {children}
    </button>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex w-64 max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-100">
      <Search className="h-4 w-4 text-slate-400" aria-hidden />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
    </label>
  );
}

export function Select({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100">
      {children}
    </select>
  );
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className={`${SURFACE} overflow-x-auto`}>
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <tr className="border-b border-slate-100">{head.map((h, i) => <th key={i} className="whitespace-nowrap px-5 py-3.5">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100/80 [&>tr]:transition-colors [&>tr:hover]:bg-blue-50/40">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-12 text-center text-sm text-slate-400">Nothing here yet.</p>}
    </motion.div>
  );
}

/** Segmented control with a sliding highlight. */
export function Segmented<T extends string>({ id, value, options, onChange }: { id: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="relative flex rounded-xl bg-slate-100/80 p-1" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)} className={`relative z-10 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${value === o.value ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'}`}>
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ── Charts: one axis, soft rounded bars on a pale track, recessive grid, tooltip on hover ──

export const BLUE = '#1683f5';
export const BLUE_SOFT = '#a5cdfb';
const TRACK = '#eef5ff';
const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function ChartTip({ active, payload, label, money }: { active?: boolean; payload?: { name?: string; value?: number; color?: string; fill?: string }[]; label?: string; money?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-xl">
      <p className="mb-1 font-medium text-slate-300">{label ? shortDay(String(label)) : ''}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 tabular-nums">
          <span className="h-2 w-2 rounded-full" style={{ background: p.fill || p.color }} aria-hidden />
          {p.name}: <b>{money ? fmtMoney(Number(p.value), money) : fmtInt(Number(p.value))}</b>
        </p>
      ))}
    </div>
  );
}

export function DayBars({ data, series, height = 240, money }: { data: Record<string, number | string>[]; series: { key: string; name: string }[]; height?: number; money?: string }) {
  const reduce = useReducedMotion();
  const stacked = series.length > 1;
  const colors = [BLUE, BLUE_SOFT];
  return (
    <div>
      {stacked && (
        <ul className="mb-3 flex gap-4 text-xs text-slate-600">
          {series.map((s, i) => <li key={s.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px]" style={{ background: colors[i] }} aria-hidden />{s.name}</li>)}
        </ul>
      )}
      <div style={{ height }} role="img" aria-label={`Bar chart of ${series.map((s) => s.name).join(' and ')} per day`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="#f1f5f9" strokeDasharray="4 4" />
            <XAxis dataKey="day" tickFormatter={shortDay} tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} dy={6} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} width={money ? 64 : 34} allowDecimals={false} tickFormatter={(v) => (money ? fmtMoney(Number(v), money) : String(v))} />
            <Tooltip cursor={{ fill: 'rgba(22,131,245,0.06)', radius: 8 }} content={<ChartTip money={money} />} />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                stackId={stacked ? 'a' : undefined}
                fill={colors[i % colors.length]}
                stroke="#ffffff"
                strokeWidth={stacked ? 2 : 0}
                background={i === 0 ? { fill: TRACK, radius: 8 } : undefined}
                radius={i === series.length - 1 ? [8, 8, 0, 0] : [0, 0, 0, 0]}
                maxBarSize={26}
                activeBar={{ fill: i === 0 ? '#0b5fc4' : '#5aa6f7' }}
                isAnimationActive={!reduce}
                animationDuration={900}
                animationEasing="ease-out"
                animationBegin={i * 120}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const DONUT = ['#1683f5', '#00b894', '#f47230'];

/** Donut with the numbers written next to it (identity never by colour alone). */
export function Donut({ rows, centerLabel }: { rows: { label: string; value: number }[]; centerLabel: string }) {
  const reduce = useReducedMotion();
  const total = rows.reduce((n, r) => n + r.value, 0);
  const data = total ? rows : [{ label: 'none', value: 1 }];
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="68%" outerRadius="100%" paddingAngle={total ? 3 : 0} cornerRadius={8} stroke="none" isAnimationActive={!reduce} animationDuration={1000} animationEasing="ease-out">
              {data.map((r, i) => <Cell key={r.label} fill={total ? DONUT[i % DONUT.length] : '#f1f5f9'} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums text-slate-900"><CountUp value={total} /></span>
          <span className="text-[11px] text-slate-400">{centerLabel}</span>
        </div>
      </div>
      <ul className="w-full space-y-3">
        {rows.map((r, i) => (
          <li key={r.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: DONUT[i % DONUT.length] }} aria-hidden />{r.label}</span>
            <span className="tabular-nums text-slate-900"><b>{fmtInt(r.value)}</b> <span className="text-slate-400">· {total ? Math.round((r.value / total) * 100) : 0}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal share bars, labelled directly, that grow in. */
export function ShareBars({ rows }: { rows: { label: string; value: number }[] }) {
  const total = rows.reduce((n, r) => n + r.value, 0) || 1;
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between text-xs"><span className="font-medium text-slate-700">{r.label}</span><span className="tabular-nums text-slate-500">{fmtInt(r.value)} · {Math.round((r.value / total) * 100)}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-blue-50">
            <motion.div className="h-2 rounded-full bg-blue-500" initial={{ width: 0 }} animate={{ width: `${(r.value / total) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.08 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
