import 'server-only';

import { awake, rest } from './health';
import { callProvider, type Attempt } from './providers';

/**
 * Starts a streamed answer as fast as possible. The first model is asked; if it fails, or has not said a word after a
 * moment, the next one is asked as well. Whoever speaks first answers, and the others are cancelled.
 */

export interface Speaker {
  attempt: Attempt;
  /** The words that already arrived. */
  first: string;
  /** The next words, or null at the end. Throws if the answer breaks off. */
  next: () => Promise<string | null>;
  stop: () => void;
}

export interface Rejection { attempt: Attempt; status: number; body: string }

const CONNECT_TIMEOUT_MS = 8_000;
/** Nobody has said a word after this long: give up. */
const GIVE_UP_MS = 45_000;

/** Reads the text out of a chat-completion event stream, piece by piece. */
function textReader(response: Response, controller: AbortController): () => Promise<string | null> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let ended = false;

  const read = (line: string): string => {
    if (!line.startsWith('data:')) return '';
    const data = line.slice(5).trim();
    if (data === '[DONE]') { ended = true; return ''; }
    if (!data) return '';
    let event: { error?: { message?: string }; choices?: { delta?: { content?: unknown } }[] };
    try { event = JSON.parse(data); } catch { return ''; }
    if (event.error) throw new Error(event.error.message || 'The AI service interrupted the response.');
    const content = event.choices?.[0]?.delta?.content;
    if (typeof content === 'string') return content;
    return Array.isArray(content) ? content.map((part: { text?: string } | null) => part?.text || '').join('') : '';
  };

  return async () => {
    while (!ended) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = done ? '' : lines.pop() || '';
      let text = '';
      for (const line of lines) { text += read(line); if (ended) break; }
      if (done) ended = true;
      if (text) return text;
    }
    controller.abort();
    return null;
  };
}

export function firstToSpeak(options: {
  attempts: Attempt[];
  body: (attempt: Attempt) => Record<string, unknown>;
  signal: AbortSignal;
  /** How long the model in front may stay silent before the next one joins. */
  patienceMs: (attempt: Attempt, position: number) => number;
  /** Called for every refusal. Return true to skip the remaining models of that provider. */
  onRejected: (rejection: Rejection) => boolean;
}): Promise<Speaker | null> {
  const queue = awake(options.attempts);
  const skipped = new Set<string>();
  const running = new Map<Attempt, AbortController>();
  let position = 0;
  let settled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  return new Promise((resolve) => {
    const settle = (speaker: Speaker | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(giveUp);
      options.signal.removeEventListener('abort', cancel);
      for (const [attempt, controller] of running) if (attempt !== speaker?.attempt) controller.abort();
      resolve(speaker);
    };
    const cancel = () => settle(null);
    const giveUp = setTimeout(cancel, GIVE_UP_MS);

    const startNext = () => {
      if (settled) return;
      clearTimeout(timer);
      let attempt = queue[position++];
      while (attempt && skipped.has(attempt.provider)) attempt = queue[position++];
      if (!attempt) { if (running.size === 0) settle(null); return; }
      timer = setTimeout(startNext, options.patienceMs(attempt, position - 1));
      void run(attempt);
    };

    const run = async (attempt: Attempt) => {
      const controller = new AbortController();
      running.set(attempt, controller);
      const connect = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);
      try {
        const response = await callProvider(attempt, options.body(attempt), AbortSignal.any([options.signal, controller.signal]));
        clearTimeout(connect);
        if (!response.ok || !response.body) {
          const body = response.status === 429 ? await response.text().catch(() => '') : (await response.body?.cancel().catch(() => {}), '');
          console.warn(`Chat provider rejected ${attempt.id}: ${response.status}`);
          if (response.status === 429 || response.status >= 500) rest(attempt.id, 1);
          if (options.onRejected({ attempt, status: response.status, body })) skipped.add(attempt.provider);
        } else {
          const next = textReader(response, controller);
          const first = await next();
          if (first !== null) {
            settle({ attempt, first, next, stop: () => controller.abort() });
            return;
          }
        }
      } catch (error) {
        if (settled || options.signal.aborted) return;
        rest(attempt.id, 2);
        console.warn(`Chat provider unavailable for ${attempt.id}:`, error instanceof Error ? error.message : error);
      } finally {
        clearTimeout(connect);
      }
      if (settled) return;
      running.delete(attempt);
      startNext();
    };

    if (options.signal.aborted) { cancel(); return; }
    options.signal.addEventListener('abort', cancel, { once: true });
    startNext();
  });
}
