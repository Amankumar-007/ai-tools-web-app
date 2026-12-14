import { NextResponse } from 'next/server';
import { adminCookieName, getAdminSession, sessionCookieOptions } from '@/lib/adminAuth';
import { audit } from '@/lib/admin/audit';
import { gateCookieName } from '@/lib/security/admin-gate';
import { clientIp } from '@/lib/security/ip';

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session) await audit({ actor: session.email, action: 'logout', target: null, ip: clientIp(request.headers), details: null });
  const response = NextResponse.json({ success: true, next: '/' }, { headers: { 'Cache-Control': 'no-store' } });
  const gone = { ...sessionCookieOptions(), maxAge: 0, expires: new Date(0) };
  response.cookies.set({ name: adminCookieName(), value: '', ...gone });
  response.cookies.set({ name: gateCookieName(), value: '', ...gone });
  return response;
}
