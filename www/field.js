'use strict';
/* Bản đồ: rộng 3200 x 1800 (khoảng 5 màn hình). Nền ghép từ một tấm hình lật gương bốn lần nên đường sá nối liền nhau.
   Cây, đá, nhà… xếp theo số "hạt giống" của từng màn: mỗi màn một kiểu, chơi lại vẫn đúng kiểu đó. */
const MAP_W = 3200, MAP_H = 1800, TILE_W = 1600, TILE_H = 900, CELL = 80, COLS = 40, ROWS = 23;

// Đường đi trên tấm nền, theo toạ độ 560 x 315: đoạn thẳng [[x,y],[x,y]…] hoặc vòng tròn {c:[x,y], r}
const ROADS = {
  '1a': [[[0, 157], [560, 157]], [[185, 0], [185, 315]]], '1b': [[[0, 145], [200, 145], [250, 190], [330, 240], [560, 250]], [[310, 0], [370, 40], [430, 70], [480, 120], [560, 140]]],
  '2a': [[[0, 222], [560, 222]], [[372, 0], [372, 315]]], '2b': [[[0, 152], [560, 152]], [[280, 0], [280, 315]]],
  '3a': [[[0, 157], [560, 157]], [[372, 157], [372, 315]]], '3b': [[[50, 0], [80, 45], [200, 75], [290, 130], [390, 170], [560, 155]]],
  '4a': [[[0, 158], [560, 158]], [[372, 0], [372, 315]]], '4b': [{ c: [280, 157], r: 98 }, [[0, 10], [180, 110]], [[380, 210], [560, 310]]],
  '5a': [[[0, 157], [560, 157]], [[185, 0], [185, 315]], [[372, 0], [372, 315]]], '5b': [{ c: [280, 157], r: 82 }, [[0, 157], [560, 157]], [[280, 0], [280, 315]]],
  '6a': [[[0, 157], [560, 157]], [[372, 157], [372, 315]]], '6b': [[[0, 157], [560, 157]], [[280, 0], [280, 315]]],
};
/* Vật trên bản đồ. size = bề ngang khi vẽ; body = phần cứng: [nửa ngang, nửa dọc, bo] (không có thì xe chạy qua được);
   stop = chặn đạn; hp = số phát bắn thì vỡ; top = vẽ đè lên xe */
const THINGS = {
  tree: { size: 136, body: [0, 0, 34], top: true }, rock: { size: 112, body: [0, 0, 46], stop: true },
  crate: { size: 66, body: [30, 30, 2], stop: true, hp: 1 }, barrel: { size: 42, body: [18, 28, 2], stop: true, hp: 1, bomb: true }, brick: { size: 68, body: [32, 33, 1], stop: true, hp: 2 },
  sandbag: { size: 104, body: [48, 24, 2], stop: true }, log: { size: 112, body: [48, 26, 2], stop: true }, bush: { size: 86, top: true }, house: { size: 190, body: [88, 84, 4], stop: true }, bunker: { size: 176, body: [82, 68, 4], stop: true }, wreck: { size: 122, body: [0, 0, 48], stop: true },
};
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const segDist = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
// Khoảng cách từ một điểm tới mép vật cứng (âm = ở trong)
const gapTo = (o, x, y) => Math.hypot(Math.max(0, Math.abs(x - o.x) - o.hw), Math.max(0, Math.abs(y - o.y) - o.hh)) - o.r;

