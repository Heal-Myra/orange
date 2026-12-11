import { describe, expect, it } from 'vitest';
import { calmBand, calmLine, effortAim, effortFit, slotTime, stressDay } from './stress';
import type { DayLog } from './types';

const T = '2026-12-11';
function dayWith(fill: (i: number) => [number | null, number]): Record<string, DayLog> {
  const hr: (number | null)[] = [], steps: number[] = [];
  for (let i = 0; i < 96; i++) { const [h, s] = fill(i); hr.push(h); steps.push(s); }
  return { [T]: { date: T, meals: [], activity: {}, mind: {}, dharma: {}, actions: [], sleep: {}, health: { restingHr: 55, hr15: hr, steps15: steps } } as unknown as DayLog };
}

describe('Stress', () => {
  it('needs enough readings', () => {
    expect(stressDay(dayWith(() => [null, 0]), T)).toBeNull();
  });

  it('a run is physical effort, and its cool-down is never counted as mental stress', () => {
    // 7:00–7:30 run (slots 28, 29), then sitting with the heart still settling (30, 31), then calm
    const d = dayWith(i => (i === 28 || i === 29 ? [140, 600] : i === 30 ? [95, 20] : i === 31 ? [80, 0] : [60, 0]));
    const s = stressDay(d, T)!;
    expect(s.effortMin).toBe(30);
    expect(s.stressedMin).toBe(0);
    expect(s.kinds[30 - 24]).toBe('cooldown');
    expect(s.kinds[31 - 24]).toBe('cooldown');
  });

  it('a raised heart while sitting still is mental stress (estimate), with its time', () => {
    // 3:00–4:00 pm sitting with the heart at 85 (rest 55)
    const d = dayWith(i => (i >= 60 && i < 64 ? [i === 61 ? 90 : 85, 10] : [60, 0]));
    const s = stressDay(d, T)!;
    expect(s.stressedMin).toBe(60);
    expect(s.peak).toBe(61);
    expect(slotTime(61)).toBe('3:15 pm');
    expect(calmLine(s)).toBe('Busy afternoon. Two minutes of slow breathing.');
    expect(calmBand(s.stressedMin)).toBe('Balanced');
  });

  it('effort is judged against the morning readiness', () => {
    expect(effortAim(90)).toBe(60);
    expect(effortAim(50)).toBe(15);
    expect(effortFit(0, 45)).toBe('none');
    expect(effortFit(15, 45)).toBe('room');
    expect(effortFit(45, 45)).toBe('matched');
    expect(effortFit(30, 15)).toBe('over');
  });
});
