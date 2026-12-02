import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useBank } from '../store/context';
import { BankMark, Icon, type IconName } from './Icon';
import { useKeys } from './useKeys';

interface Page {
  path: string;
  label: string;
  icon: IconName;
  hint?: string;
}
const pages: Page[] = [
  { path: '/', label: 'الرئيسية', icon: 'home' },
  { path: '/study', label: 'مذاكرة', icon: 'book' },
  { path: '/notes', label: 'الشرح', icon: 'notes', hint: 'شرح مبسط للمفاهيم المرتبطة بالأسئلة' },
  { path: '/quiz', label: 'كويز', icon: 'quiz' },
  { path: '/review', label: 'المراجعة', icon: 'history' },
  { path: '/glossary', label: 'المصطلحات', icon: 'glossary', hint: 'المصطلحات بالعربي والإنجليزي' },
  { path: '/calculator', label: 'الآلة الحاسبة', icon: 'calculator', hint: 'المتوسط والانحراف المعياري مع خطوات الحل' },
  { path: '/corrections', label: 'تصحيحات البنك', icon: 'notes', hint: 'الأسئلة اللي اتصحّحت أو اتراجعت' },
  { path: '/settings', label: 'الإعدادات', icon: 'settings', hint: 'اللغة والمظهر وحفظ التقدم' },
];
const phonePaths = new Set(['/', '/study', '/quiz', '/review']);

function Brand() {
  return <Link className="brand" to="/" aria-label="بنك الإحصاء · الرئيسية">
    <BankMark/>
    <span className="brand-type">بنك الإحصاء <span lang="en" dir="ltr">Biostat Bank</span></span>
  </Link>;
}

export function Sidebar() {
  return <header className="site-sidebar no-print">
    <Brand />
    <nav className="bank-nav" aria-label="التنقل الرئيسي">
      {pages.map(({ path, label, icon, hint }) => (
        <NavLink key={path} end={path === '/'} className={path === '/settings' ? 'nav-settings' : undefined} to={path} title={hint ? label + ' — ' + hint : label}>
          <Icon name={icon}/><span>{label}</span>
        </NavLink>
      ))}
    </nav>
  </header>;
}

export function MobileNavigation() {
  const sheet = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const secondary = pages.filter(({ path }) => !phonePaths.has(path));
  useEffect(() => { sheet.current?.close(); }, [pathname]);
  return <>
    <nav className="mobile-tabs no-print" aria-label="تبويبات التطبيق">
      {pages.filter(({ path }) => phonePaths.has(path)).map(({ path, label, icon }) => (
        <NavLink key={path} end={path === '/'} to={path}><Icon name={icon}/><span>{label}</span></NavLink>
      ))}
      <button type="button" className={secondary.some(({path}) => pathname === path) ? 'active-tab' : undefined}
        aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}><Icon name="more"/><span>المزيد</span></button>
    </nav>
    <dialog className="mobile-sheet no-print" ref={sheet} aria-labelledby="more-title"
      onClick={(event) => { if (event.target === event.currentTarget) sheet.current?.close(); }}>
      <div className="sheet-inner">
        <div className="sheet-title"><h2 id="more-title">المزيد</h2>
          <button type="button" className="icon-button" aria-label="إغلاق" onClick={() => sheet.current?.close()}><Icon name="close"/></button>
        </div>
        {secondary.map(({ path, label, icon, hint }) => (
          <NavLink key={path} to={path} onClick={() => sheet.current?.close()}>
            <Icon name={icon}/><span className="sheet-text">{label}{hint && <small>{hint}</small>}</span>
          </NavLink>
        ))}
      </div>
    </dialog>
  </>;
}

const names = { en: 'EN', both: 'EN+ع', ar: 'ع' } as const;
const next = { en: 'both', both: 'ar', ar: 'en' } as const;
const languageLabels = { en: 'الإنجليزية فقط', both: 'إنجليزي + عربي', ar: 'العربية فقط' } as const;
const themes = { light: 'فاتح', dark: 'داكن', auto: 'تلقائي' } as const;

function TranslationControl() {
  const { state, set } = useBank();
  const menu = useRef<HTMLDetailsElement>(null);
  const { language, theme } = state.settings;
  function closeMenu() {
    const details = menu.current;
    if (details?.open) {
      details.open = false;
      details.querySelector('summary')?.focus();
    }
  }
  function setLanguage(value: typeof language) {
    set((s) => ({ ...s, settings: { ...s.settings, language: value } }));
    closeMenu();
  }
  return <div className="translation-control">
    <button type="button" onClick={() => setLanguage(next[language])}>
      <Icon name="translate"/><span>ترجمة</span><bdi>{names[language]}</bdi>
    </button>
    <details className="language-menu" ref={menu} onKeyDown={(event) => { if (event.key === 'Escape') closeMenu(); }}>
      <summary aria-label="اختيار اللغة والمظهر"><Icon name="chevron"/></summary>
      <div className="language-options">
        <div role="group" aria-label="لغة عرض الأسئلة">
          {(Object.keys(names) as (keyof typeof names)[]).map((key) => (
            <button type="button" key={key} aria-pressed={language === key} onClick={() => setLanguage(key)}>{languageLabels[key]}</button>
          ))}
        </div>
        <div className="theme-options" role="group" aria-label="المظهر">
          {(Object.keys(themes) as (keyof typeof themes)[]).map((key) => (
            <button type="button" key={key} aria-pressed={theme === key} onClick={() => {
              set((s) => ({ ...s, settings: { ...s.settings, theme: key } }));
              closeMenu();
            }}>{themes[key]}</button>
          ))}
        </div>
      </div>
    </details>
  </div>;
}

export function BankTopBar({ query, onQuery }: { query?: string; onQuery?: (value: string) => void }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [expanded, setExpanded] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const value = query ?? draft;
  const visible = expanded || !!value;
  function focusSearch() {
    setExpanded(true);
    requestAnimationFrame(() => field.current?.focus());
  }
  useKeys((event) => {
    if (event.key === '/') {
      event.preventDefault();
      focusSearch();
    }
  });
  return <div className="bank-topbar no-print">
    <div className="phone-brand"><Brand/></div>
    <form id="global-search" className={'bank-search' + (visible ? ' search-visible' : '')} role="search" onSubmit={(event) => {
      event.preventDefault();
      if (!onQuery && value.trim()) navigate('/?' + new URLSearchParams({q: value.trim()}));
      else field.current?.focus();
    }}>
      <button type="submit" aria-label="بحث"><Icon name="search"/></button>
      <input id="bank-search" aria-label="ابحث في بنك الأسئلة" ref={field} type="search" placeholder="ابحث في بنك الأسئلة"
        value={value} onChange={(event) => (onQuery ?? setDraft)(event.target.value)}/>
    </form>
    <TranslationControl/>
    <button type="button" className="phone-search-toggle icon-button" aria-expanded={visible} aria-controls="global-search"
      aria-label="ابحث في بنك الأسئلة" onClick={() => visible && !value ? setExpanded(false) : focusSearch()}>
      <Icon name={expanded && !value ? 'close' : 'search'}/>
    </button>
  </div>;
}
