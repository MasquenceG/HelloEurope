# Données des mots

Source : **Wiktionnaire anglais** (https://en.wiktionary.org), tables de traduction des pages *good day*, *good morning*, *hello*, *thank you*, *please* et *goodbye*. Texte sous licence CC BY-SA 4.0 : l'attribution doit figurer dans l'app (écran « À propos »).

Pipeline :

1. `python3 tools/fetch_candidates.py` → `data/sources/candidates.json` (candidats bruts, avec l'URL de la page source).
2. `python3 tools/build_words.py` → `data/words/*.json` (un terme par pays). Choix automatique : premier terme du premier sens retenu ; `data/sources/overrides.json` impose un autre terme. Grec et bulgare : translittération par le module `xlit` du Wiktionnaire (cache dans `data/sources/xlit-cache.json`).

Reste à la main (statut `auto` tant que non validé par un locuteur) :

- `reads` : le « se lit » à la française, à rédiger puis relire.
- `accept` : graphies alternatives acceptées en mode Écrire.
- Relecture du choix du terme (voir TODO du README).

## Termes d'usage courant (`overrides.json`)

Le premier terme de Wiktionary est parfois correct mais pas celui qu'on dit au quotidien (ex. luxembourgeois : *Moien*, pas *gudden Dag*). `data/sources/overrides.json` impose le terme (mot → pays → terme), même absent de Wiktionary (`source: "manual"`). Chaque terme imposé doit être confirmé par sa page Wiktionary (définition dans la langue visée) ; seule exception non sourcée : romanche « Per plaschair ». Ces choix restent à faire valider par un locuteur (`status` reste `auto`).
