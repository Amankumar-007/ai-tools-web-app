'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Mic, RotateCcw, Square } from 'lucide-react'

import type { Cue, TranscribeResult } from '@/lib/daily-tools/ml/protocol'
import FileDrop from '../FileDrop'
import { baseName, downloadBlob } from '../download'
import { Card, CopyButton, ErrorNote, Note, Segmented, SelectField } from '../ui'
import ModelStatus from './ModelStatus'
import { useMl } from './useMl'
import { decodeAudio16k, formatClock, formatDuration } from './media'

const ACCEPT = 'audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.oga,.opus,.webm,.flac,.mp4,.mov,.mkv,.3gp'
const MAX_BYTES = 300 * 1024 * 1024
const MAX_MINUTES = 60

const LANGUAGES = [
  ['auto', 'Detect automatically'], ['english', 'English'], ['hindi', 'Hindi'], ['urdu', 'Urdu'], ['bengali', 'Bengali'],
  ['marathi', 'Marathi'], ['gujarati', 'Gujarati'], ['punjabi', 'Punjabi'], ['tamil', 'Tamil'], ['telugu', 'Telugu'],
  ['kannada', 'Kannada'], ['malayalam', 'Malayalam'], ['nepali', 'Nepali'], ['spanish', 'Spanish'], ['french', 'French'],
  ['german', 'German'], ['portuguese', 'Portuguese'], ['arabic', 'Arabic'], ['russian', 'Russian'], ['japanese', 'Japanese'],
  ['korean', 'Korean'], ['chinese', 'Chinese'], ['indonesian', 'Indonesian'], ['italian', 'Italian'], ['turkish', 'Turkish'],
].map(([value, label]) => ({ value, label }))

/** Shared: pick or record audio, decode it, run Whisper, keep the cues. */
function useTranscriber() {
  const ml = useMl('whisper-base')
  const [language, setLanguage] = useState('auto')
  const [translate, setTranslate] = useState(false)
  const [result, setResult] = useState<TranscribeResult | null>(null)
  const [name, setName] = useState('transcript')
  const [file, setFile] = useState<Blob | null>(null)
  const [error, setError] = useState('')
  const [decoding, setDecoding] = useState(false)

  const start = useCallback(async (blob: Blob, fileName: string) => {
    setError(''); setResult(null); setName(baseName(fileName)); setFile(blob)
    let audio: Float32Array
    setDecoding(true)
    try { audio = await decodeAudio16k(blob) } catch {
      setDecoding(false)
      setError('This file could not be read as audio. Try MP3, WAV, M4A, OGG/Opus (WhatsApp voice notes) or an MP4 video.')
      return
    }
    setDecoding(false)
    const minutes = audio.length / 16000 / 60
    if (minutes > MAX_MINUTES) { setError(`This recording is ${Math.round(minutes)} minutes long. The limit on a device is ${MAX_MINUTES} minutes: trim it into parts first.`); return }
    if (audio.length < 16000 * 0.5) { setError('This recording is shorter than half a second.'); return }
    const res = await ml.run<TranscribeResult>({ op: 'transcribe', audio, language, translate }, [audio.buffer])
    if (res) {
      if (!res.chunks.length) setError('No speech was found in this recording.')
      setResult(res)
    }
  }, [ml, language, translate])

  const reset = () => { setResult(null); setFile(null); setError('') }
  const cues: Cue[] = result?.chunks ?? ml.partial ?? []
  return { ml, language, setLanguage, translate, setTranslate, result, cues, name, file, error, setError, decoding, start, reset }
}

function Recorder({ onDone, disabled }: { onDone: (b: Blob) => void; disabled: boolean }) {
  const [rec, setRec] = useState<MediaRecorder | null>(null)
  const [secs, setSecs] = useState(0)
  const [error, setError] = useState('')
  const parts = useRef<Blob[]>([])

  useEffect(() => {
    if (!rec) return
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [rec])

  const startRec = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      const r = new MediaRecorder(stream)
      parts.current = []
      r.ondataavailable = (e) => { if (e.data.size) parts.current.push(e.data) }
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setRec(null); onDone(new Blob(parts.current, { type: r.mimeType || 'audio/webm' })) }
      r.start(1000)
      setSecs(0); setRec(r)
    } catch { setError('Microphone access was blocked. Allow the microphone for this site in your browser settings, or upload a file instead.') }
  }

  return (
    <div className="space-y-3 text-center">
      {rec ? (
        <button type="button" onClick={() => rec.stop()} className="inline-flex items-center gap-2 rounded-full bg-red-500 px-6 py-3 text-sm font-semibold text-white hover:bg-red-600">
          <Square className="h-4 w-4" aria-hidden />Stop and transcribe · {formatClock(secs, '', false).slice(0, 5)}
        </button>
      ) : (
        <button type="button" disabled={disabled} onClick={startRec} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
          <Mic className="h-4 w-4" aria-hidden />Start recording
        </button>
      )}
      {rec && <p className="flex items-center justify-center gap-2 text-sm text-red-600"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />Recording… speak clearly, close to the mic.</p>}
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  )
}

