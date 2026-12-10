import { NextResponse } from 'next/server';
import { withQuota } from '@/lib/growth/meter';
import { aiErrorResponse, askAssistantJson, material, MATERIAL_RULE } from '@/lib/ai/assistant';
import { str, strList } from '@/lib/ai/json';
import { dropNeedlessBlanks, mentions, newNumbers } from '@/lib/ai/resume-checks';
import { readJsonLimited } from '@/lib/security/body';

export const runtime = 'nodejs';
export const maxDuration = 120;

/**
 * Writing help inside the Resume Builder: one summary, one job's points, or the skills list. The browser sends only
 * the career text needed for that box, never the name or contact details.
 */

const HONESTY = `You are TomatoAI, a professional resume writer helping someone in India or abroad.
Use only facts from the material. Never add an employer, degree, tool, number or result that is not there, and no benefits it does not state. Use the numbers exactly as given. Write [add number] only for a fact that has no number in the material, at most twice, and never in place of a number you were given. Use plain, confident English, no clichés ("hard working", "passionate", "results-driven") and no "I".`;

const TASKS = {
  summary: `Write two different summaries for the top of the resume, 35 to 60 words each: who they are, what they are strongest at, and one real result. The first is direct and factual, the second a little warmer. Do not start with "A" or the job title alone.
Answer with ONLY this JSON: {"options":["...","..."]}`,
  bullets: `Rewrite the points of this one job. Keep every fact and number. One point per achievement given, at most 6, 12 to 25 words each, most impressive first; do not add filler points. Start each with a different strong verb (past tense for anything achieved or finished, such as "Grew" or "Led"; present tense only for a duty that still goes on in a current job), then what was done and the result. If there are no points yet, write 3 starter points about what the role itself implies, with [add number] and [add detail] blanks for the person to fill in.
Answer with ONLY this JSON: {"options":["point 1\\npoint 2\\npoint 3"]} with one point per line and no bullet marks.`,
  skills: `List the skills this person has shown in their jobs, projects and current list, grouped for a resume. 2 to 4 groups, one per line, as "Group: skill, skill, skill". Keep all skills already listed. Add a skill only if the material clearly shows it.
Answer with ONLY this JSON: {"options":["Group: a, b\\nGroup: c, d"],"consider":["up to 6 related skills they may have but did not mention"]}`,
} as const;

async function handle(req: Request) {
  const read = await readJsonLimited<Record<string, unknown>>(req, 40 * 1024);
  if (!read.ok) return NextResponse.json({ error: read.error }, { status: read.status });
  const action = read.data?.action;
  const context = str(read.data?.context, 16_000);
  if (action !== 'summary' && action !== 'bullets' && action !== 'skills') return NextResponse.json({ error: 'Unknown request.' }, { status: 400 });
  if (context.replace(/\s/g, '').length < 12) return NextResponse.json({ error: 'Add a job title and a few details first, so there is something to work from.' }, { status: 400 });

  try {
    const { data } = await askAssistantJson({
      system: `${HONESTY}\n\n${TASKS[action]}\n${MATERIAL_RULE}`, user: material(context),
      task: 'writing', temperature: 0.4, maxTokens: 1500, signal: req.signal,
      shape: (raw) => {
        const options = strList(raw.options, 2, 3000).map((o) => dropNeedlessBlanks(o.replace(/^[ \t]*[-•*]\s+/gm, '').trim())).filter((o) => o.length > 20);
        if (!options.length) return null;
        return { options, consider: strList(raw.consider, 6, 60).filter((skill) => !mentions(context, skill)) };
      },
      // Losing the person's own results is the worst mistake a rewrite can make, so a version that does is second best.
      ideal: (data) => action !== 'bullets' || data.options.every((option) => newNumbers(option, context).every((n) => /^(19|20)\d{2}$/.test(n))),
    });
    return NextResponse.json({ ...data, confirmNumbers: newNumbers(context, data.options.join('\n')) });
  } catch (error) {
    return aiErrorResponse(error, '/api/resume-assist');
  }
}

/** Spends one AI tool run from the caller's daily quota; refunded if the request fails. */
export const POST = withQuota<Request>('tool', handle);
