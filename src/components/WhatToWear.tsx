// What to wear today, by the Stylist (founder, 22 Dec 2026: "styling looks it can suggest along with wardrobe and dress
// planning for the day"; decision 0077). One folded card on Today: pick what the day holds, and the Stylist plans a look
// from your own clothes, the weather and what you wore this week. Clothes are added by photo and stay on this phone.

import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { planOutfit, readWardrobeItem } from '../lib/ai';
import { shiftISO, todayISO } from '../lib/dates';
import { tr } from '../lib/i18n';
import { useHeal } from '../lib/store';
import { useTasks } from '../lib/tasks';
import { addCloth, fetchWeather, markWorn, OCCASIONS, removeCloth, saveLook, useWardrobe, type Cloth } from '../lib/wardrobe';
import { colors } from '../theme';
import { useAttach } from './AttachPlus';
import { where } from './AirLine';
import { Button, Card, Expandable, Note } from './ui';

export function WhatToWear() {
  const { profile, day } = useHeal();
  const { open } = useTasks();
  const w = useWardrobe();
  const today = todayISO();
  const [when, setWhen] = useState<'today' | 'tomorrow'>(new Date().getHours() >= 18 ? 'tomorrow' : 'today');
  const date = when === 'today' ? today : shiftISO(today, 1);
  const saved = w.looks.find(l => l.date === date && l.when === when);
  const [picked, setOccasion] = useState<string[] | null>(null);
  const occasion = picked ?? saved?.occasion ?? [];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const byId = (id: string) => w.items.find(x => x.id === id);
  const look = saved?.ids.map(byId).filter((x): x is Cloth => !!x) ?? [];
  const wornToday = look.length > 0 && look.every(x => x.worn.includes(date));

  const add = useAttach(async img => {
    const r = await readWardrobeItem(img.data, img.media_type);
    if (r.isClothing === false) return r.note || tr('That does not look like clothing. Try one piece at a time.');
    await addCloth({ name: r.name, kind: r.kind, colour: r.colour, dress: r.dress, season: r.season }, img.uri);
    return tr('Added: {name}', { name: r.name });
  }, { hint: tr('One piece at a time, on a hanger or the bed.') });

  const plan = async (another = false) => {
    setBusy(true); setErr(null);
    try {
      let weather = 'unknown';
      try {
        const at = day.air?.lat != null && day.air?.lon != null ? { lat: day.air.lat, lon: day.air.lon } : await where();
        if (at) weather = await fetchWeather(at.lat, at.lon, when);
      } catch { /* plan without the weather */ }
      const todos = open.filter(t => (t.due ?? today) === date).map(t => t.title);
      const r = await planOutfit({
        items: w.items.map(x => ({ id: x.id, name: x.name, kind: x.kind, colour: x.colour, dress: x.dress, worn: x.worn[0] })),
        occasion, todos, weather, sex: profile.me?.sex, when, avoid: another ? saved?.ids.map(id => byId(id)?.name ?? '').filter(Boolean) : undefined,
      });
      const ids = (r.ids ?? []).filter(id => w.items.some(x => x.id === id));
      if (!ids.length) throw new Error(tr('The Stylist could not find a look. Add a few more clothes.'));
      await saveLook({ date, when, ids, why: r.why, missing: r.missing, occasion });
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr('Could not plan a look right now. Try again.'));
    } finally { setBusy(false); }
  };

  const status = w.items.length === 0 ? tr('Add your clothes to start')
    : look.length ? look.map(x => x.name).join(' · ')
    : when === 'tomorrow' ? tr('Plan tomorrow\'s look') : tr('Plan today\'s look');

  return (
    <Card>
      <Expandable icon="shirt-outline" title={tr('What to wear')} status={status}>
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['today', 'tomorrow'] as const).map(k => (
              <Chip key={k} on={when === k} label={k === 'today' ? tr('Today') : tr('Tomorrow')} onPress={() => setWhen(k)} />
            ))}
          </View>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{tr('What is on?')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {OCCASIONS.map(o => (
              <Chip key={o} on={occasion.includes(o)} label={tr(o)} onPress={() => setOccasion(occasion.includes(o) ? occasion.filter(x => x !== o) : [...occasion, o])} />
            ))}
          </View>

          {look.length ? (
            <View style={{ gap: 8 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {look.map(x => <Piece key={x.id} c={x} />)}
              </ScrollView>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '600' }}>{saved!.why}</Text>
              {saved!.missing ? <Note>{tr('Would help: {what}', { what: saved!.missing })}</Note> : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}><Button kind="plain" title={busy ? tr('Thinking…') : tr('Another look')} onPress={() => plan(true)} disabled={busy} /></View>
                {when === 'today' ? (
                  <View style={{ flex: 1 }}><Button title={wornToday ? tr('Worn ✓') : tr('Wearing this')} onPress={() => markWorn(look.map(x => x.id), date)} disabled={wornToday} /></View>
                ) : null}
              </View>
            </View>
          ) : w.items.length ? (
            <Button title={busy ? tr('Thinking…') : when === 'tomorrow' ? tr('Plan tomorrow\'s look') : tr('Plan today\'s look')} onPress={() => plan()} disabled={busy} />
          ) : (
            <Note>{tr('Snap a few clothes you like. The Stylist plans looks only from your own wardrobe.')}</Note>
          )}
          {err ? <Text style={{ color: colors.insight, fontSize: 13 }}>{err}</Text> : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 }}>
            <Pressable onPress={() => setShowAll(v => !v)} style={{ flex: 1 }} hitSlop={6} accessibilityRole="button">
              <Text style={{ color: colors.ink, fontWeight: '600' }}>{tr('Your wardrobe · {n}', { n: w.items.length })}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{tr('Kept on this phone only')}</Text>
            </Pressable>
            {add.button}
          </View>
          {add.status}
          {showAll && w.items.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {w.items.map(x => <Piece key={x.id} c={x} onRemove={() => removeCloth(x.id)} />)}
            </View>
          ) : null}
        </View>
      </Expandable>
    </Card>
  );
}

function Piece({ c, onRemove }: { c: Cloth; onRemove?: () => void }) {
  return (
    <View style={{ width: 84, gap: 4 }}>
      <View style={{ width: 84, height: 84, borderRadius: 14, backgroundColor: colors.field, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {c.thumb ? <Image source={{ uri: c.thumb }} style={{ width: 84, height: 84 }} /> : <Ionicons name="shirt-outline" size={30} color={colors.muted} />}
        {onRemove ? (
          <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel={tr('Remove')} style={{ position: 'absolute', top: 4, right: 4 }}>
            <Ionicons name="close-circle" size={20} color={colors.ink} />
          </Pressable>
        ) : null}
      </View>
      <Text numberOfLines={2} style={{ color: colors.ink, fontSize: 12 }}>{c.name}</Text>
    </View>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1, borderColor: on ? colors.ink : colors.line, backgroundColor: on ? colors.field : 'transparent' }}>
      <Text style={{ color: colors.ink, fontWeight: on ? '700' : '500', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}
