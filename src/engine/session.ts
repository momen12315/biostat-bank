import { byId } from '../bank';
import type { BankItem, QuizOptions, Session, Result, Response } from '../types';
import { shuffle } from './select';
import { nextBox } from './spaced';
import { grade, graded } from './grade';
import { mark, type State } from '../store/progress';

export function defaults(state: State, lessons: string[]): QuizOptions {
  return {
    lessons,
    types: ['mcq', 'tf', 'fill', 'match', 'define', 'list', 'calc'],
    source: 'all',
    count: 'all',
    limit: 20,
    shuffle: state.settings.shuffle,
    shuffleOptions: state.settings.shuffleOptions,
    mode: 'practice',
    minutes: 0,
  };
}
export function createSession(items: BankItem[], options: QuizOptions): Session {
  const order: Session['order'] = {};
  for (const item of items) {
    if (item.t === 'mcq') {
      const indexes = item.o.map((_, i) => i);
      order[item.uid] = options.shuffleOptions ? shuffle(indexes) : indexes;
    }
    if (item.t === 'match') order[item.uid] = shuffle(item.pairs.map((_, i) => i));
  }
  return {
    ids: items.map((item) => item.uid),
    index: 0,
    options,
    started: Date.now(),
    responses: {},
    grades: {},
    review: [],
    revealed: [],
    order,
  };
}
export function answered(response: Response) {
  if (Array.isArray(response)) return response.some((value) => String(value).trim() !== '');
  return response !== undefined && (typeof response !== 'string' || response.trim() !== '');
}
export function finishSession(state: State, now = Date.now()): State {
  const session = state.session;
  if (!session) return state;
  const result: Result = {
    ids: session.ids,
    grades: {},
    seconds: Math.max(0, Math.floor((now - session.started) / 1000)),
    date: now,
    skipped: [],
    responses: session.responses,
    order: session.order,
    pending: [],
  };
  if (session.options.minutes) result.seconds = Math.min(result.seconds, session.options.minutes * 60);
  let next = state;
  for (const uid of session.ids) {
    const item = byId.get(uid);
    if (!item) continue;
    const response = session.responses[uid];
    if (
      session.options.mode === 'exam' &&
      (item.t === 'define' || item.t === 'list') &&
      answered(response)
    ) {
      result.pending?.push(uid);
      next = mark(next, uid, { seen: true, last: now });
      continue;
    }
    const scored = session.grades[uid] ?? (answered(response) ? grade(item, response) : undefined);
    result.grades[uid] = scored ?? graded(0);
    if (!scored) {
      result.skipped.push(uid);
      continue;
    }
    const previous = next.items[uid];
    next = mark(next, uid, {
      seen: true,
      last: now,
      ok: (previous?.ok ?? 0) + Number(scored.correct),
      bad: (previous?.bad ?? 0) + Number(!scored.correct),
      box: nextBox(previous, scored.correct),
    });
  }
  return { ...next, result, session: undefined, history: [result, ...state.history].slice(0, 30) };
}
export function selfGradeResult(state: State, uid: string, value: 0 | 0.5 | 1): State {
  const result = state.result;
  if (!result) return state;
  const pending = result.pending?.includes(uid);
  const fill = byId.get(uid)?.t === 'fill' && result.ids.includes(uid) && !result.skipped.includes(uid);
  if (!pending && !fill) return state;
  const priorGrade = pending ? undefined : result.grades[uid];
  const next = {
    ...result,
    pending: result.pending?.filter((id) => id !== uid),
    grades: { ...result.grades, [uid]: graded(value) },
  };
  const previous = state.items[uid];
  return {
    ...mark(state, uid, {
      ok: Math.max(0, (previous?.ok ?? 0) - Number(priorGrade?.correct === true)) + Number(value === 1),
      bad: Math.max(0, (previous?.bad ?? 0) - Number(priorGrade?.correct === false)) + Number(value < 1),
      ...(value < 1 ? { box: 0 } : {}),
    }),
    result: next,
    history: state.history.map((entry) => (entry.date === result.date ? next : entry)),
  };
}
export const percent = (result: Result, ids = result.ids) =>
  ids.length
    ? Math.round((100 * ids.reduce((sum, id) => sum + (result.grades[id]?.score ?? 0), 0)) / ids.length)
    : 0;
export const duration = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
