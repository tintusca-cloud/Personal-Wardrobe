// On-device background removal (IMG.LY, ONNX in WebAssembly). Nothing is uploaded: the model is hosted with the app,
// downloaded once, cached by the service worker, and run locally. Loaded lazily so the main app stays small.
import { pref, setPref } from './store';

export type BgQuality = 'fast' | 'high';
const MODEL = { fast: 'isnet_quint8', high: 'isnet_fp16' } as const;
export const MODEL_MB = { fast: 44, high: 88 } as const;

const publicPath = () => new URL(import.meta.env.BASE_URL + 'bg-model/', location.href).href;
export interface BgProgress { stage: 'download' | 'process'; pct: number }

function reporter(cb?: (p: BgProgress) => void) {
  return (key: string, cur: number, total: number) => {
    if (!cb) return;
    if (key.startsWith('fetch')) cb({ stage: 'download', pct: total ? Math.round((cur / total) * 100) : 0 });
    else cb({ stage: 'process', pct: total ? Math.round((cur / total) * 100) : 0 });
  };
}

/** Returns a PNG with a transparent background (same pixel size as the input). */
export async function removeBg(src: Blob, quality: BgQuality, onProgress?: (p: BgProgress) => void): Promise<Blob> {
  const { removeBackground } = await import('@imgly/background-removal');
  const out = await removeBackground(src, { publicPath: publicPath(), model: MODEL[quality], device: 'cpu', output: { format: 'image/png', quality: 1 }, progress: reporter(onProgress) });
  setPref('bgReady:' + quality, true);
  return out;
}

/** Download a model ahead of time (e.g. on Wi-Fi) so it is ready offline. */
export async function preloadBg(quality: BgQuality, onProgress?: (p: BgProgress) => void) {
  const { preload } = await import('@imgly/background-removal');
  await preload({ publicPath: publicPath(), model: MODEL[quality], device: 'cpu', progress: reporter(onProgress) });
  setPref('bgReady:' + quality, true);
}
export const bgReady = (q: BgQuality) => pref<boolean>('bgReady:' + q, false);
export const autoBgEnabled = () => pref<boolean>('autoBg', true);
export const setAutoBg = (v: boolean) => setPref('autoBg', v);
