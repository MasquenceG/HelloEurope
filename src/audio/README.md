# Audio

Ordre de lecture : voix **locale** du navigateur (`localService === true`) puis clip embarqué, sinon bouton désactivé (« Audio indisponible pour cette langue »). Texte prononcé : `entry.native ?? entry.term`.

## Ajouter des clips

1. Produire un fichier court (mono, ~0,5-2 s) par mot et par pays, en `.mp3` (ou `.ogg`).
2. Le placer dans `public/audio/<wordId>/<country>.mp3`, ex. `public/audio/bonjour/CH.mp3`.
3. Appeler `speak(entry, { wordId })` / `useSpeak(entry, wordId)` : sans `wordId`, aucun clip n'est cherché.
4. Le clip est détecté par requête `HEAD` (type MIME audio exigé, pour ignorer le repli SPA). Ajouter `mp3`/`ogg` au précache du service worker pour le hors-ligne.
5. Vérifier avec `getAudioReport()` (`AudioStatus.ts`) : la couverture passe à `clip`.

Le chemin est résolu par `clipUrl()` dans `speak.ts`.
