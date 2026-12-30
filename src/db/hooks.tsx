import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './schema';
import type { Brand, Category, ColorRec, Item, LocationRec, MaterialRec, Occasion } from './schema';
import { releaseUrl, retainUrl } from '../lib/image';
import { lang, trName } from '../lib/i18n';

interface Lookups {
  ready: boolean;
  categories: Category[]; roots: Category[]; catById: Map<string, Category>; subsOf: (id: string) => Category[];
  brands: Brand[]; brandById: Map<string, Brand>;
  colors: ColorRec[]; colorById: Map<string, ColorRec>;
  materials: MaterialRec[]; materialById: Map<string, MaterialRec>;
  locations: LocationRec[]; locById: Map<string, LocationRec>;
  occasions: Occasion[]; occById: Map<string, Occasion>;
}
const Ctx = createContext<Lookups>(null as never);
export const useLookups = () => useContext(Ctx);
const by = <T extends { id: string }>(a: T[]) => new Map(a.map((x) => [x.id, x]));
const ord = <T extends { order: number }>(a: T[] | undefined) => [...(a ?? [])].sort((x, y) => x.order - y.order);

export function DataProvider({ children }: { children: ReactNode }) {
  const categories = useLiveQuery(() => db.categories.toArray());
  const brands = useLiveQuery(() => db.brands.toArray());
  const colors = useLiveQuery(() => db.colors.toArray());
  const materials = useLiveQuery(() => db.materials.toArray());
  const locations = useLiveQuery(() => db.locations.toArray());
  const occasions = useLiveQuery(() => db.occasions.toArray());
  const lg = lang.use((x) => x.lang);
  const value = useMemo<Lookups>(() => {
    const nm = <T extends { name: string }>(a: T[] | undefined) => (a ?? []).map((x) => ({ ...x, name: trName(x.name) }));
    const cats = ord(nm(categories));
    const subs = new Map<string, Category[]>();
    cats.forEach((c) => c.parentId && subs.set(c.parentId, [...(subs.get(c.parentId) ?? []), c]));
    const locs = ord(nm(locations));
    return {
      ready: !!(categories && brands && colors && materials && locations && occasions),
      categories: cats, roots: cats.filter((c) => !c.parentId), catById: by(cats), subsOf: (id) => subs.get(id) ?? [],
      brands: [...(brands ?? [])].sort((a, b) => a.name.localeCompare(b.name)), brandById: by(brands ?? []),
      colors: ord(nm(colors)), colorById: by(nm(colors)),
      materials: nm(materials).sort((a, b) => a.name.localeCompare(b.name)), materialById: by(nm(materials)),
      locations: locs, locById: by(locs),
      occasions: ord(nm(occasions)), occById: by(nm(occasions)),
    };
  }, [categories, brands, colors, materials, locations, occasions, lg]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** All items (metadata only – small), live-updated. */
export function useItems(archived?: 0 | 1): Item[] | undefined {
  return useLiveQuery(() => (archived === undefined ? db.items.toArray() : db.items.where('archived').equals(archived).toArray()), [archived]);
}
export const useItem = (id?: string) => useLiveQuery(() => (id ? db.items.get(id) : undefined), [id]);
export const useItemImages = (id?: string) =>
  useLiveQuery(async () => (id ? (await db.images.where('itemId').equals(id).toArray()).sort((a, b) => a.order - b.order) : []), [id]);

/** Resolve a short-lived object URL for a stored image blob (lazy; used by <Img/>). */
export function useBlobUrl(key: string | undefined, loader: () => Promise<Blob | undefined>, enabled = true) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!key || !enabled) return;
    let live = true, held = false;
    loader().then((b) => { if (live && b) { setUrl(retainUrl(key, b)); held = true; } });
    return () => { live = false; if (held) releaseUrl(key); setUrl(undefined); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  return url;
}

export const useSetting = <T,>(key: string, fallback: T): T =>
  (useLiveQuery(async () => (await db.settings.get(key))?.value as T | undefined, [key]) ?? fallback);
export const setSetting = (key: string, value: unknown) => db.settings.put({ key, value });
