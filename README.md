# WeYoung Awards 2026 — trang chủ (bản bàn giao)

Trang tĩnh HTML / CSS / JS (ES module), không cần build. Bản xem thử: https://zungcan84.github.io/weyoung-winners-2026/

## Chạy trên máy

Trang dùng ES module và `fetch`, nên phải mở qua một web server. Mở thẳng file `index.html` (`file://`) sẽ không chạy.

```bash
npx serve .            # hoặc: python -m http.server 8080
```

Rồi mở `http://localhost:3000/` (hoặc cổng tương ứng).

## Cấu trúc thư mục

```
index.html              Trang duy nhất: toàn bộ markup, chia khối bằng chú thích [VIEW: ...]
css/
  wy-base.css           Nền chung của các khối Impact / Culture & Trend / footer
  wy-loading.css        Màn hình loading
  wy-awards.css         Khối Impact Awards, Culture & Trend Awards, thẻ đề cử
  wy-footer.css         Thành phần dùng chung của footer: nút viên có màng goo (.ft-vote), nút mạng xã hội, lớp màng goo
  hero-trophy.css       Còn lại: hero, nav, thanh dưới, section 2–3, vòng nối, thanh chọn hạng mục, popup, cúp footer, bản điện thoại
js/
  wy-sections.js        Script thường (không phải module), global WYSections: loading, cover gooey Impact / Culture & Trend, footer, chữ hiện dần
  hero-trophy.js        Hero: cúp 3D, chữ WeYoung · Winners, nav pill, cụm trên / thanh dưới cố định
  spiral-ribbon.js      Section 2: dải card xoắn ốc 3D theo cuộn
  story-intro.js        Section 3: storytelling 4 khung (cúp xoay / dời, chữ trôi theo cuộn, 2 quầng xanh)
  goo-bridge.js         Vòng gooey nối section 3 → khối Impact (viền co về vòng tròn, Impact cuộn lên khớp vào)
  nominee-list.js       Thẻ đề cử (màng goo 2 nút) + thanh chọn hạng mục dính đáy màn (sticky)
  nominee-detail.js     Popup chi tiết đề cử (ảnh thể lỏng WebGL)
  nominee-sim.js        Mô phỏng chất lỏng cho ảnh popup (nominee-detail.js nạp)
  footer-trophy.js      Cúp 3D ở footer
  smooth-scroll.js      Cuộn mượt (Lenis)
  press-hold.js         Điện thoại: hiệu ứng hover của nút chuyển thành "giữ ngón tay"
  layered-type/         Engine chữ Layered Type (logo Wy26 + chữ WeYoung · Winners ở hero): core.js (của gói Layered Type, chép đè khi
                        có bản mới) + wy-layered-type.js (thẻ <wy-layered-type>, nạp ở <head>)
assets/
  models/               trophy-hero.glb (cúp hero = "Ngựa WY hero.glb" xuất từ Blender) · trophy-footer.glb (cúp footer)
                        — đổi cúp hero: chỉ cần chép đè file GLB; code chỉ lấy HÌNH KHỐI (tự đặt tâm + co về cỡ chuẩn), vật liệu luôn
                        giữ bộ của trang (inox + chất liệu ngựa) dù GLB có vật liệu gì (initTrophyHero glbMaterial: true = dùng vật liệu GLB)
  data/                 type-weyoung.json · type-winners.json: preset chữ động "WeYoung" (trái) · "Winners" (phải) ở hero (Layered Type)
                        — giữ nguyên file của designer; hero tự bỏ viền tách nền + hiện nhanh ×1.3 (initHeroWords: opts.outline / opts.speed)
  icons/                Logo, icon menu / đóng, avatar tạm
  images/               Ảnh dùng để vẽ card mẫu của section 2 (khi chưa có ảnh thật)
  ribbon/               Ảnh card section 2 (f01–f19, 640×640 WebP)
  story/                Dấu ✱ Wy26 giữa dòng "WeYoung Awards" của section 3 (SVG từ Figma)
  impact/               Ảnh tiêu đề Impact Awards
  culture/              20 ký tự SVG của tiêu đề "Culture & Trends Awards" (Figma 4583:12997; s2.svg = chữ s của Trends)
  nominee/              Icon + mặt nạ của thẻ đề cử, nút "Xem toàn bộ đề cử" và popup, ảnh đề cử mẫu (detail-photo.webp: thẻ + popup)
  footer/               Ảnh / icon của footer (logo dự phòng, cúp dự phòng, nền phát sáng, mũi tên nút, icon mạng xã hội…)
```

