/// <reference lib="webworker" />
/**
 * One Web Worker runs every on-device AI model (Transformers.js + ONNX Runtime Web), so the page stays
 * responsive and a model downloaded for one tool is reused by the next. Files the visitor picks never
 * leave this worker: only the model weights are downloaded (from Hugging Face), then cached by the browser.
 */
import { AutoProcessor, Florence2ForConditionalGeneration, RawImage, env, pipeline } from '@huggingface/transformers'

import { MODELS, type ModelKey } from './models'
import type { MlEvent, MlRequest, Pixels } from './protocol'

const ctx = self as unknown as DedicatedWorkerGlobalScope

// Serve the ONNX Runtime WebAssembly from our own origin (copied to /ort by scripts/copy-ort-wasm.cjs).
// useWasmCache=false: the runtime is then imported straight from /ort (no blob: URLs, so a strict CSP works).
const ua = navigator.userAgent
const oldSafari = /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Android/.test(ua) && !('gpu' in navigator)
const ortFile = oldSafari ? 'ort-wasm-simd-threaded' : 'ort-wasm-simd-threaded.asyncify'
env.allowLocalModels = false
env.useWasmCache = false
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = {
    mjs: new URL(`/ort/${ortFile}.mjs`, self.location.origin).href,
    wasm: new URL(`/ort/${ortFile}.wasm`, self.location.origin).href,
  }
}

const post = (msg: MlEvent, transfer: Transferable[] = []) => ctx.postMessage(msg, transfer)

/* ---------------- device ---------------- */

let gpuInfo: Promise<{ ok: boolean; f16: boolean }> | null = null
function gpu() {
  gpuInfo ??= (async () => {
    try {
      const nav = navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }
      const adapter = await nav.gpu?.requestAdapter()
      return { ok: Boolean(adapter), f16: Boolean(adapter?.features?.has('shader-f16')) }
    } catch { return { ok: false, f16: false } }
  })()
  return gpuInfo
}

type Dtype = string | Record<string, string>
interface LoadPlan { device: 'webgpu' | 'wasm'; dtype: Dtype }

/** Which device and weight precision each model uses. Text and speech models stay on WebAssembly with
 *  8-bit weights (small download, fast enough); image models use the GPU when the browser offers one. */
async function plans(key: ModelKey): Promise<LoadPlan[]> {
  const g = await gpu()
  const wasm = (dtype: Dtype): LoadPlan => ({ device: 'wasm', dtype })
  switch (key) {
    case 'ormbg': return g.f16 ? [{ device: 'webgpu', dtype: 'fp16' }, wasm('q8')] : [wasm('q8')]
    case 'swin2sr': return g.ok ? [{ device: 'webgpu', dtype: 'fp32' }, wasm('fp32')] : [wasm('fp32')]
    case 'whisper-base': return [wasm({ encoder_model: 'q8', decoder_model_merged: 'q8' })]
    case 'florence2': {
      const cpu = wasm({ embed_tokens: 'q8', vision_encoder: 'q8', encoder_model: 'q4', decoder_model_merged: 'q4' })
      return g.f16 ? [{ device: 'webgpu', dtype: { embed_tokens: 'fp16', vision_encoder: 'fp16', encoder_model: 'q4', decoder_model_merged: 'q4' } }, cpu] : [cpu]
    }
    case 'distilbart': return [wasm('q8')]
    case 'sst2': return [wasm('q8')]
  }
}

/* ---------------- loading (cached per model) ---------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loaded = any
const loaded = new Map<ModelKey, Promise<Loaded>>()

function progressFor(id: number, key: ModelKey) {
  return (p: { status: string; loaded?: number; total?: number; progress?: number }) => {
    if (p.status === 'progress_total') post({ id, type: 'load', model: key, loaded: p.loaded ?? 0, total: p.total ?? 0, progress: p.progress ?? 0 })
  }
}

async function create(key: ModelKey, plan: LoadPlan, id: number): Promise<Loaded> {
  const model = MODELS[key].id
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const opts: any = { device: plan.device, dtype: plan.dtype, progress_callback: progressFor(id, key) }
  switch (key) {
    case 'ormbg': return pipeline('background-removal', model, opts)
    case 'swin2sr': return pipeline('image-to-image', model, opts)
    case 'whisper-base': return pipeline('automatic-speech-recognition', model, opts)
    case 'distilbart': return pipeline('summarization', model, opts)
    case 'sst2': return pipeline('sentiment-analysis', model, opts)
    case 'florence2': {
      const [m, processor] = await Promise.all([
        Florence2ForConditionalGeneration.from_pretrained(model, opts),
        AutoProcessor.from_pretrained(model, { progress_callback: opts.progress_callback }),
      ])
      return { model: m, processor }
    }
  }
}

function load(key: ModelKey, id: number): Promise<Loaded> {
  let p = loaded.get(key)
  if (!p) {
    p = (async () => {
      let last: unknown
      for (const plan of await plans(key)) {
        try {
          const out = await create(key, plan, id)
          post({ id, type: 'ready', model: key, device: plan.device })
          return out
        } catch (e) { last = e } // e.g. WebGPU adapter lost or op not supported: fall back to WebAssembly
      }
      throw last
    })()
    loaded.set(key, p)
    p.catch(() => loaded.delete(key))
  }
  return p
}

/* ---------------- helpers ---------------- */

