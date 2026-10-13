import type { WordEntry } from '../types';
import { shuffle, type Rng } from './random';

const SPECIAL: Record<string, string> = {
  'ß': 'ss', 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'đ': 'd', 'ð': 'd', 'þ': 'th',
  'ł': 'l', 'ħ': 'h', 'ı': 'i',
};

/** Minuscules, sans accents, sans espaces/tirets/apostrophes/ponctuation. */
export function normalizeAnswer(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ßøæœđðþłħı]/g, (c) => SPECIAL[c] ?? c)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\s\-‐‑–—'’`´‘.,!?;:]/g, '');
}

/** Réponses valides d'une entrée : « se lit », terme latin et variantes `accept`. */
export function acceptedAnswers(entry: WordEntry): string[] {
  const all = [entry.reads, entry.term, ...entry.accept].filter((s): s is string => !!s);
  return [...new Set(all.map(normalizeAnswer).filter((s) => s !== ''))];
}

export function isCorrectAnswer(input: string, entry: WordEntry): boolean {
  const n = normalizeAnswer(input);
  return n !== '' && acceptedAnswers(entry).includes(n);
}

/** Découpe « ka-li-mé-ra » en syllabes. */
export function splitSyllables(reads: string): string[] {
  return reads.split('-').map((s) => s.trim()).filter((s) => s !== '');
}

export interface Tile {
  id: number;
  text: string;
}

/**
 * Tuiles du mode facile : syllabes de `reads` + leurres (syllabes d'autres mots),
 * mélangées. Les leurres sont dédoublonnés et jamais égaux à une vraie syllabe.
 */
export function buildTiles(reads: string, decoySource: string[], rng: Rng, decoyCount = 3): Tile[] {
  const real = splitSyllables(reads);
  const seen = new Set(real.map(normalizeAnswer));
  const decoys: string[] = [];
  for (const s of shuffle(decoySource.flatMap(splitSyllables), rng)) {
    const n = normalizeAnswer(s);
    if (decoys.length >= decoyCount) break;
    if (n === '' || seen.has(n)) continue;
    seen.add(n);
    decoys.push(s);
  }
  return shuffle([...real, ...decoys], rng).map((text, id) => ({ id, text }));
}

/** Vérifie l'assemblage de tuiles (mode facile) contre `reads`. */
export function isCorrectTiles(selected: string[], reads: string): boolean {
  return normalizeAnswer(selected.join('')) === normalizeAnswer(reads);
}
