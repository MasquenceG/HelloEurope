import { describe, expect, it } from 'vitest';
import { BOX_INTERVAL_DAYS, DAY_MS, isDue, newProgress, nextProgress } from './leitner';

const now = 1_000_000_000_000;

describe('leitner', () => {
  it('monte de boîte à chaque bonne réponse, plafonné à 5', () => {
    let p = newProgress('bonjour', 'GR', 'qcm');
    const boxes: number[] = [];
    for (let i = 0; i < 6; i++) {
      p = nextProgress(p, true, now);
      boxes.push(p.box);
    }
    expect(boxes).toEqual([1, 2, 3, 4, 5, 5]);
    expect(p.seen).toBe(6);
  });

  it('retombe en boîte 1 sur une erreur et compte l’erreur', () => {
    const p = nextProgress({ ...newProgress('merci', 'IT', 'write'), box: 4 }, false, now);
    expect(p.box).toBe(1);
    expect(p.wrong).toBe(1);
    expect(p.due).toBe(now);
  });

  it('planifie l’échéance selon l’intervalle de la boîte', () => {
    const p = nextProgress({ ...newProgress('merci', 'IT', 'qcm'), box: 2 }, true, now);
    expect(p.box).toBe(3);
    expect(p.due).toBe(now + BOX_INTERVAL_DAYS[3]! * DAY_MS);
  });

  it('isDue : nouveau, échu, ou non échu', () => {
    expect(isDue(undefined, now)).toBe(true);
    const p = nextProgress(newProgress('a', 'FR', 'learn'), true, now);
    expect(isDue(p, now)).toBe(true); // boîte 1 = 0 jour
    const q = nextProgress(p, true, now);
    expect(isDue(q, now)).toBe(false);
    expect(isDue(q, q.due)).toBe(true);
  });
});
