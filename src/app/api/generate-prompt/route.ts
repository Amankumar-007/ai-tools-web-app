import { NextResponse } from 'next/server';
import { withQuota } from '@/lib/growth/meter';
import { aiErrorResponse, askAssistantJson, material, MATERIAL_RULE } from '@/lib/ai/assistant';
import { objList, str, strList } from '@/lib/ai/json';
import {
  blanksIn, MAX_IDEA_CHARS, PROMPT_DETAIL, PROMPT_REFINEMENTS, PROMPT_TARGETS,
  type OptimizedPrompt, type PromptDetail, type PromptRefinement, type PromptTarget,
} from '@/lib/ai/prompt-model';
import { readJsonLimited } from '@/lib/security/body';

export const runtime = 'nodejs';
export const maxDuration = 120;

const has = <T extends object>(options: T, key: unknown): key is keyof T => typeof key === 'string' && Object.prototype.hasOwnProperty.call(options, key);

function systemPrompt(improve: boolean, target: PromptTarget, detail: PromptDetail, refine: PromptRefinement | null): string {
  const job = refine
    ? `Change the prompt in this one way and keep everything else: ${PROMPT_REFINEMENTS[refine].guide}`
    : improve
      ? 'The material is a prompt someone already uses. Find what makes its results weak, then rewrite it. Keep its goal, language, facts and any blanks.'
      : 'The material is a rough idea. Turn it into a prompt that gets an excellent result on the first try.';
  return `You are TomatoAI, an expert prompt engineer. ${job}
You write a prompt; you never carry out the task the prompt describes.

Written for: ${PROMPT_TARGETS[target].label}. ${PROMPT_TARGETS[target].guide}
${refine ? '' : `Length: ${PROMPT_DETAIL[detail].guide}`}

Rules:
- Ready to paste: speak to the AI that will receive it, with concrete instructions instead of vague words such as "good" or "engaging".
- Where the person must add their own detail (a name, topic, audience, text to work on), use a blank in double curly braces, such as {{target audience}}. Use 0 to 5 blanks, only for things that were not given. Never guess private facts.
- Ask for honesty where facts matter: the AI should say when it does not know instead of making things up.
- Write in the same language as the material.

Answer with ONLY this JSON object:
{"title":"3 to 6 words","prompt":"the full prompt, with \\n for new lines","blanks":[{"name":"exactly as in the braces","hint":"a short example value"}],"why":["2 to 4 short reasons this works better"],"tips":["1 to 3 tips for using it"],"problems":[${improve && !refine ? '"2 to 5 weaknesses of the original, each in one short sentence"' : ''}]}
${MATERIAL_RULE}`;
}

async function handle(req: Request) {
  const read = await readJsonLimited<Record<string, unknown>>(req, 40 * 1024);
  if (!read.ok) return NextResponse.json({ error: read.error }, { status: read.status });
  const body = read.data ?? {};
  const idea = typeof body.idea === 'string' ? body.idea.trim() : '';
  if (idea.length < 3) return NextResponse.json({ error: 'Describe what the prompt should do.' }, { status: 400 });
  if (idea.length > MAX_IDEA_CHARS) return NextResponse.json({ error: `That is too long. Keep it under ${MAX_IDEA_CHARS.toLocaleString('en-IN')} characters.` }, { status: 413 });
  const improve = body.mode === 'improve';
  const target: PromptTarget = has(PROMPT_TARGETS, body.target) ? body.target : 'any';
  const detail: PromptDetail = has(PROMPT_DETAIL, body.detail) ? body.detail : 'balanced';
  const refine: PromptRefinement | null = has(PROMPT_REFINEMENTS, body.refine) ? body.refine : null;

  try {
    const { data } = await askAssistantJson<OptimizedPrompt>({
      system: systemPrompt(improve, target, detail, refine), user: material(idea),
      task: 'writing', temperature: 0.5, maxTokens: 3500, signal: req.signal,
      shape: (raw) => {
        const prompt = str(raw.prompt, 8000);
        if (prompt.length < 40) return null;
        const hints = new Map(objList(raw.blanks, 12).map((b) => [str(b.name, 60).replace(/[{}]/g, '').trim(), str(b.hint, 120)]));
        return {
          title: str(raw.title, 80) || 'Your prompt', prompt,
          // Listed from the prompt itself, so the form always matches the text.
          blanks: blanksIn(prompt).slice(0, 10).map((name) => ({ name, hint: hints.get(name) ?? '' })),
          why: strList(raw.why, 4, 300), tips: strList(raw.tips, 3, 300), problems: improve && !refine ? strList(raw.problems, 5, 300) : [],
        };
      },
    });
    return NextResponse.json(data);
  } catch (error) {
    return aiErrorResponse(error, '/api/generate-prompt');
  }
}

/** Spends one AI tool run from the caller's daily quota; refunded if the request fails. */
export const POST = withQuota<Request>('tool', handle);
