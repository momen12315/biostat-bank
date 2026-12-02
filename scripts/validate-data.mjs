#!/usr/bin/env node
/**
 * Validates /data for the Biostat Bank site. Zero dependencies (Node >= 18).
 *   node scripts/validate-data.mjs            full validation (exit code 1 on errors)
 *   node scripts/validate-data.mjs --partial  missing lesson files are warnings only
 *   node scripts/validate-data.mjs --json     print a machine-readable summary
 *
 * Besides the schema it RECOMPUTES every statistic (calc items and numeric MCQs with "chk")
 * so a wrong answer key can never ship silently. Sample statistics use n-1, as in the bank.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const PARTIAL = process.argv.includes('--partial');
const AS_JSON = process.argv.includes('--json');
const TYPES = ['mcq', 'tf', 'fill', 'match', 'define', 'list', 'calc'];
const FLAGS = ['fixed', 'check', 'added', 'typo'];
const FNS = ['mean', 'median', 'mode', 'range', 'variance', 'sd'];
const LETTERS = 'ABCDE';
const errors = [];
const warns = [];
const err = (m) => errors.push(m);
const warn = (m) => warns.push(m);
const conceptIds = new Set(); // filled from notes.json before the lessons are checked
const usedConcepts = new Set();

// ---------- statistics helpers ----------
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => sum(a) / a.length;
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mode = (a) => {
  const c = new Map();
  a.forEach((v) => c.set(v, (c.get(v) || 0) + 1));
  const mx = Math.max(...c.values());
  return mx === 1 ? [] : [...c].filter(([, k]) => k === mx).map(([v]) => v).sort((x, y) => x - y);
};
const range = (a) => Math.max(...a) - Math.min(...a);
const variance = (a, sample = true) => {
  const m = mean(a);
  return sum(a.map((v) => (v - m) ** 2)) / (a.length - (sample ? 1 : 0));
};
const sd = (a, sample = true) => Math.sqrt(variance(a, sample));
const compute = (fn, a, sample = true) =>
  ({ mean, median, mode, range, variance: (x) => variance(x, sample), sd: (x) => sd(x, sample) })[fn](a);
const close = (x, y, tol) => Math.abs(x - y) <= tol;

// ---------- io ----------
function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    err(`${path.relative(ROOT, file)}: ${e.message}`);
    return null;
  }
}

// ---------- item checks ----------
function checkChk(tag, it, k) {
  const [fn, data] = it.chk;
  if (!FNS.includes(fn) || !Array.isArray(data) || data.some((v) => typeof v !== 'number')) return err(`${tag}: bad "chk"`);
  let val = compute(fn, data);
  if (Array.isArray(val)) val = val.length === 1 ? val[0] : NaN;
  const nums = it.o.map((o) => {
    const m = String(o).match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  });
  if (Number.isNaN(nums[k])) {
    if (nums.some((x) => !Number.isNaN(x) && close(x, val, 0.06))) err(`${tag}: keyed option is non-numeric but computed ${val} is listed among the options`);
  } else if (!close(nums[k], val, 0.06)) err(`${tag}: keyed option ${nums[k]} != computed ${val}`);
}

function checkItem(tag, it, sectionIds) {
  if (typeof it.n !== 'string' || !it.n) err(`${tag}: "n" must be a non-empty string`);
  if (!Number.isInteger(it.p)) err(`${tag}: "p" (printed page) must be an integer`);
  if (!TYPES.includes(it.t)) return err(`${tag}: unknown type "${it.t}"`);
  if (typeof it.q !== 'string' || !it.q.trim()) err(`${tag}: "q" is required`);
  if (it.s && !sectionIds.has(it.s)) err(`${tag}: unknown section "${it.s}"`);
  if (it.flag !== undefined && !FLAGS.includes(it.flag)) err(`${tag}: bad flag "${it.flag}"`);
  if (['fixed', 'check', 'added'].includes(it.flag) && !it.note) err(`${tag}: flag "${it.flag}" needs a "note"`);
  if (it.flag === 'fixed' && !('bank' in it)) err(`${tag}: flag "fixed" needs the printed key in "bank"`);
  if (conceptIds.size) {
    if (!Array.isArray(it.c) || !it.c.length) err(`${tag}: missing "c" (ids of the concept cards that explain it)`);
    else
      for (const id of it.c) {
        if (!conceptIds.has(id)) err(`${tag}: unknown concept id "${id}"`);
        else usedConcepts.add(id);
      }
  }
  const ar = it.ar;
  if (!ar) warn(`${tag}: no Arabic (ar)`);
  else {
    if (typeof ar.q !== 'string' || !ar.q.trim()) err(`${tag}: ar.q missing`);
    if (it.x && !ar.x) warn(`${tag}: "x" has no ar.x`);
    if (it.note && !ar.note) warn(`${tag}: "note" has no ar.note`);
  }
  switch (it.t) {
    case 'mcq': {
      if (!Array.isArray(it.o) || it.o.length < 2 || it.o.length > 5 || it.o.some((o) => typeof o !== 'string' || !o.trim())) {
        err(`${tag}: "o" must be 2-5 non-empty strings`);
        break;
      }
      if (new Set(it.o).size !== it.o.length) warn(`${tag}: duplicate option text`);
      const k = LETTERS.indexOf(it.a);
      if (k < 0 || k >= it.o.length) {
        err(`${tag}: "a" must be a letter within the options`);
        break;
      }
      if (ar && ar.o && ar.o.length !== it.o.length) err(`${tag}: ar.o length differs from o`);
      if (it.chk) checkChk(tag, it, k);
      break;
    }
    case 'tf':
      if (typeof it.a !== 'boolean') err(`${tag}: tf "a" must be boolean`);
      break;
    case 'fill':
      if (!it.q.includes('....')) err(`${tag}: fill "q" needs a ........ blank`);
      if (typeof it.a !== 'string' || !it.a.trim()) err(`${tag}: fill "a" must be a string`);
      if (it.alt !== undefined && !(Array.isArray(it.alt) && it.alt.every((s) => typeof s === 'string'))) err(`${tag}: "alt" must be string[]`);
      if (ar && typeof ar.a !== 'string') err(`${tag}: ar.a missing`);
      break;
    case 'match':
      if (!Array.isArray(it.pairs) || it.pairs.length < 2 || it.pairs.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((s) => typeof s !== 'string' || !s.trim()))) {
        err(`${tag}: match "pairs" must be [left,right][] (>= 2)`);
        break;
      }
      if (new Set(it.pairs.map((p) => p[1])).size !== it.pairs.length) warn(`${tag}: duplicate right-hand text`);
      if (ar && (!Array.isArray(ar.pairs) || ar.pairs.length !== it.pairs.length)) err(`${tag}: ar.pairs must mirror pairs`);
      break;
    case 'define':
      if (typeof it.a !== 'string' || !it.a.trim()) err(`${tag}: define "a" must be a string`);
      if (ar && typeof ar.a !== 'string') err(`${tag}: ar.a missing`);
      break;
    case 'list':
      if (!Array.isArray(it.a) || !it.a.length) err(`${tag}: list "a" must be a non-empty string[]`);
      else if (ar && (!Array.isArray(ar.a) || ar.a.length !== it.a.length)) err(`${tag}: ar.a must mirror a`);
      break;
    case 'calc': {
      if (!Array.isArray(it.data) || it.data.length < 2 || it.data.some((v) => typeof v !== 'number')) {
        err(`${tag}: calc "data" must be number[]`);
        break;
      }
      if (!Array.isArray(it.ask) || !it.ask.length || it.ask.some((f) => !FNS.includes(f))) {
        err(`${tag}: calc "ask" must be a non-empty subset of ${FNS.join('/')}`);
        break;
      }
      if (!it.a || typeof it.a !== 'object') {
        err(`${tag}: calc "a" must be an object`);
        break;
      }
      const sample = it.sample !== false;
      for (const f of it.ask) {
        if (!(f in it.a)) {
          err(`${tag}: calc "a.${f}" missing`);
          continue;
        }
        const want = compute(f, it.data, sample);
        const got = it.a[f];
        if (f === 'mode') {
          const g = got === 'none' ? [] : Array.isArray(got) ? got : [got];
          if (JSON.stringify(g) !== JSON.stringify(want)) err(`${tag}: mode ${JSON.stringify(got)} != computed ${JSON.stringify(want)}`);
        } else if (typeof got !== 'number' || !close(got, want, 0.006)) err(`${tag}: ${f} ${got} != computed ${Number(want).toFixed(4)}`);
      }
      if (it.steps && (!Array.isArray(it.steps) || !it.steps.length)) err(`${tag}: steps must be string[]`);
      if (ar && it.steps && (!Array.isArray(ar.steps) || ar.steps.length !== it.steps.length)) err(`${tag}: ar.steps must mirror steps`);
      break;
    }
    default:
  }
}

// ---------- main ----------
const summary = { lessons: [], totals: { lessons: 0, items: 0, byType: {}, withAr: 0, flags: {}, review: 0 } };

function checkLesson(L, data) {
  if (data.id !== L.id) err(`${L.file}: id "${data.id}" does not match lessons.json id "${L.id}"`);
  if (!Array.isArray(data.items) || !data.items.length) return err(`${L.file}: "items" must be a non-empty array`);
  const sectionIds = new Set((data.sections || []).map((s) => s.id));
  for (const s of data.sections || []) if (!s.id || !s.title || !s.ar) err(`${L.file}: every section needs id, title, ar`);
  const seenN = new Set();
  const row = { id: L.id, pages: L.pages, items: 0, byType: {}, ar: 0 };
  data.items.forEach((it, idx) => {
    const tag = `${L.id}#${it.n ?? idx}`;
    row.items++;
    row.byType[it.t] = (row.byType[it.t] || 0) + 1;
    summary.totals.byType[it.t] = (summary.totals.byType[it.t] || 0) + 1;
    checkItem(tag, it, sectionIds);
    if (seenN.has(it.n)) err(`${tag}: duplicate "n" within lesson`);
    seenN.add(it.n);
    if (it.ar) {
      row.ar++;
      summary.totals.withAr++;
    }
    if (it.flag) summary.totals.flags[it.flag] = (summary.totals.flags[it.flag] || 0) + 1;
    if (it.review) summary.totals.review++;
  });
  summary.totals.lessons++;
  summary.totals.items += row.items;
  summary.lessons.push(row);
}

const notes = readJson(path.join(ROOT, 'notes.json'));
if (notes) {
  const groupIdsN = new Set((notes.groups || []).map((g) => g.id));
  if (!Array.isArray(notes.concepts) || !notes.concepts.length) err('notes.json: "concepts" must be a non-empty array');
  for (const [i, c] of (notes.concepts || []).entries()) {
    const tag = `notes.json concepts[${i}] (${c.id})`;
    for (const k of ['id', 'group', 'title', 'titleAr', 'body', 'tip']) if (typeof c[k] !== 'string' || !c[k].trim()) err(`${tag}: missing "${k}"`);
    if (!groupIdsN.has(c.group)) err(`${tag}: unknown group "${c.group}"`);
    if (!Array.isArray(c.points) || !c.points.length || c.points.some((p) => typeof p !== 'string' || !p.trim())) err(`${tag}: "points" must be a non-empty string[]`);
    for (const k of ['trap', 'example']) if (c[k] !== undefined && (typeof c[k] !== 'string' || !c[k].trim())) err(`${tag}: "${k}" must be a non-empty string`);
    if (conceptIds.has(c.id)) err(`${tag}: duplicate concept id`);
    conceptIds.add(c.id);
  }
  summary.concepts = (notes.concepts || []).length;
}

const index = readJson(path.join(ROOT, 'lessons.json'));
if (index) {
  if (!Array.isArray(index.lessons) || !index.lessons.length) err('lessons.json: "lessons" must be a non-empty array');
  const groupIds = new Set((index.groups || []).map((g) => g.id));
  const seen = new Set();
  for (const [i, L] of (index.lessons || []).entries()) {
    for (const k of ['id', 'group', 'title', 'titleAr', 'pages', 'file']) if (typeof L[k] !== 'string' || !L[k]) err(`lessons.json[${i}]: missing "${k}"`);
    if (seen.has(L.id)) err(`lessons.json: duplicate lesson id ${L.id}`);
    seen.add(L.id);
    if (!groupIds.has(L.group)) err(`lessons.json: lesson ${L.id} has unknown group ${L.group}`);
    const file = path.join(ROOT, L.file || '');
    if (!fs.existsSync(file)) {
      (PARTIAL ? warn : err)(`${L.file}: file not found`);
      continue;
    }
    const data = readJson(file);
    if (data) checkLesson(L, data);
  }
}

for (const id of conceptIds) if (!usedConcepts.has(id)) warn(`notes.json: concept "${id}" is not used by any item`);

const glossary = readJson(path.join(ROOT, 'glossary.json'));
if (glossary) {
  if (!Array.isArray(glossary.terms) || !glossary.terms.length) err('glossary.json: "terms" must be a non-empty array');
  else glossary.terms.forEach((t, i) => (!t.en || !t.ar || !t.cat) && err(`glossary.json terms[${i}]: needs en, ar, cat`));
  summary.glossaryTerms = (glossary.terms || []).length;
}

if (AS_JSON) console.log(JSON.stringify({ ...summary, errors, warnings: warns.length }, null, 2));
else {
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`${pad('lesson', 24)}${pad('pages', 8)}${pad('items', 7)}${pad('types', 42)}ar`);
  for (const r of summary.lessons) {
    const types = Object.entries(r.byType).map(([k, v]) => `${k}:${v}`).join(' ');
    console.log(`${pad(r.id, 24)}${pad(r.pages, 8)}${pad(r.items, 7)}${pad(types, 42)}${r.ar}/${r.items}`);
  }
  const t = summary.totals;
  console.log('-'.repeat(90));
  console.log(`TOTAL lessons=${t.lessons} items=${t.items} withArabic=${t.withAr} review=${t.review} flags=${JSON.stringify(t.flags)}`);
  console.log(`      byType=${JSON.stringify(t.byType)} glossaryTerms=${summary.glossaryTerms ?? 0} concepts=${summary.concepts ?? 0}`);
  if (warns.length) console.log(`\n${warns.length} warning(s):\n  ${warns.slice(0, 40).join('\n  ')}${warns.length > 40 ? `\n  ... +${warns.length - 40} more` : ''}`);
  if (errors.length) console.error(`\n${errors.length} ERROR(S):\n  ${errors.join('\n  ')}`);
  else console.log('\nOK - no errors.');
}
process.exit(errors.length ? 1 : 0);
