import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const prefix = '/biostat-bank/';
const root = new URL('../dist/', import.meta.url);
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
createServer(async (request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === prefix || /^\/biostat-bank\/(?:assets\/)?[\w.-]+$/.test(path)) {
    const file = path.slice(prefix.length) || 'index.html';
    try {
      const body = await readFile(new URL(file, root));
      response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' });
      response.end(body);
      return;
    } catch (error) {
      if (error.code !== 'ENOENT') console.error(error);
    }
  }
  response.writeHead(404).end();
}).listen(4187, '127.0.0.1');
