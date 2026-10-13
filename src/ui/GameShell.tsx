import type { ComponentChildren } from 'preact';
import { navigate } from '../app/router';

interface Props {
  title: string;
  /** Couleur d'accent du mode (variable CSS, ex. 'var(--qcm)'). */
  accent: string;
  index: number;
  total: number;
  children: ComponentChildren;
}

/** Cadre commun des modes : fermer, barre de progression, titre. */
export function GameShell({ title, accent, index, total, children }: Props) {
  const pct = total ? Math.round((index / total) * 100) : 0;
  return (
    <main style={{ display: 'flex', flexDirection: 'column', height: '100%', maxWidth: "480px", margin: '0 auto', padding: '16px 16px calc(16px + var(--safe-bottom))' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: "12px" }}>
        <button aria-label="Fermer" onClick={() => navigate('/')} style={{ width: "44px", borderRadius: '50%', border: 0, background: 'var(--panel)' }}>✕</button>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index} style={{ flex: 1, height: "6px", borderRadius: "3px", background: 'var(--panel)' }}>
          <div style={{ width: `${pct}%`, height: "6px", borderRadius: "3px", background: accent }} />
        </div>
        <span style={{ fontSize: "13px", color: 'var(--muted)' }}>{title} · {Math.min(index + 1, total)}/{total}</span>
      </header>
      <div style={{ flex: 1, minHeight: "0px", display: 'flex', flexDirection: 'column' }}>{children}</div>
    </main>
  );
}
