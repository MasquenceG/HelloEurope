import { useEffect, useState } from 'preact/hooks';
import { getPwaState, install, subscribePwa, updateServiceWorker } from './register';

const base = {
  font: '600 0.8125rem var(--font-sans, system-ui)',
  borderRadius: '999px',
  padding: '6px 12px',
  border: '1px solid #FFD166',
  cursor: 'pointer',
} as const;

export function PwaStatus() {
  const [s, setS] = useState(getPwaState());
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    setS(getPwaState());
    return subscribePwa(() => setS(getPwaState()));
  }, []);

  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
      {s.offlineReady && !hidden && (
        <span role="status" style={{ ...base, border: '1px solid #2E3A5C', color: '#E6E9F5', cursor: 'default' }}>
          Hors-ligne OK
          <button
            type="button"
            aria-label="Fermer"
            onClick={() => setHidden(true)}
            style={{ all: 'unset', marginLeft: '8px', cursor: 'pointer' }}
          >
            ×
          </button>
        </span>
      )}
      {s.needRefresh && (
        <button type="button" onClick={() => void updateServiceWorker()} style={{ ...base, background: '#FFD166', color: '#0A0F1F' }}>
          Mettre à jour
        </button>
      )}
      {s.canInstall && (
        <button type="button" onClick={() => void install()} style={{ ...base, background: 'transparent', color: '#FFD166' }}>
          Installer l'app
        </button>
      )}
    </div>
  );
}
