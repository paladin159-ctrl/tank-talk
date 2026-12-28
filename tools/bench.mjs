// Đo độ chính xác khi nghe, bằng Chrome chạy ẩn (cần: node tools/make-voices.mjs --test, và serve.mjs đang chạy)
//   node tools/bench.mjs normal:us_man easy:uk_kid ...   mỗi mục là mức:giọng (us_man uk_man us_kid uk_kid), chạy song song.  Thêm step=3 để đo 1/3 số từ, team=book để chỉ đo từ trong sách
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const args = process.argv.slice(2), step = (args.find((a) => a.startsWith('step=')) || 'step=1').slice(5), team = (args.find((a) => a.startsWith('team=')) || '').slice(5), runs = args.filter((a) => a.includes(':'));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe', base = fs.mkdtempSync(path.join(os.tmpdir(), 'wtb-'));
let left = runs.length; const kids = [];
const stop = () => { kids.forEach((k) => k.kill()); server.close(); setTimeout(() => { try { fs.rmSync(base, { recursive: true, force: true }); } catch { /* Chrome chưa nhả file */ } process.exit(); }, 800); };
const server = http.createServer((q, r) => {
  let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => {
    r.writeHead(200, { 'Access-Control-Allow-Origin': '*' }); r.end(); if (!b) return;
    const { name, out, sec, error } = JSON.parse(b); console.log(`\n== ${name} (${Math.round(sec)} giây)`, error || '');
    let n = 0, right = 0, bad = 0;
    for (const [v, o] of Object.entries(out || {})) { n += o.n; right += o.right; bad += o.wrong.length + o.falseHit.length; console.log(`${v}: đúng ${o.right}/${o.n}  nhầm: ${o.wrong.join(' ') || '-'}  bắn oan: ${o.falseHit.join(' ') || '-'}  sót: ${o.none.join(' ') || '-'}`); }
    console.log(`TỔNG đúng ${(100 * right / n).toFixed(0)}%, lỗi bắn nhầm ${bad}/${2 * n}`);
    if (!--left) stop();
  });
}).listen(8131, '127.0.0.1');
runs.forEach((r, i) => { const [level, voice] = r.split(':'); kids.push(spawn(chrome, ['--headless=new', '--no-first-run', '--mute-audio', `--user-data-dir=${path.join(base, String(i))}`, `http://localhost:8130/test?level=${level}&voice=${voice}&step=${step}&team=${team}`], { stdio: 'ignore' })); });
setTimeout(() => { console.log('quá giờ'); stop(); }, 115000);
