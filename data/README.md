# Données des mots

Un fichier par mot dans `data/words/` (`bonjour.json`, `merci.json`…), saisi à la main. Tout fichier ajouté ici apparaît dans l'app sans changer le code.

```json
{"country": "GR", "lang": "el", "native": "Καλημέρα", "term": "Kaliméra", "reads": "ka-li-mé-ra", "accept": ["kalimera"]}
```

| Champ | Rôle |
|---|---|
| `country`, `lang` | Pays et langue (ne pas modifier). |
| `term` | Le mot en alphabet latin, tel qu'affiché. Vide = pays ignoré dans les jeux. |
| `native` | Écriture d'origine (grec, bulgare seulement). Sert à la voix du navigateur. |
| `reads` | « Se lit » à la française, syllabes séparées par des tirets (`ka-li-mé-ra`). Nécessaire au mode Écrire. |
| `accept` | Autres graphies acceptées en mode Écrire (facultatif). |

Après modification : `npm test`, puis livrer sur `main` (le déploiement part tout seul).
