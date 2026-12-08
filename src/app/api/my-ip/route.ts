import { NextResponse } from 'next/server';

import { rawClientIp } from '@/lib/security/ip';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const decode = (v: string | null) => {
  if (!v) return null;
  try { return decodeURIComponent(v).slice(0, 80) } catch { return null }
};

/**
 * The caller's own public IP address and the approximate location our host (Vercel) attaches to every request.
 * Nothing is looked up from third parties and nothing is stored or logged.
 */
export async function GET(req: Request) {
  const h = req.headers;
  const ip = rawClientIp(h);
  const country = h.get('x-vercel-ip-country');
  return NextResponse.json({
    ip,
    version: ip ? (ip.includes(':') ? 6 : 4) : null,
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
    region: decode(h.get('x-vercel-ip-country-region')),
    city: decode(h.get('x-vercel-ip-city')),
    timezone: decode(h.get('x-vercel-ip-timezone')),
  }, { headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } });
}
