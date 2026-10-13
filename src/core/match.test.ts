import { describe, expect, it } from 'vitest';
import type { WordEntry } from '../types';
import { buildTiles, isCorrectAnswer, isCorrectTiles, normalizeAnswer, splitSyllables } from './match';
import { seededRng } from './random';

const entry: WordEntry = {
  country: 'GR', lang: 'el', native: 'Καλημέρα', term: 'Kaliméra', reads: 'ka-li-mé-ra',
  accept: ['kalimera!'], status: 'reviewed',
};

describe('match', () => {
  it('ignore casse, accents, tirets, espaces et apostrophes', () => {
    expect(normalizeAnswer("Ka-li MÉ’ra")).toBe('kalimera');
    expect(isCorrectAnswer('KALIMERA', entry)).toBe(true);
    expect(isCorrectAnswer('ka li mé ra', entry)).toBe(true);
    expect(isCorrectAnswer('ka-li-me-ra', entry)).toBe(true);
    expect(isCorrectAnswer('kalimeras', entry)).toBe(false);
    expect(isCorrectAnswer('   ', entry)).toBe(false);
  });

  it('plie les lettres spéciales (ß, þ, ħ)', () => {
    expect(normalizeAnswer('Straße')).toBe('strasse');
    expect(normalizeAnswer('þakka')).toBe('thakka');
    expect(normalizeAnswer('bonġu')).toBe('bongu');
  });

  it('découpe les syllabes', () => {
    expect(splitSyllables('ka-li-mé-ra')).toEqual(['ka', 'li', 'mé', 'ra']);
  });

  it('tuiles : syllabes + leurres uniques, jamais égaux aux vraies', () => {
    const tiles = buildTiles('ka-li-mé-ra', ['ka-li-nik-ta', 'ka-li-nik-ta', 'o-ri-ga-to'], seededRng(1));
    const texts = tiles.map((t) => normalizeAnswer(t.text));
    expect(new Set(texts).size).toBe(texts.length);
    expect(tiles.length).toBe(7);
    for (const s of ['ka', 'li', 'me', 'ra']) expect(texts).toContain(s);
  });

  it('valide un assemblage de tuiles', () => {
    expect(isCorrectTiles(['ka', 'li', 'mé', 'ra'], 'ka-li-mé-ra')).toBe(true);
    expect(isCorrectTiles(['li', 'ka', 'mé', 'ra'], 'ka-li-mé-ra')).toBe(false);
  });
});
