import { describe, expect, it } from 'vitest';
import { activeHabit, linkDone, nextHabit, planHabit, promoteHabit, type Habit } from './habits';

const H = (id: string, created: string, extra: Partial<Habit> = {}): Habit => ({ id, title: id, area: 'self', repeat: 'daily', createdAt: created, ...extra });

describe('one habit at a time, from any card (founder, 4 Dec 2026)', () => {
  it('starts the first, puts the next after it, or replaces it', () => {
    let list = planHabit([], H('walk', '2026-12-01T05:00:00Z'), '2026-12-04');
    expect(activeHabit(list, '2026-12-04')?.id).toBe('walk');
    list = planHabit(list, H('breathe', '2026-12-04T05:00:00Z', { link: 'meditation' }), '2026-12-04');
    expect(activeHabit(list, '2026-12-04')?.id).toBe('walk');
    expect(nextHabit(list)?.id).toBe('breathe');
    const replaced = planHabit(list, H('journal', '2026-12-04T06:00:00Z'), '2026-12-04', 'replace');
    expect(activeHabit(replaced, '2026-12-04')?.id).toBe('journal');
    expect(replaced.find(h => h.id === 'walk')).toBeUndefined();
  });
  it('the waiting habit starts once the current one has had its 21 days', () => {
    const list = [H('walk', '2026-11-01T05:00:00Z'), H('breathe', '2026-11-10T05:00:00Z', { queued: true })];
    expect(promoteHabit(list, '2026-11-15', '2026-11-15T05:00:00Z')).toBeNull();
    const after = promoteHabit(list, '2026-11-25', '2026-11-25T05:00:00Z')!;
    expect(activeHabit(after, '2026-11-25')?.id).toBe('breathe');
  });
  it('weekly and monthly repeats stay reminders', () => {
    const list = planHabit([H('walk', '2026-12-01T05:00:00Z')], H('rent', '2026-12-04T05:00:00Z', { repeat: 'monthly' }), '2026-12-04');
    expect(list.find(h => h.id === 'rent')?.queued).toBeUndefined();
  });
  it('a habit from a card ticks itself when that thing is done', () => {
    expect(linkDone('meditation', { mind: { meditationMin: 10 } })).toBe(true);
    expect(linkDone('food', { meals: [] })).toBe(false);
    expect(linkDone('gratitude', { soul: { gratitude: ['My mother'] } })).toBe(true);
  });
});
