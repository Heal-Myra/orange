# 0074 — Every breathing session coached breath by breath, with a background sound you choose

Date: 11 Dec 2026 · Decided by: founder (built 11 Dec, waiting for his "go")

## Decision
For every breathing and meditation practice in the app (the Energy/Calm/Focus sets, Myra's mix, every single practice,
night and care sessions, Yoga Nidra and the Dhamma sitting where it applies):

1. **Background sound, chosen once.** Ten sounds plus "No sound": Forest, Sea waves, Mountain stream, Morning birds,
   Wind blowing, Rain, Night crickets, Tanpura, Singing bowls, Om drone. Chosen on the session's start screen (open
   until chosen once, then one row "Background: Forest · Change") or in Mind › Meditation › Length, voice and sound.
   Kept on the phone for every session until changed; a ♫ button changes it mid-session. Played at half the old
   tanpura volume (0.11, fading in); the tick and chime are softer too (0.35).
2. **A spoken overview first:** how long, each practice with its minutes and why it helps.
3. **Before each practice, how to do it, then "Let's begin."** Every breath in fills from the bottom up: belly, chest,
   collarbones, noticing each; every breath out empties from the top down: collarbones, chest, belly.
4. **Every slow breath called out:** the full call ("Breathe in: belly, chest, collarbones") on the first two breaths of
   a round, then the short call ("Breathe in."). Box breathing calls each hold; Anulom Vilom calls each side ("In, left.").
   On screen: the word, the count beside it (1, 2, 3, 4) and the body part lit up (Belly → Chest → Collarbones).
   Quick breaths (Bhastrika, Kapalbhati) keep the tick and show "7 / 20".

## Why
Founder, after trying the sets: "Sound I found irritating and bit loud … instructions were not detailed … while inhaling
first belly gets filled up then chest and then upper collar … Before start of the session the voice should summarise …
then 'let's begin' and then side by side instruction or readout … use this approach for all meditation practices or
breathing practices ever recommended … anywhere in the app."
The three-part (sectional) breath is the Ayush Common Yoga Protocol's preparatory breathing.

## Consequences
- Sessions are longer by the talking: Calm/Energy/Focus sets about 21 minutes (was 18); Myra's mix about 9 / 13 / 17
  minutes for 5 / 10 / 15. Start screens show the real length.
- The new sounds are made in code (`scripts/make-ambient.py`), like the sound bath: nothing to license. Real recordings
  (licensed) can replace them later without code changes.
- Hindi lines missing from `hi.ts` (the overview carries the session's own minutes) are now translated like any other
  language and kept on the phone.

Code: `src/lib/breathCoach.ts` (how-tos, why, calls, overview), `src/lib/bedSound.ts` + `BedSoundChoice`,
`BreathReadout`, `breathSets.ts`, `mixScript.ts`, `pranayama.ts` cues, `breathe.tsx`, `yoga-nidra.tsx`, `sit.tsx`.
To be checked by a yoga teacher, with 0073.
