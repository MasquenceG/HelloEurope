import { useEffect, useRef, useState } from 'preact/hooks';
import { isCorrectAnswer, isCorrectTiles } from '../../../core/match';
import type { Question } from '../../../core/session';
import { getCountry } from '../../../data/countries';
import { Feedback } from '../../../ui/Feedback';
import { ListenButton } from '../../../ui/ListenButton';
import { hintPrefix, recordedCorrect, writeOutcome } from './logic';

type WriteQuestion = Extract<Question, { mode: 'write' }>;

interface Props {
  question: WriteQuestion;
  /** Enregistre la réponse (appelé une seule fois). */
  onAnswer: (correct: boolean) => Promise<void>;
  onNext: () => void;
}

const secondary = { minHeight: '48px', borderRadius: '14px', border: '1px solid var(--line-2)', background: 'var(--panel-2)', fontWeight: 700, fontSize: '15px', padding: '0 16px' } as const;

/** Une question du mode Écrire (remontée via `key` à chaque question). */
export function WriteRound({ question, onAnswer, onNext }: Props) {
  const { entry, wordId } = question;
  const reads = entry.reads ?? '';
  const country = getCountry(entry.country);
  const easy = question.difficulty === 'easy' && !!question.tiles;
  const tiles = question.tiles ?? [];

  const [picked, setPicked] = useState<number[]>([]); // ids des tuiles, dans l'ordre
  const [text, setText] = useState('');
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<{ correct: boolean } | null>(null);
  const saved = useRef<Promise<void> | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!easy) input.current?.focus(); }, [easy]);

  const pickedTexts = picked.map((id) => tiles.find((t) => t.id === id)?.text ?? '');
  const hasAnswer = easy ? picked.length > 0 : text.trim() !== '';
  const given = easy ? pickedTexts.join('-') : text.trim();

  const check = () => {
    if (result || !hasAnswer) return;
    const correct = easy ? isCorrectTiles(pickedTexts, reads) : isCorrectAnswer(text, entry);
    setResult({ correct });
    saved.current = onAnswer(recordedCorrect(correct, hint));
  };
  const goNext = async () => {
    await saved.current;
    onNext();
  };

  const outcome = result ? writeOutcome(result.correct, hint) : null;

  return (
    <>
      <section aria-label="Mot à écrire" style={{ marginTop: '16px', padding: '16px', borderRadius: '24px', background: 'var(--panel)', border: '1px solid var(--line)' }}>
        <p style={{ margin: '0px' }}>
          <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '999px', background: 'var(--panel-2)', border: '1px solid var(--line-2)', fontSize: '13px', color: 'var(--muted)' }}>
            {country?.nameFr ?? entry.country} · {country?.langNameFr ?? entry.lang}
          </span>
        </p>
        <p lang={entry.lang} style={{ margin: '12px 0 4px', fontSize: '34px', fontWeight: 800, overflowWrap: 'anywhere' }}>{entry.term}</p>
        {entry.native && entry.native !== entry.term && (
          <p lang={entry.lang} style={{ margin: '0 0 8px', fontSize: '16px', color: 'var(--muted)' }}>{entry.native}</p>
        )}
        <div style={{ marginTop: '12px' }}>
          <ListenButton entry={entry} wordId={wordId} background="var(--write)" />
        </div>
      </section>

      <section aria-label="Réponse" style={{ marginTop: '16px' }}>
        {easy ? (
          <>
            <p id="wr-label" style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--muted)' }}>Comment ça se lit ? Assemble les syllabes.</p>
            <div
              role="group" aria-labelledby="wr-label"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', minHeight: '64px', padding: '8px', borderRadius: '16px', border: `2px dashed ${result ? (result.correct ? 'var(--ok)' : 'var(--ko)') : 'var(--line-2)'}`, background: 'var(--panel-2)' }}
            >
              {picked.length === 0 && <span style={{ color: 'var(--muted)', padding: '0 8px' }}>Ta réponse apparaît ici</span>}
              {picked.map((id, i) => (
                <button
                  key={id} disabled={!!result}
                  aria-label={`Retirer ${pickedTexts[i]}`}
                  onClick={() => setPicked((p) => p.filter((x) => x !== id))}
                  style={{ minHeight: '48px', minWidth: '48px', padding: '0 14px', borderRadius: '12px', border: 0, background: 'var(--write)', color: 'var(--on-accent)', fontWeight: 800, fontSize: '18px' }}
                >
                  {pickedTexts[i]}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
              {tiles.map((t) => {
                const used = picked.includes(t.id);
                return (
                  <button
                    key={t.id} disabled={used || !!result}
                    onClick={() => setPicked((p) => [...p, t.id])}
                    style={{ minHeight: '52px', minWidth: '52px', padding: '0 16px', borderRadius: '14px', border: '1px solid var(--line-2)', background: 'var(--panel)', fontWeight: 700, fontSize: '18px', opacity: used ? 0.35 : 1 }}
                  >
                    {t.text}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); check(); }}>
            <label for="wr-input" style={{ display: 'block', margin: '0 0 8px', fontSize: '14px', color: 'var(--muted)' }}>Comment ça se lit ? Écris-le avec nos lettres.</label>
            <input
              id="wr-input" ref={input} type="text" value={text} readOnly={!!result}
              onInput={(e) => setText(e.currentTarget.value)}
              autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck={false} enterkeyhint="done"
              style={{ width: '100%', minHeight: '56px', padding: '0 16px', borderRadius: '16px', border: `2px solid ${result ? (result.correct ? 'var(--ok)' : 'var(--ko)') : 'var(--line-2)'}`, background: 'var(--panel-2)', color: 'var(--text)', font: 'inherit', fontSize: '20px' }}
            />
          </form>
        )}
        {hint && !result && (
          <p role="status" style={{ margin: '12px 0 0', fontSize: '15px' }}>Indice : ça commence par <strong style={{ color: 'var(--write)' }}>{hintPrefix(reads)}</strong></p>
        )}
      </section>

      {outcome ? (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
          <Feedback
            correct={outcome.correct}
            message={outcome.message}
            detail={`Ça se lit : ${reads}${result && !result.correct && given ? `. Ta réponse : ${given}` : ''}`}
            onContinue={goNext}
          />
        </div>
      ) : (
        <div style={{ marginTop: 'auto', paddingTop: '16px', display: 'flex', gap: '8px' }}>
          {easy && <button disabled={picked.length === 0} onClick={() => setPicked([])} style={secondary}>Effacer</button>}
          <button disabled={hint} onClick={() => setHint(true)} style={secondary}>Indice</button>
          <button
            disabled={!hasAnswer} onClick={check}
            style={{ flex: 1, minHeight: '56px', borderRadius: '16px', border: 0, background: 'var(--write)', color: 'var(--on-accent)', fontWeight: 800, fontSize: '16px' }}
          >
            Vérifier
          </button>
        </div>
      )}
    </>
  );
}
