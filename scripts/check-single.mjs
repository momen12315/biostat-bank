import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const directory = new URL('../dist-single/', import.meta.url);
assert.deepEqual(readdirSync(directory), ['index.html']);
const html = readFileSync(new URL('index.html', directory), 'utf8');
const scriptless = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2');
const urls = [
  ...markup.matchAll(/\b(?:src|href)\s*=\s*(['"])(.*?)\1/gi),
  ...scriptless.matchAll(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi),
];
assert.deepEqual(
  urls.map((match) => match[2]).filter((url) => !/^(?:#|data:)/i.test(url)),
  [],
);
assert.doesNotMatch(html, /serviceWorker\.register/);
console.log('Single HTML contains no external resource references or worker registration.');
