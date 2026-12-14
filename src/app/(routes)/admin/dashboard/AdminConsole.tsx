'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import {
  Bell, Bot, DatabaseZap, Gauge, History, LayoutGrid, Link2, LogOut, Menu, MessageCircleHeart, PanelLeftClose, PanelLeftOpen, RadioTower, Search, Shapes, UsersRound, Wallet, X,
} from 'lucide-react';
import type { Tool } from '@/app/(routes)/ai-tools/AIToolsDirectoryClient';
import { avatarUrl } from '@/lib/community/avatar';
import type { LegacySection } from './AdminDashboardClient';
import { adminFetch, EASE } from './sections/ui';

const loading = () => (
  <div className="space-y-4" aria-label="Loading">
    <div className="h-8 w-48 animate-pulse rounded-xl bg-slate-200/70" />
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-white" />)}</div>
    <div className="h-80 animate-pulse rounded-3xl bg-white" />
  </div>
);
const Overview = dynamic(() => import('./sections/Overview'), { loading });
const Members = dynamic(() => import('./sections/Members'), { loading });
const Payments = dynamic(() => import('./sections/Payments'), { loading });
const Usage = dynamic(() => import('./sections/Usage'), { loading });
const ShortLinks = dynamic(() => import('./sections/ShortLinks'), { loading });
const Community = dynamic(() => import('./sections/Community'), { loading });
const Audit = dynamic(() => import('./sections/Audit'), { loading });
const Legacy = dynamic(() => import('./AdminDashboardClient'), { loading });

type SectionId = 'overview' | 'members' | 'payments' | 'usage' | 'links' | 'community' | 'audit' | 'tools' | 'categories' | 'live' | 'system';
type Tint = 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'sky' | 'orange' | 'teal' | 'green' | 'indigo' | 'slate';
type NavItem = { id: SectionId; label: string; icon: ComponentType<{ className?: string }>; keywords: string; tint: Tint };

// Full class names (Tailwind only ships classes it can see written out): soft tile, and solid when active.
const TILE: Record<Tint, { soft: string; solid: string }> = {
  blue: { soft: 'bg-blue-50 text-blue-600', solid: 'bg-blue-600 text-white shadow-blue-500/40' },
  violet: { soft: 'bg-violet-50 text-violet-600', solid: 'bg-violet-600 text-white shadow-violet-500/40' },
  emerald: { soft: 'bg-emerald-50 text-emerald-600', solid: 'bg-emerald-600 text-white shadow-emerald-500/40' },
  amber: { soft: 'bg-amber-50 text-amber-600', solid: 'bg-amber-500 text-white shadow-amber-500/40' },
  rose: { soft: 'bg-rose-50 text-rose-500', solid: 'bg-rose-500 text-white shadow-rose-500/40' },
  sky: { soft: 'bg-sky-50 text-sky-600', solid: 'bg-sky-500 text-white shadow-sky-500/40' },
  orange: { soft: 'bg-orange-50 text-orange-600', solid: 'bg-orange-500 text-white shadow-orange-500/40' },
  teal: { soft: 'bg-teal-50 text-teal-600', solid: 'bg-teal-600 text-white shadow-teal-500/40' },
  green: { soft: 'bg-green-50 text-green-600', solid: 'bg-green-600 text-white shadow-green-500/40' },
  indigo: { soft: 'bg-indigo-50 text-indigo-600', solid: 'bg-indigo-600 text-white shadow-indigo-500/40' },
  slate: { soft: 'bg-slate-100 text-slate-600', solid: 'bg-slate-800 text-white shadow-slate-500/40' },
};

