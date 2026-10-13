import { useRef, useState } from 'preact/hooks';
import { useGame } from '../../app/useGame';
import { navigate } from '../../app/router';
import type { Question } from '../../core/session';
import { getCountry } from '../../data/countries';
import { EuropeMap } from '../../map/EuropeMap';
import type { CountryCode } from '../../types';
import { EndOfSession } from '../../ui/EndOfSession';
import { Feedback } from '../../ui/Feedback';
import { GameShell } from '../../ui/GameShell';
import { ListenButton } from '../../ui/ListenButton';
import { findMessage, hintStates, recordedCorrect, regionOf, resultStates } from './find/logic';

const ACCENT = 'var(--find)';

/** Mode Trouve le pays : changer `run` remonte le hook (Rejouer). */
export function FindCountry() {
  const [run, setRun] = useState(0);
  return <FindGame key={run} restart={() => setRun((r) => r + 1)} />;
}

function FindGame({ restart }: { restart: () => void }) {
  const game = useGame('find-country');

  if (game.status === 'loading') {
    return <GameShell title="Trouve le pays" accent={ACCENT} index={0} total={0}><p role="status" style={{ color: 'var(--muted)' }}>Chargement…</p></GameShell>;
  }
  if (game.status === 'empty') {
    return (
      <GameShell title="Trouve le pays" accent={ACCENT} index={0} total={0}>
        <section role="status" style={{ margin: 'auto 0', textAlign: 'center' }}>
          <h2 style={{ fontSize: '24px', margin: '0 0 12px' }}>Rien à deviner pour l'instant</h2>
          <p style={{ margin: '0px', fontSize: '17px', lineHeight: 1.5 }}>Aucun pays sélectionné n'a de mot jouable. Choisis des pays dans l'écran « Pays ».</p>
          <button onClick={() => navigate('/')} style={{ marginTop: '24px', width: '100%', minHeight: '56px', borderRadius: '16px', border: 0, background: ACCENT, color: 'var(--on-accent)', fontWeight: 800 }}>Accueil</button>
        </section>
      </GameShell>
    );
  }
  if (game.status === 'done') {
    return (
      <GameShell title="Trouve le pays" accent={ACCENT} index={game.total} total={game.total}>
        <EndOfSession correct={game.correctCount} total={game.total} accent={ACCENT} onReplay={restart} />
      </GameShell>
    );
  }
  const q = game.question;
  if (!q || q.mode !== 'find-country') return null;
  return (
    <GameShell title="Trouve le pays" accent={ACCENT} index={game.index} total={game.total}>
      <FindRound key={game.index} question={q} onAnswer={game.answer} onNext={game.next} />
    </GameShell>
  );
}

type FindQuestion = Extract<Question, { mode: 'find-country' }>;

function FindRound({ question, onAnswer, onNext }: { question: FindQuestion; onAnswer: (c: boolean) => Promise<void>; onNext: () => void }) {
  const { entry, wordId, answer } = question;
  const [pickedCountry, setPicked] = useState<CountryCode | null>(null);
  const [hint, setHint] = useState(false);
  const saved = useRef<Promise<void> | null>(null);
  const country = getCountry(answer);

  const pick = (c: CountryCode) => {
    if (pickedCountry) return; // verrouillé : une seule réponse
    setPicked(c);
    saved.current = onAnswer(recordedCorrect(c === answer, hint));
  };

  const states = pickedCountry ? resultStates(answer, pickedCountry) : hint ? hintStates(answer) : {};
  const correct = pickedCountry === answer;

  return (
    <>
      <section aria-label="Mot à situer" style={{ marginTop: '12px', padding: '14px', borderRadius: '24px', background: 'var(--panel)', border: '1px solid var(--line)' }}>
        <p style={{ margin: '0px', fontSize: '13px', color: 'var(--muted)' }}>Dans quel pays dit-on…</p>
        <p lang={entry.lang} style={{ margin: '4px 0 0', fontSize: '30px', fontWeight: 800, overflowWrap: 'anywhere' }}>{entry.term}</p>
        {entry.reads && <p style={{ margin: '2px 0 0', fontSize: '15px', color: 'var(--muted)' }}>Ça se lit : {entry.reads}</p>}
        <div style={{ marginTop: '10px' }}>
          <ListenButton entry={entry} wordId={wordId} background="var(--find)" />
        </div>
      </section>

      <div style={{ margin: '12px 0 8px', display: 'flex', alignItems: 'center', gap: '12px', minHeight: '48px' }}>
        <button
          disabled={hint || !!pickedCountry} onClick={() => setHint(true)}
          style={{ minHeight: '48px', padding: '0 18px', borderRadius: '14px', border: '1px solid var(--line-2)', background: 'var(--panel-2)', fontWeight: 700 }}
        >
          Indice
        </button>
        <p role="status" style={{ margin: '0px', fontSize: '14px', color: 'var(--text)' }}>
          {hint && !pickedCountry ? `C'est dans ${regionOf(answer)?.name ?? 'cette zone'} (zone en bleu).` : !pickedCountry ? 'Touche un pays sur la carte.' : ''}
        </p>
      </div>

      <EuropeMap states={states} onSelect={pick} showLabels />

      {pickedCountry && (
        <div style={{ marginTop: '12px', display: 'flex' }}>
          <Feedback
            correct={correct}
            message={findMessage(correct, hint, answer)}
            detail={`${entry.term}${entry.reads ? ` (${entry.reads})` : ''} : ${country?.langNameFr ?? entry.lang}, ${country?.nameFr ?? answer}`}
            onContinue={async () => { await saved.current; onNext(); }}
          />
        </div>
      )}
    </>
  );
}
