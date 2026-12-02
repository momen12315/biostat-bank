import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { glossary } from '../bank';
import { Copy } from '../components/Question';
import { InlineBidi } from '../components/InlineBidi';
import { useNumber } from '../store/context';
import { searchKey } from '../engine/normalize';
import { parseNumbers, statistics } from '../engine/stats';
import { useBank } from '../store/context';
import { migrate, newProgress, type Settings as Preferences } from '../store/progress';

export function Glossary() {
  const number = useNumber();
  const [query, setQuery] = useState('');
  const term = searchKey(query);
  const found = glossary.terms.filter(
    (t) => searchKey(t.en).includes(term) || searchKey(t.ar).includes(term),
  );
  return (
    <>
      <div className="page-head">
        <h1>المصطلحات</h1>
        <p>
          <bdi>{number(found.length)}</bdi> مصطلح
        </p>
      </div>
      <div className="search-panel">
        <label>
          ابحث بالعربي أو بالإنجليزي
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      {!found.length && <p>لا توجد نتائج.</p>}
      <div className="stack">
        {glossary.categories.map((c) => {
          const entries = found.filter((t) => t.cat === c.id);
          return (
            entries.length > 0 && (
              <section className="card" key={c.id}>
                <h2>{c.titleAr}</h2>
                <dl className="glossary">
                  {entries.map((t, i) => (
                    <div key={i}>
                      <dt dir="ltr" lang="en">
                        <bdi>{t.en}</bdi>
                      </dt>
                      <dd lang="ar" dir="rtl">
                        <InlineBidi text={t.ar} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )
          );
        })}
      </div>
    </>
  );
}
const display = (v: number | null) =>
  v === null || !Number.isFinite(v) ? '—' : String(Number(v.toFixed(6)));
export function Calculator() {
  const [params] = useSearchParams();
  return (
    <Calculation
      key={params.toString()}
      initial={params.get('data') ?? ''}
      initialSample={params.get('sample') !== 'false'}
    />
  );
}
const example = '5, 10, 10, 15, 20';
const meanings: { ar: string; en: string; body: ReactNode }[] = [
  { ar: 'المتوسط', en: 'Mean', body: 'مجموع القيم ÷ عددها.' },
  {
    ar: 'الوسيط',
    en: 'Median',
    body: 'القيمة التي في المنتصف بعد ترتيب الأرقام، وإن كان عددها زوجيًا فهو متوسط القيمتين الأوسطيين.',
  },
  { ar: 'المنوال', en: 'Mode', body: 'القيمة الأكثر تكرارًا. وإن لم تتكرر أي قيمة فلا يوجد منوال.' },
  { ar: 'المدى', en: 'Range', body: 'أكبر قيمة − أصغر قيمة.' },
  {
    ar: 'الربيعان',
    en: 'Q1 / Q3',
    body: (
      <>
        وسيط النصف الأدنى ووسيط النصف الأعلى بعد الترتيب، مع استبعاد الوسيط إن كان عدد القيم فرديًا.
        <span className="line">
          المدى الربيعي: <bdi dir="ltr">IQR = Q3 − Q1</bdi>
        </span>
      </>
    ),
  },
  {
    ar: 'التباين',
    en: 'Variance',
    body: (
      <>
        متوسط مربعات انحراف القيم عن المتوسط:
        <span className="line">
          للعينة: <bdi dir="ltr">Σ(x − x̄)² ÷ (n − 1)</bdi>
        </span>
        <span className="line">
          للمجتمع: <bdi dir="ltr">Σ(x − x̄)² ÷ n</bdi>
        </span>
      </>
    ),
  },
  {
    ar: 'الانحراف المعياري',
    en: 'SD',
    body: 'الجذر التربيعي للتباين. كلما كبر كانت القيم أكثر تشتتًا حول المتوسط.',
  },
];
function Calculation({ initial, initialSample }: { initial: string; initialSample: boolean }) {
  const [text, setText] = useState(initial);
  const [sample, setSample] = useState(initialSample);
  const values = parseNumbers(text);
  const stats = values ? statistics(values, sample) : null;
  const finite = stats && Number.isFinite(stats.sum) && Number.isFinite(stats.squares);
  const summaries: [string, string, string][] = stats
    ? [
        ['عدد القيم', 'n', String(stats.n)],
        ['المجموع', 'Σx', display(stats.sum)],
        ['المتوسط', 'Mean', display(stats.mean)],
        ['الوسيط', 'Median', display(stats.median)],
        ['المنوال', 'Mode', stats.mode.length ? stats.mode.join(', ') : 'لا يوجد'],
        ['أصغر قيمة', 'Min', display(stats.min)],
        ['أكبر قيمة', 'Max', display(stats.max)],
        ['المدى', 'Range', display(stats.range)],
        ['الربيع الأول', 'Q1', display(stats.q1)],
        ['الربيع الثالث', 'Q3', display(stats.q3)],
        ['المدى الربيعي', 'IQR', display(stats.iqr)],
        ['التباين', 'Variance', display(stats.variance)],
        ['الانحراف المعياري', 'SD', display(stats.sd)],
      ]
    : [];
  const steps = stats
    ? [
        `x̄ = Σx / n = ${display(stats.sum)} / ${stats.n} = ${display(stats.mean)}`,
        ...(stats.variance === null || stats.sd === null
          ? []
          : [
              `${sample ? 's²' : 'σ²'} = Σ(x − x̄)² / ${sample ? '(n − 1)' : 'n'} = ${display(stats.squares)} / ${stats.denominator} = ${display(stats.variance)}`,
              `SD = √${display(stats.variance)} = ${display(stats.sd)}`,
            ]),
      ]
    : [];
  return (
    <>
      <div className="page-head">
        <h1>الآلة الحاسبة</h1>
        <p>اكتب أرقام المسألة، فتحسب لك المتوسط والوسيط والانحراف المعياري وغيرها، مع خطوات الحل.</p>
      </div>
      <details className="advanced calc-help" open={!initial}>
        <summary>كيف أستخدمها؟</summary>
        <div className="advanced-body">
          <ol>
            <li>اكتب الأرقام، أو اضغط «جرّب مثالًا».</li>
            <li>اختر «عينة» أو «مجتمع» (في البنك غالبًا عينة).</li>
            <li>اقرأ النتائج ثم راجع «خطوات الحل».</li>
          </ol>
          <p className="muted">من أسئلة الحساب اضغط «افتح في الآلة الحاسبة» لتنتقل إليها والأرقام جاهزة.</p>
        </div>
      </details>
      <section className="card calc-card">
        <label>
          الأرقام
          <textarea
            dir="auto"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="5, 10, 10, 15, 20"
          />
        </label>
        <div className="actions no-print">
          <button type="button" onClick={() => setText(example)}>
            جرّب مثالًا
          </button>
          {text && (
            <button type="button" onClick={() => setText('')}>
              مسح
            </button>
          )}
        </div>
        <p className="muted">
          افصل بين القيم بفاصلة أو مسافة أو سطر جديد. الأرقام العربية (٥، ١٠) مقبولة أيضًا.
        </p>
        <label>
          نوع البيانات
          <select value={String(sample)} onChange={(e) => setSample(e.target.value === 'true')}>
            <option value="true">عينة (n−1)</option>
            <option value="false">مجتمع (n)</option>
          </select>
        </label>
        <p className="muted">
          {sample ? (
            <>
              عينة: يُقسم مجموع المربعات على <bdi dir="ltr">n − 1</bdi>. هذا هو المعتاد في أسئلة البنك.
            </>
          ) : (
            <>
              مجتمع: يُقسم مجموع المربعات على <bdi dir="ltr">n</bdi> لأن الأرقام تمثل المجتمع كله.
            </>
          )}
        </p>
        {text.trim() && !finite && <p role="status">أدخل أرقامًا صالحة ضمن نطاق الحساب.</p>}
      </section>
      {stats && finite && (
        <div className="stack">
          <section className="card">
            <h2>المقاييس</h2>
            <dl className="stats">
              {summaries.map(([label, en, value]) => (
                <div key={en}>
                  <dt>
                    {label}
                    <span className="en">
                      <bdi dir="ltr" lang="en">
                        {en}
                      </bdi>
                    </span>
                  </dt>
                  <dd>
                    <bdi>{value}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
            {sample && stats.n === 1 && <p>تحتاج إلى قيمتين على الأقل لحساب تباين العينة.</p>}
            <details className="calc-legend">
              <summary>ماذا يعني كل مقياس؟</summary>
              <dl>
                {meanings.map(({ ar, en, body }) => (
                  <div key={en}>
                    <dt>
                      {ar}{' '}
                      <span className="en">
                        <bdi dir="ltr" lang="en">
                          {en}
                        </bdi>
                      </span>
                    </dt>
                    <dd>{body}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </section>
          <section className="card calc-steps">
            <h2>خطوات الحل</h2>
            <p className="muted">
              لكل قيمة نطرح المتوسط ثم نربّع الناتج، ثم نجمع المربعات ونقسمها على{' '}
              <bdi dir="ltr">{sample ? 'n − 1' : 'n'}</bdi>.
            </p>
            <table dir="ltr" aria-label="جدول الانحرافات">
              <thead>
                <tr>
                  <th scope="col">x</th>
                  <th scope="col">x − x̄</th>
                  <th scope="col">(x − x̄)²</th>
                </tr>
              </thead>
              <tbody>
                {stats.rows.map((row, i) => (
                  <tr key={i}>
                    <td>{display(row.x)}</td>
                    <td>{display(row.d)}</td>
                    <td>{display(row.square)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Σx = {display(stats.sum)}</td>
                  <td>0</td>
                  <td>{display(stats.squares)}</td>
                </tr>
              </tfoot>
            </table>
            <p className="formula" dir="ltr">
              <bdi>{steps.join('\n')}</bdi>
            </p>
            <div className="actions no-print">
              <Copy
                label="نسخ الخطوات"
                text={[
                  'x | x − x̄ | (x − x̄)²',
                  ...stats.rows.map((row) => [row.x, row.d, row.square].map(display).join(' | ')),
                  [stats.sum, 0, stats.squares].map(display).join(' | '),
                  ...steps,
                ].join('\n')}
              />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
export function Settings() {
  const { state, set } = useBank();
  const [status, setStatus] = useState('');
  function change(patch: Partial<Preferences>) {
    set((s) => ({
      ...s,
      quiz: s.quiz
        ? {
            ...s.quiz,
            ...(patch.shuffle === undefined ? {} : { shuffle: patch.shuffle }),
            ...(patch.shuffleOptions === undefined ? {} : { shuffleOptions: patch.shuffleOptions }),
          }
        : undefined,
      settings: { ...s.settings, ...patch },
    }));
  }
  function exportFile() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'biostat-progress.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('تم تصدير التقدم.');
  }
  async function importFile(file: File) {
    try {
      const next = migrate(JSON.parse(await file.text()));
      set(next);
      setStatus('تم استيراد التقدم.');
    } catch {
      setStatus('تعذّر استيراد ملف التقدم.');
    }
  }
  return (
    <>
      <div className="page-head">
        <h1>الإعدادات</h1>
      </div>
      <div className="two-col">
        <section className="card">
          <h2>العرض</h2>
          <label>
            المظهر
            <select
              value={state.settings.theme}
              onChange={(e) => change({ theme: e.target.value as Preferences['theme'] })}
            >
              <option value="light">فاتح</option>
              <option value="dark">داكن</option>
              <option value="auto">تلقائي</option>
            </select>
          </label>
          <label>
            شكل الأرقام
            <select
              value={state.settings.digits}
              onChange={(e) => change({ digits: e.target.value as Preferences['digits'] })}
            >
              <option value="arabic">أرقام عربية</option>
              <option value="english">أرقام إنجليزية</option>
            </select>
          </label>
          <label>
            حجم الخط
            <select
              value={state.settings.size}
              onChange={(e) => change({ size: Number(e.target.value) })}
            >
              <option value="0">صغير</option>
              <option value="1">عادي</option>
              <option value="2">كبير</option>
              <option value="3">كبير جدًا</option>
            </select>
          </label>
          <label>
            لغة الأسئلة
            <select
              value={state.settings.language}
              onChange={(e) => change({ language: e.target.value as Preferences['language'] })}
            >
              <option value="en">الإنجليزية</option>
              <option value="both">الإنجليزية والعربية</option>
              <option value="ar">العربية</option>
            </select>
          </label>
        </section>
        <section className="card">
          <h2>المذاكرة والكويز</h2>
          <label className="choice">
            <input
              type="checkbox"
              checked={state.settings.answers}
              onChange={(e) => change({ answers: e.target.checked })}
            />
            إظهار الإجابات عند بدء المذاكرة
          </label>
          <label className="choice">
            <input
              type="checkbox"
              checked={state.settings.shuffle}
              onChange={(e) => change({ shuffle: e.target.checked })}
            />
            ترتيب الأسئلة عشوائيًا
          </label>
          <label className="choice">
            <input
              type="checkbox"
              checked={state.settings.shuffleOptions}
              onChange={(e) => change({ shuffleOptions: e.target.checked })}
            />
            ترتيب خيارات الإجابة عشوائيًا
          </label>
        </section>
        <section className="card">
          <h2>حفظ التقدم</h2>
          <div className="actions">
            <button onClick={exportFile}>تصدير التقدم</button>
            <button
              className="danger"
              onClick={() => {
                if (window.confirm('هل تريد حذف تقدمك وإعداداتك من هذا المتصفح؟')) {
                  set(newProgress());
                  setStatus('تم حذف التقدم.');
                }
              }}
            >
              حذف التقدم
            </button>
          </div>
          <label>
            استيراد التقدم
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importFile(file);
                e.target.value = '';
              }}
            />
          </label>
          <p role="status">{status}</p>
        </section>
      </div>
    </>
  );
}
