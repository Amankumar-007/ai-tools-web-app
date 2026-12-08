'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'

import type { UpscaleResult } from '@/lib/daily-tools/ml/protocol'
import FileDrop from '../FileDrop'
import { baseName, canvasToBlob, downloadBlob, imageSize, loadImage } from '../download'
import { Card, ErrorNote, Note, Segmented } from '../ui'
import ModelStatus from './ModelStatus'
import { useMl } from './useMl'
import { drawScaled, pixelsOf } from './media'

const ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'
const MAX_BYTES = 20 * 1024 * 1024
/** Longest side we upscale on a device (output is double). Larger photos are first scaled down to this. */
const MAX_SIDE = 800

export default function ImageUpscaler() {
  const ml = useMl('swin2sr')
  const [src, setSrc] = useState<{ name: string; canvas: HTMLCanvasElement; origW: number; origH: number } | null>(null)
  const [out, setOut] = useState<HTMLCanvasElement | null>(null)
  const [error, setError] = useState('')
  const [split, setSplit] = useState(50)
  const [fmt, setFmt] = useState<'png' | 'jpg'>('png')
  const view = useRef<HTMLCanvasElement>(null)

  const onFiles = useCallback(async (files: File[]) => {
    setError(''); setOut(null)
    let img
    try { img = await loadImage(files[0]) } catch { setError('This image could not be opened. Try a JPG, PNG or WebP file.'); return }
    const { w, h } = imageSize(img)
    const canvas = drawScaled(img, MAX_SIDE)
    setSrc({ name: baseName(files[0].name), canvas, origW: w, origH: h })
    const px = pixelsOf(canvas)
    const res = await ml.run<UpscaleResult>({ op: 'upscale', image: px }, [px.data.buffer])
    if (!res) return
    const c = document.createElement('canvas'); c.width = res.width; c.height = res.height
    c.getContext('2d')!.putImageData(new ImageData(res.data, res.width, res.height), 0, 0)
    setOut(c)
  }, [ml])

  // Before/after view: left part shows the original stretched (blurry), right part the AI result.
  useEffect(() => {
    const v = view.current
    if (!v || !src) return
    const W = src.canvas.width * 2, H = src.canvas.height * 2
    const k = Math.min(1, 1100 / Math.max(W, H))
    v.width = Math.round(W * k); v.height = Math.round(H * k)
    const ctx = v.getContext('2d')!
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(src.canvas, 0, 0, v.width, v.height)
    if (out) {
      const x = Math.round((v.width * split) / 100)
      ctx.drawImage(out, (x / v.width) * out.width, 0, out.width - (x / v.width) * out.width, out.height, x, 0, v.width - x, v.height)
      ctx.fillStyle = '#f97316'; ctx.fillRect(x - 1, 0, 2, v.height)
    }
  }, [src, out, split])

  const save = async () => {
    if (!out || !src) return
    const type = fmt === 'png' ? 'image/png' : 'image/jpeg'
    downloadBlob(await canvasToBlob(out, type, 0.95), `${src.name}-2x.${fmt}`, type)
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          {!src && <FileDrop accept={ACCEPT} maxBytes={MAX_BYTES} label="Drop a small or blurry image" hint="JPG, PNG or WebP. Doubles the width and height with AI. Stays on your device." onFiles={onFiles} onReject={setError} />}
          <ModelStatus model="swin2sr" state={ml} workLabel="Upscaling" stoppable slowOnCpu />
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      </Card>
      {src && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-500">
            <span>{src.canvas.width} × {src.canvas.height} → <strong className="text-zinc-900 dark:text-zinc-100">{src.canvas.width * 2} × {src.canvas.height * 2} px</strong>{(src.origW > MAX_SIDE || src.origH > MAX_SIDE) && ` (your ${src.origW} × ${src.origH} photo was first fitted to ${MAX_SIDE} px)`}</span>
            <button type="button" disabled={ml.busy} onClick={() => { setSrc(null); setOut(null) }} className="inline-flex items-center gap-1.5 font-medium hover:text-orange-600 disabled:opacity-50"><RotateCcw className="h-4 w-4" aria-hidden />New image</button>
          </div>
          <div className="rounded-2xl bg-zinc-100 p-3 dark:bg-zinc-900">
            <canvas ref={view} role="img" aria-label="Before and after comparison" className="mx-auto block h-auto max-h-[65vh] w-auto max-w-full rounded-xl" />
          </div>
          {out && (
            <div className="mt-4 space-y-4">
              <label className="block text-sm font-medium">Compare: left = stretched original, right = AI upscale
                <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} className="mt-2 w-full accent-orange-500" />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Segmented label="Format" value={fmt} onChange={setFmt} options={[{ value: 'png', label: 'PNG (best)' }, { value: 'jpg', label: 'JPG (smaller)' }]} />
                <button type="button" onClick={save} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"><Download className="h-4 w-4" aria-hidden />Download 2× image</button>
              </div>
            </div>
          )}
          <div className="mt-4"><Note>Works best on photos and illustrations that are small or slightly soft. It sharpens edges and removes JPEG blockiness; it cannot invent detail that was never captured, so very blurry faces stay blurry.</Note></div>
        </Card>
      )}
    </div>
  )
}
