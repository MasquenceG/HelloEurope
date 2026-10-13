import { navigate } from '../app/router';

interface Props {
  correct: number;
  total: number;
  accent: string;
  onReplay: () => void;
}

/** Écran de fin de série (commun aux 4 modes). */
export function EndOfSession({ correct, total, accent, onReplay }: Props) {
  return (
    <section style={{ margin: 'auto 0', textAlign: 'center' }}>
      <h2 style={{ fontSize: 28, margin: 0 }}>Série terminée</h2>
      <p style={{ fontSize: 18, color: 'var(--muted)' }}>{correct} bonne{correct > 1 ? 's' : ''} réponse{correct > 1 ? 's' : ''} sur {total}</p>
      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <button onClick={() => navigate('/')} style={{ flex: 1, minHeight: 56, borderRadius: 16, border: '1px solid var(--line-2)', background: 'var(--panel-2)', fontWeight: 700 }}>Accueil</button>
        <button onClick={onReplay} style={{ flex: 1, minHeight: 56, borderRadius: 16, border: 0, background: accent, color: 'var(--on-accent)', fontWeight: 800 }}>Rejouer</button>
      </div>
    </section>
  );
}
