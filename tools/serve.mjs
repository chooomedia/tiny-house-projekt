// Lokaler Entwicklungsserver ohne Abhängigkeiten (Node >= 22).
// Liefert src/ unter http://localhost:8765/ aus, dazu /node_modules/ aus dem Repo-Root.
// Mit --offline (oder OFFLINE=1) werden die jsDelivr-URLs der Importmaps in HTML-Antworten
// auf die lokal installierten Pakete umgeschrieben (npm ci vorher). Dateien bleiben unverändert.
//
//   npm run serve            # wie python3 -m http.server, Pakete vom CDN
//   npm run serve:offline    # Pakete aus node_modules (three, postprocessing)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SRC = join(ROOT, 'src');
const MODULES = join(ROOT, 'node_modules');
const PORT = Number(process.env.PORT || 8765);
const OFFLINE = process.argv.includes('--offline') || process.env.OFFLINE === '1';
const CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/(three|postprocessing)@[^/]+\//g;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.hdr': 'application/octet-stream',
  '.wasm': 'application/wasm', '.md': 'text/markdown; charset=utf-8',
};

// Pfad innerhalb von base auflösen; alles ausserhalb (../) wird abgelehnt
function within(base, urlPath) {
  const p = normalize(join(base, decodeURIComponent(urlPath)));
  return p === base || p.startsWith(base + sep) ? p : null;
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let file = url.pathname.startsWith('/node_modules/')
      ? within(MODULES, url.pathname.slice('/node_modules/'.length))
      : within(SRC, url.pathname);
    if (!file) { res.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
    let body = await readFile(file);
    if (OFFLINE && type.startsWith('text/html')) {
      body = Buffer.from(body.toString('utf8').replace(CDN, '/node_modules/$1/'));
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nicht gefunden');
  }
}).listen(PORT, () => {
  console.log(`http://localhost:${PORT}/index.html  (artifact.html, kosten.html)${OFFLINE ? '  offline: node_modules' : ''}`);
});
