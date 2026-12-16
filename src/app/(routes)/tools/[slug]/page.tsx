import type { Metadata } from 'next'
import Link from '@/components/PageTransitionLink'
import { notFound } from 'next/navigation'
import { ArrowUpRight, Check, ChevronDown, ChevronRight } from 'lucide-react'

import JsonLd, { faqPageStructuredData } from '@/components/JsonLd'
import { ToolTile } from '@/components/daily-tools/icons'
import { ToolSlot } from '@/components/daily-tools/workspace/ToolWorkspace'
import RelatedTools from '@/components/daily-tools/RelatedTools'
import ToolGuide from '@/components/daily-tools/ToolGuide'
import { slugCat } from '@/lib/daily-tools/categories'
import { getToolGuide } from '@/lib/daily-tools/guides'
import { getToolPeers } from '@/lib/daily-tools/hub-data'
import { DAILY_TOOLS, getDailyTool, type DailyTool } from '@/lib/daily-tools/registry'
import { keyFacts, TOOLS_UPDATED, toolGraph, toolImageUrl, toolTitle } from '@/lib/daily-tools/seo'
import { createPageMetadata } from '@/metadata-utils'

// Every page is known at build time, so they are pre-rendered (fast, and fully crawlable).
export const dynamicParams = false
export function generateStaticParams() {
  return DAILY_TOOLS.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = getDailyTool((await params).slug)
  if (!tool) return {}
  const meta = createPageMetadata({ title: toolTitle(tool), description: tool.description, keywords: tool.keywords, path: `/tools/${tool.slug}` })
  return {
    ...meta,
    // No hreflang: the site has one language, and the tags were reported as conflicting with the canonical.
    // A share card made for each tool (app/og/tools/[slug]), instead of the generic poster.
    openGraph: { ...meta.openGraph, type: 'website', locale: 'en_IN', images: [{ url: toolImageUrl(tool.slug), width: 1200, height: 630, alt: `${tool.name}: ${tool.tagline}` }] },
    twitter: { ...meta.twitter, images: [toolImageUrl(tool.slug)] },
  }
}

