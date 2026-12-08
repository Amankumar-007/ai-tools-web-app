// Copies the ONNX Runtime Web WebAssembly files used by the on-device AI tools into public/ort/,
// so they are served from our own origin instead of a CDN. Runs before dev and build.
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'node_modules', 'onnxruntime-web', 'dist');
const out = path.join(__dirname, '..', 'public', 'ort');
const files = [
  'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm',
  'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm',
];
if (!fs.existsSync(src)) { console.warn('[copy-ort-wasm] onnxruntime-web not installed, skipped'); process.exit(0); }
fs.mkdirSync(out, { recursive: true });
for (const f of files) fs.copyFileSync(path.join(src, f), path.join(out, f));
console.log(`[copy-ort-wasm] copied ${files.length} files to public/ort`);
