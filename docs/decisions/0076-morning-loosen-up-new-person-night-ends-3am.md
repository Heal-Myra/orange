# 0076 — Morning loosen-up, one new person a week, and night ending at 3 am

Date: 22 Dec 2026 · Decided by: founder (go 22 Dec 2026)

## Decisions
1. **Morning loosen-up** (idea of 21 Dec, no. 10; founder: "10 min guided exercise to loosen up at the start of the day"):
   one row in Body › Movement opens a ~10½-minute guided session (`/loosen`, `src/lib/loosen.ts`), played by
   MixSession: overview, a short how-to per movement, every round called and counted ("Chin down · 1/5"), the movement's
   name on top, the chosen background sound underneath. Neck (forward/back, side, turn), shoulder circles both ways,
   hands, wrists, waist side bends and twists, hips, knees, ankles, rise on the toes, three still breaths. Standing or
   seated; never into pain; full neck circles left out. Source: Ayush Common Yoga Protocol loosening practices (Chalan
   kriya) and the sukshma vyayama tradition. 8 minutes or more saves to `activity.loosen` and adds **+2 to Movement**
   (like the walk after dinner; Movement still at most 30).
2. **One new person a week** (idea of 22 Dec, no. 8): a folded row "Someone new this week" in the Gratitude journal under
   "I was kind to", open every day until done; writing who and where (`soul.newPerson`) adds **+3 to Soul** that day;
   the rest of the week shows "✓ who". Not with the weekend-only weekly activities, as people meet on weekdays.
3. **Night ends at 3 am** (founder woke at 4:13 and was offered Yoga Nidra): `isBedtime` is 9:30 pm–3 am; from 3 am
   someone awake gets the morning steps (sitting or breathing), the traditional early hours for practice.
