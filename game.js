'use strict';
/* Trận đấu: lái xe, bắn, xe đồng đội, xe địch, và phần đọc theo mỗi khi một xe địch nổ */
const H = 640, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), toward = (a, b, step) => a + clamp(turn(a, b), -step, step);
const PRAISE = ['great', 'super', 'wow'];

// ---------- Hình ----------
const IMG = {};
const load = (n) => IMG[n] || (IMG[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(IMG[n] = i); i.onerror = () => { delete IMG[n]; ok(null); }; i.src = `img/${n}.webp`; }));
const ready = Promise.all([...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => ['hull' + i, 'gun' + i]), ...Object.keys(ART.thing), 'ground1a'].map(load));

// ---------- Xe ----------
const SIZE = [0, 0.245, 0.25, 0.25, 0.25, 0.285, 0.265, 0.265, 0.38], GUN = [0, 0.82, 0.82, 0.82, 0.84, 1, 1, 1, 1];
const RAD = [0, 38, 38, 38, 38, 33, 36, 38, 68];
// Xe địch: 5 đỏ (yếu), 6 cam, 7 xanh hai nòng, 8 trùm
// dodge = tỉ lệ né được một viên đạn
const FOES = { 5: { dodge: 0.2, hp: 36, power: 8, speed: 78, load: 3.2 }, 6: { dodge: 0.3, hp: 66, power: 12, speed: 86, load: 2.9 }, 7: { dodge: 0.38, hp: 92, power: 8, speed: 98, load: 2.6, twin: true }, 8: { dodge: 0.15, hp: 330, power: 22, speed: 62, load: 2.4 } };
function drawTank(g, id, x, y, dir, aim, kick = 0, k = 1) {
  const h = ART.hull[id], t = ART.gun[id], s = SIZE[id] * k, q = s * GUN[id];
  g.save(); g.translate(x, y); g.rotate(dir); g.drawImage(IMG['hull' + id], -h.cx * s, -h.cy * s, h.w * s, h.h * s); g.restore();
  g.save(); g.translate(x, y); g.rotate(aim); g.drawImage(IMG['gun' + id], -t.cx * q - kick * 9, -t.cy * q, t.w * q, t.h * q); g.restore();
}
// Cờ đuôi xe. 0: chưa nâng cấp, 1: cờ đuôi nheo, 2: cờ to, 3: hai cờ to có sao
const flagStage = (tank = save.tank) => { const n = PARTS.reduce((s, p) => s + (save.parts[p.id] || 0), 0); return n ? Math.min(3, Math.ceil(n / 5)) : tank > 1 ? 1 : 0; };
// Cán cờ cắm ở góc đuôi, lá cờ bay về phía sau. t = thời gian (để bay), run = tốc độ xe 0..1
function drawFlag(g, id, x, y, dir, stage, t = 0.6, run = 0.3, k = 1) {
  if (!stage) return; const h = ART.hull[id], s = SIZE[id] * k, [, col, star] = FLAGS[save.flag] || FLAGS[0], z = k * (stage > 1 ? 1.25 : 1), L = 32 * z, W = 19 * z, N = 8;
  g.save(); g.translate(x, y); g.rotate(dir); g.lineJoin = g.lineCap = 'round';
  for (const side of stage > 2 ? [-1, 1] : [-1]) {
    g.save(); g.translate(-h.cx * s + 13 * k, (side < 0 ? -h.cy : h.h - h.cy) * s * 0.4); g.scale(1, -side); // phía cán luôn hướng ra ngoài
    const px = -9 * z, py = -28 * z, wave = (u) => Math.sin(u * 5.5 - t * (6 + run * 9) + side) * 4.2 * z * u, at = (u, v) => [px + 6 * z * v - u * L, py + v * W + wave(u) + u * 3 * z];
    const cloth = () => { g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(...at(i / N, 0)); if (stage === 1) g.lineTo(...at(1.1, 0.5)); else g.lineTo(...at(0.76, 0.5)); for (let i = stage === 1 ? N - 2 : N; i >= 0; i--) g.lineTo(...at(i / N, 1)); g.closePath(); };
    g.save(); g.translate(4 * k, 6 * k); g.fillStyle = 'rgba(0,0,0,.25)'; cloth(); g.fill(); g.restore();
    g.strokeStyle = '#1a1c22'; g.lineWidth = 5 * k; g.beginPath(); g.moveTo(0, 0); g.lineTo(px - z, py - 3 * z); g.stroke(); g.strokeStyle = '#e9e4d3'; g.lineWidth = 2.4 * k; g.stroke();
    cloth(); g.fillStyle = col; g.fill(); g.save(); g.clip(); g.lineWidth = 4 * z; g.lineCap = 'butt'; g.strokeStyle = 'rgba(255,255,255,.28)'; g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(...at(i / N, 0.22)); g.stroke(); g.restore(); cloth(); g.strokeStyle = '#1a1c22'; g.lineWidth = 2.2 * k; g.stroke();
    if (stage > 2) { const [cx, cy] = at(0.4, 0.5); g.fillStyle = star; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 3 : 7) * z; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); }
    g.fillStyle = '#ffd23b'; g.beginPath(); g.arc(px - z, py - 3 * z, 3 * k, 0, 7); g.fill(); g.restore();
  }
  g.restore();
}
const gunLen = (id) => (ART.gun[id].w - ART.gun[id].cx) * SIZE[id] * GUN[id];
// flag > 0: hình rộng thêm bên trái để đủ chỗ cho cờ
function tankPic(id, aim = -0.55, dir = -0.12, flag = 0) { const w = flag ? 226 : 190, x = w - 98, c = el('canvas', 'tankpic' + (flag ? ' flagged' : '')), g = c.getContext('2d'), k = 3, z = 0.235 / SIZE[id] * (id === 8 ? 0.95 : 1); c.width = w * k; c.height = 130 * k; g.scale(k, k); g.fillStyle = '#0004'; g.beginPath(); g.ellipse(x + 1, 84, 72, 30, dir, 0, 7); g.fill(); drawTank(g, id, x, 76, dir, aim, 0, z); drawFlag(g, id, x, 76, dir, flag, 0.6, 0.3, z); return c; }
const mySpec = () => { const t = TANKS[save.tank - 1], up = (id) => 1 + (save.parts[id] || 0) * PARTS.find((p) => p.id === id).add; return { hp: Math.round(t.hp * up('armor')), power: t.power * up('gun'), speed: t.speed * up('engine'), load: t.load }; };

let fight = null;
async function battle() { audio(); if (fight) fight.quit(); const f = fight = new Fight(); await f.begin(); }
// Từ được chơi: các bài ba mẹ đang bật, hoặc danh sách ba mẹ tự nhập
const wordPool = () => { const own = customPool(); return save.source === 'own' && own.length >= 2 ? own : [...new Set(LESSONS.filter((l) => !save.off.includes(l.id)).flatMap((l) => l.teams.flatMap((t) => LIST[t])))]; };

