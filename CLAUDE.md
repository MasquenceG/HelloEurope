# CLAUDE.md

Projet : **Hello Europe**, PWA mobile (dark mode first) pour apprendre quelques mots de politesse dans les langues européennes. Voir `README.md`.

## Statut

App fonctionnelle (Vite + Preact 11 + TypeScript strict, PWA hors-ligne). Commandes : `npm run dev`, `npm run typecheck`, `npm test` (Vitest), `npm run build`, `npm run test:e2e` (hors-ligne, Chromium via playwright-core).

Structure : `src/core` (Leitner, store IndexedDB, réponses, sessions), `src/data` (pays, mots), `src/map` (carte SVG générée par `tools/build_map.mjs`), `src/audio` (voix locale + clips), `src/pwa`, `src/app` (router, hooks), `src/screens` (Home, Countries, About, game/*), `src/ui` (composants partagés). Données : `data/words/*.json` (saisies à la main par l'utilisateur, voir `data/README.md` ; ne pas inventer ni modifier de traduction sans demande explicite).

Mise à jour PWA : la page À propos a un bouton « Forcer la mise à jour » (`forceUpdate()` dans `src/pwa/register.ts` : désinscrit le service worker, vide les caches, recharge ; refusé hors connexion ; la progression IndexedDB est conservée). QCM : deux questions, `country` (mot affiché → réponses = pays) et `word` (pays affiché → réponses = mots).

Nom technique : `HelloEurope` (dépôt, base IndexedDB, champ `app` des sauvegardes ; l'ancien `hello-europe` est migré / accepté à l'import). Seule exception : le futur domaine `hello-europe.masquence.fr`.

Pièges : Preact 11 n'ajoute plus « px » aux nombres dans `style` (écrire `"16px"`). Un pays sans `term` est ignoré dans les jeux ; le mode Écrire exige `reads`.

## Règles produit

- Interface et contenu en français.
- Cible : smartphone, PWA, fonctionnement 100 % hors connexion.
- Dark mode par défaut.
- Chaque mot s'affiche en alphabet latin, lisible par un francophone (ex. *Kaliméra*), avec la prononciation « se lit ». L'écriture d'origine est secondaire.
- Une langue qui ne se translittère pas proprement est notée dans le TODO du `README.md`.
- Les mots sont des données (pas du code) : prévoir l'ajout de nouveaux mots.

## Conventions

- Une seule branche longue : `main` (production). Elle est déployée sur GitHub Pages (https://masquenceg.github.io/HelloEurope/) par GitHub Actions quand les sources changent (`src/`, `data/words/`, `public/`, `index.html`, config de build). Pas de branche `develop`. Dépôt public.
- Base de publication `/HelloEurope/` (variable `BASE_PATH` du workflow) : ne jamais écrire de chemin absolu `/…` vers un fichier de `public/`, utiliser `import.meta.env.BASE_URL`. Le routage reste en hash (`#/pays`), compatible Pages sans réécriture.
- À chaque changement : mettre à jour `README.md`, `ROADMAP.md`, `CHANGELOG.md` et ce fichier si besoin.
- Toujours partir de `main` à jour (`git fetch` puis branche issue de `origin/main`). Ne jamais committer directement sur `main`.
- Une branche = un seul commit : regrouper (squash) les commits avant de livrer.
- Livraison : fusion directe en git dans `main` (squash merge, sans PR), puis `git push origin main`. Pas de PR sauf demande explicite.
