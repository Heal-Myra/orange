import { describe, expect, it } from 'vitest';
import { band, bodyScore, foodScore, groupOf, mindScore, phoneContent, soulScore, wellBeing } from './scoring';
import { DEFAULT_PROFILE as P, DEFAULT_PROFILE, emptyDay } from './types';

const day = () => emptyDay('2026-10-17');

describe('nothing logged', () => {
  it('gives null pillars and a total of zero', () => {
    const w = wellBeing(day(), P);
    expect(w.body).toBeNull();
    expect(w.mind).toBeNull();
    expect(w.soul).toBeNull();
    expect(w.total).toBe(0);
    expect(w.logged).toBe(0);
  });
});

describe('body', () => {
  it('gives full movement at target steps and minutes', () => {
    const d = day();
    d.activity = { steps: 8000, activeMin: 30 };
    expect(bodyScore(d, P)!.movement).toBe(30);
  });

  it('caps movement at 30 above target', () => {
    const d = day();
    d.activity = { steps: 20000, activeMin: 90 };
    expect(bodyScore(d, P)!.movement).toBe(30);
  });

  it('gives full sleep for 8 hours of quality 5', () => {
    const d = day();
    d.sleep = { hours: 8, quality: 5 };
    expect(bodyScore(d, P)!.sleep).toBe(30);
  });

  it('reduces sleep points for short sleep', () => {
    const d = day();
    d.sleep = { hours: 5, quality: 3 };
    expect(bodyScore(d, P)!.sleep).toBeCloseTo(10 + 6);
  });

  it('gives full food points for a protein- and fibre-rich day at or under the target', () => {
    const d = day();
    // 1,600 kcal: protein 110 g (27 %), fat 45 g (25 %), fibre 30 g
    d.meals = [{ name: 'Day', kcal: 1600, p: 110, c: 170, f: 45, fib: 30, source: 'manual' }];
    expect(bodyScore(d, P)!.nutrition).toBeCloseTo(40);
  });

  it('scores a carb- and fat-heavy day lower than a protein- and fibre-rich one of the same calories', () => {
    const rich = foodScore({ kcal: 1500, p: 100, c: 160, f: 40, fib: 28 }, 2000);
    const heavy = foodScore({ kcal: 1500, p: 35, c: 200, f: 70, fib: 8 }, 2000);
    expect(rich.total).toBeGreaterThan(heavy.total + 10);
  });

  it('scores a declared fast in full while only tea or coffee went in', () => {
    const d = day();
    d.fasting = true;
    expect(bodyScore(d, P)!.nutrition).toBe(40);
    d.meals = [{ name: 'Black coffee', kcal: 5, p: 0, c: 1, f: 0, source: 'words' }];
    expect(bodyScore(d, P)!.nutrition).toBe(40);
    d.meals.push({ name: 'Paratha', kcal: 300, p: 6, c: 40, f: 12, source: 'words' });
    expect(bodyScore(d, P)!.nutrition).toBeLessThan(40);
  });

  it('does not reward going over the calorie target', () => {
    expect(foodScore({ kcal: 2800, p: 140, c: 300, f: 80, fib: 30 }, 2000).kcal).toBe(0);
    expect(foodScore({ kcal: 900, p: 60, c: 90, f: 25, fib: 15 }, 2000).kcal).toBe(16);
  });
});

describe('mind (focus to-dos 40, meditation 30, phone activity 30)', () => {
  it('scores focus to-dos, 20 each up to two', () => {
    const d = day();
    d.mind = { focusDone: 3 };
    expect(mindScore(d, P)!.practices).toBe(40);
    d.mind = { focusDone: 1 };
    expect(mindScore(d, P)!.practices).toBe(20);
  });
  it('scores breathing and meditation against the daily target', () => {
    const d = day();
    d.mind = { meditationMin: P.meditation / 2 };
    expect(mindScore(d, P)!.meditation).toBe(15);
    expect(soulScore(d, P)).toBeNull();
  });
  it('no longer scores learning', () => {
    const d = day();
    d.mind = { learned: { text: 'How compound interest works' } };
    expect(mindScore(d, P)).toBeNull();
  });
  it('scores phone activity out of 30 by quality, minus 1 point per 10 minutes over the limit (1 Nov 2026)', () => {
    const d = day();
    d.media = [{ platform: 'YouTube', minutes: 30, category: 'learning' }, { platform: 'Instagram', minutes: 30, category: 'scrolling' }];
    expect(mindScore(d, P)!.content).toBeCloseTo(30 * 0.6); // 60 minutes: at the limit, no penalty
    d.media = [{ platform: 'Instagram', minutes: 180, category: 'learning' }];
    expect(mindScore(d, P)!.content).toBeCloseTo(30 - 12); // 120 minutes over: −12
    d.media = [{ platform: 'Instagram', minutes: 600, category: 'scrolling' }];
    expect(mindScore(d, P)!.content).toBe(0); // never below zero
  });
  it('reaches 100 with all three parts', () => {
    const d = day();
    d.mind = { focusDone: 2, meditationMin: P.meditation };
    d.noMedia = true;
    expect(mindScore(d, P)!.total).toBe(100);
  });
});

