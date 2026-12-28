'use strict';
/* Từ vựng lấy từ các tờ bài học của bé, bảng từ cuối sách Tiếng Anh 1 (book1…book4, có hình ở www/img/words), và các màn chơi.
   Dấu | tách từng âm. "c=s" nghĩa là viết c, đọc /s/. "e=" là chữ câm. Âm có sẵn trong tools/make-voices.mjs (CON, VOW).
   "_" là khoảng trống giữa hai chữ (teddy bear). "k+s" là hai âm liền nhau. */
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
  // Bảng từ (Glossary) trong sách của bé: Unit 1-4, 5-8, 9-12, 13-16
  book1: 'b|a=aw|ll b|i=igh|k|e= b|oo=ook|k c|a=ay|k|e= c|ar c|a|t c|u|p a|pp=p|le=l b|a|g c|a|n h|a|t d|e|s|k d|o|g d|oor=or d|u|ck',
  book2: 'ch|i|ck|e=i|n ch|i|p|s f|i|sh f|i|sh|_=|a|n|d|_=|ch|i|p|s m|i|l|k b|e|ll p|e|n p|e|n|c=s|il=l r|e|d g|ar|d|en=n g|a=ay|t|e= g|ir|l g|oa|t h|air h|a|n|d h|ea=e|d h|or|se',
  book3: 'c|l|o|ck f|i=igh|v|e= f|our=or l|o|ck m|o|p o=w+u|n|e= p|o|t th|r|ee t|wo=oo m|o=u|n|k|ey m|a|n|g|o=oa m|o=u|th=dh|er m|ou=ow2|se b|u|s r|u|n s|u|n t|r|u|ck l|a=ay|k|e= l|ea|f l|e|m|o=uh|n',
  book4: 'b|a=uh|n|a=ah|n|a=uh n|oo|d|le=l|s=z n|u|t t|e|dd|y=ee|_=|b|ear=air t|i=igh|g|er t|o|p t|ur|t|le=l f|a=ay|c=s|e= f|a=aa|th=dh|er f|oo=ook|t f|oo=ook|t|b|a=aw|ll eigh=ay|t n|i=igh|n|e= s|e|v|en=n s|i|x t|e|n w|a=o|sh w|a=aw|t|er w|i|n|d|ow',
};
// Chữ -> âm khi không ghi rõ
const SOUND = { c: 'k', ck: 'k', se: 's', ce: 's', ss: 's', ve: 'v', ge: 'j', dge: 'j', wh: 'w', kn: 'n', ph: 'f', ff: 'f', ll: 'l', zz: 'z', tch: 'ch', qu: 'k+w', x: 'k+s', pp: 'p', dd: 'd', tt: 't', nn: 'n', ir: 'er', ur: 'er', ai: 'ay', ea: 'ee', ey: 'ee', ie: 'igh', ow: 'oa', ue: 'oo', ui: 'oo' };
const word = (seg) => {
  const cut = seg.split('|').map((p) => { const [t, s] = p.split('='), k = t.toLowerCase(); return [t, s === undefined ? SOUND[k] || k : s]; });
  return { parts: cut.map((p) => p[0]), snd: cut.map((p) => p[1]), show: cut.map((p) => p[0]).join('').replaceAll('_', ' '), id: cut.map((p) => p[0]).join('').toLowerCase() };
};
const LIST = Object.fromEntries(Object.entries(SOUNDS).map(([k, v]) => [k, v.split(' ').map(word)]));
// Từ có trong cả tờ bài học lẫn bảng từ (cake, car, leaf…) dùng chung một bản
const ALL = [...new Map(Object.values(LIST).flat().reverse().map((w) => [w.id, w])).values()].reverse();
for (const k in LIST) LIST[k] = LIST[k].map((w) => ALL.find((x) => x.id === w.id));
const BOOK = ['book1', 'book2', 'book3', 'book4'], NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
// Từ có hình minh hoạ
const PICS = new Set(BOOK.flatMap((k) => LIST[k].map((w) => w.id)));
const LONG = ['ay', 'ee', 'igh', 'oa', 'oo', 'yoo', 'uu', 'ar', 'or', 'er'];
// Khối "đinh" của bài: nguyên âm dài, nguyên âm + r, và chữ e câm đi kèm
const isTeam = (w, i) => LONG.includes(w.snd[i]) && !['r', 'y'].includes(w.parts[i]) || w.parts[i] === 'e' && w.snd[i] === '';

