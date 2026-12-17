import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, openStore, type Store } from './store';
import { newProgress, nextProgress } from './leitner';

let store: Store;
let n = 0;

beforeEach(async () => {
  store = await openStore(`test-${n++}`);
});
afterEach(() => store.close());

describe('store', () => {
  it('sauvegarde et relit une progression', async () => {
    const p = nextProgress(newProgress('bonjour', 'GR', 'qcm'), true, 5);
    await store.saveProgress(p);
    expect(await store.getProgress('bonjour', 'GR', 'qcm')).toEqual(p);
    expect(await store.getProgress('bonjour', 'GR', 'write')).toBeUndefined();
    expect((await store.listProgress({ mode: 'qcm' })).length).toBe(1);
    expect((await store.listProgress({ wordId: 'merci' })).length).toBe(0);
  });

  it('réglages : valeurs par défaut puis mise à jour partielle', async () => {
    expect(await store.getSettings()).toEqual(DEFAULT_SETTINGS);
    const s = await store.saveSettings({ writeDifficulty: 'hard', selectedCountries: ['FR', 'DE'] });
    expect(s.writeDifficulty).toBe('hard');
    await store.saveSettings({ currentWordId: 'merci' });
    expect(await store.getSettings()).toEqual({
      selectedCountries: ['FR', 'DE'], writeDifficulty: 'hard', currentWordId: 'merci',
    });
  });

  it('round-trip export / import', async () => {
    await store.saveProgress(nextProgress(newProgress('merci', 'IT', 'learn'), true, 10));
    await store.saveProgress(nextProgress(newProgress('merci', 'FR', 'qcm'), false, 20));
    const json = await store.exportProgress();
    const before = await store.listProgress();

    const other = await openStore(`test-${n++}`);
    await other.saveProgress(newProgress('x', 'DE', 'learn')); // sera remplacé
    expect(await other.importProgress(json)).toBe(2);
    const after = await other.listProgress();
    other.close();
    const key = (p: { wordId: string; country: string; mode: string }) => `${p.wordId}${p.country}${p.mode}`;
    expect(after.sort((a, b) => key(a).localeCompare(key(b)))).toEqual(
      before.sort((a, b) => key(a).localeCompare(key(b))),
    );
  });

  it('refuse un import invalide sans toucher aux données', async () => {
    await store.saveProgress(newProgress('merci', 'IT', 'learn'));
    await expect(store.importProgress('pas du json')).rejects.toThrow();
    await expect(store.importProgress('{"app":"HelloEurope","version":1,"progress":[{"x":1}]}')).rejects.toThrow();
    expect((await store.listProgress()).length).toBe(1);
  });

  it('accepte une sauvegarde de l’ancien identifiant « hello-europe »', async () => {
    const legacy = JSON.stringify({ app: 'hello-europe', version: 1, progress: [newProgress('merci', 'IT', 'learn')] });
    expect(await store.importProgress(legacy)).toBe(1);
  });

  it('migre l’ancienne base « hello-europe » vers « HelloEurope » puis la supprime', async () => {
    const old = await openDB('hello-europe', 1, {
      upgrade(d) {
        d.createObjectStore('progress');
        d.createObjectStore('settings');
      },
    });
    const p = newProgress('merci', 'IT', 'learn');
    await old.put('progress', p, 'merci|IT|learn');
    await old.put('settings', 'hard', 'writeDifficulty');
    old.close();

    const s = await openStore();
    expect(await s.getProgress('merci', 'IT', 'learn')).toEqual(p);
    expect((await s.getSettings()).writeDifficulty).toBe('hard');
    s.close();
    const dbs = await indexedDB.databases();
    expect(dbs.map((d) => d.name)).not.toContain('hello-europe');
  });
});
