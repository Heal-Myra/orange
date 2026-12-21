// Phone reminders at the switch-overs of the person's usual day (founder, 22 Oct 2026): five minutes before each
// change (reaching office, tea break, lunch, the drive home, family time…), ONE fitting nudge: the next Work to-do at
// office moments, the next Family to-do at family time, "snap your lunch" at meals. Each to-do is used once, the
// next one goes with the next moment. Local notifications only: nothing leaves the phone.
// Re-planned whenever the app opens, the to-do list changes or the usual day changes. iPhone app only.

import { useEffect } from 'react';
import { router } from 'expo-router';
import { AppState, Platform } from 'react-native';
import { useHeal } from '../lib/store';
import { useTasks, type Task } from '../lib/tasks';
import { itemsFor, LEAD_MINUTES, type RoutineItem } from '../lib/routine';
import { habitsToday } from '../lib/habits';
import { lang, tr } from '../lib/i18n';
import { todayISO } from '../lib/dates';
import { optional } from '../lib/native';
import { WEIGHT_NUDGE, usesScale, weighedOn } from '../lib/weightNudge';
import { SLOTS, needsNudge, type Slot } from '../lib/missedMeal';
import { measureDue } from '../lib/measure';
import { SPACES, againOn } from '../lib/spaces';
import { careItem, careRows } from '../lib/selfcare';

// Arrived with build 7; older installed builds simply schedule nothing.
let N: typeof import('expo-notifications') | null = null;
N = optional(['ExpoNotificationsEmitter', 'ExpoNotificationScheduler', 'ExpoNotificationPermissionsModule'], () => require('expo-notifications'));

const at = (day: Date, hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); const d = new Date(day); d.setHours(h, m - LEAD_MINUTES, 0, 0); return d; };

/** The nudge for one moment, taking the next unused to-do of the right group when it needs one. */
export function nudgeFor(it: RoutineItem, take: (area: Task['area']) => Task | undefined, morning: boolean, fasting = false): string {
  const task = (area: Task['area'], prefix: string) => { const t = take(area); return t ? `${prefix}: ${t.title}` : null; };
  switch (it.kind) {
    case 'work': return task('work', tr('Work')) ?? tr('Start with the one task that matters most today.');
    case 'break': return task('work', tr('Work')) ?? tr('Drink a glass of water.');
    case 'commute': return morning ? (task('work', tr('Work')) ?? tr('Plan the first task for when you arrive.')) : tr('Listen to something you can learn from.');
    case 'family': return task('family', tr('Family')) ?? tr('Put the phone away and be with your family.');
    case 'meal': return fasting ? tr('Fasting today: a glass of water instead.') : tr('Snap your {meal} in Food before eating.', { meal: it.what.toLowerCase() });
    case 'exercise': case 'walk': return tr('Time for {what}.', { what: it.what.toLowerCase() });
    case 'sport': return tr('Enjoy {what}. Drink water after.', { what: it.what.toLowerCase() });
    case 'learning': return tr('Read today\'s Daily Wisdom slowly.');
    case 'wake': return tr('Good morning. Write four gratitudes and plan your day.');
    case 'reading': return tr('Read today\'s Daily Wisdom slowly.');
    case 'sleep': return tr('Lie down for Yoga Nidra in Happy Orange, then sleep.');
    default: return task('self', tr('Better me')) ?? tr('One small step for yourself.');
  }
}

