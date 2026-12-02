import type { BankItem, Kind } from '../types';
import type { Progress } from '../store/progress';
import { shuffle } from './select';

const DAY = 86_400_000;
/** Days to wait after a correct answer, by Leitner box 0..5. */
export const intervals = [0, 1, 3, 7, 14, 30];
export const maxBox = intervals.length - 1;
export const boxOf = (entry: Progress) => entry.box ?? (entry.bad > entry.ok ? 0 : 1);
export const nextBox = (entry: Progress | undefined, correct: boolean) =>
  correct ? Math.min(maxBox, (entry ? boxOf(entry) : 0) + 1) : 0;

/** Questions the student has answered before and whose waiting time is over, weakest first. */
export function dueItems(bank: readonly BankItem[], progress: Record<string, Progress>, now = Date.now(), limit = 15) {
  return bank
    .filter((item) => {
      const entry = progress[item.uid];
      return !!entry && entry.ok + entry.bad > 0 && entry.last + intervals[boxOf(entry)] * DAY <= now;
    })
    .sort(
      (a, b) =>
        boxOf(progress[a.uid]) - boxOf(progress[b.uid]) || progress[a.uid].last - progress[b.uid].last,
    )
    .slice(0, limit);
}

/** Accuracy per lesson over everything the student has answered, weakest first. */
export function weakness<L extends { id: string; items: readonly BankItem[] }>(
  lessons: readonly L[],
  progress: Record<string, Progress>,
) {
  return lessons
    .map((lesson) => {
      let ok = 0,
        bad = 0;
      for (const item of lesson.items) {
        ok += progress[item.uid]?.ok ?? 0;
        bad += progress[item.uid]?.bad ?? 0;
      }
      return { lesson, tried: ok + bad, accuracy: ok + bad ? Math.round((100 * ok) / (ok + bad)) : 0 };
    })
    .filter((row) => row.tried > 0)
    .sort((a, b) => a.accuracy - b.accuracy);
}

export const modelExamShape: [Kind, number][] = [
  ['fill', 5],
  ['tf', 5],
  ['mcq', 5],
  ['calc', 1],
];
/** One random paper shaped like the printed models: fill, true/false, MCQ, then one calculation. */
export function modelExam(bank: readonly BankItem[], rng = Math.random) {
  return modelExamShape.flatMap(([type, n]) =>
    shuffle(
      bank.filter((item) => item.t === type),
      rng,
    )
      .slice(0, n)
      .sort((a, b) => a.seq - b.seq),
  );
}
