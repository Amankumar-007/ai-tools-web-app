/** Reading structured answers from language models. Pure helpers, no server code. */

/** The first complete {...} object in the text, honouring strings, or null when it is missing or cut off. */
function firstObject(text: string): string | null {
  const start = text.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth += 1;
    else if (c === '}') { depth -= 1; if (depth === 0) return text.slice(start, i + 1); }
  }
  return null;
}

/** Fixes the mistakes models actually make: raw line breaks inside strings and commas before a closing bracket. */
function repair(json: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  for (const c of json) {
    if (inString) {
      if (escaped) { escaped = false; out += c; continue; }
      if (c === '\\') { escaped = true; out += c; continue; }
      if (c === '"') inString = false;
      if (c === '\n') { out += '\\n'; continue; }
      if (c === '\r') continue;
      if (c === '\t') { out += '\\t'; continue; }
      out += c;
      continue;
    }
    if (c === '"') inString = true;
    if (c === '}' || c === ']') out = out.replace(/,\s*$/, '');
    out += c;
  }
  return out;
}

/** The JSON object in a model's answer (code fences, "thinking" text and small syntax slips are tolerated), or null. */
export function readJsonObject(answer: string): Record<string, unknown> | null {
  const text = answer.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const candidate = firstObject(text);
  if (!candidate) return null;
  for (const attempt of [candidate, repair(candidate)]) {
    try {
      const value: unknown = JSON.parse(attempt);
      if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
    } catch { /* try the repaired version */ }
  }
  return null;
}

// ── turning unknown model output into values the pages can trust ──────

export function str(value: unknown, max = 2000): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : typeof value === 'number' ? String(value) : '';
}

export function strList(value: unknown, maxItems = 12, maxChars = 600): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => str(item, maxChars)).filter(Boolean).slice(0, maxItems);
}

export function objList(value: unknown, maxItems = 30): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item)).slice(0, maxItems);
}

/** A whole number between 0 and 100; `fallback` when the model gave no usable number. */
export function percent(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? parseFloat(value) : NaN;
  return Math.round(Math.min(100, Math.max(0, Number.isFinite(n) ? n : fallback)));
}
