'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'

import type { SegmentResult } from '@/lib/daily-tools/ml/protocol'
import FileDrop from '../FileDrop'
import { baseName, canvasToBlob, downloadBlob, loadImage } from '../download'
import { Card, ErrorNote, Note, Segmented } from '../ui'
import ModelStatus from './ModelStatus'
import { useMl } from './useMl'
import { cutout, drawScaled, imagePixels, maskBounds, maskCanvas, maskCoverage, type Img } from './media'

const ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'
const MAX_BYTES = 25 * 1024 * 1024
const CHECKER = 'bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0] bg-[image:linear-gradient(45deg,#e4e4e7_25%,transparent_25%),linear-gradient(-45deg,#e4e4e7_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e4e4e7_75%),linear-gradient(-45deg,transparent_75%,#e4e4e7_75%)] bg-white dark:bg-zinc-800'

interface Cut { img: Img; name: string; mask: HTMLCanvasElement; raw: Uint8Array; mw: number; mh: number; subject: HTMLCanvasElement }

/** Load a photo, run the segmentation model once, keep the mask; the three tools then compose from it. */
function useCutout() {
  const ml = useMl('ormbg')
  const [cut, setCut] = useState<Cut | null>(null)
  const [error, setError] = useState('')
  const [warn, setWarn] = useState('')

  const onFiles = useCallback(async (files: File[]) => {
    setError(''); setWarn('')
    let img: Img
    try { img = await loadImage(files[0]) } catch { setError('This image could not be opened. Try a JPG, PNG or WebP file.'); return }
    setCut(null)
    const px = imagePixels(img, 1024)
    const res = await ml.run<SegmentResult>({ op: 'segment', model: 'ormbg', image: px }, [px.data.buffer])
    if (!res) return
    const mask = maskCanvas(res.mask, res.width, res.height)
    const cov = maskCoverage(res.mask)
    if (cov < 0.005) setWarn('No clear subject was found in this photo. Try a photo where the person or object stands out from the background.')
    else if (cov > 0.97) setWarn('Almost the whole photo was kept as the subject. Try a photo with a plainer background.')
    setCut({ img, name: baseName(files[0].name), mask, raw: res.mask, mw: res.width, mh: res.height, subject: cutout(img, mask) })
  }, [ml])

  return { ml, cut, setCut, error, setError, warn, onFiles }
}

function Start({ title, hint, onFiles, onReject }: { title: string; hint: string; onFiles: (f: File[]) => void; onReject: (m: string) => void }) {
  return <FileDrop accept={ACCEPT} maxBytes={MAX_BYTES} label={title} hint={hint} onFiles={onFiles} onReject={onReject} />
}

/** Canvas blur that also works where ctx.filter is missing (older Safari): scale down, then up. */
function blurred(src: HTMLCanvasElement, radius: number, gray = false): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = src.width; c.height = src.height
  const ctx = c.getContext('2d')!
  if (radius > 0 && typeof ctx.filter === 'string') {
    ctx.filter = `blur(${radius}px)${gray ? ' grayscale(1)' : ''}`
    // Draw slightly larger so the blurred edges do not fade to transparent.
    const m = radius * 2
    ctx.drawImage(src, -m, -m, c.width + 2 * m, c.height + 2 * m)
    ctx.filter = 'none'
  } else {
    const k = radius > 0 ? Math.max(1, radius / 2) : 1
    const s = document.createElement('canvas')
    s.width = Math.max(1, Math.round(src.width / k)); s.height = Math.max(1, Math.round(src.height / k))
    const sc = s.getContext('2d')!
    sc.imageSmoothingQuality = 'high'
    sc.drawImage(src, 0, 0, s.width, s.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(s, 0, 0, c.width, c.height)
    if (gray) {
      const d = ctx.getImageData(0, 0, c.width, c.height)
      for (let i = 0; i < d.data.length; i += 4) { const y = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2]; d.data[i] = d.data[i + 1] = d.data[i + 2] = y }
      ctx.putImageData(d, 0, 0)
    }
  }
  return c
}