Mọi đường dẫn tài nguyên tính từ `index.html` (gốc trang), trừ `url()` trong `css/` (tính từ `css/`, nên là `../assets/...`) và 2 ảnh card mẫu trong `js/spiral-ribbon.js` (tính từ file JS). Chuyển trang sang thư mục khác thì giữ nguyên cấu trúc này là chạy.

## Thư viện ngoài (CDN)

| Thư viện | Nạp ở | Ghi chú |
|---|---|---|
| three.js r170 | `importmap` + `modulepreload` trong `<head>` | Link "three" ở importmap và modulepreload phải giống nhau |
| Lenis 1.3.30 | `<link>` CSS trong `<head>`, `<script>` cuối `<body>` | Không nạp được thì trang cuộn gốc như thường |
| Preset logo Wy26 | `event.mediacdn.vn/web_js/wy_2026/preset.json` | Chỉ là file preset (thuộc tính `preset` của thẻ logo). Engine vẽ là bản trong `js/layered-type/`, không còn nạp `embed.js` từ CDN |
| Font Cossette | `@font-face` đầu `css/hero-trophy.css` | `event.mediacdn.vn/web_fonts/` |

## Thứ tự khởi tạo

Toàn bộ ở khối `<script type="module">` cuối `index.html` (`[VIEW: Scripts]`). Thứ tự quan trọng:

1. `initSmoothScroll()`: tạo `window.WYLenis`. Các module sau dùng nó để cuộn và nghe sự kiện cuộn.
2. `initHeroWords()`, rồi `initTrophyHero()`: cúp 3D. `WYSections.initLoader({ waitFor: hero })` đợi cúp dựng xong mới gỡ màn loading.
3. `WYSections.init({ lenis })`: khối Impact, Culture & Trend, footer.
4. Nav, cụm trên, thanh dưới, `initSpiralRibbon`, `initStoryIntro`, `initGooBridge`.
5. `initNomineeList`, `initFooterTrophy`, `initPressHold`, `initNomineeDetail`.

## Chỗ cần đổ dữ liệu thật

Mỗi khối trong `index.html` có chú thích `[VIEW: Tên]` ở đầu. Dòng `DỮ LIỆU/.NET` trong chú thích ghi rõ phần nào là dữ liệu và cấu trúc cần giữ. Tóm tắt:

| Khối | Dữ liệu |
|---|---|
| `TopBar` | Link logo về trang chủ, avatar người dùng (`assets/icons/avatar.svg` là ảnh tạm), link menu |
| `HeroTrophy` | Đường dẫn GLB cúp (tham số `model` của `initTrophyHero`) |
| `SpiralRibbon` | Mỗi card là 1 `<li><img></li>` trong `ul.sr-cards`, ảnh vuông ≥ 640px |
| `StoryIntro` | Dòng `WeYoung ✱ Awards` + 2 cụm chữ (`.st-txt--r` = khung 2, `.st-txt--l` = khung 3, giữ đúng thứ tự). Quầng xanh `.st-bg` là trang trí, không có dữ liệu |
| `ImpactAwards` / `CultureTrendAwards` | Hạng mục (tên, mô tả, link nút "Xem toàn bộ đề cử" `a.ia-btn`) + danh sách đề cử (ảnh, tên, mô tả, số phiếu, đã bình chọn chưa). Hiện là dữ liệu mẫu, số thẻ bao nhiêu cũng được: lưới tự căn giữa |
| `CategoryFilter` | Thanh chọn hạng mục tự dựng từ các khối hạng mục trên trang, không cần render riêng |
| `NomineeDetail` | Nội dung popup (`dialog.nd`). Ảnh thẻ (`span.ni-ph`) và nút ↗ trên thẻ cùng mở popup qua `data-wy-open="#id-popup"`. Có trang chi tiết riêng thì đổi 2 phần tử này thành `<a href>` |
| `Footer` | Link MXH, bản quyền, nút "Danh sách winner" |

