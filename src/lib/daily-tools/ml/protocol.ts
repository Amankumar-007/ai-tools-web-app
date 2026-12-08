import type { ModelKey } from './models'

/** RGBA pixels, as from canvas getImageData. */
export interface Pixels { data: Uint8ClampedArray; width: number; height: number }

export type FlorenceTask = '<OCR>' | '<OCR_WITH_REGION>' | '<CAPTION>' | '<DETAILED_CAPTION>' | '<MORE_DETAILED_CAPTION>'

export type MlRequest =
  | { id: number; op: 'warmup'; model: ModelKey }
  | { id: number; op: 'segment'; model: 'ormbg'; image: Pixels }
  | { id: number; op: 'upscale'; image: Pixels }
  | { id: number; op: 'transcribe'; audio: Float32Array; language: string; translate: boolean }
  | { id: number; op: 'florence'; task: FlorenceTask; image: Pixels }
  | { id: number; op: 'summarize'; text: string; minTokens: number; maxTokens: number }
  | { id: number; op: 'sentiment'; texts: string[] }

/** Request without the id (the client adds it). */
export type MlJob = MlRequest extends infer R ? (R extends { id: number } ? Omit<R, 'id'> : never) : never

export interface Cue { start: number; end: number; text: string }

export type MlEvent =
  | { id: number; type: 'load'; model: ModelKey; loaded: number; total: number; progress: number }
  | { id: number; type: 'ready'; model: ModelKey; device: 'webgpu' | 'wasm' }
  | { id: number; type: 'progress'; done: number; total: number; partial?: Cue[] }
  | { id: number; type: 'result'; result: unknown }
  | { id: number; type: 'error'; message: string }

export interface SegmentResult { mask: Uint8Array; width: number; height: number }
export interface UpscaleResult { data: Uint8ClampedArray; width: number; height: number }
export interface TranscribeResult { chunks: Cue[]; duration: number }
export interface SummarizeResult { parts: string[] }
export interface SentimentResult { results: Array<{ label: string; score: number }> }
export type OcrRegions = { labels: string[]; quad_boxes: number[][] }
