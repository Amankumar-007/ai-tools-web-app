import 'server-only';

import { NextResponse } from 'next/server';
import { getAdminSession, type AdminPayload } from '@/lib/adminAuth';
import { clientIp } from '@/lib/security/ip';
import { audit } from './audit';

const NO_STORE = { 'Cache-Control': 'no-store' };

export function ok(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/**
 * Second lock on every admin route (the middleware is the first): a live, browser-bound admin session.
 * Returns the admin and a helper that writes an audit row for whatever the route is about to change.
 */
export async function adminContext(request: Request): Promise<
  | { admin: AdminPayload; log: (action: string, target: string | null, details?: Record<string, unknown>) => Promise<void>; denied?: undefined }
  | { denied: NextResponse; admin?: undefined; log?: undefined }
> {
  const admin = await getAdminSession();
  if (!admin) return { denied: NextResponse.json({ error: 'Not found.' }, { status: 404, headers: NO_STORE }) };
  const ip = clientIp(request.headers);
  return { admin, log: (action, target, details) => audit({ actor: admin.email, action, target, ip, details: details ?? null }) };
}

export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const data = await request.json();
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
