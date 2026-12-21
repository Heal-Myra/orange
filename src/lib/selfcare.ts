// Self-care, owned by the Stylist (founder, 22 Dec 2026: "pick up what needs daily attention, what needs weekly
// intervention like nails and what needs monthly intervention like haircut"). Each item has a rhythm (every N days);
// daily items are ticked each day, the others remember the last time and fall due again. Salon items can be booked:
// Myra writes the message, the person sends it on WhatsApp or calls; once booked, reminders the evening before and an
// hour before. Kept in the profile (it syncs); no medical claims, nature first.

import type { Sex } from './targets';

export type CareRhythm = 'daily' | 'weekly' | 'monthly';
export type CareWhere = 'home' | 'salon';
export interface CareItem {
  id: string; icon: string; name: string; rhythm: CareRhythm; every: number; where: CareWhere;
  /** Shown by default for this sex (others can still turn it on). */
  for?: Sex[]; tip: string;
}

/** The list the Stylist starts from. `every` is the usual gap in days; the person can change it. */
export const CARE_ITEMS: CareItem[] = [
  // Daily attention
  { id: 'cleanse', icon: '🧼', name: 'Face wash and moisturise', rhythm: 'daily', every: 1, where: 'home', tip: 'Morning and night; a little aloe or coconut oil works.' },
  { id: 'sunscreen', icon: '🧴', name: 'Sunscreen before going out', rhythm: 'daily', every: 1, where: 'home', tip: 'Face, neck and the backs of the hands.' },
  { id: 'teeth', icon: '🪥', name: 'Brush twice, clean the tongue', rhythm: 'daily', every: 1, where: 'home', tip: 'Two minutes each time.' },
  { id: 'lips', icon: '💋', name: 'Lip balm or ghee on the lips', rhythm: 'daily', every: 1, where: 'home', tip: 'Most needed in winter and dry weather.' },
  { id: 'shave', icon: '🪒', name: 'Shave or beard shaping', rhythm: 'daily', every: 1, where: 'home', for: ['male'], tip: 'Warm water first; a cool rinse after.' },
  // Weekly
  { id: 'nails', icon: '💅', name: 'Trim and file the nails', rhythm: 'weekly', every: 7, where: 'home', tip: 'Fingers weekly; toes every two weeks.' },
  { id: 'headoil', icon: '💆', name: 'Head oil massage', rhythm: 'weekly', every: 7, where: 'home', tip: 'Warm coconut or sesame oil; wash after an hour.' },
  { id: 'scrub', icon: '✨', name: 'Face scrub or pack', rhythm: 'weekly', every: 7, where: 'home', tip: 'Besan, curd and a pinch of haldi, gently.' },
  { id: 'feet', icon: '🦶', name: 'Feet soak and scrub', rhythm: 'weekly', every: 7, where: 'home', tip: 'Warm water, a little salt, then moisturise.' },
  { id: 'beard', icon: '🧔', name: 'Beard trim', rhythm: 'weekly', every: 14, where: 'salon', for: ['male'], tip: 'Every two weeks keeps the shape.' },
  { id: 'brows', icon: '👁', name: 'Eyebrows and threading', rhythm: 'weekly', every: 21, where: 'salon', for: ['female'], tip: 'About every three weeks.' },
  // Monthly
  { id: 'haircut', icon: '💇', name: 'Haircut', rhythm: 'monthly', every: 30, where: 'salon', tip: 'Short hair every 4 weeks; longer hair every 6 to 8.' },
  { id: 'facial', icon: '🌸', name: 'Facial or clean-up', rhythm: 'monthly', every: 30, where: 'salon', tip: 'A gentle clean-up once a month.' },
  { id: 'pedicure', icon: '👣', name: 'Manicure and pedicure', rhythm: 'monthly', every: 30, where: 'salon', tip: 'Once a month keeps hands and feet soft.' },
  { id: 'colour', icon: '🎨', name: 'Hair colour or mehendi', rhythm: 'monthly', every: 42, where: 'salon', tip: 'Every 4 to 6 weeks, if you colour.' },
  { id: 'wax', icon: '🌿', name: 'Waxing', rhythm: 'monthly', every: 28, where: 'salon', for: ['female'], tip: 'About every four weeks.' },
];
export const careItem = (id: string) => CARE_ITEMS.find(c => c.id === id);
export const RHYTHMS: { id: CareRhythm; label: string }[] = [
  { id: 'daily', label: 'Every day' }, { id: 'weekly', label: 'Every week or two' }, { id: 'monthly', label: 'Every month' },
];

