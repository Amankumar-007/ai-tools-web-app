import { NextResponse } from 'next/server';
import { withQuota } from '@/lib/growth/meter';
import { aiErrorResponse } from '@/lib/ai/assistant';
import { optimizeResume } from '@/lib/ai/resume';
import { readResumeRequest } from '@/lib/ai/resume-request';

export const runtime = 'nodejs';
export const maxDuration = 120;

async function handle(req: Request) {
  const input = await readResumeRequest(req);
  if ('error' in input) return NextResponse.json({ error: input.error }, { status: input.status });
  try {
    return NextResponse.json(await optimizeResume(input.resume, input.job, req.signal));
  } catch (error) {
    return aiErrorResponse(error, '/api/optimize-resume');
  }
}

/** Spends one AI tool run from the caller's daily quota; refunded if the request fails. */
export const POST = withQuota<Request>('tool', handle);
