'use client';

import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import Link from '@/components/PageTransitionLink';
import { useSearchParams } from 'next/navigation';
import { usePageRouter } from '@/components/PageTransition';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, LayoutGrid, List, Plus, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { ALL_CATEGORIES } from '@/lib/categories';
import { getToolsForCategory } from '@/lib/categoryTools';
import CategoryToolsResults from '@/components/CategoryToolsResults';
import CategoryIcon from '@/components/CategoryIcon';
import { getCurrentUser, signOut, type User } from '@/lib/supabase';
import { getLogoFallbackChain } from '@/lib/logoHelper';
import MainNavbar from '@/components/MainNavbar';

export interface Tool {
  id: number;
  slug?: string;
  name: string;
  category: string;
  description: string;
  website: string;
  logo?: string;
  pricing: 'Free' | 'Freemium' | 'Paid' | 'Discontinued';
  // Not used by the directory page, which leaves them out to keep its payload small.
  rating?: number;
  speed?: 'Fast' | 'Moderate' | 'Slow';
  founded?: string;
  pros?: string[];
  cons?: string[];
  bestFor?: string;
  apiAvailable?: boolean;
  upvotes?: number;
  trendScore?: number;
  isFeatured?: boolean;
  isVerified?: boolean;
  sourceDate?: string;
}

type SortOption = 'recommended' | 'recent' | 'az';
type ViewMode = 'grid' | 'list';
type PricingFilter = 'all' | 'free' | 'freemium' | 'paid';

const PRICING: { value: PricingFilter; label: string; dot?: string }[] = [
  { value: 'all', label: 'Any price' },
  { value: 'free', label: 'Free', dot: 'bg-emerald-500' },
  { value: 'freemium', label: 'Freemium', dot: 'bg-sky-500' },
  { value: 'paid', label: 'Paid', dot: 'bg-amber-500' },
];

const PRICE_PILL: Record<Tool['pricing'], string> = {
  Free: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  Freemium: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  Paid: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  Discontinued: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
};

// One steady colour per category, picked from its slug, so a category looks the same on every visit.
const HUES = ['#f97316', '#e11d48', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#84cc16', '#06b6d4'];
const hueFor = (slug: string) => HUES[[...slug].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7) % HUES.length];

const card = 'rounded-3xl border border-zinc-200/80 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]';
const toolHref = (tool: Tool) => (tool.slug ? `/ai-tools/${tool.slug}` : tool.website);
const LIST_PAGE = 60;
// Category cards drawn on first load: all 70 with six tools each was ~7,000 elements, slow on phones.
const GRID_FIRST = 12;

function ToolLogo({ tool, size = 'sm', prominent = false }: { tool: Tool; size?: 'sm' | 'md' | 'lg'; prominent?: boolean }) {
  const sources = useMemo(() => getLogoFallbackChain(tool.website, tool.logo, tool.slug), [tool.website, tool.logo, tool.slug]);
  const [index, setIndex] = useState(0);
  const box = size === 'lg' ? 'h-14 w-14 rounded-2xl text-xl' : size === 'md' ? 'h-11 w-11 rounded-xl text-base' : 'h-9 w-9 rounded-[10px] text-sm';
  const img = size === 'lg' ? 'h-9 w-9' : size === 'md' ? 'h-7 w-7' : 'h-6 w-6';
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden bg-white font-semibold text-zinc-500 ring-1 ring-zinc-200/80 dark:ring-white/10 ${box}`} aria-hidden="true">
      {sources[index] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={sources[index]} alt="" width={64} height={64} className={`${img} object-contain`} loading={prominent ? 'eager' : 'lazy'} decoding="async" onError={() => setIndex((current) => current + 1)} />
      ) : (
        tool.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}

function PricePill({ pricing }: { pricing: Tool['pricing'] }) {
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${PRICE_PILL[pricing] ?? PRICE_PILL.Freemium}`}>{pricing}</span>;
}

function RecommendationResults() {
  const category = useSearchParams().get('category');
  if (!category) return null;
  return (
    <section className="mb-14" aria-label={`Recommendations for ${category}`}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">For you</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">Recommendations for “{category}”</h2>
        </div>
        <Link href="/ai-tools" className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Clear <X className="h-4 w-4" /></Link>
      </div>
      <CategoryToolsResults category={category} />
    </section>
  );
}

