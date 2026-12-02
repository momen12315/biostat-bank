# CODEX PROMPT — "Biostat Bank": bilingual study & quiz website

You are a senior front-end engineer working autonomously in this repository.

1. Read this whole file, then `data/lessons.json`, two or three files in `data/lessons/`, `data/glossary.json` and `scripts/validate-data.mjs`.
2. Run `node scripts/validate-data.mjs` — it must pass and prints the lesson/item totals you will use as acceptance numbers.
3. Build the product below end-to-end. **Do not ask me questions.** Make sensible decisions, record them in `docs/DECISIONS.md`, and keep going until every check in §11 passes.
4. Finish with a short report: what you built, the exact commands to run / build / deploy, and anything you could not verify.

If `data/` is missing or the validator fails on the very first run, stop and tell me. Never invent data.

---

## 0. Hard rules (never break these)

1. **Bank content lives in `data/` only.** Never retype, shorten, reorder, translate or "fix" question/answer text in code. If you believe an answer key is wrong, leave it and list it in `docs/REVIEW_NOTES.md`. (UI strings are yours to write.)
2. **Bank order is sacred.** Lesson order = order of `lessons[]` in `lessons.json`. Item order = order of `items[]` inside each lesson file. Never sort alphabetically or by type. Always show each item's printed number (`n`) and printed page (`p`).
3. **Zero runtime network.** No CDN, remote web fonts, analytics, or `fetch` to external hosts (a font and icons installed from npm and bundled into the build are fine). The app works fully offline.
4. **Translation is data-driven.** Arabic comes from each item's `ar` object. The Translate button only switches what is displayed — instant and offline. Do not call any translation API.
5. **Two builds:** (a) a normal static site (PWA) deployable to GitHub Pages / Netlify, and (b) ONE self-contained `index.html` that works when double-clicked from the file system (`file://`).
6. The user is an Arabic-speaking nursing student. **UI language = Arabic (RTL) by default.** Question content is English (LTR); Arabic is shown on demand.

---

## 1. What the product does

The student opens the site and can:

- **Study:** read the whole bank lesson by lesson, in bank order, answers hidden or shown.
- **Quiz:** build a quiz from any lessons — pick lessons **by name** (checkboxes) or pick a **range "from lesson X to lesson Y"** (any lesson to any lesson) — and answer **in bank order** (shuffle optional).
- **Translate:** one button shows Arabic for questions, options, answers and explanations.
- **Explain (شرح):** every question has a **شرح** button that opens the concept card(s) explaining it — the idea, key points, a memory tip, the classic exam trap and a worked example — plus a **notes page** that reads like a short textbook, and a **"concepts to review"** list after every quiz.
- **Review:** track mistakes, bookmarks and progress; practice only what was missed.
- **Learn:** glossary (EN↔AR terms) and a statistics calculator that shows the same step tables as the bank.

---

## 2. Data contract

### 2.1 Files
- `data/lessons.json` — index: `{ version, bank:{title,titleAr}, groups:[{id,title,titleAr}], lessons:[{id,group,title,titleAr,pages,file}] }`. **`lessons[]` order is the bank order.**
- `data/lessons/NN-<id>.json` — `{ id, sections?:[{id,title,ar}], items:[Item] }`.
- `data/glossary.json` — `{ categories:[{id,title,titleAr}], terms:[{en,ar,cat}] }`.
- `data/notes.json` — the **شرح** (concept cards): `{ groups:[{id,title,titleAr}], concepts:[Concept] }` — see §2.7.
- `scripts/validate-data.mjs` — schema validator that also **recomputes every statistic** (calc items and numeric MCQs). Keep it, extend it if needed, expose it as `npm run validate:data`, and run it before every build.

### 2.2 Item — common fields
| field | type | meaning |
|---|---|---|
| `n` | string | printed number/label in the bank (`"23"`, `"126b"`). Unique inside a lesson. |
| `p` | number | printed page number in the bank |
| `s` | string? | id of a section inside the lesson (`sections[]`), used for grouping headings |
| `t` | `"mcq" \| "tf" \| "fill" \| "match" \| "define" \| "list" \| "calc"` | question type |
| `q` | string | English prompt / statement. Blanks are written `........` |
| `x` | string? | English explanation or correction shown with the answer |
| `note` | string? | reviewer note (English) — shown with a badge, see 2.4 |
| `flag` | `"fixed" \| "check" \| "added" \| "typo"`? | see 2.4 |
| `bank` | any? | the key as printed in the bank (only when `flag == "fixed"`) |
| `review` | boolean? | photo transcription was hard to read — show a subtle "راجع الأصل" chip |
| `ar` | object | Arabic mirror of the translatable fields: `q`, `o`, `a`, `x`, `note`, `pairs`, `steps` |
| `c` | string[] | ids of the concept cards (§2.7) that explain this item — 1 to 6 per item, never empty |