export interface CareSetting { id: string; on: boolean; every?: number; last?: string /* YYYY-MM-DD */ }
export interface Salon { name: string; phone: string }
export interface Booking { id: string; item: string; at: string /* ISO date-time */; salon?: string; reminded?: boolean }
export interface SelfCareState { items: CareSetting[]; salon?: Salon; bookings?: Booking[]; setUp?: boolean }

/** The items a person starts with: the everyday ones plus a few weekly and monthly ones that suit them. */
export function starterItems(sex?: Sex): CareSetting[] {
  const start = ['cleanse', 'sunscreen', 'teeth', 'nails', 'headoil', 'haircut', 'facial', 'pedicure'];
  return CARE_ITEMS.map(c => ({ id: c.id, on: start.includes(c.id) || (!!sex && !!c.for?.includes(sex) && c.id !== 'wax') }));
}

const dayNum = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
export const addDays = (iso: string, n: number) => new Date((dayNum(iso) + n) * 86400000).toISOString().slice(0, 10);

export interface CareRow { item: CareItem; set: CareSetting; every: number; dueOn?: string; daysLeft?: number; doneToday: boolean; booking?: Booking }

/** Every item that is on, with when it is next due (daily: done today or not). */
export function careRows(state: SelfCareState | undefined, today: string, doneToday: string[] = []): CareRow[] {
  if (!state) return [];
  return state.items.filter(s => s.on).flatMap(s => {
    const item = careItem(s.id); if (!item) return [];
    const every = s.every ?? item.every;
    const booking = (state.bookings ?? []).filter(b => b.item === item.id && b.at.slice(0, 10) >= today).sort((a, b) => a.at.localeCompare(b.at))[0];
    if (item.rhythm === 'daily') return [{ item, set: s, every, doneToday: doneToday.includes(item.id), booking }];
    const dueOn = s.last ? addDays(s.last, every) : today;
    return [{ item, set: s, every, dueOn, daysLeft: dayNum(dueOn) - dayNum(today), doneToday: s.last === today, booking }];
  });
}

/** What needs attention now: daily items not yet done, and anything due within two days or overdue (not booked). */
export function needsAttention(rows: CareRow[]): CareRow[] {
  return rows.filter(r => r.item.rhythm === 'daily' ? !r.doneToday : !r.doneToday && !r.booking && (r.daysLeft ?? 0) <= 2)
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0));
}

/** One line for the folded row: the most pressing weekly or monthly item, or the daily count. */
export function careStatus(rows: CareRow[]): { text: string; vars?: Record<string, string | number> } {
  const booked = rows.filter(r => r.booking).sort((a, b) => a.booking!.at.localeCompare(b.booking!.at))[0];
  const due = rows.filter(r => r.item.rhythm !== 'daily' && !r.booking && !r.doneToday).sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))[0];
  if (due && due.daysLeft === -1) return { text: '{name} is a day late', vars: { name: due.item.name } };
  if (due && due.daysLeft === 1) return { text: '{name} due tomorrow', vars: { name: due.item.name } };
  if (due && (due.daysLeft ?? 0) < 0) return { text: '{name} is {n} days late', vars: { name: due.item.name, n: -(due.daysLeft ?? 0) } };
  if (due && due.daysLeft === 0) return { text: '{name} is due today', vars: { name: due.item.name } };
  if (due && (due.daysLeft ?? 0) <= 7) return { text: '{name} due in {n} days', vars: { name: due.item.name, n: due.daysLeft ?? 0 } };
  if (booked) return { text: '{name} booked', vars: { name: booked.item.name } };
  const daily = rows.filter(r => r.item.rhythm === 'daily');
  if (daily.length) return { text: '{d} of {n} done today', vars: { d: daily.filter(r => r.doneToday).length, n: daily.length } };
  return { text: 'Choose your self-care' };
}

/** Phone number as WhatsApp wants it (India by default). */
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, '');
  return d.length === 10 ? '91' + d : d.replace(/^0+/, '');
}
