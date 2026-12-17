/** Lecture d'un mot : voix locale du navigateur, sinon clip embarqué, sinon rien. */
import type { WordEntry, WordId } from '../types';
import { findVoice } from './voices';

export type SpeakResult = 'speech' | 'clip' | 'unavailable';

export interface SpeakOptions {
  /** Vitesse de la voix (0.6 = lent). Défaut 1. */
  rate?: number;
  /** Identifiant du mot, nécessaire pour retrouver un clip embarqué. */
  wordId?: WordId;
}

export const SLOW_RATE = 0.6;
const CLIP_EXTENSIONS = ['mp3', 'ogg'] as const;
const CLIP_MAX_MS = 15000;

/** Chemin d'un clip embarqué (extension comprise). */
export function clipUrl(wordId: WordId, country: string, ext: 'mp3' | 'ogg' = 'mp3'): string {
  return `${import.meta.env.BASE_URL}audio/${wordId}/${country}.${ext}`;
}

const clipCache = new Map<string, string | null>();

/** URL du clip s'il existe (mp3 puis ogg), sinon null. Résultat mémorisé. */
export async function resolveClip(wordId: WordId | undefined, country: string): Promise<string | null> {
  if (!wordId) return null;
  const key = `${wordId}/${country}`;
  if (clipCache.has(key)) return clipCache.get(key) ?? null;
  if (typeof fetch !== 'function') return null;
  for (const ext of CLIP_EXTENSIONS) {
    const url = clipUrl(wordId, country, ext);
    try {
      const res = await fetch(url, { method: 'HEAD' });
      // Un repli SPA renvoie du HTML avec un statut 200 : on vérifie le type.
      const type = res.headers.get('content-type') ?? '';
      if (res.ok && /audio|ogg|mpeg/i.test(type)) {
        clipCache.set(key, url);
        return url;
      }
    } catch {
      /* hors-ligne ou réseau : on essaie la suite */
    }
  }
  clipCache.set(key, null);
  return null;
}

export function clearClipCache(): void {
  clipCache.clear();
}

function textOf(entry: WordEntry): string | null {
  const t = (entry.native ?? entry.term)?.trim();
  return t ? t : null;
}

async function localVoice(entry: WordEntry): Promise<SpeechSynthesisVoice | null> {
  if (!('SpeechSynthesisUtterance' in globalThis)) return null;
  return findVoice(entry.lang, { localOnly: true });
}

// Lecture en cours : stop() la termine et débloque la promesse en attente.
let cancelCurrent: (() => void) | null = null;
// Référence gardée pour éviter le ramasse-miettes d'un utterance (onend perdu sur Chrome).
let currentUtterance: SpeechSynthesisUtterance | null = null;

export function stop(): void {
  const c = cancelCurrent;
  cancelCurrent = null;
  c?.();
  const s = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  try {
    s?.cancel();
  } catch {
    /* ignoré */
  }
}

/** Délai de sécurité : certains navigateurs ne déclenchent jamais onend. */
function speechTimeoutMs(text: string, rate: number): number {
  return Math.max(3000, (text.length * 250) / Math.max(rate, 0.1) + 2000);
}

type SpeechOutcome = 'done' | 'cancelled' | 'error';

function playSpeech(text: string, voice: SpeechSynthesisVoice, rate: number): Promise<SpeechOutcome> {
  return new Promise((resolve) => {
    const utt = new SpeechSynthesisUtterance(text);
    utt.voice = voice;
    utt.lang = voice.lang;
    utt.rate = rate;
    currentUtterance = utt;

    let settled = false;
    const finish = (r: SpeechOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (cancelCurrent === cancel) cancelCurrent = null;
      if (currentUtterance === utt) currentUtterance = null;
      resolve(r);
    };
    const cancel = () => finish('cancelled');
    const timer = setTimeout(() => {
      try {
        speechSynthesis.cancel();
      } catch {
        /* ignoré */
      }
      finish('done');
    }, speechTimeoutMs(text, rate));

    utt.onend = () => finish('done');
    utt.onerror = (e) => {
      const err = (e as { error?: string }).error;
      finish(err === 'canceled' || err === 'interrupted' ? 'cancelled' : 'error');
    };
    cancelCurrent = cancel;
    try {
      speechSynthesis.speak(utt);
    } catch {
      finish('error');
    }
  });
}

function playClip(url: string, rate: number): Promise<SpeechOutcome> {
  return new Promise((resolve) => {
    if (typeof Audio !== 'function') return resolve('error');
    const audio = new Audio(url);
    audio.playbackRate = rate;
    let settled = false;
    const finish = (r: SpeechOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (cancelCurrent === cancel) cancelCurrent = null;
      resolve(r);
    };
    const cancel = () => {
      try {
        audio.pause();
      } catch {
        /* ignoré */
      }
      finish('cancelled');
    };
    const timer = setTimeout(cancel, CLIP_MAX_MS);
    audio.onended = () => finish('done');
    audio.onerror = () => finish('error');
    cancelCurrent = cancel;
    try {
      const p = audio.play() as Promise<void> | undefined;
      p?.catch(() => finish('error'));
    } catch {
      finish('error');
    }
  });
}

/**
 * Prononce le mot. Annule toute lecture en cours.
 * Résolution : 'speech' (voix locale), 'clip' (fichier embarqué), 'unavailable'.
 * Une lecture annulée par stop() ou par un nouvel appel résout avec son mode d'origine.
 */
export async function speak(entry: WordEntry, opts: SpeakOptions = {}): Promise<SpeakResult> {
  stop();
  const text = textOf(entry);
  if (!text) return 'unavailable';
  const rate = opts.rate ?? 1;

  const voice = await localVoice(entry);
  if (voice) {
    const r = await playSpeech(text, voice, rate);
    if (r !== 'error') return 'speech';
    // Erreur réelle de la voix : on tente le clip.
  }

  const url = await resolveClip(opts.wordId, entry.country);
  if (url) {
    const r = await playClip(url, rate);
    if (r !== 'error') return 'clip';
  }
  return 'unavailable';
}

/** Vrai si une voix locale ou un clip permet de prononcer cette entrée. */
export async function canSpeak(entry: WordEntry, opts: Pick<SpeakOptions, 'wordId'> = {}): Promise<boolean> {
  if (!textOf(entry)) return false;
  if (await localVoice(entry)) return true;
  return (await resolveClip(opts.wordId, entry.country)) !== null;
}
