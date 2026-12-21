// Morning loosen-up (founder, 22 Dec 2026: "10 min guided exercise to loosen up at the start of the day"): gentle joint
// movements from the neck down to the toes, after the Ayush Common Yoga Protocol's loosening practices (Chalan kriya) and
// the sukshma vyayama tradition. Played by MixSession like the breathing sessions: an overview first, a short how-to
// before each movement, then every repetition called and counted on screen. Standing, or seated on a chair; never into
// pain. Full neck circles are left out on purpose (gentler on the neck). Our own wording; not medical advice.

import type { Add, MixEvent } from './mixScript';
import { speakSecs } from './breathCoach';

interface Move { title: string; how: string; reps: number; secs: number; cues: string[]; voice?: boolean }

/** Each movement: how-to, then `reps` repetitions of the cues, each cue lasting `secs`. */
export const MOVES: Move[] = [
  { title: 'Neck · forward and back', how: 'Stand tall, shoulders soft. Breathing out, chin down. Breathing in, look gently up.', reps: 5, secs: 3, cues: ['Chin down.', 'Look up.'] },
  { title: 'Neck · side to side', how: 'Ear towards the shoulder, then back to the centre. Keep the shoulders down.', reps: 4, secs: 3, cues: ['Right ear down.', 'Centre.', 'Left ear down.', 'Centre.'] },
  { title: 'Neck · turn', how: 'Turn the head slowly to one side, back to the centre, then the other side. Chin level.', reps: 4, secs: 3, cues: ['Turn right.', 'Centre.', 'Turn left.', 'Centre.'] },
  { title: 'Shoulders · circles', how: 'Fingertips on the shoulders. Draw big, slow circles with the elbows.', reps: 5, secs: 3, cues: ['Forward and up.', 'Back and down.'] },
  { title: 'Shoulders · other way', how: 'Now the other way.', reps: 5, secs: 3, cues: ['Back and up.', 'Forward and down.'] },
  { title: 'Hands · open and close', how: 'Arms out in front. Open the fingers wide, then make a soft fist.', reps: 10, secs: 1.5, cues: ['Open.', 'Close.'], voice: false },
  { title: 'Wrists · circles', how: 'Soft fists, arms forward. Circle the wrists slowly, then the other way.', reps: 8, secs: 3, cues: ['Circle.'], voice: false },
  { title: 'Waist · side bends', how: 'Hands on the hips. Breathing out, bend gently to one side. Breathing in, come up.', reps: 4, secs: 3, cues: ['Bend left.', 'Up.', 'Bend right.', 'Up.'] },
  { title: 'Waist · twists', how: 'Arms at shoulder height. Turn gently to one side, then the other. Hips face forward.', reps: 4, secs: 3, cues: ['Turn right.', 'Front.', 'Turn left.', 'Front.'] },
  { title: 'Hips · circles', how: 'Hands on the hips, knees soft. Slow circles with the hips, then the other way.', reps: 8, secs: 3, cues: ['Circle.'], voice: false },
  { title: 'Knees · circles', how: 'Feet together, hands on the knees, knees a little bent. Small, slow circles, then the other way.', reps: 8, secs: 3, cues: ['Circle.'], voice: false },
  { title: 'Ankles · circles', how: 'Hold a wall or a chair. Lift one foot a little and circle the ankle. Then the other foot.', reps: 8, secs: 3, cues: ['Circle.'], voice: false },
  { title: 'Toes · rise and lower', how: 'Both feet down. Rise slowly onto the toes, then lower the heels.', reps: 8, secs: 2, cues: ['Rise.', 'Lower.'] },
];

const ARRIVE = 'Stand tall, feet hip-width apart, arms relaxed. A chair works too: every movement can be done seated.';
const OVERVIEW = 'Ten minutes of gentle loosening, from the neck down to the toes. Move slowly, with the breath, and never into pain.';
const CLOSE = 'Stand still and close your eyes. Three slow breaths. Feel the warmth in the joints. Then open your eyes.';

/** The whole session as a MixEvent timeline (about 10 minutes). */
export function loosenScript(): { events: MixEvent[]; total: number; lines: string[] } {
  const ev: MixEvent[] = [];
  let t = 0;
  const add: Add = (e, secs = 0) => { ev.push({ at: t, ...e }); t += secs; };
  add({ part: 'arrive', say: ARRIVE, show: 'Stand tall' }, speakSecs(ARRIVE));
  add({ part: 'arrive', say: OVERVIEW, show: 'Neck to toes · 10 minutes' }, speakSecs(OVERVIEW));
  MOVES.forEach((m, i) => {
    add({ part: 'joints', chime: i > 0, say: m.how, show: m.title, title: m.title }, speakSecs(m.how) + 1);
    for (let r = 0; r < m.reps; r++) {
      m.cues.forEach(c => {
        const voiced = m.voice !== false || r === 0;
        add({ part: 'joints', say: voiced ? c : undefined, tick: !voiced, show: c, n: r + 1, of: m.reps, title: m.title }, m.secs);
      });
    }
  });
  add({ part: 'close', chime: true, say: CLOSE, show: 'Stand still' }, speakSecs(CLOSE) + 4);
  const lines = Array.from(new Set(ev.flatMap(e => [e.say, e.show]).filter((x): x is string => !!x)));
  return { events: ev, total: t, lines };
}

/** Minutes that count the session as done (it adds a small extra to Movement). */
export const LOOSEN_DONE_MIN = 8;
