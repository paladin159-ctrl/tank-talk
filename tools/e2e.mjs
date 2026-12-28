// Chơi thử tự động trên Chrome ẩn: "bé máy" tự lái, tự bắn, và một giọng trẻ em phát vào micro giả.
//   node tools/serve.mjs 8130;  node tools/e2e.mjs <thư mục ảnh> [địa chỉ] [số xe đã bắn lúc bắt đầu] [tap|mic] [rộng,cao] [bắn thêm mấy xe] ["các từ sẽ đọc"]
//   Có "tap": không dùng micro, tự bấm "đọc đúng". Không có: cần tools/test-audio (make-voices.mjs --test)
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [shots, url = 'http://localhost:8130/', heat = '0', how = 'mic', size = '844,390', goal = '4'] = process.argv.slice(2), tap = how === 'tap';
const here = path.dirname(fileURLToPath(import.meta.url)), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tte-')), WORDS = (process.argv[8] || 'cake game').split(' '), port = 9300 + Math.floor(Math.random() * 90); fs.mkdirSync(shots, { recursive: true });
const wav = path.join(tmp, 'mic.wav');
if (!tap) { const list = path.join(tmp, 'l.txt'); fs.writeFileSync(list, WORDS.map((x) => `file '${path.join(here, 'test-audio', `us_kid_${x}.wav`).replaceAll('\\', '/')}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-ar', '48000', '-ac', '1', wav]); }
const kid = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-first-run', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, 'p')}`, `--window-size=${size}`, '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(tap ? [] : [`--use-file-for-fake-audio-capture=${wav}`]), url], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 60 && !ws; i++) { await sleep(250); try { const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page' && x.url.startsWith(url)); if (t) ws = new WebSocket(t.webSocketDebuggerUrl); } catch { /* chưa mở */ } }
await new Promise((r) => { ws.onopen = r; }); let id = 0; const wait = new Map(), logs = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m.result || m.error); else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push(JSON.stringify(m.params.args.map((a) => a.value || a.description))); };
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) logs.push('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result?.value; };
const shot = async (n) => fs.writeFileSync(path.join(shots, n + '.png'), Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
await send('Runtime.enable'); { const [width, height] = size.split(',').map(Number); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false }); } await sleep(2500); await shot('home');
await js('save.coins=700; garage(3); 1'); await sleep(500); await shot('garage'); await js('settings(); 1'); await sleep(300); await shot('parents'); await js('document.querySelector(".chips")?.scrollIntoView(); 1'); await sleep(200); await shot('parents2');
// Bé máy: chạy về phía xe địch theo lưới đường, giữ nút bắn
await js(`save.coins=0; save.mode='${tap ? 'tap' : 'mic'}'; window.T0=performance.now(); window.LOG=[]; window.sec=()=>((performance.now()-T0)/1000).toFixed(1);
  const or=Fight.prototype.read; Fight.prototype.read=async function(...a){const t=sec(); const r=await or.apply(this,a); LOG.push(t+'-'+sec()+' '+(r?'đúng':'chưa')); return r};
  ${tap && !process.argv[8] ? '' : `save.source='lessons'; save.off=LESSONS.slice(1).map(l=>l.id); LESSONS[0].teams.forEach(t=>LIST[t]=[]); LIST[LESSONS[0].teams[0]]=ALL.filter(w=>${JSON.stringify(WORDS)}.includes(w.id));`} battle(); fight.heat=fight.out=${heat};
  window.BOT=setInterval(()=>{const f=fight; if(!f) return; window.MX=Math.max(window.MX||0,f.foes.length); if(f.pal.down>0&&!window.PD) window.PF=(window.PF||0)+1; window.PD=f.pal.down>0; if(f.me.dead&&!window.MD) window.MF=(window.MF||0)+1; window.MD=!!f.me.dead; if(f.on){const d=Math.hypot(f.pal.x-f.me.x,f.pal.y-f.me.y); window.PM=Math.max(window.PM||0,Math.round(d)); (window.PA=window.PA||[]).push(d);} if(f.ask&&${tap}) return setTimeout(()=>f.ask&&f.ask.end('yes'),300); if(!f.on) return; f.firing=true; const e=f.foes[0]; if(!e) {f.stick.x=f.stick.y=0; return}
    const d=Math.hypot(e.x-f.me.x,e.y-f.me.y); let t=[e.x,e.y]; if(d<330&&e.clear){const a=Math.atan2(f.me.y-e.y,f.me.x-e.x)+.7; t=[e.x+Math.cos(a)*300,e.y+Math.sin(a)*300]} else {const n=f.field.next(f.field.flow(e.x,e.y),f.me.x,f.me.y); if(n) t=n}
    const a=Math.atan2(t[1]-f.me.y,t[0]-f.me.x); f.stick.x=Math.cos(a); f.stick.y=Math.sin(a)},120); 1`);
