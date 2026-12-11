// Happy Orange guided pranayama player (founder, 24 Oct 2026): our own guided session. A breathing circle grows on the
// in-breath and settles on the out-breath, the nostril to use lights up for Anulom Vilom, quick breaths pulse for
// Bhastrika and Kapalbhati, and Myra's voice gives each cue. Minutes count toward Breathing & meditation.
// 11 Dec 2026 (founder): a spoken overview first, a clear how-to and "Let's begin" before each practice, every breath
// called with its count and belly-chest-collarbones on screen, and the background sound the person chose.

import { SET_AIMS, setLines, setScript, type SetAim } from '../lib/breathSets';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import { FullScreen } from '../components/FullScreen';
import { lang, tr } from '../lib/i18n';
import { useGuideText } from '../lib/guideText';
import { optional } from '../lib/native';
import { phasesFor, practice, segmentName, sessionPlan, type Phase, type PracticeId, type Segment } from '../lib/pranayama';
import { useHeal } from '../lib/store';
import { addSession } from '../lib/medSessions';
import { gentleToday } from '../lib/feeling';
import { carePlan } from '../lib/care';
import { todayISO } from '../lib/dates';
import { hasVoice, speak, voiceLang } from '../lib/voice';
import { useServerVoice } from '../lib/serverVoice';
import { hasGuide, sessionStep } from '../lib/practiceGuide';
import { GuideFigure } from '../components/GuideFigure';
import { MixSession } from '../components/MixSession';
import { BedSoundChoice } from '../components/BedSoundChoice';
import { BreathReadout } from '../components/BreathReadout';
import { useBedPlayer, useBedSound } from '../lib/bedSound';
import { BEGIN, HOW, overview, speakSecs, type CoachId } from '../lib/breathCoach';

const Awake = optional(['ExpoKeepAwake'], () => require('expo-keep-awake') as typeof import('expo-keep-awake'));
// Sky blue with black text (founder's choice, 25 Oct 2026).
const C = { bg: '#C4E4F8', ring: '#A9D3EE', ink: '#111111', muted: '#41606E', glow: '#E0794F', calm: '#2F86B5' };
const QUICK = (ph: Phase) => ph.seconds < 2;
/** The word on screen for each kind of breath (the count and the body parts go beside and under it). */
const WORD: Record<Phase['kind'], string> = { in: 'Breathe in', out: 'Breathe out', hold: 'Hold', hum: 'Hmmm', chant: 'Om', pump: 'Out', rest: '' };
const READ_WORDS = ['Breathe in', 'Breathe out', 'Hold', 'Hmmm', 'Om', 'Out', 'In', "Let's begin."];

interface Step { seg: number; phase: Phase; intro?: string; rep?: number; begin?: boolean } // rep: how many times this cue came before in the part

/** Daytime Myra's mix plays the rebuilt, scripted session (decision 0061); night, unwell days, care plans and single
 *  practices keep this player. */
export default function Breathe() {
  const { practice: pid, minutes, lang: gl, set: aimSet } = useLocalSearchParams<{ practice?: string; minutes?: string; lang?: string; set?: string }>();
  const { days } = useHeal();
  const feel = days[todayISO()]?.feeling;
  const h = new Date().getHours();
  // Three practices for an aim, slow and calm (founder, 11 Dec 2026).
  if (aimSet && (SET_AIMS as string[]).includes(aimSet)) {
    const a = aimSet as SetAim, sc = setScript(a, h);
    return <MixSession minutes={Math.round(sc.total / 60)} gLang={gl || lang()} set={{ ...sc, lines: setLines(a, h) }} setName={a === 'energy' ? 'Energy set' : a === 'calm' ? 'Calm set' : 'Focus set'} />;
  }
  const scripted = (pid ?? 'mix') === 'mix' && h >= 5 && h < 20 && !gentleToday(feel) && !(carePlan(feel?.symptoms ?? [])?.breath.length);
  if (scripted) return <MixSession minutes={Math.max(5, Math.min(15, Number(minutes) || 10))} gLang={gl || lang()} />;
  return <ClassicBreathe />;
}

