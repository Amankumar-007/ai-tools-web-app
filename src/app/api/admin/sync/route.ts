import { getAdminSession, requireAdmin } from '@/lib/adminAuth';
import { audit } from '@/lib/admin/audit';
import { clientIp } from '@/lib/security/ip';
import { getAdminDb } from '@/lib/supabase-admin';
import { NextResponse } from 'next/server';
import { syncAllLocalToolsToSupabase } from '@/services/aiToolsDb';

export async function POST(request: Request) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    const result = await syncAllLocalToolsToSupabase(getAdminDb());
    if (result.error) {
      return NextResponse.json({ success: false, error: 'Sync failed.' }, { status: 400 });
    }

    await audit({ actor: (await getAdminSession())?.email ?? 'admin', action: 'tools.sync', target: null, ip: clientIp(request.headers), details: { count: result.count } });
    return NextResponse.json({
      success: true,
      message: `Successfully synchronized ${result.count} tools into Supabase database!`,
      count: result.count,
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Sync failed.' }, { status: 500 });
  }
}
