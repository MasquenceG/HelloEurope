# Changelog — Hello Europe

## 2026-12-17

### Modifié

- Hébergement : passage d'Azure Static Web Apps à GitHub Pages (https://masquenceg.github.io/hello-europe/). Le workflow `deploy.yml` construit avec `BASE_PATH=/hello-europe/` et publie `dist/` via `actions/deploy-pages`.
- `vite.config.ts` : base de publication configurable (`BASE_PATH`), reprise dans le manifest PWA (`start_url`, `scope`, `id`).
- Clips audio : chemin construit depuis `import.meta.env.BASE_URL` au lieu de `/audio/`.

### Supprimé

- `public/staticwebapp.config.json` (propre à Azure Static Web Apps).
