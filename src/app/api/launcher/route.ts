import { NextResponse } from 'next/server';
import { audit } from '@/lib/admin/audit';
import { adminBasePath, adminGateConfigured, gateCookieName, gateCookieOptions, isAdminKeyword, signGate, userAgentTag } from '@/lib/security/admin-gate';
import { readJsonLimited } from '@/lib/security/body';
import { clientIp } from '@/lib/security/ip';

export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Resolves a Ctrl+K query that matched no tool. Today that only means: is it the admin keyword?
 * The comparison happens here, on hashes; the browser never learns the keyword or the admin URL
 * unless it typed the keyword. Tightly rate limited in the middleware (policies.ts, "launcher").
 */
export async function POST(request: Request) {
  const parsed = await readJsonLimited<{ q?: unknown }>(request, 512);
  if (!parsed.ok) return NextResponse.json({ href: null }, { status: parsed.status, headers: NO_STORE });
  const q = parsed.data && typeof parsed.data === 'object' && typeof parsed.data.q === 'string' ? parsed.data.q.slice(0, 128) : '';

  if (!q || !adminGateConfigured() || !(await isAdminKeyword(q))) {
    return NextResponse.json({ href: null }, { headers: NO_STORE });
  }

  const base = adminBasePath()!;
  await audit({ actor: 'anonymous', action: 'gate.opened', target: null, ip: clientIp(request.headers), details: null });
  const response = NextResponse.json({ href: `${base}/login` }, { headers: NO_STORE });
  response.cookies.set({ name: gateCookieName(), value: await signGate(await userAgentTag(request.headers.get('user-agent'))), ...gateCookieOptions() });
  return response;
}
