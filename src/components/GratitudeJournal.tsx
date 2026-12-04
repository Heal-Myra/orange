// Gratitude journal (founder, 26–27 Oct 2026), modelled on the layout of his paper journal, in Happy Orange's own panels
// and colours: I'm thankful for (three), Made me laugh, I was kind to (Love), Best part of my day. It replaces the
// Gratitude and Love cards. Points from 5 Nov 2026 (of 60): thankful for three things 20 %, best part of my day 20 %,
// I was kind to 30 %, made me laugh 30 % (src/lib/scoring.ts journalParts).
import { MakeHabit } from './MakeHabit';
import { Pressable, TextInput, Text, View } from 'react-native';
import { tr } from '../lib/i18n';
import { filledText, journalParts, soulScore, soulWeights } from '../lib/scoring';
import { applyJournal, pending } from '../lib/neosapien';
import { NS_GREEN } from './FromYourDay';
import { EntryHead, PASTEL, RingTop, pts } from './Rings';
import { MyraLine } from './MyraLine';
import { useHeal } from '../lib/store';
import { colors } from '../theme';
import { Card, Heading, Note, Score, s, useKeepVisible } from './ui';
import { readNoteJournal } from '../lib/ai';
import { useAttach } from './AttachPlus';


export function GratitudeJournal() {
  const { day, date, update, profile } = useHeal();
  const keep = useKeepVisible();
  const so = day.soul ?? {};
  const thanks = so.gratitude ?? [];
  const score = soulScore(day, profile);
  const setThanks = (i: number, t: string) => update(d => {
    const g = Array.from({ length: Math.max(3, d.soul?.gratitude?.length ?? 0) }, (_, k) => d.soul?.gratitude?.[k] ?? '');
    g[i] = t;
    d.soul = { ...d.soul, gratitude: g };
  });
  const box = (value: string, onChange: (t: string) => void, placeholder: string, key: string, lines = 3) => (
    <TextInput key={date + key} style={[s.input, { minHeight: lines * 20, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 4, paddingVertical: 4, textAlignVertical: 'top' }]}
      value={value} onChangeText={onChange} multiline placeholder={placeholder} placeholderTextColor={colors.muted}
      onFocus={() => setTimeout(keep, 300)} onContentSizeChange={() => keep()} />
  );
  // "+": a photo of the paper journal page fills the empty panels; anything already typed stays (founder, 30 Oct 2026).
  const attach = useAttach(async img => {
    const r = await readNoteJournal(img.data, img.media_type);
    // Work out what to fill from what is on screen now, then save it in one change.
    const g = Array.from({ length: Math.max(3, thanks.length) }, (_, k) => thanks[k] ?? '');
    const fresh = (r.thankful ?? []).map(x => x?.trim()).filter(Boolean);
    let filled = 0;
    for (let k = 0; k < 3 && fresh.length; k++) if (!g[k]?.trim()) { g[k] = fresh.shift()!; filled++; }
    const pick = (old: string | undefined, nu: string | undefined) => (!old?.trim() && nu?.trim() ? (filled++, nu.trim()) : old);
    const laugh = pick(so.laugh, r.laugh), best = pick(so.best, r.best), kindTo = pick(day.love?.kindTo, r.kindTo);
    if (!filled) return r.note || tr('Nothing new to fill from that photo.');
    update(d => {
      d.soul = { ...d.soul, gratitude: g, laugh, best };
      d.love = { ...(d.love ?? {}), kindTo };
    });
    return tr('Filled {n} lines from your photo. Check and change anything.', { n: filled });
  });
  // Rings on top, one per prompt; the writing boxes below, each with its ring's dot (founder, 31 Oct 2026; decision 0037).
  const nThanks = Math.min(3, thanks.filter(x => filledText(x ?? '')).length);
  // Each part shows its share of the card's 60 (founder, 5 Nov 2026), e.g. 20 %, not done or not done.
  const jp = journalParts(day);
  const laughOk = filledText(so.laugh ?? ''), kindOk = filledText(day.love?.kindTo ?? ''), bestOk = filledText(so.best ?? '');
  const RING = { thanks: PASTEL.peach, laugh: PASTEL.sand, kind: PASTEL.rose, best: PASTEL.teal };
  // NeoSapien suggestions (decision 0050) show in green under an empty box: Keep puts it in, ✕ skips it. Typing your own
  // words always works, and a filled box is never replaced.
  const sugg = pending(day.fromDay).filter(x => x.kind !== 'todo');
  const decide = (key: string, v: 'yes' | 'no', kind?: 'thankful' | 'laugh' | 'kind' | 'best', text?: string) => update(d => {
    if (v === 'yes' && kind && text) applyJournal(d, kind, text);
    if (d.fromDay) d.fromDay = { ...d.fromDay, decided: { ...(d.fromDay.decided ?? {}), [key]: v } };
  });
  const hint = (kind: 'thankful' | 'laugh' | 'kind' | 'best', empty: boolean) => {
    const x = empty ? sugg.find(g => g.kind === kind) : undefined;
    if (!x) return null;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -4 }}>
        <Text style={{ flex: 1, color: NS_GREEN, fontSize: 13.5 }}>● {x.text}</Text>
        <Pressable onPress={() => decide(x.key, 'yes', kind, x.text)} hitSlop={6}><Text style={{ color: NS_GREEN, fontWeight: '700', fontSize: 13 }}>{tr('Keep')} ✓</Text></Pressable>
        <Pressable onPress={() => decide(x.key, 'no')} hitSlop={6} accessibilityLabel={tr('Skip')}><Text style={{ color: colors.muted, fontSize: 13 }}>✕</Text></Pressable>
      </View>
    );
  };
  const soft = { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.field, borderRadius: 12, paddingHorizontal: 10 } as const;
  return (
    <Card style={{ gap: 10 }}>
      <Heading right={<Score value={(score?.gratitude ?? 0) + (score?.love ?? 0)} max={soulWeights(date).journal} />}>{tr('Gratitude journal')}</Heading>
      <RingTop trend="gratitude" score={(score?.gratitude ?? 0) + (score?.love ?? 0)} max={soulWeights(date).journal} items={[
        { id: 'thanks', color: RING.thanks, label: tr('I\'m thankful for'), value: nThanks / 3 },
        { id: 'laugh', color: RING.laugh, label: tr('Made me laugh'), value: laughOk ? 1 : 0 },
        { id: 'kind', color: RING.kind, label: tr('I was kind to'), value: kindOk ? 1 : 0 },
        { id: 'best', color: RING.best, label: tr('Best part of my day'), value: bestOk ? 1 : 0 },
      ]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}><Note>{tr('Fill it in through the day, or at night before sleep. Wrote it on paper? Tap + for a photo.')}</Note></View>
        {attach.button}
      </View>
      {attach.status}

      <EntryHead color={RING.thanks} title={tr('I\'m thankful for')} points={pts(jp.of.thanks, soulWeights(date).journal)} />
      <View style={soft}>
        {[0, 1, 2].map(i => (
          <View key={date + 't' + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: i < 2 ? 1 : 0, borderBottomColor: colors.line, borderStyle: 'dashed' }}>
            <Text style={{ color: colors.muted, fontWeight: '700', width: 14 }}>{i + 1}.</Text>
            <TextInput style={[s.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0, paddingVertical: 9 }]}
              value={thanks[i] ?? ''} onChangeText={t => setThanks(i, t)} placeholder={tr('Write here')} placeholderTextColor={colors.muted}
              onFocus={() => setTimeout(keep, 300)} />
          </View>
        ))}
      </View>

      {hint('thankful', nThanks < 3)}

      <EntryHead color={RING.laugh} title={tr('Made me laugh')} points={pts(jp.of.laugh, soulWeights(date).journal)} />
      <View style={soft}>{box(so.laugh ?? '', t => update(d => { d.soul = { ...d.soul, laugh: t }; }), tr('Write here'), 'laugh', 2)}</View>

      {hint('laugh', !laughOk)}

      <EntryHead color={RING.kind} title={tr('I was kind to')} points={pts(jp.of.kind, soulWeights(date).journal)} />
      <View style={soft}>{box(day.love?.kindTo ?? '', t => update(d => { d.love = { ...(d.love ?? {}), kindTo: t }; }), tr('Someone, and how'), 'kind', 2)}</View>

      {hint('kind', !kindOk)}

      <EntryHead color={RING.best} title={tr('Best part of my day')} points={pts(jp.of.best, soulWeights(date).journal)} />
      <View style={soft}>{box(so.best ?? '', t => update(d => { d.soul = { ...d.soul, best: t }; }), tr('Write here'), 'best', 2)}</View>

      {hint('best', !bestOk)}

      <MyraLine card="gratitude" />
      <MakeHabit link="gratitude" title={tr('Gratitude journal daily')} />
    </Card>
  );
}
