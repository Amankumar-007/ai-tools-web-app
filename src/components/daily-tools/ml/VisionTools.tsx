'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'

import type { FlorenceTask, OcrRegions } from '@/lib/daily-tools/ml/protocol'
import FileDrop from '../FileDrop'
import { baseName, downloadBlob, loadImage } from '../download'
import { Card, CopyButton, ErrorNote, Note } from '../ui'
import ModelStatus from './ModelStatus'
import { useMl } from './useMl'
import { drawScaled, pixelsOf, type Img } from './media'

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp'
const MAX_BYTES = 20 * 1024 * 1024

/** Image picker that also accepts a pasted screenshot (Ctrl/Cmd + V anywhere on the page). */
function usePickedImage(onImage: (img: Img, name: string, canvas: HTMLCanvasElement) => void) {
  const [error, setError] = useState('')
  const take = useCallback(async (file: File) => {
    setError('')
    try {
      const img = await loadImage(file)
      onImage(img, baseName(file.name || 'pasted-image'), drawScaled(img, 1536))
    } catch { setError('This image could not be opened. Try a JPG, PNG or WebP file.') }
  }, [onImage])
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'))
      const file = item?.getAsFile()
      if (file) { e.preventDefault(); void take(file) }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [take])
  return { error, setError, take }
}

function Preview({ canvas, boxes }: { canvas: HTMLCanvasElement; boxes?: number[][] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const view = ref.current
    if (!view) return
    const k = Math.min(1, 900 / Math.max(canvas.width, canvas.height))
    view.width = Math.round(canvas.width * k); view.height = Math.round(canvas.height * k)
    const ctx = view.getContext('2d')!
    ctx.drawImage(canvas, 0, 0, view.width, view.height)
    if (boxes?.length) {
      ctx.strokeStyle = 'rgba(249,115,22,0.9)'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(249,115,22,0.12)'
      for (const q of boxes) {
        ctx.beginPath(); ctx.moveTo(q[0] * k, q[1] * k)
        for (let i = 2; i < 8; i += 2) ctx.lineTo(q[i] * k, q[i + 1] * k)
        ctx.closePath(); ctx.fill(); ctx.stroke()
      }
    }
  }, [canvas, boxes])
  return <canvas ref={ref} role="img" aria-label="Your image" className="mx-auto block h-auto max-h-[50vh] w-auto max-w-full rounded-xl" />
}

/* ======================= Image to Text (OCR) ======================= */

/** Turn OCR line boxes into reading-order text: group boxes into rows by their vertical centre, left to right. */
export function regionsToText(r: OcrRegions): string {
  const items = r.labels.map((text, i) => {
    const q = r.quad_boxes[i] ?? [0, 0, 0, 0, 0, 0, 0, 0]
    const ys = [q[1], q[3], q[5], q[7]], xs = [q[0], q[2], q[4], q[6]]
    const top = Math.min(...ys), bottom = Math.max(...ys)
    return { text: text.replace(/<\/?s>|<pad>/g, '').trim(), x: Math.min(...xs), cy: (top + bottom) / 2, h: Math.max(1, bottom - top) }
  }).filter((it) => it.text)
  items.sort((a, b) => a.cy - b.cy || a.x - b.x)
  const rows: Array<typeof items> = []
  for (const it of items) {
    const row = rows[rows.length - 1]
    if (row && Math.abs(row[0].cy - it.cy) < Math.min(row[0].h, it.h) * 0.5) row.push(it)
    else rows.push([it])
  }
  return rows.map((row) => row.sort((a, b) => a.x - b.x).map((it) => it.text).join(' ')).join('\n')
}

