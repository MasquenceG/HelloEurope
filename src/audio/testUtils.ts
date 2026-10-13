/** Mocks manuels de la Web Speech API pour les tests (environnement node). */
import type { WordEntry } from '../types';

export interface MockVoice {
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
  voiceURI: string;
}

export const voice = (lang: string, localService: boolean, name = `${lang}-${localService ? 'local' : 'remote'}`): SpeechSynthesisVoice =>
  ({ name, lang, localService, default: false, voiceURI: name }) as MockVoice as SpeechSynthesisVoice;

export class MockUtterance {
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  voice: SpeechSynthesisVoice | null = null;
  lang = '';
  rate = 1;
  constructor(public text: string) {}
}

export function installSpeech(voices: SpeechSynthesisVoice[]) {
  const listeners = new Set<() => void>();
  const spoken: MockUtterance[] = [];
  const synth = {
    voices,
    cancel: () => {
      synth.cancelCount++;
    },
    cancelCount: 0,
    speak: (u: MockUtterance) => void spoken.push(u),
    getVoices: () => synth.voices,
    addEventListener: (_: string, fn: () => void) => void listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => void listeners.delete(fn),
    fireVoicesChanged: () => [...listeners].forEach((f) => f()),
  };
  Object.assign(globalThis, { speechSynthesis: synth, SpeechSynthesisUtterance: MockUtterance });
  return { synth, spoken };
}

export function uninstallSpeech() {
  const g = globalThis as Record<string, unknown>;
  delete g.speechSynthesis;
  delete g.SpeechSynthesisUtterance;
}

export const entry = (lang: string, over: Partial<WordEntry> = {}): WordEntry => ({
  country: 'GR',
  lang,
  term: 'Kaliméra',
  reads: null,
  accept: [],
  status: 'auto',
  ...over,
});
