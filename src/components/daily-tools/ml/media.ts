'use client'

import type { Pixels } from '@/lib/daily-tools/ml/protocol'
import { imageSize } from '../download'

export type Img = ImageBitmap | HTMLImageElement

/** Draw an image into a canvas no larger than maxSide (keeps aspect ratio). */
export function drawScaled(img: Img, maxSide: number): HTMLCanvasElement {
  const { w, h } = imageSize(img)
  const k = Math.min(1, maxSide / Math.max(w, h))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k))
  c.getContext('2d')!.drawImage(img as CanvasImageSource, 0, 0, c.width, c.height)
  return c
}

export function pixelsOf(canvas: HTMLCanvasElement): Pixels {
  const d = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
  return { data: d.data, width: d.width, height: d.height }
}

/** Scale an image down to maxSide and return its pixels (ready to send to the worker). */
export const imagePixels = (img: Img, maxSide: number): Pixels => pixelsOf(drawScaled(img, maxSide))

/** A mask (one byte per pixel) as a canvas whose alpha is the mask, so it can be stretched to any size. */
export function maskCanvas(mask: Uint8Array, width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = width; c.height = height
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(width, height)
  for (let i = 0; i < mask.length; i++) { const o = i * 4; img.data[o] = 255; img.data[o + 1] = 255; img.data[o + 2] = 255; img.data[o + 3] = mask[i] }
  ctx.putImageData(img, 0, 0)
  return c
}

/** The subject cut out at full size: original image with the (stretched) mask as alpha. */
export function cutout(img: Img, mask: HTMLCanvasElement, maxSide = 4096): HTMLCanvasElement {
  const c = drawScaled(img, maxSide)
  const ctx = c.getContext('2d')!
  ctx.globalCompositeOperation = 'destination-in'
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(mask, 0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'source-over'
  return c
}

/** Bounding box of the subject in mask coordinates (alpha above threshold), or null if empty. */
export function maskBounds(mask: Uint8Array, width: number, height: number, threshold = 128) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (mask[y * width + x] > threshold) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

/** Share of pixels that belong to the subject (0-1). */
export function maskCoverage(mask: Uint8Array): number {
  let n = 0
  for (let i = 0; i < mask.length; i++) if (mask[i] > 128) n++
  return n / Math.max(1, mask.length)
}

/* ---------------- audio ---------------- */

/** Decode any audio or video file the browser can play into 16 kHz mono samples (what Whisper expects). */
export async function decodeAudio16k(file: Blob): Promise<Float32Array> {
  const buf = await file.arrayBuffer()
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ac = new AC({ sampleRate: 16000 })
  try {
    const audio = await ac.decodeAudioData(buf)
    if (audio.numberOfChannels === 1) return audio.getChannelData(0).slice()
    const out = new Float32Array(audio.length)
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const d = audio.getChannelData(c)
      for (let i = 0; i < d.length; i++) out[i] += d[i] / audio.numberOfChannels
    }
    return out
  } finally {
    ac.close().catch(() => {})
  }
}

export function formatClock(sec: number, sep = ',', hours = true): string {
  const ms = Math.max(0, Math.round(sec * 1000))
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000
  const p = (n: number, l = 2) => String(n).padStart(l, '0')
  return `${hours || h ? `${p(h)}:` : ''}${p(m)}:${p(s)}${sep}${p(r, 3)}`
}

export function formatDuration(sec: number): string {
  const s = Math.round(sec), m = Math.floor(s / 60)
  return m ? `${m} min ${s % 60} s` : `${s} s`
}
