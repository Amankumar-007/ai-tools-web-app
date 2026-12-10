import 'server-only';

/**
 * Models that were just rate limited, overloaded or silent, and until when to leave them alone (per server instance).
 * Shared by the chat and the tools. Without it every request would wait for the same stuck model again.
 */
const resting = new Map<string, number>();

export function rest(id: string, minutes: number): void {
  resting.set(id, Date.now() + minutes * 60_000);
}

/** The attempts worth making now. If everything is resting, all of them: trying is better than refusing. */
export function awake<T extends { id: string }>(attempts: T[]): T[] {
  const ready = attempts.filter((attempt) => (resting.get(attempt.id) ?? 0) <= Date.now());
  return ready.length ? ready : attempts;
}
