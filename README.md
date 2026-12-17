# Hello Europe

PWA mobile (dark mode first) pour apprendre **Bonjour**, **Merci**, **S'il vous plaît** et **Au revoir** dans toutes les langues européennes.

## Principes

- **Un mot à la fois** : une série = un même mot dans toutes les langues.
- **Lisible par un francophone** : chaque mot est écrit en alphabet latin, avec une prononciation « à la française » (ex. grec : *Kaliméra*, pas *Καλημέρα*). L'écriture d'origine reste visible en information secondaire.
- **Hors connexion** : PWA installable, contenu et audio disponibles sans réseau.
- **Extensible** : les mots sont des données ; en ajouter un ne doit pas demander de code.

## État

Phase actuelle : application jouable (accueil, 4 modes, pays à réviser, À propos avec sauvegarde de la progression et bouton « Forcer la mise à jour », hors-ligne). Reste le contenu (« se lit », relecture) et les tests sur téléphone. Plan : [`docs/PLAN.md`](docs/PLAN.md).

Nom technique du projet : `HelloEurope` (dépôt GitHub, chemin Pages, base IndexedDB, sauvegardes). Une progression de l’ancien nom `hello-europe` est migrée automatiquement.

Périmètre : langues de l'espace Schengen. Modes de jeu : Apprendre, QCM (mot → pays, ou pays → mot), Écrire (facile/difficile), Trouve le pays. 100 % local, sans serveur.

## TODO

- [x] Choisir la direction UI-UX (F)
- [x] Fixer la liste des langues Schengen (`docs/LANGUES.md`)
- [ ] Saisir à la main les 4 mots dans les 26 langues (`term`, `reads`, voir `data/README.md`)
- [ ] Langues qui ne se prêtent pas à une translittération lisible pour un francophone : à lister ici au fur et à mesure (à confirmer avec des locuteurs)
- [x] Format de données des mots (extensible)
- [ ] Audio hors-ligne (enregistrements ou synthèse vocale du navigateur ?)
- [x] Service worker + manifest PWA
- [ ] Tester sur de vrais téléphones (Android hors-ligne, iOS) : voix, installation
- [x] Hébergement GitHub Pages via GitHub Actions (déploiement depuis `main`) : https://masquenceg.github.io/HelloEurope/

## Branches et déploiement

- `main` : production, seule branche longue. On n'y committe jamais directement : on travaille sur une branche issue de `main`, réduite à un seul commit (squash), puis fusionnée dans `main` en local (sans PR).
- Un push sur `main` qui modifie les sources de l'app (`src/`, `data/words/`, `public/`, `index.html`, `package*.json`, `vite.config.ts`, `tsconfig.json`) déclenche `.github/workflows/deploy.yml` (typecheck, tests, build, déploiement GitHub Pages). Docs, outils et tests e2e ne déploient pas.
- Le site est servi sous `/HelloEurope/` : le workflow construit avec `BASE_PATH=/HelloEurope/` (lu par `vite.config.ts`). En local, la base reste `/`. Tout chemin vers un fichier de `public/` passe par `import.meta.env.BASE_URL`, jamais par un `/` absolu.
- Suivi : [`ROADMAP.md`](ROADMAP.md), [`CHANGELOG.md`](CHANGELOG.md).
