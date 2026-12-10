import type { NextRequest } from 'next/server';
import { withQuota } from '@/lib/growth/meter';
import { getLiveCatalog } from '@/lib/ai-context/catalog';
import { decideTask } from '@/lib/ai-context/decide';
import { freeLimitActive, markFreeLimitHit, parseFreeLimit } from '@/lib/ai-context/provider-state';
import { buildMessages } from '@/lib/ai-context/prompt';
import { parseChatRequest } from '@/lib/ai-context/request';
import { planModels, supportsImages } from '@/lib/ai-context/router';
import { AUTO_MODEL, LIMITS } from '@/lib/ai-context/types';
import { firstToSpeak } from '@/lib/ai/first-to-speak';
import { anyProviderConfigured, capacityMessage, planAttempts } from '@/lib/ai/providers';
import { readJsonLimited } from '@/lib/security/body';

export const runtime = 'nodejs';

export const maxDuration = 120;

/** How long a silent model is waited for before another one is asked as well. One the visitor picked gets more time. */
const PATIENCE_MS = 1_500;
const CHOSEN_PATIENCE_MS = 12_000;

async function handle(req: NextRequest) {
  try {
    if (!anyProviderConfigured()) {
      return Response.json({ error: 'The chat service is not configured.' }, { status: 503 });
    }
    // Size is enforced on the bytes actually received, not just the declared length.
    const read = await readJsonLimited(req, LIMITS.maxBodyBytes);
    if (!read.ok) {
      return Response.json({ error: read.status === 413 ? 'That message and its attachments are too large. Try fewer or smaller files.' : 'Add a message before sending.' }, { status: read.status });
    }
    const parsed = parseChatRequest(read.data);
    if ('error' in parsed) return Response.json({ error: parsed.error }, { status: 400 });
    const { turns, context, model: requestedModel, temperature } = parsed;

    // 1. What is the user trying to do? A decision model (Perplexity Decider, free) reads the message; the keyword rules
    //    are the fallback if it is slow, unsure or unavailable. It runs alongside the model-list lookup, so it adds no wait.
    const hasPixelImages = context.images.some((image) => image.url);
    const previousReply = [...turns.slice(0, -1)].reverse().find((turn) => turn.role === 'assistant')?.content;
    const [decision, catalog] = await Promise.all([
      decideTask({
        text: turns[turns.length - 1].content,
        hasPixelImages,
        documentNames: context.documents.map((doc) => doc.name),
        previousReply,
      }, req.signal),
      // 2. Which models can do it? (live catalog, so retired models are skipped)
      getLiveCatalog(),
    ]);
    const task = decision.task;
    const plan = planModels({ requested: requestedModel, task, needsVision: hasPixelImages, catalog });
    const chosen = requestedModel !== AUTO_MODEL && plan.models[0] === requestedModel ? requestedModel : undefined;
    const canSee = (attempt: { id: string; provider: string }) => attempt.provider !== 'openrouter' || supportsImages(attempt.id, catalog);
    const attempts = planAttempts(plan.models, chosen).filter((attempt) => !hasPixelImages || canSee(attempt));

    let openRouterUnavailable = false;
    let sawRateLimit = false;
    let sawFreeLimit = freeLimitActive();

    // 3. Ask them, fastest first. Each one gets a prompt built from the same context, so switching models never loses
    //    documents, images or instructions.
    const speaker = await firstToSpeak({
      attempts,
      signal: req.signal,
      patienceMs: (attempt) => (attempt.id === chosen ? CHOSEN_PATIENCE_MS : PATIENCE_MS),
      body: (attempt) => ({ messages: buildMessages({ turns, context, task, canSeeImages: canSee(attempt) }), temperature, max_tokens: 8192, stream: true }),
      onRejected: ({ attempt, status, body }) => {
        if (status === 429) sawRateLimit = true;
        if (attempt.provider !== 'openrouter') return false;
        // The whole free allowance is gone: every other free model would say the same, so stop trying them.
        const freeLimit = body ? parseFreeLimit(body) : null;
        if (freeLimit) { markFreeLimitHit(freeLimit); sawFreeLimit = true; }
        if (freeLimit || status === 401 || status === 403) openRouterUnavailable = true;
        return openRouterUnavailable;
      },
    });
    if (req.signal.aborted) { speaker?.stop(); return new Response(null, { status: 499 }); }

    if (!speaker) {
      if (sawFreeLimit) {
        return Response.json({ error: capacityMessage(), code: 'capacity' }, { status: 503 });
      }
      if (openRouterUnavailable && !process.env.OPENAI_API_KEY && !process.env.GEMINI_API_KEY) {
        return Response.json({ error: 'The chat service needs attention. Please try again later.' }, { status: 503 });
      }
      if (sawRateLimit) {
        return Response.json({ error: 'The AI service is busy. Please wait a moment and retry.' }, { status: 429 });
      }
      return Response.json({ error: 'The AI service is busy. Please try again in a moment.' }, { status: 503 });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(output) { output.enqueue(encoder.encode(speaker.first)); },
      async pull(output) {
        const text = await speaker.next(); // a broken answer throws, which the page shows as "Response interrupted"
        if (text === null) output.close();
        else output.enqueue(encoder.encode(text));
      },
      cancel() { speaker.stop(); },
    });

    const headers = new Headers({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Model-Used': speaker.attempt.id,
      'X-Task-Type': task,
      // Who decided the task type: the decision model, or the keyword rules (fallback).
      'X-Task-Source': decision.source,
    });
    // The user picked a specific model but another one answered.
    if (requestedModel !== AUTO_MODEL && speaker.attempt.id !== requestedModel) headers.set('X-Model-Switched', '1');
    return new Response(stream, { headers });
  } catch (error) {
    console.error('/api/chatgpt error:', error);
    return Response.json({ error: 'Could not start the chat. Please try again.' }, { status: 500 });
  }
}

/** Spends one chat message from the caller's daily quota; refunded if the request fails. */
export const POST = withQuota<NextRequest>('chat', handle);