// Nghĩa tiếng Việt, hiện dưới từ khi bé đọc
const MEAN = {
  face: 'mặt', tape: 'băng dính', cave: 'hang động', game: 'trò chơi', flame: 'ngọn lửa', cake: 'cái bánh', cage: 'cái lồng', frame: 'khung hình',
  chain: 'dây xích', pail: 'cái xô', mail: 'thư', paint: 'sơn, vẽ màu', nail: 'cái đinh, móng tay', sail: 'cánh buồm', brain: 'bộ não', snail: 'con ốc sên',
  day: 'ngày', pray: 'cầu nguyện', ray: 'tia nắng', hay: 'cỏ khô', play: 'chơi', tray: 'cái khay', say: 'nói', clay: 'đất sét',
  wheel: 'bánh xe', cheese: 'phô mai', bee: 'con ong', tree: 'cái cây', queen: 'nữ hoàng', feet: 'bàn chân', seeds: 'hạt giống', beet: 'củ dền',
  leaf: 'lá cây', tea: 'trà', bead: 'hạt cườm', seal: 'con hải cẩu', peach: 'quả đào', meat: 'thịt', eat: 'ăn', beans: 'hạt đậu',
  key: 'chìa khoá', turkey: 'con gà tây', valley: 'thung lũng', honey: 'mật ong', monkey: 'con khỉ', money: 'tiền', jersey: 'áo thể thao', chimney: 'ống khói',
  pipe: 'cái ống', lime: 'quả chanh xanh', fire: 'lửa', mice: 'những con chuột', kite: 'con diều', knife: 'con dao', tire: 'lốp xe', hive: 'tổ ong',
  die: 'chết', fried: 'được chiên, rán', pie: 'bánh nướng', tie: 'cà vạt', fries: 'khoai tây chiên', tied: 'đã buộc', potpie: 'bánh nướng nhân thịt', flies: 'những con ruồi',
  sight: 'cảnh, tầm nhìn', night: 'ban đêm', lightning: 'tia chớp', bright: 'sáng chói', high: 'cao', light: 'ánh sáng, đèn', thigh: 'đùi', knight: 'hiệp sĩ',
  bone: 'khúc xương', rose: 'hoa hồng', rope: 'dây thừng', hole: 'cái lỗ', cone: 'hình nón', globe: 'quả địa cầu', vote: 'bỏ phiếu', robe: 'áo choàng',
  boat: 'con thuyền', toast: 'bánh mì nướng', soap: 'xà phòng', coal: 'than đá', road: 'con đường', moat: 'hào nước quanh lâu đài', coach: 'huấn luyện viên', coat: 'áo khoác',
  bow: 'cái nơ', blow: 'thổi', snow: 'tuyết', bowl: 'cái bát', mow: 'cắt cỏ', glow: 'phát sáng', grow: 'lớn lên', crow: 'con quạ',
  cube: 'khối vuông', prunes: 'mận khô', flute: 'cây sáo', dune: 'đồi cát', tube: 'cái ống, tuýp', mule: 'con la',
  blue: 'màu xanh dương', tissue: 'khăn giấy', fuel: 'nhiên liệu', clue: 'manh mối', statue: 'bức tượng', glue: 'keo dán',
  juice: 'nước ép', fruit: 'trái cây', swimsuit: 'đồ bơi', bruise: 'vết bầm', cruise: 'chuyến đi tàu biển', suit: 'bộ com lê',
  car: 'xe ô tô', bar: 'thanh, quầy bar', far: 'xa', part: 'một phần', hard: 'cứng, khó', start: 'bắt đầu', arm: 'cánh tay', jar: 'cái lọ', dark: 'tối', farm: 'nông trại', mark: 'dấu, điểm số', star: 'ngôi sao', yard: 'cái sân', spark: 'tia lửa', yarn: 'cuộn len',
  corn: 'ngô, bắp', for: 'cho, dành cho', or: 'hoặc', born: 'được sinh ra', north: 'phía bắc', horse: 'con ngựa', torn: 'bị rách', short: 'ngắn, thấp', story: 'câu chuyện', sort: 'phân loại', storm: 'cơn bão', force: 'sức mạnh, lực', horn: 'cái sừng, cái còi', form: 'hình dạng, mẫu đơn', york: 'York, tên một thành phố',
  her: 'cô ấy, của cô ấy', verb: 'động từ', herd: 'đàn gia súc', perm: 'tóc uốn xoăn', fern: 'cây dương xỉ', term: 'học kỳ', bert: 'Bert, tên một bạn trai', perch: 'đậu trên cành', germ: 'vi trùng', clerk: 'nhân viên văn phòng', jerk: 'giật mạnh', stern: 'nghiêm khắc', per: 'mỗi, trên mỗi', serve: 'phục vụ', nerve: 'dây thần kinh',
  bird: 'con chim', girl: 'cô bé', first: 'đầu tiên', third: 'thứ ba', sir: 'thưa ông, thưa ngài', shirt: 'áo sơ mi', dirt: 'đất bẩn', birth: 'sự ra đời', firm: 'chắc chắn', stir: 'khuấy', skirt: 'chân váy', whirl: 'xoay tít', thirst: 'cơn khát', twirl: 'xoay tròn', flirt: 'trêu đùa, tán tỉnh',
  nurse: 'y tá', turn: 'rẽ, xoay', fur: 'bộ lông thú', hurt: 'đau', church: 'nhà thờ', purse: 'ví, túi xách', burst: 'nổ tung', burn: 'đốt, cháy', curve: 'đường cong', curb: 'lề đường', urge: 'thúc giục', curl: 'lọn tóc xoăn', surf: 'lướt sóng', blur: 'mờ, nhoè', burnt: 'bị cháy',
  // Theo bảng từ trong sách
  apple: 'quả táo', bag: 'cái túi', ball: 'quả bóng', banana: 'quả chuối', bell: 'cái chuông', bike: 'xe đạp', book: 'quyển sách', bus: 'xe ô tô buýt', can: 'lon đồ uống', cat: 'con mèo', chicken: 'thịt gà', chips: 'khoai tây chiên', clock: 'cái đồng hồ', cup: 'cái chén', desk: 'cái bàn học sinh', dog: 'con chó', door: 'cửa ra vào', duck: 'con vịt', eight: 'tám (8)', father: 'bố', fish: 'cá', fish_and_chips: 'món cá tẩm bột và khoai tây chiên', five: 'năm (5)', foot: 'bàn chân', football: 'bóng đá, quả bóng đá', four: 'bốn (4)', garden: 'khu vườn', gate: 'cổng ra vào', goat: 'con dê', hair: 'tóc', hand: 'bàn tay', hat: 'cái mũ', head: 'đầu', lake: 'hồ nước', lemon: 'quả chanh', lock: 'ổ khoá', milk: 'sữa', mango: 'quả xoài', mop: 'cây lau nhà', mother: 'mẹ', mouse: 'con chuột', nine: 'chín (9)', noodles: 'mì', nut: 'hạt lạc', one: 'một (1)', pen: 'bút mực', pencil: 'bút chì', pot: 'cái nồi', red: 'màu đỏ', run: 'chạy', seven: 'bảy (7)', six: 'sáu (6)', sun: 'mặt trời', teddy_bear: 'con gấu bông', ten: 'mười (10)', three: 'ba (3)', tiger: 'con hổ', top: 'con quay', truck: 'ô tô tải', turtle: 'con rùa', two: 'hai (2)', wash: 'lau, rửa', water: 'nước', window: 'cửa sổ',
};

