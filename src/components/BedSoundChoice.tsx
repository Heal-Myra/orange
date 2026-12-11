// "Background sound" chooser (founder, 11 Dec 2026). Open with ten sounds and silence until the person has chosen once;
// after that one small row ("🌳 Forest · Change") that opens again on tap. The choice is remembered for every session.

import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { tr } from '../lib/i18n';
import { BEDS, bed, useBedSound, type BedId } from '../lib/bedSound';

export interface BedPalette { ink: string; muted: string; accent: string; chip: string }

export function BedSoundChoice({ pal, onPick, startOpen }: { pal: BedPalette; onPick?: (id: BedId) => void; startOpen?: boolean }) {
  const { id, ready, choose } = useBedSound();
  const [open, setOpen] = useState(!!startOpen);
  if (!ready) return null;
  const pick = (v: BedId) => { choose(v); onPick?.(v); setOpen(false); };
  if (id && !open) {
    const b = bed(id);
    return (
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={tr('Change background sound')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <Text style={{ fontSize: 18 }}>{b.icon}</Text>
        <Text style={{ color: pal.muted, fontSize: 15 }}>{tr('Background')}: <Text style={{ color: pal.ink, fontWeight: '600' }}>{tr(b.name)}</Text></Text>
        <Text style={{ color: pal.accent, fontSize: 15, fontWeight: '700' }}>· {tr('Change')}</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: pal.ink, fontSize: 16, fontWeight: '600' }}>{id ? tr('Background sound') : tr('Choose a background sound')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {BEDS.map(b => (
          <Pressable key={b.id} onPress={() => pick(b.id)} accessibilityRole="button" accessibilityState={{ selected: b.id === id }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 99, backgroundColor: pal.chip, borderWidth: b.id === id ? 2 : 0, borderColor: pal.accent }}>
            <Text style={{ fontSize: 16 }}>{b.icon}</Text>
            <Text style={{ color: pal.ink, fontSize: 14, fontWeight: b.id === id ? '700' : '400' }}>{tr(b.name)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ color: pal.muted, fontSize: 12 }}>{tr('Kept for every session until you change it.')}</Text>
    </View>
  );
}
