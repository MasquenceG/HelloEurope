import type { CountryCode } from '../types';
import { COUNTRY_CENTROIDS, COUNTRY_PATHS, CONTEXT_PATH, VIEWBOX } from './europe.generated';
import { COUNTRY_NAMES_FR } from './names';

export type MapState = 'unknown' | 'learning' | 'mastered' | 'selected' | 'correct' | 'wrong' | 'disabled';

export interface EuropeMapProps {
  states: Partial<Record<CountryCode, MapState>>;
  onSelect?: (code: CountryCode) => void;
  /** Affiche le code pays sur chaque pays (sinon seulement sur les petits pays). */
  showLabels?: boolean;
  /** Pays mis en avant (anneau pointillé animé, sauf si mouvement réduit). */
  highlight?: CountryCode;
}

/** Pays trop petits pour être touchés : pastille + zone tactile dédiée. */
export const SMALL_COUNTRIES: readonly CountryCode[] = ['LU', 'MT', 'CH', 'SI', 'NL'];

const CODES = Object.keys(COUNTRY_PATHS) as CountryCode[];
const STATE_FR: Record<MapState, string> = {
  unknown: 'à découvrir', learning: 'en cours', mastered: 'maîtrisé',
  selected: 'sélectionné', correct: 'bonne réponse', wrong: 'erreur', disabled: 'désactivé',
};
// Rendu au-dessus des autres pour que les contours ne soient pas rognés.
const Z: Record<MapState, number> = { unknown: 0, learning: 0, mastered: 0, wrong: 1, selected: 2, correct: 2, disabled: 0 };

const PILL_R = 21; // rayon de la pastille (unités viewBox, ~10 px à 390 px de large)
const HIT_R = 52; // zone tactile : diamètre ~46 px pour une carte de 358 px de large (>= 44 px)

const CSS = `
.he-map{display:block;width:100%;height:auto;max-width:520px;margin:0 auto;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent}
.he-c{cursor:pointer;outline:none}
.he-c path{vector-effect:non-scaling-stroke;stroke-linejoin:round;transition:fill .15s}
.he-c:focus-visible .he-shape{stroke:#fff;stroke-width:3px;stroke-dasharray:6 3}
.he-hit{fill:transparent}
.he-pill-t{font:700 19px system-ui,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.he-lbl{font:700 15px system-ui,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none;paint-order:stroke;stroke:#0A0F1F;stroke-width:3px;fill:#fff}
@media (prefers-reduced-motion:no-preference){.he-hl{animation:he-pulse 1.4s ease-in-out infinite}}
@keyframes he-pulse{50%{opacity:.35}}
`;

interface Look { fill: string; stroke: string; sw: number; dash?: string; pill: string; pillText: string; glyph?: string }
const LOOK: Record<MapState, Look> = {
  disabled: { fill: '#2A2D36', stroke: '#4A4F5E', sw: 1, pill: '#3A3E4A', pillText: '#8A8F9E', glyph: '–' },
  unknown: { fill: '#121E3E', stroke: '#31457A', sw: 1, pill: '#1B2B57', pillText: '#B9C6E8' },
  learning: { fill: 'url(#he-p-learning)', stroke: '#7CE3C4', sw: 1.2, pill: '#7CE3C4', pillText: '#0A0F1F', glyph: '…' },
  mastered: { fill: '#FFD166', stroke: '#FFF0C2', sw: 1.2, pill: '#FFD166', pillText: '#0A0F1F', glyph: '★' },
  selected: { fill: '#8EB8FF', stroke: '#FFFFFF', sw: 3, pill: '#8EB8FF', pillText: '#0A0F1F' },
  correct: { fill: '#7CE3C4', stroke: '#FFFFFF', sw: 2.5, pill: '#7CE3C4', pillText: '#0A0F1F', glyph: '✓' },
  wrong: { fill: 'url(#he-p-wrong)', stroke: '#FFB27A', sw: 2.5, dash: '5 3', pill: '#FFB27A', pillText: '#0A0F1F', glyph: '✗' },
};

export function EuropeMap({ states, onSelect, showLabels = false, highlight }: EuropeMapProps) {
  const interactive = !!onSelect;
  const stateOf = (c: CountryCode): MapState => states[c] ?? 'unknown';
  const ordered = [...CODES].sort((a, b) => Z[stateOf(a)] - Z[stateOf(b)]);

  const activate = (c: CountryCode) => onSelect?.(c);
  const keyHandler = (c: CountryCode) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(c); }
  };

  const renderCountry = (c: CountryCode) => {
    const st = stateOf(c);
    const look = LOOK[st];
    const small = SMALL_COUNTRIES.includes(c);
    const { x, y } = COUNTRY_CENTROIDS[c];
    const name = COUNTRY_NAMES_FR[c];
    const text = st === 'unknown' ? '?' : look.glyph ?? c;
    return (
      <g
        key={c}
        class="he-c"
        data-country={c}
        data-state={st}
        role={interactive ? 'button' : 'img'}
        tabIndex={interactive ? 0 : undefined}
        aria-label={`${name}, ${STATE_FR[st]}`}
        aria-pressed={interactive && (st === 'selected') ? true : undefined}
        onClick={interactive ? () => activate(c) : undefined}
        onKeyDown={interactive ? keyHandler(c) : undefined}
      >
        <path class="he-shape" d={COUNTRY_PATHS[c]} fill={look.fill} stroke={look.stroke} stroke-width={`${look.sw}px`} stroke-dasharray={look.dash} fill-rule="evenodd" />
        {highlight === c && (
          <path class="he-hl" d={COUNTRY_PATHS[c]} fill="none" stroke="#fff" stroke-width="2px" stroke-dasharray="7 4" pointer-events="none" />
        )}
        {small && (
          <>
            <circle class="he-hit" cx={x} cy={y} r={HIT_R} />
            <circle cx={x} cy={y} r={PILL_R} fill={look.pill} stroke={st === 'unknown' ? '#8EB8FF' : '#FFFFFF'} stroke-width="1.5px" style="vector-effect:non-scaling-stroke" />
            <text class="he-pill-t" x={x} y={y} fill={look.pillText} aria-hidden="true">{text}</text>
          </>
        )}
        {!small && showLabels && (
          <text class="he-lbl" x={x} y={y} aria-hidden="true">{c}</text>
        )}
      </g>
    );
  };

  // Petits pays en dernier : leur zone tactile passe au-dessus des voisins.
  const big = ordered.filter((c) => !SMALL_COUNTRIES.includes(c));
  const small = ordered.filter((c) => SMALL_COUNTRIES.includes(c));

  return (
    <svg
      class="he-map"
      viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
      role="group"
      aria-label="Carte de l'Europe"
      style="background:#0A0F1F"
    >
      <style>{CSS}</style>
      <defs>
        <pattern id="he-p-learning" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="9" height="9" fill="#7CE3C4" />
          <rect width="3.5" height="9" fill="#2E8F7A" />
        </pattern>
        <pattern id="he-p-wrong" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#FFB27A" />
          <path d="M0 0L10 10M10 0L0 10" stroke="#9A4F1E" stroke-width="2" />
        </pattern>
      </defs>
      <rect width={VIEWBOX.width} height={VIEWBOX.height} fill="#0A0F1F" />
      <path d={CONTEXT_PATH} fill="#0E1730" stroke="#1A2850" stroke-width="1px" style="vector-effect:non-scaling-stroke" aria-hidden="true" />
      {big.map(renderCountry)}
      {small.map(renderCountry)}
    </svg>
  );
}
