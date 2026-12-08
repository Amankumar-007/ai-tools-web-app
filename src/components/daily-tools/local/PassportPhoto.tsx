'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'

import FileDrop from '../FileDrop'
import { canvasToBlob, downloadBlob, imageSize, loadImage } from '../download'
import { Card, ErrorNote, Note, SelectField } from '../ui'

const DPI = 300
const mmToPx = (mm: number) => Math.round((mm / 25.4) * DPI)

const SIZES = [
  { value: 'in-passport', label: 'India passport, Aadhaar & forms (35 × 45 mm)', w: 35, h: 45 },
  { value: 'us-visa', label: 'Indian visa, OCI, US passport (2 × 2 in, 51 × 51 mm)', w: 51, h: 51 },
  { value: 'pan', label: 'PAN card (25 × 35 mm)', w: 25, h: 35 },
  { value: 'stamp', label: 'Stamp size (20 × 25 mm)', w: 20, h: 25 },
  { value: 'uk-schengen', label: 'UK / Schengen visa (35 × 45 mm)', w: 35, h: 45 },
  { value: 'canada', label: 'Canada passport (50 × 70 mm)', w: 50, h: 70 },
]
const SHEETS = [
  { value: '4x6', label: '4 × 6 inch photo paper', w: 152.4, h: 101.6 },
  { value: 'a4', label: 'A4 sheet', w: 210, h: 297 },
]

/** How many photos fit on a sheet: 3 mm margin, 2 mm cutting gap, whichever paper orientation fits more. */
function sheetLayout(sheetW: number, sheetH: number, photoW: number, photoH: number) {
  const gap = mmToPx(2), margin = mmToPx(3)
  const fit = (sw: number, sh: number) => ({ sw, sh, gap, margin, cols: Math.max(1, Math.floor((sw - 2 * margin + gap) / (photoW + gap))), rows: Math.max(1, Math.floor((sh - 2 * margin + gap) / (photoH + gap))) })
  const a = fit(mmToPx(sheetW), mmToPx(sheetH)), b = fit(mmToPx(sheetH), mmToPx(sheetW))
  return a.cols * a.rows >= b.cols * b.rows ? a : b
}

