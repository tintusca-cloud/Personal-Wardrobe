import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { db } from './schema';
import { seedIfEmpty } from './seed';
import { setSetting } from './hooks';

export const BACKUP_FORMAT = 'wardrobe-backup';
export const BACKUP_VERSION = 1;
const ext = (b: Blob) => (b.type.includes('png') ? 'png' : b.type.includes('webp') ? 'webp' : 'jpg');
const mime = (name: string) => (name.endsWith('png') ? 'image/png' : name.endsWith('webp') ? 'image/webp' : 'image/jpeg');
const buf = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

/** Builds a ZIP: data.json (structured records) + images/* (original blobs, no re-encoding). */
export async function exportBackup(): Promise<{ blob: Blob; filename: string; counts: Record<string, number> }> {
  const files: Record<string, Uint8Array> = {};
  const images = await db.images.toArray();
  const imageMeta = [];
  for (const im of images) {
    const f = `images/${im.id}.full.${ext(im.full)}`, t = `images/${im.id}.thumb.${ext(im.thumb)}`;
    files[f] = await buf(im.full); files[t] = await buf(im.thumb);
    imageMeta.push({ id: im.id, itemId: im.itemId, order: im.order, w: im.w, h: im.h, hasAlpha: im.hasAlpha, full: f, thumb: t });
  }
  const previews = await db.previews.toArray();
  const previewMeta = [];
  for (const p of previews) { const f = `previews/${p.id}.${ext(p.blob)}`; files[f] = await buf(p.blob); previewMeta.push({ id: p.id, file: f }); }
  const trips = await db.trips.toArray();
  const tripMeta = [];
  for (const t of trips) {
    const { cover, ...rest } = t; let file: string | undefined;
    if (cover) { file = `covers/${t.id}.${ext(cover)}`; files[file] = await buf(cover); }
    tripMeta.push({ ...rest, coverFile: file });
  }
  const data = {
    format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(),
    items: await db.items.toArray(), categories: await db.categories.toArray(), brands: await db.brands.toArray(),
    colors: await db.colors.toArray(), materials: await db.materials.toArray(), locations: await db.locations.toArray(),
    occasions: await db.occasions.toArray(), outfits: await db.outfits.toArray(),
    settings: (await db.settings.toArray()).filter((s) => !['lastBackup'].includes(s.key)),
    images: imageMeta, previews: previewMeta, trips: tripMeta,
  };
  files['data.json'] = strToU8(JSON.stringify(data));
  const zipped = zipSync(files, { level: 0 }); // images are already compressed
  await setSetting('lastBackup', Date.now());
  const d = new Date();
  return {
    blob: new Blob([zipped as BlobPart], { type: 'application/zip' }),
    filename: `wardrobe-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.zip`,
    counts: { items: data.items.length, images: images.length, outfits: data.outfits.length, trips: trips.length },
  };
}

export interface ParsedBackup { data: any; files: Record<string, Uint8Array>; summary: { items: number; outfits: number; images: number; trips: number; exportedAt: string } }

/** Validates structure before anything is written. Throws a human-readable Error. */
export async function parseBackup(file: Blob): Promise<ParsedBackup> {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(await buf(file)); } catch { throw new Error('This file is not a valid WARDROBE backup (could not open the ZIP).'); }
  if (!files['data.json']) throw new Error('Backup is missing data.json – it may be incomplete or from another app.');
  let data: any;
  try { data = JSON.parse(strFromU8(files['data.json'])); } catch { throw new Error('Backup data.json is corrupted.'); }
  if (data.format !== BACKUP_FORMAT) throw new Error('This is not a WARDROBE backup file.');
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION) throw new Error('This backup was made by a newer version of the app. Update the app first.');
  for (const k of ['items', 'categories', 'locations', 'occasions', 'outfits', 'images']) if (!Array.isArray(data[k])) throw new Error(`Backup is damaged (missing "${k}").`);
  for (const im of data.images) if (!files[im.full] || !files[im.thumb]) throw new Error('Backup is incomplete: some image files are missing.');
  return { data, files, summary: { items: data.items.length, outfits: data.outfits.length, images: data.images.length, trips: (data.trips ?? []).length, exportedAt: data.exportedAt } };
}

