import type { WriteDifficulty } from '../../../core/store';
import { DIFFICULTY_LABEL } from './logic';

interface Props {
  value: WriteDifficulty;
  onChange: (d: WriteDifficulty) => void;
}

/** Sélecteur Facile / Difficile (groupe de boutons radio, cibles >= 44 px). */
export function DifficultyToggle({ value, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label="Difficulté" style={{ display: 'flex', gap: '4px', padding: '4px', borderRadius: '16px', background: 'var(--panel)', border: '1px solid var(--line)' }}>
      {(['easy', 'hard'] as const).map((d) => {
        const on = d === value;
        return (
          <button
            key={d}
            role="radio"
            aria-checked={on}
            onClick={() => !on && onChange(d)}
            style={{
              flex: 1, minHeight: '44px', borderRadius: '12px', border: 0, fontWeight: 700, fontSize: '15px',
              background: on ? 'var(--write)' : 'transparent', color: on ? 'var(--on-accent)' : 'var(--text)',
            }}
          >
            {DIFFICULTY_LABEL[d]}
          </button>
        );
      })}
    </div>
  );
}
