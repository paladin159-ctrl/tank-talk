// Hình minh hoạ cho từ: art/raw/words1..3.png (mỗi tấm 5 cột x 4 hàng, nền trắng) -> www/img/words/<từ>.webp
//   node tools/make-words.mjs      Số đếm và màu đỏ vẽ ngay tại đây. Dùng sharp của dự án EnglishTown
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'www/img/words'), S = 320;
const sharp = createRequire(path.resolve(root, '../EnglishTown/tools/tts/package.json'))('sharp');
fs.mkdirSync(out, { recursive: true });
const SHEETS = [
  'apple bag ball banana bell bike book bus cake can car cat chicken chips clock cup desk dog door duck',
  'face father fish fish_and_chips foot football garden gate girl goat hair hand hat head horse lake leaf lemon lock milk',
  'monkey mango mop mother mouse noodles nut pen pencil pot run sun teddy_bear tiger top truck turtle wash water window',
].map((s) => s.split(' '));
const COLS = 5, ROWS = 4, made = [];
// Đường cắt: hàng/cột trắng nhất ở quanh vị trí chia đều
function cuts(ink, n, len) { const c = [0]; for (let k = 1; k < n; k++) { const mid = len * k / n, r = len / n * 0.3; let best = mid, low = Infinity; for (let i = Math.round(mid - r); i < mid + r; i++) { const v = ink[i] * 1000 + Math.abs(i - mid) / r; if (v < low) { low = v; best = i; } } c.push(Math.round(best)); } return [...c, len]; }
for (const [n, words] of SHEETS.entries()) {
  const file = path.join(root, `art/raw/words${n + 1}.png`); if (!fs.existsSync(file)) { console.log('chưa có', path.basename(file)); continue; }
  const { data: d, info: { width: W, height: H } } = await sharp(file).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const dark = (x, y) => { const i = (y * W + x) * 3; return Math.min(d[i], d[i + 1], d[i + 2]) < 236; };
  const row = new Float64Array(H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dark(x, y)) row[y]++;
  const ys = cuts(row, ROWS, H);
  for (let r = 0; r < ROWS; r++) {
    const col = new Float64Array(W); for (let y = ys[r]; y < ys[r + 1]; y++) for (let x = 0; x < W; x++) if (dark(x, y)) col[x]++;
    const xs = cuts(col, COLS, W);
    for (let c = 0; c < COLS; c++) {
      const b = [W, H, 0, 0]; for (let y = ys[r]; y < ys[r + 1]; y++) for (let x = xs[c]; x < xs[c + 1]; x++) if (dark(x, y)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x + 1); b[3] = Math.max(b[3], y + 1); }
      const id = words[r * COLS + c], edge = [b[0] === xs[c], b[2] === xs[c + 1], b[1] === ys[r], b[3] === ys[r + 1]].some(Boolean); if (edge) console.log('chạm mép:', id);
      await sharp(file).flatten({ background: '#fff' }).extract({ left: b[0], top: b[1], width: b[2] - b[0], height: b[3] - b[1] }).resize(S, S, { fit: 'contain', background: '#fff' }).webp({ quality: 86 }).toFile(path.join(out, id + '.webp')); made.push(id);
    }
  }
}
// Số đếm: chữ số to và đúng chừng đó ngôi sao
const HUE = ['#e8493f', '#f0803c', '#e0a100', '#35a565', '#1fa3a3', '#3d8fe0', '#4c6fe0', '#9a5fd6', '#e0589c', '#d2514f'];
const star = (x, y, r) => `<path transform="translate(${x} ${y}) scale(${r / 10})" d="M0-10l2.900 6.200 6.800.8-5 4.700 1.300 6.700L0 5.100l-6 3.300 1.300-6.700-5-4.700 6.800-.8z" fill="#ffc62e" stroke="#c47a00" stroke-width="1.200" stroke-linejoin="round"/>`;
for (const [i, id] of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].entries()) {
  const n = i + 1, top = n > 5 ? Math.ceil(n / 2) : n, rows = [top, n - top].filter(Boolean);
  const stars = rows.map((k, r) => Array.from({ length: k }, (_, j) => star(160 + (j - (k - 1) / 2) * 60, (rows.length > 1 ? 228 : 252) + r * 58, 25)).join('')).join('');
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="320" height="320" fill="#fff"/><text x="160" y="${rows.length > 1 ? 178 : 196}" font-family="Segoe UI Black, Arial Black" font-weight="900" font-size="${rows.length > 1 ? 210 : 230}" text-anchor="middle" fill="${HUE[i]}">${n}</text>${stars}</svg>`)).webp({ quality: 90 }).toFile(path.join(out, id + '.webp')); made.push(id);
}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="320" height="320" fill="#fff"/><g fill="#e3202b"><path d="M160 40c30-14 48 12 74 14 30 2 58 20 46 52-8 22 22 34 20 62-2 32-40 26-52 48-12 24-8 58-40 60-26 2-32-26-56-24-26 2-46 26-74 10-28-18-6-48-20-72C46 168 16 160 22 128c6-30 42-20 58-42 14-20 50-32 80-46z"/><circle cx="286" cy="262" r="18"/><circle cx="30" cy="238" r="12"/><circle cx="262" cy="26" r="11"/></g><path d="M96 112c18-24 44-32 70-34" fill="none" stroke="#ff8a8f" stroke-width="16" stroke-linecap="round"/></svg>`)).webp({ quality: 90 }).toFile(path.join(out, 'red.webp')); made.push('red');
// Tấm kiểm tra
await sharp({ create: { width: 1320, height: 132 * Math.ceil(made.length / 10), channels: 3, background: '#2c3b22' } }).composite(await Promise.all(made.map(async (id, i) => ({ input: await sharp(path.join(out, id + '.webp')).resize(124).toBuffer(), left: (i % 10) * 132 + 4, top: Math.floor(i / 10) * 132 + 4 })))).png().toFile(path.join(root, 'art/words-check.png'));
console.log(made.length, 'hình');
