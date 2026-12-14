import type { ToolCategory, ToolKind } from './categories';
import type { DailyTool } from './registry';

/** Compact builder for the December 2026 batch (registry-more.ts and registry-more-ai.ts). */

type Pair = [string, string];
export type MoreTool = Omit<DailyTool, 'color'>;

const PRIVATE = ['Runs in your browser', 'No sign-in, no limits'];
const AI_EDGE = ['12 languages incl. Hinglish', 'One-click refine', 'History stays on your device'];

const GENERIC: Record<ToolKind, Pair> = {
  local: ['Is it free, and is my data uploaded?', 'It is free with no limits and no sign-up. Everything is worked out in your own browser, so what you type or open is never uploaded to our servers.'],
  online: ['Is it free?', 'Yes. It is free and needs no sign-up. Only the minimum needed for the lookup is sent to our server, and nothing is stored.'],
  ai: ['Is it free?', 'Yes, with a free account you get a daily allowance of AI tool runs. Your recent results are saved only in your own browser.'],
};

export function t(
  slug: string, name: string, category: ToolCategory, kind: ToolKind, icon: string,
  tagline: string, description: string, keywords: string[], intro: string[], steps: Pair[], faqs: Pair[],
  extra: Partial<MoreTool> & { edge?: string[] } = {},
): MoreTool {
  const base = kind === 'ai' ? AI_EDGE : kind === 'local' ? PRIVATE : ['No sign-in'];
  const all = faqs.length >= 3 ? faqs : [...faqs, GENERIC[extra.signIn ? 'ai' : kind]];
  return {
    slug, name, tagline, description, category, kind, icon, keywords, intro,
    ...extra,
    edge: [...base, ...(extra.edge ?? [])],
    steps: steps.map(([title, text]) => ({ title, text })),
    faqs: all.map(([question, answer]) => ({ question, answer })),
  };
}

