// Body: one Food card (photo, speak, type; Type falls back to IFCT 2017 search without AI), then Sleep, then Movement (founder's priority).
// Milestone 3 replaces typing steps and sleep with automatic HealthKit / Health Connect sync.

import { useMergedHeader } from '../../lib/useMergedHeader';
import { SectionHero } from '../../components/TodayHero';
import { wellBeing } from '../../lib/scoring';
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { HealthLine, useHealth } from '../../components/HealthSync';
import { Dots, Rows, StatRow } from '../../components/StatRows';
import { aimMix } from '../../components/MacroMix';
import { bmiOf, fibreTarget, planFor } from '../../lib/targets';
import { CheckLine, MealPhoto } from '../../components/MealPhoto';
import { MissedMeal } from '../../components/MissedMeal';
import { MeasureDay } from '../../components/MeasureDay';
import { FitnessTestCard } from '../../components/FitnessTestCard';
import { CadenceCoach, DinnerWalk, LoosenRow } from '../../components/MoveExtras';
import { CoolRoom } from '../../components/CoolRoom';
import { ProteinTopUp } from '../../components/ProteinTopUp';
import { FoodPlanRow } from '../../components/FoodPlan';
import { MealRow } from '../../components/MealRow';
import { CareNote } from '../../components/CareCard';
import { FaceCard } from '../../components/FaceCard';
import { ReadinessCard } from '../../components/ReadinessCard';
import { PhysicalStressCard } from '../../components/StressCards';
import { AirRow } from '../../components/AirLine';
import { PASTEL, RingPanel } from '../../components/Rings';
const pctOf = (v: number, aim: number) => `${aim ? Math.round((v / aim) * 100) : 0}%`;
const SLEEP_COLORS = [PASTEL.lavender, PASTEL.sky, PASTEL.teal, PASTEL.sand, PASTEL.rose, PASTEL.sage, PASTEL.peach];
import { MyraLine } from '../../components/MyraLine';
import { shiftISO, todayISO } from '../../lib/dates';
import { Anchor, Card, Expandable, Heading, Note, Screen, Score, s } from '../../components/ui';
import { DEVICE_QUALITY_FROM, FAST_KCAL, FOOD_EFFORT, bodyScore, deviceQuality, mealTotals, sleepParts } from '../../lib/scoring';
import { useHeal } from '../../lib/store';
import { colors } from '../../theme';
import { tr } from '../../lib/i18n';
import { FastAsk, FastStatus, FoodPenalty, fastRing, foodV3Of, useFast } from '../../components/FastBits';
import { FOOD_V3_FROM } from '../../lib/fasting';

