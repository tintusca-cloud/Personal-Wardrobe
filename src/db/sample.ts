import { db } from './schema';
import type { Item } from './schema';
import { processImage } from '../lib/image';
import { getOrCreateBrand, getOrCreateMaterial } from './repo';
import { uid } from '../lib/util';
import { autoLayout, loadPieceMeta, renderPreview } from '../lib/outfit';

// Simple transparent-background garment illustrations (drawn as SVG, rasterised to PNG with alpha).
const G: Record<string, (c: string) => string> = {
  tee: (c) => `<path d="M120 60 L80 80 L30 130 L65 165 L100 140 L100 340 L300 340 L300 140 L335 165 L370 130 L320 80 L280 60 Q200 110 120 60Z" fill="${c}"/>`,
  shirt: (c) => `<path d="M125 55 L75 80 L25 280 L70 292 L105 170 L105 345 L295 345 L295 170 L330 292 L375 280 L325 80 L275 55 L200 100Z" fill="${c}"/><path d="M200 100 V345" stroke="#0002" stroke-width="3"/>`,
  sweater: (c) => `<path d="M125 55 Q200 80 275 55 L330 90 L385 290 L335 305 L300 180 L300 345 L100 345 L100 180 L65 305 L15 290 L70 90Z" fill="${c}"/><path d="M100 330 H300" stroke="#0002" stroke-width="10"/>`,
  trousers: (c) => `<path d="M110 40 H290 L318 350 H225 L200 130 L175 350 H82Z" fill="${c}"/>`,
  jeans: (c) => `<path d="M110 40 H290 L322 350 H228 L200 120 L172 350 H78Z" fill="${c}"/><path d="M110 70 H290" stroke="#fff4" stroke-width="3"/>`,
  dress: (c) => `<path d="M150 30 L170 30 L200 90 L230 30 L250 30 L262 150 L330 350 H70 L138 150Z" fill="${c}"/>`,
  coat: (c) => `<path d="M120 40 L70 70 L40 330 L90 340 L100 160 L100 350 L300 350 L300 160 L310 340 L360 330 L330 70 L280 40 L200 130Z" fill="${c}"/><path d="M200 130 V350" stroke="#0003" stroke-width="3"/>`,
  sneaker: (c) => `<path d="M40 230 Q60 200 100 190 L130 150 Q170 190 230 195 L330 215 Q370 225 370 260 V275 H40Z" fill="${c}"/><rect x="40" y="262" width="330" height="22" rx="8" fill="#f3f0ea"/>`,
  bag: (c) => `<path d="M130 130 Q130 50 200 50 Q270 50 270 130" fill="none" stroke="${c}" stroke-width="14"/><path d="M80 130 H320 L340 330 H60Z" fill="${c}"/>`,
  skirt: (c) => `<path d="M130 50 H270 L340 330 H60Z" fill="${c}"/>`,
};
const SAMPLES: { n: string; g: keyof typeof G; col: string; colorId: string; brand: string; cat: string; sub: string; size: string; loc: string; mat: [string, number][]; season: string[] }[] = [
  { n: 'Boxy cotton tee', g: 'tee', col: '#F1EEE6', colorId: 'col_cream', brand: 'COS', cat: 'tops', sub: 't_shirts', size: 'M', loc: 'london', mat: [['Cotton', 100]], season: ['Summer'] },
  { n: 'Poplin shirt', g: 'shirt', col: '#BCD0E6', colorId: 'col_light_blue', brand: 'Arket', cat: 'tops', sub: 'shirts', size: 'S', loc: 'milan', mat: [['Cotton', 100]], season: ['Spring', 'Summer'] },
  { n: 'Merino crew jumper', g: 'sweater', col: '#7B6A58', colorId: 'col_brown', brand: 'Massimo Dutti', cat: 'knitwear', sub: 'sweaters', size: 'M', loc: 'london', mat: [['Merino wool', 100]], season: ['Autumn', 'Winter'] },
  { n: 'Pleated trousers', g: 'trousers', col: '#3A3A3A', colorId: 'col_charcoal', brand: 'COS', cat: 'bottoms', sub: 'trousers', size: 'UK 10', loc: 'london', mat: [['Wool', 70], ['Polyester', 30]], season: ['Autumn', 'Winter'] },
  { n: 'Straight-leg jeans', g: 'jeans', col: '#4C6A93', colorId: 'col_blue', brand: 'Levi’s', cat: 'bottoms', sub: 'jeans', size: 'W28 L30', loc: 'milan', mat: [['Cotton', 100]], season: ['All-season'] },
  { n: 'Slip dress', g: 'dress', col: '#6E2233', colorId: 'col_burgundy', brand: 'Arket', cat: 'dresses_and_jumpsuits', sub: 'dresses', size: 'S', loc: 'milan', mat: [['Silk', 100]], season: ['Summer'] },
  { n: 'Wool overcoat', g: 'coat', col: '#B78A56', colorId: 'col_camel', brand: 'Massimo Dutti', cat: 'outerwear', sub: 'coats', size: 'M', loc: 'london', mat: [['Wool', 80], ['Cashmere', 20]], season: ['Winter'] },
  { n: 'Leather trainers', g: 'sneaker', col: '#FBFAF7', colorId: 'col_white', brand: 'Common Projects', cat: 'shoes', sub: 'trainers', size: 'EU 38', loc: 'milan', mat: [['Leather', 100]], season: ['All-season'] },
  { n: 'Structured tote', g: 'bag', col: '#1b1b1b', colorId: 'col_black', brand: 'Arket', cat: 'bags', sub: 'tote_bags', size: 'One size', loc: 'london', mat: [['Leather', 100]], season: ['All-season'] },
  { n: 'Satin midi skirt', g: 'skirt', col: '#CDB89A', colorId: 'col_beige', brand: 'COS', cat: 'bottoms', sub: 'skirts', size: 'XS', loc: 'elsewhere', mat: [['Viscose', 100]], season: ['Spring', 'Summer'] },
];

