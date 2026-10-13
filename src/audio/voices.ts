/** Sélection des voix du navigateur (Web Speech API). */

export interface FindVoiceOptions {
  /** Ne retient que les voix installées localement (hors-ligne). Défaut : false. */
  localOnly?: boolean;
}

const VOICES_TIMEOUT_MS = 1500;

// Tolérance : le norvégien bokmål peut être exposé en no, nb ou nb-NO.
const LANG_ALIASES: Record<string, string[]> = {
  no: ['nb', 'no'],
  nb: ['nb', 'no'],
};

let voicesPromise: Promise<SpeechSynthesisVoice[]> | null = null;
const voiceCache = new Map<string, SpeechSynthesisVoice | null>();

function synth(): SpeechSynthesis | null {
  const s = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  return s ?? null;
}

function norm(tag: string): string {
  return tag.toLowerCase().replace(/_/g, '-');
}

/** Attend le chargement asynchrone des voix (voiceschanged, avec timeout). */
export function loadVoices(timeoutMs = VOICES_TIMEOUT_MS): Promise<SpeechSynthesisVoice[]> {
  const s = synth();
  if (!s) return Promise.resolve([]);
  const now = s.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  if (voicesPromise) return voicesPromise;

  const p = new Promise<SpeechSynthesisVoice[]>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      s.removeEventListener?.('voiceschanged', finish);
      const list = s.getVoices();
      // Liste vide : on ne mémorise pas l'échec, un appel ultérieur réessaiera.
      if (list.length === 0) voicesPromise = null;
      resolve(list);
    };
    const timer = setTimeout(finish, timeoutMs);
    s.addEventListener?.('voiceschanged', finish);
  });
  voicesPromise = p;
  return p;
}

/** Choix pur de la meilleure voix : local d'abord, puis locale exacte, langue, alias. */
export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  lang: string,
  opts: FindVoiceOptions = {},
): SpeechSynthesisVoice | null {
  const want = norm(lang);
  const wantBase = want.split('-')[0] ?? want;
  const aliases = LANG_ALIASES[wantBase] ?? [wantBase];

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const v of voices) {
    if (opts.localOnly && !v.localService) continue;
    const vl = norm(v.lang);
    const vBase = vl.split('-')[0] ?? vl;
    let rank = 0;
    if (vl === want) rank = 3;
    else if (vBase === wantBase) rank = 2;
    else if (aliases.includes(vBase)) rank = 1;
    if (rank === 0) continue;
    const score = (v.localService ? 10 : 0) + rank;
    if (score > bestScore) {
      best = v;
      bestScore = score;
    }
  }
  return best;
}

/** Meilleure voix pour une langue (mise en cache), ou null. */
export async function findVoice(
  lang: string,
  opts: FindVoiceOptions = {},
): Promise<SpeechSynthesisVoice | null> {
  const key = `${opts.localOnly ? 'L' : 'A'}:${norm(lang)}`;
  if (voiceCache.has(key)) return voiceCache.get(key) ?? null;
  const voices = await loadVoices();
  const voice = pickVoice(voices, lang, opts);
  // Pas de cache d'un échec si aucune voix n'est encore chargée.
  if (voice || voices.length > 0) voiceCache.set(key, voice);
  return voice;
}

export function clearVoiceCache(): void {
  voiceCache.clear();
  voicesPromise = null;
}