/** How the tool is reached, in a few words, with the colour used for it across the tools pages. */
function access(tool: DailyTool) {
  if (tool.model) return { label: 'Free AI · runs on your device · no sign-in', dot: 'bg-violet-500', pill: 'border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300' }
  if (tool.kind === 'ai') return { label: 'AI tool · free account', dot: 'bg-orange-500', pill: 'border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-300' }
  if (tool.kind === 'online') return { label: tool.signIn ? 'Free · free account' : 'Free · no sign-in', dot: 'bg-sky-500', pill: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300' }
  return { label: 'Runs on your device · no sign-in', dot: 'bg-emerald-500', pill: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' }
}

const card = 'rounded-3xl border border-zinc-200/80 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]'

export default async function DailyToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const tool = getDailyTool((await params).slug)
  if (!tool) notFound()
  const guide = getToolGuide(tool.slug)
  // The tools most relevant to this one first (hand-picked in the guide), then the same category, then the rest: eight in all.
  const picked = (guide?.see ?? []).map((slug) => DAILY_TOOLS.find((t) => t.slug === slug)).filter((t): t is NonNullable<typeof t> => !!t && t.slug !== tool.slug)
  const ordered = [...picked, ...DAILY_TOOLS.filter((t) => t.category === tool.category), ...DAILY_TOOLS].filter((t) => t.slug !== tool.slug)
  const related = ordered.filter((t, i) => ordered.findIndex((u) => u.slug === t.slug) === i).slice(0, 8)
  const a = access(tool)
  const facts = keyFacts(tool)
  const jump = [
    { id: 'overview', label: 'Overview' },
    { id: 'how-to', label: 'How to use it' },
    ...(guide ? [{ id: 'guide', label: 'Guide' }] : []),
    { id: 'faq', label: 'Questions' },
    { id: 'more-tools', label: 'Similar tools' },
  ]

  return (
    <div className="relative min-h-screen overflow-x-clip bg-zinc-50 font-sans text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100">
      <JsonLd data={toolGraph(tool)} />
      <JsonLd data={faqPageStructuredData(tool.faqs)} />

      {/* Soft wash in the tool's own colour behind the header, over a faint dot grid. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] print:hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(0_0_0/0.06)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)] dark:bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.05)_1px,transparent_0)]" />
        <div className="absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full opacity-25 blur-3xl dark:opacity-20" style={{ background: `radial-gradient(closest-side, ${tool.color}, transparent)` }} />
      </div>

      <main className="relative mx-auto max-w-6xl animate-[tool-in_240ms_cubic-bezier(0.22,1,0.36,1)] px-5 pb-20 pt-6 sm:pt-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400 print:hidden">
          <Link href="/" className="transition-colors hover:text-zinc-900 dark:hover:text-white">Home</Link><ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
          <Link href="/tools" className="transition-colors hover:text-zinc-900 dark:hover:text-white">Daily Tools</Link><ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
          <Link href={`/tools?cat=${slugCat(tool.category)}`} className="hidden transition-colors hover:text-zinc-900 sm:inline dark:hover:text-white">{tool.category}</Link><ChevronRight className="hidden h-3.5 w-3.5 shrink-0 opacity-60 sm:block" aria-hidden />
          <span className="truncate font-medium text-zinc-900 dark:text-white" aria-current="page">{tool.name}</span>
        </nav>

        <header className="mb-8 print:mb-4">
          {/* Phones: icon beside the name, then the text across the full width. Wider screens: everything beside the icon. */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 sm:items-start sm:gap-x-5">
            <span className="sm:row-span-2 print:hidden"><ToolTile icon={tool.icon} color={tool.color} size="lg" /></span>
            <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-4xl md:text-[2.75rem]">{tool.name}</h1>
            <div className="col-span-2 mt-3 sm:col-span-1 sm:col-start-2 sm:mt-0">
              <p data-speakable className="max-w-2xl text-base leading-relaxed text-zinc-600 sm:mt-2 sm:text-lg dark:text-zinc-400">{tool.tagline}</p>
              <div className="mt-4 flex flex-wrap gap-2 print:hidden">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${a.pill}`}><span className={`h-1.5 w-1.5 rounded-full ${a.dot}`} aria-hidden />{a.label}</span>
                {tool.edge.map((e) => (
                  <span key={e} className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-white/70 px-3 py-1 text-xs text-zinc-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400">
                    <Check className="h-3 w-3 text-emerald-500" aria-hidden />{e}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </header>

        <ToolSlot
          meta={{ slug: tool.slug, name: tool.name, icon: tool.icon, color: tool.color }}
          kind={tool.kind}
          peers={tool.kind === 'ai' ? getToolPeers() : []}
          fallback={<div key="tool-loading" className="h-72 animate-pulse rounded-3xl border border-zinc-200/80 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]" />}
        />

        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12 print:hidden">
          <div className="min-w-0 space-y-14">
            <section id="overview" className="scroll-mt-28" aria-labelledby="overview-heading">
              <SectionLabel color={tool.color}>Overview</SectionLabel>
              <h2 id="overview-heading" className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">About the {tool.name}</h2>
              <p data-speakable className="mt-4 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{tool.description}</p>
              <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {tool.intro.map((paragraph) => <p key={paragraph.slice(0, 40)}>{paragraph}</p>)}
              </div>
            </section>

            <section id="how-to" className="scroll-mt-28" aria-labelledby="how-heading">
              <SectionLabel color={tool.color}>Step by step</SectionLabel>
              <h2 id="how-heading" className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">How to use the {tool.name}</h2>
              <ol className="mt-6 grid gap-3 md:grid-cols-3">
                {tool.steps.map((step, i) => (
                  <li key={step.title} className={`${card} relative p-5`}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ background: tool.color }}>{i + 1}</span>
                    <h3 className="mt-4 font-semibold text-zinc-900 dark:text-white">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{step.text}</p>
                  </li>
                ))}
              </ol>
            </section>

            {guide && <ToolGuide guide={guide} toolName={tool.name} color={tool.color} />}

            <section id="faq" className="scroll-mt-28" aria-labelledby="faq-heading">
              <SectionLabel color={tool.color}>Questions</SectionLabel>
              <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">Frequently asked questions</h2>
              <div className={`${card} mt-6 divide-y divide-zinc-200/80 dark:divide-white/[0.06]`}>
                {tool.faqs.map((faq, i) => (
                  <details key={faq.question} open={i === 0} className="group px-5 sm:px-6 [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-medium text-zinc-900 transition-colors hover:text-zinc-600 dark:text-white dark:hover:text-zinc-300">
                      <h3 className="text-[15px]">{faq.question}</h3>
                      <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180" aria-hidden />
                    </summary>
                    <p className="-mt-1 pb-5 pr-8 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar: the facts people check before they trust a tool, and a way around this long page. */}
          <aside className="lg:relative">
            <div className="space-y-4 lg:sticky lg:top-24">
              <section className={`${card} p-5`} aria-labelledby="glance">
                <h2 id="glance" className="text-sm font-semibold">{tool.name} at a glance</h2>
                <dl className="mt-4 space-y-3.5">
                  {facts.map((fact) => (
                    <div key={fact.label}>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{fact.label}</dt>
                      <dd className="mt-0.5 text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300">{fact.label === 'Last updated' ? <time dateTime={TOOLS_UPDATED}>{fact.value}</time> : fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <nav aria-label="On this page" className={`${card} hidden p-5 lg:block`}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">On this page</p>
                <ul className="mt-3 space-y-1">
                  {jump.map((j) => (
                    <li key={j.id}><a href={`#${j.id}`} className="block rounded-lg px-2 py-1.5 text-sm text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white">{j.label}</a></li>
                  ))}
                </ul>
                <Link href="/tools" className="mt-3 flex items-center justify-between rounded-xl border border-zinc-200/80 px-3 py-2 text-sm font-medium transition-colors hover:border-zinc-300 dark:border-white/[0.08] dark:hover:border-white/20">
                  All {DAILY_TOOLS.length} tools <ArrowUpRight className="h-4 w-4 text-zinc-400" aria-hidden />
                </Link>
              </nav>
            </div>
          </aside>
        </div>

        <RelatedTools tools={related} forName={tool.name} />
      </main>
    </div>
  )
}

function SectionLabel({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} aria-hidden />{children}
    </p>
  )
}
