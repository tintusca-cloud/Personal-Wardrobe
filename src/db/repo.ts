import { db } from './schema';
import type { Brand, Item, ItemImage, MaterialRec, Outfit, OutfitPiece } from './schema';
import { normKey, tidy, titleCase, uid } from '../lib/util';
import { UNSPECIFIED } from './seed';
import { tr } from '../lib/i18n';

// ---- Brands / materials (case-insensitive dedupe) ---------------------------------------------
export async function getOrCreateBrand(name: string): Promise<Brand | undefined> {
  const clean = tidy(name);
  if (!clean) return undefined;
  const key = normKey(clean);
  const found = await db.brands.where('key').equals(key).first();
  if (found) return found;
  const b: Brand = { id: uid(), name: clean, key };
  await db.brands.add(b);
  return b;
}
export async function getOrCreateMaterial(name: string): Promise<MaterialRec | undefined> {
  const clean = titleCase(name);
  if (!clean) return undefined;
  const key = normKey(clean);
  const found = await db.materials.where('key').equals(key).first();
  if (found) return found;
  const m: MaterialRec = { id: uid(), name: clean, key };
  await db.materials.add(m);
  return m;
}
export async function renameBrand(id: string, name: string) {
  const clean = tidy(name); const key = normKey(clean);
  const clash = await db.brands.where('key').equals(key).first();
  if (clash && clash.id !== id) { // merge into existing brand
    await db.transaction('rw', db.items, db.brands, async () => {
      await db.items.where('brandId').equals(id).modify({ brandId: clash.id });
      await db.brands.delete(id);
    });
    return 'merged';
  }
  await db.brands.update(id, { name: clean, key });
  return 'renamed';
}
export async function renameMaterial(id: string, name: string) {
  const clean = titleCase(name); const key = normKey(clean);
  const clash = await db.materials.where('key').equals(key).first();
  if (clash && clash.id !== id) {
    await db.transaction('rw', db.items, db.materials, async () => {
      await db.items.toCollection().modify((it) => { it.materials = it.materials.map((m) => (m.materialId === id ? { ...m, materialId: clash.id } : m)); });
      await db.materials.delete(id);
    });
    return 'merged';
  }
  await db.materials.update(id, { name: clean, key });
  return 'renamed';
}

// ---- Items ------------------------------------------------------------------------------------
export interface ItemDraft extends Omit<Item, 'brandId' | 'materials' | 'createdAt' | 'updatedAt' | 'archived' | 'locationId'> {
  brandName: string;
  materialInputs: { name: string; percent?: number }[];
  locationId: string;
  createdAt?: number;
  archived?: 0 | 1; archivedAt?: number; archiveReason?: string;
}
export interface ImageDraft { id: string; full: Blob; thumb: Blob; w: number; h: number; hasAlpha: boolean; dirty: boolean }

export async function saveItem(d: ItemDraft, images: ImageDraft[]): Promise<string> {
  const brand = await getOrCreateBrand(d.brandName);
  const mats = [];
  for (const m of d.materialInputs) {
    const rec = await getOrCreateMaterial(m.name);
    if (rec) mats.push({ materialId: rec.id, ...(m.percent != null && !isNaN(m.percent) ? { percent: m.percent } : {}) });
  }
  const now = Date.now();
  const { brandName, materialInputs, ...rest } = d;
  void brandName; void materialInputs;
  const item: Item = {
    ...rest,
    name: tidy(d.name),
    brandId: brand?.id,
    materials: mats,
    locationId: d.locationId || UNSPECIFIED,
    archived: d.archived ?? 0,
    mainImageId: images.some((i) => i.id === d.mainImageId) ? d.mainImageId : images[0]?.id,
    createdAt: d.createdAt ?? now,
    updatedAt: now,
  };
  await db.transaction('rw', db.items, db.images, async () => {
    const existing = await db.images.where('itemId').equals(item.id).primaryKeys();
    const keep = new Set(images.map((i) => i.id));
    await db.images.bulkDelete(existing.filter((k) => !keep.has(k)));
    const toWrite: ItemImage[] = images
      .map((im, order) => ({ ...im, itemId: item.id, order }))
      .filter((im) => im.dirty || !existing.includes(im.id))
      .map(({ dirty, ...r }) => { void dirty; return r; });
    await db.images.bulkPut(toWrite);
    // keep order of unchanged images up to date
    for (const [order, im] of images.entries()) if (!im.dirty && existing.includes(im.id)) await db.images.update(im.id, { order });
    await db.items.put(item);
  });
  return item.id;
}

