import { promises as dns } from 'node:dns';
import { NextResponse } from 'next/server';
import { readJsonLimited } from '@/lib/security/body';

export const runtime = 'nodejs';
export const maxDuration = 20;

const NO_STORE = { 'Cache-Control': 'no-store' };
const DOMAIN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

/** One domain: { mx, a } when it exists, null when DNS says it does not exist (NXDOMAIN). */
async function check(domain: string): Promise<{ mx: boolean; a: boolean } | null> {
  let mx = false, a = false, missing = false;
  try { mx = (await withTimeout(dns.resolveMx(domain), 4000)).some((r) => r.exchange && r.exchange !== '.'); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOTFOUND') missing = true; }
  if (!mx) {
    try { a = (await withTimeout(dns.resolve4(domain), 3000)).length > 0; }
    catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOTFOUND' && missing) return null; }
  }
  return { mx, a };
}

/**
 * Email Validator support: looks up whether each email DOMAIN can receive mail (MX, then A record). Only domain names
 * are sent here, never the full addresses, and nothing is stored or logged. No SMTP connection is made to any mailbox.
 */
export async function POST(req: Request) {
  const read = await readJsonLimited<{ domains?: unknown }>(req, 4096);
  if (!read.ok) return NextResponse.json({ error: read.error }, { status: read.status, headers: NO_STORE });
  const list = Array.isArray(read.data?.domains) ? read.data.domains : [];
  const domains = [...new Set(list.filter((d): d is string => typeof d === 'string').map((d) => d.trim().toLowerCase()).filter((d) => DOMAIN.test(d)))].slice(0, 50);
  const entries = await Promise.all(domains.map(async (d) => [d, await check(d)] as const));
  return NextResponse.json({ results: Object.fromEntries(entries) }, { headers: NO_STORE });
}
