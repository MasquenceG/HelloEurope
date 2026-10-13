import { useCallback, useEffect, useState } from 'preact/hooks';
import { COUNTRIES } from '../../data/countries';
import { getStore } from '../../core/store';
import type { CountryCode, Progress, WordId } from '../../types';

/** Boîte à partir de laquelle un pays est « maîtrisé » (dans au moins un mode). */
export const MASTERED_BOX = 4;

export type FoundState = 'unknown' | 'learning' | 'mastered';

export interface CountryLevel {
  /** Meilleure boîte de Leitner parmi les 4 modes (0..5). */
  box: number;
  state: FoundState;
  /** Au moins un mode à revoir (vu et échu). */
  due: boolean;
}

/** Niveau par pays pour un mot, à partir de la progression de tous les modes. */
export function levelsFor(progress: Progress[], wordId: WordId, now: number): Record<CountryCode, CountryLevel> {
  const out = {} as Record<CountryCode, CountryLevel>;
  for (const c of COUNTRIES) out[c.code] = { box: 0, state: 'unknown', due: false };
  for (const p of progress) {
    if (p.wordId !== wordId) continue;
    const l = out[p.country];
    if (!l) continue;
    l.box = Math.max(l.box, p.box);
    if (p.box >= 1 && p.due <= now) l.due = true;
    if (p.box >= MASTERED_BOX) l.state = 'mastered';
    else if ((p.box >= 1 || p.seen > 0) && l.state === 'unknown') l.state = 'learning';
  }
  return out;
}

export function summarize(levels: Record<CountryCode, CountryLevel>) {
  const all = Object.values(levels);
  return {
    total: all.length,
    mastered: all.filter((l) => l.state === 'mastered').length,
    learning: all.filter((l) => l.state === 'learning').length,
    fresh: all.filter((l) => l.state === 'unknown').length,
    found: all.filter((l) => l.state !== 'unknown').length,
  };
}

/** Toute la progression stockée (rechargée à l'ouverture de l'écran). */
export function useAllProgress() {
  const [progress, setProgress] = useState<Progress[]>([]);
  const [ready, setReady] = useState(false);
  const reload = useCallback(async () => {
    const store = await getStore();
    setProgress(await store.listProgress());
    setReady(true);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { progress, ready, reload };
}
