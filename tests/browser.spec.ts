import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir, readFile } from 'node:fs/promises';

const file = pathToFileURL(resolve('dist-single/index.html')).href;
const hosted = 'http://127.0.0.1:4187/biostat-bank/';
test.use({ viewport: { width: 360, height: 800 }, acceptDownloads: true });
test('single file works offline, fits 360px, and restores a quiz and progress', async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) external.push(request.url());
  });
  await context.setOffline(true);
  await page.goto(file);
  await expect(page.locator('[data-total=items]')).toHaveText('٤٧٢');
  const fit = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const audit = async () =>
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations,
    ).toEqual([]);
  await fit();
  await audit();
  await page.goto(file + '#/notes');
  await expect(page.locator('[data-concept]')).toHaveCount(41);
  await fit();
  await audit();
  for (const id of [
    'fill-blanks',
    'match-tests-variables',
    'mcq-1-hospital',
    'worked-example',
    'tf-01-19',
    'complete',
    'exam-2026',
  ]) {
    await page.goto(file + '#/study/' + id);
    const card = page.locator('[data-uid]').first();
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: 'اظهر الإجابة' }).click();
    for (const language of ['EN', 'EN+ع', 'ع']) {
      await expect(page.locator('.translation-control > button bdi')).toHaveText(language);
      await fit();
      await page.locator('.translation-control > button').click();
    }
  }
  await page.goto(file + '#/study/mcq-1-hospital');
  await page.locator('[data-uid]').first().getByRole('button', { name: '☆ المفضلة' }).click();
  await page.locator('[data-uid]').first().getByRole('button', { name: 'ترجمة' }).click();
  await page.reload();
  await expect(
    page.locator('[data-uid]').first().getByRole('button', { name: 'ترجمة' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.goto(file + '#/quiz?lesson=mcq-1-hospital');
  await fit();
  await page.getByRole('button', { name: 'ابدأ الكويز' }).click();
  await page.getByRole('group', { name: 'الاختيارات' }).getByRole('button').first().click();
  await page.reload();
  await expect(
    page.getByRole('group', { name: 'الاختيارات' }).getByRole('button').first(),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'تحقق' }).click();
  await expect(page.locator('.feedback')).toBeVisible();
  await audit();
  await page.goto(file + '#/settings');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'تصدير التقدم' }).click();
  const downloaded = await downloadEvent;
  const exported = await readFile((await downloaded.path())!);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'حذف التقدم' }).click();
  await expect(page.getByRole('status')).toHaveText('تم حذف التقدم.');
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'biostat-progress.json', mimeType: 'application/json', buffer: exported });
  await expect(page.getByRole('status')).toHaveText('تم استيراد التقدم.');
  await page.reload();
  await page.goto(file + '#/quiz/run');
  await expect(page.locator('.feedback')).toBeVisible();
  await page.goto(file + '#/review');
  await page.getByRole('button', { name: 'المفضلة' }).click();
  await expect(page.locator('[data-number]').first()).toBeVisible();
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('PWA loads on a nested path and reloads offline', async ({ page, context }) => {
  await page.goto(hosted);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('[data-total=items]')).toHaveText('٤٧٢');
  await page.goto(hosted + '#/calculator?data=5,10,10,15,20');
  await expect(page.getByRole('table')).toBeVisible();
});
test('13 · fresh profiles stay light on a dark OS and the theme switch persists', async ({page}) => {
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto(file);
  async function luminance() {
    const rgb = await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor);
    const [r,g,b] = rgb.match(/\d+/g)!.map(s => Number(s)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  expect(await luminance()).toBeGreaterThan(.8);
  await page.goto(file+'#/settings');
  await page.getByLabel('المظهر', {exact:true}).selectOption('dark');
  await page.reload();
  expect(await luminance()).toBeLessThan(.1);
  await page.getByLabel('المظهر', {exact:true}).selectOption('light');
  expect(await luminance()).toBeGreaterThan(.8);
});
for (const [device,width,height] of [['desktop',1440,900],['phone',390,844]] as const) {
  test('14 · responsive routes and calculator · '+device, async ({page}) => {
    await page.setViewportSize({width,height});
    await mkdir('docs/screenshots',{recursive:true});
    await page.goto(file+'#/study/mcq-1-hospital');
    await expect(page.locator('[data-uid]').first()).toBeVisible();
    for (const [name,route] of [['home','/'],['study','/study/mcq-1-hospital'],['quiz-setup','/quiz'],['quiz-run','/quiz/run'],['notes','/notes'],['calculator','/calculator']]) {
      if (name==='quiz-run') await page.getByRole('button',{name:'ابدأ الكويز'}).click();
      else await page.goto(file+'#'+route);
      await expect(page.locator('h1').first()).toBeVisible();
      await page.evaluate(async () => {await document.fonts.ready; window.scrollTo(0,0);});
      const rail = page.locator('.site-sidebar');
      const tabs = page.locator('.mobile-tabs');
      if (device==='desktop') {
        await expect(rail).toBeVisible();
        expect((await rail.boundingBox())!.x).toBeGreaterThan(width/2);
        await expect(tabs).toBeHidden();
      } else {
        await expect(tabs).toBeVisible();
        await expect(rail).toBeHidden();
      }
      if (name==='home') {
        await expect(page.locator('.hero svg').last()).toBeVisible();
        await expect(page.locator('.group-card')).toHaveCount(7);
        await expect(page.locator('.resume-card')).toBeVisible();
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({path:'docs/screenshots/'+device+'-'+name+'.png', animations:'disabled'});
    }
    await expect(page.locator('textarea')).toHaveValue('');
    await page.getByRole('button',{name:'جرّب مثالًا'}).click();
    await expect(page.locator('.formula')).toContainText('130 / 4 = 32.5');
    await expect(page.getByRole('table')).toHaveAttribute('dir','ltr');
    await page.getByRole('button',{name:'مسح'}).click();
    await expect(page.locator('.stats')).toHaveCount(0);
  });
}
test('16 · start all in one action or select lessons 3 through 5 in four', async ({page}) => {
  const index = JSON.parse(await readFile('data/lessons.json','utf8')) as {lessons:{id:string,file:string}[]};
  const bank = await Promise.all(index.lessons.map(async l => {
    const raw = JSON.parse(await readFile(resolve('data', l.file),'utf8')) as {items:{n:string}[]};
    return raw.items.map(q=>l.id+':'+q.n);
  }));
  await page.goto(file+'#/quiz');
  const setup = page.locator('.setup-simple');
  await expect(setup.locator(':scope > section, :scope > details')).toHaveCount(3);
  await expect(setup.locator('.advanced')).not.toHaveAttribute('open','');
  await expect(setup.locator('.action-bar')).toHaveCSS('position','sticky');
  const start = page.getByRole('button',{name:'ابدأ الكويز'});
  const sessionIds = () => page.evaluate(() => JSON.parse(localStorage.getItem('biostat-bank:v1')!).session.ids);
  await start.click();
  expect(await sessionIds()).toEqual(bank.flat());
  await expect(page.locator('.runner .primary:visible')).toHaveCount(1);
  await page.goto(file+'#/study/'+index.lessons[2].id);
  await expect(page.locator('.study-controls .primary:visible')).toHaveCount(1);
  await expect(page.getByRole('switch',{name:'عرض الإجابات'})).toBeVisible();
  await page.evaluate(()=>localStorage.clear());
  await page.goto(file+'#/quiz');
  await page.reload();
  await page.getByRole('button',{name:'من درس إلى درس'}).click();
  await page.getByLabel('من درس',{exact:true}).selectOption(index.lessons[2].id);
  await page.getByLabel('إلى درس',{exact:true}).selectOption(index.lessons[4].id);
  page.once('dialog',dialog=>dialog.accept());
  await start.click();
  expect(await sessionIds()).toEqual(bank.slice(2,5).flat());
});
