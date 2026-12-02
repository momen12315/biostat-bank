import { describe, expect, it } from 'vitest';
import { items, lessons } from '../src/bank';
import { buildQuiz, lessonRange } from '../src/engine/select';
import { grade } from '../src/engine/grade';
import { parseNumbers, statistics } from '../src/engine/stats';
import { searchKey } from '../src/engine/normalize';
import { createSession, defaults, finishSession } from '../src/engine/session';
import {
  emptyEntry,
  mark,
  migrate,
  newProgress,
  readProgress,
  writeProgress,
} from '../src/store/progress';
import type { Item } from '../src/types';

const ids = lessons.map((l) => l.id);
const opts = defaults(newProgress(), ids);
describe('quiz selection', () => {
  it('includes exact lessons 3 to 5 in both directions', () => {
    const expected = lessons.slice(2, 5).flatMap((l) => l.items);
    for (const [first, last] of [
      [ids[2], ids[4]],
      [ids[4], ids[2]],
    ]) {
      expect(buildQuiz(items, { ...opts, lessons: lessonRange(ids, first, last) }, {})).toEqual(
        expected,
      );
    }
  });
  it('samples in bank order, changes order only on request, preserves the set', () => {
    const request = { ...opts, count: 'random' as const, limit: 10 };
    const ascending = buildQuiz(items, request, {}, () => 0);
    const mixed = buildQuiz(items, { ...request, shuffle: true }, {}, () => 0);
    expect(ascending).toHaveLength(10);
    expect(ascending.map((x) => x.seq)).toEqual(ascending.map((x) => x.seq).sort((a, b) => a - b));
    expect(mixed).not.toEqual(ascending);
    expect(new Set(mixed)).toEqual(new Set(ascending));
  });
  it('applies type, sequence and each source', () => {
    const [a, b, c] = items;
    const progress = {
      [a.uid]: { ...emptyEntry, bad: 1 },
      [b.uid]: { ...emptyEntry, star: true },
      [c.uid]: { ...emptyEntry, ok: 1 },
    };
    const subset = { ...opts, types: ['fill' as const], from: 3, to: 1 };
    expect(buildQuiz(items, { ...subset, source: 'bad' }, progress)).toEqual([a]);
    expect(buildQuiz(items, { ...subset, source: 'star' }, progress)).toEqual([b]);
    expect(buildQuiz(items, { ...subset, source: 'new' }, progress)).toEqual([b]);
    expect(buildQuiz(items, { ...subset, types: ['calc'] }, progress)).toEqual([]);
  });
});
const fill = items.find((q) => q.t === 'fill')!;
describe('grading', () => {
  it.each([
    ['Median', 'median.'],
    ['Standard Deviation (SD)', 'SD'],
    ['Standard Deviation (SD)', 'the standard deviation'],
    ['Interquartile Range / IQR', 'interquartile range'],
    ['Median', 'medan'],
  ])('accepts %s with %s', (answer, typed) => {
    expect(grade({ ...fill, t: 'fill', a: answer }, typed).correct).toBe(true);
  });
  it('grades blanks separately and accepts alt', () => {
    expect(
      grade({ ...fill, t: 'fill', a: 'alpha; beta', alt: ['first; second'] }, ['first', 'wrong']).score,
    ).toBe(0.5);
    expect(grade({ ...fill, t: 'fill', a: 'alpha; beta' }, 'alpha; beta').score).toBe(1);
  });
  it('grades MCQ, boolean and both self-grade types', () => {
    for (const item of items) {
      if (item.t === 'mcq' || item.t === 'tf') expect(grade(item, item.a).correct).toBe(true);
      if (item.t === 'define' || item.t === 'list')
        expect([0, 0.5, 1].map((value) => grade(item, value).score)).toEqual([0, 0.5, 1]);
    }
    const tf = items.find((item) => item.t === 'tf')!;
    expect(grade(tf, 'true').correct).toBe(false);
  });
  it('gives matching and calculation partial credit, recognises modes and population mistake', () => {
    const match = items.find((item) => item.t === 'match')!;
    expect(
      grade(
        match,
        match.pairs.map((_, i) => i),
      ).score,
    ).toBe(1);
    expect(grade(match, [0]).score).toBe(1 / match.pairs.length);
    for (const item of items.filter((item) => item.t === 'calc')) {
      const correct = item.ask.map((metric) =>
        Array.isArray(item.a[metric])
          ? (item.a[metric] as number[]).join(' و ')
          : String(item.a[metric]).replace('none', 'لا يوجد'),
      );
      expect(grade(item, correct).score).toBe(1);
    }
    const calc: Item = {
      ...items.find((item) => item.t === 'calc')!,
      ask: ['mean', 'sd'],
      a: { mean: 12, sd: 5.7 },
    };
    expect(grade(calc, ['12.011', '5.10'])).toEqual({
      score: 0.5,
      correct: false,
      detail: 'sample SD uses n−1',
    });
  });
});
describe('calculator', () => {
  it.each([
    [[5, 10, 10, 15, 20], 12, 10, [10], 15, 32.5, 5.7, 2],
    [[1, 7, 8, 3, 6], 5, 6, [], 7, 8.5, 2.915, 3],
    [[0, 6, 4, 8, 0, 6], 4, 5, [0, 6], 8, 11.2, 3.347, 3],
    [[7, 6, 4, 3, 8, 12, 3, 5], 6, 5.5, [3], 9, 9.143, 3.024, 3],
    [[2, 4, 4, 4, 5, 5, 7, 9], 5, 4.5, [4], 7, 4.571, 2.138, 3],
  ])('computes sample metrics for %j', (input, mean, median, mode, range, variance, sd, digits) => {
    const value = statistics(input);
    expect(value).toMatchObject({ mean, median, mode, range });
    expect(value.variance).toBeCloseTo(variance, 3);
    expect(value.sd).toBeCloseTo(sd, digits);
  });
  it('parses Arabic digits and computes quartiles and population variance', () => {
    expect(parseNumbers('٥، ۱۰\n١٠ ١٥ ٢٠')).toEqual([5, 10, 10, 15, 20]);
    expect(parseNumbers('١ خطأ')).toBeNull();
    expect(statistics([5, 10, 10, 15, 20], false)).toMatchObject({
      variance: 26,
      q1: 7.5,
      q3: 17.5,
      iqr: 10,
      squares: 130,
    });
    expect(searchKey('إِحْصَـاء مَدْرَسَة')).toBe('احصاء مدرسه');
  });
});
describe('progress', () => {
  it('round-trips a resumable session and keeps only 30 attempts', () => {
    const item = items[0];
    const original = {
      ...mark(newProgress(), item.uid, { star: true }),
      session: createSession([item], opts),
    };
    original.session.responses[item.uid] = 'wrong';
    writeProgress(localStorage, original);
    const saved = migrate(JSON.parse(JSON.stringify(readProgress(localStorage))));
    expect(saved).toEqual(original);
    let state = saved;
    for (let i = 0; i < 32; i++) state = finishSession({ ...state, session: saved.session });
    expect(state.history).toHaveLength(30);
    expect(state.items[item.uid]).toMatchObject({ star: true, bad: 32 });
    expect(() => migrate({ version: 2 })).toThrow();
  });
});
