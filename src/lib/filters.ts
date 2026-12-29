import type { Item } from '../db/schema';

export interface Filters { q: string; categoryId?: string; subcategoryId?: string; brands: string[]; sizes: string[]; materials: string[]; colors: string[]; locations: string[]; seasons: string[] }
export const emptyFilters = (): Filters => ({ q: '', brands: [], sizes: [], materials: [], colors: [], locations: [], seasons: [] });
export type Sort = 'new' | 'old' | 'brand' | 'name';

export interface Names { brand: (id?: string) => string; cat: (id?: string) => string; loc: (id?: string) => string; color: (id: string) => string; mat: (id: string) => string }

export function searchText(i: Item, n: Names) {
  return [i.name, n.brand(i.brandId), n.cat(i.categoryId), n.cat(i.subcategoryId), n.loc(i.locationId), i.notes, i.size, ...i.colorIds.map(n.color), ...i.materials.map((m) => n.mat(m.materialId))].join(' ').toLowerCase();
}
const any = (sel: string[], vals: (string | undefined)[]) => !sel.length || vals.some((v) => v && sel.includes(v));

export function applyFilters(items: Item[], f: Filters, sort: Sort, n: Names): Item[] {
  const t = f.q.trim().toLowerCase();
  const out = items.filter((i) =>
    (!f.categoryId || i.categoryId === f.categoryId) && (!f.subcategoryId || i.subcategoryId === f.subcategoryId) &&
    any(f.brands, [i.brandId]) && any(f.sizes, [i.size]) && any(f.locations, [i.locationId]) && any(f.seasons, i.seasons) &&
    any(f.colors, i.colorIds) && any(f.materials, i.materials.map((m) => m.materialId)) &&
    (!t || t.split(/\s+/).every((w) => searchText(i, n).includes(w))));
  const label = (i: Item) => (i.name || n.cat(i.subcategoryId ?? i.categoryId)).toLowerCase();
  return out.sort((a, b) =>
    sort === 'new' ? b.createdAt - a.createdAt : sort === 'old' ? a.createdAt - b.createdAt :
    sort === 'brand' ? n.brand(a.brandId).localeCompare(n.brand(b.brandId)) || label(a).localeCompare(label(b)) : label(a).localeCompare(label(b)));
}
export const activeCount = (f: Filters) => f.brands.length + f.sizes.length + f.materials.length + f.colors.length + f.locations.length + f.seasons.length;
