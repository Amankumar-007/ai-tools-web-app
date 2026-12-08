'use client'

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'

import { base64Decode, base64Encode, looksLikeText, urlDecode, urlEncode } from '@/lib/daily-tools/devtext'
import FileDrop from '../FileDrop'
import { downloadBlob, formatBytes } from '../download'
import { Card, CopyButton, ErrorNote, Note, Segmented } from '../ui'

type Kind = 'b64' | 'url' | 'file'
type Dir = 'encode' | 'decode'

export default function EncoderDecoder() {
  const [kind, setKind] = useState<Kind>('b64')
  const [dir, setDir] = useState<Dir>('encode')
  const [text, setText] = useState('Namaste, TomatoAi! ₹500 मिलेगा?')
  const [urlSafe, setUrlSafe] = useState(false)
  const [file, setFile] = useState<{ name: string; type: string; size: number; dataUrl: string } | null>(null)
  const [error, setError] = useState('')

  const out = useMemo(() => {
    if (kind === 'b64') {
      if (dir === 'encode') return { ok: true as const, text: base64Encode(text, urlSafe) }
      const r = base64Decode(text)
      if (!r.ok) return r
      return looksLikeText(r.bytes) ? { ok: true as const, text: r.text } : { ok: true as const, text: '', binary: r.bytes }
    }
    if (kind === 'url') return dir === 'encode' ? { ok: true as const, text: urlEncode(text) } : urlDecode(text)
    return { ok: true as const, text: '' }
  }, [kind, dir, text, urlSafe])

  const onFile = (files: File[]) => {
    setError('')
    const f = files[0]
    const reader = new FileReader()
    reader.onload = () => setFile({ name: f.name, type: f.type || 'application/octet-stream', size: f.size, dataUrl: String(reader.result) })
    reader.onerror = () => setError('That file could not be read.')
    reader.readAsDataURL(f)
  }

  const binary = 'binary' in out ? (out.binary as Uint8Array) : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <Segmented label="What to convert" value={kind} onChange={setKind} options={[{ value: 'b64', label: 'Base64' }, { value: 'url', label: 'URL encode' }, { value: 'file', label: 'File to Base64' }]} />
        {kind !== 'file' && <Segmented label="Direction" value={dir} onChange={setDir} options={[{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }]} />}
      </div>

      {kind === 'file' ? (
        <Card title="File to Base64 (data URL)">
          <div className="space-y-4">
            <FileDrop accept="*/*,.*" maxBytes={5 * 1024 * 1024} label="Choose a file (up to 5 MB)" hint="Images become a data URL you can paste into HTML or CSS. Nothing is uploaded." onFiles={onFile} onReject={setError} />
            {error && <ErrorNote>{error}</ErrorNote>}
            {file && (
              <>
                <p className="text-sm text-zinc-500">{file.name} · {formatBytes(file.size)} → {formatBytes(file.dataUrl.length)} of text (Base64 is about a third larger)</p>
                {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL preview; next/image cannot optimise it */}
                {file.type.startsWith('image/') && <img src={file.dataUrl} alt="Preview of the chosen file" className="max-h-40 rounded-lg border border-zinc-200 dark:border-zinc-800" />}
                <textarea readOnly value={file.dataUrl} aria-label="Data URL" className="h-40 w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950" />
                <div className="flex flex-wrap gap-2">
                  <CopyButton text={file.dataUrl} label="Copy data URL" />
                  <CopyButton text={file.dataUrl.replace(/^data:[^,]*,/, '')} label="Copy Base64 only" />
                </div>
              </>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title={dir === 'encode' ? 'Text' : kind === 'b64' ? 'Base64' : 'Encoded text'}>
            <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 1_000_000))} spellCheck={false} aria-label="Input" className="h-56 w-full resize-y rounded-xl border border-zinc-300 bg-white p-3 font-mono text-sm outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900" />
            {kind === 'b64' && dir === 'encode' && <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} /> URL-safe (- and _ instead of + and /, no padding)</label>}
          </Card>
          <Card title="Result">
            {!out.ok ? <ErrorNote>{out.error}</ErrorNote> : binary ? (
              <div className="space-y-3">
                <p className="text-sm">This Base64 holds a binary file ({formatBytes(binary.length)}), not text.</p>
                <button type="button" onClick={() => downloadBlob(binary, 'decoded.bin')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium dark:border-zinc-700"><Download className="h-4 w-4" /> Download the file</button>
              </div>
            ) : (
              <div className="space-y-3">
                <textarea readOnly value={out.text} aria-label="Result" className="h-56 w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950" />
                <div className="flex flex-wrap gap-2">
                  <CopyButton text={out.text} />
                  <button type="button" onClick={() => { setText(out.text); setDir(dir === 'encode' ? 'decode' : 'encode') }} className="rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium dark:border-zinc-700">Swap ⇄</button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
      <Note>Base64 is an encoding, not encryption: anyone can decode it. Text is handled as UTF-8, so Hindi, emoji and the ₹ sign survive the round trip. URL encoding uses encodeURIComponent, which is right for one query value; spaces become %20 (and + is read as a space when decoding).</Note>
    </div>
  )
}
