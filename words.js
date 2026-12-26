'use strict';
/* Từ vựng lấy từ các tờ bài học của bé, và các màn chơi.
   Dấu | tách từng âm. "c=s" nghĩa là viết c, đọc /s/. "e=" là chữ câm. Âm có sẵn trong tools/make-voices.mjs (CON, VOW). */
const SOUNDS = {
  a_e: 'f|a=ay|c=s|e= t|a=ay|p|e= c|a=ay|v|e= g|a=ay|m|e= f|l|a=ay|m|e= c|a=ay|k|e= c|a=ay|g=j|e= f|r|a=ay|m|e=',
  ai: 'ch|ai|n p|ai|l m|ai|l p|ai|n|t n|ai|l s|ai|l b|r|ai|n s|n|ai|l',
  ay: 'd|ay p|r|ay r|ay h|ay p|l|ay t|r|ay s|ay c|l|ay',
  ee: 'wh|ee|l ch|ee|s=z|e= b|ee t|r|ee qu|ee|n f|ee|t s|ee|d|s=z b|ee|t',
  ea: 'l|ea|f t|ea b|ea|d s|ea|l p|ea|ch m|ea|t ea|t b|ea|n|s=z',
  ey: 'k|ey t|ur|k|ey v|a|ll|ey h|o=u|n|ey m|o=u|n|k|ey m|o=u|n|ey j|er|s=z|ey ch|i|m|n|ey',
  i_e: 'p|i=igh|p|e= l|i=igh|m|e= f|i=igh|r=er|e= m|i=igh|c=s|e= k|i=igh|t|e= kn|i=igh|f|e= t|i=igh|r=er|e= h|i=igh|v|e=',
  ie: 'd|ie f|r|ie|d p|ie t|ie f|r|ie|s=z t|ie|d p|o|t|p|ie f|l|ie|s=z',
  igh: 's|igh|t n|igh|t l|igh|t|n|ing b|r|igh|t h|igh l|igh|t th|igh kn|igh|t',
  o_e: 'b|o=oa|n|e= r|o=oa|s=z|e= r|o=oa|p|e= h|o=oa|l|e= c|o=oa|n|e= g|l|o=oa|b|e= v|o=oa|t|e= r|o=oa|b|e=',
  oa: 'b|oa|t t|oa|s|t s|oa|p c|oa|l r|oa|d m|oa|t c|oa|ch c|oa|t',
  ow: 'b|ow b|l|ow s|n|ow b|ow|l m|ow g|l|ow g|r|ow c|r|ow',
  u_e: 'c|u=yoo|b|e= p|r|u=oo|n|e=|s=z f|l|u=oo|t|e= d|u=uu|n|e= t|u=uu|b|e= m|u=yoo|l|e=',
  ue: 'b|l|ue t|i|ss=sh|ue f|ue=yoo|l c|l|ue s|t|a|t=ch|ue g|l|ue',
  ui: 'j|ui|c=s|e= f|r|ui|t s|w|i|m|s|ui|t b|r|ui|s=z|e= c|r|ui|s=z|e= s|ui|t',
  ar: 'c|ar b|ar f|ar p|ar|t h|ar|d s|t|ar|t ar|m j|ar d|ar|k f|ar|m M|ar|k s|t|ar y|ar|d s|p|ar|k y|ar|n',
  or: 'c|or|n f|or or b|or|n n|or|th h|or|se t|or|n sh|or|t s|t|or|y=ee s|or|t s|t|or|m f|or|ce h|or|n f|or|m Y|or|k',
  er: 'h|er v|er|b h|er|d p|er|m f|er|n t|er|m B|er|t p|er|ch g=j|er|m c|l|er|k j|er|k s|t|er|n p|er s|er|ve n|er|ve',
  ir: 'b|ir|d g|ir|l f|ir|s|t th|ir|d s|ir sh|ir|t d|ir|t b|ir|th f|ir|m s|t|ir s|k|ir|t wh|ir|l th|ir|s|t t|w|ir|l f|l|ir|t',
  ur: 'n|ur|se t|ur|n f|ur h|ur|t ch|ur|ch p|ur|se b|ur|s|t b|ur|n c|ur|ve c|ur|b ur|ge c|ur|l s|ur|f b|l|ur b|ur|n|t',
};
// Chữ -> âm khi không ghi rõ
const SOUND = { c: 'k', ck: 'k', se: 's', ce: 's', ss: 's', ve: 'v', ge: 'j', dge: 'j', wh: 'w', kn: 'n', ph: 'f', ff: 'f', ll: 'l', zz: 'z', tch: 'ch', qu: 'k+w', ir: 'er', ur: 'er', ai: 'ay', ea: 'ee', ey: 'ee', ie: 'igh', ow: 'oa', ue: 'oo', ui: 'oo' };
const word = (seg) => {
  const cut = seg.split('|').map((p) => { const [t, s] = p.split('='), k = t.toLowerCase(); return [t, s === undefined ? SOUND[k] || k : s]; });
  return { parts: cut.map((p) => p[0]), snd: cut.map((p) => p[1]), show: cut.map((p) => p[0]).join(''), id: cut.map((p) => p[0]).join('').toLowerCase() };
};
const LIST = Object.fromEntries(Object.entries(SOUNDS).map(([k, v]) => [k, v.split(' ').map(word)]));
const ALL = Object.values(LIST).flat();
const LONG = ['ay', 'ee', 'igh', 'oa', 'oo', 'yoo', 'uu', 'ar', 'or', 'er'];
// Khối "đinh" của bài: nguyên âm dài, nguyên âm + r, và chữ e câm đi kèm
const isTeam = (w, i) => LONG.includes(w.snd[i]) && !['r', 'y'].includes(w.parts[i]) || w.parts[i] === 'e' && w.snd[i] === '';

