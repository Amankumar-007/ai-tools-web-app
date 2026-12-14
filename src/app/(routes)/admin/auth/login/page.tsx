import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AdminLoginClient from './AdminLoginClient';
import PrivatePage from '@/components/admin/PrivatePage';
import { adminTotpConfigured } from '@/lib/adminAuth';
import { adminBasePath } from '@/lib/security/admin-gate';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in',
  robots: { index: false, follow: false, nocache: true },
};

/** Reached only through the secret path (the middleware rewrites it here after checking the gate cookie). */
export default function AdminLoginPage() {
  const base = adminBasePath();
  if (!base) notFound();
  return (
    <>
      <PrivatePage />
      <AdminLoginClient twoFactor={adminTotpConfigured()} />
    </>
  );
}
