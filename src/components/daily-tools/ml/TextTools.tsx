'use client'

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'

import type { SentimentResult, SummarizeResult } from '@/lib/daily-tools/ml/protocol'
import { downloadBlob } from '../download'
import { Card, CopyButton, ErrorNote, Note, Segmented, StackedBar, Stat, inputClass } from '../ui'
import ModelStatus from './ModelStatus'
import { useMl } from './useMl'

const words = (s: string) => s.split(/\s+/).filter(Boolean).length
const runBtn = 'inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50'

/* ======================= Text Summarizer ======================= */

const LENGTHS = {
  short: { min: 20, max: 70, label: 'Short' },
  medium: { min: 50, max: 140, label: 'Medium' },
  long: { min: 90, max: 230, label: 'Detailed' },
} as const
const MAX_WORDS = 6000

export function TextSummarizer() {
  const ml = useMl('distilbart')
  const [text, setText] = useState('')
  const [len, setLen] = useState<keyof typeof LENGTHS>('medium')
  const [bullets, setBullets] = useState(false)
  const [parts, setParts] = useState<string[] | null>(null)
  const [error, setError] = useState('')
  const n = words(text)

  const run = async () => {
    setError('')
    if (n < 60) { setError('Paste at least 60 words: shorter text is already a summary.'); return }
    if (n > MAX_WORDS) { setError(`That is ${n.toLocaleString('en-IN')} words. The limit on a device is ${MAX_WORDS.toLocaleString('en-IN')}: summarise it in parts.`); return }
    setParts(null)
    const res = await ml.run<SummarizeResult>({ op: 'summarize', text, minTokens: LENGTHS[len].min, maxTokens: LENGTHS[len].max })
    if (res) setParts(res.parts.filter(Boolean))
  }

  const summary = useMemo(() => {
    if (!parts) return ''
    const sentences = parts.join(' ').replace(/\s+([.,!?])/g, '$1').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+/g) ?? [parts.join(' ')]
    return bullets ? sentences.map((s) => `• ${s.trim()}`).join('\n') : sentences.map((s) => s.trim()).join(' ')
  }, [parts, bullets])

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          <div>
            <label htmlFor="sum-in" className="mb-1.5 block text-sm font-medium">Text to summarise</label>
            <textarea id="sum-in" value={text} onChange={(e) => setText(e.target.value)} rows={10} placeholder="Paste an article, report, email thread or notes (English)…" className={`${inputClass} leading-relaxed`} />
            <p className="mt-1 text-xs text-zinc-500">{n.toLocaleString('en-IN')} words{n > MAX_WORDS ? ` · limit ${MAX_WORDS.toLocaleString('en-IN')}` : ''}</p>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <Segmented label="Summary length" value={len} onChange={setLen} options={Object.entries(LENGTHS).map(([value, v]) => ({ value: value as keyof typeof LENGTHS, label: v.label }))} />
            <label className="flex items-center gap-2 pb-2 text-sm font-medium"><input type="checkbox" checked={bullets} onChange={(e) => setBullets(e.target.checked)} className="h-4 w-4 accent-orange-500" />Bullet points</label>
            <button type="button" onClick={run} disabled={ml.busy || !text.trim()} className={`${runBtn} ml-auto`}>Summarise</button>
          </div>
          <ModelStatus model="distilbart" state={ml} workLabel="Summarising" stoppable slowOnCpu />
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      </Card>
      {parts && (
        <Card title="Summary">
          <p className="whitespace-pre-line text-[15px] leading-relaxed">{summary || 'The model could not summarise this text. Try a longer, well-formed passage.'}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <CopyButton text={summary} />
            <span className="text-xs text-zinc-500">{n.toLocaleString('en-IN')} → {words(summary)} words ({Math.max(0, Math.round((1 - words(summary) / Math.max(1, n)) * 100))}% shorter)</span>
          </div>
          <div className="mt-4"><Note>The summary is written by a small AI model trained on news articles. It works best on factual English prose and can occasionally get a detail wrong, so check numbers and names before you share it.</Note></div>
        </Card>
      )}
    </div>
  )
}

/* ======================= Sentiment Analyzer ======================= */

type Mood = 'Positive' | 'Negative' | 'Mixed'
const MAX_LINES = 1000
/** The model only knows positive vs negative; low confidence usually means a mixed or neutral review. */
const moodOf = (label: string, score: number): Mood => (score < 0.75 ? 'Mixed' : label === 'POSITIVE' ? 'Positive' : 'Negative')
const MOOD_STYLE: Record<Mood, string> = {
  Positive: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Negative: 'bg-red-500/15 text-red-700 dark:text-red-300',
  Mixed: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
}
const SAMPLE = `Delivery was super fast and the product works perfectly. Totally worth the price!
The battery died after two days. Very disappointed, asking for a refund.
It's okay. Does the job but the build feels a bit cheap.
Customer support solved my issue in 10 minutes, really impressed.
Wrong size sent twice. Never ordering from here again.`

