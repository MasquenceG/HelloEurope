import { useState } from 'preact/hooks';
import { navigate } from '../../app/router';
import { useGame } from '../../app/useGame';
import { EuropeMap } from '../../map/EuropeMap';
import { getCountry } from '../../data/countries';
import { EndOfSession } from '../../ui/EndOfSession';
import { GameShell } from '../../ui/GameShell';
import { ListenButton } from '../../ui/ListenButton';

const ACCENT = 'var(--learn)';
const MAP_CSS = '.learn-map .he-map{width:100%;height:150px;max-width:none}';

function LearnGame({ onReplay }: { onReplay: () => void }) {
  const game = useGame('learn');
  const { status, question } = game;

  if (status === 'loading') {
    return <GameShell title="Apprendre" accent={ACCENT} index={0} total={0}><p role="status" style={{ margin: 'auto', color: 'var(--muted)' }}>Chargement…</p></GameShell>;
  }
  if (status === 'empty') {
    return (
      <GameShell title="Apprendre" accent={ACCENT} index={0} total={0}>
        <section style={{ margin: 'auto 0', textAlign: 'center' }}>
          <h2 style={{ fontSize: "22px" }}>Rien à apprendre</h2>
          <p style={{ color: 'var(--muted)' }}>Aucun mot disponible pour les pays sélectionnés. Choisis des pays à réviser.</p>
          <button onClick={() => navigate('/pays')} style={{ width: '100%', minHeight: "56px", borderRadius: "16px", border: 0, background: ACCENT, color: 'var(--on-accent)', fontWeight: 800 }}>Choisir les pays</button>
          <button onClick={() => navigate('/')} style={{ width: '100%', minHeight: "56px", marginTop: "10px", borderRadius: "16px", border: '1px solid var(--line-2)', background: 'var(--panel-2)', fontWeight: 700 }}>Retour à l'accueil</button>
        </section>
      </GameShell>
    );
  }
  if (status === 'done') {
    return (
      <GameShell title="Apprendre" accent={ACCENT} index={game.total} total={game.total}>
        <EndOfSession correct={game.correctCount} total={game.total} accent={ACCENT} onReplay={onReplay} />
      </GameShell>
    );
  }
  if (!question) return null;
  const { entry, wordId, country } = question;
  const c = getCountry(country);
  const showNative = !!entry.native && entry.native !== entry.term;
  const advance = async () => { await game.answer(true); game.next(); };

  return (
    <GameShell title="Apprendre" accent={ACCENT} index={game.index} total={game.total}>
      <div key={game.index} style={{ display: 'flex', flexDirection: 'column', gap: "12px", flex: 1, paddingTop: "12px" }}>
        <style>{MAP_CSS}</style>
        <div class="learn-map" aria-hidden="true" style={{ height: "150px", display: 'flex', justifyContent: 'center' }}>
          <EuropeMap states={{}} highlight={country} />
        </div>
        <article style={{ background: ACCENT, color: 'var(--on-accent)', borderRadius: "24px", padding: "20px", display: 'flex', flexDirection: 'column', gap: "10px" }}>
          <p style={{ margin: "0px", alignSelf: 'flex-start', padding: '4px 10px', borderRadius: "999px", background: 'rgba(20,17,10,.14)', fontSize: "13px", fontWeight: 800, letterSpacing: '.04em' }}>
            {(c?.nameFr ?? country).toUpperCase()} · {country}
          </p>
          <p style={{ margin: "0px", fontSize: "14px", fontWeight: 600 }}>{c?.langNameFr}</p>
          <h2 style={{ margin: "0px", fontSize: "44px", lineHeight: 1.1, overflowWrap: 'anywhere' }}>{entry.term}</h2>
          {entry.reads && (
            <p style={{ margin: "0px", fontSize: "18px" }}>Se lit <strong>{entry.reads}</strong></p>
          )}
          {showNative && (
            <p lang={entry.lang} style={{ margin: "0px", fontSize: "15px", opacity: 0.8 }}>Écriture d'origine : {entry.native}</p>
          )}
        </article>
        <ListenButton entry={entry} wordId={wordId} background={ACCENT} color="var(--on-accent)" withSlow />
        <button
          autoFocus
          onClick={advance}
          style={{ marginTop: 'auto', minHeight: "56px", borderRadius: "16px", border: 0, background: ACCENT, color: 'var(--on-accent)', fontWeight: 800, fontSize: "17px" }}
        >
          {game.index + 1 >= game.total ? 'Terminer' : 'Suivant'}
        </button>
      </div>
    </GameShell>
  );
}

export function Learn() {
  const [run, setRun] = useState(0);
  return <LearnGame key={run} onReplay={() => setRun((n) => n + 1)} />;
}
