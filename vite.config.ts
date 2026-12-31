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
  const keep = ['/models/small', '/models/medium'];
  // The runtime (ONNX Runtime Web) files must match the installed library version, so they come from that package.
  const ORT = path.join(root, 'node_modules', 'onnxruntime-web', 'dist');
  const ortFiles: Record<string, string> = { '/onnxruntime-web/ort-wasm-simd-threaded.wasm': 'application/wasm', '/onnxruntime-web/ort-wasm-simd-threaded.mjs': 'text/javascript' };
  const manifest = () => {
    const all = JSON.parse(fs.readFileSync(path.join(DATA, 'resources.json'), 'utf8'));
    const out: Record<string, unknown> = Object.fromEntries(keep.filter((k) => all[k]).map((k) => [k, all[k]]));
    // The library asks for models by their ONNX names, the data package lists them as small/medium.
    for (const [k, mime] of Object.entries(ortFiles)) {
      const name = k.split('/').pop()!; const size = fs.statSync(path.join(ORT, name)).size;
      out[k] = { chunks: [{ name, hash: name, offsets: [0, size] }], size, mime };
    }
    out['/models/isnet_quint8'] = all['/models/small']; out['/models/isnet_fp16'] = all['/models/medium'];
    for (const v of Object.values(out) as any[]) v.chunks = v.chunks.map((c: any) => ({ ...c, name: c.name ?? c.hash }));
    return out;
  };
  return {
    name: 'bg-model',
    configureServer(server) {
      server.middlewares.use('/bg-model', (req, res, next) => {
        const name = decodeURIComponent((req.url || '/').split('?')[0].slice(1));
        if (name === 'resources.json') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(manifest())); }
        if (name.startsWith('ort-wasm-simd-threaded.') && fs.existsSync(path.join(ORT, name))) { res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript'); return void fs.createReadStream(path.join(ORT, name)).pipe(res); }
        const f = path.join(DATA, name);
        if (/^[0-9a-f]{64}$/.test(name) && fs.existsSync(f)) { res.setHeader('Content-Type', 'application/octet-stream'); return void fs.createReadStream(f).pipe(res); }
        next();
      });
    },
    closeBundle() {
      const out = path.join(root, 'dist', 'bg-model'); const m = manifest();
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(path.join(out, 'resources.json'), JSON.stringify(m));
      const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
      fs.writeFileSync(path.join(root, 'dist', 'version.json'), JSON.stringify({ version: pkg.version, name: pkg.updateName ?? '' }));
      const hashes = new Set(Object.values(m).flatMap((v: any) => v.chunks.map((c: any) => c.hash as string)));
      for (const h of hashes) fs.copyFileSync(fs.existsSync(path.join(DATA, h)) ? path.join(DATA, h) : path.join(ORT, h), path.join(out, h));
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
        globPatterns: ['**/*.{js,css,html,woff2,woff,png,svg,webp,ico,webmanifest}'],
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
