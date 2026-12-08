'use client'

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'

import { barcodeSvg, encodeBarcode, type BarcodeFormat } from '@/lib/daily-tools/barcode'
import { canvasToBlob, downloadBlob } from '../download'
import { Card, CopyButton, ErrorNote, Field, inputClass, Note, Segmented } from '../ui'

export default function BarcodeGenerator() {
  const [format, setFormat] = useState<BarcodeFormat>('ean13')
  const [code, setCode] = useState('890123456789')
  const [scale, setScale] = useState(3)
  const [color, setColor] = useState('#000000')

  const res = useMemo(() => encodeBarcode(code, format), [code, format])
  const svg = useMemo(() => (res.ok ? barcodeSvg(res, { moduleWidth: scale, height: scale * 26, color }) : ''), [res, scale, color])

  const downloadPng = async () => {
    if (!res.ok) return
    const img = new Image()
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    img.src = url
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.naturalWidth * 2; c.height = img.naturalHeight * 2
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    downloadBlob(await canvasToBlob(c, 'image/png'), `barcode-${res.digits}.png`, 'image/png')
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card>
        <div className="space-y-4">
          <Segmented label="Barcode type" value={format} onChange={(v) => { setFormat(v); setCode(v === 'ean13' ? '890123456789' : '03600029145') }} options={[{ value: 'ean13', label: 'EAN-13 (India, Europe)' }, { value: 'upca', label: 'UPC-A (USA)' }]} />
          <Field label={format === 'ean13' ? '12 or 13 digits' : '11 or 12 digits'} hint={format === 'ean13' ? 'Indian products start with 890 (GS1 India). Leave off the last digit and it is calculated for you.' : 'Leave off the last digit and it is calculated for you.'}>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d\s-]/g, '').slice(0, 20))} inputMode="numeric" className={`${inputClass} font-mono text-lg tracking-widest`} aria-label="Barcode number" />
          </Field>
          <Field label={`Size: ${scale}×`}>
            <input type="range" min={1} max={6} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-orange-600" />
          </Field>
          <Field label="Bar colour"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20 rounded-lg" /></Field>
        </div>
      </Card>
      <div className="min-w-0 space-y-6">
        {!res.ok && <ErrorNote>{res.error}</ErrorNote>}
        {res.ok && (
          <Card>
            <div className="flex justify-center overflow-x-auto rounded-2xl bg-white p-6" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="mt-4 text-center font-mono text-lg tracking-widest">{res.digits}</p>
            {res.checkDigitAdded && <p className="mt-1 text-center text-sm text-emerald-600 dark:text-emerald-400">Check digit {res.digits.slice(-1)} added.</p>}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => void downloadPng()} className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white"><Download className="h-4 w-4" /> PNG</button>
              <button type="button" onClick={() => downloadBlob(svg, `barcode-${res.digits}.svg`, 'image/svg+xml')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700"><Download className="h-4 w-4" /> SVG (for print)</button>
              <CopyButton text={res.digits} label="Copy number" />
            </div>
          </Card>
        )}
        <Note>The barcode is drawn to the GS1 standard and scans with any retail scanner. To sell in shops and on Amazon or Flipkart you need numbers licensed to your company from GS1 India; made-up numbers may clash with another product. Keep dark bars on a light background and do not print smaller than 80%.</Note>
      </div>
    </div>
  )
}
