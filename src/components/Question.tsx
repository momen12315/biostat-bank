import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { flag, kind, metric } from '../i18n';
import { letters, type BankItem, type Language } from '../types';
import { Icon } from './Icon';
import { InlineBidi } from './InlineBidi';

export const studyLink = (item: BankItem) =>
  '/study/' + item.lessonId + '?item=' + encodeURIComponent(item.n);

export function Text({
  en,
  ar,
  language,
  blank = false,
}: {
  en: string;
  ar?: string;
  language: Language;
  blank?: boolean;
}) {
  const format = (text: string, mixed = false) =>
    (blank ? text.split(/(\.{4,})/) : [text]).map((part, i) =>
          i % 2 ? (
            <span className="blank" key={i}>
              {part}
            </span>
          ) : (
            mixed ? <InlineBidi text={part} key={i}/> : part
          ),
        );
  return (
    <span className="bilingual">
      {(language !== 'ar' || !ar) && (
        <span className="language-block" dir="ltr" lang="en">
          <bdi dir="ltr">{format(en)}</bdi>
        </span>
      )}
      {language !== 'en' && ar && (
        <span
          className={'language-block ' + (language === 'both' ? 'translation' : '')}
          dir="rtl"
          lang="ar"
        >
          {format(ar, true)}
        </span>
      )}
      {language !== 'en' && !ar && <span className="chip">لا توجد ترجمة</span>}
    </span>
  );
}

export function Reference({ item, details = false }: { item: BankItem; details?: boolean }) {
  return (
    <div className="chips">
      <span className="chip" data-number={item.n}>
        <bdi>#{item.n}</bdi>
      </span>
      <span className="chip" data-page={item.p}>
        ص <bdi>{item.p}</bdi>
      </span>
      <span className="chip type">{kind[item.t]}</span>
      {details && item.flag && (
        <span className="chip flag" data-flag={item.flag}>
          {flag[item.flag]}
        </span>
      )}
      {details && item.review && (
        <span className="chip" data-review>
          راجع الأصل
        </span>
      )}
    </div>
  );
}
export function Prompt({ item, language }: { item: BankItem; language: Language }) {
  return (
    <div className="prompt">
      <Text en={item.q} ar={item.ar.q} language={language} blank={item.t === 'fill'} />
      {item.t === 'calc' && (
        <p className="dataset" dir="ltr">
          <bdi>{item.data.join(' · ')}</bdi>
        </p>
      )}
    </div>
  );
}
function optionTranslation(text: string, ar?: string) {
  return ar ?? (/^[\d\s.,%+−-]+$/.test(text) ? text : undefined);
}
export function OptionText({
  item,
  i,
  language,
}: {
  item: Extract<BankItem, { t: 'mcq' }>;
  i: number;
  language: Language;
}) {
  return <Text en={item.o[i]} ar={optionTranslation(item.o[i], item.ar.o?.[i])} language={language} />;
}
export function Notes({ item, language }: { item: BankItem; language: Language }) {
  return item.note ? (
    <aside data-note className="note">
      <Text en={item.note} ar={item.ar.note} language={language} />
    </aside>
  ) : null;
}
export function Answer({
  item,
  language,
  notes = true,
  order,
}: {
  item: BankItem;
  language: Language;
  notes?: boolean;
  order?: number[];
}) {
  let content: ReactNode;
  switch (item.t) {
    case 'mcq': {
      const i = letters.indexOf(item.a);
      content = (
        <div className="option">
          <bdi>{order ? letters[order.indexOf(i)] : item.a}</bdi>
          <OptionText item={item} i={i} language={language} />
        </div>
      );
      break;
    }
    case 'tf':
      content = (
        <Text
          en={item.a ? 'True' : 'False'}
          ar={item.ar.a ?? (item.a ? 'صح' : 'غلط')}
          language={language}
        />
      );
      break;
    case 'fill':
    case 'define':
      content = <Text en={item.a} ar={item.ar.a} language={language} />;
      break;
    case 'list':
      content = (
        <ul>
          {item.a.map((line, i) => (
            <li key={i}>
              <Text en={line} ar={item.ar.a?.[i]} language={language} />
            </li>
          ))}
        </ul>
      );
      break;
    case 'match':
      content = (
        <table aria-label="أزواج التوصيل">
          <tbody>
            {item.pairs.map(([left, right], i) => (
              <tr key={i}>
                <td>
                  <Text en={left} ar={item.ar.pairs?.[i]?.[0]} language={language} />
                </td>
                <td>
                  <Text en={right} ar={item.ar.pairs?.[i]?.[1]} language={language} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      );
      break;
    case 'calc':
      content = (
        <>
          <dl className="stats">
            {item.ask.map((key) => (
              <div key={key}>
                <dt>{metric[key]}</dt>
                <dd>
                  <bdi>{item.a[key] === 'none' ? 'لا يوجد' : String(item.a[key])}</bdi>
                </dd>
              </div>
            ))}
          </dl>
          {item.steps && (
            <ol>
              {item.steps.map((line, i) => (
                <li key={i}>
                  <Text en={line} ar={item.ar.steps?.[i]} language={language} />
                </li>
              ))}
            </ol>
          )}
        </>
      );
      break;
  }
  return (
    <div className="answer">
      <h3>الإجابة الصحيحة</h3>
      {content}
      {item.x && <Text en={item.x} ar={item.ar.x} language={language} />}
      {notes && <Notes item={item} language={language} />}
    </div>
  );
}
export function PrintAnswer({ item, language }: { item: BankItem; language: Language }) {
  return (
    <div className="print-only">
      <Answer item={item} language={language} notes={false} />
    </div>
  );
}
export function CalculatorLink({ item, compact = false }: { item: BankItem; compact?: boolean }) {
  const data = item.t === 'calc' ? item.data : item.t === 'mcq' ? item.chk?.[1] : undefined;
  if (!data) return null;
  const query = new URLSearchParams({
    data: data.join(','),
    sample: String(item.t === 'calc' ? item.sample : true),
  });
  return (
    <Link className={compact ? "icon-button" : "button"} title="افتح في الآلة الحاسبة" aria-label="افتح في الآلة الحاسبة" to={'/calculator?' + query}>
      {compact ? <Icon name="calculator"/> : "افتح في الآلة الحاسبة"}
    </Link>
  );
}
export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const input = document.createElement('textarea');
    input.value = value;
    input.className = 'clipboard';
    document.body.append(input);
    input.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      input.remove();
    }
  }
}
export function Copy({ text, label = 'نسخ', compact = false }: { text: string; label?: string; compact?: boolean }) {
  const [status, setStatus] = useState('');
  return (
    <Fragment>
      <button className={compact ? "icon-button" : undefined} title={label} aria-label={label} onClick={async () => setStatus((await copyText(text)) ? 'تم النسخ' : 'تعذّر النسخ')}>
        {compact ? <Icon name="copy"/> : label}
      </button>
      <span role="status" className={compact ? "copy-status" : undefined}>{status}</span>
    </Fragment>
  );
}
