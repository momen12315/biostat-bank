# بنك الإحصاء

مذاكرة 27 درسًا وحل 472 سؤالًا بالإنجليزية والعربية، مع 41 بطاقة شرح مرتبطة بالأسئلة و97 مصطلحًا وآلة حاسبة إحصائية.

## التشغيل والتحقق

استخدم Node.js 20 أو أحدث.

```sh
npm ci
npm run dev
npm run validate:data
npm run lint
npm test
npm run build
npm run build:single
npx playwright test
```

اختبارات المتصفح تستخدم Microsoft Edge المثبت محليًا. مع Chromium من Playwright، شغّل `npx playwright install chromium` واضبط متغير البيئة `BIOSTAT_BROWSER=chromium`. يمكن اختبار نسخة الويب يدويًا عبر `npm run preview`.

## الفتح دون إنترنت والنشر

- افتح `dist-single/index.html` بالنقر المزدوج. أرسل هذا الملف عبر واتساب كمستند أو انسخه على USB. بعد تنزيله، افتحه في المتصفح. انقل التقدم من صفحة الإعدادات عند تغيير الجهاز أو مسار الملف.
- **GitHub Pages** — شغّل `npm run build` وانشر محتويات `dist` في جذر فرع `gh-pages`، ثم اختر ذلك الفرع ومجلد الجذر في إعدادات Pages. إذا كان المستودع موجودًا على GitHub وملفات المصدر ملتزمًا بها، يمكن تشغيل `npx gh-pages -d dist` من مجلد المشروع لنشرها إلى الفرع.
- **Netlify** — اربط المستودع. يحدد `netlify.toml` أمر البناء `npm run build` ومجلد النشر `dist`. للنشر اليدوي من CLI، نفّذ `npm run build` ثم `npx netlify-cli deploy --prod --dir dist` بعد تسجيل الدخول وربط الموقع.
- بعد تحميل نسخة الويب لأول مرة، ثبّت التطبيق من قائمة المتصفح إذا ظهر الخيار. تُحفظ الأصول تلقائيًا للعمل دون اتصال.

## English

Biostat Bank is an Arabic-first, bilingual study and quiz app. The commands above install dependencies, start Vite, validate data, lint and type-check, run the tests, and build both distributions. The browser suite uses the installed Microsoft Edge by default.

- **Single file** — Double-click `dist-single/index.html` in a browser. Send it as a WhatsApp document or copy it via USB. Export and import progress when moving to another device or file path.
- **GitHub Pages** — Run `npm run build`, deploy the contents of `dist` to the root of the `gh-pages` branch, and select that branch and the root folder in Pages settings. Once the repository is configured, `npx gh-pages -d dist` publishes the build.
- **Netlify** — Connect the repository. The checked-in configuration runs `npm run build` and publishes `dist`. For a linked Netlify site, run `npm run build` followed by `npx netlify-cli deploy --prod --dir dist`.
- The hosted app is available offline after its service worker finishes caching on the first successful visit.
