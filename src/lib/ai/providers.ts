import 'server-only';

import { freeLimitActive, freeLimitResetAt } from '@/lib/ai-context/provider-state';

/**
 * The AI providers behind the TomatoAI assistant, in one place. The chat (`/api/chatgpt`) and every AI tool
 * (`askAssistant` in ./assistant) read this list, so they always use the same models in the same order.
 */

export type ProviderId = 'openrouter' | 'gemini' | 'openai';
export type Attempt = { id: string; provider: ProviderId };

/**
 * Gemini through its OpenAI-compatible endpoint (same streaming format, accepts pictures). The Lite models answer first:
 * they start within a second and finish a long answer in about 5, where OpenRouter's free models took 30 to 80 seconds
 * (measured 2026-12-10). The "-latest" names follow Google's current models, so they do not go stale. The full Flash
 * model is often overloaded, so it is only a late fallback.
 */
const GEMINI_FAST = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
const GEMINI_LATE = ['gemini-flash-latest'];

const ENDPOINTS: Record<ProviderId, string> = {
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  openai: 'https://api.openai.com/v1/chat/completions',
};
const KEYS: Record<ProviderId, () => string | undefined> = {
  openrouter: () => process.env.OPENROUTER_API_KEY,
  gemini: () => process.env.GEMINI_API_KEY,
  openai: () => process.env.OPENAI_API_KEY,
};

export function anyProviderConfigured(): boolean {
  return Object.values(KEYS).some((key) => Boolean(key()));
}

/**
 * Who to ask, in order, given the OpenRouter models the router picked for this task. `chosen` is the model the visitor
 * picked themselves: it goes first.
 */
export function planAttempts(openRouterModels: string[], chosen?: string): Attempt[] {
  const gemini = (ids: string[]) => (KEYS.gemini() ? ids.map((id): Attempt => ({ id, provider: 'gemini' })) : []);
  // While OpenRouter's free allowance is known to be used up, it is not asked at all.
  const openRouter = KEYS.openrouter() && !freeLimitActive() ? openRouterModels.map((id): Attempt => ({ id, provider: 'openrouter' })) : [];
  return [
    ...openRouter.filter((attempt) => attempt.id === chosen),
    ...gemini(GEMINI_FAST),
    ...openRouter.filter((attempt) => attempt.id !== chosen),
    ...gemini(GEMINI_LATE),
    ...(KEYS.openai() ? [{ id: 'gpt-4o-mini', provider: 'openai' } satisfies Attempt] : []),
  ];
}

/** Sends one chat-completion request to the attempt's provider. */
export function callProvider(attempt: Attempt, body: Record<string, unknown>, signal: AbortSignal): Promise<Response> {
  return fetch(ENDPOINTS[attempt.provider], {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KEYS[attempt.provider]()}`,
      'Content-Type': 'application/json',
      ...(attempt.provider === 'openrouter' ? {
        'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:3000',
        'X-Title': process.env.OPENROUTER_SITE_NAME || 'TomatoAI',
      } : {}),
    },
    body: JSON.stringify({ ...body, model: attempt.id }),
    signal,
  });
}

/** What to tell people when the day's free AI allowance is gone everywhere. */
export function capacityMessage(): string {
  const reset = freeLimitResetAt();
  const when = reset ? ` It comes back around ${new Date(reset).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })} IST.` : '';
  return `TomatoAI has used up today's free AI capacity.${when} Please try again then.`;
}