function ClassicBreathe() {
  const { practice: pid, minutes, lang: gl } = useLocalSearchParams<{ practice?: string; minutes?: string; lang?: string }>();
  const gLang: string = gl || lang();
  const { update } = useHeal();
  const choice = (pid ?? 'mix') as PracticeId;
  const mins = Math.max(1, Math.min(60, Number(minutes) || 10));
  const { days } = useHeal();
  const gentle = gentleToday(days[todayISO()]?.feeling);
  const feel = days[todayISO()]?.feeling;
  const care = useMemo(() => carePlan(feel?.symptoms ?? [])?.breath.filter(b => (b as string) !== 'nidra'), [feel]);
  const plan = useMemo<Segment[]>(() => sessionPlan(choice, mins, undefined, gentle, care), [choice, mins, gentle, care]);
  // A spoken overview of the whole session first; each part opens with how to do it and "Let's begin", then its breaths.
  const steps = useMemo<Step[]>(() => {
    const sum = overview(plan.map(sg => ({ id: sg.id as CoachId | 'still', secs: sg.seconds })), plan.reduce((a, sg) => a + sg.seconds, 0));
    const first: Step[] = plan.some(sg => sg.id !== 'still') ? [{ seg: 0, intro: sum, phase: { kind: 'rest', seconds: speakSecs(sum), cue: sum } }] : [];
    return [...first, ...plan.flatMap((seg, k): Step[] => {
      const how = seg.id === 'still' ? '' : HOW[seg.id as CoachId] ?? practice(seg.id).how;
      const introSec = how ? speakSecs(how) : 0;
      const head: Step[] = how ? [{ seg: k, intro: how, phase: { kind: 'rest', seconds: introSec, cue: how } }, { seg: k, begin: true, phase: { kind: 'rest', seconds: 3, cue: BEGIN } }] : [];
      const seen: Record<string, number> = {};
      return [...head, ...phasesFor({ ...seg, seconds: Math.max(10, seg.seconds - introSec - (how ? 3 : 0)) }).map(ph => ({ seg: k, phase: ph, rep: (seen[ph.cue] = (seen[ph.cue] ?? -1) + 1) }))];
    })];
  }, [plan]);
  const totalSec = useMemo(() => steps.reduce((t, s) => t + s.phase.seconds, 0), [steps]);
  // The guide character breathes along with the person (founder, 25 Oct 2026), one pose per phase.
  const figSteps = useMemo(() => steps.map(st => sessionStep(plan[st.seg].id, st.phase)), [steps, plan]);
  // Every line spoken or shown, in the session's own language (built in for English and Hindi; translated once otherwise).
  const allLines = useMemo(() => Array.from(new Set([...steps.flatMap(s => [s.phase.cue, s.phase.short ?? s.phase.cue]), 'Begin', ...READ_WORDS])), [steps]);
  const { say, loading: translating, error: trError } = useGuideText(gLang, allLines);
  // Myra's natural voice (25 Oct 2026): each line made once on our server, then played from the saved file.
  const spokenLines = useMemo(() => (translating ? [] : allLines.map(say)), [allLines, translating, gLang]); // eslint-disable-line react-hooks/exhaustive-deps
  const { preparing } = useServerVoice(gLang, spokenLines, !translating);

  const [i, setI] = useState(-1); // -1 = not started
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [noVoice, setNoVoice] = useState(false);
  const size = useRef(new Animated.Value(0.6)).current;
  const sat = useRef(0), since = useRef<number | null>(null), saved = useRef(false);
  const voice = voiceLang(gLang);
  const done = i >= steps.length;
  // The background sound the person chose (founder, 11 Dec 2026), and a clock for the count on screen.
  const { id: bedId } = useBedSound();
  const bedPl = useBedPlayer(bedId);
  const [soundsOpen, setSoundsOpen] = useState(false);
  const stepAt = useRef(Date.now());
  const [phaseSec, setPhaseSec] = useState(0);
  useEffect(() => { if (!playing) return; const id = setInterval(() => setPhaseSec((Date.now() - stepAt.current) / 1000), 200); return () => clearInterval(id); }, [playing]);
  const preview = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onPick = () => { if (i >= 0) return; bedPl.play(); if (preview.current) clearTimeout(preview.current); preview.current = setTimeout(() => bedPl.pause(), 5000); };
  useEffect(() => { hasVoice(voice).then(v => setNoVoice(!v)).catch(() => {}); }, [voice]);

  const save = () => {
    if (saved.current) return;
    if (since.current) { sat.current += Date.now() - since.current; since.current = null; }
    const m = Math.round(sat.current / 60000);
    if (m > 0) { saved.current = true; update(d => addSession(d, 'guided', choice === 'mix' ? "Myra's mix" : practice(choice).name, m)); }
  };

  // Play each step: move the circle, speak the cue (not on every quick breath), then the next step.
  useEffect(() => {
    if (!playing || i < 0) return;
    if (i >= steps.length) { setPlaying(false); save(); return; }
    const { phase, intro } = steps[i];
    const prev = steps[i - 1]?.phase;
    const target = phase.kind === 'in' ? 1 : phase.kind === 'hold' ? null : phase.kind === 'rest' ? 0.72 : phase.kind === 'pump' ? 0.62 : 0.55;
    if (phase.kind === 'pump') {
      Animated.sequence([
        Animated.timing(size, { toValue: 0.5, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(size, { toValue: 0.68, duration: phase.seconds * 1000 - 250, useNativeDriver: Platform.OS !== 'web' }),
      ]).start();
    } else if (target != null) {
      Animated.timing(size, { toValue: target, duration: phase.seconds * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }).start();
    }
    const firstOfRun = !prev || prev.kind !== phase.kind || prev.cue !== phase.cue;
    stepAt.current = Date.now(); setPhaseSec(0);
    // Every slow breath is called (founder, 11 Dec 2026): the full belly-chest-collarbones call on the first two, then the short call.
    const rep = steps[i].rep ?? 0;
    const line = intro ? say(intro) : QUICK(phase) ? (firstOfRun && prev && QUICK(prev) ? null : firstOfRun && !steps[i - 1]?.begin ? say('Begin') : null)
      : say(rep >= 2 && phase.short ? phase.short : phase.cue);
    let stop = () => {};
    if (voiceOn && line) stop = speak(line, voice, () => {});
    const t = setTimeout(() => setI(n => n + 1), phase.seconds * 1000);
    return () => { clearTimeout(t); if (!QUICK(phase)) stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, playing]);

  useEffect(() => {
    if (playing) { if (preview.current) clearTimeout(preview.current); bedPl.play(); } else bedPl.pause();
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (done) bedPl.pause(); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (playing) { since.current = Date.now(); Awake?.activateKeepAwakeAsync('breathe').catch(() => {}); }
    else { if (since.current) { sat.current += Date.now() - since.current; since.current = null; } try { Awake?.deactivateKeepAwake('breathe'); } catch { /* fine */ } }
  }, [playing]);
  useEffect(() => () => { try { Awake?.deactivateKeepAwake('breathe'); } catch { /* fine */ } }, []);

  const close = () => { setPlaying(false); if (i >= 0) save(); router.canGoBack() ? router.back() : router.replace('/'); };
  const elapsed = i < 0 ? 0 : steps.slice(0, Math.min(i, steps.length)).reduce((t, s) => t + s.phase.seconds, 0);
  const left = Math.max(0, totalSec - elapsed);
  const step = i >= 0 && i < steps.length ? steps[i] : null;
  const seg = step ? plan[step.seg] : null;
  const pr = choice === 'mix' ? null : practice(choice);
  const D = 240;

  return (
    <FullScreen style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
        <Text style={{ color: C.glow, fontWeight: '700', letterSpacing: 1 }}>{tr('HAPPY ORANGE · BREATHE')}</Text>
        <Pressable onPress={close} hitSlop={12} accessibilityLabel={tr('Close')}><Ionicons name="close" size={26} color={C.muted} /></Pressable>
      </View>

      {i < 0 ? (
        <View style={{ flex: 1, paddingHorizontal: 28, justifyContent: 'center', gap: 16 }}>
          <Text style={{ color: C.ink, fontSize: 30, fontWeight: '600' }}>{pr ? tr(pr.name) : care?.length ? tr('Care breathing') : tr("Myra's mix")}</Text>
          <Text style={{ color: C.muted, fontSize: 16 }}>{tr('{n} minutes', { n: mins })} · {plan.filter(s => s.id !== 'still').map(s => tr(segmentName(s.id))).join(' → ')} → {tr('Stillness')}</Text>
          {pr && hasGuide(pr.id) ? (
            <Pressable onPress={() => router.push({ pathname: '/explain', params: { practice: pr.id, lang: gLang } })} accessibilityRole="button">
              <Text style={{ color: C.glow, fontSize: 15, fontWeight: '700' }}>▶ {tr('How to do it')}</Text>
            </Pressable>
          ) : null}
          {pr?.caution ? <Text style={{ color: C.glow, fontSize: 14, lineHeight: 20 }}>{tr(pr.caution)}</Text> : null}
          {!pr && plan.some(s => s.id !== 'still' && practice(s.id).energising) ? <Text style={{ color: C.glow, fontSize: 14, lineHeight: 20 }}>{tr('Bhastrika and Kapalbhati are strong breaths: skip them if pregnant, or with high blood pressure, heart disease, hernia or recent surgery. Empty stomach. Stop if dizzy.')}</Text> : null}
          <Text style={{ color: C.muted, fontSize: 14 }}>{tr('Sit tall on an empty stomach. Myra first tells you the plan, shows each practice, then calls every breath.')}</Text>
          <BedSoundChoice pal={{ ink: C.ink, muted: C.muted, accent: C.glow, chip: C.ring }} onPick={onPick} />
          {translating ? <Text style={{ color: C.muted, fontSize: 14 }}>{tr('Myra is preparing the session in your language…')}</Text>
            : preparing ? <Text style={{ color: C.muted, fontSize: 14 }}>{tr('Preparing Myra\'s voice…')}</Text> : null}
          {trError ? <Text style={{ color: C.glow, fontSize: 14 }}>{trError}</Text> : null}
          {noVoice ? <Text style={{ color: C.muted, fontSize: 14 }}>{tr('This phone has no voice for this language yet, so the words will show on screen. In iPhone Settings › Accessibility › Spoken Content › Voices you can add one.')}</Text> : null}
          <Pressable disabled={translating || preparing} onPress={() => { setI(0); setPlaying(true); }} accessibilityRole="button"
            style={({ pressed }) => ({ backgroundColor: C.glow, borderRadius: 99, paddingVertical: 16, alignItems: 'center', opacity: pressed ? 0.8 : 1, marginTop: 8 })}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>{tr('Start session')}</Text>
          </Pressable>
        </View>
      ) : done ? (
        <View style={{ flex: 1, paddingHorizontal: 28, justifyContent: 'center', gap: 12 }}>
          <Ionicons name="checkmark-circle" size={56} color={C.calm} />
          <Text style={{ color: C.ink, fontSize: 26, fontWeight: '600' }}>{tr('Well done. Sit for a moment before you get up.')}</Text>
          <Text style={{ color: C.muted, fontSize: 16 }}>{tr('Your minutes are added to Breathing & meditation.')}</Text>
        </View>
      ) : (
        <>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text style={{ color: C.muted, fontSize: 14, letterSpacing: 1 }}>{seg ? tr(segmentName(seg.id)).toUpperCase() : ''}</Text>
            <Text style={{ color: C.muted, fontSize: 13, fontVariant: ['tabular-nums'] }}>{Math.floor(left / 60)}:{String(Math.round(left % 60)).padStart(2, '0')}</Text>
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            {/* Myra's guide character does the practice with the person: hands, nostrils, breath, hum (placeholder art, decision 0032). */}
            {i >= 0 && i < figSteps.length ? <GuideFigure step={figSteps[i]} playing={playing} size={Math.min(300, D + 40)} /> : null}
            {step?.intro || step?.begin || step?.phase.kind === 'rest' || !step ? (
              <Text style={{ color: C.ink, fontSize: step?.intro ? 18 : 26, fontWeight: '600', textAlign: 'center', marginTop: 28, paddingHorizontal: 28, lineHeight: step?.intro ? 26 : 34 }}>
                {step ? say(step.phase.cue) : ''}
              </Text>
            ) : (
              <BreathReadout word={say(step.phase.kind === 'in' && QUICK(step.phase) ? 'In' : WORD[step.phase.kind])} since={phaseSec}
                count={QUICK(step.phase) ? undefined : Math.round(step.phase.seconds)}
                layers={QUICK(step.phase) ? undefined : step.phase.kind === 'in' ? 'in' : step.phase.kind === 'out' ? 'out' : undefined}
                pal={{ ink: C.ink, muted: C.muted, accent: C.glow }} />
            )}
            {step && !step.intro && !step.begin && step.phase.side ? <Text style={{ color: C.glow, fontSize: 16, fontWeight: '700', marginTop: 6 }}>{step.phase.side === 'left' ? tr('LEFT') : tr('RIGHT')}</Text> : null}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 36, paddingBottom: 28 }}>
            <Pressable onPress={() => setVoiceOn(v => !v)} hitSlop={10} accessibilityLabel={voiceOn ? tr('Voice off') : tr('Voice on')}>
              <Ionicons name={voiceOn ? 'volume-high-outline' : 'volume-mute-outline'} size={26} color={C.muted} />
            </Pressable>
            <Pressable onPress={() => setPlaying(x => !x)} hitSlop={10} accessibilityLabel={playing ? tr('Pause') : tr('Continue')}
              style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.ring, alignItems: 'center', justifyContent: 'center', marginTop: -18 }}>
              <Ionicons name={playing ? 'pause' : 'play'} size={28} color={C.ink} />
            </Pressable>
            <Pressable onPress={() => setSoundsOpen(o => !o)} hitSlop={10} accessibilityLabel={tr('Background sound')}>
              <Ionicons name="musical-notes-outline" size={26} color={C.muted} />
            </Pressable>
            <Pressable onPress={close} hitSlop={10} accessibilityLabel={tr('End and save')}>
              <Ionicons name="stop-circle-outline" size={26} color={C.muted} />
            </Pressable>
          </View>
          {soundsOpen ? (
            <View style={{ position: 'absolute', left: 16, right: 16, bottom: 110, backgroundColor: C.bg, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.ring }}>
              <BedSoundChoice startOpen pal={{ ink: C.ink, muted: C.muted, accent: C.glow, chip: C.ring }} onPick={() => setSoundsOpen(false)} />
            </View>
          ) : null}
        </>
      )}
    </FullScreen>
  );
}
