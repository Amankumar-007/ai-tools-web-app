'use client'

import { useEffect, useRef, useState } from 'react'
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont } from 'pdf-lib'

import { authFetch } from '@/lib/auth-fetch'
import { formatIN, formatINR, integerToWordsIN } from '@/lib/daily-tools/calc/format'
import { parseColor } from '@/lib/daily-tools/color'
import { parsePageRanges } from '@/lib/daily-tools/pdf/tools'
import { baseName, canvasToBlob, formatBytes } from '../download'
import { inputClass, parseNum } from '../ui'
import FormTool from './FormTool'
import type { Output, ToolDef } from './types'

const MAX_IMAGE = 40 * 1024 * 1024
const n = (v: unknown) => parseNum(String(v ?? ''))

async function loadImage(file: File): Promise<ImageBitmap> {
  if (!file.type.startsWith('image/')) throw new Error(`"${file.name}" is not an image.`)
  if (file.size > MAX_IMAGE) throw new Error('Images up to 40 MB.')
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { throw new Error('This image could not be opened. Try a JPG, PNG or WebP.') }
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (w * h > 60_000_000) throw new Error('That size is too large for the browser (over 60 megapixels).')
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  const ctx = c.getContext('2d'); if (!ctx) throw new Error('Your browser could not create an image.')
  ctx.imageSmoothingQuality = 'high'
  return [c, ctx]
}

const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

async function imageResult(c: HTMLCanvasElement, fmt: string, quality: number, name: string, caption?: string): Promise<Output> {
  const blob = await canvasToBlob(c, MIME[fmt], fmt === 'png' ? undefined : quality / 100)
  const url = URL.createObjectURL(blob)
  return { images: [{ url, alt: 'Result', caption: caption ?? `${c.width} × ${c.height} px · ${formatBytes(blob.size)}`, checker: fmt !== 'jpg' }], files: [{ label: `Download ${fmt.toUpperCase()}`, blob, filename: `${name}.${fmt}` }] }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word } else line = test
    }
    out.push(line)
  }
  return out
}

const SIZES: Record<string, [number, number]> = {
  'Instagram post (1080 × 1080)': [1080, 1080], 'Instagram portrait (1080 × 1350)': [1080, 1350], 'Story / Reel / Short (1080 × 1920)': [1080, 1920], 'YouTube thumbnail (1280 × 720)': [1280, 720], 'YouTube banner (2560 × 1440)': [2560, 1440],
  'Facebook post (1200 × 630)': [1200, 630], 'Facebook cover (851 × 315)': [851, 315], 'LinkedIn post (1200 × 627)': [1200, 627], 'LinkedIn banner (1584 × 396)': [1584, 396], 'X post (1600 × 900)': [1600, 900], 'X header (1500 × 500)': [1500, 500],
  'WhatsApp DP (500 × 500)': [500, 500], 'Pinterest pin (1000 × 1500)': [1000, 1500], 'Open Graph / link preview (1200 × 630)': [1200, 630], 'HD (1920 × 1080)': [1920, 1080],
}

// ───────────────────────── PDF helpers

function safeWinAnsi(font: PDFFont, text: string): { text: string; replaced: boolean } {
  let replaced = false, out = ''
  for (const ch of text) { try { font.encodeText(ch); out += ch } catch { out += '?'; replaced = true } }
  return { text: out, replaced }
}

function hexToPdf(hex: string) { const c = parseColor(hex) ?? { r: 0, g: 0, b: 0 }; return rgb(c.r / 255, c.g / 255, c.b / 255) }

async function readPdf(file: unknown): Promise<{ bytes: Uint8Array; name: string }> {
  if (!(file instanceof File)) throw new Error('Choose a PDF file.')
  if (file.size > 100 * 1024 * 1024) throw new Error('PDFs up to 100 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw new Error(`"${file.name}" is not a PDF.`)
  return { bytes, name: baseName(file.name) }
}

async function loadPdfLib(bytes: Uint8Array) {
  try { return await PDFDocument.load(bytes, { ignoreEncryption: false }) } catch (e) {
    if (/encrypt/i.test(String((e as Error).message))) throw new Error('This PDF is password-protected. Open it with the password, save a copy without one, then try again.')
    throw new Error('This PDF could not be read. It may be damaged.')
  }
}

// ───────────────────────── Text to speech player

function SpeechPlayer({ text, rate, pitch, langFilter }: { text: string; rate: number; pitch: number; langFilter: string }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voice, setVoice] = useState('')
  const [state, setState] = useState<'idle' | 'speaking' | 'paused'>('idle')
  const [progress, setProgress] = useState(0)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  useEffect(() => {
    if (!supported) return
    const load = () => setVoices(window.speechSynthesis.getVoices())
    load(); window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', load); window.speechSynthesis.cancel() }
  }, [supported])
  const filtered = voices.filter((v) => (langFilter === 'all' ? true : v.lang.toLowerCase().startsWith(langFilter)))
  useEffect(() => { if (filtered.length && !filtered.some((v) => v.voiceURI === voice)) setVoice((filtered.find((v) => /natural|neural|google|online/i.test(v.name)) ?? filtered[0]).voiceURI) }, [filtered, voice])
  if (!supported) return <p className="text-sm text-red-600">Your browser does not support speech. Try Chrome, Edge or Safari.</p>
  const speak = () => {
    const s = window.speechSynthesis; s.cancel()
    // Long text is spoken in sentence chunks: some browsers stop after ~15 seconds of one utterance.
    const chunks = text.match(/[^.!?।\n]+[.!?।]?\s*|\n+/g)?.map((c) => c.trim()).filter(Boolean) ?? []
    const v = voices.find((x) => x.voiceURI === voice)
    chunks.forEach((c, i) => {
      const u = new SpeechSynthesisUtterance(c)
      if (v) { u.voice = v; u.lang = v.lang }
      u.rate = rate; u.pitch = pitch
      u.onstart = () => setProgress(Math.round((i / chunks.length) * 100))
      if (i === chunks.length - 1) u.onend = () => { setState('idle'); setProgress(100) }
      s.speak(u)
    })
    setState('speaking')
  }
  const btn = 'rounded-full px-5 py-2 text-sm font-semibold transition-colors'
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">Voice <span className="font-normal text-zinc-500">({filtered.length} on this device)</span>
        <select value={voice} onChange={(e) => setVoice(e.target.value)} className={`${inputClass} mt-1.5`}>{filtered.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!text.trim()} onClick={speak} className={`${btn} bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50`}>▶ {state === 'idle' ? 'Read aloud' : 'Restart'}</button>
        {state === 'speaking' && <button type="button" onClick={() => { window.speechSynthesis.pause(); setState('paused') }} className={`${btn} border border-zinc-300 dark:border-zinc-700`}>❚❚ Pause</button>}
        {state === 'paused' && <button type="button" onClick={() => { window.speechSynthesis.resume(); setState('speaking') }} className={`${btn} border border-zinc-300 dark:border-zinc-700`}>▶ Resume</button>}
        {state !== 'idle' && <button type="button" onClick={() => { window.speechSynthesis.cancel(); setState('idle') }} className={`${btn} border border-zinc-300 dark:border-zinc-700`}>■ Stop</button>}
      </div>
      {state !== 'idle' && <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className="h-full bg-orange-500 transition-all" style={{ width: `${progress}%` }} /></div>}
    </div>
  )
}

