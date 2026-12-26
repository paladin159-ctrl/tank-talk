// Biểu tượng: xe tăng nhìn từ trên xuống trên nền cỏ -> res/drawable-nodpi/ic_fg.png và web/icon-*.png
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sharp = createRequire(path.resolve(root, '../EnglishTown/tools/tts/package.json'))('sharp');
const img = (n) => path.join(root, 'www/img', n + '.webp'), res = path.join(root, 'app/src/main/res/drawable-nodpi');
const ART = new Function(fs.readFileSync(path.join(root, 'www/art.js'), 'utf8') + ';return ART')();
fs.mkdirSync(res, { recursive: true }); fs.mkdirSync(path.join(root, 'web'), { recursive: true });
// Xe số 5 (đỏ) nổi nhất trên nền xanh. S = khung vuông, tâm khung = tâm xoay của tháp pháo
const id = 5, S = 900, k = 1.5, empty = (n) => sharp({ create: { width: n, height: n, channels: 4, background: '#0000' } });
async function layer(n, a) {
  const pad = await empty(S).composite([{ input: await sharp(img(n)).resize(Math.round(a.w * k)).png().toBuffer(), left: Math.round(S / 2 - a.cx * k), top: Math.round(S / 2 - a.cy * k) }]).png().toBuffer();
  const r = await sharp(pad).rotate(-45, { background: '#0000' }).png().toBuffer(), m = await sharp(r).metadata();
  return sharp(r).extract({ left: Math.round((m.width - S) / 2), top: Math.round((m.height - S) / 2), width: S, height: S }).png().toBuffer();
}
const both = await empty(S).composite([{ input: await layer('hull' + id, ART.hull[id]) }, { input: await layer('gun' + id, ART.gun[id]) }]).png().toBuffer();
const fit = await sharp(both).trim().resize({ width: 250, height: 250, fit: 'inside' }).png().toBuffer();
await empty(432).composite([{ input: fit }]).png().toFile(path.join(res, 'ic_fg.png'));
for (const [size, crop, name] of [[192, 300, 'icon-192'], [512, 300, 'icon-512'], [180, 300, 'icon-180'], [512, 400, 'icon-mask']]) {
  const o = Math.round((432 - crop) / 2), art = await sharp(path.join(res, 'ic_fg.png')).extract({ left: o, top: o, width: crop, height: crop }).resize(size).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: '#4D7A2F' } }).composite([{ input: art }]).png().toFile(path.join(root, 'web', name + '.png'));
}