// Tách một từ bất kỳ (phụ huynh tự nhập) thành các âm
const CHUNK = /igh|tch|dge|ar|or|er|ir|ur|sh|ch|th|wh|ph|ck|ng|qu|ee|ea|ai|ay|oa|oo|ow|ou|oi|oy|ue|ui|ie|ey|ll|ss|ff|zz|(?:se|ve|ce|ge)$|[a-z']/gi;
const splitWord = (w) => { const known = ALL.find((x) => x.id === w.toLowerCase()); return known || word((w.match(CHUNK) || [w]).join('|')); };

// Mỗi âm một ký hiệu, để so hai từ có gần giống nhau không
const PHON = { ay: 'A', ee: 'I', igh: 'Y', oa: 'O', oo: 'U', yoo: 'U', uu: 'U', ar: 'R', or: 'W', er: 'E', sh: 'S', ch: 'C', th: 'T', 'k+w': 'q', ing: 'N', ng: 'N', aw: 'W', aa: 'R', ah: 'R', air: 'L', ook: 'K', ow2: 'M', uh: 'u', dh: 'T', 'k+s': 'ks', 'w+u': 'wu' };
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
  { id: 'B1', name: 'Sách, Unit 1–4', teams: ['book1'], show: ['ball', 'cat'] }, { id: 'B2', name: 'Unit 5–8', teams: ['book2'], show: ['fish', 'pen'] }, { id: 'B3', name: 'Unit 9–12', teams: ['book3'], show: ['mango', 'sun'] }, { id: 'B4', name: 'Unit 13–16', teams: ['book4'], show: ['tiger', 'nut'] },
  { id: 'A', name: 'Long A', teams: ['a_e', 'ai', 'ay'] }, { id: 'E', name: 'Long E', teams: ['ee', 'ea', 'ey'] }, { id: 'I', name: 'Long I', teams: ['i_e', 'ie', 'igh'] },
  { id: 'O', name: 'Long O', teams: ['o_e', 'oa', 'ow'] }, { id: 'U', name: 'Long U', teams: ['u_e', 'ue', 'ui'] }, { id: 'R', name: 'R vowels', teams: ['ar', 'or', 'er', 'ir', 'ur'] },
];
// Sáu vùng bản đồ, mỗi vùng hai nền; cây, đá, nhà xếp ngẫu nhiên mỗi lần chơi
const LANDS = ['Green Valley', 'Desert', 'Snow Base', 'Jungle', 'City', 'Lava Land'];
/* Một lần chơi bắt đầu dễ rồi khó dần theo số xe đã bắn: STEPS[i] = bắn được chừng này xe thì có thêm một chiếc ra cùng lúc.
   Cứ BOSS_EVERY xe thì có một xe trùm. */
