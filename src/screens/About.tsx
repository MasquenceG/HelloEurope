import { useRef, useState } from 'preact/hooks';
import { version } from '../../package.json';
import { getStore } from '../core/store';
import { forceUpdate } from '../pwa/register';
import './home/home.css';
import { AudioDiag } from './home/AudioDiag';
import { IconBack } from './home/icons';

export function About() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);

  const doForceUpdate = async () => {
    setUpdating(true);
    setUpdateMsg('Mise à jour en cours…');
    const r = await forceUpdate();
    if (r === 'offline') setUpdateMsg('Impossible hors connexion : connecte-toi, puis réessaie. L\'app actuelle reste utilisable.');
    else if (r === 'error') setUpdateMsg('La mise à jour a échoué. Réessaie.');
    if (r !== 'reloading') setUpdating(false);
  };

  const doExport = async () => {
    try {
      const json = await (await getStore()).exportProgress();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `hello-europe-progression-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMsg({ ok: true, text: 'Progression exportée.' });
    } catch {
      setMsg({ ok: false, text: 'Export impossible.' });
    }
  };

  const doImport = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const n = await (await getStore()).importProgress(await file.text());
      setMsg({ ok: true, text: `Progression importée (${n} élément${n > 1 ? 's' : ''}).` });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Import impossible.' });
    }
  };

  const doReset = async () => {
    await (await getStore()).resetProgress();
    setConfirming(false);
    setMsg({ ok: true, text: 'Progression réinitialisée.' });
  };

  return (
    <main class="hx-page">
      <header class="hx-head">
        <a class="hx-icon-btn" href="#/" aria-label="Retour à l'accueil"><IconBack /></a>
        <h1>À propos</h1>
      </header>

      <section class="hx-card">
        <h2>Hello Europe</h2>
        <p>Apprendre quelques mots de politesse dans les langues européennes. Tout reste sur ton téléphone, même sans connexion.</p>
        <p>Version {version}</p>
        <p>Si l'app n'affiche pas la dernière version, force la mise à jour. Ta progression est conservée.</p>
        <button type="button" class="hx-btn" disabled={updating} onClick={() => void doForceUpdate()}>Forcer la mise à jour</button>
        {updateMsg && <p role="status" style={{ marginBottom: 0 }}>{updateMsg}</p>}
      </section>

      <section class="hx-card" aria-labelledby="attr">
        <h2 id="attr">Sources et licences</h2>
        <p>
          Les mots viennent du <a href="https://en.wiktionary.org/" rel="noopener noreferrer">Wiktionnaire anglais</a>, texte disponible sous licence{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" rel="noopener noreferrer">CC BY-SA 4.0</a>.
        </p>
        <p style={{ marginBottom: 0 }}>
          Les fonds de carte viennent de <a href="https://www.naturalearthdata.com/" rel="noopener noreferrer">Natural Earth</a>, domaine public.
        </p>
      </section>

      <section class="hx-card" aria-labelledby="sauv">
        <h2 id="sauv">Ma progression</h2>
        <p>Sauvegarde ta progression dans un fichier, ou restaure-la sur un autre appareil. Un import remplace la progression actuelle.</p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" class="hx-btn" onClick={() => void doExport()}>Exporter</button>
          <button type="button" class="hx-btn" onClick={() => fileRef.current?.click()}>Importer</button>
          <input ref={fileRef} type="file" accept="application/json,.json" aria-label="Fichier de progression à importer" onChange={(e) => void doImport(e)} style={{ display: 'none' }} />
        </div>
        {msg && <p role="status" style={{ margin: '12px 0 0', color: msg.ok ? 'var(--ok)' : 'var(--ko)', fontWeight: 700 }}>{msg.ok ? '✓' : '✕'} {msg.text}</p>}
        <div style={{ marginTop: '16px', borderTop: '1px solid var(--line)', paddingTop: '14px' }}>
          {!confirming ? (
            <button type="button" class="hx-btn" style={{ borderColor: 'var(--ko)', color: 'var(--ko)' }} onClick={() => setConfirming(true)}>Réinitialiser</button>
          ) : (
            <div role="alertdialog" aria-labelledby="rst">
              <p id="rst" style={{ color: 'var(--text)' }}>Effacer toute la progression ? Cette action est définitive.</p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" class="hx-btn" onClick={() => setConfirming(false)}>Annuler</button>
                <button type="button" class="hx-btn" autoFocus style={{ background: 'var(--ko)', borderColor: 'var(--ko)', color: 'var(--on-accent)' }} onClick={() => void doReset()}>Oui, tout effacer</button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section class="hx-card" aria-labelledby="audio">
        <h2 id="audio">Diagnostic audio</h2>
        <p>Vérifie quelles langues disposent d'une voix locale sur cet appareil (nécessaire hors connexion).</p>
        <AudioDiag />
      </section>
    </main>
  );
}
