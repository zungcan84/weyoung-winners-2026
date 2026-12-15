/*! story-intro.js — SECTION 3: GIỚI THIỆU GIẢI kiểu scroll storytelling (onepage, hero vẫn ghim) — Figma 7112:18716 (khung 1 → 5)
 *
 *  Cuộn hết section 2 (dải card đã khuất) rồi cuộn tiếp qua section#wy-s3 — mọi bước chạy THEO THANH CUỘN (cuộn ngược là lùi lại):
 *    Khung 1  cúp giữ nguyên cỡ (không thu nhỏ), dòng "WEYOUNG ✱ AWARDS" hiện lên ở đáy khung + 2 quầng xanh nền hiện ra;
 *             cuộn tiếp thì dòng đó trôi lên theo thanh cuộn, đè qua cúp (hoà trộn difference), ra khỏi mép trên màn — cúp + quầng
 *             đứng chờ ở khung 1 tới khi dòng chữ đã qua cúp (brandPass) rồi mới sang khung 2
 *  Cụm chữ khung 2 / 3 hiện / ẩn y kiểu cover Impact Awards (tiêu đề "chất lỏng → chữ", mô tả "mờ → rõ"; rời chỗ thì chạy ngược)
 *    Khung 2  cúp xoay + dời sang trái, cụm chữ phải ("Gọi tên những người chiến thắng") trồi từ dưới lên theo đúng tốc độ cuộn,
 *             2 quầng xanh trôi tới chỗ của khung 2
 *    Khung 3  cúp dời sang phải, cụm chữ phải trôi khỏi màn, cụm chữ trái ("Cảm ơn khán giả…") trồi lên, 2 quầng trôi tới chỗ khung 3
 *    Khung 4  cụm chữ trái trôi khỏi màn, cúp quay về chính giữa, 2 quầng gộp thành 1 quầng lớn ở đáy
 *    Khung 5  (đoạn vòng nối #wy-gb, goo-bridge.js) viền gooey ôm mép khung co về thành vòng tròn → cúp thu nhỏ + dời về đúng TÂM vòng
 *             (không trôi lên), quầng xanh mờ đi · hero thôi ghim: cúp nằm yên trong hero, cuộn lên cùng hero trong lúc section
 *             Impact Awards (danh sách đề cử) trồi lên hợp nhất với vòng đó
 *  Giữa 2 khung: cúp + quầng đổi dần (êm 2 đầu). Quanh mỗi khung có 1 đoạn đứng yên (hold) để đọc chữ.
 *  Chữ đi theo thanh cuộn 1:1 (textSpeed) — như cuộn trang thường, chỉ dừng lại ở giữa màn trong đoạn đứng yên của khung đó.
 *  Suốt section 3 + khung 5 cúp vẫn nghiêng theo con trỏ (bộ riêng tiltYaw / tiltPitch / tiltFollow / tiltCalm, gửi kèm aw.tilt).
 *  Cúp nhận lệnh qua sự kiện 'aw:move' trên hero (detail { q, s, dx, dy, calm, yaw, pitch, roll, tilt }, cũng lưu ở hero._awMove; initTrophyHero nghe).
 *
 *  Dùng:
 *    import { initStoryIntro } from './story-intro.js';
 *    initStoryIntro({ el: '#hero-trophy', section: '#wy-s3', bridge: '#wy-gb', params: { …ghi đè STORY_PRESET } });
 *  HTML: trong hero: div.st-bg (2 quầng, đầu hero) + div.ht-stage (canvas cúp + h2.st-brand — chung nhóm hoà trộn để chữ difference
 *        chỉ với cúp) + div.st (2 khối .st-txt); section#wy-s3 = quãng cuộn.
 */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const pageScroll = (top, sm) => { const L = window.WYLenis; if (L) L.scrollTo(top, { immediate: !sm, force: true }); else scrollTo({ top, behavior: sm ? 'smooth' : 'instant' }); };

/* Thông số mặc định (truyền opts.params để ghi đè). Mốc = phần quãng section 3 (0 = vừa hết ribbon · 1 = cuối section 3).
   Vị trí: x, y = tâm theo khung hero (0 = mép trái / trên, 1 = mép phải / dưới). Cỡ cúp s = × cỡ cúp lúc mới hiện ở hero. */
