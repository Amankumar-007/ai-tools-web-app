'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import { usePathname } from 'next/navigation'

type Index = typeof import('@/components/daily-tools/launcher-index')

/** Minimal 404: what was missing, a best guess or two, and a way home. */
export default function NotFoundClient() {
  const pathname = usePathname() || '/'
  const [index, setIndex] = useState<Index | null>(null)

  useEffect(() => {
    let alive = true
    import('@/components/daily-tools/launcher-index').then((m) => { if (alive) setIndex(m) }).catch(() => {})
    return () => { alive = false }
  }, [])

  const guesses = useMemo(() => (index ? index.suggestForPath(pathname, 3) : []), [index, pathname])

  let shown = pathname
  try { shown = decodeURIComponent(pathname) } catch { /* keep raw */ }
  if (shown.length > 48) shown = shown.slice(0, 46) + '…'

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-6 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="w-full max-w-sm">
        <p className="font-mono text-sm text-zinc-400">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-500">
          Nothing lives at <code className="font-mono text-zinc-700 dark:text-zinc-300">{shown}</code>.
        </p>

        {guesses.length > 0 && (
          <div className="mt-8">
            <p className="text-xs text-zinc-400">Did you mean</p>
            <ul className="mt-2 divide-y divide-zinc-100 border-y border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
              {guesses.map((g) => (
                <li key={g.id}>
                  <Link href={g.href} className="flex items-center justify-between py-2.5 text-sm hover:text-orange-600 dark:hover:text-orange-400">
                    {g.label}
                    <span aria-hidden className="text-zinc-300 dark:text-zinc-600">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 flex gap-4 text-sm">
          <Link href="/" className="font-medium underline underline-offset-4 hover:text-orange-600 dark:hover:text-orange-400">Go home</Link>
          <Link href="/tools" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white">Daily tools</Link>
          <Link href="/ai-tools" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white">AI tools</Link>
        </div>
      </div>
    </main>
  )
}