function DownloadButtons({ canvas, name, transparent }: { canvas: HTMLCanvasElement | null; name: string; transparent: boolean }) {
  const save = async (type: 'image/png' | 'image/jpeg') => {
    if (!canvas) return
    let src = canvas
    if (type === 'image/jpeg' && transparent) { // JPG has no transparency: put it on white
      src = document.createElement('canvas'); src.width = canvas.width; src.height = canvas.height
      const ctx = src.getContext('2d')!; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, src.width, src.height); ctx.drawImage(canvas, 0, 0)
    }
    downloadBlob(await canvasToBlob(src, type, 0.92), `${name}.${type === 'image/png' ? 'png' : 'jpg'}`, type)
  }
  const btn = 'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50'
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={!canvas} onClick={() => save('image/png')} className={`${btn} bg-orange-500 text-white hover:bg-orange-600`}><Download className="h-4 w-4" aria-hidden />Download PNG{transparent ? ' (transparent)' : ''}</button>
      <button type="button" disabled={!canvas} onClick={() => save('image/jpeg')} className={`${btn} border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800`}>Download JPG</button>
    </div>
  )
}

/** Shows a canvas scaled to fit, optionally on a checkerboard. */
function CanvasView({ canvas, checker, round = false }: { canvas: HTMLCanvasElement | null; checker: boolean; round?: boolean }) {
  const holder = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = holder.current
    if (!el) return
    el.innerHTML = ''
    if (!canvas) return
    const view = document.createElement('canvas')
    const k = Math.min(1, 1200 / Math.max(canvas.width, canvas.height))
    view.width = Math.round(canvas.width * k); view.height = Math.round(canvas.height * k)
    view.getContext('2d')!.drawImage(canvas, 0, 0, view.width, view.height)
    view.className = `mx-auto block h-auto max-h-[60vh] w-auto max-w-full ${round ? 'rounded-full' : 'rounded-xl'}`
    view.setAttribute('role', 'img'); view.setAttribute('aria-label', 'Result preview')
    el.appendChild(view)
  }, [canvas, round])
  return <div ref={holder} className={`flex min-h-48 items-center justify-center rounded-2xl p-3 ${checker ? CHECKER : 'bg-zinc-100 dark:bg-zinc-900'}`} />
}

function ResetButton({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-orange-600"><RotateCcw className="h-4 w-4" aria-hidden />New photo</button>
}

/* ======================= Background Remover ======================= */

const FILLS = [
  { value: 'none', label: 'Transparent' },
  { value: '#ffffff', label: 'White' },
  { value: '#000000', label: 'Black' },
  { value: 'color', label: 'Colour' },
  { value: 'image', label: 'Photo' },
] as const

export function BackgroundRemover() {
  const s = useCutout()
  const [fill, setFill] = useState<(typeof FILLS)[number]['value']>('none')
  const [color, setColor] = useState('#2563eb')
  const [bgImg, setBgImg] = useState<Img | null>(null)
  const [view, setView] = useState<'result' | 'original'>('result')
  const [out, setOut] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const cut = s.cut
    if (!cut) { setOut(null); return }
    if (view === 'original') { setOut(drawScaled(cut.img, 4096)); return }
    if (fill === 'none' || (fill === 'image' && !bgImg)) { setOut(cut.subject); return }
    const c = document.createElement('canvas'); c.width = cut.subject.width; c.height = cut.subject.height
    const ctx = c.getContext('2d')!
    if (fill === 'image' && bgImg) {
      const bw = 'naturalWidth' in bgImg ? bgImg.naturalWidth : bgImg.width, bh = 'naturalHeight' in bgImg ? bgImg.naturalHeight : bgImg.height
      const k = Math.max(c.width / bw, c.height / bh)
      ctx.drawImage(bgImg as CanvasImageSource, (c.width - bw * k) / 2, (c.height - bh * k) / 2, bw * k, bh * k)
    } else { ctx.fillStyle = fill === 'color' ? color : fill; ctx.fillRect(0, 0, c.width, c.height) }
    ctx.drawImage(cut.subject, 0, 0)
    setOut(c)
  }, [s.cut, fill, color, bgImg, view])

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          {!s.cut && !s.ml.busy && <Start title="Drop a photo, or click to choose" hint="JPG, PNG or WebP up to 25 MB. The photo stays on your device." onFiles={s.onFiles} onReject={s.setError} />}
          <ModelStatus model="ormbg" state={s.ml} workLabel="Removing the background" slowOnCpu />
          {s.error && <ErrorNote>{s.error}</ErrorNote>}
        </div>
      </Card>
      {s.cut && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented label="Show" value={view} onChange={setView} options={[{ value: 'result', label: 'Result' }, { value: 'original', label: 'Original' }]} />
            <ResetButton onClick={() => s.setCut(null)} />
          </div>
          <CanvasView canvas={out} checker={view === 'result' && (fill === 'none' || (fill === 'image' && !bgImg))} />
          {s.warn && <div className="mt-3"><Note>{s.warn}</Note></div>}
          <div className="mt-5 space-y-4">
            <Segmented label="New background" value={fill} onChange={setFill} options={FILLS.map((f) => ({ value: f.value, label: f.label }))} />
            {fill === 'color' && (
              <label className="flex items-center gap-3 text-sm font-medium">Colour <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-14 cursor-pointer rounded-lg border border-zinc-300 bg-transparent dark:border-zinc-700" /></label>
            )}
            {fill === 'image' && (
              <FileDrop accept={ACCEPT} maxBytes={MAX_BYTES} label={bgImg ? 'Choose a different background photo' : 'Choose a background photo'} hint="It is scaled to cover the whole picture." onFiles={async (f) => { try { setBgImg(await loadImage(f[0])) } catch { s.setError('That background image could not be opened.') } }} onReject={s.setError} />
            )}
            <DownloadButtons canvas={view === 'result' ? out : null} name={`${s.cut.name}-no-bg`} transparent={fill === 'none' || (fill === 'image' && !bgImg)} />
          </div>
        </Card>
      )}
    </div>
  )
}