async function raster(svgInner: string): Promise<Blob> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800"><g filter="url(#s)">${svgInner}</g><defs><filter id="s"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity=".12"/></filter></defs></svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 800;
  c.getContext('2d')!.drawImage(img, 0, 0);
  return new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
}

export async function loadSampleData() {
  if (await db.items.filter((i) => !!i.sample).count()) return;
  const ids: string[] = [];
  for (const s of SAMPLES) {
    const p = await processImage(await raster(G[s.g](s.col)));
    const brand = await getOrCreateBrand(s.brand);
    const mats = [];
    for (const [m, pct] of s.mat) mats.push({ materialId: (await getOrCreateMaterial(m))!.id, percent: pct });
    const id = uid(), imgId = uid(), now = Date.now() - ids.length * 1000;
    const item: Item = { id, name: s.n, categoryId: s.cat === 'knitwear' ? 'cat_tops' : 'cat_' + s.cat, subcategoryId: `cat_${s.cat}__${s.sub}`, brandId: brand?.id, size: s.size, colorIds: [s.colorId], materials: mats, locationId: 'loc_' + s.loc, seasons: s.season, archived: ids.length >= 9 ? 1 : 0, archivedAt: ids.length >= 9 ? now : undefined, archiveReason: ids.length >= 9 ? (ids.length === 9 ? 'Not wearing it this season' : 'No longer my style') : undefined, mainImageId: imgId, createdAt: now, updatedAt: now, sample: true };
    await db.transaction('rw', db.items, db.images, async () => { await db.items.add(item); await db.images.add({ id: imgId, itemId: id, order: 0, ...p }); });
    ids.push(id);
  }
  // Sample outfits (rendered into real previews)
  const cats = new Map((await db.categories.toArray()).map((c) => [c.id, c.name]));
  const all = await db.items.toArray(); const byName = (n: string) => all.find((i) => i.name === n)!.id;
  const looks: [string, string[], string[]][] = [
    ['Weekend in Milan', ['Boxy cotton tee', 'Straight-leg jeans', 'Leather trainers'], ['occ_weekend', 'occ_everyday']],
    ['Office, autumn', ['Poplin shirt', 'Pleated trousers', 'Wool overcoat'], ['occ_work_office', 'occ_business_casual']],
    ['Dinner', ['Slip dress', 'Wool overcoat', 'Leather trainers'], ['occ_dinner', 'occ_date_night']],
  ];
  for (const [name, names, occ] of looks) {
    const base = names.map((n, i) => ({ itemId: byName(n), x: 500, y: 600, scale: 1, rotation: 0, z: i }));
    const meta = await loadPieceMeta(base.map((p) => p.itemId));
    const pieces = autoLayout(base, meta, (id) => cats.get(all.find((i) => i.id === id)!.categoryId) ?? '');
    const oid = uid(); const now = Date.now();
    await db.outfits.add({ id: oid, name, occasionIds: occ, seasons: [], favorite: name === 'Dinner' ? 1 : 0, pieces, createdAt: now, updatedAt: now, sample: true });
    await db.previews.put({ id: oid, blob: await renderPreview(pieces, meta) });
  }
  const milan = await db.outfits.filter((o) => o.name === 'Weekend in Milan').first();
  const d = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  await db.trips.add({ id: uid(), name: 'Milan weekend', destination: 'Milan, Italy', startDate: d(30), endDate: d(33), sample: true, createdAt: Date.now(), updatedAt: Date.now(),
    itemIds: ['Boxy cotton tee', 'Straight-leg jeans', 'Leather trainers', 'Poplin shirt', 'Slip dress'].map(byName), packed: ['Boxy cotton tee', 'Leather trainers'].map(byName), outfitIds: milan ? [milan.id] : [] });
}
export async function removeSampleData() {
  const items = await db.items.filter((i) => !!i.sample).primaryKeys();
  await db.transaction('rw', db.items, db.images, db.outfits, db.previews, db.trips, async () => {
    for (const id of items) await db.images.where('itemId').equals(id).delete();
    await db.items.bulkDelete(items);
    await db.trips.filter((t) => !!t.sample).delete();
    const os = await db.outfits.filter((o) => !!o.sample).primaryKeys();
    await db.outfits.bulkDelete(os); await db.previews.bulkDelete(os);
  });
}
