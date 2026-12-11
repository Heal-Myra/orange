// Readiness (founder, 11 Dec 2026; decision 0071): "is my body recovered enough for today?", from last night as the Apple
// Watch (or a ring) wrote it into Apple Health, compared with the person's OWN usual. Our own, open formula: Oura's is
// secret, so each part says what it saw. Not part of the Body score or My day (it answers a different question); it
// may join the "health now" score when the wholesome scoring is designed.
//
//   Sleep          35  hours slept, as the Sleep card scores total sleep (7–9 h full)
//   HRV            25  last night's HRV against the usual (at or above: full; each 1% below: −3)
//   Resting heart  25  lowest heart rate of the night (else resting) against the usual (at or below: full; each beat above: −12)
//   Breathing and  15  breathing rate (each breath a minute above the usual: −25) and night temperature
//   temperature        (beyond ±0.3 °C of the usual: −10 per 0.1 °C)
//
// "Usual" = the average of the 28 nights before, once there are at least 4 of them; until then that part says
// "Learning your usual" and is left out. A readiness needs last night's sleep and at least one other part.

import type { DayLog } from './types';
import { shiftISO } from './dates';

export const BASE_NIGHTS = 28;
export const MIN_NIGHTS = 4;
export const WEIGHTS = { sleep: 35, hrv: 25, rhr: 25, vitals: 15 } as const;

export type PartId = keyof typeof WEIGHTS;
export interface ReadyPart { id: PartId; label: string; value: number | null; text: string; vars?: Record<string, string | number> } // value 0–1, null = learning
export interface Readiness { score: number; parts: ReadyPart[]; flag?: 'vitals' }

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

type Night = { hours?: number; hrv?: number; hr?: number; rr?: number; temp?: number };
export function nightOf(d: DayLog | undefined): Night {
  if (!d) return {};
  const h = d.health, x = h?.sleepDetail;
  return {
    hours: d.sleep.hours,
    hrv: x?.hrvNight ?? h?.hrv,
    hr: x?.lowestHr ?? h?.restingHr,
    rr: x?.respRate,
    temp: h?.nightTempC,
  };
}

/** The person's usual for each measure: the average of the nights before `date` (at least MIN_NIGHTS of them). */
export function usualOf(days: Record<string, DayLog>, date: string): Partial<Record<'hrv' | 'hr' | 'rr' | 'temp', number>> {
  const past = Array.from({ length: BASE_NIGHTS }, (_, k) => nightOf(days[shiftISO(date, -(k + 1))]));
  const out: Partial<Record<'hrv' | 'hr' | 'rr' | 'temp', number>> = {};
  for (const k of ['hrv', 'hr', 'rr', 'temp'] as const) {
    const xs = past.map(n => n[k]).filter((v): v is number => v != null && Number.isFinite(v));
    if (xs.length >= MIN_NIGHTS) out[k] = avg(xs);
  }
  return out;
}

const hm = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} m`; };

/** This morning's readiness, or null when last night's sleep or every other part is missing. */
export function readinessOf(days: Record<string, DayLog>, date: string): Readiness | null {
  const n = nightOf(days[date]);
  if (n.hours == null || n.hours <= 0) return null;
  const u = usualOf(days, date);
  const parts: ReadyPart[] = [];

  const h = n.hours;
  parts.push({ id: 'sleep', label: "Last night's sleep", value: h >= 7 && h <= 9 ? 1 : h < 7 ? c01((h - 4) / 3) : c01(1 - (h - 9) / 3), text: hm(h) });

  if (n.hrv != null) {
    if (u.hrv == null) parts.push({ id: 'hrv', label: 'HRV', value: null, text: 'Learning your usual' });
    else {
      const pct = Math.round((n.hrv / u.hrv - 1) * 100);
      parts.push({ id: 'hrv', label: 'HRV', value: pct >= 0 ? 1 : c01(1 + (pct * 3) / 100),
        text: Math.abs(pct) < 5 ? 'Near your usual' : pct > 0 ? '{n}% above your usual' : '{n}% below your usual', vars: { n: Math.abs(pct) } });
    }
  }

  if (n.hr != null) {
    if (u.hr == null) parts.push({ id: 'rhr', label: 'Resting heart rate', value: null, text: 'Learning your usual' });
    else {
      const d = Math.round(n.hr - u.hr);
      parts.push({ id: 'rhr', label: 'Resting heart rate', value: d <= 0 ? 1 : c01(1 - (d * 12) / 100),
        text: d === 0 ? 'Near your usual' : d > 0 ? '{n} above your usual' : '{n} below your usual', vars: { n: Math.abs(d) } });
    }
  }

  let flag: Readiness['flag'];
  if (n.rr != null || n.temp != null) {
    const rrUp = n.rr != null && u.rr != null ? n.rr - u.rr : null;
    const tOff = n.temp != null && u.temp != null ? n.temp - u.temp : null;
    if (rrUp == null && tOff == null) parts.push({ id: 'vitals', label: 'Breathing and temperature', value: null, text: 'Learning your usual' });
    else {
      const vr = rrUp == null ? 1 : c01(1 - (Math.max(0, rrUp) * 25) / 100);
      const vt = tOff == null ? 1 : c01(1 - (Math.max(0, Math.abs(tOff) - 0.3) * 100) / 100);
      const v = Math.min(vr, vt);
      const text = vt < 1 ? (tOff! > 0 ? 'Temperature up {t}°' : 'Temperature down {t}°') : vr < 1 ? 'Breathing a little faster' : 'Normal';
      if (v < 0.7) flag = 'vitals';
      parts.push({ id: 'vitals', label: 'Breathing and temperature', value: v, text, vars: { t: tOff != null ? Math.abs(Math.round(tOff * 10) / 10).toFixed(1) : '' } });
    }
  }

  const scored = parts.filter(p => p.value != null);
  if (scored.length < 2) return null; // sleep alone is the Sleep card's job
  const w = scored.reduce((a, p) => a + WEIGHTS[p.id], 0);
  const score = Math.round((scored.reduce((a, p) => a + WEIGHTS[p.id] * (p.value as number), 0) / w) * 100);
  return { score, parts, flag };
}

/** Myra's one line under the card: what kind of day the body is ready for (at most 10 words, no medical claims). */
export function readyLine(r: Readiness): string {
  if (r.flag === 'vitals') return 'Your night looked different. Take it easy today.';
  if (r.score >= 85) return 'Ready for a harder workout today.';
  if (r.score >= 70) return 'Ready for a brisk walk, not a hard workout.';
  if (r.score >= 55) return 'Go gently today; an easy walk is enough.';
  return 'Rest today, and sleep early tonight.';
}
