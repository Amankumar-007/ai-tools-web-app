'use client'

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import { usePageRouter } from '@/components/PageTransition'

import ToolBody from '../ToolBody'
import type { ToolPeer } from '@/lib/daily-tools/categories'
import ToolTabsBar from './ToolTabsBar'

/**
 * Chrome-style tabs for the daily tools.
 *
 * Each tool page is its own pre-rendered route, so plain navigation would throw away a tool's state
 * (an uploaded PDF, a half-filled form) when you switch tabs. Instead, every open tool's working area
 * lives here, in the /tools layout that stays mounted between tool pages, inside its own detached DOM
 * node. The page only marks where the active tool goes (<ToolSlot>); the node is moved there, and moved
 * back to a hidden parking spot when you switch away. Moving a DOM node does not remount React, so
 * both tools keep everything you did in them.
 */

export interface TabMeta { slug: string; name: string; icon: string; color: string }
interface BodyProps { kind: 'ai' | 'local' | 'online'; peers: ToolPeer[] }

interface Workspace {
  tabs: TabMeta[]
  active: string | null
  open: (meta: TabMeta) => void
  /** Switch to a tab: highlighted at once, page swapped as soon as it is ready. */
  go: (slug: string) => void
  close: (slug: string) => void
  move: (from: number, to: number) => void
  newTab: () => void
  replace: (fromSlug: string, meta: TabMeta) => void
  register: (meta: TabMeta, props: BodyProps, slot: HTMLElement) => void
  unregister: (slug: string, slot: HTMLElement) => void
}

const Ctx = createContext<Workspace | null>(null)
export const useToolWorkspace = () => useContext(Ctx)

/** The blank tab the + button opens: a page listing every daily tool. */
export const NEW_TAB: TabMeta = { slug: 'new-tab', name: 'New tab', icon: 'LayoutGrid', color: '#71717a' }

const STORE = 'tomato_tool_tabs'
const MAX_TABS = 12

function loadTabs(): TabMeta[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) || '[]') as unknown
    if (!Array.isArray(v)) return []
    return v.filter((t): t is TabMeta => !!t && typeof t.slug === 'string' && /^[a-z0-9-]{1,80}$/.test(t.slug) && typeof t.name === 'string' && typeof t.icon === 'string' && typeof t.color === 'string').slice(0, MAX_TABS)
  } catch { return [] }
}

const slugFrom = (path: string | null) => path?.match(/^\/tools\/([a-z0-9-]+)\/?$/)?.[1] ?? null

