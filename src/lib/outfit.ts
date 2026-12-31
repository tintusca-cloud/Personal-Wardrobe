import { db } from '../db/schema';
import type { Item, OutfitPiece } from '../db/schema';
import { createStore } from './store';
import { listJoin } from './util';
import { tr } from './i18n';
import { PHOTO_BOX, drawWarped } from './fit';
import { modelSrc } from './models';

export const CW = 1000, CH = 1250, BOX = 420;
export const baseSize = (w: number, h: number) => (w >= h ? { w: BOX, h: (BOX * h) / w } : { w: (BOX * w) / h, h: BOX });

// Canvas draft lives in a global store so switching tabs does not lose work.
export const draft = createStore<{ pieces: OutfitPiece[]; editingId?: string }>({ pieces: [] });
export const addPiece = (pieces: OutfitPiece[], itemId: string): OutfitPiece[] => {
  const n = pieces.length;
  return [...pieces, { itemId, x: 500 + ((n * 90) % 300) - 150, y: 520 + ((n * 150) % 500) - 250, scale: 1, rotation: 0, z: n }];
};

export interface Meta { w: number; h: number; imageId?: string; item?: Item }
export async function loadPieceMeta(itemIds: string[]): Promise<Map<string, Meta>> {
  const out = new Map<string, Meta>();
  for (const it of await db.items.bulkGet(itemIds)) {
    if (!it) continue;
    const im = (it.mainImageId ? await db.images.get(it.mainImageId) : undefined) ?? (await db.images.where('itemId').equals(it.id).first());
    if (im) out.set(it.id, { w: im.w, h: im.h, imageId: im.id, item: it });
  }
  return out;
}

type Region = [number, number, number, number];
const REGION: Record<string, { r: Region; z: number }> = {
  top: { r: [250, 40, 750, 500], z: 3 }, bottom: { r: [250, 470, 750, 980], z: 2 }, shoes: { r: [250, 960, 750, 1220], z: 1 },
  outer: { r: [20, 100, 330, 800], z: 0 }, bags: { r: [680, 520, 990, 920], z: 4 }, acc: { r: [680, 60, 990, 480], z: 5 },
};
const groupOf = (n: string) => { n = n.toLowerCase(); return /outer/.test(n) ? 'outer' : /bottom/.test(n) ? 'bottom' : /shoe/.test(n) ? 'shoes' : /bag/.test(n) ? 'bags' : /access/.test(n) ? 'acc' : 'top'; };

/** Flat-lay arrangement: pieces grouped by category into regions of the board. */
export function autoLayout(pieces: OutfitPiece[], meta: Map<string, Meta>, rootName: (id: string) => string): OutfitPiece[] {
  const groups = new Map<string, OutfitPiece[]>();
  for (const p of pieces) { const g = groupOf(rootName(p.itemId)); groups.set(g, [...(groups.get(g) ?? []), p]); }
  const out: OutfitPiece[] = [];
  for (const [g, ps] of groups) {
    const { r: [x0, y0, x1, y1], z } = REGION[g];
    const cols = Math.ceil(Math.sqrt(ps.length)), rows = Math.ceil(ps.length / cols), cw = (x1 - x0) / cols, ch = (y1 - y0) / rows;
    ps.forEach((p, i) => {
      const m = meta.get(p.itemId); const b = m ? baseSize(m.w, m.h) : { w: BOX, h: BOX };
      out.push({ ...p, x: x0 + cw * (i % cols) + cw / 2, y: y0 + ch * Math.floor(i / cols) + ch / 2, scale: +(Math.min(cw / b.w, ch / b.h, 1.25) * 0.98).toFixed(3), rotation: 0, z: z * 10 + i });
    });
  }
  return out.sort((a, b) => a.z - b.z).map((p, i) => ({ ...p, z: i }));
}

export type Shown = OutfitPiece & { sy?: number; f1?: number };

export async function renderPreview(pieces: Shown[], meta: Map<string, Meta>, W = 800, modelId?: string): Promise<Blob> {
  const k = W / CW; const c = document.createElement('canvas'); c.width = W; c.height = CH * k;
  const g = c.getContext('2d')!; g.fillStyle = '#F1EEE8'; g.fillRect(0, 0, c.width, c.height);
  if (modelId) { const img = new Image(); img.src = modelSrc(modelId); await img.decode(); g.drawImage(img, PHOTO_BOX.x * k, 0, PHOTO_BOX.w * k, PHOTO_BOX.h * k); }
  for (const p of [...pieces].sort((a, b) => a.z - b.z)) {
    const m = meta.get(p.itemId); const rec = m?.imageId ? await db.images.get(m.imageId) : undefined; if (!m || !rec) continue;
    const bmp = await createImageBitmap(rec.full); const b = baseSize(m.w, m.h);
    g.save(); g.translate(p.x * k, p.y * k); g.rotate((p.rotation * Math.PI) / 180);
    g.shadowColor = modelId ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.14)'; g.shadowBlur = (modelId ? 5 : 14) * k; g.shadowOffsetY = (modelId ? 2 : 6) * k;
    const dw = b.w * p.scale * k, dh = b.h * (p.sy ?? p.scale) * k; drawWarped(g, bmp, bmp.width, bmp.height, -dw / 2, -dh / 2, dw, dh, p.f1 ?? 1); g.restore(); bmp.close();
  }
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Preview failed'))), 'image/jpeg', 0.88));
}

export function locationWarning(itemIds: string[], items: Map<string, Item | undefined>, locName: (id: string) => string | undefined) {
  const names = [...new Set(itemIds.map((id) => items.get(id)).filter(Boolean).map((i) => locName(i!.locationId)).filter(Boolean) as string[])];
  return names.length > 1 ? tr('This outfit contains items in {places}.', { places: listJoin(names) }) : undefined;
}