const toRaw = (px: Pixels) => new RawImage(px.data, px.width, px.height, 4)

/** Alpha channel of an RGBA RawImage (what background-removal returns). */
function alphaOf(img: { data: Uint8Array | Uint8ClampedArray; width: number; height: number; channels: number }): Uint8Array {
  const n = img.width * img.height
  const out = new Uint8Array(n)
  if (img.channels === 4) for (let i = 0; i < n; i++) out[i] = img.data[i * 4 + 3]
  else if (img.channels === 1) out.set(img.data.subarray(0, n))
  return out
}

/** Split audio into ≤30 s pieces, cutting at the quietest moment of the last 4 s so words are not chopped. */
function audioPieces(audio: Float32Array, sr = 16000): Array<[number, number]> {
  const win = 30 * sr, out: Array<[number, number]> = []
  let start = 0
  while (start < audio.length) {
    let end = Math.min(audio.length, start + win)
    if (end < audio.length) {
      let best = end, bestE = Infinity
      for (let p = end - 4 * sr; p < end - 1600; p += 800) {
        let e = 0
        for (let k = p; k < p + 1600; k++) e += audio[k] * audio[k]
        if (e < bestE) { bestE = e; best = p + 800 }
      }
      end = best
    }
    out.push([start, end])
    start = end
  }
  return out
}

function rms(a: Float32Array): number {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * a[i]
  return Math.sqrt(s / Math.max(1, a.length))
}

