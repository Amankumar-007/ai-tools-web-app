'use client'

import { useEffect, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import { useSearchParams } from 'next/navigation'
import { usePageRouter } from '@/components/PageTransition'
import { PiArrowUpRight, PiChatCircleText, PiHash, PiNotePencil, PiPencilSimpleLine, PiRobot, PiShieldCheck, PiSignIn, PiToolbox, PiTrendUp, PiUserCircle, PiX } from 'react-icons/pi'
import CommunityNavbar from './CommunityNavbar'
import { authFetch } from '@/lib/auth-fetch'
import type { Creator, FeedPost, PublicProfile, TrendingTag } from '@/lib/community/types'
import { isVeggie, VEGGIE_TINTS } from '@/lib/community/veggie'
import Composer from './Composer'
import FeedList from './FeedList'
import { ACCENT, Avatar, BTN_GHOST, BTN_PRIMARY, CARD, MUTED, useSessionUid } from './shared'

type Me = PublicProfile & { avatarSeed: string; banned: boolean }

export function useMyProfile(uid: string | null) {
  const [me, setMe] = useState<Me | null>(null)
  useEffect(() => {
    if (!uid) { setMe(null); return }
    let alive = true
    authFetch('/api/community/me').then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive && d?.profile) setMe(d.profile) }).catch(() => {})
    return () => { alive = false }
  }, [uid])
  return [me, setMe] as const
}

function useTrending() {
  const [data, setData] = useState<{ tags: TrendingTag[]; creators: Creator[] } | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/api/community/trending').then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive) setData(d ? { tags: d.tags ?? [], creators: d.creators ?? [] } : { tags: [], creators: [] }) }).catch(() => alive && setData({ tags: [], creators: [] }))
    return () => { alive = false }
  }, [])
  return data
}

/** A soft banner in the colours of the member's vegetable, with a faint dot grid. */
export function AvatarBanner({ src, className = '' }: { src: string; className?: string }) {
  const veg = /^\/avatar\/([a-z]+)\//.exec(src)?.[1]
  const [from, to] = isVeggie(veg) ? VEGGIE_TINTS[veg] : VEGGIE_TINTS.tomato
  return (
    <div className={`relative overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${className}`} aria-hidden>
      <div className="absolute inset-0 dark:opacity-30" style={{ backgroundImage: `linear-gradient(120deg, ${from}, ${to})` }} />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(0,0,0,0.08)_1px,transparent_1px)] [background-size:12px_12px] dark:bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)]" />
    </div>
  )
}

function ProfileCard({ me }: { me: Me }) {
  return (
    <div className={`${CARD} overflow-hidden`}>
      <AvatarBanner src={me.avatarUrl} className="h-16" />
      <div className="px-4 pb-4">
        <Link href="/explore/me" className="relative -mt-9 block w-fit"><Avatar src={me.avatarUrl} size={72} className="ring-4 ring-white dark:ring-[#161618]" /></Link>
        <Link href="/explore/me" className="mt-2 block truncate text-base font-semibold hover:underline">{me.displayName}</Link>
        <p className={`mt-0.5 line-clamp-2 text-xs leading-relaxed ${MUTED}`}>{me.bio || 'Add a short line about yourself.'}</p>
      </div>
      <dl className="border-t border-black/[0.06] px-4 py-3 text-xs dark:border-white/[0.07]">
        <div className="flex items-center justify-between py-1"><dt className={MUTED}>Posts</dt><dd className={`font-semibold tabular-nums ${ACCENT}`}>{me.postCount.toLocaleString('en-IN')}</dd></div>
        <div className="flex items-center justify-between py-1"><dt className={MUTED}>Likes received</dt><dd className={`font-semibold tabular-nums ${ACCENT}`}>{me.likesReceived.toLocaleString('en-IN')}</dd></div>
      </dl>
    </div>
  )
}

function Shortcuts() {
  const items = [
    { href: '/explore/me', label: 'Your profile', Icon: PiUserCircle },
    { href: '/tools', label: 'Daily tools', Icon: PiToolbox },
    { href: '/tomato-ai', label: 'Tomato AI chat', Icon: PiRobot },
  ]
  return (
    <nav aria-label="Shortcuts" className={`${CARD} p-2`}>
      {items.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition hover:bg-black/[0.04] dark:hover:bg-white/[0.06]">
          <Icon className="h-[18px] w-[18px] text-zinc-500" aria-hidden /> {label}
        </Link>
      ))}
    </nav>
  )
}