### 2.3 Type-specific fields
- **mcq** — `o: string[]` (2–5 options = A..E), `a: "A".."E"` (correct letter). Optional `chk: [fn, numbers[]]` (fn ∈ mean/median/mode/range/variance/sd) → show an "افتح في الآلة الحاسبة" button preloaded with those numbers. `ar.o` mirrors `o` (omitted when options are only numbers).
- **tf** — `a: boolean`. Explanation/correction in `x`.
- **fill** — `q` contains `........` blank(s). `a: string` = canonical answer; `" / "` separates accepted alternatives, `"; "` separates multiple blanks. Optional `alt: string[]` extra accepted typed answers.
- **match** — `pairs: [left, right][]` = the correct pairing. Show left items in order, shuffle the right-hand choices.
- **define** — `q` is the term/prompt, `a: string` the model definition.
- **list** — `a: string[]` the bullet points the student must recall.
- **calc** — `data: number[]`, `ask: ("mean"|"median"|"mode"|"range"|"variance"|"sd")[]`, `sample: boolean` (true → n−1, as in the bank), `a: {mean?, median?, mode? (number | number[] | "none"), range?, variance?, sd?}`, `steps: string[]` (worked solution lines; `ar.steps` mirrors it).

### 2.4 Flags (always visible after the student answers, and in Study)
- `fixed` — the bank's printed key was wrong; `a` already holds the corrected value and `bank` the printed one. Badge **"تم تصحيح مفتاح البنك"** + note.
- `check` — key kept as printed but doubtful or inconsistent inside the bank. Badge **"⚠ راجع"** + note. **Never change the key.**
- `added` — the bank printed no key (practice sheets); the key was computed by the data preparer. Badge **"مفتاح مضاف"**.
- `typo` — obvious print typo that was normalised; informational note only.

### 2.5 Derived values (compute once at load)
`seq` = global 1-based position of the item in bank order · `uid` = `` `${lessonId}:${n}` `` (stable key for progress, bookmarks, review) · per-lesson counts by type.

### 2.6 Data snapshot (your acceptance numbers — the validator prints the same)
27 lessons in 7 groups (A–G) · **472 items**: 142 mcq, 191 tf, 88 fill, 8 match, 25 define, 12 list, 6 calc · all 472 items have Arabic · 97 glossary terms · **41 concept cards** in 9 groups (`notes.json`), every item linked to 1–6 of them · flags: 5 `fixed`, 8 `check`, 19 `added`, 6 `typo` · 11 items with `review`. Lessons 1–22 are the printed bank in order (pages 1–18), lessons 23–26 are past exams 2023–2026 with their model answers, lesson 27 is a practice sheet. Some lessons contain several types (e.g. exams), so group/filter by `t`, never by lesson.

### 2.7 Concept cards — the شرح (`data/notes.json`)
```json
{ "id": "variance-sd", "group": "spread", "title": "Variance and standard deviation", "titleAr": "التباين والانحراف المعياري",
  "body": "…Arabic explanation paragraph…", "points": ["…", "…"], "tip": "…", "trap": "…", "example": "…" }
```
- `body` = the explanation, `points` = key bullets (keep the order), `tip` = memory trick (label **نصيحة للحفظ**), `trap` = the classic exam trap (label **فخ شائع**, optional), `example` = a worked example (label **مثال**, optional). `group` points to `notes.groups[]`.
- All text is **Arabic** (English terms appear inline in Latin letters). It is a study aid written for this site, not bank content, so it is always shown `dir="rtl" lang="ar"`, whatever the translate state.
- An item's `c` lists the cards that explain it. At load, build the reverse index concept → items (in bank order); the Notes page, the quiz result and **اختبرني على هذا المفهوم** all use it.
- Some cards say that the bank itself is inconsistent about a point (pulse, academic performance, simple tables…). Keep those sentences; never "fix" them.

