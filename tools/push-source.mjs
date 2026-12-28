// Đưa mã nguồn lên nhánh main của GitHub (máy này không cài git).   node tools/push-source.mjs "Có gì mới" [--list]
// Chỉ gửi file đã đổi, một commit duy nhất. Không bao giờ gửi khoá ký, file build, ảnh tham khảo của người khác (art/ref).
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const REPO = 'paladin159-ctrl/tank-talk', root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), msg = process.argv[2] || 'Cập nhật';
const SKIP = /^(\.gradle|\.kotlin|\.idea|dist|dist-web|vendor|art\/ref|tools\/test-audio)\/|(^|\/)(build|node_modules)\/|^(local\.properties|art\/check\.png)$/, SECRET = /keystore|\.jks$|\.p12$|(^|\/)\.env/;
const walk = (d, pre = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => { const p = pre + f.name; if (SKIP.test(f.isDirectory() ? p + '/' : p) || SECRET.test(p)) return []; return f.isDirectory() ? walk(path.join(d, f.name), p + '/') : [p]; });
const mine = walk(root); if (process.argv.includes('--list')) { console.log(mine.filter((p) => !/^www\/(audio|img)\//.test(p)).join('\n'), '\n', mine.length, 'file'); process.exit(); }
const body = path.join(os.tmpdir(), `tt-${process.pid}.json`);
const gh = (args, data) => { if (data) { fs.writeFileSync(body, JSON.stringify(data)); args = [...args, '--input', body]; } try { return JSON.parse(execFileSync('gh', ['api', ...args], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }) || 'null'); } catch (e) { throw new Error(String(e.stderr).slice(0, 400)); } finally { fs.rmSync(body, { force: true }); } };
const blobs = (ref) => { try { return gh([`repos/${REPO}/git/trees/${ref}?recursive=1`]).tree.filter((t) => t.type === 'blob').map((t) => t.sha); } catch { return []; } };
const head = gh([`repos/${REPO}/git/ref/heads/main`]).object.sha, have = new Set([...blobs('main'), ...blobs('gh-pages')]); // âm thanh, hình đã có ở bản web thì khỏi gửi lại
const tree = []; let n = 0;
for (const p of mine) {
  const b = fs.readFileSync(path.join(root, p)), s = crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
  if (!have.has(s)) { if (gh([`repos/${REPO}/git/blobs`], { content: b.toString('base64'), encoding: 'base64' }).sha !== s) throw new Error('sai mã ' + p); have.add(s); n++; }
  tree.push({ path: p, mode: p === 'gradlew' ? '100755' : '100644', type: 'blob', sha: s });
}
// Gửi cả danh sách một lần thì GitHub quá hạn: chỉ gửi phần đổi, mỗi đợt 80 file
const files = (ref) => Object.fromEntries(gh([`repos/${REPO}/git/trees/${ref}?recursive=1`]).tree.filter((x) => x.type === 'blob').map((x) => [x.path, x.sha])), live = files(head), has = new Set(mine);
const diff = [...tree.filter((x) => live[x.path] !== x.sha), ...Object.keys(live).filter((p) => !has.has(p)).map((p) => ({ path: p, mode: '100644', type: 'blob', sha: null }))];
if (!diff.length) { console.log('Không có gì mới.'); process.exit(); }
let t = gh([`repos/${REPO}/git/commits/${head}`]).tree.sha; for (let i = 0; i < diff.length; i += 80) t = gh([`repos/${REPO}/git/trees`], { base_tree: t, tree: diff.slice(i, i + 80) }).sha;
const now = files(t); if (Object.keys(now).length !== mine.length || tree.some((x) => now[x.path] !== x.sha)) throw new Error('Danh sách trên GitHub không khớp, chưa gửi.');
console.log(diff.map((x) => (x.sha ? '' : 'xoá ') + x.path).join('\n')); const c = gh([`repos/${REPO}/git/commits`], { author: { name: 'paladin159-ctrl', email: '260151804+paladin159-ctrl@users.noreply.github.com' }, message: msg + '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>', tree: t, parents: [head] }).sha;
gh([`repos/${REPO}/git/refs/heads/main`, '-X', 'PATCH'], { sha: c }); console.log(`Đã gửi ${n} file mới, tổng ${mine.length}.`);
