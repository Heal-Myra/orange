# 0070 — One habit at a time, from any card; Myra prepares changes in chat

Date: 4–6 Dec 2026 · Decided by: founder

## Decision
1. **Habits:** anything that repeats daily is a habit, and only one is built at a time. Today has one habit card (21 days). A new habit while one runs either starts after it (the default, queued) or replaces it. Weekly and monthly repeats stay reminders. Every card where a daily repeat makes sense has a small "Make this a habit" row (Food, Movement, Breathing & meditation, Gratitude journal, Daily Wisdom, Tao); a habit made from a card ticks itself when that thing is done today (`link`, `linkDone`).
2. **Myra's chat can act:** when the person asks to add or log something, Myra prepares it (habit, to-do, meal by words, fast on or off) as a card with Add and No; nothing is saved until Add. She never says "done" before that. Habits from chat follow rule 1.

## How
`src/lib/habits.ts` (`activeHabit`, `nextHabit`, `planHabit`, `promoteHabit`, `linkDone`), `planHabit` in the tasks store, `MakeHabit.tsx`, Today's `HabitCard`; heal-ai returns `ACTION:` lines as `actions`, turned into cards by `fromActions` in `smartUpload.ts`.

## Why
Founder, 4 Dec 2026: Myra said "Done" for a habit she could not add; habits can come from Body, Mind or Soul, and building one at a time keeps it calm and doable.

## Update, 7 Dec 2026
The "Make this a habit" rows on the cards were removed at the founder's request: habits come from Myra's chat and repeating to-dos. A habit's `link` (ticks itself) stays in the code for later use.
