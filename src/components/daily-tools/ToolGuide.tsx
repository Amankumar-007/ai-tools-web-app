import type { ToolGuide as Guide } from '@/lib/daily-tools/guides'

/** Long-form guide under a Daily Tool (server-rendered, so the whole text is in the page's HTML). */
export default function ToolGuide({ guide, toolName, color }: { guide: Guide; toolName: string; color: string }) {
  return (
    <section id="guide" className="scroll-mt-28 print:hidden" aria-labelledby="guide-heading">
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} aria-hidden />Guide
      </p>
      <h2 id="guide-heading" className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-[1.75rem] dark:text-white">{guide.heading}</h2>
      <p className="sr-only">A guide to the {toolName}.</p>
      <div className="mt-6 divide-y divide-zinc-200/80 rounded-3xl border border-zinc-200/80 bg-white dark:divide-white/[0.06] dark:border-white/[0.07] dark:bg-white/[0.025]">
        {guide.sections.map((section, i) => (
          <article key={section.title} className="grid gap-x-5 p-5 sm:grid-cols-[2rem_minmax(0,1fr)] sm:p-7">
            <span className="mb-3 font-mono text-xs font-semibold tabular-nums sm:mb-0 sm:pt-1" style={{ color }} aria-hidden>{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h3 className="text-base font-semibold text-zinc-900 sm:text-lg dark:text-white">{section.title}</h3>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {section.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 40)}>{paragraph}</p>)}
              </div>
              {section.list && (
                <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {section.list.map((item) => (
                    <li key={item.slice(0, 40)} className="flex gap-3">
                      <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-500" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
