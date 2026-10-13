import { describe, expect, it } from 'vitest';
import { COUNTRY_CENTROIDS, COUNTRY_PATHS, CONTEXT_PATH, VIEWBOX } from './europe.generated';
import { COUNTRY_NAMES_FR } from './names';
import type { CountryCode } from '../types';

const CODES: CountryCode[] = [
  'DE', 'BG', 'HR', 'DK', 'ES', 'EE', 'FI', 'FR', 'GR', 'HU', 'IS', 'IT', 'LV',
  'LT', 'LU', 'MT', 'NO', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'SE', 'CZ', 'CH',
];

describe('carte générée', () => {
  it('couvre les 26 pays', () => {
    expect(Object.keys(COUNTRY_PATHS).sort()).toEqual([...CODES].sort());
    expect(Object.keys(COUNTRY_CENTROIDS).sort()).toEqual([...CODES].sort());
    expect(Object.keys(COUNTRY_NAMES_FR).sort()).toEqual([...CODES].sort());
  });
  it.each(CODES)('%s : path non vide et centroïde dans le viewBox', (c) => {
    expect(COUNTRY_PATHS[c]).toMatch(/^M[-\d. ]+Z/);
    const { x, y } = COUNTRY_CENTROIDS[c];
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(VIEWBOX.width);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(VIEWBOX.height);
  });
  it('reste léger', () => {
    const size = Object.values(COUNTRY_PATHS).join('').length + CONTEXT_PATH.length;
    expect(size).toBeLessThan(150 * 1024);
    expect(CONTEXT_PATH.length).toBeGreaterThan(0);
  });
});
