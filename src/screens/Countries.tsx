import { useEffect, useMemo, useState } from 'preact/hooks';
import { navigate } from '../app/router';
import { useSettings } from '../app/state';
import { COUNTRIES } from '../data/countries';
import { getWord, listWords } from '../data/words';
import type { CountryCode } from '../types';
import './home/home.css';
import { IconBack } from './home/icons';
import { levelsFor, summarize, useAllProgress } from './home/progress';

type Preset = 'all' | 'due' | 'new' | 'none';
const PRESETS: { id: Preset; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'due', label: 'À revoir' },
  { id: 'new', label: 'Nouveaux' },
  { id: 'none', label: 'Aucun' },
];

export function Countries() {
  const { settings, ready, update } = useSettings();
  const { progress } = useAllProgress();
  const words = listWords();
  const wordId = words.find((w) => w.id === settings.currentWordId)?.id ?? words[0]?.id ?? '';
  const word = getWord(wordId);
  const levels = useMemo(() => levelsFor(progress, wordId, Date.now()), [progress, wordId]);
  const sum = summarize(levels);

  const [sel, setSel] = useState<Set<CountryCode>>(new Set());
  useEffect(() => { if (ready) setSel(new Set(settings.selectedCountries)); }, [ready]);

  const presetSet = (p: Preset): Set<CountryCode> => new Set(
    COUNTRIES.filter((c) => {
      const l = levels[c.code];
      return p === 'all' || (p === 'due' && l.state !== 'unknown' && l.due) || (p === 'new' && l.state === 'unknown');
    }).map((c) => c.code),
  );
  const same = (a: Set<CountryCode>, b: Set<CountryCode>) => a.size === b.size && [...a].every((x) => b.has(x));

  const toggle = (c: CountryCode) => setSel((s) => {
    const n = new Set(s);
    if (n.has(c)) n.delete(c); else n.add(c);
    return n;
  });
  const validate = async () => {
    await update({ selectedCountries: COUNTRIES.map((c) => c.code).filter((c) => sel.has(c)) });
    navigate('/');
  };

  const pct = (n: number) => `${sum.total ? (n / sum.total) * 100 : 0}%`;

  return (
    <main class="hx-page" style={{ paddingBottom: 'calc(100px + var(--safe-bottom))' }}>
      <header class="hx-head">
        <a class="hx-icon-btn" href="#/" aria-label="Retour à l'accueil"><IconBack /></a>
        <h1>Pays à réviser</h1>
      </header>

      <section class="hx-card" aria-label={`Progression du mot ${word?.fr ?? ''}`}>
        <div style={{ fontWeight: 800, fontSize: '16px', marginBottom: '8px' }}>{word?.fr}</div>
        <div role="img" aria-label={`${sum.mastered} maîtrisés, ${sum.learning} en cours, ${sum.fresh} nouveaux`} style={{ display: 'flex', height: '10px', borderRadius: '5px', overflow: 'hidden', background: 'var(--line)', gap: '2px' }}>
          <span style={{ width: pct(sum.mastered), background: 'var(--learn)' }} />
          <span style={{ width: pct(sum.learning), background: 'var(--qcm)' }} />
        </div>
        <ul style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', listStyle: 'none', padding: 0, margin: '10px 0 0', fontSize: '14px' }}>
          <li><span aria-hidden="true" style={{ color: 'var(--learn)' }}>★</span> {sum.mastered} maîtrisés</li>
          <li><span aria-hidden="true" style={{ color: 'var(--qcm)' }}>●</span> {sum.learning} en cours</li>
          <li><span aria-hidden="true" style={{ color: 'var(--muted)' }}>○</span> {sum.fresh} nouveaux</li>
        </ul>
      </section>

      <div role="group" aria-label="Sélection rapide" style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
        {PRESETS.map((p) => (
          <button key={p.id} type="button" class="hx-pill" aria-pressed={same(sel, presetSet(p.id))} onClick={() => setSel(presetSet(p.id))}>{p.label}</button>
        ))}
      </div>

      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {COUNTRIES.map((c) => {
          const l = levels[c.code];
          const id = `pays-${c.code}`;
          return (
            <li key={c.code} class="hx-row">
              <input id={id} type="checkbox" class="hx-check" checked={sel.has(c.code)} onChange={() => toggle(c.code)} />
              <label for={id}>
                <span style={{ fontWeight: 700 }}>{c.nameFr}</span>
                <span style={{ color: 'var(--muted)' }}> · {c.langNameFr}</span>
                <div class="hx-bar" style={{ marginTop: '6px' }} aria-hidden="true"><span style={{ width: `${(l.box / 5) * 100}%` }} /></div>
              </label>
              <span style={{ fontSize: '14px', color: 'var(--muted)', minWidth: '32px', textAlign: 'right' }} aria-label={`niveau ${l.box} sur 5`}>{l.box}/5</span>
            </li>
          );
        })}
      </ul>

      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, padding: '12px 16px calc(12px + var(--safe-bottom))', background: 'linear-gradient(transparent, var(--bg) 30%)' }}>
        <button type="button" disabled={sel.size === 0} onClick={() => void validate()} style={{ display: 'block', width: '100%', maxWidth: '488px', margin: '0 auto', minHeight: '56px', borderRadius: '18px', border: 0, background: 'var(--learn)', color: 'var(--on-accent)', fontWeight: 800, fontSize: '17px' }}>
          Réviser {sel.size} pays
        </button>
      </div>
    </main>
  );
}
