import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  adminAllowlist,
  adminCookieName,
  adminEmail,
  adminLoginConfigured,
  adminTotpConfigured,
  checkAdminPassword,
  checkAdminTotp,
  createAdminToken,
  sessionCookieOptions,
} from '@/lib/adminAuth';
import { audit } from '@/lib/admin/audit';
import { adminBasePath, gateCookieName, userAgentTag, verifyGate } from '@/lib/security/admin-gate';
import { readJsonLimited } from '@/lib/security/body';
import { clientIp } from '@/lib/security/ip';

export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };
// Deliberately identical for "no such account", "wrong password" and "wrong code".
const INVALID = { success: false, error: 'Invalid credentials.' };


function cookieFrom(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

export async function POST(request: Request) {
  // Without the gate cookie (handed out only after the secret keyword) this endpoint does not exist.
  const uaTag = await userAgentTag(request.headers.get('user-agent'));
  if (!adminBasePath() || !(await verifyGate(cookieFrom(request, gateCookieName()), uaTag))) {
    return new NextResponse('Not found', { status: 404, headers: NO_STORE });
  }
  if (!adminLoginConfigured()) {
    console.error('[security] Admin sign-in attempted but ADMIN_EMAIL / ADMIN_PASSWORD_HASH / ADMIN_JWT_SECRET are not set.');
    return NextResponse.json({ success: false, error: 'Admin sign-in is not configured.' }, { status: 503, headers: NO_STORE });
  }

  const parsed = await readJsonLimited<{ identifier?: unknown; email?: unknown; password?: unknown; code?: unknown }>(request, 4 * 1024);
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: parsed.status, headers: NO_STORE });

  const body = parsed.data && typeof parsed.data === 'object' ? parsed.data : {};
  const identifier = String(body.identifier ?? body.email ?? '').trim().toLowerCase().slice(0, 254);
  const password = typeof body.password === 'string' ? body.password.slice(0, 256) : '';
  const code = typeof body.code === 'string' ? body.code.replace(/\s+/g, '').slice(0, 10) : '';
  if (!identifier || !password) {
    return NextResponse.json({ success: false, error: 'Email and password are required.' }, { status: 400, headers: NO_STORE });
  }

  const ip = clientIp(request.headers);
  let admin: { email: string; name: string; role: string } | null = null;
  // Server-side only (audit log): the browser always gets the same "Invalid credentials".
  let reason: 'wrong-email-or-password' | 'wrong-code' = 'wrong-email-or-password';

  if (await checkAdminPassword(identifier, password)) {
    admin = { email: adminEmail(), name: 'Administrator', role: 'SUPER_ADMIN' };
  } else if (adminAllowlist().includes(identifier)) {
    // Optional: named Supabase accounts, but only ones explicitly listed in ADMIN_EMAILS.
    try {
      const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || '', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', { auth: { persistSession: false } });
      const { data, error } = await supabase.auth.signInWithPassword({ email: identifier, password });
      if (!error && data?.user?.email?.toLowerCase() === identifier) {
        admin = { email: identifier, name: 'Administrator', role: 'admin' };
      }
    } catch {
      // Treated as a failed sign-in.
    }
  }

  // Second factor, when ADMIN_TOTP_SECRET is set. Checked only after the password so the
  // "code required" hint is not shown to someone who does not know the password.
  if (admin && adminTotpConfigured()) {
    if (!code) {
      return NextResponse.json({ success: false, needCode: true, error: 'Enter the 6-digit code from your authenticator app.' }, { status: 401, headers: NO_STORE });
    }
    if (!checkAdminTotp(code)) {
      admin = null;
      reason = 'wrong-code';
    }
  }

  if (!admin) {
    // No lockout (owner's choice): a wrong attempt is only logged. The middleware still rate limits per IP.
    await audit({ actor: identifier, action: 'login.failed', target: null, ip, details: { reason } });
    return NextResponse.json(INVALID, { status: 401, headers: NO_STORE });
  }

  await audit({ actor: admin.email, action: 'login.success', target: null, ip, details: { twoFactor: adminTotpConfigured() } });

  const token = await createAdminToken(admin, request.headers.get('user-agent'));
  // The session lives only in an HttpOnly cookie: the token is never returned to page JavaScript.
  const response = NextResponse.json({ success: true, user: admin, next: `${adminBasePath()}/dashboard` }, { headers: NO_STORE });
  response.cookies.set({ name: adminCookieName(), value: token, ...sessionCookieOptions() });
  return response;
}
