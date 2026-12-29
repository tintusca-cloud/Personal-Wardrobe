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
export interface OutfitPiece { itemId: string; x: number; y: number; scale: number; rotation: number; z: number; flip?: boolean }

export interface Outfit {
  id: string; name: string; occasionIds: string[]; seasons: string[]; notes?: string;
  favorite: 0 | 1; pieces: OutfitPiece[]; tripId?: string; createdAt: number; updatedAt: number; sample?: boolean;
}
export interface Trip {
  id: string; name: string; destination?: string; startDate?: string; endDate?: string; cover?: Blob;
  itemIds: string[]; packed: string[]; outfitIds: string[]; createdAt: number; updatedAt: number; sample?: boolean;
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
  }
}

export const db = new WardrobeDB();
export const TABLES = ['items','images','categories','brands','colors','materials','locations','occasions','outfits','previews','settings','trips'] as const;