/* ======================= Blur Background ======================= */

export function BlurBackground() {
  const s = useCutout()
  const [amount, setAmount] = useState(12)
  const [gray, setGray] = useState(false)
  const [view, setView] = useState<'result' | 'original'>('result')
  const [out, setOut] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const cut = s.cut
    if (!cut) { setOut(null); return }
    const base = drawScaled(cut.img, 4096)
    if (view === 'original') { setOut(base); return }
    const radius = Math.round((amount / 1000) * Math.max(base.width, base.height))
    const c = blurred(base, radius, gray)
    c.getContext('2d')!.drawImage(cut.subject, 0, 0, c.width, c.height)
    setOut(c)
  }, [s.cut, amount, gray, view])

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          {!s.cut && !s.ml.busy && <Start title="Drop a photo to blur its background" hint="Portraits work best. JPG, PNG or WebP up to 25 MB, kept on your device." onFiles={s.onFiles} onReject={s.setError} />}
          <ModelStatus model="ormbg" state={s.ml} workLabel="Finding the subject" slowOnCpu />
          {s.error && <ErrorNote>{s.error}</ErrorNote>}
        </div>
      </Card>
      {s.cut && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented label="Show" value={view} onChange={setView} options={[{ value: 'result', label: 'Blurred' }, { value: 'original', label: 'Original' }]} />
            <ResetButton onClick={() => s.setCut(null)} />
          </div>
          <CanvasView canvas={out} checker={false} />
          {s.warn && <div className="mt-3"><Note>{s.warn}</Note></div>}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">Blur strength: {amount}
              <input type="range" min={2} max={40} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="mt-2 w-full accent-orange-500" />
            </label>
            <label className="flex items-center gap-2 self-end text-sm font-medium"><input type="checkbox" checked={gray} onChange={(e) => setGray(e.target.checked)} className="h-4 w-4 accent-orange-500" />Black &amp; white background (colour splash)</label>
          </div>
          <div className="mt-5"><DownloadButtons canvas={view === 'result' ? out : null} name={`${s.cut.name}-blur`} transparent={false} /></div>
        </Card>
      )}
    </div>
  )
}

/* ======================= Profile Photo Maker ======================= */