class Fight {
  constructor() {
    // Bản đồ ngẫu nhiên, không trùng vùng vừa chơi
    const lands = [1, 2, 3, 4, 5, 6].filter((w) => w !== save.last), w = save.last = lands[Math.floor(Math.random() * lands.length)]; store();
    this.spec = mySpec(); this.flag = flagStage(); this.pool = []; this.words = []; this.missed = new Map(); this.good = 0; this.coins = 0; this.t = 0; this.on = false; this.over = false; this.reading = false;
    this.foes = []; this.shells = []; this.bits = []; this.puffs = []; this.pops = []; this.marks = []; this.scars = []; this.items = []; this.kills = []; this.out = 0; this.done = 0; this.heat = 0; this.gap = 0.4; this.shake = 0; this.think = 0;
    this.stick = { x: 0, y: 0, id: null }; this.firing = false; this.keys = new Set();
    this.field = new Field(w, 1 + Math.floor(Math.random() * 1e6)); const p = this.field.start;
    this.me = { id: save.tank, x: p.x, y: p.y, dir: 0, aim: 0, hp: this.spec.hp, max: this.spec.hp, wait: 0, kick: 0, hurt: 0, rad: RAD[save.tank], v: 0 };
    // Xe đồng đội: đi theo bé, tự bắn, yếu hơn xe của bé để bé vẫn là người chính
    const far = (q) => Math.hypot(q[0] - p.x, q[1] - p.y), spot = this.field.open.filter((q) => far(q) > 100).sort((a, b) => far(a) - far(b))[0] || [p.x - 110, p.y], id = save.tank; // cùng loại xe với bé
    this.pal = { id, x: spot[0], y: spot[1], dir: 0, aim: 0, hp: this.spec.hp, max: this.spec.hp, wait: 1.5, kick: 0, hurt: 0, rad: RAD[id], v: 0, down: 0, age: 0, side: 1 };
    this.volley = []; this.cam = { x: p.x, y: p.y }; this.deal();
  }
  // Rút một xấp từ ngẫu nhiên. Xấp chỉ 18 từ vì danh sách ngắn thì máy nghe chắc hơn; đọc hết thì rút xấp mới.
  // Vài từ bé đọc chưa được lần trước luôn được trộn vào
  deal() {
    const all = shuffle(wordPool()), weak = all.filter((w) => save.weak[w.id]).slice(0, 5), old = new Set(this.pool.map((w) => w.id)), rest = all.filter((w) => !weak.includes(w));
    this.pool = shuffle([...weak, ...rest.filter((w) => !old.has(w.id)), ...rest.filter((w) => old.has(w.id))].slice(0, 18)); this.words = [...this.pool]; if (Ears.isOpen) Ears.close(); // lượt đọc tới mở lại với danh sách mới
  }
  nextWord() { if (!this.words.length) this.deal(); return this.words.shift(); }
  // Số xe địch được ra cùng lúc lúc này
  most() { return STEPS.filter((n) => this.heat >= n * (save.foe < 1 ? 1.6 : 1)).length; }
  gain(n) { this.coins += n; save.coins += n; store(); this.paint(); }

