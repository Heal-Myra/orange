// Myra's mix, rebuilt (founder, 18 Nov 2026: "not at all up to mark"; script approved the same day, decision 0061).
// Written from the Hatha Yoga Pradipika, chapter 2 (tr. Pancham Sinh, 1914, public domain) and the Ministry of Ayush
// Common Yoga Protocol. One exact timeline: Myra speaks only at the start and end of each round, a soft tick keeps the
// pace of the quick breaths, a gentle chime marks each nostril switch, the breath circle follows every breath, and a
// tanpura plays underneath. Daytime only; at night, when unwell, or with a care plan the calmer plan in pranayama.ts runs.

export type MixPart = 'arrive' | 'bhastrika' | 'kapalbhati' | 'anulom' | 'bhramari' | 'om' | 'still' | 'close' | 'belly' | 'box' | 'ujjayi' | 'rest' | 'joints';
export interface MixEvent {
  at: number;                       // seconds from the start
  part: MixPart;
  say?: string;                     // Myra's words (English; translated in the app)
  show?: string;                    // the big words on screen
  tick?: boolean;                   // a soft tick (quick breaths)
  chime?: boolean;                  // a gentle bell
  circle?: { to: number; secs: number }; // the breath circle: 0.5 empty … 1 full
  side?: 'left' | 'right';          // the nostril in use (Anulom Vilom)
  count?: number;                   // a slow phase of this many seconds: the screen counts 1, 2, 3… beside the word
  layers?: 'in' | 'out';            // show belly → chest → collarbones (in) or the reverse (out) through the phase
  n?: number; of?: number;          // quick breaths: breath n of `of` on screen
  title?: string;                   // the heading above the timer (the loosen-up shows each movement's name)
}

/** Adds an event at the current time and moves the clock on by `secs`. */
export type Add = (e: Omit<MixEvent, 'at'>, secs?: number) => void;
/** One slow breath in (belly, chest, collarbones), with the circle filling and a count on screen. */
export const inhale = (add: Add, part: MixPart, secs: number, say?: string, side?: 'left' | 'right', show = 'Breathe in') =>
  add({ part, say, show, side, circle: { to: 1, secs }, count: secs, layers: 'in' }, secs);
/** One slow breath out (collarbones, chest, belly). */
export const exhale = (add: Add, part: MixPart, secs: number, say?: string, side?: 'left' | 'right', show = 'Breathe out', layers: 'out' | undefined = 'out') =>
  add({ part, say, show, side, circle: { to: 0.55, secs }, count: secs, layers }, secs);
/** A soft hold, full or empty. */
export const hold = (add: Add, part: MixPart, secs: number, say?: string, full = true) =>
  add({ part, say, show: 'Hold', circle: { to: full ? 1 : 0.55, secs }, count: secs }, secs);

import { BEGIN, CUE, HOW, overview, speakSecs } from './breathCoach';

/** Sources for each part, shown in "About this session". */
export const MIX_SOURCES: Record<MixPart, string> = {
  arrive: 'Hatha Yoga Pradipika 2.1: a steady posture first',
  bhastrika: 'Hatha Yoga Pradipika 2.59–65 (without breath-holding, for safety)',
  kapalbhati: 'Ayush Common Yoga Protocol; Hatha Yoga Pradipika 2.35',
  anulom: 'Hatha Yoga Pradipika 2.7–10; Ayush Common Yoga Protocol',
  bhramari: 'Hatha Yoga Pradipika 2.68; Ayush Common Yoga Protocol',
  om: 'Mandukya Upanishad: A-U-M',
  still: 'Ayush Common Yoga Protocol: Dhyana',
  close: '',
  belly: 'Ayush Common Yoga Protocol: slow, steady, controlled breathing',
  box: 'Sama vritti (equal breath), held gently',
  joints: 'Ayush Common Yoga Protocol: loosening practices (Chalan kriya); the sukshma vyayama tradition',
  ujjayi: 'Hatha Yoga Pradipika 2.51–53; Ayush guidance: slow, never forced',
  rest: '',
};

