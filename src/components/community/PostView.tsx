'use client'

import { useEffect, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import { PiArrowLeft, PiSpinnerGap } from 'react-icons/pi'
import CommunityNavbar from './CommunityNavbar'
import { authFetch } from '@/lib/auth-fetch'
import type { FeedPost } from '@/lib/community/types'
import PostCard from './PostCard'
import { CARD, MUTED, useSessionUid } from './shared'

export default function PostView({ id }: { id: string }) {
  const { uid, ready } = useSessionUid()
  const [post, setPost] = useState<FeedPost | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'deleted'>('loading')

  useEffect(() => {
    if (!ready) return
    authFetch(`/api/community/posts/${id}`).then(async (r) => {
      if (!r.ok) { setState('missing'); return }
      setPost((await r.json()).post)
      setState('ok')
    }).catch(() => setState('missing'))
  }, [id, ready, uid])

  return (
    <div className="min-h-screen bg-[#f5f4f1] text-zinc-900 dark:bg-[#0d0d0f] dark:text-zinc-100">
      <CommunityNavbar />
      <div className="mx-auto max-w-[620px] px-3 pb-20 pt-[88px] sm:px-4 lg:pt-24">
        <Link href="/explore" className={`mb-3 inline-flex items-center gap-1.5 text-sm hover:text-zinc-900 dark:hover:text-white ${MUTED}`}><PiArrowLeft className="h-4 w-4" /> Explore</Link>
        {state === 'loading' && <PiSpinnerGap className="mx-auto my-16 h-6 w-6 animate-spin text-zinc-400" />}
        {state === 'missing' && <p className={`${CARD} p-10 text-center ${MUTED}`}>This post isn&apos;t available.</p>}
        {state === 'deleted' && <p className={`${CARD} p-10 text-center ${MUTED}`}>Post deleted.</p>}
        {state === 'ok' && post && <PostCard key={`${post.id}-${uid}`} post={post} signedIn={Boolean(uid)} startOpen onDeleted={() => setState('deleted')} />}
      </div>
    </div>
  )
}
