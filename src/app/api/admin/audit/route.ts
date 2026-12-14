import { recentAudit } from '@/lib/admin/audit';
import { adminContext, ok } from '@/lib/admin/guard';

export const runtime = 'nodejs';

/** GET ?action= : the latest 300 audit entries (sign-ins, lockouts, every dashboard change). */
export async function GET(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const action = new URL(request.url).searchParams.get('action') || undefined;
  return ok(await recentAudit(300, action && /^[a-z.-]{2,64}$/.test(action) ? action : undefined));
}
