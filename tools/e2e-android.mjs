// Chơi thử app trên máy ảo (bản debug): đưa giọng trẻ em vào micro của máy ảo qua gRPC, không dùng micro thật.
//   emulator -avd et_phone -grpc 8554;  node tools/e2e-android.mjs <thư mục ảnh>
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), shots = process.argv[2], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ADB = path.join(process.env.LOCALAPPDATA, 'Android/Sdk/platform-tools/adb.exe'), adb = (...a) => execFileSync(ADB, a, { maxBuffer: 1 << 26, timeout: 45000 });
setTimeout(() => { console.log('quá giờ'); process.exit(1); }, 170000); const PKG = 'vn.tanktalk.game';
adb('install', '-r', path.join(here, '../app/build/outputs/apk/debug/app-debug.apk')); adb('shell', 'pm', 'grant', PKG, 'android.permission.RECORD_AUDIO');
adb('shell', 'am', 'force-stop', PKG); adb('logcat', '-c'); adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`); await sleep(3500);
let page; for (let i = 0; i < 30 && !page; i++) { try { adb('forward', 'tcp:9334', `localabstract:webview_devtools_remote_${adb('shell', 'pidof', PKG).toString().trim()}`); page = (await (await fetch('http://127.0.0.1:9334/json')).json())[0]; } catch { await sleep(1000); } }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const wait = new Map(), logs = []; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m.result); else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description); };
const js = async (x) => (await new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: x, returnByValue: true, awaitPromise: true } })); })).result?.value;
ws.send(JSON.stringify({ id: ++id, method: 'Runtime.enable' })); wait.set(id, () => {});
const shot = (n) => fs.writeFileSync(path.join(shots, n + '.png'), adb('exec-out', 'screencap', '-p')); shot('and-home');

// ---- micro giả: gói AudioPacket { format{16000, mono, s16, thời gian thực}, audio } ----
const pcm = Buffer.concat(['cake', 'game'].map((w) => { const b = fs.readFileSync(path.join(here, 'test-audio', `us_kid_${w}.wav`)); return b.subarray(b.indexOf('data') + 8); }));
const vint = (n) => { const o = []; while (n > 127) { o.push((n & 127) | 128); n >>>= 7; } o.push(n); return Buffer.from(o); };
const fmt = Buffer.concat([Buffer.from([8]), vint(16000), Buffer.from([24, 1, 32, 1])]);
const packet = (a) => { const m = Buffer.concat([Buffer.from([10, fmt.length]), fmt, Buffer.from([26]), vint(a.length), a]), h = Buffer.alloc(5); h.writeUInt32BE(m.length, 1); return Buffer.concat([h, m]); };
let c, st, pump; const talk = () => {
c = http2.connect('http://127.0.0.1:8554'); c.on('error', (e) => console.log('máy ảo ngắt', e.message)); st = c.request({ ':method': 'POST', ':path': '/android.emulation.control.EmulatorController/injectAudio', 'content-type': 'application/grpc', te: 'trailers' });
st.on('trailers', (t) => console.log('grpc', t['grpc-status'], t['grpc-message'] || '')); st.on('response', (h) => { if (h['grpc-status']) console.log('grpc', h['grpc-status'], h['grpc-message']); }); st.on('error', (e) => console.log('grpc lỗi', e.message)); st.resume();
let at = 0; const t0 = Date.now(); pump = setInterval(() => { while (at / 32 < Date.now() - t0) { const i = at % pcm.length; const a = pcm.subarray(i, Math.min(pcm.length, i + 3200)); st.write(packet(a)); at += a.length; } }, 50); };

// Bé máy: chạy về phía xe địch, giữ bắn (giống tools/e2e.mjs)
await js(`save.mode='mic'; window.T0=performance.now(); window.LOG=[]; window.EAR=[]; const oe=window.onEar; window.onEar=(m)=>{ if(m.state!=='level'&&m.state!=='partial') EAR.push(m.state+':'+(m.text||'')); return oe(m)};
  window.sec=()=>((performance.now()-T0)/1000).toFixed(1); const or=Fight.prototype.read; Fight.prototype.read=async function(...a){const t=sec(); const r=await or.apply(this,a); LOG.push(t+'-'+sec()+' '+(r?'đúng':'chưa')); return r};
  save.custom='cake game'; save.source='own'; battle();
  window.BOT=setInterval(()=>{const f=fight; if(!f||!f.on) return; f.firing=true; const e=f.foes[0]; if(!e) {f.stick.x=f.stick.y=0; return}
    const d=Math.hypot(e.x-f.me.x,e.y-f.me.y); let t=[e.x,e.y]; if(d<330&&e.clear){const a=Math.atan2(f.me.y-e.y,f.me.x-e.x)+.7; t=[e.x+Math.cos(a)*300,e.y+Math.sin(a)*300]} else {const n=f.field.next(f.field.flow(e.x,e.y),f.me.x,f.me.y); if(n) t=n}
    const a=Math.atan2(t[1]-f.me.y,t[0]-f.me.x); f.stick.x=Math.cos(a); f.stick.y=Math.sin(a)},120); 1`);
let on = false; const did = new Set(), snap = (n) => { if (did.has(n)) return; did.add(n); execFile(ADB, ['exec-out', 'screencap', '-p'], { encoding: 'buffer', maxBuffer: 1 << 26 }, (e, b) => e || fs.writeFileSync(path.join(shots, n + '.png'), b)); };
for (let t = 0; t < 130; t++) {
  await sleep(900); const s = JSON.parse(await js("JSON.stringify({on:!!(fight&&fight.on),near:fight&&fight.foes[0]?fight.foes[0].near:0,ask:!!(fight&&fight.ask),end:!!(fight&&fight.on&&fight.done>=3),none:/microphone/.test(document.querySelector('.cover h2')?.textContent||'')})"));
  if (s.on && !on) { on = true; talk(); console.log('vào trận sau', await js('sec()'), 'giây'); }
  if (s.on && s.near && s.near < 420) snap('and-play'); if (s.ask) snap('and-ask'); if (s.end) { await js('fight.pause(); 1'); await sleep(600); shot('and-pause'); break; } if (s.none) { console.log('LỖI không có micro'); break; }
}clearInterval(pump); st.close(); c.close();
console.log('đọc:', await js('LOG.join(" | ")')); console.log('tai:', await js('EAR.join()')); console.log('lưu:', await js('localStorage.getItem("tanktalk")')); console.log('khung hình/giây:', await js('new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<2000?requestAnimationFrame(f):r(n/2)};f()})')); console.log('lỗi trang:', logs.join('\n') || 'không');
console.log(adb('logcat', '-d', '-s', 'AndroidRuntime:E', 'System.err:W', 'VoskAPI:W').toString().split('\n').slice(0, 15).join('\n')); process.exit();
