'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, Eraser, Undo2 } from 'lucide-react'

import { canvasToBlob, downloadBlob } from '../download'
import { Card, inputClass, Note, Segmented } from '../ui'

type Mode = 'draw' | 'type'
type Point = { x: number; y: number; p: number }

const FONTS = [
  { name: 'Classic script', css: '"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive' },
  { name: 'Brush', css: '"Brush Script MT", "Segoe Script", cursive' },
  { name: 'Handwriting', css: '"Lucida Handwriting", "Segoe Print", "Bradley Hand", cursive' },
  { name: 'Print', css: '"Segoe Print", "Comic Sans MS", "Bradley Hand", cursive' },
]
const INKS = ['#111827', '#1D4ED8', '#0F172A', '#7F1D1D']

const W = 900, H = 300

export default function SignatureMaker() {
  const [mode, setMode] = useState<Mode>('draw')
  const [ink, setInk] = useState(INKS[0])
  const [width, setWidth] = useState(3)
  const [strokes, setStrokes] = useState<Point[][]>([])
  const [name, setName] = useState('')
  const [font, setFont] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef<Point[] | null>(null)

  const paint = (ctx: CanvasRenderingContext2D, scale = 1) => {
    ctx.clearRect(0, 0, W * scale, H * scale)
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    if (mode === 'draw') {
      for (const s of [...strokes, ...(current.current ? [current.current] : [])]) {
        for (let i = 1; i < s.length; i++) {
          const a = s[i - 1], b = s[i]
          ctx.lineWidth = width * scale * (0.6 + 0.8 * ((a.p + b.p) / 2))
          ctx.beginPath(); ctx.moveTo(a.x * scale, a.y * scale); ctx.lineTo(b.x * scale, b.y * scale); ctx.stroke()
        }
        if (s.length === 1) { ctx.beginPath(); ctx.arc(s[0].x * scale, s[0].y * scale, width * scale / 2, 0, Math.PI * 2); ctx.fill() }
      }
    } else if (name.trim()) {
      let size = 120 * scale
      ctx.font = `${size}px ${FONTS[font].css}`
      while (ctx.measureText(name).width > W * scale * 0.9 && size > 20) { size -= 4; ctx.font = `${size}px ${FONTS[font].css}` }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(name, (W * scale) / 2, (H * scale) / 2)
    }
  }

  useEffect(() => { const c = canvas.current; if (c) paint(c.getContext('2d')!) })

  const pos = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, p: e.pressure && e.pointerType === 'pen' ? e.pressure : 0.5 }
  }
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => { if (mode !== 'draw') return; e.currentTarget.setPointerCapture(e.pointerId); current.current = [pos(e)]; paint(canvas.current!.getContext('2d')!) }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => { if (!current.current) return; current.current.push(pos(e)); paint(canvas.current!.getContext('2d')!) }
  const up = () => { if (current.current) { const s = current.current; current.current = null; setStrokes((x) => [...x, s]) } }

  const empty = mode === 'draw' ? strokes.length === 0 : !name.trim()

  /** Export at 2x, trimmed to the ink with a little padding, on a transparent background. */
  const exportPng = async (whiteBg: boolean) => {
    const scale = 2
    const big = document.createElement('canvas'); big.width = W * scale; big.height = H * scale
    const ctx = big.getContext('2d')!; paint(ctx, scale)
    const data = ctx.getImageData(0, 0, big.width, big.height).data
    let minX = big.width, minY = big.height, maxX = -1, maxY = -1
    for (let y = 0; y < big.height; y++) for (let x = 0; x < big.width; x++) if (data[(y * big.width + x) * 4 + 3] > 10) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y }
    if (maxX < 0) return
    const pad = 20
    const out = document.createElement('canvas'); out.width = maxX - minX + pad * 2; out.height = maxY - minY + pad * 2
    const o = out.getContext('2d')!
    if (whiteBg) { o.fillStyle = '#ffffff'; o.fillRect(0, 0, out.width, out.height) }
    o.drawImage(big, minX - pad, minY - pad, out.width, out.height, 0, 0, out.width, out.height)
    downloadBlob(await canvasToBlob(out, whiteBg ? 'image/jpeg' : 'image/png', 0.95), whiteBg ? 'signature.jpg' : 'signature.png', whiteBg ? 'image/jpeg' : 'image/png')
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="space-y-4">
          <Segmented label="How to make it" value={mode} onChange={setMode} options={[{ value: 'draw', label: 'Draw' }, { value: 'type', label: 'Type' }]} />
          {mode === 'type' && (
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <input value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} placeholder="Type your name" aria-label="Your name" className={inputClass} />
              <div className="flex flex-wrap gap-2">{FONTS.map((f, i) => <button key={f.name} type="button" aria-pressed={font === i} onClick={() => setFont(i)} className={`rounded-full border px-3 py-1.5 text-sm ${font === i ? 'border-orange-500 bg-orange-500/10' : 'border-zinc-300 dark:border-zinc-700'}`} style={{ fontFamily: f.css }}>{f.name}</button>)}</div>
            </div>
          )}
          <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-zinc-300 bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#ffffff_0%_50%)] bg-[length:20px_20px] dark:border-zinc-700">
            <canvas ref={canvas} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={`block h-auto w-full touch-none ${mode === 'draw' ? 'cursor-crosshair' : ''}`} aria-label={mode === 'draw' ? 'Sign here with your mouse, finger or stylus' : 'Signature preview'} />
            <div className="pointer-events-none absolute bottom-[22%] left-[8%] right-[8%] border-b border-zinc-300" />
            {mode === 'draw' && strokes.length === 0 && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-zinc-400">Sign here with a mouse, finger or stylus</p>}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2" role="group" aria-label="Ink colour">{INKS.map((c) => <button key={c} type="button" aria-label={`Ink ${c}`} aria-pressed={ink === c} onClick={() => setInk(c)} className={`h-7 w-7 rounded-full border-2 ${ink === c ? 'border-orange-500' : 'border-transparent'}`} style={{ background: c }} />)}</div>
            {mode === 'draw' && <label className="flex items-center gap-2 text-sm">Pen <input type="range" min={1} max={8} step={0.5} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="accent-orange-600" /></label>}
            {mode === 'draw' && <button type="button" onClick={() => setStrokes((s) => s.slice(0, -1))} disabled={!strokes.length} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700"><Undo2 className="h-4 w-4" /> Undo</button>}
            <button type="button" onClick={() => { setStrokes([]); setName('') }} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm dark:border-zinc-700"><Eraser className="h-4 w-4" /> Clear</button>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={empty} onClick={() => exportPng(false)} className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Download className="h-4 w-4" /> Transparent PNG</button>
            <button type="button" disabled={empty} onClick={() => exportPng(true)} className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-semibold disabled:opacity-50 dark:border-zinc-700"><Download className="h-4 w-4" /> JPG on white</button>
          </div>
        </div>
      </Card>
      <Note>The signature is drawn and saved on your device only. The PNG has a transparent background, so you can place it on a PDF or Word document. Typed signatures use fonts already on your device, so they can look different on another computer. An image of a signature is not a digital signature (DSC / Aadhaar eSign) for legal filings.</Note>
    </div>
  )
}
