import { useState } from 'preact/hooks';
import { getAudioReport, type AudioReport } from '../../audio/AudioStatus';
import { getCountry } from '../../data/countries';

const COVER_FR = { speech: 'voix locale', clip: 'clips embarqués', partial: 'clips partiels', none: 'aucun audio' } as const;

/** Diagnostic audio : langues sans voix locale sur cet appareil. */
export function AudioDiag() {
  const [report, setReport] = useState<AudioReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true); setError('');
    try { setReport(await getAudioReport()); } catch { setError('Diagnostic impossible sur cet appareil.'); }
    setBusy(false);
  };
  return (
    <div>
      <button type="button" class="hx-btn" onClick={() => void run()} disabled={busy}>{busy ? 'Analyse…' : 'Lancer le diagnostic audio'}</button>
      {error && <p role="alert" style={{ marginTop: '10px' }}>{error}</p>}
      {report && (
        <div role="status" style={{ marginTop: '12px' }}>
          <p style={{ color: 'var(--text)' }}>
            {report.withoutLocalVoice.length === 0
              ? 'Toutes les langues ont une voix locale.'
              : `${report.withoutLocalVoice.length} langue${report.withoutLocalVoice.length > 1 ? 's' : ''} sans voix locale :`}
          </p>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', lineHeight: 1.6 }}>
            {report.withoutLocalVoice.map((l) => (
              <li key={l.lang}>{getCountry(l.country)?.langNameFr ?? l.lang} ({COVER_FR[l.coverage]})</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
