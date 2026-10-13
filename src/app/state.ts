import { useCallback, useEffect, useState } from 'preact/hooks';
import { DEFAULT_SETTINGS, getStore, type Settings } from '../core/store';

/** Réglages persistés (pays à réviser, difficulté d'Écrire, mot courant). */
export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    let alive = true;
    getStore().then((s) => s.getSettings()).then((v) => alive && setSettings(v));
    return () => { alive = false; };
  }, []);

  const update = useCallback(async (patch: Partial<Settings>) => {
    const store = await getStore();
    const next = await store.saveSettings(patch);
    setSettings(next);
    return next;
  }, []);

  return { settings: settings ?? DEFAULT_SETTINGS, ready: settings !== null, update };
}
