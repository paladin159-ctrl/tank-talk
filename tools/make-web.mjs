// Đóng gói bản web -> dist-web/.   node tools/make-web.mjs [--publish]
// --publish: đăng lên GitHub Pages (nhánh gh-pages), chỉ gửi file đã đổi, index.html và sw.js gửi sau cùng.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const REPO = 'paladin159-ctrl/tank-talk', BRANCH = 'gh-pages';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'dist-web');
const walk = (d, pre = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(d, f.name), pre + f.name + '/') : [pre + f.name]));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
fs.rmSync(out, { recursive: true, force: true });
for (const d of ['www', 'web', 'vendor/web']) fs.cpSync(path.join(root, d), out, { recursive: true });
fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({ id: './', name: 'Tank Talk', short_name: 'Tank Talk', description: 'Bắn xe tăng, học đọc tiếng Anh', lang: 'vi', start_url: './', scope: './', display: 'fullscreen', orientation: 'landscape', background_color: '#2c3b22', theme_color: '#2c3b22',
  icons: [192, 512].map((s) => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })).concat({ src: 'icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }) }));
let html = read('www/index.html');
const put = (a, b) => { if (!html.includes(a)) throw new Error('index.html thiếu ' + a); html = html.replace(a, b); };
put('<title>', '<meta name="robots" content="noindex">\n<meta name="theme-color" content="#2c3b22">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-180.png">\n<title>');
put('<script src="words.js">', '<script src="shell.js"></script>\n<script src="words.js">');
fs.writeFileSync(path.join(out, 'index.html'), html);
const files = Object.fromEntries(walk(out).filter((p) => p !== 'sw.js' && !p.startsWith('model/')).map((p) => [p, crypto.createHash('sha256').update(fs.readFileSync(path.join(out, p))).digest('hex').slice(0, 16)]));
fs.writeFileSync(path.join(out, 'sw.js'), read('web/sw.js').replace('__FILES__', JSON.stringify(files))); fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`${Object.keys(files).length} file -> ${out}`);

if (process.argv.includes('--publish')) {
  const exe = 'C:/Program Files/GitHub CLI/gh.exe', body = path.join(os.tmpdir(), `wt-${process.pid}.json`);
  const gh = (args, data) => { if (data) { fs.writeFileSync(body, JSON.stringify(data)); args = [...args, '--input', body]; } try { return JSON.parse(execFileSync(exe, ['api', ...args], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }) || 'null'); } catch (e) { throw Object.assign(new Error(String(e.stderr).slice(0, 400)), { gone: String(e.stderr).includes('404') }); } finally { fs.rmSync(body, { force: true }); } };
  let head = null; try { head = gh([`repos/${REPO}/git/ref/heads/${BRANCH}`]).object.sha; } catch (e) { if (!e.gone) throw e; }
  const live = head ? Object.fromEntries(gh([`repos/${REPO}/git/trees/${head}?recursive=1`]).tree.filter((t) => t.type === 'blob').map((t) => [t.path, t.sha])) : {};
  const mine = walk(out); if (mine.some((p) => /keystore|\.properties$/.test(p))) throw new Error('Có file khoá trong dist-web, dừng lại.');
  const sha = (b) => crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
  const tree = []; let n = 0;
  for (const p of mine) {
    const b = fs.readFileSync(path.join(out, p)), s = sha(b);
    if (live[p] !== s) { const r = gh([`repos/${REPO}/git/blobs`], { content: b.toString('base64'), encoding: 'base64' }); if (r.sha !== s) throw new Error('sai mã ' + p); if (++n % 50 === 0) console.log('đã gửi', n); }
    tree.push({ path: p, mode: '100644', type: 'blob', sha: s });
  }
  // Một commit duy nhất nên trang không bao giờ ở trạng thái nửa cũ nửa mới
  if (!n && Object.keys(live).length === mine.length) console.log('Không có gì mới.');
  else {
    // Gửi cả danh sách một lần thì GitHub quá hạn: chỉ gửi phần đổi, mỗi đợt 80 file, chồng lên bản đang chạy
    const has = new Set(mine), diff = [...tree.filter((x) => live[x.path] !== x.sha), ...Object.keys(live).filter((p) => !has.has(p)).map((p) => ({ path: p, mode: '100644', type: 'blob', sha: null }))];
    let t = head ? gh([`repos/${REPO}/git/commits/${head}`]).tree.sha : undefined;
    for (let i = 0; i < diff.length; i += 80) t = gh([`repos/${REPO}/git/trees`], { ...(t && { base_tree: t }), tree: diff.slice(i, i + 80) }).sha;
    const now = Object.fromEntries(gh([`repos/${REPO}/git/trees/${t}?recursive=1`]).tree.filter((x) => x.type === 'blob').map((x) => [x.path, x.sha])); if (Object.keys(now).length !== mine.length || tree.some((x) => now[x.path] !== x.sha)) throw new Error('Danh sách trên GitHub không khớp, chưa đăng.');
    const c = gh([`repos/${REPO}/git/commits`], { author: { name: 'paladin159-ctrl', email: '260151804+paladin159-ctrl@users.noreply.github.com' }, message: 'Web ' + read('version.txt').trim() + '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>', tree: t, parents: head ? [head] : [] }).sha;
    if (head) gh([`repos/${REPO}/git/refs/heads/${BRANCH}`, '-X', 'PATCH'], { sha: c }); else gh([`repos/${REPO}/git/refs`], { ref: `refs/heads/${BRANCH}`, sha: c });
    console.log(`Đã đăng ${n} file mới.`);
  }
}
