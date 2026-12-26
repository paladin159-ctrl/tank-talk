// Chạy thử trên máy tính: node tools/serve.mjs -> http://localhost:8130   (/test = trang kiểm tra nhận giọng)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const dirs = process.argv.includes('--dist') ? [path.join(root, 'dist-web')] : [path.join(root, 'www'), path.join(root, 'web'), path.join(root, 'vendor/web'), here];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.txt': 'text/plain', '.gz': 'application/gzip', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; if (p === '/test') p = '/bench.html';
  const f = dirs.map((d) => [d, path.join(d, p)]).find(([d, x]) => x.startsWith(d) && fs.existsSync(x) && fs.statSync(x).isFile());
  if (!f) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': (TYPE[path.extname(f[1])] || 'application/octet-stream') + (/\.(html|js|css|txt)$/.test(f[1]) ? '; charset=utf-8' : ''), 'Content-Length': fs.statSync(f[1]).size, 'Cache-Control': f[1].endsWith('.gz') ? 'max-age=600' : 'no-cache' });
  fs.createReadStream(f[1]).pipe(r);
}).listen(+process.argv.find((a) => /^\d{4}$/.test(a)) || 8130, '127.0.0.1');
