import type { CountryCode } from '../../../types';
import type { MapState } from '../../../map/EuropeMap';
import { getCountry } from '../../../data/countries';

export interface Region {
  name: string;
  countries: CountryCode[];
}

/** Zones de l'indice : chaque pays appartient à exactement une zone. */
export const REGIONS: Region[] = [
  { name: 'le nord de l\'Europe', countries: ['DK', 'FI', 'IS', 'NO', 'SE', 'EE', 'LV', 'LT'] },
  { name: 'l\'ouest de l\'Europe', countries: ['FR', 'DE', 'NL', 'LU', 'CH'] },
  { name: 'le sud de l\'Europe', countries: ['ES', 'PT', 'IT', 'GR', 'MT', 'HR', 'SI'] },
  { name: 'l\'Europe centrale et orientale', countries: ['PL', 'CZ', 'SK', 'HU', 'RO', 'BG'] },
];

export function regionOf(code: CountryCode): Region | undefined {
  return REGIONS.find((r) => r.countries.includes(code));
}

/** Indice : toute la zone de la bonne réponse est surlignée (« sélectionnée »). */
export function hintStates(answer: CountryCode): Partial<Record<CountryCode, MapState>> {
  const out: Partial<Record<CountryCode, MapState>> = {};
  for (const c of regionOf(answer)?.countries ?? []) out[c] = 'selected';
  return out;
}

/** États de la carte après la réponse : bonne réponse en vert, erreur en motif. */
export function resultStates(answer: CountryCode, picked: CountryCode): Partial<Record<CountryCode, MapState>> {
  return picked === answer ? { [answer]: 'correct' } : { [picked]: 'wrong', [answer]: 'correct' };
}

/** Un indice demandé compte comme une faute légère : enregistré « à revoir » même si juste. */
export function recordedCorrect(correct: boolean, hintUsed: boolean): boolean {
  return correct && !hintUsed;
}

export function findMessage(correct: boolean, hintUsed: boolean, answer: CountryCode): string {
  const name = getCountry(answer)?.nameFr ?? answer;
  if (!correct) return `Presque ! C'est ${withArticle(name)}.`;
  return hintUsed ? 'Juste, avec un indice. On le reverra.' : 'Exact !';
}

const NO_ARTICLE = new Set(['Malte']);
const PLURAL = new Set(['Pays-Bas']);
const MASC = new Set(['Danemark', 'Luxembourg', 'Portugal', 'Royaume-Uni']);

/** « la Pologne », « le Danemark », « les Pays-Bas », « l'Italie », « Malte ». */
export function withArticle(name: string): string {
  if (NO_ARTICLE.has(name)) return name;
  if (PLURAL.has(name)) return `les ${name}`;
  if (/^[AEIOUYÉ]/i.test(name)) return `l'${name}`;
  if (name === 'République tchèque') return 'la République tchèque';
  if (name === 'Suisse' || MASC.has(name)) return name === 'Suisse' ? 'la Suisse' : `le ${name}`;
  return /e$/.test(name) ? `la ${name}` : `le ${name}`;
}
