// Three practices for one aim, slow and calm (founder, 7 and 11 Dec 2026): "not rush through the exercises … take
// reference from text available publicly". Each practice: three rounds of 1:30 with 0:30 rest between them (5:30);
// 0:30 rest between practices; about 18 minutes with the short arrival and close. Paces follow the Ayush Common Yoga
// Protocol and its guidance (slow, steady, controlled, never forced; Kapalabhati 40–60 a minute, here the calm end) and
// beginner alternate-nostril practice without breath-holding (4 in, 8 out). Fast practices fill each round with about
// 45 seconds of quick breathing, then slow breaths until the round ends. To be checked by a yoga teacher.
import { exhale, hold, inhale, type Add, type MixEvent, type MixPart } from './mixScript';
import { BEGIN, CUE, HOW, overview, speakSecs } from './breathCoach';

export type SetAim = 'energy' | 'calm' | 'focus';
export const SET_AIMS: SetAim[] = ['energy', 'calm', 'focus'];
export const ROUND = 90, ROUND_REST = 30, BETWEEN = 30, ROUNDS = 3;

type P = Exclude<MixPart, 'arrive' | 'om' | 'still' | 'close' | 'rest' | 'joints'>;
/** Daytime sets; in the evening (from 6 pm) Energy turns calmer, like the rest of the app (no energising breaths at night). */
export function setFor(aim: SetAim, hour: number): P[] {
  if (aim === 'energy') return hour >= 18 || hour < 5 ? ['ujjayi', 'anulom', 'belly'] : ['ujjayi', 'bhastrika', 'kapalbhati'];
  if (aim === 'calm') return ['belly', 'anulom', 'bhramari'];
  return ['anulom', 'box', 'ujjayi'];
}

export const PACE: Record<P, string> = {
  belly: 'In 4 · out 6', anulom: 'In 4 · out 8, no hold', bhramari: 'In 4 · hum 9', box: '4 · 4 · 4 · 4',
  ujjayi: 'In 5 · out 7', bhastrika: 'Slow bellows, then easy breaths', kapalbhati: 'About 40 a minute, then easy breaths',
};
const NUM = ['Round one.', 'Round two.', 'Round three.'];
const TITLE: Record<P, string> = {
  belly: 'Belly breathing', anulom: 'Anulom Vilom', bhramari: 'Bhramari · the bee', box: 'Box breathing',
  ujjayi: 'Ujjayi · the ocean breath', bhastrika: 'Bhastrika · gentle bellows', kapalbhati: 'Kapalbhati',
};
/** Seconds each practice takes: how-to, "let's begin", three rounds and the rests between them. */
export const practiceSecs = (p: P) => speakSecs(HOW[p]) + 3 + ROUNDS * ROUND + (ROUNDS - 1) * ROUND_REST;

/** Each practice (founder, 11 Dec 2026): a spoken overview of the whole set first; before each practice how to do it,
 *  then "Let's begin"; then every breath called out (the full belly-chest-collarbones call on the first two breaths of a
 *  round, then the short call), with the count and the part of the body on screen. */