const BACKDROPS: Array<{ value: string; label: string; paint: (ctx: CanvasRenderingContext2D, n: number) => void }> = [
  { value: 'sunset', label: 'Sunset', paint: (c, n) => grad(c, n, ['#ff7a18', '#ff3d77']) },
  { value: 'ocean', label: 'Ocean', paint: (c, n) => grad(c, n, ['#2193b0', '#6dd5ed']) },
  { value: 'violet', label: 'Violet', paint: (c, n) => grad(c, n, ['#7f00ff', '#e100ff']) },
  { value: 'mint', label: 'Mint', paint: (c, n) => grad(c, n, ['#11998e', '#38ef7d']) },
  { value: 'navy', label: 'Navy (LinkedIn)', paint: (c, n) => grad(c, n, ['#0f2027', '#2c5364']) },
  { value: 'grey', label: 'Studio grey', paint: (c, n) => radial(c, n, '#f4f4f5', '#a1a1aa') },
  { value: 'white', label: 'White', paint: (c, n) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, n, n) } },
  { value: 'saffron', label: 'Saffron', paint: (c, n) => grad(c, n, ['#f7971e', '#ffd200']) },
]
function grad(ctx: CanvasRenderingContext2D, n: number, stops: string[]) {
  const g = ctx.createLinearGradient(0, 0, n, n); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); ctx.fillStyle = g; ctx.fillRect(0, 0, n, n)
}
function radial(ctx: CanvasRenderingContext2D, n: number, inner: string, outer: string) {
  const g = ctx.createRadialGradient(n / 2, n * 0.4, n * 0.05, n / 2, n / 2, n * 0.75); g.addColorStop(0, inner); g.addColorStop(1, outer); ctx.fillStyle = g; ctx.fillRect(0, 0, n, n)
}

