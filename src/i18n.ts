import type { DigitStyle } from './store/progress';
import type { Flag, Kind, Metric } from './types';
export const kind: Record<Kind, string> = {
  mcq: 'اختيار من متعدد',
  tf: 'صح وغلط',
  fill: 'أكمل',
  match: 'توصيل',
  define: 'تعريف',
  list: 'قائمة',
  calc: 'مسائل حسابية',
};
export const metric: Record<Metric, string> = {
  mean: 'المتوسط',
  median: 'الوسيط',
  mode: 'المنوال',
  range: 'المدى',
  variance: 'التباين',
  sd: 'الانحراف المعياري',
};
export const flag: Record<Flag, string> = {
  fixed: 'تم تصحيح مفتاح البنك',
  check: '⚠ راجع',
  added: 'مفتاح مضاف',
  typo: 'تصحيح مطبعي',
};

const numerals = {
  arabic: new Intl.NumberFormat('ar-EG', { useGrouping: false }),
  english: new Intl.NumberFormat('en', { useGrouping: false }),
};

export const formatNumber = (value: number, style: DigitStyle = 'arabic') => numerals[style].format(value);

export const entityName = (entity: { title: string; titleAr: string } | undefined, language: string) =>
  !entity ? '' : language === 'ar' ? entity.titleAr : entity.title;