/** Split long text into pieces of about `words` words, on sentence boundaries. */
function textPieces(text: string, words = 550): string[] {
  const sentences = text.replace(/\s+/g, ' ').match(/[^.!?।]+[.!?।]+["')\]]*|\S[^.!?।]*$/g) ?? [text]
  const out: string[] = []
  let cur: string[] = [], count = 0
  for (const s of sentences) {
    const n = s.trim().split(' ').length
    if (count + n > words && cur.length) { out.push(cur.join(' ')); cur = []; count = 0 }
    cur.push(s.trim()); count += n
  }
  if (cur.length) out.push(cur.join(' '))
  return out
}

/* ---------------- operations ---------------- */

async function handle(req: MlRequest) {
  const { id } = req
  switch (req.op) {
    case 'warmup': {
      await load(req.model, id)
      post({ id, type: 'result', result: null })
      return
    }
    case 'segment': {
      const pipe = await load(req.model, id)
      const out = await pipe(toRaw(req.image))
      const mask = alphaOf(out)
      post({ id, type: 'result', result: { mask, width: out.width, height: out.height } }, [mask.buffer])
      return
    }
    case 'upscale': {
      const pipe = await load('swin2sr', id)
      const { width: W, height: H, data } = req.image
      // Every tile is fed to the model at the same size (the GPU recompiles for each new shape, which is slow):
      // windows of IN px overlapping by OV, of which only the centre STEP px are kept.
      const S = 2, IN = 256, OV = 16, STEP = IN - 2 * OV
      const out = new Uint8ClampedArray(W * S * H * S * 4)
      const tiles: Array<[number, number]> = []
      for (let y = 0; y < H; y += STEP) for (let x = 0; x < W; x += STEP) tiles.push([x, y])
      for (let t = 0; t < tiles.length; t++) {
        const [x, y] = tiles[t]
        const cx1 = Math.min(W, x + STEP), cy1 = Math.min(H, y + STEP)
        const ix0 = W <= IN ? 0 : Math.min(Math.max(0, x - OV), W - IN)
        const iy0 = H <= IN ? 0 : Math.min(Math.max(0, y - OV), H - IN)
        const ix1 = Math.min(W, ix0 + IN), iy1 = Math.min(H, iy0 + IN)
        const tw = ix1 - ix0, th = iy1 - iy0
        const rgb = new Uint8ClampedArray(tw * th * 3)
        for (let r = 0; r < th; r++) for (let c = 0; c < tw; c++) {
          const si = ((iy0 + r) * W + (ix0 + c)) * 4, di = (r * tw + c) * 3
          rgb[di] = data[si]; rgb[di + 1] = data[si + 1]; rgb[di + 2] = data[si + 2]
        }
        const res = await pipe(new RawImage(rgb, tw, th, 3))
        const ch = res.channels as number, rw = res.width as number
        for (let r = (y - iy0) * S; r < (cy1 - iy0) * S; r++) for (let c = (x - ix0) * S; c < (cx1 - ix0) * S; c++) {
          const si = (r * rw + c) * ch, di = ((iy0 * S + r) * W * S + (ix0 * S + c)) * 4
          out[di] = res.data[si]; out[di + 1] = res.data[si + 1]; out[di + 2] = res.data[si + 2]; out[di + 3] = 255
        }
        post({ id, type: 'progress', done: t + 1, total: tiles.length })
      }
      post({ id, type: 'result', result: { data: out, width: W * S, height: H * S } }, [out.buffer])
      return
    }
    case 'transcribe': {
      const pipe = await load('whisper-base', id)
      const pieces = audioPieces(req.audio)
      const chunks: Array<{ start: number; end: number; text: string }> = []
      for (let i = 0; i < pieces.length; i++) {
        const [s, e] = pieces[i]
        const slice = req.audio.subarray(s, e)
        if (rms(slice) > 0.002 && slice.length > 1600) { // skip silence: Whisper invents words for it
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const opts: any = { task: req.translate ? 'translate' : 'transcribe', return_timestamps: true }
          if (req.language && req.language !== 'auto') opts.language = req.language
          const out = await pipe(slice, opts)
          const off = s / 16000, pieceEnd = e / 16000
          const parts: Array<{ timestamp: [number, number | null]; text: string }> = out.chunks ?? [{ timestamp: [0, (e - s) / 16000], text: out.text }]
          for (const p of parts) {
            const text = p.text.trim()
            if (!text) continue
            const start = Math.min(pieceEnd, off + (p.timestamp[0] ?? 0))
            const end = Math.min(pieceEnd, off + (p.timestamp[1] ?? (e - s) / 16000))
            chunks.push({ start, end: Math.max(end, start + 0.3), text })
          }
        }
        post({ id, type: 'progress', done: i + 1, total: pieces.length, partial: chunks.slice() })
      }
      post({ id, type: 'result', result: { chunks, duration: req.audio.length / 16000 } })
      return
    }
    case 'florence': {
      const { model, processor } = await load('florence2', id)
      const image = toRaw(req.image).rgb()
      const inputs = await processor(image, req.task)
      const ids = await model.generate({ ...inputs, max_new_tokens: req.task.includes('OCR') ? 1024 : 256 })
      const text = processor.batch_decode(ids, { skip_special_tokens: false })[0]
      const result = processor.post_process_generation(text, req.task, image.size)
      post({ id, type: 'result', result: result[req.task] })
      return
    }
    case 'summarize': {
      const pipe = await load('distilbart', id)
      const pieces = textPieces(req.text)
      const each = pieces.length > 1 ? Math.max(40, Math.round(req.maxTokens / Math.min(pieces.length, 3))) : req.maxTokens
      const parts: string[] = []
      for (let i = 0; i < pieces.length; i++) {
        const out = await pipe(pieces[i], { max_new_tokens: each, min_length: Math.min(each - 10, req.minTokens), no_repeat_ngram_size: 3 })
        parts.push(String(out[0]?.summary_text ?? '').trim())
        post({ id, type: 'progress', done: i + 1, total: pieces.length })
      }
      post({ id, type: 'result', result: { parts } })
      return
    }
    case 'sentiment': {
      const pipe = await load('sst2', id)
      const results: Array<{ label: string; score: number }> = []
      for (let i = 0; i < req.texts.length; i += 8) {
        const batch = req.texts.slice(i, i + 8)
        const out = await pipe(batch)
        results.push(...(Array.isArray(out) ? out : [out]).map((r: { label: string; score: number }) => ({ label: r.label, score: r.score })))
        post({ id, type: 'progress', done: Math.min(req.texts.length, i + 8), total: req.texts.length })
      }
      post({ id, type: 'result', result: { results } })
      return
    }
  }
}

ctx.onmessage = (e: MessageEvent<MlRequest>) => {
  handle(e.data).catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err)
    post({ id: e.data.id, type: 'error', message })
  })
}
