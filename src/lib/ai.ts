// Talks to the "heal-ai" server function in Supabase. The AI key never lives in the app.
// Every AI feature needs the person to be signed in, so the daily cap and privacy rules apply.

import { FunctionsHttpError } from '@supabase/supabase-js';
import { lang, tr } from './i18n';
import { supabase } from './supabase';
import { cleanPayload } from './jpegClean';
import type { ContentCategoryId } from './types';

export interface MealItem { name: string; grams: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fibre_g?: number; basis: 'IFCT' | 'estimate' | 'mine'; usual?: string; edited?: boolean }
export interface MealResult { items: MealItem[]; confidence: string; note: string; insight: string }
export interface Guidance { headline: string; body: string[]; mind: string[]; soul: string[]; focus?: string[]; cards?: { body?: string; mind?: string; soul?: string }; pick?: 'body' | 'mind' | 'soul' }
export interface Reflection { principle: string; alignment: number; reflection: string }

async function call<T>(action: string, payload: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('AI features need the online version of the app.');
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) throw new Error('Please sign in to use AI features.');
  // Every photo leaves the phone clean (decision 0056): no location, phone model or time hidden inside it.
  payload = cleanPayload(payload);
  const send = () => supabase!.functions.invoke('heal-ai', { body: { action, payload, uiLang: lang() } });
  const t0 = Date.now();
  let { data, error } = await send();
  // A quick network blip (weak signal, switching Wi-Fi): one quiet second try (tester, 9 Nov 2026).
  if (error && !(error instanceof FunctionsHttpError) && Date.now() - t0 < 20_000) ({ data, error } = await send());
  if (error) {
    // The function sends a friendly message in its JSON body; show that when we can.
    let code = '';
    if (error instanceof FunctionsHttpError) {
      const body = await error.context.json().catch(() => null);
      if (body?.error) throw new Error(body.error);
      code = String(error.context?.status ?? '');
    } else code = Date.now() - t0 > 50_000 ? 'slow' : 'net';
    // The short code after the message tells us what went wrong when someone sends a screenshot: the reason, how long
    // the phone waited and how big the photo was, e.g. "(net · 61 s · 4800 KB)".
    const img = ['image_base64', 'image', 'data'].map(k => payload[k]).find(v => typeof v === 'string') as string | undefined;
    const att = (payload.attachment as { data?: string } | undefined)?.data;
    const kb = Math.round(((img ?? att)?.length ?? 0) * 0.75 / 1024);
    const bits = [code || '?', `${Math.round((Date.now() - t0) / 1000)} s`, kb ? `${kb} KB` : ''].filter(Boolean).join(' · ');
    const e = new Error(`${tr('Could not reach the AI just now. Check your connection and try again.')} (${bits})`);
    e.name = 'AiUnreachable';
    throw e;
  }
  if (data?.error) throw new Error(data.error);
  return data.result as T;
}

export const analyseMeal = (image_base64: string, media_type: string, hint: string) =>
  call<MealResult>('meal_photo', { image_base64, media_type, hint });

/** Meal photos (decision 0053): a quick first look in a few seconds, told the person's usual dishes… */
export const analyseMealQuick = (image_base64: string, media_type: string, hint: string, usual: string[]) =>
  call<MealResult>('meal_quick', { image_base64, media_type, hint, usual });
/** …and the careful IFCT check, which runs on the server; ask for its result by id. */
export const startMealCheck = (image_base64: string, media_type: string, hint: string, usual: string[]) =>
  call<{ id: string }>('meal_check_start', { image_base64, media_type, hint, usual });
export const getMealCheck = (id: string) =>
  call<{ status: 'running' | 'done' | 'failed' | 'missing'; result?: MealResult | null }>('meal_check_get', { id });

export const analyseMealText = (text: string) => call<MealResult>('meal_text', { text });

export interface ScreenTimeResult { sessions: { platform: string; app: string; minutes: number; category: ContentCategoryId; group?: 'social' | 'learning' | 'tool' | 'listening' }[]; period: string; date?: string | null; note: string }
export const readScreenTime = (image_base64: string, media_type: string, today: string) => call<ScreenTimeResult>('screen_time', { image_base64, media_type, today });

