export const types = ['mcq', 'tf', 'fill', 'match', 'define', 'list', 'calc'] as const;
export type Kind = (typeof types)[number];
export const metrics = ['mean', 'median', 'mode', 'range', 'variance', 'sd'] as const;
export type Metric = (typeof metrics)[number];
export type Language = 'en' | 'both' | 'ar';
export type Pair = [string, string];
export type Flag = 'fixed' | 'check' | 'added' | 'typo';
export type Letter = 'A' | 'B' | 'C' | 'D' | 'E';
export const letters = ['A', 'B', 'C', 'D', 'E'] as const;
export interface Concept {
  id: string;
  group: string;
  title: string;
  titleAr: string;
  body: string;
  points: string[];
  tip: string;
  trap?: string;
  example?: string;
}
type Common = {
  n: string;
  p: number;
  s?: string;
  q: string;
  x?: string;
  note?: string;
  flag?: Flag;
  bank?: unknown;
  review?: boolean;
  c: string[];
  ar: { q: string; x?: string; note?: string };
};
type Answers = Partial<Record<Exclude<Metric, 'mode'>, number>> & { mode?: number | number[] | 'none' };
export type Item = Common &
  (
    | { t: 'mcq'; o: string[]; a: Letter; chk?: [Metric, number[]]; ar: { o?: string[]; a?: string } }
    | { t: 'tf'; a: boolean; ar: { a?: string } }
    | { t: 'fill'; a: string; alt?: string[]; ar: { a?: string } }
    | { t: 'define'; a: string; ar: { a?: string } }
    | { t: 'list'; a: string[]; ar: { a?: string[] } }
    | { t: 'match'; pairs: Pair[]; ar: { pairs?: Pair[] } }
    | {
        t: 'calc';
        data: number[];
        ask: Metric[];
        sample: boolean;
        a: Answers;
        steps?: string[];
        ar: { steps?: string[] };
      }
  );
export type BankItem = Item & { uid: string; seq: number; lessonId: string };
export interface LessonFile {
  id: string;
  sections?: { id: string; title: string; ar: string }[];
  items: Item[];
}
export type Response = string | boolean | number | (string | number)[] | undefined;
export interface Grade {
  score: number;
  correct: boolean;
  detail: string;
}
export interface QuizOptions {
  concept?: string;
  lessons: string[];
  topicItems?: string[];
  types: Kind[];
  from?: number;
  to?: number;
  source: 'all' | 'bad' | 'star' | 'new';
  count: 'all' | 'first' | 'random';
  limit: number;
  shuffle: boolean;
  shuffleOptions: boolean;
  mode: 'practice' | 'exam';
  minutes: number;
}
export interface Result {
  ids: string[];
  grades: Record<string, Grade>;
  seconds: number;
  date: number;
  skipped: string[];
  responses?: Record<string, Response>;
  order?: Session['order'];
  pending?: string[];
}
export interface Session {
  ids: string[];
  index: number;
  options: QuizOptions;
  started: number;
  responses: Record<string, Response>;
  grades: Record<string, Grade>;
  review: string[];
  revealed: string[];
  order: Record<string, number[]>;
}