export function ImageToText() {
  const ml = useMl('florence2')
  const [shot, setShot] = useState<{ name: string; canvas: HTMLCanvasElement } | null>(null)
  const [regions, setRegions] = useState<OcrRegions | null>(null)
  const [text, setText] = useState('')

  const run = useCallback(async (_img: Img, name: string, canvas: HTMLCanvasElement) => {
    setShot({ name, canvas }); setRegions(null); setText('')
    const image = pixelsOf(canvas)
    const res = await ml.run<OcrRegions>({ op: 'florence', task: '<OCR_WITH_REGION>' satisfies FlorenceTask, image }, [image.data.buffer])
    if (res) { setRegions(res); setText(regionsToText(res)) }
  }, [ml])
  const pick = usePickedImage(run)
  const reset = () => { setShot(null); setRegions(null); setText('') }

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          {!shot && <FileDrop accept={ACCEPT} maxBytes={MAX_BYTES} label="Drop an image, or paste a screenshot (Ctrl + V)" hint="Photos of documents, signboards, slides, screenshots. Stays on your device." onFiles={(f) => pick.take(f[0])} onReject={pick.setError} />}
          <ModelStatus model="florence2" state={ml} workLabel="Reading the text" slowOnCpu />
          {pick.error && <ErrorNote>{pick.error}</ErrorNote>}
          <Note>Reads printed English and other Latin-alphabet text, and neat handwriting. It does not read Hindi or other Indian scripts yet. Bigger, sharper, straight-on photos read best.</Note>
        </div>
      </Card>
      {shot && (
        <Card>
          <div className="mb-4 flex justify-end"><button type="button" onClick={reset} disabled={ml.busy} className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-orange-600 disabled:opacity-50"><RotateCcw className="h-4 w-4" aria-hidden />New image</button></div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Preview canvas={shot.canvas} boxes={regions?.quad_boxes} />
            <div>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={14} aria-label="Extracted text" placeholder={ml.busy ? 'Reading…' : 'No text found.'}
                className="w-full rounded-2xl border border-zinc-300 bg-white p-4 font-mono text-sm leading-relaxed outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900" />
              {regions && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <CopyButton text={text} />
                  <button type="button" onClick={() => downloadBlob(text, `${shot.name}.txt`, 'text/plain;charset=utf-8')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"><Download className="h-4 w-4" aria-hidden />Download .txt</button>
                  <span className="self-center text-xs text-zinc-500">{regions.labels.length} lines found</span>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}

/* ======================= Image Caption & Alt Text ======================= */

/** Florence captions often start "The image shows…": trim that, capitalise, end with a full stop. */
export function tidyCaption(s: string): string {
  let t = s.replace(/<\/?s>|<pad>/g, '').replace(/\s+/g, ' ').trim()
  t = t.replace(/^(in this image,?\s*|this image (shows|is|depicts)\s*|the image (shows|is|depicts)\s*|an? (image|picture|photo) of\s*)/i, '')
  t = t.replace(/\s+(in|of) (the|this) image\b/gi, '')
  if (!t) return ''
  t = t[0].toUpperCase() + t.slice(1)
  return /[.!?]$/.test(t) ? t : `${t}.`
}

/** Alt text should be short: first sentence, cut on a word boundary at ~125 characters. */
export function altFrom(caption: string, max = 125): string {
  const first = caption.split(/(?<=[.!?])\s/)[0]
  if (first.length <= max) return first
  return `${first.slice(0, max).replace(/\s+\S*$/, '')}…`
}

const FILLER = new Set(['a', 'an', 'the', 'is', 'are', 'was', 'shown', 'seen', 'there', 'this', 'that', 'of', 'with', 'against', 'in', 'on', 'at', 'and', 'to', 'it', 'its', 'some', 'image', 'picture', 'photo'])
/** SEO file name from a caption: lowercase keywords, filler words dropped, at most 6 words. */
export const slugFile = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w && !FILLER.has(w)).slice(0, 6).join('-') || 'image'

export function ImageCaption() {
  const ml = useMl('florence2')
  const [shot, setShot] = useState<{ name: string; canvas: HTMLCanvasElement } | null>(null)
  const [short, setShort] = useState('')
  const [long, setLong] = useState('')

  const run = useCallback(async (_img: Img, name: string, canvas: HTMLCanvasElement) => {
    setShot({ name, canvas }); setShort(''); setLong('')
    const a = pixelsOf(canvas)
    const s = await ml.run<string>({ op: 'florence', task: '<CAPTION>', image: a }, [a.data.buffer])
    if (s == null) return
    setShort(tidyCaption(s))
    const b = pixelsOf(canvas)
    const l = await ml.run<string>({ op: 'florence', task: '<MORE_DETAILED_CAPTION>', image: b }, [b.data.buffer])
    if (l != null) setLong(tidyCaption(l))
  }, [ml])
  const pick = usePickedImage(run)
  const alt = short ? altFrom(short) : ''
  const file = short ? `${slugFile(short)}.jpg` : ''

  const Row = ({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) => (
    <div className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
        {value && <CopyButton text={value} className="!px-2.5 !py-1 !text-xs" />}
      </div>
      <p className={`${mono ? 'break-all font-mono text-xs' : 'text-[15px] leading-relaxed'} ${value ? '' : 'text-zinc-400'}`}>{value || 'Working…'}</p>
    </div>
  )

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          {!shot && <FileDrop accept={ACCEPT} maxBytes={MAX_BYTES} label="Drop an image, or paste one (Ctrl + V)" hint="Product photos, blog images, screenshots. It stays on your device." onFiles={(f) => pick.take(f[0])} onReject={pick.setError} />}
          <ModelStatus model="florence2" state={ml} workLabel={short ? 'Writing the detailed description' : 'Looking at the image'} slowOnCpu />
          {pick.error && <ErrorNote>{pick.error}</ErrorNote>}
        </div>
      </Card>
      {shot && (
        <Card>
          <div className="mb-4 flex justify-end"><button type="button" onClick={() => { setShot(null); setShort(''); setLong('') }} disabled={ml.busy} className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-orange-600 disabled:opacity-50"><RotateCcw className="h-4 w-4" aria-hidden />New image</button></div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Preview canvas={shot.canvas} />
            <div className="space-y-3">
              <Row label={`Alt text${alt ? ` · ${alt.length} characters` : ''}`} value={alt} />
              <Row label="Detailed description" value={long} />
              <Row label="SEO-friendly file name" value={file} mono />
              <Row label="HTML" value={alt ? `<img src="${file}" alt="${alt.replace(/"/g, '&quot;')}">` : ''} mono />
            </div>
          </div>
          <div className="mt-4"><Note>English only. Check names, brands and text in the picture: the model describes what it sees but does not know who people are or what a product is called.</Note></div>
        </Card>
      )}
    </div>
  )
}
