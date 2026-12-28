'use strict';
/* Các màn hình ngoài trận đấu: trang đầu, nhà xe, góc phụ huynh */
const app = $('#app'); let screenId = '';
function show(id, ...kids) { screenId = id; hush(); const s = el('div', 'screen ' + id); s.append(...kids.filter(Boolean)); app.replaceChildren(s); return s; }
const coins = () => el('div', 'coins', `${I.coin}<b>${save.coins}</b>`);
const bg = (k) => { const d = el('div', 'bg'); d.style.backgroundImage = `url(img/ground${k}.webp)`; return d; };
const jolt = (b) => { sfx.no(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); };
// Cách viết của một nhóm âm, dạng khối chữ: a_e, ai, ay…
const teamWord = (t) => word(t.includes('_') ? `${t[0]}=${{ a: 'ay', i: 'igh', o: 'oa', u: 'oo' }[t[0]]}|e=` : t);

let news = null; // bản cập nhật đang chờ
// Nút về danh sách trò chơi, chỉ có khi game nằm trong app gộp English Town
const gamesBtn = () => { if (!native || !native.menu) return null; const b = btn('round games', '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3.500" y="3.500" width="7.500" height="7.500" rx="2.200"/><rect x="13" y="3.500" width="7.500" height="7.500" rx="2.200"/><rect x="3.500" y="13" width="7.500" height="7.500" rx="2.200"/><rect x="13" y="13" width="7.500" height="7.500" rx="2.200"/></svg>', () => native.menu()); b.setAttribute('aria-label', 'Các trò chơi'); return b; };
function home() {
  Ears.close();
  const title = el('div', 'title'); for (const w of ['t|a|n|k', 't|al|k']) title.append(wordImage(word(w)));
  const t = btn('hometank', '', () => { line('tank'); t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); }); t.append(tankPic(save.tank, undefined, undefined, flagStage())); t.setAttribute('aria-label', 'My tank');
  const row = el('div', 'homebtns');
  row.append(btn('big garage', 'Garage<small>Nâng cấp xe</small>', () => garage()), btn('big go', `${I.play}<span>Play<small>Chơi</small></span>`, () => battle()));
  show('home', bg('1a'), el('div', 'vig'), title, t, row, coins(), hold(btn('round parent', I.gear, () => {}), settings), gamesBtn(), el('div', 'holdtip', 'Phụ huynh: giữ nút'), news && btn('news', 'Có bản mới. Cập nhật', () => native.installUpdate()));
}
// Nút dành cho phụ huynh: giữ một giây
function hold(b, fn) { let t = 0; b.setAttribute('aria-label', 'Phụ huynh: giữ để mở'); b.onclick = null; b.onpointerdown = () => { b.classList.add('on'); t = setTimeout(() => { b.classList.remove('on'); fn(); }, 900); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { clearTimeout(t); b.classList.remove('on'); }; return b; }

// Từ ba mẹ tự nhập. Có thể kèm nghĩa trong ngoặc: ship (con tàu)
const customMean = (id) => { const m = [...save.custom.matchAll(/([a-z']+)\s*\(([^)]*)\)/gi)].find((x) => x[1].toLowerCase() === id); return m && m[2].trim(); };
const meaning = (w) => customMean(w.id) || (Object.hasOwn(MEAN, w.id) ? MEAN[w.id] : '');
const customPool = () => [...new Map(save.custom.replace(/\([^)]*(\)|$)/g, ' ').split(/[\s,;]+/).filter((w) => /^[a-z']+$/i.test(w)).map((w) => [w.toLowerCase(), splitWord(w)])).values()];

function garage(at = save.tank) {
  const t = TANKS[at - 1], own = save.owned.includes(at), can = save.coins >= t.price, stage = el('div', 'podium' + (own ? '' : ' dim') + (own && flagStage(at) ? ' flagged' : '')), info = el('div', 'tinfo', `<h2>${t.name}<small>${t.vi}</small></h2>`); stage.append(tankPic(at, undefined, undefined, own ? flagStage(at) : 0));
  const top = TANKS[TANKS.length - 1], meter = (n, v, m) => `<div class="meter"><span>${n}</span><b><i style="width:${Math.round(v / m * 100)}%"></i></b></div>`;
  info.insertAdjacentHTML('beforeend', meter('Giáp', t.hp, top.hp) + meter('Pháo', t.power, top.power) + meter('Tốc độ', t.speed - 100, top.speed - 100));
  info.append(own ? btn('big go' + (save.tank === at ? ' used' : ''), save.tank === at ? 'My tank<small>Đang dùng</small>' : 'Use it<small>Dùng xe này</small>', () => { save.tank = at; store(); garage(at); })
    : btn('big buy' + (can ? '' : ' poor'), `<span class="cost">${I.coin}${t.price}</span><small>${can ? 'Mua xe này' : `Cần thêm ${t.price - save.coins} xu`}</small>`, (b) => { if (!can) return jolt(b); save.coins -= t.price; save.owned.push(at); save.tank = at; store(); garage(at); sfx.win(); line('newtank'); $('.podium').classList.add('new'); confetti(); }));
  const ups = el('div', 'ups', '<h3>Upgrade<small>Dùng cho mọi xe</small></h3>');
  for (const p of PARTS) {
    const n = save.parts[p.id], cost = PART_COST[n], ok = cost <= save.coins;
    ups.append(btn('up' + (cost === undefined ? ' full' : ok ? '' : ' poor'), `<span>${p.name}<small>${p.vi}</small></span><em>${PART_COST.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</em><b>${cost === undefined ? 'MAX' : I.coin + cost}</b>`, (b) => { if (!ok) return jolt(b); save.coins -= cost; save.parts[p.id]++; store(); garage(at); sfx.win(); line('stronger'); }));
  }
  const row = el('div', 'tanks');
  for (const x of TANKS) { const b = btn('tcard' + (x.id === at ? ' at' : '') + (save.owned.includes(x.id) ? '' : ' shut'), '', () => garage(x.id)); b.setAttribute('aria-label', x.name); b.append(tankPic(x.id)); if (!save.owned.includes(x.id)) b.append(el('span', 'price', I.coin + x.price)); row.append(b); }
  const bar = el('div', 'bar'); bar.append(btn('round', I.back, home), el('h1', '', 'Garage<small>Đọc đúng để kiếm xu, đổi xe mạnh hơn</small>'), coins());
  // Màu cờ đuôi xe: bấm là đổi ngay. Chưa có cờ thì chỉ cách để có
  const left = el('div', 'gleft'), flags = el('div', 'flags'); left.append(stage, own && flagStage(at) ? flags : el('p', 'flagtip', own ? 'Nâng cấp xe để có cờ ở đuôi xe' : 'Mua xe này là có cờ ở đuôi xe'));
  FLAGS.forEach(([name, col], i) => { const b = btn('flag' + (save.flag === i ? ' on' : ''), '', () => { save.flag = i; store(); garage(at); }); b.style.background = col; b.setAttribute('aria-label', name + ' flag'); b.setAttribute('aria-pressed', save.flag === i); flags.append(b); });
  const mid = el('div', 'gmid'); mid.append(left, info, ups); show('garage', bg('5a'), el('div', 'vig'), bar, mid, row);
}
function confetti() { const s = $('.screen'); for (let i = 0; i < 36; i++) { const c = el('i', 'conf'); c.style.cssText = `left:${rand(5, 95)}%;background:${Object.values(HUES)[i % 26]};animation-delay:${rand(0, 0.5)}s;--x:${rand(-80, 80)}px;--r:${rand(-500, 500)}deg`; s.append(c); setTimeout(() => c.remove(), 3200); } }

// ---------- Góc phụ huynh ----------
let vocab = null;
const loadVocab = () => vocab = vocab || fetch('vocab.txt').then((r) => r.text()).then((t) => new Set(t.split('\n'))).catch(() => { vocab = null; return null; });
function settings() {
  const box = el('div', 'panel');
  const pick = (title, note, key, opts) => { const d = el('div', 'opt', `<h3>${title}</h3>`), r = el('div', 'seg'); for (const [v, n] of opts) r.append(btn(save[key] === v ? 'on' : '', n, () => { save[key] = v; store(); settings(); })); d.append(r, el('p', '', typeof note === 'function' ? note(save[key]) : note)); return d; };
  const less = el('div', 'opt wide', '<h3>Bài đang học</h3>'), chips = el('div', 'chips');
  for (const l of LESSONS) { const on = !save.off.includes(l.id), b = btn('chip' + (on ? ' on' : ''), `<span>${l.name}</span>`, () => { if (on && save.off.length >= LESSONS.length - 1) return jolt(b); save.off = on ? [...save.off, l.id] : save.off.filter((x) => x !== l.id); store(); settings(); }); b.append(...(l.show ? l.show.map((id) => { const i = el('img', 'chippic'); i.src = `img/words/${id}.webp`; i.alt = ''; return i; }) : l.teams.map((t) => wordImage(teamWord(t))))); b.setAttribute('aria-pressed', on); chips.append(b); }
  less.append(chips, el('p', '', 'Bấm để bật hoặc tắt. Từ trong game lấy ngẫu nhiên từ các bài đang bật.'));
  const words = el('div', 'opt wide', '<h3>Bài của con (tự nhập từ)</h3>'), area = el('textarea'), msg = el('p', '', 'Gõ các từ cách nhau bằng dấu cách, từ 2 từ trở lên. Muốn hiện nghĩa thì ghi trong ngoặc sau từ: ship (con tàu). Rồi chọn “Bài của con” ở mục Từ để chơi.');
  area.value = save.custom; area.spellcheck = false; area.placeholder = 'ship (con tàu) shop (cửa hàng)…';
  area.oninput = async () => {
    save.custom = area.value.slice(0, 2000); store(); const list = customPool(), v = await loadVocab(), bad = v ? list.filter((w) => !v.has(w.id)).map((w) => w.show) : [];
    msg.textContent = bad.length ? `Máy không biết từ: ${bad.join(', ')}. Máy không chấm được các từ này, hãy bỏ đi.` : `${list.length} từ.`; msg.className = bad.length ? 'warn' : '';
  };
  words.append(area, msg);
  const weak = Object.keys(save.weak), hard = el('div', 'opt', `<h3>Từ con đọc chưa chắc</h3><p>${weak.length ? weak.map((id) => { const m = meaning({ id }); return id.replaceAll('_', ' ') + (m ? ` (${m.replace(/[<&]/g, '')})` : ''); }).join('; ') + '. Game sẽ cho con gặp lại các từ này nhiều hơn.' : 'Chưa có từ nào.'}</p>`);
  const up = el('div', 'opt', '<h3>Phiên bản</h3>'), st = el('p', 'upd', (native && native.version ? native.version() : 'web')); if (native && native.checkUpdate) up.append(btn('pill', news ? 'Cập nhật ngay' : 'Kiểm tra bản mới', () => (news ? native.installUpdate() : native.checkUpdate()))); up.append(st);
  const reset = el('div', 'opt', '<h3>Chơi lại từ đầu</h3>'); let sure = false;
  reset.append(btn('pill', 'Xoá xu và xe', (b) => { if (!sure) { sure = true; b.textContent = 'Bấm lần nữa để xoá hết'; return; } Object.assign(save, JSON.parse(JSON.stringify(FRESH))); store(); home(); }));
  box.append(
    pick('Độ kỹ khi nghe', (v) => ({ easy: 'Phát âm gần đúng là được. Hợp lúc bé mới học bài.', normal: 'Phải đọc đúng từ đang hiện.', strict: 'So với mọi từ trong tất cả các bài, phải đọc thật rõ. Khó, máy hay bỏ sót.' }[v]), 'level', [['easy', 'Dễ'], ['normal', 'Vừa'], ['strict', 'Kỹ']]),
    pick('Xe địch', 'Mỗi lần chơi bắt đầu với 1 xe, khó dần, đông nhất là 7 xe. Chọn Hiền thì xe bắn nhẹ hơn và đông lên chậm hơn.', 'foe', [[0.5, 'Hiền'], [1, 'Vừa'], [1.6, 'Dữ']]),
    pick('Giọng đọc mẫu', 'Giọng Anh giống Alphablocks. Giọng Mỹ đọc rõ âm r.', 'voice', [['uk', 'Anh'], ['us', 'Mỹ']]),
    pick('Cách chấm', (v) => (v === 'mic' ? 'Máy nghe bé đọc rồi chấm. Tiếng của bé chỉ xử lý trong máy.' : 'Không dùng micro: bé đọc to, ba mẹ bấm đúng hoặc đọc lại.'), 'mode', [['mic', 'Máy nghe'], ['tap', 'Ba mẹ chấm']]),
    pick('Từ để chơi', customPool().length >= 2 ? 'Bài của con là các từ ba mẹ tự nhập ở dưới.' : 'Muốn dùng Bài của con thì nhập từ ở dưới trước.', 'source', [['all', 'Bài đang học'], ['own', 'Bài của con']]), less, hard, up, words, reset);
  const bar = el('div', 'bar'); bar.append(btn('round', I.back, home), el('h1', '', 'Góc phụ huynh'));
  const top = screenId === 'settings' ? $('.panel').scrollTop : 0; show('settings', bar, box); box.scrollTop = top;
}
window.onNativeUpdate = (r) => {
  const st = $('.upd'), say = { checking: 'Đang kiểm tra…', latest: 'Đang là bản mới nhất.', available: `Có bản mới ${r.name || ''}. ${r.notes || ''}`, downloading: `Đang tải ${r.progress || 0}%`, installing: 'Đang cài…', handoff: 'Bấm Cài đặt ở bảng vừa hiện.', failed: r.message, error: r.message || 'Chưa được, hãy thử lại.' }[r.state];
  if (r.state === 'available') { news = r; if (screenId === 'home') home(); }
  if (st && say) st.textContent = say; const n = $('.news'); if (n && say && r.state !== 'available') n.textContent = say;
};
window.onBack = () => { if (fight) { if (fight.on) fight.pause(); else if (!fight.reading) { fight.quit(); home(); } return true; } if (screenId === 'home') return false; home(); return true; };
document.addEventListener('contextmenu', (e) => e.preventDefault());
ready.then(home);
