import index from '../data/lessons.json';
import glossary from '../data/glossary.json';
import notes from '../data/notes.json';
import type { BankItem, Concept, Kind, LessonFile } from './types';
import { searchKey } from './engine/normalize';
import { indexConcepts } from './engine/notes';

const files = import.meta.glob<LessonFile>('../data/lessons/*.json', { eager: true, import: 'default' });
let seq = 0;

/** The bank exactly as printed: 27 sections in bank order (kept for references and tests). */
export const printedLessons = index.lessons.map((entry, i) => {
  const file = files['../data/' + entry.file];
  const counts: Partial<Record<Kind, number>> = {};
  const items = file.items.map((item): BankItem => {
    counts[item.t] = (counts[item.t] ?? 0) + 1;
    return { ...item, uid: entry.id + ':' + item.n, seq: ++seq, lessonId: entry.id };
  });
  return { ...entry, descAr: '', index: i + 1, counts, items, sections: file.sections ?? [] };
});
export const printedGroups = index.groups;
const printedItems = printedLessons.flatMap((lesson) => lesson.items);

export const concepts: Concept[] = notes.concepts;
export const conceptGroups = notes.groups;
export const byConcept = new Map(concepts.map((concept) => [concept.id, concept]));

/** Topic views use the same question IDs as the printed lessons. */
const examLessons = new Set(['exam-2023', 'exam-2024', 'exam-2025', 'exam-2026']);
const topicOfConcept = new Map(concepts.map((concept) => [concept.id, concept.group]));
const topics = [
  ...conceptGroups.map((g) => ({ id: g.id, title: g.title, titleAr: g.titleAr, descAr: g.descAr })),
  {
    id: 'exams',
    title: 'Past exams 2023-2026',
    titleAr: 'امتحانات سابقة 2023 - 2026',
    descAr: 'أسئلة الامتحانات السابقة بنماذج الإجابة',
  },
];
const examSections = printedLessons
  .filter((lesson) => examLessons.has(lesson.id))
  .flatMap((lesson) =>
    lesson.sections.map((section) => ({
      id: lesson.id + '/' + section.id,
      title: lesson.id.replace('exam-', '') + ' · ' + section.title,
      ar: lesson.id.replace('exam-', '') + ' · ' + section.ar,
    })),
  );

export const topicLessons = topics
  .map((topic) => {
    const own = printedItems
      .filter((item) => (examLessons.has(item.lessonId) ? 'exams' : (topicOfConcept.get(item.c[0]) ?? 'basics')) === topic.id)
      .map(
        (item): BankItem => ({
          ...item,
          lessonId: topic.id,
          s: topic.id === 'exams' && item.s ? item.lessonId + '/' + item.s : undefined,
        }),
      );
    const counts: Partial<Record<Kind, number>> = {};
    for (const item of own) counts[item.t] = (counts[item.t] ?? 0) + 1;
    const pages = own.length ? Math.min(...own.map((item) => item.p)) + '-' + Math.max(...own.map((item) => item.p)) : '';
    return {
      id: topic.id,
      group: topic.id,
      title: topic.title,
      titleAr: topic.titleAr,
      descAr: topic.descAr,
      pages,
      file: '',
      counts,
      items: own,
      sections: topic.id === 'exams' ? examSections : [],
    };
  })
  .filter((lesson) => lesson.items.length > 0)
  .map((lesson, i) => ({ ...lesson, index: i + 1 }));

export const lessons = topicLessons;
export const items = topicLessons.flatMap((lesson) => lesson.items);
export const byId = new Map(items.map((item) => [item.uid, item]));
export const byLesson = new Map([...topicLessons, ...lessons].map((lesson) => [lesson.id, lesson]));
export const groups = printedGroups;
export const conceptItems = indexConcepts(items);
export { glossary };
function searchable(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'object') return Object.values(value).map(searchable).join(' ');
  return String(value);
}
export const searchIndex = items.map((item) => ({
  item,
  text: searchKey(
    searchable([
      item.q,
      item.x,
      item.note,
      item.ar,
      'a' in item ? item.a : undefined,
      item.t === 'tf' ? (item.a ? 'صح' : 'غلط') : undefined,
      item.t === 'mcq' ? item.o : undefined,
      item.t === 'match' ? item.pairs : undefined,
    ]),
  ),
}));
