/*! hero-trophy/spiral-ribbon.js — SECTION 2: DẢI CARD XOẮN ỐC 3D chạy theo thanh cuộn (onepage với hero cúp)
 *
 *  Hero (section 1) được ghim lại (CSS sticky) suốt quãng cuộn của section 2, giữ nguyên cúp, chữ, nav, thanh dưới.
 *  Một dải card vuông nối đuôi nhau quấn theo đường xoắn ốc quanh trục dọc đi qua tâm cúp. Cuộn xuống → cả dải trượt dọc
 *  theo đường xoắn: card lần lượt đi từ dưới đáy lên, vòng ra trước camera rồi ra sau, khuất ở mép trên.
 *    • camera cố định; card gần to, rõ; card xa nhỏ dần và chìm vào nền (phối cảnh thật + depthFade)
 *    • mỗi card uốn cong theo mặt trụ, xoay theo tiếp tuyến đường xoắn (tính trong vertex shader — dải liền một khối, không lệch)
 *    • chọn số vòng xoắn hiện trong khung (turns) → bước xoắn = cao hero ÷ turns; card quá to so với bước thì tự thu nhỏ
 *      để giữ khe tối thiểu giữa 2 vòng → các vòng không bao giờ đè lên nhau
 *    • vừa cuộn là dải hiện ngay: cú cuộn đầu (leadPx) đưa luôn lead card vào màn, rồi chạy đều theo thanh cuộn
 *    • quán tính nhẹ (inertia) + nhoè theo tốc độ cuộn (blur)
 *    • cúp xoay ngược chiều dải (trophySpin vòng cho cả quãng), 2 cụm chữ WeYoung · Winners chạy ra 2 bên khuất khỏi màn (wordsOut),
 *      cùng nhịp với dải — báo qua sự kiện 'sr:move' trên hero (initTrophyHero + initHeroWords nghe)
 *    • 2 canvas: nửa dải phía sau (z < 0) vẽ DƯỚI cúp + chữ, nửa phía trước vẽ TRÊN → dải ôm lấy cúp (layer: 'wrap')
 *
 *  Dùng:
 *    import { initSpiralRibbon } from './spiral-ribbon.js';
 *    initSpiralRibbon({ el: '#hero-trophy', section: '#wy-s2', params: { …ghi đè RIBBON_PRESET } });
 *  Ảnh card: <ul class="sr-cards"><li><img src alt></li>…</ul> trong section (thứ tự = thứ tự card từ đầu dải); không có ảnh thì
 *  dùng bộ card mẫu vẽ bằng canvas theo nhận diện WeYoung.
 */

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/* cuộn trang tới top (px): có Lenis (smooth-scroll.js → window.WYLenis) thì đi qua Lenis, không thì cuộn gốc ('instant' bỏ qua CSS scroll-behavior) */
const pageScroll = (top, sm) => { const L = window.WYLenis; if (L) L.scrollTo(top, { immediate: !sm, force: true }); else scrollTo({ top, behavior: sm ? 'smooth' : 'instant' }); };

/* Thông số mặc định (truyền opts.params để ghi đè). */
export const RIBBON_PRESET = {
  // ---- Đường xoắn · Hình xoắn. turns: số vòng xoắn trải hết chiều cao khung (bước xoắn = cao hero ÷ turns)
  //      radius: × nửa chiều rộng hero · perTurn: số card mỗi vòng (cỡ card tự tính) · turnGap: khe tối thiểu giữa 2 vòng, × cỡ card
  turns: 1.3, radius: .57, perTurn: 20, turnGap: 1.35, spin: 'ccw',
  // ---- Đường xoắn · Bán kính theo màn (máy tính). radius ở trên = màn 1440; giữa 2 mốc thì đổi dần đều, ngoài 2 đầu giữ như mốc gần nhất
  radius1024: .65, radius1280: .56, radius1920: .52, radius2560: .47,
  // ---- Đường xoắn · Trục xoắn & camera (độ; axisY: × cao hero)
  tiltX: 5, tiltZ: .5, axisY: 0, fov: 70,
  // ---- Đường xoắn · Uốn lượn dải (độ; waveLen: số card một nhịp sóng)
  bank: 0, wave: 0, waveLen: 6,
  // ---- Card · Dải card (gap, corner: × cỡ card)
  count: 20, gap: .06, corner: .035,
  // ---- Card · Lớp so với cúp: 'wrap' quấn quanh · 'front' cả dải trước cúp · 'back' cả dải sau cúp
  layer: 'wrap',
  // ---- Cuộn · Quãng cuộn (scrollLen: × chiều cao màn; enterAt / exitAt: phần quãng section 2)
  scrollLen: 2.6, enterAt: 0, exitAt: .8,
  // ---- Cuộn · Hiện ra ngay (lead: số card đã vào màn sau cú cuộn đầu · leadPx: cú cuộn đầu dài bao nhiêu px)
  lead: 7, leadPx: 90,
  // ---- Cuộn · Cúp & chữ theo cuộn (trophySpin: số vòng cúp xoay ngược chiều dải suốt quãng dải chạy · wordsOut: dải chạy được
  //      bao nhiêu phần quãng thì 2 cụm chữ đã ra khỏi màn; 0 = tắt)
  trophySpin: 2, wordsOut: .3,
  // ---- Cuộn · Quán tính (inertia: giây — trang đã có Lenis làm mượt cuộn nên để thấp, cao quá thì 2 lớp trễ chồng lên nhau thấy "lụt")
  inertia: .3, blur: 0,
  // ---- Chiều sâu · Chiều sâu
  depthFade: .55, fogColor: '#080808', backDim: 0,
  // ---- Chiều sâu · Ánh sáng
  shade: 0, gloss: .22,
  // ==== ĐIỆN THOẠI (≤ 760px) / màn dọc — bản riêng của từng thông số trên (tên + "Mobile").
  // scaleMobile: phóng / thu cả dải (bán kính, bước xoắn, cỡ card cùng nhân; hình dáng giữ nguyên)
  // ---- Điện thoại · Tỷ lệ
  scaleMobile: .68,
  // ---- Điện thoại · Hình xoắn
  turnsMobile: .5, radiusMobile: 1.28, perTurnMobile: 8, turnGapMobile: .25, spinMobile: 'ccw',
  // ---- Điện thoại · Đường đi (chỉ điện thoại; × cao hero trừ phase độ): phase xoay chỗ dải đi qua trước camera · taper nở / thu dần lên trên ·
  //      sway + swayLen: trục lượn ngang hình chữ S (biên độ, bước sóng) · axisX / axisZ: dời cả đường xoắn ngang / tới lui
  phaseMobile: 0, taperMobile: .01, swayMobile: .005, swayLenMobile: 1.04, axisXMobile: 0, axisZMobile: -.075,
  // ---- Điện thoại · Cao tổng & vị trí vào / ra. stretch: giãn dọc đường xoắn (cỡ card giữ nguyên) · posManual: tự đặt vị trí —
  //      startY: đầu dải ở độ cao này khi vừa vào · endY: đuôi dải dừng ở độ cao này khi hết section (0 = mép dưới, 1 = mép trên màn)
  stretchMobile: .66, posManualMobile: false, startYMobile: .6, endYMobile: 1.05,
  // ---- Điện thoại · Cách vào: 'even' = dải đi đều theo tốc độ cuộn ngay từ đầu · 'jump' = cú cuộn đầu vọt lên (leadMobile / leadPxMobile)
  leadModeMobile: 'even',
  // ---- Điện thoại · Trục xoắn & camera
  tiltXMobile: 8.5, tiltZMobile: 14.5, axisYMobile: 0, fovMobile: 43,
  // ---- Điện thoại · Uốn lượn dải
  bankMobile: 1, waveMobile: 0, waveLenMobile: 6,
  // ---- Điện thoại · Dải card
  countMobile: 15, gapMobile: .06, cornerMobile: .035,
  // ---- Điện thoại · Lớp so với cúp
  layerMobile: 'wrap',
  // ---- Điện thoại · Quãng cuộn
  scrollLenMobile: 3.2, enterAtMobile: 0, exitAtMobile: 1,
  // ---- Điện thoại · Hiện ra ngay
  leadMobile: 7, leadPxMobile: 90,
  // ---- Điện thoại · Cúp & chữ theo cuộn
  trophySpinMobile: 2, wordsOutMobile: .36,
  // ---- Điện thoại · Quán tính
  inertiaMobile: .3, blurMobile: .7,
  // ---- Điện thoại · Chiều sâu
  depthFadeMobile: .55, fogColorMobile: '#080808', backDimMobile: .45,
  // ---- Điện thoại · Ánh sáng
  shadeMobile: .4, glossMobile: .22,
};

