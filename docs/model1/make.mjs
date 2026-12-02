import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
const b = await chromium.launch();
const p = await b.newPage();
await p.goto(pathToFileURL('docs/model1/model1.html').href);
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: 'docs/model1/Model1-solution.pdf', format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '16mm', left: '14mm', right: '14mm' } });
await b.close();