export const STORY_PRESET = {
  // ---- Cuộn · Quãng cuộn (scrollLen: × chiều cao màn)
  scrollLen: 6,
  // ---- Cuộn · Mốc từng khung (f1…f4: lúc khung đó hoàn chỉnh · hold: bề rộng đoạn đứng yên quanh mỗi mốc)
  f1: .12, f2: .45, f3: .73, f4: 1, hold: .1,
  // ---- Cuộn · Chữ (textSpeed: chữ trôi bao nhiêu px mỗi px cuộn, 1 = như cuộn trang — cả 2 cụm chữ lẫn dòng WEYOUNG AWARDS
  //      · brandIn: dòng WEYOUNG AWARDS bắt đầu hiện; hết đoạn yên khung 1 thì trôi lên theo cuộn, đè qua cúp, ra khỏi mép trên
  //      · brandPass: dòng đó đi qua cúp tới đâu thì cúp mới bắt đầu sang khung 2 — tâm dòng chữ ở: 0 = tâm cúp · 1 = mép trên khung cúp
  //        · 1.5 = cao hơn mép trên nửa khung cúp (đã đi qua hẳn) — cúp + quầng đứng yên ở khung 1 trong lúc chờ)
  textSpeed: 1, brandIn: .02, brandPass: 1.5,
  // ---- Cuộn · Chữ hiện / ẩn (2 cụm chữ khung 2 · 3, kiểu cover Impact Awards — wy-sections.js initGooeyText): tiêu đề "chất lỏng → chữ",
  //      mô tả "mờ → rõ". txtIn: bắt đầu hiện khi mép trên cụm chữ trồi qua chừng này × cao màn. Hiện rồi thì giữ nguyên chữ đầy đủ,
  //      rời màn bằng cách trôi theo thanh cuộn (không mờ đi); ra hẳn khỏi màn mới đặt lại để lần sau hiện lại
  //      · txtOut: không còn dùng (giữ để không lỗi khi truyền vào)
  txtIn: .92, txtOut: .03,
  // ---- Cuộn · Cúp đứng yên (calm: 1 = tắt hẳn lơ lửng / lắc tự do / vết loang · calmEnd: tắt xong ở mốc này)
  calm: 1, calmEnd: .12,
  // ---- Cuộn · Rời màn (khung 5, theo vòng nối goo-bridge.js): viền gooey co về vòng tròn → cúp thu nhỏ + dời về đúng TÂM vòng (cùng nhịp viền co),
  //      hero thôi ghim → cúp nằm yên trong hero, cuộn lên cùng hero trong lúc section Impact Awards trồi lên khớp vào vòng.
  //      ringFit: cỡ cúp trong vòng (đường chéo khung cúp = chừng này × đường kính vòng)
  //      · exitStart / exitEnd: đoạn mờ đi (phần quãng 0 = hết section 3 · 1 = vòng gooey khớp vòng lớn Impact Awards)
  //      · glowFade: quầng xanh mờ đi bao nhiêu (1 = mất hẳn) · exitFade: cúp mờ đi bao nhiêu (0 = giữ rõ)
  ringFit: .72, exitStart: .2, exitEnd: .9, glowFade: 1, exitFade: 0,
  // ---- Cuộn · Làm mượt trên màn cảm ứng (giây): cúp + quầng xanh bám theo thanh cuộn trễ chừng này → vuốt nhanh không nhảy cóc giữa
  //      các khung (chữ vẫn đi đúng theo cuộn). 0 = tắt (đặt thẳng theo cuộn như máy tính)
  smoothTouch: .14,
  // ---- Tương tác · Nghiêng theo con trỏ (section 3 + khung 5): tiltYaw / tiltPitch = góc tối đa khi con trỏ ở sát mép hero (độ)
  //      · tiltFollow: độ bám (1/s) · tiltCalm: bớt lắc tự do khi đang rê (0..1, chỉ thấy khi "Mức tắt chuyển động" < 1)
  tiltYaw: 25, tiltPitch: 14, tiltFollow: 4.1, tiltCalm: .7,
  // ---- Cúp · máy tính (> 760px, màn ngang): tâm x / y, cỡ s, xoay ngang yaw / ngửa pitch / nghiêng roll (độ) ở từng khung
  t1x: .5, t1y: .455, t1s: 1, t1yaw: 8, t1pitch: -6, t1roll: 0,
  t2x: .29, t2y: .52, t2s: 1.3, t2yaw: 38, t2pitch: -8, t2roll: 0,
  t3x: .69, t3y: .5, t3s: 1.4, t3yaw: -66, t3pitch: -4, t3roll: -15,
  t4x: .5, t4y: .5, t4s: 1.2, t4yaw: 8, t4pitch: -6, t4roll: 0,
  // ---- Cúp · điện thoại (≤ 760px / màn dọc)
  m1x: .5, m1y: .42, m1s: 1, m1yaw: 8, m1pitch: -6, m1roll: 0,
  m2x: .5, m2y: .3, m2s: .95, m2yaw: 30, m2pitch: -4, m2roll: 0,
  m3x: .5, m3y: .3, m3s: .95, m3yaw: -55, m3pitch: -4, m3roll: -12,
  m4x: .5, m4y: .45, m4s: 1.1, m4yaw: 8, m4pitch: -6, m4roll: 0,
  // ---- Chữ · vị trí (máy tính: txR / txL = mép trái cụm chữ phải / trái × bề ngang khung, ty = tâm dọc · điện thoại: tyMobile)
  //      brandY: tâm dọc dòng WEYOUNG AWARDS (máy tính / điện thoại)
  txR: .5767, txL: .069, ty: .5, tyMobile: .72, brandY: .89, brandYMobile: .86,
  // ---- Nền · quầng xanh (Figma Ellipse 95 = quầng A · Ellipse 96 = quầng B; màu + độ đậm chung · mờ dần ra mép: soft)
  gColor: '#2a9d59', gAlpha: 1, gSoft: .45,
  // ---- Nền · quầng ở từng khung: x, y = tâm × khung · w, h = cỡ × cạnh dài khung · r = xoay (độ) · o = độ đậm 0..1
  a1x: .075, a1y: .99, a1w: 1.015, a1h: .545, a1r: 0, a1o: .75,
  b1x: .801, b1y: -.08, b1w: 1.838, b1h: .59, b1r: 0, b1o: .45,
  a2x: -.124, a2y: -.045, a2w: 1.64, a2h: 1.149, a2r: -15, a2o: .9,
  b2x: 1.119, b2y: .919, b2w: 1.2, b2h: .967, b2r: 0, b2o: .65,
  a3x: 1.065, a3y: -.057, a3w: 1.147, a3h: 1.149, a3r: 30, a3o: .82,
  b3x: .069, b3y: 1.212, b3w: 1.809, b3h: .912, b3r: 0, b3o: .62,
  a4x: .5, a4y: 1, a4w: 1.437, a4h: 1.44, a4r: 0, a4o: .78,
  b4x: .5, b4y: 1.1, b4w: 1.2, b4h: .9, b4r: 0, b4o: 0,
};

