// Shared data shapes for Project Heal.
import type { AboutMe } from './targets';
// One DayLog holds everything a person logs for one calendar day.

export type MealSource = 'manual' | 'ifct' | 'photo' | 'photo+ifct' | 'photo+mine' | 'words' | 'words+ifct';

/** Myra's own reading of how deeply a teaching was lived (founder, 16 Nov 2026: a subjective assessment, not a word
 *  count). level 0 not lived yet, 1 a thought or intention, 2 a real act, 3 a real act that took effort or changed
 *  something. `of` is the text it read, so a changed line is read again. */
export interface LivedRate { of: string; level: 0 | 1 | 2 | 3; line: string }

export interface Meal {
  name: string;
  grams?: number;
  kcal: number;
  p: number; // protein, g
  c: number; // carbohydrate, g
  f: number; // fat, g
  fib?: number; // fibre, g (from 21 Oct 2026)
  source: MealSource;
  at?: string; // when it was logged (ISO), for fasting hours (from 1 Nov 2026)
  /** Meal photos (decision 0053): the careful IFCT check still running on the server; its numbers replace these. */
  check?: { id: string; until: string };
  checked?: 'ifct' | 'usual'; // how the numbers were confirmed: the careful IFCT check, or the person's own usual dish
  checkedAt?: string;
  edited?: boolean; // the person changed a number: theirs always stays
  neo?: boolean; // said aloud to NeoSapien and added by Myra (decision 0060)
}

export type ContentCategoryId =
  | 'learning'
  | 'spiritual'
  | 'inspiring'
  | 'connect'
  | 'news'
  | 'fun'
  | 'scrolling'
  | 'negative';

export interface MediaSession {
  platform: string;
  minutes: number;
  category: ContentCategoryId;
  source?: 'screen' | 'manual'; // 'screen' = read from a Screen Time screenshot
  /** social = social, video, messaging, news (counts toward the limit); learning = AI assistants, reading, courses
   *  (raises quality, never counts toward the limit); tool = payments, maps, rides… (shown, not scored). Founder, 26 Oct 2026. */
  group?: 'social' | 'learning' | 'tool' | 'listening'; // listening = music, podcasts, radio; shown, not scored (13 Dec 2026)
  /** The person chose the group themselves ("Played in the background" on or off); wins over the app-name rule. */
  groupSet?: boolean;
  app?: string;     // name as shown on the screenshot
  notMe?: boolean;  // "Not me (TV / family)": kept for the record, not scored
}

export type PracticeId =
  | 'satya'
  | 'nyaya'
  | 'kartavya'
  | 'seva'
  | 'ahimsa'
  | 'daana'
  | 'santosha'
  | 'kritajnata';

export interface ReflectedAction {
  text: string;
  principle: string;
  alignment: number; // -2 (against dharma) … +2 (in line)
  reflection?: string;
}

