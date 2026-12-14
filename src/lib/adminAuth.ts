import 'server-only';

import { scrypt, timingSafeEqual, randomBytes, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_SECONDS,
  adminAuthConfigured,
  adminCookieName,
  signAdminJwt,
  verifyAdminJwt,
  type AdminPayload,
} from '@/lib/security/admin-session';
import { userAgentTag } from '@/lib/security/admin-gate';

export type { AdminPayload };
export { adminAuthConfigured, adminCookieName };

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number, options: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;

/**
 * Admin credentials come from the environment, never from source code:
 *   ADMIN_EMAIL          the administrator's login
 *   ADMIN_PASSWORD_HASH  scrypt hash made with `node scripts/admin-setup.cjs`
 *   ADMIN_JWT_SECRET     random secret, 32+ characters, signs the session cookie
 *   ADMIN_EMAILS         optional: extra Supabase accounts allowed to sign in as admin
 */
export function adminEmail(): string {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

export function adminAllowlist(): string[] {
  return (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
}

export function adminLoginConfigured(): boolean {
  return adminAuthConfigured() && Boolean(adminEmail()) && Boolean(process.env.ADMIN_PASSWORD_HASH);
}

// A real-looking hash that never matches, so unknown accounts cost the same time as wrong passwords.
const DUMMY_HASH = `scrypt$16384$8$1$${randomBytes(16).toString('base64')}$${randomBytes(64).toString('base64')}`;

/** Verify `password` against a `scrypt$N$r$p$salt$hash` string in constant time. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const N = Number(n), R = Number(r), P = Number(p);
  if (![N, R, P].every(Number.isInteger) || N < 2 || N > 2 ** 20) return false;
  try {
    const expected = Buffer.from(hash, 'base64');
    const derived = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length, { N, r: R, p: P, maxmem: 256 * 1024 * 1024 });
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Check the env-configured admin. Always does the hashing work, whatever the identifier. */
export async function checkAdminPassword(identifier: string, password: string): Promise<boolean> {
  const wanted = adminEmail();
  const id = identifier.trim().toLowerCase();
  const match = Boolean(wanted) && id === wanted;
  const valid = await verifyPassword(password, match ? process.env.ADMIN_PASSWORD_HASH || DUMMY_HASH : DUMMY_HASH);
  return match && valid;
}

export async function createAdminToken(payload: AdminPayload, userAgent: string | null): Promise<string> {
  return signAdminJwt(payload, await userAgentTag(userAgent));
}

// ── Optional second factor: ADMIN_TOTP_SECRET (base32), any authenticator app (RFC 6238, 30 s, 6 digits) ──

export function adminTotpConfigured(): boolean {
  return /^[A-Z2-7]{16,}=*$/i.test((process.env.ADMIN_TOTP_SECRET || '').replace(/\s+/g, ''));
}

function base32Decode(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = input.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return Buffer.from(out);
}

function totpAt(secret: Buffer, counter: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const mac = createHmac('sha1', secret).update(msg).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  const code = ((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
  return code;
}

/** Accepts the current code and one step either side (clock drift). Constant-time per comparison. */
export function checkAdminTotp(code: string): boolean {
  if (!adminTotpConfigured()) return true;
  if (!/^\d{6}$/.test(code)) return false;
  const secret = base32Decode(process.env.ADMIN_TOTP_SECRET || '');
  const step = Math.floor(Date.now() / 30_000);
  let ok = false;
  for (const delta of [-1, 0, 1]) {
    const expected = Buffer.from(totpAt(secret, step + delta));
    if (timingSafeEqual(expected, Buffer.from(code))) ok = true;
  }
  return ok;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge: ADMIN_SESSION_SECONDS,
  };
}

export async function getAdminSession(): Promise<AdminPayload | null> {
  try {
    const store = await cookies();
    const h = await headers();
    return await verifyAdminJwt(store.get(adminCookieName())?.value, await userAgentTag(h.get('user-agent')));
  } catch {
    return null;
  }
}

/**
 * Call at the top of every admin route handler. Returns a 401 response when the caller is
 * not a signed-in admin, otherwise null. The middleware checks too; this is the second lock.
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getAdminSession();
  if (session) return null;
  return NextResponse.json({ success: false, error: 'Not found.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
}