/* =====================================================================================================================
   SHADER — vị trí mọi đỉnh tính lại mỗi khung từ toạ độ cung s trên đường xoắn (position = (u dọc card, v ngang card, số thứ tự card))
   Đường xoắn: P(θ) = (R sinθ, kθ, R cosθ), θ = s / ρ, ρ = √(R² + k²) (s = độ dài cung). θ = 0 ở ngay trước camera.
   ===================================================================================================================== */
const RIB_VS = `
uniform float uShift, uR, uK, uRho, uSize, uStep, uBank, uWave, uWaveK, uSpin, uPhase, uTaper, uSway, uSwayK;
attribute vec2 aCell;
varying vec2 vUv;
varying vec2 vCell;
varying vec3 vW;
varying vec3 vN;
void main() {
  float s = position.z * uStep + position.x * uSize + uShift;
  float th = s / uRho;
  float st = sin(th + uPhase), ct = cos(th + uPhase);   // uPhase: xoay chỗ dải đi qua trước camera (góc), không đổi độ cao
  float y = uK * th, f = max(0.05, 1.0 + uTaper * y);   // uTaper: vòng xoắn nở (+) / thu (−) dần lên trên
  vec3 p = vec3(uR * f * st, y, uR * f * ct);
  p.x += uSway * sin(y * uSwayK);                       // uSway: trục xoắn lượn ngang hình chữ S
  vec3 n = vec3(st, 0.0, ct);                          // pháp tuyến hướng ra ngoài mặt trụ
  vec3 w = vec3(-uK * ct, uR, uK * st) / uRho;         // hướng ngang dải (n × tiếp tuyến), chĩa lên
  float b = uBank + uWave * sin(s * uWaveK);           // dải lật quanh tiếp tuyến
  vec3 wb = w * cos(b) + n * sin(b);
  vec3 nb = n * cos(b) - w * sin(b);
  p += position.y * uSize * wb;
  p.x *= uSpin; nb.x *= uSpin;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * nb);
  vUv = vec2(position.x, position.y + 0.5);
  vCell = aCell;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const RIB_FS = `