const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Business', items: [
    { id: 'overview', label: 'Dashboard', icon: LayoutGrid, tint: 'blue', keywords: 'overview stats charts home' },
    { id: 'members', label: 'Members & plans', icon: UsersRound, tint: 'violet', keywords: 'users accounts plan pro premium ban suspend credits' },
    { id: 'payments', label: 'Payments', icon: Wallet, tint: 'emerald', keywords: 'razorpay revenue ledger refunds money' },
    { id: 'usage', label: 'Usage & quotas', icon: Gauge, tint: 'amber', keywords: 'limits ai chat tools quota' },
  ] },
  { group: 'Content', items: [
    { id: 'community', label: 'Community', icon: MessageCircleHeart, tint: 'rose', keywords: 'blog posts moderation feed comments' },
    { id: 'links', label: 'Short links', icon: Link2, tint: 'sky', keywords: 'url shortener redirect' },
    { id: 'tools', label: 'AI tools catalog', icon: Bot, tint: 'orange', keywords: 'directory add edit tool' },
    { id: 'categories', label: 'Categories', icon: Shapes, tint: 'teal', keywords: 'taxonomy' },
  ] },
  { group: 'System', items: [
    { id: 'live', label: 'Live visitors', icon: RadioTower, tint: 'green', keywords: 'realtime sessions online' },
    { id: 'audit', label: 'Audit log', icon: History, tint: 'indigo', keywords: 'security logins history events' },
    { id: 'system', label: 'Database & sync', icon: DatabaseZap, tint: 'slate', keywords: 'supabase sync settings' },
  ] },
];
const ITEMS = NAV.flatMap((g) => g.items);
const IDS = ITEMS.map((i) => i.id);

