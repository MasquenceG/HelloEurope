/** Rapport de couverture audio par langue (écran de diagnostic). */
import type { CountryCode, WordFile } from '../types';
import { resolveClip } from './speak';
import { findVoice } from './voices';

export interface LangAudioStatus {
  lang: string;
  country: CountryCode;
  /** Nom de la voix locale retenue, null sinon. */
  localVoice: string | null;
  /** Voix présente mais distante (non utilisée : hors-ligne impossible). */
  remoteVoice: string | null;
  /** Nombre de mots disposant d'un clip embarqué. */
  clips: number;
  words: number;
  /** 'speech' = voix locale ; 'clip' = tous les mots ont un clip ; 'partial' ; 'none'. */
  coverage: 'speech' | 'clip' | 'partial' | 'none';
}

export interface AudioReport {
  languages: LangAudioStatus[];
  /** Langues sans voix locale (avec ou sans clips). */
  withoutLocalVoice: LangAudioStatus[];
  /** Langues sans aucun audio possible. */
  silent: LangAudioStatus[];
}

export async function buildAudioReport(files: readonly WordFile[]): Promise<AudioReport> {
  const byLang = new Map<string, { country: CountryCode; items: { wordId: string; country: CountryCode }[] }>();
  for (const f of files) {
    for (const e of f.entries) {
      // La voix dépend de la langue seule : on liste aussi les langues sans mot saisi.
      const g = byLang.get(e.lang) ?? { country: e.country, items: [] };
      if (e.native || e.term) g.items.push({ wordId: f.id, country: e.country });
      byLang.set(e.lang, g);
    }
  }

  const languages: LangAudioStatus[] = [];
  for (const [lang, g] of [...byLang].sort(([a], [b]) => a.localeCompare(b))) {
    const local = await findVoice(lang, { localOnly: true });
    const any = local ? null : await findVoice(lang);
    let clips = 0;
    for (const it of g.items) if (await resolveClip(it.wordId, it.country)) clips++;
    const words = g.items.length;
    const coverage = local ? 'speech' : clips === words && words > 0 ? 'clip' : clips > 0 ? 'partial' : 'none';
    languages.push({
      lang,
      country: g.country,
      localVoice: local?.name ?? null,
      remoteVoice: any?.name ?? null,
      clips,
      words,
      coverage,
    });
  }
  return {
    languages,
    withoutLocalVoice: languages.filter((l) => !l.localVoice),
    silent: languages.filter((l) => l.coverage === 'none'),
  };
}

/** Rapport sur tous les fichiers data/words/*.json. */
export function getAudioReport(): Promise<AudioReport> {
  const mods = import.meta.glob<WordFile>('/data/words/*.json', { eager: true, import: 'default' });
  return buildAudioReport(Object.values(mods));
}
