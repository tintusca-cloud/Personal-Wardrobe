import { db } from './schema';
import type { Category, ColorRec, LocationRec, Occasion } from './schema';

export const UNSPECIFIED = 'loc_unspecified';
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// [id, name, [[subId, subName], ...]] – ids are stable so renames/migrations never detach items.
const T = (root: string, names: string[]) => names.map((n) => [`${root}__${slug(n)}`, n] as [string, string]);
const TREE: [string, string, [string, string][]][] = [
  ['cat_tops', 'Upper body', [
    ...T('cat_tops', ['T-shirts', 'Tank tops', 'Shirts', 'Blouses', 'Long-sleeve tops']),
    ['cat_knitwear__sweaters', 'Jumpers'], ['cat_knitwear__cardigans', 'Cardigans'], ['cat_knitwear__turtlenecks', 'Turtlenecks'], ['cat_knitwear__hoodies', 'Hoodies'], ['cat_knitwear__sweatshirts', 'Sweatshirts'],
    ...T('cat_tops', ['Other tops'])]],
  ['cat_bottoms', 'Lower body', T('cat_bottoms', ['Trousers', 'Jeans', 'Shorts', 'Skirts', 'Leggings'])],
  ['cat_dresses_and_jumpsuits', 'Dresses and jumpsuits', T('cat_dresses_and_jumpsuits', ['Dresses', 'Jumpsuits', 'Playsuits'])],
  ['cat_outerwear', 'Outerwear', T('cat_outerwear', ['Blazers', 'Jackets', 'Coats', 'Trench coats', 'Puffer jackets', 'Vests'])],
  ['cat_shoes', 'Shoes', T('cat_shoes', ['Trainers', 'Boots', 'Loafers', 'Flats', 'Heels', 'Sandals'])],
  ['cat_bags', 'Bags', T('cat_bags', ['Handbags', 'Shoulder bags', 'Crossbody bags', 'Tote bags', 'Backpacks'])],
  ['cat_accessories', 'Accessories', T('cat_accessories', ['Belts', 'Scarves', 'Hats', 'Jewellery', 'Sunglasses', 'Other accessories'])],
  ['cat_undergarments', 'Undergarments', T('cat_undergarments', ['Socks', 'Bras', 'Underwear', 'Other'])],
  ['cat_other', 'Other', T('cat_other', ['Activewear', 'Swimwear', 'Loungewear', 'Other clothing'])],
];
export const defaultCategories = (): Category[] => {
  const out: Category[] = [];
  TREE.forEach(([id, name, subs], i) => {
    out.push({ id, name, parentId: null, order: i });
    subs.forEach(([sid, sname], j) => out.push({ id: sid, name: sname, parentId: id, order: j }));
  });
  return out;
};
export const defaultLocations = (): LocationRec[] =>
  ['London', 'Milan', 'Elsewhere', 'Unspecified'].map((name, order) => ({ id: 'loc_' + slug(name), name, order, system: name === 'Unspecified' }));
export const defaultOccasions = (): Occasion[] =>
  ['Everyday', 'Work / Office', 'Business casual', 'Formal / Business', 'Dinner', 'Date night', 'Weekend', 'Travel', 'Holiday', 'Party / Going out', 'Special occasion', 'Sport / Activewear']
    .map((name, order) => ({ id: 'occ_' + slug(name), name, order }));
export const defaultColors = (): ColorRec[] =>
  ([['Black', '#1b1b1b'], ['White', '#fbfaf7'], ['Cream', '#efe6d2'], ['Beige', '#cdb89a'], ['Camel', '#b78a56'], ['Brown', '#6b4a32'],
    ['Grey', '#9a9a98'], ['Charcoal', '#4a4a4a'], ['Navy', '#1f2c4a'], ['Blue', '#3f6bb0'], ['Light blue', '#a9c4e0'], ['Green', '#4d7a55'],
    ['Olive', '#76774a'], ['Red', '#b3342b'], ['Burgundy', '#6e2233'], ['Pink', '#e2a5b0'], ['Yellow', '#e3c34b'], ['Orange', '#d57b34'],
    ['Purple', '#7a5a96'], ['Silver', '#c4c6c9'], ['Gold', '#c3a34f']] as const)
    .map(([name, hex], order) => ({ id: 'col_' + slug(name), name, hex, order, custom: false }));

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter', 'All-season'];
export const ARCHIVE_REASONS = ['No longer my style', 'Does not currently fit', 'Not wearing it this season', 'Keeping for sentimental reasons', 'Not currently using it', 'Other'];

/** Idempotent: inserts defaults only when the tables are empty (first launch). */
export async function seedIfEmpty() {
  await db.transaction('rw', [db.categories, db.locations, db.occasions, db.colors, db.settings], async () => {
    if ((await db.categories.count()) === 0) await db.categories.bulkAdd(defaultCategories());
    if ((await db.locations.count()) === 0) await db.locations.bulkAdd(defaultLocations());
    if ((await db.occasions.count()) === 0) await db.occasions.bulkAdd(defaultOccasions());
    if ((await db.colors.count()) === 0) await db.colors.bulkAdd(defaultColors());
    if (!(await db.settings.get('createdAt'))) await db.settings.put({ key: 'createdAt', value: Date.now() });
    if (!(await db.locations.get(UNSPECIFIED))) await db.locations.put({ id: UNSPECIFIED, name: 'Unspecified', order: 99, system: true });
  });
}
