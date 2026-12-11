import { describe, expect, it } from 'vitest';
import { readinessOf, readyLine, usualOf } from './readiness';
import { shiftISO } from './dates';
import type { DayLog } from './types';

const day = (date: string, n: { hours?: number; hrv?: number; hr?: number; rr?: number; temp?: number }): DayLog => ({
  date, meals: [], activity: {}, mind: {}, dharma: {}, actions: [], sleep: { hours: n.hours },
  health: { nightTempC: n.temp, sleepDetail: { hrvNight: n.hrv, lowestHr: n.hr, respRate: n.rr } },
} as unknown as DayLog);

const T = '2026-12-11';
function history(nights: number, n = { hours: 7.5, hrv: 50, hr: 55, rr: 14, temp: 36 }) {
  const days: Record<string, DayLog> = {};
  for (let k = 1; k <= nights; k++) { const d = shiftISO(T, -k); days[d] = day(d, n); }
  return days;
}

describe('Readiness', () => {
  it('needs last night and one other part', () => {
    expect(readinessOf({}, T)).toBeNull();
    expect(readinessOf({ [T]: day(T, { hours: 7.5 }) }, T)).toBeNull();
  });

  it('says it is learning until 4 nights of history', () => {
    const days = { ...history(3), [T]: day(T, { hours: 7.5, hrv: 50, hr: 55 }) };
    expect(readinessOf(days, T)).toBeNull(); // only sleep can be scored
    const r = readinessOf({ ...history(4), [T]: day(T, { hours: 7.5, hrv: 50, hr: 55 }) }, T)!;
    expect(r.parts.find(p => p.id === 'hrv')?.text).toBe('Near your usual');
  });

  it('a usual night with enough sleep is full readiness', () => {
    const r = readinessOf({ ...history(10), [T]: day(T, { hours: 7.5, hrv: 50, hr: 55, rr: 14, temp: 36 }) }, T)!;
    expect(r.score).toBe(100);
    expect(readyLine(r)).toBe('Ready for a harder workout today.');
  });

  it('a short night and a raised heart rate pull it down, with reasons', () => {
    const r = readinessOf({ ...history(10), [T]: day(T, { hours: 5.5, hrv: 40, hr: 59 }) }, T)!;
    // sleep (5.5-4)/3 = 0.5; HRV −20% → 0.4; heart +4 → 0.52; weights 35/25/25
    expect(r.score).toBe(Math.round(((35 * 0.5 + 25 * 0.4 + 25 * 0.52) / 85) * 100));
    expect(r.parts.find(p => p.id === 'rhr')).toMatchObject({ text: '{n} above your usual', vars: { n: 4 } });
    expect(r.parts.find(p => p.id === 'hrv')).toMatchObject({ text: '{n}% below your usual', vars: { n: 20 } });
  });

  it('a temperature well off the usual is flagged gently', () => {
    const r = readinessOf({ ...history(10), [T]: day(T, { hours: 7.5, hrv: 50, hr: 55, rr: 14, temp: 36.8 }) }, T)!;
    expect(r.flag).toBe('vitals');
    expect(r.parts.find(p => p.id === 'vitals')).toMatchObject({ text: 'Temperature up {t}°', vars: { t: '0.8' } });
    expect(readyLine(r)).toBe('Your night looked different. Take it easy today.');
  });

  it('the usual is the average of past nights only', () => {
    const days = history(5, { hours: 7, hrv: 40, hr: 60, rr: 15, temp: 36.2 });
    days[T] = day(T, { hours: 7, hrv: 90, hr: 40 });
    expect(usualOf(days, T)).toMatchObject({ hrv: 40, hr: 60 });
  });
});
