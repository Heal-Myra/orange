// How Myra coaches every breathing practice (founder, 11 Dec 2026): first a spoken overview of the whole session (each
// practice, its minutes and why it helps); before each practice a clear how-to; then "Let's begin"; then every breath
// called out, with the count and the part of the body on screen. Every breath in fills from the bottom up (belly, chest,
// collarbones, noticing each); every breath out empties from the top down (collarbones, chest, belly). This is the
// three-part yogic breath (Ayush Common Yoga Protocol, sectional breathing). Used by the sets, Myra's mix and the
// single practices. Our own wording; not medical advice.

export type CoachId = 'belly' | 'anulom' | 'bhramari' | 'box' | 'ujjayi' | 'bhastrika' | 'kapalbhati' | 'sheetali' | 'udgeeth';

export const COACH_NAME: Record<CoachId, string> = {
  belly: 'Belly breathing', anulom: 'Anulom Vilom', bhramari: 'Bhramari', box: 'Box breathing', ujjayi: 'Ujjayi',
  bhastrika: 'Bhastrika', kapalbhati: 'Kapalbhati', sheetali: 'Sheetali', udgeeth: 'Om chanting',
};

/** Why it helps, said in the overview (no medical claims). */
export const WHY: Record<CoachId, string> = {
  belly: 'to slow down and settle',
  anulom: 'to balance and calm the mind',
  bhramari: 'to quiet the mind',
  box: 'to steady your attention',
  ujjayi: 'to make the breath slow and even',
  bhastrika: 'to wake the body up',
  kapalbhati: 'to clear and refresh',
  sheetali: 'to cool down',
  udgeeth: 'to settle before stillness',
};

/** How to do it, spoken before the practice; then "Let's begin." */
export const HOW: Record<CoachId, string> = {
  belly: 'Sit tall, shoulders soft. Rest one hand on the belly and one on the chest. Breathe through the nose. Breathing in, let the belly rise first, then the chest widen, then the collarbones lift a little. Notice each part as it fills. Breathing out, let go from the top: collarbones, chest, and last the belly draws gently in. In for four, out for six. I will call every breath.',
  anulom: 'Rest the left hand on the knee. Raise the right hand: the thumb by the right nostril, the ring finger by the left. Close the right nostril with the thumb. Breathe in through the left for four: belly, chest, collarbones. Close the left, open the right, and breathe out for eight: collarbones, chest, belly. Then in through the right, and out through the left. No holding, never forced. I will call every side.',
  bhramari: 'Close your eyes. Rest the thumbs on the ear flaps and the fingers lightly over the eyes, or keep the hands on the knees. Breathe in through the nose for four: belly, chest, collarbones. Keep the lips closed and breathe out with a long, even hum, like a bee. Feel the hum in the face and head. I will call every breath.',
  box: 'Sit tall and breathe through the nose, in four equal parts of four counts. Breathe in for four: belly, chest, collarbones. Hold softly for four, the throat relaxed. Breathe out for four: collarbones, chest, belly. Hold softly for four, empty. Then begin again. I will call every part.',
  ujjayi: 'Close the lips. Narrow the back of the throat a little, as if fogging a mirror with the mouth closed. The breath makes a soft sound, like the sea. Breathe in for five: belly, chest, collarbones. Breathe out for seven: collarbones, chest, belly. Keep the sound soft and even. I will call every breath.',
  bhastrika: 'Sit tall, hands on the knees. Breathe in fully through the nose for one second, filling belly and chest. Breathe out fully through the nose for one second. Keep it even, never jerky. Follow the tick, and I will tell you when to stop. Stop at once if you feel dizzy.',
  kapalbhati: 'Sit tall, hands on the knees. Breathe in a little. Push the breath out through the nose by drawing the belly in, short and gentle. Let the belly relax, and the breath in comes by itself. One push with each tick. I will tell you when to stop.',
  sheetali: 'Roll the tongue into a tube, or breathe through closed teeth. Breathe in through the mouth for four: belly, chest, collarbones. Close the mouth, hold for two, and breathe out through the nose for six: collarbones, chest, belly. I will call every breath.',
  udgeeth: 'Breathe in deeply for four: belly, chest, collarbones. Breathing out, chant a long, soft Om: mostly O, closing on a gentle M. Feel it in the chest and head. I will call every breath.',
};

export const BEGIN = "Let's begin.";
/** Spoken on each breath: the full layered call on the first breaths of a round, then the short call. */
export const CUE = {
  inFull: 'Breathe in: belly, chest, collarbones.',
  outFull: 'Breathe out: collarbones, chest, belly.',
  in: 'Breathe in.',
  out: 'Breathe out.',
  hold: 'Hold.',
  hum: 'Hum.',
  om: 'Om.',
} as const;
/** The parts of the body shown on screen while breathing in (and the reverse while breathing out). */
export const LAYERS = ['Belly', 'Chest', 'Collarbones'] as const;

/** About how long Myra takes to say a text at her slow guiding pace, with a pause after each sentence (seconds). */
export function speakSecs(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  const sentences = text.match(/[.!?]+/g)?.length ?? 1;
  return Math.ceil(words / 2 + sentences * 1.2);
}

const ORD = ['First', 'Then', 'Then', 'Then', 'Then'];
const NUM_WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const mins = (secs: number) => { const m = Math.max(1, Math.round(secs / 60)); return m === 1 ? 'one minute' : `${NUM_WORD[m] ?? m} minutes`; };

/** The spoken summary at the start: how long, each practice with its minutes and why, and how Myra will guide. */
export function overview(items: { id: CoachId | 'still'; secs: number }[], totalSecs: number): string {
  const ps = items.filter((x): x is { id: CoachId; secs: number } => x.id !== 'still');
  const head = `This session is about ${mins(totalSecs)}, with ${NUM_WORD[ps.length] ?? ps.length} ${ps.length === 1 ? 'practice' : 'practices'}.`;
  const body = ps.length === 1 ? `${COACH_NAME[ps[0].id]}, about ${mins(ps[0].secs)}, ${WHY[ps[0].id]}.`
    : ps.map((x, i) => `${i === ps.length - 1 ? 'Last' : ORD[i]}, ${COACH_NAME[x.id]}, about ${mins(x.secs)}, ${WHY[x.id]}.`).join(' ');
  const still = items.some(x => x.id === 'still') ? ' We end with a little stillness.' : '';
  return `${head} ${body}${still} ${ps.length === 1 ? 'First I will show you how.' : 'Before each one I will show you how.'} Then I will call every breath.`;
}
