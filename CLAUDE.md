# CLAUDE.md

Projet : **Hello Europe**, PWA mobile (dark mode first) pour apprendre quelques mots de politesse dans les langues européennes. Voir `README.md`.

## Statut

App fonctionnelle (Vite + Preact 11 + TypeScript strict, PWA hors-ligne). Commandes : `npm run dev`, `npm run typecheck`, `npm test` (Vitest), `npm run build`, `npm run test:e2e` (hors-ligne, Chromium via playwright-core).

Structure : `src/core` (Leitner, store IndexedDB, réponses, sessions), `src/data` (pays, mots), `src/map` (carte SVG générée par `tools/build_map.mjs`), `src/audio` (voix locale + clips), `src/pwa`, `src/app` (router, hooks), `src/screens` (Home, Countries, About, game/*), `src/ui` (composants partagés). Données : `data/words/*.json` (voir `data/README.md`, pipeline dans `tools/`).

Pièges : Preact 11 n'ajoute plus « px » aux nombres dans `style` (écrire `"16px"`). Le mode Écrire est vide tant que `reads` (« se lit ») n'est pas rédigé.

## Règles produit

- Interface et contenu en français.
- Cible : smartphone, PWA, fonctionnement 100 % hors connexion.
- Dark mode par défaut.
- Chaque mot s'affiche en alphabet latin, lisible par un francophone (ex. *Kaliméra*), avec la prononciation « se lit ». L'écriture d'origine est secondaire.
- Une langue qui ne se translittère pas proprement est notée dans le TODO du `README.md`.
- Les mots sont des données (pas du code) : prévoir l'ajout de nouveaux mots.

## Conventions

- Branches : `main` = production (déployée sur Azure Static Web Apps par GitHub Actions quand les sources changent : `src/`, `data/words/`, `public/`, `index.html`, config de build) ; `develop` = intégration, sans déploiement. On travaille sur `develop` (ou des branches de fonctionnalité issues de `develop`), puis on fusionne `develop` dans `main` pour livrer.
- Pas de PR sans demande explicite.
