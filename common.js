'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const btn = (cls, html, fn) => { const b = el('button', cls, html); b.onclick = () => { sfx.tap(); fn(b); }; return b; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const native = window.Android || null;
// ---------- Lưu ----------
const KEY = 'tanktalk';
const FRESH = { coins: 0, tank: 1, owned: [1], parts: { gun: 0, armor: 0, engine: 0 }, best: 0, weak: {}, seen: false, flag: 0 };
const save = Object.assign({ ...FRESH, level: 'easy', foe: 1, voice: 'uk', mode: 'mic', source: 'all', off: [], last: 0, custom: '' }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ẩn danh */ } };
// ---------- Tiếng ----------
let ac = null;
const audio = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); Ears.context = audio; } if (ac.state !== 'running') ac.resume().catch(() => {}); return ac; };
Ears.context = audio;
function tone(f, t, { type = 'sine', to = f, v = 0.12, at = 0 } = {}) {
  const c = audio(), o = c.createOscillator(), g = c.createGain(), s = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), s + t);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.001, s + t); o.connect(g).connect(c.destination); o.start(s); o.stop(s + t);
}
let hiss = null;
function noise(t, f, v) {
  const c = audio(); if (!hiss) { hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; l.type = 'lowpass'; l.frequency.setValueAtTime(f, c.currentTime); l.frequency.exponentialRampToValueAtTime(80, c.currentTime + t);
  g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t); s.connect(l).connect(g).connect(c.destination); s.start(); s.stop(c.currentTime + t);
}
const sfx = {
  pop: () => { tone(300, 0.18, { to: 900, v: 0.12 }); tone(1200, 0.12, { at: 0.12, v: 0.06 }); }, go: () => { tone(880, 0.1, { v: 0.09 }); tone(1175, 0.14, { at: 0.1, v: 0.09 }); },
  enemy: () => { tone(210, 0.14, { to: 80, type: 'triangle', v: 0.08 }); noise(0.1, 1200, 0.04); }, tick: () => noise(0.06, 2600, 0.06), clang: () => { tone(520, 0.09, { to: 300, type: 'square', v: 0.035 }); noise(0.08, 2400, 0.07); },
  hurt: () => { tone(170, 0.25, { to: 60, type: 'sawtooth', v: 0.09 }); noise(0.2, 900, 0.14); }, crack: () => { noise(0.16, 2200, 0.13); tone(180, 0.1, { to: 90, type: 'triangle', v: 0.08 }); },
  tap: () => tone(520, 0.08, { to: 760, v: 0.07 }), shoot: () => { tone(320, 0.16, { to: 90, type: 'triangle', v: 0.16 }); noise(0.12, 1800, 0.08); },
  boom: () => { noise(0.7, 1300, 0.32); tone(120, 0.5, { to: 38, type: 'triangle', v: 0.24 }); },
  miss: () => tone(300, 0.35, { to: 140, type: 'triangle', v: 0.13 }), coin: () => { tone(988, 0.07, { v: 0.07 }); tone(1319, 0.16, { at: 0.07, v: 0.07 }); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.18, { at: i * 0.11, type: 'triangle', v: 0.13 })), no: () => tone(220, 0.18, { to: 170, type: 'triangle', v: 0.1 }),
};
const clips = {}; let playing = null, talk = 0;
const clip = (name) => clips[name] = clips[name] || fetch(`audio/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => audio().decodeAudioData(b, ok, no))).catch((e) => { delete clips[name]; throw e; });
const hush = () => { talk++; if (playing) { try { playing.stop(); } catch { /* đã xong */ } } if (window.speechSynthesis) speechSynthesis.cancel(); };
async function play(name) {
  const id = talk, b = await clip(name).catch(() => null); if (!b || id !== talk) return;
  await new Promise((ok) => { const s = playing = audio().createBufferSource(), end = setTimeout(ok, b.duration * 1000 + 400); s.buffer = b; s.connect(audio().destination); s.onended = () => { clearTimeout(end); ok(); }; s.start(); });
}
// Từ phụ huynh tự nhập không có bản thu: dùng giọng đọc của máy
const machine = (text, slow) => new Promise((ok) => {
  setTimeout(ok, 3500);
  if (native && native.speak) { window.onSpoken = ok; return native.speak(text, save.voice === 'uk' ? 'en-GB' : 'en-US', slow ? 0.55 : 0.85); }
  if (!window.speechSynthesis) return ok();
  const u = new SpeechSynthesisUtterance(text); u.lang = save.voice === 'uk' ? 'en-GB' : 'en-US'; u.rate = slow ? 0.55 : 0.85; u.onend = u.onerror = ok; speechSynthesis.speak(u);
});
const known = (w) => ALL.some((x) => x.id === w.id);
// Âm lẻ của từng khối; chữ câm không có tiếng, "k+w" (qu) là hai tiếng liền nhau
const sounds = (w) => (known(w) ? w.snd.map((s, i) => [i, s ? s.split('+').map((k) => `${save.voice}_snd_${k}`) : []]).filter((x) => x[1].length) : []);
const sayWord = (w, slow = false) => (known(w) ? play(`${save.voice}_${w.id}`) : machine(w.show, slow));
const preload = (w) => { if (known(w)) for (const n of [...sounds(w).flatMap((x) => x[1]), `${save.voice}_${w.id}`]) clip(n).catch(() => {}); };
const line = (k) => { hush(); return Ears.during(() => play(`${save.voice}_line_${k}`)); };
// Đọc mẫu kiểu đánh vần: từng âm (f – ay – s), rồi cả từ hai lần. at(i) báo khối đang đọc: số thứ tự, 'all' = cả từ, null = xong.
// Từ ba mẹ tự nhập không có âm lẻ thu sẵn: đọc chậm rồi đọc thường. Trong lúc đọc, micro bị bịt
const teach = (w, at = () => {}, short = false) => {
  hush(); const id = talk, live = () => id === talk;
  return Ears.during(async () => {
    try {
      const parts = short ? [] : sounds(w); preload(w);
      for (const [i, names] of parts) { at(i); for (const n of names) { await play(n); if (!live()) return; } await wait(170); if (!live()) return; }
      at('all'); if (parts.length) await wait(130); else if (!known(w)) await sayWord(w, true);
      if (!live()) return; await sayWord(w); if (!live()) return; await wait(320); if (live()) await sayWord(w);
    } finally { at(null); }
  });
};
// ---------- Biểu tượng ----------
const I = {
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="10" fill="#c47a00"/><circle cx="12" cy="11.500" r="10" fill="#ffc62e"/><path d="M12 5.500l1.800 3.800 4.200.5-3.100 2.900.8 4.100L12 14.800l-3.700 2 .8-4.100L6 9.800l4.200-.5z" fill="#fff3c2"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21S2.500 15 2.500 8.500A5 5 0 0112 6a5 5 0 019.500 2.500C21.500 15 12 21 12 21z" fill="#ff4d5e"/><ellipse cx="7.500" cy="8" rx="2" ry="1.500" fill="#ffb3ba"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.8z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><rect x="8.500" y="3" width="7" height="11" rx="3.500" fill="currentColor"/><path d="M5 11.500a7 7 0 0014 0M12 18.500V21"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M14.500 5l-7 7 7 7"/></svg>',
  pause: '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M8.500 6v12M15.500 6v12"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.500v13l10.500-6.500z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200"><circle cx="12" cy="12" r="3.200"/><path stroke-linecap="round" stroke-width="3" d="M12 2.800v2.400M12 18.800v2.400M2.800 12h2.400M18.800 12h2.400M5.500 5.500l1.700 1.700M16.800 16.800l1.700 1.700M18.500 5.500l-1.700 1.700M7.200 16.800l-1.700 1.700"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path d="M7.500 11V8a4.500 4.500 0 019 0v3" fill="none" stroke="currentColor" stroke-width="2.500"/><rect x="4.500" y="10.500" width="15" height="10.500" rx="3" fill="currentColor"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11"/></svg>',
};
