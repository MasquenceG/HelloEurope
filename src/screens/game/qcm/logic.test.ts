import { describe, expect, it } from 'vitest';
import type { WordEntry } from '../../../types';
import { choiceStatus, feedbackDetail, feedbackMessage, promptText } from './logic';

const choices = [
  { country: 'GR' as const, label: 'Grec' },
  { country: 'PL' as const, label: 'Polonais' },
];
const entry = (over: Partial<WordEntry>): WordEntry => ({
  country: 'GR', lang: 'el', term: 'Kaliméra', reads: 'ka-li-mé-ra', accept: [], status: 'auto', ...over,
});

describe('qcm logic', () => {
  it('choiceStatus', () => {
    expect(choiceStatus('GR', null, 'GR')).toBe('idle');
    expect(choiceStatus('GR', 'PL', 'GR')).toBe('correct');
    expect(choiceStatus('PL', 'PL', 'GR')).toBe('wrong');
    expect(choiceStatus('DE', 'PL', 'GR')).toBe('rest');
    expect(choiceStatus('GR', 'GR', 'GR')).toBe('correct');
  });
  it('feedbackMessage', () => {
    expect(feedbackMessage(true, choices, 'GR')).toBe('Exact !');
    expect(feedbackMessage(false, choices, 'GR')).toBe("Presque ! C'est Grec.");
  });
  it('feedbackDetail omet « se lit » si absent', () => {
    expect(feedbackDetail(entry({}))).toBe('Kaliméra · se lit « ka-li-mé-ra »');
    expect(feedbackDetail(entry({ reads: null }))).toBe('Kaliméra');
  });
  it('promptText', () => {
    expect(promptText('country')).toMatch(/pays/);
    expect(promptText('word', 'Merci', 'grec')).toBe('Comment dit-on « Merci » en grec ?');
  });
});
