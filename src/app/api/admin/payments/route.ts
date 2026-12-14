import { allAuthUsers, payments } from '@/lib/admin/data';
import { adminContext, ok } from '@/lib/admin/guard';
import { billingReady } from '@/lib/billing/razorpay';

export const runtime = 'nodejs';

/** The Razorpay payment ledger (growth_payments), newest first, with the buyer's email. Read-only. */
export async function GET(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  try {
    const [list, users] = await Promise.all([payments(2000), allAuthUsers().catch(() => null)]);
    if (!list) return ok({ configured: false, billingReady: billingReady(), payments: [] });
    const emails = new Map((users ?? []).map((u) => [u.id, u.email ?? null]));
    return ok({ configured: true, billingReady: billingReady(), payments: list.map((p) => ({ ...p, email: emails.get(p.uid) ?? null })) });
  } catch (e) {
    return ok({ error: e instanceof Error ? e.message : 'Could not load payments.' }, 500);
  }
}
