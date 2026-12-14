import { overview } from '@/lib/admin/data';
import { adminContext, ok } from '@/lib/admin/guard';
import { billingReady } from '@/lib/billing/razorpay';
import { adminTotpConfigured } from '@/lib/adminAuth';
import { usingDurableStore } from '@/lib/security/ratelimit';

export const runtime = 'nodejs';

/** KPIs and 30-day series for the dashboard's overview page. */
export async function GET(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const data = await overview();
  return ok({
    ...data,
    health: {
      billingReady: billingReady(),
      durableRateLimits: usingDurableStore(),
      twoFactor: adminTotpConfigured(),
      supabaseJwtLocal: Boolean(process.env.SUPABASE_JWT_SECRET),
    },
  });
}