### 2.8 Lessons shown in the app = TOPICS (decided after the first build; do not revert)
The 27 files in `data/lessons/` stay the printed bank (source of truth for references and tests). In the UI a *lesson* is a **topic** built in `src/bank.ts`: the 9 groups of `notes.json` (`basics, variables, center, spread, distribution, presentation, tests, vital, hospital`, in that order, each with `title`, `titleAr`, `descAr`) plus **exams** (every item of the four past exams). Each item goes to exactly one topic — the group of its first concept `c[0]` — whatever its type, and keeps its printed order, `n`, `p`, `seq` and `uid` (`<printedLessonId>:<n>`). Quizzes follow lesson order, then printed order. A topic page shows all question types together with type tabs and counts. Lesson names are shown in English (Arabic only in «ع» mode) with the Arabic `descAr` underneath.

---

## 3. Screens (HashRouter so `file://` and GitHub Pages work)

`/` Home · `/study` · `/study/:lessonId` · `/quiz` (setup) · `/quiz/run` · `/quiz/result` · `/review` · `/notes` · `/glossary` · `/calculator` · `/settings`

**Home:** laid out exactly like the design mockup — see §7.4 (hero card with the statistics illustration, "continue where you stopped" card, the groups/lessons list with progress and [مذاكرة] [كويز] buttons; the global search lives in the top bar and `/` focuses it).

