import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import { conceptGroups, conceptItems, concepts, items } from '../src/bank';
import { graded } from '../src/engine/grade';
import { createSession, defaults, finishSession, selfGradeResult } from '../src/engine/session';
import { NotesPage } from '../src/pages/Notes';
import { QuizSetup } from '../src/pages/QuizSetup';
import { QuizResult } from '../src/pages/Review';
import { Provider } from '../src/store/context';
import { newProgress, readProgress, writeProgress } from '../src/store/progress';

const future = { v7_startTransition: true, v7_relativeSplatPath: true };
afterEach(() => {
  cleanup();
  localStorage.clear();
});
it('lists all concepts in group order and counts reverse links; searches both languages', () => {
  const { container } = render(
    <MemoryRouter future={future}>
      <NotesPage />
    </MemoryRouter>,
  );
  expect(
    [...container.querySelectorAll('[data-concept-group]')].map((element) =>
      element.getAttribute('data-concept-group'),
    ),
  ).toEqual(conceptGroups.map((group) => group.id));
  expect(container.querySelectorAll('[data-concept]')).toHaveLength(41);
  for (const concept of concepts) {
    const expected = items.filter((item) => item.c.includes(concept.id));
    expect(conceptItems.get(concept.id)).toEqual(expected);
    expect(
      container.querySelector(`[data-concept="${concept.id}"] [data-linked-count]`)?.textContent,
    ).toBe(String(expected.length));
  }
  const first = concepts[0];
  const search = screen.getByRole('searchbox');
  for (const query of [first.title, first.titleAr]) {
    fireEvent.change(search, { target: { value: query } });
    expect(container.querySelector(`[data-concept="${first.id}"]`)).toBeTruthy();
    expect(container.querySelectorAll('[data-concept]').length).toBeLessThan(41);
  }
});
it('ranks exactly the concepts associated with wrong answers and opens a quiz with their linked items', async () => {
  const chosen = items.filter((item) => item.t === 'mcq').slice(0, 5);
  const wrong = chosen.slice(0, 4);
  const result = {
    date: 1,
    seconds: 20,
    ids: chosen.map((item) => item.uid),
    skipped: [chosen[4].uid],
    grades: Object.fromEntries(chosen.map((item) => [item.uid, graded(0)])),
  };
  writeProgress(localStorage, { ...newProgress(), result });
  const { container } = render(
    <Provider>
      <MemoryRouter future={future} initialEntries={['/quiz/result']}>
        <Routes>
          <Route path="/quiz/result" element={<QuizResult />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/quiz" element={<QuizSetup />} />
          <Route path="/quiz/run" element={<p>started</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  const expected = concepts
    .map((concept) => ({
      id: concept.id,
      count: wrong.filter((item) => item.c.includes(concept.id)).length,
    }))
    .filter((row) => row.count)
    .sort((a, b) => b.count - a.count);
  const ranked = [...container.querySelectorAll('[data-review-concept]')];
  expect(
    ranked.map((row) => ({
      id: row.getAttribute('data-review-concept'),
      count: Number(row.querySelector('bdi')?.textContent),
    })),
  ).toEqual(expected);
  fireEvent.click(within(ranked[0] as HTMLElement).getByRole('link'));
  await screen.findByRole('heading', { name: 'الشرح', level: 1 });
  const id = expected[0].id;
  const card = container.querySelector(`[data-concept="${id}"]`)! as HTMLElement;
  fireEvent.click(within(card).getByRole('link', { name: 'اختبرني على هذا المفهوم' }));
  fireEvent.click(await screen.findByRole('button', { name: 'ابدأ الكويز' }));
  await screen.findByText('started');
  expect(readProgress(localStorage).session?.ids).toEqual(
    items.filter((item) => item.c.includes(id)).map((item) => item.uid),
  );
});
it('holds self-grading until the exam is finished and updates history and progress once', () => {
  const item = items.find((item) => item.t === 'define')!;
  const state = newProgress();
  const session = createSession([item], { ...defaults(state, [item.lessonId]), mode: 'exam' });
  session.responses[item.uid] = 'draft';
  const finished = finishSession({ ...state, session });
  expect(finished.result?.pending).toEqual([item.uid]);
  expect(finished.items[item.uid].bad).toBe(0);
  const scored = selfGradeResult(finished, item.uid, 0.5);
  expect(scored.result?.grades[item.uid].score).toBe(0.5);
  expect(scored.items[item.uid].bad).toBe(1);
  expect(scored.history[0]).toEqual(scored.result);
  expect(selfGradeResult(scored, item.uid, 1)).toBe(scored);
});

it('replaces a fill grade without double-counting attempts or mistakes', () => {
  const item = items.find((question) => question.t === 'fill')!;
  const state = newProgress();
  const session = createSession([item], defaults(state, [item.lessonId]));
  session.responses[item.uid] = 'wrong';
  const finished = finishSession({ ...state, session });
  const corrected = selfGradeResult(finished, item.uid, 1);
  expect(corrected.items[item.uid]).toMatchObject({ ok: 1, bad: 0 });
  const repeated = selfGradeResult(corrected, item.uid, 1);
  expect(repeated.items[item.uid]).toMatchObject({ ok: 1, bad: 0 });
  expect(repeated.history[0].grades[item.uid].correct).toBe(true);
});
