// Soul / inner life (founder, 24 Oct 2026): Gratitude, Tao practice, Love, Daily Wisdom — 25 points each.
// The eight-practices check and the Tao card were taken off Soul by the founder (20 Oct 2026); Tao now lives on Mind.

import { isWeekend } from '../../lib/dates';
import { useMergedHeader } from '../../lib/useMergedHeader';
import { SectionHero } from '../../components/TodayHero';
import { wellBeing } from '../../lib/scoring';
import { GratitudeCard, VerseStudyCard } from '../../components/SoulCards';
import { TaoCard } from '../../components/TaoCard';
import { LoveCard } from '../../components/LoveCard';
import { Anchor, Card, Heading, Screen, Score } from '../../components/ui';
import { JOURNAL_FROM, soulScore } from '../../lib/scoring';
import { GratitudeJournal } from '../../components/GratitudeJournal';
import { SoulExtras } from '../../components/SoulExtras';
import { useHeal } from '../../lib/store';
import { tr } from '../../lib/i18n';

export default function Soul() {
  const onScrollY = useMergedHeader(); // the top band merges into the page, like Today (7 Dec 2026)
  const { day, date, profile } = useHeal();
  const journal = date >= JOURNAL_FROM;
  const score = soulScore(day, profile);
  return (
    <Screen feedback="Soul" onScrollY={onScrollY}>
      <SectionHero pillar="soul" w={wellBeing(day, profile)} />
      {/* The score sits in the title bar now (founder, 4 Nov 2026: "Soul" and "Soul today" said the same thing). */}
      {/* Gratitude journal (27 Oct 2026) replaces the Gratitude and Love cards; older days keep them. */}
      {journal ? <Anchor id="gratitude"><GratitudeJournal /></Anchor> : <Anchor id="gratitude"><GratitudeCard /></Anchor>}
      {/* Weekly activities only on Saturday and Sunday (founder, 7 Dec 2026). */}
      {journal && isWeekend(date) ? <Anchor id="letgo"><SoulExtras /></Anchor> : null}
      <Anchor id="tao"><TaoCard on="soul" /></Anchor>
      {journal ? null : <Anchor id="love"><LoveCard /></Anchor>}
      <Anchor id="wisdom"><VerseStudyCard /></Anchor>
    </Screen>
  );
}
