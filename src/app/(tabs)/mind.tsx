// Mind: the Tao practice, guided meditation (minutes recorded by the app), phone activity from a Screen Time
// screenshot (with any sessions added by hand). Attention and Learning were removed (founder, 21 Oct 2026).
// Scoring: Myra's focus tasks done 15 each (up to 30) + content diet 70, plus the Tao practice on Mind days.

import { isWeekend } from '../../lib/dates';
import { useMergedHeader } from '../../lib/useMergedHeader';
import { SectionHero } from '../../components/TodayHero';
import { MentalStressCard } from '../../components/StressCards';
import { wellBeing } from '../../lib/scoring';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { ClassifyHelper } from '../../components/AiBits';
import { ScreenTimeCard, phoneDayFor, usePhoneUpdate } from '../../components/ScreenTimeCard';
import { emptyDay, type DayLog } from '../../lib/types';
import { MeditationTimer } from '../../components/MeditationTimer';
import { TasksCard } from '../../components/TasksCard';
import { FocusRow } from '../../components/MindExtras';
import { Anchor, Button, Card, Expandable, Heading, Note, NumberField, Screen, Score, s, useKeepVisible } from '../../components/ui';
import { CONTENT_CATEGORIES, appKey, groupOf, mindScore } from '../../lib/scoring';
import { useHeal } from '../../lib/store';
import type { ContentCategoryId } from '../../lib/types';
import { colors } from '../../theme';
import { tr } from '../../lib/i18n';

const PLATFORMS = ['Instagram', 'YouTube', 'WhatsApp', 'Facebook', 'X', 'LinkedIn', 'Other'];