  // ---------- Màn hình ----------
  ui() {
    this.cv = el('canvas', 'cv'); this.g = this.cv.getContext('2d', { alpha: false });
    this.hud = el('div', 'hud'); this.life = el('div', 'life', `${I.heart}<span><i></i></span>`); this.hc = el('div', 'coins', `${I.coin}<b>0</b>`); this.left = el('div', 'left');
    this.hud.append(this.life, this.hc, this.left, btn('round', I.pause, () => this.pause()));
    this.mini = el('canvas', 'mini'); this.mini.width = 320; this.mini.height = 180;
    this.pad = el('div', 'pad', '<i></i>'); this.knob = $('i', this.pad); this.fireB = el('div', 'fire', '<svg viewBox="0 0 24 24"><path d="M12 2c3 2.600 4.300 6 4.300 9.500V16H7.700v-4.500C7.700 8 9 4.600 12 2z" fill="#ffe9a8"/><path d="M7.700 17h8.600v4.500H7.700z" fill="#f0a92e"/></svg>');
    this.s = show('fight', this.cv, el('div', 'vig'), this.mini, this.pad, this.fireB, this.hud); this.input(); this.size(); this.paint(); this.drawMini(true);
    if (!save.seen) { this.tips = [el('div', 'tip l', 'Drive<small>Kéo để lái xe</small>'), el('div', 'tip r', 'Shoot<small>Giữ để bắn</small>')]; this.s.append(...this.tips); }
  }
  // Nửa trái: chạm đâu cần lái hiện ở đó. Nửa phải: giữ để bắn (nòng tự ngắm)
  input() {
    const s = this.s, base = (x, y) => { this.pad.style.left = x + 'px'; this.pad.style.top = y + 'px'; this.pad.style.bottom = 'auto'; };
    const at = (e) => { const r = s.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
    const move = (e) => { const [x, y] = at(e), R = this.pad.offsetWidth * 0.42; let dx = x - this.stick.cx, dy = y - this.stick.cy; const d = Math.hypot(dx, dy), k = d > R ? R / d : 1; dx *= k; dy *= k; this.knob.style.transform = `translate(${dx}px,${dy}px)`; this.stick.x = d < R * 0.18 ? 0 : dx / R; this.stick.y = d < R * 0.18 ? 0 : dy / R; };
    s.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, .cover, .read') || !this.on) return; e.preventDefault(); audio(); const [x, y, r] = at(e);
      if (x < r.width / 2) { if (this.stick.id !== null) return; const R = this.pad.offsetWidth / 2; this.stick.id = e.pointerId; this.stick.cx = clamp(x, R, r.width / 2); this.stick.cy = clamp(y, R, r.height - R); base(this.stick.cx, this.stick.cy); this.pad.classList.add('on'); move(e); }
      else { this.fireId = e.pointerId; this.firing = true; this.fireB.classList.add('on'); }
    });
    s.addEventListener('pointermove', (e) => { if (e.pointerId === this.stick.id) move(e); });
    const up = (e) => { if (e.pointerId === this.stick.id) this.letGo(); if (e.pointerId === this.fireId) { this.fireId = null; this.firing = false; this.fireB.classList.remove('on'); } };
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  }
  letGo() { this.stick.id = null; this.stick.x = this.stick.y = 0; this.knob.style.transform = ''; this.pad.classList.remove('on'); this.pad.style.cssText = ''; }
  freeze() { this.on = false; this.letGo(); this.keys.clear(); this.firing = false; this.fireId = null; this.fireB.classList.remove('on'); }
  size() { const r = this.cv.getBoundingClientRect(), h = r.height || H; this.W = H * clamp((r.width || 1) / h, 1, 2.6); const k = Math.min(1080, h * Math.min(2, devicePixelRatio || 1)) / H; this.k = k; this.cv.width = Math.round(this.W * k); this.cv.height = Math.round(H * k); }
  paint() {
    const m = this.me, p = clamp(m.hp / m.max, 0, 1), i = $('span i', this.life); i.style.width = p * 100 + '%'; this.life.classList.toggle('low', p < 0.35); $('b', this.hc).textContent = save.coins;
    this.left.innerHTML = `<i></i><b>${this.done}</b>`;
  }
  over_(cls, ...kids) { this.uncover(); const c = this.cover = el('div', 'cover ' + cls), b = el('div', 'card'); b.append(...kids.filter(Boolean)); c.append(b); this.s.append(c); return b; }
  uncover() { if (this.cover) this.cover.remove(); this.cover = null; }

  // ---------- Vào trận ----------
  async begin() {
    this.ground = await load('ground' + this.field.key); if (this.over) return; this.ui(); this.loop();
    const intro = el('div', 'intro'); intro.append(tankPic(5, -0.4)); const bar = el('div', 'load', '<i></i>'), note = el('p', 'vi', 'Bắn nổ xe địch, nghe máy đọc rồi con đọc theo nhé! Xe có vòng xanh dương là đồng đội của con.'); bar.hidden = true;
    this.over_('start', el('h2', '', LANDS[this.field.w - 1]), intro, note, bar); const hello = line('go'); Ears.rest(true);
    const ok = await this.listen((p) => { bar.hidden = false; $('i', bar).style.width = (p === null ? 100 : p * 100) + '%'; bar.classList.toggle('busy', p === null); note.textContent = p === null ? 'Đang chuẩn bị phần nghe…' : `Lần đầu chơi: đang tải phần nghe giọng (${Math.round(p * 100)}%)`; });
    if (!ok || this.over) return; bar.hidden = true; await hello; await wait(250); if (this.over) return; this.uncover(); this.on = true;
  }
  // Mở tai. Trả về false nếu không dùng được micro (đã hiện bảng chọn)
  async listen(load) {
    if (save.mode !== 'mic') return true;
    const s = await Ears.open({ pool: this.pool, level: save.level, load, targets: () => (this.ask ? [this.ask.w] : []), fire: () => this.ask && this.ask.end('yes'), heard: (t) => this.ask && this.ask.heard(t), level01: (v) => this.ask && this.ask.ring.style.setProperty('--v', v.toFixed(2)) });
    if (this.over || s === 'closed') return false;
    if (s === 'ready') { Ears.onLost = () => { if (fight === this && !this.over) { Ears.close(); if (this.ask) this.ask.end('gone'); } }; return true; }
    return this.noMic(s);
  }
  // Không có micro: bố mẹ nghe và chấm giúp, hoặc thử lại. Trả về true khi chơi tiếp được
  noMic(s) {
    const why = { denied: 'Máy chưa cho game dùng micro. Hãy bấm Cho phép khi máy hỏi, hoặc mở quyền Micro trong cài đặt.', lost: 'Micro vừa bị ngắt.', error: 'Chưa tải được phần nghe giọng. Lần đầu chơi cần có mạng.' }[s] || 'Máy này chưa dùng được micro.';
    return new Promise((ok) => this.over_('', el('h2', '', 'No microphone'), el('p', 'vi', why),
      btn('big go', 'Try again<small>Thử lại</small>', async () => { this.uncover(); ok(await this.listen(() => {})); }),
      btn('big', 'Play without it<small>Ba mẹ nghe và chấm giúp</small>', () => { save.mode = 'tap'; store(); this.uncover(); ok(true); }), btn('link', 'Thoát', () => { this.quit(); home(); ok(false); })));
  }
  pause() {
    if (this.over || !this.on) return; this.freeze(); Ears.close(); hush();
    const list = el('div', 'again'), acts = el('div', 'acts');
    for (const w of [...this.missed.values()].slice(-6)) { const pic = wordImage(w), b = btn('listen', '', () => teach(w, pic.light)); const m = el('small'); m.textContent = meaning(w); if (PICS.has(w.id)) { const i = el('img', 'chippic'); i.src = `img/words/${w.id}.webp`; i.alt = ''; b.append(i); } b.append(pic, m); b.insertAdjacentHTML('beforeend', I.speaker); b.setAttribute('aria-label', 'Listen: ' + w.show); list.append(b); }
    acts.append(btn('big', 'Home<small>Thoát</small>', () => { this.quit(); home(); }), btn('big', 'New map<small>Đổi bản đồ</small>', () => battle()), btn('big go', `${I.play}<span>Go on<small>Chơi tiếp</small></span>`, () => { hush(); this.uncover(); this.on = true; }));
    this.over_('', el('h2', '', 'Paused'), el('p', 'vi', `Con đã bắn ${this.done} xe, đọc đúng ${this.good} từ.${this.missed.size ? ' Bấm để nghe lại:' : ''}`), this.missed.size ? list : null, acts);
  }
  quit() { this.over = true; this.on = false; cancelAnimationFrame(this.raf); Ears.onLost = () => {}; if (this.ask) this.ask.end('gone'); Ears.rest(false); Ears.close(); if (fight === this) fight = null; }
  loop() { let last = performance.now(); const step = (now) => { this.raf = requestAnimationFrame(step); const dt = Math.min(0.05, (now - last) / 1000); last = now; this.t += dt; this.fx(dt); if (this.on) this.tick(dt); this.draw(); }; this.raf = requestAnimationFrame(step); }

  // ---------- Đọc theo ----------
  // Xe địch (hoặc một lớp giáp của trùm) vừa nổ tại (x, y). Trả về true nếu bé đọc đúng
  async read(x, y, why = '') {
    const w = this.nextWord(), box = el('div', 'read'), card = el('div', 'rcard'), pic = wordImage(w, 4), say = el('div', 'say', `<span class="mi">${I.mic}</span><b>Listen!</b><small>Con nghe nhé</small>`), dots = el('div', 'dots', '<i></i><i></i><i></i>');
    const sx = (x - this.cam.x) / this.W + 0.5, sy = (y - this.cam.y) / H + 0.5; card.style.setProperty('--ox', (clamp(sx, 0.05, 0.95) - 0.5) * 100 + 'vw'); card.style.setProperty('--oy', (clamp(sy, 0.05, 0.95) - 0.5) * 100 + 'vh');
    if (why) card.append(el('p', 'vi', why)); const vn = meaning(w), mean = el('div', 'mean'); mean.textContent = vn; const both = [pic, vn && mean].filter(Boolean); if (PICS.has(w.id)) { const duo = el('div', 'duo', `<img class="illus" src="img/words/${w.id}.webp" alt="">`), txt = el('div', 'txt'); txt.append(...both); duo.append(txt); card.append(duo, say, dots); } else card.append(...both, say, dots); box.append(card); this.s.append(box); preload(w); sfx.pop(); await wait(520);
    const tell = (cls, a, b) => { say.className = 'say ' + cls; $('b', say).textContent = a; $('small', say).textContent = b; };
    let ok = false;
    for (let n = 0; n < 3 && !ok && !this.over;) {
      if (!await this.awake()) break;
      tell('', n ? 'Listen again' : 'Listen!', n ? 'Nghe lại nhé' : 'Con nghe nhé'); if (n) await line('more'); if (this.over) break;
      await teach(w, pic.light, n === 1); if (this.over) break;
      if (this.good + this.missed.size < 2 && !n) await line('turn'); if (this.over) break;
      tell('on', 'Your turn!', save.mode === 'mic' ? 'Con đọc to nào' : 'Con đọc to, ba mẹ chấm giúp'); sfx.go(); const r = await this.hearChild(w, say, card); if (this.over) break;
      if (r === 'gone') continue; // micro bị ngắt hoặc rời app: không tính lượt
      ok = r === 'yes'; if (!ok) { $$('i', dots)[n].className = 'x'; n++; sfx.no(); }
    }
    if (this.over) { box.remove(); return false; }
    if (ok) {
      const pts = 15; this.good++; this.gain(pts); this.me.hp = Math.min(this.me.max, this.me.hp + this.me.max * 0.15); this.fix(this.pal.down > 0 ? 0.6 : 0.15); if (save.weak[w.id]) { if (!--save.weak[w.id]) delete save.weak[w.id]; }
      tell('ok', PRAISE[this.good % 3] === 'great' ? 'Great reading!' : PRAISE[this.good % 3] === 'super' ? 'Super!' : 'Amazing!', `+${pts} xu, xe được sửa thêm máu`); card.classList.add('yes'); pic.light('all'); sfx.win(); confetti(); await line(PRAISE[this.good % 3]);
    } else {
      this.gain(3); this.missed.set(w.id, w); save.weak[w.id] = Math.min(3, (save.weak[w.id] || 0) + 1); if (!this.words.some((o) => o.id === w.id)) this.words.splice(Math.min(2, this.words.length), 0, w);
      tell('', 'Good try!', '+3 xu, lát nữa gặp lại từ này'); await line('good');
    }
    store(); await wait(250); box.classList.add('bye'); await wait(200); box.remove(); if (!this.over) this.paint(); return ok;
  }
  // Chờ app hiện trở lại và mở lại micro nếu đã đóng
  async awake() { while (document.hidden && !this.over) await wait(400); if (this.over) return false; if (save.mode === 'mic' && !Ears.isOpen) return this.listen(() => {}); return true; }
  // Một lượt nghe: 'yes' đúng, 'no' sai hoặc hết giờ, 'gone' micro bị ngắt
  hearChild(w, say, card) {
    return new Promise((ok) => {
      let timer = 0, acts = null; const ring = $('.mi', say), limit = 6500;
      const end = (r) => { if (this.ask !== me) return; this.ask = null; clearTimeout(timer); if (acts) acts.remove(); if (save.mode === 'mic') Ears.rest(true); ring.style.setProperty('--v', 0); ok(r); };
      const me = this.ask = { w, ring, end, heard: (t) => { if (!t) return; $('small', say).textContent = `Máy nghe thành “${t}”`; clearTimeout(timer); timer = setTimeout(() => end('no'), 700); } };
      if (save.mode === 'mic') { Ears.rest(false); timer = setTimeout(() => end('no'), limit); return; }
      acts = el('div', 'acts'); acts.append(btn('big', 'Again<small>Đọc lại</small>', () => end('no')), btn('big go', 'Yes!<small>Con đọc đúng</small>', () => end('yes'))); card.append(acts);
    });
  }
  // Các xe vừa nổ xếp hàng: đọc xong từ này mới tới từ khác, rồi chơi tiếp
  async drain() {
    if (this.reading) return; this.reading = true; this.freeze(); this.shells = [];
    await wait(650);
    while (this.kills.length && !this.over) { const k = this.kills.shift(); await this.read(k.x, k.y); }
    this.reading = false; if (this.over) return; if (this.me.hp <= 0) return this.fallen();
    const m = this.most(); if (m > (this.was || 1)) { this.pop(this.me.x, this.me.y - 90, `${m} tanks!`, '#ff8a7a'); sfx.go(); } this.was = m;
    this.on = true; this.gap = Math.max(this.gap, 0.8); for (const f of this.foes) f.wait = Math.max(f.wait, 1.2);
  }
  // Hết máu: không thua. Bé đọc một từ để sửa xe rồi chơi tiếp, và xe địch bớt đông một chút
  async fallen() {
    if (this.over || this.reading) return; this.freeze(); this.reading = true; await wait(900); if (this.over) return;
    const ok = await this.read(this.me.x, this.me.y, 'Con đọc từ này để sửa xe nhé!'); this.reading = false; if (this.over) return;
    this.heat = Math.max(0, this.heat - 6); this.was = this.most(); while (this.foes.filter((f) => !f.boss).length > this.was) { this.foes.splice(this.foes.findIndex((f) => !f.boss), 1); this.out--; }
    this.me.hp = this.me.max * (ok ? 0.8 : 0.5); this.me.dead = false; this.shells = []; this.safe = 3; this.paint(); this.on = true; for (const f of this.foes) f.wait = Math.max(f.wait, 2);
  }

  // ---------- Luật chơi ----------
  tick(dt) {
    const m = this.me; m.wait -= dt; this.gap -= dt; this.think -= dt; this.safe = Math.max(0, (this.safe || 0) - dt);
    // Lái
    let ix = this.stick.x, iy = this.stick.y; const k = this.keys, on = (...n) => n.some((x) => k.has(x));
    if (k.size) { const kx = on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'), ky = on('ArrowDown', 'KeyS') - on('ArrowUp', 'KeyW'), l = Math.hypot(kx, ky); if (l) { ix = kx / l; iy = ky / l; } }
    const mag = Math.min(1, Math.hypot(ix, iy)); let goal = 0;
    if (mag > 0) { const a = Math.atan2(iy, ix); m.dir = toward(m.dir, a, 5.2 * dt); goal = this.spec.speed * mag * Math.max(0, Math.cos(turn(m.dir, a))); }
    m.v += (goal - m.v) * Math.min(1, dt * 7); m.x += Math.cos(m.dir) * m.v * dt; m.y += Math.sin(m.dir) * m.v * dt; this.field.push(m, m.rad); this.track(m, m.v * dt);
    for (const f of this.foes) { const d = Math.hypot(m.x - f.x, m.y - f.y), need = m.rad + f.rad; if (d < need && d > 0.1) { const q = (need - d) / d; m.x += (m.x - f.x) * q * 0.6; m.y += (m.y - f.y) * q * 0.6; f.x -= (m.x - f.x) * q * 0.4; f.y -= (m.y - f.y) * q * 0.4; } }
    // Nòng tự ngắm xe địch gần nhất, ưu tiên xe không bị che
    if (this.think <= 0) {
      this.think = 0.22; this.flow = this.field.flow(m.x, m.y); let best = null, bd = 1e9;
      for (const f of this.foes) { const d = Math.hypot(f.x - m.x, f.y - m.y); f.near = d; f.clear = d < 900 && this.field.sees(f.x, f.y, m.x, m.y); this.pick(f); const s = d + (f.clear ? 0 : 500); if (d < 640 && s < bd) { bd = s; best = f; } } this.mark = best; this.look();
    }
    if (this.mark && this.mark.hp <= 0) this.mark = null;
    let want = m.dir; if (this.mark) { const f = this.mark, d = Math.hypot(f.x - m.x, f.y - m.y) / 820; want = Math.atan2(f.y + (f.vy || 0) * d - m.y, f.x + (f.vx || 0) * d - m.x); }
    m.aim = toward(m.aim, want, 7 * dt);
    if ((this.firing || on('Space', 'Enter')) && m.wait <= 0) { m.wait = this.spec.load; this.shoot(m, m.aim, 820, this.spec.power, true); if (this.tips) { this.shot = true; } }
    if (this.tips && this.shot && mag > 0) { this.tips.forEach((t) => t.remove()); this.tips = null; save.seen = true; store(); }
    // Xe địch ra trận
    if (this.foes.length < this.most() && this.gap <= 0) this.spawn();
    this.buddy(dt); for (const f of this.foes) this.foe(f, dt);
    // Đạn
    for (const s of this.shells) this.fly(s, dt); this.shells = this.shells.filter((s) => s.life > 0);
    // Nhặt đồ
    for (const i of this.items) { const d = Math.hypot(i.x - m.x, i.y - m.y); if (d < 150) { i.x += (m.x - i.x) * dt * 7; i.y += (m.y - i.y) * dt * 7; } if (d < 40) { i.got = true; if (i.kind === 'repair') { m.hp = Math.min(m.max, m.hp + m.max * 0.3); this.pop(m.x, m.y - 50, '+HP'); sfx.go(); } else { const v = i.kind === 'gem' ? 5 : 2; this.gain(v); this.pop(i.x, i.y - 20, '+' + v); sfx.coin(); } this.paint(); } } this.items = this.items.filter((i) => !i.got);
    if (this.kills.length) this.drain(); else if (m.hp <= 0 && !m.dead) { m.dead = true; this.blast(m.x, m.y, 1.3); this.fallen(); }
  }
  spawn() {
    const m = this.me, boss = this.out % BOSS_EVERY === BOSS_EVERY - 1; if (this.foes.some((f) => f.boss) || boss && this.foes.length) return; // trùm ra một mình
    const g = Math.min(5.5, this.heat / 6), roll = Math.random() * (g + 0.6), id = boss ? 8 : roll > 2.3 ? 7 : roll > 0.9 ? 6 : 5, d = FOES[id], hp = Math.round(d.hp * (1 + 0.16 * g));
    const far = (p) => Math.hypot(p[0] - m.x, p[1] - m.y), spots = this.field.open.filter((p) => { const q = far(p); return q > 560 && q < 1050 && !this.foes.some((f) => Math.hypot(f.x - p[0], f.y - p[1]) < 200); });
    const p = spots.length ? spots[Math.floor(Math.random() * spots.length)] : this.field.open[Math.floor(Math.random() * this.field.open.length)], a = Math.atan2(m.y - p[1], m.x - p[0]);
    this.foes.push({ id, x: p[0], y: p[1], dir: a, aim: a, hp, max: hp, power: d.power * (1 + 0.09 * g) * save.foe, speed: d.speed * (1 + 0.04 * g), load: d.load * (1 - 0.04 * g) / Math.sqrt(save.foe), twin: d.twin, skill: d.dodge * Math.min(1, 0.4 + this.heat / 12) * (save.foe < 1 ? 0.5 : save.foe > 1 ? 1.3 : 1), boss, shields: boss ? 2 : 0, wait: 1.6 + Math.random(), kick: 0, hurt: 0, rad: RAD[id], v: 0, born: 0, side: Math.random() < 0.5 ? 1 : -1, near: 999 });
    this.out++; this.gap = 1.6; if (boss) { this.shake = 0.8; sfx.boom(); }
  }
  // ---------- Đồng đội ----------
  // Xe địch nhắm vào bé hoặc đồng đội, ai gần và dễ thấy hơn
  pick(f) {
    const p = this.pal; f.tgt = this.me; f.open = f.clear; if (p.down > 0) return;
    const d = Math.hypot(p.x - f.x, p.y - f.y), see = d < 900 && this.field.sees(f.x, f.y, p.x, p.y); if (d + (see ? 0 : 300) < f.near + (f.clear ? 0 : 300)) { f.tgt = p; f.open = see; }
  }
  look() {
    const p = this.pal; p.mark = null; let bd = 620;
    for (const f of this.foes) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < bd && this.field.sees(p.x, p.y, f.x, f.y)) { bd = d; p.mark = f; } }
  }
  fix(part) { const p = this.pal; if (p.down <= 0 && p.hp >= p.max) return; p.down = 0; p.hp = Math.min(p.max, p.hp + p.max * part); this.pop(p.x, p.y - 56, '+HP', '#8fd0ff'); }
  // Chỗ này xe đứng được không
  free(x, y) { return x > 50 && y > 50 && x < MAP_W - 50 && y < MAP_H - 50 && !this.field.block[Math.floor(y / CELL) * COLS + Math.floor(x / CELL)]; }
  // Quay thân về hướng a rồi chạy; back = được chạy lùi nếu gần hơn. Trả về tốc độ muốn có
  steer(t, a, speed, rate, dt, back = false) { let s = 1; if (back && Math.abs(turn(t.dir, a)) > Math.PI / 2) { a += Math.PI; s = -1; } t.dir = toward(t.dir, a, rate * dt); return s * speed * Math.max(0, Math.cos(turn(t.dir, a))); }
  // Né đạn: thấy đạn sắp trúng thì lách ngang ra khỏi đường đạn. Mỗi viên chỉ xét một lần, theo tỉ lệ skill, nên không phải viên nào cũng né.
  // Trả về hướng lách, hoặc null
  dodge(t, mine, skill, dt) {
    t.slip = (t.slip || 0) - dt; t.rest = (t.rest || 0) - dt; if (t.slip > 0) return t.away; if (t.rest > 0) return null;
    for (const s of this.shells) {
      if (s.mine === mine || s.life <= 0 || s.saw && s.saw.has(t)) continue;
      const c = Math.cos(s.a), n = Math.sin(s.a), dx = t.x - s.x, dy = t.y - s.y, on = dx * c + dy * n, off = dy * c - dx * n; if (on <= 0 || on > s.v * 0.7 || Math.abs(off) > t.rad + 14) continue;
      (s.saw = s.saw || new Set()).add(t); if (Math.random() > skill) continue;
      let k = Math.abs(off) < 8 ? (Math.cos(t.dir) * -n + Math.sin(t.dir) * c >= 0 ? 1 : -1) : Math.sign(off); const ok = (k) => this.free(t.x - n * k * 80, t.y + c * k * 80); if (!ok(k)) { k = -k; if (!ok(k)) continue; }
      t.away = Math.atan2(c * k, -n * k); t.slip = 0.42; t.rest = 1.3; t.slips = (t.slips || 0) + 1; for (let i = 0; i < 4; i++) this.puffs.push({ x: t.x + rand(-20, 20), y: t.y + rand(-20, 20), vx: n * k * 40, vy: -c * k * 40, t: 0, life: rand(0.3, 0.5), r: rand(8, 14), c: '#cfc6b4' }); return t.away;
    }
    return null;
  }
  // Đồng đội chọn chỗ đứng. Bé yếu máu: chắn trước bé. Có địch: đánh vòng sang sườn địch, không chắn đường đạn của bé. Không có địch: đi trước mở đường
  plan() {
    const p = this.pal, m = this.me; let f = null, bd = 760; for (const e of this.foes) { const d = Math.hypot(e.x - m.x, e.y - m.y) - (e.tgt === m && e.open ? 120 : 0); if (d < bd) { bd = d; f = e; } }
    const list = []; p.job = f ? (m.hp < m.max * 0.4 && p.hp > p.max * 0.3 ? 'guard' : 'flank') : 'lead'; p.foe = f;
    if (p.job === 'guard') { const a = Math.atan2(f.y - m.y, f.x - m.x); for (const o of [0, 0.4, -0.4, 0.8, -0.8]) list.push([m.x + Math.cos(a + o) * 125, m.y + Math.sin(a + o) * 125, Math.abs(o) * 120]); }
    else if (p.job === 'flank') {
      const a = Math.atan2(m.y - f.y, m.x - f.x), R = f.boss ? 320 : 250, L = Math.hypot(m.x - f.x, m.y - f.y) || 1;
      for (const o of [0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8]) for (const r of [R, R + 90]) {
        const x = f.x + Math.cos(a + o) * r, y = f.y + Math.sin(a + o) * r, dm = Math.hypot(x - m.x, y - m.y), k = clamp(((x - m.x) * (f.x - m.x) + (y - m.y) * (f.y - m.y)) / L / L, 0, 1), line = Math.hypot(x - m.x - (f.x - m.x) * k, y - m.y - (f.y - m.y) * k);
        list.push([x, y, (dm > 520 ? 500 : dm < 120 ? 250 : 0) + (line < 75 ? 250 : 0) - Math.min(1.35, Math.abs(o)) * 110 + (this.field.sees(x, y, f.x, f.y) ? 0 : 350)]);
      }
    } else { const go = Math.abs(m.v) > 40; for (const o of go ? [0.7, -0.7, 1.1, -1.1, 1.6, -1.6] : [1.57, -1.57, 2.4, -2.4]) list.push([m.x + Math.cos(m.dir + o) * (go ? 190 : 140) + (go ? Math.cos(m.dir) * 60 : 0), m.y + Math.sin(m.dir + o) * (go ? 190 : 140) + (go ? Math.sin(m.dir) * 60 : 0), Math.abs(o) * 30]); }
    let best = null, low = 1e9; for (const [x, y, c] of list) { if (!this.free(x, y)) continue; const s = c + Math.hypot(x - p.x, y - p.y) * 0.8; if (s < low) { low = s; best = [x, y]; } }
    p.slot = best || [m.x, m.y]; p.path = this.field.flow(...p.slot); p.plan = p.job === 'lead' ? 0.5 : rand(0.9, 1.5);
  }
  buddy(dt) {
    const p = this.pal, m = this.me; if (p.down > 0) { p.down -= dt; p.v = 0; if (p.down <= 0) this.fix(0.6); return; }
    p.wait -= dt; p.plan = (p.plan || 0) - dt; if (p.plan <= 0 || p.foe && p.foe.hp <= 0) this.plan();
    const d = Math.hypot(m.x - p.x, m.y - p.y), away = this.dodge(p, true, p.job === 'guard' ? 0.35 : 0.75, dt); let goal = 0;
    if (away !== null) goal = this.steer(p, away, 270, 8, dt, true);
    else if (d < 95) goal = this.steer(p, Math.atan2(p.y - m.y, p.x - m.x + 0.01), this.spec.speed * 0.8, 5, dt, true); // nhường đường cho bé
    else {
      const q = Math.hypot(p.slot[0] - p.x, p.slot[1] - p.y);
      if (q > 34) { const to = q < 170 && this.field.sees(p.x, p.y, ...p.slot) ? p.slot : this.field.next(p.path, p.x, p.y) || p.slot; goal = this.steer(p, Math.atan2(to[1] - p.y, to[0] - p.x), this.spec.speed * (d > 420 ? 1.4 : 1.08) * Math.min(1, q / 80), 4.6, dt, q < 150); }
      else if (p.mark) p.dir = toward(p.dir, Math.atan2(p.mark.y - p.y, p.mark.x - p.x) + (turn(Math.atan2(p.mark.y - p.y, p.mark.x - p.x), p.dir) > 0 ? 1.57 : -1.57), 2 * dt); // quay ngang thân để sẵn sàng né
    }
    p.v += (goal - p.v) * Math.min(1, dt * (away !== null ? 14 : 6)); p.x += Math.cos(p.dir) * p.v * dt; p.y += Math.sin(p.dir) * p.v * dt;
    for (const o of [m, ...this.foes]) { const q = Math.hypot(p.x - o.x, p.y - o.y), need = p.rad + o.rad; if (q < need && q > 0.1) { p.x += (p.x - o.x) / q * (need - q); p.y += (p.y - o.y) / q * (need - q); } }
    this.field.push(p, p.rad); this.track(p, p.v * dt);
    const f = p.mark && p.mark.hp > 0 ? p.mark : null; let want = p.dir; if (f) { const t = Math.hypot(f.x - p.x, f.y - p.y) / 820; want = Math.atan2(f.y + (f.vy || 0) * t - p.y, f.x + (f.vx || 0) * t - p.x); }
    p.aim = toward(p.aim, want, 4 * dt); if (f && p.wait <= 0 && Math.abs(turn(p.aim, want)) < 0.1) { p.wait = this.spec.load * 1.7; this.shoot(p, p.aim, 820, this.spec.power * 0.45, true); }
  }
  foe(f, dt) {
    const p = this.pal, m = f.tgt === p && p.down <= 0 ? p : this.me; f.wait -= dt; f.born += dt; f.kick = Math.max(0, f.kick - dt * 5); const d = Math.hypot(m.x - f.x, m.y - f.y), keep = f.boss ? 330 : 270, face = Math.atan2(m.y - f.y, m.x - f.x);
    const ox = f.x, oy = f.y, away = this.dodge(f, false, f.skill, dt); let goal = 0;
    if (away !== null) goal = this.steer(f, away, f.boss ? 150 : 250, 8, dt, true);
    else if (d > keep || !f.open) { const to = this.flow ? this.field.next(this.flow, f.x, f.y) : [m.x, m.y]; if (to) goal = this.steer(f, Math.atan2(to[1] - f.y, to[0] - f.x), f.speed * (d > 700 ? 1.5 : 1), 2.8, dt); }
    else if (d < 170) goal = this.steer(f, face + Math.PI, f.speed, 2.8, dt, true); // gần quá thì lùi ra
    else if (f.born % 4 < 2.4) { const a = face + Math.PI + f.side * 0.5; goal = this.steer(f, Math.atan2(m.y + Math.sin(a) * keep - f.y, m.x + Math.cos(a) * keep - f.x), f.speed, 2.8, dt, true); } // chạy vòng quanh
    else { f.dir = toward(f.dir, face + (turn(face, f.dir) > 0 ? 1.57 : -1.57), 1.6 * dt); if (f.born % 4 > 3.95) f.side = -f.side; }
    f.v += (goal - f.v) * Math.min(1, dt * (away !== null ? 14 : 5)); f.x += Math.cos(f.dir) * f.v * dt; f.y += Math.sin(f.dir) * f.v * dt;
    for (const o of this.foes) if (o !== f) { const q = Math.hypot(f.x - o.x, f.y - o.y), need = f.rad + o.rad + 8; if (q < need && q > 0.1) { f.x += (f.x - o.x) / q * (need - q) * 0.5; f.y += (f.y - o.y) / q * (need - q) * 0.5; } }
    this.field.push(f, Math.min(40, f.rad)); this.track(f, f.v * dt); f.vx = (f.x - ox) / dt; f.vy = (f.y - oy) / dt; if (Math.abs(f.v) > 40 && Math.hypot(f.vx, f.vy) < 12) { f.stuck = (f.stuck || 0) + dt; if (f.stuck > 0.4) { f.stuck = 0; f.side = -f.side; } }
    const a = Math.atan2(m.y - f.y, m.x - f.x); f.aim = toward(f.aim, f.open || d < 500 ? a : f.dir, 1.9 * dt);
    // Chỉ bắn khi đang ở trong màn hình của bé, để bé không bị trúng đạn từ chỗ không thấy. Tối đa 2 xe bắn cùng lúc, xe khác chờ 1 giây
    if (f.wait <= 0 && f.open && d < 600 && Math.abs(f.x - this.cam.x) < this.W / 2 && Math.abs(f.y - this.cam.y) < H / 2 && Math.abs(turn(f.aim, a)) < 0.14) {
      this.volley = this.volley.filter((q) => this.t - q < 1); if (this.volley.length >= 2) return; this.volley.push(this.t);
      f.wait = f.load * rand(0.9, 1.25); const e = rand(-0.11, 0.11); if (f.twin) for (const s of [-1, 1]) this.shoot(f, f.aim + e, 400, f.power, false, s * 8); else this.shoot(f, f.aim + e, f.boss ? 340 : 400, f.power, false);
    }
  }
  shoot(t, a, v, power, mine, side = 0) {
    const l = gunLen(t.id) + 4, x = t.x + Math.cos(a) * l - Math.sin(a) * side, y = t.y + Math.sin(a) * l + Math.cos(a) * side; t.kick = 1;
    this.shells.push({ x: t.x + Math.cos(a) * t.rad * 0.7 - Math.sin(a) * side, y: t.y + Math.sin(a) * t.rad * 0.7 + Math.cos(a) * side, a, v, power, mine, life: mine ? 0.95 : 1.9, big: t.boss ? 1.9 : t === this.me ? 1.15 : 1 });
    this.puffs.push({ x, y, t: 0, life: 0.13, r: t.boss ? 40 : 24, flash: true, a }); for (let i = 0; i < 4; i++) this.puffs.push({ x, y, vx: Math.cos(a) * rand(20, 90) + rand(-20, 20), vy: Math.sin(a) * rand(20, 90) + rand(-20, 20), t: 0, life: rand(0.3, 0.6), r: rand(7, 13), c: '#d9d4c8' });
    if (t === this.me) sfx.shoot(); else sfx.enemy(); if (t === this.me) this.shake = Math.max(this.shake, 0.12);
  }
  fly(s, dt) {
    s.life -= dt; const n = Math.ceil(s.v * dt / 14);
    for (let i = 0; i < n && s.life > 0; i++) {
      s.x += Math.cos(s.a) * s.v * dt / n; s.y += Math.sin(s.a) * s.v * dt / n; if (s.x < 0 || s.y < 0 || s.x > MAP_W || s.y > MAP_H) { s.life = 0; return; }
      const o = this.field.things.find((t) => t.stop && gapTo(t, s.x, s.y) < 4); if (o) { s.life = 0; this.spark(s.x, s.y, '#ffd98a', 6); if (o.hp && --o.hp <= 0) this.smash(o); else sfx.tick(); return; }
      if (s.mine) { const f = this.foes.find((f) => Math.hypot(f.x - s.x, f.y - s.y) < f.rad + 5); if (f) { s.life = 0; this.hit(f, s.power, s.x, s.y); return; } }
      else if (Math.hypot(this.me.x - s.x, this.me.y - s.y) < this.me.rad) { s.life = 0; if (this.safe) return; this.me.hp -= s.power; this.me.hurt = 1; this.shake = 0.45; sfx.hurt(); this.spark(s.x, s.y, '#ff9d6b', 9); this.pop(this.me.x, this.me.y - 46, '-' + Math.round(s.power), '#ff8a7a'); this.paint(); return; }
      else if (this.pal.down <= 0 && Math.hypot(this.pal.x - s.x, this.pal.y - s.y) < this.pal.rad) { const p = this.pal; s.life = 0; p.hp -= s.power; p.hurt = 1; sfx.clang(); this.spark(s.x, s.y, '#9fd4ff', 8); if (p.hp <= 0) { p.hp = 0; p.down = 15; this.blast(p.x, p.y, 0.8); this.pop(p.x, p.y - 60, 'Fix me!', '#8fd0ff'); } return; } // hỏng thì đợi 15 giây, hoặc bé đọc đúng là sửa ngay
    }
  }
  smash(o) {
    this.field.things.splice(this.field.things.indexOf(o), 1); this.field.cells(); this.drawMini(true);
    this.chips(o.x, o.y, o.kind === 'brick' ? ['#b8583a', '#8f3f28'] : o.kind === 'barrel' ? ['#c93a2b', '#555'] : ['#b07a3c', '#7d5226'], 10);
    if (o.bomb) { this.blast(o.x, o.y, 1); for (const f of [...this.foes]) if (Math.hypot(f.x - o.x, f.y - o.y) < 150) this.hit(f, 40, f.x, f.y); if (!this.safe && Math.hypot(this.me.x - o.x, this.me.y - o.y) < 120) { this.me.hp -= 8; this.me.hurt = 1; this.paint(); } } else sfx.crack();
    if (o.kind === 'crate') this.items.push({ kind: Math.random() < 0.2 ? 'repair' : Math.random() < 0.3 ? 'gem' : 'coin', x: o.x, y: o.y, t: 0 });
  }
  hit(f, power, x, y) {
    if (f.hp <= 0) return; f.hp -= power; f.hurt = 1; this.spark(x, y, '#fff1b0', 8); sfx.clang(); this.pop(f.x, f.y - f.rad - 14, Math.round(power), '#ffe28a');
    if (f.shields && f.hp <= f.max * f.shields / 3) { f.hp = f.max * f.shields / 3; f.shields--; this.blast(f.x, f.y, 0.9); this.pop(f.x, f.y - 90, 'Armor down!'); this.kills.push({ x: f.x, y: f.y }); return; } // vỡ một lớp giáp của trùm: cũng đọc một từ
    if (f.hp > 0) return;
    this.foes.splice(this.foes.indexOf(f), 1); this.done++; this.heat++; if (this.done > save.best) save.best = this.done; this.blast(f.x, f.y, f.boss ? 2 : 1.2); this.scars.push({ x: f.x, y: f.y, r: f.rad * 1.6 }); this.kills.push({ x: f.x, y: f.y });
    for (let i = 0; i < (f.boss ? 9 : 3); i++) this.items.push({ kind: f.boss || f.id === 7 && !i ? 'gem' : 'coin', x: f.x + rand(-50, 50), y: f.y + rand(-50, 50), t: 0 }); this.paint();
  }

  // ---------- Hiệu ứng ----------
  pop(x, y, text, c = '#ffd13b') { this.pops.push({ x, y, text, c, t: 0 }); }
  spark(x, y, c, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), v = rand(60, 260); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(3, 6), c, t: 0, life: rand(0.15, 0.4), r: a, vr: 0 }); } }
  chips(x, y, cs, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), v = rand(60, 240); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(7, 15), c: cs[i % cs.length], t: 0, life: rand(0.4, 0.8), r: a, vr: rand(-9, 9) }); } }
  blast(x, y, k) {
    sfx.boom(); this.shake = Math.max(this.shake, 0.7 * k); this.puffs.push({ x, y, t: 0, life: 0.3, r: 95 * k, ring: true });
    for (let i = 0; i < 16; i++) { const a = rand(0, 6.28), v = rand(20, 150) * k; this.puffs.push({ x: x + rand(-14, 14), y: y + rand(-14, 14), vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: -rand(0, 0.08), life: rand(0.35, 0.75), r: rand(18, 36) * k, c: ['#fff3b0', '#ffc13b', '#ff8a24', '#e2502a'][i % 4] }); }
    for (let i = 0; i < 8; i++) this.puffs.push({ x, y, vx: rand(-50, 50), vy: rand(-70, 20), t: -rand(0.1, 0.35), life: rand(0.8, 1.5), r: rand(20, 40) * k, c: '#4a4744' }); this.chips(x, y, ['#3a3a40', '#6b6b72', '#ffb03b'], 14);
  }
  track(t, d) { t.roll = (t.roll || 0) + Math.abs(d); if (t.roll < 13) return; t.roll = 0; this.marks.push({ x: t.x, y: t.y, a: t.dir, w: t.rad * 0.55, t: 0 }); if (this.marks.length > 240) this.marks.shift(); }
  fx(dt) {
    const m = this.me; m.kick = Math.max(0, m.kick - dt * 6); m.hurt = Math.max(0, m.hurt - dt * 4); const p = this.pal; p.kick = Math.max(0, p.kick - dt * 6); p.hurt = Math.max(0, p.hurt - dt * 4); if (p.down > 0 && Math.random() < dt * 7) this.puffs.push({ x: p.x + rand(-12, 12), y: p.y - 6, vx: rand(-12, 12), vy: -45, t: 0, life: rand(0.8, 1.3), r: rand(12, 22), c: '#55504c' }); this.shake = Math.max(0, this.shake - dt * 1.8); for (const f of this.foes) f.hurt = Math.max(0, f.hurt - dt * 5);
    for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; b.r += b.vr * dt; } this.bits = this.bits.filter((b) => b.t < b.life);
    for (const p of this.puffs) { p.t += dt; if (p.t > 0 && p.vx) { p.x += p.vx * dt; p.y += p.vy * dt; } } this.puffs = this.puffs.filter((p) => p.t < p.life);
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter((p) => p.t < 0.9); for (const k of this.marks) k.t += dt; this.marks = this.marks.filter((k) => k.t < 9); for (const i of this.items) i.t += dt; if (this.scars.length > 14) this.scars.shift();
    // Máy quay chạy theo xe, nhìn trước một chút về hướng đang đi
    const tx = clamp(m.x + Math.cos(m.dir) * m.v * 0.35, this.W / 2, MAP_W - this.W / 2), ty = clamp(m.y + Math.sin(m.dir) * m.v * 0.3, H / 2, MAP_H - H / 2), q = Math.min(1, dt * 4.5); this.cam.x += (tx - this.cam.x) * q; this.cam.y += (ty - this.cam.y) * q; this.cam.x = clamp(this.cam.x, this.W / 2, MAP_W - this.W / 2); this.cam.y = clamp(this.cam.y, H / 2, MAP_H - H / 2);
    if ((this.mt = (this.mt || 0) + dt) > 0.15) { this.mt = 0; this.drawMini(); }
  }
  draw() {
    const g = this.g, W = this.W, m = this.me, x0 = this.cam.x - W / 2, y0 = this.cam.y - H / 2; if (!g || !this.ground) return;
    const s = this.shake * 9, ox = rand(-s, s), oy = rand(-s, s); g.setTransform(this.k, 0, 0, this.k, (-x0 + ox) * this.k, (-y0 + oy) * this.k); g.imageSmoothingEnabled = true;
    this.field.drawGround(g, this.ground, x0 - 12, y0 - 12, W + 24, H + 24);
    const seen = (o, r) => o.x > x0 - r && o.x < x0 + W + r && o.y > y0 - r && o.y < y0 + H + r;
    g.fillStyle = '#1a1510'; for (const k of this.marks) if (seen(k, 40)) { g.globalAlpha = 0.2 * Math.min(1, (9 - k.t) / 4); g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.fillRect(-3, -k.w - 5, 7, 10); g.fillRect(-3, k.w - 5, 7, 10); g.restore(); } g.globalAlpha = 1;
    for (const c of this.scars) if (seen(c, 120)) { const q = g.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.r); q.addColorStop(0, '#120c08cc'); q.addColorStop(1, '#120c0800'); g.fillStyle = q; g.beginPath(); g.arc(c.x, c.y, c.r, 0, 7); g.fill(); }
    const thing = (o) => { g.fillStyle = 'rgba(0,0,0,.24)'; g.beginPath(); g.ellipse(o.x + 7, o.y + 10, o.dw * 0.47, o.dh * 0.46, 0, 0, 7); g.fill(); const im = IMG[o.img]; if (o.flip) { g.save(); g.translate(o.x, o.y); g.scale(-1, 1); g.drawImage(im, -o.dw / 2, -o.dh / 2, o.dw, o.dh); g.restore(); } else g.drawImage(im, o.x - o.dw / 2, o.y - o.dh / 2, o.dw, o.dh); };
    for (const o of this.field.things) if (!o.top && seen(o, 130)) thing(o);
    for (const i of this.items) if (seen(i, 40)) { const im = IMG[i.kind], z = i.kind === 'coin' ? 32 : i.kind === 'gem' ? 34 : 50, w = i.kind === 'coin' ? z * Math.abs(Math.cos(i.t * 3)) + 2 : z, y = i.y + Math.sin(i.t * 4) * 3; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(i.x, i.y + z / 2, z * 0.4, 5, 0, 0, 7); g.fill(); g.drawImage(im, i.x - w / 2, y - z * im.height / im.width / 2, w, z * im.height / im.width); }
    // Xe
    const tank = (t) => { g.fillStyle = 'rgba(0,0,0,.3)'; g.save(); g.translate(t.x + 6, t.y + 9); g.rotate(t.dir); g.beginPath(); g.ellipse(0, 0, t.rad * 1.75, t.rad * 0.85, 0, 0, 7); g.fill(); g.restore(); const j = t.hurt ? Math.sin(this.t * 70) * 3 * t.hurt : 0; if (t.born < 0.4) g.globalAlpha = t.born / 0.4; drawTank(g, t.id, t.x + j, t.y, t.dir, t.aim, t.kick); if (t === m) drawFlag(g, t.id, t.x + j, t.y, t.dir, this.flag, this.t, clamp(Math.abs(t.v) / this.spec.speed, 0, 1)); g.globalAlpha = 1; };
    for (const f of this.foes) if (seen(f, 150)) tank(f);
    const p = this.pal; if (seen(p, 150)) {
      g.strokeStyle = p.down > 0 ? 'rgba(160,170,180,.5)' : 'rgba(90,184,255,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 66, 0, 7); g.stroke(); g.save(); if (p.down > 0) g.filter = 'brightness(.5)'; tank(p); g.restore();
      const y = p.y - 84; g.fillStyle = '#1a1c22'; g.fillRect(p.x - 38, y - 3, 76, 12); g.fillStyle = p.down > 0 ? '#9aa4ae' : '#5ab8ff'; g.fillRect(p.x - 35, y, 70 * (p.down > 0 ? 1 - p.down / 15 : clamp(p.hp / p.max, 0, 1)), 6);
    }
    if (!m.dead) { if (!this.safe || Math.sin(this.t * 22) > -0.3) tank(m); g.strokeStyle = 'rgba(120,255,140,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(m.x, m.y, 70, 0, 7); g.stroke(); }
    if (this.mark && this.on) { const f = this.mark, r = f.rad + 20 + Math.sin(this.t * 6) * 3; g.strokeStyle = '#ff4a3d'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; g.beginPath(); g.arc(f.x, f.y, r, a - 0.35, a + 0.35); g.stroke(); } }
    for (const q of this.shells) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(q.big, q.big); g.fillStyle = q.mine ? 'rgba(255,214,110,.4)' : 'rgba(255,90,60,.4)'; g.beginPath(); g.ellipse(-14, 0, 17, 4, 0, 0, 7); g.fill(); g.fillStyle = q.mine ? '#3a3223' : '#5b1712'; g.beginPath(); g.roundRect(-9, -5, 20, 10, [2, 6, 6, 2]); g.fill(); g.fillStyle = q.mine ? '#ffd35a' : '#ff5a45'; g.beginPath(); g.roundRect(-7, -3, 16, 6, [1, 4, 4, 1]); g.fill(); g.restore(); }
    for (const o of this.field.things) if (o.top && seen(o, 130)) { const hide = Math.hypot(o.x - m.x, o.y - m.y) < o.dw * 0.55 || Math.hypot(o.x - p.x, o.y - p.y) < o.dw * 0.5 || this.foes.some((f) => Math.hypot(o.x - f.x, o.y - f.y) < o.dw * 0.5); if (hide) g.globalAlpha = 0.62; thing(o); g.globalAlpha = 1; }
    for (const f of this.foes) if (seen(f, 150) && (f.hp < f.max || f.boss)) { const w = f.boss ? 170 : 74, y = f.y - f.rad - 34; g.fillStyle = '#1a1c22'; g.fillRect(f.x - w / 2 - 3, y - 3, w + 6, 14); g.fillStyle = f.hp / f.max > 0.4 ? '#ff5a45' : '#ffb02e'; g.fillRect(f.x - w / 2, y, w * clamp(f.hp / f.max, 0, 1), 8); if (f.boss) { g.fillStyle = '#1a1c22'; for (const q of [1, 2]) g.fillRect(f.x - w / 2 + w * q / 3 - 1.5, y, 3, 8); } }
    for (const p of this.puffs) { if (p.t < 0 || !seen(p, 120)) continue; const u = p.t / p.life; if (p.ring) { g.globalAlpha = 1 - u; g.strokeStyle = '#fff0b8'; g.lineWidth = 10 * (1 - u) + 1; g.beginPath(); g.arc(p.x, p.y, p.r * (0.3 + u), 0, 7); g.stroke(); } else if (p.flash) { g.globalAlpha = 1 - u * 0.6; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = '#ff9a2e'; g.beginPath(); g.ellipse(p.r * 0.5, 0, p.r, p.r * 0.45, 0, 0, 7); g.fill(); g.fillStyle = '#fff3b8'; g.beginPath(); g.ellipse(p.r * 0.3, 0, p.r * 0.6, p.r * 0.26, 0, 0, 7); g.fill(); g.restore(); } else { g.globalAlpha = (1 - u) * 0.9; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (0.5 + u * 0.7), 0, 7); g.fill(); } } g.globalAlpha = 1;
    for (const b of this.bits) { g.save(); g.globalAlpha = clamp((b.life - b.t) * 5, 0, 1); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 2, b.s, b.s); g.restore(); }
    g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '800 26px "Be Vietnam Pro", sans-serif'; for (const p of this.pops) { g.globalAlpha = clamp((0.9 - p.t) * 4, 0, 1); g.lineWidth = 6; g.strokeStyle = '#1a1c22'; g.fillStyle = p.c; const y = p.y - p.t * 46; g.strokeText(p.text, p.x, y); g.fillText(p.text, p.x, y); } g.globalAlpha = 1;
    // Mũi tên chỉ xe địch ngoài màn hình
    if (this.on) for (const f of this.foes) { const dx = f.x - this.cam.x, dy = f.y - this.cam.y; if (Math.abs(dx) < W / 2 - 20 && Math.abs(dy) < H / 2 - 20) continue; const q = Math.min((W / 2 - 66) / Math.abs(dx || 1), (H / 2 - 92) / Math.abs(dy || 1)), a = Math.atan2(dy, dx), b = 1 + Math.sin(this.t * 6) * 0.1; g.save(); g.translate(this.cam.x + dx * q, this.cam.y + dy * q); g.rotate(a); g.scale(b, b); g.fillStyle = '#1a1c22'; g.beginPath(); g.moveTo(34, 0); g.lineTo(-20, -25); g.lineTo(-9, 0); g.lineTo(-20, 25); g.fill(); g.fillStyle = f.boss ? '#b45cff' : '#ff4a3d'; g.beginPath(); g.moveTo(25, 0); g.lineTo(-13, -17); g.lineTo(-4, 0); g.lineTo(-13, 17); g.fill(); g.restore(); }
  }
  drawMini(all = false) {
    const c = this.mini; if (!c || !this.ground) return; const k = c.width / MAP_W;
    if (all || !this.mbg) { const b = this.mbg = document.createElement('canvas'); b.width = c.width; b.height = c.height; const q = b.getContext('2d'); q.scale(k, k); this.field.drawGround(q, this.ground, 0, 0, MAP_W, MAP_H); for (const o of this.field.things) if (o.solid) { q.fillStyle = o.kind === 'tree' ? '#1f5a2a' : '#3b3a3a'; q.beginPath(); q.arc(o.x, o.y, Math.max(26, o.hw), 0, 7); q.fill(); } }
    const g = c.getContext('2d'); g.drawImage(this.mbg, 0, 0); const dot = (t, r, col) => { g.fillStyle = '#111'; g.beginPath(); g.arc(t.x * k, t.y * k, r + 2.5, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(t.x * k, t.y * k, r, 0, 7); g.fill(); };
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; g.strokeRect((this.cam.x - this.W / 2) * k, (this.cam.y - H / 2) * k, this.W * k, H * k); for (const f of this.foes) dot(f, f.boss ? 10 : 6, f.boss ? '#b45cff' : '#ff4a3d'); dot(this.pal, 6, this.pal.down > 0 ? '#9aa4ae' : '#5ab8ff'); dot(this.me, 7, '#7dff8f');
  }

}

// ---------- Bàn phím (máy tính), xoay máy, rời app ----------
addEventListener('keydown', (e) => { if (!fight || !fight.on) return; if (/^(Arrow|Key[WASD]|Space|Enter)/.test(e.code)) { fight.keys.add(e.code); e.preventDefault(); } if (e.code === 'Escape') fight.pause(); });
addEventListener('keyup', (e) => fight && fight.keys.delete(e.code));
addEventListener('resize', () => { if (fight && fight.cv) fight.size(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden || !fight) return; if (fight.on) fight.pause(); else if (fight.reading) { hush(); Ears.close(); if (fight.ask) fight.ask.end('gone'); } });