const TR = ['x', 'y', 's', 'yaw', 'pitch', 'roll'], GK = ['x', 'y', 'w', 'h', 'r', 'o'];

export async function initStoryIntro(opts = {}) {
  const pick = (s) => (typeof s === 'string' ? document.querySelector(s) : s);
  const hero = pick(opts.el || '#hero-trophy'), sec = pick(opts.section || '#wy-s3'), gb = pick(opts.bridge || '#wy-gb');
  const box = hero?.querySelector('.st'), bg = hero?.querySelector('.st-bg');
  if (!hero || !sec || !box || sec._wyStory) return false;
  sec._wyStory = 1;
  const brand = hero.querySelector('.st-brand'), txt = [...box.querySelectorAll('.st-txt')];   // txt[0] = khung 2 (phải) · txt[1] = khung 3 (trái)
  const blobs = bg ? [...bg.querySelectorAll('.st-g')] : [];
  const canvas = hero.querySelector('.ht-cv');
  const P = Object.assign({}, STORY_PRESET, opts.params || {});
  const D = { ...P };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document.scrollingElement || document.documentElement;
  const setLen = () => sec.style.setProperty('--st-len', String(clamp(+P.scrollLen || 1, 1, 14)));
  setLen();
  setLen();

  /* ---- quầng xanh: 1 ô vuông 200px tô radial-gradient mờ dần (bản xấp xỉ elip làm mờ Gaussian của Figma), kéo giãn bằng transform
     → cuộn chỉ đổi transform / opacity (GPU ghép lớp), không vẽ lại. Dựng lại gradient khi đổi màu / độ mềm. */
  let gKey = '';
  function paintBlobs() {
    const key = `${P.gColor}|${P.gSoft}`;
    if (key === gKey) return;
    gKey = key;
    const h = String(P.gColor || '#2a9d59').replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16) || 0x2a9d59;
    const rgb = `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    const rho = clamp(+P.gSoft || .45, .05, .95), sd = (1 - rho) / 2.2;
    const erf = (x) => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
    // trừ phần đuôi còn lại ở mép (t = 1): điểm dừng cuối phải đúng 0 — radial-gradient kéo dài màu điểm dừng cuối ra hết 4 góc ô
    // vuông, đuôi ≈ 1.4% còn sót thì cả ô (đã kéo giãn + xoay) phủ 1 lớp xanh rất nhạt có MÉP CỨNG → phần nền ngoài ô thành mảng xám
    // "trắng mờ" cạnh thẳng / chéo. Trừ đi rồi chia lại → quầng tắt hẳn đúng ở mép elip, ngoài elip trong suốt.
    const Phi = (x) => .5 * (1 + erf(x / Math.SQRT2)), tail = Phi((rho - 1) / sd), top = Phi(rho / sd) - tail;
    const stops = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; stops.push(`rgba(${rgb}, ${Math.max(0, (Phi((rho - t) / sd) - tail) / top).toFixed(3)}) ${(t * 100).toFixed(1)}%`); }
    for (const b of blobs) b.style.backgroundImage = `radial-gradient(closest-side, ${stops.join(', ')})`;
  }

  /* ---- 2 cụm chữ hiện / ẩn — CHÉP kiểu cover Impact Awards (wy-sections.js initGooeyText, cùng thông số):
       tiêu đề "chất lỏng → chữ" 1.33s: mỗi ký tự 1 <span class="gt-c"> đứng yên đúng chỗ, cả dòng qua bộ lọc SVG goo (feGaussianBlur + ngưỡng
       alpha 0 0 0 16 −6) + blur ngoài giảm dần, ký tự tỏ dần theo thứ tự đọc · mô tả "mờ → rõ" 1.1s (blur 14px → 0, trong suốt → rõ,
       cubic-bezier(.22, .7, .2, 1)) · cách nhau .12s (trên trước). Khác cover: không đợi ra khỏi màn mới đặt lại — rời chỗ đứng thì chạy NGƯỢC
       (mô tả tan trước, ký tự cuối tắt trước) → thấy chữ biến mất. Chữ gốc giữ trong .wy-sr cho trình đọc màn hình. Giảm chuyển động: hiện ngay. */
  const GT_DUR = .8, BT_DUR = .9, STAG = .12;
  // hiện: tiêu đề xong (gần rõ hẳn) rồi mới tới mô tả — mô tả chờ chừng này giây sau khi tiêu đề bắt đầu
  const DESC_AFTER = .65;
  const bez = (x1, y1, x2, y2) => { const f = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
    return (t) => { let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (f(x1, x2, m) < t) lo = m; else hi = m; } return f(y1, y2, (lo + hi) / 2); }; };
  const btEase = bez(.22, .7, .2, 1);
  const TX = reduced ? [] : txt.map((el, ci) => {
    const items = [];
    const h = el.querySelector('.st-h'), p = el.querySelector('.st-p');
    if (h) {
      const NS = 'http://www.w3.org/2000/svg';
      let defs = document.getElementById('st-gt-defs');
      if (!defs) { defs = document.createElementNS(NS, 'svg'); defs.id = 'st-gt-defs'; defs.setAttribute('aria-hidden', 'true'); defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.appendChild(defs); }
      const id = 'st-gt-' + ci, f = document.createElementNS(NS, 'filter'); f.id = id;
      for (const [k, v] of [['x', '-10%'], ['y', '-30%'], ['width', '120%'], ['height', '160%'], ['color-interpolation-filters', 'sRGB']]) f.setAttribute(k, v);
      const blur = document.createElementNS(NS, 'feGaussianBlur'); blur.setAttribute('in', 'SourceGraphic'); blur.setAttribute('stdDeviation', '0');
      const cm = document.createElementNS(NS, 'feColorMatrix'); cm.setAttribute('type', 'matrix'); cm.setAttribute('values', '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6');
      f.append(blur, cm); defs.appendChild(f);
      // tách ký tự (giữ <br>, từ nằm trong .gt-w để không gãy giữa từ; NFC để dấu tiếng Việt không tách khỏi chữ)
      const sr = document.createElement('span'); sr.className = 'wy-sr'; sr.textContent = h.textContent.replace(/\s+/g, ' ').trim();
      const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
      const chars = [];
      const walk = (node, into) => {
        for (const n of [...node.childNodes]) {
          if (n.nodeType === 3) {
            for (const part of n.textContent.normalize('NFC').split(/(\s+)/)) {
              if (!part) continue;
              if (/^\s+$/.test(part)) { into.appendChild(document.createTextNode(' ')); continue; }
              const w = document.createElement('span'); w.className = 'gt-w';
              for (const ch of part) { const c = document.createElement('span'); c.className = 'gt-c'; c.textContent = ch; w.appendChild(c); chars.push({ el: c }); }
              into.appendChild(w);
            }
          } else if (n.nodeName === 'BR') into.appendChild(document.createElement('br'));
          else if (n.nodeType === 1) { const k = n.cloneNode(false); into.appendChild(k); walk(n, k); }
        }
      };
      walk(h, vis);
      h.textContent = ''; h.append(sr, vis);
      chars.forEach((c, i) => { c.d = chars.length > 1 ? i / (chars.length - 1) : 0; });
      items.push({ goo: true, el: h, id, blur, chars, fs: 16, dur: GT_DUR, v: 0, wait: 0, p: -1 });
    }
    if (p) items.push({ goo: false, el: p, dur: BT_DUR, v: 0, wait: 0, p: -1 });
    return { on: false, items };
  });
  function paintTx(it) {
    const v = clamp(it.v, 0, 1);
    if (Math.abs(v - it.p) < .002) return;
    it.p = v;
    if (!it.goo) { const e = btEase(v); it.el.style.filter = v >= .999 ? '' : `blur(${(14 * (1 - e)).toFixed(2)}px) opacity(${e.toFixed(3)})`; return; }
    if (v >= .999) { it.el.style.filter = ''; for (const c of it.chars) c.el.style.opacity = ''; return; }
    const k = Math.pow(1 - v, 1.4);
    it.el.style.filter = v <= 0 ? '' : `url(#${it.id}) blur(${(it.fs * .27 * k).toFixed(2)}px)`;   // ẩn hẳn: mọi ký tự trong suốt → khỏi chạy bộ lọc
    it.blur.setAttribute('stdDeviation', (it.fs * .252 * Math.pow(1 - v, 1.6) + .01).toFixed(2));
    for (const c of it.chars) { const q0 = clamp((v - c.d * .4) / .45, 0, 1); c.el.style.opacity = (q0 * q0 * (3 - 2 * q0)).toFixed(3); }
  }
  TX.forEach((c) => c.items.forEach(paintTx));
  let txRaf = 0, txLast = 0;
  function txTick(now) {
    txRaf = 0;
    const dt = txLast ? Math.min(.25, Math.max(0, (now - txLast) / 1000)) : 0; txLast = now;   // đếm theo giờ thật: máy rớt khung không làm tiêu đề chậm lại
    let busy = false;
    for (const c of TX) {
      const to = c.on ? 1 : 0;
      for (const it of c.items) {
        if (it.v === to) continue;
        busy = true;
        if (it.wait > 0) { it.wait -= dt; continue; }
        it.v = to ? Math.min(1, it.v + dt / it.dur) : Math.max(0, it.v - dt / it.dur);
        paintTx(it);
      }
    }
    if (busy) txRaf = requestAnimationFrame(txTick); else txLast = 0;
  }
  // hiện (on) / ẩn: phần tử đang đứng ở đầu kia thì đợi lần lượt .12s (hiện: tiêu đề trước · ẩn: mô tả trước); đang chạy dở thì quay đầu ngay
  function setTx(c, on) {
    if (!c || c.on === on) return;
    c.on = on;
    const n = c.items.length;
    c.items.forEach((it, i) => { it.wait = it.v === (on ? 0 : 1) ? (on ? (i ? DESC_AFTER : 0) : (n - 1 - i) * STAG) : 0; });
    if (!txRaf) { txLast = 0; txRaf = requestAnimationFrame(txTick); }
  }

  // hiện ngay đủ chữ, không chạy hiệu ứng (cuộn ngược lên gặp lại cụm chữ)
  function showTx(c) {
    if (!c) return;
    c.on = true;
    for (const it of c.items) { it.v = 1; it.wait = 0; paintTx(it); }
  }
  // đặt lại về ẩn ngay (chỉ gọi khi cụm chữ đã khuất khỏi màn → không thấy)
  function resetTx(c) {
    if (!c || (!c.on && c.items.every((it) => it.v === 0))) return;
    c.on = false;
    for (const it of c.items) { it.v = 0; it.wait = 0; paintTx(it); }
  }

  /* ---- đo ---- */
  const M = { W: 0, H: 0, dirty: true, bh: [0, 0], brH: 0 };
  function measure() {
    M.W = hero.clientWidth; M.H = hero.clientHeight;
    M.bh = txt.map((t) => t.offsetHeight);
    M.brH = brand ? brand.offsetHeight : 0;
    for (const c of TX) for (const it of c.items) if (it.goo) { it.fs = parseFloat(getComputedStyle(it.el).fontSize) || 16; it.p = -1; paintTx(it); }
    M.dirty = false;
  }
  const isMob = () => !(M.W > 760 && M.W / Math.max(1, M.H) >= 1.05);
  const restBox = () => hero._trophyBox || (() => { const w = M.W, h = M.H, tw = w > 760 ? w * .31 : w * .82, th = tw * .653; return { l: (w - tw) / 2, r: (w + tw) / 2, t: (h - th) / 2, b: (h + th) / 2 }; })();

  /* ---- quãng cuộn: từ lúc section 2 vừa hết (mép dưới hero đang ghim chạm đỉnh section 3) tới cuối section 3 ---- */
  const heroOuter = () => { const cs = getComputedStyle(hero); return hero.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); };
  function range() {
    const a = sec.getBoundingClientRect().top + scrollY - heroOuter();
    const b = Math.min(a + sec.offsetHeight, Math.max(0, doc.scrollHeight - innerHeight));
    return [a, Math.max(a + 1, b)];
  }
  function progress() {
    const [a, b] = range(), y = scrollY;
    return y - a < 3 ? 0 : b - y < 3 ? 1 : clamp((y - a) / (b - a), 0, 1);
  }
  /* đoạn khung 5 (rời màn): từ hết section 3 tới lúc vòng gooey khớp vòng lớn section 4 (goo-bridge.js: mốc a → c1) */
  function exitRange(endS3) {
    const r = window.WYBridge?.ranges?.();
    if (r) return [r.a, r.c1];
    const len = gb ? gb.offsetHeight : innerHeight;
    return [endS3, endS3 + len + innerHeight * .6];
  }

  /* ---- khung hình: giá trị cúp / quầng ở mốc k (0 = lúc ribbon vừa hết) ---- */
  function trophyKey(k, mob, rest) {
    if (k === 0) return { x: rest.x, y: rest.y, s: 1, yaw: 0, pitch: 0, roll: 0 };
    const p = (mob ? 'm' : 't') + k, o = {};
    for (const n of TR) o[n] = +P[p + n] || 0;
    return o;
  }
  function glowKey(id, k) {
    const o = {};
    for (const n of GK) o[n] = +P[id + Math.max(1, k) + n] || 0;
    if (k === 0) o.o = 0;   // trước khung 1: quầng đứng sẵn chỗ khung 1, chưa hiện
    return o;
  }
  /* các mốc đứng yên: [0, rest] · [f1−h, f1+h] · [f2−h, f2+h] · [f3−h, f3+h] · [f4−h, 1] (kẹp tăng dần) → nội suy êm giữa 2 mốc liền nhau.
     pass (phần quãng): khung 1 đứng yên tới mốc này (lúc dòng WEYOUNG AWARDS đã trôi qua cúp) rồi mới sang khung 2 */
  function stops(pass = 0) {
    const h = clamp(+P.hold || 0, 0, .4) / 2, f = [P.f1, P.f2, P.f3, P.f4].map((v) => clamp(+v || 0, 0, 1));
    for (let i = 1; i < 4; i++) f[i] = Math.max(f[i], f[i - 1]);
    const S = [[0, 0]];
    f.forEach((v, i) => { S.push([Math.max(S[S.length - 1][0], v - h), i + 1]); if (i < 3) S.push([Math.max(v - h, Math.min(Math.max(v + h, i ? 0 : pass), f[i + 1] - h)), i + 1]); });
    return { S, f, h };
  }
  function at(q, S, get) {
    if (q <= S[0][0]) return get(S[0][1]);
    for (let i = 1; i < S.length; i++) {
      if (q <= S[i][0]) {
        const [q0, k0] = S[i - 1], [q1, k1] = S[i];
        const A = get(k0); if (k0 === k1 || q1 - q0 < 1e-6) return get(k1);
        const B = get(k1), e = smooth((q - q0) / (q1 - q0)), o = {};
        for (const n in A) o[n] = lerp(A[n], B[n], e);
        o._seg = [k0, k1, e];
        return o;
      }
    }
    return get(S[S.length - 1][1]);
  }

  /* ---- mỗi lần cuộn ---- */
  const stats = { fps: 0, ms: 0, at: 0, w: 1, h: 1, pr: devicePixelRatio || 1, q: 0, ex: 0, frame: 0, state: 'before', mobile: false, trophy: null };
  const sent = {};
  let raf = 0, last = 0, cvFade = false;
  /* [mượt] màn cảm ứng (cuộn gốc của máy, không qua Lenis): vuốt nhanh làm thanh cuộn nhảy cả đoạn mỗi khung → cúp + quầng xanh (đặt thẳng
     theo vị trí cuộn) nhảy cóc giữa các khung hình. Cúp + quầng đi theo tiến trình ĐÃ LÀM MƯỢT (qS bám q với hằng số thời gian smoothTouch giây)
     → vuốt nhanh vẫn trôi liền. Chữ vẫn đi đúng 1:1 theo thanh cuộn. Nhảy xa (link neo, tải lại giữa trang) thì đặt thẳng, không trôi.
     Máy tính: Lenis đã làm mượt cuộn → không làm mượt thêm (khỏi trễ). */
  const touchUI = matchMedia('(hover: none) and (pointer: coarse)').matches;
  let qS = NaN;
  function update(now = performance.now()) {
    raf = 0;
    const t0 = performance.now();
    const fdt = last && now > last ? Math.min(.1, (now - last) / 1000) : 0;
    if (last && now > last) stats.fps += (1000 / (now - last) - stats.fps) * .12;
    last = now;
    if (M.dirty || hero.clientWidth !== M.W || hero.clientHeight !== M.H) measure();
    paintBlobs();
    const W = M.W, H = M.H, mob = isMob(), y = scrollY;
    const [a, b] = range(), len = b - a, q = progress();
    const bx = restBox(), cx = (bx.l + bx.r) / 2, cy = (bx.t + bx.b) / 2;
    const rest = { x: cx / Math.max(1, W), y: cy / Math.max(1, H) };
    // dòng WEYOUNG AWARDS: hết đoạn yên khung 1 (q1) thì trôi lên theo cuộn; cúp + quầng chờ ở khung 1 tới khi tâm dòng chữ lên tới
    // tâm cúp khung 1 − brandPass × nửa chiều cao khung cúp (pass) rồi mới sang khung 2
    const sp = Math.max(.05, +P.textSpeed || 1), tyc = (mob ? P.tyMobile : P.ty) * H;
    const base = stops(), q1 = Math.max(base.f[0] - base.h, Math.min(base.f[0] + base.h, base.f[1] - base.h));
    const T1 = trophyKey(1, mob, rest), by0 = mob ? H - 24 - M.brH / 2 : P.brandY * H;
    const yPass = T1.y * H - clamp(+(P.brandPass ?? 1.5), -2, 4) * (bx.b - bx.t) * Math.max(.05, T1.s) / 2;
    const pass = brand ? q1 + Math.max(0, by0 - yPass) / sp / Math.max(1, len) : 0;
    const { S, f, h } = stops(pass);
    // khung 5: quầng xanh (+ cúp nếu exitFade > 0) mờ đi theo đoạn vòng nối
    const [ea, eb] = exitRange(b), ex0 = ea + (eb - ea) * clamp(+P.exitStart || 0, 0, 1), ex1 = ea + (eb - ea) * clamp(+P.exitEnd || 1, 0, 1);
    const ex = ex1 > ex0 ? smooth((y - ex0) / (ex1 - ex0)) : y >= ex1 ? 1 : 0;

    // ---- tiến trình làm mượt cho cúp + quầng (chỉ màn cảm ứng không có Lenis cuộn hộ)
    const tau = touchUI && !reduced && !window.WYLenis?.options?.syncTouch ? Math.max(0, +P.smoothTouch || 0) : 0;
    if (!tau || !Number.isFinite(qS) || Math.abs(q - qS) > .3) qS = q;
    else { qS += (q - qS) * (1 - Math.exp(-fdt / tau)); if (Math.abs(q - qS) < 2e-4) qS = q; }
    const qT = qS, settling = qT !== q;

    // ---- cúp
    const T = at(qT, S, (k) => trophyKey(k, mob, rest));
    let tx = T.x * W, ty = T.y * H, ts = Math.max(.05, T.s);   // tâm hình cúp (px trong hero) + cỡ
    // khung 5: viền gooey co về vòng tròn (k 0 → 1) → cúp dời về đúng tâm vòng + thu vừa lòng vòng, cùng nhịp. Tâm vòng chờ đứng yên trên
    // màn; hero thôi ghim (cuộn qua mốc b) thì gốc hero tính như lúc còn ghim → cúp nằm yên trong hero, cuộn lên cùng hero
    const R = y >= b - 2 ? window.WYBridge?.ring?.() : null, rk = R && R.ring ? clamp(R.k, 0, 1) : 0;
    if (rk > 0) {
      const o = hero.getBoundingClientRect(), ox = o.left + hero.clientLeft, oy = o.top + hero.clientTop + Math.max(0, y - R.b);
      const sR = clamp(+P.ringFit || .72, .05, 3) * 2 * R.r / Math.max(1, Math.hypot(bx.r - bx.l, bx.b - bx.t));
      tx = R.x - ox + (tx - W / 2) * (1 - rk); ty = R.y - oy + (ty - H / 2) * (1 - rk);
      ts *= (Math.max(.05, sR) / ts) ** rk;
    }
    const calm = clamp(+P.calm, 0, 1) * smooth(q / Math.max(.01, +P.calmEnd || .01));
    const tilt = { yaw: +P.tiltYaw || 0, pitch: +P.tiltPitch || 0, follow: Math.max(.1, +P.tiltFollow || 4.1), calm: clamp(+P.tiltCalm || 0, 0, 1) };
    const m = { q, s: ts, dx: tx - cx, dy: ty - cy, calm, yaw: T.yaw, pitch: T.pitch, roll: T.roll, tilt, tk: `${tilt.yaw}|${tilt.pitch}|${tilt.follow}|${tilt.calm}` };
    if (qT <= 0 && ex <= 0) Object.assign(m, { s: 1, dx: 0, dy: 0, yaw: 0, pitch: 0, roll: 0 });
    if (TR.concat(['dx', 'dy', 'calm', 'tk']).some((n) => m[n] !== sent[n])) {
      Object.assign(sent, m); hero._awMove = m;
      hero.dispatchEvent(new CustomEvent('aw:move', { detail: m }));
    } else if (hero._awMove) hero._awMove.q = q;
    // mờ cúp (khung 5, exitFade > 0): tắt transition hiện dần của canvas trong lúc chỉnh, trả lại khi về rõ hẳn
    const fade = 1 - clamp(+P.exitFade || 0, 0, 1) * ex;
    if (canvas) {
      if (fade < .999) { canvas.style.transition = 'none'; canvas.style.opacity = fade.toFixed(3); cvFade = true; }
      else if (cvFade) { canvas.style.opacity = ''; canvas.style.transition = ''; cvFade = false; }
    }

    // ---- quầng xanh
    const U = Math.max(W, H), gA = clamp(+P.gAlpha, 0, 1) * (1 - clamp(+(P.glowFade ?? 1), 0, 1) * ex);
    blobs.forEach((el, i) => {
      const id = i ? 'b' : 'a', G = at(qT, S, (k) => glowKey(id, k)), o = clamp(G.o, 0, 1) * gA;
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o > .002 ? 'visible' : 'hidden';
      if (o > .002) el.style.transform = `translate3d(${(G.x * W).toFixed(1)}px, ${(G.y * H).toFixed(1)}px, 0) rotate(${G.r.toFixed(2)}deg) scale(${(G.w * U / 200).toFixed(4)}, ${(G.h * U / 200).toFixed(4)})`;
    });

    // ---- dòng WEYOUNG ✱ AWARDS (khung 1): hiện "mờ → rõ" + trồi nhẹ tới f1 − h, đứng yên trong đoạn yên của khung 1, rồi trôi lên theo
    //      thanh cuộn (× textSpeed, như 2 cụm chữ) — đè qua cúp (mix-blend-mode: difference ở CSS) và ra khỏi mép trên màn, không mờ tan.
    //      Cúp chờ ở khung 1 tới mốc pass (dòng chữ đã qua cúp) mới sang khung 2
    if (brand) {
      const kIn = smooth((q - P.brandIn) / Math.max(.01, f[0] - h - P.brandIn));
      const pE = a + q1 * len, up = y > pE ? (y - pE) * sp : 0;   // pE: hết đoạn yên khung 1
      const by = by0 - up, vis = kIn > .002 && by + M.brH / 2 > -40;
      brand.style.visibility = vis ? 'visible' : 'hidden';
      if (vis) {
        brand.style.transform = `translate3d(-50%, calc(${by.toFixed(1)}px - 50% + ${((1 - kIn) * 48).toFixed(1)}px), 0)`;
        brand.style.opacity = kIn.toFixed(3);
        brand.style.filter = kIn > 0 && kIn < 1 && !reduced ? `blur(${((1 - kIn) * 12).toFixed(2)}px)` : '';
      }
    }

    // ---- 2 cụm chữ (khung 2 · khung 3): đứng giữa trong đoạn yên của khung, ngoài đoạn đó trôi theo thanh cuộn (× textSpeed).
    //      Hiện (kiểu cover Impact Awards) khi mép trên cụm trồi qua txtIn × cao màn, rồi giữ nguyên — rời màn bằng cách trôi theo cuộn, không mờ đi
    txt.forEach((el, i) => {
      const fi = f[i + 1], pS = a + (fi - h) * len, pE = a + Math.min(fi + h, i === 0 ? f[2] - h : 1) * len;
      const off = y < pS ? (pS - y) * sp : y > pE ? -(y - pE) * sp : 0;
      const top = tyc - M.bh[i] / 2 + off, vis = top < H + 40 && top + M.bh[i] > -40 && q > 0;
      el.style.visibility = vis ? 'visible' : 'hidden';
      if (vis) {
        const x = mob ? 0 : ((i ? P.txL : P.txR) * W);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      }
      // hiện 1 lần khi trồi qua txtIn rồi GIỮ NGUYÊN chữ đầy đủ — rời màn là do trôi theo thanh cuộn, không mờ tan. Chỉ khi cụm chữ đã
      // ra hẳn khỏi màn (không còn thấy) mới đặt lại về trạng thái ẩn (tức thì, không chạy hiệu ứng) để lần sau quay lại thì hiện lại
      const inPx = clamp(+(P.txtIn ?? .92), 0, 1.5) * H - (tyc - M.bh[i] / 2);
      if (!vis || q <= 0) resetTx(TX[i]);
      else if (off < 0 && !TX[i]?.on) showTx(TX[i]);   // trồi vào từ mép trên (cuộn ngược lên): hiện ngay, không hiệu ứng
      else if (off <= Math.max(0, inPx)) setTx(TX[i], true);
    });

    box.classList.toggle('is-on', q > 0);
    const fr = q <= 0 ? 0 : T._seg ? -1 : S.reduce((acc, [qq, kk]) => (q >= qq ? kk : acc), 0);
    const state = rk > 0 ? (rk < 1 ? 'ringing' : y > R.b ? 'away' : 'inring') : ex > 0 ? (ex < 1 ? 'exit' : 'gone') : q <= 0 ? 'before' : T._seg ? `to${T._seg[1]}` : `f${fr}`;
    Object.assign(stats, { q, ex, rk, frame: fr, state, mobile: mob, at: now, ms: performance.now() - t0, w: W, h: H, pr: devicePixelRatio || 1,
      trophy: { x: +tx.toFixed(1), y: +ty.toFixed(1), s: +ts.toFixed(3), yaw: +T.yaw.toFixed(1) }, ring: R && { x: +R.x.toFixed(1), y: +R.y.toFixed(1), r: +R.r.toFixed(1), k: +R.k.toFixed(3) }, qS: +qT.toFixed(4) });
    if (settling) raf = requestAnimationFrame(update);   // cúp còn đang trôi tới vị trí theo cuộn → chạy tiếp khung sau
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(update); };

  /* [mobile-perf] chỉ chạy theo cuộn khi đang ở gần hero / section 3 / đoạn nối (trong màn ± 1 màn). Trước đây MỌI khung cuộn trên cả trang
     (tới tận footer) đều chạy update() → đọc vị trí khối (ép tính lại layout) + đo vòng nối. Ra / vào vùng gần (kể cả nhảy cuộn xa)
     → IntersectionObserver chạy update() 1 lần để chốt trạng thái cuối. */
  const nearSet = new Set();
  let near = true;
  const nearIO = new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) nearSet.add(e.target); else nearSet.delete(e.target); } near = nearSet.size > 0; kick(); }, { rootMargin: '100% 0px' });
  for (const el of [hero, sec, gb]) if (el) nearIO.observe(el);
  addEventListener('scroll', () => { if (near) kick(); }, { passive: true });
  addEventListener('resize', () => { M.dirty = true; kick(); }, { passive: true });
  new ResizeObserver(() => { M.dirty = true; kick(); }).observe(box);
  hero.addEventListener('ht:fit', () => { M.dirty = true; kick(); });   // cúp đổi khung (resize)
  document.fonts?.ready.then(() => { M.dirty = true; kick(); });
  // Lenis cuộn trong vòng rAF riêng → cập nhật ngay sau mỗi lần Lenis đặt vị trí (cúp + chữ cùng khung với trang)
  window.WYLenis?.on?.('scroll', () => { if (!near) return; if (raf) { cancelAnimationFrame(raf); raf = 0; } update(performance.now()); });
  measure(); update();
  box.classList.add('is-ready');
  bg?.classList.add('is-ready');
  sec.classList.add('is-ready');

  /* ---- chạy thử: tự cuộn hết section 3 (dừng ngay khi người dùng tự cuộn / chạm / bấm phím) ---- */
  let playing = 0;
  function seek(p, sm) { const [a0, b0] = range(); pageScroll(a0 + clamp(p, 0, 1) * (b0 - a0), sm && !reduced); }
  function stopPlay() { if (playing) { cancelAnimationFrame(playing); playing = 0; } }
  function play(dur) {
    stopPlay();
    let p0 = progress(); if (p0 > .97) { seek(0); p0 = 0; }
    const ms = (dur ?? 2.4 * clamp(P.scrollLen, 1, 10)) * 1000 * (1 - p0), t0 = performance.now();
    const ease = (x) => (x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
    const step = (now) => { const x = Math.min(1, (now - t0) / ms); seek(p0 + (1 - p0) * ease(x)); playing = x < 1 ? requestAnimationFrame(step) : 0; };
    playing = requestAnimationFrame(step);
  }
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, stopPlay, { passive: true });

  const api = {
    el: hero, section: sec, params: P, defaults: D, stats, reduced, lite: false,
    get progress() { return progress(); },
    /** cuộn trang tới tiến trình p (0..1) của section 3 */
    seek, play, stopPlay, get playing() { return !!playing; },
    /** cuộn tới đúng khung n (1…4) */
    frame(n, sm = true) { const { f } = stops(); seek(f[clamp(n | 0, 1, 4) - 1], sm); },
    refresh() { setLen(); M.dirty = true; gKey = ''; update(); },
  };
  window.WYStory = api;
  return api;
}
