import { describe, expect, it } from 'vitest';
import { BETWEEN, ROUND, ROUND_REST, practiceSecs, setFor, setScript } from './breathSets';
import { CUE, speakSecs } from './breathCoach';

describe('three slow practices per aim (founder, 7 and 11 Dec 2026)', () => {
  it('has three practices for energy, calm and focus, calmer energy at night', () => {
    expect(setFor('energy', 9)).toEqual(['ujjayi', 'bhastrika', 'kapalbhati']);
    expect(setFor('calm', 9)).toEqual(['belly', 'anulom', 'bhramari']);
    expect(setFor('focus', 9)).toEqual(['anulom', 'box', 'ujjayi']);
    expect(setFor('energy', 20)).not.toContain('bhastrika');
  });
  it('times rounds of 1:30, rests of 0:30 and 0:30 between practices, plus the spoken overview and how-tos', () => {
    const { total, events, parts } = setScript('calm', 9);
    const overview = events.find(e => e.show === "Today's practice")!;
    expect(overview.say).toMatch(/^This session is about \w+ minutes, with three practices\. First, Belly breathing/);
    expect(total).toBe(8 + speakSecs(overview.say!) + parts.reduce((a, p) => a + practiceSecs(p), 0) + 2 * BETWEEN + 14);
    expect(practiceSecs('belly')).toBe(speakSecs(events.find(e => e.part === 'belly')!.say!) + 3 + 3 * ROUND + 2 * ROUND_REST);
    // Anulom Vilom is 4 in, 8 out, and every side is called.
    const anIn = events.find(e => e.part === 'anulom' && e.show === 'In · left')!;
    const next = events[events.indexOf(anIn) + 1];
    expect(next.at - anIn.at).toBe(4);
    expect(next.circle?.secs).toBe(8);
    expect(anIn.say).toBe('In, left.');
  });
  it('shows how first, then "Let\'s begin", then calls every slow breath with a count', () => {
    const { events } = setScript('focus', 9);
    const box = events.filter(e => e.part === 'box');
    expect(box[0].say).toMatch(/^Sit tall and breathe through the nose/);
    expect(box[1].say).toBe("Let's begin.");
    const breaths = box.filter(e => e.count);
    expect(breaths.every(e => !!e.say)).toBe(true);
    expect(breaths[0].say).toBe(CUE.inFull);
    expect(breaths[0].layers).toBe('in');
    expect(breaths[1].say).toBe(CUE.hold);
    expect(breaths.slice(-4).map(e => e.say)).toContain(CUE.in);
  });
  it('never runs a round past 1:30', () => {
    const { events } = setScript('energy', 9);
    const starts = events.filter(e => /^Round /.test(e.say ?? ''));
    const rests = events.filter(e => e.part === 'rest' || e.part === 'close');
    starts.forEach((s, i) => expect(rests[i].at - s.at).toBe(ROUND));
  });
});
