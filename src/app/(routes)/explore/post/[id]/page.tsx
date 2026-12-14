import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PostView from '@/components/community/PostView'

export const metadata: Metadata = {
  title: 'Post · Explore',
  robots: { index: false, follow: true },
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound()
  return <PostView id={id} />
}
