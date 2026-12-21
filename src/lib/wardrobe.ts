// The person's own wardrobe, for the Stylist's look of the day (founder, 22 Dec 2026; decision 0077). Kept on this phone
// only: a tiny photo (about 4 KB) and what the Stylist read from it (name, kind, colour, how dressy). The photo itself is
// read once by the AI and not stored. Days worn are remembered so the same shirt is not suggested three days running.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { shrink } from './photo';

export type ClothKind = 'top' | 'bottom' | 'one-piece' | 'ethnic' | 'layer' | 'footwear' | 'accessory';
export interface Cloth { id: string; name: string; kind: ClothKind | string; colour: string; dress: string; season?: string; thumb?: string; worn: string[]; added: string }
export interface LookPlan { date: string; when: 'today' | 'tomorrow'; ids: string[]; why: string; missing?: string; occasion: string[] }
interface Wardrobe { items: Cloth[]; looks: LookPlan[] }

const KEY = 'heal.wardrobe.v1';
let cache: Wardrobe | null = null;
const listeners = new Set<(w: Wardrobe) => void>();

async function load(): Promise<Wardrobe> {
  if (cache) return cache;
  try { cache = { items: [], looks: [], ...(JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Partial<Wardrobe>) }; } catch { cache = { items: [], looks: [] }; }
  return cache;
}
async function save(w: Wardrobe) {
  cache = w; listeners.forEach(f => f(w));
  try { await AsyncStorage.setItem(KEY, JSON.stringify(w)); } catch { /* kept in memory for now */ }
}

export function useWardrobe(): Wardrobe {
  const [w, setW] = useState<Wardrobe>(cache ?? { items: [], looks: [] });
  useEffect(() => { load().then(setW); listeners.add(setW); return () => { listeners.delete(setW); }; }, []);
  return w;
}

export async function addCloth(c: Omit<Cloth, 'id' | 'worn' | 'added' | 'thumb'>, photoUri?: string): Promise<void> {
  let thumb: string | undefined;
  if (photoUri) { try { const img = await shrink(photoUri, null, null, 160); thumb = `data:${img.type};base64,${img.data}`; } catch { /* a hanger icon instead */ } }
  const w = await load();
  await save({ ...w, items: [...w.items, { ...c, id: Date.now().toString(36), worn: [], added: new Date().toISOString().slice(0, 10), thumb }] });
}
export async function removeCloth(id: string): Promise<void> {
  const w = await load(); await save({ ...w, items: w.items.filter(x => x.id !== id) });
}
/** Mark the pieces worn on a day (each remembers its last 10 days). */
export async function markWorn(ids: string[], date: string): Promise<void> {
  const w = await load();
  await save({ ...w, items: w.items.map(x => ids.includes(x.id) && !x.worn.includes(date) ? { ...x, worn: [date, ...x.worn].slice(0, 10) } : x) });
}
export async function saveLook(l: LookPlan): Promise<void> {
  const w = await load();
  await save({ ...w, looks: [l, ...w.looks.filter(x => !(x.date === l.date && x.when === l.when))].slice(0, 30) });
}

/** The Stylist's occasions for the day (chips). */
export const OCCASIONS = ['Office', 'Meeting', 'Home', 'Gym', 'Party', 'Puja', 'Travel', 'Date'] as const;

/** Today's or tomorrow's weather in one line, from Open-Meteo (free, no key), e.g. "24–31°C, clear". */
export async function fetchWeather(lat: number, lon: number, when: 'today' | 'tomorrow'): Promise<string> {
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${r2(lat)}&longitude=${r2(lon)}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=2`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather');
  const j = await res.json() as { daily?: { temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max?: number[]; weather_code?: number[] } };
  const i = when === 'tomorrow' ? 1 : 0, d = j.daily;
  if (!d) throw new Error('weather');
  return weatherLine(d.temperature_2m_min[i], d.temperature_2m_max[i], d.precipitation_probability_max?.[i], d.weather_code?.[i]);
}

/** WMO weather code to a word (Open-Meteo uses the WMO codes). */
export function weatherLine(min: number, max: number, rain?: number, code?: number): string {
  const sky = code == null ? '' : code === 0 ? 'clear' : code <= 3 ? 'partly cloudy' : code <= 48 ? 'foggy' : code <= 67 ? 'rain' : code <= 77 ? 'snow' : code <= 82 ? 'showers' : 'thunderstorms';
  const wet = rain != null && rain >= 50 && !/rain|showers|thunder/.test(sky) ? `, ${rain}% chance of rain` : '';
  return `${Math.round(min)}–${Math.round(max)}°C${sky ? `, ${sky}` : ''}${wet}`;
}
