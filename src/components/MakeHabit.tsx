// "Make this a habit" (founder, 4 Dec 2026): a habit can come from any card; one habit is built at a time, and one made
// from a card ticks itself when that thing is done. A small folded row, like every optional thing (Chapter 6).
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { todayISO } from '../lib/dates';
import { activeHabit, habitDay, nextHabit, FORMING_DAYS, type HabitLink } from '../lib/habits';
import { tr } from '../lib/i18n';
import type { Area } from '../lib/taskPlan';
import { useTasks } from '../lib/tasks';
import { colors, glass } from '../theme';

export function MakeHabit({ link, title, area = 'self' }: { link: HabitLink; title: string; area?: Area }) {
  const { habits, planHabit } = useTasks();
  const [asking, setAsking] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const today = todayISO();
  const now = activeHabit(habits, today);
  const waiting = nextHabit(habits);
  const mine = now?.link === link ? 'now' : waiting?.link === link ? 'next' : null;

  const add = (mode: 'after' | 'replace') => {
    planHabit({ title, area, repeat: 'daily', link }, mode);
    setAsking(false);
    setSaid(!now || mode === 'replace' ? tr('Your habit now. It ticks itself when you do it.') : tr('Saved as your next habit.'));
  };

  const status = mine === 'now' ? tr('Your habit now · day {n} of {m}', { n: Math.min(habitDay(now!, today), FORMING_DAYS), m: FORMING_DAYS })
    : mine === 'next' ? tr('Your next habit') : said ?? tr('Daily, ticks itself');

  return (
    <View style={{ gap: 10 }}>
      <Pressable disabled={!!mine || !!said} onPress={() => (now ? setAsking(a => !a) : add('after'))} accessibilityRole="button"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
        <Ionicons name="repeat-outline" size={18} color={colors.ink} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '600' }}>{tr('Make this a habit')}</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{status}</Text>
        </View>
        {!mine && !said ? <Ionicons name={asking ? 'chevron-up' : 'add'} size={18} color={colors.muted} /> : null}
      </Pressable>
      {asking && now ? (
        <View style={{ gap: 10, paddingLeft: 28 }}>
          <Text style={{ color: colors.ink, fontSize: 14, lineHeight: 20 }}>
            {tr("You're building “{t}” (day {n} of {m}).", { t: now.title, n: Math.min(habitDay(now, today), FORMING_DAYS), m: FORMING_DAYS })}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={() => add('after')} accessibilityRole="button" style={{ backgroundColor: glass.fillSoft, borderRadius: 99, paddingVertical: 10, paddingHorizontal: 18 }}>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '600' }}>{tr('Start after it')}</Text>
            </Pressable>
            <Pressable onPress={() => add('replace')} accessibilityRole="button" style={{ borderRadius: 99, paddingVertical: 10, paddingHorizontal: 18, borderWidth: 1, borderColor: glass.line }}>
              <Text style={{ color: colors.ink, fontSize: 14 }}>{tr('Replace it')}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
