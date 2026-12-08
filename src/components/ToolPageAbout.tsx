import JsonLd, { faqPageStructuredData } from '@/components/JsonLd'

export interface ToolAboutContent {
  /** Heading for the explainer block, e.g. "About the AI Summarizer". */
  heading: string
  /** One or two paragraphs describing what the tool does and who it is for. */
  intro: string[]
  /** Numbered "how to use it" steps. */
  steps: Array<{ title: string; text: string }>
  faqs: Array<{ question: string; answer: string }>
}

// Server-rendered explainer + FAQ that sits below an interactive tool.
//
// The tool UIs themselves are a heading, an input and a button — perfectly
// usable, but only a few dozen words of indexable text, which is why they were
// all flagged as thin content. This block gives each page the substance a
// search engine (and a first-time visitor) needs, and ships FAQ structured
// data alongside it.
export default function ToolPageAbout({ content, forceLight = false }: { content: ToolAboutContent; forceLight?: boolean }) {
  // `forceLight` keeps the block light on pages that have no dark theme.
  const d = (cls: string) => (forceLight ? '' : cls)
  const card = `rounded-3xl border border-zinc-200/80 bg-white ${d('dark:border-white/[0.07] dark:bg-white/[0.025]')}`
  return (
    <section className={`border-t border-zinc-200/80 bg-zinc-50 font-sans text-zinc-900 ${d('dark:border-white/[0.06] dark:bg-[#09090b] dark:text-zinc-100')}`}>
      <JsonLd data={faqPageStructuredData(content.faqs)} />
      <div className="mx-auto max-w-4xl px-5 py-20">
        <p className={`text-xs font-semibold uppercase tracking-wider text-orange-600 ${d('dark:text-orange-400')}`}>Overview</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{content.heading}</h2>
        <div className={`mt-4 flex flex-col gap-4 text-[15px] leading-relaxed text-zinc-600 ${d('dark:text-zinc-400')}`}>
          {content.intro.map((paragraph) => <p key={paragraph.slice(0, 40)}>{paragraph}</p>)}
        </div>

        <h3 className="mt-14 text-xl font-semibold tracking-tight">How to use it</h3>
        <ol className={`mt-5 grid gap-3 ${content.steps.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {content.steps.map((step, index) => (
            <li key={step.title} className={`${card} p-5`}>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-rose-500 text-sm font-semibold text-white">{index + 1}</span>
              <h4 className="mt-4 font-semibold">{step.title}</h4>
              <p className={`mt-1.5 text-sm leading-relaxed text-zinc-600 ${d('dark:text-zinc-400')}`}>{step.text}</p>
            </li>
          ))}
        </ol>

        <h3 className="mt-14 text-xl font-semibold tracking-tight">Frequently asked questions</h3>
        <div className={`${card} mt-5 divide-y divide-zinc-200/80 ${d('dark:divide-white/[0.06]')}`}>
          {content.faqs.map((faq, i) => (
            <details key={faq.question} open={i === 0} className="group px-5 sm:px-6 [&_summary::-webkit-details-marker]:hidden">
              <summary className={`flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium transition-colors hover:text-zinc-600 ${d('dark:hover:text-zinc-300')}`}>
                <h4>{faq.question}</h4>
                <svg className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
              </summary>
              <p className={`-mt-1 pb-5 pr-8 text-sm leading-relaxed text-zinc-600 ${d('dark:text-zinc-400')}`}>{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
