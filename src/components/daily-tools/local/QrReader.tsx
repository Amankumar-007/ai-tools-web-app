'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import jsQR, { type QRCode } from 'jsqr'
import { AlertTriangle, Camera, CameraOff, Download, ExternalLink, Flashlight, ImageUp, Info, RefreshCw, ScanLine, Trash2 } from 'lucide-react'

import { parseQrPayload, type QrContent } from '@/lib/daily-tools/qr-read'
import { downloadBlob } from '../download'
import { Card, CopyButton, ErrorNote, Note, Segmented } from '../ui'

/**
 * QR Code Reader: scans with the camera or reads codes from an image, entirely in the browser (jsQR). Finds several
 * codes in one image by blanking each code it finds and scanning again, retries at several sizes and with inverted
 * colours, and explains what each code contains with scam warnings. Nothing is uploaded.
 */

interface Found { id: number; text: string; content: QrContent; source: 'camera' | 'image'; at: number }

const MAX_SIDE = 1600
const SCAN_SIDE = 720

function decodeAll(ctx: CanvasRenderingContext2D, w: number, h: number, limit = 6): string[] {
  const out: string[] = []
  for (let n = 0; n < limit; n++) {
    const img = ctx.getImageData(0, 0, w, h)
    const code: QRCode | null = jsQR(img.data, w, h, { inversionAttempts: 'attemptBoth' })
    if (!code || !code.data && !code.binaryData.length) break
    const text = code.data || new TextDecoder().decode(new Uint8Array(code.binaryData))
    if (!out.includes(text)) out.push(text)
    // Blank the found code (with a margin) and look again for more codes in the same picture.
    const l = code.location, pts = [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner]
    const cx = pts.reduce((a, p) => a + p.x, 0) / 4, cy = pts.reduce((a, p) => a + p.y, 0) / 4
    ctx.fillStyle = '#fff'; ctx.beginPath()
    pts.forEach((p, i) => { const x = cx + (p.x - cx) * 1.25, y = cy + (p.y - cy) * 1.25; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
    ctx.closePath(); ctx.fill()
  }
  return out
}

async function readImage(file: Blob): Promise<string[]> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG, WebP, screenshot).')
  if (file.size > 40 * 1024 * 1024) throw new Error('Images up to 40 MB.')
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(file) } catch { throw new Error('This image could not be opened. Try a JPG or PNG screenshot.') }
  try {
    // Try the picture at a few sizes: tiny codes need detail, blurry photos often decode better smaller.
    const base = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    for (const f of [1, 0.6, 0.35, 1.6]) {
      const s = Math.min(base * f, 2400 / Math.max(bmp.width, bmp.height))
      const w = Math.max(64, Math.round(bmp.width * s)), h = Math.max(64, Math.round(bmp.height * s))
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })!
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h)
      const found = decodeAll(ctx, w, h)
      if (found.length) return found
      // Last try at this size: boost contrast for faded prints and screens photographed at an angle.
      ctx.filter = 'grayscale(1) contrast(1.8)'; ctx.drawImage(c, 0, 0)
      ctx.filter = 'none'
      const again = decodeAll(ctx, w, h)
      if (again.length) return again
    }
    return []
  } finally { bmp.close() }
}

function vcardBlob(text: string) { return new Blob([text.replace(/\r?\n/g, '\r\n')], { type: 'text/vcard' }) }

const TONE = 'rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide'

