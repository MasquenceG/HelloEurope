// Page de démonstration de la carte (non branchée à main.tsx). Entrée : demo.html à la racine ou
// import { mountDemo } depuis un point d'entrée de test.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { EuropeMap, type MapState } from './EuropeMap';
import type { CountryCode } from '../types';

const SAMPLE: Partial<Record<CountryCode, MapState>> = {
  FR: 'mastered', DE: 'mastered', ES: 'learning', IT: 'learning', GR: 'correct', PL: 'wrong',
  SE: 'learning', NL: 'mastered', MT: 'learning', LU: 'wrong', CH: 'unknown', SI: 'mastered',
};

export function Demo() {
  const [states, setStates] = useState(SAMPLE);
  const [labels, setLabels] = useState(true);
  const select = (c: CountryCode) => setStates((s) => ({ ...s, [c]: 'selected' }));
  return (
    <main style="background:#0A0F1F;color:#fff;font:16px system-ui;min-height:100vh;padding:12px 16px;max-width:390px;margin:0 auto">
      <h1 style="font-size:18px;margin:0 0 8px">Hello Europe, carte</h1>
      <label style="display:block;margin-bottom:8px">
        <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.currentTarget.checked)} /> Codes pays
      </label>
      <EuropeMap states={states} onSelect={select} showLabels={labels} highlight="IS" />
    </main>
  );
}

if (typeof document !== 'undefined') {
  const root = document.getElementById('app');
  if (root) render(<Demo />, root);
}
