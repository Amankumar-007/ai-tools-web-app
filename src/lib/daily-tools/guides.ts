/**
 * The long-form guide shown under each Daily Tool: how it works, a worked example, and tips. It exists because a tool
 * page is mostly a form, and a form alone gives search engines (and first-time visitors) very little to read.
 *
 * Rules for writing here: say only what the tool really does; every number in a worked example is the tool's own output
 * for that input (see unit-guides test); no invented statistics, ratings or promises.
 */
import { GUIDES_AI } from './guides-ai';
import { GUIDES_CALC } from './guides-calc';
import { GUIDES_EXTRA } from './guides-extra';
import { GUIDES_FILES } from './guides-files';
import { GUIDES_NEW } from './guides-new';
import { GUIDES_WRITING } from './guides-writing';

export interface GuideSection {
  title: string;
  paragraphs: string[];
  /** Optional short list under the paragraphs. */
  list?: string[];
}

export interface ToolGuide {
  /** H2 of the guide, written as a phrase people search for. */
  heading: string;
  sections: GuideSection[];
  /** Slugs of the most relevant other tools (shown first under "More daily tools"). */
  see: string[];
}

const BASE: Record<string, ToolGuide> = { ...GUIDES_CALC, ...GUIDES_FILES, ...GUIDES_WRITING, ...GUIDES_NEW, ...GUIDES_AI };
const ALL: Record<string, ToolGuide> = Object.fromEntries(Object.entries(BASE).map(([slug, guide]) => [slug, { ...guide, sections: [...guide.sections, ...(GUIDES_EXTRA[slug] ?? [])] }]));

export function getToolGuide(slug: string): ToolGuide | undefined {
  return ALL[slug];
}

export const GUIDE_SLUGS = Object.keys(ALL);

/** Number of words in a guide (headings included), used by tests to keep every page substantial. */
export function guideWordCount(guide: ToolGuide): number {
  const text = [guide.heading, ...guide.sections.flatMap((s) => [s.title, ...s.paragraphs, ...(s.list ?? [])])].join(' ');
  return text.split(/\s+/).filter(Boolean).length;
}
