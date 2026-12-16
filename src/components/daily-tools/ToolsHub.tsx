'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Link from '@/components/PageTransitionLink'
import { ArrowUpRight, LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react'

import { CATEGORY_BLURB, CATEGORY_ORDER, slugCat, type HubTool, type ToolCategory, type ToolKind } from '@/lib/daily-tools/categories'
import { ToolIcon } from './icons'

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')

export const KIND_LABEL: Record<ToolKind, string> = { ai: 'AI', local: 'On your device', online: 'Online' }

/* ---------------- filters ---------------- */

type TypeFilter = 'all' | 'device-ai' | 'ai' | 'free' | 'new'
type Sort = 'recommended' | 'az' | 'new'
type View = 'grid' | 'list'

const TYPES: Array<{ value: TypeFilter; label: string; test: (t: HubTool) => boolean; hint: string }> = [
  { value: 'all', label: 'All', test: () => true, hint: 'Every tool' },
  { value: 'device-ai', label: 'On-device AI', test: (t) => t.onDevice, hint: 'AI that runs in your browser, no account' },
  { value: 'ai', label: 'AI writers', test: (t) => t.kind === 'ai', hint: 'Writing and planning AI, free account' },
  { value: 'free', label: 'No sign-in', test: (t) => t.kind !== 'ai' && !t.signIn, hint: 'Use straight away' },
  { value: 'new', label: 'New', test: (t) => t.isNew, hint: 'Added this month' },
]

/** Short label and colour for the small "how it runs" line on each card. */
function access(t: HubTool): { label: string; dot: string } {
  if (t.onDevice) return { label: 'AI · on device', dot: 'bg-violet-500' }
  if (t.kind === 'ai') return { label: 'AI · free account', dot: 'bg-orange-500' }
  if (t.signIn) return { label: 'Free account', dot: 'bg-sky-500' }
  if (t.kind === 'online') return { label: 'Online · no sign-in', dot: 'bg-sky-500' }
  return { label: 'Private · on device', dot: 'bg-emerald-500' }
}

/** Filters live in the URL (?type=&cat=&q=&sort=&view=) so a filtered view can be shared and survives Back. */
function readUrl() {
  if (typeof window === 'undefined') return null
  const p = new URLSearchParams(window.location.search)
  const type = p.get('type') as TypeFilter | null
  const cat = p.get('cat')
  const sort = p.get('sort') as Sort | null
  const view = p.get('view') as View | null
  return {
    type: TYPES.some((t) => t.value === type) ? (type as TypeFilter) : 'all',
    cat: CATEGORY_ORDER.find((c) => slugCat(c) === cat) ?? null,
    q: (p.get('q') ?? '').slice(0, 80),
    sort: sort === 'az' || sort === 'new' ? sort : 'recommended',
    view: view === 'list' ? 'list' : 'grid',
  } as const
}

/* ---------------- cards ---------------- */

function Tile({ tool, size = 'md' }: { tool: HubTool; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-11 w-11 rounded-2xl'
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center ${box} bg-[color:var(--tool-soft)] text-[color:var(--tool)] ring-1 ring-inset ring-[color:var(--tool-ring)] transition-colors duration-300 group-hover:bg-[color:var(--tool)] group-hover:text-white`}
    >
      <ToolIcon name={tool.icon} className={size === 'sm' ? 'h-[18px] w-[18px]' : 'h-5 w-5'} />
    </span>
  )
}

const toolVars = (color: string) => ({ '--tool': color, '--tool-soft': `${color}1a`, '--tool-ring': `${color}33`, '--tool-glow': `${color}26` }) as CSSProperties

function ToolCard({ tool }: { tool: HubTool }) {
  const a = access(tool)
  return (
    <Link
      href={`/tools/${tool.slug}`}
      style={toolVars(tool.color)}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] outline-none transition-all duration-300 hover:-translate-y-0.5 hover:border-[color:var(--tool-ring)] hover:shadow-[0_12px_32px_-12px_var(--tool-glow)] focus-visible:ring-2 focus-visible:ring-orange-500 dark:border-white/[0.07] dark:bg-white/[0.025] dark:shadow-none dark:hover:border-white/[0.14] dark:hover:bg-white/[0.045]"
    >
      {/* Soft colour wash from the tool's colour, only on hover. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: 'radial-gradient(120% 80% at 0% 0%, var(--tool-glow), transparent 60%)' }} />
      <div className="relative flex items-start justify-between gap-3">
        <Tile tool={tool} />
        <span className="flex items-center gap-2">
          {tool.isNew && <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white dark:bg-white dark:text-zinc-900">New</span>}
          <ArrowUpRight className="h-4 w-4 -translate-x-1 translate-y-1 text-zinc-400 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 dark:text-zinc-500" aria-hidden />
        </span>
      </div>
      <h3 className="relative mt-4 text-[15px] font-semibold leading-snug tracking-tight text-zinc-900 dark:text-zinc-50">{tool.name}</h3>
      <p className="relative mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{tool.tagline}</p>
      <p className="relative mt-auto flex items-center gap-1.5 pt-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
        <span className={`h-1.5 w-1.5 rounded-full ${a.dot}`} aria-hidden />{a.label}
      </p>
    </Link>
  )
}

function ToolRow({ tool }: { tool: HubTool }) {
  const a = access(tool)
  return (
    <Link
      href={`/tools/${tool.slug}`}
      style={toolVars(tool.color)}
      className="group flex items-center gap-4 rounded-xl px-3 py-3 outline-none transition-colors hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-orange-500 dark:hover:bg-white/[0.04]"
    >
      <Tile tool={tool} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">{tool.name}</span>
          {tool.isNew && <span className="rounded-full bg-zinc-900 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-white dark:bg-white dark:text-zinc-900">New</span>}
        </span>
        <span className="block truncate text-sm text-zinc-500 dark:text-zinc-400">{tool.tagline}</span>
      </span>
      <span className="hidden shrink-0 items-center gap-1.5 text-xs text-zinc-500 sm:flex dark:text-zinc-400"><span className={`h-1.5 w-1.5 rounded-full ${a.dot}`} aria-hidden />{a.label}</span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-300 transition-colors group-hover:text-zinc-900 dark:text-zinc-600 dark:group-hover:text-white" aria-hidden />
    </Link>
  )
}

function ToolList({ tools, view }: { tools: HubTool[]; view: View }) {
  if (view === 'list') {
    return (
      <ul className="divide-y divide-zinc-200/70 rounded-2xl border border-zinc-200/80 bg-white p-1.5 dark:divide-white/[0.05] dark:border-white/[0.07] dark:bg-white/[0.02]">
        {tools.map((t) => <li key={t.slug}><ToolRow tool={t} /></li>)}
      </ul>
    )
  }
  return <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:gap-4">{tools.map((t) => <li key={t.slug}><ToolCard tool={t} /></li>)}</ul>
}

function SectionHead({ id, title, sub, count }: { id: string; title: string; sub?: string; count?: number }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
      <div>
        <h2 id={id} className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {title}
          {count !== undefined && <span className="rounded-full bg-zinc-200/70 px-2 py-0.5 text-xs font-medium tabular-nums text-zinc-600 dark:bg-white/[0.07] dark:text-zinc-400">{count}</span>}
        </h2>
        {sub && <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">{sub}</p>}
      </div>
    </div>
  )
}

/* ---------------- hub ---------------- */

const chip = (on: boolean) =>
  `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${on
    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900'
    : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/[0.16] dark:hover:text-white'}`

export default function ToolsHub({ tools }: { tools: HubTool[] }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState<TypeFilter>('all')
  const [cat, setCat] = useState<ToolCategory | null>(null)
  const [sort, setSort] = useState<Sort>('recommended')
  const [view, setView] = useState<View>('grid')
  const [ready, setReady] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  // Read filters from the URL once on load (the page itself is static HTML).
  useEffect(() => {
    const u = readUrl()
    if (u) { setType(u.type); setCat(u.cat); setQuery(u.q); setSort(u.sort); setView(u.view) }
    setReady(true)
  }, [])

  // Keep the URL in step (replaceState: no new history entry per keystroke).
  useEffect(() => {
    if (!ready) return
    const p = new URLSearchParams()
    if (type !== 'all') p.set('type', type)
    if (cat) p.set('cat', slugCat(cat))
    if (query.trim()) p.set('q', query.trim())
    if (sort !== 'recommended') p.set('sort', sort)
    if (view !== 'grid') p.set('view', view)
    const qs = p.toString()
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`)
  }, [ready, type, cat, query, sort, view])

  // "/" focuses the search box, like on most developer sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !(el && (el.isContentEditable || /input|textarea|select/i.test(el.tagName)))) {
        e.preventDefault(); searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const q = norm(query.trim())
  const typeTest = TYPES.find((t) => t.value === type)!.test
  const byType = useMemo(() => tools.filter((t) => typeTest(t) && (!q || t.search.includes(q))), [tools, typeTest, q])
  const catCounts = useMemo(() => {
    const m = new Map<ToolCategory, number>()
    for (const t of byType) m.set(t.category, (m.get(t.category) ?? 0) + 1)
    return m
  }, [byType])
  const typeCounts = useMemo(() => Object.fromEntries(TYPES.map((t) => [t.value, tools.filter((x) => t.test(x) && (!q || x.search.includes(q))).length])) as Record<TypeFilter, number>, [tools, q])

  const filtered = useMemo(() => {
    const list = byType.filter((t) => !cat || t.category === cat)
    if (sort === 'az') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'new') return [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew))
    return list
  }, [byType, cat, sort])

  const browsing = !q && type === 'all' && !cat && sort === 'recommended'
  const featured = browsing ? tools.filter((t) => t.featuredRank !== null).sort((x, y) => (x.featuredRank ?? 0) - (y.featuredRank ?? 0)) : []
  const active = (type !== 'all' ? 1 : 0) + (cat ? 1 : 0) + (q ? 1 : 0) + (sort !== 'recommended' ? 1 : 0)
  const reset = useCallback(() => { setType('all'); setCat(null); setQuery(''); setSort('recommended') }, [])

  return (
    <div>
      {/* Toolbar: sticks under the site header while you scroll the list. */}
      <div className="sticky top-16 z-20 -mx-5 mb-8 border-b border-zinc-200/70 bg-zinc-50/85 px-5 pb-3 pt-3 backdrop-blur-xl supports-[backdrop-filter]:bg-zinc-50/70 dark:border-white/[0.06] dark:bg-[#09090b]/80 dark:supports-[backdrop-filter]:bg-[#09090b]/65 sm:mx-0 sm:rounded-2xl sm:border sm:px-3 sm:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.08)] dark:sm:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)]">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${tools.length} tools: background, PDF, QR, voice, EMI…`}
              aria-label="Search tools"
              className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-16 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/25 dark:focus:ring-white/5 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button type="button" onClick={() => { setQuery(''); searchRef.current?.focus() }} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"><X className="h-4 w-4" /></button>
            ) : (
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-500 sm:block dark:border-white/10 dark:bg-white/5 dark:text-zinc-400">/</kbd>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <label className="relative flex items-center">
              <span className="sr-only">Sort tools</span>
              <SlidersHorizontal className="pointer-events-none absolute left-3 hidden h-3.5 w-3.5 text-zinc-400 sm:block" aria-hidden />
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="appearance-none rounded-xl border border-zinc-200 bg-white py-2.5 pl-3 pr-8 text-sm font-medium sm:pl-8 text-zinc-700 outline-none transition-colors hover:border-zinc-300 focus:border-zinc-400 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/[0.16] [&>option]:bg-white [&>option]:text-zinc-900 dark:[&>option]:bg-zinc-900 dark:[&>option]:text-zinc-100">
                <option value="recommended">Recommended</option>
                <option value="new">Newest first</option>
                <option value="az">A to Z</option>
              </select>
              <svg className="pointer-events-none absolute right-3 h-3 w-3 text-zinc-400" viewBox="0 0 12 12" aria-hidden><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </label>
            <div role="group" aria-label="Layout" className="hidden rounded-xl sm:flex border border-zinc-200 bg-white p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
              {([['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']] as const).map(([v, Icon, label]) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} aria-label={label} title={label}
                  className={`rounded-[10px] p-2 transition-colors ${view === v ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'}`}>
                  <Icon className="h-4 w-4" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Type filter */}
        <div role="group" aria-label="Filter by type" className="-mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          {TYPES.map((t) => (
            <button key={t.value} type="button" aria-pressed={type === t.value} title={t.hint} onClick={() => setType(t.value)} className={chip(type === t.value)}>
              {t.value === 'device-ai' && <span className="h-1.5 w-1.5 rounded-full bg-violet-500" aria-hidden />}
              {t.value === 'ai' && <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden />}
              {t.value === 'free' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />}
              {t.label}
              <span className={`tabular-nums text-xs ${type === t.value ? 'opacity-70' : 'text-zinc-400 dark:text-zinc-500'}`}>{typeCounts[t.value]}</span>
            </button>
          ))}
        </div>

        {/* Category filter */}
        <div role="group" aria-label="Filter by category" className="-mx-5 mt-2 flex gap-1.5 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <button type="button" aria-pressed={!cat} onClick={() => setCat(null)} className={`shrink-0 rounded-lg px-2.5 py-1 text-[13px] font-medium transition-colors ${!cat ? 'bg-zinc-200/80 text-zinc-900 dark:bg-white/10 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'}`}>All categories</button>
          {CATEGORY_ORDER.map((c) => {
            const n = catCounts.get(c) ?? 0
            return (
              <button key={c} type="button" aria-pressed={cat === c} disabled={n === 0 && cat !== c} onClick={() => setCat(cat === c ? null : c)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${cat === c ? 'bg-zinc-200/80 text-zinc-900 dark:bg-white/10 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'}`}>
                {c} <span className="tabular-nums text-zinc-400 dark:text-zinc-500">{n}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Result line when filtering */}
      {!browsing && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">{filtered.length}</span> {filtered.length === 1 ? 'tool' : 'tools'}
            {cat && <> in <span className="font-medium text-zinc-700 dark:text-zinc-300">{cat}</span></>}
            {q && <> for “<span className="font-medium text-zinc-700 dark:text-zinc-300">{query.trim()}</span>”</>}
          </p>
          {active > 0 && <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-white"><X className="h-3.5 w-3.5" aria-hidden />Clear filters</button>}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-14 text-center dark:border-white/10">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">No tool matches these filters.</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Try a simpler word, like “pdf”, “photo”, “loan” or “letter”.</p>
          <button type="button" onClick={reset} className="mt-4 rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">Show all tools</button>
        </div>
      )}

      {browsing ? (
        <>
          <section className="mb-14" aria-labelledby="popular">
            <SectionHead id="popular" title="Most useful" sub="The tools people come back for. All free, and your files stay on your device." />
            <ToolList tools={featured} view={view} />
          </section>
          {CATEGORY_ORDER.map((category) => {
            const list = filtered.filter((t) => t.category === category)
            if (list.length === 0) return null
            const id = `cat-${slugCat(category)}`
            return (
              <section key={category} className="mb-14 scroll-mt-48" aria-labelledby={id}>
                <SectionHead id={id} title={category} sub={CATEGORY_BLURB[category]} count={list.length} />
                <ToolList tools={list} view={view} />
              </section>
            )
          })}
        </>
      ) : (
        filtered.length > 0 && <div className="mb-14"><ToolList tools={filtered} view={view} /></div>
      )}
    </div>
  )
}
