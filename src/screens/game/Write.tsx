import { useState } from 'preact/hooks';
import { useSettings } from '../../app/state';
import { navigate } from '../../app/router';
import { useGame } from '../../app/useGame';
import type { WriteDifficulty } from '../../core/store';
import { EndOfSession } from '../../ui/EndOfSession';
import { GameShell } from '../../ui/GameShell';
import { DifficultyToggle } from './write/DifficultyToggle';
import { noReadsMessage } from './write/logic';
import { WriteRound } from './write/WriteRound';

const ACCENT = 'var(--write)';

/** Mode Écrire : changer `run` remonte le hook, donc régénère une série (Rejouer, changement de difficulté). */
export function Write() {
  const [run, setRun] = useState(0);
  return <WriteGame key={run} restart={() => setRun((r) => r + 1)} />;
}

function WriteGame({ restart }: { restart: () => void }) {
  const game = useGame('write');
  const { settings, update } = useSettings();

  const changeDifficulty = async (d: WriteDifficulty) => {
    await update({ writeDifficulty: d }); // enregistré, puis nouvelle série à cette difficulté
    restart();
  };

  if (game.status === 'loading') {
    return <GameShell title="Écrire" accent={ACCENT} index={0} total={0}><p role="status" style={{ color: 'var(--muted)' }}>Chargement…</p></GameShell>;
  }

  if (game.status === 'empty') {
    const noReads = game.skipped.filter((s) => s.reason === 'no-reads').length;
    return (
      <GameShell title="Écrire" accent={ACCENT} index={0} total={0}>
        <section role="status" style={{ margin: 'auto 0', textAlign: 'center' }}>
          <h2 style={{ fontSize: '24px', margin: '0 0 12px' }}>Rien à écrire pour l'instant</h2>
          <p style={{ margin: '0px', fontSize: '17px', lineHeight: 1.5 }}>
            {noReads > 0
              ? noReadsMessage(noReads)
              : 'Aucun pays sélectionné n\'a de mot jouable. Choisis des pays dans l\'écran « Pays ».'}
          </p>
          <p style={{ margin: '12px 0 0', fontSize: '14px', color: 'var(--muted)' }}>
            Le mode Écrire a besoin de la prononciation pour corriger. Essaie un autre mode en attendant.
          </p>
          <div style={{ display: 'flex', gap: '12px', marginTop: '32px' }}>
            <button onClick={() => navigate('/')} style={{ flex: 1, minHeight: '56px', borderRadius: '16px', border: '1px solid var(--line-2)', background: 'var(--panel-2)', fontWeight: 700 }}>Accueil</button>
            <button onClick={() => navigate('/jouer/learn')} style={{ flex: 1, minHeight: '56px', borderRadius: '16px', border: 0, background: ACCENT, color: 'var(--on-accent)', fontWeight: 800 }}>Apprendre</button>
          </div>
        </section>
      </GameShell>
    );
  }

  if (game.status === 'done') {
    return (
      <GameShell title="Écrire" accent={ACCENT} index={game.total} total={game.total}>
        <EndOfSession correct={game.correctCount} total={game.total} accent={ACCENT} onReplay={restart} />
      </GameShell>
    );
  }

  const q = game.question;
  if (!q || q.mode !== 'write') return null;
  return (
    <GameShell title="Écrire" accent={ACCENT} index={game.index} total={game.total}>
      <div style={{ marginTop: '12px' }}>
        <DifficultyToggle value={settings.writeDifficulty} onChange={changeDifficulty} />
      </div>
      <WriteRound key={game.index} question={q} onAnswer={game.answer} onNext={game.next} />
    </GameShell>
  );
}