export function SentimentAnalyzer() {
  const ml = useMl('sst2')
  const [text, setText] = useState('')
  const [rows, setRows] = useState<Array<{ text: string; mood: Mood; score: number }> | null>(null)
  const [filter, setFilter] = useState<'all' | Mood>('all')
  const [error, setError] = useState('')
  const lines = useMemo(() => text.split(/\r?\n/).map((l) => l.trim().replace(/^"|"$/g, '')).filter((l) => l.length > 1), [text])

  const run = async () => {
    setError('')
    if (!lines.length) { setError('Paste at least one review or comment, one per line.'); return }
    if (lines.length > MAX_LINES) { setError(`That is ${lines.length} lines. Analyse up to ${MAX_LINES} at a time.`); return }
    setRows(null)
    const res = await ml.run<SentimentResult>({ op: 'sentiment', texts: lines })
    if (res) setRows(res.results.map((r, i) => ({ text: lines[i], mood: moodOf(r.label, r.score), score: r.score })))
  }

  const counts = useMemo(() => {
    const c: Record<Mood, number> = { Positive: 0, Negative: 0, Mixed: 0 }
    rows?.forEach((r) => { c[r.mood]++ })
    return c
  }, [rows])
  const total = rows?.length ?? 0
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0)
  const shown = rows?.filter((r) => filter === 'all' || r.mood === filter) ?? []

  const csv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
    const body = ['text,sentiment,confidence', ...(rows ?? []).map((r) => `${esc(r.text)},${r.mood},${(r.score * 100).toFixed(1)}%`)].join('\n')
    downloadBlob(`﻿${body}`, 'sentiment-results.csv', 'text/csv;charset=utf-8')
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="sent-in" className="text-sm font-medium">Reviews or comments, one per line</label>
              {!text && <button type="button" onClick={() => setText(SAMPLE)} className="text-xs font-medium text-orange-600 hover:underline">Try a sample</button>}
            </div>
            <textarea id="sent-in" value={text} onChange={(e) => setText(e.target.value)} rows={9} placeholder={'Paste customer reviews, survey answers or YouTube comments (English), one per line…'} className={inputClass} />
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
              <span>{lines.length} {lines.length === 1 ? 'line' : 'lines'}{lines.length > MAX_LINES ? ` · limit ${MAX_LINES}` : ''}</span>
              <label className="cursor-pointer font-medium text-orange-600 hover:underline">
                Load a .txt or .csv file
                <input type="file" accept=".txt,.csv,text/plain,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { if (f.size > 2 * 1024 * 1024) setError('Choose a file under 2 MB.'); else setText(await f.text()) } e.target.value = '' }} />
              </label>
            </div>
          </div>
          <div className="flex justify-end"><button type="button" onClick={run} disabled={ml.busy || !lines.length} className={runBtn}>Analyse sentiment</button></div>
          <ModelStatus model="sst2" state={ml} workLabel="Reading the reviews" />
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      </Card>
      {rows && (
        <Card title="Results">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Positive" value={`${pct(counts.Positive)}%`} sub={`${counts.Positive} of ${total}`} tone="good" />
            <Stat label="Negative" value={`${pct(counts.Negative)}%`} sub={`${counts.Negative} of ${total}`} tone="bad" />
            <Stat label="Mixed / neutral" value={`${pct(counts.Mixed)}%`} sub={`${counts.Mixed} of ${total}`} tone="warn" />
          </div>
          <div className="mt-4"><StackedBar parts={[{ label: 'Positive', value: counts.Positive, color: '#10b981' }, { label: 'Mixed', value: counts.Mixed, color: '#f59e0b' }, { label: 'Negative', value: counts.Negative, color: '#ef4444' }]} /></div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <Segmented label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'Positive', label: 'Positive' }, { value: 'Negative', label: 'Negative' }, { value: 'Mixed', label: 'Mixed' }]} />
            <button type="button" onClick={csv} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"><Download className="h-4 w-4" aria-hidden />Download CSV</button>
          </div>
          <ul className="mt-3 max-h-[28rem] space-y-1.5 overflow-y-auto pr-1">
            {shown.map((r, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${MOOD_STYLE[r.mood]}`}>{r.mood}</span>
                <span className="flex-1">{r.text}</span>
                <span className="shrink-0 text-xs tabular-nums text-zinc-500">{Math.round(r.score * 100)}%</span>
              </li>
            ))}
          </ul>
          <div className="mt-4"><Note>English only. The model reads each line as positive or negative; lines where it is less than 75% sure are shown as mixed or neutral. Sarcasm and Hinglish can fool it.</Note></div>
        </Card>
      )}
    </div>
  )
}
