import type { CountryCode } from '../types';

/** Noms français des 26 pays (docs/LANGUES.md). Utilisés pour les aria-label de la carte. */
export const COUNTRY_NAMES_FR: Record<CountryCode, string> = {
  DE: 'Allemagne', BG: 'Bulgarie', HR: 'Croatie', DK: 'Danemark', ES: 'Espagne', EE: 'Estonie',
  FI: 'Finlande', FR: 'France', GR: 'Grèce', HU: 'Hongrie', IS: 'Islande', IT: 'Italie',
  LV: 'Lettonie', LT: 'Lituanie', LU: 'Luxembourg', MT: 'Malte', NO: 'Norvège', NL: 'Pays-Bas',
  PL: 'Pologne', PT: 'Portugal', RO: 'Roumanie', SK: 'Slovaquie', SI: 'Slovénie', SE: 'Suède',
  CZ: 'République tchèque', CH: 'Suisse',
};
