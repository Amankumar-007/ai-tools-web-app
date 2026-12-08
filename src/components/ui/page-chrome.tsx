import type { ReactNode } from 'react'

/**
 * Shared look for the content pages (/tools, /ai-tools, /about, /trending, /pricing):
 * a faint dot grid with a warm glow behind the hero, a small pill above the H1, and section headings.
 * Server-safe (no hooks), so server and client pages can both use it.
 */

export const surface = 'rounded-3xl border border-zinc-200/80 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]'
export const pageShell = 'relative min-h-screen overflow-x-clip bg-zinc-50 font-sans text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100'

export function PageBackdrop({ height = 640 }: { height?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ height }}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(0_0_0/0.06)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)] dark:bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.05)_1px,transparent_0)]" />
      <div className="absolute -top-48 left-1/2 h-[520px] w-[1000px] max-w-[160vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(249_115_22/0.22),rgb(225_29_72/0.12)_45%,transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgb(249_115_22/0.16),rgb(139_92_246/0.1)_50%,transparent)]" />
    </div>
  )
}

export function HeroPill({ children, dot = 'bg-orange-500', ping = true }: { children: ReactNode; dot?: string; ping?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
      <span className="relative flex h-2 w-2">
        {ping && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${dot}`} />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dot}`} />
      </span>
      {children}
    </span>
  )
}

/** The orange-to-violet text used for the second half of a hero headline. */
export const gradientText = 'bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 bg-clip-text text-transparent'

export function SectionHeading({ eyebrow, title, id, aside, center = false }: { eyebrow?: string; title: ReactNode; id?: string; aside?: ReactNode; center?: boolean }) {
  return (
    <div className={`mb-6 flex flex-wrap items-end gap-3 ${center ? 'flex-col items-center text-center' : 'justify-between'}`}>
      <div>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">{eyebrow}</p>}
        <h2 id={id} className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{title}</h2>
      </div>
      {aside && <div className="text-sm text-zinc-500 dark:text-zinc-400">{aside}</div>}
    </div>
  )
}

/** Pill filter button, dark when selected. */
export const chipClass = (on: boolean) =>
  `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on
    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900'
    : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white'}`

/** Small count shown inside a chip. */
export const chipCount = (on: boolean) => `text-xs tabular-nums ${on ? 'opacity-70' : 'text-zinc-400 dark:text-zinc-500'}`

/** Text inputs and selects in the shared style. */
export const fieldClass = 'w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/25 dark:focus:ring-white/5'

/** Sticky bar under the site header that holds search and filters. */
export const stickyBar = 'sticky top-16 z-20 -mx-5 mb-10 border-b border-zinc-200/70 bg-zinc-50/85 px-5 py-3 backdrop-blur-xl supports-[backdrop-filter]:bg-zinc-50/70 dark:border-white/[0.06] dark:bg-[#09090b]/80 dark:supports-[backdrop-filter]:bg-[#09090b]/65 sm:mx-0 sm:rounded-2xl sm:border sm:px-3 sm:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.08)] dark:sm:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)]'

/** A row of chips that scrolls sideways on phones instead of wrapping. */
export const chipRow = '-mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden'

/** Primary and secondary buttons. */
export const primaryButton = 'inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200'
export const secondaryButton = 'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white'

/** Empty state for a filtered list. */
export function EmptyState({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <div className={`${surface} flex flex-col items-center px-6 py-16 text-center`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{hint}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
