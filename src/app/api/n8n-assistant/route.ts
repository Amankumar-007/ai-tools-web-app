import { NextResponse } from 'next/server';
import { withQuota } from '@/lib/growth/meter';
import { aiErrorResponse } from '@/lib/ai/assistant';
import { explainTemplate, findTemplates } from '@/lib/ai/n8n';
import { readJsonLimited } from '@/lib/security/body';

export const runtime = 'nodejs';
export const maxDuration = 120;

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** `find`: which templates fit a need. `explain`: what one template does, or the answer to a question about it. */
async function handle(req: Request) {
  const read = await readJsonLimited<Record<string, unknown>>(req, 16 * 1024);
  if (!read.ok) return NextResponse.json({ error: read.error }, { status: read.status });
  const body = read.data ?? {};
  try {
    if (body.action === 'find') {
      const need = text(body.need, 800);
      if (need.length < 8) return NextResponse.json({ error: 'Describe what you want to automate in a sentence.' }, { status: 400 });
      return NextResponse.json(await findTemplates(need, req.signal));
    }
    if (body.action === 'explain') {
      const result = await explainTemplate(text(body.path, 400), text(body.question, 500), req.signal);
      return result ? NextResponse.json(result) : NextResponse.json({ error: 'That template was not found.' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Unknown request.' }, { status: 400 });
  } catch (error) {
    return aiErrorResponse(error, '/api/n8n-assistant');
  }
}

/** Spends one AI tool run from the caller's daily quota; refunded if the request fails. */
export const POST = withQuota<Request>('tool', handle);
