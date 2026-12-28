// Thu giọng mẫu bằng Kokoro TTS (dùng bản đã cài ở dự án EnglishTown) -> www/audio/*.mp3
//   node tools/make-voices.mjs [--part 0/2]          giọng mẫu cho game (chỉ thu file còn thiếu)
//   node tools/make-voices.mjs --test [--part 0/2]   giọng để kiểm tra bộ nhận giọng -> tools/test-audio
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), tts = path.resolve(root, '../EnglishTown/tools/tts');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'));
fs.copyFileSync(path.join(root, 'www/words.js'), path.join(tmp, 'words.cjs'));
const { ALL, LINES } = createRequire(import.meta.url)(path.join(tmp, 'words.cjs'));
const req = createRequire(path.join(tts, 'package.json'));
const test = process.argv.includes('--test');
const [part, parts] = process.argv.includes('--part') ? process.argv[process.argv.indexOf('--part') + 1].split('/').map(Number) : [0, 1];
const out = test ? path.join(here, 'test-audio') : path.join(root, 'www/audio');
fs.mkdirSync(out, { recursive: true });

// [file, chữ, giọng, tốc độ, nâng giọng]
// Giọng Anh: bf_isabella nâng cao 7% và thêm âm sáng (người dùng chọn). bf_emma đọc /ar/ thành gần như "ơ", bf_lily trầm: không dùng.
// Riêng âm gió (k, s, sh…) lấy từ bf_lily vì cắt ra sạch nhất
const US = 'af_heart', UK = 'bf_isabella', PURE = 'bf_lily', UP = 1.07, BRIGHT = 'treble=g=4:f=3500,';
const spoken = (w) => w.show;
// "clerk" giọng Anh đọc là "clark", không khớp bài /er/ của bé: đưa thẳng phiên âm
// bow, mow: máy hay đọc thành /aʊ/
const PHON = { b: { clerk: 'klˈɜːk', bow: 'bˈəʊ', mow: 'mˈəʊ', tissue: 'tˈɪʃuː', statue: 'stˈætʃuː' }, a: { bow: 'bˈoʊ', mow: 'mˈoʊ', tissue: 'tˈɪʃuː', statue: 'stˈætʃuː' } };
const jobs = test
  ? ALL.flatMap((w) => [['us_man', 'am_michael', 0.9, 1], ['uk_man', 'bm_george', 0.9, 1], ['us_kid', 'af_bella', 0.85, 1.3], ['uk_kid', 'bf_isabella', 0.85, 1.28]].map(([n, v, s, u]) => [`${n}_${w.id}`, spoken(w), v, s, u]))
  : [...ALL.flatMap((w) => [['us', US], ['uk', UK]].map(([n, v]) => [`${n}_${w.id}`, spoken(w), v, 0.8, v === UK ? UP : 1, true])),
    ...Object.entries(LINES).flatMap(([k, t]) => [[`us_line_${k}`, t, US, 0.9, 1], [`uk_line_${k}`, t, UK, 0.9, UP]])];
// Âm lẻ để đánh vần. Nguyên âm: đọc riêng. Phụ âm: đọc trước /ɜː/ rồi cắt đúng ranh giới, để ra /k/ chứ không phải "cờ"
//   tên -> [ký hiệu, tốc độ (nhỏ = kéo dài), giữ thêm bao nhiêu giây của nguyên âm sau, độ to dB]
const CON = { k: ['k', 0.8, 0, -17], p: ['p', 0.8, 0, -17], t: ['t', 0.8, 0, -17], ch: ['ʧ', 0.6, 0, -17], h: ['h', 0.5, 0, -18], f: ['f', 0.4, 0, -18], s: ['s', 0.45, 0, -17], sh: ['ʃ', 0.45, 0, -17], th: ['θ', 0.4, 0, -18],
  b: ['b', 0.7, 0.06, -17], d: ['d', 0.7, 0.06, -17], g: ['ɡ', 0.7, 0.06, -17], j: ['ʤ', 0.6, 0.05, -17], m: ['m', 0.3, 0, -17], n: ['n', 0.3, 0, -17], l: ['l', 0.3, 0, -17], v: ['v', 0.35, 0, -18], w: ['w', 0.4, 0.06, -17], r: ['ɹ', 0.35, 0.06, -17], z: ['z', 0.4, 0, -18], y: ['j', 0.4, 0.06, -17], dh: ['ð', 0.4, 0.05, -18] };
