'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePageRouter } from '@/components/PageTransition'
import { useTheme } from 'next-themes'
import { CornerDownLeft, Loader2, Search } from 'lucide-react'

import { POPULAR, QUICK_ACTIONS, getLauncherItem, highlightParts, searchLauncher, type LauncherItem } from './launcher-index'
import { ToolIcon } from './icons'

interface Row extends LauncherItem { section: string; fallback?: boolean }

const RECENT_KEY = 'tomato_launcher_recent'

function loadRecent(): string[] {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 5) : [] } catch { return [] }
}
function storeRecent(ids: string[]) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, 5))) } catch { /* private mode */ }
}

function fallbacks(q: string): Row[] {
  const enc = encodeURIComponent(q)
  const base = { group: 'Actions' as const, badges: [], keywords: '', color: '', section: 'Other options', fallback: true }
  return [
    { ...base, id: 'fb-ai', label: `Ask TomatoAI “${q}”`, hint: 'AI Chat', description: '', href: `/tomato-ai?q=${enc}`, icon: 'MessageCircle' },
    { ...base, id: 'fb-tools', label: `Search daily tools for “${q}”`, hint: 'Daily tools', description: '', href: `/tools?q=${enc}`, icon: 'Wrench' },
    { ...base, id: 'fb-dir', label: `Search AI tools for “${q}”`, hint: 'Directory', description: '', href: `/search?q=${enc}`, icon: 'Search' },
  ]
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-zinc-200 px-1.5 py-px font-sans text-[10px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">{children}</kbd>
}

function Highlight({ text, query }: { text: string; query: string }) {
  return <>{highlightParts(text, query).map((p, i) => p.hit ? <span key={i} className="text-zinc-950 underline decoration-orange-500 decoration-2 underline-offset-2 dark:text-white">{p.text}</span> : <span key={i}>{p.text}</span>)}</>
}

export default function LauncherDialog({ onClose }: { onClose: () => void }) {
  const router = usePageRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>(loadRecent)
  const [checking, setChecking] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const keyboardMove = useRef(false)

  const q = query.trim()
  const matches = useMemo(() => searchLauncher(q, { limit: 30 }), [q])

  const rows: Row[] = useMemo(() => {
    if (!q) {
      const rec = recent.map(getLauncherItem).filter((i): i is LauncherItem => Boolean(i))
      return [
        ...rec.map((i) => ({ ...i, section: 'Recent' })),
        ...POPULAR.filter((i) => !rec.includes(i)).map((i) => ({ ...i, section: 'Suggested' })),
        ...QUICK_ACTIONS.map((i) => ({ ...i, section: 'Actions' })),
      ]
    }
    return [...matches.map((i) => ({ ...i, section: 'Results' })), ...fallbacks(q)]
  }, [q, matches, recent])

  // With no real match, nothing is preselected: Enter must not silently send the text anywhere.
  useEffect(() => { setActive(!q || matches.length ? 0 : -1) }, [q, matches.length])
  useEffect(() => {
    if (!keyboardMove.current) return
    keyboardMove.current = false
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous; previousFocus?.focus?.() }
  }, [])

  const run = useCallback(async (row: Row, newTab = false) => {
    if (row.action === 'theme') { setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'); onClose(); return }
    if (row.action === 'copy-link') {
      try { await navigator.clipboard.writeText(window.location.href); setFlash('Link copied') } catch { setFlash('Could not copy') }
      setTimeout(onClose, 600); return
    }
    if (!row.fallback) { const next = [row.id, ...recent.filter((x) => x !== row.id)]; setRecent(next); storeRecent(next) }
    if (newTab) { window.open(row.href, '_blank', 'noopener'); return }
    onClose(); router.push(row.href)
  }, [onClose, recent, resolvedTheme, router, setTheme])

  // A query that matched nothing is asked of the server once, on Enter (nothing is sent while typing).
  const resolveUnknown = async (raw: string) => {
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(raw)) return
    setChecking(true)
    try {
      const res = await fetch('/api/launcher', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: raw }) })
      const data = (await res.json().catch(() => null)) as { href?: string | null } | null
      if (data?.href && data.href.startsWith('/') && !data.href.startsWith('//')) { onClose(); window.location.assign(data.href) }
    } catch { /* offline: nothing to do */ } finally { setChecking(false) }
  }

  const move = (delta: number) => {
    if (!rows.length) return
    keyboardMove.current = true
    setActive((a) => (a < 0 ? (delta > 0 ? 0 : rows.length - 1) : (a + delta + rows.length) % rows.length))
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') { e.preventDefault(); if (query) setQuery(''); else onClose() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
    else if (e.key === 'Tab') e.preventDefault()
    else if (e.key === 'Enter') {
      e.preventDefault()
      if (rows[active]) void run(rows[active], e.ctrlKey || e.metaKey)
      else if (q && !matches.length) void resolveUnknown(q)
    }
  }

  return (
    <div
      role="presentation"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-[200] flex items-start justify-center bg-black/40 px-3 pt-[10vh] animate-in fade-in duration-150 motion-reduce:animate-none sm:pt-[14vh]"
    >
      <div role="dialog" aria-modal="true" aria-label="Search" className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl animate-in fade-in zoom-in-[0.98] duration-150 motion-reduce:animate-none dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
          {checking ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-400" /> : <Search className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search tools and pages"
            aria-label="Search tools and pages"
            role="combobox"
            aria-expanded="true"
            aria-controls="launcher-list"
            aria-autocomplete="list"
            aria-activedescendant={rows[active] ? `launcher-opt-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            className="h-12 w-full bg-transparent text-[15px] text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
          />
          <button type="button" tabIndex={-1} onClick={onClose} aria-label="Close"><Kbd>Esc</Kbd></button>
        </div>

        <div ref={listRef} id="launcher-list" role="listbox" aria-label="Results" className="max-h-[min(55vh,420px)] overflow-y-auto overscroll-contain p-1.5">
          {q && !matches.length && <p className="px-3 py-3 text-sm text-zinc-500">No results for “{q}”</p>}
          {rows.map((row, i) => {
            const on = i === active
            return (
              <div key={`${row.section}-${row.id}`} role="presentation">
                {(i === 0 || rows[i - 1].section !== row.section) && (
                  <p className="px-3 pb-1 pt-2.5 text-[11px] font-medium text-zinc-400">{row.section}</p>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  id={`launcher-opt-${i}`}
                  role="option"
                  aria-selected={on}
                  onMouseMove={() => { if (!on) setActive(i) }}
                  onClick={(e) => void run(row, e.ctrlKey || e.metaKey)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${on ? 'bg-zinc-100 dark:bg-zinc-800' : ''}`}
                >
                  <ToolIcon name={row.icon} className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                  <span className="min-w-0 flex-1 truncate text-sm text-zinc-700 dark:text-zinc-300">
                    <Highlight text={row.label} query={row.fallback ? '' : q} />
                  </span>
                  <span className="hidden max-w-[40%] shrink-0 truncate text-xs text-zinc-400 sm:block">{row.category ?? row.hint}</span>
                  {on && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden />}
                </button>
              </div>
            )
          })}
        </div>

        <div className="flex items-center gap-4 border-t border-zinc-200 px-4 py-2 text-[11px] text-zinc-400 dark:border-zinc-800">
          <span className="hidden items-center gap-1 sm:flex"><Kbd>↑↓</Kbd> move</span>
          <span className="hidden items-center gap-1 sm:flex"><Kbd>↵</Kbd> open</span>
          <span className="hidden items-center gap-1 sm:flex"><Kbd>Ctrl ↵</Kbd> new tab</span>
          {flash && <span className="ml-auto font-medium text-emerald-600 dark:text-emerald-400">{flash}</span>}
        </div>
      </div>
    </div>
  )
}
