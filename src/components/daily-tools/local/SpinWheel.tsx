'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Shuffle, Trash2 } from 'lucide-react'

import { useLocalStorage } from '../hooks'
import { Card, CopyButton, Note, Segmented } from '../ui'

const PALETTE = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ef4444', '#eab308', '#06b6d4', '#ec4899', '#84cc16', '#6366f1']
const SAMPLE = 'Aarav\nDiya\nKabir\nMeera\nRohan\nSara'
const MAX_ITEMS = 100

/** Fair random integer in [0, n) using the browser's crypto generator (no modulo bias). */
function randomIndex(n: number): number {
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x1_0000_0000 / n) * n
  do crypto.getRandomValues(buf); while (buf[0] >= limit)
  return buf[0] % n
}

export default function SpinWheel() {
  const [saved, setSaved, ready] = useLocalStorage('tomato-wheel-items', SAMPLE)
  const [text, setText] = useState(SAMPLE)
  const [mode, setMode] = useState<'wheel' | 'pick' | 'teams'>('wheel')
  const [removeWinner, setRemoveWinner] = useState(false)
  const [angle, setAngle] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState('')
  const [count, setCount] = useState('2')
  const [result, setResult] = useState<string[][]>([])
  const loaded = useRef(false)

  useEffect(() => { if (ready && !loaded.current) { loaded.current = true; setText(saved) } }, [ready, saved])
  useEffect(() => { if (loaded.current) setSaved(text) }, [text]) // eslint-disable-line react-hooks/exhaustive-deps

  const items = useMemo(() => text.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, MAX_ITEMS), [text])
  const seg = items.length ? 360 / items.length : 360

  const spin = () => {
    if (items.length < 2 || spinning) return
    const idx = randomIndex(items.length)
    // Pointer is at the top (0°). Segment i spans [i*seg, (i+1)*seg) clockwise; land somewhere inside it.
    const inside = seg * (0.15 + (randomIndex(70) / 100))
    const target = 360 - (idx * seg + inside)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setSpinning(true); setWinner('')
    setAngle((a) => a - (a % 360) + (reduced ? 360 : 360 * 6) + target)
    setTimeout(() => {
      setSpinning(false); setWinner(items[idx])
      if (removeWinner) setText(items.filter((_, i) => i !== idx).join('\n'))
    }, reduced ? 300 : 4200)
  }

  const shuffledCopy = () => { const a = [...items]; for (let i = a.length - 1; i > 0; i--) { const j = randomIndex(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }
  const pick = () => { const k = Math.min(Math.max(1, Number(count) || 1), items.length); setResult([shuffledCopy().slice(0, k)]) }
  const teams = () => {
    const k = Math.min(Math.max(2, Number(count) || 2), items.length)
    const groups: string[][] = Array.from({ length: k }, () => [])
    shuffledCopy().forEach((name, i) => groups[i % k].push(name))
    setResult(groups)
  }

  const r = 150
  const slice = (i: number) => {
    const a0 = ((i * seg - 90) * Math.PI) / 180, a1 = (((i + 1) * seg - 90) * Math.PI) / 180
    const large = seg > 180 ? 1 : 0
    return `M${r},${r} L${r + r * Math.cos(a0)},${r + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${r + r * Math.cos(a1)},${r + r * Math.sin(a1)} Z`
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <Card title="Names or options">
        <div className="space-y-3">
          <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 5000))} aria-label="One option per line" className="h-64 w-full resize-y rounded-xl border border-zinc-300 bg-white p-3 text-sm outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900" />
          <p className="text-xs text-zinc-500">{items.length} option{items.length === 1 ? '' : 's'} · one per line · saved on this device{items.length >= MAX_ITEMS ? ` · first ${MAX_ITEMS} used` : ''}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setText(shuffledCopy().join('\n'))} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm dark:border-zinc-700"><Shuffle className="h-4 w-4" /> Shuffle list</button>
            <button type="button" onClick={() => setText('')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm dark:border-zinc-700"><Trash2 className="h-4 w-4" /> Clear</button>
          </div>
        </div>
      </Card>
      <div className="min-w-0 space-y-6">
        <Segmented label="Mode" value={mode} onChange={(v) => { setMode(v); setResult([]) }} options={[{ value: 'wheel', label: 'Spin the wheel' }, { value: 'pick', label: 'Pick names' }, { value: 'teams', label: 'Make teams' }]} />
        {mode === 'wheel' ? (
          <Card>
            <div className="flex flex-col items-center gap-5">
              <div className="relative w-full max-w-[340px]">
                <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1" aria-hidden><div className="h-0 w-0 border-x-[12px] border-t-[22px] border-x-transparent border-t-zinc-900 dark:border-t-white" /></div>
                <svg viewBox="0 0 300 300" className="w-full drop-shadow-md" role="img" aria-label={`Wheel with ${items.length} options`} style={{ transform: `rotate(${angle}deg)`, transition: spinning ? 'transform 4.2s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none' }}>
                  {items.length === 0 && <circle cx={r} cy={r} r={r} fill="#e4e4e7" />}
                  {items.length === 1 && <circle cx={r} cy={r} r={r} fill={PALETTE[0]} />}
                  {items.length > 1 && items.map((it, i) => {
                    const mid = i * seg + seg / 2 - 90
                    return (
                      <g key={i}>
                        <path d={slice(i)} fill={PALETTE[i % PALETTE.length]} stroke="#fff" strokeWidth="1" />
                        <text x={r} y={r} transform={`rotate(${mid} ${r} ${r}) translate(${r * 0.6} 0)`} fill="#fff" fontSize={items.length > 24 ? 7 : items.length > 12 ? 10 : 13} fontWeight="600" textAnchor="middle" dominantBaseline="middle">{it.length > 14 ? `${it.slice(0, 13)}…` : it}</text>
                      </g>
                    )
                  })}
                  <circle cx={r} cy={r} r="16" fill="#fff" stroke="#18181b" strokeWidth="2" />
                </svg>
              </div>
              <button type="button" onClick={spin} disabled={items.length < 2 || spinning} className="rounded-full bg-orange-600 px-8 py-3 text-base font-semibold text-white shadow disabled:opacity-50">{spinning ? 'Spinning…' : 'Spin'}</button>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={removeWinner} onChange={(e) => setRemoveWinner(e.target.checked)} /> Remove the winner after each spin</label>
              <p aria-live="polite" className="min-h-[2.5rem] text-center text-2xl font-semibold">{winner && <>🎉 {winner}</>}</p>
            </div>
          </Card>
        ) : (
          <Card>
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-sm">{mode === 'pick' ? 'How many to pick' : 'Number of teams'}
                <input type="number" min={mode === 'pick' ? 1 : 2} max={items.length || 1} value={count} onChange={(e) => setCount(e.target.value)} className="ml-2 w-20 rounded-lg border border-zinc-300 px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900" />
              </label>
              <button type="button" disabled={items.length < 2} onClick={mode === 'pick' ? pick : teams} className="rounded-full bg-orange-600 px-6 py-2 text-sm font-semibold text-white disabled:opacity-50">{mode === 'pick' ? 'Pick at random' : 'Make teams'}</button>
            </div>
            {result.length > 0 && (
              <div className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {result.map((g, i) => (
                    <div key={i} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
                      {mode === 'teams' && <p className="mb-2 text-sm font-semibold" style={{ color: PALETTE[i % PALETTE.length] }}>Team {i + 1}</p>}
                      <ol className="list-decimal space-y-0.5 pl-5 text-sm">{g.map((name) => <li key={name}>{name}</li>)}</ol>
                    </div>
                  ))}
                </div>
                <CopyButton text={result.map((g, i) => (mode === 'teams' ? `Team ${i + 1}: ` : '') + g.join(', ')).join('\n')} label="Copy result" />
              </div>
            )}
          </Card>
        )}
        <Note>Every pick uses your browser&apos;s cryptographic random number generator, so each option has exactly the same chance. Nothing is sent to a server; your list stays on this device.</Note>
      </div>
    </div>
  )
}
