import { NextResponse } from 'next/server';
import { withQuota } from '@/lib/growth/meter';
import { aiErrorResponse, askAssistant, material, MATERIAL_RULE } from '@/lib/ai/assistant';
import {
  countWords, MAX_QUESTION_CHARS, MAX_SUMMARY_CHARS, MIN_SUMMARY_CHARS, SUMMARY_FEATURES, SUMMARY_LENGTHS, SUMMARY_STYLES, summaryPrompt,
  type SummaryFeature, type SummaryLength, type SummaryStyle,
} from '@/lib/ai/summarize';
import { getLanguage } from '@/lib/daily-tools/languages';
import { readJsonLimited } from '@/lib/security/body';

export const runtime = 'nodejs';
export const maxDuration = 120;

const oneOf = <T extends string>(list: readonly T[], value: unknown, fallback: T): T => ((list as readonly unknown[]).includes(value) ? (value as T) : fallback);
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function handle(req: Request) {
  const read = await readJsonLimited<Record<string, unknown>>(req, 400 * 1024);
  if (!read.ok) return bad(read.status === 413 ? 'That text is too large. Try one chapter or section at a time.' : read.error, read.status);
  const body = read.data ?? {};

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) return bad('Paste some text or upload a file first.');
  if (text.length < MIN_SUMMARY_CHARS) return bad('That is too short to work with. Add at least a paragraph.');
  if (text.length > MAX_SUMMARY_CHARS) return bad(`That text is too long. The limit is ${MAX_SUMMARY_CHARS.toLocaleString('en-IN')} characters, about 40 pages.`, 413);

  const feature = oneOf<SummaryFeature>(SUMMARY_FEATURES, body.feature, 'summary');
  const question = typeof body.question === 'string' ? body.question.replace(/\s+/g, ' ').trim().slice(0, MAX_QUESTION_CHARS) : '';
  if (feature === 'ask' && question.length < 3) return bad('Type a question about your text.');

  const prompt = summaryPrompt({
    feature, question,
    style: oneOf<SummaryStyle>(SUMMARY_STYLES, body.summaryType, 'general'),
    length: oneOf<SummaryLength>(SUMMARY_LENGTHS, body.length, 'medium'),
    language: getLanguage(body.language)?.id ?? 'auto',
    sourceWords: countWords(text),
  });

  try {
    const answer = await askAssistant({
      system: `${prompt.system}\n\n${MATERIAL_RULE}`,
      user: material(text),
      task: 'document', temperature: prompt.temperature, maxTokens: prompt.maxTokens, signal: req.signal,
      accept: (result) => result.length >= (feature === 'ask' ? 2 : 40),
    });
    return NextResponse.json({ result: answer.text, words: countWords(answer.text), sourceWords: countWords(text), model: answer.model });
  } catch (error) {
    return aiErrorResponse(error, '/api/summarize');
  }
}

/** Spends one AI tool run from the caller's daily quota; refunded if the request fails. */
export const POST = withQuota<Request>('tool', handle);