**Bình chọn:** nút `button.ni-vote[data-vote-id]` chưa gắn xử lý. Bên dữ liệu tự bắt click và gọi API bình chọn.

## Chỉnh thông số hiệu ứng

Mỗi module hiệu ứng có một khối thông số mặc định ở đầu file. Đã là giá trị chốt theo design, sửa số trực tiếp ở đây:

| File | Khối thông số |
|---|---|
| `js/hero-trophy.js` | `TROPHY_PRESET`: cúp hero, chất liệu, ánh sáng, độ mềm mép (`edgeRound`: bán kính bo mép, % bề ngang cúp · `cornerRound`: bo tròn các góc lõm trên đường viền, % bề ngang, 0 = như file · `smoothBack` + `backDim`: làm mịn cả mặt sau, che sáng gờ sau cho đường bao không có viền trắng mảnh, 0–1, áp cả cúp footer), chữ WeYoung · Winners (`…Mobile` = điện thoại) |
| `js/spiral-ribbon.js` | `RIBBON_PRESET`: dải card section 2 (mỗi thông số có bản `…Mobile`) |
| `js/story-intro.js` | `STORY_PRESET`: section 3 (mốc khung, vị trí / cỡ / xoay cúp từng khung cho máy tính + điện thoại, quầng xanh, chữ, nghiêng theo con trỏ `tilt…`, dòng WEYOUNG AWARDS đi qua cúp `brandPass`, chữ hiện / ẩn kiểu Impact Awards `txtIn` / `txtOut`, khung 5 cúp vào tâm vòng nối `ringFit`) |
| `js/goo-bridge.js` | `BRIDGE_PRESET`: vòng nối section 3 → 4 |
| `js/nominee-detail.js` | `DETAIL_PRESET`: popup chi tiết |
| `js/footer-trophy.js` | `FOOTER_TROPHY_PRESET`: cúp footer, vị trí + tỷ lệ theo breakpoint 1024 / 1280 / 1440 / 1920 / 2560 và điện thoại |
| `js/smooth-scroll.js` | `SMOOTH_PRESET`: độ mượt khi cuộn |

Các hàm `init…` cũng nhận `params` / `opts.params` để ghi đè khi gọi, không cần sửa file.

**Breakpoint:** điện thoại là `max-width: 760px` (CSS và JS dùng cùng mốc).

## Tham số URL (khi phát triển)

| Tham số | Tác dụng |
|---|---|
| `?loader=0` | Bỏ màn loading |
| `?intro=0` | Bỏ lượt quét mở màn của cúp |
| `?lite` | Giảm chất lượng 3D |
| `?cv=0` | Tắt `content-visibility` của khối hạng mục (để so sánh) |

## Hiệu năng và trợ năng

