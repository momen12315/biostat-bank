import { expect, it } from 'vitest';
import { items, lessons } from '../src/bank';
import { dueItems, modelExam, nextBox, weakness } from '../src/engine/spaced';
import { emptyEntry, type Progress } from '../src/store/progress';

const DAY = 86_400_000;
const entry = (patch: Partial<Progress>): Progress => ({ ...emptyEntry, ...patch });
it('brings wrong answers back after a day and right ones after longer waits', () => {
  const now = 100 * DAY;
  const [a, b, c, d] = items;
  const progress = {
    [a.uid]: entry({ bad: 1, last: now - 2 * DAY, box: 0 }),
    [b.uid]: entry({ ok: 1, last: now - 2 * DAY, box: 1 }),
    [c.uid]: entry({ ok: 2, last: now - 2 * DAY, box: 2 }),
    [d.uid]: entry({ seen: true }),
  };
  expect(dueItems(items, progress, now).map((q) => q.uid)).toEqual([a.uid, b.uid]);
  expect(nextBox(entry({ box: 5 }), true)).toBe(5);
  expect(nextBox(entry({ box: 3 }), false)).toBe(0);
});
it('ranks lessons from weakest to strongest', () => {
  const progress = {
    [lessons[0].items[0].uid]: entry({ ok: 1, bad: 3 }),
    [lessons[1].items[0].uid]: entry({ ok: 3, bad: 1 }),
  };
  expect(weakness(lessons, progress).map((r) => [r.lesson.id, r.accuracy])).toEqual([
    [lessons[0].id, 25],
    [lessons[1].id, 75],
  ]);
});
it('builds a model paper of 5 fill, 5 true/false, 5 MCQ and 1 calculation', () => {
  const paper = modelExam(items);
  expect(paper.map((q) => q.t)).toEqual([...Array(5).fill('fill'), ...Array(5).fill('tf'), ...Array(5).fill('mcq'), 'calc']);
  expect(new Set(paper.map((q) => q.uid)).size).toBe(16);
});
