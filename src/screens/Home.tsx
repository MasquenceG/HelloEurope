import type { JSX } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useSettings } from '../app/state';
import { COUNTRIES, getCountry } from '../data/countries';
import { getWord, listWords } from '../data/words';
import { COUNTRY_CENTROIDS, VIEWBOX } from '../map/europe.generated';
import { EuropeMap, type MapState } from '../map/EuropeMap';
import { PwaStatus } from '../pwa/PwaStatus';
import type { CountryCode, Mode } from '../types';
import './home/home.css';
import { IconChevron, IconClose, IconFind, IconInfo, IconLearn, IconQcm, IconWrite } from './home/icons';
import { levelsFor, summarize, useAllProgress } from './home/progress';

const MODES: { mode: Mode; path: string; label: string; color: string; Icon: () => JSX.Element }[] = [
  { mode: 'learn', path: '#/jouer/learn', label: 'Apprendre', color: 'var(--learn)', Icon: IconLearn },
  { mode: 'qcm', path: '#/jouer/qcm', label: 'QCM', color: 'var(--qcm)', Icon: IconQcm },
  { mode: 'write', path: '#/jouer/write', label: 'Écrire', color: 'var(--write)', Icon: IconWrite },
  { mode: 'find-country', path: '#/jouer/find-country', label: 'Trouve le pays', color: 'var(--find)', Icon: IconFind },
];

export function Home() {
  const { settings, ready, update } = useSettings();
  const { progress } = useAllProgress();
  const words = listWords();
  const wordId = words.find((w) => w.id === settings.currentWordId)?.id ?? words[0]?.id ?? '';
  const word = getWord(wordId);
  const [picked, setPicked] = useState<CountryCode | null>(null);

  const levels = useMemo(() => levelsFor(progress, wordId, Date.now()), [progress, wordId]);
  const sum = summarize(levels);
  const selected = settings.selectedCountries;
  const subset = ready && selected.length > 0 && selected.length < COUNTRIES.length;

  const states = useMemo(() => {
    const out: Partial<Record<CountryCode, MapState>> = {};
    for (const c of COUNTRIES) {
      const st = levels[c.code].state;
      // Sélection partielle : les pays à réviser et non maîtrisés ressortent en bleu.
      out[c.code] = subset && selected.includes(c.code) && st !== 'mastered' ? 'selected' : st;
    }
    return out;
  }, [levels, subset, selected]);

  useEffect(() => {
    if (!picked) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPicked(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked]);

  const country = picked ? getCountry(picked) : undefined;
  const entry = picked ? word?.entries.find((e) => e.country === picked) : undefined;
  const pickedFound = picked ? levels[picked].state !== 'unknown' : false;
  const onTop = picked ? COUNTRY_CENTROIDS[picked].y > VIEWBOX.height / 2 : false;

  return (
    <main class="hx-screen">
      <header style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px 0 12px' }}>
        <div class="hx-pills" role="group" aria-label="Choisir le mot">
          {words.map((w) => (
            <button key={w.id} type="button" class="hx-pill" aria-pressed={w.id === wordId} onClick={() => { setPicked(null); void update({ currentWordId: w.id }); }}>
              {w.fr}
            </button>
          ))}
        </div>
        <a class="hx-icon-btn" href="#/apropos" aria-label="À propos"><IconInfo /></a>
      </header>

      <section class="hx-map" aria-label="Carte">
        <EuropeMap states={states} onSelect={(c) => setPicked(c)} highlight={picked ?? undefined} />
        {picked && country && (
          <div class="hx-sheet" role="status" style={onTop ? { top: '8px' } : { bottom: '8px' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '16px' }}>{country.nameFr}</div>
              <div style={{ fontSize: '14px', color: 'var(--muted)' }}>Langue : {country.langNameFr}</div>
              <div style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px', color: pickedFound ? 'var(--learn)' : 'var(--muted)' }}>
                {pickedFound ? (entry?.term ?? '?') : '?'}
              </div>
              {!pickedFound && <div style={{ fontSize: '13px', color: 'var(--muted)' }}>Pas encore trouvé</div>}
              {pickedFound && entry?.reads && <div style={{ fontSize: '13px', color: 'var(--muted)' }}>se lit {entry.reads}</div>}
            </div>
            <button type="button" class="hx-icon-btn" aria-label="Fermer" onClick={() => setPicked(null)}><IconClose /></button>
          </div>
        )}
      </section>

      <section class="hx-drawer" aria-label="Jeu">
        <h1 style={{ margin: 0, fontSize: '24px' }}>{word?.fr ?? 'Hello Europe'}</h1>
        <p style={{ margin: '2px 0 0', fontSize: '14px', color: 'var(--muted)' }}>{sum.found} / {sum.total} pays trouvés</p>
        <a class="hx-review" href="#/pays" style={{ textDecoration: 'none' }}>
          <span style={{ flex: 1, fontWeight: 700 }}>Pays à réviser</span>
          <span style={{ color: 'var(--muted)', fontWeight: 700 }}>{selected.length} / {COUNTRIES.length}</span>
          <IconChevron />
        </a>
        <div class="hx-modes">
          {MODES.map(({ mode, path, label, color, Icon }) => (
            <a key={mode} class="hx-mode" href={path} style={{ background: color }}>
              <Icon /> <span>{label}</span>
            </a>
          ))}
        </div>
        <div style={{ marginTop: '10px', minHeight: '4px' }}><PwaStatus /></div>
      </section>
    </main>
  );
}
