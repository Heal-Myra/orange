# 0075 — Music and apps played in the background are not scored

Date: 13 Dec 2026 · Decided by: founder (go on 22 Dec 2026)

## Decision
- Music, podcast and radio apps (YouTube Music, Spotify, JioSaavn, Gaana, Wynk, Apple Music, Amazon Music, Pocket FM,
  Kuku FM, Podcasts, radio apps) form a new "listening" group: shown in the list as "in the background, not scored",
  never counted toward the social limit or the content quality. Audible and learning apps stay "learning".
- Any app's Edit has "Played in the background (car, music)". Ticking it leaves the app out of the score and is
  remembered for that app (`profile.backgroundApps`), so later screenshots follow it; unticking counts it again.
- Maps, rides and payments were already everyday tools, not scored.
- Scores are worked out live, so past days (e.g. 12 Dec: 209 → 119 social minutes, 6 → 19 of 30) correct themselves.

## Why
Founder: "YouTube music is basically the music playing in car while driving and sometime maps also … user should not be
penalised for these especially if user is travelling."
We did not add an automatic "travel day" allowance: a Screen Time screenshot gives minutes per app, not when they were
used, so it cannot tell driving from scrolling; the per-app choice is reliable and honest.

Code: `groupOf`, `LISTENING_APP`, `phoneContent` in `src/lib/scoring.ts`; Mind › Phone activity rows; heal-ai
screen_time prompt gains the "listening" group. Documented in docs/scoring.md.
