// Local preview that resolves paths the way GitHub Pages does.
//   node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { root } from './build.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const port = Number(process.argv[2] ?? 4173);
const stat = (file) => statSync(file, { throwIfNoEntry: false });

createServer((req, res) => {
  const { pathname, search } = new URL(req.url, 'http://localhost');
  let file = normalize(join(root, decodeURIComponent(pathname)));
  if (file !== normalize(root) && !file.startsWith(normalize(root + sep))) return res.writeHead(403).end();
  if (stat(file)?.isDirectory()) {
    if (!pathname.endsWith('/')) return res.writeHead(301, { location: `${pathname}/${search}` }).end();
    file = join(file, 'index.html');
  }
  if (!stat(file)?.isFile() && stat(`${file}.html`)?.isFile()) file += '.html';
  const found = stat(file)?.isFile();
  if (!found) file = join(root, '404.html');
  res.writeHead(found ? 200 : 404, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
