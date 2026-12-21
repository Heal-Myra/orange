import { describe, expect, it } from 'vitest';
import { careRows, careStatus, needsAttention, starterItems, waNumber, type SelfCareState } from './selfcare';

const today = '2026-12-22';

describe('self-care rhythms (the Stylist, decision 0077)', () => {
  it('starts with daily, weekly and monthly items, plus ones for the person\'s sex', () => {
    const on = (sex?: 'male' | 'female') => starterItems(sex).filter(x => x.on).map(x => x.id);
    expect(on()).toEqual(expect.arrayContaining(['cleanse', 'nails', 'haircut']));
    expect(on('male')).toEqual(expect.arrayContaining(['beard', 'shave']));
    expect(on('female')).toContain('brows');
    expect(on('female')).not.toContain('wax');
  });

  it('works out when each item is due', () => {
    const st: SelfCareState = { items: [
      { id: 'haircut', on: true, last: '2026-11-27' },          // every 30 → due 27 Dec
      { id: 'nails', on: true, last: '2026-12-12' },            // every 7 → 3 days late
      { id: 'cleanse', on: true },
      { id: 'facial', on: false },
    ] };
    const rows = careRows(st, today, ['cleanse']);
    expect(rows.map(r => r.item.id)).toEqual(['haircut', 'nails', 'cleanse']);
    expect(rows[0].dueOn).toBe('2026-12-27');
    expect(rows[0].daysLeft).toBe(5);
    expect(rows[1].daysLeft).toBe(-3);
    expect(rows[2].doneToday).toBe(true);
    expect(needsAttention(rows).map(r => r.item.id)).toEqual(['nails']);
    expect(careStatus(rows)).toEqual({ text: '{name} is {n} days late', vars: { name: 'Trim and file the nails', n: 3 } });
  });

  it('a person\'s own gap wins, and a booking takes the item off the attention list', () => {
    const st: SelfCareState = { items: [{ id: 'haircut', on: true, every: 42, last: '2026-11-10' }], bookings: [{ id: 'b', item: 'haircut', at: '2026-12-24T10:00:00.000Z' }] };
    const rows = careRows(st, today);
    expect(rows[0].dueOn).toBe('2026-12-22');
    expect(rows[0].booking?.id).toBe('b');
    expect(needsAttention(rows)).toEqual([]);
    expect(careStatus(rows).text).toBe('{name} booked');
  });

  it('never-done weekly or monthly items are due today until ticked', () => {
    const rows = careRows({ items: [{ id: 'facial', on: true }] }, today);
    expect(rows[0].daysLeft).toBe(0);
    expect(careStatus(rows).text).toBe('{name} is due today');
  });

  it('formats Indian numbers for WhatsApp', () => {
    expect(waNumber('98765 43210')).toBe('919876543210');
    expect(waNumber('+91 98765-43210')).toBe('919876543210');
  });
});
