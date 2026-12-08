'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { AgentStep } from '@/app/data/agent-workflows';
import { surface } from '@/components/ui/page-chrome';

export default function WorkflowSteps({ steps, workflowId }: { steps: AgentStep[]; workflowId: string }) {
  const [completed, setCompleted] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(`workflow-progress:${workflowId}`) || '[]');
      if (Array.isArray(saved)) setCompleted(saved.filter((id): id is string => typeof id === 'string' && steps.some((step) => step.id === id)));
    } catch { /* Storage is optional. */ }
  }, [workflowId, steps]);

  const toggleCompleted = (id: string) => {
    const next = completed.includes(id) ? completed.filter((item) => item !== id) : [...completed, id];
    setCompleted(next);
    try { window.localStorage.setItem(`workflow-progress:${workflowId}`, JSON.stringify(next)); } catch { /* Storage is optional. */ }
  };
  const copy = async (step: AgentStep) => {
    try {
      await navigator.clipboard.writeText(step.content);
      setCopied(step.id);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  const pct = Math.round((completed.length / Math.max(1, steps.length)) * 100);

  return (
    <div>
      <div className="mb-6 flex items-center gap-4" role="status">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-white/[0.06]">
          <span className="block h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-500 transition-all duration-500" style={{ width: `${pct}%` }} />
        </span>
        <span className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">{completed.length} of {steps.length} steps done</span>
      </div>
      <ol className="space-y-4">
        {steps.map((step, index) => {
          const done = completed.includes(step.id);
          return (
            <li key={step.id} className={`${surface} p-5 transition-colors sm:p-7 ${done ? 'border-emerald-500/30 dark:border-emerald-500/25' : ''}`}>
              <div className="flex items-start gap-4">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${done ? 'bg-emerald-500 text-white' : 'bg-gradient-to-br from-orange-500 to-rose-500 text-white'}`}>
                  {done ? <Check size={17} /> : index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{step.description}</p>
                    </div>
                    <a href={step.toolUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white">Open {step.toolName} <ExternalLink size={13} /></a>
                  </div>
                  <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50 dark:border-white/[0.06] dark:bg-black/30">
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 px-4 py-2.5 dark:border-white/[0.06]">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">{step.actionType === 'prompt' ? 'Prompt to adapt' : 'How to do it'}</span>
                      <button type="button" onClick={() => copy(step)} aria-label={`Copy instructions for ${step.title}`} className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${copied === step.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white'}`}>
                        {copied === step.id ? <Check size={14} /> : <Copy size={14} />} {copied === step.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="whitespace-pre-wrap px-4 py-4 font-mono text-[13px] leading-6 text-zinc-700 dark:text-zinc-300">{step.content}</p>
                  </div>
                  <button type="button" onClick={() => toggleCompleted(step.id)} aria-pressed={done} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white">
                    <span className={`flex h-4 w-4 items-center justify-center rounded border ${done ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-zinc-400 dark:border-zinc-600'}`}>{done && <Check size={12} />}</span>
                    {done ? 'Completed' : 'Mark complete'}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
