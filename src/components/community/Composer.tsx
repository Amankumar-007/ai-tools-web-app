'use client'

import { useEffect, useRef, useState } from 'react'
import { PiHash, PiImageSquare, PiSpinnerGap, PiX } from 'react-icons/pi'
import { toast } from 'sonner'
import { authFetch } from '@/lib/auth-fetch'
import { LIMITS, type FeedPost, type PublicProfile } from '@/lib/community/types'
import { Avatar, BTN_PRIMARY, CARD, MUTED, prepareImage } from './shared'

type Picked = { blob: Blob; url: string }

/** "Start a post" bar that opens into the full editor: text, up to 4 photos, hashtags. */
export default function Composer({ me, onPosted }: { me: PublicProfile | null; onPosted: (post: FeedPost) => void }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [images, setImages] = useState<Picked[]>([])
  const [busy, setBusy] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const areaRef = useRef<HTMLTextAreaElement>(null)

  // Free the preview URLs when the composer goes away (removing one image frees its own).
  const live = useRef<Picked[]>([])
  live.current = images
  useEffect(() => () => live.current.forEach((i) => URL.revokeObjectURL(i.url)), [])
  const remove = (i: number) => setImages((prev) => { URL.revokeObjectURL(prev[i].url); return prev.filter((_, j) => j !== i) })

  // Grow the text box with its content.
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 360)}px`
  }, [text, open])

  const start = (thenPick = false) => {
    setOpen(true)
    requestAnimationFrame(() => { areaRef.current?.focus(); if (thenPick) fileRef.current?.click() })
  }

  const pick = async (files: FileList | null) => {
    if (!files?.length) return
    const room = LIMITS.images - images.length
    if (room <= 0) { toast.error(`Up to ${LIMITS.images} images per post.`); return }
    setPreparing(true)
    const next: Picked[] = []
    for (const file of Array.from(files).slice(0, room)) {
      try {
        const blob = await prepareImage(file)
        next.push({ blob, url: URL.createObjectURL(blob) })
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Could not use that image.')
      }
    }
    setImages((prev) => [...prev, ...next])
    setPreparing(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  const addTag = () => {
    const el = areaRef.current
    const at = el ? el.selectionStart : text.length
    const before = text.slice(0, at)
    const insert = `${before && !/\s$/.test(before) ? ' ' : ''}#`
    const next = (before + insert + text.slice(at)).slice(0, LIMITS.postChars)
    setText(next)
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + insert.length, at + insert.length) })
  }

  const reset = () => {
    setText('')
    images.forEach((i) => URL.revokeObjectURL(i.url))
    setImages([])
    setOpen(false)
  }

  const submit = async () => {
    const body = text.trim()
    if (!body && images.length === 0) return
    const total = images.reduce((n, i) => n + i.blob.size, 0) + body.length * 4
    if (total > LIMITS.requestBytes - 20_000) { toast.error('Too much for one post: remove an image.'); return }
    setBusy(true)
    try {
      const form = new FormData()
      form.set('body', body)
      images.forEach((img, i) => form.append('images', img.blob, `image-${i}.${img.blob.type.split('/')[1] || 'webp'}`))
      const res = await authFetch('/api/community/posts', { method: 'POST', body: form })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not post.')
      reset()
      onPosted(data.post as FeedPost)
      toast.success('Posted')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not post.')
    }
    setBusy(false)
  }

  const left = LIMITS.postChars - text.length
  const first = me?.displayName.split(' ')[0]

  return (
    <section className={`${CARD} p-3 sm:p-4`}>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden onChange={(e) => void pick(e.target.files)} />
      <div className="flex items-start gap-3">
        {me ? <Avatar src={me.avatarUrl} size={44} /> : <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />}
        {!open ? (
          <button type="button" onClick={() => start()} className={`h-11 flex-1 rounded-full border border-black/10 px-4 text-left text-sm font-medium transition hover:bg-black/[0.03] dark:border-white/15 dark:hover:bg-white/[0.05] ${MUTED}`}>
            Start a post{first ? `, ${first}` : ''}
          </button>
        ) : (
          <div className="min-w-0 flex-1">
            <label htmlFor="composer" className="sr-only">Write a post</label>
            <textarea
              id="composer"
              ref={areaRef}
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, LIMITS.postChars))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void submit() }
                if (e.key === 'Escape' && !text && images.length === 0) setOpen(false)
              }}
              placeholder="What are you building, learning or shipping?"
              rows={3}
              className="w-full resize-none bg-transparent pt-2.5 text-[15px] leading-relaxed outline-none placeholder:text-zinc-400"
            />
            {images.length > 0 && (
              <div className={`mt-2 grid gap-1.5 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {images.map((img, i) => (
                  <div key={img.url} className="relative overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={`Selected image ${i + 1}`} className={`w-full object-cover ${images.length === 1 ? 'max-h-80' : 'aspect-square'}`} />
                    <button type="button" onClick={() => remove(i)} className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80" aria-label={`Remove image ${i + 1}`}><PiX className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className={`mt-2 flex items-center justify-between gap-2 ${open ? 'border-t border-black/[0.06] pt-2 dark:border-white/[0.07]' : 'pl-14'}`}>
        <div className="flex items-center">
          <button type="button" onClick={() => (open ? fileRef.current?.click() : start(true))} disabled={images.length >= LIMITS.images || preparing} className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-zinc-600 transition hover:bg-black/[0.04] disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-white/[0.06]">
            {preparing ? <PiSpinnerGap className="h-5 w-5 animate-spin text-sky-600" /> : <PiImageSquare className="h-5 w-5 text-sky-600 dark:text-sky-400" />} Photo
            {open && images.length > 0 && <span className="text-xs text-zinc-400">{images.length}/{LIMITS.images}</span>}
          </button>
          <button type="button" onClick={() => (open ? addTag() : (start(), setTimeout(addTag, 0)))} className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-zinc-600 transition hover:bg-black/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.06]">
            <PiHash className="h-5 w-5 text-amber-600 dark:text-amber-400" /> Topic
          </button>
        </div>
        {open && (
          <div className="flex items-center gap-2">
            {left < 200 && <span className={`text-xs tabular-nums ${left < 20 ? 'text-red-500' : 'text-zinc-400'}`}>{left}</span>}
            <button type="button" onClick={() => { if (!text && images.length === 0) setOpen(false); else if (window.confirm('Discard this post?')) reset() }} className="rounded-full px-3 py-2 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white">Cancel</button>
            <button type="button" onClick={() => void submit()} disabled={busy || preparing || (!text.trim() && images.length === 0)} className={BTN_PRIMARY}>
              {busy && <PiSpinnerGap className="h-4 w-4 animate-spin" />} Post
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
