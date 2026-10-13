import type { WriteDifficulty } from '../../../core/store';

/**
 * Indice du mode Écrire : les `count` premières lettres du « se lit » (tirets ignorés),
 * suivies de « … ». Renvoie '' si le « se lit » est vide.
 */
export function hintPrefix(reads: string, count = 2): string {
  const letters = [...reads.replace(/[-\s]/g, '')];
  if (letters.length === 0) return '';
  const n = Math.min(Math.max(1, count), letters.length);
  return letters.slice(0, n).join('') + (n < letters.length ? '…' : '');
}

/**
 * Politique de l'indice : un indice demandé compte comme une faute légère.
 * La réponse est jugée juste à l'écran, mais enregistrée comme « à revoir »
 * (answer(false) : boîte de Leitner abaissée, question reproposée une fois).
 */
export function recordedCorrect(correct: boolean, hintUsed: boolean): boolean {
  return correct && !hintUsed;
}

export interface WriteOutcome {
  /** Style du bandeau (vert si juste à l'écran). */
  correct: boolean;
  message: string;
}

export function writeOutcome(correct: boolean, hintUsed: boolean): WriteOutcome {
  if (!correct) return { correct: false, message: 'Presque !' };
  if (hintUsed) return { correct: true, message: 'Juste, avec un indice. On le reverra.' };
  return { correct: true, message: 'Exact !' };
}

/** Texte de l'écran vide : nombre de pays écartés faute de « se lit ». */
export function noReadsMessage(count: number): string {
  return count > 1
    ? `Le « se lit » de ce mot n'est pas encore rédigé pour ces langues (${count} pays concernés).`
    : 'Le « se lit » de ce mot n\'est pas encore rédigé pour cette langue (1 pays concerné).';
}

export const DIFFICULTY_LABEL: Record<WriteDifficulty, string> = { easy: 'Facile', hard: 'Difficile' };
