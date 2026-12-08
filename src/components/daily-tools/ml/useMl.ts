'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { ModelKey } from '@/lib/daily-tools/ml/models'
import type { Cue, MlEvent, MlJob } from '@/lib/daily-tools/ml/protocol'

/* One shared worker for every on-device AI tool on the page (models stay loaded between tools). */
let worker: Worker | null = null
let nextId = 1
const handlers = new Map<number, (e: MlEvent) => void>()
const ready = new Map<ModelKey, 'webgpu' | 'wasm'>()

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('../../../lib/daily-tools/ml/ml.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<MlEvent>) => {
      if (e.data.type === 'ready') ready.set(e.data.model, e.data.device)
      handlers.get(e.data.id)?.(e.data)
    }
    worker.onerror = (e) => {
      const msg = e.message || 'The AI engine stopped. Reload the page and try again.'
      for (const [id, h] of handlers) h({ id, type: 'error', message: msg })
    }
  }
  return worker
}

/** Stop everything (unloads the models too). Used by the Stop button on long jobs. */
export function stopMl() {
  worker?.terminate()
  worker = null
  ready.clear()
  for (const [id, h] of handlers) h({ id, type: 'error', message: 'Stopped.' })
}

export function runMl<T>(job: MlJob, onEvent: (e: MlEvent) => void, transfer: Transferable[] = []): Promise<T> {
  const id = nextId++
  return new Promise<T>((resolve, reject) => {
    handlers.set(id, (e) => {
      if (e.type === 'result') { handlers.delete(id); resolve(e.result as T) }
      else if (e.type === 'error') { handlers.delete(id); reject(new Error(e.message)) }
      else onEvent(e)
    })
    getWorker().postMessage({ ...job, id }, transfer)
  })
}

export type MlPhase = 'idle' | 'loading' | 'working' | 'done' | 'error'

export interface MlState {
  phase: MlPhase
  /** Model download, 0-100, and bytes. */
  load: { progress: number; loaded: number; total: number }
  /** Work progress (pieces done / total), when the job reports it. */
  work: { done: number; total: number } | null
  partial: Cue[] | null
  device: 'webgpu' | 'wasm' | null
  error: string
  modelReady: boolean
}

const friendly = (msg: string) => {
  if (/Stopped/.test(msg)) return 'Stopped.'
  if (/fetch|network|Failed to load|404|ERR_/i.test(msg)) return 'Could not download the AI model. Check your internet connection and try again.'
  if (/WebGPU|OrtRun|device lost|GPUBuffer/i.test(msg)) return 'Your graphics chip ran out of memory for this job. Try a smaller file, close other tabs, or reload the page.'
  if (/memory|Out of memory|allocation|RangeError/i.test(msg)) return 'Your device ran out of memory for this file. Try a smaller file, or close other tabs.'
  return `The AI model hit an error: ${msg.slice(0, 200)}`
}

/** Run jobs for one model and expose progress for the UI. */
export function useMl(model: ModelKey) {
  const [state, setState] = useState<MlState>(() => ({
    phase: 'idle', load: { progress: 0, loaded: 0, total: 0 }, work: null, partial: null,
    device: ready.get(model) ?? null, error: '', modelReady: ready.has(model),
  }))
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const run = useCallback(async <T,>(job: MlJob, transfer: Transferable[] = []): Promise<T | null> => {
    const set = (patch: Partial<MlState>) => { if (alive.current) setState((s) => ({ ...s, ...patch })) }
    set({ phase: ready.has(model) ? 'working' : 'loading', work: null, partial: null, error: '' })
    try {
      const out = await runMl<T>(job, (e) => {
        if (e.type === 'load') set({ phase: 'loading', load: { progress: e.progress, loaded: e.loaded, total: e.total } })
        else if (e.type === 'ready') set({ phase: 'working', device: e.device, modelReady: true })
        else if (e.type === 'progress') set({ phase: 'working', work: { done: e.done, total: e.total }, partial: e.partial ?? null })
      }, transfer)
      set({ phase: 'done', modelReady: true, device: ready.get(model) ?? null })
      return out
    } catch (err) {
      set({ phase: 'error', error: friendly(err instanceof Error ? err.message : String(err)) })
      return null
    }
  }, [model])

  const busy = state.phase === 'loading' || state.phase === 'working'
  return { ...state, busy, run }
}