export function ProfilePhotoMaker() {
  const s = useCutout()
  const [backdrop, setBackdrop] = useState('sunset')
  const [custom, setCustom] = useState('#ff6b35')
  const [shape, setShape] = useState<'circle' | 'square'>('circle')
  const [zoom, setZoom] = useState(100)
  const [lift, setLift] = useState(0)
  const [ring, setRing] = useState(false)
  const [out, setOut] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const cut = s.cut
    if (!cut) { setOut(null); return }
    const N = 1080
    const c = document.createElement('canvas'); c.width = N; c.height = N
    const ctx = c.getContext('2d')!
    if (backdrop === 'custom') { ctx.fillStyle = custom; ctx.fillRect(0, 0, N, N) }
    else if (backdrop === 'blur') { const b = blurred(drawScaled(cut.img, 1600), 24); const k = Math.max(N / b.width, N / b.height); ctx.drawImage(b, (N - b.width * k) / 2, (N - b.height * k) / 2, b.width * k, b.height * k) }
    else (BACKDROPS.find((b) => b.value === backdrop) ?? BACKDROPS[0]).paint(ctx, N)
    // Frame the subject: its box (from the mask) scaled so it fills ~85% of the height, centred, sitting on the bottom edge.
    const box = maskBounds(cut.raw, cut.mw, cut.mh) ?? { x: 0, y: 0, w: cut.mw, h: cut.mh }
    const sx = cut.subject.width / cut.mw
    const bw = box.w * sx, bh = box.h * sx
    const k = (Math.min((N * 0.85) / bh, (N * 0.95) / bw) * zoom) / 100
    const dx = N / 2 - (box.x * sx + bw / 2) * k
    // Never push the top of the subject above 8% from the top edge (keeps the head in frame).
    const dy = Math.max(N - (box.y * sx + bh) * k, N * 0.08 - box.y * sx * k) - (lift / 100) * N
    ctx.drawImage(cut.subject, dx, dy, cut.subject.width * k, cut.subject.height * k)
    if (ring) { ctx.lineWidth = N * 0.035; ctx.strokeStyle = '#ffffff'; if (shape === 'circle') { ctx.beginPath(); ctx.arc(N / 2, N / 2, N / 2 - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke() } else ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, N - ctx.lineWidth, N - ctx.lineWidth) }
    if (shape === 'circle') { ctx.globalCompositeOperation = 'destination-in'; ctx.beginPath(); ctx.arc(N / 2, N / 2, N / 2, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over' }
    setOut(c)
  }, [s.cut, backdrop, custom, shape, zoom, lift, ring])

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          {!s.cut && !s.ml.busy && <Start title="Drop a selfie or portrait" hint="Face and shoulders work best. JPG, PNG or WebP up to 25 MB, kept on your device." onFiles={s.onFiles} onReject={s.setError} />}
          <ModelStatus model="ormbg" state={s.ml} workLabel="Cutting you out" slowOnCpu />
          {s.error && <ErrorNote>{s.error}</ErrorNote>}
        </div>
      </Card>
      {s.cut && (
        <Card>
          <div className="mb-4 flex justify-end"><ResetButton onClick={() => s.setCut(null)} /></div>
          <div className="mx-auto max-w-sm"><CanvasView canvas={out} checker={shape === 'circle'} round={false} /></div>
          {s.warn && <div className="mt-3"><Note>{s.warn}</Note></div>}
          <div className="mt-5 space-y-4">
            <div>
              <p className="mb-2 text-sm font-medium">Background</p>
              <div className="flex flex-wrap gap-2">
                {BACKDROPS.map((b) => (
                    <button key={b.value} type="button" onClick={() => setBackdrop(b.value)} aria-pressed={backdrop === b.value} title={b.label}
                      className={`h-10 w-10 rounded-full border-2 ${backdrop === b.value ? 'border-orange-500 ring-2 ring-orange-500/30' : 'border-zinc-200 dark:border-zinc-700'}`}
                      style={{ background: swatch(b.value) }}>
                      <span className="sr-only">{b.label}</span>
                    </button>
                ))}
                <button type="button" onClick={() => setBackdrop('blur')} aria-pressed={backdrop === 'blur'} className={`rounded-full border-2 px-3 text-xs font-semibold ${backdrop === 'blur' ? 'border-orange-500' : 'border-zinc-200 dark:border-zinc-700'}`}>Blur</button>
                <label className={`flex items-center gap-1.5 rounded-full border-2 px-2 text-xs font-semibold ${backdrop === 'custom' ? 'border-orange-500' : 'border-zinc-200 dark:border-zinc-700'}`}>
                  <input type="color" value={custom} onChange={(e) => { setCustom(e.target.value); setBackdrop('custom') }} className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent" aria-label="Custom colour" />Any
                </label>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Segmented label="Shape" value={shape} onChange={setShape} options={[{ value: 'circle', label: 'Circle (WhatsApp, Instagram)' }, { value: 'square', label: 'Square' }]} />
              <label className="flex items-center gap-2 self-end text-sm font-medium"><input type="checkbox" checked={ring} onChange={(e) => setRing(e.target.checked)} className="h-4 w-4 accent-orange-500" />White border</label>
              <label className="block text-sm font-medium">Zoom: {zoom}%
                <input type="range" min={60} max={180} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-2 w-full accent-orange-500" />
              </label>
              <label className="block text-sm font-medium">Move up / down
                <input type="range" min={-30} max={30} value={lift} onChange={(e) => setLift(Number(e.target.value))} className="mt-2 w-full accent-orange-500" />
              </label>
            </div>
            <DownloadButtons canvas={out} name={`${s.cut.name}-profile`} transparent={shape === 'circle'} />
            <Note>1080 × 1080 px, the size WhatsApp, Instagram, LinkedIn and X all accept. The circle version has transparent corners; apps crop to a circle anyway, so the square works everywhere too.</Note>
          </div>
        </Card>
      )}
    </div>
  )
}

function swatch(v: string): string {
  switch (v) {
    case 'sunset': return 'linear-gradient(135deg,#ff7a18,#ff3d77)'
    case 'ocean': return 'linear-gradient(135deg,#2193b0,#6dd5ed)'
    case 'violet': return 'linear-gradient(135deg,#7f00ff,#e100ff)'
    case 'mint': return 'linear-gradient(135deg,#11998e,#38ef7d)'
    case 'navy': return 'linear-gradient(135deg,#0f2027,#2c5364)'
    case 'grey': return 'radial-gradient(circle,#f4f4f5,#a1a1aa)'
    case 'saffron': return 'linear-gradient(135deg,#f7971e,#ffd200)'
    default: return '#ffffff'
  }
}