export default function Body() {
  const onScrollY = useMergedHeader(); // the top band merges into the page, like Today (7 Dec 2026)
  // projectheal://snap (Siri, Action Button, Back Tap; founder, 6 Nov 2026) opens here and starts the meal camera.
  const { snap } = useLocalSearchParams<{ snap?: string }>();
  const { day, date, profile, update, setProfile, days } = useHeal();
  const score = bodyScore(day, profile);
  const foodOff = score?.foodLogged === false && !day.meals.length;
  const loggedDays = Array.from({ length: 7 }, (_, k) => days[shiftISO(date, -k)]).filter(x => x && (x.meals.length || x.fasting)).length;
  const totals = mealTotals(day.meals);
  const { connected } = useHealth();
  const fast = useFast(); // fasting by choice (decision 0044)
  // From 3 Nov 2026: Fasting, Dinner before sleep, Meals; the nutrients move to See details (decision 0047).
  const v3 = date >= FOOD_V3_FROM ? foodV3Of(day, profile) : null;
  const [details, setDetails] = useState(false);
  const [ask, setAsk] = useState<{ snap?: string; type?: string }>({}); // from the missed-meal row (10 Nov 2026)
  const auto = connected; // Apple Health fills sleep and movement; typing is only for phones without it
  const h = day.health;
  const st = h?.sleepStages;
  // A device feeds a card → that card's typing boxes go away; its numbers show without boxes (founder, 19 Nov 2026).
  const sleepV2 = sleepParts(day);
  const sleepDevice = !!day.sleep.source && day.sleep.source !== 'Typed in';
  const moveDevice = !!day.activity.source && !day.activity.stepsTyped && !day.activity.activeTyped;
  const weightDevice = h?.weightAt != null && !h?.weightTyped;
  const dq = date >= DEVICE_QUALITY_FROM ? deviceQuality(st, day.sleep.hours) : null; // from the ring or watch (15 Nov 2026)

  return (
    <Screen feedback="Body" onScrollY={onScrollY}>
      <SectionHero pillar="body" w={wellBeing(day, profile)} />
      {/* Readiness (decision 0071): is the body recovered enough for today? First under the gauge; its own number. */}
      <ReadinessCard />
      {/* Physical stress (decision 0072): the heart working because the body moves, against this morning's readiness. */}
      <PhysicalStressCard />
      <Anchor id="food"><MealPhoto snap={ask.snap ?? snap} typeIt={ask.type} right={<Score value={score?.nutrition} max={40} />} top={
        <RingPanel trend="food" score={score?.nutrition} max={40} sub={foodOff ? tr('Your recent average') : undefined} items={foodOff ? [] : (() => {
          // Calories, carbs, protein, fat and fibre (founder, 3 Nov 2026: the score is fasting + early dinner + meals, but the
          // rings show the nutrients); carb and fat aims from the same mix as the table.
          const fib = fibreTarget(profile.kcal), aim = aimMix(profile.kcal, profile.protein, fib);
          const carbAim = Math.round((aim.c * profile.kcal) / 4), fatAim = Math.round((aim.f * profile.kcal) / 9);
          return [
            ...(fast && !v3 ? [fastRing(fast)] : []),
            // Each as a share of its aim (founder, 20 Nov 2026: percentage of completion, not counts); calories, carbs or fat
            // above the aim turn red.
            { id: 'kcal', color: PASTEL.peach, label: tr('Calories'), value: totals.kcal / profile.kcal, text: pctOf(totals.kcal, profile.kcal), over: totals.kcal > profile.kcal * 1.1 },
            { id: 'carbs', color: PASTEL.sand, label: tr('Carbs'), value: totals.c / carbAim, text: pctOf(totals.c, carbAim), over: v3 ? !!v3.carbOver : totals.c > carbAim },
            { id: 'protein', color: PASTEL.lavender, label: tr('Protein'), value: totals.p / profile.protein, text: pctOf(totals.p, profile.protein) },
            { id: 'fat', color: PASTEL.rose, label: tr('Fat'), value: totals.f / fatAim, text: pctOf(totals.f, fatAim), over: v3 ? !!v3.fatOver : totals.f > fatAim },
            { id: 'fibre', color: PASTEL.teal, label: tr('Fibre'), value: (totals.fib ?? 0) / fib, text: pctOf(totals.fib ?? 0, fib) },
          ];
        })()} />}>
        {/* Food v4 (founder, 4 Dec 2026): a missed photo costs nothing; logging earns 10 for the effort. */}
        {foodOff ? (
          <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>
            {tr('No photo today: Food uses your recent average. A photo adds {n} for the effort.', { n: FOOD_EFFORT })}
            {'  '}{tr('{n} of 7 days logged', { n: loggedDays })}
          </Text>
        ) : null}
        <MissedMeal onSnap={() => setAsk({ snap: String(Date.now()) })} onType={() => setAsk({ type: String(Date.now()) })} />
        <FastStatus /* "Dinner … before sleep" hidden (founder, 7 Dec 2026) */ />
        {v3 ? <FoodPenalty v={v3} /> : null}
        <FastAsk />
        <CareNote part="food" />
        <ProteinTopUp />
        {/* "I'm fasting today" (founder, 22 Oct 2026): a declared fast scores Food in full while only water, black tea
            or black coffee go in, and Myra changes her advice. */}
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: !!day.fasting }} onPress={() => update(d => { d.fasting = !d.fasting; })}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
          <Ionicons name={day.fasting ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={day.fasting ? colors.body : colors.muted} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, color: colors.ink, fontWeight: day.fasting ? '600' : '400' }}>{tr('I\'m fasting today')}</Text>
            {day.fasting ? <Text style={{ fontSize: 13, color: colors.muted }}>
              {totals.kcal <= FAST_KCAL ? tr('Water, black tea and black coffee are fine. Food scores in full.') : tr('Food was logged, so today is scored as a normal day.')}
            </Text> : null}
          </View>
        </Pressable>
        {/* Tomorrow's food (founder, 23 Oct 2026): one clock row that opens the planner when asked. Only on today's page. */}
        {date === todayISO() ? <FoodPlanRow /> : null}
        {/* The rings show calories, protein and fibre; the full table, where calories come from and each meal open on
            "See details" (decision 0037). */}
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Note>{day.meals.length ? tr('{n} meals today', { n: day.meals.length }) : tr('No meals yet today.')}</Note>
            {day.meals.length ? (
              <Pressable onPress={() => setDetails(x => !x)} hitSlop={8} accessibilityRole="button">
                <Text style={{ color: colors.accent, fontWeight: '600' }}>{details ? tr('Hide') : tr('See details')}</Text>
              </Pressable>
            ) : null}
          </View>
          {/* Food and your body (founder, 26 Nov 2026; decision 0067): meals on the day's heart-rate line. */}
          <Pressable onPress={() => router.push('/food-body')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="pulse-outline" size={18} color={colors.ink} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '600' }}>{tr('Food and your body')}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>{tr('What each meal did to your heart and sleep')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
          {day.meals.some(m => m.check) ? <CheckLine kind="logged" />
            : day.meals.some(m => m.checked === 'ifct' && m.checkedAt && Date.now() - Date.parse(m.checkedAt) < 30 * 60_000) ? <CheckLine kind="ifct" /> : null}
          {details && day.meals.length ? (
            // Only the meals: the totals and the two calorie circles repeated the card's lines (founder, 21 Nov 2026).
            <>{day.meals.map((m, i) => <MealRow key={`${i}-${m.name}`} m={m} i={i} />)}</>
          ) : null}
        </View>
        <MyraLine card="food" />
      </MealPhoto></Anchor>

      <HealthLine />

      <Anchor id="sleep"><Card>
        <Heading right={<Score value={score?.sleep} max={30} />}>{tr('Sleep')}</Heading>
        {/* With a ring or watch: Oura's seven parts (decision 0064); typed nights: hours and quality. */}
        <RingPanel trend="sleep" score={score?.sleep} max={30} items={sleepV2 ? sleepV2.map((p, i) => ({ id: p.id, color: SLEEP_COLORS[i % SLEEP_COLORS.length], label: tr(p.label), value: p.value, text: p.text })) : [
          { id: 'hours', color: PASTEL.lavender, label: tr('Hours slept'), value: (day.sleep.hours ?? 0) / 8, text: day.sleep.hours != null ? `${Math.round(day.sleep.hours * 10) / 10} / 8 h` : '–' },
          ...(st?.deep != null ? [{ id: 'deep', color: PASTEL.sky, label: tr('Deep sleep'), value: st.deep / 1.5, text: `${Math.round(st.deep * 10) / 10} / 1.5 h` }] : []),
          dq != null
            ? { id: 'quality', color: PASTEL.sand, label: tr('Sleep quality'), value: dq / 5, text: `${dq} / 5` }
            : { id: 'quality', color: PASTEL.sand, label: tr('Sleep quality'), value: (day.sleep.quality ?? 0) / 5, text: day.sleep.quality ? `${day.sleep.quality} / 5` : '–' },
        ]} />
        <CareNote part="rest" />
        {/* Details and typing fold away once there is data (decision 0037); open while something is missing. */}
        {/* Sound bath to fall asleep (founder, 13 Nov 2026): from 8 pm, rain and "until I sleep" chosen. */}
          {date === todayISO() && new Date().getHours() >= 20 ? (
            <Pressable onPress={() => router.push({ pathname: '/sound-bath', params: { sleep: '1' } })} accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
              <Text style={{ fontSize: 18 }}>🥣</Text>
              <Text style={{ flex: 1, color: colors.ink, fontSize: 15 }}>{tr('Sound bath to fall asleep')}</Text>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>{tr('Begin')} ›</Text>
            </Pressable>
          ) : null}
          <Expandable key={date + 'sleepd'} icon="list-outline" title={tr('Details')} status={tr('Sleep stages, hours and quality')} defaultOpen={!sleepDevice && (day.sleep.hours == null || (dq == null && !day.sleep.quality))}>
        <Rows>
          <StatRow first label={tr('Hours slept')} value={day.sleep.hours} unit="h" decimal key={date + 'sleep'}
            onEdit={sleepDevice ? undefined : v => update(d => { d.sleep.hours = v; d.sleep.source = v == null ? undefined : 'Typed in'; })} />
          {st ? <StatRow label={tr('Deep sleep')} value={st.deep} unit="h" /> : null}
          {st ? <StatRow label={tr('Core sleep')} value={st.core} unit="h" /> : null}
          {st ? <StatRow label={tr('REM sleep')} value={st.rem} unit="h" /> : null}
          {st ? <StatRow label={tr('Awake')} value={st.awake} unit="h" /> : null}
          {/* Asked only when no ring or watch recorded the night (founder, 15 Nov 2026). */}
          {dq == null && !sleepDevice ? <StatRow label={tr('Sleep quality')} value={undefined}
            right={<Dots value={day.sleep.quality} onChange={q => update(d => { d.sleep.quality = q; })} />} /> : null}
          {day.sleep.source && day.sleep.source !== 'Typed in' ? <Note>{tr('From {source}. One device per night, never added together.', { source: day.sleep.source })}</Note> : null}
        </Rows>
        {sleepDevice ? null : <CoolRoom />}
        </Expandable>
        <MyraLine card="sleep" />
      </Card></Anchor>

      <Anchor id="movement"><Card>
        <Heading right={<Score value={score?.movement} max={30} />}>{tr('Movement')}</Heading>
        <RingPanel trend="movement" score={score?.movement} max={30} items={[
          { id: 'steps', color: PASTEL.sage, label: tr('Steps'), value: (day.activity.steps ?? 0) / profile.steps, text: `${(day.activity.steps ?? 0).toLocaleString('en-IN')} / ${profile.steps.toLocaleString('en-IN')}` },
          { id: 'active', color: PASTEL.teal, label: tr('Active minutes'), value: (day.activity.activeMin ?? 0) / profile.active, text: `${day.activity.activeMin ?? 0} / ${profile.active}` },
          ...(h?.activeKcal != null ? [{ id: 'energy', color: PASTEL.peach, label: tr('Active energy'), value: h.activeKcal / 400, text: `${Math.round(h.activeKcal)} kcal` }] : []),
        ]} />
        <CareNote part="move" />
        <LoosenRow />
        <DinnerWalk />
        <CadenceCoach />
        <Expandable key={date + 'moved'} icon="list-outline" title={tr('Details')} status={tr('Steps, minutes and workouts')} defaultOpen={day.activity.steps == null && day.activity.activeMin == null}>
        <Rows>
          <StatRow first label={tr('Steps')} value={day.activity.steps} target={profile.steps} key={date + 'steps'}
            onEdit={moveDevice ? undefined : v => update(d => { d.activity.steps = v; d.activity.stepsTyped = v != null; })} />
          <StatRow label={tr('Active minutes')} value={day.activity.activeMin} target={profile.active} key={date + 'active'}
            onEdit={moveDevice ? undefined : v => update(d => { d.activity.activeMin = v; d.activity.activeTyped = v != null; })} />
          {h?.activeKcal != null ? <StatRow label={tr('Active energy')} value={h.activeKcal} unit="kcal" /> : null}
          {(h?.workouts ?? []).map((w, i) => (
            <StatRow key={'w' + i} label={tr(w.type)} value={w.kcal ? `${w.min} min · ${w.kcal} kcal` : `${w.min} min`} />
          ))}
        </Rows>
        </Expandable>
        <AirRow />
        <MyraLine card="movement" />
      </Card></Anchor>

      {h || profile.me ? (
        <Anchor id="body"><Card>
          <Heading>{tr('Body')}</Heading>
          <Rows>
            <StatRow first label={tr('Weight')} value={h?.weightKg ?? profile.me?.weightKg} unit="kg" decimal
              onEdit={weightDevice ? undefined : v => {
                update(d => { d.health = { ...(d.health ?? {}), weightKg: v, weightTyped: v != null, weightTypedAt: v != null ? Date.now() : undefined }; });
                if (v != null && profile.me) { const me = { ...profile.me, weightKg: v }; const pl = planFor(me); setProfile({ ...profile, kcal: pl.kcal, protein: pl.protein, steps: pl.steps, active: pl.active, me }); }
              }} />
            {h?.bodyFatPct != null ? <StatRow label={tr('Body fat')} value={h.bodyFatPct} unit="%" /> : null}
            {profile.me ? <StatRow label="BMI" value={Math.round(bmiOf(h?.weightKg ?? profile.me.weightKg, profile.me.heightCm) * 10) / 10} /> : null}
          </Rows>
          <MeasureDay />
          <FitnessTestCard />
        </Card></Anchor>
      ) : null}

      <Anchor id="face"><FaceCard /></Anchor>

      {h && (h.restingHr != null || h.hrv != null || h.vo2max != null) ? (
        <Card>
          <Heading>{tr('Heart & fitness')}</Heading>
          <Rows>
            <StatRow first label={tr('Resting heart rate')} value={h.restingHr} unit="bpm" />
            <StatRow label={tr('Heart rate variability')} value={h.hrv} unit="ms" />
            <StatRow label={tr('Cardio fitness (VO₂ max)')} value={h.vo2max} />
          </Rows>
        </Card>
      ) : null}
    </Screen>
  );
}
