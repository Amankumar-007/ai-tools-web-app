'use client'

import { useRef, useState } from 'react'
import { Gauge, Play, Square } from 'lucide-react'

import { Card, ErrorNote, Note, ShareBar, Stat } from '../ui'

/**
 * Measures download, upload, latency and jitter against Cloudflare's public speed-test endpoints (the ones
 * speed.cloudflare.com uses), from the nearest Cloudflare data centre. Nothing goes through our servers.
 */

const BASE = 'https://speed.cloudflare.com'
const DOWN_SIZES = [100_000, 1_000_000, 10_000_000, 25_000_000, 25_000_000]
const UP_SIZES = [100_000, 1_000_000, 5_000_000, 10_000_000]
const PHASE_BUDGET_MS = 9000

type Phase = 'idle' | 'latency' | 'download' | 'upload' | 'done'
interface Result { pingMs: number; jitterMs: number; downMbps: number; upMbps: number; colo: string; samples: number }

const mbps = (bytes: number, ms: number) => (bytes * 8) / (ms / 1000) / 1_000_000
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
/** The 90th percentile is what Cloudflare reports: it shows what the line can do once it is warmed up. */
const p90 = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * 0.9))] }

export default function SpeedTest() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [live, setLive] = useState<{ label: string; value: number } | null>(null)
  const [result, setResult] = useState<Partial<Result>>({})
  const [error, setError] = useState('')
  const abort = useRef<AbortController | null>(null)

  const run = async () => {
    setError(''); setResult({}); setLive(null)
    const ctl = new AbortController(); abort.current = ctl
    const signal = ctl.signal
    try {
      // 1. Latency: 12 tiny requests, time to first byte.
      setPhase('latency')
      const pings: number[] = []
      let colo = ''
      for (let i = 0; i < 12; i++) {
        const t0 = performance.now()
        const res = await fetch(`${BASE}/__down?bytes=0&r=${Math.random()}`, { cache: 'no-store', signal })
        await res.arrayBuffer()
        pings.push(performance.now() - t0)
        colo = res.headers.get('cf-meta-colo') ?? colo
        setLive({ label: 'Ping', value: Math.round(median(pings)) })
      }
      const jitter = pings.slice(1).reduce((s, p, i) => s + Math.abs(p - pings[i]), 0) / Math.max(1, pings.length - 1)
      setResult((r) => ({ ...r, pingMs: median(pings), jitterMs: jitter, colo }))

      // 2. Download: growing files, streamed so the speed can be shown while it runs.
      setPhase('download')
      const down: number[] = []
      const startDown = performance.now()
      for (const size of DOWN_SIZES) {
        if (performance.now() - startDown > PHASE_BUDGET_MS) break
        const t0 = performance.now()
        const res = await fetch(`${BASE}/__down?bytes=${size}&r=${Math.random()}`, { cache: 'no-store', signal })
        const reader = res.body!.getReader()
        let got = 0
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          got += value.byteLength
          const ms = performance.now() - t0
          if (ms > 200) setLive({ label: 'Download', value: mbps(got, ms) })
        }
        const ms = performance.now() - t0
        if (size >= 1_000_000) down.push(mbps(got, ms))
      }
      const downMbps = down.length ? p90(down) : 0
      setResult((r) => ({ ...r, downMbps, samples: down.length }))

      // 3. Upload: random bytes (so nothing can compress them) posted to the upload endpoint.
      setPhase('upload')
      const up: number[] = []
      const startUp = performance.now()
      for (const size of UP_SIZES) {
        if (performance.now() - startUp > PHASE_BUDGET_MS) break
        const body = new Uint8Array(size)
        for (let o = 0; o < size; o += 65536) crypto.getRandomValues(body.subarray(o, Math.min(size, o + 65536)))
        const t0 = performance.now()
        await fetch(`${BASE}/__up?r=${Math.random()}`, { method: 'POST', body, cache: 'no-store', signal })
        const ms = performance.now() - t0
        if (size >= 1_000_000) up.push(mbps(size, ms))
        setLive({ label: 'Upload', value: mbps(size, ms) })
      }
      setResult((r) => ({ ...r, upMbps: up.length ? p90(up) : 0 }))
      setPhase('done'); setLive(null)
    } catch (e) {
      setPhase('idle'); setLive(null)
      if ((e as Error).name !== 'AbortError') setError('The test could not reach the speed-test server. Check that you are online, turn off any ad or content blocker for this page, and try again.')
    }
  }

  const stop = () => { abort.current?.abort(); setPhase('idle'); setLive(null) }
  const running = phase === 'latency' || phase === 'download' || phase === 'upload'
  const f = (n?: number, d = 1) => (n === undefined ? '-' : n >= 100 ? Math.round(n).toString() : n.toFixed(d))
  const summary = () => `My internet speed: ${f(result.downMbps)} Mbps down, ${f(result.upMbps)} Mbps up, ping ${f(result.pingMs, 0)} ms (jitter ${f(result.jitterMs, 0)} ms). Tested with TomatoAi Speed Test.`

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col items-center gap-5 py-4 text-center">
          <div className="flex h-44 w-44 flex-col items-center justify-center rounded-full border-8 border-orange-500/20 bg-orange-500/5">
            <Gauge className="mb-1 h-6 w-6 text-orange-500" aria-hidden />
            <p className="text-4xl font-bold tabular-nums" aria-live="polite">{live ? f(live.value, live.label === 'Ping' ? 0 : 1) : phase === 'done' ? f(result.downMbps) : '0'}</p>
            <p className="text-xs uppercase tracking-wide text-zinc-500">{live ? (live.label === 'Ping' ? 'ms ping' : `Mbps ${live.label.toLowerCase()}`) : phase === 'done' ? 'Mbps download' : 'Ready'}</p>
          </div>
          {running ? (
            <button type="button" onClick={stop} className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-6 py-3 text-sm font-semibold dark:border-zinc-700"><Square className="h-4 w-4" /> Stop</button>
          ) : (
            <button type="button" onClick={run} className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-8 py-3 text-sm font-semibold text-white hover:bg-orange-700"><Play className="h-4 w-4" /> {phase === 'done' ? 'Test again' : 'Start test'}</button>
          )}
          {running && <p className="text-sm text-zinc-500">{phase === 'latency' ? 'Measuring ping…' : phase === 'download' ? 'Measuring download…' : 'Measuring upload…'}</p>}
        </div>
      </Card>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Download" value={`${f(result.downMbps)} Mbps`} />
        <Stat label="Upload" value={`${f(result.upMbps)} Mbps`} />
        <Stat label="Ping" value={`${f(result.pingMs, 0)} ms`} />
        <Stat label="Jitter" value={`${f(result.jitterMs, 0)} ms`} sub={result.colo ? `Server: Cloudflare ${result.colo}` : undefined} />
      </div>
      {phase === 'done' && <ShareBar getSummary={summary} />}
      <Note>The test downloads and uploads up to about 80 MB, so on a mobile data plan it uses some of your data. Speeds are measured to the nearest Cloudflare data centre and are the 90th percentile of several transfers, like speed.cloudflare.com. Wi-Fi, other devices on your network and browser extensions all affect the result: for the most accurate number, test on a cable or close to the router with other downloads paused.</Note>
    </div>
  )
}
