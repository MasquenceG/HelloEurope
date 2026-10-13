import type { Country, CountryCode } from '../types';

/** Les 26 pays (une langue = un pays), voir docs/LANGUES.md. */
export const COUNTRIES: Country[] = [
  { code: 'DE', nameFr: 'Allemagne', lang: 'de', langNameFr: 'Allemand' },
  { code: 'BG', nameFr: 'Bulgarie', lang: 'bg', langNameFr: 'Bulgare' },
  { code: 'HR', nameFr: 'Croatie', lang: 'hr', langNameFr: 'Croate' },
  { code: 'DK', nameFr: 'Danemark', lang: 'da', langNameFr: 'Danois' },
  { code: 'ES', nameFr: 'Espagne', lang: 'es', langNameFr: 'Espagnol' },
  { code: 'EE', nameFr: 'Estonie', lang: 'et', langNameFr: 'Estonien' },
  { code: 'FI', nameFr: 'Finlande', lang: 'fi', langNameFr: 'Finnois' },
  { code: 'FR', nameFr: 'France', lang: 'fr', langNameFr: 'Français' },
  { code: 'GR', nameFr: 'Grèce', lang: 'el', langNameFr: 'Grec' },
  { code: 'HU', nameFr: 'Hongrie', lang: 'hu', langNameFr: 'Hongrois' },
  { code: 'IS', nameFr: 'Islande', lang: 'is', langNameFr: 'Islandais' },
  { code: 'IT', nameFr: 'Italie', lang: 'it', langNameFr: 'Italien' },
  { code: 'LV', nameFr: 'Lettonie', lang: 'lv', langNameFr: 'Letton' },
  { code: 'LT', nameFr: 'Lituanie', lang: 'lt', langNameFr: 'Lituanien' },
  { code: 'LU', nameFr: 'Luxembourg', lang: 'lb', langNameFr: 'Luxembourgeois' },
  { code: 'MT', nameFr: 'Malte', lang: 'mt', langNameFr: 'Maltais' },
  { code: 'NO', nameFr: 'Norvège', lang: 'nb', langNameFr: 'Norvégien' },
  { code: 'NL', nameFr: 'Pays-Bas', lang: 'nl', langNameFr: 'Néerlandais' },
  { code: 'PL', nameFr: 'Pologne', lang: 'pl', langNameFr: 'Polonais' },
  { code: 'PT', nameFr: 'Portugal', lang: 'pt', langNameFr: 'Portugais' },
  { code: 'CZ', nameFr: 'République tchèque', lang: 'cs', langNameFr: 'Tchèque' },
  { code: 'RO', nameFr: 'Roumanie', lang: 'ro', langNameFr: 'Roumain' },
  { code: 'SK', nameFr: 'Slovaquie', lang: 'sk', langNameFr: 'Slovaque' },
  { code: 'SI', nameFr: 'Slovénie', lang: 'sl', langNameFr: 'Slovène' },
  { code: 'SE', nameFr: 'Suède', lang: 'sv', langNameFr: 'Suédois' },
  { code: 'CH', nameFr: 'Suisse', lang: 'rm', langNameFr: 'Romanche' },
];

const BY_CODE = new Map<CountryCode, Country>(COUNTRIES.map((c) => [c.code, c]));

export function getCountry(code: CountryCode): Country | undefined {
  return BY_CODE.get(code);
}
