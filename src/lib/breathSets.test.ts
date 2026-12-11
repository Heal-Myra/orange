import { describe, expect, it } from 'vitest';
import { BETWEEN, ROUND, ROUND_REST, setFor, setScript } from './breathSets';

describe('three slow practices per aim (founder, 7 and 11 Dec 2026)', () => {
  it('has three practices for energy, calm and focus, calmer energy at night', () => {
    expect(setFor('energy', 9)).toEqual(['ujjayi', 'bhastrika', 'kapalbhati']);
    expect(setFor('calm', 9)).toEqual(['belly', 'anulom', 'bhramari']);
    expect(setFor('focus', 9)).toEqual(['anulom', 'box', 'ujjayi']);
    expect(setFor('energy', 20)).not.toContain('bhastrika');
  });
  it('times rounds of 1:30, rests of 0:30 and 0:30 between practices: about 18 minutes', () => {
    const { total, events } = setScript('calm', 9);
    const arrive = 10, intro = 10, close = 14;
    expect(total).toBe(arrive + 3 * (intro + 3 * ROUND) + 6 * ROUND_REST + 2 * BETWEEN + close); // 1104 s
    expect(Math.round(total / 60)).toBe(18);
    // Anulom Vilom is 4 in, 8 out.
    const anIn = events.find(e => e.part === 'anulom' && e.show === 'In · left')!;
    const next = events[events.indexOf(anIn) + 1];
    expect(next.at - anIn.at).toBe(4);
    expect(next.circle?.secs).toBe(8);
  });
  it('never runs a round past 1:30', () => {
    const { events } = setScript('energy', 9);
    const starts = events.filter(e => /^Round /.test(e.say ?? ''));
    const rests = events.filter(e => e.part === 'rest' || e.part === 'close');
    starts.forEach((s, i) => expect(rests[i].at - s.at).toBe(ROUND));
  });
});
