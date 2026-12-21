// Self-care, by the Stylist (founder, 22 Dec 2026; decision 0077): one folded row inside Face & beauty. Open, it shows
// what needs attention every day, every week or two and every month, with a tick for each; salon items can be booked.

import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { CARE_ITEMS, RHYTHMS, careRows, careStatus, starterItems, type CareRow, type SelfCareState } from '../lib/selfcare';
import { todayISO } from '../lib/dates';
import { useHeal } from '../lib/store';
import { tr } from '../lib/i18n';
import { colors } from '../theme';
import { Button, Expandable, Note, s } from './ui';

const shortDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function SelfCare() {
  const { profile, setProfile, day, date, update } = useHeal();
  const today = todayISO();
  const isToday = date === today;
  const state: SelfCareState = profile.selfCare ?? { items: starterItems(profile.me?.sex) };
  const [edit, setEdit] = useState(false);
  const rows = careRows(state, date, day.careDone ?? []);
  const st = careStatus(rows);
  const save = (next: SelfCareState) => setProfile({ ...profile, selfCare: next });
  const setItem = (id: string, patch: Partial<SelfCareState['items'][number]>) => {
    const items = state.items.some(x => x.id === id) ? state.items.map(x => (x.id === id ? { ...x, ...patch } : x)) : [...state.items, { id, on: false, ...patch }];
    save({ ...state, items });
  };
  const tickDaily = (id: string) => update(d => { const done = d.careDone ?? []; d.careDone = done.includes(id) ? done.filter(x => x !== id) : [...done, id]; });
  const doneNow = (r: CareRow) => setItem(r.item.id, { last: r.doneToday ? undefined : date });

  const late = rows.some(r => r.item.rhythm !== 'daily' && !r.booking && (r.daysLeft ?? 1) < 0);
  return (
    <Expandable icon="cut-outline" title={tr('Self-care')} status={state.setUp ? tr(st.text, st.vars && { ...st.vars, name: tr(String(st.vars.name ?? "")) }) : tr('Choose your self-care')}
      statusColor={state.setUp && late ? colors.insight : undefined}>
      {!state.setUp || edit ? (
        <View style={{ gap: 10 }}>
          <Note>{tr('The Stylist keeps your self-care on time. Choose what you do and how often.')}</Note>
          {RHYTHMS.map(g => (
            <View key={g.id} style={{ gap: 2 }}>
              <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginTop: 4 }}>{tr(g.label).toUpperCase()}</Text>
              {CARE_ITEMS.filter(c => c.rhythm === g.id).map(c => {
                const set = state.items.find(x => x.id === c.id);
                const on = !!set?.on, every = set?.every ?? c.every;
                return (
                  <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                    <Pressable onPress={() => setItem(c.id, { on: !on })} accessibilityRole="checkbox" accessibilityState={{ checked: on }} hitSlop={6}>
                      <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={colors.ink} />
                    </Pressable>
                    <Text style={{ fontSize: 16 }}>{c.icon}</Text>
                    <Text style={{ flex: 1, color: colors.ink, fontSize: 15 }}>{tr(c.name)}</Text>
                    {on && c.rhythm !== 'daily' ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Pressable onPress={() => setItem(c.id, { every: Math.max(3, every - (every > 14 ? 7 : 1)) })} hitSlop={6}><Ionicons name="remove-circle-outline" size={22} color={colors.muted} /></Pressable>
                        <Text style={{ color: colors.ink, fontSize: 13, minWidth: 56, textAlign: 'center' }}>{tr('{n} days', { n: every })}</Text>
                        <Pressable onPress={() => setItem(c.id, { every: Math.min(90, every + (every >= 14 ? 7 : 1)) })} hitSlop={6}><Ionicons name="add-circle-outline" size={22} color={colors.muted} /></Pressable>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginTop: 4 }}>{tr('YOUR SALON')}</Text>
          <TextInput style={s.input} value={state.salon?.name ?? ''} placeholder={tr('Salon name')} placeholderTextColor={colors.muted}
            onChangeText={t => save({ ...state, salon: { name: t, phone: state.salon?.phone ?? '' } })} />
          <TextInput style={s.input} value={state.salon?.phone ?? ''} placeholder={tr('Phone or WhatsApp number')} placeholderTextColor={colors.muted} keyboardType="phone-pad"
            onChangeText={t => save({ ...state, salon: { name: state.salon?.name ?? '', phone: t } })} />
          <Button title={tr('Done')} onPress={() => { save({ ...state, setUp: true }); setEdit(false); }} />
        </View>
      ) : (
        <View style={{ gap: 2 }}>
          {RHYTHMS.map(g => {
            const list = rows.filter(r => r.item.rhythm === g.id);
            if (!list.length) return null;
            return (
              <View key={g.id}>
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginTop: 8 }}>{tr(g.label).toUpperCase()}</Text>
                {list.map(r => <Row key={r.item.id} r={r} isToday={isToday} onTick={() => (r.item.rhythm === 'daily' ? tickDaily(r.item.id) : doneNow(r))} />)}
              </View>
            );
          })}
          <Pressable onPress={() => setEdit(true)} hitSlop={8} style={{ paddingTop: 8 }}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>{tr('Change your self-care')}</Text>
          </Pressable>
        </View>
      )}
    </Expandable>
  );
}

function Row({ r, onTick, isToday }: { r: CareRow; onTick: () => void; isToday: boolean }) {
  const daily = r.item.rhythm === 'daily';
  const sub = daily ? tr(r.item.tip)
    : r.booking ? tr('Booked · {when}', { when: when(r.booking.at) })
    : r.doneToday ? tr('Done today · next {d}', { d: shortDate(r.dueOn!) })
    : r.daysLeft === -1 ? tr('Every {n} days · a day late', { n: r.every })
    : (r.daysLeft ?? 0) < 0 ? tr('Every {n} days · {d} days late', { n: r.every, d: -(r.daysLeft ?? 0) })
    : r.daysLeft === 0 ? tr('Every {n} days · due today', { n: r.every })
    : r.set.last ? tr('Every {n} days · last {l} · due {d}', { n: r.every, l: shortDate(r.set.last), d: shortDate(r.dueOn!) })
    : tr('Every {n} days · tap ✓ when done', { n: r.every });
  const lateish = !daily && !r.booking && !r.doneToday && (r.daysLeft ?? 1) <= 2;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.line }}>
      <Text style={{ fontSize: 18 }}>{r.item.icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '600' }}>{tr(r.item.name)}</Text>
        <Text style={{ color: lateish ? colors.insight : colors.muted, fontSize: 13 }}>{sub}</Text>
      </View>
      {r.item.where === 'salon' && !r.booking && !r.doneToday && isToday ? (
        <Pressable onPress={() => router.push({ pathname: '/book-care', params: { item: r.item.id } })} accessibilityRole="button"
          style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 99, backgroundColor: colors.surface }}>
          <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13 }}>{tr('Book')}</Text>
        </Pressable>
      ) : null}
      {isToday ? (
        <Pressable onPress={onTick} accessibilityRole="checkbox" accessibilityState={{ checked: r.doneToday }} hitSlop={6}>
          <Ionicons name={r.doneToday ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={r.doneToday ? colors.good : colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
