// "Clear your mind": one to-do list in three groups (Family, Work, Better me).
// Each morning Myra picks one or two tasks for today (the Focus); every other task that was due is given a
// new date automatically, at most two a day, so the list never sits as one heavy pile. Done tasks leave the list.
// Saved on the device first; when signed in (and the `tasks` table exists, migration 0005) also in Supabase.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './auth';
import { useHeal } from './store';
import { shiftISO, todayISO } from './dates';
import { supabase } from './supabase';
import { FOCUS_MAX, defaultFocus, firstFreeDay, reschedule, sortOpen, type Area, type Task } from './taskPlan';
import { activeHabit, habitTitle, linkDone, planHabit, promoteHabit, type Habit, type HabitLink, type Repeat } from './habits';

export { AREAS, areaName, tasksForAI, type Area, type Task } from './taskPlan';


const KEY = 'heal.tasks.v1';

interface Saved { tasks: Task[]; focus: { date: string; ids: string[] }; habits?: Habit[] }

interface TasksState {
  tasks: Task[]; // every task, including done ones
  open: Task[]; // not done, soonest first
  focus: Task[]; // today's one or two
  doneToday: number;
  add: (title: string, area: Area, due?: string) => string | undefined; // returns the day it went on (at most three a day per group)
  habits: Habit[];
  addHabit: (h: { title: string; area: Area; repeat: Repeat; at?: string; weekday?: number; dayOfMonth?: number }) => void;
  /** A daily habit under the one-at-a-time rule (4 Dec 2026): starts now when none is running, else after it or in its place. */
  planHabit: (h: { title: string; area: Area; repeat: Repeat; at?: string; link?: HabitLink }, mode?: 'after' | 'replace') => void;
  removeHabit: (id: string) => void;
  tickHabit: (id: string) => void; // done (or undone) today
  complete: (id: string) => void;
  reopen: (id: string) => void; // slide back to "To do"
  moveTo: (id: string, due: string) => void;
  rename: (id: string, title: string) => void;
  later: (id: string, due: string) => void; // a fresh start on a date far off: the moved count starts again (15 Nov 2026) // edit the words, e.g. to make it smaller (founder, 11 Nov 2026)
  remove: (id: string) => void;
  setFocus: (ids: string[]) => void; // Myra's pick for today
  cloudReady: boolean; // false until migration 0005 has been run
}

const Ctx = createContext<TasksState | null>(null);
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const toRow = (userId: string, t: Task) => ({
  id: t.id, user_id: userId, title: t.title, area: t.area, due: t.due ?? null, done_at: t.doneAt ?? null,
  moved: t.moved, created_at: t.createdAt, updated_at: new Date().toISOString(),
});
const fromRow = (r: Record<string, unknown>): Task => ({
  id: String(r.id), title: String(r.title), area: r.area as Area, due: (r.due as string) ?? undefined,
  doneAt: (r.done_at as string) ?? undefined, moved: Number(r.moved ?? 0), createdAt: String(r.created_at),
});


