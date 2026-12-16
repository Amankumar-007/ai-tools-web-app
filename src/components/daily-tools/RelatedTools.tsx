import Link from '@/components/PageTransitionLink'
import type { CSSProperties } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'

import { ToolIcon } from '@/components/daily-tools/icons'
import type { DailyTool } from '@/lib/daily-tools/registry'

/** "More daily tools" grid: plain links with the tool's name and one-liner, so every tool page links to eight others. */
export default function RelatedTools({ tools, forName }: { tools: DailyTool[]; forName: string }) {
  return (
    <section id="more-tools" className="mt-20 scroll-mt-28 print:hidden" aria-labelledby="more-tools-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 id="more-tools-heading" className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">More daily tools like the {forName}</h2>
        <Link href="/tools" className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
          Browse all tools <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((t) => (
          <li key={t.slug}>
            <Link
              href={`/tools/${t.slug}`}
              style={{ '--tool': t.color, '--tool-soft': `${t.color}1a`, '--tool-ring': `${t.color}40` } as CSSProperties}
              className="group relative flex h-full flex-col rounded-2xl border border-zinc-200/80 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--tool-ring)] hover:shadow-[0_12px_30px_-16px_var(--tool)] dark:border-white/[0.07] dark:bg-white/[0.025] dark:hover:border-[var(--tool-ring)] dark:hover:bg-white/[0.04]"
            >
              <span className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--tool-soft)] text-[var(--tool)] transition-colors duration-200 group-hover:bg-[var(--tool)] group-hover:text-white">
                  <ToolIcon name={t.icon} className="h-5 w-5" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:text-zinc-600 dark:group-hover:text-white" aria-hidden />
              </span>
              <span className="mt-4 block text-sm font-semibold text-zinc-900 dark:text-white">{t.name}</span>
              <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-zinc-500 dark:text-zinc-400">{t.tagline}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
