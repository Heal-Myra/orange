import { describe, expect, it } from 'vitest';
import { mixScript, mixLines } from './mixScript';

describe("Myra's mix script (decision 0061)", () => {
  it('15 minutes runs about 17 minutes with the how-tos (11 Dec 2026), in the approved order', () => {
    const { events, total } = mixScript(15);
    expect(total).toBeGreaterThan(15 * 60);
    expect(total).toBeLessThan(18 * 60);
    const order = events.map(e => e.part).filter((p, i, a) => a.indexOf(p) === i);
    expect(order).toEqual(['arrive', 'bhastrika', 'kapalbhati', 'anulom', 'bhramari', 'om', 'still', 'close']);
  });
  it('rounds: 15 bellows breaths, 30 Kapalbhati strokes, ticks only for those', () => {
    const { events } = mixScript(15);
    expect(events.filter(e => e.part === 'kapalbhati' && e.tick).length).toBe(90);
    expect(events.filter(e => e.part === 'bhastrika' && e.tick).length).toBe(90);
    expect(events.filter(e => e.tick && !['kapalbhati', 'bhastrika'].includes(e.part)).length).toBe(0);
  });
  it('Myra speaks sparingly: never on a ticked breath', () => {
    expect(mixScript(15).events.filter(e => e.tick && e.say).length).toBe(0);
    expect(mixLines(15).length).toBeLessThan(60);
  });
  it('opens with a spoken overview and calls every slow breath', () => {
    const ev = mixScript(15).events;
    expect(ev[1].say).toMatch(/^This session is about .* First, Bhastrika/);
    expect(ev.filter(e => e.count && e.part === 'anulom').every(e => !!e.say)).toBe(true);
  });
  it('shorter sessions are shorter', () => {
    expect(mixScript(10).total).toBeLessThan(13 * 60);
    expect(mixScript(5).total).toBeLessThan(9.5 * 60);
  });
});
