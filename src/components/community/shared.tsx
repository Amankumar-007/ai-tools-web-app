'use client'

import { useEffect, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import { supabase } from '@/lib/supabase-browser'

/** Shared look for the Explore pages: one card style, one accent, quiet borders. */
export const CARD = 'rounded-2xl border border-black/[0.07] bg-white dark:border-white/[0.08] dark:bg-[#161618]'
export const MUTED = 'text-zinc-500 dark:text-zinc-400'
export const ACCENT = 'text-[#d9381e] dark:text-[#ff6a4d]'
export const BTN_PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-full bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:opacity-40 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200'
export const BTN_GHOST = 'inline-flex items-center justify-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm font-medium transition hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/[0.06]'

/** The signed-in member's id (null when signed out), kept in sync with Supabase auth. */
export function useSessionUid(): { uid: string | null; ready: boolean } {
  const [uid, setUid] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data }) => { if (alive) { setUid(data.session?.user.id ?? null); setReady(true) } }).catch(() => setReady(true))
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUid(session?.user.id ?? null))
    return () => { alive = false; data.subscription.unsubscribe() }
  }, [])
  return { uid, ready }
}

export function Avatar({ src, alt = '', size = 40, className = '' }: { src: string; alt?: string; size?: number; className?: string }) {
  return (
    // Our own vegetable SVGs (/avatar/...): tiny and cached for a year, so a plain img is enough.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={size} height={size} loading="lazy" decoding="async" className={`shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 ${className}`} style={{ width: size, height: size }} />
  )
}

export function timeAgo(iso: string): string {
  const s = Math.max(1, Math.floor((Date.now() - Date.parse(iso)) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: s > 300 * 86400 ? 'numeric' : undefined })
}

/** Plain text with #hashtags (linking to that topic) and links. Outside links open in a new tab with no referrer or SEO credit. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<]+|#[\p{L}\p{N}_]{2,40})/gu)
  return (
    <>
      {parts.map((p, i) => {
        if (/^https?:\/\//.test(p)) {
          const clean = p.replace(/[),.!?]+$/, '')
          return <a key={i} href={clean} target="_blank" rel="nofollow ugc noopener noreferrer" className={`break-all underline decoration-current/30 underline-offset-2 hover:decoration-current ${ACCENT}`}>{clean}</a>
        }
        if (p.startsWith('#') && p.length > 2) return <Link key={i} href={`/explore?tag=${encodeURIComponent(p.slice(1))}`} className={`font-medium hover:underline ${ACCENT}`}>{p}</Link>
        return <span key={i}>{p}</span>
      })}
    </>
  )
}

/** Shrinks a photo in the browser (max 1600 px, WebP) so posts stay small and under the 2 MB per-image limit. */
export async function prepareImage(file: File): Promise<Blob> {
  const MAX_BYTES = 2 * 1024 * 1024
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Only PNG, JPEG, WebP or GIF images.')
  if (file.type === 'image/gif') {
    if (file.size <= MAX_BYTES) return file // keep the animation
  }
  const bitmap = await createImageBitmap(file)
  for (const [maxSide, quality] of [[1600, 0.82], [1280, 0.75], [1024, 0.7]] as const) {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
    if (blob && blob.size <= MAX_BYTES) { bitmap.close(); return blob }
  }
  bitmap.close()
  throw new Error('That image is too large even after resizing.')
}
