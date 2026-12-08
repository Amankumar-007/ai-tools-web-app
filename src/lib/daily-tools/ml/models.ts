/**
 * Open models used by the on-device AI tools (Transformers.js). All licences allow commercial use.
 * sizeMb is the one-time download for the weights we load on most devices; the browser caches them.
 */
export type ModelKey = 'ormbg' | 'whisper-base' | 'florence2' | 'swin2sr' | 'distilbart' | 'sst2'

export interface ModelInfo { id: string; name: string; licence: 'MIT' | 'Apache-2.0'; sizeMb: number; url: string }

const hf = (id: string) => `https://huggingface.co/${id}`

export const MODELS: Record<ModelKey, ModelInfo> = {
  ormbg: { id: 'onnx-community/ormbg-ONNX', name: 'ORMBG', licence: 'Apache-2.0', sizeMb: 44, url: hf('onnx-community/ormbg-ONNX') },
  'whisper-base': { id: 'onnx-community/whisper-base', name: 'Whisper base', licence: 'Apache-2.0', sizeMb: 77, url: hf('onnx-community/whisper-base') },
  florence2: { id: 'onnx-community/Florence-2-base-ft', name: 'Florence-2 base', licence: 'MIT', sizeMb: 230, url: hf('onnx-community/Florence-2-base-ft') },
  swin2sr: { id: 'Xenova/swin2SR-lightweight-x2-64', name: 'Swin2SR lightweight ×2', licence: 'Apache-2.0', sizeMb: 8, url: hf('Xenova/swin2SR-lightweight-x2-64') },
  distilbart: { id: 'Xenova/distilbart-cnn-6-6', name: 'DistilBART CNN', licence: 'Apache-2.0', sizeMb: 285, url: hf('Xenova/distilbart-cnn-6-6') },
  sst2: { id: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english', name: 'DistilBERT SST-2', licence: 'Apache-2.0', sizeMb: 68, url: hf('Xenova/distilbert-base-uncased-finetuned-sst-2-english') },
}