function Settings({ t }: { t: ReturnType<typeof useTranscriber> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField label="Spoken language" value={t.language} onChange={t.setLanguage} options={LANGUAGES} hint="Choosing it is faster and more accurate than auto-detect." />
      <label className="flex items-start gap-2 self-center text-sm font-medium">
        <input type="checkbox" checked={t.translate} onChange={(e) => t.setTranslate(e.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-500" />
        <span>Translate to English<span className="block text-xs font-normal text-zinc-500">Hear Hindi (or any language), get English text.</span></span>
      </label>
    </div>
  )
}

/* ======================= Voice to Text ======================= */

export function VoiceToText() {
  const t = useTranscriber()
  const [source, setSource] = useState<'file' | 'mic'>('file')
  const [stamps, setStamps] = useState(false)
  const busy = t.ml.busy || t.decoding
  const text = useMemo(() => t.cues.map((c) => (stamps ? `[${formatClock(c.start, '', false).slice(0, 5)}] ${c.text}` : c.text)).join(stamps ? '\n' : ' ').replace(/\s+([,.!?])/g, '$1'), [t.cues, stamps])
  const [edited, setEdited] = useState<string | null>(null)
  useEffect(() => setEdited(null), [text])
  const finalText = edited ?? text

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          <Settings t={t} />
          {!t.result && !busy && (
            <>
              <Segmented label="Audio source" value={source} onChange={setSource} options={[{ value: 'file', label: 'Upload a file' }, { value: 'mic', label: 'Record now' }]} />
              {source === 'file'
                ? <FileDrop accept={ACCEPT} maxBytes={MAX_BYTES} label="Drop an audio or video file" hint="Voice notes (WhatsApp .opus), MP3, M4A, WAV, MP4 videos. Up to 60 minutes; it stays on your device." onFiles={(f) => t.start(f[0], f[0].name)} onReject={t.setError} />
                : <Recorder disabled={busy} onDone={(b) => t.start(b, 'recording')} />}
            </>
          )}
          {t.decoding && <Note>Reading the audio…</Note>}
          <ModelStatus model="whisper-base" state={t.ml} workLabel="Transcribing" stoppable slowOnCpu />
          {t.error && <ErrorNote>{t.error}</ErrorNote>}
        </div>
      </Card>
      {(t.cues.length > 0 || t.result) && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-500">{t.result ? `${formatDuration(t.result.duration)} of audio · ${finalText.split(/\s+/).filter(Boolean).length} words` : 'Transcribing… text appears as each part finishes.'}</p>
            {t.result && <button type="button" onClick={t.reset} className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-orange-600"><RotateCcw className="h-4 w-4" aria-hidden />New recording</button>}
          </div>
          <textarea value={finalText} onChange={(e) => setEdited(e.target.value)} readOnly={!t.result} rows={10} aria-label="Transcript"
            className="w-full rounded-2xl border border-zinc-300 bg-white p-4 text-[15px] leading-relaxed outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900" />
          {t.result && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyButton text={finalText} />
              <button type="button" onClick={() => downloadBlob(finalText, `${t.name}.txt`, 'text/plain;charset=utf-8')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"><Download className="h-4 w-4" aria-hidden />Download .txt</button>
              <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={stamps} onChange={(e) => setStamps(e.target.checked)} className="h-4 w-4 accent-orange-500" />Show timestamps</label>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

/* ======================= Subtitle Generator ======================= */

/** Split long segments into subtitle-sized cues (≤ ~84 characters, two lines of 42), timing by text length. */
export function toSubtitleCues(cues: Cue[], maxChars = 84): Cue[] {
  const out: Cue[] = []
  for (const c of cues) {
    const words = c.text.split(/\s+/).filter(Boolean)
    if (c.text.length <= maxChars) { out.push(c); continue }
    const groups: string[][] = [[]]
    for (const w of words) {
      const cur = groups[groups.length - 1]
      if (cur.length && [...cur, w].join(' ').length > maxChars) groups.push([w]); else cur.push(w)
    }
    const total = c.text.length, span = c.end - c.start
    let t = c.start
    for (const g of groups) {
      const text = g.join(' ')
      const end = Math.min(c.end, t + (span * (text.length + 1)) / total)
      out.push({ start: t, end, text }); t = end
    }
  }
  return out
}

/** Break a cue's text into at most two balanced lines of ≤ 42 characters. */
function lines(text: string, max = 42): string {
  if (text.length <= max) return text
  const words = text.split(' ')
  let best = text, bestDiff = Infinity
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ')
    const diff = Math.abs(a.length - b.length)
    if (diff < bestDiff) { bestDiff = diff; best = `${a}\n${b}` }
  }
  return best
}

export function toSrt(cues: Cue[]): string {
  return cues.map((c, i) => `${i + 1}\n${formatClock(c.start)} --> ${formatClock(c.end)}\n${lines(c.text)}\n`).join('\n')
}

export function toVtt(cues: Cue[]): string {
  return `WEBVTT\n\n${cues.map((c) => `${formatClock(c.start, '.')} --> ${formatClock(c.end, '.')}\n${lines(c.text)}\n`).join('\n')}`
}

export function SubtitleGenerator() {
  const t = useTranscriber()
  const busy = t.ml.busy || t.decoding
  const [edits, setEdits] = useState<Record<number, string>>({})
  const base = useMemo(() => toSubtitleCues(t.cues), [t.cues])
  useEffect(() => setEdits({}), [t.result])
  const cues = base.map((c, i) => (edits[i] !== undefined ? { ...c, text: edits[i] } : c))
  const isVideo = Boolean(t.file && t.file.type.startsWith('video/'))
  const mediaUrl = useMemo(() => (t.file ? URL.createObjectURL(t.file) : ''), [t.file])
  const vtt = t.result ? toVtt(cues) : ''
  const trackUrl = useMemo(() => (vtt ? URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' })) : ''), [vtt])
  useEffect(() => () => { if (mediaUrl) URL.revokeObjectURL(mediaUrl) }, [mediaUrl])
  useEffect(() => () => { if (trackUrl) URL.revokeObjectURL(trackUrl) }, [trackUrl])

  const btn = 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold'
  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          <Settings t={t} />
          {!t.result && !busy && <FileDrop accept={ACCEPT} maxBytes={MAX_BYTES} label="Drop a video or audio file" hint="MP4, MOV, WebM, MP3, M4A, WAV. Up to 60 minutes; the file never leaves your device." onFiles={(f) => t.start(f[0], f[0].name)} onReject={t.setError} />}
          {t.decoding && <Note>Reading the audio track…</Note>}
          <ModelStatus model="whisper-base" state={t.ml} workLabel="Writing subtitles" stoppable slowOnCpu />
          {t.error && <ErrorNote>{t.error}</ErrorNote>}
        </div>
      </Card>
      {(cues.length > 0 || t.result) && (
        <Card>
          {t.result && mediaUrl && isVideo && (
            <video key={trackUrl} src={mediaUrl} controls className="mb-4 max-h-[50vh] w-full rounded-2xl bg-black">
              {trackUrl && <track default kind="subtitles" srcLang="en" label="Subtitles" src={trackUrl} />}
            </video>
          )}
          {t.result && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => downloadBlob(toSrt(cues), `${t.name}.srt`, 'application/x-subrip;charset=utf-8')} className={`${btn} bg-orange-500 text-white hover:bg-orange-600`}><Download className="h-4 w-4" aria-hidden />Download .srt</button>
              <button type="button" onClick={() => downloadBlob(vtt, `${t.name}.vtt`, 'text/vtt;charset=utf-8')} className={`${btn} border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800`}>Download .vtt</button>
              <CopyButton text={cues.map((c) => c.text).join(' ')} label="Copy plain text" />
              <button type="button" onClick={t.reset} className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-orange-600"><RotateCcw className="h-4 w-4" aria-hidden />New file</button>
            </div>
          )}
          <p className="mb-2 text-xs text-zinc-500">{t.result ? `${cues.length} subtitles · ${formatDuration(t.result.duration)}. Click any line to fix a word before downloading.` : 'Subtitles appear as each part finishes…'}</p>
          <ol className="max-h-[28rem] space-y-1.5 overflow-y-auto pr-1">
            {cues.map((c, i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-zinc-200 p-2.5 text-sm dark:border-zinc-800">
                <span className="w-24 shrink-0 font-mono text-xs leading-6 text-zinc-500">{formatClock(c.start, '.', false).slice(0, 8)}</span>
                <input value={c.text} disabled={!t.result} onChange={(e) => setEdits((m) => ({ ...m, [i]: e.target.value }))} aria-label={`Subtitle ${i + 1}`}
                  className="w-full bg-transparent outline-none focus:text-orange-700 dark:focus:text-orange-300" />
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  )
}