describe('soul (gratitude 30, love 30, Daily Wisdom 20, Tao 20)', () => {
  it('no longer scores the eight practices or reflected actions', () => {
    const d = day();
    d.dharma = { satya: true, nyaya: true };
    d.actions = [{ text: 'helped', principle: 'Seva', alignment: 2 }];
    expect(soulScore(d)).toBeNull();
  });
  it('scores Daily Wisdom (5 for studying, 15 for living it) and gratitude 7.5 each up to four', () => {
    const d = day();
    d.soul = { verseStudied: true, gratitude: ['family', 'health', 'rain', 'tea', 'books'] };
    const s = soulScore(d)!;
    expect([s.verse, s.gratitude, s.total]).toEqual([5, 30, 35]);
    d.soul.verseLived = 'Paused before replying in anger';
    expect(soulScore(d)!.verse).toBe(20);
    d.soul.verseLived = 'yes';
    expect(soulScore(d)!.verse).toBe(5); // a line of at least three words
  });
  it('scores the Tao practice: 5 for reading it, 15 for living it', () => {
    const d = emptyDay('2026-10-21');
    d.tao = { done: true };
    expect(soulScore(d)!.tao).toBe(5);
    d.tao = { done: true, lived: 'Let go of being right' };
    expect(soulScore(d)!.tao).toBe(20);
    expect(mindScore(d, P)).toBeNull();
  });
  it('skips empty gratitude boxes instead of crashing', () => {
    const d = { ...emptyDay('2026-10-23'), soul: { gratitude: [null, null, 'My family'] as unknown as string[] } };
    expect(soulScore(d)!.gratitude).toBe(7.5);
  });
  it('scores love: whom 12, myself 12, done 6; everything done is exactly 100', () => {
    const d = { ...emptyDay('2026-10-24'), love: { whom: 'Talk to a friend', self: 'A coffee or a treat', done: true } };
    expect(soulScore(d)!.love).toBe(30);
    const full = { ...d, tao: { done: true, lived: 'let go of anger' }, soul: { gratitude: ['a', 'b', 'c', 'd'], verseStudied: true, verseLived: 'paused before reacting' } };
    expect(soulScore(full)!.total).toBe(100);
  });
});

describe('band', () => {
  it('maps totals to labels', () => {
    expect(band(84)).toBe('Flourishing');
    expect(band(67)).toBe('Balanced');
    expect(band(44)).toBe('Finding your footing');
    expect(band(17)).toBe('Needs care');
  });
});


describe('phone activity groups (26 Oct 2026)', () => {
  it('learning and AI tools raise quality without using up the limit; tools and "Not me" are not scored', () => {
    const d = emptyDay('2026-10-26');
    d.media = [
      { platform: 'Other', app: 'Claude', minutes: 55, category: 'learning', group: 'learning', source: 'screen' },
      { platform: 'WhatsApp', minutes: 40, category: 'connect', group: 'social', source: 'screen' },
      { platform: 'YouTube', minutes: 409, category: 'fun', group: 'social', source: 'screen', notMe: true },
      { platform: 'Other', app: 'Google Pay', minutes: 15, category: 'news', group: 'tool', source: 'screen' },
    ];
    const m = mindScore(d, P)!;
    expect(m.minutes).toBe(95);
    // 40 social minutes is within the 60-minute limit (learning never counts): no penalty.
    expect(m.content).toBeCloseTo(30 * ((55 * 1 + 40 * 0.8) / 95), 5);
  });
});

describe('phone points count the next day (27 Oct 2026)', () => {
  it('from 27 Oct a day scores yesterday\'s phone activity, not its own', () => {
    const d = emptyDay('2026-10-28');
    d.media = [{ platform: 'YouTube', minutes: 500, category: 'fun', group: 'social' }]; // ignored: belongs to the 29th's score
    expect(mindScore(d, P)?.content ?? null).toBeNull();
    d.phoneFrom = { date: '2026-10-27', media: [{ platform: 'WhatsApp', minutes: 40, category: 'connect', group: 'social' }] };
    expect(mindScore(d, P)!.content).toBeCloseTo(30 * 0.8, 5);
  });
});

describe('Gratitude journal (27 Oct 2026)', () => {
  it('thank-yous 5 each up to three, laugh 7.5, best part 7.5, kind to someone 30', () => {
    const d = emptyDay('2026-10-27');
    d.soul = { gratitude: ['Saurabh', 'Sleep', 'Rain', 'extra'], laugh: 'Babuji story', best: 'Evening walk' };
    d.love = { kindTo: 'Helped the guard' };
    const s = soulScore(d)!;
    expect([s.gratitude, s.love]).toEqual([30, 30]);
  });
});

