import { LessonName } from '../components/LessonName';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { byConcept, byLesson, conceptItems, items, lessons, groups } from '../bank';
import { buildQuiz, lessonRange, shuffle } from '../engine/select';
import { createSession, defaults } from '../engine/session';
import { entityName, kind } from '../i18n';
import { useBank, useNumber } from '../store/context';
import { types, type Kind, type QuizOptions } from '../types';
import { notesLink } from './Notes';

const ids = lessons.map((lesson) => lesson.id);
const amounts = [10, 20, 50] as const;
const sources = {
  all: 'الكل',
  bad: 'أخطائي',
  star: 'المفضلة ⭐',
  new: 'لم أحلها بعد',
};
type Scope = 'all' | 'range' | 'pick';
const scopeNames: Record<Scope, string> = {
  all: 'الكل',
  range: 'من درس إلى درس',
  pick: 'اختيار بالاسم',
};

function boundedNumber(value: number, max: number) {
  return Number.isFinite(value) ? Math.floor(Math.max(0, Math.min(max, value))) : 0;
}

export function QuizSetup() {
  const [params] = useSearchParams();
  const lesson = params.get('lesson');
  const concept = params.get('concept');
  return (
    <Setup
      key={params.toString()}
      group={params.get('group')}
      lesson={lesson && byLesson.has(lesson) ? lesson : null}
      concept={concept && byConcept.has(concept) ? concept : null}
      typeParam={types.find((t) => t === params.get('type')) ?? null}
    />
  );
}