export function setScript(aim: SetAim, hour: number): { events: MixEvent[]; total: number; parts: P[] } {
  const parts = setFor(aim, hour);
  const ev: MixEvent[] = [];
  let t = 0;
  const add: Add = (e, secs = 0) => { ev.push({ at: t, ...e }); t += secs; };
  const call = (b: number, full: string, short: string) => (b < 2 ? full : short);
  const easy = (part: MixPart, until: number, from = 2) => { // slow, easy breaths (in 4, out 6) to the end of the round
    let b = from;
    while (t + 10 <= until) { inhale(add, part, 4, call(b, CUE.inFull, CUE.in)); exhale(add, part, 6, call(b, CUE.outFull, CUE.out)); b++; }
    if (t < until) add({ part, show: 'Breathe easy', circle: { to: 0.7, secs: until - t } }, until - t);
  };

  add({ part: 'arrive', say: 'Sit tall and comfortable. Close your eyes. We will go slowly.', show: 'Sit tall. Close your eyes.', circle: { to: 0.7, secs: 4 } }, 8);
  const sum = overview(parts.map(p => ({ id: p, secs: practiceSecs(p) })), ARRIVE + 40 + parts.reduce((a, p) => a + practiceSecs(p), 0) + (parts.length - 1) * BETWEEN + CLOSE);
  add({ part: 'arrive', say: sum, show: "Today's practice" }, speakSecs(sum));
  parts.forEach((p, i) => {
    add({ part: p, chime: i > 0, say: HOW[p], show: TITLE[p] }, speakSecs(HOW[p]));
    add({ part: p, say: BEGIN, show: BEGIN }, 3);
    for (let r = 0; r < ROUNDS; r++) {
      const end = t + ROUND;
      add({ part: p, say: NUM[r], show: ['Round 1', 'Round 2', 'Round 3'][r] }, 2);
      if (p === 'belly') easy(p, end, 0);
      else if (p === 'anulom') {
        let side: 'left' | 'right' = 'left';
        while (t + 12 <= end) {
          const other: 'left' | 'right' = side === 'left' ? 'right' : 'left';
          inhale(add, p, 4, side === 'left' ? 'In, left.' : 'In, right.', side, `In · ${side}`);
          exhale(add, p, 8, other === 'left' ? 'Out, left.' : 'Out, right.', other, `Out · ${other}`);
          side = other;
        }
        easy(p, end);
      } else if (p === 'bhramari') {
        let b = 0;
        while (t + 13 <= end) { inhale(add, p, 4, call(b, CUE.inFull, CUE.in)); exhale(add, p, 9, CUE.hum, undefined, 'Hmmm', undefined); b++; }
        easy(p, end);
      } else if (p === 'box') {
        let b = 0;
        while (t + 16 <= end) {
          inhale(add, p, 4, call(b, CUE.inFull, CUE.in)); hold(add, p, 4, CUE.hold, true);
          exhale(add, p, 4, call(b, CUE.outFull, CUE.out)); hold(add, p, 4, CUE.hold, false); b++;
        }
        easy(p, end);
      } else if (p === 'ujjayi') {
        let b = 0;
        while (t + 12 <= end) { inhale(add, p, 5, call(b, CUE.inFull, CUE.in)); exhale(add, p, 7, call(b, CUE.outFull, CUE.out)); b++; }
        easy(p, end);
      } else if (p === 'bhastrika') {
        for (let b = 0; b < 20; b++) { add({ part: p, tick: true, show: 'In', n: b + 1, of: 20, circle: { to: 0.95, secs: 1 } }, 1); add({ part: p, tick: true, show: 'Out', n: b + 1, of: 20, circle: { to: 0.6, secs: 1 } }, 1); }
        add({ part: p, chime: true, say: 'Stop. Breathe slowly now.', show: 'Slow breaths' }, 0);
        easy(p, end, 0);
      } else { // kapalbhati, about 40 a minute
        for (let b = 0; b < 30; b++) add({ part: p, tick: true, show: 'Out', n: b + 1, of: 30, circle: { to: 0.6, secs: 1 } }, 1.5);
        add({ part: p, chime: true, say: 'Stop. Breathe slowly now.', show: 'Slow breaths' }, 0);
        easy(p, end, 0);
      }
      const last = r === ROUNDS - 1;
      if (!last || i < parts.length - 1) {
        add({ part: 'rest', chime: true, say: last ? 'Rest. Breathe naturally. Next, a new practice.' : 'Rest. Breathe naturally.', show: 'Rest', circle: { to: 0.7, secs: 3 } }, last ? BETWEEN : ROUND_REST);
      }
    }
  });
  add({ part: 'close', chime: true, say: 'Sit still for a moment. Rub your palms, rest them over your eyes, and slowly open your eyes.', show: 'Palms over the eyes' }, CLOSE);
  return { events: ev, total: t, parts };
}
const ARRIVE = 8, CLOSE = 14;

export const setLines = (aim: SetAim, hour: number) =>
  Array.from(new Set(setScript(aim, hour).events.flatMap(e => [e.say, e.show]).filter((x): x is string => !!x)));
