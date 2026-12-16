import Link from "@/components/PageTransitionLink";
import type { CSSProperties } from "react";
import {
  ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, FileText, Mail, Monitor, Search, ShieldCheck, Workflow, Zap,
} from "lucide-react";

import JsonLd, {
  breadcrumbListStructuredData,
  faqPageStructuredData,
} from "@/components/JsonLd";
import ToolPageNavbar from "@/components/ToolPageNavbar";
import { NewsletterSignup } from "@/components/growth/newsletter-signup";
import { gradientText, HeroPill, PageBackdrop, pageShell, SectionHeading, surface } from "@/components/ui/page-chrome";
import { SITE_URL } from "@/metadata-utils";

const entryPoints = [
  { href: "/ai-tools", title: "AI Tools Directory", detail: "Find AI tools by task and pricing", icon: Search, color: "#f97316" },
  { href: "/tomato-ai", title: "TomatoAi Assistant", detail: "Ask, brainstorm, and draft", icon: Zap, color: "#8b5cf6" },
  { href: "/tools", title: "Daily Tools", detail: "Work with PDFs, images, and more", icon: FileText, color: "#0ea5e9" },
  { href: "/n8n-templates", title: "n8n Templates", detail: "Start with a ready-made workflow", icon: Workflow, color: "#e11d48" },
];

const steps = [
  {
    title: "Choose a tool",
    description: "Browse the directory when you need to find software. Open Daily Tools or the Assistant when you have a task to finish.",
  },
  {
    title: "Add what the tool needs",
    description: "Enter a search term, describe what you want to create, or select a file. An AI tool may ask you to sign in before it runs.",
  },
  {
    title: "Use the result",
    description: "Open a listing to visit its provider, review and refine an AI draft, or copy or download a result where the tool supports it.",
  },
];

const faqs = [
  {
    question: "Do I need an account to use TomatoAi?",
    answer: "You can browse the AI directory and use browser-based tools like the GST calculator without an account. AI features such as the Email Writer require sign-in and count toward your plan’s usage limits.",
  },
  {
    question: "Can I run n8n workflows in TomatoAi?",
    answer: "Browse the template library, copy or download a workflow’s JSON, then import it into your own n8n instance. Connect the accounts the workflow needs and test it there.",
  },
  {
    question: "Can I use the AI tools in languages other than English?",
    answer: "The AI tools in Daily Tools can write in Hindi, Hinglish, and other languages. Pick an output language in a tool such as the Email Writer or Translator.",
  },
];

const textLink = "inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 underline-offset-4 transition-colors hover:text-zinc-950 hover:underline dark:text-zinc-300 dark:hover:text-white";

