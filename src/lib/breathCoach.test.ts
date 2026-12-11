import { describe, expect, it } from 'vitest';
import { HOW, overview, speakSecs } from './breathCoach';

describe('breath coaching (founder, 11 Dec 2026)', () => {
  it('every how-to teaches belly, chest, collarbones in and the reverse out (except the quick breaths)', () => {
    for (const [id, how] of Object.entries(HOW)) {
      if (id === 'bhastrika' || id === 'kapalbhati') continue;
      expect(how).toMatch(/belly/);
      expect(how).toMatch(/collarbones/);
      expect(how).toMatch(/I will call every/);
    }
  });
  it('the overview names each practice with its minutes and why', () => {
    const s = overview([{ id: 'belly', secs: 330 }, { id: 'anulom', secs: 300 }, { id: 'still', secs: 60 }], 760);
    expect(s).toBe('This session is about thirteen minutes, with two practices. First, Belly breathing, about six minutes, to slow down and settle. Last, Anulom Vilom, about five minutes, to balance and calm the mind. We end with a little stillness. Before each one I will show you how. Then I will call every breath.');
  });
  it('gives the voice time to finish', () => {
    expect(speakSecs('Breathe in.')).toBe(3);
    expect(speakSecs(HOW.belly)).toBeGreaterThan(40);
  });
});
