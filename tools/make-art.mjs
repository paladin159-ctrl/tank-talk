// art/raw/*.png -> www/img/*.webp + www/art.js (kích thước, tâm xoay).  Chạy: node tools/make-art.mjs   (dùng sharp của dự án EnglishTown)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sharp = createRequire(path.resolve(root, '../EnglishTown/tools/tts/package.json'))('sharp');
const raw = (f) => path.join(root, 'art/raw', f), out = path.join(root, 'www/img');
fs.mkdirSync(out, { recursive: true });

// Nền đất (Gemini): mỗi vùng hai kiểu a, b. Thứ tự trong maps2.png: vùng 5 và 6 đổi chỗ
for (const [file, k, order] of [['maps1.png', 'a', [1, 2, 3, 4, 5, 6]], ['maps2.png', 'b', [1, 2, 3, 4, 6, 5]]])
  await Promise.all(order.map((w, n) => sharp(raw(file)).extract({ left: 0, top: 756 * n, width: 1344, height: 756 }).webp({ quality: 84 }).toFile(path.join(out, `ground${w}${k}.webp`))));

const W = 1536, H = 1024;
const sheet = async (n) => (await sharp(raw('sheets.png')).extract({ left: 0, top: H * n, width: W, height: H }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;
// Khung bao của phần nhìn thấy trong một ô, sau khi bỏ các mảnh vụn nhỏ
function clean(d, x0, y0, x1, y1) {
  const id = new Map(); let best = [];
  const list = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const s = y * W + x; if (id.has(s) || d[s * 4 + 3] < 40) continue; const q = [s]; id.set(s, 1);
    for (let k = 0; k < q.length; k++) { const p = q[k], px = p % W, py = (p - px) / W; for (const [nx, ny] of [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]]) { const n = ny * W + nx; if (nx >= x0 && nx < x1 && ny >= y0 && ny < y1 && !id.has(n) && d[n * 4 + 3] >= 40) { id.set(n, 1); q.push(n); } } }
    list.push(q); if (q.length > best.length) best = q;
  }
  const b = [W, H, 0, 0];
  for (const q of list) if (q.length < best.length * 0.004) for (const p of q) d[p * 4 + 3] = 0; else for (const p of q) { const x = p % W, y = (p - x) / W; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x + 1); b[3] = Math.max(b[3], y + 1); }
  return b;
}
// Hai xe xanh hơi tối so với cỏ: làm sáng và tươi hơn
const GLOW = { hull1: [1.3, 1.25], gun1: [1.4, 1.3], hull2: [1.25, 1.35], gun2: [1.35, 1.4], hull4: [1.15, 1], gun4: [1.2, 1] };
const cut = (d, b, scale, name) => sharp(d, { raw: { width: W, height: H, channels: 4 } }).extract({ left: b[0], top: b[1], width: b[2] - b[0], height: b[3] - b[1] }).resize({ width: Math.round((b[2] - b[0]) * scale) }).modulate({ brightness: (GLOW[name] || [1])[0], saturation: (GLOW[name] || [1, 1])[1] }).webp({ quality: 90 }).toFile(path.join(out, name + '.webp'));