export default function ToolWorkspace({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = usePageRouter()
  const routeSlug = slugFrom(pathname)
  // The tab you clicked, shown as active right away instead of after the page arrives.
  const [pending, setPending] = useState<string | null>(null)
  useEffect(() => { setPending(null) }, [pathname])
  const active = pending ?? routeSlug
  const [tabs, setTabs] = useState<TabMeta[]>([])
  const [loaded, setLoaded] = useState(false)
  // Tools whose working area exists (visited at least once since the page loaded).
  const [mounted, setMounted] = useState<Record<string, BodyProps>>({})
  const nodes = useRef(new Map<string, HTMLDivElement>())
  const parking = useRef<HTMLDivElement>(null)
  const tabsRef = useRef(tabs)
  tabsRef.current = tabs

  // The page's own tab may already be registered (child effects run first): merge, don't overwrite.
  useEffect(() => {
    setTabs((cur) => {
      const saved = loadTabs()
      const merged = [...saved]
      for (const t of cur) if (!merged.some((x) => x.slug === t.slug)) merged.push(t)
      return merged.slice(-MAX_TABS)
    })
    setLoaded(true)
  }, [])
  useEffect(() => { if (loaded) try { localStorage.setItem(STORE, JSON.stringify(tabs)) } catch { /* private mode */ } }, [tabs, loaded])

  const nodeFor = (slug: string) => {
    let n = nodes.current.get(slug)
    if (!n) { n = document.createElement('div'); n.dataset.toolTab = slug; nodes.current.set(slug, n) }
    return n
  }

  const go = useCallback((slug: string) => {
    setPending(slug)
    router.push(`/tools/${slug}`)
  }, [router])

  const addTab = useCallback((meta: TabMeta) => {
    setTabs((cur) => {
      if (cur.some((t) => t.slug === meta.slug)) return cur.map((t) => (t.slug === meta.slug ? meta : t))
      const at = cur.findIndex((t) => t.slug === slugFrom(window.location.pathname))
      const next = [...cur]
      next.splice(at < 0 ? next.length : at + 1, 0, meta)
      // Too many tabs: drop the oldest one that is not on screen.
      while (next.length > MAX_TABS) next.splice(next.findIndex((t) => t.slug !== meta.slug && t.slug !== slugFrom(window.location.pathname)), 1)
      return next
    })
  }, [])

  // Visiting the New tab page directly still shows its tab.
  useEffect(() => { if (loaded && active === NEW_TAB.slug) addTab(NEW_TAB) }, [loaded, active, addTab])

  const register = useCallback((meta: TabMeta, props: BodyProps, slot: HTMLElement) => {
    const node = nodeFor(meta.slug)
    if (node.parentElement !== slot) slot.appendChild(node)
    setMounted((m) => (m[meta.slug] ? m : { ...m, [meta.slug]: props }))
    addTab(meta)
  }, [addTab])

  const unregister = useCallback((slug: string, slot: HTMLElement) => {
    const node = nodes.current.get(slug)
    if (node && node.parentElement === slot) parking.current?.appendChild(node)
  }, [])

  const open = useCallback((meta: TabMeta) => {
    addTab(meta)
    go(meta.slug)
  }, [addTab, go])

  const close = useCallback((slug: string) => {
    const cur = tabsRef.current
    const i = cur.findIndex((t) => t.slug === slug)
    const rest = cur.filter((t) => t.slug !== slug)
    setTabs(rest)
    setMounted((m) => { const { [slug]: _gone, ...keep } = m; return keep })
    const node = nodes.current.get(slug)
    nodes.current.delete(slug)
    // Let React unmount the tool first, then drop its node.
    setTimeout(() => node?.remove(), 0)
    if (slug === slugFrom(window.location.pathname)) {
      const next = rest[Math.min(i, rest.length - 1)]
      if (next) go(next.slug)
      else router.push('/tools')
    }
  }, [router, go])

  const move = useCallback((from: number, to: number) => {
    setTabs((cur) => {
      if (from === to || from < 0 || to < 0 || from >= cur.length || to >= cur.length) return cur
      const next = [...cur]
      const [t] = next.splice(from, 1)
      next.splice(to, 0, t)
      return next
    })
  }, [])

  const newTab = useCallback(() => {
    addTab(NEW_TAB)
    go(NEW_TAB.slug)
  }, [addTab, go])

  const replace = useCallback((fromSlug: string, meta: TabMeta) => {
    setTabs((cur) => {
      const without = cur.filter((t) => t.slug !== meta.slug)
      const i = without.findIndex((t) => t.slug === fromSlug)
      if (i < 0) return [...without, meta]
      const next = [...without]
      next[i] = meta
      return next
    })
    go(meta.slug)
  }, [go])

  useEffect(() => {
    if (!loaded) return
    for (const t of tabs) if (t.slug !== routeSlug) router.prefetch(`/tools/${t.slug}`)
    router.prefetch(`/tools/${NEW_TAB.slug}`)
  }, [tabs, loaded, routeSlug, router])

  const value = useMemo<Workspace>(() => ({ tabs, active, open, go, close, move, newTab, replace, register, unregister }), [tabs, active, open, go, close, move, newTab, replace, register, unregister])

  return (
    <Ctx.Provider value={value}>
      {active && <ToolTabsBar />}
      {/* While the next tab loads, the old page fades back a little instead of sitting still. */}
      <div className={`transition-opacity duration-200 ease-out ${pending && pending !== routeSlug ? 'pointer-events-none opacity-40' : 'opacity-100'}`}>{children}</div>
      <div ref={parking} hidden aria-hidden />
      {Object.entries(mounted).map(([slug, p]) => {
        const node = nodes.current.get(slug)
        return node ? createPortal(<ToolBody slug={slug} kind={p.kind} peers={p.peers} />, node, slug) : null
      })}
    </Ctx.Provider>
  )
}

/** Where the active tool's working area appears on its page. */
export function ToolSlot({ meta, kind, peers, fallback }: { meta: TabMeta; kind: BodyProps['kind']; peers: ToolPeer[]; fallback?: ReactNode }) {
  const ws = useToolWorkspace()
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  // Before paint, so a tool you come back to shows at once (no skeleton flash).
  useLayoutEffect(() => {
    const slot = ref.current
    if (!ws || !slot) return
    ws.register(meta, { kind, peers }, slot)
    setReady(true)
    return () => ws.unregister(meta.slug, slot)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- register once per tool
  }, [meta.slug])

  // Outside the workspace (should not happen), render the tool directly.
  if (!ws) return <ToolBody slug={meta.slug} kind={kind} peers={peers} />
  return (
    <>
      <div ref={ref} key={meta.slug} className="animate-[tool-in_220ms_cubic-bezier(0.22,1,0.36,1)]" />
      {!ready && fallback}
    </>
  )
}
