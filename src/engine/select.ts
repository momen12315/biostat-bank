import type { BankItem, QuizOptions } from '../types';
import type { Progress } from '../store/progress';

export function shuffle<T>(values: readonly T[], rng = Math.random) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function lessonRange(ids: readonly string[], first: string, last: string) {
  const a = ids.indexOf(first),
    b = ids.indexOf(last);
  return a < 0 || b < 0 ? [] : ids.slice(Math.min(a, b), Math.max(a, b) + 1);
}
export function buildQuiz(
  bank: readonly BankItem[],
  opts: QuizOptions,
  progress: Record<string, Progress>,
  rng = Math.random,
) {
  const ids = new Set(opts.lessons),
    types = new Set(opts.types);
  const [min, max] = [opts.from ?? 1, opts.to ?? Infinity].sort((a, b) => a - b);
  const topic = opts.topicItems && new Set(opts.topicItems);
  const matches = bank
    .filter((item) => {
      if (
        !ids.has(item.lessonId) ||
        (topic && !topic.has(item.uid)) ||
        !types.has(item.t) ||
        item.seq < min ||
        item.seq > max ||
        (opts.concept && !item.c.includes(opts.concept))
      )
        return false;
      const entry = progress[item.uid];
      switch (opts.source) {
        case 'bad':
          return !!entry?.bad;
        case 'star':
          return !!entry?.star;
        case 'new':
          return !entry?.ok && !entry?.bad;
        default:
          return true;
      }
    });
  // Order = the order of the bank array: lessons in lesson order, questions in printed order inside each lesson.
  const position = new Map(bank.map((item, i) => [item.uid, i]));
  const byPosition = (a: BankItem, b: BankItem) => (position.get(a.uid) ?? 0) - (position.get(b.uid) ?? 0);
  const limit = Math.max(0, Math.floor(opts.limit));
  const picked =
    opts.count === 'all'
      ? matches
      : opts.count === 'first'
        ? matches.slice(0, limit)
        : shuffle(matches, rng)
            .slice(0, limit)
            .sort(byPosition);
  return opts.shuffle ? shuffle(picked, rng) : picked;
}
