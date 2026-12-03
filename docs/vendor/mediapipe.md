# Self-hosted MediaPipe files (background removal)

These files are downloaded **only** when a player taps "Remove background" in the nose-marking
step (`src/scenes/NoseMark.js` → `import('../byod/removeBg.js')`). They are not part of the first
load, and nothing here is fetched from another site. The photo never leaves the device.

| File | Size | SHA-256 | Source | Licence |
|---|---:|---|---|---|
| `wasm/vision_wasm_internal.js` | 336,624 B | `2aa5fd3fdd3d8208cd7587df0bb19fb6925c4ea16a76dd025aedc1f64d6a6309` | npm `@mediapipe/tasks-vision@1.2.3`, `wasm/` (copied unchanged) | Apache-2.0 |
| `wasm/vision_wasm_internal.wasm` | 14,665,716 B | `225bc06c0f51a9cf31fea0e9e0b0243e9e01fb5ef332cc1a7fa6656dbdfdaabf` | same | Apache-2.0 |
| `deeplab_v3.tflite` | 2,780,176 B | `ff36e24d40547fe9e645e2f4e8745d1876d6e38b332d39a82f0bf0f5d1d561b3` | https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-DeepLab-V3/resolve/main/deeplab_v3.tflite (the link on Google's MediaPipe Image Segmenter page). Byte-identical to the older https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/1/deeplab_v3.tflite | Apache-2.0 (model card: https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-DeepLab-V3) |

Downloaded and checked on 2026-12-02.

## The model
DeepLab v3, 257 × 257 float32 input, 21 PASCAL VOC classes. Index 12 is `dog` (the code looks the
label up with `getLabels()` and falls back to 12). It is the only general-purpose segmenter
MediaPipe publishes; the other MediaPipe segmenters (selfie, hair, multiclass) find people only.

## Why the module variant is not here
`FilesetResolver.forVisionTasks(base)` asks for `vision_wasm_internal.{js,wasm}`. The
`vision_wasm_module_internal.*` pair in the npm package is the same size and is not used.
This version of the package ships no separate non-SIMD build, so there is no smaller WASM.

## Download size
About 17.8 MB raw (WASM 14.7 MB + loader 0.3 MB + model 2.8 MB), or about 6.8 MB if the host
gzips `.wasm`/`.js` (the `.tflite` barely compresses). The button says "about 18 MB"
(`BG_DOWNLOAD_MB` in `src/config.js`) so players on phone data know first.

## Updating
After bumping `@mediapipe/tasks-vision`:

```sh
cp node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.{js,wasm} public/vendor/mediapipe/wasm/
shasum -a 256 public/vendor/mediapipe/wasm/*   # update the table above
```

Then check the bundle again for network calls (`grep -o 'https\?://[^"]*' vision_bundle.mjs`).

## Privacy note: built-in usage logger
`@mediapipe/tasks-vision` 1.2.3 contains a usage logger that POSTs task stats (task type,
timings; no image data) to `https://odml.pa.googleapis.com/v1/log` every 60 s and when a task is
closed. It is blocked twice: the CSP (`connect-src 'self'`), and `src/byod/netguard.js`, which
refuses every cross-origin `fetch` while background removal runs. Verified in Chrome: the request
fires on `close()` and is refused by the guard. Never add a Google host to the CSP.

## CSP needs
`script-src 'self' 'wasm-unsafe-eval'` (compile WebAssembly; no JS `eval`). The loader is added
as a same-origin `<script>` tag. No worker is used, so `worker-src` is not needed.
MediaPipe also needs WebGL in the page (even with the CPU delegate); without it the player sees
the one-line "isn't available" message.
