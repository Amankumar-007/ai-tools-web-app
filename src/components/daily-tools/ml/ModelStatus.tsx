'use client'

import { useEffect, useState } from 'react'
import { Cpu, Loader2, ShieldCheck, Square } from 'lucide-react'

import { MODELS, type ModelKey } from '@/lib/daily-tools/ml/models'
import { ErrorNote } from '../ui'
import { stopMl, type MlState } from './useMl'

const mb = (b: number) => `${Math.round(b / 1e6)} MB`

/** Seconds since `on` became true (reassures people during long on-device jobs). */
function useElapsed(on: boolean): number {
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    if (!on) return
    setSecs(0)
    const t0 = Date.now()
    const t = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 1000)
    return () => clearInterval(t)
  }, [on])
  return secs
}

/** The "how this works" line before the first run, then the download bar, then work progress. */
export default function ModelStatus({ model, state, workLabel = 'Working', stoppable = false, slowOnCpu = false }: {
  model: ModelKey
  state: MlState & { busy: boolean }
  workLabel?: string
  stoppable?: boolean
  /** Show a "this can take a few minutes" hint when the model runs without a GPU. */
  slowOnCpu?: boolean
}) {
  const info = MODELS[model]
  const { phase, load, work, error, modelReady, device } = state
  const secs = useElapsed(phase === 'working')
  return (
    <div className="space-y-3" aria-live="polite">
      {phase === 'loading' && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-900/40 dark:bg-orange-950/30">
          <div className="flex items-center justify-between gap-3 text-sm font-medium text-orange-800 dark:text-orange-200">
            <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Downloading the AI model (one time only)</span>
            <span className="tabular-nums">{load.total ? `${mb(load.loaded)} / ${mb(load.total)}` : `~${info.sizeMb} MB`}</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-orange-200/70 dark:bg-orange-900/50" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(load.progress)}>
            <div className="h-full rounded-full bg-orange-500 transition-[width]" style={{ width: `${Math.max(3, load.progress)}%` }} />
          </div>
          <p className="mt-2 text-xs text-orange-700/80 dark:text-orange-300/80">Next time it loads from your browser&apos;s cache in seconds. Keep this tab open.</p>
        </div>
      )}
      {phase === 'working' && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950/50">
          <Loader2 className="h-4 w-4 animate-spin text-orange-500" aria-hidden />
          <span className="font-medium">{workLabel}{work && work.total > 1 ? ` · ${work.done} of ${work.total}` : '…'}</span>
          {work && work.total > 1 && (
            <span className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <span className="block h-full rounded-full bg-orange-500 transition-[width]" style={{ width: `${(work.done / work.total) * 100}%` }} />
            </span>
          )}
          {secs >= 3 && <span className="tabular-nums text-xs text-zinc-500">{secs} s</span>}
          {slowOnCpu && device === 'wasm' && secs >= 15 && <span className="w-full text-xs text-zinc-500">This runs on your device&apos;s processor, so big files can take a few minutes. Keep this tab open.</span>}
          {stoppable && (
            <button type="button" onClick={stopMl} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
              <Square className="h-3 w-3" aria-hidden />Stop
            </button>
          )}
        </div>
      )}
      {phase === 'error' && <ErrorNote>{error}</ErrorNote>}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden />Runs on your device. Nothing is uploaded.</span>
        <span className="inline-flex items-center gap-1">
          <Cpu className="h-3.5 w-3.5" aria-hidden />
          <a href={info.url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-orange-600">{info.name}</a>
          &nbsp;({info.licence}){modelReady ? ` · ready${device === 'webgpu' ? ' on GPU' : ''}` : ` · ~${info.sizeMb} MB one-time download`}
        </span>
      </p>
    </div>
  )
}
