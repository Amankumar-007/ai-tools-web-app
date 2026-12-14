import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAdminSession } from '@/lib/adminAuth';
import { getAiToolsFromDb } from '@/services/aiToolsDb';
import PrivatePage from '@/components/admin/PrivatePage';
import AdminConsole from './AdminConsole';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Control room',
  robots: { index: false, follow: false, nocache: true },
};

/** Reached only through the secret admin path (the middleware rewrites it here). */
export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  // Second lock after the middleware. 404, not a redirect: nothing here admits it exists.
  if (!session) notFound();

  const tools = await getAiToolsFromDb();

  return (
    <>
      <PrivatePage />
      <AdminConsole initialTools={tools} adminUser={{ email: session.email, name: session.name, role: session.role }} />
    </>
  );
}