// ---------- Xe: nền đen, viền xe cũng tối -> chỉ xoá phần đen thông ra mép ô ----------
// [tâm vòng tháp trên thân, tâm xoay tháp pháo] theo toạ độ của tấm hình; hàng = khoảng y
const ROWS = [
  [[[418, 136], [1020, 136]], [[416, 388], [1016, 390]], [[410, 640], [1010, 640]], [[418, 894], [1010, 894]]],
  [[[398, 106], [1018, 104]], [[410, 330], [1034, 330]], [[424, 560], [1018, 560]], [[436, 840], [974, 850]]],
];
const YS = [[0, 262, 516, 770, 1024], [0, 208, 446, 678, 1024]];
const SCALE = 0.6, art = { hull: {}, gun: {} };
for (let s = 0; s < 2; s++) {
  const d = await sheet(s), dark = (p) => d[p * 4 + 3] < 20 || Math.max(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) < 16;
  const seen = new Uint8Array(W * H), q = [];
  for (let x = 0; x < W; x++) q.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
  for (let k = 0; k < q.length; k++) { const p = q[k]; if (seen[p] || !dark(p)) continue; seen[p] = 1; d[p * 4 + 3] = 0; const x = p % W; if (x) q.push(p - 1); if (x < W - 1) q.push(p + 1); if (p >= W) q.push(p - W); if (p < W * (H - 1)) q.push(p + W); }
  for (let r = 0; r < 4; r++) {
    const id = s * 4 + r + 1;
    for (const [kind, x0, x1, c] of [['hull', 0, 800, ROWS[s][r][0]], ['gun', 800, W, ROWS[s][r][1]]]) {
      const b = clean(d, x0, YS[s][r], x1, YS[s][r + 1]); await cut(d, b, SCALE, kind + id);
      art[kind][id] = { w: b[2] - b[0], h: b[3] - b[1], cx: c[0] - b[0], cy: c[1] - b[1] };
    }
  }
}
// ---------- Vật trên bản đồ: nền hồng ----------
const NAMES = ['tree1', 'tree2', 'tree3', 'tree4', 'tree5', 'tree6', 'rock1', 'rock2', 'rock3', 'rock4', 'rock5', 'rock6', 'crate', 'barrel', 'sandbag', 'brick', 'log', 'bush', 'house', 'bunker', 'coin', 'gem', 'repair', 'wreck'];
{
  const d = await sheet(2);
  for (let p = 0; p < W * H; p++) { const i = p * 4, m = Math.min(d[i], d[i + 2]) - d[i + 1]; if (m > 45) { const a = 1 - Math.min(1, (m - 45) / 120); d[i + 3] = Math.round(255 * a); const cap = d[i + 1] + 30; d[i] = Math.min(d[i], cap); d[i + 2] = Math.min(d[i + 2], cap); } }
  art.thing = {};
  for (const [n, name] of NAMES.entries()) { const c = n % 6, r = Math.floor(n / 6), b = clean(d, c * 256, r * 256, c * 256 + 256, r * 256 + 256); await cut(d, b, 0.9, name); art.thing[name] = { w: b[2] - b[0], h: b[3] - b[1] }; }
}
fs.writeFileSync(path.join(root, 'www/art.js'), `'use strict';\n/* Do tools/make-art.mjs tạo: kích thước hình gốc và tâm xoay */\nconst ART = ${JSON.stringify(art)};\n`);
console.log(JSON.stringify(art));

// Tấm kiểm tra: ghép xe đủ thân + tháp trên nền xanh, tháp xoay 40 độ
const parts = [];
for (let i = 1; i <= 8; i++) {
  const h = art.hull[i], g = art.gun[i], left = ((i - 1) % 4) * 400 + 40, top = Math.floor((i - 1) / 4) * 300 + 90, k = 0.5;
  const R = 340, pad = await sharp({ create: { width: R * 2, height: R * 2, channels: 4, background: '#0000' } }).composite([{ input: await sharp(path.join(out, `gun${i}.webp`)).resize(Math.round(g.w * k)).png().toBuffer(), left: Math.round(R - g.cx * k), top: Math.round(R - g.cy * k) }]).png().toBuffer();
  const rot = await sharp(pad).rotate(-40, { background: '#0000' }).png().toBuffer(), m = await sharp(rot).metadata();
  const crop = 170, gun = await sharp(rot).extract({ left: Math.round(m.width / 2 - crop), top: Math.round(m.height / 2 - crop), width: crop * 2, height: crop * 2 }).png().toBuffer();
  parts.push({ input: await sharp(path.join(out, `hull${i}.webp`)).resize(Math.round(h.w * k)).png().toBuffer(), left, top }, { input: gun, left: Math.max(0, Math.round(left + h.cx * k - crop)), top: Math.max(0, Math.round(top + h.cy * k - crop)) });
}
for (const [i, n] of NAMES.entries()) parts.push({ input: await sharp(path.join(out, n + '.webp')).resize(120, 120, { fit: 'inside' }).png().toBuffer(), left: (i % 12) * 133 + 5, top: 640 + Math.floor(i / 12) * 130 });
await sharp({ create: { width: 1600, height: 900, channels: 3, background: '#7fae6a' } }).composite(parts).png().toFile(path.join(root, 'art/check.png'));
