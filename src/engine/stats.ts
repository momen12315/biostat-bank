import { digits } from './normalize';

export function parseNumbers(text: string): number[] | null {
  const parts = digits(text)
    .trim()
    .split(/[\s,،]+/)
    .filter(Boolean);
  if (!parts.length || parts.some((p) => !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(p)))
    return null;
  const values = parts.map(Number);
  return values.every(Number.isFinite) ? values : null;
}
const median = (sorted: number[]) => {
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
export function statistics(values: readonly number[], sample = true) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = values.reduce((total, value) => total + value, 0);
  const mean = sum / n;
  const rows = values.map((x) => ({ x, d: x - mean, square: (x - mean) ** 2 }));
  const squares = rows.reduce((total, row) => total + row.square, 0);
  const denominator = n - Number(sample);
  const variance = denominator > 0 ? squares / denominator : null;
  const frequencies = new Map<number, number>();
  let peak = 1;
  for (const value of sorted) {
    const count = (frequencies.get(value) ?? 0) + 1;
    frequencies.set(value, count);
    peak = Math.max(peak, count);
  }
  const mode = peak === 1 ? [] : [...frequencies.keys()].filter((x) => frequencies.get(x) === peak);
  const min = sorted[0],
    max = sorted[n - 1];
  const q1 = median(sorted.slice(0, Math.floor(n / 2)));
  const q3 = median(sorted.slice(Math.ceil(n / 2)));
  return {
    n,
    sum,
    mean,
    median: median(sorted),
    mode,
    min,
    max,
    range: max - min,
    q1,
    q3,
    iqr: q1 === null || q3 === null ? null : q3 - q1,
    variance,
    sd: variance === null ? null : Math.sqrt(variance),
    rows,
    squares,
    denominator,
  };
}