**Study (`/study/:lessonId`):** items as cards in bank order. Card header chips: `#n`, `ص p`, type, flags. Body per type (MCQ options with the correct one highlighted when answers are shown; T/F; fill with the blank styled; match pairs table; define/list; calc with the data set and `steps`). Answer area follows a global **Show answers** toggle plus a per-card reveal. Card actions: ONE icon row with tooltips — **ترجمة**, **شرح** (opens this item's concept cards inline), ⭐ bookmark, copy, calculator (only when `chk`/`data`). Lesson header: the title, pages/counts, ONE primary button **اختبرني على هذا الدرس**, a show/hide-answers switch, and a ⋯ menu that holds prev/next lesson, jump-to-item (`n`), the type filter and print — all in one compact row, so on phones the first question is visible without scrolling. Keyboard: `j/k` next/prev card, `space` reveal, `t` translate, `s` star.

**Notes (`/notes`, الشرح):** all concept cards grouped by `notes.groups[]` (a table of contents on top, sticky on desktop), a filter box that searches EN + AR, and one card per concept showing `titleAr` + the English `title`, `body`, `points`, `tip` / `trap` / `example` (when present) and **الأسئلة المرتبطة** — the number of linked items with links grouped by lesson in bank order. Each card has **اختبرني على هذا المفهوم**, which opens the quiz setup preloaded with exactly the linked items (bank order).

**Quiz setup (`/quiz`) — simple by default.** One centered column (max-width 720 px) at every screen size: no multi-column layout and no long wall of checkboxes. The student sees exactly three blocks and a start bar:

1. **الدروس** — a 3-option segmented control, default **الكل**:
   - **الكل** → all lessons; nothing else is shown.
   - **من درس إلى درس** → two selects «من» and «إلى» (options like "٣ · MCQ جزء 1 - …") with a one-line live summary under them. A reversed order behaves the same.
   - **اختيار بالاسم** → the groups A–G as collapsed accordion rows (title + question count + a group checkbox that selects the whole group); opening a group shows its lessons as checkboxes (bank order, with counts). Above the accordion, one row of quick chips: كل MCQ · كل صح/غلط · الإحصاءات الحيوية · الامتحانات السابقة · أخطائي.
2. **عدد الأسئلة** — chips ١٠ · ٢٠ · ٥٠ · الكل (default الكل) and next to them a 2-option toggle **بترتيب البنك | عشوائي** (default بترتيب البنك).
3. **ابدأ الكويز** — one big primary button in a sticky bottom bar (also on desktop) with the live summary «٣٢٢ سؤال · ١٩ درسًا»; disabled, with the hint «اختار درس واحد على الأقل», when nothing is selected.

Everything else lives inside ONE collapsed section **خيارات متقدمة ▾** (closed by default; it shows a small badge «٢ مفعّلة» when something differs from the defaults): question types (chips, all on), source (الكل / أخطائي / المفضلة ⭐ / لم أحلها بعد), question-number range on `seq`, mode (تدريب by default / امتحان), timer, MCQ option shuffle. Remember the last selection. No other control may appear on this screen.

```
┌───────────────────────────────────────────────────────────┐
│ كويز                                                      │
│ [ الكل | من درس إلى درس | اختيار بالاسم ]                 │
│   …the content of the chosen option…                      │
│ عدد الأسئلة  [١٠] [٢٠] [٥٠] [الكل]   [بترتيب البنك|عشوائي] │
│ خيارات متقدمة ▾                                           │
├───────────────────────────────────────────────────────────┤  sticky
│ ٣٢٢ سؤال · ١٩ درسًا                      [ ابدأ الكويز ]   │
└───────────────────────────────────────────────────────────┘
```

**Quiz run / result:** see §4. **Review**, **Glossary**, **Calculator**, **Settings:** see §6.

---

## 4. Quiz engine (implement as pure, unit-tested TypeScript, separate from the UI)

**Selection** `buildQuiz(opts) → Item[]`
1. Filter by selected lessons, then `seq` range, types, source filter.
2. Keep bank order: sort by (lesson order, item index). If "random N" is chosen, sample N then **re-sort by bank order** unless shuffle is on.
3. Shuffle on → shuffle the final list; option shuffling is independent and off by default (so letters match the printed bank).
4. Reversed range (X > Y) behaves exactly like (Y → X).

**Grading** `grade(item, response) → { score: 0..1, correct: boolean, detail }`
- **mcq:** exact letter. **tf:** boolean.
- **fill:** normalise (lower-case, trim, strip punctuation and the words a/an/the, collapse spaces, `&`→`and`). Accept if the input equals any candidate from `a` (split on `" / "`), a parenthetical abbreviation (e.g. "SD" from "Standard Deviation (SD)"), the text without the parenthesis, or any `alt`; tolerate 1 typo for strings ≥ 6 chars. For several blanks (`"; "`), each part is graded separately (partial credit). Always show **Reveal** and a manual **I was right / I was wrong** override.
- **match:** `<select>` per left item (accessible, mobile friendly); score = correct pairs / total pairs.
- **define / list:** reveal the model answer, then self-grade with three buttons: لم أعرف (0) · نصف (0.5) · عرفت (1).
- **calc:** show the data set, one numeric input per `ask` item. Accept |user − expected| ≤ 0.011. Mode accepts "none" / "no mode" / "لا يوجد" or numbers separated by commas / "و". If the answer equals the population value while `sample` is true, mark wrong with the hint "sample SD uses n−1". After checking, show `steps`.

**Runner:** one question per screen — progress `5/40`, lesson title, bank reference (`#n · ص p`), timer, translate button, mark-for-review, and a minimal action bar: ONE primary button that changes with the state (تحقق → التالي → إنهاء on the last question), a back icon button, and a ⋯ menu holding تخطَّ, علّم للمراجعة, العودة للإعداد and إنهاء (confirm if unanswered). Translate and شرح stay on the question card as icons. Practice mode: Check → correct/incorrect, the correct answer, `x`, flags/notes, and a **شرح** panel with the item's concept cards. Exam mode: no feedback until the end. Keyboard: `1–5`/`A–E` choose, `T`/`F`, `Enter` check/next, `←/→`. **Persist the session** so a reload or accidental close resumes it.

**Result:** score %, correct / wrong / skipped, time, **breakdown by lesson and by type**, the list of wrong answers with the correct answer + note, then **مفاهيم للمراجعة** — the concept cards linked to the wrong answers, de-duplicated and ordered by number of mistakes (each opens in `/notes`). Buttons: **أعد الأسئلة الخاطئة**, review all, print (`window.print`), back to setup. Wrong answers are added to the Review list automatically.

---

## 5. Translation & RTL

- Global language state `en | both | ar` (default `en`), switched by one header button **ترجمة** that cycles EN → EN+ع → ع (segmented control on desktop; label shows the current state). Also a **per-card** translate button that toggles that card to `both`. Persist the choice.
- `both`: Arabic block under each English block (and under each MCQ option) with a muted background. `ar`: Arabic only, but keep `#n`, `ص p`, option letters and type chip. If an `ar` field is missing, show the English plus a small chip "لا توجد ترجمة" (and list such items in `docs/REVIEW_NOTES.md`).
- Direction: UI is `dir="rtl"`; every English block is `dir="ltr"` with `lang="en"`; every Arabic block is `dir="rtl"` with `lang="ar"`. Wrap numbers, formulas and mixed text in `<bdi>`. Check bullets, inputs and `........` blanks in both directions.
- Fonts: see §7.1 (a bundled Arabic font with a system fallback). Arabic line-height ≥ 1.8.
- Search must handle both languages; normalise Arabic (strip tashkeel/tatweel, أ إ آ→ا, ى→ي, ة→ه).
- **Concept cards (شرح) are Arabic-only study aids** (English terms appear inline): always render them `dir="rtl" lang="ar"` in every language state and isolate the inline English terms/formulas exactly as described in §7.6 (the parenthesis rule).

**Arabic UI vocabulary (use exactly):** الرئيسية · مذاكرة · كويز · المراجعة · المصطلحات · الآلة الحاسبة · الإعدادات · ترجمة · اظهر الإجابة · اخفِ الإجابة · تحقق · التالي · السابق · تخطَّ · إنهاء · إجابة صحيحة · إجابة خاطئة · الإجابة الصحيحة · المفضلة · أعد الأسئلة الخاطئة · من درس · إلى درس · بترتيب البنك · عشوائي · تدريب · امتحان · النتيجة · ابدأ الكويز · شرح · الشرح · مفاهيم للمراجعة · نصيحة للحفظ · فخ شائع · مثال · الأسئلة المرتبطة · اختبرني على هذا المفهوم · فاتح · داكن · تلقائي · أرقام عربية · أرقام إنجليزية · متابعة · أكمل من حيث توقفت.

---

## 6. Other features

- **Progress:** per item `{seen, ok, bad, last, star}` in `localStorage` under a versioned key (`biostat-bank:v1`) with a migration hook. Quiz history (last 30), last visited lesson/item, settings. **Export / Import** progress as a JSON file; Reset with confirmation.
- **Review (`/review`):** tabs *أخطائي* · *المفضلة* · *السجل*; a **Practice these** button starts a quiz from the list.
- **Search:** over EN + AR text of questions, options, answers, notes and concept cards; results grouped by lesson in bank order; click opens the lesson scrolled to the item.
- **Glossary:** `data/glossary.json`, grouped by category, instant filter (EN or AR), large readable rows.
- **Calculator:** input numbers separated by comma/space/newline (accept Arabic-Indic digits and the Arabic comma). Sample/Population toggle (default **sample, n−1**). Output n, Σx, mean, median, mode(s) or "no mode", min, max, range, Q1, Q3, IQR (median-of-halves method, state the method), variance, SD, plus the step table `x | x−x̄ | (x−x̄)²` with totals exactly like the bank's worked example, and a "copy steps" button. **Self-explanatory (already built — keep it):** a short «كيف أستخدمها؟» `details` (open when the page is empty, closed when numbers arrive from a question), «جرّب مثالًا» / «مسح» buttons, a one-line explanation under the sample/population select, the English name under every result tile (Mean, Median, Mode, Min, Max, Range, Q1, Q3, IQR, Variance, SD), a collapsed «ماذا يعني كل مقياس؟» list, and a steps block of `x̄ = Σx / n`, `s² = Σ(x−x̄)² / (n−1)` (`σ²`, `/ n` for population) and `SD = √s²`. Every formula inside Arabic text is one `<bdi dir="ltr">` with `white-space: nowrap`, never split across lines.
- **Settings:** theme (**light is the default**; dark; auto = follow the OS), digits (أرقام عربية / أرقام إنجليزية), font size (4 steps), default language state, answers shown by default in Study, shuffle defaults, export/import/reset.
- **Print:** `@media print` stylesheet so a lesson prints cleanly with its answers.

---

## 7. Design

**Visual reference: the design mockup image the user attaches to this task** (light theme, right-hand sidebar, deep-teal hero with a bell-curve illustration). If you cannot see it, follow §7.1–7.6 literally. The mockup shows the *look* — always render the real data (27 lessons in 7 groups, 472 questions, real progress), never the mockup's sample numbers.

### 7.1 Direction
- **Light theme is the default — always.** Default `theme = 'light'` in the store and in an inline first-paint script (no flash); never follow the OS dark mode unless the student chooses **تلقائي**. Keep a polished dark theme as an option (Settings + the top-bar menu: فاتح / داكن / تلقائي).
- Mood: fresh, calm, "clinical but friendly" — off-white page, white cards, deep-teal primary, mint accents, generous white space, soft shadows, large radii, thin line icons.
- Typography: bundle **IBM Plex Sans Arabic** (weights 400/500/700, Arabic + Latin subsets) from npm (`@fontsource/ibm-plex-sans-arabic`) so Vite self-hosts it and the single-file build inlines it; fallback `"Segoe UI", Tahoma, system-ui, sans-serif`. Headings 700, body 400, Arabic line-height ≥ 1.8.
- Icons: inline SVG line icons, stroke 1.75 (`lucide-react` is fine): home, book-open, circle-help, history, a-z, calculator, settings, languages, search, play, clock, layers, more-vertical, chevron-down.
- **Simplicity rule (every screen):** the student must understand a screen in 3 seconds. ONE primary action, at most 3–4 visible controls, short Arabic labels, no explanatory paragraphs. Anything optional goes behind a collapsed «خيارات متقدمة» section or a ⋯ menu, with sensible defaults. Never show a long checkbox wall by default and never put more than one row of text buttons on a card.
- Still required: ≥ 44 px tap targets, no horizontal scrolling, contrast AA, correct/incorrect never by colour alone (icon + text), subtle motion only (150 ms hover/press, honour `prefers-reduced-motion`), an app icon and a manifest (name «بنك الإحصاء»).

### 7.2 Tokens (approximate — sample the real values from the mockup)
`--bg #F4F7F6` · `--surface #FFFFFF` · `--border #E3EAE8` · `--text #0F2A2E` · `--muted #5E7478` · `--primary #0B5560` (hover `#094650`) · `--mint #8FE8D4` · `--mint-soft #E2F6F1` · hero `linear-gradient(135deg,#0A4650,#0E6B6B)` · success `#1E9E6A` · danger `#D64545` · warning `#E0A100`. Radii: cards 16 px, hero 24 px, buttons 12 px, chips 999 px. Shadow: `0 1px 2px rgba(15,42,46,.06), 0 8px 24px rgba(15,42,46,.05)`. Provide a matching dark palette (bg `#0E1A1D`, surface `#142428`, …).

### 7.3 App shell
- **Desktop ≥ 1024 px (RTL):** a fixed **right sidebar**, 248 px, white, 1 px border on its inner edge. Top: the logo block (SVG mark = an open book with three rising bars in teal/green, «بنك الإحصاء» bold and «Biostat Bank» in teal under it); divider; the nav stacked vertically with the icon at the start (right) and the label right-aligned: **الرئيسية · مذاكرة · الشرح · كويز · المراجعة · المصطلحات · الآلة الحاسبة**; divider; **الإعدادات**. The active item is a filled deep-teal pill with white text and icon.
- **Top bar** (sticky, inside the main area): at the visual left the **ترجمة** dropdown (languages icon + label + chevron) opening a menu with the three states (الإنجليزية فقط / إنجليزي + عربي / العربية فقط); beside it a wide rounded search field with a magnifier on its right and the placeholder «ابحث في بنك الأسئلة» (`/` focuses it). Main content max-width ≈ 1180 px.
- **Tablet 768–1023 px:** icon-only sidebar (72 px) with tooltips.
- **Phone < 768 px:** no sidebar. Compact top bar (logo, translate menu, a search icon that expands) + a fixed **bottom tab bar** with 5 items: الرئيسية · مذاكرة · كويز · المراجعة · المزيد (a sheet with الشرح · المصطلحات · الآلة الحاسبة · الإعدادات, each with a one-line hint under its name so a new user knows what it is). Respect safe-area insets; content padding 16 px.

### 7.4 Home (match the mockup)
1. **Hero card** (radius 24, deep-teal gradient, very subtle wave pattern). On the right: the title «بنك أسئلة الإحصاء الحيوي» (white, 700, ≈ 40 px desktop / 28 px phone) with a short mint underline accent; below it a stats row — «٢٧ درسًا» (book icon) | divider | «٤٧٢ سؤالًا» (circle-help icon), computed from the data; then two buttons: **مذاكرة** (mint filled, book icon) and **ابدأ كويز** (white outline, play icon). On the visual left an **SVG illustration drawn in code**: ~13 translucent-mint histogram bars approximating a normal distribution, a white bell-curve stroke (3 px) on top, a dashed vertical line at the mean, y-axis ticks 0.0–0.4, x-axis labels μ−2σ, μ−σ, μ, μ+σ, μ+2σ and a small f(x) label. On phones the illustration goes below the buttons at reduced height.
2. **Continue card** «أكمل من حيث توقفت»: white card; a light-mint rounded square with a clock icon; the title; the subtitle «الدرس n - <titleAr> / <English title>»; a thin progress bar with «N مكتمل»; and a deep-teal **متابعة** button (play icon) at the visual left. Shown only when the student has progress.
3. **«الدروس»:** a section header (light-mint square icon + bold title), then the 7 groups from `groups[]` as rows. Each row (white card, radius 16, 1 px border): number/letter badge in a light-mint rounded square · Arabic title (bold) with the English title (muted) under it · divider · «٤ دروس» with a layers icon · divider · «١٦٠ سؤالًا» with a circle-help icon · progress bar with the percentage · **مذاكرة** (mint filled) and **كويز** (outline) buttons · a ⋮ menu (reset progress, select for quiz). Clicking the row expands an accordion with that group's lessons in bank order (same row style, smaller: pages, counts, [مذاكرة] [كويز]).
4. **Digits:** UI statistics and progress use **Arabic-Indic digits** as in the mockup (٢٧، ٤٧٢، ٪٥٠) through a `formatNumber()` helper with a Settings switch (أرقام عربية / أرقام إنجليزية). Question numbers (`#n`), printed pages (`ص p`), data values and formulas always stay Western.

### 7.5 Other screens (same visual language)
White cards on the off-white page, teal headings, mint chips. **Study:** lesson header card (pages, counts); a compact sticky toolbar — on phones collapse the filters into a ⚙ sheet so the first question is visible without scrolling; question cards with type / page / `#n` chips; MCQ options as large tappable rows; the answer panel in soft green with a check icon, wrong answers in soft red with a × icon; card actions (ترجمة، شرح، المفضلة، نسخ) as ONE icon row, not a wrapping stack of text buttons. **Quiz setup:** exactly as in §3 — one centered column, three blocks, a sticky start bar (on desktop too). **Quiz run:** a centered card (max-width 760), progress bar on top, big options, sticky bottom action bar on phones. **Notes (شرح):** a card per concept with title, body, check-style bullets, «نصيحة للحفظ» (mint callout), «فخ شائع» (amber callout), «مثال» (grey callout).

### 7.6 Bidi rule for Arabic text that contains English
Isolate each Latin run **together with its enclosing parentheses**: `(Qualitative = Categorical)` must be wrapped as ONE `<bdi dir="ltr">(Qualitative = Categorical)</bdi>`; trailing sentence punctuation (`.` `،` `:` `؛`) stays outside the isolate. (Today the opening parenthesis is left outside and the closing one inside, so the brackets render scrambled — e.g. `(Qualitative = Categorical))` in the شرح cards.) Implement it once in a shared helper used by Notes, Question, Review and Glossary, and unit-test it with real strings from `data/notes.json`.

---

## 8. Tech & structure

- **Vite + React 18 + TypeScript (strict)**, `react-router-dom` (HashRouter), a small store (Zustand or context + reducer), plain CSS with variables / CSS modules (no heavy UI kit), Vitest + Testing Library, ESLint + Prettier. Optional Playwright if browsers can be installed.
- Load data at build time with `import.meta.glob('../data/lessons/*.json', { eager: true })` + `lessons.json`, `glossary.json`, `notes.json` (all data is ~350–500 KB; bundle it). Define strict types in `src/types.ts` mirroring §2.
- Suggested layout: `src/{engine,store,data,components,pages,i18n,styles}`, `tests/`, `docs/`.
- Pure modules (unit-tested): `engine/select.ts`, `engine/grade.ts`, `engine/stats.ts` (calculator), `engine/normalize.ts` (EN/AR), `engine/notes.ts` (concept → items index, concepts for wrong answers), `store/progress.ts`.

## 9. Builds & deploy

- `npm run dev` · `npm test` · `npm run lint` · `npm run validate:data` (runs before every build).
- `npm run build` → `dist/` static site + PWA (service worker, offline), `base: './'`.
- `npm run build:single` → `dist-single/index.html` using `vite-plugin-singlefile` (everything inlined, no service worker, no external requests, hash routing) — it must work when double-clicked.
- README (Arabic first, English second): run, build, deploy to GitHub Pages and Netlify, and "send the single file by WhatsApp / USB".

## 10. Quality bar

Accessible (semantic HTML, labels, focus order, visible focus, ARIA only when needed, Lighthouse a11y ≥ 90), no console errors, initial JS ≤ ~300 KB gzip (data excluded), instant interactions on a mid-range phone. No `eval`, no inline event handlers.

---

## 11. Acceptance checks (run them and report the results)

1. `node scripts/validate-data.mjs` exits 0. The Home page shows the **same** lesson count and question total as the validator.
2. A test walks **every** lesson in Study and asserts the rendered order, `n` and `p` equal the JSON.
3. Quiz-selection tests: range 3→5 = exactly lessons 3, 4, 5 in bank order; reversed range 5→3 gives the same result; random-N keeps bank order when shuffle is off; shuffle changes order but not the set; type and source filters work.
4. Grading tests for all 7 types, including fill examples: typed `median.` ✓ "Median"; typed `SD` ✓ "Standard Deviation (SD)"; typed `interquartile range` ✓ "Interquartile Range / IQR"; one typo tolerated; multi-blank partial credit.
5. Calculator unit tests (sample statistics, n−1):
   - `[5,10,10,15,20]` → mean 12, median 10, mode 10, range 15, variance 32.5, SD 5.70
   - `[1,7,8,3,6]` → mean 5, median 6, no mode, range 7, variance 8.5, SD 2.915
   - `[0,6,4,8,0,6]` → mean 4, median 5, modes 0 and 6, range 8, variance 11.2, SD 3.347
   - `[7,6,4,3,8,12,3,5]` → mean 6, median 5.5, mode 3, range 9, variance 9.143, SD 3.024
   - `[2,4,4,4,5,5,7,9]` → mean 5, median 4.5, mode 4, range 7, variance 4.571, SD 2.138
6. Translation: every item type renders correctly in `en`, `both` and `ar`; correct `dir`/`lang`; no overflow at 360 px.
7. Progress and quiz-resume survive a reload; export → reset → import round-trips.
8. `npm run build` and `npm run build:single` succeed; `dist-single/index.html` has no external `src`/`href`/`url()` (add a test that greps for it) and you describe how you verified it opens from `file://`.
9. Every item that has `flag` / `note` shows its badge and note; every `review` item shows the chip.
10. A test walks **every** item: each id in `c` resolves to a concept and the **شرح** panel renders at least one card (title, body, points).
11. `/notes` lists all concept cards grouped by `notes.groups`, each with a related-question count equal to the reverse index computed from `c`; search finds a card by an English word and by an Arabic word.
12. After a quiz, **مفاهيم للمراجعة** contains exactly the de-duplicated concepts of the wrong answers, ordered by number of mistakes; **اختبرني على هذا المفهوم** preloads exactly the linked items.
13. Default theme is **light**: a test emulates `prefers-color-scheme: dark` on a fresh profile and asserts the page background is still light (luminance > 0.8); the dark theme works when chosen in Settings.
14. Design QA: Playwright screenshots at 1440×900 and 390×844 of Home, a Study lesson, Quiz setup, Quiz run and Notes are saved in `docs/screenshots/`; assertions: right sidebar visible ≥ 1024 px, bottom tab bar < 768 px, no horizontal scroll, hero illustration present on desktop. Then compare Home with the mockup and list every remaining difference in `docs/DECISIONS.md`.
15. Bidi: a unit test runs the shared helper over every `body` / `points` string of `data/notes.json` and asserts that each parenthesised group containing Latin text lands whole inside one `<bdi>` (no unbalanced parenthesis inside an isolate).
16. Simplicity: on first load `/quiz` shows only the three blocks + the start bar, with «خيارات متقدمة» collapsed. A test asserts that tapping **ابدأ الكويز** with the defaults starts a quiz of all questions in bank order (1 tap), and that "من درس ٣ إلى درس ٥" works in at most 4 taps and yields exactly lessons 3, 4 and 5. Another test asserts that a Study lesson header and a quiz-run screen each show at most one primary button.

## 12. Deliverables

Source, tests, README, `docs/DECISIONS.md`, `docs/REVIEW_NOTES.md` (data doubts you noticed but did not change), the built `dist/` and `dist-single/index.html`, and the final report.

## 13. Order of work (commit after each phase if git is available)

0 inspect data + validator → 1 scaffold, types, data layer, engine modules + tests → 2 Home + lesson list + Study → 3 quiz setup/runner/result → 4 translation + RTL pass → 5 review, progress, search, glossary, calculator, settings, print → 6 PWA + single-file builds → 7 a11y/perf/QA pass over §11 → 8 final report.
