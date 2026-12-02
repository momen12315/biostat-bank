import { LessonName } from '../components/LessonName';
import { entityName } from '../i18n';
import { useState } from 'react';
import { InlineBidi } from '../components/InlineBidi';
import { Link, useNavigate } from 'react-router-dom';
import { byId, byLesson, concepts, items, lessons } from '../bank';
import { Answer, OptionText, Prompt, Reference, studyLink, Text } from '../components/Question';
import { createSession, defaults, duration, percent, selfGradeResult } from '../engine/session';
import { kind } from '../i18n';
import { useBank } from '../store/context';
import { letters, types, type BankItem, type Language, type Result } from '../types';
import { ConceptsForMistakes } from './Notes';
import { conceptsToReview } from '../engine/notes';
import { dueItems, weakness } from '../engine/spaced';

function usePractice() {
  const { state, set } = useBank();
  const navigate = useNavigate();
  return (selected: BankItem[]) => {
    if (!selected.length) return;
    if (state.session && !window.confirm('هل تبدأ كويز جديد بدل الجلسة الجارية؟')) return;
    set((s) => ({
      ...s,
      session: createSession(selected, defaults(s, [...new Set(selected.map((q) => q.lessonId))])),
    }));
    navigate('/quiz/run');
  };
}
export function Review() {
  const { state, set } = useBank();
  const [tab, setTab] = useState<'today' | 'bad' | 'star' | 'weak' | 'history'>('today');
  const due = dueItems(items, state.items);
  const selected =
    tab === 'today'
      ? due
      : items.filter((q) => (tab === 'bad' ? state.items[q.uid]?.bad : tab === 'star' && state.items[q.uid]?.star));
  const weak = weakness(lessons, state.items);
  const practice = usePractice();
  return (
    <>
      <div className="page-head">
        <h1>المراجعة</h1>
      </div>
      <div className="actions" aria-label="أقسام المراجعة" role="group">
        {(
          [
            ['today', 'مراجعة اليوم'],
            ['bad', 'أخطائي'],
            ['star', 'المفضلة'],
            ['weak', 'نقاط الضعف'],
            ['history', 'السجل'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'weak' ? (
        <section className="card weak-list">
          {weak.length ? (
            <>
              <p className="muted">دروسك من الأضعف إلى الأقوى حسب إجاباتك في الكويز. ابدأ بالأعلى.</p>
              {weak.map(({ lesson, tried, accuracy }) => (
                <div className="weak-row" key={lesson.id}>
                  <span className="weak-name">
                    <LessonName of={lesson} />
                    <small>
                      <bdi>{tried}</bdi> إجابة
                    </small>
                  </span>
                  <progress aria-label={'نسبة الصواب'} max={100} value={accuracy} />
                  <bdi className="chip">{accuracy}٪</bdi>
                  <Link className="button" to={'/quiz?lesson=' + lesson.id}>
                    كويز
                  </Link>
                </div>
              ))}
            </>
          ) : (
            <p>حل كويز واحد على الأقل وهتظهر هنا نقاط ضعفك.</p>
          )}
        </section>
      ) : tab === 'history' ? (
        <div className="stack">
          {state.history.length ? (
            state.history.map((result, i) => (
              <article className="card lesson-row" key={i}>
                <div>
                  <bdi>{new Date(result.date).toLocaleString('ar-EG')}</bdi>
                  <p>
                    <bdi>{result.ids.length}</bdi> سؤال · <bdi>{percent(result)}%</bdi>
                  </p>
                </div>
                <Link
                  className="button"
                  to="/quiz/result"
                  onClick={() => set((s) => ({ ...s, result }))}
                >
                  النتيجة
                </Link>
              </article>
            ))
          ) : (
            <p>لا توجد محاولات بعد.</p>
          )}
        </div>
      ) : (
        <>
          <div className="actions">
            <button className="primary" disabled={!selected.length} onClick={() => practice(selected)}>
              {tab === 'today' ? 'ابدأ مراجعة اليوم' : 'تدرّب على هذه الأسئلة'}
            </button>
            <span>
              <bdi>{selected.length}</bdi> سؤال
            </span>
          </div>
          {tab === 'today' && (
            <p className="muted">
              الأسئلة اللي جه ميعاد مراجعتها: الغلط يرجع بعد يوم، والصح بعد ٣ أيام ثم أسبوع ثم أسبوعين.
            </p>
          )}
          {!selected.length && <p>{tab === 'today' ? 'مفيش مراجعة مستحقة النهاردة، شغل حلو!' : 'لا توجد أسئلة في هذه القائمة.'}</p>}
          <div className="stack">
            {selected.map((item) => (
              <article className="card question" key={item.uid}>
                <Link to={studyLink(item)}><LessonName of={byLesson.get(item.lessonId)} /></Link>
                <Reference item={item} details />
                <Prompt item={item} language={state.settings.language} />
                <details>
                  <summary>اظهر الإجابة</summary>
                  <Answer item={item} language={state.settings.language} />
                </details>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function Breakdown({
  title,
  rows,
  result,
}: {
  title: string;
  rows: { label: string; ids: string[] }[];
  result: Result;
}) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">المجموعة</th>
            <th scope="col">الأسئلة</th>
            <th scope="col">الدرجة</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .filter((row) => row.ids.length)
            .map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>
                  <bdi>{row.ids.length}</bdi>
                </td>
                <td>
                  <bdi>{percent(result, row.ids)}%</bdi>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </section>
  );
}
function Submitted({ item, result, language }: { item: BankItem; result: Result; language: Language }) {
  const response = result.responses?.[item.uid];
  if (response === undefined || typeof response === 'number') return null;
  if (item.t === 'mcq') {
    const i = letters.indexOf(response as (typeof letters)[number]);
    if (i < 0) return null;
    const order = result.order?.[item.uid];
    return (
      <div>
        <strong>إجابتك</strong>
        <div className="option">
          <bdi>{order ? letters[order.indexOf(i)] : letters[i]}</bdi>
          <OptionText item={item} i={i} language={language} />
        </div>
      </div>
    );
  }
  if (item.t === 'match' && Array.isArray(response))
    return (
      <div>
        <strong>إجابتك</strong>
        <ol>
          {response.map((value, i) => {
            const j = Number(value),
              pair = item.pairs[j];
            return (
              <li key={i}>
                {value === '' || !pair ? (
                  '—'
                ) : (
                  <Text en={pair[1]} ar={item.ar.pairs?.[j]?.[1]} language={language} />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    );
  return (
    <div>
      <strong>إجابتك</strong>
      <p dir="auto" className="submitted">
        <InlineBidi text={typeof response === 'boolean'
            ? response
              ? 'صح'
              : 'غلط'
            : Array.isArray(response)
              ? response.map((v) => (v === '' ? '—' : v)).join(' · ')
              : response}/>
      </p>
    </div>
  );
}
export function QuizResult() {
  const { state, set } = useBank();
  const [all, setAll] = useState(false);
  const practice = usePractice();
  const result = state.result;
  if (!result)
    return (
      <div className="card">
        <h1>النتيجة</h1>
        <p>لا توجد نتيجة بعد.</p>
        <Link className="button" to="/quiz">
          كويز
        </Link>
      </div>
    );
  const correct = result.ids.filter((id) => result.grades[id]?.correct);
  const wrong = result.ids.filter(
    (id) => result.grades[id] && !result.grades[id].correct && !result.skipped.includes(id),
  );
  const resolve = (ids: string[]) =>
    ids.flatMap((id) => {
      const item = byId.get(id);
      return item ? [item] : [];
    });
  const listed = resolve(all ? result.ids : wrong);
  const pending = resolve(result.pending ?? []);
  if (pending.length)
    return (
      <>
        <div className="page-head">
          <h1>التقييم الذاتي</h1>
          <p>قارن ما كتبته بالإجابات النموذجية لإكمال النتيجة.</p>
        </div>
        <div className="stack">
          {pending.map((item) => (
            <article className="card question" key={item.uid}>
              <Reference item={item} details />
              <Prompt item={item} language={state.settings.language} />
              <Submitted item={item} result={result} language={state.settings.language} />
              <Answer item={item} language={state.settings.language} />
              <div className="actions" role="group" aria-label={`قيّم إجابة سؤال ${item.n}`}>
                {(
                  [
                    [0, 'لم أعرف'],
                    [0.5, 'نصف'],
                    [1, 'عرفت'],
                  ] as const
                ).map(([value, label]) => (
                  <button key={value} onClick={() => set((s) => selfGradeResult(s, item.uid, value))}>
                    {label}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      </>
    );
  return (
    <>
      <div className="page-head">
        <h1>النتيجة</h1>
      </div>
      <section className="card result-score">
        <strong>
          <bdi>{percent(result)}%</bdi>
        </strong>
        <dl className="stats">
          <div>
            <dt>إجابة صحيحة</dt>
            <dd>
              <bdi>{correct.length}</bdi>
            </dd>
          </div>
          <div>
            <dt>إجابة خاطئة</dt>
            <dd>
              <bdi>{wrong.length}</bdi>
            </dd>
          </div>
          <div>
            <dt>تم التخطي</dt>
            <dd>
              <bdi>{result.skipped.length}</bdi>
            </dd>
          </div>
          <div>
            <dt>الوقت</dt>
            <dd>
              <bdi>{duration(result.seconds)}</bdi>
            </dd>
          </div>
        </dl>
      </section>
      <div className="actions no-print">
        <button
          className="primary"
          disabled={!wrong.length}
          onClick={() => practice(resolve(wrong).sort((a, b) => a.seq - b.seq))}
        >
          أعد الأسئلة الخاطئة
        </button>
        <button aria-pressed={all} onClick={() => setAll(!all)}>
          {all ? 'راجع الأخطاء' : 'راجع كل الأسئلة'}
        </button>
        <button onClick={() => window.print()}>طباعة</button>
        <Link className="button" to="/quiz">
          العودة إلى الإعداد
        </Link>
      </div>
      <div className="two-col">
        <Breakdown
          title="النتيجة حسب الدرس"
          result={result}
          rows={lessons.map((l) => ({
            label: entityName(l, state.settings.language),
            ids: result.ids.filter((id) => byId.get(id)?.lessonId === l.id),
          }))}
        />
        <Breakdown
          title="النتيجة حسب النوع"
          result={result}
          rows={types.map((t) => ({
            label: kind[t],
            ids: result.ids.filter((id) => byId.get(id)?.t === t),
          }))}
        />
      </div>
      <h2>{all ? 'كل الأسئلة' : 'الأسئلة الخاطئة'}</h2>
      {!listed.length && <p>لا توجد أسئلة خاطئة.</p>}
      <div className="stack">
        {listed.map((item) => (
          <article key={item.uid} className="card question">
            <Link to={studyLink(item)}><LessonName of={byLesson.get(item.lessonId)} /></Link>
            <Reference item={item} details />
            <Prompt item={item} language={state.settings.language} />
            <Submitted item={item} result={result} language={state.settings.language} />
            <p>
              {result.skipped.includes(item.uid)
                ? 'تم التخطي'
                : result.grades[item.uid]?.correct
                  ? '✓ إجابة صحيحة'
                  : '✗ إجابة خاطئة'}{' '}
              · <bdi>{Math.round(100 * (result.grades[item.uid]?.score ?? 0))}%</bdi>
              {result.grades[item.uid]?.detail === 'sample SD uses n−1' && (
                <>
                  {' '}
                  ·{' '}
                  <bdi lang="en" dir="ltr">
                    sample SD uses n−1
                  </bdi>
                </>
              )}
            </p>
            <Answer item={item} language={state.settings.language} order={result.order?.[item.uid]} />
            {item.t === 'fill' && !result.skipped.includes(item.uid) && (
              <div className="actions no-print" role="group" aria-label="تعديل تقييم إجابتك">
                <button onClick={() => set((s) => selfGradeResult(s, item.uid, 1))}>إجابتي صحيحة</button>
                <button onClick={() => set((s) => selfGradeResult(s, item.uid, 0))}>إجابتي خاطئة</button>
              </div>
            )}
          </article>
        ))}
      </div>
      <ConceptsForMistakes ranked={conceptsToReview(resolve(wrong), concepts)} />
    </>
  );
}
