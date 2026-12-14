import type { Metadata } from 'next'

import JsonLd, { faqPageStructuredData } from '@/components/JsonLd'
import ToolPageNavbar from '@/components/ToolPageNavbar'
import ToolsHub from '@/components/daily-tools/ToolsHub'
import { getHubTools } from '@/lib/daily-tools/hub-data'
import { DAILY_TOOLS, NEW_SLUGS } from '@/lib/daily-tools/registry'
import { HUB_FAQS, hubGraph, hubImageUrl } from '@/lib/daily-tools/seo'
import { createPageMetadata, SITE_URL } from '@/metadata-utils'

const hubMeta = createPageMetadata({
  title: `${DAILY_TOOLS.length} Free Online Tools: PDF Converter, Background Remover, QR Code & More`,
  description: 'Free tools that run in your browser: AI background remover, voice to text, PDF to Word, QR codes, image compressor, GST invoices, video downloaders and calculators.',
  keywords: ['free online tools', 'background remover', 'voice to text', 'PDF to Word converter', 'favicon generator', 'QR code generator', 'GST invoice generator', 'LinkedIn video downloader', 'image compressor', 'EMI calculator', 'Hinglish translator'],
  path: '/tools',
})

export const metadata: Metadata = {
  ...hubMeta,
  alternates: { ...hubMeta.alternates, languages: { 'en-IN': `${SITE_URL}/tools`, 'x-default': `${SITE_URL}/tools` } },
  openGraph: { ...hubMeta.openGraph, locale: 'en_IN', images: [{ url: hubImageUrl, width: 1200, height: 630, alt: 'TomatoAi Daily Tools: free online tools' }] },
  twitter: { ...hubMeta.twitter, images: [hubImageUrl] },
}

const EDGES = [
  { title: 'Your files never leave your device', text: 'PDF, image, favicon, QR and invoice tools run inside your browser, so contracts, photos and bank details are never uploaded.' },
  { title: 'Built for India', text: 'GST invoices with UPI QR, UPI and WhatsApp QR codes, rupees in lakh and crore, Indian BMI cut-offs, and Indian letter formats.' },
  { title: 'Hinglish and 11 Indian languages', text: 'Every AI tool can answer in Hindi, Hinglish, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi or Urdu.' },
  { title: 'Refine in one click', text: 'Make a result shorter, friendlier or more formal, or switch its language, then send it to another tool.' },
  { title: 'Share anything', text: 'Copy a link that reopens the exact numbers, send results on WhatsApp, download them or print them cleanly.' },
]

export default function ToolsPage() {
  const hubTools = getHubTools()
  const stats = [
    { value: DAILY_TOOLS.length, label: 'free tools' },
    { value: hubTools.filter((t) => t.onDevice).length, label: 'on-device AI' },
    { value: hubTools.filter((t) => t.kind !== 'ai' && !t.signIn).length, label: 'need no sign-in' },
    { value: '0', label: 'watermarks' },
  ]
  const card = 'rounded-3xl border border-zinc-200/80 bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.025] sm:p-8'

  return (
    <div className="relative min-h-screen overflow-x-clip bg-zinc-50 font-sans text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100">
      {/* Quiet background: a faint dot grid and two soft glows behind the hero. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[640px] [mask-image:linear-gradient(to_bottom,black,transparent)]">
        <div className="absolute inset-0 bg-[radial-gradient(rgba(24,24,27,0.07)_1px,transparent_1px)] [background-size:22px_22px] dark:bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)]" />
        <div className="absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-orange-300/30 via-rose-300/20 to-violet-300/30 blur-3xl dark:from-orange-500/[0.12] dark:via-rose-500/[0.07] dark:to-violet-500/[0.12]" />
      </div>
      <JsonLd data={[hubGraph(DAILY_TOOLS), faqPageStructuredData(HUB_FAQS)]} />
      <ToolPageNavbar />
      <main className="relative mx-auto max-w-6xl px-5 pb-20 pt-28">
        <header className="mb-10 max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
            <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-60 motion-reduce:animate-none" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-violet-500" /></span>
            New: {NEW_SLUGS.size} tools for design, YouTube, SEO, PDFs and developers
          </p>
          <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.1] tracking-tight md:text-[3.25rem]">
            {DAILY_TOOLS.length} free tools that <span className="bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">actually do the work</span>
          </h1>
          <p data-speakable className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400 md:text-lg">
            Remove photo backgrounds, turn voice notes into text, convert PDFs, make QR codes, save LinkedIn videos, send GST invoices and write with AI. Most run entirely in your browser, so your files stay yours.
          </p>
          <dl className="mt-7 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="border-l border-zinc-200 pl-4 dark:border-white/10">
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-2xl font-semibold tabular-nums tracking-tight">{s.value}</dd>
                <dd className="text-xs text-zinc-500 dark:text-zinc-400">{s.label}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 hidden text-sm text-zinc-500 dark:text-zinc-500 md:block">Tip: press <kbd className="rounded-md border border-zinc-300 bg-white px-1.5 py-0.5 font-mono text-xs dark:border-white/10 dark:bg-white/5">/</kbd> to search here, or <kbd className="rounded-md border border-zinc-300 bg-white px-1.5 py-0.5 font-mono text-xs dark:border-white/10 dark:bg-white/5">Ctrl</kbd> + <kbd className="rounded-md border border-zinc-300 bg-white px-1.5 py-0.5 font-mono text-xs dark:border-white/10 dark:bg-white/5">K</kbd> anywhere on the site.</p>
        </header>

        <ToolsHub tools={hubTools} />

        <section className={`mt-6 ${card}`} aria-labelledby="why">
          <h2 id="why" className="text-lg font-semibold tracking-tight">What makes these different</h2>
          <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {EDGES.map((e, i) => (
              <li key={e.title} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900">{i + 1}</span>
                <div><h3 className="text-sm font-semibold">{e.title}</h3><p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{e.text}</p></div>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-zinc-500">AI writing tools need a free account and use your daily AI allowance. On-device AI tools and all other tools are unlimited and never need one.</p>
        </section>

        <section className={`mt-6 ${card}`} aria-labelledby="faq">
          <h2 id="faq" className="text-lg font-semibold tracking-tight">Frequently asked questions</h2>
          <dl className="mt-5 grid gap-x-10 gap-y-6 md:grid-cols-2">
            {HUB_FAQS.map((f) => <div key={f.question}><dt className="text-sm font-semibold">{f.question}</dt><dd className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{f.answer}</dd></div>)}
          </dl>
        </section>
      </main>
    </div>
  )
}
