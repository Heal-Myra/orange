// One new person a week (founder, 22 Dec 2026): say hello to a neighbour or colleague you have not talked to before.
// One folded row in the Gratitude journal, open all week until done; once done it shows who, for the rest of the week.
// Counted in Soul (+3 on the day).

import { TextInput } from 'react-native';
import { shiftISO } from '../lib/dates';
import { NEW_PERSON_PTS } from '../lib/scoring';
import { useHeal } from '../lib/store';
import { tr } from '../lib/i18n';
import { colors } from '../theme';
import { Expandable, Note, s, useKeepVisible } from './ui';

export function NewPerson() {
  const { days, day, date, update } = useHeal();
  const keep = useKeepVisible();
  const today = day.soul?.newPerson ?? '';
  // Already done earlier this week? Show who, and keep the row closed.
  const earlier = Object.keys(days).filter(k => k < date && k > shiftISO(date, -7) && days[k]?.soul?.newPerson).sort().pop();
  if (earlier && !today) {
    return <Expandable icon="people-outline" title={tr('Someone new this week')} status={`✓ ${days[earlier]!.soul!.newPerson}`} statusColor={colors.good}><Note>{tr('A new hello next week.')}</Note></Expandable>;
  }
  return (
    <Expandable key={date + 'np'} icon="people-outline" title={tr('Someone new this week')}
      status={today ? `✓ ${today} · +${NEW_PERSON_PTS}` : tr('Say hello to one new person · +{n}', { n: NEW_PERSON_PTS })} statusColor={today ? colors.good : undefined}>
      <TextInput style={[s.input, { marginTop: 4 }]} value={today} placeholder={tr('Who, and where? e.g. the new neighbour on the 3rd floor')} placeholderTextColor={colors.muted}
        onChangeText={t => update(d => { d.soul = { ...d.soul, newPerson: t }; })} onFocus={() => setTimeout(keep, 300)} />
    </Expandable>
  );
}
