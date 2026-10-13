import type { CountryCode, Mode, Progress, WordEntry, WordFile } from '../types';
import { getCountry } from '../data/countries';
import { filterPlayable } from '../data/words';
import { isDue, isNew } from './leitner';
import { buildTiles, normalizeAnswer, splitSyllables, type Tile } from './match';
import { shuffle, type Rng } from './random';
import type { WriteDifficulty } from './store';

export type QcmVariant = 'language' | 'country' | 'listen';

export interface Choice {
  country: CountryCode;
  label: string;
}

interface Base {
  wordId: string;
  country: CountryCode;
  entry: WordEntry;
}

export type Question =
  | (Base & { mode: 'learn' })
  | (Base & { mode: 'qcm'; variant: QcmVariant; choices: Choice[]; answer: CountryCode })
  | (Base & { mode: 'write'; difficulty: WriteDifficulty; tiles?: Tile[] })
  | (Base & { mode: 'find-country'; answer: CountryCode });

export type SkipReason = 'no-term' | 'no-reads';

export interface Session {
  questions: Question[];
  /** Pays écartés (ex. mode Écrire sans « se lit »), à signaler à l'utilisateur. */
  skipped: { country: CountryCode; reason: SkipReason }[];
}

export interface SessionOptions {
  word: WordFile;
  mode: Mode;
  selected: CountryCode[];
  progress: Progress[];
  now: number;
  /** Nombre max de questions (défaut 10). */
  size?: number;
  /** Fixe la variante QCM ; sinon tirée au hasard par question. */
  qcmVariant?: QcmVariant;
  difficulty?: WriteDifficulty;
  rng?: Rng;
}

const CHOICES = 4;

/** Dus d'abord (boîte basse, échéance ancienne), puis nouveaux ; le reste est écarté. */
function prioritize(
  entries: WordEntry[], mode: Mode, wordId: string, progress: Progress[], now: number, rng: Rng,
): WordEntry[] {
  const byCountry = new Map(
    progress.filter((p) => p.wordId === wordId && p.mode === mode).map((p) => [p.country, p]),
  );
  const seen = entries.filter((e) => !isNew(byCountry.get(e.country)) && isDue(byCountry.get(e.country), now));
  seen.sort((a, b) => {
    const pa = byCountry.get(a.country)!;
    const pb = byCountry.get(b.country)!;
    return pa.box - pb.box || pa.due - pb.due;
  });
  const fresh = shuffle(entries.filter((e) => isNew(byCountry.get(e.country))), rng);
  return [...seen, ...fresh];
}

/** Score de proximité (petit = plus plausible) : même écriture, longueur proche. */
function distance(target: WordEntry, other: WordEntry): number {
  const scriptGap = (target.native ? 1 : 0) === (other.native ? 1 : 0) ? 0 : 3;
  const lenGap = Math.abs((target.term ?? '').length - (other.term ?? '').length);
  return scriptGap + lenGap;
}

/**
 * Distracteurs sans doublon (par libellé normalisé). Pays sélectionnés d'abord,
 * complétés par les autres pays si la sélection est trop petite.
 */
function pickDistractors(
  target: WordEntry, pool: WordEntry[], selected: Set<CountryCode>, label: (e: WordEntry) => string,
  count: number, rng: Rng,
): WordEntry[] {
  const used = new Set([normalizeAnswer(label(target))]);
  const out: WordEntry[] = [];
  for (const group of [pool.filter((e) => selected.has(e.country)), pool.filter((e) => !selected.has(e.country))]) {
    const ranked = shuffle(group, rng)
      .map((e) => ({ e, d: distance(target, e) + rng() * 2 }))
      .sort((a, b) => a.d - b.d);
    for (const { e } of ranked) {
      if (out.length >= count) return out;
      if (e.country === target.country) continue;
      const key = normalizeAnswer(label(e));
      if (key === '' || used.has(key)) continue;
      used.add(key);
      out.push(e);
    }
  }
  return out;
}

const countryName = (e: WordEntry) => getCountry(e.country)?.nameFr ?? e.country;
const langName = (e: WordEntry) => getCountry(e.country)?.langNameFr ?? e.lang;
const termOf = (e: WordEntry) => e.term ?? '';

function buildQcm(base: Base, variant: QcmVariant, pool: WordEntry[], selected: Set<CountryCode>, rng: Rng): Question {
  const label = variant === 'language' ? langName : variant === 'country' ? countryName : termOf;
  const others = pickDistractors(base.entry, pool, selected, label, CHOICES - 1, rng);
  const choices = shuffle([base.entry, ...others], rng).map((e) => ({ country: e.country, label: label(e) }));
  return { ...base, mode: 'qcm', variant, choices, answer: base.country };
}

export function generateSession(opts: SessionOptions): Session {
  const { word, mode, now, progress } = opts;
  const rng = opts.rng ?? Math.random;
  const size = opts.size ?? 10;
  const selected = new Set(opts.selected);
  const playable = filterPlayable(word.entries);
  const inSelection = playable.filter((e) => selected.has(e.country));

  const skipped: Session['skipped'] = word.entries
    .filter((e) => selected.has(e.country) && !playable.includes(e))
    .map((e) => ({ country: e.country, reason: 'no-term' as const }));

  let candidates = inSelection;
  if (mode === 'write') {
    // Le mode Écrire exige « se lit » (tuiles et correction).
    candidates = inSelection.filter((e) => !!e.reads && splitSyllables(e.reads).length > 0);
    for (const e of inSelection) {
      if (!candidates.includes(e)) skipped.push({ country: e.country, reason: 'no-reads' });
    }
  }

  const chosen = prioritize(candidates, mode, word.id, progress, now, rng).slice(0, size);
  const decoySource = playable.map((e) => e.reads).filter((r): r is string => !!r);

  const questions = chosen.map((entry): Question => {
    const base: Base = { wordId: word.id, country: entry.country, entry };
    switch (mode) {
      case 'learn':
        return { ...base, mode };
      case 'find-country':
        return { ...base, mode, answer: entry.country };
      case 'write': {
        const difficulty = opts.difficulty ?? 'easy';
        const tiles = difficulty === 'easy'
          ? buildTiles(entry.reads!, decoySource.filter((r) => r !== entry.reads), rng)
          : undefined;
        return { ...base, mode, difficulty, tiles };
      }
      case 'qcm': {
        const variants: QcmVariant[] = ['language', 'country', 'listen'];
        const variant = opts.qcmVariant ?? variants[Math.floor(rng() * variants.length)]!;
        return buildQcm(base, variant, playable, selected, rng);
      }
    }
  });

  return { questions, skipped };
}
