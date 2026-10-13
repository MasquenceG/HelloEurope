/** Contrat de données partagé. Source : data/words/*.json (voir data/README.md). */

export type CountryCode =
  | 'DE' | 'BG' | 'HR' | 'DK' | 'ES' | 'EE' | 'FI' | 'FR' | 'GR' | 'HU' | 'IS' | 'IT' | 'LV'
  | 'LT' | 'LU' | 'MT' | 'NO' | 'NL' | 'PL' | 'PT' | 'RO' | 'SK' | 'SI' | 'SE' | 'CZ' | 'CH';

export type WordId = string; // 'bonjour' | 'merci' | 'sil-vous-plait' | 'au-revoir' | futurs mots

export interface WordEntry {
  country: CountryCode;
  /** Code de langue BCP-47 (de, el, rm...). Une langue = un pays. */
  lang: string;
  /** Écriture d'origine (grec, cyrillique...) ; absent si latine. Sert à la synthèse vocale. */
  native?: string;
  /** Mot en alphabet latin lisible par un francophone ; null si manquant. */
  term: string | null;
  /** « Se lit » à la française, ex. « ka-li-mé-ra ». null tant que non rédigé. */
  reads: string | null;
  /** Graphies alternatives acceptées en mode Écrire. */
  accept: string[];
  status: 'auto' | 'reviewed' | 'missing';
  source?: string;
}

export interface WordFile {
  id: WordId;
  fr: string;
  entries: WordEntry[];
}

export interface Country {
  code: CountryCode;
  nameFr: string;
  lang: string;
  langNameFr: string;
}

/** Les 4 modes de jeu. */
export type Mode = 'learn' | 'qcm' | 'write' | 'find-country';

/** Progression d'un couple (mot, pays) pour un mode, en boîtes de Leitner. */
export interface Progress {
  wordId: WordId;
  country: CountryCode;
  mode: Mode;
  /** 0 = nouveau, 1..5 = boîte de Leitner (5 = maîtrisé). */
  box: number;
  /** Prochaine échéance (ms epoch). */
  due: number;
  seen: number;
  wrong: number;
}
