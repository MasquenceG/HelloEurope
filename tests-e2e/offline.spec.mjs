// Test hors-ligne de bout en bout : build + preview, SW actif, contexte offline, rechargement.
// Usage : npm run test:e2e
import { chromium } from 'playwright-core';
import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert/strict';

const PORT = 4173;
const URL = `http://localhost:${PORT}/`;
execSync('npm run build', { stdio: 'inherit' });

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
const stop = () => server.kill('SIGTERM');
process.on('exit', stop);

async function waitServer() {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(URL)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('preview ne répond pas');
}

let browser;
try {
  await waitServer();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(URL);

  // Attend un service worker actif qui contrôle (ou a fini d'installer) la page.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    let n = 0;
    for (const k of keys) n += (await (await caches.open(k)).keys()).length;
    return n;
  });
  assert.ok(cached > 0, 'le précache est vide');

  // Manifest valide
  const manifest = await (await page.request.get(URL + 'manifest.webmanifest')).json();
  assert.equal(manifest.name, 'Hello Europe');
  assert.equal(manifest.display, 'standalone');

  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#app *', { timeout: 5000 });
  const text = await page.locator('#app').innerText();
  assert.match(text, /Hello Europe/);
  // Navigation vers une route inconnue : fallback SPA hors-ligne
  await page.goto(URL + 'quelque/route');
  await page.waitForSelector('#app *', { timeout: 5000 });

  console.log(`OK hors-ligne : ${cached} entrées précachées, app affichée sans réseau.`);
} catch (e) {
  console.error('ÉCHEC', e);
  process.exitCode = 1;
} finally {
  await browser?.close();
  stop();
}
