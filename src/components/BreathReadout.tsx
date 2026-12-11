// The breath readout (founder, 11 Dec 2026: "side by side instruction or readout of every breath so user can time it"):
// the word ("Breathe in"), the count beside it (1, 2, 3, 4), and under it the part of the body filling or emptying:
// belly → chest → collarbones breathing in, the reverse breathing out. Quick breaths show "7 / 20" instead.

import { Text, View } from 'react-native';
import { tr } from '../lib/i18n';
import { LAYERS } from '../lib/breathCoach';

export function BreathReadout({ word, since, count, layers, n, of, pal }: {
  word: string; since: number; count?: number; layers?: 'in' | 'out'; n?: number; of?: number;
  pal: { ink: string; muted: string; accent: string };
}) {
  const sec = count ? Math.min(count, Math.floor(Math.max(0, since)) + 1) : 0;
  const order = layers === 'out' ? [...LAYERS].reverse() : [...LAYERS];
  const at = count && layers ? Math.min(2, Math.floor((Math.max(0, since) / count) * 3)) : -1;
  return (
    <View style={{ alignItems: 'center', marginTop: 26, paddingHorizontal: 24, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 14 }}>
        <Text style={{ color: pal.ink, fontSize: 26, fontWeight: '600', textAlign: 'center' }}>{word}</Text>
        {count ? <Text style={{ color: pal.accent, fontSize: 34, fontWeight: '700', fontVariant: ['tabular-nums'], minWidth: 24 }}>{sec}</Text> : null}
        {n && of ? <Text style={{ color: pal.accent, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{n} / {of}</Text> : null}
      </View>
      {layers && count ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          {order.map((l, k) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: k === at ? pal.accent : pal.muted, fontSize: 16, fontWeight: k === at ? '700' : '400', opacity: k <= at ? 1 : 0.5 }}>{tr(l)}</Text>
              {k < 2 ? <Text style={{ color: pal.muted, fontSize: 14, opacity: 0.5 }}>→</Text> : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
