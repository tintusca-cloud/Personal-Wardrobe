import { db } from './schema';
import type { Trip } from './schema';
import { duplicateOutfit, deleteOutfit } from './repo';
import { tidy, uid } from '../lib/util';

export interface TripInput { name: string; destination?: string; startDate?: string; endDate?: string; cover?: Blob | null }

export async function saveTrip(id: string | undefined, v: TripInput): Promise<string> {
  const prev = id ? await db.trips.get(id) : undefined; const now = Date.now();
  const t: Trip = {
    id: prev?.id ?? uid(), name: tidy(v.name), destination: tidy(v.destination ?? '') || undefined, startDate: v.startDate || undefined, endDate: v.endDate || undefined,
    cover: v.cover === null ? undefined : v.cover ?? prev?.cover, itemIds: prev?.itemIds ?? [], packed: prev?.packed ?? [], outfitIds: prev?.outfitIds ?? [],
    createdAt: prev?.createdAt ?? now, updatedAt: now, sample: prev?.sample, archived: prev?.archived,
  };
  await db.trips.put(t); return t.id;
}

const uniq = (a: string[]) => [...new Set(a)];
export async function setTripItem(tripId: string, itemId: string, on: boolean) {
  await db.trips.where('id').equals(tripId).modify((t) => {
    t.itemIds = on ? uniq([...t.itemIds, itemId]) : t.itemIds.filter((x) => x !== itemId);
    if (!on) t.packed = t.packed.filter((x) => x !== itemId);
    t.updatedAt = Date.now();
  });
}
export const togglePacked = (tripId: string, itemId: string) =>
  db.trips.where('id').equals(tripId).modify((t) => { t.packed = t.packed.includes(itemId) ? t.packed.filter((x) => x !== itemId) : [...t.packed, itemId]; });

/** Adds an outfit to a trip and merges its clothing into the trip's list (no duplicates). */
export async function attachOutfit(tripId: string, outfitId: string, createdForTrip = false) {
  const o = await db.outfits.get(outfitId); if (!o) return;
  await db.transaction('rw', db.trips, db.outfits, async () => {
    await db.trips.where('id').equals(tripId).modify((t) => {
      t.outfitIds = uniq([...t.outfitIds, outfitId]);
      t.itemIds = uniq([...t.itemIds, ...o.pieces.map((p) => p.itemId)]);
      t.updatedAt = Date.now();
    });
    if (createdForTrip) await db.outfits.update(outfitId, { tripId });
  });
}
/** Removes an outfit from a trip. Outfits made for the trip are deleted; saved outfits from the lookbook are kept. */
export async function detachOutfit(tripId: string, outfitId: string) {
  const o = await db.outfits.get(outfitId);
  await db.trips.where('id').equals(tripId).modify((t) => { t.outfitIds = t.outfitIds.filter((x) => x !== outfitId); });
  if (o?.tripId === tripId) await deleteOutfit(outfitId);
}

export async function duplicateTrip(id: string): Promise<string | undefined> {
  const t = await db.trips.get(id); if (!t) return;
  const nid = uid(); const outfitIds: string[] = [];
  for (const oid of t.outfitIds) {
    const o = await db.outfits.get(oid); if (!o) continue;
    if (o.tripId === id) { const c = await duplicateOutfit(oid); if (c) { await db.outfits.update(c, { tripId: nid, name: o.name }); outfitIds.push(c); } }
    else outfitIds.push(oid);
  }
  await db.trips.add({ ...t, id: nid, name: t.name + ' (copy)', packed: [], archived: false, outfitIds, createdAt: Date.now(), updatedAt: Date.now(), sample: undefined });
  return nid;
}
export const setTripArchived = (id: string, archived: boolean) => db.trips.update(id, { archived, updatedAt: Date.now() });
export async function deleteTrip(id: string) {
  const t = await db.trips.get(id); if (!t) return;
  for (const oid of t.outfitIds) if ((await db.outfits.get(oid))?.tripId === id) await deleteOutfit(oid);
  await db.trips.delete(id);
}
