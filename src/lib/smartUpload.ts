// Myra as the one place to drop anything (founder, 1 Nov 2026; decision 0046). A picture added in Myra's chat is
// recognised (meal, Screen Time, to-do list, gratitude journal page, selfie), read with the same reader its card uses,
// and offered back as a short summary with "Add to my day". Nothing is added without the person's yes.

import { router } from 'expo-router';
import { activeHabit } from './habits';
import { analyseMeal, analyseMealText, readNoteJournal, readNoteTasks, readScreenTime, readSelfie, whatIsThis, type MealItem, type MyraAction, type NoteTask, type Offer, type ScreenTimeResult } from './ai';
import { phoneDayFor, usePhoneUpdate } from '../components/ScreenTimeCard';
import { cleanReading, type FaceReading } from './face';
import { todayISO } from './dates';
import { tr } from './i18n';
import { useLogMeals } from './logMeals';
import { CONTENT_CATEGORIES, LISTENING_APP } from './scoring';
import { useHeal } from './store';
import { careItem, starterItems } from './selfcare';
import { useTasks } from './tasks';
import type { MediaSession } from './types';

const catName = (id: string) => tr(CONTENT_CATEGORIES.find(c => c.id === id)?.name ?? id);

export function useSmartUpload() {
  const logMeals = useLogMeals();
  const updatePhoneOn = usePhoneUpdate();
  const { updateOn, profile, setProfile } = useHeal();
  const { add, addHabit, planHabit, habits: habitList } = useTasks();

  /** Look at a picture; an offer to add it, or null when it is not something a card takes (Myra then just talks). */
  async function read(img: { data: string; media_type: string }, hint = ''): Promise<Offer | null> {
    const today = todayISO();
    const w = await whatIsThis(img.data, img.media_type);
    if (!w || w.kind === 'other' || (w.sure ?? 0) < 0.5) return null;
    if (w.kind === 'meal') {
      const r = await analyseMeal(img.data, img.media_type, hint);
      if (!r.items?.length) return null;
      const t = r.items.reduce((a, x) => ({ kcal: a.kcal + x.kcal, p: a.p + x.protein_g, fib: a.fib + (x.fibre_g ?? 0) }), { kcal: 0, p: 0, fib: 0 });
      return { kind: 'meal', title: r.items.map(x => x.name).join(', '), where: tr('Food'), data: r.items,
        lines: [...r.items.map(x => `${x.name} · ${Math.round(x.grams)} g · ${Math.round(x.kcal)} kcal`), tr('{k} kcal · {p} g protein · {f} g fibre', { k: Math.round(t.kcal), p: Math.round(t.p), f: Math.round(t.fib) })] };
    }
    if (w.kind === 'screen_time') {
      const r: ScreenTimeResult = await readScreenTime(img.data, img.media_type, today);
      if (!r.sessions?.length) return null;
      const date = r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date <= today ? r.date : phoneDayFor(today);
      return { kind: 'screen_time', title: tr('Phone activity'), where: date === phoneDayFor(today) ? tr('Phone activity, yesterday') : tr('Phone activity, {d}', { d: date }), data: { date, sessions: r.sessions },
        lines: r.sessions.filter(s => s.group !== 'tool' && s.group !== 'listening' && !LISTENING_APP.test(s.app || s.platform)).map(s => `${s.app || s.platform} · ${Math.round(s.minutes)} ${tr('min')} · ${catName(s.category)}`) };
    }
    if (w.kind === 'todo') {
      const r = await readNoteTasks(img.data, img.media_type, today, new Date().toLocaleDateString('en-IN', { weekday: 'long' }));
      const list = (r.tasks ?? []).filter(t => t.title?.trim());
      if (!list.length) return null;
      const area = (a: string) => tr(a === 'family' ? 'Family' : a === 'work' ? 'Work' : 'Better me');
      return { kind: 'todo', title: tr('{n} to-dos', { n: list.length }), where: tr('Clear your mind'), data: list, lines: list.map(t => `${t.title} · ${area(t.area)}`) };
    }
    if (w.kind === 'journal') {
      const r = await readNoteJournal(img.data, img.media_type);
      const lines = [...(r.thankful ?? []).filter(Boolean).map(x => `${tr('Thankful for')}: ${x}`), r.laugh && `${tr('Laughed at')}: ${r.laugh}`, r.kindTo && `${tr('Kind to')}: ${r.kindTo}`, r.best && `${tr('Best part')}: ${r.best}`].filter(Boolean) as string[];
      if (!lines.length) return null;
      return { kind: 'journal', title: tr('Gratitude journal'), where: tr('Gratitude journal, today'), data: r, lines };
    }
    if (w.kind === 'selfie') {
      const r = await readSelfie(img.data, img.media_type);
      if (r.isFace === false) return null;
      const f = cleanReading(r);
      return { kind: 'selfie', title: f.witty || tr('Face & beauty'), where: tr('Face & beauty, today'), data: f, lines: (f.tips ?? []).slice(0, 3) };
    }
    return null;
  }

  /** Put it in its card; returns what to say. */
  function apply(o: Offer): string {
    const today = todayISO();
    if (o.kind === 'meal') {
      const items = o.data as MealItem[];
      logMeals(items.map(it => ({ name: it.name, grams: it.grams, kcal: it.kcal, p: it.protein_g, c: it.carbs_g, f: it.fat_g, fib: it.fibre_g ?? 0, source: it.basis === 'IFCT' ? 'photo+ifct' : 'photo' })));
      return tr('Added to Food. You can change any item on the Food card.');
    }
    if (o.kind === 'screen_time') {
      const { date, sessions } = o.data as { date: string; sessions: ScreenTimeResult['sessions'] };
      const rows: MediaSession[] = sessions.filter(s => s.minutes > 0).map(s => ({ platform: s.platform as MediaSession['platform'], app: s.app, minutes: Math.round(s.minutes), category: s.category, group: s.group ?? 'social', source: 'screen' }));
      updatePhoneOn(date, d => { d.noMedia = false; d.media = [...d.media.filter(m => m.source !== 'screen'), ...rows]; });
      return tr('Added to Phone activity. You can change the minutes under Show details.');
    }
    if (o.kind === 'todo') {
      for (const t of o.data as NoteTask[]) {
        const due = t.due && t.due >= today ? t.due : undefined;
        if (t.repeat === 'daily' || t.repeat === 'weekdays') planHabit({ title: t.title, area: t.area, repeat: t.repeat, at: t.at ?? undefined }); // one at a time (4 Dec 2026)
        else if (t.repeat) addHabit({ title: t.title, area: t.area, repeat: t.repeat, at: t.at ?? undefined, weekday: t.repeat === 'weekly' ? new Date().getDay() : undefined });
        else add(t.title, t.area, due);
      }
      return (o.data as NoteTask[]).every(t => t.repeat) ? tr('Habit added. It shows on Today and in Clear your mind.') : tr('Added to Clear your mind.');
    }
    if (o.kind === 'journal') {
      const r = o.data as { thankful?: string[]; laugh?: string; kindTo?: string; best?: string };
      updateOn(today, d => {
        const g = Array.from({ length: Math.max(3, d.soul?.gratitude?.length ?? 0) }, (_, k) => d.soul?.gratitude?.[k] ?? '');
        const fresh = (r.thankful ?? []).map(x => x?.trim()).filter(Boolean);
        for (let k = 0; k < g.length && fresh.length; k++) if (!g[k]?.trim()) g[k] = fresh.shift()!;
        d.soul = { ...d.soul, gratitude: g, laugh: d.soul?.laugh?.trim() ? d.soul.laugh : r.laugh || d.soul?.laugh, best: d.soul?.best?.trim() ? d.soul.best : r.best || d.soul?.best };
        d.love = { ...(d.love ?? {}), kindTo: d.love?.kindTo?.trim() ? d.love.kindTo : r.kindTo || d.love?.kindTo };
      });
      return tr('Added to your Gratitude journal. Empty boxes only; nothing you wrote was changed.');
    }
    if (o.kind === 'care') {
      // The Stylist (decision 0077): turn a self-care rhythm on (and its gap), then open booking for salon items.
      const c = o.data as { item: string; every?: number; book?: boolean };
      const st = profile.selfCare ?? { items: starterItems(profile.me?.sex) };
      const items = st.items.some(x => x.id === c.item) ? st.items.map(x => (x.id === c.item ? { ...x, on: true, every: c.every ?? x.every } : x)) : [...st.items, { id: c.item, on: true, every: c.every }];
      setProfile({ ...profile, selfCare: { ...st, items, setUp: true } });
      if (c.book) { router.push({ pathname: '/book-care', params: { item: c.item } }); return tr('Pick a time; Myra writes the message.'); }
      return tr('Added to Self-care in Face & beauty. Myra will remind you.');
    }
    if (o.kind === 'calm') { router.push('/calm'); return tr('Starting your 2-minute grounding.'); }
    if (o.kind === 'infofast') {
      const h = (o.data as { hours: number }).hours, now = new Date();
      const until = h ? new Date(now.getTime() + h * 3600_000) : (() => { const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(6, 0, 0, 0); return d; })();
      updateOn(today, d => { d.infoFast = { start: now.toISOString(), until: until.toISOString() }; });
      return tr('Information fast started. Enjoy the quiet.');
    }
    if (o.kind === 'fast') {
      const on = !!(o.data as { on: boolean }).on;
      updateOn(today, d => { d.fasting = on; });
      return on ? tr("Marked: you're fasting today.") : tr('Fast taken off for today.');
    }
    updateOn(today, d => { d.face = o.data as FaceReading; });
    return tr('Added to Face & beauty.');
  }

  /** What Myra prepared in chat, as cards to add (founder, 4 Dec 2026: "the chat box has all the capabilities"). */
  async function fromActions(actions: MyraAction[]): Promise<Offer[]> {
    const out: Offer[] = [];
    const areaOf = (a?: string): NoteTask['area'] => (a === 'family' || a === 'work' ? a : 'self');
    const hhmm = (t?: string | null) => (t && /^\d{1,2}:\d{2}$/.test(t) ? t.padStart(5, '0') : null);
    const habits: NoteTask[] = [], todos: NoteTask[] = [];
    for (const a of actions) {
      if (a.type === 'habit' && a.title?.trim()) {
        const repeat = a.repeat === 'weekdays' || a.repeat === 'weekly' ? a.repeat : 'daily';
        habits.push({ title: a.title.trim().slice(0, 80), area: areaOf(a.area), due: null, repeat, at: hhmm(a.at) });
      } else if (a.type === 'todo' && a.title?.trim()) {
        todos.push({ title: a.title.trim().slice(0, 80), area: areaOf(a.area), due: a.due && /^\d{4}-\d{2}-\d{2}$/.test(a.due) ? a.due : null, repeat: null, at: null });
      } else if (a.type === 'fast') {
        out.push({ kind: 'fast', title: a.on ? tr("I'm fasting today") : tr('Not fasting today'), where: tr('Food'), data: { on: !!a.on }, lines: [] });
      } else if (a.type === 'calm') {
        out.push({ kind: 'calm', title: tr('A 2-minute grounding'), where: tr('Mind'), data: {}, lines: [tr('Five things you see, four you hear… slow and steady.')] });
      } else if (a.type === 'care' && careItem(a.item)) {
        const it = careItem(a.item)!;
        const every = a.every && a.every >= 1 && a.every <= 120 ? Math.round(a.every) : undefined;
        const book = !!a.book && it.where === 'salon';
        out.push({ kind: 'care', title: `${it.icon} ${tr(it.name)}`, where: tr('Face & beauty'), data: { item: it.id, every, book },
          lines: [it.rhythm === 'daily' ? tr('Every day') : tr('Every {n} days', { n: every ?? it.every }), ...(book ? [tr('Then book with your salon')] : [])] });
      } else if (a.type === 'infofast') {
        const h = [2, 4].includes(Number(a.hours)) ? Number(a.hours) : 0;
        out.push({ kind: 'infofast', title: tr('Information fast'), where: tr('Mind'), data: { hours: h }, lines: [h ? tr('For {n} hours', { n: h }) : tr('Until tomorrow morning')] });
      } else if (a.type === 'meal' && a.words?.trim()) {
        const r = await analyseMealText(a.words.trim()).catch(() => null);
        if (r?.items?.length) {
          const t = r.items.reduce((x, i) => ({ kcal: x.kcal + i.kcal, p: x.p + i.protein_g }), { kcal: 0, p: 0 });
          out.push({ kind: 'meal', title: r.items.map(x => x.name).join(', '), where: tr('Food'), data: r.items,
            lines: [...r.items.map(x => `${x.name} · ${Math.round(x.grams)} g · ${Math.round(x.kcal)} kcal`), tr('{k} kcal · {p} g protein', { k: Math.round(t.kcal), p: Math.round(t.p) })] });
        }
      }
    }
    const rep = (r: NoteTask['repeat']) => (r === 'weekdays' ? tr('Weekdays') : r === 'weekly' ? tr('Weekly') : tr('Every day'));
    const running = activeHabit(habitList, todayISO());
    if (habits.length) out.unshift({ kind: 'todo', title: habits.length > 1 ? tr('{n} habits', { n: habits.length }) : tr('New habit'), where: tr("Today's habit card"), data: habits,
      lines: [...habits.map(h => [h.title, rep(h.repeat), h.at].filter(Boolean).join(' · ')),
        ...(running ? [tr("Starts after “{t}”, your habit now", { t: running.title })] : [])] });
    if (todos.length) out.unshift({ kind: 'todo', title: tr('{n} to-dos', { n: todos.length }), where: tr('Clear your mind'), data: todos, lines: todos.map(t => t.title) });
    return out;
  }

  return { read, apply, fromActions };
}
