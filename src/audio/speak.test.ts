import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canSpeak, clearClipCache, speak, stop } from './speak';
import { clearVoiceCache } from './voices';
import { entry, installSpeech, uninstallSpeech, voice } from './testUtils';

beforeEach(() => {
  clearVoiceCache();
  clearClipCache();
});
afterEach(() => {
  stop();
  uninstallSpeech();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('speak', () => {
  it('utilise native puis term, avec la voix locale et la vitesse', async () => {
    const { spoken } = installSpeech([voice('el-GR', true)]);
    const p = speak(entry('el', { native: 'Καλημέρα' }), { rate: 0.6 });
    await tick();
    expect(spoken[0]?.text).toBe('Καλημέρα');
    expect(spoken[0]?.rate).toBe(0.6);
    expect(spoken[0]?.lang).toBe('el-GR');
    spoken[0]?.onend?.();
    expect(await p).toBe('speech');
  });

  it('retombe sur term sans native', async () => {
    const { spoken } = installSpeech([voice('de-DE', true)]);
    const p = speak(entry('de', { term: 'guten Tag' }));
    await tick();
    expect(spoken[0]?.text).toBe('guten Tag');
    spoken[0]?.onend?.();
    await p;
  });

  it('ignore une voix distante : unavailable sans clip', async () => {
    const { spoken } = installSpeech([voice('mt-MT', false)]);
    expect(await speak(entry('mt'))).toBe('unavailable');
    expect(spoken).toHaveLength(0);
  });

  it('unavailable sans aucune voix ni API', async () => {
    uninstallSpeech();
    expect(await speak(entry('rm'))).toBe('unavailable');
    expect(await canSpeak(entry('rm'))).toBe(false);
  });

  it('unavailable sans texte', async () => {
    installSpeech([voice('el-GR', true)]);
    expect(await speak(entry('el', { term: null }))).toBe('unavailable');
  });

  it('timeout si onend ne vient jamais', async () => {
    vi.useFakeTimers();
    const { synth } = installSpeech([voice('el-GR', true)]);
    const p = speak(entry('el'));
    await vi.advanceTimersByTimeAsync(1600); // chargement des voix déjà prêt
    const before = synth.cancelCount;
    await vi.advanceTimersByTimeAsync(10000);
    expect(await p).toBe('speech');
    expect(synth.cancelCount).toBeGreaterThan(before);
  });

  it('un nouvel appel annule la lecture en cours', async () => {
    const { synth, spoken } = installSpeech([voice('el-GR', true)]);
    const first = speak(entry('el'));
    await tick();
    const second = speak(entry('el'));
    expect(await first).toBe('speech'); // débloquée par l'annulation
    expect(synth.cancelCount).toBeGreaterThan(0);
    await tick();
    expect(spoken).toHaveLength(2);
    spoken[1]?.onend?.();
    await second;
  });

  it('stop() annule et débloque', async () => {
    const { synth } = installSpeech([voice('el-GR', true)]);
    const p = speak(entry('el'));
    await tick();
    const n = synth.cancelCount;
    stop();
    expect(synth.cancelCount).toBeGreaterThan(n);
    expect(await p).toBe('speech');
  });

  it('erreur de voix sans clip : unavailable', async () => {
    const { spoken } = installSpeech([voice('el-GR', true)]);
    const p = speak(entry('el'));
    await tick();
    spoken[0]?.onerror?.({ error: 'synthesis-failed' });
    expect(await p).toBe('unavailable');
  });

  it('repli sur un clip quand aucune voix locale', async () => {
    installSpeech([]);
    vi.useFakeTimers();
    const fetchMock = vi.fn(async (url: string) => ({
      ok: url.endsWith('.mp3'),
      headers: { get: () => 'audio/mpeg' },
    }));
    class FakeAudio {
      playbackRate = 1;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public src: string) {}
      play() {
        queueMicrotask(() => this.onended?.());
        return Promise.resolve();
      }
      pause() {}
    }
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('Audio', FakeAudio);
    const e = entry('rm', { country: 'CH' });
    const p = speak(e, { wordId: 'bonjour' });
    await vi.advanceTimersByTimeAsync(2000);
    expect(await p).toBe('clip');
    expect(fetchMock).toHaveBeenCalledWith('/audio/bonjour/CH.mp3', { method: 'HEAD' });
    const can = canSpeak(e, { wordId: 'bonjour' });
    await vi.advanceTimersByTimeAsync(2000);
    expect(await can).toBe(true);
  });

  it('ignore un faux clip (repli HTML)', async () => {
    installSpeech([]);
    vi.useFakeTimers();
    vi.stubGlobal('fetch', async () => ({ ok: true, headers: { get: () => 'text/html' } }));
    const p = speak(entry('rm', { country: 'CH' }), { wordId: 'bonjour' });
    await vi.advanceTimersByTimeAsync(2000);
    expect(await p).toBe('unavailable');
  });
});
