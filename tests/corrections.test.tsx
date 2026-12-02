import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { items } from '../src/bank';
import { Corrections } from '../src/pages/Corrections';
import { Provider } from '../src/store/context';

afterEach(() => {
  cleanup();
  localStorage.clear();
});
it('lists every flagged bank question once, grouped by kind of correction', () => {
  const { container } = render(
    <Provider>
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Corrections />
      </MemoryRouter>
    </Provider>,
  );
  const shown = [...container.querySelectorAll('[data-flag-group]')].map((el) => el.getAttribute('data-flag-group'));
  expect(shown.length).toBe(items.filter((item) => item.flag).length);
  expect(new Set(shown)).toEqual(new Set(['fixed', 'check', 'added', 'typo']));
});
