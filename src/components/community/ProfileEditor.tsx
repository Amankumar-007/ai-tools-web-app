'use client'

import { useEffect, useState } from 'react'
import { PiShuffle, PiSpinnerGap, PiX } from 'react-icons/pi'
import { toast } from 'sonner'
import { authFetch } from '@/lib/auth-fetch'
import { AVATAR_NAMES, AVATAR_STYLES, avatarUrl, type AvatarStyle } from '@/lib/community/avatar'
import { LIMITS, type PublicProfile } from '@/lib/community/types'
import { Avatar, BTN_PRIMARY } from './shared'

type Me = PublicProfile & { avatarSeed: string }

const FIELD = 'w-full rounded-xl border border-black/10 bg-transparent px-3 py-2.5 text-sm outline-none transition focus:border-zinc-900 dark:border-white/15 dark:focus:border-white'

/** Edit name and bio, pick a vegetable, or roll a new random one. */
export default function ProfileEditor({ me, onClose, onSaved }: { me: Me; onClose: () => void; onSaved: (p: Me) => void }) {
  const [name, setName] = useState(me.displayName)
  const [bio, setBio] = useState(me.bio)
  const [style, setStyle] = useState(me.avatarStyle)
  const [seed, setSeed] = useState(me.avatarSeed)
  const [busy, setBusy] = useState(false)
  const [rolling, setRolling] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  const save = async (extra: Record<string, unknown> = {}) => {
    const res = await authFetch('/api/community/me', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ displayName: name, bio, avatarStyle: style, ...extra }) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Could not save.')
    return data.profile as Me
  }

  // A brand-new random vegetable, face and colour (saved straight away).
  const shuffle = async () => {
    setRolling(true)
    try { const p = await save({ shuffle: true, avatarStyle: undefined }); setStyle(p.avatarStyle); setSeed(p.avatarSeed); onSaved(p) } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not change avatar.') }
    setRolling(false)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try { onSaved(await save()); toast.success('Profile updated'); onClose() } catch (err) { toast.error(err instanceof Error ? err.message : 'Could not save.') }
    setBusy(false)
  }

  return (
    <div className="fixed inset-0 z-[250] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="edit-h" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form onSubmit={submit} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl dark:bg-[#161618] sm:rounded-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="edit-h" className="text-lg font-semibold tracking-tight">Edit profile</h2>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 transition hover:bg-black/[0.05] dark:hover:bg-white/[0.07]" aria-label="Close"><PiX className="h-5 w-5" /></button>
        </div>

        <div className="mb-5 flex items-center gap-4">
          <Avatar src={avatarUrl(style, seed)} size={84} alt="Your avatar" />
          <div>
            <p className="text-sm font-medium">{AVATAR_NAMES[style as AvatarStyle] ?? 'Vegetable'}</p>
            <button type="button" onClick={() => void shuffle()} disabled={rolling} className="mt-2 inline-flex items-center gap-2 rounded-full border border-black/10 px-3.5 py-1.5 text-sm font-medium transition hover:bg-black/[0.04] disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/[0.06]">
              {rolling ? <PiSpinnerGap className="h-4 w-4 animate-spin" /> : <PiShuffle className="h-4 w-4" />} Surprise me
            </button>
          </div>
        </div>

        <fieldset className="mb-5">
          <legend className="mb-2 text-sm font-medium">Pick your vegetable</legend>
          <div className="grid grid-cols-5 gap-2">
            {AVATAR_STYLES.map((s) => (
              <button key={s} type="button" onClick={() => setStyle(s)} aria-pressed={style === s} title={AVATAR_NAMES[s]} className={`rounded-xl border p-1.5 transition ${style === s ? 'border-zinc-900 bg-black/[0.03] dark:border-white dark:bg-white/[0.06]' : 'border-black/[0.08] hover:border-black/25 dark:border-white/10 dark:hover:border-white/30'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={avatarUrl(s, seed)} alt={AVATAR_NAMES[s]} width={48} height={48} loading="lazy" className="mx-auto h-12 w-12 rounded-full" />
                <span className="mt-1 block truncate text-center text-[10px] text-zinc-500">{AVATAR_NAMES[s]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.nameChars} required minLength={2} className={FIELD} />
        </label>
        <label className="mb-6 block">
          <span className="mb-1.5 flex justify-between text-sm font-medium"><span>Headline</span><span className="text-xs font-normal text-zinc-400">{bio.length}/{LIMITS.bioChars}</span></span>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={LIMITS.bioChars} rows={3} placeholder="e.g. Building AI tools for small shops · Pune" className={`${FIELD} resize-none`} />
          <span className="mt-1 block text-xs text-zinc-400">The first line shows under your name on every post.</span>
        </label>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-black/[0.05] dark:hover:bg-white/[0.07]">Cancel</button>
          <button disabled={busy} className={`${BTN_PRIMARY} px-6 py-2.5`}>{busy && <PiSpinnerGap className="h-4 w-4 animate-spin" />} Save</button>
        </div>
      </form>
    </div>
  )
}
