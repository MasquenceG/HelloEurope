import { describe, expect, it } from 'vitest';
import type { CountryCode, WordEntry, WordFile } from '../types';
import { COUNTRIES } from '../data/countries';
import { entriesFor, getWord, listWords } from '../data/words';
import { newProgress, nextProgress } from './leitner';
import { seededRng } from './random';
import { generateSession } from './session';

const NOW = 1_700_000_000_000;

function makeWord(withReads: (c: CountryCode) => string | null): WordFile {
  const entries: WordEntry[] = COUNTRIES.map((c, i) => ({
    country: c.code, lang: c.lang, term: i === 3 ? 'same' : i === 4 ? 'same' : `mot${i}`,
    reads: withReads(c.code), accept: [], status: 'auto',
  }));
  return { id: 'test', fr: 'Test', entries };
}

const ALL = COUNTRIES.map((c) => c.code);

describe('data', () => {
  it('charge les mots depuis data/words', () => {
    expect(listWords().map((w) => w.id)).toEqual(['bonjour', 'merci', 'sil-vous-plait', 'au-revoir']);
    expect(getWord('merci')?.entries.length).toBe(26);
    expect(entriesFor('sil-vous-plait').every((e) => e.term)).toBe(true);
  });
});

describe('generateSession', () => {
  const word = makeWord(() => 'mo-t');

  it('QCM : 4 choix sans doublon (libellé), bonne réponse présente, tous les variants', () => {
    for (const variant of ['language', 'country', 'listen'] as const) {
      const { questions } = generateSession({
        word, mode: 'qcm', selected: ALL, progress: [], now: NOW, size: 26, qcmVariant: variant, rng: seededRng(7),
      });
      expect(questions.length).toBe(26);
      for (const q of questions) {
        if (q.mode !== 'qcm') throw new Error('mode');
        const labels = q.choices.map((c) => c.label.toLowerCase());
        expect(q.choices.length).toBe(4);
        expect(new Set(labels).size).toBe(4);
        expect(q.choices.some((c) => c.country === q.answer)).toBe(true);
      }
    }
  });

  it('respecte les pays sélectionnés (questions et distracteurs)', () => {
    const selected: CountryCode[] = ['FR', 'DE', 'IT', 'ES', 'PT'];
    const { questions } = generateSession({
      word, mode: 'qcm', selected, progress: [], now: NOW, size: 20, rng: seededRng(3),
    });
    expect(questions.length).toBe(5);
    for (const q of questions) {
      expect(selected).toContain(q.country);
      if (q.mode === 'qcm') for (const c of q.choices) expect(selected).toContain(c.country);
    }
  });

  it('complète avec d’autres pays si la sélection est trop petite', () => {
    const { questions } = generateSession({
      word, mode: 'qcm', selected: ['FR', 'DE'], progress: [], now: NOW, qcmVariant: 'country', rng: seededRng(2),
    });
    for (const q of questions) if (q.mode === 'qcm') expect(q.choices.length).toBe(4);
  });

  it('priorise les éléments dus avant les nouveaux, et écarte les non échus', () => {
    const due = nextProgress(newProgress('test', 'IT', 'learn'), false, NOW - 1000);
    const later = nextProgress(nextProgress(newProgress('test', 'FR', 'learn'), true, NOW), true, NOW);
    const { questions } = generateSession({
      word, mode: 'learn', selected: ['FR', 'IT', 'DE', 'ES'], progress: [due, later], now: NOW, rng: seededRng(1),
    });
    expect(questions[0]!.country).toBe('IT');
    expect(questions.map((q) => q.country)).not.toContain('FR');
    expect(questions.length).toBe(3);
  });

  it('Écrire : ignore les entrées sans « se lit » et le signale', () => {
    const w = makeWord((c) => (c === 'GR' || c === 'FR' ? 'ka-li' : null));
    const s = generateSession({ word: w, mode: 'write', selected: ALL, progress: [], now: NOW, rng: seededRng(4) });
    expect(s.questions.map((q) => q.country).sort()).toEqual(['FR', 'GR']);
    expect(s.skipped.filter((x) => x.reason === 'no-reads').length).toBe(24);
    const q = s.questions[0]!;
    if (q.mode !== 'write') throw new Error('mode');
    expect(q.tiles?.length).toBeGreaterThanOrEqual(2);
  });

  it('entrées réelles sans « se lit » : session Écrire vide mais explicite', () => {
    const s = generateSession({
      word: getWord('bonjour')!, mode: 'write', selected: ALL, progress: [], now: NOW,
    });
    expect(s.questions).toEqual([]);
    expect(s.skipped.length).toBeGreaterThan(0);
  });

  it('ignore les entrées sans term', () => {
    const w = makeWord(() => null);
    w.entries[0]!.term = null;
    const s = generateSession({ word: w, mode: 'find-country', selected: ALL, progress: [], now: NOW, size: 99 });
    expect(s.questions.length).toBe(25);
    expect(s.skipped).toContainEqual({ country: 'DE', reason: 'no-term' });
  });
});
