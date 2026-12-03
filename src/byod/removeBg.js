// On-device background removal. LAZY: only ever loaded with `import('./removeBg.js')` after
// the player taps "Remove background", so neither this file nor MediaPipe is in the main
// bundle, and the WASM + model (self-hosted under public/vendor/mediapipe/) are fetched
// only then. The photo never leaves the device: MediaPipe runs here, in the page.
import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import { BG_MIN_COVERAGE } from '../config.js';
import { alphaFromConfidence, alphaBounds, alphaToRgba, coverage, scaleBox } from './mask.js';
import { encodeCanvas, releaseCanvas } from './photo.js';
import { withSameOriginFetch } from './netguard.js';

export class NoDogFoundError extends Error {
  constructor() {
    super('No dog found in the photo');
    this.name = 'NoDogFoundError';
  }
}

const PASCAL_VOC_DOG = 12; // DeepLab v3 label index for "dog" (checked against getLabels())

const vendorUrl = (path) => new URL(`${import.meta.env.BASE_URL}vendor/mediapipe/${path}`, location.href).href;

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Cut the dog out of `source` (anything drawImage accepts, w x h px).
 * Resolves to { blob, width, height, box }: a WebP (PNG where WebP cannot be encoded)
 * with transparency, trimmed to the dog, and `box`, the trimmed area in source px (used
 * to move the nose mark). Rejects on any failure; the caller keeps the original photo.
 */
export function removeBackground(source, w, h) {
  return withSameOriginFetch(async () => {
    const fileset = await FilesetResolver.forVisionTasks(vendorUrl('wasm'));
    const segmenter = await ImageSegmenter.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: vendorUrl('deeplab_v3.tflite'), delegate: 'CPU' },
      runningMode: 'IMAGE',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
    const canvases = [];
    const makeCanvas = (cw, ch) => {
      const c = newCanvas(cw, ch);
      canvases.push(c);
      return c;
    };
    try {
      const input = makeCanvas(w, h);
      input.getContext('2d').drawImage(source, 0, 0, w, h);

      const labels = segmenter.getLabels?.() ?? [];
      const found = labels.findIndex((l) => String(l).trim().toLowerCase() === 'dog');
      const dogIndex = found >= 0 ? found : PASCAL_VOC_DOG;

      const result = segmenter.segment(input);
      let alpha;
      let mw;
      let mh;
      try {
        const mask = result?.confidenceMasks?.[dogIndex];
        if (!mask) throw new Error('The segmenter returned no dog mask');
        mw = mask.width;
        mh = mask.height;
        alpha = alphaFromConfidence(mask.getAsFloat32Array());
      } finally {
        result?.close?.();
      }
      if (coverage(alpha) < BG_MIN_COVERAGE) throw new NoDogFoundError();
      const maskBox = alphaBounds(alpha, mw, mh);
      if (!maskBox) throw new NoDogFoundError();

      // Mask canvas at mask size; drawing it scaled with destination-in smooths the edge.
      const maskCanvas = makeCanvas(mw, mh);
      maskCanvas.getContext('2d').putImageData(new ImageData(alphaToRgba(alpha), mw, mh), 0, 0);
      const cut = makeCanvas(w, h);
      const ctx = cut.getContext('2d');
      ctx.drawImage(input, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(maskCanvas, 0, 0, w, h);

      // Trim the transparent margin, like the built-in cut-outs.
      const box = scaleBox(maskBox, mw, mh, w, h);
      const out = makeCanvas(box.w, box.h);
      out.getContext('2d').drawImage(cut, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
      const blob = await encodeCanvas(
        out,
        { toBlob: (c, type, q) => new Promise((res) => c.toBlob(res, type, q)) },
        { alpha: true },
      );
      return { blob, width: box.w, height: box.h, box };
    } finally {
      canvases.forEach(releaseCanvas);
      // close() flushes MediaPipe's usage logger; the fetch guard above refuses it.
      segmenter.close();
    }
  });
}