/** A photo attached with "+" in a text box: a notebook page, a list or a screenshot (founder, 30 Oct 2026). */
export interface NoteTask { title: string; area: 'family' | 'work' | 'self'; due: string | null; repeat: null | 'daily' | 'weekdays' | 'weekly'; at: string | null }
export const readNoteTasks = (image_base64: string, media_type: string, today: string, weekday: string, area?: string) =>
  call<{ tasks: NoteTask[]; note: string }>('read_note', { mode: 'tasks', image_base64, media_type, today, weekday, area });
export const readNoteJournal = (image_base64: string, media_type: string) =>
  call<{ thankful: string[]; laugh: string; kindTo: string; best: string; note: string }>('read_note', { mode: 'journal', image_base64, media_type });
export const readNoteText = (image_base64: string, media_type: string, field?: string) =>
  call<{ text: string }>('read_note', { mode: 'text', image_base64, media_type, field });

/** Myra's first look at a picture dropped into her chat (decision 0046). */
export type UploadKind = 'meal' | 'screen_time' | 'todo' | 'journal' | 'selfie' | 'other';
export const whatIsThis = (image_base64: string, media_type: string) => call<{ kind: UploadKind; sure: number; note: string }>('what_is_this', { image_base64, media_type });

/** A selfie for Face & beauty and "How do you feel today?" (decision 0035). */
export const readSelfie = (image_base64: string, media_type: string) =>
  call<Partial<import('./face').FaceReading> & { isFace?: boolean; note?: string }>('read_selfie', { image_base64, media_type });

export interface ClothReading { isClothing?: boolean; name: string; kind: string; colour: string; dress: string; season?: string; note?: string }
export const readWardrobeItem = (image_base64: string, media_type: string) => call<ClothReading>('wardrobe_item', { image_base64, media_type });
export const planOutfit = (payload: { items: { id: string; name: string; kind: string; colour: string; dress: string; worn?: string }[]; occasion: string[]; todos: string[]; weather: string; sex?: string; avoid?: string[]; when?: 'today' | 'tomorrow' }) =>
  call<{ ids: string[]; why: string; missing?: string }>('outfit', payload);

export interface GoalReading { goal: 'lose' | 'keep' | 'gain'; kg: number | null; weeks: number | null; aims: string; verdict: string; message: string }
/** Myra reads a goal written in plain words (About you). */
export const understandGoal = (goal: string, me: { age: number; sex: string; heightCm: number; weightKg: number }, today: string) =>
  call<GoalReading>('goal_plan', { goal, ...me, today });

/** Myra reads a usual day written in plain words into a timetable (About you). */
export const readRoutine = (text: string) => call<{ routine: import('./routine').RoutineItem[] }>('routine_plan', { text });

/** Learning: what a link teaches, in up to 10 words (from the page's own title and description). */
export const learnFromLink = (url: string, title?: string) => call<{ text: string; found: boolean; site?: string; feelings?: Record<string, number> }>('learn_link', { url, title: title ?? '' });

export const dailyGuidance = (context: string) => call<Guidance>('guidance', { context });

/** Explain a Daily Wisdom passage from any tradition (meaning in the AI's own words, never a copyrighted translation). */
export const explainPassage = (p: { ref: string; original?: string; translit?: string; english?: string }, tradition: string, lang: 'en' | 'hi') =>
  call<{ text: string }>('explain_wisdom', { ref: p.ref, original: p.original ?? '', translit: p.translit ?? '', english: p.english ?? '', tradition, lang });

export const explainVerse = (v: { chapter: number; verse: number; sanskrit: string; transliteration: string }, lang: 'en' | 'hi') =>
  call<{ text: string }>('explain_verse', { ...v, lang });

export const classifyMedia = (text: string) => call<{ category: ContentCategoryId; reason: string }>('classify_media', { text });

export const reflectOnAction = (text: string) => call<Reflection>('reflect_action', { text });

