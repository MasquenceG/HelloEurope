import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Chemin de publication : « / » en local, « /hello-europe/ » sur GitHub Pages (BASE_PATH posé par le workflow).
// `process` déclaré ici : le tsconfig n'embarque pas les types Node (seulement vite/client).
declare const process: { env: Record<string, string | undefined> };
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      // Mise à jour douce : le nouveau SW attend que l'utilisateur clique « Mettre à jour ».
      registerType: 'prompt',
      strategies: 'generateSW',
      injectRegister: false, // enregistrement géré par src/pwa/register.ts
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Hello Europe',
        short_name: 'Hello Europe',
        description: 'Apprends quelques mots de politesse dans les langues européennes, hors connexion.',
        lang: 'fr',
        dir: 'ltr',
        start_url: base,
        scope: base,
        id: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0A0F1F',
        background_color: '#0A0F1F',
        categories: ['education'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Tout est précaché : app shell, données JSON, polices, SVG, futurs clips audio.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,json,woff2,woff,mp3,ogg,opus,m4a,wav}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: false,
        skipWaiting: false,
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
