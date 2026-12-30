import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Relative base works for GitHub Pages project sites (https://user.github.io/repo/) and for local preview.
const base = process.env.VITE_BASE ?? './';
const root = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(root, 'node_modules/@imgly/background-removal-data/dist');

/**
 * Self-hosts the background-removal model (served from /bg-model/) so photos are processed on-device and
 * no third-party server is ever contacted. Only the files we use are copied (≈170 MB, downloaded by the phone
 * on first use and then cached for offline use). Done at build time, so the repo itself stays small.
 */
function bgModelPlugin(): Plugin {
  const keep = ['/onnxruntime-web/ort-wasm.wasm', '/onnxruntime-web/ort-wasm-threaded.wasm', '/onnxruntime-web/ort-wasm-simd.wasm', '/onnxruntime-web/ort-wasm-simd-threaded.wasm', '/models/small', '/models/medium'];
  const manifest = () => {
    const all = JSON.parse(fs.readFileSync(path.join(DATA, 'resources.json'), 'utf8'));
    return Object.fromEntries(keep.filter((k) => all[k]).map((k) => [k, all[k]]));
  };
  return {
    name: 'bg-model',
    configureServer(server) {
      server.middlewares.use('/bg-model', (req, res, next) => {
        const name = decodeURIComponent((req.url || '/').split('?')[0].slice(1));
        if (name === 'resources.json') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(manifest())); }
        const f = path.join(DATA, name);
        if (/^[0-9a-f]{64}$/.test(name) && fs.existsSync(f)) { res.setHeader('Content-Type', 'application/octet-stream'); return void fs.createReadStream(f).pipe(res); }
        next();
      });
    },
    closeBundle() {
      const out = path.join(root, 'dist', 'bg-model'); const m = manifest();
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(path.join(out, 'resources.json'), JSON.stringify(m));
      const hashes = new Set(Object.values(m).flatMap((v: any) => v.chunks.map((c: any) => c.hash as string)));
      for (const h of hashes) fs.copyFileSync(path.join(DATA, h), path.join(out, h));
    },
  };
}

export default defineConfig({
  base,
  plugins: [
    react(),
    bgModelPlugin(),
    VitePWA({
      registerType: 'prompt', // never swap the app under the user's feet; they tap "Update"
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'WARDROBE',
        short_name: 'Wardrobe',
        description: 'My private digital wardrobe',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F6F3EE',
        theme_color: '#F6F3EE',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,woff,png,svg,ico,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // The background-removal model is large: cache it the first time it is used, then it works offline.
        runtimeCaching: [{
          urlPattern: ({ url }) => url.pathname.includes('/bg-model/'),
          handler: 'CacheFirst',
          options: { cacheName: 'bg-model', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 200 } },
        }],
      },
    }),
  ],
  optimizeDeps: { exclude: ['@imgly/background-removal'] },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
