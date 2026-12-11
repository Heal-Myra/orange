// Three practices for one aim, slow and calm (founder, 7 and 11 Dec 2026): "not rush through the exercises … take
// reference from text available publicly". Each practice: three rounds of 1:30 with 0:30 rest between them (5:30);
// 0:30 rest between practices; about 18 minutes with the short arrival and close. Paces follow the Ayush Common Yoga
// Protocol and its guidance (slow, steady, controlled, never forced; Kapalabhati 40–60 a minute, here the calm end) and
// beginner alternate-nostril practice without breath-holding (4 in, 8 out). Fast practices fill each round with about
// 45 seconds of quick breathing, then slow breaths until the round ends. To be checked by a yoga teacher.
import type { MixEvent, MixPart } from './mixScript';

export type SetAim = 'energy' | 'calm' | 'focus';
export const SET_AIMS: SetAim[] = ['energy', 'calm', 'focus'];
export const ROUND = 90, ROUND_REST = 30, BETWEEN = 30, ROUNDS = 3;

type P = Exclude<MixPart, 'arrive' | 'om' | 'still' | 'close' | 'rest'>;
/** Daytime sets; in the evening (from 6 pm) Energy turns calmer, like the rest of the app (no energising breaths at night). */
export function setFor(aim: SetAim, hour: number): P[] {
  if (aim === 'energy') return hour >= 18 || hour < 5 ? ['ujjayi', 'anulom', 'belly'] : ['ujjayi', 'bhastrika', 'kapalbhati'];
  if (aim === 'calm') return ['belly', 'anulom', 'bhramari'];
  return ['anulom', 'box', 'ujjayi'];
}

const INTRO: Record<P, string> = {
  belly: 'Belly breathing. One hand on the belly. Breathe in for four, let the belly rise. Out for six, slowly.',
  anulom: 'Anulom Vilom. Right hand: thumb by the right nostril, ring finger by the left. In for four, out for eight. No holding, never forced.',
  bhramari: 'Bhramari, the bee. Breathe in for four, then a long, even hum. You may close your ears with the thumbs.',
  box: 'Box breathing. In for four, hold softly for four, out for four, hold softly for four.',
  ujjayi: 'Ujjayi, the ocean breath. A slight narrowing at the throat, a soft sound like the sea. In for five, out for seven.',
  bhastrika: 'Bhastrika, the gentle bellows. Breathe in and out fully through the nose, steadily, with the tick. Stop if dizzy.',
  kapalbhati: 'Kapalbhati. Push the breath out gently from the belly, slowly and evenly; the breath in comes by itself. Not on a full stomach.',
};
export const PACE: Record<P, string> = {
  belly: 'In 4 · out 6', anulom: 'In 4 · out 8, no hold', bhramari: 'In 4 · hum 9', box: '4 · 4 · 4 · 4',
  ujjayi: 'In 5 · out 7', bhastrika: 'Slow bellows, then easy breaths', kapalbhati: 'About 40 a minute, then easy breaths',
};
const NUM = ['Round one.', 'Round two.', 'Round three.'];

