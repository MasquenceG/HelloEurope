import type { CountryCode, Mode, Progress, WordId } from '../types';

export const MIN_BOX = 1;
export const MAX_BOX = 5;
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Délai avant la prochaine révision, en jours, selon la boîte (1..5). */
export const BOX_INTERVAL_DAYS: Record<number, number> = { 1: 0, 2: 1, 3: 2, 4: 4, 5: 8 };

export function newProgress(wordId: WordId, country: CountryCode, mode: Mode): Progress {
  return { wordId, country, mode, box: 0, due: 0, seen: 0, wrong: 0 };
}

/** Bonne réponse : boîte +1 (max 5). Erreur : retour en boîte 1, à revoir tout de suite. */
export function nextProgress(progress: Progress, correct: boolean, now: number): Progress {
  const box = correct ? Math.min(MAX_BOX, Math.max(MIN_BOX, progress.box + 1)) : MIN_BOX;
  return {
    ...progress,
    box,
    due: now + (BOX_INTERVAL_DAYS[box] ?? 0) * DAY_MS,
    seen: progress.seen + 1,
    wrong: progress.wrong + (correct ? 0 : 1),
  };
}

/** Un élément jamais vu (box 0) ou échu est dû. */
export function isDue(progress: Progress | undefined, now: number): boolean {
  return !progress || progress.box === 0 || progress.due <= now;
}

export function isNew(progress: Progress | undefined): boolean {
  return !progress || progress.box === 0;
}

export function isMastered(progress: Progress | undefined): boolean {
  return !!progress && progress.box >= MAX_BOX;
}
