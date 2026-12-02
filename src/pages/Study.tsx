import { LessonName } from '../components/LessonName';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { byLesson, lessons, topicLessons } from '../bank';
import {
  Answer,
  CalculatorLink,
  Copy,
  Notes,
  OptionText,
  PrintAnswer,
  Prompt,
  Reference,
  Text,
} from '../components/Question';
import { useKeys } from '../components/useKeys';
import { shuffle } from '../engine/select';
import { kind } from '../i18n';
import { useBank } from '../store/context';
import { mark, toggleTranslation } from '../store/progress';
import { letters, types, type BankItem, type Kind, type Language } from '../types';

import { ConceptExplanation } from './Notes';

export function StudyCard({
  item,
  language,
  shown,
  translated,
  active,
  onActivate,
  onReveal,
  onTranslate,
}: {
  item: BankItem;
  language: Language;
  shown: boolean;
  translated: boolean;
  active: boolean;
  onActivate: () => void;
  onReveal: () => void;
  onTranslate: () => void;
}) {
  const { state, set } = useBank();
  const [explain, setExplain] = useState(false);
  const star = !!state.items[item.uid]?.star;
  const lang = translated ? 'both' : language;
  const [rightOrder] = useState(() => (item.t === 'match' ? shuffle(item.pairs.map((_, i) => i)) : []));
  return (
    <article
      className={'card question ' + (active ? 'active-card' : '')}
      id={'item-' + item.uid}
      tabIndex={-1}
      data-uid={item.uid}
      onFocus={onActivate}
      aria-label={`سؤال ${item.n}، صفحة ${item.p}`}
    >
      <Reference item={item} details />
      <Prompt item={item} language={lang} />
      {item.t === 'mcq' && (
        <ol className="options">
          {item.o.map((_, i) => (
            <li className={'option ' + (shown && letters[i] === item.a ? 'right' : '')} key={i}>
              <bdi className="letter">
                {letters[i]}
                {shown && letters[i] === item.a ? ' ✓' : ''}
              </bdi>
              <OptionText item={item} i={i} language={lang} />
            </li>
          ))}
        </ol>
      )}
      {item.t === 'tf' && !shown && (
        <p className="screen-only">
          <bdi dir="ltr" lang="en">
            {lang === 'ar' ? '' : 'True / False'}
          </bdi>
          {lang !== 'en' && <bdi> {lang === 'both' ? ' · ' : ''}صح / غلط</bdi>}
        </p>
      )}
      {item.t === 'match' && !shown && (
        <div className="two-col screen-only">
          <ol>
            {item.pairs.map(([left], i) => (
              <li key={i}>
                <Text en={left} ar={item.ar.pairs?.[i]?.[0]} language={lang} />
              </li>
            ))}
          </ol>
          <ol>
            {rightOrder.map((i) => (
              <li key={i}>
                <Text en={item.pairs[i][1]} ar={item.ar.pairs?.[i]?.[1]} language={lang} />
              </li>
            ))}
          </ol>
        </div>
      )}
      <Notes item={item} language={lang} />
      {shown && (
        <div className="screen-only">
          <Answer item={item} language={lang} notes={false} />
        </div>
      )}
      <PrintAnswer item={item} language={lang} />
      <div className="card-tools no-print">
        <button className="icon-button" aria-label={shown ? 'اخفِ الإجابة' : 'اظهر الإجابة'} title={shown ? 'اخفِ الإجابة' : 'اظهر الإجابة'} aria-expanded={shown} onClick={onReveal}><Icon name="check"/></button>
        <button className="icon-button" aria-label="ترجمة" title="ترجمة" aria-pressed={translated} onClick={onTranslate}><Icon name="translate"/></button>
        <button className="icon-button" aria-label="شرح" title="شرح" aria-expanded={explain} onClick={() => setExplain(!explain)}><Icon name="notes"/></button>
        <button className="icon-button" title="المفضلة" aria-label={(star ? '★' : '☆')+' المفضلة'} aria-pressed={star} onClick={() => set(s => mark(s,item.uid,{star: !s.items[item.uid]?.star}))}><Icon name="star"/></button>
        <Copy compact text={lang === 'en' ? item.q : lang === 'ar' ? item.ar.q : item.q + '\n' + item.ar.q}/>
        <CalculatorLink compact item={item}/>
      </div>
      {explain && <ConceptExplanation item={item}/ >}
    </article>
  );
}
export function Study() {
  const { lessonId } = useParams();
  const lesson = lessonId ? byLesson.get(lessonId) : undefined;
  return lesson ? (
    <LessonStudy key={lesson.id} lesson={lesson} />
  ) : (
    <div className="card">
      <h1>الدرس غير موجود</h1>
      <Link to="/study">مذاكرة</Link>
    </div>
  );
}
export function LessonStudy({ lesson }: { lesson: (typeof lessons)[number] }) {
  const { state, set } = useBank();
  const [params] = useSearchParams();
  const [show, setShow] = useState(state.settings.answers);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<Kind | ''>('');
  const targetParam = params.get('item');
  const target = lesson.items.find(q => q.uid === targetParam || q.n === targetParam)?.uid;
  const [active, setActive] = useState(target ?? lesson.items[0].uid);
  const list = useRef<HTMLDivElement>(null);
  const visible = filter ? lesson.items.filter((item) => item.t === filter) : lesson.items;
  const current = visible.find((item) => item.uid === active) ?? visible[0];
  
  function go(n: string, focus = true) {
    const el = document.getElementById('item-' + n);
    if (focus) el?.focus({ preventScroll: true });
    el?.scrollIntoView?.({ block: 'start' });
    setActive(n);
  }
  useEffect(() => {
    if (target) {
      setFilter('');
      setActive(target);
      const frame = requestAnimationFrame(() => go(target));
      return () => cancelAnimationFrame(frame);
    }
  }, [target]);
  useEffect(() => {
    let frame = 0;
    function trackScroll() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const line = Math.min(window.innerHeight / 3, 220);
        for (const card of list.current?.querySelectorAll<HTMLElement>('[data-uid]') ?? []) {
          const { top, bottom } = card.getBoundingClientRect();
          if (top > line) break;
          const number = card.dataset.uid;
          if (bottom > line && number) {
            setActive(number);
            break;
          }
        }
      });
    }
    window.addEventListener('scroll', trackScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', trackScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    if (!current) return;
    set((s) =>
      mark({ ...s, last: { lesson: lesson.id, uid: current.uid } }, current.uid, {
        seen: true,
        last: Date.now(),
      }),
    );
  }, [current, lesson.id, set]);
  const reveal = (item: BankItem) =>
    setOverrides((prev) => ({ ...prev, [item.uid]: !(prev[item.uid] ?? show) }));
  const translate = (item: BankItem) => set((s) => toggleTranslation(s, item.uid));
  useKeys((event) => {
    if (!current) return;
    const index = visible.indexOf(current);
    if (event.key === 'j' || event.key === 'k') {
      event.preventDefault();
      go(visible[Math.max(0, Math.min(index + (event.key === 'j' ? 1 : -1), visible.length - 1))].uid);
    }
    if (event.key === ' ') {
      event.preventDefault();
      reveal(current);
    }
    if (event.key.toLowerCase() === 't') {
      event.preventDefault();
      translate(current);
    }
    if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      set((s) => mark(s, current.uid, { star: !s.items[current.uid]?.star }));
    }
  });
  const sequence = lessons.some(l => l.id === lesson.id) ? lessons : topicLessons;
  const previous = sequence[lesson.index - 2], next = sequence[lesson.index];
  return (
    <>
      <div className="page-head card study-heading">
        <div className="eyebrow">
          مذاكرة · الدرس <bdi>{lesson.index}</bdi> من <bdi>{sequence.length}</bdi>
        </div>
        <h1><LessonName of={lesson} /></h1>
        {lesson.descAr && (
          <div lang="ar" className="subtitle">
            {lesson.descAr}
          </div>
        )}
        <div className="chips">
        </div>
      </div>
      <div className="card study-controls no-print">
        <div className="chip-row type-tabs" role="group" aria-label="نوع السؤال">
          <button type="button" aria-pressed={filter === ''} onClick={() => setFilter('')}>
            الكل <bdi>{lesson.items.length}</bdi>
          </button>
          {types.filter((t) => lesson.counts[t]).map((t) => (
            <button key={t} type="button" aria-pressed={filter === t} onClick={() => setFilter(t)}>
              {kind[t]} <bdi>{lesson.counts[t]}</bdi>
            </button>
          ))}
        </div>
        <div className="study-main">
          <Link className="button primary" to={'/quiz?lesson=' + lesson.id + (filter ? '&type=' + filter : '')}>
            اختبرني على هذا الدرس
          </Link>
          <button
            role="switch" aria-label="عرض الإجابات" aria-checked={show}
            onClick={() => {
              setShow(!show);
              setOverrides({});
            }}
          >
            الإجابات
          </button>
          <details className="more-menu">
            <summary className="button" aria-label="المزيد من الخيارات">
              ⋯
            </summary>
            <div className="more-body">
              <div className="actions">
                {previous && (
                  <Link className="button" to={'/study/' + previous.id}>
                    السابق
                  </Link>
                )}
                {next && (
                  <Link className="button" to={'/study/' + next.id}>
                    التالي
                  </Link>
                )}
                <button onClick={() => window.print()}>طباعة</button>
              </div>
              <div className="fields">
                <label>
                  نوع السؤال
                  <select value={filter} onChange={(e) => setFilter(e.target.value as Kind | '')}>
                    <option value="">الكل</option>
                    {types
                      .filter((t) => lesson.counts[t])
                      .map((t) => (
                        <option key={t} value={t}>
                          {kind[t]}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  اذهب إلى السؤال
                  <select value={current?.uid ?? ''} onChange={(e) => go(e.target.value)}>
                    {visible.map((item) => (
                      <option value={item.uid} key={item.uid}>
                        #{item.n} · ص {item.p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </details>
        </div>
      </div>
      <div className="stack" ref={list}>
        {visible.map((item, i) => {
          const section =
            item.s && item.s !== visible[i - 1]?.s
              ? lesson.sections.find((s) => s.id === item.s)
              : undefined;
          return (
            <Fragment key={item.uid}>
              {section && (
                <h2 className="section-title">
                  <Text en={section.title} ar={section.ar} language={state.settings.language} />
                </h2>
              )}
              <StudyCard
                item={item}
                language={state.settings.language}
                shown={overrides[item.uid] ?? show}
                translated={!!state.translated?.[item.uid]}
                active={item.uid === current?.uid}
                onActivate={() => setActive(item.uid)}
                onReveal={() => reveal(item)}
                onTranslate={() => translate(item)}
              />
            </Fragment>
          );
        })}
      </div>
    </>
  );
}
