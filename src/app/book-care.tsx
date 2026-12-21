// Book with your salon, by the Stylist (founder, 22 Dec 2026: "Agent shall be able to make appointments and send
// reminders"; decision 0077). Happy Orange cannot book inside a salon's own system, so the Stylist does everything up to
// the last tap: picks a good time, writes the message, opens WhatsApp or the phone, and once the salon says yes, saves the
// booking and reminds you the evening before and an hour before. Calendar entries need the next app version.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { Button, Card, Note, Screen, s } from '../components/ui';
import { careItem, careRows, starterItems, waNumber, type Booking } from '../lib/selfcare';
import { isoDate, todayISO } from '../lib/dates';
import { tr } from '../lib/i18n';
import { useHeal } from '../lib/store';
import { colors } from '../theme';

const HOURS = [10, 12, 15, 17, 19];
const hourLabel = (h: number) => new Date(2000, 0, 1, h).toLocaleTimeString('en-IN', { hour: 'numeric' });
const dayLabel = (d: Date, i: number) => (i === 0 ? tr('Today') : i === 1 ? tr('Tomorrow') : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }));

export default function BookCare() {
  const { item: id } = useLocalSearchParams<{ item?: string }>();
  const { profile, setProfile } = useHeal();
  const item = careItem(String(id ?? 'haircut')) ?? careItem('haircut')!;
  const state = profile.selfCare ?? { items: starterItems(profile.me?.sex) };
  const row = careRows(state, todayISO()).find(r => r.item.id === item.id);
  const [salon, setSalon] = useState(state.salon?.name ?? '');
  const [phone, setPhone] = useState(state.salon?.phone ?? '');
  const days = useMemo(() => Array.from({ length: 8 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; }), []);
  // Start on the due day (or tomorrow if it is already due), at 10 am.
  const startIdx = Math.min(7, Math.max(1, row?.daysLeft ?? 1));
  const [dayIdx, setDayIdx] = useState(startIdx);
  const [hour, setHour] = useState(10);
  const at = new Date(days[dayIdx]); at.setHours(hour, 0, 0, 0);
  const whenText = `${at.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}, ${hourLabel(hour)}`;
  const first = profile.me?.name?.split(' ')[0];
  const auto = tr('Hello {salon}, can I book a {item} on {when}?', { salon: salon.split(',')[0].trim(), item: tr(item.name).toLowerCase(), when: whenText }).replace(' ,', ',')
    + (first ? ` – ${first}` : '');
  const [edited, setEdited] = useState<string | null>(null);
  const msg = edited ?? auto;
  const [opened, setOpened] = useState<string | null>(null);

  const keepSalon = () => { if (salon.trim() || phone.trim()) setProfile({ ...profile, selfCare: { ...state, salon: { name: salon.trim(), phone: phone.trim() } } }); };
  const whatsapp = async () => {
    keepSalon();
    const n = waNumber(phone);
    const url = `https://wa.me/${n}?text=${encodeURIComponent(msg)}`;
    const ok = await Linking.openURL(url).then(() => true).catch(() => false);
    setOpened(ok ? tr('When the salon says yes, tap Booked.') : tr('Could not open WhatsApp on this phone.'));
  };
  const call = async () => {
    keepSalon();
    const ok = await Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`).then(() => true).catch(() => false);
    setOpened(ok ? tr('When the salon says yes, tap Booked.') : tr('Could not start a call on this device.'));
  };
  const booked = () => {
    const b: Booking = { id: Date.now().toString(36), item: item.id, at: at.toISOString(), salon: salon.trim() || undefined };
    const bookings = [...(state.bookings ?? []).filter(x => x.at >= new Date(Date.now() - 30 * 86400000).toISOString()), b];
    setProfile({ ...profile, selfCare: { ...state, salon: salon.trim() || phone.trim() ? { name: salon.trim(), phone: phone.trim() } : state.salon, bookings } });
    router.back();
  };
  const hasPhone = phone.replace(/\D/g, '').length >= 8;

  return (
    <Screen noBanner>
      <Card>
        <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '700' }}>{item.icon} {tr(item.name)}</Text>
        {row?.set.last ? <Note>{tr('Last on {d}, every {n} days.', { d: new Date(row.set.last + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), n: row.every })}</Note> : null}
        <TextInput style={s.input} value={salon} onChangeText={setSalon} placeholder={tr('Salon name')} placeholderTextColor={colors.muted} />
        <TextInput style={s.input} value={phone} onChangeText={setPhone} placeholder={tr('Phone or WhatsApp number')} placeholderTextColor={colors.muted} keyboardType="phone-pad" />
      </Card>
      <Card>
        <Text style={{ color: colors.muted, fontSize: 13 }}>{tr('When?')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {days.map((d, i) => <Chip key={isoDate(d)} on={i === dayIdx} label={dayLabel(d, i)} onPress={() => { setDayIdx(i); setEdited(null); }} />)}
        </View>
        <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 2 }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {HOURS.map(h => <Chip key={h} on={h === hour} label={hourLabel(h)} onPress={() => { setHour(h); setEdited(null); }} />)}
        </View>
      </Card>
      <Card>
        <Text style={{ color: colors.muted, fontSize: 13 }}>{tr('Myra wrote this for you')}</Text>
        <TextInput style={[s.input, { minHeight: 96, textAlignVertical: 'top' }]} multiline value={msg} onChangeText={setEdited} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button title={tr('WhatsApp')} onPress={whatsapp} disabled={!hasPhone} /></View>
          <View style={{ flex: 1 }}><Button kind="plain" title={tr('Call')} onPress={call} disabled={!hasPhone} /></View>
        </View>
        {!hasPhone ? <Note>{tr('Add the salon\'s number to send or call.')}</Note> : null}
        {opened ? <Text style={{ color: colors.insight, fontSize: 14 }}>{opened}</Text> : null}
        <Button kind="insight" title={tr('Booked for {when}', { when: whenText })} onPress={booked} />
        <Note>{tr('Myra reminds you the evening before and an hour before.')}</Note>
      </Card>
    </Screen>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1, borderColor: on ? colors.ink : colors.line, backgroundColor: on ? colors.field : 'transparent' }}>
      <Text style={{ color: colors.ink, fontWeight: on ? '700' : '500', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}
