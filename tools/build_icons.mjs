// Génère les icônes PWA (PNG) à partir de SVG, rastérisés avec Chromium local (playwright-core).
// Usage : node tools/build_icons.mjs
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
mkdirSync(out, { recursive: true });
const BG = '#0A0F1F';
const AMBER = '#FFD166';

// Épingle ambre avec point sombre, dans un repère 512x512. `scale` réduit le motif (zone de sécurité maskable).
const pin = (scale) => `
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <ellipse cx="256" cy="424" rx="70" ry="14" fill="#000" opacity=".35"/>
    <path d="M256 84c-76 0-132 56-132 128 0 94 102 178 118 214a16 16 0 0 0 28 0c16-36 118-120 118-214 0-72-56-128-132-128z" fill="${AMBER}"/>
    <text x="256" y="262" text-anchor="middle" font-family="Sora, Arial, sans-serif" font-weight="800" font-size="190" fill="${BG}">?</text>
  </g>`;
const svg = (scale, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" ${rounded ? 'rx="112"' : ''} fill="${BG}"/>${pin(scale)}</svg>`;

const jobs = [
  ['pwa-192x192.png', 192, svg(1, false)],
  ['pwa-512x512.png', 512, svg(1, false)],
  ['maskable-512x512.png', 512, svg(0.74, false)], // contenu dans le cercle de sécurité 80 %
  ['apple-touch-icon.png', 180, svg(0.92, false)], // iOS arrondit lui-même
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
for (const [name, size, markup] of jobs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${markup}`);
  writeFileSync(join(out, name), await page.screenshot({ type: 'png' }));
  await page.close();
  console.log('écrit', name);
}
await browser.close();
