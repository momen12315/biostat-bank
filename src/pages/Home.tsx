import { useState } from 'react';
import { LessonName } from '../components/LessonName';
import { Link, useSearchParams } from 'react-router-dom';
import { byId, byLesson, groups, items, lessons, topicLessons, searchIndex } from '../bank';
import { BankTopBar } from '../components/BankChrome';
import { Distribution } from '../components/Distribution';
import { Icon } from '../components/Icon';
import { studyLink, Text } from '../components/Question';
import { searchKey } from '../engine/normalize';

import { useBank, useNumber } from '../store/context';
import { emptyEntry } from '../store/progress';
import { ConceptSearchResults } from './Notes';

function BankHero() {
  const number = useNumber();
  return (
    <section className="hero">
      <div className="hero-main">
        <h1>بنك أسئلة الإحصاء الحيوي</h1>
        <dl className="hero-stats">
          <div><Icon name="book"/><dt>درسًا</dt><dd data-total="lessons"><bdi>{number(lessons.length)}</bdi></dd></div>
          <div><Icon name="quiz"/><dt>سؤالًا</dt><dd data-total="items"><bdi>{number(items.length)}</bdi></dd></div>
        </dl>
        <div className="hero-actions">
          <Link className="button hero-study" to="/study"><Icon name="book"/>مذاكرة</Link>
          <Link className="button hero-quiz" to="/quiz"><Icon name="play"/>ابدأ كويز</Link>
        </div>
      </div>
      <Distribution />
    </section>
  );
}

function ContinueCard() {
  const { state } = useBank();
  const number = useNumber();
  const latest = Object.entries(state.items).filter(([, p]) => p.seen || p.ok || p.bad).sort((a,b) => b[1].last - a[1].last)[0];
  const recent = byId.get(state.last?.uid ?? latest?.[0] ?? '');
  if (!recent && !state.session) return null;
  const lesson = (recent && byLesson.get(recent.lessonId)) || lessons[0];
  const completed = items.filter((item) => state.items[item.uid]?.seen).length;
  return (
    <section className="card resume-card">
      <div className="resume-heading">
        <span className="tile-icon"><Icon name="clock"/></span>
        <div>
          <h2>أكمل من حيث توقفت</h2>
          <p>الدرس {number(lesson.index)} · {lesson.titleAr} / <bdi dir="ltr">{lesson.title}</bdi></p>
        </div>
      </div>
      <div className="resume-progress">
        <label htmlFor="bank-progress"><bdi>{number(completed)}</bdi> مكتمل</label>
        <progress id="bank-progress" max={items.length} value={completed}/>
      </div>
      <div className="resume-actions">
        <Link className="button primary" to={recent ? studyLink(recent) : '/study/' + lesson.id}>
          <Icon name="play"/>{recent ? 'متابعة' : 'ابدأ الدرس'}
        </Link>
        {state.session && <Link className="button" to="/quiz/run">استكمل الكويز</Link>}
      </div>
    </section>
  );
}

