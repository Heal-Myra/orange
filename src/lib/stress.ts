// Physical and mental stress (founder, 11 Dec 2026; decision 0072): an estimate from the Apple Watch's heart rate and
// steps in 15-minute slots (day.health.hr15 / steps15), against the person's own resting heart rate.
//
// Each waking slot (6 am–10 pm) is one of:
//   effort    moving (≥ MOVE_STEPS steps) with the heart well up (≥ rest + 25)   → physical stress, on Body (good stress)
//   cooldown  still, but within 30 min after effort: the heart is still settling → counted with physical, never mental
//   stressed  still, heart up (≥ rest + 20), not a cool-down                     → mental stress (estimate), on Mind
//   restful   still, heart near rest (≤ rest + 8)
//   moving    moving without much heart rise; neutral slots and slots with no reading are left out
// Research (aHR, "additional heart rate") separates physical from mental stress only modestly, so the mental card is
// labelled an estimate and asks the person to confirm; the answers are kept to learn their pattern later.

import type { DayLog } from './types';
import { usualOf } from './readiness';

export const SLOT_MIN = 15;
export const FROM = 24, TO = 88; // 6 am to 10 pm, in 15-minute slots
export const MOVE_STEPS = 150;   // ≈ 10 steps a minute
export const EFFORT_UP = 25, STRESS_UP = 20, REST_UP = 8;

export type SlotKind = 'effort' | 'cooldown' | 'stressed' | 'restful' | 'moving' | 'neutral' | 'none';
export interface StressDay { rest: number; kinds: SlotKind[]; hr: (number | null)[]; effortMin: number; stressedMin: number; restfulMin: number; peak?: number }

/** The heart rate to compare with: today's resting rate, else the usual lowest night rate, else the day's lowest reading. */
function restOf(days: Record<string, DayLog>, date: string, hr: (number | null)[]): number | null {
  const d = days[date];
  const r = d?.health?.restingHr ?? usualOf(days, date).hr;
  if (r) return r;
  const xs = hr.filter((v): v is number => v != null);
  return xs.length >= 16 ? Math.min(...xs) : null;
}

export function stressDay(days: Record<string, DayLog>, date: string): StressDay | null {
  const h = days[date]?.health;
  const hr = h?.hr15, steps = h?.steps15 ?? [];
  if (!hr) return null;
  const waking = hr.slice(FROM, TO);
  if (waking.filter(v => v != null).length < 8) return null; // under two hours of readings: too little to say
  const rest = restOf(days, date, hr);
  if (!rest) return null;
  const kinds: SlotKind[] = [];
  let lastEffort = -99;
  for (let i = FROM; i < TO; i++) {
    const v = hr[i], moving = (steps[i] ?? 0) >= MOVE_STEPS;
    let k: SlotKind;
    if (v == null) k = 'none';
    else if (moving && v >= rest + EFFORT_UP) { k = 'effort'; lastEffort = i; }
    else if (moving) k = 'moving';
    else if (i - lastEffort <= 2 && v >= rest + REST_UP) k = 'cooldown';
    else if (v >= rest + STRESS_UP) k = 'stressed';
    else if (v <= rest + REST_UP) k = 'restful';
    else k = 'neutral';
    kinds.push(k);
  }
  const count = (k: SlotKind) => kinds.filter(x => x === k).length * SLOT_MIN;
  // The most stressed stretch: the stressed slot with the highest heart rate (for the check-in and Myra's line).
  let peak: number | undefined, best = -1;
  kinds.forEach((k, j) => { const v = hr[FROM + j]; if (k === 'stressed' && v != null && v > best) { best = v; peak = FROM + j; } });
  return { rest, kinds, hr: hr.slice(FROM, TO), effortMin: count('effort'), stressedMin: count('stressed'), restfulMin: count('restful'), peak };
}

/** How much effort suits this morning's readiness (minutes of real effort). */
export function effortAim(readiness: number | null | undefined): number {
  if (readiness == null) return 30;
  return readiness >= 85 ? 60 : readiness >= 70 ? 45 : readiness >= 55 ? 30 : 15;
}

export type EffortFit = 'none' | 'room' | 'matched' | 'over';
export function effortFit(min: number, aim: number): EffortFit {
  if (min === 0) return 'none';
  if (min > aim * 1.5) return 'over';
  return min >= aim * 0.6 ? 'matched' : 'room';
}

export const FIT_WORD: Record<EffortFit, { text: string; band: string }> = {
  none: { text: 'No effort yet', band: 'Finding your footing' },
  room: { text: 'Room for more', band: 'Balanced' },
  matched: { text: 'Well matched', band: 'Flourishing' },
  over: { text: 'More than you were ready for', band: 'Needs care' },
};

export function effortLine(fit: EffortFit): string {
  return fit === 'none' ? 'No real effort yet. A brisk walk would help.'
    : fit === 'room' ? 'Good effort. Your body can take a little more.'
    : fit === 'matched' ? 'Well matched to how ready you were.'
    : 'Big effort today. Sleep early to recover.';
}

/** The mental-stress result word from the stressed minutes of the day so far. */
export function calmBand(stressedMin: number): string {
  return stressedMin < 30 ? 'Flourishing' : stressedMin < 90 ? 'Balanced' : stressedMin < 180 ? 'Finding your footing' : 'Needs care';
}

export function partOfDay(slot: number): 'morning' | 'afternoon' | 'evening' {
  return slot < 48 ? 'morning' : slot < 68 ? 'afternoon' : 'evening';
}

export function calmLine(s: StressDay): string {
  if (s.stressedMin < 30 || s.peak == null) return 'Calm day so far. Keep it that way.';
  const p = partOfDay(s.peak);
  return p === 'morning' ? 'Busy morning. Two minutes of slow breathing.' : p === 'afternoon' ? 'Busy afternoon. Two minutes of slow breathing.' : 'Busy evening. Two minutes of slow breathing.';
}

/** "3:15 pm" for a 15-minute slot. */
export function slotTime(slot: number): string {
  const h = Math.floor(slot / 4), m = (slot % 4) * 15;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

export const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} m` : `${min} m`);