uniform sampler2D uMap;
uniform vec2 uGrid;
uniform vec3 uFog;
uniform float uPad, uSide, uCorner, uBlur, uSpin, uFade, uBackDim, uShade, uGloss, uR, uView;
varying vec2 vUv;
varying vec2 vCell;
varying vec3 vW;
varying vec3 vN;
vec3 tex(vec2 t) {
  vec2 a = vec2((vCell.x + uPad + t.x * (1.0 - 2.0 * uPad)) / uGrid.x,
                1.0 - (vCell.y + uPad + (1.0 - t.y) * (1.0 - 2.0 * uPad)) / uGrid.y);
  return texture2D(uMap, a).rgb;
}
void main() {
  if (uSide > 0.5 && vW.z < 0.0) discard;              // canvas trước: chỉ nửa dải trước mặt phẳng cúp
  if (uSide < -0.5 && vW.z >= 0.0) discard;            // canvas sau: chỉ nửa phía sau
  vec3 V = normalize(cameraPosition - vW);
  bool outer = dot(vN, V) >= 0.0;
  vec2 uv = vUv;
  if (outer != (uSpin > 0.0)) uv.x = 1.0 - uv.x;       // nhìn từ mặt nào ảnh cũng không bị lật ngược
  vec2 q = abs(uv - 0.5) - (0.5 - uCorner);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;
  float aa = max(fwidth(d), 1e-4);
  float a = 1.0 - smoothstep(-aa, aa * 0.5, d);
  if (a < 0.004) discard;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 7; i++) {                        // nhoè dọc hướng chạy, trong phạm vi card
    float o = (float(i) / 6.0 - 0.5) * uBlur;
    col += tex(vec2(clamp(uv.x + o, 0.0, 1.0), uv.y));
  }
  col /= 7.0;
  vec3 N = outer ? vN : -vN;
  vec3 L = normalize(vec3(-0.45, 0.6, 0.75));
  col *= mix(1.0, 0.42 + 0.78 * max(dot(N, L), 0.0), uShade);
  col += pow(max(dot(N, normalize(L + V)), 0.0), 48.0) * uGloss * 0.8;
  if (!outer) col *= 1.0 - uBackDim;
  float f = clamp(0.5 - vW.z / (2.0 * uR), 0.0, 1.0);  // 0 = sát camera · 1 = xa nhất
  col = mix(col, uFog, uFade * f * f * (3.0 - 2.0 * f));
  if (uView > 1.5) col = mix(col, uSide > 0.5 ? vec3(0.09, 0.89, 0.4) : uSide < -0.5 ? vec3(0.47, 0.58, 1.0) : vec3(1.0), 0.5);
  gl_FragColor = vec4(col * a, a);
}`;

/* =====================================================================================================================
   CARD MẪU — vẽ bằng canvas theo nhận diện WeYoung (xanh #18e265 · tím #7993ff · trắng · đen, chữ Cossette).
   Chỉ là ảnh giữ chỗ: có <img> trong .sr-cards thì dùng ảnh thật.
   ===================================================================================================================== */
const COL = { g: '#18e265', b: '#7993ff', w: '#f2f2ee', k: '#0b0b0b', gr: '#c2c2c2', dg: '#0c2a18' };
const FONT = (px, w = 700) => `${w} ${Math.max(1, Math.round(px))}px Cossette, "Segoe UI", system-ui, sans-serif`;
function txt(c, s, x, y, px, color, align = 'left') {
  c.font = FONT(px); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
  if ('letterSpacing' in c) c.letterSpacing = `${(-px * .02).toFixed(2)}px`;
  c.fillText(s, x, y);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
}
function fitPx(c, s, px, maxW) { c.font = FONT(px); const m = c.measureText(s).width * .98; return m > maxW ? px * maxW / m : px; }
function bg(c, S, fill) { c.fillStyle = fill; c.fillRect(0, 0, S, S); }
function rule(c, x, y, w, t, col) { c.fillStyle = col; c.fillRect(x, y, w, t); }
function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
function star(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
}
function dots(c, S, col, stepPx) { c.fillStyle = col; const r = Math.max(.8, S / 400); for (let y = stepPx / 2; y < S; y += stepPx) for (let x = stepPx / 2; x < S; x += stepPx) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }

const TEMPLATES = [
  function t26(c, S) {
    bg(c, S, COL.g); const m = S * .07;
    txt(c, 'WEYOUNG WINNER', m, m + S * .04, S * .05, COL.k); txt(c, '2026', S - m, m + S * .04, S * .05, COL.k, 'right');
    rule(c, m, S * .15, S - 2 * m, Math.max(1, S * .005), COL.k);
    txt(c, 'VINH DANH', S - m, S * .25, S * .045, COL.k, 'right'); txt(c, 'THẾ HỆ TRẺ', S - m, S * .305, S * .045, COL.k, 'right');
    txt(c, '26', m - S * .015, S - m, fitPx(c, '26', S * .74, S - 2 * m), COL.k);
  },
  function tBrand(c, S, A) {
    bg(c, S, COL.k); dots(c, S, 'rgba(255,255,255,.13)', S / 26);
    const w = S * .8, h = w * 39.66 / 246.07;
    if (A.brand) c.drawImage(A.tint(A.brand, '#ffffff', w, h), (S - w) / 2, S * .44 - h / 2, w, h);
    else txt(c, 'WEYOUNG', S / 2, S * .48, S * .14, '#fff', 'center');
    txt(c, 'MÙA GIẢI 2026', S / 2, S * .62, S * .05, COL.g, 'center');
    txt(c, 'WEYOUNG AWARDS', S / 2, S * .92, S * .032, 'rgba(255,255,255,.5)', 'center');
  },
  function tStatement(c, S) {
    bg(c, S, COL.w); const m = S * .07;
    c.fillStyle = COL.b; c.fillRect(S * .6, m, S * .33, S * .33);
    txt(c, 'Nº 03', m, m + S * .045, S * .045, COL.k);
    const px = fitPx(c, 'MỘT BƯỚC', S * .16, S - 2 * m);
    ['GEN Z', 'ĐI TRƯỚC', 'MỘT BƯỚC'].forEach((s, i) => txt(c, s, m, S * .53 + i * px * 1.04, px, COL.k));
    txt(c, 'WEYOUNG 2026 — TUYÊN NGÔN', m, S - m * .6, S * .03, 'rgba(0,0,0,.5)');
  },
  function tCircles(c, S) {
    bg(c, S, COL.b); c.strokeStyle = COL.k; c.lineWidth = Math.max(1, S * .006);
    for (let r = S * .07; r < S * .62; r += S * .065) { c.beginPath(); c.arc(S * .66, S * .36, r, 0, 7); c.stroke(); }
    const m = S * .07;
    txt(c, 'HẠNG MỤC', m, m + S * .045, S * .045, COL.k);
    txt(c, '01', m - S * .015, S - m, S * .42, '#fff'); txt(c, 'SÁNG TẠO', S - m, S - m, S * .05, COL.k, 'right');
  },
  function tHorse(c, S, A) {
    const g = c.createRadialGradient(S * .5, S * .55, 0, S * .5, S * .55, S * .62); g.addColorStop(0, '#0f4a2a'); g.addColorStop(1, COL.k); bg(c, S, g);
    if (A.horse) { const w = S * .84, h = w * A.horse.height / A.horse.width; c.drawImage(A.horse, (S - w) / 2, S * .55 - h / 2, w, h); }
    txt(c, 'WEYOUNG', S / 2, S * .13, S * .05, COL.g, 'center');
    txt(c, 'BIỂU TƯỢNG MÙA GIẢI', S / 2, S * .93, S * .035, 'rgba(255,255,255,.7)', 'center');
  },
  function tWinners(c, S) {
    bg(c, S, COL.w); const m = S * .07;
    c.save(); c.translate(S * .3, S - m); c.rotate(-Math.PI / 2); txt(c, 'WINNERS', 0, 0, fitPx(c, 'WINNERS', S * .26, S - 2 * m), COL.k); c.restore();
    const x = S * .38;
    txt(c, 'NHỮNG NGƯỜI TRẺ', x, m + S * .05, fitPx(c, 'NHỮNG NGƯỜI TRẺ', S * .05, S - m - x), COL.k); txt(c, 'TẠO DẤU ẤN', x, m + S * .11, S * .05, COL.k);
    c.fillStyle = 'rgba(0,0,0,.16)';
    for (let i = 0; i < 7; i++) c.fillRect(x, S * .3 + i * S * .05, (S - m - x) * (i % 3 === 2 ? .6 : 1), S * .018);
    c.fillStyle = COL.g; c.beginPath(); c.arc(S - m - S * .07, S - m - S * .07, S * .07, 0, 7); c.fill();
  },
  function tVote(c, S) {
    const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, COL.g); g.addColorStop(1, COL.b); bg(c, S, g);
    star(c, S * .72, S * .3, S * .17, '#fff'); star(c, S * .9, S * .54, S * .06, '#fff'); star(c, S * .52, S * .16, S * .05, '#fff');
    const m = S * .07, px = fitPx(c, 'CHỌN', S * .22, S * .8);
    txt(c, 'TIẾNG NÓI CỦA BẠN', m, m + S * .045, S * .045, COL.k);
    txt(c, 'BÌNH', m, S * .7, px, COL.k); txt(c, 'CHỌN', m, S * .7 + px * .95, px, COL.k);
  },
  function tGrid(c, S, A) {
    bg(c, S, COL.k); const m = S * .06, g = S * .03, w = (S - 2 * m - g) / 2, r = S * .03;
    const tile = (x, y, f) => { c.fillStyle = f; rr(c, x, y, w, w, r); c.fill(); };
    tile(m, m, COL.g); txt(c, 'WY', m + w * .1, m + w * .9, w * .55, COL.k);
    tile(m + w + g, m, COL.w); txt(c, '26', m + w + g + w * .1, m + w * .9, w * .55, COL.k);
    tile(m, m + w + g, COL.b); c.strokeStyle = COL.k; c.lineWidth = Math.max(1, S * .01);
    for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(m + w / 2, m + w + g + w / 2, w * .12 * i, 0, 7); c.stroke(); }
    tile(m + w + g, m + w + g, '#0f3a22');
    if (A.horse) { const hw = w * .86, hh = hw * A.horse.height / A.horse.width; c.drawImage(A.horse, m + w + g + (w - hw) / 2, m + w + g + (w - hh) / 2, hw, hh); }
  },
  function tTicket(c, S) {
    bg(c, S, COL.gr); const m = S * .07;
    txt(c, 'VÉ MỜI', m, S * .25, fitPx(c, 'VÉ MỜI', S * .19, S - 2 * m), COL.k);
    txt(c, 'WEYOUNG WINNER 26', m, S * .34, S * .05, COL.k);
    c.setLineDash([S * .02, S * .015]); c.strokeStyle = COL.k; c.lineWidth = Math.max(1, S * .005);
    c.beginPath(); c.moveTo(m, S * .56); c.lineTo(S - m, S * .56); c.stroke(); c.setLineDash([]);
    c.fillStyle = COL.k; for (const x of [0, S]) { c.beginPath(); c.arc(x, S * .56, S * .05, 0, 7); c.fill(); }
    let x = m, i = 0; while (x < S * .62) { const bw = S * (.004 + ((i * 7919) % 5) * .003); c.fillRect(x, S * .66, bw, S * .24); x += bw + S * .007; i++; }
    txt(c, 'Nº 0026', S - m, S * .9, S * .05, COL.k, 'right');
  },
  function tQuote(c, S) {
    bg(c, S, COL.dg); const m = S * .08;
    txt(c, '“', m - S * .02, S * .44, S * .5, COL.g);
    ['TRẺ.', 'DÁM NGHĨ.', 'DÁM LÀM.'].forEach((s, i) => txt(c, s, m, S * .56 + i * S * .11, S * .095, '#fff'));
    rule(c, m, S * .86, S * .2, Math.max(1, S * .008), COL.g);
    txt(c, 'WEYOUNG 2026', m, S * .93, S * .035, 'rgba(255,255,255,.6)');
  },
  function tWy(c, S) {
    bg(c, S, COL.w); const m = S * .06;
    txt(c, 'WEYOUNG WINNER', S - m, m + S * .04, S * .04, COL.k, 'right');
    txt(c, 'Wy', m - S * .02, S * .52, S * .5, COL.k);
    c.font = FONT(S * .5); c.textAlign = 'right'; c.lineJoin = 'round'; c.lineWidth = Math.max(1, S * .012);
    c.fillStyle = COL.g; c.strokeStyle = COL.k; c.fillText('26', S - m, S - m); c.strokeText('26', S - m, S - m);
  },
  function tOutline(c, S) {
    bg(c, S, COL.k); const m = S * .07;
    c.font = FONT(S * .48); c.textAlign = 'left'; c.lineWidth = Math.max(1, S * .008); c.strokeStyle = COL.g; c.strokeText('02', m - S * .01, S * .5);
    txt(c, 'HẠNG MỤC', m, S * .62, S * .045, 'rgba(255,255,255,.6)');
    txt(c, 'TRUYỀN', m, S * .75, S * .1, '#fff'); txt(c, 'CẢM HỨNG', m, S * .86, fitPx(c, 'CẢM HỨNG', S * .1, S - 2 * m), '#fff');
  },
];

function loadImg(url) {
  return new Promise((res) => {
    const im = new Image(); im.decoding = 'async'; im.crossOrigin = 'anonymous';
    im.onload = () => res(im.naturalWidth ? im : null); im.onerror = () => res(null); im.src = url;
  });
}
function tint(img, color, w, h) {
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  const c = cv.getContext('2d'); c.drawImage(img, 0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height);
  return cv;
}
function cover(c, im, S) {
  const s = Math.max(S / im.naturalWidth, S / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
  c.drawImage(im, (S - w) / 2, (S - h) / 2, w, h);
}

/* Ghép mọi card (ảnh thật hoặc mẫu) vào 1 tấm atlas: lưới cols × rows ô vuông cell px */
function buildAtlas(srcs, cell, maxTex, A) {
  const n = srcs.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
  cell = Math.max(64, Math.min(cell, Math.floor(maxTex / Math.max(cols, rows))));
  const cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = rows * cell;
  const c = cv.getContext('2d');
  srcs.forEach((src, i) => {
    c.save(); c.translate((i % cols) * cell, Math.floor(i / cols) * cell);
    c.beginPath(); c.rect(0, 0, cell, cell); c.clip();
    try { if (src.img) { bg(c, cell, COL.k); cover(c, src.img, cell); } else src.draw(c, cell, A); } catch (e) { console.warn('[spiral-ribbon] card lỗi', e); }
    c.restore();
  });
  return { canvas: cv, cols, rows, n, cell };
}

/* =====================================================================================================================
   [HIỆU ỨNG] initSpiralRibbon(opts) — xem đầu file. Trả Promise<api | false>
   ===================================================================================================================== */
export async function initSpiralRibbon(opts = {}) {
  const pick = (s) => (typeof s === 'string' ? document.querySelector(s) : s);
  const hero = pick(opts.el || '#hero-trophy'), sec = pick(opts.section || '#wy-s2');
  if (!hero || !sec || sec._wyRibbon) return false;
  sec._wyRibbon = 1;
  const wrap = sec.parentElement;
  const q = new URLSearchParams(location.search);
  const P = Object.assign({}, RIBBON_PRESET, opts.params || {});
  // điện thoại (≤ 760px) / màn dọc: mọi thông số đọc bản "<tên>Mobile" nếu có , không có thì dùng bản máy tính
  let mobNow = false;
  const E = new Proxy(P, { get(t, k) {
    if (mobNow && typeof k === 'string' && !k.endsWith('Mobile')) { const v = t[k + 'Mobile']; if (v !== undefined && v !== null && v !== '') return v; }
    return t[k];
  } });
  const D = { ...P };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setLen = () => sec.style.setProperty('--sr-len', String(clamp(+E.scrollLen || 1, 1, 20)));
  setLen();

  try {
    const T = await import('three');
    setLen();

    /* ---- 2 canvas trong hero: sau (dưới cúp) + trước (trên chữ, dưới logo / nav) ---- */
    const mkCv = (cls, before) => {
      let cv = hero.querySelector(`.${cls}`);
      if (!cv) { cv = Object.assign(document.createElement('canvas'), { className: `sr-cv ${cls}` }); hero.insertBefore(cv, before); }
      cv.setAttribute('aria-hidden', 'true'); return cv;
    };
    const cvB = mkCv('sr-cv--back', hero.querySelector(':scope > .ht-stage') || hero.querySelector(':scope > .ht-cv') || hero.firstChild);   // canvas cúp nằm trong .ht-stage
    const cvF = mkCv('sr-cv--front', hero.querySelector('.ht-words')?.nextSibling || null);
    const mkR = (canvas) => { const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); r.setClearColor(0x000000, 0); return r; };
    const rB = mkR(cvB), rF = mkR(cvF);

    const U = {
      uShift: { value: 0 }, uR: { value: 1 }, uK: { value: .1 }, uRho: { value: 1 }, uSize: { value: .3 }, uStep: { value: .32 },
      uBank: { value: 0 }, uWave: { value: 0 }, uWaveK: { value: 1 }, uSpin: { value: 1 }, uPhase: { value: 0 }, uTaper: { value: 0 }, uSway: { value: 0 }, uSwayK: { value: 1 },
      uMap: { value: null }, uGrid: { value: new T.Vector2(1, 1) }, uFog: { value: new T.Color() }, uPad: { value: .004 },
      uSide: { value: 0 }, uCorner: { value: E.corner }, uBlur: { value: 0 }, uFade: { value: E.depthFade }, uBackDim: { value: E.backDim },
      uShade: { value: E.shade }, uGloss: { value: E.gloss }, uView: { value: 0 },
    };
    const mat = new T.ShaderMaterial({ vertexShader: RIB_VS, fragmentShader: RIB_FS, uniforms: U, side: T.DoubleSide, transparent: true, premultipliedAlpha: true, depthTest: true, depthWrite: true });
    const mesh = new T.Mesh(new T.BufferGeometry(), mat); mesh.frustumCulled = false;
    const scene = new T.Scene(); scene.add(mesh);
    const camera = new T.PerspectiveCamera(E.fov, 1, .01, 80);

    /* ---- card: ảnh trong .sr-cards hoặc bộ mẫu ---- */
    const asset = (p) => new URL(p, import.meta.url).href;
    let A = null;   // logo, con ngựa, font: chỉ card mẫu cần → chỉ tải khi không có ảnh thật
    async function templateAssets() {
      if (A) return A;
      const [horse, brand] = await Promise.all([loadImg(opts.horse || asset('../assets/images/ngua-weyoung.webp')), loadImg(opts.brand || asset('../assets/icons/brand.svg'))]);
      try { await Promise.race([document.fonts.load(FONT(64)), new Promise((r) => setTimeout(r, 2500))]); } catch { /* không có font: dùng font hệ thống */ }
      return (A = { horse, brand, tint });
    }
    const maxTex = Math.min(rB.capabilities.maxTextureSize, rF.capabilities.maxTextureSize, 4096);
    let atlas = null, custom = null, geoKey = '';
    async function sources() {
      const urls = custom || [...sec.querySelectorAll('.sr-cards img')].map((im) => im.currentSrc || im.src).filter(Boolean);
      const imgs = (await Promise.all(urls.slice(0, 36).map(loadImg))).filter(Boolean);
      return imgs.length ? imgs.map((img) => ({ img })) : TEMPLATES.map((draw) => ({ draw }));
    }
    async function makeAtlas() {
      const cell = innerWidth <= 760 ? 384 : (devicePixelRatio || 1) > 1.25 ? 640 : 512;
      const srcs = await sources();
      const a = buildAtlas(srcs, cell, maxTex, srcs[0]?.draw ? await templateAssets() : null);
      const tex = new T.CanvasTexture(a.canvas);
      tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter;
      tex.anisotropy = Math.min(8, rB.capabilities.getMaxAnisotropy());
      atlas?.tex.dispose();
      atlas = { ...a, tex };
      U.uMap.value = tex; U.uGrid.value.set(a.cols, a.rows); U.uPad.value = 2 / a.cell;
      geoKey = '';
    }
    await makeAtlas();

    /* ---- hình học: mỗi card 1 dải 24 đoạn (cong mượt theo mặt trụ); đầu dải (card 0 / ảnh đầu tiên) đi trước ---- */
    function buildGeo(count) {
      const key = `${count},${atlas.n},${atlas.cols}`;
      if (key === geoKey) return; geoKey = key;
      const SEG = 24, pos = [], cell = [], idx = [];
      for (let c = 0; c < count; c++) {
        const img = (count - 1 - c) % atlas.n, col = img % atlas.cols, row = Math.floor(img / atlas.cols), base = pos.length / 3;
        for (let i = 0; i <= SEG; i++) { const u = i / SEG; pos.push(u, -.5, c, u, .5, c); cell.push(col, row, col, row); }
        for (let i = 0; i < SEG; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aCell', new T.Float32BufferAttribute(cell, 2)); g.setIndex(idx);
      mesh.geometry.dispose(); mesh.geometry = g;
    }

    /* ---- bố cục: đơn vị cảnh = chiều cao hero (ở độ sâu trục xoắn). Tính bán kính, cỡ card, bước xoắn, rồi quãng dịch chuyển:
       start = cả dải còn nằm dưới mép dưới màn · end = cả dải đã khuất trên mép trên (đo trên hình chiếu thật, kể cả nghiêng trục) ---- */
    let cssW = 1, cssH = 1, PR = 1, L = null, layKey = '';
    const v3 = new T.Vector3();
    function point(s, v, out) {   // = RIB_VS (cùng công thức) → đo chỗ card trên màn bằng JS
      const th = s / L.rho, st = Math.sin(th + L.phase), ct = Math.cos(th + L.phase), y = L.k * th, f = Math.max(.05, 1 + L.taper * y);
      const wx = -L.k * ct / L.rho, wy = L.R / L.rho, wz = L.k * st / L.rho;
      const b = L.bank + L.wave * Math.sin(s * L.waveK), cb = Math.cos(b), sb = Math.sin(b);
      const sz = v * L.size;
      return out.set((L.R * f * st + L.sway * Math.sin(y * L.swayK) + sz * (wx * cb + st * sb)) * L.spin, y + sz * wy * cb, L.R * f * ct + sz * (wz * cb + ct * sb)).applyMatrix4(mesh.matrixWorld);
    }
    function extent(shift) {   // mép trên / dưới (NDC) của các điểm mẫu đang nằm trong bề ngang màn
      let top = -1e9, bot = 1e9, any = false;
      for (let c = 0; c < L.count; c++) for (let u = 0; u <= 1; u += .5) for (let v = -.5; v <= .5; v += 1) {
        point(c * L.step + u * L.size + shift, v, v3);
        const dz = L.D - v3.z; if (dz < .02) continue;
        const x = v3.x / (dz * L.tan * L.aspect); if (Math.abs(x) > 1.15) continue;
        const y = v3.y / (dz * L.tan); any = true; if (y > top) top = y; if (y < bot) bot = y;
      }
      return { top, bot, any };
    }
    function shown(shift) {   // số card có tâm đã nằm hẳn trong màn (cả vòng trước lẫn vòng sau cúp)
      let n = 0;
      for (let c = 0; c < L.count; c++) {
        point(c * L.step + L.size / 2 + shift, 0, v3);
        const dz = L.D - v3.z; if (dz < .02) continue;
        if (Math.abs(v3.x / (dz * L.tan * L.aspect)) < .9 && Math.abs(v3.y / (dz * L.tan)) < .9) n++;
      }
      return n;
    }
    // bán kính máy tính theo bề ngang màn (đo như CSS media: gồm cả thanh cuộn): nội suy giữa các mốc 1024 · 1280 · 1440 · 1920 · 2560
    const radiusAt = (w) => {
      const pts = [[1024, P.radius1024], [1280, P.radius1280], [1440, P.radius], [1920, P.radius1920], [2560, P.radius2560]].map(([x, v]) => [x, Number.isFinite(+v) ? +v : +P.radius]);
      if (w <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) if (w <= pts[i][0]) { const [x0, v0] = pts[i - 1], [x1, v1] = pts[i]; return v0 + (v1 - v0) * (w - x0) / (x1 - x0); }
      return pts[pts.length - 1][1];
    };
    function layout() {
      const aspect = cssW / cssH, mob = cssW <= 760 || aspect < 1.05;
      const tan = Math.tan(clamp(E.fov, 5, 120) * DEG / 2), Dz = .5 / tan;
      // bán kính không vượt .82 × khoảng cách camera (góc nhìn càng rộng camera càng gần → bán kính tối đa càng nhỏ)
      const sc = mob ? clamp(+P.scaleMobile || 1, .2, 4) : 1;   // điện thoại: phóng cả dải (bán kính × sc, bước xoắn × sc → card × sc, hình dáng giữ nguyên)
      const rUse = (mob ? +E.radius : radiusAt(innerWidth)) * sc, R0 = Math.max(.02, rUse * aspect / 2), R = Math.min(Dz * .82, R0);
      const n0 = Math.max(2, Math.round(E.perTurn)), gap = Math.max(0, E.gap), tg = Math.max(0, E.turnGap);
      // bước xoắn = cao hero (ở độ sâu trục) ÷ số vòng trong khung; card theo số card mỗi vòng, nhưng bề dọc dải + khe tối thiểu
      // không được vượt bước xoắn → quá thì thu nhỏ card (các vòng không bao giờ đè nhau)
      const turns = clamp((+E.turns || 1) / sc, .3, 8), pitch = 1 / turns;
      const k = pitch / (2 * Math.PI), rho = Math.hypot(R, k);
      const want = 2 * Math.PI * rho / n0 / (1 + gap), fit = pitch / (R / rho + tg);
      const size = Math.min(want, fit), capped = want > fit * 1.001, n = 2 * Math.PI * rho / (size * (1 + gap));
      const step = size * (1 + gap), count = clamp(Math.round(E.count), 1, 400);
      // "Cao tổng" (stretch, chỉ điện thoại): giãn / nén đường xoắn theo chiều dọc SAU khi đã tính cỡ card → cỡ card giữ nguyên,
      // chỉ khoảng cách giữa các vòng đổi (nén mạnh quá thì các vòng có thể chồng lên nhau)
      const st = clamp(+E.stretch || 1, .2, 4), kS = k * st, rhoS = Math.hypot(R, kS), nS = 2 * Math.PI * rhoS / step;
      camera.fov = clamp(E.fov, 5, 120); camera.aspect = aspect; camera.position.set(0, 0, Dz); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
      mesh.position.set(+E.axisX || 0, E.axisY, +E.axisZ || 0); mesh.rotation.set(E.tiltX * DEG, 0, E.tiltZ * DEG, 'ZXY'); mesh.updateMatrixWorld(true);
      L = { R, k: kS, rho: rhoS, size, step, n: nS, count, len: (count - 1) * step + size, D: Dz, tan, aspect, mob,
        bank: E.bank * DEG, wave: E.wave * DEG, waveK: 2 * Math.PI / (Math.max(.5, E.waveLen) * step), spin: E.spin === 'ccw' ? -1 : 1,
        // đường đi (hiện chỉ điện thoại có thông số: phaseMobile · taperMobile · swayMobile · swayLenMobile · axisXMobile · axisZMobile)
        phase: (+E.phase || 0) * DEG, taper: +E.taper || 0, sway: +E.sway || 0, swayK: 2 * Math.PI / Math.max(.1, +E.swayLen || 1) };
      const ds = step * .5, below = 1.6 + R + Math.abs(E.axisY) + size;
      let s = -L.len - below * rhoS / kS, guard = 0;
      while (extent(s).top > -1 && guard++ < 60) s -= L.len + rhoS / kS;
      guard = 0; while (guard++ < 6000) { const e = extent(s + ds); if (e.any && e.top > -1) break; s += ds; }
      const hidden = s;   // dải vừa khuất hẳn dưới mép dưới
      guard = 0; while (guard++ < 6000) { s += ds; const e = extent(s); if ((e.any && e.bot > 1) || (!e.any && s > hidden + L.len)) break; }
      /* "hiện ra ngay": đẩy dải lên tới khi đã có lead card NẰM TRONG MÀN (đếm trên hình chiếu thật, không đếm quãng đường:
         vòng xoắn rộng hơn màn như trên điện thoại thì một đoạn dải chạy ngoài 2 mép). Không đủ chỗ cho lead card → dừng ở lúc đông nhất. */
      const need = clamp(+E.lead || 0, 0, count);
      let start = hidden;
      if (need > 0) {
        let best = 0, bestAt = hidden, hit = false;
        for (let x = hidden + ds; x < s && !hit; x += ds) { const n = shown(x); if (n > best) { best = n; bestAt = x; } hit = n >= need; }
        start = bestAt;
      }
      let end = s;
      /* vị trí lúc vào / lúc ra (chỉ điện thoại, bật "Tự đặt vị trí"): startY = đầu dải (card đầu) nằm ở độ cao này của màn khi dải vừa vào
         (sau cú cuộn đầu); endY = đuôi dải (card cuối) dừng ở độ cao này khi cuộn hết section. 0 = mép dưới, 1 = mép trên màn */
      if (E.posManual) {
        const yAt = (x) => { point(x, 0, v3); const dz = L.D - v3.z; return dz < .02 ? -9 : (v3.y / (dz * L.tan) + 1) / 2; };
        const seek = (from, to, ofs, want) => { for (let x = from; x <= to; x += ds * .25) if (yAt(x + ofs) >= want) return x; return to; };
        const sy = clamp(+E.startY || 0, 0, 1), ey = clamp(+E.endY || 0, 0, 1.2);
        start = seek(hidden, s + L.len, L.len, sy);
        end = Math.max(start + ds, seek(hidden, s + L.len * 2, 0, ey));
      }
      Object.assign(L, { hidden, start: Math.min(start, end), end });
      buildGeo(count);
      U.uR.value = R; U.uK.value = kS; U.uRho.value = rhoS; U.uSize.value = size; U.uStep.value = step;
      U.uBank.value = L.bank; U.uWave.value = L.wave; U.uWaveK.value = L.waveK; U.uSpin.value = L.spin;
      U.uPhase.value = L.phase; U.uTaper.value = L.taper; U.uSway.value = L.sway; U.uSwayK.value = L.swayK;
      stats.layout = { R: +R.toFixed(3), size: +size.toFixed(3), pitch: +pitch.toFixed(3), view: +turns.toFixed(2), turns: +(count / nS).toFixed(2),
        perTurn: +nS.toFixed(1), capped, rMax: R0 > R * 1.001 ? +(R / (aspect / 2)).toFixed(2) : 0, front: +(size * Dz / (Dz - R)).toFixed(3), back: +(size * Dz / (Dz + R)).toFixed(3), hidden: +hidden.toFixed(2), start: +L.start.toFixed(2), end: +L.end.toFixed(2), shown: L.start > hidden ? shown(L.start) : 0, mobile: mob, rUse: +rUse.toFixed(3), vw: innerWidth };
    }
    function resize() {
      const r = hero.getBoundingClientRect(); cssW = Math.max(1, Math.round(r.width)); cssH = Math.max(1, Math.round(r.height));
      mobNow = cssW <= 760 || cssW / cssH < 1.05;
      PR = Math.min(cssW <= 760 ? 1.85 : 1.75, devicePixelRatio || 1);
      if (cssW * cssH * PR * PR > 3.2e6) PR = Math.sqrt(3.2e6 / (cssW * cssH));
      for (const r2 of [rB, rF]) { r2.setPixelRatio(PR); r2.setSize(cssW, cssH, false); }
      Object.assign(stats, { w: cssW, h: cssH, pr: PR });
      layKey = ''; dirty = true;
    }

    /* ---- cuộn → vị trí dải ---- */
    const secLen = () => Math.max(1, sec.offsetHeight);
    /* hít 2 đầu trong 3px: làm tròn subpixel / đáy trang hụt vài px vẫn tới đúng 0 và 1 (cúp quay đủ vòng, dải chạy hết) */
    const progress = () => { const L2 = secLen(), y = -wrap.getBoundingClientRect().top; return y < 3 ? 0 : y > L2 - 3 ? 1 : clamp(y / L2, 0, 1); };
    /* tiến trình cuộn p → vị trí dải. Cú cuộn đầu (leadPx px kể từ enterAt): dải vọt từ chỗ khuất (hidden) lên chỗ đã lộ (start),
       chậm dần cho khớp tốc độ đoạn sau (h(t) = Δt + (Δ − m)t(1 − t), m = tốc độ đoạn sau) → không thấy giật; rồi chạy đều tới end.
       leadPx = 0: ngay lúc chưa cuộn dải đã nằm ở chỗ đã lộ. */
    function target(p) {
      const span = Math.max(.01, E.exitAt - E.enterAt), x = (p - E.enterAt) / span;
      // điện thoại, leadMode 'even' (mặc định): dải đi ĐỀU theo cuộn từ chỗ vừa khuất dưới mép tới cuối — không vọt lên ở cú cuộn đầu
      if (E.leadMode === 'even') return x >= 1 ? L.end : L.hidden + (L.end - L.hidden) * Math.max(0, x);
      const xl = L.start > L.hidden ? clamp(Math.max(0, +E.leadPx || 0) / (secLen() * span), 0, .5) : 0;
      const run = (f) => (f >= 1 ? L.end : L.start + (L.end - L.start) * Math.max(0, f));   // f ≥ 1 → đúng L.end (khỏi sai số dấu phẩy)
      if (xl <= 0) return run(x);
      if (x <= 0) return L.hidden;
      if (x >= xl) return run((x - xl) / (1 - xl));
      const t = x / xl, d = L.start - L.hidden, m = Math.min(2 * d, (L.end - L.start) / (1 - xl) * xl);
      return L.hidden + d * t + (d - m) * t * (1 - t);
    }

    function apply() {
      const lk = [cssW, cssH, mobNow, P.radius, E.fov, E.turns, E.turnsMobile, E.radius, E.radiusMobile, P.radius1024, P.radius1280, P.radius1920, P.radius2560, innerWidth, E.perTurn, E.perTurnMobile, P.scaleMobile, E.turnGap, E.gap, E.count, E.tiltX, E.tiltZ, E.axisY, E.bank, E.wave, E.waveLen, E.spin, E.lead, E.phase, E.taper, E.sway, E.swayLen, E.axisX, E.axisZ, E.stretch, E.posManual, E.startY, E.endY, E.leadMode].join();
      if (lk !== layKey) { layKey = lk; layout(); snap = true; }
      if (sec.style.getPropertyValue('--sr-len') !== String(clamp(+E.scrollLen || 1, 1, 20))) setLen();
      U.uCorner.value = clamp(E.corner, 0, .5); U.uFade.value = clamp(E.depthFade, 0, 1); U.uBackDim.value = clamp(E.backDim, 0, 1);
      U.uShade.value = E.shade; U.uGloss.value = E.gloss; U.uFog.value.set(E.fogColor).convertLinearToSRGB();
    }

    /* ---- vòng vẽ: chỉ chạy khi đang cuộn / đang trôi quán tính / vừa đổi thông số ---- */
    const stats = { fps: 0, ms: 0, at: 0, w: 1, h: 1, pr: 1, p: 0, state: 'out', layout: null };
    let cur = 0, vel = 0, smear = 0, last = 0, raf = 0, dirty = true, snap = true, wasVis = true, view = 0, ready = false, shownCv = true, near = true;
    function frame(now) {
      const t0 = performance.now();
      if (last && now > last) stats.fps += (1000 / (now - last) - stats.fps) * .12;
      const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
      apply();
      const p = progress(), tgt = target(p), prev = cur;
      const tau = reduced ? 0 : Math.max(0, E.inertia) * (cur < L.start || tgt < L.start ? .5 : 1);   // lúc mới hiện ra: bám nhanh gấp đôi
      if (snap) { cur = tgt; snap = false; } else cur = tau > 1e-3 && dt > 0 ? cur + (tgt - cur) * (1 - Math.exp(-dt / tau)) : tgt;
      if (Math.abs(tgt - cur) < L.size * 2e-4) cur = tgt;
      const v = dt > 0 ? (cur - prev) / dt : 0;
      vel += (v - vel) * (dt > 0 ? 1 - Math.exp(-dt * 14) : 1);
      smear = reduced ? 0 : Math.min(.35, Math.abs(vel) / 30 * Math.max(0, E.blur) / L.size);
      if (smear < .002) smear = 0;
      const vis = cur > L.hidden && cur < L.end;
      // [mobile-perf] dải khuất hẳn → ẩn luôn 2 canvas (visibility): GPU khỏi ghép 2 lớp trong suốt phủ kín hero ở mọi khung
      // (hero đứng yên, section 3, đoạn nối…). Hiện lại đúng khung dải bắt đầu vẽ.
      if (vis !== shownCv) { shownCv = vis; cvB.style.visibility = cvF.style.visibility = vis ? '' : 'hidden'; }
      sync();
      if (vis || wasVis || dirty) {
        U.uShift.value = cur; U.uBlur.value = smear; U.uView.value = view;
        const sides = E.layer === 'front' ? [null, 0] : E.layer === 'back' ? [0, null] : [-1, 1];
        [[rB, sides[0]], [rF, sides[1]]].forEach(([r, side]) => {
          if (side === null || !vis) { r.setRenderTarget(null); r.clear(); return; }
          U.uSide.value = side; r.render(scene, camera);
        });
      }
      wasVis = vis; dirty = false;
      Object.assign(stats, { p, at: now, ms: performance.now() - t0, state: !vis ? 'out' : cur !== tgt || smear ? 'move' : 'idle', shift: cur });
      return cur !== tgt || smear > 0;
    }
    /* ---- cúp + chữ đi theo dải: báo sự kiện 'sr:move' lên hero mỗi khi dải dịch (đã qua quán tính → cùng nhịp với dải).
       detail.t: dải đã chạy bao nhiêu phần quãng (0 = khuất dưới · 1 = khuất trên) · detail.angle: góc xoay thêm cho cúp (rad,
       ngược chiều dải, trophySpin vòng cho cả quãng) · detail.words: 0..1 hai cụm chữ đã ra khỏi màn bao nhiêu (initHeroWords nghe) ---- */
    const sent = { t: -1, angle: NaN, words: NaN };
    function sync() {
      const t = clamp((cur - L.hidden) / Math.max(1e-6, L.end - L.hidden), 0, 1);
      const angle = reduced ? 0 : -L.spin * 2 * Math.PI * (+E.trophySpin || 0) * t;
      const words = E.wordsOut > 0 ? clamp(t / E.wordsOut, 0, 1) : 0;
      if (t === sent.t && angle === sent.angle && words === sent.words) return;
      Object.assign(sent, { t, angle, words });
      hero._srMove = { t, angle, words };   // ai khởi tạo sau (cúp nạp chậm) đọc giá trị mới nhất ở đây
      hero.dispatchEvent(new CustomEvent('sr:move', { detail: hero._srMove }));
    }
    function loop(now) {
      raf = 0;
      if (document.hidden) return;
      if (frame(now) || dirty) raf = requestAnimationFrame(loop);
    }
    function kick() {
      if (raf || !ready || document.hidden) return;
      if (performance.now() - last > 200) last = 0;
      raf = requestAnimationFrame(loop);
    }

    /* ---- chạy thử: tự cuộn hết section 2 (dừng ngay khi người dùng tự cuộn / chạm / bấm phím) ---- */
    let playing = 0;
    const wrapTop = () => wrap.getBoundingClientRect().top + scrollY;
    function seek(p, smooth) { pageScroll(wrapTop() + clamp(p, 0, 1) * secLen(), smooth && !reduced); }
    function stopPlay() { if (playing) { cancelAnimationFrame(playing); playing = 0; } }
    function play(dur) {
      stopPlay();
      let p0 = progress(); if (p0 > .97) { seek(0); p0 = 0; }
      const ms = (dur ?? 2.4 * clamp(E.scrollLen, 1, 8)) * 1000 * (1 - p0), t0 = performance.now();
      const ease = (x) => (x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
      const step = (now) => { const x = Math.min(1, (now - t0) / ms); seek(p0 + (1 - p0) * ease(x)); playing = x < 1 ? requestAnimationFrame(step) : 0; };
      playing = requestAnimationFrame(step);
    }
    for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, stopPlay, { passive: true });

    // [mobile-perf] cuộn chỉ đánh thức vòng vẽ khi cụm onepage (hero + section 2, 3, đoạn nối) còn trong màn. Xuống tới các khối đề cử /
    // footer thì thôi (trước đây mỗi khung cuộn vẫn chạy frame(): đọc vị trí + dựng chuỗi khoá ~40 thông số, rồi không vẽ gì).
    // Ra / vào vùng đó (kể cả nhảy cuộn xa) → IntersectionObserver kick() 1 lần để dải chốt đúng trạng thái.
    new IntersectionObserver((es) => { near = es[es.length - 1].isIntersecting; kick(); }).observe(wrap);
    addEventListener('scroll', () => { if (near) kick(); }, { passive: true });
    new ResizeObserver(() => { resize(); kick(); }).observe(hero);
    document.addEventListener('visibilitychange', kick);
    resize(); apply();
    /* [mobile-perf] làm nóng trước: biên dịch shader + đẩy tấm ảnh card (atlas + mipmap) lên GPU NGAY lúc khởi tạo, cho cả 2 canvas.
       Trước đây việc này dồn vào khung đầu tiên dải hiện ra (đầu section 2) → điện thoại khựng mạnh đúng lúc dải bắt đầu xuất hiện. */
    for (const r of [rB, rF]) { try { r.initTexture?.(atlas.tex); r.compile(scene, camera); } catch (e) { /* bỏ qua: sẽ biên dịch lúc vẽ */ } }
    ready = true; frame(performance.now()); kick();
    sec.classList.add('is-ready');

    const api = {
      el: hero, section: sec, params: P, defaults: D, stats, reduced, camera, renderers: [rB, rF],
      get progress() { return progress(); },
      /** cuộn trang tới tiến trình p (0..1) của section 2 */
      seek, play, stopPlay, get playing() { return !!playing; },
      /** thử ảnh card: mảng URL (thứ tự = từ đầu dải); null = quay về ảnh trong .sr-cards / card mẫu */
      async setImages(urls) { custom = urls && urls.length ? urls : null; await makeAtlas(); layKey = ''; dirty = true; kick(); return atlas.n; },
      get cards() { return atlas.n; },
      /** chế độ xem: 0 kết quả · 1 chỉ ribbon (ẩn cúp + chữ) · 2 tô màu 2 lớp (xanh lá = trước cúp, tím = sau cúp) */
      view(n) { view = clamp(n | 0, 0, 2); hero.classList.toggle('sr-solo', view === 1); dirty = true; kick(); return view; },
      refresh() { apply(); dirty = true; kick(); },   // apply ngay → stats.layout mới
    };
    window.WYRibbon = api;
    return api;
  } catch (e) {
    console.error('[spiral-ribbon]', e);
    sec.classList.add('is-error');
    return false;
  }
}
