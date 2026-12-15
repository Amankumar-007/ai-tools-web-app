'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'

import { CATEGORY_ORDER } from '@/lib/daily-tools/categories'
import { ToolIcon } from '../icons'
import { browseScope, searchLauncher, type LauncherItem } from '../launcher-index'
import { NEW_TAB, useToolWorkspace } from './ToolWorkspace'

/** Near-black brand colours vanish on dark cards: use neutral colours for those. */
function tint(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16)
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
  return Number.isNaN(n) || lum < 0.22 ? undefined : { background: `${hex}1c`, color: hex }
}

const ALL = browseScope('tools', 400)

/** What the + opens: every daily tool, searchable. Picking one turns this tab into that tool. */
export default function NewTabPage() {
  const ws = useToolWorkspace()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>('All')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { input.current?.focus() }, [])

  const openSlugs = new Set(ws?.tabs.map((t) => t.slug))
  const items = useMemo(() => {
    const base = q.trim() ? searchLauncher(q, { scope: 'tools', limit: 400 }) : ALL
    return cat === 'All' ? base : base.filter((i) => i.category === cat)
  }, [q, cat])
  const cats = useMemo(() => ['All', ...CATEGORY_ORDER.filter((c) => ALL.some((i) => i.category === c))], [])

  const pick = (it: LauncherItem) => {
    const meta = { slug: it.id, name: it.label, icon: it.icon, color: it.color }
    if (ws) ws.replace(NEW_TAB.slug, meta)
    else window.location.assign(it.href)
  }

  return (
    <div className="relative min-h-[calc(100vh-3rem)] overflow-x-clip bg-zinc-50 text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(0_0_0/0.06)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)] dark:bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.05)_1px,transparent_0)]" />
        <div className="absolute -top-48 left-1/2 h-[480px] w-[900px] max-w-[160vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(249_115_22/0.18),rgb(225_29_72/0.08)_45%,transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgb(249_115_22/0.14),rgb(139_92_246/0.08)_50%,transparent)]" />
      </div>

      <main className="relative mx-auto max-w-5xl animate-[tool-in_240ms_cubic-bezier(0.22,1,0.36,1)] px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <div className="text-center">
          <img src="/logo-128.webp" alt="" width={44} height={44} className="mx-auto h-11 w-11" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Open a tool</h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{ALL.length} free daily tools. Pick one to use it in this tab.</p>
        </div>

        <div className="mx-auto mt-7 flex max-w-xl items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 shadow-[0_10px_40px_-18px_rgba(0,0,0,0.25)] transition-all focus-within:border-zinc-300 focus-within:ring-4 focus-within:ring-zinc-900/5 dark:border-white/10 dark:bg-white/[0.04] dark:focus-within:border-white/20 dark:focus-within:ring-white/5">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && items[0]) { e.preventDefault(); pick(items[0]) } }}
            placeholder="Search tools: PDF, GST, resume, QR…"
            aria-label="Search daily tools"
            enterKeyHint="go"
            className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-zinc-400"
          />
        </div>

        <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0 [&::-webkit-scrollbar]:hidden">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${cat === c
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900'
                : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-white'}`}
            >
              {c}
            </button>
          ))}
        </div>

        {items.length ? (
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {items.map((it) => {
              const style = tint(it.color)
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => pick(it)}
                  className="group flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.25)] sm:p-4 dark:border-white/[0.07] dark:bg-white/[0.025] dark:hover:border-white/15 dark:hover:bg-white/[0.045]"
                >
                  <span className="flex w-full items-center justify-between">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${style ? '' : 'bg-zinc-900/10 text-zinc-800 dark:bg-white/15 dark:text-zinc-100'}`} style={style}>
                      <ToolIcon name={it.icon} className="h-[18px] w-[18px]" />
                    </span>
                    {openSlugs.has(it.id) && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-white/10 dark:text-zinc-400">Open</span>}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug text-zinc-900 dark:text-white">{it.label}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{it.hint}</span>
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <p className="mt-12 text-center text-sm text-zinc-500">No daily tool matches “{q}”{cat !== 'All' ? ` in ${cat}` : ''}.</p>
        )}
      </main>
    </div>
  )
}
