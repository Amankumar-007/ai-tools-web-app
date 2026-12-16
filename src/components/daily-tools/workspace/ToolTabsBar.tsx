'use client'

import { useEffect, useRef, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import { usePageRouter } from '@/components/PageTransition'
import { useTheme } from 'next-themes'
import { LayoutGrid, Moon, Plus, Sun, X } from 'lucide-react'

import { ToolIcon } from '../icons'
import { NEW_TAB, useToolWorkspace } from './ToolWorkspace'

/** Near-black brand colours vanish on the dark bar: those get a neutral tile instead. */
function tint(hex: string): { background: string; color: string } | undefined {
  const n = parseInt(hex.slice(1, 7), 16)
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
  return Number.isNaN(n) || lum < 0.22 ? undefined : { background: `${hex}24`, color: hex }
}
const neutralTile = 'bg-zinc-900/[0.08] text-zinc-700 dark:bg-white/[0.12] dark:text-zinc-200'

const iconBtn = 'flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-900/[0.07] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white'

/**
 * The bar on top of every tool page, in place of the site navbar: home, one tab per open tool,
 * a + that opens a New tab page listing every daily tool, then All tools and the theme switch.
 */
export default function ToolTabsBar() {
  const ws = useToolWorkspace()!
  const router = usePageRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [drag, setDrag] = useState<number | null>(null)
  const strip = useRef<HTMLDivElement>(null)

  // Keep the active tab in view when there are many.
  useEffect(() => {
    strip.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [ws.active, ws.tabs.length])

  // Ctrl/Cmd+Shift+→ / ← to move between tabs (the browser keeps Ctrl+T and Ctrl+W).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
      const i = ws.tabs.findIndex((t) => t.slug === ws.active)
      const next = ws.tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + ws.tabs.length) % ws.tabs.length]
      if (next && next.slug !== ws.active) { e.preventDefault(); ws.go(next.slug) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ws.tabs, ws.active, router])

  return (
    <header className="sticky top-0 z-40 select-none bg-[#e4e4e7] dark:bg-[#030304] print:hidden">
      <div className="flex h-[46px] items-end gap-1 px-2 sm:px-2.5">
        <Link href="/" aria-label="TomatoAI home" title="TomatoAI home" className="mb-[7px] flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-zinc-900/[0.07] dark:hover:bg-white/[0.08]">
          <img src="/logo-128.webp" alt="" width={20} height={20} className="h-5 w-5" />
        </Link>

        <div ref={strip} role="tablist" aria-label="Open tools" className="flex min-w-0 flex-1 items-end overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ws.tabs.map((t, i) => {
            const on = t.slug === ws.active
            const nextOn = ws.tabs[i + 1]?.slug === ws.active
            const style = tint(t.color)
            const isNew = t.slug === NEW_TAB.slug
            return (
              <div
                key={t.slug}
                draggable
                onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = 'move' }}
                onDragOver={(e) => { e.preventDefault(); if (drag !== null && drag !== i) { ws.move(drag, i); setDrag(i) } }}
                onDragEnd={() => setDrag(null)}
                className={`group relative flex h-[38px] min-w-[120px] max-w-[232px] flex-1 basis-0 animate-[tab-in_180ms_ease-out] items-center ${on ? 'z-10' : ''} ${drag === i ? 'opacity-50' : ''}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  title={t.name}
                  onPointerDown={(e) => { if (e.button === 0 && !on) ws.go(t.slug) }}
                  onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !on) { e.preventDefault(); ws.go(t.slug) } }}
                  onMouseEnter={() => router.prefetch(`/tools/${t.slug}`)}
                  onAuxClick={(e) => { if (e.button === 1) { e.preventDefault(); ws.close(t.slug) } }}
                  className={`relative flex h-full w-full min-w-0 items-center gap-2.5 rounded-t-[10px] pl-3 pr-9 text-left text-[12.5px] outline-none transition-[background-color,color,box-shadow] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-orange-500/60 ${on
                    ? 'bg-zinc-50 font-medium text-zinc-900 dark:bg-[#09090b] dark:text-zinc-50'
                    : 'text-zinc-600 dark:text-zinc-400'}`}
                >
                  {/* Hover pill on inactive tabs, inset like Chrome's */}
                  {!on && <span aria-hidden className="absolute inset-x-0.5 inset-y-1 rounded-lg transition-colors group-hover:bg-white/60 dark:group-hover:bg-white/[0.06]" />}
                  {/* Curved feet joining the active tab to the page below */}
                  {on && <>
                    <span aria-hidden className="pointer-events-none absolute -left-2.5 bottom-0 h-2.5 w-2.5 bg-[radial-gradient(circle_at_0_0,transparent_9.5px,var(--color-zinc-50)_10px)] dark:bg-[radial-gradient(circle_at_0_0,transparent_9.5px,#09090b_10px)]" />
                    <span aria-hidden className="pointer-events-none absolute -right-2.5 bottom-0 h-2.5 w-2.5 bg-[radial-gradient(circle_at_100%_0,transparent_9.5px,var(--color-zinc-50)_10px)] dark:bg-[radial-gradient(circle_at_100%_0,transparent_9.5px,#09090b_10px)]" />
                  </>}
                  <span
                    className={`relative flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] ${isNew || style ? '' : neutralTile}`}
                    style={isNew ? undefined : style}
                  >
                    {isNew ? <img src="/logo-128.webp" alt="" width={16} height={16} className="h-4 w-4" /> : <ToolIcon name={t.icon} className="h-3 w-3" />}
                  </span>
                  <span className="relative min-w-0 truncate">{t.name}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Close ${t.name}`}
                  title="Close tab"
                  onClick={() => ws.close(t.slug)}
                  className={`absolute right-2.5 z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full text-zinc-500 transition-all hover:bg-zinc-900/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/15 dark:hover:text-white ${on ? 'opacity-100' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100'}`}
                >
                  <X className="h-3 w-3" strokeWidth={2.5} />
                </button>
                {/* Divider between two inactive tabs */}
                {!on && !nextOn && i < ws.tabs.length - 1 && <span aria-hidden className="absolute right-0 top-1/2 h-4 w-px -translate-y-1/2 bg-zinc-400/50 transition-opacity group-hover:opacity-0 dark:bg-white/[0.12]" />}
              </div>
            )
          })}

          <button type="button" onClick={ws.newTab} aria-label="New tab" title="New tab: open another tool" className={`${iconBtn} mb-[3px] ml-1.5 h-[30px] w-[30px] shrink-0`}>
            <Plus className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="mb-[7px] flex shrink-0 items-center gap-0.5">
          <Link href="/tools" className="hidden h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-900/[0.07] hover:text-zinc-900 sm:flex dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white">
            <LayoutGrid className="h-3.5 w-3.5" /> All tools
          </Link>
          <button type="button" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} aria-label="Switch light or dark mode" title="Light / dark" className={iconBtn}>
            <Sun className="hidden h-4 w-4 dark:block" /><Moon className="h-4 w-4 dark:hidden" />
          </button>
        </div>
      </div>
    </header>
  )
}
