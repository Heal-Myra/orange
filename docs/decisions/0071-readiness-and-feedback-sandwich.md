# 0071 — Readiness card and the feedback sandwich

Date: 11 Dec 2026 · Founder + Claude

## Decision
- **Readiness** (founder: an Oura-like readiness from the Apple Watch, as his Oura ring was lost): the first card under the
  Body gauge, Oura style (thin big number, result word, parts as thin bars, Myra's line). It answers "is my body recovered
  enough for today?" and is **its own number, not part of the Body score or My day**; it may join the "health now" score
  when the wholesome scoring is designed.
- Our own open formula (Oura's is secret), against the person's **own usual** (average of the 28 nights before, at least 4):
  sleep 35 (as the Sleep card scores total sleep), HRV 25 (at or above usual full, −3 per 1% below), resting heart 25
  (lowest heart rate of the night, else resting; −12 per beat above usual), breathing and temperature 15 (−25 per breath a
  minute above usual; −10 per 0.1 °C beyond ±0.3 °C). Parts without enough history say "Learning your usual" and are left out.
  Needs last night's sleep plus one other part. Code: `src/lib/readiness.ts` (tests alongside).
- Myra's line from the score (no AI call): ≥85 harder workout; 70–84 brisk walk, not a hard workout; 55–69 go gently;
  below 55 rest; a breathing or temperature change well off the usual → "Your night looked different. Take it easy today."
  No medical claims.
- **Feedback sandwich** (founder: start with good, give the improvement, close with good): on the Body gauge, a small line
  above Myra's step names the strongest part ("Strong · Sleep 96, a perfect day"; "Best so far" when nothing is strong), Myra's
  step is the care, and a line below names the steady middle part ("Keep going · …"). Parts compared as shares, like the
  circles. Each line opens its card.
- **Cards keep their fixed order** (founder chose B over cards that move by score): people learn where each card is.

## Not yet
Mind and Soul get the sandwich only after the founder sees a picture. A stress score is being looked at separately.
