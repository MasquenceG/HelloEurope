import { describe, expect, it } from 'vitest';
import { hintPrefix, noReadsMessage, recordedCorrect, writeOutcome } from './logic';

describe('hintPrefix', () => {
  it('prend les premières lettres sans tirets', () => {
    expect(hintPrefix('ka-li-mé-ra')).toBe('ka…');
    expect(hintPrefix('ka-li-mé-ra', 4)).toBe('kali…');
  });
  it('ne dépasse pas la longueur et ne met pas de points si tout est révélé', () => {
    expect(hintPrefix('oui', 10)).toBe('oui');
    expect(hintPrefix('')).toBe('');
  });
});

describe('politique de l\'indice', () => {
  it('un indice annule la réussite enregistrée', () => {
    expect(recordedCorrect(true, false)).toBe(true);
    expect(recordedCorrect(true, true)).toBe(false);
    expect(recordedCorrect(false, false)).toBe(false);
  });
  it('messages', () => {
    expect(writeOutcome(true, false).message).toBe('Exact !');
    expect(writeOutcome(true, true).correct).toBe(true);
    expect(writeOutcome(false, true).correct).toBe(false);
  });
});

describe('noReadsMessage', () => {
  it('accorde au pluriel', () => {
    expect(noReadsMessage(26)).toContain('26 pays concernés');
    expect(noReadsMessage(1)).toContain('1 pays concerné');
  });
});