export default function AIToolsDirectoryClient({ initialTools, initialFeatured = [], totalCount, popular = [] }: {
  initialTools: Tool[];
  initialFeatured?: Tool[];
  /** Tool pages people often search for, shown as links under the featured tools. */
  popular?: Array<{ label: string; href: string }>;
  totalCount?: number;
}) {
  const router = usePageRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [pricing, setPricing] = useState<PricingFilter>('all');
  const [verified, setVerified] = useState(false);
  const [sort, setSort] = useState<SortOption>('recommended');
  const [view, setView] = useState<ViewMode>('grid');
  const [listLimit, setListLimit] = useState(LIST_PAGE);
  const [allCategories, setAllCategories] = useState(false);
  const [compare, setCompare] = useState<Tool[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => { getCurrentUser().then(setUser); }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || Boolean(target?.isContentEditable);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === '/' && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === 'Escape' && document.activeElement === searchRef.current) {
        setSearch('');
        searchRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(t); }, [notice]);
  useEffect(() => { setListLimit(LIST_PAGE); }, [search, category, pricing, verified, sort]);

  const featured = useMemo(() => {
    const picked = initialFeatured.length ? initialFeatured : initialTools.filter((tool) => tool.isFeatured);
    return (picked.length ? picked : initialTools).slice(0, 3);
  }, [initialFeatured, initialTools]);

  // Search and "source checked" first, so the price chips can show how many each would leave.
  const searched = useMemo(() => {
    const query = search.trim().toLowerCase();
    return initialTools.filter((tool) =>
      (!query || `${tool.name} ${tool.category} ${tool.description}`.toLowerCase().includes(query)) &&
      (!verified || tool.isVerified));
  }, [initialTools, search, verified]);

  const priceCounts = useMemo(() => {
    const counts: Record<PricingFilter, number> = { all: searched.length, free: 0, freemium: 0, paid: 0 };
    for (const tool of searched) {
      const key = tool.pricing.toLowerCase() as PricingFilter;
      if (key in counts) counts[key] += 1;
    }
    return counts;
  }, [searched]);

  const filteredTools = useMemo(() => (pricing === 'all' ? searched : searched.filter((tool) => tool.pricing.toLowerCase() === pricing)), [searched, pricing]);

  const availableCategories = useMemo(() => ALL_CATEGORIES.filter((item) =>
    getToolsForCategory(item.slug, initialTools).tools.length > 0
  ), [initialTools]);

  const sorter = useMemo(() => (a: Tool, b: Tool) => {
    if (sort === 'az') return a.name.localeCompare(b.name);
    if (sort === 'recent') return (b.sourceDate || '').localeCompare(a.sourceDate || '');
    return 0;
  }, [sort]);

  const categories = useMemo(() => availableCategories
    .filter((item) => category === 'all' || item.slug === category)
    .map((item) => ({ category: item, tools: [...getToolsForCategory(item.slug, filteredTools).tools].sort(sorter) }))
    .filter((item) => item.tools.length > 0),
  [availableCategories, category, filteredTools, sorter]);

  // List view: every matching tool once, in the chosen order (the whole catalogue, not only the tools filed under a category).
  const flatTools = useMemo(() => {
    if (category === 'all') return sort === 'recommended' ? filteredTools : [...filteredTools].sort(sorter);
    return categories[0]?.tools ?? [];
  }, [category, categories, filteredTools, sort, sorter]);

  const groupedCount = useMemo(() => new Set(categories.flatMap((item) => item.tools.map((tool) => tool.slug ?? tool.name))).size, [categories]);
  const total = totalCount || initialTools.length;
  const freeCount = useMemo(() => initialTools.filter((tool) => tool.pricing !== 'Paid').length, [initialTools]);

  const reset = () => { setSearch(''); setCategory('all'); setPricing('all'); setVerified(false); setSort('recommended'); };
  const handleSignOut = async () => { await signOut(); setUser(null); router.push('/'); };
  const handleProtectedLink = (event: MouseEvent<HTMLAnchorElement | HTMLDivElement>, href: string) => {
    event.preventDefault();
    router.push(user ? href : `/login?redirect=${encodeURIComponent(href)}`);
  };
  const toggleCompare = (tool: Tool) => {
    setCompare((current) => {
      if (current.some((item) => item.name === tool.name)) return current.filter((item) => item.name !== tool.name);
      if (current.length === 4) { setNotice('Choose up to four tools to compare.'); return current; }
      return [...current, tool];
    });
  };
  const selected = (tool: Tool) => compare.some((item) => item.name === tool.name);
  const activeFilters = Boolean(search || category !== 'all' || pricing !== 'all' || verified);
  const jumpTo = (slug: string) => { setCategory(slug); document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' }); };
  const categoryName = availableCategories.find((item) => item.slug === category)?.name;

  const actions = (tool: Tool) => (
    <>
      <button type="button" onClick={() => toggleCompare(tool)}
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${selected(tool) ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-500 dark:hover:bg-white/[0.07] dark:hover:text-white'}`}
        aria-pressed={selected(tool)} aria-label={`${selected(tool) ? 'Remove' : 'Add'} ${tool.name} ${selected(tool) ? 'from' : 'to'} comparison`} title={selected(tool) ? 'Remove from comparison' : 'Add to comparison'}>
        {selected(tool) ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>
      <a href={tool.website} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${tool.name} website`} title="Visit website"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-500 dark:hover:bg-white/[0.07] dark:hover:text-white">
        <ArrowUpRight className="h-4 w-4" />
      </a>
    </>
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-zinc-50 font-sans text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100">
      <MainNavbar user={user} onSignOut={handleSignOut} onProtectedLink={handleProtectedLink} />

      {/* Background: faint dot grid and a warm glow behind the hero. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(0_0_0/0.06)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)] dark:bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.05)_1px,transparent_0)]" />
        <div className="absolute -top-48 left-1/2 h-[520px] w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(249_115_22/0.22),rgb(225_29_72/0.12)_45%,transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgb(249_115_22/0.16),rgb(139_92_246/0.1)_50%,transparent)]" />
      </div>

      <main className="relative mx-auto max-w-7xl px-5 pb-32 pt-32 sm:pt-36">
        <header className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" /></span>
            The AI tool directory · {total.toLocaleString('en-IN')} tools
          </span>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Find the right AI tool <span className="bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 bg-clip-text text-transparent sm:whitespace-nowrap">for the job.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            A simpler way to discover, filter and compare the AI tools that make your work easier.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2" aria-label="Popular categories">
            {['ai-chat-assistant', 'assistant-code', 'image-generators', 'productivity', 'ai-agents'].map((slug) => {
              const item = ALL_CATEGORIES.find((entry) => entry.slug === slug);
              if (!item) return null;
              return (
                <button key={slug} type="button" onClick={() => jumpTo(slug)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/80 px-3 py-1.5 text-sm text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white">
                  <span style={{ color: hueFor(slug) }}><CategoryIcon iconName={item.iconName} slug={slug} className="h-3.5 w-3.5" size={14} /></span>
                  {item.name}
                </button>
              );
            })}
          </div>
          <dl className="mx-auto mt-10 grid max-w-2xl grid-cols-2 divide-zinc-200/80 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/60 backdrop-blur sm:grid-cols-4 sm:divide-x dark:divide-white/[0.07] dark:border-white/[0.07] dark:bg-white/[0.02]">
            {[
              [total.toLocaleString('en-IN'), 'AI tools'],
              [String(availableCategories.length), 'categories'],
              [freeCount.toLocaleString('en-IN'), 'free or freemium'],
              ['4', 'side-by-side compare'],
            ].map(([value, label]) => (
              <div key={label} className="px-4 py-4">
                <dt className="sr-only">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums tracking-tight">{value}</dd>
                <dd className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{label}</dd>
              </div>
            ))}
          </dl>
        </header>

        <section id="directory" className="mt-16 scroll-mt-20" aria-labelledby="directory-heading">
          <h2 id="directory-heading" className="sr-only">Browse AI tools</h2>

          {/* Toolbar: sticks under the site header while you browse. */}
          <div className="sticky top-16 z-20 -mx-5 mb-10 border-b border-zinc-200/70 bg-zinc-50/85 px-5 py-3 backdrop-blur-xl supports-[backdrop-filter]:bg-zinc-50/70 dark:border-white/[0.06] dark:bg-[#09090b]/80 dark:supports-[backdrop-filter]:bg-[#09090b]/65 sm:mx-0 sm:rounded-2xl sm:border sm:px-3 sm:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.08)] dark:sm:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)]">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
                <input ref={searchRef} type="search" value={search} onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${total.toLocaleString('en-IN')} AI tools or a task: write, code, video…`} aria-label="Search AI tools"
                  className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-16 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/25 dark:focus:ring-white/5 [&::-webkit-search-cancel-button]:hidden" />
                {search ? (
                  <button type="button" onClick={() => { setSearch(''); searchRef.current?.focus(); }} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"><X className="h-4 w-4" /></button>
                ) : (
                  <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-500 sm:block dark:border-white/10 dark:bg-white/5 dark:text-zinc-400">Ctrl K</kbd>
                )}
              </div>
              <label className="relative hidden items-center md:flex">
                <span className="sr-only">Category</span>
                <select value={category} onChange={(event) => setCategory(event.target.value)} className="max-w-[220px] appearance-none rounded-xl border border-zinc-200 bg-white py-2.5 pl-3.5 pr-8 text-sm font-medium text-zinc-700 outline-none transition-colors hover:border-zinc-300 focus:border-zinc-400 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/[0.16] [&>option]:bg-white [&>option]:text-zinc-900 dark:[&>option]:bg-zinc-900 dark:[&>option]:text-zinc-100">
                  <option value="all">All categories</option>
                  {availableCategories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-zinc-400" aria-hidden />
              </label>
              <label className="relative flex shrink-0 items-center">
                <span className="sr-only">Sort by</span>
                <SlidersHorizontal className="pointer-events-none absolute left-3 hidden h-3.5 w-3.5 text-zinc-400 sm:block" aria-hidden />
                <select value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="appearance-none rounded-xl border border-zinc-200 bg-white py-2.5 pl-3 pr-8 text-sm font-medium text-zinc-700 outline-none transition-colors hover:border-zinc-300 focus:border-zinc-400 sm:pl-8 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/[0.16] [&>option]:bg-white [&>option]:text-zinc-900 dark:[&>option]:bg-zinc-900 dark:[&>option]:text-zinc-100">
                  <option value="recommended">Recommended</option>
                  <option value="recent">Recently updated</option>
                  <option value="az">Name A–Z</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-zinc-400" aria-hidden />
              </label>
              <div role="group" aria-label="Layout" className="hidden shrink-0 rounded-xl border border-zinc-200 bg-white p-0.5 sm:flex dark:border-white/[0.08] dark:bg-white/[0.04]">
                {([['grid', LayoutGrid, 'Grid by category'], ['list', List, 'List of all tools']] as const).map(([value, Icon, label]) => (
                  <button key={value} type="button" onClick={() => setView(value)} aria-pressed={view === value} aria-label={label} title={label}
                    className={`rounded-[10px] p-2 transition-colors ${view === value ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'}`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </button>
                ))}
              </div>
            </div>

            <div className="-mx-5 mt-2.5 flex items-center gap-2 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
              <label className="relative flex shrink-0 items-center md:hidden">
                <span className="sr-only">Category</span>
                <select value={category} onChange={(event) => setCategory(event.target.value)} className={`max-w-[180px] appearance-none rounded-full border py-1.5 pl-3.5 pr-8 text-sm font-medium outline-none [&>option]:bg-white [&>option]:text-zinc-900 dark:[&>option]:bg-zinc-900 dark:[&>option]:text-zinc-100 ${category !== 'all' ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-200 bg-white text-zinc-700 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300'}`}>
                  <option value="all">All categories</option>
                  {availableCategories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 opacity-60" aria-hidden />
              </label>
              <div role="group" aria-label="Filter by price" className="flex shrink-0 gap-2">
                {PRICING.map((item) => {
                  const on = pricing === item.value;
                  return (
                    <button key={item.value} type="button" aria-pressed={on} onClick={() => setPricing(item.value)} disabled={!on && priceCounts[item.value] === 0}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white'}`}>
                      {item.dot && <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} aria-hidden />}
                      {item.label}
                      <span className={`text-xs tabular-nums ${on ? 'opacity-70' : 'text-zinc-400 dark:text-zinc-500'}`}>{priceCounts[item.value]}</span>
                    </button>
                  );
                })}
              </div>
              <button type="button" aria-pressed={verified} onClick={() => setVerified((v) => !v)} title="Only tools whose details we checked against the maker's own site"
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${verified ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950' : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white'}`}>
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Source checked
              </button>
              {activeFilters && (
                <button type="button" onClick={reset} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-sm font-medium text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300">
                  <X className="h-3.5 w-3.5" aria-hidden /> Clear
                </button>
              )}
            </div>
          </div>

          <div className="[&:empty]:hidden"><Suspense fallback={null}><RecommendationResults /></Suspense></div>

          {!activeFilters && featured.length > 0 && (
            <section className="mb-16" aria-labelledby="featured-heading">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">A good place to start</p>
                  <h2 id="featured-heading" className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">Featured tools</h2>
                </div>
                <span className="text-sm text-zinc-500 dark:text-zinc-400">A few standouts from the directory</span>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {featured.map((tool, index) => {
                  const hue = HUES[(index * 5) % HUES.length];
                  return (
                    <article key={`${tool.name}-${index}`} style={{ '--hue': hue } as CSSProperties}
                      className={`${card} group relative isolate flex flex-col overflow-hidden p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_var(--hue)]`}>
                      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 opacity-70 dark:opacity-50" style={{ background: `radial-gradient(120% 100% at 0% 0%, ${hue}26, transparent 70%)` }} />
                      <div className="flex items-start justify-between">
                        <ToolLogo tool={tool} size="lg" prominent />
                        <span className="font-mono text-[11px] font-medium text-zinc-400 dark:text-zinc-500">0{index + 1}</span>
                      </div>
                      <p className="mt-5 text-xs font-medium text-zinc-500 dark:text-zinc-400">{tool.category}</p>
                      <h3 className="mt-1 text-xl font-semibold tracking-tight">
                        <Link href={toolHref(tool)} className="after:absolute after:inset-0 after:content-['']">{tool.name}</Link>
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{tool.description}</p>
                      <div className="mt-auto flex items-center justify-between pt-6">
                        <PricePill pricing={tool.pricing} />
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 transition-colors group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white">
                          View details <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
              {popular.length > 0 && (
                <nav aria-label="Popular searches" className="mt-6 flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Popular searches</span>
                  {popular.map((p) => (
                    <Link key={p.href} href={p.href} className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[13px] text-zinc-700 transition-colors hover:border-orange-300 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-orange-500/40 dark:hover:text-white">
                      {p.label}
                    </Link>
                  ))}
                </nav>
              )}
            </section>
          )}

          <div className="mb-5 flex flex-wrap items-end justify-between gap-3" aria-live="polite">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">{view === 'grid' ? 'Browse the collection' : 'Every matching tool'}</p>
              <h2 className="mt-1 flex items-baseline gap-3 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                {categoryName ?? (view === 'grid' ? 'Explore by category' : 'All AI tools')}
                {view === 'grid' && <span className="rounded-full bg-zinc-200/70 px-2 py-0.5 text-xs font-medium tabular-nums text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300">{categories.length}</span>}
              </h2>
            </div>
            <span className="text-sm text-zinc-500 dark:text-zinc-400">{view === 'grid' ? `${groupedCount.toLocaleString('en-IN')} tools in ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}` : `${flatTools.length.toLocaleString('en-IN')} matching tools`}</span>
          </div>

          {(view === 'grid' ? categories.length === 0 : flatTools.length === 0) ? (
            <div className={`${card} flex flex-col items-center px-6 py-20 text-center`}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400"><Search className="h-5 w-5" /></span>
              <h3 className="mt-5 text-lg font-semibold">No tools found</h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Try a different search or clear your filters.</p>
              <button type="button" onClick={reset} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">Clear filters <ArrowRight className="h-4 w-4" /></button>
            </div>
          ) : view === 'grid' ? (
            <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(allCategories || activeFilters ? categories : categories.slice(0, GRID_FIRST)).map(({ category: item, tools }) => {
                const hue = hueFor(item.slug);
                return (
                  <article key={item.slug} className={`${card} flex min-w-0 flex-col transition-colors hover:border-zinc-300 dark:hover:border-white/[0.14]`}>
                    <div className="p-5 pb-3 sm:p-6 sm:pb-3">
                      <div className="flex items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${hue}1a`, color: hue }}>
                          <CategoryIcon iconName={item.iconName} slug={item.slug} className="h-5 w-5" size={20} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-base font-semibold tracking-tight">
                            <Link href={`/ai-tools/category/${item.slug}`} className="hover:underline hover:decoration-zinc-300 hover:underline-offset-4 dark:hover:decoration-zinc-600">{item.name}</Link>
                          </h3>
                          <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-zinc-500 dark:text-zinc-400">{item.description}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium tabular-nums text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">{tools.length}</span>
                      </div>
                    </div>
                    <ul className="flex-1 px-2 sm:px-3">
                      {tools.slice(0, 6).map((tool, index) => (
                        <li key={`${tool.name}-${index}`} className="group/row flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.03]">
                          <ToolLogo tool={tool} />
                          <Link href={toolHref(tool)} className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white">{tool.name}</Link>
                          <PricePill pricing={tool.pricing} />
                          <span className="flex items-center opacity-100 transition-opacity sm:opacity-0 sm:group-hover/row:opacity-100 sm:group-focus-within/row:opacity-100 [@media(hover:none)]:opacity-100">{actions(tool)}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/ai-tools/category/${item.slug}`} className="group/foot mt-2 flex items-center justify-between border-t border-zinc-200/70 px-5 py-3.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-950 sm:px-6 dark:border-white/[0.06] dark:text-zinc-400 dark:hover:text-white">
                      View all {tools.length} {item.name} tools
                      <ArrowRight className="h-4 w-4 transition-transform group-hover/foot:translate-x-0.5" aria-hidden />
                    </Link>
                  </article>
                );
              })}
            </div>
            {!allCategories && !activeFilters && categories.length > GRID_FIRST && (
              <div className="mt-6 flex justify-center">
                <button type="button" onClick={() => setAllCategories(true)} className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white">
                  Show all {categories.length} categories <span className="text-zinc-400 dark:text-zinc-500">{categories.length - GRID_FIRST} more</span>
                </button>
              </div>
            )}
            </>
          ) : (
            <>
              <ul className={`${card} divide-y divide-zinc-200/70 overflow-hidden dark:divide-white/[0.06]`}>
                {flatTools.slice(0, listLimit).map((tool) => (
                  <li key={tool.slug ?? tool.name} className="group/row flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-zinc-50 sm:px-5 dark:hover:bg-white/[0.02]">
                    <ToolLogo tool={tool} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link href={toolHref(tool)} className="truncate text-sm font-semibold text-zinc-900 hover:underline hover:underline-offset-4 dark:text-white">{tool.name}</Link>
                        <PricePill pricing={tool.pricing} />
                        {tool.isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-label="Source checked" />}
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-zinc-500 dark:text-zinc-400">{tool.description}</p>
                    </div>
                    <span className="hidden shrink-0 text-xs text-zinc-400 lg:block dark:text-zinc-500">{tool.category}</span>
                    <span className="flex shrink-0 items-center">{actions(tool)}</span>
                  </li>
                ))}
              </ul>
              {flatTools.length > listLimit && (
                <div className="mt-6 flex justify-center">
                  <button type="button" onClick={() => setListLimit((n) => n + LIST_PAGE)} className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white">
                    Show more <span className="text-zinc-400 dark:text-zinc-500">{(flatTools.length - listLimit).toLocaleString('en-IN')} left</span>
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {compare.length > 0 && (
        <div className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center sm:bottom-6" role="region" aria-label="Compare selected tools">
          <div className="pointer-events-auto flex w-full max-w-2xl items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/95 p-3 pl-4 text-white shadow-2xl shadow-black/20 backdrop-blur dark:border-zinc-200 dark:bg-white/95 dark:text-zinc-900">
            <div className="flex -space-x-2">
              {compare.map((tool) => <span key={tool.name} className="rounded-[10px] ring-2 ring-zinc-900 dark:ring-white"><ToolLogo tool={tool} /></span>)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Compare <span className="text-orange-400 dark:text-orange-600">{compare.length}/4</span></p>
              <p className="truncate text-xs text-zinc-400 dark:text-zinc-500">{compare.map((tool) => tool.name).join(', ')}</p>
            </div>
            <button type="button" onClick={() => setCompare([])} className="shrink-0 rounded-lg px-2.5 py-2 text-sm font-medium text-zinc-300 hover:text-white dark:text-zinc-600 dark:hover:text-zinc-900">Clear</button>
            <button type="button" disabled={compare.length < 2} onClick={() => router.push(`/ai-tools/analyze?names=${encodeURIComponent(compare.map((tool) => tool.name).join(','))}`)}
              title={compare.length < 2 ? 'Pick at least two tools' : undefined}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40">
              Compare <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      {notice && (
        <div className="fixed left-1/2 top-24 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-white dark:text-zinc-900" role="status">
          {notice}
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss notice" className="opacity-70 hover:opacity-100"><X className="h-4 w-4" /></button>
        </div>
      )}
    </div>
  );
}
