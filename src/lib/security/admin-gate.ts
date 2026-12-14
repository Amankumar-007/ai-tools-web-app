/**
 * The hidden way into the admin area (Edge-safe: Web Crypto + jose only).
 *
 *   ADMIN_SECRET_PATH    random URL segment, e.g. "k7Qp2v...". The admin area lives at /<that>/…;
 *                        the old /admin path answers 404. 16-64 characters of A-Z a-z 0-9 _ -.
 *   ADMIN_KEYWORD_HASH   SHA-256 (hex) of the secret keyword. Typing the keyword in the Ctrl+K box
 *                        sends it to /api/launcher, which compares hashes on the server and, on a
 *                        match, hands out a short-lived "gate" cookie plus the secret URL.
 *
 * Neither the keyword nor the URL is in any file shipped to browsers. Without the gate cookie (or a
 * live admin session) even the secret URL answers 404, so a leaked URL alone is not enough.
 * Both are made by `node scripts/admin-setup.cjs`.
 */

import { SignJWT, jwtVerify } from 'jose';

export const GATE_SECONDS = 15 * 60;
const GATE_AUDIENCE = 'tomato-admin-gate';
const GATE_ISSUER = 'tomato-ai';

export function adminBasePath(): string | null {
  const raw = (process.env.ADMIN_SECRET_PATH || '').trim().replace(/^\/+|\/+$/g, '');
  return /^[A-Za-z0-9_-]{16,64}$/.test(raw) ? `/${raw}` : null;
}

export function gateCookieName(): string {
  return process.env.NODE_ENV === 'production' ? '__Host-tomato_gate' : 'tomato_gate';
}

function secretKey(): Uint8Array | null {
  const secret = process.env.ADMIN_JWT_SECRET;
  return secret && secret.length >= 32 ? new TextEncoder().encode(`gate:${secret}`) : null;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time comparison of two equal-length hex strings. */
function sameHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function adminGateConfigured(): boolean {
  return Boolean(adminBasePath() && secretKey() && /^[0-9a-f]{64}$/i.test(process.env.ADMIN_KEYWORD_HASH || ''));
}

/** True when `typed` is the secret keyword. Always hashes, whatever the input. */
export async function isAdminKeyword(typed: string): Promise<boolean> {
  const wanted = (process.env.ADMIN_KEYWORD_HASH || '').trim().toLowerCase();
  const got = await sha256Hex(typed.trim());
  return /^[0-9a-f]{64}$/.test(wanted) && sameHex(got, wanted);
}

/** A short fingerprint of the browser, so a cookie copied to another browser stops working. */
export async function userAgentTag(userAgent: string | null): Promise<string> {
  return (await sha256Hex(`ua:${userAgent || ''}`)).slice(0, 16);
}

export async function signGate(uaTag: string): Promise<string> {
  const key = secretKey();
  if (!key) throw new Error('ADMIN_JWT_SECRET is not configured');
  return new SignJWT({ ua: uaTag })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(GATE_ISSUER)
    .setAudience(GATE_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${GATE_SECONDS}s`)
    .sign(key);
}

export async function verifyGate(token: string | undefined | null, uaTag: string): Promise<boolean> {
  const key = secretKey();
  if (!key || !token || token.length > 1024) return false;
  try {
    const { payload } = await jwtVerify(token, key, { issuer: GATE_ISSUER, audience: GATE_AUDIENCE, algorithms: ['HS256'] });
    return payload.ua === uaTag;
  } catch {
    return false;
  }
}

export function gateCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge: GATE_SECONDS,
  };
}