- Các canvas 3D chỉ vẽ khi khối của nó đang trong màn và tab đang hiện. Cúp hero giới hạn tỷ lệ điểm ảnh (máy tính ≤ 1.7, điện thoại ≤ 2).
- Khối hạng mục (`.ia-cat`) xa màn hình được trình duyệt bỏ qua (`content-visibility: auto`). Khi trang tải xong, JS gắn class `wy-cv` lên `<html>`. Chiều cao khối giữ đúng như lúc hiện.
- Hiệu ứng chữ gooey của tiêu đề hạng mục: không đặt `will-change` cho từng ký tự. Mỗi ký tự sẽ thành 1 layer riêng, khoảng 350 layer, làm điện thoại giật.
- Shader gooey (cover Impact / Culture & Trend, vòng nối) dùng bản rút gọn: hình như bản Figma, ít đọc texture hơn khoảng 3.7 lần. Cover không vẽ khi đang bị vòng nối che.
- Thanh chọn hạng mục (`#cf`) là `position: sticky`, không phải `fixed`, và JS không dời nó theo cuộn. Nó dính đáy màn suốt 2 khối đề cử, tới cuối khối thì dừng lại rồi cuộn đi cùng trang. Bản cũ dời bằng JS mỗi khung nên trên điện thoại thanh trễ 1 khung so với trang, trông giật lên giật xuống.
- `prefers-reduced-motion`: cúp đứng yên, không có lượt quét, các hiệu ứng chuyển động giảm hoặc tắt.
- Máy không có WebGL: cúp footer dùng ảnh `assets/footer/trophy.webp`.
- Chữ Layered Type (logo Wy26 + chữ WeYoung · Winners) chạy chung 1 engine, 1 vòng vẽ (`js/layered-type/wy-layered-type.js`). Tối đa 30fps khi trang đứng yên, 15fps khi đang cuộn. Các thẻ vẽ lệch khung nhau để không dồn việc vào cùng 1 khung. Trước đây logo chạy thêm một engine riêng từ CDN (`embed.js`).
- Không xử lý cuộn ở khối đã ra khỏi màn: dải xoắn section 2, vòng nối, tiêu đề sticky của cover Impact / Culture & Trend chỉ chạy khi khối của nó còn trong (hoặc gần) màn hình. IntersectionObserver chốt lại trạng thái lúc khối ra / vào màn, kể cả khi nhảy cuộn xa. Dải xoắn đã khuất hẳn thì 2 canvas của nó được ẩn (`visibility: hidden`) để GPU khỏi ghép lớp trong suốt phủ cả hero.
- Ảnh dùng WebP, cỡ vừa đủ hiển thị (≈ 2× cỡ hiện lớn nhất). Ví dụ logo dự phòng 2948px PNG 2.2MB → 1200px WebP 87KB, ảnh đề cử mẫu 605KB → 53KB, 19 ảnh card 930KB → 540KB. Ảnh gốc PNG / JPG đã chuyển ra ngoài thư mục bàn giao.
- Ảnh logo dự phòng (`assets/footer/logo-wy26.webp`) ẩn mặc định nên không bị tải. Nó chỉ hiện khi JS tắt hoặc sau 4s thẻ `<wy-layered-type>` vẫn chưa chạy.
- Điện thoại: hiệu ứng hover của nút chạy khi giữ ngón tay (`js/press-hold.js`, class `.is-press`).

## Lưu ý khi cập nhật

- `js/wy-sections.js` có thêm 1 dòng so với bản gốc, ngay sau `GOO_LAYERS.push(layer)` trong `initImpactCover`:
  `const goo = cover._wyGoo = { shapes: () => shapes(t), running: () => !!raf || reduce, hold: false, paint: () => { if (rend && W > 0) paint(t); } };`
  `js/goo-bridge.js` đọc dòng này để vòng nối khớp đúng cover khi máy giật. Nó cũng đặt `hold` để cover thôi vẽ khi đang bị vòng nối che, rồi gọi `paint()` lúc bàn giao.
  Thay file này bằng bản khác thì phải thêm lại dòng đó, cùng điều kiện `if (!goo.hold)` trước `paint(t)` trong vòng vẽ.
- `js/wy-sections.js` còn có `initOffscreenSkip()` (gắn `html.wy-cv`), và shader gooey bản rút gọn (WGSL trong `gooeyGlowFx` + GLSL trong `iaGL`). `js/goo-bridge.js` có cùng bản GLSL rút gọn.
- Thanh chọn hạng mục (`div.cf#cf`, Partial `_CategoryFilter`) phải nằm **ngay sau khối đề cử cuối** (section `data-cf-group` cuối), cùng cha `<main>`, trước footer. Đặt chỗ khác thì `nominee-list.js` tự dời về đó.
- Ảnh đề cử, ảnh popup, avatar hiện là ảnh mẫu.
