import type { BankItem, Concept } from '../types';
import { searchKey } from './normalize';

export function indexConcepts(items: readonly BankItem[]) {
  const index = new Map<string, BankItem[]>();
  for (const item of items) {
    for (const id of new Set(item.c)) {
      const linked = index.get(id);
      if (linked) linked.push(item);
      else index.set(id, [item]);
    }
  }
  return index;
}

export function conceptsToReview(questions: readonly BankItem[], concepts: readonly Concept[]) {
  const counts = indexConcepts(questions);
  return concepts
    .flatMap((concept) => {
      const mistakes = counts.get(concept.id)?.length ?? 0;
      return mistakes ? [{ concept, mistakes }] : [];
    })
    .sort((a, b) => b.mistakes - a.mistakes);
}

export function conceptText(concept: Concept) {
  return searchKey(
    [
      concept.title,
      concept.titleAr,
      concept.body,
      ...concept.points,
      concept.tip,
      concept.trap,
      concept.example,
    ]
      .filter(Boolean)
      .join(' '),
  );
}
