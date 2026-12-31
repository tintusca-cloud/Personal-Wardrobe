import { registerSW } from 'virtual:pwa-register';
import { createStore, pref, setPref } from './store';

export const pwa = createStore({ needRefresh: false, updateName: '', updateVersion: '', offlineReady: pref<boolean>('offlineReady', false) });
let update: ((reload?: boolean) => Promise<void>) | undefined;
export const applyUpdate = () => update?.(true);

/** Registers the service worker. Updates are never applied silently – the user taps "Update". Data lives in IndexedDB and is untouched by updates. */
export function initPWA() {
  update = registerSW({
    immediate: true,
    onNeedRefresh: async () => {
      // The name of the update is published next to the app (version.json). Best effort: the pop-up works without it.
      try { const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' }); const v = await r.json(); pwa.set({ updateName: String(v.name ?? ''), updateVersion: String(v.version ?? '') }); } catch { /* offline or dev */ }
      pwa.set({ needRefresh: true });
    },
    onRegisteredSW: (_url, reg) => {
      // Look for updates now, whenever the app comes back to the front, and every 30 minutes.
      const check = () => { if (navigator.onLine) reg?.update().catch(() => undefined); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60 * 1000);
    },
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
