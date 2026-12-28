# Tank Talk: sửa và phát hành

## Luật chơi (trong `www/words.js`)
- Không chia màn. Mỗi lần bấm Play là một vùng ngẫu nhiên (`LANDS`, 6 vùng, mỗi vùng 2 nền), cây, đá, nhà xếp ngẫu nhiên, từ rút ngẫu nhiên. Chơi đến khi thoát, xu lưu ngay.
- `STEPS = [0, 6, 14, 23, 33, 44, 56]`: bắn được 6 xe thì địch ra 2 chiếc cùng lúc, 14 xe thì 3… 56 xe thì 7 (đông nhất). `BOSS_EVERY = 12`: cứ 12 xe có một xe trùm (3 lớp giáp, mỗi lớp đọc một từ).
- Xe địch nổ: máy đọc trước, bé đọc theo, tối đa 3 lần rồi chơi tiếp. Đúng +15 xu và sửa máu, chưa đúng +3 xu và từ đó quay lại sau.
- Hết máu không thua: đọc một từ để sửa xe, địch bớt đông (`fallen` trong `game.js`).
- Đồng đội (`pal`, hàm `buddy` trong `game.js`): tự chọn chỗ đứng (`plan`): đi trước mở đường, đánh vòng sang sườn địch, bé yếu máu thì chắn trước bé. Cùng loại xe với bé (phân biệt bằng vòng xanh dương, không có cờ). Sức bắn bằng 45% xe của bé. Hỏng thì tự sửa sau 15 giây, bé đọc đúng thì sửa ngay.
- Né đạn (`dodge`): tỉ lệ né của từng loại địch là `dodge` trong `FOES`, lúc đầu còn 40% rồi tăng dần; đồng đội né 75%. Tối đa 2 xe địch bắn cùng lúc (`volley`).
- Cờ đuôi xe của bé: màu ở `FLAGS` (`words.js`), hình ở `drawFlag`, mức cờ ở `flagStage` (`game.js`): tổng bậc nâng cấp 1-5 cờ nhỏ, 6-10 cờ to, 11-15 hai cờ có sao; xe mua thêm có sẵn cờ nhỏ. Màu bé chọn lưu ở `save.flag`.
- Giá và sức mạnh xe: `TANKS`, `PARTS`, `PART_COST`. Sức xe địch: `FOES` trong `game.js`.

## Từ và giọng
- Danh sách từ: `SOUNDS`, nhóm bài: `LESSONS`. Dấu `|` tách từng âm, `c=s` là viết c đọc /s/, `e=` là chữ câm.
- Nghĩa tiếng Việt: `MEAN` trong `words.js`. Từ ba mẹ tự nhập thì ghi nghĩa trong ngoặc: `ship (con tàu)`.
- Thêm từ mới thì chạy `node tools/make-voices.mjs` để thu giọng. Âm chưa có thì khai báo thêm trong `CON`/`VOW` của file đó.
- Chữ và khối chữ: `www/letters.js` (vẽ bằng nét, không dùng font).
- Từ trong sách Tiếng Anh 1: nhóm `book1`–`book4` trong `SOUNDS` (Unit 1–4, 5–8, 9–12, 13–16). Phần `_=` là khoảng trắng giữa hai chữ: `teddy_bear` hiện là teddy bear.
- Hình minh hoạ: từ nào có trong `PICS` thì hiện `www/img/words/<từ>.webp` khi bé đọc. Ảnh gốc `art/raw/words1.png`–`words3.png` (5 cột x 4 hàng, nền trắng), cắt bằng `node tools/make-words.mjs`; số đếm và màu đỏ vẽ ngay trong file đó.
- Nghe bé đọc: `www/ears.js`, micro Android ở `Ears.kt`. Máy nhận giọng là Vosk, chạy trong máy. Mỗi xấp chỉ 18 từ để nghe chắc hơn (`deal` trong `game.js`).

## Bản đồ và hình
- Bản đồ: `www/field.js` (rộng 3200×1800, ảnh nền lật gương 2×2).
- Ảnh gốc: `art/raw/sheets.png` (xe, đồ vật), `art/raw/maps1.png`, `maps2.png` (nền). Thay xong chạy `node tools/make-art.mjs`.

## Chạy thử
- `node tools/serve.mjs 8130` rồi mở http://localhost:8130
- Bé máy tự chơi trên web: `node tools/e2e.mjs <thư mục ảnh> http://localhost:8130/ 0 tap`. Số `0` là số xe coi như đã bắn: để 11 thì gặp trùm ngay, 30 thì khó nhất. Đổi `tap` thành `mic` để thử bằng giọng (cần `node tools/make-voices.mjs --test` một lần).
- Máy ảo Android: `tools/e2e-android.mjs`. Đo độ chính xác khi nghe: `tools/bench.mjs`.

## Phát hành
- Android: `publish.ps1 -Notes "Có gì mới"` tạo `dist\TankTalk.apk` và `dist\version.json`, rồi `gh release create v1.0.N dist\version.json dist\TankTalk.apk --repo paladin159-ctrl/tank-talk --latest`
- Mã nguồn: `node tools/push-source.mjs "Có gì mới"`
- Web: `node tools/make-web.mjs` (thêm `--publish` để đưa lên mạng).
- Các công cụ dùng lại `sharp` và Kokoro của thư mục `EnglishTown` bên cạnh; `vendor/` dựng lại bằng `tools/prepare.mjs`.
- **Sao lưu `signing.keystore` và `keystore.properties`.** Mất hai file này thì máy đã cài không cập nhật được nữa. Không đưa lên GitHub.