function JoinCard() {
  return (
    <div className={`${CARD} p-5`}>
      <p className="text-base font-semibold tracking-tight">Join the builders</p>
      <p className={`mt-1 text-sm leading-relaxed ${MUTED}`}>Share what you make with AI, post photos, and swap notes with other members. You get your own vegetable avatar.</p>
      <div className="mt-4 flex gap-2">
        <Link href="/register?redirect=/explore" className={`${BTN_PRIMARY} flex-1`}>Join free</Link>
        <Link href="/login?redirect=/explore" className={`${BTN_GHOST} flex-1`}><PiSignIn className="h-4 w-4" /> Sign in</Link>
      </div>
    </div>
  )
}

function TrendingCard({ tags, active }: { tags: TrendingTag[] | null; active: string | null }) {
  return (
    <section className={`${CARD} p-4`} aria-labelledby="trending-h">
      <h2 id="trending-h" className="flex items-center gap-2 text-sm font-semibold"><PiTrendUp className="h-[18px] w-[18px] text-zinc-500" aria-hidden /> Trending topics</h2>
      {tags === null ? (
        <div className="mt-3 space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-8 animate-pulse rounded-lg bg-black/[0.04] dark:bg-white/[0.05]" />)}</div>
      ) : tags.length === 0 ? (
        <p className={`mt-2 text-sm ${MUTED}`}>No topics yet. Add a #hashtag to your post to start one.</p>
      ) : (
        <ol className="mt-2">
          {tags.map((t, i) => (
            <li key={t.tag}>
              <Link href={`/explore?tag=${encodeURIComponent(t.tag)}`} aria-current={active?.toLowerCase() === t.tag.toLowerCase() ? 'true' : undefined} className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 transition hover:bg-black/[0.04] aria-[current]:bg-black/[0.05] dark:hover:bg-white/[0.06] dark:aria-[current]:bg-white/[0.07]">
                <span className="w-4 text-right text-xs tabular-nums text-zinc-400">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium group-hover:underline">#{t.tag}</span>
                  <span className={`text-[11px] ${MUTED}`}>{t.posts} {t.posts === 1 ? 'post' : 'posts'} this month</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function CreatorsCard({ creators }: { creators: Creator[] }) {
  if (creators.length === 0) return null
  return (
    <section className={`${CARD} p-4`} aria-labelledby="creators-h">
      <h2 id="creators-h" className="text-sm font-semibold">Active this month</h2>
      <ul className="mt-3 space-y-3">
        {creators.map((c) => (
          <li key={c.uid}>
            <Link href={`/explore/u/${c.uid}`} className="group flex items-center gap-3">
              <Avatar src={c.avatarUrl} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold group-hover:underline">{c.displayName}</span>
                <span className={`block truncate text-xs ${MUTED}`}>{c.headline || `${c.posts} ${c.posts === 1 ? 'post' : 'posts'} · ${c.likes} ${c.likes === 1 ? 'like' : 'likes'}`}</span>
              </span>
              <PiArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 transition group-hover:text-zinc-900 dark:group-hover:text-white" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function RulesCard() {
  return (
    <section className={`${CARD} p-4 text-sm`}>
      <h2 className="flex items-center gap-2 font-semibold"><PiShieldCheck className="h-[18px] w-[18px] text-emerald-600" aria-hidden /> House rules</h2>
      <p className={`mt-1.5 leading-relaxed ${MUTED}`}>Be useful and kind. No spam, scams, hate or adult content. Posts that break the rules are removed, and repeat offenders lose posting.</p>
    </section>
  )
}

type Sort = 'latest' | 'top'

export default function ExploreHome() {
  const router = usePageRouter()
  const params = useSearchParams()
  const tagParam = params.get('tag')
  const tag = tagParam && /^[\p{L}\p{N}_]{2,40}$/u.test(tagParam) ? tagParam : null
  const [sort, setSort] = useState<Sort>('latest')
  const { uid, ready } = useSessionUid()
  const [me, setMe] = useMyProfile(uid)
  const [fresh, setFresh] = useState<FeedPost | null>(null)
  const trending = useTrending()

  const tab = (value: Sort, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={sort === value}
      onClick={() => setSort(value)}
      className={`relative px-1 pb-3 pt-1 text-sm font-semibold transition ${sort === value ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'}`}
    >
      {label}
      <span className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full transition ${sort === value ? 'bg-zinc-900 dark:bg-white' : 'bg-transparent'}`} />
    </button>
  )

  return (
    <div className="min-h-screen bg-[#f5f4f1] text-zinc-900 dark:bg-[#0d0d0f] dark:text-zinc-100">
      <CommunityNavbar />
      <div className="mx-auto grid max-w-[1128px] gap-5 px-3 pb-20 pt-[88px] sm:px-4 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_300px] lg:pt-24">
        <aside className="hidden md:block">
          <div className="sticky top-24 space-y-3">
            {uid ? (me ? <><ProfileCard me={me} /><Shortcuts /></> : <div className={`${CARD} h-64 animate-pulse`} />) : ready && <JoinCard />}
          </div>
        </aside>

        <main className="min-w-0 space-y-3">
          <h2 className="sr-only">Latest posts</h2>
          {uid ? (
            me?.banned ? <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Your account can&apos;t post right now.</p> : <Composer me={me} onPosted={(post) => { setFresh(post); setMe((m) => (m ? { ...m, postCount: m.postCount + 1 } : m)) }} />
          ) : ready && (
            <div className="md:hidden"><JoinCard /></div>
          )}

          {/* Topic chips on small screens, where the right column is hidden. */}
          {trending && trending.tags.length > 0 && (
            <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 lg:hidden [scrollbar-width:none]">
              {trending.tags.map((t) => (
                <Link key={t.tag} href={`/explore?tag=${encodeURIComponent(t.tag)}`} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${tag?.toLowerCase() === t.tag.toLowerCase() ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-black/10 bg-white hover:border-black/25 dark:border-white/15 dark:bg-[#161618]'}`}>#{t.tag}</Link>
              ))}
            </div>
          )}

          <div className="flex items-end justify-between border-b border-black/[0.08] dark:border-white/10">
            <div role="tablist" aria-label="Sort posts" className="flex gap-5">
              {tab('latest', 'Latest')}
              {tab('top', 'Top this fortnight')}
            </div>
            {tag && (
              <button onClick={() => router.push('/explore')} className="mb-2 inline-flex items-center gap-1 rounded-full bg-zinc-900 py-1 pl-2.5 pr-1.5 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900" aria-label={`Clear topic ${tag}`}>
                <PiHash className="h-3.5 w-3.5" />{tag} <PiX className="h-3.5 w-3.5 opacity-70" />
              </button>
            )}
          </div>

          <FeedList signedIn={Boolean(uid)} sort={sort} tag={tag} prepend={fresh} empty={
            <div className={`${CARD} p-10 text-center`}>
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-black/[0.04] dark:bg-white/[0.06]">
                {tag ? <PiHash className="h-6 w-6 text-zinc-500" /> : sort === 'top' ? <PiChatCircleText className="h-6 w-6 text-zinc-500" /> : <PiNotePencil className="h-6 w-6 text-zinc-500" />}
              </span>
              <p className="mt-3 font-semibold">{tag ? `No posts with #${tag} yet` : sort === 'top' ? 'Nothing popular yet' : 'No posts yet'}</p>
              <p className={`mt-1 text-sm ${MUTED}`}>{tag ? 'Be the first to post about it.' : sort === 'top' ? 'Posts with likes from the last two weeks show up here.' : 'Be the first to share something.'}</p>
              {!uid && <Link href="/login?redirect=/explore" className={`${BTN_PRIMARY} mt-4`}><PiPencilSimpleLine className="h-4 w-4" /> Sign in to post</Link>}
            </div>
          } />
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-3">
            <TrendingCard tags={trending?.tags ?? null} active={tag} />
            <CreatorsCard creators={trending?.creators ?? []} />
            <RulesCard />
            <p className="px-2 text-[11px] leading-relaxed text-zinc-400">
              <Link href="/privacy" className="hover:underline">Privacy</Link> · <Link href="/terms" className="hover:underline">Terms</Link> · TomatoAI © {new Date().getFullYear()}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
