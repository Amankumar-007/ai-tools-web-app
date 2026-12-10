import { NextResponse } from 'next/server';
import { withQuota } from '@/lib/growth/meter';
import { aiErrorResponse } from '@/lib/ai/assistant';
import { createRoadmap } from '@/lib/ai/roadmap';
import { MAX_GOAL_CHARS, ROADMAP_AIMS, ROADMAP_HOURS, ROADMAP_LEVELS } from '@/lib/ai/roadmap-model';
import { readJsonLimited } from '@/lib/security/body';

export const runtime = 'nodejs';
export const maxDuration = 120;

async function handle(req: Request) {
  const read = await readJsonLimited<Record<string, unknown>>(req, 16 * 1024);
  if (!read.ok) return NextResponse.json({ error: read.error }, { status: read.status });
  const body = read.data ?? {};
  const goal = typeof body.goal === 'string' ? body.goal.replace(/\s+/g, ' ').trim().slice(0, MAX_GOAL_CHARS) : '';
  if (goal.length < 3) return NextResponse.json({ error: 'Tell us what you want to learn.' }, { status: 400 });

  try {
    const roadmap = await createRoadmap({
      goal,
      level: ROADMAP_LEVELS.find((l) => l === body.level) ?? ROADMAP_LEVELS[0],
      aim: ROADMAP_AIMS.find((a) => a === body.aim) ?? ROADMAP_AIMS[1],
      hoursPerWeek: ROADMAP_HOURS.find((h) => h === body.hoursPerWeek) ?? 5,
      signal: req.signal,
    });
    if (!roadmap) return NextResponse.json({ error: "That doesn't look like something to learn. Try a skill, job or subject, such as \"data analysis\" or \"conversational Spanish\"." }, { status: 422 });
    return NextResponse.json({ success: true, roadmap });
  } catch (error) {
    return aiErrorResponse(error, '/api/roadmap');
  }
}

/** Spends one AI tool run from the caller's daily quota; refunded if the request fails. */
export const POST = withQuota<Request>('tool', handle);
