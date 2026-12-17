# Changelog — Hello Europe

## 2026-12-17

### Modifié

- Renommage du projet `hello-europe` → `HelloEurope` (dépôt, chemin GitHub Pages `/HelloEurope/`, nom npm, base IndexedDB, identifiant des sauvegardes). L'ancienne base IndexedDB `hello-europe` est recopiée puis supprimée à la première ouverture ; les sauvegardes `hello-europe` restent importables.
- Hébergement : passage d'Azure Static Web Apps à GitHub Pages (https://masquenceg.github.io/HelloEurope/). Le workflow `deploy.yml` construit avec `BASE_PATH=/HelloEurope/` et publie `dist/` via `actions/deploy-pages`.
- `vite.config.ts` : base de publication configurable (`BASE_PATH`), reprise dans le manifest PWA (`start_url`, `scope`, `id`).
- Clips audio : chemin construit depuis `import.meta.env.BASE_URL` au lieu de `/audio/`.

### Supprimé

- `public/staticwebapp.config.json` (propre à Azure Static Web Apps).