function SectionSearch({ onPick }: { onPick: (id: SectionId) => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? ITEMS.filter((i) => `${i.label} ${i.keywords}`.toLowerCase().includes(s)) : ITEMS;
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); ref.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pick = (id: SectionId) => { onPick(id); setQ(''); setOpen(false); ref.current?.blur(); };

  return (
    <div className="relative w-full max-w-md">
      <label className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-white px-4 py-2.5 shadow-sm transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-100">
        <Search className="h-4 w-4 text-slate-400" aria-hidden />
        <input
          ref={ref}
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === 'Enter' && hits[active]) pick(hits[active].id);
            else if (e.key === 'Escape') { setOpen(false); ref.current?.blur(); }
          }}
          placeholder="Search sections…"
          aria-label="Search dashboard sections"
          className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
        <span className="hidden items-center gap-1 sm:flex" aria-hidden><kbd className="rounded-md border border-slate-200 bg-slate-50 px-1.5 text-[10px] font-medium text-slate-500">Ctrl</kbd><kbd className="rounded-md border border-slate-200 bg-slate-50 px-1.5 text-[10px] font-medium text-slate-500">K</kbd></span>
      </label>
      <AnimatePresence>
        {open && hits.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.18, ease: EASE }}
            className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200/70 bg-white p-1.5 shadow-xl"
          >
            {hits.map(({ id, label, icon: Icon }, i) => (
              <li key={id}>
                <button onMouseDown={(e) => { e.preventDefault(); pick(id); }} onMouseEnter={() => setActive(i)} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors ${i === active ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}>
                  <Icon className="h-4 w-4" /> {label}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminConsole({ initialTools, adminUser }: { initialTools: Tool[]; adminUser: { email: string; name: string; role: string } }) {
  const [section, setSection] = useState<SectionId>('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [badges, setBadges] = useState<{ members?: number; community?: number; hidden?: number }>({});

  useEffect(() => {
    setCollapsed(localStorage.getItem('tomato-admin-collapsed') === '1');
    // Small numbers next to menu items; quietly skipped if the overview cannot be read.
    adminFetch('/api/admin/overview')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setBadges({ members: d.users?.new7d, community: d.community?.postsToday, hidden: d.community?.hiddenPosts }))
      .catch(() => null);
  }, []);
  const toggleCollapsed = () => setCollapsed((c) => { localStorage.setItem('tomato-admin-collapsed', c ? '0' : '1'); return !c; });

  // The section lives in the URL hash so a reload keeps your place (the hash never reaches the server).
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1) as SectionId;
      if (IDS.includes(id)) setSection(id);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  const go = (id: SectionId) => {
    setSection(id);
    setMenuOpen(false);
    history.replaceState(null, '', `#${id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const logout = async () => {
    await adminFetch('/api/admin/auth/logout', { method: 'POST' }).catch(() => null);
    window.location.assign('/');
  };

  const legacy = (s: LegacySection) => <Legacy key={s} initialTools={initialTools} adminUser={adminUser} embedded section={s} />;
  const current = ITEMS.find((i) => i.id === section);
  // A fixed seed: the admin's email is never sent to the avatar service.
  const face = avatarUrl('tomato', 'control-room');

  const badgeFor = (id: SectionId): ReactNode => {
    if (id === 'live') {
      return (
        <span className="relative flex items-center gap-1 rounded-full bg-green-50 px-1.5 py-0.5 text-[10px] font-semibold text-green-700">
          <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-75" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500" /></span>
          Live
        </span>
      );
    }
    const n = id === 'members' ? badges.members : id === 'community' ? badges.community : undefined;
    if (!n) return null;
    return <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white" title={id === 'members' ? 'New this week' : 'Posts today'}>{id === 'members' ? '+' : ''}{n > 99 ? '99+' : n}</span>;
  };

  const sidebar = (layoutGroup: string, mini: boolean) => (
    <nav className="flex h-full flex-col" aria-label="Admin sections">
      <div className={`flex items-center pb-3 pt-5 ${mini ? 'justify-center px-3' : 'gap-2.5 px-5'}`}>
        <motion.div whileHover={{ rotate: [0, -12, 10, -6, 0], scale: 1.08 }} transition={{ duration: 0.6 }} className="relative shrink-0">
          <Image src="/logo-128.webp" alt="Tomato AI" width={36} height={36} priority className="h-9 w-9 drop-shadow-[0_6px_10px_rgba(244,63,94,0.35)]" />
        </motion.div>
        {!mini && (
          <div className="min-w-0 flex-1">
            <p className="font-[Montserrat] text-[19px] font-bold leading-tight tracking-tight"><span className="bg-gradient-to-r from-[#ff512f] to-[#dd2476] bg-clip-text text-transparent">tomato</span><span className="font-light text-slate-800">AI</span></p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Admin console</p>
          </div>
        )}
        {!mini && layoutGroup === 'desk' && (
          <button onClick={toggleCollapsed} aria-label="Collapse menu" title="Collapse menu" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><PanelLeftClose className="h-[18px] w-[18px]" /></button>
        )}
      </div>
      {mini && (
        <button onClick={toggleCollapsed} aria-label="Expand menu" title="Expand menu" className="mx-auto mb-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><PanelLeftOpen className="h-[18px] w-[18px]" /></button>
      )}

      <div className={`mb-2 flex items-center border-b border-slate-100 pb-3 ${mini ? 'mx-3 justify-center' : 'mx-4 gap-3'}`}>
        <div className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={face} alt="" width={40} height={40} referrerPolicy="no-referrer" className="h-10 w-10 rounded-full bg-gradient-to-br from-orange-100 to-rose-100 ring-2 ring-white" />
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-white" title="Signed in" aria-hidden />
        </div>
        {!mini && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{adminUser.name}</p>
            <p className="truncate text-[11px] text-slate-400">{adminUser.email}</p>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV.map((g) => (
          <div key={g.group} className="mb-1">
            {mini ? <div className="mx-auto my-2 h-px w-8 bg-slate-100" aria-hidden /> : <p className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">{g.group}</p>}
            {g.items.map(({ id, label, icon: Icon, tint }) => {
              const on = section === id;
              return (
                <button key={id} onClick={() => go(id)} aria-current={on ? 'page' : undefined} title={mini ? label : undefined} aria-label={mini ? label : undefined}
                  className={`group relative mb-px flex w-full items-center rounded-xl py-1 text-sm transition-colors ${mini ? 'justify-center px-0' : 'gap-3 px-2'} ${on ? 'font-semibold text-slate-900' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
                  {on && (
                    <>
                      <motion.span layoutId={`nav-bg-${layoutGroup}`} className="absolute inset-0 rounded-xl bg-slate-100/80" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                      <motion.span layoutId={`nav-bar-${layoutGroup}`} className="absolute -right-3 top-1 bottom-1 w-[3px] rounded-l-full bg-blue-600" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                    </>
                  )}
                  <span className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 ${on ? TILE[tint].solid + ' shadow-md' : TILE[tint].soft}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  {!mini && <span className="relative flex-1 truncate text-left">{label}</span>}
                  {!mini && <span className="relative">{badgeFor(id)}</span>}
                  {mini && id === 'live' && <span className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-green-500 ring-2 ring-white" aria-hidden />}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="border-t border-slate-100 px-3 pb-3 pt-2">
        <button onClick={logout} title={mini ? 'Log out' : undefined} aria-label="Log out" className={`group mb-2 flex w-full items-center rounded-xl py-1 text-sm text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 ${mini ? 'justify-center' : 'gap-3 px-2'}`}>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 transition group-hover:bg-rose-100"><LogOut className="h-4 w-4" /></span>
          {!mini && 'Log out'}
        </button>
        {!mini && (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-50 via-rose-50 to-white px-3.5 py-2.5 ring-1 ring-rose-100">
            <Image src="/logo-128.webp" alt="" width={56} height={56} className="pointer-events-none absolute -bottom-3 -right-3 h-14 w-14 rotate-12 opacity-30" />
            <p className="text-xs font-semibold text-slate-800">{adminUser.role === 'SUPER_ADMIN' ? 'Owner access' : 'Admin access'}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Session ends 4 h after sign-in</p>
          </div>
        )}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <motion.aside initial={false} animate={{ width: collapsed ? 84 : 256 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }} className="fixed inset-y-0 left-0 z-30 hidden overflow-hidden border-r border-slate-200/80 bg-white lg:block">{sidebar('desk', collapsed)}</motion.aside>

      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <motion.div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} />
            <motion.aside className="absolute inset-y-3 left-3 w-72 overflow-hidden rounded-3xl bg-white shadow-2xl" initial={{ x: -320 }} animate={{ x: 0 }} exit={{ x: -320 }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
              {sidebar('mobile', false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className={`transition-[padding] duration-300 ease-out ${collapsed ? 'lg:pl-[84px]' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-20 flex items-center gap-3 bg-[#f7f8fa]/80 px-4 py-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-sm lg:hidden"><Menu className="h-5 w-5" /></button>
          <SectionSearch onPick={go} />
          <div className="ml-auto flex items-center gap-2">
            <a href="/" target="_blank" rel="noopener noreferrer" className="hidden items-center gap-2 rounded-2xl border border-slate-200/70 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-rose-200 hover:text-rose-600 sm:flex">
              <Image src="/logo-128.webp" alt="" width={18} height={18} className="h-[18px] w-[18px]" /> View site
            </a>
            <motion.button whileTap={{ scale: 0.92 }} onClick={() => go('audit')} aria-label="Security events (audit log)" className="relative rounded-2xl border border-slate-200/70 bg-white p-2.5 text-slate-600 shadow-sm transition hover:text-blue-700">
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-white" aria-hidden />
            </motion.button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={face} alt="" width={40} height={40} referrerPolicy="no-referrer" className="hidden h-10 w-10 rounded-2xl border border-slate-200/70 bg-blue-100 sm:block" />
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 pb-10 sm:px-6 lg:px-8">
          <p className="sr-only" aria-live="polite">{current?.label}</p>
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE }}
            >
              {section === 'overview' && <Overview onGo={(id) => IDS.includes(id as SectionId) && go(id as SectionId)} adminName={adminUser.name} />}
              {section === 'members' && <Members toast={toast} />}
              {section === 'payments' && <Payments />}
              {section === 'usage' && <Usage />}
              {section === 'community' && <Community toast={toast} />}
              {section === 'links' && <ShortLinks toast={toast} />}
              {section === 'audit' && <Audit />}
              {section === 'tools' && legacy('tools')}
              {section === 'categories' && legacy('categories')}
              {section === 'live' && legacy('live')}
              {section === 'system' && legacy('system')}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AnimatePresence>
        {toastMsg && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-2xl"
          >
            <span className="h-2 w-2 rounded-full bg-blue-400" aria-hidden />
            {toastMsg}
            <button onClick={() => setToastMsg(null)} aria-label="Dismiss"><X className="h-3.5 w-3.5 text-slate-400" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
