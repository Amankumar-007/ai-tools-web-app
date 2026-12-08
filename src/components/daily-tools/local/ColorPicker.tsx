'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Pipette } from 'lucide-react'

import { contrastRatio, extractPalette, harmonies, parseColor, rgbToCmyk, rgbToHsl, tintsAndShades, toHex, wcagLevel, type RGB } from '@/lib/daily-tools/color'
import FileDrop from '../FileDrop'
import { loadImage, imageSize } from '../download'
import { Card, CopyButton, ErrorNote, inputClass, Note } from '../ui'

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> }

function Swatch({ hex, onPick, label }: { hex: string; onPick: (hex: string) => void; label?: string }) {
  return (
    <button type="button" onClick={() => onPick(hex)} title={`Use ${hex}`} className="group flex flex-col items-center gap-1">
      <span className="h-10 w-10 rounded-xl border border-zinc-200 shadow-sm transition-transform group-hover:scale-105 dark:border-zinc-700" style={{ background: hex }} />
      <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">{label ?? hex}</span>
    </button>
  )
}

export default function ColorPicker() {
  const [text, setText] = useState('#F97316')
  const [rgb, setRgb] = useState<RGB>({ r: 249, g: 115, b: 22 })
  const [palette, setPalette] = useState<string[]>([])
  const [error, setError] = useState('')
  const [hasDropper, setHasDropper] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [imageReady, setImageReady] = useState(false)

  useEffect(() => { setHasDropper(typeof window !== 'undefined' && 'EyeDropper' in window) }, [])

  const use = (value: string) => {
    const c = parseColor(value)
    setText(value)
    if (c) { setRgb(c); setError('') } else setError('Type a colour like #1E90FF, rgb(30, 144, 255) or hsl(210, 100%, 56%).')
  }
  const pick = (hex: string) => { setText(hex); const c = parseColor(hex); if (c) { setRgb(c); setError('') } }

  const hex = toHex(rgb)
  const hsl = rgbToHsl(rgb)
  const cmyk = rgbToCmyk(rgb)
  const formats = [
    { label: 'HEX', value: hex },
    { label: 'RGB', value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
    { label: 'HSL', value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
    { label: 'CMYK', value: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)` },
    { label: 'CSS variable', value: `--brand: ${hex};` },
    { label: 'Tailwind', value: `bg-[${hex}]` },
  ]
  const onWhite = contrastRatio(rgb, { r: 255, g: 255, b: 255 })
  const onBlack = contrastRatio(rgb, { r: 0, g: 0, b: 0 })
  const ts = useMemo(() => tintsAndShades(rgb), [rgb])
  const harm = useMemo(() => harmonies(rgb), [rgb])

  const openDropper = async () => {
    try {
      const Ctor = (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper
      const res = await new Ctor().open()
      pick(res.sRGBHex.startsWith('#') ? res.sRGBHex.toUpperCase() : toHex(parseColor(res.sRGBHex) ?? rgb))
    } catch { /* the person pressed Escape */ }
  }

  const onImage = async (files: File[]) => {
    setError('')
    try {
      const img = await loadImage(files[0])
      const { w, h } = imageSize(img)
      const scale = Math.min(1, 900 / Math.max(w, h))
      const c = canvas.current!
      c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale))
      const ctx = c.getContext('2d', { willReadFrequently: true })!
      ctx.drawImage(img as CanvasImageSource, 0, 0, c.width, c.height)
      setPalette(extractPalette(ctx.getImageData(0, 0, c.width, c.height).data, 8))
      setImageReady(true)
    } catch {
      setError('That image could not be opened. Try a JPG, PNG or WebP.')
    }
  }

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvas.current!; const rect = c.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width)
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height)
    const [r, g, b] = c.getContext('2d')!.getImageData(x, y, 1, 1).data
    pick(toHex({ r, g, b }))
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card title="Pick a colour">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <input type="color" aria-label="Colour wheel" value={hex.toLowerCase()} onChange={(e) => pick(e.target.value.toUpperCase())} className="h-14 w-20 cursor-pointer rounded-xl border border-zinc-300 bg-transparent p-1 dark:border-zinc-700" />
            <input value={text} onChange={(e) => use(e.target.value)} aria-label="Colour code" className={`${inputClass} font-mono`} spellCheck={false} />
          </div>
          {hasDropper && (
            <button type="button" onClick={openDropper} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
              <Pipette className="h-4 w-4" /> Pick from anywhere on screen
            </button>
          )}
          {error && <ErrorNote>{error}</ErrorNote>}
          <FileDrop accept="image/*" maxBytes={25 * 1024 * 1024} label="Or pick colours from an image" hint="Click any point of the picture to read its colour. The image stays on your device." onFiles={onImage} onReject={setError} />
          <canvas ref={canvas} onClick={onCanvasClick} className={`w-full cursor-crosshair rounded-xl border border-zinc-200 dark:border-zinc-800 ${imageReady ? '' : 'hidden'}`} aria-label="Click to pick a colour from the image" />
          {palette.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">Main colours in the image</p>
              <div className="flex flex-wrap gap-3">{palette.map((p) => <Swatch key={p} hex={p} onPick={pick} />)}</div>
            </div>
          )}
        </div>
      </Card>

      <div className="space-y-6">
        <Card>
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="h-32 w-full rounded-2xl border border-zinc-200 shadow-inner dark:border-zinc-800 sm:w-40" style={{ background: hex }} aria-label={`Selected colour ${hex}`} />
            <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
              {formats.map((f) => (
                <div key={f.label} className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
                  <div className="min-w-0"><p className="text-[11px] uppercase tracking-wide text-zinc-500">{f.label}</p><p className="truncate font-mono text-sm">{f.value}</p></div>
                  <CopyButton text={f.value} label="" className="!px-2" />
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Text contrast (WCAG)">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[{ bg: '#FFFFFF', ratio: onWhite, name: 'on white' }, { bg: '#000000', ratio: onBlack, name: 'on black' }].map((c) => {
              const lvl = wcagLevel(c.ratio)
              return (
                <div key={c.name} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800" style={{ background: c.bg }}>
                  <p className="text-lg font-semibold" style={{ color: hex }}>Sample text {c.name}</p>
                  <p className="mt-1 text-xs" style={{ color: c.bg === '#FFFFFF' ? '#3f3f46' : '#d4d4d8' }}>Contrast {c.ratio.toFixed(2)}:1 · normal text {lvl.normal} · large text {lvl.large}</p>
                </div>
              )
            })}
          </div>
          <Note>Body text needs at least 4.5:1 (AA); large or bold headings need 3:1.</Note>
        </Card>

        <Card title="Tints and shades">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">{ts.tints.map((t) => <Swatch key={t} hex={t} onPick={pick} />)}</div>
            <div className="flex flex-wrap gap-2">{ts.shades.map((t) => <Swatch key={t} hex={t} onPick={pick} />)}</div>
          </div>
        </Card>

        <Card title="Colour harmonies">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {harm.map((h) => (
              <div key={h.name}><p className="mb-2 text-sm font-medium">{h.name}</p><div className="flex gap-2">{h.colors.map((c, i) => <Swatch key={`${c}-${i}`} hex={c} onPick={pick} />)}</div></div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