export const moveItems = (ids: string[], locationId: string) =>
  db.items.where('id').anyOf(ids).modify({ locationId, updatedAt: Date.now() });
export const archiveItems = (ids: string[], reason?: string) =>
  db.items.where('id').anyOf(ids).modify({ archived: 1, archivedAt: Date.now(), archiveReason: reason || undefined, updatedAt: Date.now() });
export const unarchiveItems = (ids: string[]) =>
  db.items.where('id').anyOf(ids).modify((i) => { i.archived = 0; delete i.archivedAt; delete i.archiveReason; i.updatedAt = Date.now(); });

export async function outfitsUsing(itemId: string) {
  return (await db.outfits.toArray()).filter((o) => o.pieces.some((p) => p.itemId === itemId));
}
/** Deleting an item never deletes outfits; outfits keep their preview and show a "removed piece". */
export async function deleteItems(ids: string[]) {
  await db.transaction('rw', db.items, db.images, async () => {
    for (const id of ids) await db.images.where('itemId').equals(id).delete();
    await db.items.bulkDelete(ids);
  });
}

// ---- Categories ------------------------------------------------------------------------------
export async function addCategory(name: string, parentId: string | null) {
  const siblings = await db.categories.where('parentId').equals(parentId ?? '').count().catch(() => 0);
  void siblings;
  const all = (await db.categories.toArray()).filter((c) => c.parentId === parentId);
  const order = all.length ? Math.max(...all.map((c) => c.order)) + 1 : 0;
  await db.categories.add({ id: uid(), name: tidy(name), parentId, order });
}
export async function moveCategory(id: string, dir: -1 | 1) {
  const c = await db.categories.get(id); if (!c) return;
  const sibs = (await db.categories.toArray()).filter((x) => x.parentId === c.parentId).sort((a, b) => a.order - b.order);
  const i = sibs.findIndex((s) => s.id === id), j = i + dir;
  if (j < 0 || j >= sibs.length) return;
  [sibs[i], sibs[j]] = [sibs[j], sibs[i]];
  await db.transaction('rw', db.categories, async () => { for (const [o, s] of sibs.entries()) await db.categories.update(s.id, { order: o }); });
}
export async function categoryUsage(id: string) {
  const c = await db.categories.get(id);
  if (!c) return 0;
  return c.parentId ? db.items.where('subcategoryId').equals(id).count() : db.items.where('categoryId').equals(id).count();
}
/** Delete a category (and its subcategories). Items are reassigned to `reassignTo` (a category id of same level). */
export async function deleteCategory(id: string, reassignTo?: string) {
  const c = await db.categories.get(id); if (!c) return;
  const subs = await db.categories.where('parentId').equals(id).toArray();
  await db.transaction('rw', db.categories, db.items, async () => {
    if (!c.parentId) {
      if (reassignTo) await db.items.where('categoryId').equals(id).modify({ categoryId: reassignTo, subcategoryId: undefined });
      await db.categories.bulkDelete([id, ...subs.map((s) => s.id)]);
    } else {
      await db.items.where('subcategoryId').equals(id).modify({ subcategoryId: reassignTo || undefined });
      await db.categories.delete(id);
    }
  });
}

