import type { WordEntry, WordFile, WordId } from '../types';

// Tout fichier data/words/*.json est pris en compte sans changer le code.
const modules = import.meta.glob<WordFile>('/data/words/*.json', {
  eager: true,
  import: 'default',
});

/** Ordre d'affichage des mots historiques ; les autres suivent par id. */
const CANONICAL_ORDER = ['bonjour', 'merci', 'sil-vous-plait', 'au-revoir'];

function normalize(file: WordFile): WordFile {
  return {
    ...file,
    // Champs optionnels dans les JSON : on garantit le contrat des types.
    entries: file.entries.map((e) => ({
      ...e,
      // Chaîne vide = pas encore saisi.
      native: e.native || undefined,
      term: e.term || null,
      reads: e.reads || null,
      accept: e.accept ?? [],
    })),
  };
}

const WORDS: WordFile[] = Object.values(modules)
  .map(normalize)
  .sort((a, b) => {
    const ia = CANONICAL_ORDER.indexOf(a.id);
    const ib = CANONICAL_ORDER.indexOf(b.id);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.id.localeCompare(b.id);
  });

const BY_ID = new Map<WordId, WordFile>(WORDS.map((w) => [w.id, w]));

export function listWords(): WordFile[] {
  return WORDS;
}

export function getWord(id: WordId): WordFile | undefined {
  return BY_ID.get(id);
}

/** Entrées jouables d'un mot : seulement celles dont `term` est renseigné. */
export function entriesFor(wordId: WordId): WordEntry[] {
  return filterPlayable(BY_ID.get(wordId)?.entries ?? []);
}

export function filterPlayable(entries: WordEntry[]): WordEntry[] {
  return entries.filter((e) => e.term !== null && e.term !== '');
}