export interface DayLog {
  date: string; // YYYY-MM-DD, local
  /** Myra's suggestions set aside today with "Not today" (step ids, or habit:<id>); Myra learns from them (4 Dec 2026). */
  setAside?: string[];
  /** Yesterday's phone activity, counted in this day's Mind score (founder, 27 Oct 2026). A copy kept in step by the app. */
  phoneFrom?: { date: string; media: MediaSession[]; noMedia?: boolean };
  fromDay?: import('./neosapien').FromDay; // NeoSapien suggestions for this day and what was said yes/no to (decision 0050)
  savedAt?: string; // when this day was last changed (ISO); the newer copy wins between phone and account
  activity: { steps?: number; activeMin?: number; source?: string; stepsTyped?: boolean; activeTyped?: boolean; dinnerWalk?: number; loosen?: number }; // loosen: minutes of the guided morning loosen-up (22 Dec 2026) // dinnerWalk: minutes walked within 45 min of dinner (16 Nov 2026) // *Typed: the person's own number wins over Apple Health
  sleep: { hours?: number; quality?: 1 | 2 | 3 | 4 | 5; source?: string; bedAt?: string; room?: 'warm' | 'ok' | 'cold' }; // room: how the room felt (16 Nov 2026) // bedAt: when sleep began (Apple Health), for dinner timing // source 'Typed in' = the person's own number wins over Apple Health
  meals: Meal[];
  fasting?: boolean;
  skipped?: ('lunch' | 'dinner')[]; // "Skipped" on the missed-meal row (founder, 10 Nov 2026): no nudge, no penalty
  oneChange?: 'yes' | 'no'; // the 30-day test's daily answer (founder, 10 Nov 2026)
  fastFrom?: string; // ISO time of the last meal of the day before (fasting by choice; 1 Nov 2026)
  // Love (founder, 24 Oct 2026): whom I love today and how, what makes me happy today, the friend I meet this week.
  love?: { whom?: string; self?: string; done?: boolean; act?: string; happy?: string; friend?: string; kindTo?: string }; // self: how I love myself (happy: older days); kindTo: Gratitude journal, I was kind to (27 Oct 2026)
  feeling?: import('./feeling').Feeling; // "How do you feel today?" (24 Oct 2026)
  watched?: import('./feelings').Watched[]; // posts and videos shared to Happy Orange, read for their feelings (31 Oct 2026)
  infoFast?: { start: string; until: string; ended?: string }; // information fast chosen by the person (31 Oct 2026)
  air?: import('./air').AirReading; // air quality near the person, picked up by itself (31 Oct 2026)
  face?: import('./face').FaceReading; // Face & beauty: results of today's selfie, the photo itself is not kept (31 Oct 2026)
  habitsDone?: string[]; // habits ticked off this day (23 Oct 2026)
  careDone?: string[]; // daily self-care ticked this day (the Stylist, 22 Dec 2026)
  wore?: string[]; // wardrobe items worn this day (22 Dec 2026)
  plan?: import('./foodPlan').FoodPlan; // the food planned for this day (made the day before; founder, 23 Oct 2026) // "I'm fasting today" (founder, 22 Oct 2026): water, black tea and black coffee are fine
  media: MediaSession[];
  noMedia: boolean;
  mind: { meditationMin?: number; attention?: boolean; learning?: boolean; focusDone?: number; sections?: Record<'family' | 'work' | 'self', [number, number]>; learned?: { text?: string; link?: string; by?: 'myra' }; dhamma?: import('./dhamma').DhammaDay; medSessions?: import('./medSessions').MedSession[] }; // focusDone: Myra's focus tasks ticked off today (attention/learning: older days only)
  dharma: Partial<Record<PracticeId, boolean>>;
  actions: ReflectedAction[];
  tao?: { done?: boolean; note?: string; lived?: string; livedRate?: LivedRate }; // lived: how I used it today (26 Oct 2026)
  // Read from Apple Health (20 Oct 2026). Body measures are the latest reading; the rest are for this day.
  health?: {
    waistCm?: number; hipsCm?: number; // Measure day, 1st of the month (13 Nov 2026)
    weightKg?: number; weightAt?: number; weightTyped?: boolean; weightTypedAt?: number; bodyFatPct?: number; restingHr?: number; hrv?: number; vo2max?: number;
    activeKcal?: number; mindfulMin?: number;
    nightTempC?: number; // the night's temperature from the ring or Watch (16 Nov 2026)
    workouts?: { type: string; min: number; kcal?: number }[];
    sleepStages?: { deep?: number; core?: number; rem?: number; awake?: number }; // hours
    sleepDetail?: import('./health').SleepDetail; // every detail of the night from the ring or Watch (decision 0064)
    hr15?: (number | null)[]; steps15?: number[]; // the day in 15-minute slots: heart rate and steps (Food and your body, 26 Nov 2026)
  }; // the day's Tao Te Ching practice (src/lib/tao.ts)
  soul?: {
    checked?: boolean;      // answered the eight-practices check today
    verseStudied?: boolean; // studied the Gita verse of the day
    verseNote?: string;     // what the verse means to me
    verseLived?: string;    // how I lived today's wisdom (founder, 26 Oct 2026: living it earns 75%)
    verseLivedRate?: LivedRate; // Myra's reading of how deeply it was lived (16 Nov 2026)
    laugh?: string;         // Gratitude journal: something made me laugh today (27 Oct 2026)
    best?: string;          // Gratitude journal: the best part of my day
    gratitude?: string[];   // up to four things I am grateful for (10 points each)
    thought?: string;       // my thought for the day
    forgave?: boolean;      // the weekly forgiveness practice, done today (+5 Soul; 16 Nov 2026)
    newPerson?: string;     // one new person this week: who and where (+3 Soul; 22 Dec 2026)
    reflection?: { proud?: string; hard?: string; next?: string }; // Sunday voice reflection, in Myra's words (16 Nov 2026)
  };
  stressCheck?: { slot: number; felt: boolean; at: string }; // the person's answer to "Felt stressed around …?" (decision 0072)
  // Myra recommends. part = part of the day it was made for; sig = fingerprint of the day's data it was made from.
  guidance?: { headline: string; body: string[]; mind: string[]; soul: string[]; focus?: string[]; cards?: { body?: string; mind?: string; soul?: string }; pick?: 'body' | 'mind' | 'soul'; at: string; part?: string; sig?: string; lang?: string; fasting?: boolean; feel?: string };
}

export interface Profile {
  kcal: number;
  protein: number;
  steps: number;
  active: number;
  meditation: number;
  mediaLimit: number;
  /** Self-care rhythms, salon and bookings (the Stylist, 22 Dec 2026; decision 0077). */
  selfCare?: import('./selfcare').SelfCareState;
  /** Apps the person marked "Played in the background" (car, music), lower-case; later screenshots follow (13 Dec 2026). */
  backgroundApps?: string[];
  me?: AboutMe; // About you: weight, height, sex, age, goal (src/lib/targets.ts)
}

export const DEFAULT_PROFILE: Profile = {
  kcal: 2000,
  protein: 70,
  steps: 8000,
  active: 30,
  meditation: 20,
  mediaLimit: 60,
};

export const emptyDay = (date: string): DayLog => ({
  date,
  activity: {},
  sleep: {},
  meals: [],
  media: [],
  noMedia: false,
  mind: {},
  dharma: {},
  actions: [],
});
