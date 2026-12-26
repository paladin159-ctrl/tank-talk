// Chuẩn bị các phần lấy từ ngoài: font, vosk.js, model nghe giọng, danh sách từ máy biết.  Chạy: node tools/prepare.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const model = path.join(root, 'vendor/model-dl/vosk-model-small-en-us-0.15');
const font = path.join(root, 'www/font'), src = path.resolve(root, '../my-office-main/src/styles/fonts');
fs.mkdirSync(font, { recursive: true });
for (const w of [600, 800]) for (const s of ['latin', 'vietnamese']) if (!fs.existsSync(path.join(font, `${w}-${s}.woff2`))) fs.copyFileSync(path.join(src, `BeVietnamPro-${w}-${s}.woff2`), path.join(font, `${w}-${s}.woff2`));

// Bảng từ nằm trong Gr.fst: [độ dài int32][chữ][mã int64]
const b = fs.readFileSync(path.join(model, 'graph/Gr.fst')), words = new Set();
for (let i = 0; i < b.length - 16;) {
  const n = b.readInt32LE(i);
  if (n > 0 && n < 40 && i + 12 + n < b.length && /^[a-z']+$/.test(b.toString('latin1', i + 4, i + 4 + n)) && b.readUInt32LE(i + 4 + n) < 400000 && b.readUInt32LE(i + 8 + n) === 0) { words.add(b.toString('latin1', i + 4, i + 4 + n)); i += 12 + n; } else i++;
}
fs.writeFileSync(path.join(root, 'www/vocab.txt'), [...words].sort().join('\n'));
console.log('từ vựng máy biết:', words.size);

// Bản web: vosk.js + model dạng tar.gz
const web = path.join(root, 'vendor/web'); fs.mkdirSync(path.join(web, 'model'), { recursive: true });
fs.copyFileSync(path.join(here, 'node_modules/vosk-browser/dist/vosk.js'), path.join(web, 'vosk.js'));
execFileSync('C:/Windows/System32/tar.exe', ['-czf', path.join(web, 'model/model.tar.gz'), '-C', path.dirname(model), path.basename(model)]);
console.log('model.tar.gz', fs.statSync(path.join(web, 'model/model.tar.gz')).size);
