// Background sound for every breathing and meditation session (founder, 11 Dec 2026: "Sound I found irritating and bit
// loud so let users choose background music … Once he chooses stick to it unless he asks"). Ten calm sounds made in code
// (scripts/make-sounds.py, scripts/make-ambient.py; nothing to license) plus silence. The choice is kept on the phone and
// used by every session until the person changes it. Played quietly under Myra's voice, fading in.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { optional } from './native';

const Audio = optional(['ExpoAudio'], () => require('expo-audio') as typeof import('expo-audio'));
type Player = ReturnType<NonNullable<typeof Audio>['createAudioPlayer']>;

export type BedId = 'forest' | 'sea' | 'stream' | 'birds' | 'wind' | 'rain' | 'crickets' | 'tanpura' | 'bowls' | 'om' | 'none';
export const BEDS: { id: BedId; icon: string; name: string; file?: number }[] = [
  { id: 'forest', icon: '🌳', name: 'Forest', file: require('../../assets/sounds/forest.m4a') },
  { id: 'sea', icon: '🌊', name: 'Sea waves', file: require('../../assets/sounds/sea.m4a') },
  { id: 'stream', icon: '⛰', name: 'Mountain stream', file: require('../../assets/sounds/stream.m4a') },
  { id: 'birds', icon: '🐦', name: 'Morning birds', file: require('../../assets/sounds/birds.m4a') },
  { id: 'wind', icon: '🍃', name: 'Wind blowing', file: require('../../assets/sounds/wind.m4a') },
  { id: 'rain', icon: '🌧', name: 'Rain', file: require('../../assets/sounds/rain.m4a') },
  { id: 'crickets', icon: '🌙', name: 'Night crickets', file: require('../../assets/sounds/crickets.m4a') },
  { id: 'tanpura', icon: '🪕', name: 'Tanpura', file: require('../../assets/sounds/tanpura.m4a') },
  { id: 'bowls', icon: '🥣', name: 'Singing bowls', file: require('../../assets/sounds/bowls.m4a') },
  { id: 'om', icon: '🕉', name: 'Om drone', file: require('../../assets/sounds/om.m4a') },
  { id: 'none', icon: '🔇', name: 'No sound' },
];
/** Quiet under the voice: about half of the old tanpura (0.22), which the founder found loud. */
export const BED_VOLUME = 0.11;
export const bed = (id: BedId) => BEDS.find(b => b.id === id) ?? BEDS[0];

const KEY = 'heal.bedSound';
let current: BedId | null = null, loaded = false;
const listeners = new Set<(id: BedId | null) => void>();
const load = AsyncStorage.getItem(KEY).then(v => { if (!current && v && BEDS.some(b => b.id === v)) current = v as BedId; loaded = true; listeners.forEach(f => f(current)); }).catch(() => { loaded = true; });
void load;

/** The chosen sound (null until the person has chosen once) and a way to change it; the choice is remembered. */
export function useBedSound(): { id: BedId | null; ready: boolean; choose: (id: BedId) => void } {
  const [id, setId] = useState<BedId | null>(current);
  const [ready, setReady] = useState(loaded);
  useEffect(() => {
    const f = (v: BedId | null) => { setId(v); setReady(true); };
    listeners.add(f);
    if (loaded) f(current);
    return () => { listeners.delete(f); };
  }, []);
  const choose = (v: BedId) => { current = v; AsyncStorage.setItem(KEY, v).catch(() => {}); listeners.forEach(f => f(v)); };
  return { id, ready, choose };
}

/** One looping background player that follows the chosen sound: play, pause, switch, fade in. */
export class BedPlayer {
  private p?: Player;
  private id: BedId | null = null;
  private fade?: ReturnType<typeof setInterval>;
  private on = false;
  set(id: BedId | null) {
    if (id === this.id) return;
    this.id = id;
    this.drop();
    const f = id ? bed(id).file : undefined;
    if (!Audio || !f) return;
    Audio.setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true } as never).catch(() => {});
    try { this.p = Audio.createAudioPlayer(f); this.p.loop = true; this.p.volume = 0; } catch { this.p = undefined; }
    if (this.on) this.play();
  }
  play() {
    this.on = true;
    const p = this.p; if (!p) return;
    try { p.play(); } catch { /* fine */ }
    if (this.fade) clearInterval(this.fade);
    this.fade = setInterval(() => { // fade in over about 3 seconds
      try { p.volume = Math.min(BED_VOLUME, p.volume + BED_VOLUME / 15); if (p.volume >= BED_VOLUME && this.fade) clearInterval(this.fade); } catch { /* fine */ }
    }, 200);
  }
  pause() { this.on = false; if (this.fade) clearInterval(this.fade); try { this.p?.pause(); if (this.p) this.p.volume = 0; } catch { /* fine */ } }
  private drop() { if (this.fade) clearInterval(this.fade); try { this.p?.pause(); this.p?.remove(); } catch { /* fine */ } this.p = undefined; }
  release() { this.on = false; this.drop(); this.id = null; }
}

/** A BedPlayer bound to the chosen sound for one screen; released when the screen closes. */
export function useBedPlayer(id: BedId | null): BedPlayer {
  const [pl] = useState(() => new BedPlayer());
  useEffect(() => { pl.set(id); }, [id, pl]);
  useEffect(() => () => pl.release(), [pl]);
  return pl;
}