export interface ChatAttachment { kind: 'image' | 'pdf' | 'text'; name: string; uri?: string }
/** What Myra found in a picture and offers to add to the day (decision 0046). */
export interface Offer { kind: Exclude<UploadKind, 'other'> | 'fast' | 'infofast' | 'calm' | 'care'; title: string; lines: string[]; where: string; data: unknown; state?: 'added' | 'no' }
export interface ChatMessage { role: 'user' | 'myra'; text: string; attach?: ChatAttachment; offer?: Offer }
/** The file itself, sent once with the question it belongs to (never stored in the chat history). */
export interface AttachmentData { kind: 'image' | 'pdf' | 'text'; name: string; media_type?: string; data?: string; text?: string }

/** Something Myra prepared in chat for the app to offer as a card (founder, 4 Dec 2026). */
export type MyraAction =
  | { type: 'habit'; title: string; area?: string; repeat?: string; at?: string | null }
  | { type: 'todo'; title: string; area?: string; due?: string | null }
  | { type: 'meal'; words: string }
  | { type: 'fast'; on: boolean }
  | { type: 'infofast'; hours: number }
  | { type: 'calm' }
  | { type: 'care'; item: string; every?: number | null; book?: boolean };

/** Myra, the in-app assistant: answers using the person's own summary and the screen they are on. */
export const askMyra = (messages: ChatMessage[], context: string, page: string, attachment?: AttachmentData, style?: string) =>
  call<{ text: string; feedback?: string; style?: string; actions?: MyraAction[] }>('myra', { messages: messages.slice(-12).map(({ role, text, attach }) => ({ role, text, attach: attach ? { name: attach.name } : undefined })), context, page, attachment, style });

/** Founder's rule (19 Oct 2026): every suggestion shown to the person is one line of at most 10 words. */
export const oneLine = (text: string, max = 10): string => {
  const words = String(text ?? '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  return words.length <= max ? words.join(' ') : words.slice(0, max).join(' ').replace(/[,;:]$/, '') + '…';
};

/** Tomorrow's food plan (founder, 23 Oct 2026). Pass `current` with `tweak` or `swap` to change an existing plan. */
export const planFood = (p: {
  date: string; weekday: string; people: number; context: string; prefs?: string; recent?: string; fibre: number;
  current?: unknown; tweak?: string; swap?: string;
}) => call<unknown>('meal_plan', p);

/** The WhatsApp food message in the cook's language (Hindi and other Indian languages). */
export const translateMessage = (text: string, to: string) => call<{ text: string }>('translate_message', { text, to });

/** Recipes (and the guide's labels) in another language, for Myra's 1-minute cooking guides. */
export const translateRecipes = (meals: { dish: string; portion: string; ingredients: { item: string; qty: string }[]; steps: string[] }[], to: string) =>
  call<{ meals: { dish: string; portion: string; ingredients: { item: string; qty: string }[]; steps: string[] }[]; labels: string[] }>('translate_recipe', { meals, to });

/** Fixed lines of a guided session in a regional language (translated once, kept on the phone). */
export const translateLines = (lines: string[], to: string) => call<{ lines: string[] }>('translate_lines', { lines, to });

/** Spaces (decision 0055): Myra reads a photo of a space at home. With `before` (the earlier changes), it is the after
 *  photo: which changes she can see were made, and a line about what changed. */
export interface SpaceReading { isSpace: boolean; seen: string; frame?: number; points?: number[]; potential?: number; changes: { text: string; why: string; where?: string; spot?: { x: number; y: number } | null }[]; kept?: number[]; note?: string }
/** One photo, or up to 4 still frames from a walk-round video (build 14). */
export const readSpace = (images: { data: string; media_type: string }[], space: string, before?: string[], checks?: string[]) =>
  call<SpaceReading>('space_read', images.length === 1
    ? { image_base64: images[0].data, media_type: images[0].media_type, space, before, checks }
    : { images, space, before, checks });

/** Sunday voice reflection (founder, 15 Nov 2026 idea 5): the person's spoken week, into three short journal lines. */
export const weekReflect = (text: string) => call<{ proud: string; hard: string; next: string }>('week_reflect', { text });

/** How deeply a teaching was lived (16 Nov 2026): Myra's subjective reading, level 0-3 and one warm line. */
export const rateLived = (teaching: string, text: string) => call<{ level: number; line: string }>('rate_lived', { teaching, text });
