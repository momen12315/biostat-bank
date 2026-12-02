import type { Item, Response, Grade } from '../types';
import { answerKey, digits, oneEdit } from './normalize';
import { parseNumbers, statistics } from './stats';

export const graded = (score: number, detail = ''): Grade => ({ score, correct: score === 1, detail });
export const blanks = (item: Extract<Item, { t: 'fill' }>) => item.a.split('; ');
function candidates(text: string) {
  return text
    .split(' / ')
    .flatMap((part) => [
      part,
      part.replace(/\([^)]*\)/g, ''),
      ...Array.from(part.matchAll(/\(([^)]+)\)/g), (m) => m[1]),
    ])
    .map(answerKey)
    .filter(Boolean);
}
const close = (a: number, b: number) =>
  Math.abs(a - b) <= 0.011 + Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
export function grade(item: Item, response: Response): Grade {
  const parts = Array.isArray(response)
    ? response.map(String)
    : typeof response === 'string'
      ? [response]
      : [];
  switch (item.t) {
    case 'mcq':
    case 'tf':
      return graded(Number(item.a === response));
    case 'define':
    case 'list':
      return graded(response === 1 || response === 0.5 ? response : 0);
    case 'fill': {
      const english = blanks(item);
      const translated = item.ar.a?.split(/؛\s*|; /);
      const user = Array.isArray(response) ? parts : (parts[0] ?? '').split(/؛\s*|;\s*/);
      const hits = english.filter((part, i) => {
        const value = answerKey(user[i] ?? '');
        const valid = candidates(part).concat(
          candidates(translated?.[i] ?? ''),
          ...(item.alt ?? []).map((alt) =>
            candidates(english.length === 1 ? alt : (alt.split('; ')[i] ?? '')),
          ),
        );
        return valid.some(
          (key) => key === value || (value.length >= 5 && key.length >= 6 && oneEdit(key, value)),
        );
      }).length;
      return graded(hits / english.length, `${hits}/${english.length}`);
    }
    case 'match': {
      const hits = item.pairs.filter(
        (pair, i) =>
          parts[i] !== undefined && parts[i] !== '' && item.pairs[Number(parts[i])]?.[1] === pair[1],
      ).length;
      return graded(hits / item.pairs.length, `${hits}/${item.pairs.length}`);
    }
    case 'calc': {
      let population = false;
      const pop = item.sample ? statistics(item.data, false) : null;
      const hits = item.ask.filter((metric, i) => {
        const raw = parts[i]?.trim() ?? '';
        const expected = item.a[metric];
        if (metric === 'mode') {
          const none = /^(none|no mode|لا يوجد)$/i.test(raw);
          if (expected === 'none') return none;
          const values = parseNumbers(raw.replace(/و/g, ','));
          const targets = Array.isArray(expected) ? expected : [Number(expected)];
          return (
            !!values &&
            values.length === targets.length &&
            values.sort((a, b) => a - b).every((v, j) => close(v, targets[j]))
          );
        }
        const value = parseNumbers(digits(raw));
        if (!value || value.length !== 1 || typeof expected !== 'number') return false;
        if (close(value[0], expected)) return true;
        if (
          (metric === 'variance' || metric === 'sd') &&
          pop &&
          pop[metric] !== null &&
          close(value[0], pop[metric])
        )
          population = true;
        return false;
      }).length;
      return graded(
        hits / item.ask.length,
        population ? 'sample SD uses n−1' : `${hits}/${item.ask.length}`,
      );
    }
  }
}
