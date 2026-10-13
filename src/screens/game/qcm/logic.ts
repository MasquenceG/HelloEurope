import type { Choice, QcmVariant } from '../../../core/session';
import type { CountryCode, WordEntry } from '../../../types';

export type ChoiceStatus = 'idle' | 'correct' | 'wrong' | 'rest';

/** État visuel d'un choix : avant réponse tout est 'idle' ; après, bonne / mauvaise / neutre. */
export function choiceStatus(
  choice: CountryCode, picked: CountryCode | null, answer: CountryCode,
): ChoiceStatus {
  if (picked === null) return 'idle';
  if (choice === answer) return 'correct';
  if (choice === picked) return 'wrong';
  return 'rest';
}

export function feedbackMessage(correct: boolean, choices: Choice[], answer: CountryCode): string {
  if (correct) return 'Exact !';
  const label = choices.find((c) => c.country === answer)?.label ?? '';
  return `Presque ! C'est ${label}.`;
}

/** Détail du bandeau : mot + « se lit » (si dispo). */
export function feedbackDetail(entry: WordEntry): string {
  const parts = [entry.term, entry.reads ? `se lit « ${entry.reads} »` : null];
  return parts.filter(Boolean).join(' · ');
}

export function promptText(variant: QcmVariant, frWord = 'ce mot', langName = 'cette langue'): string {
  switch (variant) {
    case 'word': return `Comment dit-on « ${frWord} » en ${langName} ?`;
    case 'country': return 'Dans quel pays dit-on ce mot ?';
  }
}

/** Pas assez de pays pour proposer 4 choix distincts. */
export const MIN_COUNTRIES_QCM = 4;
