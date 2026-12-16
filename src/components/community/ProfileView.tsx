'use client'

import { useEffect, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import { usePageRouter } from '@/components/PageTransition'
import { PiArrowLeft, PiCalendarBlank, PiGridFour, PiHeartFill, PiPencilSimple, PiRows, PiSpinnerGap } from 'react-icons/pi'
import CommunityNavbar from './CommunityNavbar'
import { authFetch } from '@/lib/auth-fetch'
import type { FeedPost, PublicProfile } from '@/lib/community/types'
import FeedList from './FeedList'
import ProfileEditor from './ProfileEditor'
import { AvatarBanner, useMyProfile } from './ExploreHome'
import { ACCENT, Avatar, BTN_GHOST, CARD, MUTED, useSessionUid } from './shared'

/** Tile grid of a member's posts (text-only posts show their first words). */
function Grid({ uid }: { uid: string }) {
  const [posts, setPosts] = useState<FeedPost[] | null>(null)
  useEffect(() => {
    authFetch(`/api/community/posts?uid=${uid}`).then((r) => r.json()).then((d) => setPosts(d.posts ?? [])).catch(() => setPosts([]))
  }, [uid])
  if (!posts) return <PiSpinnerGap className="mx-auto my-10 h-6 w-6 animate-spin text-zinc-400" />
  if (posts.length === 0) return <p className={`${CARD} py-12 text-center text-sm ${MUTED}`}>No posts yet.</p>
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
      {posts.map((p) => (
        <Link key={p.id} href={`/explore/post/${p.id}`} className="group relative aspect-square overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-[#161618]">
          {p.images[0]
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={p.images[0]} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            : <p className="line-clamp-6 p-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 sm:text-[13px]">{p.body}</p>}
          <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/45 text-sm font-semibold text-white opacity-0 transition group-hover:opacity-100"><PiHeartFill className="h-4 w-4" /> {p.likeCount}</span>
        </Link>
      ))}
    </div>
  )
}

export default function ProfileView({ uid: wanted }: { uid: string | 'me' }) {
  const router = usePageRouter()
  const { uid: sessionUid, ready } = useSessionUid()
  const [me, setMe] = useMyProfile(sessionUid)
  const [other, setOther] = useState<PublicProfile | null>(null)
  const [missing, setMissing] = useState(false)
  const [editing, setEditing] = useState(false)
  const [view, setView] = useState<'grid' | 'list'>('grid')

  const isMe = wanted === 'me' || wanted === sessionUid
  const uid = wanted === 'me' ? sessionUid : wanted

  useEffect(() => {
    if (wanted === 'me' && ready && !sessionUid) router.replace('/login?redirect=/explore/me')
  }, [wanted, ready, sessionUid, router])

  useEffect(() => {
    if (wanted === 'me' || isMe) return
    setMissing(false)
    authFetch(`/api/community/profile/${wanted}`).then(async (r) => { if (!r.ok) { setMissing(true); return } setOther((await r.json()).profile) }).catch(() => setMissing(true))
  }, [wanted, isMe])

  const profile: PublicProfile | null = isMe ? me : other
  const toggle = (value: 'grid' | 'list', label: string, Icon: typeof PiGridFour) => (
    <button onClick={() => setView(value)} aria-pressed={view === value} aria-label={label} className={`rounded-full p-1.5 transition ${view === value ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'}`}><Icon className="h-4 w-4" /></button>
  )

  return (
    <div className="min-h-screen bg-[#f5f4f1] text-zinc-900 dark:bg-[#0d0d0f] dark:text-zinc-100">
      <CommunityNavbar />
      <div className="mx-auto max-w-[760px] px-3 pb-20 pt-[88px] sm:px-4 lg:pt-24">
        <Link href="/explore" className={`mb-3 inline-flex items-center gap-1.5 text-sm hover:text-zinc-900 dark:hover:text-white ${MUTED}`}><PiArrowLeft className="h-4 w-4" /> Explore</Link>

        {missing ? (
          <p className={`${CARD} p-10 text-center ${MUTED}`}>This profile doesn&apos;t exist.</p>
        ) : !profile || !uid ? (
          <div className={`${CARD} h-72 animate-pulse`} />
        ) : (
          <>
            <section className={`${CARD} overflow-hidden`}>
              <AvatarBanner src={profile.avatarUrl} className="h-32 sm:h-40" />
              <div className="px-5 pb-6 sm:px-7">
                <div className="relative -mt-14 flex items-end justify-between gap-3 sm:-mt-16">
                  <Avatar src={profile.avatarUrl} size={120} alt={profile.displayName} className="ring-4 ring-white dark:ring-[#161618]" />
                  {isMe && <button onClick={() => setEditing(true)} className={`${BTN_GHOST} mb-1`}><PiPencilSimple className="h-4 w-4" /> Edit profile</button>}
                </div>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight">{profile.displayName}</h1>
                {profile.bio ? <p className="mt-1 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{profile.bio}</p> : isMe && <p className={`mt-1 text-sm ${MUTED}`}>Add a bio so people know what you build.</p>}
                <p className={`mt-3 flex items-center gap-1.5 text-xs ${MUTED}`}><PiCalendarBlank className="h-3.5 w-3.5" /> Joined {new Date(profile.joinedAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
                <dl className="mt-5 flex gap-8 border-t border-black/[0.06] pt-4 dark:border-white/[0.07]">
                  <div><dd className={`text-xl font-semibold tabular-nums ${ACCENT}`}>{profile.postCount.toLocaleString('en-IN')}</dd><dt className={`text-xs ${MUTED}`}>{profile.postCount === 1 ? 'Post' : 'Posts'}</dt></div>
                  <div><dd className={`text-xl font-semibold tabular-nums ${ACCENT}`}>{profile.likesReceived.toLocaleString('en-IN')}</dd><dt className={`text-xs ${MUTED}`}>Likes received</dt></div>
                </dl>
              </div>
            </section>

            <div className="mb-3 mt-6 flex items-center justify-between">
              <h2 className="font-semibold">{isMe ? 'Your posts' : 'Posts'}</h2>
              <div className={`${CARD} flex rounded-full p-1`}>
                {toggle('grid', 'Grid view', PiGridFour)}
                {toggle('list', 'List view', PiRows)}
              </div>
            </div>
            {view === 'grid' ? <Grid uid={uid} /> : <FeedList uid={uid} signedIn={Boolean(sessionUid)} />}
          </>
        )}
      </div>
      {editing && me && <ProfileEditor me={me} onClose={() => setEditing(false)} onSaved={(p) => setMe((prev) => (prev ? { ...prev, ...p } : prev))} />}
    </div>
  )
}
