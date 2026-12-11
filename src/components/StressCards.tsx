// Physical stress (Body) and mental stress (Mind), founder 11 Dec 2026, decision 0072. Both read the same day of
// heart rate and steps; movement decides which card a raised heart belongs to. Oura style: card header with the result
// word, a thin big number, the day as small bars from 6 am to 10 pm, and Myra's line.

import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Anchor, BigNum, Card, CardHead, Serif, Tile, s } from './ui';
import { tr } from '../lib/i18n';
import { readinessOf } from '../lib/readiness';
import { FIT_WORD, calmBand, calmLine, effortAim, effortFit, effortLine, hm, slotTime, stressDay, type SlotKind, type StressDay } from '../lib/stress';
import { useHeal } from '../lib/store';
import { colors, glass, statusColor } from '../theme';

const GREEN = statusColor('Flourishing'), BLUE = statusColor('Balanced'), AMBER = statusColor('Finding your footing');

function DayBars({ d, colour }: { d: StressDay; colour: (k: SlotKind) => string }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 1.5, height: 64 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {d.kinds.map((k, i) => {
          const v = d.hr[i];
          const h = v == null ? 0 : Math.max(8, Math.min(100, ((v - d.rest + 10) / 70) * 100));
          return <View key={i} style={{ flex: 1, height: `${h}%`, borderRadius: 2, backgroundColor: k === 'none' ? 'transparent' : colour(k) }} />;
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {[tr('6 am'), tr('noon'), tr('6 pm'), tr('10 pm')].map(t => <Text key={t} style={{ fontSize: 11, color: colors.muted }}>{t}</Text>)}
      </View>
    </View>
  );
}

function Key({ items }: { items: [string, string][] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {items.map(([c, label]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
          <Text style={{ fontSize: 12, color: colors.muted }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={[s.headingRow, { paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line }]}>
      <Text style={s.meterLabel}>{label}</Text>
      <Text style={s.meterRight}>{value}</Text>
    </View>
  );
}

/** Body: the heart working because the body is moving (runs, walks, stairs), set against this morning's readiness. */
export function PhysicalStressCard() {
  const { days, date } = useHeal();
  const d = stressDay(days, date);
  if (!d) return null;
  const ready = readinessOf(days, date)?.score;
  const aim = effortAim(ready);
  const fit = effortFit(d.effortMin, aim);
  let hard: number | undefined, top = -1;
  d.kinds.forEach((k, i) => { const v = d.hr[i]; if (k === 'effort' && v != null && v > top) { top = v; hard = i + 24; } });
  return (
    <Anchor id="physical">
      <Card>
        <CardHead icon="trending-up-outline" title={tr('Physical stress')} status={tr(FIT_WORD[fit].text)} band={FIT_WORD[fit].band}
          right={<Text style={{ color: colors.muted, fontSize: 13 }}>{tr('Today')}</Text>} />
        <View style={{ marginTop: 14 }}><BigNum value={d.effortMin} unit={tr('min of effort')} size={52} /></View>
        <View style={{ marginTop: 12, gap: 8 }}>
          <DayBars d={d} colour={k => (k === 'effort' || k === 'cooldown' ? GREEN : glass.track)} />
          <Key items={[[GREEN, tr('Heart up while moving')], [glass.track, tr('Calm or light')]]} />
        </View>
        <View style={{ marginTop: 10 }}>
          {hard != null ? <Row label={tr('Hardest stretch')} value={slotTime(hard)} /> : null}
          <Row label={tr('Effort that suits today')} value={ready != null ? tr('About {n} min, readiness {r}', { n: aim, r: ready }) : tr('About {n} min', { n: aim })} />
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 }}>
          <Serif size={21}>{tr(effortLine(fit))}</Serif>
        </View>
      </Card>
    </Anchor>
  );
}

/** Mind: the heart working harder while the body is still. An estimate, so the person can confirm or correct it. */
export function MentalStressCard() {
  const { days, date, day, update } = useHeal();
  const d = stressDay(days, date);
  if (!d) return null;
  const b = calmBand(d.stressedMin);
  const asked = d.peak != null && d.stressedMin >= 30 ? d.peak : undefined;
  const answered = day.stressCheck && day.stressCheck.slot === asked;
  const answer = (felt: boolean) => update(x => { x.stressCheck = { slot: asked!, felt, at: new Date().toISOString() }; });
  return (
    <Anchor id="stress">
      <Card>
        <CardHead icon="pulse-outline" title={tr('Mental stress')} status={tr(b)} band={b}
          right={<Text style={{ color: colors.muted, fontSize: 13 }}>{tr('Estimate')}</Text>} />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Tile label={tr('Stressed')} value={hm(d.stressedMin)} />
          <Tile label={tr('Restful')} value={hm(d.restfulMin)} />
        </View>
        <View style={{ marginTop: 12, gap: 8 }}>
          <DayBars d={d} colour={k => (k === 'stressed' ? AMBER : k === 'restful' ? BLUE : k === 'neutral' ? glass.line : glass.fill)} />
          <Key items={[[AMBER, tr('Heart up while still')], [BLUE, tr('Restful')], [glass.fill, tr('Moving (in Body)')]]} />
        </View>
        {asked != null ? (
          <View style={{ borderTopWidth: 1, borderTopColor: colors.line, marginTop: 12, paddingTop: 12, gap: 10 }}>
            {answered ? (
              <Text style={s.note}>{tr('Thanks. Your answers teach Myra your own pattern.')}</Text>
            ) : (
              <>
                <Text style={{ fontSize: 15, color: colors.ink }}>{tr('Felt stressed around {time}?', { time: slotTime(asked) })}</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {[[true, tr('Yes')], [false, tr('No, it was something else')]].map(([v, label]) => (
                    <Pressable key={String(v)} onPress={() => answer(v as boolean)} accessibilityRole="button"
                      style={({ pressed }) => ({ backgroundColor: glass.fillSoft, borderRadius: 99, paddingVertical: 11, paddingHorizontal: 18, opacity: pressed ? 0.8 : 1 })}>
                      <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '600' }}>{label as string}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </View>
        ) : null}
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, marginTop: 12, paddingTop: 12, gap: 12 }}>
          <Serif size={21}>{tr(calmLine(d))}</Serif>
          {d.stressedMin >= 30 ? (
            <Pressable onPress={() => router.push('/calm')} accessibilityRole="button"
              style={({ pressed }) => ({ alignSelf: 'flex-start', backgroundColor: glass.fillSoft, borderRadius: 99, paddingVertical: 13, paddingHorizontal: 24, opacity: pressed ? 0.8 : 1 })}>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '600' }}>{tr('Breathe 2 min')}</Text>
            </Pressable>
          ) : null}
        </View>
      </Card>
    </Anchor>
  );
}
