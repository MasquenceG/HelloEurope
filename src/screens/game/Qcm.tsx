import { useState } from 'preact/hooks';
import { navigate } from '../../app/router';
import { useGame } from '../../app/useGame';
import { EndOfSession } from '../../ui/EndOfSession';
import { GameShell } from '../../ui/GameShell';
import { QcmQuestion } from './qcm/QcmQuestion';

const ACCENT = 'var(--qcm)';

function QcmGame({ onReplay }: { onReplay: () => void }) {
  const game = useGame('qcm');
  const { status, question } = game;

  if (status === 'loading') {
    return <GameShell title="QCM" accent={ACCENT} index={0} total={0}><p role="status" style={{ margin: 'auto', color: 'var(--muted)' }}>Chargement…</p></GameShell>;
  }
  if (status === 'empty') {
    return (
      <GameShell title="QCM" accent={ACCENT} index={0} total={0}>
        <section style={{ margin: 'auto 0', textAlign: 'center' }}>
          <h2 style={{ fontSize: "22px" }}>Pas assez de pays</h2>
          <p style={{ color: 'var(--muted)' }}>Le QCM propose 4 choix : révise au moins 4 pays (avec un mot disponible) pour jouer.</p>
          <button onClick={() => navigate('/pays')} style={{ width: '100%', minHeight: "56px", borderRadius: "16px", border: 0, background: ACCENT, color: 'var(--on-accent)', fontWeight: 800 }}>Choisir les pays</button>
          <button onClick={() => navigate('/')} style={{ width: '100%', minHeight: "56px", marginTop: "10px", borderRadius: "16px", border: '1px solid var(--line-2)', background: 'var(--panel-2)', fontWeight: 700 }}>Retour à l'accueil</button>
        </section>
      </GameShell>
    );
  }
  if (status === 'done') {
    return (
      <GameShell title="QCM" accent={ACCENT} index={game.total} total={game.total}>
        <EndOfSession correct={game.correctCount} total={game.total} accent={ACCENT} onReplay={onReplay} />
      </GameShell>
    );
  }
  if (!question || question.mode !== 'qcm') return null;
  return (
    <GameShell title="QCM" accent={ACCENT} index={game.index} total={game.total}>
      <QcmQuestion
        key={game.index}
        question={question}
        onAnswer={(ok) => { void game.answer(ok); }}
        onContinue={game.next}
      />
    </GameShell>
  );
}

export function Qcm() {
  const [run, setRun] = useState(0);
  return <QcmGame key={run} onReplay={() => setRun((n) => n + 1)} />;
}
