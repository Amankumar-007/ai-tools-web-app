/** Developer text helpers: JSON formatting and validation, Base64 and URL encoding. Pure, Unicode-safe. */

export type JsonResult = { ok: true; value: unknown; output: string } | { ok: false; error: string; line?: number; column?: number };

function sortKeysDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v as object).sort((a, b) => a.localeCompare(b)).map((k) => [k, sortKeysDeep((v as Record<string, unknown>)[k])]));
  return v;
}

/** Line and column (1-based) of a character offset. */
export function lineCol(text: string, offset: number): { line: number; column: number } {
  const before = text.slice(0, Math.max(0, offset));
  const lines = before.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

/** Parse JSON and re-print it. `indent` 0 minifies. Errors carry the line and column where the parser stopped. */
export function formatJson(text: string, indent: number | '\t', sortKeys = false): JsonResult {
  const src = text.replace(/^﻿/, '');
  if (!src.trim()) return { ok: false, error: 'Paste some JSON first.' };
  try {
    const parsed = JSON.parse(src);
    const value = sortKeys ? sortKeysDeep(parsed) : parsed;
    return { ok: true, value, output: indent === 0 ? JSON.stringify(value) : JSON.stringify(value, null, indent) };
  } catch (e) {
    const raw = e instanceof Error ? e.message : 'Invalid JSON';
    // Engines report "at position N", "(line L column C)" or both. The line and column are returned separately,
    // so strip the engine's own location text from the message to avoid saying it twice.
    const msg = raw.replace(/\s*in JSON at position \d+.*$/i, '').replace(/\s*at line \d+ column \d+.*$/i, '').replace(/^JSON\.parse:\s*/i, '') || 'Invalid JSON';
    const lc = /line (\d+) column (\d+)/i.exec(raw);
    if (lc) return { ok: false, error: msg, line: Number(lc[1]), column: Number(lc[2]) };
    const pos = /position (\d+)/i.exec(raw);
    if (pos) { const at = lineCol(src, Number(pos[1])); return { ok: false, error: msg, ...at }; }
    return { ok: false, error: msg };
  }
}

/** Small structure summary for the validator. */
export function jsonStats(value: unknown): { keys: number; depth: number; arrays: number; objects: number } {
  let keys = 0, arrays = 0, objects = 0, depth = 0;
  const walk = (v: unknown, d: number) => {
    depth = Math.max(depth, d);
    if (Array.isArray(v)) { arrays++; v.forEach((x) => walk(x, d + 1)); }
    else if (v && typeof v === 'object') { objects++; const k = Object.keys(v as object); keys += k.length; k.forEach((key) => walk((v as Record<string, unknown>)[key], d + 1)); }
  };
  walk(value, 0);
  return { keys, depth, arrays, objects };
}

export function base64Encode(text: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const b64 = btoa(bin);
  return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
}

export function base64Decode(input: string): { ok: true; text: string; bytes: Uint8Array } | { ok: false; error: string } {
  let s = input.trim().replace(/^data:[^,]*,/, '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!s) return { ok: false, error: 'Paste some Base64 first.' };
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return { ok: false, error: 'This is not valid Base64: it may only contain A-Z, a-z, 0-9, +, / (or - and _) and = at the end.' };
  while (s.length % 4) s += '=';
  try {
    const bin = atob(s);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return { ok: true, text, bytes };
  } catch {
    return { ok: false, error: 'This is not valid Base64.' };
  }
}

/** Does decoded data look like readable text (not a binary file)? */
export function looksLikeText(bytes: Uint8Array): boolean {
  const sample = bytes.subarray(0, 2000);
  let bad = 0;
  for (const b of sample) if (b === 0 || (b < 9) || (b > 13 && b < 32)) bad++;
  return sample.length === 0 || bad / sample.length < 0.02;
}

export function urlEncode(text: string, component = true): string {
  return component ? encodeURIComponent(text) : encodeURI(text);
}

export function urlDecode(text: string): { ok: true; text: string } | { ok: false; error: string } {
  try { return { ok: true, text: decodeURIComponent(text.replace(/\+/g, ' ')) }; } catch { return { ok: false, error: 'This text has a broken % sequence (for example a % not followed by two hex digits).' }; }
}