export function TasksProvider({ children }: { children: ReactNode }) {
  const { session, consented } = useAuth();
  const userId = session && consented ? session.user.id : null;
  const { updateOn, profile, setProfile, days } = useHeal();
  const [habitsLocal, setHabitsLocal] = useState<Habit[] | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [focusRec, setFocusRec] = useState<{ date: string; ids: string[] }>({ date: '', ids: [] });
  const [ready, setReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Habits live with About you (synced with the account) when it exists, else on the device.
  const habits = profile.me?.habits ?? habitsLocal ?? [];
  const habitsRef = useRef(habits); habitsRef.current = habits;
  const today = todayISO();

  const saveLocal = useCallback((next: Saved) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {}); }, 300);
  }, []);

  const push = useCallback((changed: Task[]) => {
    if (!userId || !supabase || !cloudReady || !changed.length) return;
    supabase.from('tasks').upsert(changed.map(t => toRow(userId, t))).then(() => {});
  }, [userId, cloudReady]);

  // Load from the device.
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(text => {
      if (!text) return;
      const s = JSON.parse(text) as Partial<Saved>;
      if (s.tasks) setTasks(s.tasks);
      if (s.focus) setFocusRec(s.focus);
      if (s.habits) setHabitsLocal(s.habits);
    }).catch(() => {}).finally(() => setReady(true));
  }, []);

  // After sign-in: merge with the cloud (quietly stays on the device if the table is not set up yet).
  useEffect(() => {
    if (!ready || !userId || !supabase) { setCloudReady(false); return; }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase!.from('tasks').select('*').eq('user_id', userId);
      if (cancelled || error) { setCloudReady(false); return; }
      setCloudReady(true);
      const remote = (data ?? []).map(fromRow);
      setTasks(local => {
        const ids = new Set(remote.map(t => t.id));
        const onlyLocal = local.filter(t => !ids.has(t.id));
        if (onlyLocal.length) supabase!.from('tasks').upsert(onlyLocal.map(t => toRow(userId, t))).then(() => {});
        return [...remote, ...onlyLocal];
      });
    })().catch(() => setCloudReady(false));
    return () => { cancelled = true; };
  }, [ready, userId]);

  const change = useCallback((fn: (ts: Task[]) => Task[], focus?: { date: string; ids: string[] }) => {
    setTasks(prev => {
      const next = fn(prev);
      const changed = next.filter(t => prev.find(p => p.id === t.id) !== t);
      push(changed);
      saveLocal({ tasks: next, focus: focus ?? focusRec, habits: habitsRef.current });
      return next;
    });
    if (focus) setFocusRec(focus);
  }, [push, saveLocal, focusRec]);

  const saveHabits = useCallback((next: Habit[]) => {
    habitsRef.current = next;
    setHabitsLocal(next);
    if (profile.me) setProfile({ ...profile, me: { ...profile.me, habits: next } });
    saveLocal({ tasks, focus: focusRec, habits: next });
  }, [profile, setProfile, saveLocal, tasks, focusRec]);

  // One habit at a time (founder, 4 Dec 2026): the waiting habit starts when the current one has had its 21 days, and a
  // habit made from a card ticks itself once that thing is done today.
  useEffect(() => {
    const promoted = promoteHabit(habits, today, new Date().toISOString());
    if (promoted) { saveHabits(promoted); return; }
    const h = activeHabit(habits, today);
    if (h?.link && linkDone(h.link, days[today]) && !(days[today]?.habitsDone ?? []).includes(h.id))
      updateOn(today, d => { d.habitsDone = [...(d.habitsDone ?? []), h.id]; });
  }, [habits, days, today, saveHabits, updateOn]);

  const setFocus = useCallback((ids: string[]) => {
    const valid = ids.filter(id => tasks.some(t => t.id === id && !t.doneAt)).slice(0, FOCUS_MAX);
    const rec = { date: todayISO(), ids: valid };
    change(ts => reschedule(ts, valid, rec.date), rec);
  }, [tasks, change]);

  // Once a day (or when the first tasks arrive), make the default pick and spread the rest out.
  useEffect(() => {
    if (!ready || focusRec.date === today || !tasks.some(t => !t.doneAt)) return;
    setFocus(defaultFocus(tasks, today));
  }, [ready, focusRec.date, today, tasks, setFocus]);

  // Catch up: to-dos finished today that were not counted yet (e.g. before 1 Nov 2026 only Myra's picks counted).
  useEffect(() => {
    const doneToday = tasks.filter(t => t.doneAt && new Date(t.doneAt).toDateString() === new Date().toDateString()).length;
    if (doneToday > (days[today]?.mind?.focusDone ?? 0)) updateOn(today, d => { d.mind.focusDone = Math.max(d.mind.focusDone ?? 0, doneToday); });
  }, [tasks, today]); // eslint-disable-line react-hooks/exhaustive-deps

  // Today's to-dos in each section, written and done, for the Clear your mind score (founder, 4 Nov 2026).
  useEffect(() => {
    const now = new Date().toDateString();
    const doneToday = (x: Task) => !!x.doneAt && new Date(x.doneAt).toDateString() === now;
    const forToday = (x: Task) => doneToday(x) || (!x.doneAt && (!x.due || x.due <= today));
    const s = Object.fromEntries((['family', 'work', 'self'] as const).map(a => [a, [tasks.filter(x => x.area === a && forToday(x)).length, tasks.filter(x => x.area === a && doneToday(x)).length]])) as Record<'family' | 'work' | 'self', [number, number]>;
    if (JSON.stringify(days[today]?.mind?.sections) !== JSON.stringify(s)) updateOn(today, d => { d.mind.sections = s; });
  }, [tasks, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<TasksState>(() => {
    const open = tasks.filter(t => !t.doneAt).sort(sortOpen);
    const focus = focusRec.date === today ? focusRec.ids.map(id => open.find(t => t.id === id)).filter((t): t is Task => !!t) : [];
    return {
      tasks, open, focus, cloudReady,
      doneToday: tasks.filter(t => t.doneAt?.startsWith(today)).length,
      add: (title, area, asked) => {
        // At most three to-dos a day in each group: a full day sends the task to the next day with room.
        const due = asked ? firstFreeDay(tasks, area, asked) : undefined;
        const t: Task = { id: newId(), title: title.trim().slice(0, 200), area, due, moved: 0, createdAt: new Date().toISOString() };
        if (!t.title) return undefined;
        // Something due today (or with no date) joins today's focus if there is room.
        const joins = (!due || due <= today) && focusRec.date === today && focusRec.ids.length < FOCUS_MAX;
        const placed = joins ? t : t.due ? t : { ...t, due: firstFreeDay(tasks, area, shiftISO(today, 1)) };
        change(ts => [...ts, placed], joins ? { date: today, ids: [...focusRec.ids, t.id] } : undefined);
        return placed.due ?? today;
      },
      habits,
      addHabit: h => {
        const next = [...habitsRef.current, { ...h, title: habitTitle(h.title).slice(0, 200), id: newId(), createdAt: new Date().toISOString() }];
        saveHabits(next);
      },
      planHabit: (h, mode = 'after') => {
        const fresh: Habit = { ...h, title: habitTitle(h.title).slice(0, 200), id: newId(), createdAt: new Date().toISOString() };
        saveHabits(planHabit(habitsRef.current, fresh, today, mode));
      },
      removeHabit: id => saveHabits(habitsRef.current.filter(h => h.id !== id)),
      tickHabit: id => updateOn(today, d => {
        const done = d.habitsDone ?? [];
        d.habitsDone = done.includes(id) ? done.filter(x => x !== id) : [...done, id];
      }),
      complete: id => {
        // Any to-do finished earns Mind points, 20 each for the first two of the day (founder, 1 Nov 2026: finishing
        // "shoes shopping" did not move the score because only Myra's two picks counted). Not twice for the same one.
        if (!tasks.find(t => t.id === id)?.doneAt) updateOn(today, d => { d.mind.focusDone = (d.mind.focusDone ?? 0) + 1; });
        change(ts => ts.map(t => t.id === id ? { ...t, doneAt: new Date().toISOString() } : t));
      },
      reopen: id => {
        const t = tasks.find(x => x.id === id);
        if (!t?.doneAt) return;
        if (t.doneAt.startsWith(today) || new Date(t.doneAt).toDateString() === new Date().toDateString()) updateOn(today, d => { d.mind.focusDone = Math.max(0, (d.mind.focusDone ?? 0) - 1); });
        change(ts => ts.map(x => x.id === id ? { ...x, doneAt: undefined } : x));
      },
      rename: (id, title) => { const v = title.trim().slice(0, 200); if (v) change(ts => ts.map(t => t.id === id ? { ...t, title: v, moved: 0 } : t)); },
      later: (id, due) => change(ts => ts.map(t => t.id === id ? { ...t, due, moved: 0 } : t),
        focusRec.ids.includes(id) ? { date: focusRec.date, ids: focusRec.ids.filter(x => x !== id) } : undefined),
      moveTo: (id, due) => change(ts => ts.map(t => t.id === id ? { ...t, due, moved: t.moved + 1 } : t),
        focusRec.ids.includes(id) ? { date: focusRec.date, ids: focusRec.ids.filter(x => x !== id) } : undefined),
      remove: id => {
        if (userId && supabase && cloudReady) supabase.from('tasks').delete().eq('id', id).then(() => {});
        change(ts => ts.filter(t => t.id !== id), { date: focusRec.date, ids: focusRec.ids.filter(x => x !== id) });
      },
      setFocus,
    };
  }, [tasks, focusRec, today, cloudReady, change, setFocus, userId, updateOn, habits, saveHabits]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTasks(): TasksState {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTasks must be used inside TasksProvider');
  return c;
}

