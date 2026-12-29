import { registerSW } from 'virtual:pwa-register';
import { createStore, pref, setPref } from './store';

export const pwa = createStore({ needRefresh: false, offlineReady: pref<boolean>('offlineReady', false) });
let update: ((reload?: boolean) => Promise<void>) | undefined;
export const applyUpdate = () => update?.(true);

/** Registers the service worker. Updates are never applied silently – the user taps "Update". Data lives in IndexedDB and is untouched by updates. */
export function initPWA() {
  update = registerSW({
    immediate: true,
    onNeedRefresh: () => pwa.set({ needRefresh: true }),
    onOfflineReady: () => { setPref('offlineReady', true); pwa.set({ offlineReady: true }); },
  });
  // Ask the browser not to evict our data under storage pressure (best effort; iOS may ignore).
  navigator.storage?.persist?.().catch(() => undefined);
}

/** True when the precache actually contains the app shell (used for the "ready offline" indicator). */
export async function offlineCacheReady(): Promise<boolean> {
  try {
    const names = await caches.keys();
    const pre = names.find((n) => n.includes('precache'));
    if (!pre) return false;
    return (await (await caches.open(pre)).keys()).length > 3;
  } catch { return false; }
}
