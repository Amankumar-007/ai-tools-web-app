import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProfileView from '@/components/community/ProfileView'

export const metadata: Metadata = {
  title: 'Member profile · Explore',
  // Member pages are user-generated: kept out of search results.
  robots: { index: false, follow: true },
}

export default async function MemberPage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uid)) notFound()
  return <ProfileView uid={uid} />
}