// Tách một từ bất kỳ (phụ huynh tự nhập) thành các âm
const CHUNK = /igh|tch|dge|ar|or|er|ir|ur|sh|ch|th|wh|ph|ck|ng|qu|ee|ea|ai|ay|oa|oo|ow|ou|oi|oy|ue|ui|ie|ey|ll|ss|ff|zz|(?:se|ve|ce|ge)$|[a-z']/gi;
const splitWord = (w) => { const known = ALL.find((x) => x.id === w.toLowerCase()); return known || word((w.match(CHUNK) || [w]).join('|')); };

// Mỗi âm một ký hiệu, để so hai từ có gần giống nhau không
const PHON = { ay: 'A', ee: 'I', igh: 'Y', oa: 'O', oo: 'U', yoo: 'U', uu: 'U', ar: 'R', or: 'W', er: 'E', sh: 'S', ch: 'C', th: 'T', 'k+w': 'q', ing: 'N', ng: 'N' };
const phon = (w) => w.snd.map((s) => PHON[s] || s).join('');
const KIN = ['fvTs', 'bp', 'dtT', 'gk', 'mnN', 'sSCjz', 'lwr', 'yj'];
const kin = (a, b) => KIN.some((g) => g.includes(a) && g.includes(b));
function soundsLike(a, b) {
  const x = phon(a), y = phon(b);
  if (x === y) return true;
  if (x.length === y.length) { const d = [...x].map((c, i) => [c, y[i]]).filter(([p, q]) => p !== q); return d.length === 1 && kin(...d[0]); }
  const [s, l] = x.length < y.length ? [x, y] : [y, x];
  return l.length - s.length === 1 && s.length >= 2 && (l.startsWith(s) || [...l].some((_, i) => l.slice(0, i) + l.slice(i + 1) === s));
}

// Các nhóm bài trong tờ học của bé. teams = các cách viết của cùng một âm
const LESSONS = [
  { id: 'A', name: 'Long A', teams: ['a_e', 'ai', 'ay'] }, { id: 'E', name: 'Long E', teams: ['ee', 'ea', 'ey'] }, { id: 'I', name: 'Long I', teams: ['i_e', 'ie', 'igh'] },
  { id: 'O', name: 'Long O', teams: ['o_e', 'oa', 'ow'] }, { id: 'U', name: 'Long U', teams: ['u_e', 'ue', 'ui'] }, { id: 'R', name: 'R vowels', teams: ['ar', 'or', 'er', 'ir', 'ur'] },
];
// Sáu vùng bản đồ, mỗi vùng hai nền; cây, đá, nhà xếp ngẫu nhiên mỗi lần chơi
const LANDS = ['Green Valley', 'Desert', 'Snow Base', 'Jungle', 'City', 'Lava Land'];
/* Một lần chơi bắt đầu dễ rồi khó dần theo số xe đã bắn: STEPS[i] = bắn được chừng này xe thì có thêm một chiếc ra cùng lúc.
   Cứ BOSS_EVERY xe thì có một xe trùm. */
const STEPS = [0, 6, 15, 27], BOSS_EVERY = 12;

// Xe của bé: dựng theo bốn mẫu xe ba mẹ gửi. hp = máu, power = sức bắn, speed = tốc độ, load = giây nạp đạn
const TANKS = [
  { id: 1, name: 'T-72', vi: 'Xe xanh lá', price: 0, hp: 100, power: 20, speed: 175, load: 0.75 },
  { id: 2, name: 'Ariete', vi: 'Xe xanh ô liu', price: 400, hp: 130, power: 26, speed: 190, load: 0.68 },
  { id: 3, name: 'T-90MS', vi: 'Xe rằn ri', price: 1000, hp: 165, power: 34, speed: 205, load: 0.6 },
  { id: 4, name: 'M1 Abrams', vi: 'Xe thép xám', price: 2000, hp: 210, power: 44, speed: 215, load: 0.52 },
];
// Nâng cấp chung cho mọi xe, mỗi loại 5 bậc
const PARTS = [
  { id: 'gun', name: 'Gun', vi: 'Bắn mạnh hơn', add: 0.15 }, { id: 'armor', name: 'Armor', vi: 'Giáp dày hơn', add: 0.15 }, { id: 'engine', name: 'Engine', vi: 'Chạy nhanh hơn', add: 0.07 },
];
const PART_COST = [60, 120, 220, 360, 550];

// Câu thoại thu sẵn: tên file -> nội dung
const LINES = { go: "Let's go! Find the enemy tanks!", listen: 'Listen!', turn: 'Your turn!', more: 'Listen again.', great: 'Great reading!', super: 'Super!', wow: 'Wow! Amazing!', good: 'Good try!', boss: 'Uh oh! A giant tank is coming!', win: 'You did it! Well done!', again: "Good try! Let's play again!", newtank: 'Yay! A new tank!', tank: 'I am your tank. Drive me, and shoot!', stronger: 'Now I am stronger!' };

if (typeof module !== 'undefined') module.exports = { ALL, LINES, LIST, LESSONS, soundsLike, phon, splitWord };