function PrintHtml({ html }: { html: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const doc = /<html[\s>]/i.test(html) ? html : `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;line-height:1.5;margin:24px;color:#111}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px}</style></head><body>${html}</body></html>`
  return (
    <div className="space-y-3">
      <iframe ref={ref} title="HTML preview" sandbox="allow-same-origin allow-modals" srcDoc={doc} className="h-96 w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-700" />
      <button type="button" onClick={() => { const w = ref.current?.contentWindow; if (w) { w.focus(); w.print() } }} className="rounded-full bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">Save as PDF</button>
      <p className="text-xs text-zinc-500">In the print window choose <b>Save as PDF</b> (or “Microsoft Print to PDF”) as the printer. Turn off “Headers and footers” for a clean page and turn on “Background graphics” to keep colours.</p>
    </div>
  )
}

const STYLES: Record<string, string> = {
  none: '', photo: ', ultra-realistic photograph, natural lighting, sharp focus, 35mm', illustration: ', flat vector illustration, clean shapes, vibrant colours', '3d': ', 3D render, soft studio lighting, high detail',
  anime: ', anime style, cel shading, detailed background', watercolor: ', watercolour painting, soft edges, paper texture', logo: ', minimal flat logo mark on a plain background, simple, iconic, no text', poster: ', bold poster design, strong composition, dramatic lighting', 'indian-art': ', in the style of traditional Indian Madhubani folk art, intricate patterns',
}

export const DEFS: Record<string, ToolDef> = {
  'image-resizer': {
    live: false, action: 'Resize',
    fields: [
      { id: 'file', label: 'Image', kind: 'file', accept: 'image/*', hint: 'JPG, PNG, WebP, GIF (first frame), HEIC on Safari' },
      { id: 'preset', label: 'Size', kind: 'select', options: ['Custom size', 'Scale by percentage', ...Object.keys(SIZES)], default: 'Custom size' },
      { id: 'w', label: 'Width', kind: 'number', suffix: 'px', default: '1200', show: (v) => v.preset === 'Custom size' },
      { id: 'h', label: 'Height (empty = keep proportions)', kind: 'number', suffix: 'px', default: '', show: (v) => v.preset === 'Custom size' },
      { id: 'pct', label: 'Scale', kind: 'range', min: 5, max: 400, step: 5, default: '50', suffix: '%', show: (v) => v.preset === 'Scale by percentage' },
      { id: 'fit', label: 'If the shape is different', kind: 'segmented', options: [{ value: 'cover', label: 'Crop to fill' }, { value: 'contain', label: 'Fit with border' }, { value: 'stretch', label: 'Stretch' }], default: 'cover', show: (v) => v.preset !== 'Scale by percentage' },
      { id: 'bg', label: 'Border colour', kind: 'color', default: '#ffffff', show: (v) => v.fit === 'contain' && v.preset !== 'Scale by percentage' },
      { id: 'fmt', label: 'Save as', kind: 'segmented', options: [{ value: 'jpg', label: 'JPG' }, { value: 'png', label: 'PNG' }, { value: 'webp', label: 'WebP' }], default: 'jpg' },
      { id: 'q', label: 'Quality', kind: 'range', min: 40, max: 100, default: '88', suffix: '%', show: (v) => v.fmt !== 'png' },
    ],
    run: async (v) => {
      if (!(v.file instanceof File)) return { error: 'Choose an image first.' }
      const img = await loadImage(v.file)
      let W: number, H: number
      if (v.preset === 'Scale by percentage') { W = img.width * Number(v.pct) / 100; H = img.height * Number(v.pct) / 100 }
      else if (v.preset === 'Custom size') { W = n(v.w); H = n(v.h); if (!(W > 0)) return { error: 'Enter a width.' }; if (!(H > 0)) H = (W * img.height) / img.width }
      else [W, H] = SIZES[v.preset]
      if (W > 12000 || H > 12000) return { error: 'Maximum 12,000 px on a side.' }
      const [c, ctx] = canvas(W, H)
      if (v.fmt === 'jpg' || v.fit === 'contain') { ctx.fillStyle = v.fit === 'contain' ? v.bg : '#ffffff'; ctx.fillRect(0, 0, c.width, c.height) }
      if (v.preset === 'Scale by percentage' || v.fit === 'stretch') ctx.drawImage(img, 0, 0, c.width, c.height)
      else {
        const s = v.fit === 'cover' ? Math.max(c.width / img.width, c.height / img.height) : Math.min(c.width / img.width, c.height / img.height)
        const dw = img.width * s, dh = img.height * s
        ctx.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh)
      }
      img.close()
      const r = await imageResult(c, v.fmt, Number(v.q), `${baseName(v.file.name)}-${c.width}x${c.height}`)
      r.note = `Original ${formatBytes(v.file.size)} → ${formatBytes(r.files![0].blob.size)}. Your image never leaves this device.`
      return r
    },
  },

  'image-watermark': {
    live: false, action: 'Add watermark',
    fields: [
      { id: 'file', label: 'Image', kind: 'file', accept: 'image/*' },
      { id: 'text', label: 'Watermark text', kind: 'text', default: '© Your Name' },
      { id: 'logo', label: 'Or a logo image (PNG with transparency works best)', kind: 'file', accept: 'image/*' },
      { id: 'pos', label: 'Position', kind: 'select', options: [{ value: 'br', label: 'Bottom right' }, { value: 'bl', label: 'Bottom left' }, { value: 'tr', label: 'Top right' }, { value: 'tl', label: 'Top left' }, { value: 'c', label: 'Centre' }, { value: 'tile', label: 'Tiled across the image (hard to remove)' }], default: 'br' },
      { id: 'size', label: 'Size', kind: 'range', min: 2, max: 30, default: '6', suffix: '% of width' },
      { id: 'op', label: 'Opacity', kind: 'range', min: 10, max: 100, default: '60', suffix: '%' },
      { id: 'color', label: 'Text colour', kind: 'color', default: '#ffffff' },
      { id: 'shadow', label: 'Shadow behind text (readable on any photo)', kind: 'checkbox', default: true },
      { id: 'fmt', label: 'Save as', kind: 'segmented', options: [{ value: 'jpg', label: 'JPG' }, { value: 'png', label: 'PNG' }, { value: 'webp', label: 'WebP' }], default: 'jpg' },
    ],
    run: async (v) => {
      if (!(v.file instanceof File)) return { error: 'Choose an image first.' }
      if (!v.text && !(v.logo instanceof File)) return { error: 'Type watermark text or choose a logo.' }
      const img = await loadImage(v.file)
      const logo = v.logo instanceof File ? await loadImage(v.logo) : null
      const [c, ctx] = canvas(img.width, img.height)
      ctx.drawImage(img, 0, 0); img.close()
      ctx.globalAlpha = Number(v.op) / 100
      const pad = c.width * 0.025
      const unit = (c.width * Number(v.size)) / 100
      let mw: number, mh: number
      const fontPx = Math.max(10, unit * 0.45)
      if (logo) { mw = unit * 2.2; mh = (mw * logo.height) / logo.width } else { ctx.font = `600 ${fontPx}px Arial, sans-serif`; mw = ctx.measureText(v.text).width; mh = fontPx }
      const drawMark = (x: number, y: number) => {
        if (logo) ctx.drawImage(logo, x, y, mw, mh)
        else {
          ctx.font = `600 ${fontPx}px Arial, sans-serif`; ctx.textBaseline = 'top'
          if (v.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = fontPx / 5; ctx.shadowOffsetY = fontPx / 14 }
          ctx.fillStyle = v.color; ctx.fillText(v.text, x, y)
          ctx.shadowColor = 'transparent'
        }
      }
      if (v.pos === 'tile') {
        ctx.save(); ctx.translate(c.width / 2, c.height / 2); ctx.rotate(-Math.PI / 6)
        const diag = Math.hypot(c.width, c.height)
        for (let y = -diag / 2; y < diag / 2; y += mh * 4) for (let x = -diag / 2; x < diag / 2; x += mw * 1.8) drawMark(x, y)
        ctx.restore()
      } else {
        const x = v.pos.includes('l') && v.pos !== 'c' ? pad : v.pos === 'c' ? (c.width - mw) / 2 : c.width - mw - pad
        const y = v.pos.startsWith('t') ? pad : v.pos === 'c' ? (c.height - mh) / 2 : c.height - mh - pad
        drawMark(x, y)
      }
      logo?.close()
      return imageResult(c, v.fmt, 92, `${baseName(v.file.name)}-watermarked`)
    },
  },

  'svg-to-png': {
    live: false, action: 'Convert',
    fields: [
      { id: 'file', label: 'SVG file', kind: 'file', accept: '.svg,image/svg+xml' },
      { id: 'code', label: 'Or paste SVG code', kind: 'textarea', rows: 5, default: '', mono: true },
      { id: 'w', label: 'Output width', kind: 'number', suffix: 'px', default: '1024', hint: 'SVG is vector, so any size stays sharp.' },
      { id: 'fmt', label: 'Format', kind: 'segmented', options: [{ value: 'png', label: 'PNG' }, { value: 'jpg', label: 'JPG' }, { value: 'webp', label: 'WebP' }], default: 'png' },
      { id: 'bg', label: 'Background', kind: 'segmented', options: [{ value: 'transparent', label: 'Transparent' }, { value: '#ffffff', label: 'White' }, { value: '#000000', label: 'Black' }], default: 'transparent' },
    ],
    run: async (v) => {
      const svg = v.file instanceof File ? await v.file.text() : String(v.code || '')
      if (!/<svg[\s>]/i.test(svg)) return { error: 'Choose an .svg file or paste code that starts with <svg.' }
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
      const el = doc.documentElement
      if (el.nodeName.toLowerCase() !== 'svg') return { error: 'The SVG code is not valid XML.' }
      el.querySelectorAll('script, foreignObject').forEach((x) => x.remove())
      const vb = (el.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number)
      let iw = parseFloat(el.getAttribute('width') ?? '') || vb[2] || 300, ih = parseFloat(el.getAttribute('height') ?? '') || vb[3] || 150
      if (!el.getAttribute('viewBox')) el.setAttribute('viewBox', `0 0 ${iw} ${ih}`)
      const W = Math.min(8000, n(v.w) || iw), H = (W * ih) / iw
      el.setAttribute('width', String(W)); el.setAttribute('height', String(H)); iw = W; ih = H
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)], { type: 'image/svg+xml' }))
      try {
        const img = new Image(); img.decoding = 'async'
        await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('The SVG could not be drawn. External images and fonts inside it are not loaded.')); img.src = url })
        const [c, ctx] = canvas(iw, ih)
        const bg = v.fmt === 'jpg' && v.bg === 'transparent' ? '#ffffff' : v.bg
        if (bg !== 'transparent') { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height) }
        ctx.drawImage(img, 0, 0, c.width, c.height)
        return imageResult(c, v.fmt, 92, v.file instanceof File ? baseName(v.file.name) : 'image')
      } finally { URL.revokeObjectURL(url) }
    },
  },

  'placeholder-image-generator': {
    fields: [
      { id: 'w', label: 'Width', kind: 'number', suffix: 'px', default: '1200' },
      { id: 'h', label: 'Height', kind: 'number', suffix: 'px', default: '630' },
      { id: 'bg', label: 'Background', kind: 'color', default: '#E4E4E7' },
      { id: 'fg', label: 'Text colour', kind: 'color', default: '#52525B' },
      { id: 'text', label: 'Text (empty = size)', kind: 'text', default: '' },
      { id: 'style', label: 'Style', kind: 'segmented', options: [{ value: 'flat', label: 'Flat' }, { value: 'gradient', label: 'Gradient' }, { value: 'grid', label: 'Grid' }], default: 'flat' },
      { id: 'fmt', label: 'Format', kind: 'segmented', options: [{ value: 'png', label: 'PNG' }, { value: 'jpg', label: 'JPG' }, { value: 'webp', label: 'WebP' }, { value: 'svg', label: 'SVG' }], default: 'png' },
    ],
    run: async (v) => {
      const W = Math.round(n(v.w)), H = Math.round(n(v.h))
      if (!(W > 0 && H > 0) || W > 6000 || H > 6000) return { error: 'Width and height from 1 to 6,000 px.' }
      const label = v.text || `${W} × ${H}`
      const fs = Math.max(10, Math.min(W / Math.max(4, label.length) * 1.4, H / 4))
      const grad = v.style === 'gradient'
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grad ? `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v.bg}"/><stop offset="1" stop-color="${v.fg}" stop-opacity=".35"/></linearGradient></defs>` : ''}<rect width="100%" height="100%" fill="${grad ? 'url(#g)' : v.bg}"/>${v.style === 'grid' ? `<path d="M0 0L${W} ${H}M${W} 0L0 ${H}" stroke="${v.fg}" stroke-opacity=".25" stroke-width="${Math.max(1, W / 400)}"/>` : ''}<text x="50%" y="50%" fill="${v.fg}" font-family="Arial, sans-serif" font-size="${Math.round(fs)}" font-weight="600" text-anchor="middle" dominant-baseline="middle">${label.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`
      const dataUri = `data:image/svg+xml,${encodeURIComponent(svg)}`
      if (v.fmt === 'svg') {
        const blob = new Blob([svg], { type: 'image/svg+xml' })
        return { images: [{ url: URL.createObjectURL(blob), alt: 'Placeholder', caption: `${W} × ${H} SVG · ${formatBytes(blob.size)}` }], files: [{ label: 'Download SVG', blob, filename: `placeholder-${W}x${H}.svg` }], blocks: [{ label: 'Inline data URI (no file needed)', text: dataUri }] }
      }
      const img = new Image()
      await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Could not draw the image.')); img.src = dataUri })
      const [c, ctx] = canvas(W, H)
      ctx.drawImage(img, 0, 0)
      const r = await imageResult(c, v.fmt, 90, `placeholder-${W}x${H}`)
      r.blocks = [{ label: 'SVG data URI (paste into src="..." during development)', text: dataUri }]
      return r
    },
  },

  'meme-generator': {
    live: false, action: 'Make meme',
    fields: [
      { id: 'file', label: 'Image', kind: 'file', accept: 'image/*' },
      { id: 'top', label: 'Top text', kind: 'text', default: 'When the code works' },
      { id: 'bottom', label: 'Bottom text', kind: 'text', default: 'on the first try' },
      { id: 'size', label: 'Text size', kind: 'range', min: 4, max: 16, default: '9', suffix: '% of width' },
      { id: 'caps', label: 'UPPERCASE', kind: 'checkbox', default: true },
      { id: 'style', label: 'Style', kind: 'segmented', options: [{ value: 'classic', label: 'Classic (white + outline)' }, { value: 'black', label: 'Black text' }, { value: 'caption', label: 'Caption bar on top' }], default: 'classic' },
    ],
    run: async (v) => {
      if (!(v.file instanceof File)) return { error: 'Choose an image for your meme.' }
      const img = await loadImage(v.file)
      const scale = Math.min(1, 1600 / img.width)
      const iw = img.width * scale, ih = img.height * scale
      const fs = (iw * Number(v.size)) / 100
      const cap = v.style === 'caption'
      const tx = (s: string) => (v.caps ? s.toUpperCase() : s)
      const measure = canvas(10, 10)[1]
      measure.font = `${cap ? 600 : 900} ${fs}px Impact, "Arial Black", "Anton", sans-serif`
      const topLines = v.top ? wrapLines(measure, tx(v.top), iw * 0.92) : []
      const bar = cap ? topLines.length * fs * 1.2 + fs * 0.8 : 0
      const [c, ctx] = canvas(iw, ih + bar)
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, bar, iw, ih); img.close()
      ctx.textAlign = 'center'; ctx.font = measure.font; ctx.lineJoin = 'round'
      const draw = (linesArr: string[], yStart: number) => linesArr.forEach((l, i) => {
        const y = yStart + i * fs * 1.1
        if (v.style === 'classic') { ctx.lineWidth = fs / 7; ctx.strokeStyle = '#000'; ctx.strokeText(l, c.width / 2, y); ctx.fillStyle = '#fff' } else ctx.fillStyle = '#000'
        ctx.fillText(l, c.width / 2, y)
      })
      ctx.textBaseline = 'top'
      if (cap) draw(topLines, fs * 0.4)
      else if (topLines.length) draw(topLines, fs * 0.3)
      if (v.bottom) { const bl = wrapLines(ctx, tx(v.bottom), iw * 0.92); draw(bl, c.height - fs * 0.3 - bl.length * fs * 1.1) }
      return imageResult(c, 'jpg', 90, 'meme')
    },
  },

  'testimonial-card-maker': {
    live: false, action: 'Create card',
    fields: [
      { id: 'quote', label: 'Testimonial', kind: 'textarea', rows: 4, default: 'They delivered our website two weeks early and our enquiries doubled in the first month. Super responsive team!' },
      { id: 'name', label: 'Customer name', kind: 'text', default: 'Priya Mehta' },
      { id: 'role', label: 'Role / company / city', kind: 'text', default: 'Founder, Chai Point Cafe, Pune' },
      { id: 'stars', label: 'Rating', kind: 'segmented', options: ['5', '4', '3', 'none'], default: '5' },
      { id: 'photo', label: 'Customer photo (optional)', kind: 'file', accept: 'image/*' },
      { id: 'brand', label: 'Your brand name (optional)', kind: 'text', default: '' },
      { id: 'size', label: 'Size', kind: 'segmented', options: [{ value: '1080x1080', label: 'Square post' }, { value: '1080x1350', label: 'Portrait' }, { value: '1080x1920', label: 'Story' }, { value: '1200x630', label: 'Website / LinkedIn' }], default: '1080x1080' },
      { id: 'theme', label: 'Theme', kind: 'segmented', options: [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'brand', label: 'Brand colour' }], default: 'light' },
      { id: 'color', label: 'Brand colour', kind: 'color', default: '#f97316' },
    ],
    run: async (v) => {
      if (!v.quote) return { error: 'Add the testimonial text.' }
      const [W, H] = String(v.size).split('x').map(Number)
      const [c, ctx] = canvas(W, H)
      const accent = /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : '#f97316'
      const bg = v.theme === 'dark' ? '#0f0f12' : v.theme === 'brand' ? accent : '#ffffff'
      const fg = v.theme === 'light' ? '#18181b' : '#ffffff'
      const sub = v.theme === 'light' ? '#71717a' : 'rgba(255,255,255,0.75)'
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
      if (v.theme !== 'brand') { const g = ctx.createRadialGradient(W, 0, 0, W, 0, W * 0.9); g.addColorStop(0, `${accent}55`); g.addColorStop(1, `${accent}00`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
      const pad = W * 0.09
      ctx.fillStyle = v.theme === 'brand' ? 'rgba(255,255,255,0.35)' : accent
      ctx.font = `900 ${W * 0.22}px Georgia, serif`; ctx.textBaseline = 'top'; ctx.fillText('“', pad - W * 0.01, H * 0.06)
      let fsz = W * (H < W ? 0.042 : 0.052)
      let quoteLines: string[]
      for (;;) { ctx.font = `600 ${fsz}px Arial, sans-serif`; quoteLines = wrapLines(ctx, v.quote, W - pad * 2); if (quoteLines.length * fsz * 1.35 < H * 0.5 || fsz < 18) break; fsz *= 0.92 }
      const blockH = quoteLines.length * fsz * 1.35
      let y = Math.max(H * 0.24, (H - blockH) / 2 - H * 0.05)
      ctx.fillStyle = fg; quoteLines.forEach((l) => { ctx.fillText(l, pad, y); y += fsz * 1.35 })
      y += fsz * 0.6
      if (v.stars !== 'none') { ctx.fillStyle = v.theme === 'brand' ? '#fff' : '#f59e0b'; ctx.font = `${fsz * 1.1}px Arial`; ctx.fillText('★'.repeat(Number(v.stars)) + '☆'.repeat(5 - Number(v.stars)), pad, y); y += fsz * 1.8 }
      const av = fsz * 2.6
      let tx = pad
      if (v.photo instanceof File) {
        const p = await loadImage(v.photo)
        ctx.save(); ctx.beginPath(); ctx.arc(pad + av / 2, y + av / 2, av / 2, 0, Math.PI * 2); ctx.clip()
        const s = Math.max(av / p.width, av / p.height); ctx.drawImage(p, pad + (av - p.width * s) / 2, y + (av - p.height * s) / 2, p.width * s, p.height * s); ctx.restore(); p.close()
        tx = pad + av + fsz * 0.7
      }
      ctx.fillStyle = fg; ctx.font = `700 ${fsz * 0.95}px Arial, sans-serif`; ctx.fillText(v.name || '', tx, y + av * 0.12)
      ctx.fillStyle = sub; ctx.font = `400 ${fsz * 0.75}px Arial, sans-serif`; ctx.fillText(v.role || '', tx, y + av * 0.12 + fsz * 1.2)
      if (v.brand) { ctx.fillStyle = v.theme === 'light' ? accent : '#fff'; ctx.font = `800 ${fsz * 0.85}px Arial, sans-serif`; ctx.textAlign = 'right'; ctx.fillText(v.brand, W - pad, H - pad * 0.9) }
      return imageResult(c, 'png', 92, 'testimonial')
    },
  },

  'pdf-watermark': {
    live: false, action: 'Add watermark',
    fields: [
      { id: 'file', label: 'PDF', kind: 'file', accept: 'application/pdf,.pdf' },
      { id: 'text', label: 'Watermark text', kind: 'text', default: 'CONFIDENTIAL' },
      { id: 'layout', label: 'Layout', kind: 'segmented', options: [{ value: 'diag', label: 'Diagonal, centre' }, { value: 'tile', label: 'Tiled' }, { value: 'footer', label: 'Footer line' }], default: 'diag' },
      { id: 'size', label: 'Text size', kind: 'range', min: 10, max: 120, default: '60', suffix: ' pt' },
      { id: 'op', label: 'Opacity', kind: 'range', min: 5, max: 100, default: '18', suffix: '%' },
      { id: 'color', label: 'Colour', kind: 'color', default: '#dc2626' },
      { id: 'pages', label: 'Pages (empty = all)', kind: 'text', default: '', placeholder: '1-3, 5' },
    ],
    run: async (v) => {
      if (!v.text) return { error: 'Type the watermark text.' }
      const { bytes, name } = await readPdf(v.file)
      const pdf = await loadPdfLib(bytes)
      const font = await pdf.embedFont(StandardFonts.HelveticaBold)
      const { text, replaced } = safeWinAnsi(font, v.text)
      const pages = pdf.getPages()
      let targets = pages.map((_, i) => i + 1)
      if (String(v.pages).trim()) { const r = parsePageRanges(v.pages, pages.length); if (!r.ok) return { error: r.error }; targets = r.pages }
      const size = Number(v.size), opacity = Number(v.op) / 100, color = hexToPdf(v.color)
      for (const p of targets) {
        const page = pages[p - 1]
        const { width, height } = page.getSize()
        const tw = font.widthOfTextAtSize(text, size)
        if (v.layout === 'footer') page.drawText(text, { x: (width - font.widthOfTextAtSize(text, Math.min(size, 12))) / 2, y: 18, size: Math.min(size, 12), font, color, opacity })
        else if (v.layout === 'diag') {
          const ang = Math.atan2(height, width)
          page.drawText(text, { x: width / 2 - (Math.cos(ang) * tw) / 2 + (Math.sin(ang) * size) / 3, y: height / 2 - (Math.sin(ang) * tw) / 2 - (Math.cos(ang) * size) / 3, size, font, color, opacity, rotate: degrees((ang * 180) / Math.PI) })
        } else for (let y = -height; y < height * 1.5; y += size * 4) for (let x = -width; x < width * 1.5; x += tw + size * 2) page.drawText(text, { x, y, size: size * 0.6, font, color, opacity, rotate: degrees(30) })
      }
      const out = await pdf.save()
      const blob = new Blob([out as BlobPart], { type: 'application/pdf' })
      return { stats: [{ label: 'Pages watermarked', value: targets.length }, { label: 'File size', value: formatBytes(blob.size) }], files: [{ label: 'Download PDF', blob, filename: `${name}-watermarked.pdf` }], note: replaced ? 'Some characters are not in the built-in PDF font and became "?". Use English letters, digits and common symbols.' : 'A text watermark can be removed with PDF editing software; for stronger protection also use the Tiled layout.' }
    },
  },

  'compress-pdf': {
    live: false, action: 'Compress PDF',
    fields: [
      { id: 'file', label: 'PDF', kind: 'file', accept: 'application/pdf,.pdf' },
      { id: 'level', label: 'Compression', kind: 'segmented', options: [{ value: 'strong', label: 'Smallest (screen)' }, { value: 'medium', label: 'Balanced (ebook)' }, { value: 'light', label: 'Light (print)' }], default: 'medium' },
      { id: 'gray', label: 'Convert to black and white (smaller still)', kind: 'checkbox', default: false },
    ],
    run: async (v) => {
      const { bytes, name } = await readPdf(v.file)
      const { openPdf, closePdf, renderPage } = await import('@/lib/daily-tools/pdf/pipeline')
      const file = v.file as File
      const opened = await openPdf(file)
      try {
        if (opened.pageCount > 300) return { error: 'This works on PDFs up to 300 pages.' }
        const [scale, quality] = v.level === 'strong' ? [1.1, 0.5] : v.level === 'medium' ? [1.6, 0.65] : [2.2, 0.8]
        const out = await PDFDocument.create()
        for (let p = 1; p <= opened.pageCount; p++) {
          const page = await opened.doc.getPage(p)
          const vp = page.getViewport({ scale: 1 })
          let { blob } = await renderPage(opened, p, { scale, type: 'image/jpeg', quality })
          if (v.gray) {
            const bmp = await createImageBitmap(blob); const [c, ctx] = canvas(bmp.width, bmp.height)
            ctx.filter = 'grayscale(1)'; ctx.drawImage(bmp, 0, 0); bmp.close(); blob = await canvasToBlob(c, 'image/jpeg', quality)
          }
          const jpg = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()))
          out.addPage([vp.width, vp.height]).drawImage(jpg, { x: 0, y: 0, width: vp.width, height: vp.height })
        }
        const result = await out.save()
        const smaller = result.length < bytes.length
        const blob = new Blob([(smaller ? result : bytes) as BlobPart], { type: 'application/pdf' })
        return {
          stats: [{ label: 'Before', value: formatBytes(bytes.length) }, { label: 'After', value: formatBytes(blob.size), tone: smaller ? 'good' : 'warn' }, { label: 'Saved', value: smaller ? `${formatIN((1 - result.length / bytes.length) * 100, 0)}%` : '0%' }],
          files: [{ label: 'Download PDF', blob, filename: `${name}-compressed.pdf` }],
          note: smaller ? 'Pages are re-saved as compressed images, so text can no longer be selected or searched. Best for scanned documents and photo-heavy PDFs you need to email or upload to a form.' : 'This PDF is already well optimised (mostly text), and compressing it would make it bigger. You get the original back.',
        }
      } finally { await closePdf(opened) }
    },
  },

  'txt-to-pdf': {
    live: false, action: 'Create PDF',
    fields: [
      { id: 'text', label: 'Text', kind: 'textarea', rows: 8, default: '' },
      { id: 'file', label: 'Or open a .txt file', kind: 'file', accept: '.txt,.md,.csv,.log,text/plain' },
      { id: 'font', label: 'Font', kind: 'segmented', options: [{ value: 'Helvetica', label: 'Sans' }, { value: 'TimesRoman', label: 'Serif' }, { value: 'Courier', label: 'Monospace' }], default: 'Helvetica' },
      { id: 'size', label: 'Font size', kind: 'segmented', options: ['10', '11', '12', '14'], default: '11' },
      { id: 'page', label: 'Page', kind: 'segmented', options: [{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }], default: 'a4' },
      { id: 'title', label: 'Title at the top (optional)', kind: 'text', default: '' },
      { id: 'nums', label: 'Page numbers', kind: 'checkbox', default: true },
    ],
    run: async (v) => {
      const text = (v.file instanceof File ? await v.file.text() : String(v.text || '')).replace(/\r\n?/g, '\n').replace(/\t/g, '    ')
      if (!text.trim()) return { error: 'Type some text or choose a .txt file.' }
      if (text.length > 3_000_000) return { error: 'Up to 3 million characters.' }
      const pdf = await PDFDocument.create()
      const font = await pdf.embedFont(StandardFonts[v.font as 'Helvetica' | 'TimesRoman' | 'Courier'])
      const bold = await pdf.embedFont(v.font === 'Courier' ? StandardFonts.CourierBold : v.font === 'TimesRoman' ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold)
      const [PW, PH] = v.page === 'a4' ? [595.28, 841.89] : [612, 792]
      const M = 56, size = Number(v.size), lh = size * 1.45, maxW = PW - M * 2
      const { text: safe, replaced } = safeWinAnsi(font, text)
      const out: string[] = []
      for (const para of safe.split('\n')) {
        if (!para) { out.push(''); continue }
        let line = ''
        for (const word of para.split(/(\s+)/)) {
          const test = line + word
          if (font.widthOfTextAtSize(test, size) <= maxW) { line = test; continue }
          if (line.trim()) out.push(line.trimEnd())
          let w = word.trimStart()
          while (font.widthOfTextAtSize(w, size) > maxW) { let k = w.length; while (k > 1 && font.widthOfTextAtSize(w.slice(0, k), size) > maxW) k--; out.push(w.slice(0, k)); w = w.slice(k) }
          line = w
        }
        out.push(line.trimEnd())
      }
      let page = pdf.addPage([PW, PH]); let y = PH - M
      if (v.title) { const t = safeWinAnsi(bold, v.title).text; page.drawText(t, { x: M, y: y - size * 1.6, size: size * 1.6, font: bold }); y -= size * 3.2 }
      for (const l of out) {
        if (y < M + lh) { page = pdf.addPage([PW, PH]); y = PH - M }
        if (l) page.drawText(l, { x: M, y: y - size, size, font, color: rgb(0.1, 0.1, 0.12) })
        y -= lh
      }
      if (v.nums) { const all = pdf.getPages(); all.forEach((p, i) => { const s = `${i + 1} / ${all.length}`; p.drawText(s, { x: (PW - font.widthOfTextAtSize(s, 9)) / 2, y: 28, size: 9, font, color: rgb(0.5, 0.5, 0.5) }) }) }
      const bytes = await pdf.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      return { stats: [{ label: 'Pages', value: pdf.getPageCount() }, { label: 'Lines', value: out.length }, { label: 'Size', value: formatBytes(blob.size) }], files: [{ label: 'Download PDF', blob, filename: `${v.file instanceof File ? baseName(v.file.name) : 'document'}.pdf` }], note: replaced ? 'Some characters (for example Hindi or emoji) are not in the standard PDF fonts and became "?". For those, open the text in Word or Google Docs and use Print → Save as PDF.' : 'Real text PDF: you can select, search and copy the text.' }
    },
  },

  'html-to-pdf': {
    fields: [
      { id: 'html', label: 'HTML', kind: 'textarea', rows: 8, default: '', mono: true, placeholder: '<h1>Invoice</h1><p>Paste any HTML...</p>' },
      { id: 'file', label: 'Or open an .html file', kind: 'file', accept: '.html,.htm,text/html' },
    ],
    example: { html: '<h1 style="color:#f97316">Quotation</h1>\n<p><b>To:</b> Bright Labs Pvt Ltd, Pune</p>\n<table><tr><th>Item</th><th>Qty</th><th>Amount</th></tr><tr><td>Website design</td><td>1</td><td>₹45,000</td></tr><tr><td>Hosting (1 year)</td><td>1</td><td>₹6,000</td></tr></table>\n<p>Valid for 15 days.</p>' },
    run: async (v) => {
      const html = v.file instanceof File ? await v.file.text() : String(v.html || '')
      if (!html.trim()) return { note: 'Paste HTML or open a file to preview it.' }
      return { view: <PrintHtml html={html} />, note: 'Scripts in the HTML do not run (for your safety), and images must be online links or embedded data URLs. The PDF is made by your browser, so it supports Hindi and every other language your computer has fonts for.' }
    },
  },

  'payslip-generator': {
    live: false, action: 'Create payslip PDF',
    fields: [
      { id: 'company', label: 'Company name', kind: 'text', default: 'Bright Labs Pvt Ltd' },
      { id: 'caddr', label: 'Company address', kind: 'text', default: 'Baner Road, Pune 411045' },
      { id: 'month', label: 'Pay month', kind: 'text', default: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) },
      { id: 'emp', label: 'Employee name', kind: 'text', default: 'Rahul Verma' },
      { id: 'eid', label: 'Employee ID', kind: 'text', default: 'BL-0142' },
      { id: 'desig', label: 'Designation', kind: 'text', default: 'Software Engineer' },
      { id: 'pan', label: 'PAN (optional)', kind: 'text', default: '' },
      { id: 'uan', label: 'UAN (optional)', kind: 'text', default: '' },
      { id: 'bank', label: 'Bank account (last 4 digits)', kind: 'text', default: '' },
      { id: 'days', label: 'Paid days / days in month', kind: 'text', default: '30/30' },
      { id: 'earn', label: 'Earnings: "Name amount" per line', kind: 'textarea', rows: 5, default: 'Basic 30000\nHRA 12000\nSpecial Allowance 9500\nConveyance 1600', mono: true },
      { id: 'ded', label: 'Deductions: "Name amount" per line', kind: 'textarea', rows: 4, default: 'Provident Fund 3600\nProfessional Tax 200\nTDS 2100', mono: true },
    ],
    run: async (v) => {
      const parse = (s: string) => lines(s).map((l) => { const m = l.match(/^(.*?)[\s:,-]+(-?[\d,]+(?:\.\d+)?)$/); return m ? { name: m[1].trim(), amt: Number(m[2].replace(/,/g, '')) } : null }).filter((x): x is { name: string; amt: number } => !!x)
      const earn = parse(v.earn), ded = parse(v.ded)
      if (!earn.length) return { error: 'Add at least one earning line, like "Basic 30000".' }
      const gross = earn.reduce((a, b) => a + b.amt, 0), totalDed = ded.reduce((a, b) => a + b.amt, 0), net = gross - totalDed
      const pdf = await PDFDocument.create(); const page = pdf.addPage([595.28, 841.89])
      const f = await pdf.embedFont(StandardFonts.Helvetica), b = await pdf.embedFont(StandardFonts.HelveticaBold)
      const T = (s: string, x: number, y: number, size = 10, font = f, color = rgb(0.1, 0.1, 0.12)) => page.drawText(safeWinAnsi(font, s).text, { x, y, size, font, color })
      const money = (x: number) => `Rs. ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x)}`
      const R = (s: string, xr: number, y: number, size = 10, font = f) => T(s, xr - font.widthOfTextAtSize(safeWinAnsi(font, s).text, size), y, size, font)
      page.drawRectangle({ x: 0, y: 771, width: 595.28, height: 71, color: rgb(0.97, 0.45, 0.09) })
      T(v.company, 40, 808, 18, b, rgb(1, 1, 1)); T(v.caddr, 40, 790, 10, f, rgb(1, 1, 1)); R(`Payslip for ${v.month}`, 555, 808, 12, b)
      let y = 740
      const info: Array<[string, string]> = [['Employee', v.emp], ['Employee ID', v.eid], ['Designation', v.desig], ['PAN', v.pan], ['UAN', v.uan], ['Bank A/c', v.bank ? `XXXX${String(v.bank).slice(-4)}` : ''], ['Paid days', v.days]]
      info.filter(([, x]) => x).forEach(([k, x], i) => { const col = i % 2, row = Math.floor(i / 2); T(k, 40 + col * 270, y - row * 18, 9, f, rgb(0.45, 0.45, 0.5)); T(x, 130 + col * 270, y - row * 18, 10, b) })
      y -= Math.ceil(info.filter(([, x]) => x).length / 2) * 18 + 20
      page.drawRectangle({ x: 40, y: y - 6, width: 515, height: 22, color: rgb(0.95, 0.95, 0.96) })
      T('Earnings', 48, y, 10, b); R('Amount', 290, y, 10, b); T('Deductions', 310, y, 10, b); R('Amount', 548, y, 10, b)
      y -= 22
      for (let i = 0; i < Math.max(earn.length, ded.length); i++) { if (earn[i]) { T(earn[i].name, 48, y); R(money(earn[i].amt), 290, y) } if (ded[i]) { T(ded[i].name, 310, y); R(money(ded[i].amt), 548, y) } y -= 18 }
      page.drawLine({ start: { x: 40, y: y + 8 }, end: { x: 555, y: y + 8 }, thickness: 0.6, color: rgb(0.8, 0.8, 0.82) })
      y -= 8; T('Gross earnings', 48, y, 10, b); R(money(gross), 290, y, 10, b); T('Total deductions', 310, y, 10, b); R(money(totalDed), 548, y, 10, b)
      y -= 40
      page.drawRectangle({ x: 40, y: y - 14, width: 515, height: 40, color: rgb(1, 0.95, 0.9), borderColor: rgb(0.97, 0.45, 0.09), borderWidth: 1 })
      T('Net pay', 52, y, 12, b); R(money(net), 545, y, 14, b)
      T(`Rupees ${integerToWordsIN(Math.round(net))} only`, 52, y - 10, 8, f, rgb(0.4, 0.4, 0.45))
      T('This is a computer-generated payslip and does not need a signature.', 40, 60, 8, f, rgb(0.5, 0.5, 0.55))
      const blob = new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' })
      return { stats: [{ label: 'Gross', value: formatINR(gross) }, { label: 'Deductions', value: formatINR(totalDed) }, { label: 'Net pay', value: formatINR(net), tone: 'good' }], files: [{ label: 'Download payslip', blob, filename: `payslip-${String(v.emp).replace(/\s+/g, '-').toLowerCase()}-${String(v.month).replace(/\s+/g, '-').toLowerCase()}.pdf` }], note: 'For employers and for keeping your own records. Only issue payslips for salary that was actually paid: a false payslip used for a loan or visa is fraud.' }
    },
  },

  'rent-receipt-generator': {
    live: false, action: 'Create receipts PDF',
    fields: [
      { id: 'tenant', label: 'Tenant name', kind: 'text', default: '' },
      { id: 'landlord', label: 'Landlord name', kind: 'text', default: '' },
      { id: 'lpan', label: 'Landlord PAN', kind: 'text', default: '', hint: 'Needed for HRA if your rent is over ₹1,00,000 a year.' },
      { id: 'addr', label: 'Rented property address', kind: 'textarea', rows: 2, default: '' },
      { id: 'rent', label: 'Monthly rent', kind: 'number', prefix: '₹', default: '15000' },
      { id: 'from', label: 'First month', kind: 'text', default: '2026-04', placeholder: 'YYYY-MM', hint: 'For a full financial year: 2026-04 to 2027-03.' },
      { id: 'to', label: 'Last month', kind: 'text', default: '2027-03', placeholder: 'YYYY-MM' },
      { id: 'mode', label: 'Paid by', kind: 'select', options: ['Bank transfer', 'UPI', 'Cheque', 'Cash'], default: 'Bank transfer' },
    ],
    run: async (v) => {
      const rent = n(v.rent)
      if (!v.tenant || !v.landlord || !v.addr) return { error: 'Fill in the tenant, landlord and address.' }
      if (!(rent > 0)) return { error: 'Enter the monthly rent.' }
      const m1 = String(v.from).match(/^(\d{4})-(\d{1,2})$/), m2 = String(v.to).match(/^(\d{4})-(\d{1,2})$/)
      if (!m1 || !m2) return { error: 'Write months as YYYY-MM, for example 2026-04.' }
      const months: Date[] = []
      for (let d = new Date(Number(m1[1]), Number(m1[2]) - 1, 1); d <= new Date(Number(m2[1]), Number(m2[2]) - 1, 1) && months.length < 36; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(d)
      if (!months.length) return { error: 'The last month must be after the first month.' }
      const pdf = await PDFDocument.create()
      const f = await pdf.embedFont(StandardFonts.Helvetica), b = await pdf.embedFont(StandardFonts.HelveticaBold)
      const words = `Rupees ${integerToWordsIN(Math.round(rent))} only`
      months.forEach((m, i) => {
        if (i % 3 === 0) pdf.addPage([595.28, 841.89])
        const page = pdf.getPages()[pdf.getPageCount() - 1]
        const top = 800 - (i % 3) * 262
        const T = (s: string, x: number, y: number, size = 10, font = f) => page.drawText(safeWinAnsi(font, s).text, { x, y, size, font, color: rgb(0.1, 0.1, 0.12) })
        page.drawRectangle({ x: 36, y: top - 240, width: 523, height: 240, borderColor: rgb(0.75, 0.75, 0.78), borderWidth: 1 })
        T('RENT RECEIPT', 52, top - 28, 14, b)
        const end = new Date(m.getFullYear(), m.getMonth() + 1, 0)
        const label = m.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
        T(`Receipt no. ${i + 1}   |   ${label}`, 360, top - 28, 9)
        const para = `Received a sum of Rs. ${new Intl.NumberFormat('en-IN').format(rent)} (${words}) from ${v.tenant} towards the rent of the property at ${String(v.addr).replace(/\s+/g, ' ')} for the period 1 ${label} to ${end.getDate()} ${label}, paid by ${String(v.mode).toLowerCase()}.`
        let y = top - 60, line = ''
        for (const w of safeWinAnsi(f, para).text.split(' ')) { if (f.widthOfTextAtSize(`${line} ${w}`, 10.5) > 490) { T(line, 52, y, 10.5); y -= 16; line = w } else line = line ? `${line} ${w}` : w }
        T(line, 52, y, 10.5)
        T(`Landlord: ${v.landlord}`, 52, top - 190, 10, b); if (v.lpan) T(`PAN: ${String(v.lpan).toUpperCase()}`, 52, top - 206, 10)
        T('Signature of landlord', 400, top - 206, 9)
        page.drawLine({ start: { x: 390, y: top - 192 }, end: { x: 540, y: top - 192 }, thickness: 0.6, color: rgb(0.5, 0.5, 0.5) })
        if (v.mode === 'Cash' && rent > 5000) T('Affix revenue stamp', 280, top - 206, 8)
      })
      const blob = new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' })
      const annual = rent * 12
      return { stats: [{ label: 'Receipts', value: months.length }, { label: 'Total rent', value: formatINR(rent * months.length) }], files: [{ label: 'Download receipts PDF', blob, filename: 'rent-receipts.pdf' }], note: `${annual > 100000 && !v.lpan ? 'Your annual rent is over ₹1,00,000, so your employer will need the landlord’s PAN for HRA. ' : ''}${v.mode === 'Cash' && rent > 5000 ? 'Cash receipts over ₹5,000 need a ₹1 revenue stamp signed across by the landlord. ' : ''}Print, get each receipt signed by the landlord, and submit them to your employer for HRA exemption.` }
    },
  },

  'text-to-speech': {
    fields: [
      { id: 'text', label: 'Text to read aloud', kind: 'textarea', rows: 7, default: 'Namaste! This tool reads any text aloud using the voices built into your device. Paste an article, a story or your notes, choose a voice and press play.' },
      { id: 'lang', label: 'Voices', kind: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }, { value: 'all', label: 'All languages' }], default: 'en' },
      { id: 'rate', label: 'Speed', kind: 'range', min: 0.5, max: 2, step: 0.1, default: '1', suffix: '×' },
      { id: 'pitch', label: 'Pitch', kind: 'range', min: 0.5, max: 1.5, step: 0.1, default: '1' },
    ],
    run: (v) => ({
      view: <SpeechPlayer text={String(v.text || '')} rate={Number(v.rate)} pitch={Number(v.pitch)} langFilter={v.lang} />,
      stats: [{ label: 'Words', value: String(v.text || '').trim() ? String(v.text).trim().split(/\s+/).length : 0 }, { label: 'About', value: `${Math.max(1, Math.round(String(v.text || '').trim().split(/\s+/).length / (150 * Number(v.rate))))} min` }],
      note: 'Uses your device’s own voices, so it is free, unlimited and private, and works offline once loaded. Edge and Chrome on Android have the most natural voices (including Hindi). Browsers do not allow saving this speech as an audio file.',
    }),
  },

  'ai-image-generator': {
    live: false, action: 'Generate image',
    fields: [
      { id: 'prompt', label: 'Describe the image', kind: 'textarea', rows: 4, default: '', placeholder: 'A cosy tea stall in a Mumbai monsoon at dusk, warm lights, people with umbrellas' },
      { id: 'style', label: 'Style', kind: 'select', options: [{ value: 'none', label: 'No preset' }, { value: 'photo', label: 'Photo-realistic' }, { value: 'illustration', label: 'Flat illustration' }, { value: '3d', label: '3D render' }, { value: 'anime', label: 'Anime' }, { value: 'watercolor', label: 'Watercolour' }, { value: 'poster', label: 'Poster' }, { value: 'logo', label: 'Logo mark' }, { value: 'indian-art', label: 'Madhubani folk art' }], default: 'none' },
      { id: 'ratio', label: 'Shape', kind: 'segmented', options: [{ value: '1:1', label: 'Square' }, { value: '16:9', label: 'Wide 16:9' }, { value: '9:16', label: 'Tall 9:16' }, { value: '4:3', label: '4:3' }, { value: '3:4', label: '3:4' }], default: '1:1' },
    ],
    example: { prompt: 'A cosy tea stall in a Mumbai monsoon at dusk, warm yellow lights, people with colourful umbrellas, reflections on the wet street', style: 'photo', ratio: '16:9' },
    run: async (v) => {
      const prompt = String(v.prompt || '').trim()
      if (prompt.length < 3) return { error: 'Describe the image you want.' }
      const res = await authFetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: `${prompt}${STYLES[v.style] ?? ''}`.slice(0, 2000), aspectRatio: v.ratio }) })
      const body = await res.json().catch(() => ({}))
      if (res.status === 401) return { error: 'Please sign in (free) to generate images. Image generation uses your daily AI messages.' }
      if (!res.ok) return { error: body.error || 'Image generation is unavailable right now. Please try again in a minute.' }
      const bin = atob(body.imageBase64)
      const blob = new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], { type: body.mimeType || 'image/png' })
      const ext = (body.mimeType || 'image/png').split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg')
      return { images: [{ url: URL.createObjectURL(blob), alt: prompt, caption: prompt }], files: [{ label: 'Download image', blob, filename: `ai-image.${ext}` }], note: 'Each image uses one of your daily AI messages. Do not use AI images to impersonate real people or brands, and check the image service’s terms before commercial use.' }
    },
  },
}

function lines(s: string) { return String(s ?? '').split('\n').map((l) => l.trim()).filter(Boolean) }

export default function MediaGroup({ slug }: { slug: string }) {
  const def = DEFS[slug]
  return def ? <FormTool key={slug} def={def} /> : null
}