export function setScript(aim: SetAim, hour: number): { events: MixEvent[]; total: number; parts: P[] } {
  const parts = setFor(aim, hour);
  const ev: MixEvent[] = [];
  let t = 0;
  const add = (e: Omit<MixEvent, 'at'>, secs = 0) => { ev.push({ at: t, ...e }); t += secs; };
  const easy = (part: MixPart, until: number) => { // slow, easy breaths (in 4, out 6) to the end of the round
    while (t + 10 <= until) { add({ part, show: 'In', circle: { to: 1, secs: 4 } }, 4); add({ part, show: 'Out', circle: { to: 0.55, secs: 6 } }, 6); }
    if (t < until) add({ part, show: 'Breathe easy', circle: { to: 0.7, secs: until - t } }, until - t);
  };

  add({ part: 'arrive', say: 'Sit tall and comfortable. Close your eyes. We will go slowly.', show: 'Sit tall. Close your eyes.', circle: { to: 0.7, secs: 4 } }, 10);
  parts.forEach((p, i) => {
    add({ part: p, chime: i > 0, say: INTRO[p], show: p === 'anulom' ? 'Anulom Vilom' : p === 'bhramari' ? 'Bhramari · the bee' : p === 'ujjayi' ? 'Ujjayi · the ocean breath' : p === 'bhastrika' ? 'Bhastrika · gentle bellows' : p === 'kapalbhati' ? 'Kapalbhati' : p === 'box' ? 'Box breathing' : 'Belly breathing' }, 10);
    for (let r = 0; r < ROUNDS; r++) {
      const end = t + ROUND;
      add({ part: p, say: NUM[r], show: ['Round 1', 'Round 2', 'Round 3'][r] }, 2);
      if (p === 'belly') easy(p, end);
      else if (p === 'anulom') {
        let side: 'left' | 'right' = 'left';
        while (t + 12 <= end) {
          const other: 'left' | 'right' = side === 'left' ? 'right' : 'left';
          add({ part: p, side, show: `In · ${side}`, circle: { to: 1, secs: 4 } }, 4);
          add({ part: p, side: other, show: `Out · ${other}`, circle: { to: 0.55, secs: 8 } }, 8);
          side = other;
        }
        easy(p, end);
      } else if (p === 'bhramari') {
        while (t + 13 <= end) { add({ part: p, show: 'In', circle: { to: 1, secs: 4 } }, 4); add({ part: p, show: 'Hmmm', circle: { to: 0.55, secs: 9 } }, 9); }
        easy(p, end);
      } else if (p === 'box') {
        while (t + 16 <= end) {
          add({ part: p, show: 'In', circle: { to: 1, secs: 4 } }, 4); add({ part: p, show: 'Hold', circle: { to: 1, secs: 4 } }, 4);
          add({ part: p, show: 'Out', circle: { to: 0.55, secs: 4 } }, 4); add({ part: p, show: 'Hold', circle: { to: 0.55, secs: 4 } }, 4);
        }
        easy(p, end);
      } else if (p === 'ujjayi') {
        while (t + 12 <= end) { add({ part: p, show: 'In', circle: { to: 1, secs: 5 } }, 5); add({ part: p, show: 'Out', circle: { to: 0.55, secs: 7 } }, 7); }
        easy(p, end);
      } else if (p === 'bhastrika') {
        for (let b = 0; b < 20; b++) { add({ part: p, tick: true, show: 'In', circle: { to: 0.95, secs: 1 } }, 1); add({ part: p, tick: true, show: 'Out', circle: { to: 0.6, secs: 1 } }, 1); }
        add({ part: p, chime: true, say: 'Stop. Breathe slowly now.', show: 'Slow breaths' }, 0);
        easy(p, end);
      } else { // kapalbhati, about 40 a minute
        for (let b = 0; b < 30; b++) add({ part: p, tick: true, show: 'Out', circle: { to: 0.6, secs: 1 } }, 1.5);
        add({ part: p, chime: true, say: 'Stop. Breathe slowly now.', show: 'Slow breaths' }, 0);
        easy(p, end);
      }
      const last = r === ROUNDS - 1;
      if (!last || i < parts.length - 1) {
        add({ part: 'rest', chime: true, say: last ? 'Rest. Breathe naturally. Next, a new practice.' : 'Rest. Breathe naturally.', show: 'Rest', circle: { to: 0.7, secs: 3 } }, last ? BETWEEN : ROUND_REST);
      }
    }
  });
  add({ part: 'close', chime: true, say: 'Sit still for a moment. Rub your palms, rest them over your eyes, and slowly open your eyes.', show: 'Palms over the eyes' }, 14);
  return { events: ev, total: t, parts };
}

export const setLines = (aim: SetAim, hour: number) =>
  Array.from(new Set(setScript(aim, hour).events.flatMap(e => [e.say, e.show]).filter((x): x is string => !!x)));
