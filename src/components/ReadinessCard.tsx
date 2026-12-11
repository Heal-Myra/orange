// Readiness card (founder, 11 Dec 2026; decision 0071): the first card under the Body gauge, Oura style. A thin big
// number with its result word, the four parts as thin bars with what each saw against the person's own usual, and
// Myra's one line about what kind of day the body is ready for. Its own number: not part of the Body score.

import { Text, View } from 'react-native';
import { useHealth } from './HealthSync';
import { Anchor, BigNum, Card, CardHead, Serif, s } from './ui';
import { tr } from '../lib/i18n';
import { MIN_NIGHTS, readinessOf, readyLine } from '../lib/readiness';
import { band } from '../lib/scoring';
import { useHeal } from '../lib/store';
import { colors, glass } from '../theme';

export function ReadinessCard() {
  const { days, date, day } = useHeal();
  const { connected } = useHealth();
  const r = readinessOf(days, date);
  // Nothing from a watch or ring last night: no card (the Sleep card already asks for sleep).
  if (!r && (!connected || day.sleep.hours == null || day.sleep.source === 'Typed in')) return null;
  return (
    <Anchor id="readiness">
      <Card>
        <CardHead icon="pulse-outline" title={tr('Readiness')} status={r ? tr(band(r.score)) : tr('Learning your usual')} band={r ? band(r.score) : undefined}
          right={<Text style={{ color: colors.muted, fontSize: 13 }}>{tr('This morning')}</Text>} />
        {r ? (
          <>
            <View style={{ marginTop: 14 }}><BigNum value={r.score} size={56} /></View>
            <View style={{ gap: 12, marginTop: 10 }}>
              {r.parts.map(p => (
                <View key={p.id} style={{ gap: 6 }}>
                  <View style={s.headingRow}>
                    <Text style={s.meterLabel}>{tr(p.label)}</Text>
                    <Text style={s.meterRight}>{tr(p.text, p.vars)}</Text>
                  </View>
                  <View style={s.track}>
                    {p.value != null ? <View style={[s.fill, { width: `${Math.round(p.value * 100)}%`, backgroundColor: glass.trackFill }]} /> : null}
                  </View>
                </View>
              ))}
            </View>
            <View style={{ borderTopWidth: 1, borderTopColor: colors.line, marginTop: 16, paddingTop: 12 }}>
              <Serif size={21}>{tr(readyLine(r))}</Serif>
            </View>
          </>
        ) : (
          <Text style={[s.note, { marginTop: 12 }]}>{tr('Readiness starts after {n} nights with your watch, so it can learn your usual.', { n: MIN_NIGHTS })}</Text>
        )}
      </Card>
    </Anchor>
  );
}
