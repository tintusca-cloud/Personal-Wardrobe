import Dexie, { type Table } from 'dexie';

export interface Category { id: string; name: string; parentId: string | null; order: number }
export interface Brand { id: string; name: string; key: string; sample?: boolean }
export interface ColorRec { id: string; name: string; hex: string; order: number; custom: boolean }
export interface MaterialRec { id: string; name: string; key: string }
export interface LocationRec { id: string; name: string; order: number; system?: boolean }
export interface Occasion { id: string; name: string; order: number }
export interface MaterialPart { materialId: string; percent?: number }

export interface Item {
  id: string;
  name: string;
  categoryId: string;
  subcategoryId?: string;
  brandId?: string;
  size?: string;
  colorIds: string[];
  materials: MaterialPart[];
  locationId: string;
  seasons: string[];
  notes?: string;
  archived: 0 | 1; // 0/1 (not boolean) so IndexedDB can index it
  archivedAt?: number;
  archiveReason?: string;
  mainImageId?: string;
  createdAt: number;
  updatedAt: number;
  sample?: boolean;
}

export interface ItemImage {
  id: string; itemId: string; order: number;
  full: Blob; thumb: Blob; w: number; h: number; hasAlpha: boolean;
}

/** Position of one wardrobe item on the styling canvas (logical 1000x1250 canvas). */
export interface OutfitPiece { itemId: string; x: number; y: number; scale: number; rotation: number; z: number; flip?: boolean; fits?: Record<string, { dx: number; dy: number; w: number; l: number; rot: number; z?: number }> }

export interface Outfit {
  id: string; name: string; occasionIds: string[]; seasons: string[]; notes?: string;
  favorite: 0 | 1; pieces: OutfitPiece[]; tripId?: string; createdAt: number; updatedAt: number; sample?: boolean;
}
export interface Trip {
  id: string; name: string; destination?: string; startDate?: string; endDate?: string; cover?: Blob;
  itemIds: string[]; packed: string[]; outfitIds: string[]; createdAt: number; updatedAt: number; sample?: boolean; archived?: boolean;
}
export interface OutfitPreview { id: string; blob: Blob } // id === outfit id
export interface Setting { key: string; value: unknown }

export class WardrobeDB extends Dexie {
  items!: Table<Item, string>;
  images!: Table<ItemImage, string>;
  categories!: Table<Category, string>;
  brands!: Table<Brand, string>;
  colors!: Table<ColorRec, string>;
  materials!: Table<MaterialRec, string>;
  locations!: Table<LocationRec, string>;
  occasions!: Table<Occasion, string>;
  outfits!: Table<Outfit, string>;
  previews!: Table<OutfitPreview, string>;
  settings!: Table<Setting, string>;
  trips!: Table<Trip, string>;

  constructor(name = 'wardrobe-db') {
    super(name);
    // MIGRATIONS: never edit a released version. To change the schema, add `this.version(N+1)`
    // with the new stores (+ .upgrade() if data must be transformed). Existing data is kept.
    this.version(1).stores({
      items: 'id, categoryId, subcategoryId, brandId, locationId, archived, createdAt, sample',
      images: 'id, itemId',
      categories: 'id, parentId, order',
      brands: 'id, &key',
      colors: 'id, order',
      materials: 'id, &key',
      locations: 'id, order',
      occasions: 'id, order',
      outfits: 'id, favorite, updatedAt, sample',
      previews: 'id',
      settings: 'key',
    });
    // v2: Trips. Purely additive, so existing wardrobe data is untouched.
    this.version(2).stores({ trips: 'id, createdAt, sample' });
    // v3: new category structure (Upper/Lower body, Undergarments; Knitwear merged into Upper body). Items keep their categories.
    this.version(3).stores({}).upgrade(async (tx) => {
      const cats = tx.table('categories'), items = tx.table('items');
      const get = (id: string) => cats.get(id);
      const rename = async (id: string, from: string, to: string) => { const c = await get(id); if (c && c.name === from) await cats.update(id, { name: to }); };
      await rename('cat_tops', 'Tops', 'Upper body'); await rename('cat_bottoms', 'Bottoms', 'Lower body');
      if (await get('cat_knitwear')) {
        for (const s of await cats.where('parentId').equals('cat_knitwear').toArray()) await cats.update(s.id, { parentId: 'cat_tops', order: 20 + s.order });
        await rename('cat_knitwear__sweaters', 'Sweaters', 'Jumpers');
        await items.where('categoryId').equals('cat_knitwear').modify({ categoryId: 'cat_tops' });
        await cats.delete('cat_knitwear');
      }
      if (await get('cat_tops__polo_shirts')) {
        await items.where('subcategoryId').equals('cat_tops__polo_shirts').modify({ subcategoryId: 'cat_tops__other_tops' });
        await cats.delete('cat_tops__polo_shirts');
      }
      if (!(await get('cat_undergarments'))) {
        await cats.add({ id: 'cat_undergarments', name: 'Undergarments', parentId: null, order: 7 });
        for (const [i, n] of ['Socks', 'Bras', 'Underwear', 'Other'].entries()) await cats.add({ id: 'cat_undergarments__' + n.toLowerCase(), name: n, parentId: 'cat_undergarments', order: i });
      }
      const order = ['cat_tops', 'cat_bottoms', 'cat_dresses_and_jumpsuits', 'cat_outerwear', 'cat_shoes', 'cat_bags', 'cat_accessories', 'cat_undergarments', 'cat_other'];
      for (const [i, id] of order.entries()) if (await get(id)) await cats.update(id, { order: i });
      // Re-number Upper body subcategories in display order.
      const subOrder = ['t_shirts', 'tank_tops', 'shirts', 'blouses', 'long_sleeve_tops'].map((x) => 'cat_tops__' + x)
        .concat(['sweaters', 'cardigans', 'turtlenecks', 'hoodies', 'sweatshirts'].map((x) => 'cat_knitwear__' + x), ['cat_tops__other_tops']);
      for (const [i, id] of subOrder.entries()) if (await get(id)) await cats.update(id, { order: i });
    });
  }
}

export const db = new WardrobeDB();
export const TABLES = ['items','images','categories','brands','colors','materials','locations','occasions','outfits','previews','settings','trips'] as const;
