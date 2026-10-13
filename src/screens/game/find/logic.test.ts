import { describe, expect, it } from 'vitest';
import { COUNTRIES } from '../../../data/countries';
import { findMessage, hintStates, recordedCorrect, regionOf, REGIONS, resultStates, withArticle } from './logic';

describe('zones', () => {
  it('chaque pays est dans exactement une zone', () => {
    for (const c of COUNTRIES) {
      expect(REGIONS.filter((r) => r.countries.includes(c.code))).toHaveLength(1);
    }
    expect(REGIONS.flatMap((r) => r.countries)).toHaveLength(COUNTRIES.length);
  });
  it('hintStates surligne la zone entière', () => {
    const s = hintStates('PL');
    expect(Object.keys(s).sort()).toEqual([...regionOf('PL')!.countries].sort());
    expect(s.PL).toBe('selected');
  });
});

describe('états après réponse', () => {
  it('juste', () => expect(resultStates('GR', 'GR')).toEqual({ GR: 'correct' }));
  it('faux', () => expect(resultStates('GR', 'IT')).toEqual({ IT: 'wrong', GR: 'correct' }));
});

describe('messages', () => {
  it('articles', () => {
    expect(withArticle('Pologne')).toBe('la Pologne');
    expect(withArticle('Danemark')).toBe('le Danemark');
    expect(withArticle('Pays-Bas')).toBe('les Pays-Bas');
    expect(withArticle('Italie')).toBe('l\'Italie');
    expect(withArticle('Malte')).toBe('Malte');
    expect(withArticle('Suisse')).toBe('la Suisse');
    expect(withArticle('Portugal')).toBe('le Portugal');
    expect(withArticle('Norvège')).toBe('la Norvège');
    expect(withArticle('Allemagne')).toBe('l\'Allemagne');
  });
  it('findMessage', () => {
    expect(findMessage(true, false, 'PL')).toBe('Exact !');
    expect(findMessage(false, false, 'PL')).toBe('Presque ! C\'est la Pologne.');
    expect(findMessage(true, true, 'PL')).toContain('indice');
  });
  it('recordedCorrect', () => {
    expect(recordedCorrect(true, true)).toBe(false);
    expect(recordedCorrect(true, false)).toBe(true);
  });
});
