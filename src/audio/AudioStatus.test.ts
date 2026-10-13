import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildAudioReport, getAudioReport } from './AudioStatus';
import { clearClipCache } from './speak';
import { clearVoiceCache } from './voices';
import { entry, installSpeech, uninstallSpeech, voice } from './testUtils';
import type { WordFile } from '../types';

beforeEach(() => {
  clearVoiceCache();
  clearClipCache();
  vi.stubGlobal('fetch', async () => ({ ok: false, headers: { get: () => '' } }));
});
afterEach(() => {
  uninstallSpeech();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('audio report', () => {
  it('liste les langues sans voix locale', async () => {
    installSpeech([voice('el-GR', true), voice('mt-MT', false)]);
    const files: WordFile[] = [
      { id: 'bonjour', fr: 'Bonjour', entries: [entry('el'), entry('mt', { country: 'MT' }), entry('rm', { country: 'CH' })] },
    ];
    const r = await buildAudioReport(files);
    expect(r.languages.map((l) => l.lang)).toEqual(['el', 'mt', 'rm']);
    expect(r.withoutLocalVoice.map((l) => l.lang)).toEqual(['mt', 'rm']);
    expect(r.languages.find((l) => l.lang === 'mt')?.remoteVoice).toBe('mt-MT-remote');
    expect(r.silent).toHaveLength(2);
  });

  it('lit data/words/*.json', async () => {
    installSpeech([voice('el-GR', true)]);
    const r = await getAudioReport();
    expect(r.languages.length).toBeGreaterThan(20);
    expect(r.languages.find((l) => l.lang === 'el')?.coverage).toBe('speech');
  });
});