/** Rounds by session length (15 minutes is the approved script; 10 and 5 are shorter versions of it). */
function sizes(minutes: number) {
  if (minutes >= 15) return { arrive: 3, bhastrika: 3, kapal: 3, anulom: 6, bhramari: 8, oms: 3, still: 60 }; // fewer, slower Anulom rounds (7 Dec 2026)
  if (minutes >= 10) return { arrive: 2, bhastrika: 2, kapal: 2, anulom: 4, bhramari: 5, oms: 2, still: 40 };
  return { arrive: 2, bhastrika: 1, kapal: 1, anulom: 2, bhramari: 3, oms: 1, still: 20 }; // the how-tos (11 Dec 2026) make this about 8 minutes
}

export function mixScript(minutes: number): { events: MixEvent[]; total: number } {
  const n = sizes(minutes);
  const ev: MixEvent[] = [];
  let t = 0;
  const add: Add = (e, after = 0) => { ev.push({ at: t, ...e }); t += after; };
  const call = (b: number, full: string, short: string) => (b < 2 ? full : short);
  // Rough minutes of each part, for the spoken overview (founder, 11 Dec 2026).
  const est = {
    bhastrika: speakSecs(HOW.bhastrika) + 3 + n.bhastrika * 55,
    kapalbhati: speakSecs(HOW.kapalbhati) + 3 + n.kapal * 66,
    anulom: speakSecs(HOW.anulom) + 3 + n.anulom * 24,
    bhramari: speakSecs(HOW.bhramari) + 3 + n.bhramari * 13,
    udgeeth: speakSecs(HOW.udgeeth) + n.oms * 16,
  };

  // Arrive (HYP 2.1).
  add({ part: 'arrive', say: 'Sit tall, cross-legged or on a chair. Spine and head straight. Let the index finger and thumb touch. Close your eyes.', show: 'Sit tall. Close your eyes.' }, 12);
  const items = [{ id: 'bhastrika' as const, secs: est.bhastrika }, { id: 'kapalbhati' as const, secs: est.kapalbhati }, { id: 'anulom' as const, secs: est.anulom }, { id: 'bhramari' as const, secs: est.bhramari }, { id: 'udgeeth' as const, secs: est.udgeeth }, { id: 'still' as const, secs: n.still }];
  const sum = overview(items, 12 + 45 + items.reduce((a, x) => a + x.secs, 0) + 30 + 14);
  add({ part: 'arrive', say: sum, show: "Today's practice" }, speakSecs(sum));
  add({ part: 'arrive', say: 'Three slow breaths.', show: 'Three slow breaths' }, 2);
  for (let i = 0; i < n.arrive; i++) { inhale(add, 'arrive', 4, call(i, CUE.inFull, CUE.in)); exhale(add, 'arrive', 6, call(i, CUE.outFull, CUE.out)); }

  // Bhastrika: full, even breaths, one second in and one out, rounds of 15; deep breath and rest after each round.
  add({ part: 'bhastrika', say: HOW.bhastrika, show: 'Bhastrika · the bellows' }, speakSecs(HOW.bhastrika));
  add({ part: 'bhastrika', say: BEGIN, show: BEGIN }, 3);
  for (let r = 0; r < n.bhastrika; r++) {
    add({ part: 'bhastrika', say: r === 0 ? 'Round one. Begin.' : r === 1 ? 'Round two. Begin.' : 'Round three. Begin.', show: ['Round 1', 'Round 2', 'Round 3'][r] }, 3);
    for (let b = 0; b < 15; b++) { add({ part: 'bhastrika', tick: true, show: 'In', n: b + 1, of: 15, circle: { to: 0.95, secs: 1 } }, 1); add({ part: 'bhastrika', tick: true, show: 'Out', n: b + 1, of: 15, circle: { to: 0.6, secs: 1 } }, 1); }
    add({ part: 'bhastrika', chime: true, say: 'Stop. Breathe in deeply: belly, chest, collarbones.', show: 'Deep breath in', circle: { to: 1, secs: 4 }, count: 4, layers: 'in' }, 4);
    exhale(add, 'bhastrika', 6, 'Slowly out: collarbones, chest, belly.', undefined, 'Slowly out');
    add({ part: 'bhastrika', say: 'Rest.', show: 'Rest', circle: { to: 0.7, secs: 2 } }, 10);
  }

  // Kapalbhati: quick pushes out from the belly, about 40 a minute, rounds of 30 (Ayush CYP).
  add({ part: 'kapalbhati', say: HOW.kapalbhati, show: 'Kapalbhati' }, speakSecs(HOW.kapalbhati));
  add({ part: 'kapalbhati', say: BEGIN, show: BEGIN }, 3);
  for (let r = 0; r < n.kapal; r++) {
    add({ part: 'kapalbhati', say: r === 0 ? 'Round one. Begin.' : r === 1 ? 'Round two. Begin.' : 'Round three. Begin.', show: ['Round 1', 'Round 2', 'Round 3'][r] }, 3);
    for (let b = 0; b < 30; b++) add({ part: 'kapalbhati', tick: true, show: 'Out', n: b + 1, of: 30, circle: { to: 0.6, secs: 1 } }, 1.5); // the calm end of Ayush's 40–60 (founder, 7 Dec 2026)
    add({ part: 'kapalbhati', chime: true, say: 'Stop. Breathe in deeply: belly, chest, collarbones.', show: 'Deep breath in', circle: { to: 1, secs: 4 }, count: 4, layers: 'in' }, 4);
    exhale(add, 'kapalbhati', 6, 'Slowly out: collarbones, chest, belly.', undefined, 'Slowly out');
    add({ part: 'kapalbhati', say: 'Rest.', show: 'Rest', circle: { to: 0.7, secs: 2 } }, 8);
  }

  // Anulom Vilom: nasagra mudra; in left 4, out right 8, in right 4, out left 8. Every side called.
  add({ part: 'anulom', say: HOW.anulom, show: 'Anulom Vilom' }, speakSecs(HOW.anulom));
  add({ part: 'anulom', say: BEGIN, show: BEGIN }, 3);
  for (let r = 0; r < n.anulom; r++) {
    inhale(add, 'anulom', 4, 'In, left.', 'left', 'In · left');
    exhale(add, 'anulom', 8, 'Out, right.', 'right', 'Out · right'); // 4 in, 8 out (founder, 7 Dec 2026: calmer)
    inhale(add, 'anulom', 4, 'In, right.', 'right', 'In · right');
    exhale(add, 'anulom', 8, 'Out, left.', 'left', 'Out · left');
  }

  // Bhramari: in 4, a long even hum 9. Every breath called.
  add({ part: 'bhramari', chime: true, say: 'Rest the hand. ' + HOW.bhramari, show: 'Bhramari · the bee' }, speakSecs('Rest the hand. ' + HOW.bhramari));
  add({ part: 'bhramari', say: BEGIN, show: BEGIN }, 3);
  for (let r = 0; r < n.bhramari; r++) {
    inhale(add, 'bhramari', 4, call(r, CUE.inFull, CUE.in));
    exhale(add, 'bhramari', 9, CUE.hum, undefined, 'Hmmm', undefined);
  }

  // Om: long A-U-M.
  add({ part: 'om', say: HOW.udgeeth, show: 'Om' }, speakSecs(HOW.udgeeth));
  for (let r = 0; r < n.oms; r++) {
    inhale(add, 'om', 4, call(r, CUE.inFull, CUE.in));
    add({ part: 'om', say: CUE.om, show: 'Aaa · ooo · mmm', circle: { to: 0.55, secs: 12 }, count: 12 }, 12);
  }

  // Stillness (CYP Dhyana), then close.
  add({ part: 'still', chime: true, say: 'Sit still. A gentle focus between the eyebrows. Watch the breath. Let the thoughts settle.', show: 'Stillness', circle: { to: 0.72, secs: 4 } }, n.still);
  add({ part: 'close', chime: true, say: 'Rub your palms together. Place them over your eyes. And slowly, open your eyes.', show: 'Palms over the eyes' }, 14);
  return { events: ev, total: t };
}

/** Every line Myra speaks or shows, for the voice to be made ready before the session starts. */
export const mixLines = (minutes: number) => Array.from(new Set(mixScript(minutes).events.flatMap(e => [e.say, e.show]).filter((x): x is string => !!x)));
export const MIX_PARTS: MixPart[] = ['arrive', 'bhastrika', 'kapalbhati', 'anulom', 'bhramari', 'om', 'still', 'close'];
export const MIX_NAMES: Record<MixPart, string> = { arrive: 'Arrive', bhastrika: 'Bhastrika', kapalbhati: 'Kapalbhati', anulom: 'Anulom Vilom', bhramari: 'Bhramari', om: 'Om', still: 'Stillness', close: 'Close', belly: 'Belly breathing', box: 'Box breathing', ujjayi: 'Ujjayi', rest: 'Rest', joints: 'Joint loosening' };