class Field {
  constructor(w, seed) {
    const r = this.r = rng(seed * 7919 + w * 104729); this.w = w; this.key = w + (seed % 2 ? 'a' : 'b'); this.fx = r() < 0.5 ? 1 : 0; this.fy = r() < 0.5 ? 1 : 0;
    this.things = []; this.open = []; this.start = this.pickStart(); this.build(); this.cells();
  }
  // Điểm trên bản đồ -> khoảng cách tới đường gần nhất (đơn vị bản đồ)
  roadGap(x, y) {
    const i = Math.min(1, Math.floor(x / TILE_W)), j = Math.min(1, Math.floor(y / TILE_H)); let u = (x - i * TILE_W) / TILE_W * 560, v = (y - j * TILE_H) / TILE_H * 315; if ((i + this.fx) % 2) u = 560 - u; if ((j + this.fy) % 2) v = 315 - v;
    return Math.min(...ROADS[this.key].map((p) => (p.c ? Math.abs(Math.hypot(u - p.c[0], v - p.c[1]) - p.r) : Math.min(...p.slice(1).map((b, k) => segDist(u, v, p[k], b)))))) * TILE_W / 560;
  }
  pickStart() { let best = null, d0 = 1e9; for (let x = 400; x < MAP_W - 400; x += 40) for (let y = 300; y < MAP_H - 300; y += 40) if (this.roadGap(x, y) < 25) { const d = Math.hypot(x - MAP_W * 0.4, y - MAP_H / 2); if (d < d0) { d0 = d; best = { x, y }; } } return best || { x: MAP_W / 2, y: MAP_H / 2 }; }
  add(kind, x, y, force = false) {
    const k = THINGS[kind], img = kind === 'tree' || kind === 'rock' ? kind + this.w : kind, a = ART.thing[img], b = k.body || [0, 0, 30], reach = Math.max(b[0], b[1]) + b[2];
    const size = kind === 'rock' && this.w === 5 ? 104 : k.size * (kind === 'tree' ? 0.9 + this.r() * 0.3 : 1), o = { kind, img, x, y, dw: size, dh: size * a.h / a.w, hw: b[0], hh: b[1], r: b[2], solid: !!k.body, stop: !!k.stop, hp: k.hp || 0, bomb: k.bomb, top: k.top, flip: this.r() < 0.5 && kind !== 'house' };
    if (kind === 'rock' && this.w === 5) Object.assign(o, { hw: 48, hh: 26, r: 2 }); // thành phố: rào bê tông thay cho đá
    if (x < reach + 20 || y < reach + 20 || x > MAP_W - reach - 20 || y > MAP_H - reach - 20) return null;
    if (Math.hypot(x - this.start.x, y - this.start.y) < 230 + reach || this.roadGap(x, y) < 78 + (k.body ? Math.min(b[0], b[1]) + b[2] : 0)) return null;
    // Hoặc sát nhau, hoặc chừa lối đủ cho xe chạy qua
    if (!force && this.things.some((t) => Math.hypot(t.x - x, t.y - y) < (t.hw + t.r + reach) * 0.92)) return null;
    this.things.push(o); return o;
  }
  build() {
    const r = this.r, at = (a, b) => a + r() * (b - a), spots = [], W = this.w;
    const make = {
      wood: (x, y) => { const n = 4 + Math.floor(r() * 5); for (let i = 0; i < n * 3; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 190; if (this.things.filter((t) => t.kind === 'tree' && Math.hypot(t.x - x, t.y - y) < 260).length < n) this.add('tree', x + Math.cos(a) * d, y + Math.sin(a) * d); } for (let i = 0; i < 3; i++) if (W !== 6 && W !== 5) this.add('bush', x + at(-210, 210), y + at(-190, 190)); },
      rocks: (x, y) => { this.add('rock', x, y); this.add('rock', x + at(85, 110), y + at(-50, 60)); if (r() < 0.6) this.add('rock', x - at(20, 70), y + at(95, 120)); },
      wall: (x, y) => { const n = 3 + Math.floor(r() * 4), up = r() < 0.5; for (let i = 0; i < n; i++) this.add('brick', x + (up ? 0 : i * 67), y + (up ? i * 68 : 0), true); if (r() < 0.6) this.add('brick', x + (up ? 67 : 0), y + (up ? 0 : 68), true); this.add('barrel', x + (up ? -90 : 30), y + (up ? 60 : -95)); },
      farm: (x, y) => { this.add('house', x, y); this.add('crate', x + 150, y - 40); this.add('crate', x + 150, y + 30, true); this.add('barrel', x - 135, y + 40); this.add('tree', x - 180, y - 110); if (r() < 0.5) this.add('house', x + at(260, 300), y + at(-60, 90)); },
      camp: (x, y) => { this.add('bunker', x, y); this.add('sandbag', x - 60, y + 135); this.add('sandbag', x + 50, y + 135, true); this.add('barrel', x + 135, y - 30); this.add('crate', x - 140, y - 20); },
      yard: (x, y) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (r() < 0.75) this.add('crate', x + i * 68, y + j * 68, true); this.add('barrel', x + 240, y + 20); this.add('barrel', x + 285, y + 24, true); },
      junk: (x, y) => { this.add('wreck', x, y); this.add(r() < 0.5 ? 'log' : 'rock', x + at(120, 160), y + at(-60, 70)); },
      logs: (x, y) => { this.add('log', x, y); this.add('log', x + at(-20, 40), y + 80); this.add('bush', x + 130, y + 10); },
    };
    const mix = { 1: 'wood wood rocks farm farm wall logs yard camp', 2: 'wood wood rocks rocks rocks camp junk wall yard', 3: 'wood wood wood rocks camp camp wall yard farm', 4: 'wood wood wood wood rocks rocks logs junk camp', 5: 'wood farm farm rocks rocks wall wall yard junk', 6: 'wood wood rocks rocks rocks junk junk camp wall' }[W].split(' ');
    let deck = [];
    for (let i = 0; i < 900 && spots.length < 30; i++) {
      const x = at(120, MAP_W - 160), y = at(110, MAP_H - 150); if (this.roadGap(x, y) < 130 || spots.some((s) => Math.hypot(s[0] - x, s[1] - y) < 330)) continue;
      if (!deck.length) deck = mix.map((m) => [r(), m]).sort((a, b) => a[0] - b[0]).map((m) => m[1]);
      spots.push([x, y]); make[deck.pop()](x, y);
    }
    for (let i = 0; i < 40; i++) this.add(r() < 0.55 && W !== 6 && W !== 5 ? 'bush' : 'tree', at(70, MAP_W - 70), at(70, MAP_H - 70));
  }
  solids() { return this.things.filter((t) => t.solid); }
  // Lưới ô 80: ô nào xe đi được; loại các ô bị vây kín
  cells() {
    this.block = new Uint8Array(COLS * ROWS); const s = this.solids();
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const x = c * CELL + 40, y = r * CELL + 40; if (y > MAP_H - 30 || s.some((o) => gapTo(o, x, y) < 34)) this.block[r * COLS + c] = 1; }
    const f = this.flow(this.start.x, this.start.y); this.open = []; f.forEach((d, i) => { if (d < 1e6) this.open.push([(i % COLS) * CELL + 40, Math.floor(i / COLS) * CELL + 40]); });
  }
  // Số bước từ mọi ô tới điểm (x, y): xe địch cứ đi về ô có số nhỏ hơn
  flow(x, y) {
    const d = new Float64Array(COLS * ROWS).fill(1e9), at = (px, py) => Math.max(0, Math.min(ROWS - 1, Math.floor(py / CELL))) * COLS + Math.max(0, Math.min(COLS - 1, Math.floor(px / CELL)));
    let s = at(x, y); if (this.block[s]) { let b = 1e9; for (let i = 0; i < COLS * ROWS; i++) if (!this.block[i]) { const q = Math.hypot(i % COLS * CELL + 40 - x, Math.floor(i / COLS) * CELL + 40 - y); if (q < b) { b = q; s = i; } } }
    const q = [s]; d[s] = 0;
    for (let k = 0; k < q.length; k++) { const i = q[k], c = i % COLS, r = (i - c) / COLS; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr, n = nr * COLS + nc; if (nc >= 0 && nr >= 0 && nc < COLS && nr < ROWS && !this.block[n] && d[n] > d[i] + 1) { d[n] = d[i] + 1; q.push(n); } } }
    return d;
  }
  // Nước đi kế tiếp trên lưới (đi chéo được nếu hai ô bên không bị chặn)
  next(flow, x, y) {
    const c = Math.floor(x / CELL), r = Math.floor(y / CELL); let best = null, bd = 1e9;
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) { const nc = c + dc, nr = r + dr, n = nr * COLS + nc; if (!dc && !dr || nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || this.block[n] || dc && dr && (this.block[r * COLS + nc] || this.block[nr * COLS + c])) continue; const v = flow[n] + (dc && dr ? 0.4 : 0); if (v < bd) { bd = v; best = [nc * CELL + 40, nr * CELL + 40]; } }
    return best;
  }
  sees(x0, y0, x1, y1) { const s = this.things.filter((t) => t.stop), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 22); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (s.some((o) => gapTo(o, x, y) < 5)) return false; } return true; }
  // Đẩy một vật tròn ra khỏi vật cứng và mép bản đồ
  push(b, rad) {
    for (const o of this.things) {
      if (!o.solid) continue; const dx = b.x - o.x, dy = b.y - o.y, ex = Math.max(-o.hw, Math.min(o.hw, dx)), ey = Math.max(-o.hh, Math.min(o.hh, dy)), nx = dx - ex, ny = dy - ey, d = Math.hypot(nx, ny), need = rad + o.r;
      if (d >= need) continue; if (d > 0.01) { b.x = o.x + ex + nx / d * need; b.y = o.y + ey + ny / d * need; } else if (o.hw - Math.abs(dx) < o.hh - Math.abs(dy)) b.x = o.x + Math.sign(dx || 1) * (o.hw + need); else b.y = o.y + Math.sign(dy || 1) * (o.hh + need);
    }
    b.x = Math.max(rad + 6, Math.min(MAP_W - rad - 6, b.x)); b.y = Math.max(rad + 6, Math.min(MAP_H - rad - 6, b.y));
  }
  drawGround(g, im, cx, cy, W, H) {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * TILE_W, y = j * TILE_H; if (x > cx + W || x + TILE_W < cx || y > cy + H || y + TILE_H < cy) continue;
      const mx = (i + this.fx) % 2, my = (j + this.fy) % 2; g.save(); g.translate(mx ? x + TILE_W : x, my ? y + TILE_H : y); g.scale(mx ? -1 : 1, my ? -1 : 1); g.drawImage(im, -0.5, -0.5, TILE_W + 1, TILE_H + 1); g.restore();
    }
  }
}
if (typeof module !== 'undefined') module.exports = { Field };
