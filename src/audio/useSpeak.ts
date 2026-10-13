import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { WordEntry, WordId } from '../types';
import { SLOW_RATE, canSpeak, speak, stop } from './speak';

export type SpeakState = 'idle' | 'playing' | 'unavailable';

export interface UseSpeak {
  /** Lecture à vitesse normale. */
  speak: () => void;
  /** Lecture lente (0.6). */
  slow: () => void;
  state: SpeakState;
  /** null tant que la disponibilité est en cours de vérification. */
  available: boolean | null;
}

/** Hook du bouton « Écouter ». Message si indisponible : « Audio indisponible pour cette langue ». */
export function useSpeak(entry: WordEntry, wordId?: WordId): UseSpeak {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const run = useRef(0);

  useEffect(() => {
    let alive = true;
    setAvailable(null);
    canSpeak(entry, { wordId }).then((ok) => {
      if (alive) setAvailable(ok);
    });
    return () => {
      alive = false;
    };
  }, [entry.lang, entry.country, entry.native, entry.term, wordId]);

  // Arrêt à la sortie de l'écran.
  useEffect(() => () => {
    run.current++;
    stop();
  }, []);

  const play = useCallback(
    (rate: number) => {
      const id = ++run.current;
      setPlaying(true);
      speak(entry, { rate, wordId }).then((r) => {
        if (id !== run.current) return; // une lecture plus récente a pris le relais
        setPlaying(false);
        if (r === 'unavailable') setAvailable(false);
      });
    },
    [entry, wordId],
  );

  const state: SpeakState = available === false ? 'unavailable' : playing ? 'playing' : 'idle';
  return { speak: () => play(1), slow: () => play(SLOW_RATE), state, available };
}