export async function importBackup(p: ParsedBackup, mode: 'merge' | 'replace') {
  const { data, files } = p;
  const blob = (path: string) => new Blob([files[path] as BlobPart], { type: mime(path) });
  const images = data.images.map((m: any) => ({ id: m.id, itemId: m.itemId, order: m.order, w: m.w, h: m.h, hasAlpha: m.hasAlpha, full: blob(m.full), thumb: blob(m.thumb) }));
  const previews = (data.previews ?? []).filter((m: any) => files[m.file]).map((m: any) => ({ id: m.id, blob: blob(m.file) }));
  const trips = (data.trips ?? []).map(({ coverFile, ...t }: any) => ({ ...t, ...(coverFile && files[coverFile] ? { cover: blob(coverFile) } : {}) }));
  const tables = [db.items, db.images, db.categories, db.brands, db.colors, db.materials, db.locations, db.occasions, db.outfits, db.previews, db.settings, db.trips];
  const stats = { added: 0, skipped: 0 };
  await db.transaction('rw', tables, async () => {
    if (mode === 'replace') {
      await Promise.all(tables.map((t) => t.clear()));
      await db.items.bulkAdd(data.items); await db.images.bulkAdd(images); await db.categories.bulkAdd(data.categories);
      await db.brands.bulkAdd(data.brands ?? []); await db.colors.bulkAdd(data.colors ?? []); await db.materials.bulkAdd(data.materials ?? []);
      await db.locations.bulkAdd(data.locations); await db.occasions.bulkAdd(data.occasions); await db.outfits.bulkAdd(data.outfits);
      await db.previews.bulkAdd(previews); await db.settings.bulkPut(data.settings ?? []); await db.trips.bulkAdd(trips);
      stats.added = data.items.length + data.outfits.length;
      return;
    }
    // MERGE: keep everything already here; add records whose id is new. Brands/materials dedupe by normalised name.
    const brandMap = new Map<string, string>();
    for (const b of data.brands ?? []) { const ex = await db.brands.where('key').equals(b.key).first(); if (ex) brandMap.set(b.id, ex.id); else { await db.brands.add(b); } }
    const matMap = new Map<string, string>();
    for (const m of data.materials ?? []) { const ex = await db.materials.where('key').equals(m.key).first(); if (ex) matMap.set(m.id, ex.id); else await db.materials.add(m); }
    for (const t of ['categories', 'colors', 'locations', 'occasions'] as const)
      for (const r of data[t] ?? []) if (!(await db[t].get(r.id))) await db[t].add(r);
    const newItems: string[] = [];
    for (const it of data.items) {
      if (await db.items.get(it.id)) { stats.skipped++; continue; }
      if (it.brandId && brandMap.has(it.brandId)) it.brandId = brandMap.get(it.brandId);
      it.materials = (it.materials ?? []).map((m: any) => ({ ...m, materialId: matMap.get(m.materialId) ?? m.materialId }));
      await db.items.add(it); newItems.push(it.id); stats.added++;
    }
    const ns = new Set(newItems);
    await db.images.bulkPut(images.filter((i: any) => ns.has(i.itemId)));
    for (const t of trips) if (!(await db.trips.get(t.id))) { await db.trips.add(t); stats.added++; } else stats.skipped++;
    for (const o of data.outfits) {
      if (await db.outfits.get(o.id)) { stats.skipped++; continue; }
      await db.outfits.add(o); stats.added++;
      const pv = previews.find((x: any) => x.id === o.id); if (pv) await db.previews.put(pv);
    }
  });
  await seedIfEmpty();
  return stats;
}
