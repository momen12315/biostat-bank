import { Icon } from '../components/Icon';
import { LessonName } from '../components/LessonName';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { byId, byLesson } from '../bank';
import { Answer, CalculatorLink, OptionText, Prompt, Reference, Text } from '../components/Question';
import { useKeys } from '../components/useKeys';
import { blanks, grade, graded } from '../engine/grade';
import { answered, duration, finishSession } from '../engine/session';
import { metric } from '../i18n';
import { useBank, useNumber } from '../store/context';
import { mark, toggleTranslation } from '../store/progress';
import {
  letters,
  type BankItem,
  type Grade,
  type Language,
  type Response,
  type Session,
} from '../types';
import { Explanation } from './Notes';

function Inputs({
  item,
  session,
  language,
  change,
  locked,
}: {
  item: BankItem;
  session: Session;
  language: Language;
  change: (r: Response) => void;
  locked: boolean;
}) {
  const response = session.responses[item.uid];
  const order = session.order[item.uid] ?? [];
  const parts = Array.isArray(response) ? response : [];
  const edit = (i: number, value: string, size: number) =>
    change(Array.from({ length: size }, (_, j) => (i === j ? value : (parts[j] ?? ''))));
  switch (item.t) {
    case 'mcq':
      return (
        <div className="options" role="group" aria-label="الاختيارات">
          {order.map((i, index) => (
            <button
              key={i}
              className="option"
              aria-pressed={response === letters[i]}
              disabled={locked}
              onClick={() => change(letters[i])}
            >
              <bdi className="letter">{letters[index]}</bdi>
              <OptionText item={item} i={i} language={language} />
            </button>
          ))}
        </div>
      );
    case 'tf':
      return (
        <div className="actions">
          {[true, false].map((value) => (
            <button
              key={String(value)}
              disabled={locked}
              aria-pressed={response === value}
              onClick={() => change(value)}
            >
              {value ? 'صح' : 'غلط'}
            </button>
          ))}
        </div>
      );
    case 'fill':
      return (
        <div className="fields">
          {blanks(item).map((_, i, list) => (
            <label key={i}>
              الفراغ <bdi>{i + 1}</bdi>
              <input
                dir="auto"
                value={parts[i] ?? ''}
                disabled={locked}
                onChange={(e) => edit(i, e.target.value, list.length)}
              />
            </label>
          ))}
        </div>
      );
    case 'match':
      return (
        <div className="stack">
          {item.pairs.map(([left], i) => (
            <label key={i}>
              <Text en={left} ar={item.ar.pairs?.[i]?.[0]} language={language} />
              <select
                dir="auto"
                value={parts[i] ?? ''}
                disabled={locked}
                onChange={(e) => edit(i, e.target.value, item.pairs.length)}
              >
                <option value="">اختر الإجابة</option>
                {order.map((j) => (
                  <option
                    dir={language === 'en' ? 'ltr' : 'rtl'}
                    lang={language === 'en' ? 'en' : 'ar'}
                    key={j}
                    value={j}
                  >
                    {language === 'en'
                      ? item.pairs[j][1]
                      : language === 'ar'
                        ? (item.ar.pairs?.[j]?.[1] ?? item.pairs[j][1])
                        : item.pairs[j][1] + ' / ' + (item.ar.pairs?.[j]?.[1] ?? 'لا توجد ترجمة')}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      );
    case 'calc':
      return (
        <div className="fields">
          {item.ask.map((key, i) => (
            <label key={key}>
              {metric[key]}
              <input
                dir="auto"
                inputMode={key === 'mode' ? 'text' : 'decimal'}
                disabled={locked}
                value={parts[i] ?? ''}
                onChange={(e) => edit(i, e.target.value, item.ask.length)}
              />
            </label>
          ))}
        </div>
      );
    case 'define':
    case 'list':
      return session.options.mode === 'exam' ? (
        <label>
          اكتب ما تتذكره
          <textarea
            dir="auto"
            rows={4}
            value={typeof response === 'string' ? response : ''}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      ) : session.revealed.includes(item.uid) ? (
        <div className="actions">
          {[
            [0, 'لم أعرف'],
            [0.5, 'نصف'],
            [1, 'عرفت'],
          ].map(([value, label]) => (
            <button key={value} aria-pressed={response === value} onClick={() => change(Number(value))}>
              {label}
            </button>
          ))}
        </div>
      ) : null;
  }
}
export function QuizRun() {
  const { state } = useBank();
  return state.session?.ids.length ? (
    <Runner session={state.session} />
  ) : (
    <Navigate to="/quiz" replace />
  );
}
function Runner({ session }: { session: Session }) {
  const { state, set } = useBank();
  const number = useNumber();
  const navigate = useNavigate();
  const [now, setNow] = useState(Date.now);
  const title = useRef<HTMLHeadingElement>(null);
  const uid = session.ids[session.index];
  const item = byId.get(uid);
  const elapsed = Math.max(0, Math.floor((now - session.started) / 1000));
  const remaining = session.options.minutes * 60 - elapsed;
  const practice = session.options.mode === 'practice';
  const currentGrade = session.grades[uid];
  const revealed = session.revealed.includes(uid);
  const response = session.responses[uid];
  const review = session.review.includes(uid);
  const recalled = item?.t === 'define' || item?.t === 'list';
  const translated = !!state.translated?.[uid];
  const language = translated ? 'both' : state.settings.language;
  const total = session.ids.length;
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    title.current?.focus();
    if (item) set((s) => mark(s, uid, { seen: true, last: Date.now() }));
  }, [uid, item, set]);
  useEffect(() => {
    if (session.options.minutes && remaining <= 0) {
      set((s) => finishSession(s));
      navigate('/quiz/result', { replace: true });
    }
  }, [remaining, session.options.minutes, set, navigate]);
  function update(change: (value: Session) => Session) {
    set((s) => (s.session ? { ...s, session: change(s.session) } : s));
  }
  function change(value: Response) {
    update((s) => ({ ...s, responses: { ...s.responses, [uid]: value } }));
  }
  function score(value: Grade) {
    update((s) => ({ ...s, grades: { ...s.grades, [uid]: value } }));
  }
  function finish() {
    const unfilled = session.ids.filter(
      (id) => !session.grades[id] && !answered(session.responses[id]),
    ).length;
    if (unfilled && !window.confirm(`باقي ${unfilled} سؤال بدون إجابة. هل تريد إنهاء الكويز؟`)) return;
    set((s) => finishSession(s));
    navigate('/quiz/result', { replace: true });
  }
  function move(delta: number) {
    update((s) => ({ ...s, index: Math.max(0, Math.min(total - 1, s.index + delta)) }));
  }
  function next() {
    if (session.index === total - 1) finish();
    else move(1);
  }
  function reveal() {
    update((s) => ({ ...s, revealed: [...new Set([...s.revealed, uid])] }));
  }
  function check() {
    if (!item) return;
    if (practice && recalled && !revealed) reveal();
    else if (practice && !currentGrade && answered(response)) score(grade(item, response));
    else if (!practice || currentGrade) next();
  }
  useKeys((e) => {
    if (!item) return;
    const key = e.key.toUpperCase();
    if (key === 'ARROWLEFT' || key === 'ARROWRIGHT') {
      e.preventDefault();
      move(key === 'ARROWLEFT' ? 1 : -1);
    }
    if (key === 'ENTER') {
      e.preventDefault();
      check();
    }
    if (currentGrade) return;
    if (item.t === 'tf' && (key === 'T' || key === 'F')) {
      e.preventDefault();
      change(key === 'T');
    }
    if (item.t === 'mcq') {
      const index = /^[1-5]$/.test(key) ? Number(key) - 1 : 'ABCDE'.indexOf(key);
      const choice = index >= 0 && key.length === 1 ? session.order[uid]?.[index] : undefined;
      if (choice !== undefined) {
        e.preventDefault();
        change(letters[choice]);
      }
    }
  }, true);
  if (!item) return <Navigate to="/quiz" replace />;
  const showAnswer = practice && (!!currentGrade || revealed);
  return (
    <div className="runner">
      <div className="page-head">
        <div className="chips">
          <span className="chip">{practice ? 'تدريب' : 'امتحان'}</span>
          <span className="chip">
            الوقت <bdi>{duration(session.options.minutes ? Math.max(0, remaining) : elapsed)}</bdi>
          </span>
        </div>
        <h1 tabIndex={-1} ref={title}>
          <LessonName of={byLesson.get(item.lessonId)} />
        </h1>
        <label className="run-progress">
          السؤال{' '}
          <bdi>
            {number(session.index + 1)}/{number(total)}
          </bdi>
          <progress max={total} value={session.index + 1} />
        </label>
      </div>
      <article className="card question">
        <Reference item={item} details={practice && (!!currentGrade || revealed)} />
        <div className="card-tools">
          <button className="icon-button" title="ترجمة" aria-label="ترجمة" aria-pressed={translated} onClick={() => set(s=>toggleTranslation(s,uid))}><Icon name="translate"/></button>
          {showAnswer && <Explanation key={uid} item={item}/>}
          {practice && <CalculatorLink compact item={item}/>}
        </div>
        <Prompt item={item} language={language} />
        {showAnswer && recalled && <Answer item={item} language={language} notes={practice} />}
        <Inputs
          item={item}
          session={session}
          language={language}
          change={(value) => {
            change(value);
            if (recalled && practice) score(grade(item, value));
          }}
          locked={!!currentGrade && !recalled}
        />
        {practice && item.t === 'fill' && !revealed && !currentGrade && (
          <button onClick={reveal}>اظهر الإجابة</button>
        )}
        {currentGrade && practice && (
          <p role="status" className={currentGrade.correct ? 'right feedback' : 'wrong feedback'}>
            {currentGrade.correct ? '✓ إجابة صحيحة' : '✗ إجابة خاطئة'}{' '}
            {currentGrade.detail === 'sample SD uses n−1' ? (
              <bdi lang="en" dir="ltr">
                {currentGrade.detail}
              </bdi>
            ) : (
              <bdi>{currentGrade.detail}</bdi>
            )}
          </p>
        )}
        {showAnswer && !recalled && (
          <Answer item={item} language={language} order={session.order[uid]} />
        )}
        {practice && item.t === 'fill' && showAnswer && (
          <div className="actions">
            <button onClick={() => score(graded(1))}>إجابتي صحيحة</button>
            <button onClick={() => score(graded(0))}>إجابتي خاطئة</button>
          </div>
        )}
      </article>
      <div className="action-bar run-actions">
        <button className="icon-button" aria-label="السابق" title="السابق" disabled={!session.index} onClick={() => move(-1)}><Icon name="back"/></button>
        <button className="primary" disabled={practice && !currentGrade && (recalled ? revealed : !answered(response))} onClick={check}>
          {practice && !currentGrade ? 'تحقق' : session.index === total-1 ? 'إنهاء' : 'التالي'}
        </button>
        <details className="row-menu"><summary className="icon-button" aria-label="المزيد من الخيارات"><Icon name="more"/></summary>
          <div onClick={event => { if ((event.target as HTMLElement).closest('button,a')) event.currentTarget.closest('details')!.open = false; }}>
            <button onClick={next}>تخطَّ</button>
          <button
            aria-pressed={review}
            onClick={() =>
              update((s) => ({
                ...s,
                review: review ? s.review.filter((id) => id !== uid) : [...s.review, uid],
              }))
            }
          >
            علّم للمراجعة
          </button>

            <Link className="button" to="/quiz">العودة إلى الإعداد</Link>
            <button onClick={finish}>إنهاء</button>
      {!!session.review.length && (
        <div className="actions no-print">
          <span>معلّمة للمراجعة</span>
          {session.review.map((id) => (
            <button key={id} onClick={() => update((s) => ({ ...s, index: s.ids.indexOf(id) }))}>
              <bdi>{session.ids.indexOf(id) + 1}</bdi>
            </button>
          ))}
        </div>
      )}

          </div>
        </details>
      </div>
    </div>
  );
}
