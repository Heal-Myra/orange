# 0072 — Physical stress on Body, mental stress on Mind

Date: 11 Dec 2026 · Founder + Claude

## Decision
An Oura-like stress reading from the Apple Watch, split the way the founder asked: a raised heart while **moving** is
physical stress (good stress, Body); a raised heart while **still** is mental stress (Mind). Both read the day's heart
rate and steps in 15-minute slots (`day.health.hr15`, `steps15`) against the person's resting heart rate
(`src/lib/stress.ts`, tests alongside).

- Slots 6 am–10 pm: **effort** = moving (≥150 steps) with the heart ≥ rest + 25; **cool-down** = still within 30 min after
  effort with the heart still settling, counted with physical and never as mental; **stressed** = still with the heart
  ≥ rest + 20; **restful** = still and within rest + 8.
- **Physical stress** card (Body, after Readiness): minutes of effort, the day as bars, hardest stretch, and how the effort
  fits this morning's readiness (aim 60 / 45 / 30 / 15 min for readiness ≥85 / ≥70 / ≥55 / below). Words: No effort yet,
  Room for more, Well matched, More than you were ready for.
- **Mental stress** card (Mind, before Breathing and meditation), labelled **Estimate**: stressed and restful time, the day
  as bars, and a one-tap check-in on the most stressed stretch ("Felt stressed around 3:15 pm? Yes / No, it was something
  else"), kept in `day.stressCheck` to learn each person's pattern later. With 30+ stressed minutes, Myra offers Breathe 2 min.

## Why an estimate
Research on "additional heart rate" (heart rate corrected for movement) separates physical from mental stress only
modestly within a person (van de Ven et al., Psychophysiology 2025: recall 0.32, precision 0.31, but far better than raw
heart rate). Coffee, heat and illness also raise the heart. So the mental card says Estimate and asks the person.

## Not yet
Using the check-in answers to tune each person's thresholds; HRV during the day when the watch records it.
