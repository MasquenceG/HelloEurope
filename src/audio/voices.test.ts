import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearVoiceCache, findVoice, loadVoices, pickVoice } from './voices';
import { installSpeech, uninstallSpeech, voice } from './testUtils';

beforeEach(() => clearVoiceCache());
afterEach(() => {
  uninstallSpeech();
  vi.useRealTimers();
});

describe('pickVoice', () => {
  it('préfère la voix locale à la voix distante', () => {
    const v = pickVoice([voice('el-GR', false, 'remote'), voice('el-GR', true, 'local')], 'el');
    expect(v?.name).toBe('local');
  });

  it('préfère une voix locale de la même langue à une distante exacte', () => {
    const v = pickVoice([voice('de-DE', false, 'remote'), voice('de-AT', true, 'local')], 'de-DE');
    expect(v?.name).toBe('local');
  });

  it('préfère la locale exacte à égalité de localité', () => {
    const v = pickVoice([voice('pt-BR', true, 'br'), voice('pt-PT', true, 'pt')], 'pt-PT');
    expect(v?.name).toBe('pt');
  });

  it('localOnly ignore les voix distantes', () => {
    expect(pickVoice([voice('el-GR', false)], 'el', { localOnly: true })).toBeNull();
  });

  it('tolère no / nb / nb_NO', () => {
    expect(pickVoice([voice('nb-NO', true, 'nb')], 'no')?.name).toBe('nb');
    expect(pickVoice([voice('no-NO', true, 'no')], 'nb')?.name).toBe('no');
    expect(pickVoice([voice('nb_NO', true, 'under')], 'nb')?.name).toBe('under');
  });

  it('renvoie null sans voix pour la langue', () => {
    expect(pickVoice([voice('fr-FR', true)], 'rm')).toBeNull();
    expect(pickVoice([], 'rm')).toBeNull();
  });
});

describe('loadVoices / findVoice', () => {
  it('attend voiceschanged', async () => {
    const { synth } = installSpeech([]);
    const p = findVoice('el', { localOnly: true });
    synth.voices = [voice('el-GR', true, 'late')];
    synth.fireVoicesChanged();
    expect((await p)?.name).toBe('late');
  });

  it('abandonne après le timeout sans voix', async () => {
    vi.useFakeTimers();
    installSpeech([]);
    const p = loadVoices(500);
    await vi.advanceTimersByTimeAsync(600);
    expect(await p).toEqual([]);
  });

  it('renvoie null sans speechSynthesis', async () => {
    uninstallSpeech();
    expect(await findVoice('el')).toBeNull();
  });

  it('met en cache la voix trouvée', async () => {
    const { synth } = installSpeech([voice('el-GR', true)]);
    const spy = vi.spyOn(synth, 'getVoices');
    await findVoice('el');
    await findVoice('el');
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
