# How the well-being score works

Well-being = the **average of Body, Mind and Soul**, each out of 100, so the total is out of 100 (founder, 1 Nov 2026; before that the sum, out of 300). Each pillar and card keeps its own scale.
It is a working model to help a person understand themselves, not a medical measure (The Orange Book, Chapter 2).
The code is in `src/lib/scoring.ts`; tests are in `src/lib/scoring.test.ts`.

## Points per part (founder, 24 Oct 2026)
No bonuses: each tab's 100 is shared out between its parts.

## Body (100)
| Part | Points | How |
| --- | --- | --- |
| Food | 40 | calories 16 (full at or under the target, 0 at 140 % of it) + protein 12 (share of calories: 0 at 10 %, full at 25 %+) + fibre 8 (full at 14 g per 1,000 kcal) + fat 4 (full at 30 % of calories or less, 0 at 45 %). Eating under the target, or a declared fast, is not penalised. |
| Food, fasting by choice (from 1 Nov 2026) | 40 | Fasting 16 (hours from last night's last meal to today's first meal ÷ the person's target, at most 1) + 0.6 × the meal score above (24). See docs/decisions/0044. |
| Food (from 3 Nov 2026) | 40 | Fasting 8 + Early dinner 8 (3 h before sleep) + Meals 24 (0.6 × the meal score) − up to 4 for carb or fat calories above the aim, graded. See docs/decisions/0047. |
| Food (from 9 Nov 2026) | 40 | The fasting hours count only when the person said they fast ("I'm fasting today" or a fasting habit in About you): then as above. Otherwise Early dinner 8 + Meals 32 (0.8 × the meal score) − up to 4, and no fast is carried over from days without meals (a missed photo is not a fast). |
| Food (from 11 Nov 2026) | 40 | Only the daily tick "I'm fasting today" counts as saying so; a fasting habit in About you no longer turns hours without a logged meal into fasting (it still sets the target hours once ticked). |
| Sleep | 30 | 20 for 7–9 hours (less outside that range) + 10 × quality ÷ 5 |
| Movement | 30 | 15 × steps ÷ target + 15 × active minutes ÷ target (each capped) |

## Mind (100)
| Part | Points | How |
| --- | --- | --- |
| Focus to-dos | 40 | From 4 Nov 2026: Family, Work and Better me, 13⅓ each: 20 % for writing down two to-dos for today, 80 % for finishing them. (1–3 Nov: 20 for each to-do finished, two max; before: Myra's two picks.) |
| Breathing & meditation | 30 | minutes (guided, on my own, or mindful minutes from Apple Health, the larger) ÷ daily target. The card moved here from Soul on 24 Oct 2026. |
| Phone activity | 30 | 30 × content quality (minutes weighted by category: learning, spiritual 100 % … outrage, gossip 0 %), minus 1 point for every 10 social and video minutes over the daily limit; never below 0. Learning and AI tools never count toward the limit. Everyday tools (maps, payments, rides) and music and listening apps (YouTube Music, Spotify, JioSaavn, podcasts, radio), plus any app the person marks "Played in the background (car, music)" (remembered per app), are shown but not scored (founder, 13 Dec 2026, decision 0075). (Founder, 1 Nov 2026: quality matters most; until then quality 18 + within the limit 12.) |

Learning was removed from Mind on 24 Oct 2026.

Phone activity is added each morning for **yesterday** (a full day is only known then) and its 30 points count in **today's** Mind score (founder, 27 Oct 2026; `phoneFrom` on the day, from 27 Oct 2026 on).

## Soul (100)
| Part | Points | How |
| --- | --- | --- |
| Gratitude journal: gratitude | 30 | From 5 Nov 2026: I'm thankful for 12 (4 each, up to three, 20 % of the card); made me laugh 18 (30 %) |
| Gratitude journal: love | 30 | From 5 Nov 2026: I was kind to 18 (30 %); best part of my day 12 (20 %). Days 27 Oct – 4 Nov: thanks 5 each, laugh 7.5, best 7.5, kind 30 |
| Daily Wisdom | 20 | "What it means to me today", a line written, 5 (the tick box was removed 31 Oct 2026; older ticks still count) + "How I lived it today", at least three words, 15 |
| Tao practice | 20 | "What it means to me today", a line written, 5 (the tick box was removed 31 Oct 2026; older ticks still count) + "How I lived it today", at least three words, 15 |

Learning earns 25 %, living it during the day earns 75 % (founder, 26 Oct 2026).

Founder's split, 25 Oct 2026; Gratitude journal from 27 Oct 2026 (days before keep four gratitudes 7.5 each and the old Love card: whom 12, myself 12, done 6).

## Food from 4 Dec 2026: no photo is not punished (founder; decision 0069)
- **With a photo (any meal logged):** Food = 10 for the effort + the day's food scored out of 30 (the earlier 40-point food score × 30/40: fasting hours, dinner time, meals, minus the carb/fat penalty).
- **No photo and no fast:** Food = the recency-weighted average food score (out of 30) of the last 30 days with photos; weight 0.5^(days ago / 10), so a day ten days back counts half as much as yesterday. No effort points. Before any photo: 15 of 30.
- **Declared fast** ("I'm fasting today", only water, black tea or coffee): 40, as before.
- The Food card shows "No photo today: Food uses your recent average. A photo adds 10 for the effort." and the days logged out of the last 7.
- Code: `FOOD_V4_FROM`, `FOOD_EFFORT`, `foodRecall`, `pastFoodOf` in `src/lib/scoring.ts`; the store keeps the past days in step.

## Bands
80+ Flourishing · 60+ Balanced · 40+ Finding your footing · below 40 Needs care (out of 100).

## Trends: Week, Month, Quarter, Year (22 Oct 2026)

Every tab has a D · W · M · Q · Y switch (src/lib/trends.ts). Calendar periods (weeks start Monday). Shown as a line graph (23 Oct 2026; was bars). Week and Month: one point per day; Quarter: per week; Year: per month. A point is the average of the days with data (days without data are left out, never counted as zero); "days" measures (learning, Daily Wisdom) count the days instead. The change is against the previous period of the same kind; under 2% shows as steady. Green or red only where a direction is clearly better (weight follows the person's goal).

## Fasting days (22 Oct 2026)

If the person switches on "I'm fasting today" on the Food card and the day's food stays at or under 60 kcal (water, black tea, black coffee), Food scores the full 40. If more food is logged, the day is scored as a normal day.



**Long fasts (6 Nov 2026):** when the day before had no meals, today's fast counts from that day's start (up to three days back), e.g. Wednesday dinner to Friday lunch counts as one fast of about 40 hours.

**Fasting curve (6 Nov 2026):** for people who fast on purpose (a fasting habit, or "I'm fasting today"), Food is the higher of the usual Food score and points for the hours of the fast: 12 h 8, 16 h 12, 24 h 20, 36 h 40 (straight lines between; steepest from 24 to 36 h; no more after 48 h). From 24 h the card adds a gentle care line.


## Spaces (separate, not in My day; decision 0057)
Each space: five fixed checks × 20 points = 100, marked by Myra from the photo (0 / 10 / 20). Spaces score = average of the
spaces snapped. Not part of Body, Mind, Soul or My day until the wholesome scoring system is designed.

## Sleep quality from a tracker (15 Nov 2026)
When a ring or watch records the sleep stages, quality is not asked. Quality (1–5) = 5 × (0.6 × restorative + 0.4 × settled), at least 1: restorative = (deep + REM) ÷ hours slept ÷ 0.4 (capped at 1); settled = (share of the night asleep − 0.75) ÷ 0.2, from 0 to 1. The Sleep score's quality part (10) uses it. Without stages, the 1–5 tap stays.

## Sleep from a ring or watch: seven parts (19 Nov 2026, decision 0064)
Founder: "all individual elements Oura uses". When a ring or watch records the night (stages present, not typed), Sleep (30)
= 30 × weighted share of seven parts; a part the device did not give is left out and the others share its points:
| Part | Weight | Full marks | Falls to zero |
|---|---|---|---|
| Total sleep | 10 | 7–9 h | 4 h (or 12 h) |
| Efficiency (asleep ÷ in bed) | 4 | 90 % | 70 % |
| Deep sleep | 4 | 1.5 h | 0 |
| REM sleep | 3 | 20 % of sleep (at least 1.2 h) | 0 |
| Restfulness | 3 | woken ≤ 2 times and ≤ 20 min awake | 8 wake-ups / 80 min awake |
| Falling asleep | 3 | 5–20 min (under 5: 70 %) | 60 min |
| Timing (middle of the night's sleep) | 3 | 00:00–03:30 | 3 h outside |
Typed nights keep 20 for hours + 10 for quality. The night's lowest and average heart rate, HRV, breathing rate and blood
oxygen are read and kept (shown as Night vitals) but not scored yet; they are for the learning engine.

## Small extras (16 Nov 2026)
- **Walk after dinner:** 10 minutes or more of walking (about 1,000 steps, from Apple Health) within 45 minutes of dinner adds **2** to Movement. Movement stays at most 30.
- **Morning loosen-up:** the guided 10-minute loosen-up (8 minutes or more) adds **2** to Movement (from 22 Dec 2026, decision 0076). Movement stays at most 30.
- **Someone new this week:** writing who you said hello to adds **3** to Soul on that day (from 22 Dec 2026, decision 0076).
- **Forgiveness practice:** once a week, the 5-minute guided letting-go adds **5** to Soul that day. Soul stays at most 100.

## Soul from 16 Nov 2026 (founder)
The Gratitude journal filled Soul too easily. From 16 Nov 2026 Soul = **Gratitude journal 20** (thankful for three things 4, made me laugh 6, I was kind to 6, best part of my day 4) + **Daily Wisdom 40** (Bhagavad Gita or the chosen tradition) + **Tao 40**. For Daily Wisdom and Tao, learning (reading it, a line on what it means) earns **10** and living it earns up to **30**: Myra (the Soul master) reads the person's own words, written or spoken, and judges how deeply it was lived — a thought or intention 10, a real act 20, a real act that took effort or changed something 30, off topic 0. While her reading is on its way (or offline) a line of three words or more earns 15. Letting go adds 5 once a week; Soul stays at most 100. Earlier days keep their old weights.


## Readiness (separate, not in Body or My day; decision 0071)
Sleep 35 + HRV 25 + resting heart 25 + breathing and temperature 15, each against the person's own usual (28 nights,
at least 4); parts still learning are left out and the rest re-weighted. See `src/lib/readiness.ts`.

## Physical and mental stress (separate, not scored; decision 0072)
Read from 15-minute heart rate and steps against resting heart rate; see `src/lib/stress.ts`. Neither changes any score.
