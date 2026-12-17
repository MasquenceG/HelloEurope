import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CountryCode, Mode, Progress, WordId } from '../types';
import { COUNTRIES } from '../data/countries';

export type WriteDifficulty = 'easy' | 'hard';

export interface Settings {
  /** Pays à réviser. */
  selectedCountries: CountryCode[];
  writeDifficulty: WriteDifficulty;
  currentWordId: WordId | null;
}

export const DEFAULT_SETTINGS: Settings = {
  selectedCountries: COUNTRIES.map((c) => c.code),
  writeDifficulty: 'easy',
  currentWordId: null,
};

interface Schema extends DBSchema {
  progress: { key: string; value: Progress };
  settings: { key: string; value: unknown };
}

export const EXPORT_VERSION = 1;

export const APP_ID = 'HelloEurope';
/** Ancien identifiant (base IndexedDB et sauvegardes), avant le renommage. */
const LEGACY_APP_ID = 'hello-europe';

export interface ProgressExport {
  app: typeof APP_ID;
  version: number;
  exportedAt: string;
  progress: Progress[];
}

export function progressKey(wordId: WordId, country: CountryCode, mode: Mode): string {
  return `${wordId}|${country}|${mode}`;
}

const MODES: Mode[] = ['learn', 'qcm', 'write', 'find-country'];

function isProgress(p: unknown): p is Progress {
  if (!p || typeof p !== 'object') return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o.wordId === 'string' && typeof o.country === 'string' &&
    MODES.includes(o.mode as Mode) &&
    ['box', 'due', 'seen', 'wrong'].every((k) => typeof o[k] === 'number' && Number.isFinite(o[k]))
  );
}

export interface Store {
  getProgress(wordId: WordId, country: CountryCode, mode: Mode): Promise<Progress | undefined>;
  saveProgress(p: Progress): Promise<void>;
  /** Toute la progression, ou filtrée par mot / mode. */
  listProgress(filter?: { wordId?: WordId; mode?: Mode }): Promise<Progress[]>;
  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  exportProgress(): Promise<string>;
  /** Remplace la progression. Lève une Error si le JSON est invalide. Renvoie le nombre d'éléments. */
  importProgress(json: string): Promise<number>;
  resetProgress(): Promise<void>;
  close(): void;
}

/** Recopie la progression de l'ancienne base « hello-europe » puis la supprime. */
async function migrateLegacy(db: IDBPDatabase<Schema>): Promise<void> {
  const old = await openDB(LEGACY_APP_ID);
  try {
    const stores = ['progress', 'settings'] as const;
    for (const name of stores) {
      if (!old.objectStoreNames.contains(name)) continue;
      const keys = await old.getAllKeys(name);
      const values = await old.getAll(name);
      const tx = db.transaction(name, 'readwrite');
      keys.forEach((k, i) => void tx.store.put(values[i], k as string));
      await tx.done;
    }
  } finally {
    old.close();
  }
  await deleteDB(LEGACY_APP_ID);
}

export async function openStore(dbName = APP_ID): Promise<Store> {
  let created = false;
  const db: IDBPDatabase<Schema> = await openDB<Schema>(dbName, 1, {
    upgrade(d) {
      created = true;
      d.createObjectStore('progress');
      d.createObjectStore('settings');
    },
  });
  if (created && dbName === APP_ID) await migrateLegacy(db);

  const listProgress: Store['listProgress'] = async (filter = {}) => {
    const all = await db.getAll('progress');
    return all.filter(
      (p) => (!filter.wordId || p.wordId === filter.wordId) && (!filter.mode || p.mode === filter.mode),
    );
  };

  const getSettings: Store['getSettings'] = async () => {
    const out: Settings = { ...DEFAULT_SETTINGS };
    const sel = await db.get('settings', 'selectedCountries');
    const diff = await db.get('settings', 'writeDifficulty');
    const cur = await db.get('settings', 'currentWordId');
    if (Array.isArray(sel)) out.selectedCountries = sel as CountryCode[];
    if (diff === 'easy' || diff === 'hard') out.writeDifficulty = diff;
    if (typeof cur === 'string') out.currentWordId = cur;
    return out;
  };

  return {
    getProgress: (w, c, m) => db.get('progress', progressKey(w, c, m)),
    async saveProgress(p) {
      await db.put('progress', p, progressKey(p.wordId, p.country, p.mode));
    },
    listProgress,
    getSettings,
    async saveSettings(patch) {
      const tx = db.transaction('settings', 'readwrite');
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) void tx.store.put(v, k);
      }
      await tx.done;
      return getSettings();
    },
    async exportProgress() {
      const data: ProgressExport = {
        app: APP_ID,
        version: EXPORT_VERSION,
        exportedAt: new Date().toISOString(),
        progress: await listProgress(),
      };
      return JSON.stringify(data, null, 2);
    },
    async importProgress(json) {
      let data: unknown;
      try {
        data = JSON.parse(json);
      } catch {
        throw new Error('Fichier invalide : JSON illisible');
      }
      const d = data as Partial<ProgressExport> | null;
      if (!d || (d.app as string) !== APP_ID && (d.app as string) !== LEGACY_APP_ID || !Array.isArray(d.progress)) {
        throw new Error('Fichier invalide : ce n’est pas une sauvegarde Hello Europe');
      }
      if (typeof d.version !== 'number' || d.version > EXPORT_VERSION) {
        throw new Error('Sauvegarde d’une version plus récente non supportée');
      }
      if (!d.progress.every(isProgress)) throw new Error('Fichier invalide : progression corrompue');
      const tx = db.transaction('progress', 'readwrite');
      await tx.store.clear();
      for (const p of d.progress) void tx.store.put(p, progressKey(p.wordId, p.country, p.mode));
      await tx.done;
      return d.progress.length;
    },
    async resetProgress() {
      await db.clear('progress');
    },
    close: () => db.close(),
  };
}

let shared: Promise<Store> | null = null;
/** Instance partagée de l'application. */
export function getStore(): Promise<Store> {
  return (shared ??= openStore());
}