const STEPS = [0, 6, 14, 23, 33, 44, 56], BOSS_EVERY = 12;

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
// Cờ ở đuôi xe của bé: có từ lần nâng cấp đầu tiên, càng nâng cấp cờ càng đẹp (flagStage trong game.js). [tên, màu, màu ngôi sao]
const FLAGS = [['Red', '#e8372c', '#ffd23b'], ['Orange', '#ff8a1f', '#fff6d6'], ['Yellow', '#ffd023', '#e8372c'], ['Green', '#2fae4a', '#ffe36b'], ['Blue', '#2b86f0', '#ffe36b'], ['Purple', '#9550e0', '#ffe36b'], ['Pink', '#ff6fae', '#fff6d6']];

// Câu thoại thu sẵn: tên file -> nội dung
const LINES = { go: "Let's go! Find the enemy tanks!", listen: 'Listen!', turn: 'Your turn!', more: 'Listen again.', great: 'Great reading!', super: 'Super!', wow: 'Wow! Amazing!', good: 'Good try!', boss: 'Uh oh! A giant tank is coming!', win: 'You did it! Well done!', again: "Good try! Let's play again!", newtank: 'Yay! A new tank!', tank: 'I am your tank. Drive me, and shoot!', stronger: 'Now I am stronger!' };

if (typeof module !== 'undefined') module.exports = { PICS, ALL, MEAN, LINES, LIST, LESSONS, soundsLike, phon, splitWord };
