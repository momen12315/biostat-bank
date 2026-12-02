export const arabic = (value: string) =>
  value
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06edـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
export const digits = (value: string) =>
  value
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
    .replace(/٫/g, '.')
    .replace(/−/g, '-');
export const searchKey = (value: string) => arabic(digits(value.toLowerCase())).trim();
export const answerKey = (value: string) =>
  searchKey(value)
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\b(?:a|an|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
export function oneEdit(left: string, right: string) {
  if (Math.abs(left.length - right.length) > 1) return false;
  if (left.length > right.length) return oneEdit(right, left);
  const mismatch = [...left].findIndex((char, i) => char !== right[i]);
  if (mismatch < 0) return true;
  return left.slice(mismatch + (left.length === right.length ? 1 : 0)) === right.slice(mismatch + 1);
}
