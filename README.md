# Hello Europe

PWA mobile (dark mode first) pour apprendre **Bonjour**, **Merci**, **S'il vous plaît** et **Au revoir** dans toutes les langues européennes.

## Principes

- **Un mot à la fois** : une série = un même mot dans toutes les langues.
- **Lisible par un francophone** : chaque mot est écrit en alphabet latin, avec une prononciation « à la française » (ex. grec : *Kaliméra*, pas *Καλημέρα*). L'écriture d'origine reste visible en information secondaire.
- **Hors connexion** : PWA installable, contenu et audio disponibles sans réseau.
- **Extensible** : les mots sont des données ; en ajouter un ne doit pas demander de code.

## État

Phase actuelle : application jouable (accueil, 4 modes, pays à réviser, À propos, hors-ligne). Reste le contenu (« se lit », relecture) et les tests sur téléphone. Plan : [`docs/PLAN.md`](docs/PLAN.md).

Périmètre : langues de l'espace Schengen. Modes de jeu : Apprendre, QCM, Écrire (facile/difficile), Trouve le pays. 100 % local, sans serveur.

## TODO

- [x] Choisir la direction UI-UX (F)
- [x] Fixer la liste des langues Schengen (`docs/LANGUES.md`)
- [ ] Rédiger les 4 mots dans les 26 langues (26 pays) et les faire relire (phase 0)
- [ ] Langues qui ne se prêtent pas à une translittération lisible pour un francophone : à lister ici au fur et à mesure (à confirmer avec des locuteurs)
- [x] Format de données des mots (extensible)
- [ ] Audio hors-ligne (enregistrements ou synthèse vocale du navigateur ?)
- [x] Service worker + manifest PWA
- [ ] Tester sur de vrais téléphones (Android hors-ligne, iOS) : voix, installation
- [x] Hébergement Azure Static Web Apps via GitHub Actions (déploiement depuis `main`)

## Branches et déploiement

- `main` : production. Un push qui modifie les sources de l'app (`src/`, `data/words/`, `public/`, `index.html`, `package*.json`, `vite.config.ts`, `tsconfig.json`) déclenche `.github/workflows/deploy.yml` (typecheck, tests, build, déploiement). Docs, outils et tests e2e ne déploient pas.
- `develop` : intégration, sans déploiement. Livraison : fusionner `develop` dans `main`.
