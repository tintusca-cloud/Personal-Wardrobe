// Generates the home-screen icons from an SVG hanger mark. Run: npm run icons
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
const mark = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#1F1F1D"/>
<g transform="translate(256 256) scale(${pad}) translate(-256 -256)" fill="none" stroke="#F6F3EE" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">
<path d="M256 190v-22a30 30 0 1 1 30 -30"/>
<path d="M256 190 L96 316 a22 22 0 0 0 14 39 H402 a22 22 0 0 0 14 -39 Z"/>
</g></svg>`;
const out = 'public/';
for (const [name, size, pad] of [['icon-192.png',192,1],['icon-512.png',512,1],['apple-touch-icon.png',180,1],['icon-maskable-512.png',512,0.78]])
  await sharp(Buffer.from(mark(pad))).resize(size, size).png().toFile(out + name);
writeFileSync(out + 'favicon.svg', mark(1));
console.log('icons written');
