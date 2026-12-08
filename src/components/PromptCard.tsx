'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Prompt } from '@/data/prompt-library';
import { surface } from '@/components/ui/page-chrome';

export default function PromptCard({ prompt }: { prompt: Prompt }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(prompt.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className={`${surface} flex min-w-0 flex-col p-5 transition-colors hover:border-zinc-300 sm:p-6 dark:hover:border-white/[0.14]`}>
      <span className="w-fit rounded-full bg-orange-500/10 px-2.5 py-0.5 text-xs font-medium text-orange-700 dark:text-orange-300">{prompt.category}</span>
      <h3 className="mt-4 text-lg font-semibold tracking-tight">{prompt.title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{prompt.description}</p>
      <div className="mt-5 flex-1 rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4 dark:border-white/[0.06] dark:bg-black/30">
        <p className={`whitespace-pre-wrap font-mono text-[13px] leading-6 text-zinc-700 dark:text-zinc-300 ${expanded ? '' : 'line-clamp-4'}`}>{prompt.content}</p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className="py-2 text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white">
          {expanded ? 'Show less' : 'Read full prompt'}
        </button>
        <button type="button" onClick={handleCopy} aria-label={`Copy ${prompt.title} prompt`}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${copied ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950' : 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200'}`}>
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </article>
  );
}