const did = new Set(); const once = async (n, ms = 0) => { if (did.has(n)) return; did.add(n); if (ms) await sleep(ms); await shot(n); };
for (let t = 0; t < 260; t++) {
  await sleep(500); const q = JSON.parse(await js(`JSON.stringify({on:!!(fight&&fight.on),end:!!(fight&&fight.on&&fight.done>=${goal}),two:!!(fight&&fight.on&&fight.foes.filter(f=>f.near<520).length>1),fell:!!(fight&&fight.me.dead&&document.querySelector(".read")),done:fight?fight.done:0,foes:fight?fight.foes.length:0,near:fight&&fight.foes[0]?fight.foes[0].near:0,read:!!document.querySelector('.read'),ask:!!(fight&&fight.ask),ok:!!document.querySelector('.say.ok'),start:!!document.querySelector('.cover.start'),boss:!!(fight&&fight.foes.some(f=>f.boss&&f.near<500))})`));
  if (q.start) await once('start'); if (q.on && q.foes && q.near < 420) await once('play', 350); if (q.on && q.done >= 2 && q.foes) await once('play2', 600); if (q.boss) await once('boss'); if (q.two) await once('two'); if (q.fell) await once('fell', 700); if (q.read && !q.ask && !q.ok) await once('listen', 500); if (q.ask) await once('ask'); if (q.ok) await once('ok');
  if (q.end) { await js('window.F0=fight.field.key; fight.pause(); 1'); await sleep(500); await shot('pause'); break; }
  if (t === 259) { await shot('stuck'); console.log('KẸT', JSON.stringify(q)); }
}
console.log('bắt đầu', heat, 'mất', await js('sec()'), 'giây; đọc:', await js('LOG.join(" | ")')); console.log('địch đông nhất', await js('MX'), '· đồng đội hỏng', await js('window.PF||0'), 'lần, xa bé nhất', await js('PM'), 'trung bình', await js('Math.round(PA.reduce((a,b)=>a+b,0)/PA.length)'), '· bé hết máu', await js('window.MF||0'), 'lần'); console.log('máu còn', await js('fight?Math.round(fight.me.hp)+"/"+fight.me.max+" đã bắn "+fight.done+" đọc đúng "+fight.good+" cùng lúc "+fight.most():"-"'), 'lưu', await js('localStorage.getItem("tanktalk")'));
const fps = await js('new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<1500?requestAnimationFrame(f):r(Math.round(n/1.5))};f()})'); await js('[...document.querySelectorAll(".cover .big")].find(b=>/New map/.test(b.textContent)).click(); 1'); await sleep(2500);
console.log('đổi bản đồ', await js('F0+" → "+fight.field.key'), 'thoát', await js('fight.quit(); home(); !fight&&!!document.querySelector(".home")')); console.log('khung hình/giây', fps, 'lỗi trang:', logs.join('\n') || 'không');
kid.kill(); await sleep(800); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* bỏ qua */ } process.exit();
