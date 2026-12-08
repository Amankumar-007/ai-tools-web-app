'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'

import { useLocalStorage } from '../hooks'
import { Card, Note, Segmented, ShareBar, Stat } from '../ui'

/** Original practice passages (written for this tool), from easy to harder punctuation. */
const PASSAGES = [
  'The morning train was late again, so Meera opened her notebook and planned the week. She wrote three goals, crossed out one, and circled the most important. By the time the train arrived, she knew exactly what to do first.',
  'Good habits grow from small steps. Read ten pages a day, walk for twenty minutes, and drink water before tea. None of these feels big on its own, but after a month the change is easy to see.',
  'A clear email has one purpose. Say what you need in the first line, give the details in short paragraphs, and end with the next step. People reply faster when they do not have to search for the question.',
  'Rohan saved a little money every month in a recurring deposit. When it matured, he used part of it for a new laptop and kept the rest for emergencies. Planning early meant he never had to borrow.',
  'Typing well is about rhythm, not speed. Keep your fingers on the home row, look at the screen instead of the keys, and fix mistakes calmly. Accuracy first; speed follows on its own.',
  'The small shop near the station sells tea, biscuits and newspapers. Its owner remembers every regular customer, asks about their families, and always has change ready. That kindness is why people keep coming back.',
  'Before you submit a form online, check your name, date of birth and phone number twice. A single wrong digit can delay an application by weeks, while a minute of checking costs almost nothing.',
  'Learning a new skill feels slow at first. You make mistakes, you forget steps, and you wonder if you are improving. Then one day the hard part becomes easy, and you realise all that practice was working.',
]

const DURATIONS = [{ value: '30', label: '30 s' }, { value: '60', label: '1 min' }, { value: '120', label: '2 min' }, { value: '300', label: '5 min' }]

function buildText(seed: number, minChars: number): string {
  let text = ''
  let i = seed
  while (text.length < minChars) { text += (text ? ' ' : '') + PASSAGES[i % PASSAGES.length]; i++ }
  return text
}

export default function TypingTest() {
  const [duration, setDuration] = useState('60')
  const [seed, setSeed] = useState(0)
  const [typed, setTyped] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const [finished, setFinished] = useState(false)
  const [best, setBest] = useLocalStorage<number>('tomato-typing-best', 0)
  const input = useRef<HTMLTextAreaElement>(null)

  const seconds = Number(duration)
  const target = useMemo(() => buildText(seed, seconds * 14), [seed, seconds])

  useEffect(() => { setSeed(Math.floor(Math.random() * PASSAGES.length)) }, [])
  useEffect(() => {
    if (!startedAt || finished) return
    const t = setInterval(() => {
      const n = Date.now(); setNow(n)
      if (n - startedAt >= seconds * 1000) setFinished(true)
    }, 200)
    return () => clearInterval(t)
  }, [startedAt, finished, seconds])

  const elapsed = startedAt ? Math.min(seconds, ((finished ? startedAt + seconds * 1000 : now) - startedAt) / 1000) : 0
  const stats = useMemo(() => {
    let correct = 0
    for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) correct++
    const errors = typed.length - correct
    const minutes = Math.max(elapsed, 1) / 60
    // Standard definition: a "word" is 5 characters. Net WPM takes off one word per uncorrected error.
    const gross = typed.length / 5 / minutes
    const net = Math.max(0, gross - errors / minutes)
    const accuracy = typed.length ? (correct / typed.length) * 100 : 100
    return { correct, errors, gross, net, accuracy }
  }, [typed, target, elapsed])

  useEffect(() => { if (finished && Math.round(stats.net) > best) setBest(Math.round(stats.net)) }, [finished]) // eslint-disable-line react-hooks/exhaustive-deps

  const reset = (newSeed = true) => {
    setTyped(''); setStartedAt(null); setFinished(false); setNow(0)
    if (newSeed) setSeed((s) => s + 1)
    setTimeout(() => input.current?.focus(), 0)
  }

  const onType = (value: string) => {
    if (finished) return
    if (!startedAt && value.length > 0) { setStartedAt(Date.now()); setNow(Date.now()) }
    setTyped(value.slice(0, target.length))
    if (value.length >= target.length) setFinished(true)
  }

  const shown = target.slice(0, Math.max(typed.length + 220, 300))
  const summary = () => `My typing speed: ${Math.round(stats.net)} WPM with ${stats.accuracy.toFixed(1)}% accuracy (${duration}-second test on TomatoAi Typing Test).`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Test length" value={duration} onChange={(v) => { setDuration(v); reset(false) }} options={DURATIONS} />
        <button type="button" onClick={() => reset()} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700"><RotateCcw className="h-4 w-4" /> New text</button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Time left" value={`${Math.ceil(seconds - elapsed)} s`} />
        <Stat label="Speed" value={`${Math.round(stats.net)} WPM`} sub={`Gross ${Math.round(stats.gross)} WPM`} />
        <Stat label="Accuracy" value={`${stats.accuracy.toFixed(1)}%`} tone={stats.accuracy >= 95 ? 'good' : stats.accuracy >= 85 ? 'warn' : 'bad'} />
        <Stat label="Your best" value={best ? `${best} WPM` : '-'} sub="Saved on this device" />
      </div>
      <Card>
        <div className="relative cursor-text" onClick={() => input.current?.focus()}>
          <p className="select-none font-mono text-lg leading-relaxed tracking-wide" aria-hidden>
            {Array.from(shown).map((ch, i) => {
              const state = i < typed.length ? (typed[i] === ch ? 'ok' : 'bad') : i === typed.length ? 'cur' : 'todo'
              return <span key={i} className={state === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : state === 'bad' ? 'rounded bg-red-500/20 text-red-600 dark:text-red-400' : state === 'cur' ? 'border-b-2 border-orange-500 text-zinc-900 dark:text-white' : 'text-zinc-400 dark:text-zinc-500'}>{ch}</span>
            })}
          </p>
          <textarea
            ref={input}
            value={typed}
            onChange={(e) => onType(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            disabled={finished}
            autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
            aria-label="Type the text shown above"
            className="mt-4 h-24 w-full resize-none rounded-xl border border-zinc-300 bg-white p-3 font-mono text-base outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-zinc-700 dark:bg-zinc-900"
            placeholder={startedAt ? '' : 'Start typing here: the timer starts with your first key.'}
          />
        </div>
      </Card>
      {finished && (
        <Card title="Result">
          <p className="text-2xl font-semibold">{Math.round(stats.net)} words per minute, {stats.accuracy.toFixed(1)}% accuracy</p>
          <p className="mt-1 text-sm text-zinc-500">{typed.length} characters typed, {stats.errors} mistakes left uncorrected.</p>
          <div className="mt-4 flex flex-wrap gap-3"><ShareBar getSummary={summary} /><button type="button" onClick={() => reset()} className="rounded-full bg-orange-600 px-5 py-2 text-sm font-semibold text-white">Try again</button></div>
        </Card>
      )}
      <Note>WPM counts every 5 typed characters as one word (the standard used by typing tests and government skill tests) and subtracts uncorrected mistakes. Backspace is allowed. Pasting is disabled. Hindi typing tests (for SSC and court exams) use different rules and keyboards.</Note>
    </div>
  )
}