function Setup({
  lesson,
  group,
  concept,
  typeParam,
}: {
  lesson: string | null;
  group: string | null;
  concept: string | null;
  typeParam: Kind | null;
}) {
  const { state, set } = useBank();
  const number = useNumber();
  const navigate = useNavigate();
  const [opts, setOpts] = useState<QuizOptions>(() => {
    if (concept) {
      const linked = conceptItems.get(concept) ?? [];
      return {
        ...defaults(state, [...new Set(linked.map((item) => item.lessonId))]),
        concept,
        shuffle: false,
      };
    }
    const saved = state.quiz
      ? { ...state.quiz, lessons: state.quiz.lessons.filter((id) => byLesson.has(id)) }
      : null;
    const selectedGroup = lessons.filter(l => l.group === group);
    let base = lesson ? defaults(state, [lesson]) : selectedGroup.length
      ? defaults(state, selectedGroup.map(l => l.id)) : saved ?? defaults(state, ids);
    if (base.lessons.some(id => !ids.includes(id))) {
      const topicItems = [...new Set(base.lessons.flatMap(id => byLesson.get(id)?.items.map(q => q.uid) ?? []))];
      const selected = new Set(topicItems);
      base = { ...base, lessons: lessons.filter(l => l.items.some(q => selected.has(q.uid))).map(l => l.id), topicItems };
    }
    return typeParam ? { ...base, types: [typeParam] } : base;
  });
  const [scope, setScope] = useState<Scope>(() =>
    lesson || concept || opts.lessons.length !== ids.length ? 'pick' : 'all',
  );
  const [first, setFirst] = useState(ids[0]);
  const [last, setLast] = useState(ids[ids.length - 1]);
  useEffect(() => {
    set((state) => ({ ...state, quiz: opts }));
  }, [opts, set]);
  const activeConcept = opts.concept ? byConcept.get(opts.concept) : undefined;
  const preview = useMemo(
    () => buildQuiz(items, { ...opts, shuffle: false }, state.items),
    [opts, state.items],
  );
  const pages = preview.map((item) => item.p);
  const amount = opts.count === 'all' ? 'all' : opts.limit;
  const changed = [
    opts.types.length !== types.length,
    opts.source !== 'all',
    !!opts.from || !!opts.to,
    opts.mode !== 'practice',
    !!opts.minutes,
    !!activeConcept || !!opts.topicItems,
    opts.shuffleOptions,
  ].filter(Boolean).length;

  function patch(update: Partial<QuizOptions>) {
    setOpts((previous) => ({ ...previous, ...update }));
  }
  function chooseScope(next: Scope) {
    setScope(next);
    if (next === 'all') patch({ lessons: ids, topicItems: undefined, concept: undefined });
    if (next === 'range') patch({ topicItems: undefined, concept: undefined, lessons: lessonRange(ids, first, last) });
  }
  function pickRange(a: string, b: string) {
    setFirst(a);
    setLast(b);
    patch({ topicItems: undefined, concept: undefined, lessons: lessonRange(ids, a, b) });
  }
  function preset(
    selected: string[],
    kinds: QuizOptions['types'] = [...types],
    source: QuizOptions['source'] = 'all',
  ) {
    setScope('pick');
    patch({ topicItems: undefined, concept: undefined, lessons: selected, types: kinds, source, from: undefined, to: undefined, count: 'all' });
  }
  function toggleGroup(group: typeof lessons, checked: boolean) {
    const chosen = new Set(opts.lessons);
    for (const l of group) {
      if (checked) chosen.add(l.id);
      else chosen.delete(l.id);
    }
    patch({ topicItems: undefined, concept: undefined, lessons: ids.filter((id) => chosen.has(id)) });
  }
  function setAmount(n: 'all' | number) {
    if (n === 'all') patch({ count: 'all' });
    else patch({ count: opts.shuffle ? 'random' : 'first', limit: n });
  }
  function setOrder(random: boolean) {
    patch({
      shuffle: random,
      count: opts.count === 'all' ? 'all' : random ? 'random' : 'first',
    });
  }
  function start() {
    if (state.session && !window.confirm('هل تبدأ كويز جديد بدل الجلسة الجارية؟')) return;
    const selected = opts.shuffle ? shuffle(preview) : preview;
    if (!selected.length) return;
    set((s) => ({ ...s, session: createSession(selected, opts), quiz: opts }));
    navigate('/quiz/run');
  }

  return (
    <div className="setup-simple">
      <div className="page-head">
        <h1>كويز</h1>
      </div>

      <section className="block">
        <h2>الدروس</h2>
        <div className="seg" role="group" aria-label="اختيار الدروس">
          {(Object.keys(scopeNames) as Scope[]).map((s) => (
            <button key={s} type="button" aria-pressed={scope === s} onClick={() => chooseScope(s)}>
              {scopeNames[s]}
            </button>
          ))}
        </div>
        {scope === 'range' && (
          <div className="fields">
            <label>
              من درس
              <select value={first} onChange={(e) => pickRange(e.target.value, last)}>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {number(l.index)} · {entityName(l, state.settings.language)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              إلى درس
              <select value={last} onChange={(e) => pickRange(first, e.target.value)}>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {number(l.index)} · {entityName(l, state.settings.language)}
                  </option>
                ))}
              </select>
            </label>
            <small>{number(opts.lessons.length)} دروس محددة</small>
          </div>
        )}
        {scope === 'pick' && (
          <>
            <div className="chip-row" role="group" aria-label="اختيارات سريعة">
              <button type="button" onClick={() => preset(ids, ['mcq'])}>
                كل MCQ
              </button>
              <button type="button" onClick={() => preset(ids, ['tf'])}>
                كل صح/غلط
              </button>
              <button
                type="button"
                onClick={() => preset(lessons.filter(l => l.group === 'E').map(l => l.id))}
              >
                الإحصاءات الحيوية
              </button>
              <button
                type="button"
                onClick={() => preset(lessons.filter(l => l.group === 'F').map(l => l.id))}
              >
                الامتحانات السابقة
              </button>
              <button type="button" onClick={() => preset(ids, [...types], 'bad')}>
                أخطائي
              </button>
            </div>
            <div className="topic-checks">
              {groups.map(group => {
                const members = lessons.filter(l => l.group === group.id);
                return <div className="pick-line" key={group.id}>
                <input type="checkbox" aria-label={'تحديد '+group.titleAr} checked={members.every(l=>opts.lessons.includes(l.id))} onChange={e=>toggleGroup(members,e.target.checked)}/>
                <details className="pick-group"><summary>{group.titleAr} <small>{number(members.reduce((n,l)=>n+l.items.length,0))} سؤال</small></summary>
                {members.map((l) => (
                <label className="choice" key={l.id}>
                  <input
                    type="checkbox"
                    checked={opts.lessons.includes(l.id)}
                    onChange={(e) => toggleGroup([l], e.target.checked)}
                  />
                  <span>
                    <bdi>{number(l.index)}</bdi> · <LessonName of={l} />
                  </span>
                  <bdi className="chip">{number(l.items.length)}</bdi>
                </label>
              ))}</details></div>;
              })}
            </div>
          </>
        )}
      </section>

      <section className="block">
        <h2>عدد الأسئلة</h2>
        <div className="chip-row" role="group" aria-label="عدد الأسئلة">
          {amounts.map((n) => (
            <button key={n} type="button" aria-pressed={amount === n} onClick={() => setAmount(n)}>
              <bdi>{number(n)}</bdi>
            </button>
          ))}
          <button type="button" aria-pressed={amount === 'all'} onClick={() => setAmount('all')}>
            الكل
          </button>
        </div>
        <div className="seg two" role="group" aria-label="ترتيب الأسئلة">
          <button type="button" aria-pressed={!opts.shuffle} onClick={() => setOrder(false)}>
            بترتيب البنك
          </button>
          <button type="button" aria-pressed={opts.shuffle} onClick={() => setOrder(true)}>
            عشوائي
          </button>
        </div>
      </section>

      <details className="advanced">
        <summary>
          خيارات متقدمة
          {changed > 0 && <bdi className="chip">{number(changed)} مفعّلة</bdi>}
        </summary>
        <div className="advanced-body">
      {state.session && (
        <div className="block actions">
          <Link className="button" to="/quiz/run">
            استكمل الكويز
          </Link>
        </div>
      )}
      {activeConcept && (
        <section className="block">
          <h2>{activeConcept.titleAr}</h2>
          <div className="actions">
            <Link className="button" to={notesLink(activeConcept.id)}>
              الأسئلة المرتبطة
            </Link>
            <button onClick={() => patch({ concept: undefined })}>أزل فلتر المفهوم</button>
          </div>
        </section>
      )}

          {opts.topicItems && <button onClick={() => patch({ topicItems: undefined })}>إزالة تحديد الموضوع</button>}
          <div className="chip-row" role="group" aria-label="أنواع الأسئلة">
            {types.map((t) => (
              <label key={t}>
                <input
                  type="checkbox"
                  checked={opts.types.includes(t)}
                  onChange={(e) =>
                    patch({
                      types: e.target.checked
                        ? [...opts.types, t]
                        : opts.types.filter((type) => type !== t),
                    })
                  }
                />
                {kind[t]}
              </label>
            ))}
          </div>
          <div className="fields">
            <label>
              المصدر
              <select
                value={opts.source}
                onChange={(e) => patch({ source: e.target.value as QuizOptions['source'] })}
              >
                {Object.entries(sources).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              الوضع
              <select
                value={opts.mode}
                onChange={(e) => patch({ mode: e.target.value as QuizOptions['mode'] })}
              >
                <option value="practice">تدريب</option>
                <option value="exam">امتحان</option>
              </select>
            </label>
          </div>
          <div className="fields">
            <label>
              من سؤال #
              <input
                type="number"
                min="1"
                max={items.length}
                value={opts.from ?? ''}
                onChange={(e) =>
                  patch({ from: boundedNumber(e.target.valueAsNumber, items.length) || undefined })
                }
              />
            </label>
            <label>
              إلى سؤال #
              <input
                type="number"
                min="1"
                max={items.length}
                value={opts.to ?? ''}
                onChange={(e) =>
                  patch({ to: boundedNumber(e.target.valueAsNumber, items.length) || undefined })
                }
              />
            </label>
          </div>
          <div className="fields">
            <label>
              مؤقّت بالدقائق (اختياري)
              <input
                type="number"
                min="1"
                value={opts.minutes || ''}
                onChange={(e) =>
                  patch({ minutes: boundedNumber(e.target.valueAsNumber, Number.MAX_SAFE_INTEGER / 60) })
                }
              />
            </label>
            <label>
              ترتيب خيارات الاختيار من متعدد
              <select
                value={Number(opts.shuffleOptions)}
                onChange={(e) => patch({ shuffleOptions: e.target.value === '1' })}
              >
                <option value="0">بترتيب البنك</option>
                <option value="1">عشوائي</option>
              </select>
            </label>
          </div>
        </div>
      </details>

      <div className="action-bar">
        <output aria-live="polite">
          {preview.length ? (
            <>
              <bdi>{number(preview.length)}</bdi> سؤال · <bdi>{number(new Set(preview.map((q) => q.lessonId)).size)}</bdi>{' '}
              درسًا
              {pages.length > 0 && (
                <>
                  {' '}
                  · ص{' '}
                  <bdi dir="ltr">
                    {Math.min(...pages)}–{Math.max(...pages)}
                  </bdi>
                </>
              )}
            </>
          ) : opts.lessons.length === 0 ? (
            'اختار درس واحد على الأقل'
          ) : (
            'مفيش أسئلة مطابقة للاختيار'
          )}
        </output>
        <button className="primary" disabled={!preview.length} onClick={start}>
          ابدأ الكويز
        </button>
      </div>
    </div>
  );
}