export default function AboutPage() {
  return (
    <div className={pageShell}>
      <JsonLd data={[
        breadcrumbListStructuredData([
          { name: "Home", url: SITE_URL },
          { name: "About TomatoAi", url: `${SITE_URL}/about` },
        ]),
        faqPageStructuredData(faqs),
      ]} />
      <PageBackdrop height={720} />
      <div className="relative"><ToolPageNavbar /></div>

      <main id="about-content" className="relative mx-auto max-w-6xl px-5 pb-20 pt-32 sm:pt-36">
        <header className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14">
          <div>
            <HeroPill>About TomatoAi</HeroPill>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
              Find the right tool. <span className={`${gradientText} sm:whitespace-nowrap`}>Get it done.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
              TomatoAi brings AI discovery and everyday tools together. Find software for a task,
              get help writing or researching, or handle PDFs, images, and calculations in your browser.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/tools" className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">
                Explore Daily Tools <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <a href="#how-it-works" className={textLink}>
                See how it works <ArrowDown aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>
          </div>

          <nav data-page-transition-feature className={`${surface} p-3 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.25)] dark:shadow-none`} aria-labelledby="start-title">
            <h2 id="start-title" className="px-3 pb-2 pt-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">What do you want to do?</h2>
            <ul>
              {entryPoints.map(({ href, title, detail, icon: Icon, color }) => (
                <li key={href}>
                  <Link
                    href={href}
                    style={{ "--tool": color, "--tool-soft": `${color}1a` } as CSSProperties}
                    className="group flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.04]"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--tool-soft)] text-[var(--tool)] transition-colors group-hover:bg-[var(--tool)] group-hover:text-white">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-zinc-900 dark:text-white">{title}</span>
                      <span className="block text-[13px] text-zinc-500 dark:text-zinc-400">{detail}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:text-zinc-600 dark:group-hover:text-white" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <section id="how-it-works" aria-labelledby="how-title" className="mt-24 scroll-mt-28">
          <SectionHeading eyebrow="Step by step" id="how-title" title="How TomatoAi works" aside="Start with the task you have in mind and follow the tool’s instructions." />
          <ol className="grid gap-4 md:grid-cols-3">
            {steps.map(({ title, description }, index) => (
              <li key={title} className={`${surface} p-6`}>
                <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-rose-500 text-sm font-semibold text-white">{index + 1}</span>
                <h3 className="mt-5 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="processing-title" className="mt-24">
          <SectionHeading eyebrow="Your data" id="processing-title" title="What happens to your input?" aside="How TomatoAi handles your files and text depends on the tool you choose." />
          <div className="grid gap-4 md:grid-cols-2">
            <article className={`${surface} flex flex-col p-6 sm:p-7`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><Monitor aria-hidden="true" className="h-5 w-5" /></span>
              <h3 className="mt-5 text-lg font-semibold">Tools that run in your browser</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">Utilities such as the GST calculator and image compressor process their inputs on your device. Those inputs stay in your browser.</p>
              <Link href="/tools/gst-calculator" className={`${textLink} mt-5`}>Try the GST calculator <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
            </article>
            <article className={`${surface} flex flex-col p-6 sm:p-7`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400"><Zap aria-hidden="true" className="h-5 w-5" /></span>
              <h3 className="mt-5 text-lg font-semibold">Tools that use an AI model</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">Tools such as the Email Writer send the details you enter to TomatoAi’s server. The server passes the request to an AI provider and returns a draft you can refine.</p>
              <Link href="/tools/email-writer" className={`${textLink} mt-5`}>Try the Email Writer <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
            </article>
          </div>
          <Link href="/privacy" className="mt-5 inline-flex items-center gap-1.5 text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" /> Read the Privacy Policy <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </section>

        <section aria-labelledby="why-title" className={`${surface} relative mt-24 grid gap-8 overflow-hidden p-6 sm:p-10 md:grid-cols-2 md:gap-12`}>
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl dark:bg-orange-500/[0.08]" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Our story</p>
            <h2 id="why-title" className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">Why we built TomatoAi</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Finding a tool often means sorting through lists and switching between tabs. We built
              TomatoAi to bring that search and common tasks like compressing an image or drafting an
              email into one place.
            </p>
          </div>
          <div className="relative md:border-l md:border-zinc-200/80 md:pl-12 dark:md:border-white/[0.07]">
            <h3 className="text-lg font-semibold">Start with an example</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">Browse reusable prompts for writing, research, and coding, or start with an n8n template for a task you repeat.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[["/prompts", "Prompt library"], ["/n8n-templates", "n8n templates"]].map(([href, label]) => (
                <Link key={href} href={href} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white">
                  {label} <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="faq-title" className="mx-auto mt-24 max-w-3xl">
          <SectionHeading center eyebrow="Questions" id="faq-title" title="Common questions" />
          <div className={`${surface} divide-y divide-zinc-200/80 dark:divide-white/[0.06]`}>
            {faqs.map(({ question, answer }, i) => (
              <details key={question} open={i === 0} className="group px-5 sm:px-6 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-zinc-900 transition-colors hover:text-zinc-600 dark:text-white dark:hover:text-zinc-300">
                  {question}
                  <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="-mt-1 pb-5 pr-8 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="updates-title" className={`${surface} mt-24 grid items-center gap-6 p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]`}>
          <div>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400"><Mail aria-hidden="true" className="h-5 w-5" /></span>
            <h2 id="updates-title" className="mt-4 text-2xl font-semibold tracking-tight">Get TomatoAi updates</h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Sign up for new tool discoveries and practical tips.</p>
          </div>
          <NewsletterSignup source="about" />
        </section>

        <footer className="mt-16 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-zinc-200/80 pt-8 text-sm text-zinc-500 dark:border-white/[0.07] dark:text-zinc-400">
          <Link href="/" className="hover:text-zinc-900 dark:hover:text-white">TomatoAi home</Link>
          <Link href="/pricing" className="hover:text-zinc-900 dark:hover:text-white">Plans and limits</Link>
          <a href="mailto:support@tomatoai.in" className="hover:text-zinc-900 dark:hover:text-white">Contact support</a>
        </footer>
      </main>
    </div>
  );
}