// ---- Locations / occasions -------------------------------------------------------------------
export async function addNamed(table: 'locations' | 'occasions', name: string) {
  const rows = await db[table].toArray();
  const order = rows.length ? Math.max(...rows.filter((r) => r.id !== UNSPECIFIED).map((r) => r.order), -1) + 1 : 0;
  await db[table].add({ id: uid(), name: tidy(name), order } as never);
}
export async function moveNamed(table: 'locations' | 'occasions', id: string, dir: -1 | 1) {
  const rows = (await db[table].toArray()).sort((a, b) => a.order - b.order);
  const i = rows.findIndex((r) => r.id === id), j = i + dir;
  if (j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await db.transaction('rw', db[table], async () => { for (const [o, r] of rows.entries()) await db[table].update(r.id, { order: o } as never); });
}
export async function deleteLocation(id: string, reassignTo: string) {
  await db.transaction('rw', db.items, db.locations, async () => {
    await db.items.where('locationId').equals(id).modify({ locationId: reassignTo });
    await db.locations.delete(id);
  });
}
export async function deleteOccasion(id: string) {
  await db.transaction('rw', db.outfits, db.occasions, async () => {
    await db.outfits.toCollection().modify((o) => { o.occasionIds = o.occasionIds.filter((x) => x !== id); });
    await db.occasions.delete(id);
  });
}
export async function deleteBrand(id: string) {
  await db.transaction('rw', db.items, db.brands, async () => {
    await db.items.where('brandId').equals(id).modify({ brandId: undefined });
    await db.brands.delete(id);
  });
}
export async function deleteMaterial(id: string) {
  await db.transaction('rw', db.items, db.materials, async () => {
    await db.items.toCollection().modify((i) => { i.materials = i.materials.filter((m) => m.materialId !== id); });
    await db.materials.delete(id);
  });
}
export async function deleteColor(id: string) {
  await db.transaction('rw', db.items, db.colors, async () => {
    await db.items.toCollection().modify((i) => { i.colorIds = i.colorIds.filter((c) => c !== id); });
    await db.colors.delete(id);
  });
}

// ---- Outfits ---------------------------------------------------------------------------------
export interface OutfitMeta { name: string; occasionIds: string[]; seasons: string[]; notes?: string; favorite?: 0 | 1 }
export async function saveOutfit(id: string | undefined, meta: OutfitMeta, pieces: OutfitPiece[], preview: Blob): Promise<string> {
  const now = Date.now();
  const prev = id ? await db.outfits.get(id) : undefined;
  const o: Outfit = {
    id: prev?.id ?? uid(), name: tidy(meta.name) || tr('Untitled outfit'), occasionIds: meta.occasionIds, seasons: meta.seasons,
    notes: meta.notes, favorite: meta.favorite ?? prev?.favorite ?? 0, pieces, createdAt: prev?.createdAt ?? now, updatedAt: now, sample: prev?.sample,
  };
  await db.transaction('rw', db.outfits, db.previews, async () => { await db.outfits.put(o); await db.previews.put({ id: o.id, blob: preview }); });
  return o.id;
}
export async function duplicateOutfit(id: string): Promise<string | undefined> {
  const o = await db.outfits.get(id); const p = await db.previews.get(id);
  if (!o) return;
  const copy: Outfit = { ...o, id: uid(), name: o.name + ' (copy)', favorite: 0, createdAt: Date.now(), updatedAt: Date.now(), pieces: o.pieces.map((x) => ({ ...x })) };
  await db.transaction('rw', db.outfits, db.previews, async () => { await db.outfits.add(copy); if (p) await db.previews.add({ id: copy.id, blob: p.blob }); });
  return copy.id;
}
export const deleteOutfit = (id: string) => db.transaction('rw', db.outfits, db.previews, async () => { await db.outfits.delete(id); await db.previews.delete(id); });
export const toggleFavorite = async (id: string) => { const o = await db.outfits.get(id); if (o) await db.outfits.update(id, { favorite: o.favorite ? 0 : 1 }); };
