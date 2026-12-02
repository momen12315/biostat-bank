import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Calculator } from '../src/pages/Tools';
import { Provider } from '../src/store/context';

const future = { v7_startTransition: true, v7_relativeSplatPath: true };
afterEach(() => {
  cleanup();
  localStorage.clear();
});
function open(path: string) {
  return render(
    <Provider>
      <MemoryRouter future={future} initialEntries={[path]}>
        <Calculator />
      </MemoryRouter>
    </Provider>,
  );
}
const tile = (container: HTMLElement, english: string) =>
  [...container.querySelectorAll('.stats > div')]
    .find((div) => div.querySelector('dt .en')?.textContent === english)
    ?.querySelector('dd')?.textContent;

it('starts with the how-to open, and the example button fills the numbers', () => {
  const { container } = open('/calculator');
  expect(container.querySelector<HTMLDetailsElement>('details.calc-help')?.open).toBe(true);
  expect(container.querySelector('.stats')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'جرّب مثالًا' }));
  expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('5, 10, 10, 15, 20');
  expect(tile(container, 'Mean')).toBe('12');
  expect(tile(container, 'Median')).toBe('10');
  expect(tile(container, 'Mode')).toBe('10');
  expect(tile(container, 'Range')).toBe('15');
  expect(tile(container, 'Variance')).toBe('32.5');
  fireEvent.click(screen.getByRole('button', { name: 'مسح' }));
  expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('');
  expect(container.querySelector('.stats')).toBeNull();
});
it('keeps the how-to closed when a question sends the numbers, and shows every step of the solution', () => {
  const { container } = open('/calculator?data=5,10,10,15,20&sample=true');
  expect(container.querySelector<HTMLDetailsElement>('details.calc-help')?.open).toBe(false);
  expect(container.querySelector('.formula')?.textContent).toBe(
    [
      'x̄ = Σx / n = 60 / 5 = 12',
      's² = Σ(x − x̄)² / (n − 1) = 130 / 4 = 32.5',
      'SD = √32.5 = 5.700877',
    ].join('\n'),
  );
  expect(
    [...container.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((td) => td.textContent)),
  ).toEqual([
    ['5', '-7', '49'],
    ['10', '-2', '4'],
    ['10', '-2', '4'],
    ['15', '3', '9'],
    ['20', '8', '64'],
  ]);
});
it('switches the divisor and the symbol when the data is a population', () => {
  const { container } = open('/calculator?data=5,10,10,15,20&sample=false');
  expect(container.querySelector('.formula')?.textContent).toContain('σ² = Σ(x − x̄)² / n = 130 / 5 = 26');
  expect(tile(container, 'Variance')).toBe('26');
});
it('explains each measure in plain words, with English names beside them', () => {
  const { container } = open('/calculator?data=1,2,3');
  const legend = container.querySelector<HTMLDetailsElement>('details.calc-legend')!;
  expect(legend.open).toBe(false);
  expect([...legend.querySelectorAll('dt .en')].map((el) => el.textContent)).toEqual([
    'Mean',
    'Median',
    'Mode',
    'Range',
    'Q1 / Q3',
    'Variance',
    'SD',
  ]);
});
