'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Flag, Maximize } from 'lucide-react'

import { Card, Note, Segmented } from '../ui'

type Mode = 'timer' | 'stopwatch' | 'pomodoro'

function fmt(ms: number, withMs = false): string {
  const neg = ms < 0; ms = Math.abs(ms)
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000), s = Math.floor((ms % 60_000) / 1000)
  const cs = Math.floor((ms % 1000) / 10)
  const core = `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`
  return `${neg ? '-' : ''}${core}${withMs ? `.${String(cs).padStart(2, '0')}` : ''}`
}

/** A short beep with the Web Audio API: no sound file to download. */
function beep(times = 3) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination)
      const t = ctx.currentTime + i * 0.35
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
      o.start(t); o.stop(t + 0.3)
    }
    setTimeout(() => void ctx.close(), times * 400 + 200)
  } catch { /* audio blocked */ }
}

/**
 * Uses wall-clock time, so the display stays right even when the tab sleeps in the background. Redraws come from an
 * interval, not requestAnimationFrame: browsers pause animation frames in hidden tabs, which would stop the
 * "time is up" check (and the alarm) until the person came back to the tab.
 */
function useClock() {
  const [running, setRunning] = useState(false)
  const [base, setBase] = useState(0)
  const [since, setSince] = useState(0)
  const [, tick] = useState(0)
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => tick((t) => t + 1), 50)
    return () => clearInterval(id)
  }, [running])
  const poke = useCallback(() => tick((t) => t + 1), [])
  const elapsed = base + (running ? Date.now() - since : 0)
  const start = useCallback(() => { setSince(Date.now()); setRunning(true) }, [])
  const pause = useCallback(() => { setBase((b) => b + Date.now() - since); setRunning(false) }, [since])
  const reset = useCallback(() => { setBase(0); setRunning(false) }, [])
  return { running, elapsed, start, pause, reset, poke }
}

const btn = 'inline-flex items-center gap-2 rounded-full px-6 py-3 text-base font-semibold'

