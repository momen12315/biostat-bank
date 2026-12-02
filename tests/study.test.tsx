import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import index from '../data/lessons.json';
import { byConcept, items, lessons, printedLessons, topicLessons } from '../src/bank';
import { Answer, OptionText, Prompt } from '../src/components/Question';
import { Catalog } from '../src/pages/Home';
import { LessonStudy } from '../src/pages/Study';
import { Provider } from '../src/store/context';
import { types, type BankItem, type Item, type LessonFile } from '../src/types';
const raw = import.meta.glob<LessonFile>('../data/lessons/*.json', { eager: true, import: 'default' });
const future = { v7_startTransition: true, v7_relativeSplatPath: true };
afterEach(() => {
  cleanup();
  localStorage.clear();
});
it('shows the validated totals on home', () => {
  const { container } = render(
    <Provider>
      <MemoryRouter future={future}>
        <Catalog home />
      </MemoryRouter>
    </Provider>,
  );
  // The UI shows Arabic-Indic digits by default (as in the design mockup), so normalise before comparing.
  const western = (text?: string | null) =>
    (text ?? '').replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  expect(western(container.querySelector('[data-total=lessons]')?.textContent)).toBe(String(index.lessons.length));
  expect(western(container.querySelector('[data-total=items]')?.textContent)).toBe('472');
});
it('renders every printed lesson in JSON order, with original references and flags', () => {
  expect(lessons.map((l) => l.id)).toEqual(index.lessons.map((l) => l.id));
  const rawByUid = new Map<string, Item>();
  for (const printed of index.lessons) {
    for (const item of raw['../data/' + printed.file].items) rawByUid.set(printed.id + ':' + item.n, item);
  }
  const seen = new Set<string>();
  for (const lesson of lessons) {
    const { container, unmount } = render(
      <Provider>
        <MemoryRouter future={future}>
          <LessonStudy lesson={lesson} />
        </MemoryRouter>
      </Provider>,
    );
    const cards = [...container.querySelectorAll('[data-uid]')];
    expect(
      cards.map((card) => [
        card.querySelector('[data-number]')?.getAttribute('data-number'),
        card.querySelector('[data-page]')?.getAttribute('data-page'),
      ]),
    ).toEqual(raw['../data/' + lesson.file].items.map((item) => [item.n, String(item.p)]));
    lesson.items.forEach((item, i) => {
      const source = rawByUid.get(item.uid);
      expect(source).toBeDefined();
      expect(seen.has(item.uid)).toBe(false);
      seen.add(item.uid);
      expect(item.seq).toBeGreaterThan(lesson.items[i - 1]?.seq ?? 0);
      expect(cards[i].querySelector('[data-flag]')?.getAttribute('data-flag') ?? undefined).toBe(source?.flag);
      expect(cards[i].querySelector('[data-note]')?.textContent ?? undefined).toBe(source?.note);
      expect(!!cards[i].querySelector('[data-review]')).toBe(!!source?.review);
    });
    unmount();
  }
  expect(seen.size).toBe(rawByUid.size);
});
it('keeps topic study links and covers every printed question once', () => {
  expect(topicLessons.flatMap(l => l.items.map(q => q.uid)).sort()).toEqual(printedLessons.flatMap(l=>l.items.map(q=>q.uid)).sort());
});
it('opens and verifies the شرح panel of every bank item', () => {
  for (const lesson of lessons) {
    const { container, unmount } = render(
      <Provider>
        <MemoryRouter future={future}>
          <LessonStudy lesson={lesson} />
        </MemoryRouter>
      </Provider>,
    );
    const cards = container.querySelectorAll<HTMLElement>('[data-uid]');
    for (const [i, item] of lesson.items.entries()) {
      const button = within(cards[i]).getByRole('button', { name: 'شرح' });
      fireEvent.click(button);
      const entries = [...cards[i].querySelectorAll('[data-concept]')];
      expect(entries.length).toBeGreaterThan(0);
      expect(entries.map((card) => card.getAttribute('data-concept'))).toEqual(item.c);
      for (const [j, id] of item.c.entries()) {
        const concept = byConcept.get(id)!;
        expect(entries[j].querySelector('[data-concept-title]')?.textContent).toBe(concept.titleAr);
        expect(entries[j].querySelector('[data-concept-body]')?.textContent).toBe(concept.body);
        expect(
          [...entries[j].querySelectorAll('[data-concept-points] li')].map((li) => li.textContent),
        ).toEqual(concept.points);
      }
      fireEvent.click(button);
    }
    unmount();
  }
}, 20000);
it('renders each type in English, Arabic and bilingual display', () => {
  for (const type of types) {
    const item = items.find((it) => it.t === type)!;
    for (const language of ['en', 'both', 'ar'] as const) {
      const { container, unmount } = render(
        <>
          <Prompt item={item} language={language} />
          {item.t === 'mcq' && <OptionText item={item} i={0} language={language} />}
          <Answer item={item} language={language} />
        </>,
      );
      if (language !== 'ar')
        expect(container.querySelector('.prompt [dir=ltr][lang=en]')?.textContent).toBe(item.q);
      if (language !== 'en')
        expect(container.querySelector('.prompt [dir=rtl][lang=ar]')?.textContent).toBe(item.ar.q);
      if (language === 'ar') expect(container.querySelector('.prompt [lang=en]')).toBeNull();
      expect(screen.getByText('الإجابة الصحيحة')).toBeTruthy();
      unmount();
    }
  }
});
it('shows English fallback when Arabic text is missing', () => {
  const item = { ...items[0], ar: {} } as BankItem;
  render(<Prompt item={item} language="ar" />);
  expect(screen.getByText('لا توجد ترجمة')).toBeTruthy();
});
vi.stubGlobal('scrollTo', () => {});