import { soulScore as soulScore2, taoStudied as taoStudied2, wisdomStudied as wisdomStudied2 } from './scoring';
import { emptyDay as emptyDay2 } from './types';
describe('studied = a line written (31 Oct 2026)', () => {
  it('counts a written line as studied, and the old tick still counts', () => {
    expect(wisdomStudied2({ verseNote: 'Be steady' })).toBe(true);
    expect(wisdomStudied2({ verseNote: ' ' })).toBe(false);
    expect(wisdomStudied2({ verseStudied: true })).toBe(true);
    expect(taoStudied2({ note: 'Let go' })).toBe(true);
    const d = emptyDay2('2026-10-31');
    d.soul = { verseNote: 'Act without worry' };
    expect(soulScore2(d)?.verse).toBe(5);
  });
});

describe('Clear your mind by section (4 Nov 2026)', () => {
  it('a third each; writing two earns 20 %, finishing two the other 80 %', async () => {
    const { sectionPoints, mindScore: ms } = await import('./scoring');
    expect(sectionPoints({ family: [2, 2], work: [2, 2], self: [2, 2] })).toBeCloseTo(40);
    expect(sectionPoints({ family: [2, 0] })).toBeCloseTo(40 / 3 * 0.2);
    expect(sectionPoints({ family: [2, 1] })).toBeCloseTo(40 / 3 * 0.6);
    const d = emptyDay('2026-11-04'); d.mind = { sections: { family: [2, 1], work: [2, 0], self: [1, 0] } };
    expect(ms(d, P)!.practices).toBeCloseTo(40 / 3 * (0.6 + 0.2 + 0.1));
  });
});

describe('Gratitude journal from 5 Nov 2026: thanks 20 %, best part 20 %, kind 30 %, laugh 30 % of 60', async () => {
  const { soulScore } = await import('./scoring');
  const { emptyDay } = await import('./types');
  it('weights each part', () => {
    const d = emptyDay('2026-11-05');
    d.soul = { gratitude: ['Sapna', 'Jitendra', 'Manasi'], laugh: 'Jitendra', best: 'A long walk' };
    expect(soulScore(d)).toMatchObject({ gratitude: 30, love: 12 }); // 12 + 18, and best 12
    d.love = { kindTo: 'Helped Mum' };
    expect(soulScore(d)!.love).toBe(30);
    const old = emptyDay('2026-11-04'); old.soul = { gratitude: ['a1', 'b1', 'c1'], laugh: 'xx', best: 'yy' };
    expect(soulScore(old)!.gratitude).toBe(30); // first journal weights before 5 Nov
  });
});

describe('Food v4: a missed photo is not punished (founder, 4 Dec 2026)', () => {
  it('uses the recent average with no photo today, and adds 10 for the effort when there is one', async () => {
    const { bodyScore, FOOD_EFFORT, setPastFood, foodRecall } = await import('./scoring');
    const { DEFAULT_PROFILE, emptyDay } = await import('./types');
    setPastFood({});
    expect(foodRecall('2026-12-05')).toEqual({ score: 15, days: 0 });
    setPastFood({ '2026-12-04': 30, '2026-11-24': 10 }); // yesterday, and ten days before it
    const r = foodRecall('2026-12-05');
    expect(r.days).toBe(2);
    expect(r.score).toBeCloseTo((30 * Math.pow(0.5, 0.1) + 10 * Math.pow(0.5, 1.1)) / (Math.pow(0.5, 0.1) + Math.pow(0.5, 1.1)), 5);
    const d = emptyDay('2026-12-05');
    d.activity = { steps: DEFAULT_PROFILE.steps, activeMin: DEFAULT_PROFILE.active }; d.sleep = { hours: 8, quality: 5 };
    const none = bodyScore(d, DEFAULT_PROFILE)!;
    expect(none.foodLogged).toBe(false);
    expect(none.nutrition).toBeCloseTo(r.score);
    d.meals = [{ name: 'Dal', kcal: 300, p: 15, c: 40, f: 8, source: 'photo', at: new Date(2026, 11, 5, 13).toISOString() }];
    const logged = bodyScore(d, DEFAULT_PROFILE)!;
    expect(logged.foodLogged).toBe(true);
    expect(logged.nutrition).toBeGreaterThanOrEqual(FOOD_EFFORT);
    setPastFood({});
  });
});

describe('music and background apps are not scored (founder, 13 Dec 2026)', () => {
  const PL = { ...DEFAULT_PROFILE, mediaLimit: 60 };
  const wa = { platform: 'WhatsApp', app: 'WhatsApp', minutes: 119, category: 'connect' as const, group: 'social' as const };
  const ytm = { platform: 'Other', app: 'YouTube Music', minutes: 90, category: 'fun' as const, group: 'social' as const };
  it('YouTube Music does not count toward the limit or the quality', () => {
    expect(groupOf(ytm)).toBe('listening');
    expect(phoneContent([wa, ytm], false, PL)).toEqual(phoneContent([wa], false, PL));
    expect(phoneContent([wa, ytm], false, PL).social).toBe(119);
  });
  it('an app marked "played in the background" is left out, and the person can count it again', () => {
    const yt = { platform: 'YouTube', app: 'YouTube', minutes: 60, category: 'fun' as const, group: 'social' as const };
    expect(phoneContent([wa, yt], false, { ...PL, backgroundApps: ['youtube'] }).social).toBe(119);
    expect(groupOf({ ...ytm, group: 'social', groupSet: true })).toBe('social');
  });
});
