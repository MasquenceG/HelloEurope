import { useState } from 'preact/hooks';
import type { CountryCode } from '../../../types';
import { useSpeak } from '../../../audio/useSpeak';
import type { Question } from '../../../core/session';
import { Feedback } from '../../../ui/Feedback';
import { ListenButton } from '../../../ui/ListenButton';
import { choiceStatus, feedbackDetail, feedbackMessage, promptText, type ChoiceStatus } from './logic';

type Qcm = Extract<Question, { mode: 'qcm' }>;

interface Props {
  question: Qcm;
  onAnswer: (correct: boolean) => void;
  onContinue: () => void;
}

const STYLE: Record<ChoiceStatus, { border: string; mark: string; bg: string }> = {
  idle: { border: '2px solid var(--line-2)', mark: '', bg: 'var(--panel-2)' },
  rest: { border: '2px solid var(--line)', mark: '', bg: 'var(--panel-2)' },
  correct: { border: '3px solid var(--ok)', mark: '✓ ', bg: 'var(--panel)' },
  wrong: { border: '3px dashed var(--ko)', mark: '✕ ', bg: 'var(--panel)' },
};

function Prompt({ question }: { question: Qcm }) {
  const { entry, wordId, variant } = question;
  const { available } = useSpeak(entry, wordId);
  const accent = 'var(--qcm)';
  const showWord = variant !== 'listen' || available === false;
  return (
    <div style={{ background: 'var(--panel)', border: '1px solid var(--line-2)', borderRadius: "24px", padding: "16px", display: 'flex', flexDirection: 'column', gap: "12px" }}>
      {showWord && (
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: "0px", fontSize: "34px", fontWeight: 800, overflowWrap: 'anywhere' }}>{entry.term}</p>
          {variant !== 'listen' && entry.reads && (
            <p style={{ margin: '4px 0 0', fontSize: "15px", color: 'var(--muted)' }}>Se lit <strong style={{ color: 'var(--text)' }}>{entry.reads}</strong></p>
          )}
          {variant === 'listen' && (
            <p style={{ margin: '8px 0 0', fontSize: "14px", color: 'var(--muted)' }}>Audio indisponible : voici le mot à la place.</p>
          )}
        </div>
      )}
      {available !== false && <ListenButton entry={entry} wordId={wordId} background={accent} withSlow />}
    </div>
  );
}

/** Une question de QCM ; à remonter (key) à chaque nouvelle question. */
export function QcmQuestion({ question, onAnswer, onContinue }: Props) {
  const [picked, setPicked] = useState<CountryCode | null>(null);
  const done = picked !== null;
  const pick = (country: CountryCode) => {
    if (done) return;
    setPicked(country);
    onAnswer(country === question.answer);
  };
  const correct = picked === question.answer;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: "12px", flex: 1, paddingTop: "16px" }}>
      <h2 style={{ margin: "0px", fontSize: "18px" }}>{promptText(question.variant)}</h2>
      <Prompt question={question} />
      <div role="group" aria-label="Réponses" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: "10px" }}>
        {question.choices.map((c) => {
          const status = choiceStatus(c.country, picked, question.answer);
          const s = STYLE[status];
          return (
            <button
              key={c.country}
              aria-pressed={picked === c.country}
              aria-disabled={done}
              onClick={() => pick(c.country)}
              style={{ minHeight: "64px", padding: '8px 10px', borderRadius: "16px", border: s.border, background: s.bg, color: 'var(--text)', fontWeight: 700, fontSize: "16px", overflowWrap: 'anywhere', cursor: done ? 'default' : 'pointer' }}
            >
              {s.mark}{c.label}
              {status === 'correct' && <span style={SR}> (bonne réponse)</span>}
              {status === 'wrong' && <span style={SR}> (ta réponse, fausse)</span>}
            </button>
          );
        })}
      </div>
      {done && (
        <Feedback
          correct={correct}
          message={feedbackMessage(correct, question.choices, question.answer)}
          detail={feedbackDetail(question.entry)}
          onContinue={onContinue}
        />
      )}
    </div>
  );
}

const SR = { position: 'absolute', width: "1px", height: "1px", overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } as const;
