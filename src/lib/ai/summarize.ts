import { getLanguage } from '@/lib/daily-tools/languages';

/** Options and prompts of the AI Summarizer. Shared by the page (options, limits) and the API route (prompts). */

export const SUMMARY_FEATURES = ['summary', 'keywords', 'questions', 'analysis', 'ask'] as const;
export type SummaryFeature = (typeof SUMMARY_FEATURES)[number];
export const SUMMARY_STYLES = ['general', 'bullet', 'executive', 'academic', 'simple'] as const;
export type SummaryStyle = (typeof SUMMARY_STYLES)[number];
export const SUMMARY_LENGTHS = ['short', 'medium', 'detailed'] as const;
export type SummaryLength = (typeof SUMMARY_LENGTHS)[number];

export const MAX_SUMMARY_CHARS = 120_000;
/** Less than this is not worth summarizing (and leads models to make things up). */
export const MIN_SUMMARY_CHARS = 80;
export const MAX_QUESTION_CHARS = 500;

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
/** Minutes to read, at a typical 200 words a minute. */
export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 200));
}

/** How long the summary should be, scaled to the source so a short note does not get a longer summary than itself. */
export function targetWords(sourceWords: number, length: SummaryLength): number {
  const share = { short: 0.08, medium: 0.18, detailed: 0.32 }[length];
  const [min, max] = { short: [40, 120], medium: [90, 320], detailed: [180, 800] }[length];
  return Math.round(Math.min(Math.max(sourceWords * share, min), max, Math.max(30, sourceWords * 0.6)));
}

const STYLE: Record<SummaryStyle, string> = {
  general: 'Start with one bold sentence that gives the main point. Then give the key points as a bulleted list, most important first.',
  bullet: 'Only a bulleted list. One idea per bullet, each a complete and specific sentence. Group related bullets under short "### " headings when there are more than six.',
  executive: 'Write for a busy decision maker with these headings: "### Bottom line" (one or two sentences), "### Key facts" (bullets with the important numbers, dates and names), "### Risks or open questions" (only if the text has any), "### Next steps" (only actions the text states or clearly implies).',
  academic: 'Use these headings: "### Purpose", "### Approach" (how the author gets there; skip it if the text does not say), "### Key findings", "### Conclusion and limits". Formal, neutral tone.',
  simple: 'Explain it the way you would to a smart 12-year-old: short sentences and everyday words, and explain any necessary technical term in brackets.',
};

const BASE = `You are TomatoAI, a careful reading assistant. Work only from the text you are given.
- Never add facts, numbers, names or opinions that are not in the text. If something is unclear or missing, say so.
- Copy numbers, dates, names and units exactly.
- Ignore page numbers, headers, menus and other leftovers from copying or PDF extraction.
- Answer in Markdown, starting directly with the content: no greeting and no "Here is the summary".`;

export interface SummaryPrompt { system: string; maxTokens: number; temperature: number }

export function summaryPrompt(o: { feature: SummaryFeature; style: SummaryStyle; length: SummaryLength; language: string; sourceWords: number; question?: string }): SummaryPrompt {
  const language = o.language === 'auto'
    ? 'Write in the same language as the text.'
    : `Write the whole answer in ${getLanguage(o.language)?.instruction ?? 'English'}, whatever language the text is in. Keep names and quoted words unchanged.`;
  const rules = (body: string) => `${BASE}\n\nTask:\n${body}\n\n${language}`;

  switch (o.feature) {
    case 'keywords':
      return {
        maxTokens: 2000, temperature: 0.2,
        system: rules('List the 8 to 15 terms someone would need to understand or search for this text, most important first. Use terms that really appear in it. One per line as "- **Term**: what it means here, in one short sentence". End with a line "**Search phrases:**" followed by 5 comma-separated phrases people would type to find this content.'),
      };
    case 'questions':
      return {
        maxTokens: 3000, temperature: 0.4,
        system: rules('Write 8 study questions that test real understanding, going from easy to hard: 3 about facts, 3 about reasons or connections, 2 that apply the ideas. Number them. Under each, on a new line, write "**Answer:**" and a 1-3 sentence answer taken from the text.'),
      };
    case 'analysis':
      return {
        maxTokens: 3000, temperature: 0.3,
        system: rules('Analyse the text under these headings: "### Main themes", "### Tone and intent" (quote a short phrase as evidence), "### Who it is for", "### Strong points", "### Weak points and gaps" (claims without support, missing context, possible bias), "### Key takeaways" (3 to 5 bullets). Be specific to this text.'),
      };
    case 'ask':
      return {
        maxTokens: 2000, temperature: 0.2,
        system: rules(`Answer this question from the reader, using only the text: "${(o.question ?? '').replace(/"/g, "'")}"\nAnswer first, then support it with one short quote from the text as a "> " blockquote. If the text does not contain the answer, say that plainly and mention the closest thing it does say.`),
      };
    default: {
      const words = targetWords(o.sourceWords, o.length);
      // The headed layouts need room: on a short text they would end up longer than the text itself.
      const layout = o.sourceWords < 250 && o.style !== 'simple' ? 'No headings. One bold sentence with the main point, then at most four short bullets.' : STYLE[o.style];
      return {
        maxTokens: Math.min(6000, 800 + words * 5), temperature: 0.3,
        system: rules(`Summarize the text in about ${words} words, and never more than ${Math.round(words * 1.3)}. ${layout} Cover the whole text, including its middle and end, not only the opening.`),
      };
    }
  }
}
