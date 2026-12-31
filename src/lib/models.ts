// The six selectable models: AI-generated studio photographs with transparent backgrounds, bundled with the app
// (public/models/*.webp, cached for offline use). Body anchor points for each are in anchors.ts.
export type ModelId = 'ea_woman' | 'w_brunette_f' | 'w_blonde_f' | 'ea_man' | 'w_brunette_m' | 'w_blond_m';
export interface ModelDef { id: ModelId; label: string }

export const MODELS: ModelDef[] = [
  { id: 'ea_woman', label: 'East Asian woman' },
  { id: 'w_brunette_f', label: 'White woman — brunette' },
  { id: 'w_blonde_f', label: 'White woman — blonde' },
  { id: 'ea_man', label: 'East Asian man' },
  { id: 'w_brunette_m', label: 'White man — brunette' },
  { id: 'w_blond_m', label: 'White man — blond, blue eyes' },
];
export const DEFAULT_MODEL: ModelId = 'ea_woman';
export const modelId = (id?: string): ModelId => (MODELS.find((m) => m.id === id)?.id ?? DEFAULT_MODEL);
export const modelSrc = (id?: string) => `${import.meta.env.BASE_URL}models/${modelId(id)}.webp`;
