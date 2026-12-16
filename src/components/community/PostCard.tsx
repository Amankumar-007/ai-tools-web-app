'use client'

import { useEffect, useRef, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import { PiCaretLeft, PiCaretRight, PiChatCircle, PiDotsThreeBold, PiGlobeHemisphereWest, PiHeart, PiHeartFill, PiLinkSimple, PiPaperPlaneTilt, PiShareFat, PiSpinnerGap, PiTrash, PiX } from 'react-icons/pi'
import { toast } from 'sonner'
import { authFetch } from '@/lib/auth-fetch'
import { LIMITS, type FeedComment, type FeedPost } from '@/lib/community/types'
import { ACCENT, Avatar, CARD, MUTED, RichText, timeAgo } from './shared'

function Gallery({ images, onOpen }: { images: string[]; onOpen: (i: number) => void }) {
  const n = images.length
  if (n === 0) return null
  const grid = n === 1 ? 'grid-cols-1' : n === 2 ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2'
  return (
    <div className={`grid gap-1 overflow-hidden ${grid} ${n === 1 ? '' : 'aspect-[4/3]'}`}>
      {images.map((src, i) => (
        <button key={src} type="button" onClick={() => onOpen(i)} className={`relative overflow-hidden bg-zinc-100 dark:bg-zinc-800 ${n === 3 && i === 0 ? 'row-span-2' : ''}`} aria-label={`Open image ${i + 1} of ${n}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className={`h-full w-full object-cover transition duration-300 hover:scale-[1.02] ${n === 1 ? 'max-h-[560px]' : ''}`} />
        </button>
      ))}
    </div>
  )
}

function Lightbox({ images, start, onClose }: { images: string[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((x) => Math.min(images.length - 1, x + 1))
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [images.length, onClose])
  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/90 p-4" role="dialog" aria-modal="true" aria-label="Image viewer" onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[i]} alt="" referrerPolicy="no-referrer" className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
      <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close" onClick={onClose}><PiX className="h-5 w-5" /></button>
      {i > 0 && <button className="absolute left-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Previous image" onClick={(e) => { e.stopPropagation(); setI(i - 1) }}><PiCaretLeft className="h-6 w-6" /></button>}
      {i < images.length - 1 && <button className="absolute right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Next image" onClick={(e) => { e.stopPropagation(); setI(i + 1) }}><PiCaretRight className="h-6 w-6" /></button>}
      {images.length > 1 && <p className="absolute bottom-4 text-sm text-white/70">{i + 1} / {images.length}</p>}
    </div>
  )
}

function Comments({ post, signedIn, onCount }: { post: FeedPost; signedIn: boolean; onCount: (n: number) => void }) {
  const [list, setList] = useState<FeedComment[] | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    authFetch(`/api/community/posts/${post.id}/comments`).then((r) => r.json()).then((d) => setList(d.comments ?? [])).catch(() => setList([]))
  }, [post.id])

  const send = async () => {
    const body = text.trim()
    if (!body) return
    setBusy(true)
    try {
      const res = await authFetch(`/api/community/posts/${post.id}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body }) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not comment.')
      setList((l) => [...(l ?? []), data.comment])
      onCount(1)
      setText('')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not comment.')
    }
    setBusy(false)
  }

  const remove = async (id: string) => {
    const res = await authFetch(`/api/community/comments/${id}`, { method: 'DELETE' })
    if (res.ok) { setList((l) => (l ?? []).filter((c) => c.id !== id)); onCount(-1) } else toast.error('Could not delete the comment.')
  }

  return (
    <div className="border-t border-black/[0.06] px-4 pb-4 pt-3 dark:border-white/[0.07]">
      {list === null ? <PiSpinnerGap className="mx-auto my-2 h-4 w-4 animate-spin text-zinc-400" /> : (
        <ul className="space-y-3">
          {list.length === 0 && <li className={`text-sm ${MUTED}`}>No comments yet. Start the conversation.</li>}
          {list.map((c) => (
            <li key={c.id} className="group flex gap-2.5">
              <Link href={`/explore/u/${c.author.uid}`}><Avatar src={c.author.avatarUrl} size={32} /></Link>
              <div className="min-w-0 flex-1 rounded-xl bg-black/[0.035] px-3 py-2 dark:bg-white/[0.05]">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/explore/u/${c.author.uid}`} className="truncate text-sm font-semibold hover:underline">{c.author.displayName}</Link>
                  <span className="flex items-center gap-2 text-[11px] text-zinc-500">
                    {timeAgo(c.createdAt)}
                    {c.mine && <button onClick={() => void remove(c.id)} className="opacity-0 transition group-hover:opacity-100 focus:opacity-100" aria-label="Delete comment"><PiTrash className="h-3.5 w-3.5 hover:text-red-500" /></button>}
                  </span>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm text-zinc-700 dark:text-zinc-200"><RichText text={c.body} /></p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {signedIn ? (
        <form className="mt-3 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void send() }}>
          <label htmlFor={`c-${post.id}`} className="sr-only">Write a comment</label>
          <input id={`c-${post.id}`} value={text} maxLength={LIMITS.commentChars} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…" className="min-w-0 flex-1 rounded-full border border-black/10 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-zinc-900 dark:border-white/15 dark:focus:border-white" />
          <button disabled={busy || !text.trim()} aria-label="Send comment" className="rounded-full bg-zinc-900 p-2.5 text-white transition disabled:opacity-30 dark:bg-white dark:text-zinc-900">{busy ? <PiSpinnerGap className="h-4 w-4 animate-spin" /> : <PiPaperPlaneTilt className="h-4 w-4" />}</button>
        </form>
      ) : (
        <p className={`mt-3 text-sm ${MUTED}`}><Link href="/login?redirect=/explore" className={`font-semibold hover:underline ${ACCENT}`}>Sign in</Link> to join the conversation.</p>
      )}
    </div>
  )
}

export default function PostCard({ post: initial, signedIn, onDeleted, startOpen = false }: { post: FeedPost; signedIn: boolean; onDeleted?: (id: string) => void; startOpen?: boolean }) {
  const [post, setPost] = useState(initial)
  const [open, setOpen] = useState(startOpen)
  const [viewer, setViewer] = useState<number | null>(null)
  const [menu, setMenu] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [pop, setPop] = useState(false)

  const like = async () => {
    if (!signedIn) { toast('Sign in to like posts.', { action: { label: 'Sign in', onClick: () => window.location.assign('/login?redirect=/explore') } }); return }
    const before = post
    setPost((p) => ({ ...p, liked: !p.liked, likeCount: p.likeCount + (p.liked ? -1 : 1) }))
    if (!post.liked) { setPop(true); setTimeout(() => setPop(false), 300) }
    try {
      const res = await authFetch(`/api/community/posts/${post.id}/like`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setPost((p) => ({ ...p, liked: data.liked, likeCount: data.likeCount }))
    } catch (e) {
      setPost(before)
      toast.error(e instanceof Error && e.message ? e.message : 'Could not like.')
    }
  }

  const share = async () => {
    const url = `${window.location.origin}/explore/post/${post.id}`
    try {
      if (navigator.share) await navigator.share({ title: `${post.author.displayName} on TomatoAI`, url })
      else { await navigator.clipboard.writeText(url); toast.success('Link copied') }
    } catch { /* cancelled */ }
  }

  const remove = async () => {
    setMenu(false)
    if (!window.confirm('Delete this post? This cannot be undone.')) return
    const res = await authFetch(`/api/community/posts/${post.id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Post deleted'); onDeleted?.(post.id) } else toast.error('Could not delete the post.')
  }

  const copyLink = async () => {
    setMenu(false)
    try { await navigator.clipboard.writeText(`${window.location.origin}/explore/post/${post.id}`); toast.success('Link copied') } catch { toast.error('Could not copy the link.') }
  }

  // Close the ⋯ menu on an outside click or Escape.
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu) return
    const onDown = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [menu])

  const long = post.body.length > 360 && !expanded
  const action = 'flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'

  return (
    <article className={`${CARD} overflow-hidden`}>
      <header className="flex items-start gap-3 px-4 pb-2 pt-4">
        <Link href={`/explore/u/${post.author.uid}`} className="shrink-0"><Avatar src={post.author.avatarUrl} size={48} alt={post.author.displayName} /></Link>
        <div className="min-w-0 flex-1 leading-tight">
          <Link href={`/explore/u/${post.author.uid}`} className="block truncate text-[15px] font-semibold hover:underline">{post.author.displayName}</Link>
          {post.author.headline && <p className={`mt-0.5 truncate text-xs ${MUTED}`}>{post.author.headline}</p>}
          <Link href={`/explore/post/${post.id}`} className={`mt-0.5 inline-flex items-center gap-1 text-xs hover:underline ${MUTED}`} title={new Date(post.createdAt).toLocaleString('en-IN')}>
            {timeAgo(post.createdAt)} <span aria-hidden>·</span> <PiGlobeHemisphereWest className="h-3.5 w-3.5" aria-label="Public" />
          </Link>
        </div>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenu((m) => !m)} className="-mr-1 rounded-full p-2 text-zinc-500 transition hover:bg-black/[0.05] dark:hover:bg-white/[0.07]" aria-label="Post options" aria-haspopup="menu" aria-expanded={menu}><PiDotsThreeBold className="h-5 w-5" /></button>
          {menu && (
            <div role="menu" className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-black/[0.08] bg-white py-1 shadow-lg shadow-black/5 dark:border-white/10 dark:bg-[#1c1c1f]">
              <button role="menuitem" onClick={() => void copyLink()} className="flex w-full items-center gap-2.5 px-3 py-2 text-sm hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"><PiLinkSimple className="h-4 w-4" /> Copy link</button>
              {post.mine && <button role="menuitem" onClick={() => void remove()} className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"><PiTrash className="h-4 w-4" /> Delete post</button>}
            </div>
          )}
        </div>
      </header>

      {post.body && (
        <div className="px-4 pb-3 text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-100">
          <p className="whitespace-pre-wrap break-words"><RichText text={long ? `${post.body.slice(0, 320).trimEnd()}…` : post.body} /></p>
          {long && <button onClick={() => setExpanded(true)} className={`mt-1 text-sm font-medium hover:underline ${MUTED}`}>…see more</button>}
        </div>
      )}

      <Gallery images={post.images} onOpen={setViewer} />

      {(post.likeCount > 0 || post.commentCount > 0) && (
        <div className={`flex items-center justify-between px-4 pt-2.5 text-xs ${MUTED}`}>
          <span className="inline-flex items-center gap-1.5">
            {post.likeCount > 0 && <><span className="grid h-4 w-4 place-items-center rounded-full bg-[#e0442a] text-white"><PiHeartFill className="h-2.5 w-2.5" /></span>{post.likeCount.toLocaleString('en-IN')}</>}
          </span>
          {post.commentCount > 0 && <button onClick={() => setOpen((o) => !o)} className="hover:underline">{post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}</button>}
        </div>
      )}

      <div className="mx-4 mt-2 grid grid-cols-3 border-t border-black/[0.06] py-1 dark:border-white/[0.07]">
        <button onClick={() => void like()} aria-pressed={post.liked} className={`${action} ${post.liked ? 'text-[#d9381e] dark:text-[#ff6a4d]' : 'text-zinc-600 dark:text-zinc-300'}`}>
          {post.liked ? <PiHeartFill className={`h-5 w-5 transition-transform ${pop ? 'scale-125' : ''}`} /> : <PiHeart className="h-5 w-5" />} Like
        </button>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`${action} text-zinc-600 dark:text-zinc-300`}>
          <PiChatCircle className="h-5 w-5" /> Comment
        </button>
        <button onClick={() => void share()} className={`${action} text-zinc-600 dark:text-zinc-300`}>
          <PiShareFat className="h-5 w-5" /> Share
        </button>
      </div>

      {open && <Comments post={post} signedIn={signedIn} onCount={(d) => setPost((p) => ({ ...p, commentCount: Math.max(0, p.commentCount + d) }))} />}
      {viewer !== null && <Lightbox images={post.images} start={viewer} onClose={() => setViewer(null)} />}
    </article>
  )
}
