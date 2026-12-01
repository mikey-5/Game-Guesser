// A tiny web server for trying the game on your own computer.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT) || 4173;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  try {
    const path = resolve(join(root, decodeURIComponent(pathname)));
    const isHidden = path.slice(root.length).split(sep).some((part) => part.startsWith('.'));
    if ((path !== root && !path.startsWith(root + sep)) || isHidden) throw new Error('blocked');
    const file = path === root ? join(root, 'index.html') : path;
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' });
    response.end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Game Guesser running at http://localhost:${port}`);
});
