import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, TABLES } from './schema';
import { seedIfEmpty } from './seed';
import { exportBackup, importBackup, parseBackup } from './backup';
import { archiveItems, deleteItems, getOrCreateBrand, saveItem, saveOutfit, outfitsUsing, unarchiveItems, moveItems } from './repo';
import { attachOutfit, saveTrip, setTripItem } from './trips';

const blob = (s: string, type = 'image/png') => new Blob([s], { type });
async function addItem(id: string, name: string, brand = 'COS') {
  await saveItem({ id, name, categoryId: 'cat_tops', subcategoryId: 'cat_tops__t_shirts', brandName: brand, colorIds: [], materialInputs: [{ name: 'cotton', percent: 100 }], locationId: 'loc_london', seasons: ['Summer'], mainImageId: id + 'i' },
    [{ id: id + 'i', full: blob('FULL-' + id), thumb: blob('THUMB-' + id), w: 10, h: 20, hasAlpha: true, dirty: true }]);
}
beforeEach(async () => { for (const t of TABLES) await db.table(t).clear(); await seedIfEmpty(); });

describe('wardrobe data', () => {
  it('dedupes brands regardless of case/spacing', async () => {
    const a = await getOrCreateBrand('  Arket '); const b = await getOrCreateBrand('ARKET'); const c = await getOrCreateBrand('arket   ');
    expect(a!.id).toBe(b!.id); expect(b!.id).toBe(c!.id); expect(await db.brands.count()).toBe(1);
  });
  it('archive / restore / move keep data and outfits intact; delete keeps outfits', async () => {
    await addItem('a', 'Tee'); await addItem('b', 'Jeans');
    const oid = await saveOutfit(undefined, { name: 'Look', occasionIds: [], seasons: [] }, [{ itemId: 'a', x: 1, y: 2, scale: 1, rotation: 0, z: 0 }, { itemId: 'b', x: 3, y: 4, scale: 1.5, rotation: 30, z: 1 }], blob('P', 'image/jpeg'));
    await moveItems(['a'], 'loc_milan'); expect((await db.items.get('a'))!.locationId).toBe('loc_milan');
    await archiveItems(['a'], 'Not wearing it this season');
    const arch = (await db.items.get('a'))!; expect(arch.archived).toBe(1); expect(arch.archivedAt).toBeTruthy(); expect(arch.locationId).toBe('loc_milan');
    expect(await db.images.where('itemId').equals('a').count()).toBe(1); expect((await outfitsUsing('a')).length).toBe(1);
    await unarchiveItems(['a']); expect((await db.items.get('a'))!.archived).toBe(0);
    await deleteItems(['b']); const o = (await db.outfits.get(oid))!; expect(o.pieces.length).toBe(2); expect(o.pieces[1].scale).toBe(1.5);
  });
  it('trips: outfit clothes join the trip without duplicates', async () => {
    await addItem('a', 'Tee'); await addItem('b', 'Jeans');
    const t = await saveTrip(undefined, { name: 'Milan' }); await setTripItem(t, 'a', true); await setTripItem(t, 'a', true);
    const oid = await saveOutfit(undefined, { name: 'L', occasionIds: [], seasons: [] }, [{ itemId: 'a', x: 0, y: 0, scale: 1, rotation: 0, z: 0 }, { itemId: 'b', x: 0, y: 0, scale: 1, rotation: 0, z: 1 }], blob('P'));
    await attachOutfit(t, oid, true); await attachOutfit(t, oid, true);
    const tr = (await db.trips.get(t))!; expect(tr.itemIds.sort()).toEqual(['a', 'b']); expect(tr.outfitIds).toEqual([oid]);
  });
});

describe('backup & restore', () => {
  async function build() {
    await addItem('a', 'Tee'); await addItem('b', 'Jeans', 'Levi’s'); await archiveItems(['b'], 'Other');
    const oid = await saveOutfit(undefined, { name: 'Look', occasionIds: ['occ_dinner'], seasons: ['Winter'], notes: 'n' }, [{ itemId: 'a', x: 11, y: 22, scale: 1.25, rotation: 45, z: 0 }, { itemId: 'b', x: 33, y: 44, scale: 0.8, rotation: -10, z: 1 }], blob('PREVIEW', 'image/jpeg'));
    const t = await saveTrip(undefined, { name: 'Trip', cover: blob('COVER', 'image/jpeg') }); await attachOutfit(t, oid, true); await setTripItem(t, 'a', true);
    return oid;
  }
  it('round-trips everything including image bytes, arrangements and trips (replace)', async () => {
    const oid = await build(); const { blob: zip, counts } = await exportBackup();
    expect(counts).toMatchObject({ items: 2, images: 2, outfits: 1, trips: 1 });
    const parsed = await parseBackup(zip);
    for (const t of TABLES) await db.table(t).clear(); // simulate a wiped phone
    await importBackup(parsed, 'replace');
    expect(await db.items.count()).toBe(2); expect((await db.items.get('b'))!.archived).toBe(1);
    expect(await (await db.images.get('ai'))!.full.text()).toBe('FULL-a'); expect(await (await db.images.get('bi'))!.thumb.text()).toBe('THUMB-b');
    const o = (await db.outfits.get(oid))!; expect(o.pieces[0]).toMatchObject({ x: 11, y: 22, scale: 1.25, rotation: 45 }); expect(o.occasionIds).toEqual(['occ_dinner']);
    expect(await (await db.previews.get(oid))!.blob.text()).toBe('PREVIEW');
    const t = (await db.trips.toArray())[0]; expect(t.itemIds).toContain('a'); expect(await t.cover!.text()).toBe('COVER');
    expect(await db.brands.count()).toBe(2); expect((await db.locations.count())).toBeGreaterThanOrEqual(4);
  });
  it('merge does not duplicate and does not lose newer local data', async () => {
    await build(); const { blob: zip } = await exportBackup(); const parsed = await parseBackup(zip);
    await addItem('c', 'New local item');
    const r = await importBackup(parsed, 'merge');
    expect(await db.items.count()).toBe(3); expect(await db.outfits.count()).toBe(1); expect(await db.trips.count()).toBe(1); expect(r.added).toBe(0);
    await db.items.delete('a'); await db.images.where('itemId').equals('a').delete(); await importBackup(parsed, 'merge');
    expect(await db.items.get('a')).toBeTruthy(); expect(await db.images.get('ai')).toBeTruthy();
  });
  it('rejects invalid or damaged backups without touching data', async () => {
    await addItem('a', 'Tee');
    await expect(parseBackup(new Blob(['not a zip']))).rejects.toThrow(/not a valid/i);
    const { zipSync, strToU8 } = await import('fflate');
    await expect(parseBackup(new Blob([zipSync({ 'data.json': strToU8('{"format":"other"}') }) as BlobPart]))).rejects.toThrow(/not a WARDROBE/i);
    await expect(parseBackup(new Blob([zipSync({ 'x.txt': strToU8('hi') }) as BlobPart]))).rejects.toThrow(/data\.json/);
    expect(await db.items.count()).toBe(1);
  });
});