export default function PassportPhoto() {
  const [img, setImg] = useState<ImageBitmap | HTMLImageElement | null>(null)
  const [size, setSize] = useState('in-passport')
  const [sheet, setSheet] = useState('4x6')
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [bright, setBright] = useState(100)
  const [bg, setBg] = useState('#ffffff')
  const [border, setBorder] = useState(true)
  const [error, setError] = useState('')
  const preview = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  const spec = SIZES.find((s) => s.value === size) ?? SIZES[0]
  const outW = mmToPx(spec.w), outH = mmToPx(spec.h)

  /** Draw the cropped photo at full print resolution. */
  const render = useCallback((canvas: HTMLCanvasElement, guides: boolean) => {
    canvas.width = outW; canvas.height = outH
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg; ctx.fillRect(0, 0, outW, outH)
    if (img) {
      const { w, h } = imageSize(img)
      const cover = Math.max(outW / w, outH / h) * zoom
      const dw = w * cover, dh = h * cover
      ctx.filter = `brightness(${bright}%)`
      ctx.drawImage(img as CanvasImageSource, (outW - dw) / 2 + offset.x * outW, (outH - dh) / 2 + offset.y * outH, dw, dh)
      ctx.filter = 'none'
    }
    if (guides) {
      // Head guide: the face (chin to crown) should fill roughly 50 to 70 percent of the height, centred.
      ctx.strokeStyle = 'rgba(249,115,22,0.9)'; ctx.lineWidth = Math.max(2, outW / 200); ctx.setLineDash([outW / 40, outW / 60])
      ctx.beginPath(); ctx.ellipse(outW / 2, outH * 0.45, outW * 0.26, outH * 0.3, 0, 0, Math.PI * 2); ctx.stroke()
      ctx.setLineDash([])
    }
    if (border && !guides) { ctx.strokeStyle = '#d4d4d8'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, outW - 2, outH - 2) }
  }, [img, outW, outH, zoom, offset, bright, bg, border])

  useEffect(() => { if (preview.current) render(preview.current, true) }, [render])

  const onFiles = async (files: File[]) => {
    setError('')
    try { setImg(await loadImage(files[0])); setZoom(1); setOffset({ x: 0, y: 0 }) } catch { setError('That photo could not be opened. Use a JPG, PNG or WebP (iPhone HEIC photos: export as JPG first).') }
  }

  const single = async () => {
    const c = document.createElement('canvas'); render(c, false)
    downloadBlob(await canvasToBlob(c, 'image/jpeg', 0.95), `passport-photo-${spec.w}x${spec.h}mm.jpg`, 'image/jpeg')
  }

  const sheetDownload = async () => {
    const photo = document.createElement('canvas'); render(photo, false)
    const s = SHEETS.find((x) => x.value === sheet) ?? SHEETS[0]
    const { sw, sh, gap, margin, cols, rows } = sheetLayout(s.w, s.h, outW, outH)
    const c = document.createElement('canvas'); c.width = sw; c.height = sh
    const ctx = c.getContext('2d')!; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, sw, sh)
    for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) ctx.drawImage(photo, margin + col * (outW + gap), margin + r * (outH + gap))
    downloadBlob(await canvasToBlob(c, 'image/jpeg', 0.95), `passport-photos-${cols * rows}-on-${s.value}.jpg`, 'image/jpeg')
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y } }
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    setOffset({ x: drag.current.ox + (e.clientX - drag.current.x) / rect.width, y: drag.current.oy + (e.clientY - drag.current.y) / rect.height })
  }

  const sheetSpec = SHEETS.find((x) => x.value === sheet) ?? SHEETS[0]
  const perSheet = (() => { const l = sheetLayout(sheetSpec.w, sheetSpec.h, outW, outH); return l.cols * l.rows })()

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card title="Your photo">
        <div className="space-y-4">
          <FileDrop accept="image/jpeg,image/png,image/webp" maxBytes={25 * 1024 * 1024} label="Choose a photo" hint="Face the camera, plain light background, even light. The photo stays on your device." onFiles={onFiles} onReject={setError} />
          {error && <ErrorNote>{error}</ErrorNote>}
          <SelectField label="Photo size" value={size} onChange={setSize} options={SIZES.map((s) => ({ value: s.value, label: s.label }))} />
          <label className="block text-sm font-medium">Zoom
            <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-2 w-full accent-orange-600" />
          </label>
          <label className="block text-sm font-medium">Brightness ({bright}%)
            <input type="range" min={70} max={140} value={bright} onChange={(e) => setBright(Number(e.target.value))} className="mt-2 w-full accent-orange-600" />
          </label>
          <div className="flex items-center gap-3 text-sm">
            <label className="flex items-center gap-2">Fill colour <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-8 w-12 rounded border border-zinc-300 dark:border-zinc-700" /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={border} onChange={(e) => setBorder(e.target.checked)} /> Thin cutting border</label>
          </div>
          <Note>Fill colour only fills empty edges when you move or zoom out the photo; it does not replace the background behind you. For a white background, take the photo against a plain white wall.</Note>
        </div>
      </Card>

      <div className="space-y-6">
        <Card title={`Preview (${spec.w} × ${spec.h} mm at 300 DPI)`}>
          <div className="flex flex-col items-center gap-4">
            <canvas ref={preview} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null }} className="max-h-[420px] w-auto max-w-full touch-none cursor-move rounded-lg border border-zinc-200 shadow-sm dark:border-zinc-800" style={{ aspectRatio: `${spec.w} / ${spec.h}` }} aria-label="Drag to position the photo" />
            <p className="text-center text-xs text-zinc-500">Drag the photo to move it. Keep your face inside the orange oval: eyes about halfway up, a little space above your head.</p>
          </div>
        </Card>
        <Card title="Download">
          <div className="space-y-4">
            <SelectField label="Print sheet" value={sheet} onChange={setSheet} options={SHEETS.map((s) => ({ value: s.value, label: s.label }))} hint={`${perSheet} photos fit on one sheet.`} />
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={!img} onClick={single} className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Download className="h-4 w-4" /> One photo (JPG)</button>
              <button type="button" disabled={!img} onClick={sheetDownload} className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-semibold disabled:opacity-50 dark:border-zinc-700"><Download className="h-4 w-4" /> Print sheet of {perSheet} (JPG)</button>
            </div>
            <Note>Print at 100% / &quot;actual size&quot; (not &quot;fit to page&quot;) so each photo comes out at the exact size. For online forms (passport seva, visa sites) use the single photo and check the form&apos;s own size limit in KB.</Note>
          </div>
        </Card>
      </div>
    </div>
  )
}
