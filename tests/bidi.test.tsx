import { render } from '@testing-library/react';
import { it, expect } from 'vitest';
import notes from '../data/notes.json';
import { InlineBidi } from '../src/components/InlineBidi';

it('keeps English parentheses paired in every concept body and bullet', () => {
  const strings = notes.concepts.flatMap(c => [c.body, ...c.points]);
  expect(strings.some(s => s.includes('(Qualitative = Categorical)'))).toBe(true);
  for (const text of [...strings, 'مثل (SD (sample))، ثم Mean.']) {
    const {container, unmount} = render(<InlineBidi text={text}/>);
    expect(container.textContent).toBe(text);
    const opens: number[] = [];
    let start = 0;
    for (const node of container.childNodes) {
      const value = node.textContent ?? '';
      const isolated = node instanceof HTMLElement && node.matches('bdi[dir=ltr]');
      if (isolated) expect(value).not.toMatch(/[.،:؛]$/);
      for (let i = 0; i < value.length; i++) {
        if (value[i] === '(') opens.push(start + i);
        if (value[i] === ')') {
          const left = opens.pop();
          if (left !== undefined && /[a-z]/i.test(text.slice(left, start+i))) {
            expect(isolated).toBe(true);
            expect(left).toBeGreaterThanOrEqual(start);
          }
        }
      }
      if (isolated) expect(value.match(/\(/g)?.length ?? 0).toBe(value.match(/\)/g)?.length ?? 0);
      start += value.length;
    }
    unmount();
  }
});
