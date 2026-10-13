// Point d'entrée PWA autonome (chargé par index.html) : polices locales + service worker.
// Quand main.tsx fera ces imports lui-même, ce fichier peut être retiré d'index.html (initPwa est idempotent).
import './fonts.css';
import { initPwa } from './register';

initPwa();
