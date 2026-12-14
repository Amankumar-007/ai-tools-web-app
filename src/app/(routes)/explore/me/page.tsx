import type { Metadata } from 'next'
import ProfileView from '@/components/community/ProfileView'

// Personal page: never indexed.
export const metadata: Metadata = {
  title: 'Your profile · Explore',
  robots: { index: false, follow: false },
}

export default function MyProfilePage() {
  return <ProfileView uid="me" />
}
