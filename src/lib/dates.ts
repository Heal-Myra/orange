import { locale, tr } from './i18n';

const pad = (n: number) => String(n).padStart(2, '0');

export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => isoDate(new Date());

export function shiftISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + days));
}

export function formatDay(iso: string): string {
  if (iso === todayISO()) return tr('Today');
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Saturday or Sunday, for the weekly activities (founder, 7 Dec 2026). */
export const isWeekend = (iso: string) => { const d = new Date(`${iso}T12:00:00`).getDay(); return d === 0 || d === 6; };