function ResultCard({ f, onRemove }: { f: Found; onRemove: () => void }) {
  const c = f.content
  const pw = c.kind === 'wifi' ? c.fields.find(([k]) => k === 'Password')?.[1] : undefined
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`${TONE} ${c.warnings.length ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'}`}>{c.title}</span>
          <span className="text-xs text-zinc-500">{f.source === 'camera' ? 'Camera' : 'Image'} · {new Date(f.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <button type="button" onClick={onRemove} className="text-zinc-400 hover:text-red-500" aria-label="Remove this result"><Trash2 className="h-4 w-4" /></button>
      </div>

      {c.warnings.map((w) => (
        <p key={w} className="mb-2 flex gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {w}</p>
      ))}

      <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[max-content_1fr]">
        {c.fields.map(([k, v], i) => (
          <div key={i} className="contents">
            <dt className="text-zinc-500">{k}</dt>
            <dd className="break-all font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      {c.kind === 'text' && <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-900">{f.text}</pre>}

      {c.tips.map((t) => <p key={t} className="mt-2 flex gap-2 text-xs text-zinc-500"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t}</p>)}

      <div className="mt-4 flex flex-wrap gap-2">
        {c.action && (
          <a href={c.action.href} target={c.action.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer nofollow" className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-white ${c.warnings.length ? 'bg-amber-600 hover:bg-amber-700' : 'bg-orange-500 hover:bg-orange-600'}`}>
            <ExternalLink className="h-4 w-4" /> {c.warnings.length && c.kind === 'url' ? 'Open anyway' : c.action.label}
          </a>
        )}
        <CopyButton text={f.text} label={c.kind === 'url' ? 'Copy link' : 'Copy text'} />
        {pw && <CopyButton text={pw} label="Copy Wi-Fi password" />}
        {c.kind === 'contact' && f.text.toUpperCase().startsWith('BEGIN:VCARD') && (
          <button type="button" onClick={() => downloadBlob(vcardBlob(f.text), 'contact.vcf')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"><Download className="h-4 w-4" /> Save contact (.vcf)</button>
        )}
      </div>
    </div>
  )
}

export default function QrReader() {
  const [mode, setMode] = useState<'camera' | 'image'>('image')
  const [results, setResults] = useState<Found[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [camOn, setCamOn] = useState(false)
  const [cams, setCams] = useState<MediaDeviceInfo[]>([])
  const [camId, setCamId] = useState('')
  const [torch, setTorch] = useState<boolean | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef(0)
  const lastRef = useRef<{ text: string; at: number }>({ text: '', at: 0 })
  const idRef = useRef(0)
  const fileRef = useRef<HTMLInputElement>(null)

  const add = useCallback((texts: string[], source: Found['source']) => {
    setResults((cur) => [...texts.map((text) => ({ id: ++idRef.current, text, content: parseQrPayload(text), source, at: Date.now() })), ...cur].slice(0, 20))
  }, [])

  // ───────── Image
  const readFile = useCallback(async (file: Blob) => {
    setError(null); setBusy(true)
    setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(file) })
    try {
      const found = await readImage(file)
      if (!found.length) setError('No QR code found. Crop closer to the code, make sure it is in focus and not cut off, or try the camera.')
      else add(found, 'image')
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not read this image.') }
    finally { setBusy(false) }
  }, [add])

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'))
      const file = item?.getAsFile()
      if (file) { e.preventDefault(); setMode('image'); void readFile(file) }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [readFile])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  // ───────── Camera
  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCamOn(false); setTorch(null)
  }, [])
  useEffect(() => stop, [stop])
  useEffect(() => { if (mode !== 'camera') stop() }, [mode, stop])

  const start = useCallback(async (deviceId?: string) => {
    setError(null)
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { setError('Camera scanning needs a secure (https) page and a browser with camera support. You can still read a QR code from a photo or screenshot.'); return }
    stop()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      streamRef.current = stream
      const video = videoRef.current!
      video.srcObject = stream
      await video.play()
      setCamOn(true)
      const track = stream.getVideoTracks()[0]
      const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean }
      setTorch(caps.torch ? false : null)
      setCamId(track.getSettings().deviceId ?? '')
      navigator.mediaDevices.enumerateDevices().then((d) => setCams(d.filter((x) => x.kind === 'videoinput'))).catch(() => {})

      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      let last = 0
      const tick = (t: number) => {
        rafRef.current = requestAnimationFrame(tick)
        if (t - last < 140 || video.readyState < 2) return
        last = t
        const s = Math.min(1, SCAN_SIDE / Math.max(video.videoWidth, video.videoHeight))
        const w = Math.round(video.videoWidth * s), h = Math.round(video.videoHeight * s)
        if (!w || !h) return
        if (canvas.width !== w) { canvas.width = w; canvas.height = h }
        ctx.drawImage(video, 0, 0, w, h)
        const img = ctx.getImageData(0, 0, w, h)
        const code = jsQR(img.data, w, h, { inversionAttempts: 'attemptBoth' })
        const text = code ? code.data || new TextDecoder().decode(new Uint8Array(code.binaryData)) : ''
        if (!text) return
        // The same code stays in view for many frames: report it once (again only after 4 seconds).
        if (text === lastRef.current.text && Date.now() - lastRef.current.at < 4000) return
        lastRef.current = { text, at: Date.now() }
        navigator.vibrate?.(60)
        add([text], 'camera')
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (e) {
      const name = (e as DOMException)?.name
      setError(name === 'NotAllowedError' ? 'Camera permission was blocked. Allow the camera for this site in your browser’s address bar, then try again, or read the code from a photo instead.'
        : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'No camera was found on this device. Read the code from a photo or screenshot instead.'
        : name === 'NotReadableError' ? 'The camera is being used by another app. Close it and try again.'
        : 'The camera could not be started. Read the code from a photo or screenshot instead.')
      stop()
    }
  }, [add, stop])

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track || torch === null) return
    try { await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] }); setTorch(!torch) } catch { setTorch(null) }
  }

  const btn = 'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors'

  return (
    <div className="space-y-5">
      <Card>
        <Segmented label="How do you want to scan?" value={mode} onChange={setMode} options={[{ value: 'image', label: 'From an image' }, { value: 'camera', label: 'With the camera' }]} />

        {mode === 'image' ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f) void readFile(f) }}
            className={`mt-4 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${drag ? 'border-orange-400 bg-orange-50 dark:bg-orange-500/10' : 'border-zinc-300 dark:border-zinc-700'}`}
          >
            {preview ? <img src={preview} alt="The image being scanned" className="max-h-56 rounded-xl object-contain" /> : <ImageUp className="h-10 w-10 text-zinc-400" />}
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Drop a photo or screenshot here, <b>paste it (Ctrl+V)</b>, or</p>
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={`${btn} bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-60`}>
              {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />} {busy ? 'Reading…' : 'Choose image'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void readFile(f); e.target.value = '' }} />
            <p className="text-xs text-zinc-500">Finds several QR codes in one picture. The image never leaves your device.</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="relative overflow-hidden rounded-2xl bg-black">
              <video ref={videoRef} muted playsInline className={`aspect-video w-full object-cover ${camOn ? '' : 'opacity-0'}`} />
              {camOn ? (
                <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-3/5 w-auto aspect-square rounded-3xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                  <div className="absolute h-0.5 w-1/3 animate-pulse bg-orange-400 motion-reduce:animate-none" />
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                  <Camera className="h-10 w-10 opacity-70" />
                  <button type="button" onClick={() => void start()} className={`${btn} bg-orange-500 text-white hover:bg-orange-600`}><Camera className="h-4 w-4" /> Start camera</button>
                  <p className="text-xs text-white/70">Video is processed on this device and never recorded or sent.</p>
                </div>
              )}
            </div>
            {camOn && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={stop} className={`${btn} border border-zinc-300 dark:border-zinc-700`}><CameraOff className="h-4 w-4" /> Stop camera</button>
                {torch !== null && <button type="button" onClick={() => void toggleTorch()} className={`${btn} border border-zinc-300 dark:border-zinc-700`}><Flashlight className="h-4 w-4" /> {torch ? 'Torch off' : 'Torch on'}</button>}
                {cams.length > 1 && (
                  <select aria-label="Camera" value={camId} onChange={(e) => void start(e.target.value)} className="rounded-full border border-zinc-300 bg-transparent px-4 py-2 text-sm dark:border-zinc-700">
                    {cams.map((c, i) => <option key={c.deviceId} value={c.deviceId}>{c.label || `Camera ${i + 1}`}</option>)}
                  </select>
                )}
                <span className="text-xs text-zinc-500">Hold the code inside the frame. Each new code appears below.</span>
              </div>
            )}
          </div>
        )}
        {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
      </Card>

      {results.length > 0 && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{results.length === 1 ? '1 code found' : `${results.length} codes found`}</h2>
            <button type="button" onClick={() => setResults([])} className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white">Clear all</button>
          </div>
          <div className="space-y-3" aria-live="polite">
            {results.map((f) => <ResultCard key={f.id} f={f} onRemove={() => setResults((cur) => cur.filter((x) => x.id !== f.id))} />)}
          </div>
        </Card>
      )}
      <Note>Links are never opened automatically. Check the website name before you tap Open: fake QR stickers on parking meters, posters and “refund” messages are a common scam.</Note>
    </div>
  )
}
