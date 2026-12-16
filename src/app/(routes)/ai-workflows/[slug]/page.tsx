import type { Metadata } from 'next';
import Link from '@/components/PageTransitionLink';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock3 } from 'lucide-react';
import { agentWorkflows } from '@/app/data/agent-workflows';
import { createPageMetadata, SITE_URL } from '@/metadata-utils';
import JsonLd, { breadcrumbListStructuredData, howToStructuredData } from '@/components/JsonLd';
import WorkflowSteps from './WorkflowSteps';
import ToolPageNavbar from '@/components/ToolPageNavbar';
import { PageBackdrop, pageShell, SectionHeading, surface } from '@/components/ui/page-chrome';

// Unknown addresses are a real 404, not a 200 page that says "not found".
export const dynamicParams = false;

export async function generateStaticParams() {
  return agentWorkflows.map((workflow) => ({ slug: workflow.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const workflow = agentWorkflows.find((item) => item.slug === slug);
  if (!workflow) return {};
  return createPageMetadata({
    title: `${workflow.title} - Step-by-Step AI Workflow`,
    description: workflow.description,
    path: `/ai-workflows/${workflow.slug}`,
    keywords: [workflow.title, 'AI workflow guide', workflow.category, 'AI automation', 'step-by-step tutorial'],
  });
}

export default async function WorkflowDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const workflow = agentWorkflows.find((item) => item.slug === slug);
  if (!workflow) notFound();
  const Icon = workflow.icon;

  return (
    <div className={pageShell}>
      <JsonLd data={breadcrumbListStructuredData([
        { name: 'Home', url: SITE_URL },
        { name: 'AI Workflows', url: `${SITE_URL}/ai-workflows` },
        { name: workflow.title, url: `${SITE_URL}/ai-workflows/${workflow.slug}` },
      ])} />
      <JsonLd data={howToStructuredData({
        name: workflow.title,
        description: workflow.description,
        steps: workflow.steps.map((step) => ({ name: step.title, text: `${step.description} ${step.content}` })),
      })} />

      <PageBackdrop height={560} />
      <div className="relative"><ToolPageNavbar /></div>

      <main className="relative mx-auto max-w-5xl px-5 pb-24 pt-28 sm:pt-32">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/ai-workflows" className="inline-flex items-center gap-1.5 transition-colors hover:text-zinc-900 dark:hover:text-white"><ArrowLeft size={15} /> All workflows</Link>
        </nav>
        <header className="mt-8">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-[0_8px_20px_-8px_rgb(249_115_22/0.7)]"><Icon size={22} /></span>
            <span className="rounded-full border border-zinc-200/80 bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">{workflow.category}</span>
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{workflow.title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">{workflow.description}</p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            {[<><Clock3 size={14} /> {workflow.estimatedTime}</>, workflow.difficulty, `${workflow.steps.length} steps`].map((item, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/70 px-3 py-1 text-zinc-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400">{item}</span>
            ))}
          </div>
        </header>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <section className={`${surface} p-6`}>
            <h2 className="text-base font-semibold">Before you start</h2>
            <ul className="mt-4 space-y-3">
              {workflow.prerequisites.map((item) => <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" />{item}</li>)}
            </ul>
          </section>
          <section className={`${surface} p-6`}>
            <h2 className="text-base font-semibold">What you will make</h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{workflow.outcome}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium">
              {[workflow.architecture.trigger, workflow.architecture.brain, workflow.architecture.action].map((part, i) => (
                <span key={i} className="contents">
                  {i > 0 && <span aria-hidden="true" className="text-zinc-400">→</span>}
                  <span className="rounded-lg bg-zinc-100 px-2.5 py-1.5 text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-300">{part}</span>
                </span>
              ))}
            </div>
          </section>
        </div>

        <section aria-labelledby="steps-heading" className="mt-16">
          <SectionHeading eyebrow="Build guide" id="steps-heading" title="Follow the steps" aside="Work through each step in order. Review the final output before you share or publish it." />
          <WorkflowSteps steps={workflow.steps} workflowId={workflow.slug} />
        </section>

        <div className="mt-14 border-t border-zinc-200/80 pt-7 dark:border-white/[0.07]">
          <Link href="/ai-workflows" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"><ArrowLeft size={16} /> Explore more workflows</Link>
        </div>
      </main>
    </div>
  );
}
