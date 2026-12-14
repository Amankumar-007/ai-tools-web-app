/** Last 30 day keys (UTC), oldest first. */
export function lastDays(n = 30): string[] {
  const out: string[] = [];
  const today = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  for (let i = n - 1; i >= 0; i--) out.push(new Date(today - i * 86_400_000).toISOString().slice(0, 10));
  return out;
}

export function bucketByDay(times: string[], n = 30): { day: string; count: number }[] {
  const days = lastDays(n);
  const counts = new Map(days.map((d) => [d, 0]));
  for (const t of times) {
    const d = t.slice(0, 10);
    if (counts.has(d)) counts.set(d, (counts.get(d) || 0) + 1);
  }
  return days.map((day) => ({ day, count: counts.get(day) || 0 }));
}
