// Image pipeline: decode -> (optional edit) -> downscale -> encode, preserving transparency.
export interface Processed { full: Blob; thumb: Blob; w: number; h: number; hasAlpha: boolean }

async function decode(src: Blob): Promise<{ draw: CanvasImageSource; w: number; h: number; close: () => void }> {
  try {
    const bmp = await createImageBitmap(src, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    return { draw: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close() };
  } catch {
    const url = URL.createObjectURL(src);
    const img = new Image();
    img.src = url;
    await img.decode();
    return { draw: img, w: img.naturalWidth, h: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  }
}

const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const toBlob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Image encoding failed'))), type, q));

function detectAlpha(c: HTMLCanvasElement): boolean {
  const s = mk(Math.min(c.width, 200), Math.min(c.height, 200) * (c.height / c.width > 1 ? 1 : 1));
  const g = s.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(c, 0, 0, s.width, s.height);
  const d = g.getImageData(0, 0, s.width, s.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}

/** Encode keeping alpha when present: WebP (alpha) if the browser can encode it, else PNG. Opaque -> JPEG. */
async function encode(c: HTMLCanvasElement, alpha: boolean, q: number): Promise<Blob> {
  if (!alpha) return toBlob(c, 'image/jpeg', q);
  const w = await toBlob(c, 'image/webp', q);
  return w.type === 'image/webp' ? w : toBlob(c, 'image/png');
}

function scaled(src: CanvasImageSource, sw: number, sh: number, maxSide: number, alpha: boolean) {
  const r = Math.min(1, maxSide / Math.max(sw, sh));
  const c = mk(sw * r, sh * r);
  const g = c.getContext('2d')!;
  if (!alpha) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export async function processImage(file: Blob, maxFull = 1600, maxThumb = 520): Promise<Processed> {
  const d = await decode(file);
  try {
    const probe = scaled(d.draw, d.w, d.h, 256, true);
    const maybeAlpha = file.type !== 'image/jpeg' && detectAlpha(probe);
    const fullC = scaled(d.draw, d.w, d.h, maxFull, maybeAlpha);
    const thumbC = scaled(fullC, fullC.width, fullC.height, maxThumb, maybeAlpha);
    const [full, thumb] = await Promise.all([encode(fullC, maybeAlpha, 0.88), encode(thumbC, maybeAlpha, 0.8)]);
    return { full, thumb, w: fullC.width, h: fullC.height, hasAlpha: maybeAlpha };
  } finally { d.close(); }
}

export interface EditParams { rotate: number; zoom: number; panX: number; panY: number; aspect: number | null }

/** Rotated source canvas + crop rect for given edit params (shared by preview and export). */
export function cropRect(rw: number, rh: number, p: EditParams) {
  let cw = rw, ch = rh;
  if (p.aspect) { if (rw / rh > p.aspect) cw = rh * p.aspect; else ch = rw / p.aspect; }
  cw /= p.zoom; ch /= p.zoom;
  const maxX = (rw - cw) / 2, maxY = (rh - ch) / 2;
  const cxp = rw / 2 + Math.max(-maxX, Math.min(maxX, p.panX * rw));
  const cyp = rh / 2 + Math.max(-maxY, Math.min(maxY, p.panY * rh));
  return { x: cxp - cw / 2, y: cyp - ch / 2, w: cw, h: ch };
}

export async function rotatedCanvas(blob: Blob, rotate: number): Promise<HTMLCanvasElement> {
  const d = await decode(blob);
  const q = ((rotate % 360) + 360) % 360;
  const swap = q === 90 || q === 270;
  const c = mk(swap ? d.h : d.w, swap ? d.w : d.h);
  const g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((q * Math.PI) / 180);
  g.drawImage(d.draw, -d.w / 2, -d.h / 2);
  d.close();
  return c;
}

export async function applyEdit(blob: Blob, p: EditParams): Promise<Processed> {
  const rc = await rotatedCanvas(blob, p.rotate);
  const r = cropRect(rc.width, rc.height, p);
  const out = mk(r.w, r.h);
  out.getContext('2d')!.drawImage(rc, r.x, r.y, r.w, r.h, 0, 0, out.width, out.height);
  const alpha = detectAlpha(rc) || blob.type === 'image/png' || blob.type === 'image/webp';
  const b = await toBlob(out, alpha ? 'image/png' : 'image/jpeg', 0.92);
  return processImage(b);
}

// ---- Object-URL cache with ref counting -----------------------------------------------------
const urls = new Map<string, { url: string; refs: number }>();
export function retainUrl(key: string, blob: Blob): string {
  const e = urls.get(key);
  if (e) { e.refs++; return e.url; }
  const url = URL.createObjectURL(blob);
  urls.set(key, { url, refs: 1 });
  return url;
}
export function releaseUrl(key: string) {
  const e = urls.get(key);
  if (!e) return;
  if (--e.refs <= 0) setTimeout(() => { const x = urls.get(key); if (x && x.refs <= 0) { URL.revokeObjectURL(x.url); urls.delete(key); } }, 3000);
}