export default function OnlineTimer() {
  const [mode, setMode] = useState<Mode>('timer')
  const clock = useClock()
  const [h, setH] = useState('0'), [m, setM] = useState('5'), [s, setS] = useState('0')
  const [laps, setLaps] = useState<number[]>([])
  const [work, setWork] = useState('25'), [brk, setBrk] = useState('5'), [phase, setPhase] = useState<'work' | 'break'>('work'), [rounds, setRounds] = useState(0)
  const done = useRef(false)
  const face = useRef<HTMLDivElement>(null)

  const timerTotal = ((Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(s) || 0)) * 1000
  const pomoTotal = (Number(phase === 'work' ? work : brk) || 1) * 60_000
  const total = mode === 'timer' ? timerTotal : mode === 'pomodoro' ? pomoTotal : 0
  const remaining = total - clock.elapsed

  useEffect(() => {
    if (mode === 'stopwatch' || !clock.running || remaining > 0 || done.current) return
    done.current = true
    beep(mode === 'pomodoro' ? 2 : 4)
    if ('Notification' in window && Notification.permission === 'granted') new Notification(mode === 'pomodoro' ? (phase === 'work' ? 'Time for a break' : 'Back to work') : 'Timer finished')
    if (mode === 'pomodoro') {
      if (phase === 'work') setRounds((r) => r + 1)
      setPhase((p) => (p === 'work' ? 'break' : 'work'))
      clock.reset(); setTimeout(() => { done.current = false; clock.start() }, 50)
    } else clock.pause()
  }, [remaining, clock, mode, phase])

  // Background tabs throttle intervals; one timeout aimed at the end time makes the alarm as punctual as the browser allows.
  const { running, poke } = clock
  useEffect(() => {
    if (!running || mode === 'stopwatch' || total <= 0) return
    const id = setTimeout(poke, Math.max(0, remaining) + 30)
    return () => clearTimeout(id)
  }, [running, mode, total, poke]) // eslint-disable-line react-hooks/exhaustive-deps

  // Show the time in the tab title while running; put the page's own title back afterwards.
  const pageTitle = useRef('')
  useEffect(() => { pageTitle.current = document.title; const original = document.title; return () => { document.title = original } }, [])
  useEffect(() => {
    const shown = mode === 'stopwatch' ? fmt(clock.elapsed) : fmt(Math.max(0, remaining))
    if (clock.running) document.title = `${shown} · Timer`
    else if (pageTitle.current) document.title = pageTitle.current
  }, [clock.elapsed, clock.running, remaining, mode])

  const switchMode = (v: Mode) => { clock.reset(); setLaps([]); done.current = false; setPhase('work'); setMode(v) }
  const start = () => {
    if (mode !== 'stopwatch' && remaining <= 0) { clock.reset(); done.current = false }
    if ('Notification' in window && Notification.permission === 'default' && mode !== 'stopwatch') void Notification.requestPermission()
    clock.start()
  }
  const reset = () => { clock.reset(); setLaps([]); done.current = false; if (mode === 'pomodoro') { setPhase('work'); setRounds(0) } }

  const shown = mode === 'stopwatch' ? fmt(clock.elapsed, true) : fmt(Math.max(0, remaining))
  const progress = total ? Math.min(1, clock.elapsed / total) : 0
  const finished = mode === 'timer' && total > 0 && remaining <= 0 && clock.elapsed > 0

  return (
    <div className="space-y-6">
      <Segmented label="Mode" value={mode} onChange={switchMode} options={[{ value: 'timer', label: 'Timer' }, { value: 'stopwatch', label: 'Stopwatch' }, { value: 'pomodoro', label: 'Pomodoro' }]} />
      <Card>
        <div ref={face} className="flex flex-col items-center gap-6 bg-white py-6 dark:bg-zinc-900">
          {mode === 'pomodoro' && <p className={`rounded-full px-4 py-1 text-sm font-semibold ${phase === 'work' ? 'bg-orange-500/15 text-orange-700 dark:text-orange-400' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'}`}>{phase === 'work' ? 'Focus' : 'Break'} · {rounds} round{rounds === 1 ? '' : 's'} done</p>}
          <p className={`font-mono text-6xl font-semibold tabular-nums tracking-tight sm:text-8xl ${finished ? 'animate-pulse text-red-600' : ''}`} aria-live="off">{shown}</p>
          {total > 0 && <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className="h-full bg-orange-500 transition-[width]" style={{ width: `${progress * 100}%` }} /></div>}
          <div className="flex flex-wrap justify-center gap-3">
            {clock.running
              ? <button type="button" onClick={clock.pause} className={`${btn} bg-zinc-900 text-white dark:bg-white dark:text-zinc-900`}><Pause className="h-5 w-5" /> Pause</button>
              : <button type="button" onClick={start} disabled={mode === 'timer' && timerTotal <= 0} className={`${btn} bg-orange-600 text-white disabled:opacity-50`}><Play className="h-5 w-5" /> {clock.elapsed > 0 && !finished ? 'Resume' : 'Start'}</button>}
            {mode === 'stopwatch' && clock.running && <button type="button" onClick={() => setLaps((l) => [clock.elapsed, ...l])} className={`${btn} border border-zinc-300 dark:border-zinc-700`}><Flag className="h-5 w-5" /> Lap</button>}
            <button type="button" onClick={reset} className={`${btn} border border-zinc-300 dark:border-zinc-700`}><RotateCcw className="h-5 w-5" /> Reset</button>
            <button type="button" onClick={() => void face.current?.requestFullscreen?.()} className={`${btn} border border-zinc-300 dark:border-zinc-700`} aria-label="Full screen"><Maximize className="h-5 w-5" /></button>
          </div>
        </div>
      </Card>
      {mode === 'timer' && !clock.running && clock.elapsed === 0 && (
        <Card title="Set the timer">
          <div className="flex flex-wrap items-end gap-3">
            {[['Hours', h, setH, 23], ['Minutes', m, setM, 59], ['Seconds', s, setS, 59]].map(([label, v, setV, max]) => (
              <label key={label as string} className="text-sm">{label as string}
                <input type="number" min={0} max={max as number} value={v as string} onChange={(e) => (setV as (x: string) => void)(e.target.value)} className="mt-1 block w-24 rounded-xl border border-zinc-300 px-3 py-2 text-lg dark:border-zinc-700 dark:bg-zinc-900" />
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[1, 2, 5, 10, 15, 20, 30, 45, 60].map((min) => <button key={min} type="button" onClick={() => { setH(String(Math.floor(min / 60))); setM(String(min % 60)); setS('0') }} className="rounded-full border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700">{min} min</button>)}
          </div>
        </Card>
      )}
      {mode === 'pomodoro' && !clock.running && (
        <Card title="Pomodoro lengths">
          <div className="flex flex-wrap gap-4">
            <label className="text-sm">Focus (minutes)<input type="number" min={1} max={120} value={work} onChange={(e) => setWork(e.target.value)} className="mt-1 block w-24 rounded-xl border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900" /></label>
            <label className="text-sm">Break (minutes)<input type="number" min={1} max={60} value={brk} onChange={(e) => setBrk(e.target.value)} className="mt-1 block w-24 rounded-xl border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900" /></label>
          </div>
        </Card>
      )}
      {mode === 'stopwatch' && laps.length > 0 && (
        <Card title="Laps">
          <ol className="space-y-1 font-mono text-sm">
            {laps.map((t, i) => <li key={t} className="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800/60"><span>Lap {laps.length - i}</span><span>+{fmt(t - (laps[i + 1] ?? 0), true)}</span><span>{fmt(t, true)}</span></li>)}
          </ol>
        </Card>
      )}
      <Note>Keeps time from your device clock, so it stays accurate when you switch tabs. A beep plays when time is up (and a notification, if you allow it). The time also shows in the browser tab title.</Note>
    </div>
  )
}
