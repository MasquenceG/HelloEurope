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
    <section role="status" aria-live="polite" style={{ marginTop: 'auto', padding: "16px", borderRadius: "24px", background: 'var(--panel)', border: `2px solid ${color}` }}>
      <p style={{ margin: "0px", fontSize: "20px", fontWeight: 800, color }}>{correct ? '✓' : '✕'} {message}</p>
      {detail && <p style={{ margin: '6px 0 0', fontSize: "14px", color: 'var(--muted)' }}>{detail}</p>}
      <button autoFocus onClick={onContinue} style={{ marginTop: "12px", width: '100%', minHeight: "54px", borderRadius: "16px", border: 0, background: color, color: 'var(--on-accent)', fontWeight: 800, fontSize: "16px" }}>{continueLabel}</button>
    </section>
  );
}
