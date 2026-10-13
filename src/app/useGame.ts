import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { nextProgress, newProgress } from '../core/leitner';
import { generateSession, type Question, type Session } from '../core/session';
import { getStore } from '../core/store';
import { getWord } from '../data/words';
import type { Mode, WordId } from '../types';
import type { QcmVariant } from '../core/session';

export interface GameState {
  status: 'loading' | 'ready' | 'empty' | 'done';
  /** Question courante (status 'ready'). */
  question: Question | null;
  index: number;
  total: number;
  correctCount: number;
  skipped: Session['skipped'];
  /** À appeler une fois par question (mode learn : correct = true). Met à jour Leitner. */
  answer(correct: boolean): Promise<void>;
  /** Passe à la question suivante ; après la dernière, status = 'done'. */
  next(): void;
}

/**
 * Pilote une partie : charge réglages + progression, génère la session, enregistre les réponses.
 * Une réponse fausse remet la question en fin de file (une seule fois), sauf en QCM :
 * 10 questions, un pays une seule fois.
 */
export function useGame(mode: Mode, wordId?: WordId, qcmVariant?: QcmVariant): GameState {
  const [status, setStatus] = useState<GameState['status']>('loading');
  const [queue, setQueue] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [skipped, setSkipped] = useState<Session['skipped']>([]);
  const requeued = useRef(new Set<string>());

  useEffect(() => {
    let alive = true;
    (async () => {
      const store = await getStore();
      const settings = await store.getSettings();
      const id = wordId ?? settings.currentWordId ?? 'bonjour';
      const word = getWord(id);
      if (!word) return alive && setStatus('empty');
      const progress = await store.listProgress({ wordId: id, mode });
      const session = generateSession({
        word, mode, selected: settings.selectedCountries, progress, now: Date.now(),
        difficulty: settings.writeDifficulty, qcmVariant,
      });
      if (!alive) return;
      setQueue(session.questions);
      setSkipped(session.skipped);
      setIndex(0);
      setStatus(session.questions.length ? 'ready' : 'empty');
    })();
    return () => { alive = false; };
  }, [mode, wordId, qcmVariant]);

  const question = status === 'ready' ? queue[index] ?? null : null;

  const answer = useCallback(async (correct: boolean) => {
    const q = queue[index];
    if (!q) return;
    const store = await getStore();
    const prev = (await store.getProgress(q.wordId, q.country, mode)) ?? newProgress(q.wordId, q.country, mode);
    await store.saveProgress(nextProgress(prev, correct, Date.now()));
    if (correct) setCorrectCount((n) => n + 1);
    const key = `${q.wordId}:${q.country}`;
    if (!correct && mode !== 'qcm' && !requeued.current.has(key)) {
      requeued.current.add(key);
      setQueue((qs) => [...qs, q]);
    }
  }, [queue, index, mode]);

  const next = useCallback(() => {
    setIndex((i) => {
      if (i + 1 >= queue.length) { setStatus('done'); return i; }
      return i + 1;
    });
  }, [queue.length]);

  return { status, question, index, total: queue.length, correctCount, skipped, answer, next };
}
