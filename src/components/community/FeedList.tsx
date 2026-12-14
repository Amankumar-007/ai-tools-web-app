'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { PiSpinnerGap } from 'react-icons/pi'
import { authFetch } from '@/lib/auth-fetch'
import type { FeedPost } from '@/lib/community/types'
import PostCard from './PostCard'

/**
 * List of posts with automatic "load more" as you scroll. `uid` limits it to one member, `tag` to one hashtag;
 * sort "top" shows the most-liked posts of the last two weeks (a single page).
 */
export default function FeedList({ uid, tag, sort = 'latest', signedIn, prepend, empty }: { uid?: string; tag?: string | null; sort?: 'latest' | 'top'; signedIn: boolean; prepend?: FeedPost | null; empty?: React.ReactNode }) {
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [next, setNext] = useState<string | null | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sentinel = useRef<HTMLDivElement>(null)
  const seq = useRef(0)

  const load = useCallback(async (before: string | null, replace: boolean) => {
    const mine = ++seq.current
    setLoading(true)
    setError(null)
    try {
      const qs = new URLSearchParams()
      if (before) qs.set('before', before)
      if (uid) qs.set('uid', uid)
      if (tag) qs.set('tag', tag)
      if (sort === 'top') qs.set('sort', 'top')
      const res = await authFetch(`/api/community/posts?${qs}`)
      const data = await res.json().catch(() => ({}))
      if (mine !== seq.current) return // a newer view was asked for meanwhile
      if (!res.ok) throw new Error(data.error || 'Could not load posts.')
      setPosts((prev) => {
        const incoming = data.posts as FeedPost[]
        const merged = replace ? incoming : [...prev, ...incoming.filter((p) => !prev.some((q) => q.id === p.id))]
        return merged
      })
      setNext(data.next)
    } catch (e) {
      if (mine !== seq.current) return
      setError(e instanceof Error ? e.message : 'Could not load posts.')
    }
    if (mine === seq.current) setLoading(false)
  }, [uid, tag, sort])

  // Reload when the member signs in or out (likes and "mine" depend on who is looking).
  useEffect(() => { void load(null, true) }, [load, signedIn])

  // Start from the top when the view changes, so old posts never flash under a new filter.
  useEffect(() => { setPosts([]); setNext(undefined) }, [uid, tag, sort])

  useEffect(() => {
    if (prepend && sort === 'latest' && !tag) setPosts((prev) => (prev.some((p) => p.id === prepend.id) ? prev : [prepend, ...prev]))
  }, [prepend]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = sentinel.current
    if (!el || !next) return
    const io = new IntersectionObserver((entries) => { if (entries[0].isIntersecting && !loading) void load(next, false) }, { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [next, loading, load])

  return (
    <div className="space-y-3">
      {posts.map((p) => <PostCard key={p.id} post={p} signedIn={signedIn} onDeleted={(id) => setPosts((list) => list.filter((x) => x.id !== id))} />)}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {error} <button onClick={() => void load(null, true)} className="font-semibold underline">Try again</button>
        </div>
      )}
      {!loading && !error && next === null && posts.length === 0 && (empty ?? <p className="py-12 text-center text-sm text-zinc-500">No posts yet.</p>)}
      {loading && <div className="flex justify-center py-6"><PiSpinnerGap className="h-6 w-6 animate-spin text-zinc-400" aria-label="Loading posts" /></div>}
      {!loading && next === null && posts.length > 0 && <p className="flex items-center gap-3 py-6 text-xs text-zinc-400"><span className="h-px flex-1 bg-black/[0.08] dark:bg-white/10" />You&apos;re all caught up<span className="h-px flex-1 bg-black/[0.08] dark:bg-white/10" /></p>}
      <div ref={sentinel} aria-hidden />
    </div>
  )
}
