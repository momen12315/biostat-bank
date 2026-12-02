import type { Language, QuizOptions, Result, Session } from '../types';
import { types } from '../types';
export const storageKey = 'biostat-bank:v1';
export interface Progress {
  seen: boolean;
  ok: number;
  bad: number;
  last: number;
  star: boolean;
  /** Leitner box 0..5 used for the daily review. */
  box?: number;
}
export const emptyEntry: Progress = { seen: false, ok: 0, bad: 0, last: 0, star: false };
export type DigitStyle = 'arabic' | 'english';
export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  digits: DigitStyle;
  size: number;
  language: Language;
  answers: boolean;
  shuffle: boolean;
  shuffleOptions: boolean;
}
export interface State {
  version: 1;
  items: Record<string, Progress>;
  history: Result[];
  settings: Settings;
  last?: { lesson: string; uid: string };
  quiz?: QuizOptions;
  translated?: Record<string, boolean>;
  session?: Session;
  result?: Result;
}
export const newProgress = (): State => ({
  version: 1,
  items: {},
  history: [],
  settings: {
    theme: 'light',
    digits: 'arabic',
    size: 1,
    language: 'en',
    answers: false,
    shuffle: false,
    shuffleOptions: false,
  },
});
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === 'string');
const oneOf = (value: unknown, choices: readonly string[]) =>
  typeof value === 'string' && choices.includes(value);
const asMap = (value: unknown, valid: (entry: unknown) => boolean) =>
  record(value) && Object.values(value).every(valid);
const grades = (value: unknown) =>
  asMap(
    value,
    (entry) =>
      record(entry) &&
      typeof entry.score === 'number' &&
      entry.score >= 0 &&
      entry.score <= 1 &&
      entry.correct === (entry.score === 1) &&
      typeof entry.detail === 'string',
  );
const responsePart = (value: unknown) =>
  typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
const responses = (value: unknown) =>
  asMap(
    value,
    (entry) =>
      responsePart(entry) ||
      typeof entry === 'boolean' ||
      (Array.isArray(entry) && entry.every(responsePart)),
  );
const order = (value: unknown) => asMap(value, (entry) => Array.isArray(entry) && entry.every(count));
const quiz = (value: unknown) =>
  record(value) &&
  strings(value.lessons) &&
  (value.topicItems === undefined || strings(value.topicItems)) &&
  strings(value.types) &&
  value.types.every((t) => oneOf(t, types)) &&
  oneOf(value.source, ['all', 'bad', 'star', 'new']) &&
  oneOf(value.count, ['all', 'first', 'random']) &&
  oneOf(value.mode, ['practice', 'exam']) &&
  count(value.limit) &&
  count(value.minutes) &&
  [value.from, value.to].every((v) => v === undefined || count(v)) &&
  typeof value.shuffle === 'boolean' &&
  typeof value.shuffleOptions === 'boolean' &&
  (value.concept === undefined || typeof value.concept === 'string');
const result = (value: unknown) =>
  record(value) &&
  strings(value.ids) &&
  strings(value.skipped) &&
  grades(value.grades) &&
  count(value.seconds) &&
  count(value.date) &&
  (value.pending === undefined || strings(value.pending)) &&
  (value.responses === undefined || responses(value.responses)) &&
  (value.order === undefined || order(value.order));
const session = (value: unknown) =>
  record(value) &&
  strings(value.ids) &&
  count(value.index) &&
  value.index < value.ids.length &&
  count(value.started) &&
  quiz(value.options) &&
  responses(value.responses) &&
  grades(value.grades) &&
  strings(value.review) &&
  strings(value.revealed) &&
  order(value.order);
export function migrate(value: unknown): State {
  if (
    !record(value) ||
    value.version !== 1 ||
    !record(value.items) ||
    !record(value.settings) ||
    !Array.isArray(value.history) ||
    !value.history.every(result) ||
    (value.result !== undefined && !result(value.result)) ||
    (value.quiz !== undefined && !quiz(value.quiz)) ||
    (value.translated !== undefined &&
      !asMap(value.translated, (entry) => typeof entry === 'boolean')) ||
    (value.session !== undefined && !session(value.session)) ||
    (value.last !== undefined &&
      (!record(value.last) ||
        typeof value.last.lesson !== 'string' ||
        typeof value.last.uid !== 'string'))
  )
    throw new Error('ملف التقدم غير صالح');
  const s = value.settings;
  if (
    !['auto', 'light', 'dark'].includes(String(s.theme)) ||
    (s.digits !== undefined && !oneOf(s.digits, ['arabic', 'english'])) ||
    !['en', 'both', 'ar'].includes(String(s.language)) ||
    !count(s.size) ||
    s.size > 3 ||
    [s.answers, s.shuffle, s.shuffleOptions].some((v) => typeof v !== 'boolean')
  )
    throw new Error('إعدادات غير صالحة');
  for (const entry of Object.values(value.items)) {
    if (
      !record(entry) ||
      !count(entry.ok) ||
      !count(entry.bad) ||
      !count(entry.last) ||
      (entry.box !== undefined && !count(entry.box)) ||
      typeof entry.seen !== 'boolean' ||
      typeof entry.star !== 'boolean'
    )
      throw new Error('سجل غير صالح');
  }
  const settings = {
    ...s,
    digits: s.digits ?? 'arabic',
    theme: s.theme === 'auto' && s.digits === undefined ? 'light' : s.theme,
  };
  return { ...value, settings, history: value.history.slice(0, 30) } as unknown as State;
}
export function readProgress(storage: Pick<Storage, 'getItem'>): State {
  try {
    const json = storage.getItem(storageKey);
    return json ? migrate(JSON.parse(json)) : newProgress();
  } catch {
    return newProgress();
  }
}
export function writeProgress(storage: Pick<Storage, 'setItem'>, state: State) {
  storage.setItem(storageKey, JSON.stringify(state));
}
export function mark(state: State, uid: string, patch: Partial<Progress>): State {
  return {
    ...state,
    items: { ...state.items, [uid]: { ...emptyEntry, ...state.items[uid], ...patch } },
  };
}
export function toggleTranslation(state: State, uid: string): State {
  return { ...state, translated: { ...state.translated, [uid]: !state.translated?.[uid] } };
}
