interface Props {
  correct: boolean;
  /** Ligne principale, ex. « Exact ! » ou « Presque ! C'est la Pologne. » */
  message: string;
  /** Détail, ex. le mot et son « se lit ». */
  detail?: string;
  onContinue: () => void;
  continueLabel?: string;
}

/** Bandeau de résultat en bas d'écran : icône + texte (pas la couleur seule). */
export function Feedback({ correct, message, detail, onContinue, continueLabel = 'Continuer' }: Props) {
  const color = correct ? 'var(--ok)' : 'var(--ko)';
  return (
    <section role="status" aria-live="polite" style={{ marginTop: 'auto', padding: 16, borderRadius: 24, background: 'var(--panel)', border: `2px solid ${color}` }}>
      <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color }}>{correct ? '✓' : '✕'} {message}</p>
      {detail && <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--muted)' }}>{detail}</p>}
      <button autoFocus onClick={onContinue} style={{ marginTop: 12, width: '100%', minHeight: 54, borderRadius: 16, border: 0, background: color, color: 'var(--on-accent)', fontWeight: 800, fontSize: 16 }}>{continueLabel}</button>
    </section>
  );
}
