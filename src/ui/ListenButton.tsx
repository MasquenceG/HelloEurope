import type { WordEntry } from '../types';
import { useSpeak } from '../audio/useSpeak';

interface Props {
  entry: WordEntry;
  wordId: string;
  /** Couleurs du bouton (fond / texte). */
  background?: string;
  color?: string;
  /** Affiche aussi le bouton lent (0,6×). */
  withSlow?: boolean;
}

/** Bouton « Écouter » ; désactivé avec un message si aucune voix locale ni clip. */
export function ListenButton({ entry, wordId, background = 'var(--learn)', color = 'var(--on-accent)', withSlow }: Props) {
  const { speak, slow, state, available } = useSpeak(entry, wordId);
  const disabled = available === false;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: "6px" }}>
      <div style={{ display: 'flex', gap: "8px" }}>
        <button disabled={disabled} onClick={speak} aria-label="Écouter" style={{ flex: 1, minHeight: "56px", borderRadius: "16px", border: 0, background, color, fontWeight: 800, fontSize: "16px" }}>
          {state === 'playing' ? '▶ Lecture…' : '▶ Écouter'}
        </button>
        {withSlow && (
          <button disabled={disabled} onClick={slow} aria-label="Écouter lentement" style={{ minWidth: "60px", minHeight: "56px", borderRadius: "16px", border: '1px solid var(--line-2)', background: 'var(--panel-2)', fontWeight: 700 }}>0,6×</button>
        )}
      </div>
      {disabled && <p role="status" style={{ margin: "0px", fontSize: "13px", color: 'var(--muted)' }}>Audio indisponible pour cette langue</p>}
    </div>
  );
}