const BREATH = ['k', 'p', 't', 'ch', 'h', 'f', 's', 'sh', 'th'], POP = ['k', 'p', 't'];
const VOW = { ar: ['ɑː', 'ɑɹ'], or: ['ɔː', 'ɔɹ'], er: ['ɜː', 'ɜɹ'], ay: ['eɪ', 'eɪ'], ee: ['iː', 'iː'], igh: ['aɪ', 'aɪ'], oa: ['əʊ', 'oʊ'], oo: ['uː', 'uː'], yoo: ['juː', 'juː'], uu: ['juː', 'uː'], a: ['æ', 'æ'], i: ['ɪ', 'ɪ'], o: ['ɒ', 'ɑ'], u: ['ʌ', 'ʌ'], ing: ['ɪŋ', 'ɪŋ'],
  e: ['e', 'ɛ'], aw: ['ɔː', 'ɔ'], aa: ['ɑː', 'ɑ'], ah: ['ɑː', 'æ'], air: ['eə', 'ɛɹ'], ook: ['ʊ', 'ʊ'], ow2: ['aʊ', 'aʊ'], uh: ['ə', 'ə'] };
if (!test) for (const s of new Set(ALL.flatMap((w) => w.snd.flatMap((s) => s.split('+'))).filter(Boolean))) for (const [n, v] of [['us', US], ['uk', UK]]) jobs.push([`${n}_snd_${s}`, null, v, s]);
const ext = test ? '.wav' : '.mp3';
const todo = jobs.filter((j, i) => i % parts === part && !fs.existsSync(path.join(out, j[0] + ext)));
console.log(`${jobs.length} file, cần thu ${todo.length}`);
if (todo.length) {
  const { KokoroTTS } = await import(pathToFileURL(req.resolve('kokoro-js')).href);
  const engine = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  // Tốc độ riêng cho từng âm: giữ hai đầu ở tốc độ thường để không có tiếng "ờ" trước chữ (xem EnglishTown/make-voices.mjs)
  const ort = req('onnxruntime-node');
  const model = fs.readFileSync(path.join(tts, 'node_modules/@huggingface/transformers/.cache/onnx-community/Kokoro-82M-v1.0-ONNX/onnx/model.onnx'));
  const at = model.lastIndexOf(Buffer.from([0x0a, 5, ...Buffer.from('speed')])), dim = model.indexOf(Buffer.from([0x0a, 2, 8, 1]), at);
  if (at < 0 || dim < 0 || dim - at > 30) throw new Error('Không thấy đầu vào speed trong mô hình');
  model[dim + 2] = 0x12; model[dim + 3] = 0;
  const session = await ort.InferenceSession.create(model, { intraOpNumThreads: Math.max(1, Math.floor(6 / parts)) });
  engine.model = async ({ input_ids, style, speed }) => {
    const n = input_ids.dims[1], each = new Float32Array(n).fill(speed.data[0]); each[0] = each[n - 1] = 1;
    const r = await session.run({ input_ids: new ort.Tensor('int64', input_ids.data, input_ids.dims), style: new ort.Tensor('float32', style.data, style.dims), speed: new ort.Tensor('float32', each, [n]) });
    return { waveform: Object.values(r)[0] };
  };
  const RATE = 24000, FRAME = 600; // mỗi khung của mô hình = 600 mẫu
  // Đọc một chuỗi ký hiệu với tốc độ riêng cho từng ký hiệu
  const raw = async (ph, voice, speeds) => {
    const { input_ids } = engine.tokenizer(ph, { truncation: true }), was = engine.model; let out;
    if (input_ids.dims[1] !== speeds.length) throw new Error(`Ký hiệu lạ: ${ph}`);
    engine.model = async ({ style }) => { const r = await session.run({ input_ids: new ort.Tensor('int64', input_ids.data, input_ids.dims), style: new ort.Tensor('float32', style.data, style.dims), speed: new ort.Tensor('float32', Float32Array.from(speeds), [speeds.length]) }); out = Float32Array.from(Object.values(r)[0].data); return { waveform: Object.values(r)[0] }; };
    await engine.generate_from_ids(input_ids, { voice, speed: 1 }); engine.model = was; return out;
  };
  // Mô hình không cho biết độ dài từng âm: ép âm thứ i còn 1 khung rồi xem cả câu ngắn đi bao nhiêu
  const frames = async (ph, voice, speeds, i, all) => (all.length - (await raw(ph, voice, speeds.map((s, k) => (k === i ? 1e6 : s)))).length) / FRAME + 1;
  // Mỗi 10 ms: có tiếng không (to), dây thanh có rung không (rung)
  const HOP = 240, scan = (y) => {
    const W = 960, e = [], rung = []; for (let i = 0; i + W <= y.length; i += HOP) {
      const s = y.subarray(i, i + W), p = s.reduce((a, v) => a + v * v, 0) + 1e-9; let hf = 0, top = 0; for (let k = 1; k < W; k++) hf += (s[k] - s[k - 1]) ** 2;
      for (let lag = 75; lag < 300; lag += 2) { let r = 0; for (let k = lag; k < W; k++) r += s[k] * s[k - lag]; top = Math.max(top, r / p * W / (W - lag)); }
      e.push(p); rung.push(top > 0.6 && hf / p < 0.35);
    }
    const m = Math.max(...e); return { e, rung: rung.map((r, i) => r && e[i] > m * 0.002), to: e.map((v) => v > m * 0.0006) };
  };
  async function sound(name, voice) {
    let x, db = -15;
    if (VOW[name]) { const ph = VOW[name][voice[0] === 'b' ? 0 : 1]; x = await raw('ˈ' + ph, voice, [1, 0.7, ...[...ph].map(() => (ph.length === 1 ? 0.6 : 0.7)), 1]); }
    else if (BREATH.includes(name)) {
      voice = PURE; // âm gió không mang chất giọng: giọng Mỹ dùng chung bản này vì bản riêng lẫn tạp âm
      // Vô thanh: chỉ lấy đoạn hơi ngay trước khi giọng bắt đầu rung. Thử vài cách đọc: âm bật giữ bản bật mạnh nhất, âm gió giữ đoạn dài nhất
      const c = CON[name][0]; db = CON[name][3]; let best = 0;
      for (const v of ['ɜː', 'ɑː', 'iː']) for (const sp of [0.45, 0.7, 1]) {
        const y = await raw(`${c}ˈ${v}`, voice, [1, sp, 0.8, 0.8, 0.8, 1]), { rung, to, e } = scan(y); let k = rung.findIndex((_, i) => rung.slice(i, i + 9).filter(Boolean).length >= 8 && i + 9 < rung.length); if (k < 0) continue;
        const end = k; while (k > 0 && !rung[k - 1] && to[k - 1]) k--;
        const n = Math.min(end - k, POP.includes(name) ? 11 : 26), score = POP.includes(name) ? (n < 5 ? 0 : 1000 * Math.max(...e.slice(end - n, end - 1)) / Math.max(...e)) : n; if (score > best) { best = score; x = y.slice((end - n) * HOP + 240, end * HOP + 360); }
      }
      if (!x || x.length < 1000) throw new Error(`Không tách được âm ${name} ${voice}`)
    } else {
      const [c, slow, tail, loud] = CON[name], ph = c + 'ˈɜː', sp = [1, slow, 0.8, 0.8, 0.8, 1], all = await raw(ph, voice, sp); db = loud;
      const at = scan(all).to.indexOf(true) * HOP, b = await frames(ph, voice, sp, 1, all); // ranh giới tính từ chỗ bắt đầu có tiếng
      x = all.slice(at, Math.round(at + (b - 1) * FRAME + tail * RATE));
    }
    // Bỏ khoảng lặng hai đầu, làm mềm mép cắt, chỉnh độ to theo đoạn 30 ms mạnh nhất
    const win = 240, e = []; for (let i = 0; i + win <= x.length; i += win) e.push(Math.sqrt(x.subarray(i, i + win).reduce((s, v) => s + v * v, 0) / win)); const top = Math.max(...e), on = e.findIndex((v) => v > top * 0.05), off = e.findLastIndex((v) => v > top * 0.05);
    x = x.slice(Math.max(0, on - 1) * win, (off + 1) * win); const k = 10 ** (db / 20) / top, fi = 72, fo = Math.min(x.length / 3, VOW[name] ? 960 : 600);
    x = x.map((v, i) => Math.max(-0.9, Math.min(0.9, v * k)) * Math.min(1, i / fi, (x.length - i) / fo));
    const file = path.join(tmp, 's.f32'); fs.writeFileSync(file, Buffer.from(x.buffer)); return file;
  }
  // Giọng máy hay chèn tiếng "ờ" trước phụ âm hoặc rung thêm sau từ. Thu nhiều lần, chấm điểm, giữ lần sạch nhất
  //   xấu = số khung 10 ms có dây thanh rung nằm ngoài phần chính của từ
  function dirt(y, id) {
    const { rung, e } = scan(y), m = Math.max(...e), db = e.map((v) => 10 * Math.log10(v / m)); let best = [0, 0], s = -1, gap = 0;
    for (let i = 0; i <= rung.length; i++) { if (rung[i]) { if (s < 0) s = i; gap = 0; } else if (s >= 0 && (++gap > 2 || i === rung.length)) { if (i - gap - s > best[1] - best[0]) best = [s, i - gap + 1]; s = -1; } }
    const dip = db.slice(best[0], best[0] + 14).findIndex((v, i, a) => i > 1 && v < Math.max(...a.slice(0, i)) - 7), tail = rung.filter((r, i) => r && i > best[1] + 3 && db[i] > -20).length;
    const from = db.findIndex((v) => v > (/^[bcdgjkpt](?!h[^u])/.test(id) ? -23 : -33)), slow = /^[bdg]/.test(id) ? Math.max(0, db.findIndex((v) => v > -6) - from - 4) : 0; // b, d, g phải bật ngay, không ngân trước
    return { lead: rung.filter((r, i) => r && i >= from && i < best[0]).length + (dip > 0 ? 5 : 0) + slow, tail, from: Math.max(0, from - 1), to: db.findLastIndex((v) => v > -36) + 3 };
  }
  async function clean(id, text, voice, speed) {
    let best = null; const normal = engine.model;
    for (const v of [speed, speed * 1.08, speed * 0.93]) for (const pad of [1, 1.4, 1.8, 2.3]) {
      let y; engine.model = async ({ input_ids, style }) => {
        const n = input_ids.dims[1], each = new Float32Array(n).fill(v); each[0] = pad; each[n - 1] = 1;
        const r = await session.run({ input_ids: new ort.Tensor('int64', input_ids.data, input_ids.dims), style: new ort.Tensor('float32', style.data, style.dims), speed: new ort.Tensor('float32', each, [n]) }); y = Float32Array.from(Object.values(r)[0].data); return { waveform: Object.values(r)[0] };
      };
      if (PHON[voice[0]][id]) await engine.generate_from_ids(engine.tokenizer(PHON[voice[0]][id], { truncation: true }).input_ids, { voice, speed: 1 }); else await engine.generate(text, { voice, speed: 1 });
      const q = dirt(y, id), bad = q.lead * 2 + (id === 'story' ? 0 : q.tail); if (!best || bad < best.bad) best = { ...q, bad, y, pad, v }; if (!bad) break;
    }
    engine.model = normal; if (best.bad) console.log(`còn gợn: ${voice} ${id} đầu ${best.lead} cuối ${best.tail}`);
    const x = best.y.slice(best.from * HOP, Math.min(best.y.length, best.to * HOP + 720)).map((v, i, a) => v * Math.min(1, i / 120, (a.length - i) / 480)), file = path.join(tmp, 'w.f32'); fs.writeFileSync(file, Buffer.from(x.buffer)); return file;
  }
  let n = 0;
  for (const [file, text, voice, speed, up, one] of todo) {
    if (text === null) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', voice === UK && !BREATH.includes(speed) ? String(Math.round(24000 * UP)) : '24000', '-ac', '1', '-i', await sound(speed, voice), '-af', 'aresample=24000,' + (voice === UK && !BREATH.includes(speed) ? BRIGHT : '') + (['f', 's', 'sh', 'th'].includes(speed) ? 'atempo=0.55,' : '') + (['f', 's', 'sh', 'th', 'ch', 't'].includes(speed) ? 'highpass=f=700,highpass=f=700,' : '') + 'adelay=30,apad=pad_dur=0.05', '-b:a', '64k', path.join(out, file + ext)]); n++; continue; }
    if (one) {
      const src = await clean(file.slice(3), text, voice, speed / up);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(Math.round(24000 * up)), '-ac', '1', '-i', src, '-af', `aresample=24000,${voice === UK ? BRIGHT : ''}loudnorm=I=-16:TP=-1.5,adelay=30,apad=pad_dur=0.08`, '-ar', '24000', '-b:a', '48k', path.join(out, file + ext)]);
      if (++n % 25 === 0) console.log(`${n}/${todo.length}`); continue;
    }
    const wav = path.join(tmp, 'a.wav');
    await (await engine.generate(text, { voice, speed: speed / up })).save(wav);
    const pitch = up > 1 ? `asetrate=${Math.round(24000 * up)},aresample=24000,` : '';
    const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,';
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af', pitch + trim + (test ? 'adelay=300,apad=pad_dur=0.9' : (voice === UK ? BRIGHT : '') + 'loudnorm=I=-16:TP=-1.5,adelay=30,apad=pad_dur=0.08'),
      ...(test ? ['-ar', '16000', '-ac', '1'] : ['-ar', '24000', '-ac', '1', '-b:a', '48k']), path.join(out, file + ext)]);
    if (++n % 25 === 0) console.log(`${n}/${todo.length}`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log('XONG');
