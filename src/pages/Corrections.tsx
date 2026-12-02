import { Link } from 'react-router-dom';
import { items } from '../bank';
import { Answer, Prompt, Reference, studyLink } from '../components/Question';
import { useBank, useNumber } from '../store/context';
import type { Flag } from '../types';

const groups: { flag: Flag; title: string; hint: string; open: boolean }[] = [
  {
    flag: 'fixed',
    title: 'مفاتيح إجابة اتصحّحت',
    hint: 'الإجابة المطبوعة في البنك كانت غلط، وده المفتاح الصحيح بعد المراجعة.',
    open: true,
  },
  {
    flag: 'check',
    title: 'محتاجة مراجعة',
    hint: 'فيها تعارض أو شك في الأصل المطبوع. اتأكد منها مع الدكتور أو الأصل.',
    open: true,
  },
  {
    flag: 'added',
    title: 'مفاتيح إجابة أضفتها',
    hint: 'البنك ماكانش فيه إجابة للأسئلة دي، فاتحلت وأضيف المفتاح.',
    open: false,
  },
  {
    flag: 'typo',
    title: 'أخطاء مطبعية اتعدّلت',
    hint: 'تصحيح كلمات أو أرقام مكتوبة غلط في الطباعة، والمعنى زي ما هو.',
    open: false,
  },
];

export function Corrections() {
  const { state } = useBank();
  const number = useNumber();
  const language = state.settings.language;
  return (
    <>
      <div className="page-head">
        <h1>تصحيحات البنك</h1>
        <p>الأسئلة اللي لقيت فيها غلط أو نقص في البنك المطبوع، وإزاي اتعدّلت.</p>
      </div>
      <div className="stack">
        {groups.map(({ flag, title, hint, open }) => {
          const found = items.filter((item) => item.flag === flag);
          return (
            found.length > 0 && (
              <details className="card corrections" key={flag} open={open}>
                <summary>
                  <strong>{title}</strong> <bdi className="chip">{number(found.length)}</bdi>
                </summary>
                <p className="muted">{hint}</p>
                <div className="stack">
                  {found.map((item) => (
                    <article className="question card" key={item.uid} data-flag-group={flag}>
                      <Reference item={item} />
                      <Prompt item={item} language={language} />
                      <Answer item={item} language={language} />
                      <div className="actions">
                        <Link className="button" to={studyLink(item)}>
                          افتح في المذاكرة
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </details>
            )
          );
        })}
      </div>
    </>
  );
}
