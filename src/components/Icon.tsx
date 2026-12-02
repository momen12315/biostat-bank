import type { ReactNode } from 'react';

const shapes = {
  home: <><path d="m2 11 10-9 10 9M4.5 9v12h5v-6h5v6h5V9"/></>,
  book: <><path d="M12 5v16M12 5C8.5 2.7 5 2.7 2 4v15c3-1.3 6.5-1.3 10 1 3.5-2.3 7-2.3 10-1V4c-3-1.3-6.5-1.3-10 1Z"/></>,
  quiz: <><circle cx="12" cy="12" r="10"/><path d="M9.2 9a2.8 2.8 0 1 1 4.2 2.4c-1 .6-1.4 1.1-1.4 2.1m0 3.7h.02"/></>,
  history: <><path d="M2 4v6h6M2.4 10a10 10 0 1 1 1.4 7.8M12 7v5l4 2"/></>,
  notes: <><path d="M6 3h12a2 2 0 0 1 2 2v14H6a2 2 0 1 1 0-4h14M6 3a2 2 0 0 0-2 2v12m4-9h8m-8 3h6M5 21h15"/></>,
  glossary: <><rect x="2" y="3" width="20" height="18" rx="2"/><path d="m5.5 15 2-6 2 6m-3.4-1.8h2.8M11 12h2m2-3h4l-4 6h4"/></>,
  calculator: <><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M4 8h16M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16v3M8 19h.01M12 19h.01"/></>,
  settings: <><path d="M9.4 4.2 10 2h4l.6 2.2 1.8 1 2.2-.6 2 3.5-1.6 1.6v2.1l1.6 1.6-2 3.5-2.2-.6-1.8 1-.6 2.3h-4l-.6-2.3-1.8-1-2.2.6-2-3.5 1.6-1.6V9.7L3.4 8.1l2-3.5 2.2.6 1.8-1Z" transform="translate(0 1)"/><circle cx="12" cy="12" r="3.2"/></>,
  search: <><circle cx="10.4" cy="10.4" r="6.4"/><path d="m15 15 5.2 5.2"/></>,
  translate: <><path d="M3 5h12M9 2.8V5m3.6 0c.2 5-3.6 8.7-8.7 10.4m2-7.4a13 13 0 0 0 5 5.2m1.1 7 4.1-10 4.1 10m-6.7-3.6h5.2"/></>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  menu: <path d="M3 6h18M3 12h18M3 18h18"/>,
  more: <path d="M12 4h.01M12 12h.01M12 20h.01" strokeWidth="3"/>,
  back: <path d="m9 5 7 7-7 7"/>,
  star: <path d="m12 2 3 6 6.6 1-4.8 4.7 1.1 6.6-5.9-3.1-5.9 3.1 1.1-6.6L2.4 9 9 8z"/>,
  copy: <><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  play: <path d="M7 4.8a.8.8 0 0 1 1.2-.7l12 7.2a.8.8 0 0 1 0 1.4l-12 7.2a.8.8 0 0 1-1.2-.7Z" fill="currentColor" stroke="none"/>,
  clock: <><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2.5"/></>,
  pages: <><path d="m2 8 10-6 10 6-10 6L2 8Zm0 4 10 6 10-6M2 16l10 6 10-6"/></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof shapes;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className ? 'icon ' + className : 'icon'} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {shapes[name]}
    </svg>
  );
}

export function BankMark() {
  return (
    <svg className="bank-mark" viewBox="0 0 156 104" aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d="M37 57V35a2 2 0 0 1 2-2h11v22l-13 7Zm22 4V40a2 2 0 0 1 2-2h11v35Z"/>
        <path d="M81 73V20a2 2 0 0 1 2-2h12v42Zm23-18V3a2 2 0 0 1 2-2h12v50Z" opacity=".88"/>
        <path d="m17 52 17 4-17 18c27-3 45 4 61 18 16-14 34-21 61-18l-17-18 17-4 16 31c-32-6-56 0-77 19C57 83 33 77 1 83Z"/>
      </g>
      <path fill="#33c2ad" d="M17 52c30 1 49 16 61 38 12-22 31-37 61-38l-9 13C107 68 92 79 78 95 64 79 49 68 26 65Z"/>
      <path fill="currentColor" d="M17 52c23 3 48 20 61 38-20-14-41-24-52-25Z" opacity=".32"/>
    </svg>
  );
}