function LessonList() {
  const { state, set } = useBank();
  const number = useNumber();
  const [expanded, setExpanded] = useState<string[]>([]);
  return <section className="card catalog" aria-labelledby="catalog-heading">
    <h2 id="catalog-heading" className="catalog-heading"><span className="tile-icon"><Icon name="book"/></span>الدروس</h2>
    <div className="group-list">{groups.map((group, i) => {
      const members = lessons.filter(l => l.group === group.id);
      const questions = members.flatMap(l => l.items);
      const done = questions.filter(q => state.items[q.uid]?.seen).length;
      const percent = Math.round(100 * done / questions.length);
      const quiz = '/quiz?group=' + group.id;
      const open = expanded.includes(group.id);
      function reset() {
        if (!window.confirm('تصفير تقدم المذاكرة في هذه المجموعة؟')) return;
        set(s => {
          const entries = { ...s.items };
          for (const q of questions) if (entries[q.uid]) entries[q.uid] = { ...emptyEntry, star: entries[q.uid].star };
          return { ...s, items: entries, last: questions.some(q => q.uid === s.last?.uid) ? undefined : s.last };
        });
      }
      return <article className="group-card" key={group.id}>
        <div className="group-line">
          <button className="group-title" aria-expanded={open} aria-controls={'members-'+group.id}
            onClick={() => setExpanded(open ? expanded.filter(id=>id!==group.id) : [...expanded,group.id])}>
            <span className="lesson-index">{number(i+1)}</span>
            <span className="group-text"><strong>{group.titleAr}</strong><small dir="ltr">{group.title}</small></span>
          </button>
          <span className="group-stat"><Icon name="pages"/>{number(members.length)} دروس</span>
          <span className="group-stat"><Icon name="quiz"/>{number(questions.length)} سؤالًا</span>
          <div className="group-meter"><small>{number(percent)}٪</small><progress aria-label={'تقدم ' + group.titleAr} max={100} value={percent}/></div>
          <div className="group-actions">
            <Link className="button mint-action" to={'/study/'+members[0].id}><Icon name="book"/>مذاكرة</Link>
            <Link className="button" to={quiz}><Icon name="quiz"/>كويز</Link>
            <details className="row-menu"><summary className="icon-button" aria-label={'خيارات ' + group.titleAr}><Icon name="more"/></summary>
              <div><Link to={quiz}>اختيار للكويز</Link><button onClick={reset}>تصفير التقدم</button></div>
            </details>
          </div>
        </div>
        <ul id={'members-'+group.id} className="mini-lessons" hidden={!open}>{members.map(l =>
          <li key={l.id}><Link className="mini-title" to={'/study/'+l.id}>{l.titleAr}</Link>
          <small>ص <bdi>{l.pages}</bdi> · {number(l.items.length)} سؤال</small>
          <Link className="button" to={'/study/'+l.id}>مذاكرة</Link><Link className="button" to={'/quiz?lesson='+l.id}>كويز</Link></li>
        )}</ul>
      </article>;
    })}</div>
  </section>;
}

function SearchResults({ term }: { term: string }) {
  const number = useNumber();
  const matches = searchIndex.filter((entry) => entry.text.includes(term));
  return (
    <>
      <section className="card bank-results">
        <h1>نتائج الأسئلة <bdi>({number(matches.length)})</bdi></h1>
        {!matches.length && <p>لا توجد أسئلة مطابقة.</p>}
        {lessons.map((lesson) => {
          const found = matches.filter(({ item }) => item.lessonId === lesson.id);
          return found.length > 0 && (
            <section key={lesson.id} className="result-group">
              <h2><LessonName of={lesson} /></h2>
              <ul className="search-results">
                {found.map(({ item }) => (
                  <li key={item.uid}>
                    <Link to={studyLink(item)}>
                      <span className="chip"><bdi>#{item.n}</bdi> · ص <bdi>{item.p}</bdi></span>
                      <Text en={item.q} ar={item.ar.q} language="both" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </section>
      <ConceptSearchResults query={term} />
    </>
  );
}

export function Catalog({ home = false }: { home?: boolean }) {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const term = searchKey(query);
  return (
    <>
      <BankTopBar query={query} onQuery={(value) => setParams(value ? { q: value } : {}, { replace: true })} />
      {term ? (
        <SearchResults term={term}/>
      ) : (
        <>
          {home ? <BankHero/> : <div className="page-head"><h1>مذاكرة</h1></div>}
          <ContinueCard/>
          <LessonList/>
          {!home && <details className="card"><summary>مذاكرة حسب الموضوع</summary>
            <ul className="mini-lessons">{topicLessons.map(l => <li key={l.id}><Link to={'/study/'+l.id}>{l.titleAr}</Link><Link className="button" to={'/quiz?lesson='+l.id}>كويز</Link></li>)}</ul>
          </details>}
        </>
      )}
    </>
  );
}
