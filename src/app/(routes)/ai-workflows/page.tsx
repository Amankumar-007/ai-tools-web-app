'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import Link from '@/components/PageTransitionLink';
import { ArrowRight, Clock3, Search, X } from 'lucide-react';
import ToolPageNavbar from '@/components/ToolPageNavbar';
import {
  chipClass, chipCount, chipRow, EmptyState, fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, secondaryButton, SectionHeading, stickyBar, surface,
} from '@/components/ui/page-chrome';
import { agentWorkflows } from '@/app/data/agent-workflows';

const HUES = ['#f97316', '#8b5cf6', '#0ea5e9', '#e11d48', '#10b981', '#f59e0b', '#6366f1', '#14b8a6'];

const categories = ['All', ...new Set(agentWorkflows.map((workflow) => workflow.category))];

export default function AIWorkflowsPage() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const search = query.trim().toLowerCase();
    return agentWorkflows.filter((workflow) =>
      (category === 'All' || workflow.category === category) &&
      (!search || `${workflow.title} ${workflow.description} ${workflow.category} ${workflow.steps.map((step) => step.title).join(' ')}`.toLowerCase().includes(search))
    );
  }, [category, query]);

  const totalSteps = agentWorkflows.reduce((count, workflow) => count + workflow.steps.length, 0);
  const clearAll = () => { setQuery(''); setCategory('All'); };

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">
        <header className="max-w-3xl">
          <HeroPill>AI workflow guides</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Build a better <span className={gradientText}>way to work.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Practical, step-by-step guides for using AI in real work. Choose a workflow, gather what you need, follow the steps, and check the result before sharing it.
          </p>
          <dl className="mt-8 grid max-w-md grid-cols-3 divide-x divide-zinc-200/80 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/60 backdrop-blur dark:divide-white/[0.07] dark:border-white/[0.07] dark:bg-white/[0.02]">
            {[[agentWorkflows.length, 'guides'], [categories.length - 1, 'topics'], [totalSteps, 'build steps']].map(([value, label]) => (
              <div key={label} className="px-4 py-3">
                <dt className="sr-only">{label}</dt>
                <dd className="text-xl font-semibold tabular-nums">{value}</dd>
                <dd className="text-xs text-zinc-500 dark:text-zinc-400">{label}</dd>
              </div>
            ))}
          </dl>
        </header>

        <section aria-label="Find workflows" className={`${stickyBar} mt-12`}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search workflows, tasks, or steps" aria-label="Search workflows" className={`${fieldClass} pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden`} />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"><X className="h-4 w-4" /></button>}
          </div>
          <div className={`${chipRow} mt-2.5`} role="group" aria-label="Workflow categories">
            {categories.map((item) => {
              const count = item === 'All' ? agentWorkflows.length : agentWorkflows.filter((workflow) => workflow.category === item).length;
              return (
                <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={chipClass(category === item)}>
                  {item} <span className={chipCount(category === item)}>{count}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="workflow-results">
          <SectionHeading
            eyebrow={category === 'All' ? 'Browse the guides' : 'Topic'}
            id="workflow-results"
            title={category === 'All' ? 'Explore workflows' : `${category} workflows`}
            aside={`${matches.length} ${matches.length === 1 ? 'guide' : 'guides'} found`}
          />
          {matches.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {matches.map((workflow, i) => {
                const Icon = workflow.icon;
                const hue = HUES[i % HUES.length];
                return (
                  <Link key={workflow.slug} href={`/ai-workflows/${workflow.slug}`} style={{ '--tool': hue, '--tool-soft': `${hue}1a`, '--tool-ring': `${hue}40` } as CSSProperties}
                    className={`${surface} group flex flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--tool-ring)] hover:shadow-[0_16px_40px_-22px_var(--tool)] dark:hover:border-[var(--tool-ring)]`}>
                    <div className="flex items-start justify-between gap-4">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--tool-soft)] text-[var(--tool)] transition-colors group-hover:bg-[var(--tool)] group-hover:text-white"><Icon size={20} /></span>
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">{workflow.category}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold tracking-tight">{workflow.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{workflow.description}</p>
                    <ol className="mt-5 space-y-2 border-t border-zinc-200/70 pt-4 text-sm text-zinc-600 dark:border-white/[0.06] dark:text-zinc-400">
                      {workflow.steps.slice(0, 3).map((step, index) => (
                        <li key={step.id} className="flex gap-2.5"><span className="font-mono text-xs font-semibold leading-5 text-[var(--tool)]">0{index + 1}</span><span>{step.title}</span></li>
                      ))}
                    </ol>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                      <span className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"><Clock3 size={14} /> {workflow.estimatedTime} <span aria-hidden="true">·</span> {workflow.difficulty}</span>
                      <span className="flex items-center gap-1 text-sm font-medium text-zinc-500 transition-colors group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white">View guide <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" /></span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState title="No workflows found" hint="Try a different search or topic." action={<button type="button" onClick={clearAll} className={secondaryButton}>Clear filters</button>} />
          )}
        </section>
      </main>
    </div>
  );
}
