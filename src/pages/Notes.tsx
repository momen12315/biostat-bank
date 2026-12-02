import { Icon } from '../components/Icon';
import { LessonName } from '../components/LessonName';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { byConcept, conceptItems, concepts, conceptGroups, lessons } from '../bank';
import { conceptText } from '../engine/notes';
import { searchKey } from '../engine/normalize';
import type { BankItem, Concept } from '../types';
import { studyLink } from '../components/Question';
import { InlineBidi } from '../components/InlineBidi';

export const notesLink = (id: string) => '/notes?concept=' + encodeURIComponent(id);
const searchable = concepts.map((concept) => ({ concept, text: conceptText(concept) }));
export function ConceptCard({ concept, full = false }: { concept: Concept; full?: boolean }) {
  const linked = conceptItems.get(concept.id) ?? [];
  const groups = full
    ? lessons.flatMap((lesson) => {
        const found = linked.filter((item) => item.lessonId === lesson.id);
        return found.length ? [{ lesson, found }] : [];
      })
    : [];
  return (
    <article
      className="concept card"
      data-concept={concept.id}
      id={full ? 'concept-' + concept.id : undefined}
      tabIndex={full ? -1 : undefined}
      lang="ar"
      dir="rtl"
    >
      <h3 data-concept-title>{concept.titleAr}</h3>
      <p className="muted" lang="en" dir="ltr">
        <bdi>{concept.title}</bdi>
      </p>
      <p data-concept-body>
        <InlineBidi text={concept.body} />
      </p>
      <ul data-concept-points>
        {concept.points.map((point, i) => (
          <li key={i}>
            <InlineBidi text={point} />
          </li>
        ))}
      </ul>
      {(
        [
          ['نصيحة للحفظ', concept.tip, 'memory'],
          ['فخ شائع', concept.trap, 'trap'],
          ['مثال', concept.example, 'example'],
        ] as const
      ).map(
        ([label, text, tone]) =>
          text && (
            <aside key={label} className={'concept-tip concept-' + tone}>
              <strong>{label}</strong>
              <p>
                <InlineBidi text={text} />
              </p>
            </aside>
          ),
      )}
      <div className="actions no-print">
        {full ? (
          <Link className="button primary" to={'/quiz?concept=' + encodeURIComponent(concept.id)}>
            اختبرني على هذا المفهوم
          </Link>
        ) : (
          <Link className="button" to={notesLink(concept.id)}>
            الأسئلة المرتبطة
          </Link>
        )}
      </div>
      {full && (
        <details className="no-print">
          <summary>
            الأسئلة المرتبطة · <bdi data-linked-count>{linked.length}</bdi>
          </summary>
          {groups.map(({ lesson, found }) => (
            <section key={lesson.id}>
              <h4><LessonName of={lesson} /></h4>
              <div className="actions">
                {found.map((item) => (
                  <Link className="button" key={item.uid} to={studyLink(item)}>
                    <bdi>#{item.n}</bdi> · ص <bdi>{item.p}</bdi>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </details>
      )}
    </article>
  );
}

export function ConceptExplanation({item}: {item: BankItem}) {
  return <div className="stack explanation-panel">{item.c.map(id => {
    const concept = byConcept.get(id);
    return concept && <ConceptCard key={id} concept={concept}/>;
  })}</div>;
}

export function Explanation({ item }: { item: BankItem }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="explanation no-print">
      <button className="icon-button" title="شرح" aria-label="شرح" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="notes"/></button>
      {open && <ConceptExplanation item={item}/>}
    </div>
  );
}

export function NotesPage() {
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const concept = params.get('concept');
  const group = params.get('group');
  const term = searchKey(query);
  const visible = searchable.filter((entry) => entry.text.includes(term)).map((entry) => entry.concept);
  useEffect(() => {
    if (!concept && !group) return;
    setQuery('');
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(concept ? 'concept-' + concept : 'notes-' + group);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [concept, group]);
  return (
    <>
      <div className="page-head">
        <h1>الشرح</h1>
        <p>
          <bdi>{visible.length}</bdi> مفهوم
        </p>
      </div>
      <div className="search-panel">
        <label>
          ابحث في الشرح بالعربي أو بالإنجليزي
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (concept || group) setParams({}, { replace: true });
            }}
          />
        </label>
      </div>
      <div className="notes-layout">
        <nav className="card toc" aria-label="فهرس الشرح">
          <h2>الفهرس</h2>
          {conceptGroups
            .filter((g) => visible.some((c) => c.group === g.id))
            .map((g) => (
              <Link
                key={g.id}
                to={'/notes?group=' + encodeURIComponent(g.id)}
                onClick={() => setQuery('')}
              >
                {g.titleAr}
              </Link>
            ))}
        </nav>
        <div className="stack">
          {!visible.length && <p>لا توجد نتائج.</p>}
          {conceptGroups.map((g) => {
            const entries = visible.filter((c) => c.group === g.id);
            return (
              entries.length > 0 && (
                <section
                  key={g.id}
                  id={'notes-' + g.id}
                  tabIndex={-1}
                  className="stack"
                  data-concept-group={g.id}
                >
                  <h2>{g.titleAr}</h2>
                  {entries.map((entry) => (
                    <ConceptCard key={entry.id} concept={entry} full />
                  ))}
                </section>
              )
            );
          })}
        </div>
      </div>
    </>
  );
}

export function ConceptsForMistakes({ ranked }: { ranked: { concept: Concept; mistakes: number }[] }) {
  return (
    <section className="card">
      <h2>مفاهيم للمراجعة</h2>
      {ranked.length ? (
        <ol className="concept-ranking">
          {ranked.map(({ concept, mistakes }) => (
            <li key={concept.id} data-review-concept={concept.id}>
              <Link to={notesLink(concept.id)}>{concept.titleAr}</Link> · <bdi>{mistakes}</bdi> من
              الأسئلة الخاطئة
            </li>
          ))}
        </ol>
      ) : (
        <p>لا توجد مفاهيم مرتبطة بأخطاء في هذه المحاولة.</p>
      )}
    </section>
  );
}

export function ConceptSearchResults({ query }: { query: string }) {
  const found = searchable.filter((entry) => entry.text.includes(query));
  return (
    found.length > 0 && (
      <section className="card">
        <h2>الشرح</h2>
        <ul className="search-results">
          {found.map(({ concept }) => (
            <li key={concept.id}>
              <Link to={notesLink(concept.id)}>
                {concept.titleAr}{' '}
                <bdi lang="en" dir="ltr">
                  {concept.title}
                </bdi>
              </Link>
              <small>{conceptItems.get(concept.id)?.length ?? 0} من الأسئلة المرتبطة</small>
            </li>
          ))}
        </ul>
      </section>
    )
  );
}