export default function Mind() {
  const onScrollY = useMergedHeader(); // the top band merges into the page, like Today (7 Dec 2026)
  const { day, days, date, profile, update, setProfile } = useHeal();
  // The Phone activity list belongs to yesterday when looking at today (founder, 27 Oct 2026).
  const phoneDate = phoneDayFor(date);
  const phone = days[phoneDate] ?? emptyDay(phoneDate);
  const updatePhoneOn = usePhoneUpdate();
  const updatePhone = (f: (d: DayLog) => void) => updatePhoneOn(phoneDate, f);
  const score = mindScore(day, profile);
  const [platform, setPlatform] = useState('Instagram');
  const [category, setCategory] = useState<ContentCategoryId>('learning');
  const [minutes, setMinutes] = useState<number | undefined>();
  const [formKey, setFormKey] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);

  const add = () => {
    if (!minutes || minutes <= 0) return;
    updatePhone(d => { d.noMedia = false; d.media.push({ platform, minutes: Math.round(minutes), category, source: 'manual' }); });
    setMinutes(undefined); setFormKey(k => k + 1); setAdding(false);
  };

  return (
    <Screen feedback="Mind" onScrollY={onScrollY}>
      <SectionHero pillar="mind" w={wellBeing(day, profile)} />
      {/* The score sits in the title bar now (founder, 4 Nov 2026). */}

      {/* "How do you feel today?" and the Habits card were removed (founder, 10 Nov 2026); habits due today now sit
          inside Clear your mind. */}
      <Anchor id="tasks"><TasksCard /></Anchor>

      {/* Breathing & meditation moved here from Soul; Tao moved to Soul (founder, 24 Oct 2026). */}
      {/* Mental stress (decision 0072): the heart up while the body is still; an estimate the person can confirm. */}
      <MentalStressCard />
      <Anchor id="meditation"><MeditationTimer /></Anchor>
      {isWeekend(date) ? <Anchor id="focus"><FocusRow /></Anchor> : null /* weekly, so Saturday and Sunday only (7 Dec 2026) */}

      <Anchor id="phone"><ScreenTimeCard>
        {/* Each session can be corrected (founder, 26 Oct 2026: 6 hours of YouTube was the TV): tap to change the minutes or
            the kind, or mark "Not me". Everyday tools sit in one quiet line, unscored. */}
        {phone.media.map((m, i) => m.group === 'tool' ? null : (
          <View key={i} style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8, gap: 8, opacity: m.notMe ? 0.55 : 1 }}>
            <Pressable onPress={() => setEditing(editing === i ? null : i)} style={s.headingRow} accessibilityRole="button">
              <Text style={{ flex: 1, color: colors.ink, opacity: groupOf(m, profile) === 'listening' ? 0.7 : 1 }}>{m.app || m.platform} · {groupOf(m, profile) === 'listening' ? tr('in the background, not scored') : tr(CONTENT_CATEGORIES.find(c => c.id === m.category)?.name ?? '')} · {m.minutes} {tr('min')}{m.notMe ? ` · ${tr('not me')}` : groupOf(m, profile) === 'learning' ? ` · ${tr('learning & AI')}` : ''}</Text>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>{editing === i ? tr('Done') : tr('Edit')}</Text>
            </Pressable>
            {editing === i ? (
              <View style={{ gap: 8 }}>
                {/* Music in the car, a video playing while driving (founder, 13 Dec 2026): one tap, remembered for this app. */}
                {groupOf(m, profile) !== 'learning' ? (() => {
                  const bg = groupOf(m, profile) === 'listening';
                  const key = appKey(m);
                  const flip = () => {
                    updatePhone(d => { d.media[i].group = bg ? 'social' : 'listening'; d.media[i].groupSet = true; });
                    const set = new Set(profile.backgroundApps ?? []);
                    if (bg) set.delete(key); else set.add(key);
                    setProfile({ ...profile, backgroundApps: [...set] });
                  };
                  return (
                    <Pressable onPress={flip} accessibilityRole="checkbox" accessibilityState={{ checked: bg }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
                      <Ionicons name={bg ? 'checkbox' : 'square-outline'} size={22} color={colors.ink} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.ink, fontSize: 15 }}>{tr('Played in the background (car, music)')}</Text>
                        <Text style={{ color: colors.muted, fontSize: 13 }}>{tr('Not scored. Remembered for this app.')}</Text>
                      </View>
                    </Pressable>
                  );
                })() : null}
                {groupOf(m, profile) === 'listening' ? null : <>
                <NumberField label={tr('Minutes')} value={m.minutes} onChange={v => updatePhone(d => { d.media[i].minutes = v ?? 0; })} />
                <Chips options={CONTENT_CATEGORIES.map(c => c.id)} labels={Object.fromEntries(CONTENT_CATEGORIES.map(c => [c.id, tr(c.name)]))}
                  value={m.category} onChange={v => updatePhone(d => { d.media[i].category = v as ContentCategoryId; })} />
                </>}
                <Pressable onPress={() => { setEditing(null); updatePhone(d => { d.media.splice(i, 1); }); }} hitSlop={8}><Text style={{ color: colors.bad }}>{tr('Remove')}</Text></Pressable>
              </View>
            ) : null}
          </View>
        ))}
        {phone.media.some(m => m.group === 'tool') ? (
          <Note>{tr('Everyday tools, not scored: {list}', { list: phone.media.filter(m => m.group === 'tool').map(t => `${t.app || t.platform} ${t.minutes}`).join(' · ') + ' ' + tr('min') })}</Note>
        ) : null}

        {!phone.noMedia && (adding ? (
          <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 }} key={formKey}>
            <Text style={s.fieldLabel}>{tr('Platform')}</Text>
            <Chips options={PLATFORMS} value={platform} onChange={setPlatform} />
            <Text style={s.fieldLabel}>{tr('What kind of content was it?')}</Text>
            <Chips options={CONTENT_CATEGORIES.map(c => c.id)} labels={Object.fromEntries(CONTENT_CATEGORIES.map(c => [c.id, tr(c.name)]))}
              value={category} onChange={v => setCategory(v as ContentCategoryId)} />
            <ClassifyHelper onPick={setCategory} />
            <NumberField label={tr('Minutes')} value={minutes} onChange={setMinutes} placeholder="30" />
            <View style={s.row}>
              <Button title={tr('Add session')} onPress={add} />
              <Button kind="plain" title={tr('Cancel')} onPress={() => setAdding(false)} />
            </View>
          </View>
        ) : <Button kind="plain" title={tr('+ Add a social-media session by hand')} onPress={() => setAdding(true)} />)}
        <Note>{tr('Content quality earns up to 18 points and staying within your {limit}-minute limit up to 12. Learning and AI tools never count against the limit; music, podcasts and apps played in the background are not scored.', { limit: profile.mediaLimit })}</Note>
      </ScreenTimeCard></Anchor>
    </Screen>
  );
}

function Chips({ options, value, onChange, labels }: { options: string[]; value: string; onChange: (v: string) => void; labels?: Record<string, string> }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(o => (
        <Pressable key={o} onPress={() => onChange(o)}
          style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1, borderColor: o === value ? colors.mind : colors.line, backgroundColor: o === value ? colors.mind + '18' : colors.surface }}>
          <Text style={{ color: colors.ink, fontSize: 14 }}>{labels?.[o] ?? tr(o)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

