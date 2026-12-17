# Plan de développement — Hello Europe

Maquettes : direction **F** (carte plein écran + tiroir de jeu), avec 4 modes : Apprendre, QCM, Écrire, Trouve le pays, plus l'écran « Pays à réviser ».

## Décisions

| Sujet | Choix |
|---|---|
| Périmètre | Langues de l'espace Schengen (26 pays, 26 langues, une langue = un pays, voir `docs/LANGUES.md`) |
| Architecture | 100 % frontend, aucune donnée serveur, tout en local sur le téléphone |
| Stack | Vite + TypeScript + Preact, `vite-plugin-pwa` (Workbox) |
| Stockage | IndexedDB (progression, réglages) via `idb` |
| Carte | SVG simplifié (Natural Earth, domaine public) via mapshaper, micro-États (LU, MT, LI) en pastilles |
| Voix | Web Speech API en priorité, repli sur des clips audio pré-générés et embarqués (voir risque audio) |
| Révision | Boîtes de Leitner (5 niveaux) par couple (mot, langue) et par mode |
| Hébergement | GitHub Pages via GitHub Actions (site statique, dépôt public) |
| Tests | Vitest (logique), Playwright (parcours + test hors-ligne) |

## Modèle de données

Les mots sont des données, pas du code : ajouter un mot = ajouter un fichier JSON.

```
data/words/bonjour.json
{ "id": "bonjour", "fr": "Bonjour", "entries": [
  { "lang": "el", "countries": ["GR"], "text": "Kaliméra", "reads": "ka-li-mé-ra",
    "accept": ["kalimera", "ka li me ra"], "native": "Καλημέρα", "ttsText": "Καλημέρα" } ] }
data/languages.json   // code, nom FR, locale BCP-47, pays, script
data/countries.json   // code, nom FR, position carte, chemin SVG
```

Progression (IndexedDB) : `{ wordId, lang, mode, box, due, seen, wrong }`. Réglages : pays sélectionnés, difficulté d'Écrire, voix.

## Phases

0. **Contenu et audio (spike, 2-3 j)** : liste finale des langues, rédaction des 4 mots × ~25 langues (écriture latine + « se lit » + variantes acceptées), test de la voix navigateur sur Android et iOS hors-ligne, test d'un TTS libre pour le repli. Sortie : `data/` rempli, décision audio, langues non translittérables dans le TODO du README.
1. **Socle** : scaffold Vite/Preact/TS, thème sombre, navigation, chargement des données, CI (lint, typecheck, tests).
2. **Carte et accueil** : SVG Schengen, pins `?` / trouvé, sélecteur de mot, tiroir de modes, écran « Pays à réviser ».
3. **Audio** : service `speak(entry)` (voix locale si dispo, sinon clip), bouton écouter partout.
4. **Progression** : Leitner, file de questions (nouveaux, à revoir), persistance, statistiques par mot et par pays.
5. **Mode Apprendre** : cartes mot / « se lit » / écriture d'origine.
6. **Mode QCM** : variantes langue, pays, écoute ; distracteurs proches ; erreurs ré-injectées.
7. **Mode Écrire** : facile (syllabes à assembler, tuiles issues de `reads`), difficile (saisie libre, normalisation accents/tirets, `accept`).
8. **Mode Trouve le pays** : tap sur la carte, révélation de la bonne réponse, langue partagée entre plusieurs pays (voir questions).
9. **PWA hors-ligne** : manifest, icônes, précache complet (données, SVG, audio, polices auto-hébergées), bouton « installer », écran « disponible hors-ligne », mise à jour douce.
10. **Finition** : accessibilité (contraste, cibles 44 px, `prefers-reduced-motion`), perf, sauvegarde/restauration de la progression (export JSON), README final.

Chaque phase se termine par un état déployable (build statique).

## Risques

- **Audio hors-ligne** : la Web Speech API dépend des voix installées ; sur Android les voix hors-ligne sont à télécharger, certaines langues (maltais, islandais, letton…) sont rarement disponibles. Repli : clips pré-générés (quelques Mo pour ~100 clips), licence du moteur à vérifier (éviter les modèles non commerciaux si l'app est publiée).
- **Contenu** : prononciations « à la française » et variantes à faire relire par des locuteurs.
- **Polices** : à auto-héberger (pas de Google Fonts en ligne si on veut le hors-ligne dès la 1re visite).
- **iOS** : stockage PWA parfois purgé après une longue inactivité, d'où l'export de la progression.

## Décisions de périmètre (validées)

- **Une langue = un pays** : 26 pays, 26 langues (voir `docs/LANGUES.md`).
- Retirés car leur langue est déjà prise : Autriche et Liechtenstein (allemand, gardé pour l'Allemagne). Belgique retirée aussi (néerlandais gardé pour les Pays-Bas), à confirmer.
- Suisse : romanche. Luxembourg : luxembourgeois. Finlande : finnois. Norvège : norvégien bokmål.
- « Trouve le pays » n'a donc plus de langue ambiguë : une réponse correcte par mot.
- La France est incluse ; son mot (« Bonjour ») sert de repère.
- Hébergement : GitHub Pages via GitHub Actions (d'abord Azure Static Web Apps, abandonné en décembre 2026 avec l'abonnement Azure désactivé).

## Questions ouvertes

1. Audio du romanche, du luxembourgeois, du maltais et de l'islandais : à tester en phase 0 (voix du navigateur probablement absentes). Faut-il, à défaut de voix, afficher le mot sans audio plutôt que de bloquer sur un clip de mauvaise qualité ?
