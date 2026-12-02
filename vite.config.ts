import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    publicDir: single ? false : 'public',
    build: { outDir: single ? 'dist-single' : 'dist' },
    plugins: single
      ? [
          viteSingleFile(),
          {
            name: 'inline-app-icon',
            transformIndexHtml: () => [
              {
                tag: 'link',
                attrs: {
                  rel: 'icon',
                  href:
                    'data:image/svg+xml;base64,' +
                    readFileSync(new URL('./public/icon.svg', import.meta.url)).toString('base64'),
                },
              },
            ],
          },
        ]
      : [
          {
            name: 'offline-bank',
            apply: 'build',
            transformIndexHtml: () => [
              { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' } },
              { tag: 'link', attrs: { rel: 'icon', href: './icon.svg' } },
            ],
            generateBundle(_, bundle) {
              const publicFiles = ['manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
              const assets = [
                './',
                './index.html',
                ...publicFiles.map((name) => './' + name),
                ...Object.keys(bundle).map((name) => './' + name),
              ];
              const hash = createHash('sha256')
                .update(assets.join('\n'))
                .update(readFileSync(new URL('./index.html', import.meta.url)));
              for (const name of publicFiles)
                hash.update(readFileSync(new URL('./public/' + name, import.meta.url)));
              const key = hash.digest('hex').slice(0, 16);
              this.emitFile({
                type: 'asset',
                fileName: 'sw.js',
                source: `const prefix = 'biostat-' + self.registration.scope + ':';
          const key = prefix + ${JSON.stringify(key)};
          self.addEventListener('install', event => event.waitUntil(caches.open(key).then(cache => cache.addAll(${JSON.stringify(assets)})).then(() => self.skipWaiting())));
          self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(prefix) && k !== key).map(k => caches.delete(k)))).then(() => self.clients.claim())));
          self.addEventListener('fetch', event => {
            if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
            event.respondWith(event.request.mode === 'navigate' ? fetch(event.request).catch(() => caches.open(key).then(cache => cache.match('./index.html'))) : caches.open(key).then(cache => cache.match(event.request).then(hit => hit || fetch(event.request))));
          });`,
              });
            },
          },
        ],
    test: { include: ['tests/**/*.test.{ts,tsx}'], environment: 'jsdom' },
  };
});
