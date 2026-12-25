// Génère les icônes PNG de la PWA à partir du logo vectoriel AéroBillet.
// Usage : node scripts/generate-icons.mjs
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'icons');
await mkdir(out, { recursive: true });

function svg({ scale = 12, offset = 64 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b1f3a"/>
      <stop offset="1" stop-color="#10457e"/>
    </linearGradient>
    <linearGradient id="plane" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#00b4d8"/>
      <stop offset="1" stop-color="#1a73e8"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="386" cy="126" r="150" fill="#00b4d8" opacity=".16"/>
  <circle cx="118" cy="424" r="130" fill="#ff7a59" opacity=".14"/>
  <g transform="translate(${offset},${offset}) scale(${scale})">
    <path d="M3 18.5 28 7l-6.5 18-5.2-6.8L3 18.5Z" fill="url(#plane)"/>
    <path d="m16.3 18.2 11.7-11.2" stroke="#0b1f3a" stroke-width="1.6" stroke-linecap="round"/>
  </g>
</svg>`;
}

const targets = [
  { file: 'icon-192.png', size: 192, markup: svg() },
  { file: 'icon-512.png', size: 512, markup: svg() },
  { file: 'icon-maskable-512.png', size: 512, markup: svg({ scale: 9, offset: 112 }) },
  { file: 'apple-touch-icon.png', size: 180, markup: svg() },
  { file: 'favicon-32.png', size: 32, markup: svg() },
];

for (const { file, size, markup } of targets) {
  await sharp(Buffer.from(markup)).resize(size, size).png().toFile(join(out, file));
  console.log(`✓ public/icons/${file} (${size}×${size})`);
}
