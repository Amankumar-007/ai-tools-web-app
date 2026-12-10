import 'server-only';

import type { TaskType } from '@/lib/ai-context/types';
import { askAssistant, AiBlockedError, AiUnavailableError } from './assistant';

/**
 * One text completion for the Daily Tools and text tools. It is the same AI as the TomatoAI assistant (see
 * ./assistant); this keeps the shorter time limit those routes need.
 * If every provider fails the caller gets AiUnavailableError, which the quota wrapper turns into a refund.
 */

export { AiBlockedError, AiUnavailableError };

export interface CompleteOptions {
  system: string;
  user: string;
  maxTokens: number;
  temperature: number;
  task?: Exclude<TaskType, 'vision'>;
  /** An answer shorter than this is treated as a failed attempt (a weak or cut-off model reply), and the next model is tried. */
  minChars?: number;
  /** Reject unusable structured answers and let the next model try. */
  acceptText?: (text: string) => boolean;
}

/** The routes using this stop at 60 seconds. */
const BUDGET_MS = 52_000;

export async function completeText(o: CompleteOptions): Promise<{ text: string; provider: string }> {
  const { text, provider } = await askAssistant({
    system: o.system, user: o.user, maxTokens: o.maxTokens, temperature: o.temperature, task: o.task ?? 'writing', budgetMs: BUDGET_MS,
    accept: (answer) => answer.length >= (o.minChars ?? 1) && (o.acceptText?.(answer) ?? true),
  });
  return { text, provider };
}
