'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from '@/components/PageTransitionLink'
import QRCode from 'qrcode'
import { Download, Link2, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { authFetch } from '@/lib/auth-fetch'
import { checkAlias, checkTargetUrl, SHORT_PREFIX } from '@/lib/daily-tools/shortlink'
import { supabase } from '@/lib/supabase-browser'
import { downloadBlob } from '../download'
import { Card, CopyButton, ErrorNote, Field, inputClass, Note } from '../ui'

interface ShortLink { code: string; url: string; created_at: string; clicks: number; last_click: string | null; disabled: boolean }

export default function UrlShortener() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  const [url, setUrl] = useState('')
  const [alias, setAlias] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<{ short: string; url: string } | null>(null)
  const [links, setLinks] = useState<ShortLink[]>([])
  const [missing, setMissing] = useState(false)
  const [origin, setOrigin] = useState('https://www.tomatoai.in')
  const shortUrl = (code: string) => `${origin}${SHORT_PREFIX}${code}`

  const load = useCallback(async () => {
    const res = await authFetch('/api/short-links')
    if (res.ok) setLinks(((await res.json()) as { links: ShortLink[] }).links)
  }, [])

  useEffect(() => {
    setOrigin(window.location.origin)
    setMissing(new URLSearchParams(window.location.search).has('missing'))
    supabase.auth.getSession().then(({ data }) => {
      const ok = Boolean(data.session)
      setSignedIn(ok)
      if (ok) void load()
    }).catch(() => setSignedIn(false))
  }, [load])

  const create = async () => {
    setError(''); setCreated(null)
    const check = checkTargetUrl(url)
    if (!check.ok) return setError(check.error)
    if (alias) { const a = checkAlias(alias); if (!a.ok) return setError(a.error) }
    setBusy(true)
    try {
      const res = await authFetch('/api/short-links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: check.url, alias }) })
      const data = await res.json().catch(() => ({})) as { code?: string; url?: string; error?: string }
      if (res.status === 401) { setSignedIn(false); return setError('Please sign in to create short links.') }
      if (!res.ok || !data.code) return setError(data.error || 'Could not create the link. Please try again.')
      setCreated({ short: shortUrl(data.code), url: data.url ?? check.url })
      setUrl(''); setAlias('')
      void load()
    } catch {
      setError('Network problem. Check your connection and try again.')
    } finally { setBusy(false) }
  }

  const remove = async (code: string) => {
    const res = await authFetch(`/api/short-links?code=${encodeURIComponent(code)}`, { method: 'DELETE' })
    if (res.ok) { setLinks((l) => l.filter((x) => x.code !== code)); toast.success('Link deleted') } else toast.error('Could not delete the link.')
  }

  const qr = async (text: string) => {
    const svg = await QRCode.toString(text, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' })
    downloadBlob(svg, 'short-link-qr.svg', 'image/svg+xml')
  }

  const loginHref = `/login?redirect=${encodeURIComponent('/tools/url-shortener')}`

  return (
    <div className="space-y-6">
      {missing && <ErrorNote>That short link does not exist or has been switched off.</ErrorNote>}
      <Card>
        <div className="space-y-4">
          <Field label="Long link">
            <input value={url} onChange={(e) => setUrl(e.target.value.slice(0, 2048))} onKeyDown={(e) => { if (e.key === 'Enter' && signedIn) void create() }} placeholder="https://example.com/a/very/long/link?with=tracking" className={inputClass} inputMode="url" autoComplete="off" />
          </Field>
          <Field label="Custom ending (optional)" hint="Letters, numbers, - or _. Leave empty for a random one.">
            <div className="flex items-center overflow-hidden rounded-xl border border-zinc-300 dark:border-zinc-700">
              <span className="whitespace-nowrap bg-zinc-100 px-3 py-2.5 text-sm text-zinc-500 dark:bg-zinc-800">{origin.replace(/^https?:\/\//, '')}{SHORT_PREFIX}</span>
              <input value={alias} onChange={(e) => setAlias(e.target.value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32))} placeholder="my-offer" className="w-full bg-white px-3 py-2.5 text-sm outline-none dark:bg-zinc-900" />
            </div>
          </Field>
          {signedIn === false ? (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-orange-500/30 bg-orange-500/5 p-4 text-sm">
              <span>Sign in (free) to create short links, so you can track clicks and delete links later.</span>
              <Link href={loginHref} className="rounded-full bg-orange-600 px-5 py-2 font-semibold text-white">Sign in</Link>
            </div>
          ) : (
            <button type="button" onClick={() => void create()} disabled={busy || !url.trim() || signedIn === null} className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />} Shorten link
            </button>
          )}
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      </Card>

      {created && (
        <Card title="Your short link">
          <p className="break-all text-xl font-semibold text-orange-600 dark:text-orange-400">{created.short}</p>
          <p className="mt-1 break-all text-xs text-zinc-500">→ {created.url}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <CopyButton text={created.short} label="Copy short link" />
            <button type="button" onClick={() => void qr(created.short)} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium dark:border-zinc-700"><Download className="h-4 w-4" /> QR code</button>
          </div>
        </Card>
      )}

      {signedIn && links.length > 0 && (
        <Card title={`Your links (${links.length})`}>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {links.map((l) => (
              <li key={l.code} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{SHORT_PREFIX}{l.code}{l.disabled && <span className="ml-2 rounded bg-red-500/15 px-1.5 text-xs text-red-600">switched off</span>}</p>
                  <p className="truncate text-xs text-zinc-500" title={l.url}>{l.url}</p>
                </div>
                <span className="text-sm tabular-nums text-zinc-600 dark:text-zinc-400">{l.clicks.toLocaleString('en-IN')} click{l.clicks === 1 ? '' : 's'}</span>
                <CopyButton text={shortUrl(l.code)} label="Copy" />
                <button type="button" onClick={() => void remove(l.code)} aria-label={`Delete ${l.code}`} className="rounded-full p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Note>Short links live on tomatoai.in and redirect to your page; clicks are counted, but no personal data about visitors is stored. Links to raw IP addresses, other shorteners and local addresses are not allowed. Links used for spam, phishing or malware are switched off without notice.</Note>
    </div>
  )
}