export function ReminderScheduler() {
  const { profile, days } = useHeal();
  const dayStart = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); })();
  const weighed = weighedOn(days[todayISO()], dayStart);
  const scale = usesScale(days);
  const fastingToday = !!days[todayISO()]?.fasting;
  const { open, habits } = useTasks();
  const doneToday = days[todayISO()]?.habitsDone ?? [];
  const doneKey = doneToday.join(',');
  const routine = profile.me?.routine;
  const fastUntil = days[todayISO()]?.infoFast?.ended ? undefined : days[todayISO()]?.infoFast?.until; // information fast end (31 Oct 2026)
  // Missed-meal nudges (10 Nov 2026): today's, only for a meal still not logged or skipped; tomorrow's always planned.
  const todayLog = days[todayISO()];
  const mealsToday = (['lunch', 'dinner'] as Slot[]).filter(s => needsNudge(todayLog, s)).join(',');
  const measureToday = measureDue(days, todayISO()); // Measure day, the 1st of the month at 9 am (13 Nov 2026)
  // Spaces (decision 0055): at 10 am on the day an after photo is due, one gentle nudge.
  const spaces = profile.me?.spaces ?? {};
  const spacesOn = !!profile.me; // Spaces lives with About you
  // The Stylist (decision 0077): 9 am on the day a weekly or monthly self-care item falls due, and for a booking the
  // evening before (7 pm) and an hour before.
  const careDue = careRows(profile.selfCare, todayISO()).filter(r => r.item.rhythm !== 'daily' && !r.booking && r.dueOn)
    .map(r => `${r.item.id}@${r.dueOn}`).join(',');
  const careBooked = (profile.selfCare?.bookings ?? []).filter(b => Date.parse(b.at) > Date.now()).map(b => `${b.item}@${b.at}@${b.salon ?? ''}`).join(',');
  const spacesDue = SPACES.flatMap(x => (spaces[x.id] ? [`${x.id}@${againOn(spaces[x.id]!)}`] : [])).join(',');

  useEffect(() => {
    if (!N) return;
    const Notif = N;
    let cancelled = false;
    const plan = async () => {
      const perm = await Notif.getPermissionsAsync();
      let granted = perm.granted;
      if (!granted && perm.canAskAgain) granted = (await Notif.requestPermissionsAsync()).granted;
      if (!granted || cancelled) return;
      await Notif.cancelAllScheduledNotificationsAsync();
      // Each to-do is used once; the next moment gets the next one (oldest due first, as on the list).
      const queues: Record<string, Task[]> = { work: [], family: [], self: [] };
      for (const t of open) queues[t.area]?.push(t);
      const take = (area: Task['area']) => queues[area]?.shift();
      const now = Date.now(), horizon = now + 26 * 3600 * 1000;
      if (fastUntil && Date.parse(fastUntil) > now + 30_000) {
        await Notif.scheduleNotificationAsync({
          content: { title: tr('Information fast complete'), body: tr('Well done. Come back to the world gently, one app at a time.'), data: { kind: 'fast', lang: lang() } },
          trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: new Date(fastUntil) },
        });
      }
      for (const cd of careDue ? careDue.split(',') : []) {
        const [cid, on] = cd.split('@');
        const item = careItem(cid); if (!item) continue;
        let when = new Date(`${on}T09:00:00`);
        if (when.getTime() < now) { when = new Date(); when.setHours(9, 0, 0, 0); if (when.getTime() <= now + 30_000) when.setDate(when.getDate() + 1); }
        await Notif.scheduleNotificationAsync({
          content: { title: tr('Self-care'), body: item.where === 'salon' ? tr('{name} is due. Book it in one tap.', { name: tr(item.name) }) : tr('{name} is due today.', { name: tr(item.name) }), data: { kind: 'care', id: cid, lang: lang() } },
          trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
        });
        if (cancelled) return;
      }
      for (const cb of careBooked ? careBooked.split(',') : []) {
        const [cid, iso, salonName] = cb.split('@');
        const item = careItem(cid); if (!item) continue;
        const appt = new Date(iso);
        const time = appt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
        const eve = new Date(appt); eve.setDate(eve.getDate() - 1); eve.setHours(19, 0, 0, 0);
        const hour = new Date(appt.getTime() - 3600_000);
        for (const [when, body] of [
          [eve, tr('Tomorrow {time}: {name}{at}.', { time, name: tr(item.name), at: salonName ? ` · ${salonName}` : '' })],
          [hour, tr('In one hour: {name}{at}.', { name: tr(item.name), at: salonName ? ` · ${salonName}` : '' })],
        ] as [Date, string][]) {
          if (when.getTime() <= now + 30_000) continue;
          await Notif.scheduleNotificationAsync({
            content: { title: tr('Self-care'), body, data: { kind: 'care', id: cid, lang: lang() } },
            trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
          });
          if (cancelled) return;
        }
      }
      for (const offset of [0, 1]) {
        const day = new Date(); day.setDate(day.getDate() + offset);
        if (day.getDate() === 1 && (offset === 1 || measureToday)) {
          const when = new Date(day); when.setHours(9, 0, 0, 0);
          if (when.getTime() > now + 30_000 && when.getTime() <= horizon) {
            await Notif.scheduleNotificationAsync({
              content: { title: 'Happy Orange', body: tr('Measure day: waist and hips, one minute with a tape.'), data: { kind: 'measure', lang: lang() } },
              trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
            });
            if (cancelled) return;
          }
        }
        for (const slot of ['lunch', 'dinner'] as Slot[]) {
          if (offset === 0 && !mealsToday.split(',').includes(slot)) continue;
          const [h, m] = SLOTS[slot].nudge.split(':').map(Number);
          const when = new Date(day); when.setHours(h, m, 0, 0);
          if (when.getTime() <= now + 30_000 || when.getTime() > horizon) continue;
          await Notif.scheduleNotificationAsync({
            content: { title: 'Happy Orange', body: slot === 'lunch' ? tr('Lunch not logged yet. Snap it, or say skipped.') : tr('Dinner not logged yet. Snap it, or say skipped.'), data: { kind: 'meal-missed', lang: lang() } },
            trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
          });
          if (cancelled) return;
        }
        // No weight by 3 pm (founder, 25 Oct 2026): the Withings app sends weighings to Apple Health only when it runs.
        if (scale && !(offset === 0 && weighed)) {
          const [h, m] = WEIGHT_NUDGE.split(':').map(Number);
          const when = new Date(day); when.setHours(h, m, 0, 0);
          if (when.getTime() > now + 30_000 && when.getTime() <= horizon) {
            await Notif.scheduleNotificationAsync({
              content: { title: tr('Weight'), body: tr('No weight today yet. Open the Withings app once to sync it.'), data: { kind: 'weight', lang: lang() } },
              trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
            });
            if (cancelled) return;
          }
        }
        // Habits at their time (founder, 23 Oct 2026), five minutes early like the rest.
        for (const h of habitsToday(habits, day)) {
          if (!h.at || (offset === 0 && doneToday.includes(h.id))) continue;
          const when = at(day, h.at);
          if (when.getTime() <= now + 30_000 || when.getTime() > horizon) continue;
          await Notif.scheduleNotificationAsync({
            content: { title: tr('Habit'), body: `${h.at} · ${h.title}`, data: { kind: 'habit', lang: lang() } },
            trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
          });
          if (cancelled) return;
        }
        // Spaces week nudges (founder, 10 Nov 2026): Saturday 10 am a home space, Friday 4 pm the office desk.
        if (spacesOn && (day.getDay() === 6 || day.getDay() === 5)) {
          const when = new Date(day); when.setHours(day.getDay() === 6 ? 10 : 16, 0, 0, 0);
          if (when.getTime() > now + 30_000 && when.getTime() <= horizon) {
            await Notif.scheduleNotificationAsync({
              content: { title: tr('Spaces'), body: day.getDay() === 6 ? tr('Weekend fix: one small change at home.') : tr('Friday desk check: snap it before you leave.'), data: { kind: 'space', id: day.getDay() === 6 ? '' : 'desk', lang: lang() } },
              trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
            });
            if (cancelled) return;
          }
        }
        for (const sd of spacesDue ? spacesDue.split(',') : []) {
          const [sid, on] = sd.split('@');
          const when = new Date(day); when.setHours(10, 0, 0, 0);
          const iso = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}-${String(when.getDate()).padStart(2, '0')}`;
          if (iso !== on || when.getTime() <= now + 30_000 || when.getTime() > horizon) continue;
          const name = tr(SPACES.find(x => x.id === sid)?.name ?? 'Kitchen').toLowerCase();
          await Notif.scheduleNotificationAsync({
            content: { title: tr('Spaces'), body: tr('A week has passed. Snap your {space} again.', { space: name }), data: { kind: 'space', id: sid, lang: lang() } },
            trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
          });
          if (cancelled) return;
        }
        for (const it of itemsFor(routine ?? [], day)) {
          const when = at(day, it.at);
          if (when.getTime() <= now + 30_000 || when.getTime() > horizon) continue;
          const body = nudgeFor(it, take, when.getHours() < 12, offset === 0 && fastingToday);
          await Notif.scheduleNotificationAsync({
            content: { title: it.what, body, data: { kind: it.kind, lang: lang() } },
            trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: when },
          });
          if (cancelled) return;
        }
      }
    };
    plan().catch(() => { /* reminders are a bonus; never break the app */ });
    // Tapping the bedtime reminder opens the guided Yoga Nidra (founder, 22 Oct 2026).
    let tap: { remove: () => void } | null = null;
    try {
      tap = Notif.addNotificationResponseReceivedListener(r => {
        const kind = (r.notification.request.content.data as { kind?: string } | undefined)?.kind;
        if (kind === 'sleep') router.push('/yoga-nidra');
        else if (kind === 'measure') router.navigate({ pathname: '/body', params: { card: 'body', at: String(Date.now()) } });
        else if (kind === 'meal-missed') router.navigate({ pathname: '/body', params: { card: 'food', at: String(Date.now()) } });
        else if (kind === 'space') router.push({ pathname: '/spaces', params: { id: String((r.notification.request.content.data as { id?: string }).id ?? '') } });
        else if (kind === 'care') router.navigate({ pathname: '/body', params: { card: 'face', at: String(Date.now()) } });
        else if (kind === 'weight') router.navigate({ pathname: '/body', params: { card: 'body', at: String(Date.now()) } });
      });
    } catch { tap = null; }
    const sub = AppState.addEventListener('change', s => { if (s === 'active') plan().catch(() => {}); });
    return () => { cancelled = true; sub.remove(); tap?.remove(); };
  }, [routine, open, fastingToday, habits, doneKey, weighed, scale, fastUntil, mealsToday, spacesDue, spacesOn, measureToday, careDue, careBooked]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
