/* =====================================================================================================================
   hero-trophy/nominee-detail.js — popup chi tiết đề cử [VIEW: NomineeDetail] (Figma 6115:21857 máy tính · 6115:22134 điện thoại)

   initNomineeDetail({ el: '.nd', params: { …ghi đè DETAIL_PRESET } }) → window.WYDetail = { open(dialog, nút?), close(), refresh(), stats(), params }
   • Mọi thông số (bề ngang theo cột lưới, cách trên / dưới, cỡ ảnh, chữ, nhịp mở / đóng, ép / xé / hợp lại, giọt nhỏ, mép, nhoè) ở
     DETAIL_PRESET bên dưới.
   • Bấm phần tử [data-wy-open="#pop-N"] (nút ↗ trên thẻ đề cử) → mở dialog.nd đó bằng showModal (nằm trên cùng, Tab chỉ chạy trong popup).
     Popup có data-fill: lấy tên / mô tả / ảnh / số phiếu / data-vote-id / tên hạng mục từ thẻ vừa bấm đổ vào.
     Đóng: nút ✕, Esc, bấm lớp phủ → focus trả về nút đã mở. Mở: khoá cuộn trang nền (Lenis dừng + html.nd-lock).
   • Hàng nút trên: viên số phiếu + nút chia sẻ nối màng goo (gooPair, như thẻ đề cử). Chia sẻ: navigator.share, không có thì chép link.
   • Ảnh thể lỏng có 2 engine (DETAIL_PRESET.engine): 1 = VẬT LÝ (mặc định, nominee-sim.js: khối hạt + lò xo + metaball, cột chữ là
     vật chắn đẩy hạt sang 2 bên và cắt lò xo, chữ qua thì liền lại) · 0 = engine cũ theo công thức, mô tả dưới đây.
     Máy không có WebGL2 + float framebuffer → luôn engine cũ.
   • Engine cũ — ảnh thể lỏng (WebGL, canvas .nd-cv đứng yên theo hộp, vùng chữ cuộn phía trên) = 2 khối lõi + ND giọt nhỏ, hợp nhau bằng smooth-min:
       – mở: các giọt nhỏ quanh ảnh chảy vào, nhập dần thành hình vệt loang Figma (không nảy);
       – nghỉ: đúng hình vệt loang Figma (blob-mask.svg đổi thành bán kính theo góc), mép thở rất chậm, sóng dài;
       – cuộn: chữ trồi lên ĐẨY ảnh — ép dẹp, bè ngang (đỉnh đứng yên); càng biến dạng mép càng tròn mượt (như sức căng bề mặt);
       – hết chỗ: xé đôi ở giữa — chỗ xé đứt thành chuỗi giọt nhỏ (mỗi giọt mang mảnh ảnh của nó), 2 khối lõi dạt ra 2 mép,
         MỖI BÊN GIỮ 1 NỬA ẢNH GỐC (trái nửa trái, phải nửa phải); giọt nhỏ trôi theo rồi nhập vào khối lõi hoặc đậu thành giọt rời
         dưới nó (máy tính, ngoài cột chữ); 2 mũi chỗ đứt co tròn lại khi khe rộng ra;
       – độ nặng: nửa ảnh còn nằm trên cột chữ (chữ đỡ) mà thò ra ngoài mép cột thì phần thò ra chảy xệ xuống thành giọt nặng
         treo cạnh cột chữ (chậm, có quán tính), rời hẳn cột chữ thì giọt nặng nhập lại vào nửa ảnh;
       – dòng chảy (máy tính): nửa ảnh đã dạt hẳn ra mép thì chảy dài xuống dọc mép cột chữ thành 1 khối liền — lấp kín lề tới mép hộp,
         mép trong gợn sóng ôm sát cột chữ (không lấn vào chữ), đáy là bầu tròn như giọt sắp rơi; giọt đậu thành hạt bám mép trong;
       – ôm cụm chữ (máy tính, ring = 1, thay dòng chảy): 2 nửa đã dạt hẳn ra 2 bên → chất lỏng chảy từ 2 nửa men quanh cụm chữ
         đang hiện (lỗ = khung chữ + ringPad, bám theo chữ khi cuộn) thành 2 KHỐI RIÊNG trái / phải: trên hở (tiêu đề nằm trong khe, 2 bên
         lệch nhau ngẫu nhiên), dưới 2 đầu bo tròn đứng sát nhau nối bằng cổ gooey thắt eo (ringGoo, ringNeck); 2 bên tràn ra mép hộp, mép
         ngoài liền, thuỳ lớn trôi chậm; nhìn qua là 1 ảnh phủ kín hộp; 2 nửa ảnh tan vào 2 khối, không khối nào lấn vào lỗ quanh chữ;
         1 bên (ngẫu nhiên) tách thêm khối trên / dưới → 3 khối (ring3…);
       – vỡ hạt (mọi lúc): cuộn mạnh → chất lỏng vỡ từ mép vào thành hạt gooey, ngừng cuộn thì tự dính lại; cuộn chậm giữ khối liền;
         cộng thêm mức vỡ đặt theo mốc cuộn 0 / 25 / 50 / 75 / 100% (fragK0…4);
       – chữ cuộn hết khỏi màn → 2 nửa chảy về hợp lại, giọt nhỏ nối vào lần lượt từng hạt. Cuộn ngược: diễn ngược lại.
     Mọi chuyển động là lò xo hãm tới hạn (ζ = 1): êm, không nảy. Giọt nằm trong khối lõi thì thu bán kính về 0 (không lộ mảnh ảnh lạ).
     Không có WebGL / ảnh khác tên miền chặn CORS / máy bật giảm chuyển động → giữ ảnh tĩnh có mặt nạ CSS, cuộn bình thường.
   ===================================================================================================================== */
import { gooPair } from './nominee-list.js';
import { createSimLiquid } from './nominee-sim.js';

const SQ = 390.746;                          // khung ảnh Figma (máy tính)
const MW = 380, MH = 382.931;                // mặt nạ blob trong khung
const MX = 4.888, MY = 3.913;                // lệch mặt nạ trong khung
const ND = 16;                               // số giọt nhỏ tối đa (khớp #define ND trong shader; dùng bao nhiêu do DETAIL_PRESET.drops)
const SIM_ENV = { SQ, MW, MH, MX, MY, sampleProfile: (u) => sampleProfile(u) };   // engine vật lý dùng chung khung ảnh + hình blob Figma

/* Thông số mặc định. Tốc độ (w…, /s) là ω của lò xo hãm tới hạn:
   nhỏ = chậm, mềm; không bao giờ nảy. */
export const DETAIL_PRESET = {
  // ---- Vật lý · Engine
  engine: 1,
  // ---- Vật lý · Hạt
  simGap: 34, simR: 2, simT: .46, simWob: .3, simRes: 0.5,
  // ---- Vật lý · Ảnh
  simHalf: 1, simWarp: .34, simWarpMax: 0, simSmear: 0.025, simMerge: 1.2, simJoin: 1.3,
  // ---- Vật lý · Lực
  simSpring: 135, simAnchor: 9, simDrag: 6.1, simRepel: 3,
  // ---- Vật lý · Cụm chữ đẩy
  simPad: 70, simCat: 0, simBias: 3.6, simLat: 120, simKick: 0.5, simSqueeze: 0.4, simGrow: 1.4,
  // ---- Vật lý · Đứt · liền
  simBreak: 2.4, simHeal: 2.25,
  // ---- Vật lý · Chỗ ở
  simEndY: 1, simIntro: .32,
  // ---- Bố cục · Khung popup (máy tính)
  cols: 10, vy: 101, minH: 420, radius: 48, dim: .59,
  // ---- Bố cục · Ảnh
  imgKD: 1, imgKM: 1, gapImg: 32,
  // ---- Bố cục · Chữ
  nameD: 50, nameW: 60, nameM: 24, leadD: 16, leadW: 16, leadM: 14, bodyD: 18, bodyM: 18, textW: 800, txtCols: 6,
  // ---- Mở · đóng · Hộp popup
  openDur: 0.7, closeDur: 0.3, rise: 16, scale0: 0.97,
  // ---- Mở · đóng · Ảnh tụ lại
  introLen: 1.1, introScale: 0.9, wIntro: 3.5, dropIn: 0.75, holdIn: 350,
  // ---- Ép · tách · Ép dẹp
  syMin: .6, squishW: 1.1, squishGap: 0, wSquish: 14,
  // ---- Ép · tách · Xé đôi
  splitLen: 430, syFlat: .6, neck: .65, snap: .44, wSplit: 6.5,
  // ---- Ép · tách · Độ nặng · chảy xệ
  sag: 1.3, sagLen: 0.9, wSag: 2.7,
  // ---- Ép · tách · Nửa ảnh ở mép (máy tính)
  sideW: 1.4, sideMax: 155, sideRoom: 90,
  // ---- Ép · tách · Dòng chảy 2 bên (máy tính)
  flow: 1, flowGap: 2, flowWave: 23, flowLen: 395, flowSpeed: 17, flowFoot: .7, flowBottom: 26, wFlow: .3, beadOut: 0.3,
  // ---- Ép · tách · Ôm cụm chữ (máy tính; bật thì thay dòng chảy 2 bên)
  ring: 1, ringT: 0.22, ringPad: 49, ringWave: 1, ringIn: 33, ringK: 29, ringGoo: .55, ringNeck: 0, wRing: .9, coverY: 0.3,
  ring3: 1, ring3Y: 0.3, ring3Gap: 0.35, ring3Tilt: -0.35,
  // ---- Ép · tách · Vỡ hạt theo cuộn
  fragVel: 0.9, fragV0: 1200, fragV1: 4000, fragIn: 8, fragHeal: 1.2, fragSize: 46, fragGoo: 0.3,
  fragK0: 0, fragK1: 0, fragK2: 0, fragK3: 0, fragK4: 0,
  // ---- Ép · tách · Hợp lại
  wMerge: 1.1, mergeStag: 640, endY: 0,
  // ---- Giọt nhỏ · Số lượng · cỡ
  drops: 13, rMin: 25, rMax: 20, freeMax: 5,
  // ---- Giọt nhỏ · Chuyển động
  dropSpeed: .55, stagger: .26, drift: 11.5,
  // ---- Giọt nhỏ · Kết dính
  stick: 32,
  // ---- Mép · ảnh · Mép vệt loang
  edge: .5, wobble: 2.05, wobSpeed: 1.05, tension: .17,
  // ---- Mép · ảnh · Ảnh bên trong
  smear: 20, smearGain: 3,
};

export function initNomineeDetail(opts = {}) {
  const pops = [...document.querySelectorAll(opts.el || '.nd')].filter((d) => d.tagName === 'DIALOG');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const P = Object.assign({}, DETAIL_PRESET, opts.params || {});
  const D = { ...P };
  const hooks = {};                                                                // móc ngoài: open(d) / close(d)
  let cur = null, opener = null, closing = 0;

  // bề ngang hộp popup ở màn 1440 (lề 24, khe 24, P.cols cột của lưới 12 cột — cùng công thức .nd-box trong hero-trophy.css)
  // (trừ bề ngang thanh cuộn của máy — Windows ~15px, Mac 0 — để màn 1440 ra đúng tên 50 / sapo 16)
  let sbw = 0;                                                                      // bề ngang thanh cuộn chừa ra lúc popup mở (đo khi mở)
  const boxAt = (w) => {
    const vw = w - sbw;
    return Math.min(vw - 48, ((vw - 48 - 11 * 24) / 12) * P.cols + (P.cols - 1) * 24);
  };
  const boxAt1440 = () => boxAt(1440);
  // màn 1440 → 1920: cỡ đi thẳng từ cỡ 1440 tới cỡ 1920 theo bề ngang hộp (a + b × bề ngang hộp), từ 1920 trở lên giữ nguyên
  const ramp = (v0, v1) => { const b0 = boxAt(1440), b1 = boxAt(1920), b = (v1 - v0) / Math.max(1, b1 - b0); return [v0 - b * b0, b]; };
  // thông số bố cục → biến CSS trên từng dialog (hero-trophy.css đọc --nd-*)
  function applyCss() {
    const v = {
      cols: P.cols, vy: `${P.vy}px`, minh: `${P.minH}px`, rad: `${P.radius}px`, dim: P.dim,
      imkd: P.imgKD, imkm: P.imgKM, gap: `${P.gapImg}px`,
      // tên + sapo (máy tính): cỡ đặt theo màn 1440, màn khác co giãn đúng theo bề ngang hộp (k = cỡ / bề ngang hộp ở màn 1440)
      named: `${P.nameD}px`, namek: P.nameD / boxAt1440(), leadd: `${P.leadD}px`, leadk: P.leadD / boxAt1440(), leadm: `${P.leadM}px`,
      namem: `${P.nameM}px`, namew: `${P.nameW}px`, namea: `${ramp(P.nameD, P.nameW)[0]}px`, nameb: ramp(P.nameD, P.nameW)[1],
      leadw: `${P.leadW}px`, leada: `${ramp(P.leadD, P.leadW)[0]}px`, leadb: ramp(P.leadD, P.leadW)[1], tcols: P.txtCols,
       bodyd: `${P.bodyD}px`, bodym: `${P.bodyM}px`, textw: `${P.textW}px`,
      in: `${P.openDur}s`, out: `${P.closeDur}s`, rise: `${P.rise}px`, s0: P.scale0,
    };
    for (const d of pops) for (const [k, x] of Object.entries(v)) d.style.setProperty(`--nd-${k}`, String(x));
  }
  applyCss();

  pops.forEach((d) => {
    const $ = (s) => d.querySelector(s);
    d._nd = {
      box: $('.nd-box'), cv: $('.nd-cv'), sc: $('.nd-scroll'), top: $('.nd-top'), media: $('.nd-media'), img: $('.nd-img'),
      txt: $('.nd-txt'), body: $('.nd-body'), tail: $('.nd-tail'), vote: $('.nd-vote'), share: $('.nd-share'), x: $('.nd-x'),
      liquid: null,
    };
    const n = d._nd;
    n.mem = gooPair($('.nd-act'), n.vote, n.share, 18);
    n.x?.addEventListener('click', () => close());
    n.share?.addEventListener('click', () => share(d));
    d.addEventListener('cancel', (e) => {                                          // Esc
      e.preventDefault();
      close();
    });
    d.addEventListener('click', (e) => { if (e.target === d || e.target.classList.contains('nd-ov')) close(); });
    d.addEventListener('close', () => { d.classList.remove('is-in'); hooks.close?.(d); unlock(); });   // đóng kiểu khác (form method=dialog…)
    // cụm trên không nền: chữ / ảnh tĩnh cuộn lên chạm đáy cụm trên thì mờ dần rồi biến mất (mask CSS theo --nd-cut),
    //  không chồng lên nút + tiêu đề. --nd-cut = đáy cụm trên tính trong toạ độ của từng phần tử
    //  Gọi khi cuộn + mỗi khung của ảnh thể lỏng (cụm trên đổi cao, chữ đổi dài, trình duyệt bỏ lỡ sự kiện cuộn…); chỉ ghi khi đổi.
    n.fade = () => {
      const cut = n.sc.scrollTop + n.top.offsetHeight;
      for (const el of [n.media, n.txt]) {
        const v = el && Math.round(cut - el.offsetTop);
        if (el && el._cut !== v) { el._cut = v; el.style.setProperty('--nd-cut', `${v}px`); }
      }
    };
    n.sc.addEventListener('scroll', n.fade, { passive: true });
  });
  addEventListener('resize', () => cur?._nd.fade());

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-wy-open]');
    if (!b) return;
    let d = null;
    try { d = document.querySelector(b.getAttribute('data-wy-open')); } catch { return; }
    if (!d || !d._nd) return;                                                      // không phải popup của module này
    e.preventDefault();
    open(d, b);
  });

  function open(d, btn) {
    if (typeof d === 'string') d = document.querySelector(d);
    d = d || pops[0];
    if (!d?._nd) return;
    if (cur && cur !== d) close(true);
    clearTimeout(closing); closing = 0;
    const n = d._nd;
    opener = btn || document.activeElement;
    if (d.hasAttribute('data-fill') && btn) fill(d, btn.closest('.ni'));
    lock();
    if (!d.open) d.showModal();
    n.sc?.focus({ preventScroll: true });
    const sb = Math.max(0, Math.min(30, innerWidth - d.clientWidth));               // trang khoá cuộn chừa chỗ thanh cuộn → hộp hẹp hơn chút
    if (sb !== sbw) { sbw = sb; applyCss(); }
    cur = d;
    n.sc.scrollTop = 0; n.fade();
    hooks.open?.(d);
    d.classList.remove('is-in');
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-in')));
    n.mem?.redraw?.(P.openDur * 1000 + 50);                                        // hộp đang phóng to → vẽ lại màng goo tới khi xong
    if (!reduce.matches) {
      n.liquid = pickLiquid(d);
      n.liquid?.start(n.img.src);
    }
  }

  // engine: 1 = vật lý (nominee-sim.js) · 0 = engine cũ (công thức). Máy không có WebGL2 → luôn engine cũ.
  function pickLiquid(d) {
    const n = d._nd, L = (n.liqs = n.liqs || {});
    if (P.engine > 0) {
      if (!('sim' in L)) L.sim = createSimLiquid(d, P, SIM_ENV);
      if (L.sim) return L.sim;
    }
    if (!('old' in L)) L.old = createLiquid(d, P);
    return L.old;
  }
  function close(now = false) {
    const d = cur;
    if (!d) return;
    cur = null;
    d.classList.remove('is-in');
    const fin = () => {
      closing = 0;
      d._nd.liquid?.stop();
      hooks.close?.(d);
      if (d.open) d.close();
      unlock();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
    };
    if (now || reduce.matches) fin(); else closing = setTimeout(fin, P.closeDur * 1000);   // = transition đóng của .nd-box
  }

  function lock() { document.documentElement.classList.add('nd-lock'); window.WYLenis?.stop?.(); }
  function unlock() { if (cur) return; document.documentElement.classList.remove('nd-lock'); window.WYLenis?.start?.(); }

  // đổ dữ liệu từ thẻ đề cử vào popup (data-fill)
  function fill(d, card) {
    if (!card) return;
    const n = d._nd, q = (s) => card.querySelector(s), txt = (el) => (el?.textContent || '').trim();
    const name = txt(q('.ni-nm')), lead = txt(q('.ni-ds')), votes = txt(q('.ni-vc'));
    const set = (sel, v) => { const el = d.querySelector(sel); if (el && v) el.textContent = v; };
    set('.nd-name', name); set('.nd-lead', lead); set('.nd-vc', votes);
    const cat = card.closest('.ia-cat'), h3 = cat?.querySelector('h3');
    set('.nd-cn', cat?.dataset.name || txt(h3?.querySelector('.wy-sr')) || txt(h3));
    const av = q('.ni-av');
    if (av) {
      const src = av.dataset.photo || av.currentSrc || av.src;
      if (src && n.img.getAttribute('src') !== src) n.img.src = src;
      n.img.alt = av.alt || '';
    }
    const v = q('.ni-vote');
    if (v && n.vote) {
      n.vote.dataset.voteId = v.dataset.voteId || '';
      n.vote.classList.toggle('is-voted', v.classList.contains('is-voted'));
      n.vote.disabled = v.disabled;
      n.vote.setAttribute('aria-label', `Bình chọn cho ${name} (${votes} phiếu)`);
    }
  }

  async function share(d) {
    const n = d._nd, title = (d.querySelector('.nd-name')?.textContent || '').trim(), url = location.href.split('#')[0];
    if (navigator.share) { try { await navigator.share({ title, url }); } catch { /* người dùng huỷ */ } return; }
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch { /* không có quyền */ }
    n.share.dataset.tip = ok ? 'Đã sao chép liên kết' : url;
    n.share.classList.add('is-tip');
    clearTimeout(n.tipT); n.tipT = setTimeout(() => n.share.classList.remove('is-tip'), 1800);
  }

  // đổi thông số lúc đang chạy: biến CSS + ảnh thể lỏng đo lại / xếp lại giọt nếu cần
  function refresh() {
    applyCss();
    for (const d of pops) { d._nd.liquid?.refresh(); d._nd.fade(); }
    // đổi engine lúc popup đang mở → dừng engine đang chạy, chạy engine kia ngay
    if (cur && !reduce.matches) {
      const n = cur._nd, L = pickLiquid(cur);
      if (L && L !== n.liquid) { n.liquid?.stop(); n.liquid = L; L.start(n.img.src); }
    }
  }

  const api = window.WYDetail = {
    open, close, refresh, params: P, defaults: D,
    stats: () => {
      const d = cur || pops[0], L = d?._nd?.liquid;
      return { n: pops.length, open: !!cur, gl: !!d?.classList.contains('is-gl'), liquid: L ? L.info() : null };
    },
  };

  return api;
}

/* =====================================================================================================================
   [HIỆU ỨNG] ảnh thể lỏng WebGL trong hộp popup. Trả null nếu không có WebGL.
   ===================================================================================================================== */
const VS = `attribute vec2 aP; void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;
const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define ND ${ND}
uniform sampler2D uImg, uProf;
uniform float uH, uDpr, uT, uTw, uWob, uLiq, uK0, uKc, uTen, uSeedR, uEdge;   // uT: nhịp nhoè · uTw: nhịp thở mép · uEdge: độ mềm mép (px)
uniform vec4 uCL, uCR;        // khối lõi trái / phải: tâm x, y (px CSS, y xuống) · co giãn x, y
uniform vec4 uML, uMR;        // ảnh của lõi: toạ độ nghỉ tại tâm (x, y) · số px ảnh nghỉ trên 1 px màn (x, y)
uniform vec4 uD[ND];          // giọt nhỏ: tâm x, y · bán kính · độ dính (k smooth-min)
uniform vec4 uDM[ND];         // ảnh của giọt: như uML
uniform vec2 uImSz, uImO;     // ảnh phủ khung: cỡ (px) · gốc trên-trái so với tâm blob lúc nghỉ
uniform vec4 uPL, uPR;        // phần xệ (giọt nặng treo ngoài cột chữ) của lõi trái / phải: tâm x, y · co giãn x, y nửa dưới (z = 0: không có)
uniform vec2 uPT;             // co giãn y nửa trên của phần xệ (trái, phải) — dẹp như lõi, nửa dưới sâu: hình quả trứng treo
uniform vec4 uPY;             // ảnh phần xệ: toạ độ nghỉ y tại tâm · px ảnh / px màn (trái xy, phải zw); x lấy theo lõi cho liền mạch
uniform vec2 uKp;             // độ dính lõi ↔ phần xệ (trái, phải)
uniform vec4 uFL, uFR;        // dòng chảy dọc mép (nửa ảnh đã ra khỏi cột chữ): tâm x · đỉnh y (= tâm lõi) · đáy y (= tâm bầu) · nửa bề ngang khi đã ôm sát cột chữ (< 0.5: không có)
uniform vec4 uHL, uHR;        // dòng chảy: nửa bề ngang ở đỉnh (= lõi) · quãng loe ra tới chỗ ôm sát (px) · độ thắt ngay trên bầu (px) · độ gợn mép (px)
uniform vec4 uGL, uGR;        // bầu ở đáy dòng chảy: tâm x, y · bán kính · độ dính lõi ↔ dòng chảy
uniform vec4 uJL, uJR;        // ảnh dòng chảy: y nối (dưới đó kéo dài phần dưới ảnh xuống) · toạ độ nghỉ y tại đó · px ảnh / px màn ở đuôi · tâm x thân khi đã ôm sát
uniform vec2 uFw;             // gợn mép dòng chảy: 2π / bước sóng (1/px) · tốc độ trôi xuống (px/s)
// ôm cụm chữ: vòng chất lỏng bao quanh cụm chữ đang hiện (lỗ = khung chữ + đệm), chảy ra từ 2 nửa ảnh dọc theo vòng
uniform vec4 uRB;             // lỗ: tâm x, y · nửa rộng, nửa cao
uniform vec4 uRP;             // bo góc lỗ · bề dày vòng · mức ôm (0..1) · bán kính đã chảy tới (px, tính từ tâm 2 nửa ảnh)
uniform vec4 uRW;             // gợn mép ngoài (× bề dày) · gợn mép trong (px, chỉ lùi ra xa chữ) · độ dính vòng ↔ ảnh · —
uniform vec4 uRT;             // lỗ phụ cho tiêu đề cụm trên: tâm x, y · nửa rộng, nửa cao
uniform vec4 uRC;             // ảnh phủ kín hộp: toạ độ nghỉ tại góc trên-trái hộp (x, y) · toạ độ nghỉ / px · —
uniform vec2 uRS;             // (không dùng nữa: 2 nửa ảnh co lại bằng hình học trong JS, không bớt khoảng cách → không thành gai)
uniform vec4 uRX;             // 2 khối tách rời: x đầu khối trái ở trên, ở dưới · x đầu khối phải ở trên, ở dưới
uniform vec4 uRQ;             // bề dày 2 bên (tràn qua mép hộp) · quãng thon tròn ở đầu khối (px) · — · —
uniform vec4 uR3;             // khối thứ 3 (tách 1 bên thành khối trên / khối dưới): bên (-1 trái, 1 phải, 0 tắt) · y chỗ tách · nửa khe (px) · độ nghiêng
// vỡ hạt (cuộn mạnh / theo mốc cuộn): cả khối chất lỏng vỡ thành hạt tròn trên 1 lưới ô lệch (trôi chậm), hạt gần nhau nối cầu gooey
uniform vec4 uFg;             // mức vỡ (0 = liền, 1 = hạt rời nhỏ nhất) · cỡ ô (px) · độ dính giữa hạt (× cỡ ô) · —
uniform vec2 uFa;             // gốc lưới hạt (px) — bám theo cụm chữ khi cuộn → hạt trôi cùng chất lỏng
float sdRB(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// giao mềm (smooth-max): bo chỗ giao, k = quãng bo (px)
float smax(float a, float b, float k) { float h = clamp(0.5 - 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) + k * h * (1.0 - h); }
// giao bo tròn đúng cung (r = bán kính): đầu khối tròn như viên thuốc, không nhọn như smooth-max
float rmax(float a, float b, float r) { vec2 u = vec2(a + r, b + r); return length(max(u, 0.0)) + min(max(u.x, u.y), 0.0) - r; }
// khoảng cách tới 2 khối ôm chữ (âm = trong chất lỏng): 2 khối RIÊNG (trái, phải) cùng nằm trên 1 dải quanh cụm chữ,
//  hở ở trên (tiêu đề nằm giữa khe), 2 đầu dưới gần chạm nhau → nối bằng cầu gooey (smooth-min uRW.w)
// lỗ quanh cụm chữ (> 0: ngoài lỗ), mép lỗ gợn nhẹ, chỉ lùi ra xa chữ
vec2 hsh(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
// khoảng cách tới các hạt (âm = trong hạt): mỗi ô 1 hạt, cỡ ngẫu nhiên, tâm lắc lư chậm; nối nhau bằng smooth-min (cầu gooey).
//  lev 0 → hạt to phủ kín (khối liền) · 1 → hạt nhỏ rời nhau
float beads(vec2 p, float lev) {
  float cs = uFg.y, kk = max(0.02, uFg.z), rad = mix(1.05, 0.24, lev), res = 1e3;
  vec2 q = (p - uFa) / cs, ci = floor(q), f = q - ci;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j)), hh = hsh(ci + o);
    vec2 cc = o + 0.5 + 0.3 * sin(uT * vec2(0.53, 0.41) + 6.2831 * hh);
    float di = length(cc - f) - rad * (0.7 + 0.6 * hh.x);
    float h = clamp(0.5 + 0.5 * (di - res) / kk, 0.0, 1.0);
    res = mix(di, res, h) - kk * h * (1.0 - h);
  }
  return res * cs;
}
float hole(vec2 p) { return sdRB(p, uRB.xy, uRB.zw, uRP.x) - uRW.y * (0.5 + 0.5 * sin(0.013 * p.x + 0.021 * p.y + uT * 0.5)); }
float ring(vec2 p) {
  float s = uT;
  vec2 c = uRB.xy, hb = uRB.zw;
  float dh = hole(p);
  // mép ngoài: khung lỗ nới ra (2 bên uRQ.x tràn qua mép hộp, trên / dưới uRP.y), góc bo lớn → đường cong liền, không gãy khúc
  float Ty = uRP.y, Tx = uRQ.x;
  // gợn mép ngoài theo GÓC quanh lỗ (thuỳ lớn, trôi chậm): mép ngoài chỉ phồng / lõm, không bao giờ thủng thành đảo trắng giữa khối
  vec2 q = (p - c) / (hb + vec2(Tx, Ty));
  float th = atan(q.y, q.x);
  float wv = 0.5 * sin(3.0 * th + s * 0.35) + 0.32 * sin(5.0 * th - s * 0.27 + 1.3) + 0.18 * sin(8.0 * th + s * 0.5 + 2.1);
  float sm = smoothstep(c.y - 0.3 * hb.y, c.y + 0.3 * hb.y, p.y);
  // quanh cổ nối dưới: gợn nhỏ lại → 2 đầu khối luôn tròn đầy, cổ gooey đều nhau ở mọi cỡ màn
  float wa = mix(1.0, smoothstep(0.3 * Ty, 2.0 * Ty, abs(p.x - 0.5 * (uRX.y + uRX.w))), sm);
  float dO = sdRB(p, c, hb + vec2(Tx, Ty), min(hb.x + Tx, min(hb.y + Ty, uRP.x + Ty))) - uRW.x * Ty * wv * mix(0.15, 1.0, wa);
  float band = smax(-dh, dO, 0.15 * Ty + 1.0);
  // đã chảy tới đâu (từ tâm mỗi nửa ảnh) và chỗ dừng (đầu khối trên / dưới): đầu khối bo tròn bán kính tc
  float R = uRP.w, tau = max(1.0, min(R, 0.8 * Ty)), tc = max(1.0, uRQ.y);
  float dl = rmax(smax(band, length(p - uCL.xy) - R, tau), p.x - mix(uRX.x, uRX.y, sm), tc);
  float dr = rmax(smax(band, length(p - uCR.xy) - R, tau), mix(uRX.z, uRX.w, sm) - p.x, tc);
  float k = max(1.0, uRW.w);
  // khối thứ 3: 1 bên tách ngang thành khối trên / khối dưới (đường tách nghiêng), 2 đầu bo tròn, sát nhau thì dính nhẹ
  if (abs(uR3.x) > 0.5) {
    vec2 n3 = normalize(vec2(uR3.w * uR3.x, 1.0));
    float e = dot(p - vec2(c.x + uR3.x * hb.x, uR3.y), n3), pc = uR3.x > 0.0 ? dr : dl;
    float up = rmax(pc, e + uR3.z, tc), lo = rmax(pc, uR3.z - e, tc), k3 = 0.5 * k;
    float h3 = clamp(0.5 + 0.5 * (lo - up) / k3, 0.0, 1.0);
    pc = mix(lo, up, h3) - k3 * h3 * (1.0 - h3);
    if (uR3.x > 0.0) dr = pc; else dl = pc;
  }
  float h = clamp(0.5 + 0.5 * (dr - dl) / k, 0.0, 1.0);
  float d = mix(dr, dl, h) - k * h * (1.0 - h);        // 2 khối riêng, gần nhau thì kéo cầu gooey
  return max(d, -sdRB(p, uRT.xy, uRT.zw, min(uRT.z, uRT.w)));
}
// bán kính theo góc: R = hình Figma, G = bản đã làm tròn (sức căng bề mặt) — uTen trộn theo độ biến dạng
float prof(float th, float tn) { vec4 t = texture2D(uProf, vec2(th * 0.15915494, 0.5)); return mix(t.r, t.g, tn) * 200.0; }
// tn: mức làm tròn (lõi = uTen theo độ biến dạng · giọt nặng = 1, luôn tròn mượt: hình bị kéo dài không lộ gai của hình Figma)
float core(vec2 p, vec4 b, float sd, float tn, out vec2 d) {
  d = p - b.xy;
  vec2 sc = b.zw * uK0, q = d / sc;
  float lq = length(q);
  vec2 nq = lq > 1e-3 ? q / lq : vec2(1.0, 0.0);
  float th = atan(nq.y, nq.x);
  // mép "thở": sóng dài (2–3 thuỳ), rất chậm — mềm như mặt chất lỏng
  float w = 1.0 + uWob * (0.011 * sin(2.0 * th + uTw * 0.31 + sd) + 0.008 * sin(3.0 * th - uTw * 0.23 + 2.0 * sd) + 0.004 * sin(5.0 * th + uTw * 0.41 - sd));
  return (lq - prof(th, tn) * w) * length(nq * sc);
}
// nối phần xệ vào lõi bằng smooth-min (cổ chất lỏng ở mép cột chữ). Ảnh: x theo lõi (liền mạch), y trải nửa dưới ảnh dọc phần xệ
float sag(vec2 p, float a, vec4 C, vec4 M, vec4 Q, float T, vec2 Y, float k, float sd, inout vec2 r) {
  if (Q.z < 0.001) return a;
  Q.w = p.y < Q.y ? T : Q.w;                        // trên tâm: dẹp (khớp bề dày lõi) · dưới tâm: bầu giọt sâu
  vec2 rq = Q.zw * uK0 * 215.0, e = (p - Q.xy) / rq;     // loại sớm: ngoài elip bao (bán kính hình lớn nhất + gợn) đủ xa thì bỏ qua
  if ((length(e) - 1.0) * min(rq.x, rq.y) >= a + k) return a;
  vec2 dq;
  float b = core(p, Q, sd, 1.0, dq);
  if (b - a >= k) return a;                         // xa phần xệ: giữ nguyên lõi
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0), hm = clamp(0.5 + 0.5 * (b - a) / (k * 0.5), 0.0, 1.0);
  r = mix(vec2(M.x + (p.x - C.x) * M.z, Y.x + dq.y * Y.y), r, hm);
  return mix(b, a, h) - k * h * (1.0 - h);
}
// dòng chảy: nửa bề ngang tại độ cao y (nominee-detail.js flowR() tính y hệt để giọt đậu đúng mép).
//  Đỉnh = bề ngang lõi, loe dần ra tới sát cột chữ · gợn chỉ LÕM vào (không bao giờ lấn sang cột chữ), trôi xuống theo thời gian
//  · thắt lại ngay trên bầu → bầu tròn phồng ra như giọt sắp rơi
float flowR(float y, float t, vec4 F, vec4 H, vec4 G, float sd) {
  float s = y - uT * uFw.y;
  float w = 0.62 * sin(uFw.x * s + sd) + 0.38 * sin(1.93 * uFw.x * s + 2.0 * sd);
  return mix(H.x, F.w, t) - H.w * smoothstep(F.y, F.y + 1.6 / uFw.x, y) * (0.5 + 0.5 * w)
    - H.z * smoothstep(G.y - 2.4 * G.z, G.y - 0.8 * G.z, y);
}
// nối dòng chảy (thân dài + bầu ở đáy) vào lõi. Thân: đỉnh ở tâm lõi, xuống dưới dời tâm tới J.w + loe ra (lấp kín lề, ôm sát cột chữ).
//  Ảnh: trên y nối = đúng ảnh của lõi (liền, không đường nối), dưới = phần đáy ảnh kéo dài xuống
float flow(vec2 p, float a, vec4 C, vec4 M, vec4 F, vec4 H, vec4 G, vec4 J, float sd, inout vec2 r) {
  if (F.w < 0.5) return a;
  float k = G.w;
  vec2 lo = vec2(min(min(F.x - H.x, J.w - F.w), G.x - G.z * 1.06), F.y - H.x);
  vec2 hi = vec2(max(max(F.x + H.x, J.w + F.w), G.x + G.z * 1.06), max(F.z + F.w, G.y + G.z * 1.06));
  vec2 e = max(lo - p, p - hi);
  if (max(e.x, e.y) >= a + k) return a;             // loại sớm: ngoài hộp bao đủ xa
  float y = clamp(p.y, F.y, F.z), t = smoothstep(F.y, F.y + H.y, y);
  float dc = length(vec2(p.x - mix(F.x, J.w, t), p.y - y)) - flowR(y, t, F, H, G, sd);
  vec2 q = p - G.xy;
  float th = atan(q.y, q.x);
  float df = length(q) - G.z * (1.0 + 0.035 * sin(3.0 * th + uTw * 0.5 + sd) + 0.02 * sin(5.0 * th - uTw * 0.4));
  float kf = max(4.0, G.z * 0.35), hf = clamp(0.5 + 0.5 * (df - dc) / kf, 0.0, 1.0);
  float b = mix(df, dc, hf) - kf * hf * (1.0 - hf);
  if (b - a >= k) return a;
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0), hm = clamp(0.5 + 0.5 * (b - a) / (k * 0.5), 0.0, 1.0);
  float ry = p.y <= J.x ? M.y + (p.y - C.y) * M.w : J.y + (p.y - J.x) * J.z;
  r = mix(vec2(M.x + (p.x - C.x) * M.z, ry), r, hm);
  return mix(b, a, h) - k * h * (1.0 - h);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uDpr;
  vec2 dl, dr;
  float a = core(p, uCL, 0.0, uTen, dl), b = core(p, uCR, uSeedR, uTen, dr);
  vec2 ra = uML.xy + dl * uML.zw, rb = uMR.xy + dr * uMR.zw;
  a = sag(p, a, uCL, uML, uPL, uPT.x, uPY.xy, uKp.x, 1.7, ra);
  b = sag(p, b, uCR, uMR, uPR, uPT.y, uPY.zw, uKp.y, 4.3, rb);
  a = flow(p, a, uCL, uML, uFL, uHL, uGL, uJL, 2.1, ra);
  b = flow(p, b, uCR, uMR, uFR, uHR, uGR, uJR, 5.7, rb);
  // ôm cụm chữ: mọi phần (nửa ảnh, vòng, giọt nhỏ) cùng nhìn vào 1 ảnh phủ kín hộp → liền mạch, không trộn 2 ảnh thành vệt xoáy
  vec2 cov = uRC.xy + p * uRC.z;
  float cw = smoothstep(0.0, 0.4, uRP.z);
  ra = mix(ra, cov, cw); rb = mix(rb, cov, cw);
  float h = clamp(0.5 + 0.5 * (b - a) / uKc, 0.0, 1.0);
  float d = mix(b, a, h) - uKc * h * (1.0 - h);       // smooth-min: cổ chất lỏng nối 2 nửa
  vec2 r = mix(rb, ra, h);                            // ảnh trộn theo cùng trọng số → chỗ nối bị kéo giãn
  if (uRP.z > 0.001) {
    float dR = ring(p), k = max(1.0, uRW.z);
    float h2 = clamp(0.5 + 0.5 * (dR - d) / k, 0.0, 1.0);
    d = mix(dR, d, h2) - k * h2 * (1.0 - h2);
    r = mix(cov, r, clamp(0.5 + 0.5 * (dR - d) / (0.5 * k), 0.0, 1.0));   // trong vòng: luôn là ảnh phủ kín hộp
  }
  // vỡ hạt: chỉ giữ phần chất lỏng nằm trong hạt (giao mềm) → không bao giờ lan ra ngoài khối, không lấn chữ
  //  Vỡ từ mép vào: sát mép vỡ trước (mức × 1.6), sâu trong khối vỡ sau → giọt văng ra từ mép, lõi còn liền tới khi vỡ hết cỡ
  if (uFg.x > 0.001 && d < 0.5 * uFg.y) {
    float lev = clamp(1.6 * uFg.x - 0.6 * (1.0 - uFg.x) * max(0.0, -d) / uFg.y, 0.0, 1.0);
    d = smax(d, beads(p, lev), 0.1 * uFg.y);
  }
  for (int i = 0; i < ND; i++) {
    vec4 D = uD[i];
    if (D.z < 0.5) continue;
    vec2 q = p - D.xy;
    float L = length(q);
    if (L - D.z * 1.12 - d > D.w) continue;           // quá xa, không đổi gì
    float th = atan(q.y, q.x), fi = float(i);
    float di = L - D.z * (1.0 + min(1.0, uWob) * (0.06 * sin(2.0 * th + uTw * 0.8 + fi * 1.7) + 0.035 * sin(3.0 * th - uTw * 0.6 + fi * 2.3)));
    vec2 ri = mix(uDM[i].xy + q * uDM[i].zw, cov, cw);   // ôm cụm chữ: giọt cũng nhìn vào ảnh phủ kín hộp
    float hh = clamp(0.5 + 0.5 * (di - d) / D.w, 0.0, 1.0);
    // ảnh: chuyển hẹp hơn hình (mỗi giọt là 1 "cửa sổ" riêng, không trộn 2 vùng ảnh xa nhau thành vệt xoáy) — tính theo d CŨ
    float hm = clamp(0.5 + 0.5 * (di - d) / (D.w * 0.3), 0.0, 1.0);
    d = mix(di, d, hh) - D.w * hh * (1.0 - hh);
    r = mix(ri, r, hm);
  }
  // ôm cụm chữ: 2 nửa ảnh đang co lại / giọt không bao giờ lấn vào lỗ quanh chữ
  if (uRP.z > 0.001) d = mix(d, smax(d, -hole(p), 8.0), cw);
  float al = clamp(0.5 - d / max(uEdge, 1.0 / uDpr), 0.0, 1.0);   // mép mờ dần trong uEdge px (ít nhất 1 điểm ảnh)
  if (al <= 0.0) { gl_FragColor = vec4(0.0); return; }
  r += uLiq * vec2(sin(r.y * 0.02 + uT * 1.6) + 0.35 * sin(r.y * 0.05 + r.x * 0.01 - uT * 2.1), 0.4 * sin(r.x * 0.018 + uT * 1.3));
  vec3 c = texture2D(uImg, (r - uImO) / uImSz).rgb;
  gl_FragColor = vec4(c * al, al);
}`;

function createLiquid(d, P) {
  const n = d._nd, cv = n.cv;
  const ctxOpt = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
  const gl = cv.getContext('webgl2', ctxOpt) || cv.getContext('webgl', ctxOpt);
  if (!gl) return null;
  const isGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn('[nd] shader', gl.getShaderInfoLog(s)), null); };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const pg = gl.createProgram(); gl.attachShader(pg, vs); gl.attachShader(pg, fs); gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { console.warn('[nd] link', gl.getProgramInfoLog(pg)); return null; }
  gl.useProgram(pg);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(pg, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['uImg', 'uProf', 'uH', 'uDpr', 'uT', 'uTw', 'uWob', 'uLiq', 'uK0', 'uKc', 'uTen', 'uSeedR', 'uEdge', 'uCL', 'uCR', 'uML', 'uMR', 'uD', 'uDM', 'uImSz', 'uImO',
    'uPL', 'uPR', 'uPT', 'uPY', 'uKp', 'uFL', 'uFR', 'uHL', 'uHR', 'uGL', 'uGR', 'uJL', 'uJR', 'uFw', 'uRB', 'uRP', 'uRW', 'uRT', 'uRC', 'uRS', 'uRX', 'uRQ', 'uR3', 'uFg', 'uFa']
    .forEach((k) => { U[k] = gl.getUniformLocation(pg, k); });
  gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uProf, 1);
  const dBuf = new Float32Array(ND * 4), mBuf = new Float32Array(ND * 4);

  // bán kính theo góc (256 mẫu) — từ chính mặt nạ Figma; tải lỗi thì dùng hình gợn sóng dựng sẵn
  const profTex = gl.createTexture();
  const putProf = (data) => {
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, profTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  putProf(profileFallback());
  const maskUrl = getComputedStyle(n.img).maskImage || getComputedStyle(n.img).webkitMaskImage || '';
  const mm = /url\(["']?([^"')]+)["']?\)/.exec(maskUrl);
  sampleProfile(mm ? mm[1] : 'assets/nominee/blob-mask.svg').then((p) => { if (p) putProf(p); });

  const imgTex = gl.createTexture();
  let texUrl = '', texOk = false, imgW = 4, imgH = 5, loadId = 0;
  function loadImage(url) {
    if (!url || url === texUrl) return;
    texUrl = url; texOk = false; d.classList.remove('is-gl');
    const id = ++loadId, im = new Image();
    try { if (new URL(url, location.href).origin !== location.origin) im.crossOrigin = 'anonymous'; } catch { /* url lạ */ }
    im.decoding = 'async';
    im.onload = () => {
      if (id !== loadId) return;
      try {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (isGL2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        imgW = im.naturalWidth || 4; imgH = im.naturalHeight || 5; texOk = true;
        g.W = 0;                                                                   // tỉ lệ ảnh mới → đo lại
      } catch (err) { console.warn('[nd] ảnh không dùng được cho WebGL (CORS?) → giữ ảnh tĩnh', err); texOk = false; }
    };
    im.onerror = () => { if (id === loadId) texOk = false; };
    im.src = url;
  }

  // ---- hình học (px CSS, gốc = góc trên-trái hộp, đo ở scrollTop 0) ----
  const g = {};
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function measure() {
    const s = n.sc.scrollTop, B = n.box.getBoundingClientRect(), bw = n.box.offsetWidth;
    if (B.width < 2 || bw < 2) return false;
    const k = B.width / bw;                                                        // hộp đang scale (hiệu ứng mở) → quy về px thật
    const rel = (el) => { const r = el.getBoundingClientRect(); return { l: (r.left - B.left) / k, t: (r.top - B.top) / k, w: r.width / k, b: (r.bottom - B.top) / k }; };
    const M = rel(n.media), T = rel(n.txt), Hd = rel(n.top), Bd = rel(n.body);
    if (M.w < 2) return false;
    g.W = bw; g.Hh = n.box.offsetHeight;
    g.S = M.w; g.k0 = g.S / SQ;
    g.A0 = M.t + s;
    g.Rx0 = (MW / 2) * g.k0; g.Ry0 = (MH / 2) * g.k0;
    g.c0x = M.l + (MX + MW / 2) * g.k0; g.c0y = g.A0 + (MY + MH / 2) * g.k0;
    g.top0 = g.c0y - g.Ry0;
    g.T0 = T.t + s; g.E0 = T.b + s;
    g.H = Hd.b;
    const cat = n.top.querySelector('.nd-cat');                                    // tiêu đề cụm trên (vòng ôm chữ chừa chỗ cho nó)
    g.cat = cat ? rel(cat) : null;
    g.gap = g.T0 - (g.top0 + 2 * g.Ry0);                                           // khe ảnh ↔ chữ lúc nghỉ
    // đọc hết chữ → ảnh hợp lại ở giữa hộp (endY = 1) hoặc chỗ ban đầu dưới cụm trên (0); hộp thấp thì không lên cao hơn chỗ ban đầu
    g.cyEnd = lerp(g.c0y, Math.max(g.c0y, g.Hh / 2), clamp(P.endY, 0, 1));
    // ép dẹp: bè ngang (2 nửa tách nhẹ + giãn x), không quá squishW × bề ngang hộp
    g.dxS = P.squishGap * g.S;
    g.sxS = clamp((g.W * P.squishW - 2 * g.dxS) / (2 * g.Rx0), 1, 1.8);
    // 2 nửa dạt mép: phần lộ ra (vis) nằm ngoài cột chữ; mỗi nửa trải nửa ảnh lên bề lộ ra đó (mw)
    g.tw = Bd.w / 2;                                                               // nửa bề ngang cột chữ
    g.vis = clamp((g.W - Bd.w) / 2 - 16, 16, Math.max(220, P.sideMax));
    g.rxS = clamp(g.vis * P.sideW, Math.min(70, P.sideMax), P.sideMax);
    g.mw = Math.max(g.vis, g.rxS * 0.8);
    g.sxSide = g.rxS / g.Rx0;
    g.dxSide = g.c0x - (g.vis - g.rxS);
    const room = g.W > 760 ? P.sideRoom : Math.min(40, P.sideRoom);               // chừa chỗ bên dưới cho giọt nhỏ đậu
    g.ryS = Math.max(g.Ry0 * 0.3, Math.min(g.Ry0 * 0.95, (g.Hh - g.top0 - 16 - room) / 2));
    g.sySide = g.ryS / g.Ry0;
    g.cySide = g.top0 + g.ryS + 8;
    g.Ks = P.neck * g.S;                                                           // độ dính 2 nửa (còn dính khi cách < ~Ks/2)
    g.Kp = 0.18 * g.S;                                                             // độ dính tối đa lõi ↔ phần xệ
    g.mg = 8 + 0.3 * g.Kp;                                                         // phần xệ cách mép cột chữ (đủ cho cổ nối không lấn vào chữ)
    // đệm cuối: đủ để chữ cuộn hết lên dưới cụm trên (rồi ảnh hợp lại trong khoảng trắng)
    const pb = parseFloat(getComputedStyle(n.sc).paddingBottom) || 0;
    n.tail.style.height = Math.max(0, Math.round(g.Hh - g.H + 12 - pb)) + 'px';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(g.W * dpr), h = Math.round(g.Hh * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    // ảnh phủ khung vuông, canh trên (= object-fit: cover; object-position: 50% 0)
    const ar = imgH / imgW;
    g.imW = g.S * Math.max(1, 1 / ar); g.imH = g.S * Math.max(1, ar);
    g.imOx = -(MX + MW / 2) * g.k0 - (g.imW - g.S) / 2; g.imOy = -(MY + MH / 2) * g.k0;
    return true;
  }

  // đích theo vị trí cuộn: lõi (cy, sx, sy, dx, qm = mức "mỗi bên 1 nửa ảnh") + D = mức tách của giọt nhỏ
  //  + G = mức chảy xệ của phần thò ra ngoài cột chữ (ép càng mỏng càng chảy; xé đôi: chảy hẳn; hợp lại: thu về)
  function target(s) {
    const T = g.T0 - s, E = g.E0 - s;
    if (E < g.H + 6) return { mode: 'merge', cy: g.cyEnd, sx: 1, sy: 1, dx: 0, qm: 0, D: 0, G: 0 };   // chữ đã cuộn hết → hợp lại (giữa hộp)
    const sy = (T - g.gap - g.top0) / (2 * g.Ry0), syMin = clamp(P.syMin, 0.05, 0.98);
    if (sy >= syMin) {                                                             // chữ đẩy → ép dẹp, đỉnh đứng yên
      const y = Math.min(1, sy), u = (1 - y) / (1 - syMin);
      return { mode: 'squish', cy: g.top0 + g.Ry0 * y, sx: 1 + (g.sxS - 1) * u, sy: y, dx: g.dxS * u, qm: 0, D: 0.12 * sstep(0.6, 1, u), G: sstep(0.5, 1, u) };
    }
    const q = Math.min(1, (syMin - sy) * 2 * g.Ry0 / Math.max(10, P.splitLen));    // hết chỗ → xé đôi, dạt ra 2 mép
    // ngang: dạt ra 2 bên (thu hẹp dần) · dọc: ra khỏi cột chữ rồi mới chảy dài xuống 2 mép
    const e1 = 1 - (1 - q) ** 2, e2 = sstep(0.55, 1, q);
    return { mode: 'split', cy: lerp(g.top0 + g.Ry0 * syMin, g.cySide, e2), sx: lerp(g.sxS, g.sxSide, e1), sy: lerp(syMin, g.sySide, e2),
      dx: lerp(g.dxS, g.dxSide, e1), qm: e1, D: 0.12 + 0.88 * q, G: 1 };
  }

  // ---- độ nặng: phần lõi thò ra ngoài mép cột chữ (chữ không đỡ) chảy xệ thành giọt nặng treo cạnh cột chữ ----
  //  sag[i].L = độ dài treo dưới đáy lõi (px, lò xo chậm → có quán tính) · sag[i].j = độ nặng riêng mỗi bên (ngẫu nhiên mỗi lần mở)
  const sag = [{ L: 0, v: 0, j: 1 }, { L: 0, v: 0, j: 1 }];
  function overhang(C, sg) {                                                       // bề ngang phần thò ra (đã trừ khe với cột chữ, cắt ở mép hộp)
    const xe = g.c0x + sg * (g.tw + g.mg), xo = C.cx + sg * g.Rx0 * C.sx;
    const xv = sg < 0 ? Math.max(xo, 6) : Math.min(xo, g.W - 6);
    return { xe, ow: sg < 0 ? xe - xv : xv - xe };
  }
  // giọt nặng = "quả trứng treo" dưới phần thò ra: bề ngang đúng phần thò ra (mép ngoài = đầu lõi → viền cong liền, không lõm),
  //  nửa trên dẹp tới đỉnh lõi, nửa dưới là bầu giọt sâu; chỗ rộng nhất ngay dưới tâm lõi, xệ càng dài càng hạ xuống chút (nặng dồn xuống đáy)
  //  Bề dày lấy theo đúng chỗ của nó trên lõi (đầu lõi mỏng hơn giữa) → không nhô cao hơn mặt trên lõi; phần thò ra hẹp (< 48px) thì
  //  giọt nặng co nhỏ dần về 0, không bật mất đột ngột.
  function pend(C, sg, L) {
    const { xe, ow } = overhang(C, sg);
    L *= sstep(16, 48, ow);
    if (L < 1) return null;
    const prx = 0.5 * ow, u = (xe + sg * prx - C.cx) / (g.Rx0 * C.sx);
    const hC = g.Ry0 * C.sy * Math.sqrt(Math.max(0.04, 1 - u * u));                // nửa bề dày lõi tại tâm giọt nặng
    const yb = Math.min(C.cy + hC + L, g.Hh - 14), pcy = C.cy + 0.2 * Math.max(0, yb - C.cy - hC);
    const ryT = Math.max(4, pcy - (C.cy - 0.9 * hC)), ryB = Math.max(4, yb - pcy);
    const k = clamp(0.4 * Math.min(prx, ryB), 6, g.Kp);
    const y0 = -0.25 * g.Ry0, y1 = 0.98 * g.Ry0, ay = (y1 - y0) / (ryT + ryB);     // ảnh trong giọt nặng: từ giữa ảnh xuống đáy (phần đã chảy xuống)
    return { cx: xe + sg * prx, cy: pcy, sx: prx / g.Rx0, sy: ryB / g.Ry0, syT: ryT / g.Ry0, k, my: y0 + ryT * ay, ay, xe, ow, yb };
  }

  // ---- dòng chảy 2 bên (máy tính): nửa ảnh đã ra hẳn ngoài cột chữ → chảy dài xuống dọc mép cột chữ thành 1 khối liền ----
  //  Thân = vệt dọc từ tâm lõi xuống, bề ngang loe dần từ bề ngang lõi tới sát mép cột chữ (cách flowGap), lấp kín lề tới mép hộp
  //  (phần ngoài mép hộp bị cắt); mép trong gợn sóng chỉ lõm vào; đáy là bầu tròn phồng ra, cách đáy hộp flowBottom.
  //  fl[i].L = độ dài đã chảy (tâm lõi → tâm bầu, lò xo chậm wFlow). Chỉ sống trong lề [mép hộp, mép cột chữ − flowGap]:
  //  lõi quay vào trên cột chữ thì thân hẹp lại theo → không bao giờ che chữ.
  const fl = [{ L: 0, v: 0 }, { L: 0, v: 0 }];
  // ôm cụm chữ (máy tính): bật thì thay dòng chảy 2 bên. rg.w = mức ôm · rg.yT / yB = mép trên / dưới lỗ (đã cộng đệm)
  const rg = { w: 0, v: 0, yT: 0, yB: 0, vt: 0, vb: 0, j: [0.5, 0.5, 0.5, 0.5, 0.5] };
  const ringOn = () => g.W > 760 && P.ring > 0;
  // vỡ hạt: fg.v = tốc độ cuộn đã làm mượt (px/s) · fg.fr = mức vỡ đang hiện (lên nhanh fragIn, tự dính lại chậm fragHeal)
  const fg = { s: null, v: 0, fr: 0, kf: 0 };
  const FRAG_AT = [0, 0.25, 0.5, 0.75, 1];
  function fragKey(x) {                                                            // mức vỡ đặt theo mốc cuộn (0 → 1 quãng cuộn), chuyển mượt giữa 2 mốc
    const v = FRAG_AT.map((_, i) => clamp(+P['fragK' + i] || 0, 0, 1));
    for (let i = 1; i < FRAG_AT.length; i++) if (x <= FRAG_AT[i]) return lerp(v[i - 1], v[i], sstep(FRAG_AT[i - 1], FRAG_AT[i], x));
    return v[v.length - 1];
  }
  function flowBase(C, sg) {                                                        // phần không phụ thuộc độ dài: bề ngang, bầu, độ dài tối đa
    if (g.W <= 760 || P.flow <= 0) return null;
    const xin = g.c0x + sg * (g.tw + P.flowGap);                                   // mép trong tối đa (sát cột chữ)
    const V = sg < 0 ? xin : g.W - xin;                                            // bề ngang lề nhìn thấy được
    const hw = Math.max(0, sg * (C.cx - xin));                                     // nửa bề ngang khi ôm sát (tâm lõi đã vào cột chữ → 0)
    if (V < 24 || hw < 12) return null;
    const Rf = clamp(P.flowFoot * 0.42 * V, 12, Math.max(12, 0.32 * (g.Hh - C.cy)));
    const Lfull = (g.Hh - P.flowBottom - Rf - C.cy) * clamp(P.flow, 0, 1);
    // thân lúc đã ôm sát: trải từ ngoài mép hộp (thừa E, bị hộp cắt) tới mép trong tối đa → lấp kín lề dù lề rộng hơn nửa ảnh
    const out = (sg < 0 ? 0 : g.W) + sg * (20 + 0.25 * V);
    return Lfull < 20 ? null : { xin, V, hw, Rf, Lfull, fx: (out + xin) / 2, fw: Math.abs(out - xin) / 2 };
  }
  function flowGeo(C, sg, L) {
    const b = flowBase(C, sg);
    if (!b || L < 1) return null;
    const si = -sg;                                                                // hướng vào cột chữ
    const gr = sstep(0, Math.max(30, 0.6 * b.Lfull), L);                           // mức đã chảy ra: bề ngang ôm sát, gợn, bầu lớn dần theo
    const fade = sstep(12, 40, b.hw);                                              // lõi đang quay vào (sắp vào cột chữ) → co dần về 0, không bật mất
    // đỉnh thân nằm trong lõi (tâm lõi, hẹp hơn lõi chút) → xuống dưới dời tâm / loe ra tới chỗ ôm sát (fx, fw)
    const hw0 = Math.min(0.95 * g.Rx0 * C.sx, b.hw) * fade;
    const fx = lerp(C.cx, b.fx, gr * fade), hw = lerp(hw0, b.fw * fade, gr);
    const br = Math.max(1, b.Rf * (0.3 + 0.7 * gr) * fade), by = C.cy + L;
    const bx = fx + si * (hw - 1.04 * br);                                         // mép trong của bầu = mép trong thân (chưa gợn) − 4% (chừa chỗ mép thở)
    const N = 0.22 * br * gr, A = Math.max(0, P.flowWave) * gr * fade;
    // thân dừng sớm hơn tâm bầu cho đầu tròn của thân (rộng hơn bầu) không thò xuống dưới bầu → đáy khối luôn là bầu
    const y1 = Math.max(C.cy + 1, by - Math.max(0, hw - N - 0.5 * A - 0.8 * br));
    const yJ = C.cy + 0.5 * g.Ry0 * C.sy, restJ = C.my + (yJ - C.cy) * C.ay;        // ảnh: từ nửa dưới lõi trở xuống kéo dài phần đáy ảnh
    const ayT = Math.max(0, g.imOy + g.imH - 4 - restJ) / Math.max(1, by + br - yJ);
    return { sg, cx: C.cx, fx, y0: C.cy, y1, hw, hw0, ramp: Math.max(20, 0.9 * g.Ry0 * C.sy), N, A,
      bx, by, br, k: clamp(0.12 * g.S, 8, 40), yJ, restJ, ayT, gr, xin: b.xin, sd: sg < 0 ? 2.1 : 5.7, L };
  }
  // thân tại độ cao y — y hệt flowR() / flow() trong shader (giọt đậu bám đúng mép đang gợn): mức loe · nửa bề ngang · tâm
  const flowK = () => 6.2832 / Math.max(40, P.flowLen);
  const flowT = (f, y) => sstep(f.y0, f.y0 + f.ramp, y);
  function flowR(f, y, t) {
    const k1 = flowK(), s = y - t * P.flowSpeed;
    const w = 0.62 * Math.sin(k1 * s + f.sd) + 0.38 * Math.sin(1.93 * k1 * s + 2 * f.sd);
    return lerp(f.hw0, f.hw, flowT(f, y)) - f.A * sstep(f.y0, f.y0 + 1.6 / k1, y) * (0.5 + 0.5 * w)
      - f.N * sstep(f.by - 2.4 * f.br, f.by - 0.8 * f.br, y);
  }
  // x mép trong của cả khối (thân + bầu) tại độ cao y (null: hàng này không có chất lỏng)
  function flowEdge(f, y, t) {
    const si = -f.sg, yc = clamp(y, f.y0, f.y1), r = flowR(f, yc, t), dy = y - yc, dq = y - f.by;
    const e = [];
    if (Math.abs(dy) < r) e.push(lerp(f.cx, f.fx, flowT(f, yc)) + si * Math.sqrt(r * r - dy * dy));
    if (Math.abs(dq) < f.br) e.push(f.bx + si * Math.sqrt(f.br * f.br - dq * dq));
    return e.length ? (si > 0 ? Math.max(...e) : Math.min(...e)) : null;
  }

  // 2 khối lõi từ trạng thái hiện tại: tâm + cách lấy ảnh (m = toạ độ nghỉ tại tâm, a = px ảnh / px màn)
  //  qm = 0: cả khối chung 1 ảnh (giãn theo bề ngang khối) · qm = 1: mép trong mỗi lõi = giữa ảnh, nửa ảnh trải lên bề lộ ra
  function cores() {
    const sx = Math.max(0.05, st.sx), sy = Math.max(0.05, st.sy), dx = st.dx, qm = clamp(st.qm, 0, 1);
    const aGx = 1 / (sx + Math.abs(dx) / g.Rx0), aSx = g.Rx0 / g.mw, inner = g.Rx0 * sx, ax = lerp(aGx, aSx, qm);
    const kr = 1 - 0.85 * rg.w;                                                    // ôm cụm chữ: nửa ảnh co nhỏ lại (hình học, giữ đúng hình) rồi tan vào khối ôm
    const mk = (sg) => ({ cx: g.c0x + sg * dx, cy: st.cy, sx: sx * kr, sy: sy * kr, ax, ay: 1 / sy, mx: sg * lerp(Math.abs(dx) * aGx, inner * aSx, qm), my: 0 });
    return [mk(-1), mk(1)];
  }

  // ---- giọt nhỏ: mỗi lần mở xếp ngẫu nhiên (cỡ, mảnh ảnh mang theo, chỗ đậu, nhịp) ----
  let drops = [];
  const coreBot = () => g.cySide + g.ryS * 1.04;                                  // đáy nửa ảnh lúc tách hẳn (+ gợn mép)
  // intro = true: giọt nằm rải quanh ảnh (lúc mở, rồi chảy vào) · false: xếp lại tại chỗ (đổi số / cỡ giọt) — mọc ra từ trong ảnh
  let seedSig = '';
  const dropSig = () => [P.drops, P.rMin, P.rMax, P.freeMax, P.stagger, g.W > 760].join();
  function seedDrops(intro = true) {
    const R = Math.random, desk = g.W > 760, ph = desk ? 1 : 0.85;
    const rMin = Math.max(1, P.rMin), rMax = Math.max(rMin, P.rMax);
    const maxFree = desk ? Math.round(P.freeMax) : 0, placed = { [-1]: [], [1]: [] };   // điện thoại: cột chữ gần kín bề ngang → không có chỗ đậu
    seedSig = dropSig();
    drops = Array.from({ length: clamp(Math.round(P.drops), 0, ND) }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const dr = {
        side, free: false,
        mx: side * (0.04 + R() * 0.36) * g.Rx0, my: (R() - 0.15) * g.Ry0,       // mảnh ảnh giọt mang theo (toạ độ nghỉ) — vùng chủ thể, ít nền
        r: (rMin + R() * (rMax - rMin)) * g.k0 * ph,
        del: R() * clamp(P.stagger, 0, 0.9), w: 3 + R() * 3.5, hold: R(),          // tách lần lượt · nhanh chậm khác nhau · trễ khi tụ / hợp
        spx: 0.12 + R() * 0.45, spy: R() * 0.7 - 0.35,                             // chỗ bị kéo ra trong đường xé
        ph: R() * 6.283, e: 0, ve: 0, vx: 0, vy: 0, vr: 0,
      };
      // chỗ đậu khi tách hẳn: dải dưới nửa ảnh bên mình, ngoài cột chữ (được tràn mép hộp), cách lõi + cách nhau đủ xa → giọt rời hẳn
      const S = placed[side];
      for (let k = 0; S.length < maxFree && k < 24; k++) {
        const r = dr.r, y0 = coreBot() + 1.9 * r + 8, y1 = g.Hh - 0.45 * r, x0 = -0.3 * r, x1 = g.vis - r - 2;
        if (y1 < y0 || x1 < x0) { dr.r *= 0.85; continue; }
        const ox = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
        if (S.every((o) => Math.hypot(o.ox - ox, o.y - y) > o.r + r + 0.9 * Math.max(o.r, r) + 6)) {
          dr.free = true; dr.ox = ox; dr.oy = y - coreBot(); S.push({ ox, y, r });
          dr.fy = (S.length - 1 + 0.2 + 0.6 * R()) / Math.max(1, maxFree);        // có dòng chảy: chỗ bám dọc mép trong (0 = trên, 1 = sát bầu)
          break;
        }
      }
      let x, y;
      if (!intro && cL) {                                                          // tại chỗ: bắt đầu ở "nhà" trong lõi, cỡ 0
        const C = side < 0 ? cL : cR; x = C.cx + (dr.mx - C.mx) / C.ax; y = C.cy + (dr.my - C.my) / C.ay; dr.rr = 0;
      } else {
        // mở popup: giọt nằm rải 2 bên ảnh (máy tính: khoảng trống cạnh ảnh · điện thoại: sát quanh viền), không xuống chỗ chữ, rồi chảy vào
        if (desk) { x = g.c0x + side * g.Rx0 * (1.12 + R() * 0.5); y = g.top0 + g.Ry0 * (0.25 + R() * 1.5); }
        else { const al = R() * 6.283, rho = 1.04 + R() * 0.2; x = g.c0x + Math.cos(al) * g.Rx0 * rho; y = g.c0y + Math.sin(al) * g.Ry0 * rho; }
        x = clamp(x, dr.r + 4, g.W - dr.r - 4); y = clamp(y, g.top0 + dr.r, g.top0 + 2 * g.Ry0 - dr.r); dr.rr = dr.r;
      }
      dr.x = x; dr.y = y;
      return dr;
    });
  }
  function freeSpot(dr, t) {                                                       // chỗ đậu (đo lại theo hộp hiện tại) + trôi lững lờ
    let x = dr.side < 0 ? dr.ox : g.W - dr.ox, y = Math.min(coreBot() + dr.oy, g.Hh - 0.45 * dr.r), gr = 0;
    const f = g.fd?.[dr.side < 0 ? 0 : 1];
    if (f) {
      // có dòng chảy: giọt thành hạt bám mép trong (lún vào 1 phần, phần nhô ra = beadOut), không bao giờ chạm cột chữ;
      //  dòng chảy càng dài hạt càng dời hẳn từ chỗ đậu cũ sang mép
      const C = dr.side < 0 ? cL : cR, r = dr.r, si = -dr.side;                      // si: hướng vào cột chữ
      const ya = f.y0 + 0.6 * g.Ry0 * C.sy + r, yb = f.by + 0.2 * f.br;
      const by = ya + Math.max(0, yb - ya) * (dr.fy ?? 0.5);
      const ex = flowEdge(f, by, t) ?? f.fx + si * f.hw;
      let bx = ex + si * r * (2 * clamp(P.beadOut, 0, 1) - 1);
      // mép ngoài hạt (cả phần phồng do dính ~ k/4) cách mép cột chữ ≥ 4px
      const lim = g.c0x + dr.side * g.tw - si * (4 + r + 0.5 * Math.max(0, P.stick) * g.k0);
      bx = si > 0 ? Math.min(bx, lim) : Math.max(bx, lim);
      gr = f.gr; x = lerp(x, bx, gr); y = lerp(y, by, gr);
    }
    return [x + P.drift * (1 - gr) * Math.sin(t * 0.55 + dr.ph), y + P.drift * 0.83 * Math.cos(t * 0.43 + dr.ph * 1.3)];
  }

  // ---- trạng thái lõi (lò xo hãm tới hạn) ----
  const K = ['cy', 'sx', 'sy', 'dx', 'qm'], st = {}, vel = {};
  let mode = 'merge', pmode = '', mT = 0, raf = 0, last = 0, t0 = 0, liq = 0, ro = null, started = 0, pending = true, cL = null, cR = null;
  function reset() {
    const tg = target(n.sc.scrollTop);
    K.forEach((k) => { st[k] = tg[k]; vel[k] = 0; });
    if (tg.mode !== 'split') {                                                     // mở: hơi nhỏ, nở ra êm
      const k = clamp(P.introScale, 0.2, 1);
      st.sx *= k; st.sy *= k; st.cy = g.top0 + g.Ry0 * st.sy + g.Ry0 * (1 - k);
    }
    seedDrops();
    sag.forEach((q) => { q.L = 0; q.v = 0; q.j = 0.88 + Math.random() * 0.24; });   // mỗi bên nặng nhẹ khác nhau chút
    fl.forEach((q) => { q.L = 0; q.v = 0; }); g.fd = null;
    const s0 = n.sc.scrollTop;
    rg.j = [0, 1, 2, 3, 4].map(() => Math.random());                                 // chỗ dừng 2 khối lệch nhau, mỗi lần mở một khác
    rg.w = 0; rg.v = 0; rg.yT = g.T0 - s0 - P.ringPad; rg.yB = g.E0 - s0 + P.ringPad; rg.vt = 0; rg.vb = 0;
    fg.s = null; fg.v = 0; fg.fr = 0;
    mode = 'intro'; started = performance.now();
  }
  const cdStep = (o, v, k, tgt, w, h) => { v[k] += (w * w * (tgt - o[k]) - 2 * w * v[k]) * h; o[k] += v[k] * h; };
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0.001, (now - (last || now)) / 1000 || 0.016)); last = now;
    if (!g.W && !measure()) return;
    if (!texOk) { d.classList.remove('is-gl'); return; }                            // chờ ảnh → hiệu ứng mở chạy khi thấy được
    if (pending) { pending = false; reset(); }
    else if (seedSig !== dropSig()) seedDrops(false);                              // đổi số / cỡ giọt → xếp lại tại chỗ
    const t1 = performance.now();
    n.fade?.();                                                                    // chữ mờ dần dưới cụm trên (không nền)
    const s = n.sc.scrollTop, tg = target(s);
    mode = now - started < P.introLen * 1000 && tg.mode !== 'split' ? 'intro' : tg.mode;
    const w = Math.max(0.2, { intro: P.wIntro, squish: P.wSquish, split: P.wSplit, merge: P.wMerge }[mode]);
    const steps = Math.ceil(dt * 240), h = dt / steps;                             // bước nhỏ ≤ 1/240s: máy chậm vẫn ổn định
    for (let j = 0; j < steps; j++) K.forEach((k) => cdStep(st, vel, k, tg[k], w, h));
    // chữ là "tường": lõi còn nằm trong cột chữ thì đáy không lấn qua đỉnh chữ (ép mỏng thêm, tối đa còn syFlat, đỉnh giữ nguyên)
    const wall = g.T0 - s - g.gap * 0.5, walled = tg.mode !== 'merge', syFlat = clamp(P.syFlat, 0.02, 1);   // (chữ đã trôi lên quá đỉnh ảnh thì thôi chặn)
    const held = walled && wall > g.top0 + 2 * g.Ry0 * syFlat && Math.abs(st.dx) - g.Rx0 * st.sx < g.tw;   // lõi đang nằm trên cột chữ (chữ đỡ)
    if (held) {
      const lim = Math.max(syFlat, (wall - g.top0) / (2 * g.Ry0));
      if (st.sy > lim) { st.sy = lim; vel.sy = Math.min(0, vel.sy); }
      const cyMax = Math.max(g.top0 + g.Ry0 * st.sy, wall - g.Ry0 * st.sy);
      if (st.cy > cyMax) { st.cy = cyMax; vel.cy = Math.min(0, vel.cy); }
    }
    [cL, cR] = cores();
    // độ nặng: phần thò ra ngoài cột chữ càng rộng thì treo càng dài (≤ sagLen × cỡ ảnh, không quá đáy hộp); rời cột chữ / hợp lại thì thu về.
    //  Lò xo chậm (wSag) → chảy xệ từ từ, cuộn nhanh thì giọt nặng trễ theo như có khối lượng.
    const wS = Math.max(0.2, P.wSag);
    [cL, cR].forEach((C, i) => {
      const q = sag[i], { ow } = overhang(C, i ? 1 : -1);
      const room = Math.max(0, g.Hh - 14 - (C.cy + g.Ry0 * C.sy));
      const cap = Math.min(room, Math.max(0, P.sag) * q.j * Math.min(Math.max(0, P.sagLen) * g.S, Math.max(0, ow) * 1.05));
      const Lt = held && ow > 16 ? cap * tg.G : 0;
      for (let j = 0; j < steps; j++) { q.v += (wS * wS * (Lt - q.L) - 2 * wS * q.v) * h; q.L += q.v * h; }
      if (q.L < 0) { q.L = 0; q.v = Math.max(0, q.v); }
      // phần thò ra hẹp lại (cuộn ngược nhanh: nửa ảnh quay về trên cột chữ) → giọt nặng co lên NGAY theo bề ngang mới,
      //  không để lại dải mỏng treo dài (lỗi mép răng cưa khi cuộn nhanh). Thu về chậm chỉ khi còn đủ bề ngang.
      if (q.L > cap) { q.L = cap; q.v = Math.min(0, q.v); }
    });
    g.pd = [pend(cL, -1, sag[0].L), pend(cR, 1, sag[1].L)];
    // dòng chảy: 2 nửa đã dạt hẳn ra mép (rời cột chữ) thì chảy dài xuống từ từ (wFlow); quay lại / hợp lại thì rút lên nhanh gấp đôi
    //  (sức căng bề mặt kéo về). Hộp đổi cỡ / lõi quay vào → độ dài cắt ngay theo chỗ còn lại (không treo thừa).
    const wF = Math.max(0.2, P.wFlow);
    [cL, cR].forEach((C, i) => {
      const q = fl[i], b = flowBase(C, i ? 1 : -1);
      const Lt = b && tg.mode === 'split' && !held && !ringOn() ? b.Lfull * sstep(0.5, 1, st.qm) : 0;
      const wq = Lt > q.L ? wF : 2 * wF;
      for (let j = 0; j < steps; j++) { q.v += (wq * wq * (Lt - q.L) - 2 * wq * q.v) * h; q.L += q.v * h; }
      if (q.L < 0) { q.L = 0; q.v = Math.max(0, q.v); }
      const cap = b ? b.Lfull : 0;
      if (q.L > cap) { q.L = cap; q.v = Math.min(0, q.v); }
    });
    g.fd = [flowGeo(cL, -1, fl[0].L), flowGeo(cR, 1, fl[1].L)];
    // ôm cụm chữ: 2 nửa đã dạt hẳn ra 2 bên → chất lỏng chảy dọc vòng quanh cụm chữ (mức ôm rg.w, lò xo chậm wRing);
    //  lỗ bám theo cụm chữ đang hiện (lò xo nhanh → trễ nhẹ như chất lỏng). Chữ trôi hết / cuộn ngược → rút về 2 nửa rồi hợp lại.
    {
      const wT = ringOn() && tg.mode === 'split' && !held ? sstep(0.5, 1, st.qm) : 0, wR = Math.max(0.2, P.wRing), pad = Math.max(0, P.ringPad);
      const yT = g.T0 - s - pad, yB = g.E0 - s + pad, wH = 14;
      for (let j = 0; j < steps; j++) {
        rg.v += (wR * wR * (wT - rg.w) - 2 * wR * rg.v) * h; rg.w += rg.v * h;
        rg.vt += (wH * wH * (yT - rg.yT) - 2 * wH * rg.vt) * h; rg.yT += rg.vt * h;
        rg.vb += (wH * wH * (yB - rg.yB) - 2 * wH * rg.vb) * h; rg.yB += rg.vb * h;
      }
      if (rg.w < 0) { rg.w = 0; rg.v = Math.max(0, rg.v); }
      if (rg.w > 1) { rg.w = 1; rg.v = Math.min(0, rg.v); }
      // lỗ không bao giờ hẹp hơn cụm chữ (lò xo trễ chỉ được nới rộng ra, không được lấn vào chữ)
      rg.yT = Math.min(rg.yT, yT); rg.yB = Math.max(rg.yB, yB);
    }
    // vỡ hạt: cuộn càng mạnh càng vỡ thành nhiều hạt gooey (cuộn chậm dưới fragV0 thì giữ khối liền); ngừng cuộn thì tự dính lại.
    //  Cộng với mức đặt theo mốc cuộn (fragK0…4). Lên nhanh (fragIn), dính lại chậm (fragHeal).
    {
      const raw = fg.s == null ? 0 : Math.abs(s - fg.s) / dt; fg.s = s;
      fg.v += (raw - fg.v) * Math.min(1, dt * 10);
      const ms = Math.max(1, n.sc.scrollHeight - n.sc.clientHeight);
      fg.kf = fragKey(clamp(s / ms, 0, 1));
      const vf = clamp(P.fragVel, 0, 1) * sstep(Math.max(0, P.fragV0), Math.max(P.fragV0 + 1, P.fragV1), fg.v);
      const fT = 1 - (1 - fg.kf) * (1 - vf), rate = fT > fg.fr ? Math.max(0.2, P.fragIn) : Math.max(0.05, P.fragHeal);
      fg.fr += (fT - fg.fr) * Math.min(1, dt * rate);
      if (fg.fr < 0.002 && fT === 0) fg.fr = 0;
    }
    // giọt nhỏ: mức tách riêng (trễ + nhịp riêng) → đích → lò xo riêng. Đường đi: nhà (trong lõi) → bị kéo ra ở chỗ xé giữa 2 nửa
    //  → giọt rời: trôi về chỗ đậu dưới nửa ảnh · giọt nhập: quay về nửa bên mình. Hợp lại thì đi ngược, lần lượt từng giọt.
    if (tg.mode === 'merge' && pmode !== 'merge') mT = now;
    pmode = tg.mode;
    const ts = (now - t0) / 1000, ageIn = now - started, iL = P.introLen * 1000;
    const wdK = lerp(P.dropIn, 1.8, sstep(iL * 0.9, iL * 2.2, ageIn)) * P.dropSpeed;   // lúc mở: chảy vào chậm, êm
    let dsp = 0;
    drops.forEach((dr) => {
      const C = dr.side < 0 ? cL : cR;
      const E = clamp((tg.D - dr.del) / (1 - dr.del), 0, 1);
      const we = dr.w * 0.8 * P.dropSpeed;
      if (tg.mode === 'merge' && now - mT < dr.hold * P.mergeStag) dr.ve = 0;     // hợp lại: mỗi giọt chờ 1 nhịp riêng rồi mới nối vào
      else for (let j = 0; j < steps; j++) { dr.ve += (we * we * (E - dr.e) - 2 * we * dr.ve) * h; dr.e += dr.ve * h; }
      const e = clamp(dr.e, 0, 1);
      const hx = C.cx + (dr.mx - C.mx) / C.ax, hy = C.cy + (dr.my - C.my) / C.ay;  // "nhà" = chỗ mảnh ảnh của giọt nằm trong lõi
      const px = g.c0x + dr.side * (Math.abs(st.dx) * dr.spx + 6), py = st.cy + dr.spy * g.Ry0 * st.sy;   // chỗ xé
      let tx, ty;
      if (dr.free) {
        const [fx, fy] = freeSpot(dr, ts), a = sstep(0, 0.5, e), b = sstep(0.5, 1, e);
        tx = lerp(lerp(hx, px, a), fx, b); ty = lerp(lerp(hy, py, a), fy, b);
      } else {
        const b = Math.sin(Math.PI * e);
        tx = lerp(hx, px, b); ty = lerp(hy, py, b);
      }
      // chữ không che giọt: không ở được trên chữ (chữ đã lên cao) thì giọt dạt ra ngoài cột chữ
      //  (theo cỡ đang hiện: giọt đang nhập về nhà sát mép cột chữ thì co lại rồi vào hẳn, không bị đẩy kẹt ngoài)
      //  (co dưới 25% cỡ thì thôi đẩy: nếu không, đẩy ra ↔ thu nhỏ cân bằng ở ~15% cỡ → giọt kẹt lại thành chấm nhỏ ở mép cột chữ)
      const rv = Math.max(0, dr.rr);
      if (walled && rv > Math.max(1, 0.25 * dr.r) && Math.abs(tx - g.c0x) < g.tw + rv && ty + rv > wall && wall - rv <= g.top0) tx = g.c0x + dr.side * (g.tw + rv);
      if (!(mode === 'intro' && ageIn < dr.hold * P.holdIn)) {                    // mở: mỗi giọt nằm yên 1 nhịp rồi mới chảy vào
        const wd = dr.w * wdK;
        for (let j = 0; j < steps; j++) {
          dr.vx += (wd * wd * (tx - dr.x) - 2 * wd * dr.vx) * h; dr.x += dr.vx * h;
          dr.vy += (wd * wd * (ty - dr.y) - 2 * wd * dr.vy) * h; dr.y += dr.vy * h;
        }
      }
      if (walled && Math.abs(dr.x - g.c0x) < g.tw + dr.rr && dr.y + dr.rr > wall && wall - dr.rr > g.top0) { dr.y = wall - dr.rr; dr.vy = Math.min(0, dr.vy); }
      // về tới nhà / chui vào lõi thì thu về 0 (nhập vào mặt chất lỏng), rời xa thì hiện đủ cỡ (giọt thắt ra)
      const rho = Math.min(...[cL, cR].map((c) => Math.hypot((dr.x - c.cx) / (g.Rx0 * c.sx), (dr.y - c.cy) / (g.Ry0 * c.sy))));
      const rt = dr.r * sstep(0.72, 1.06, rho) * sstep(0.15 * dr.r, 1.3 * dr.r, Math.hypot(dr.x - hx, dr.y - hy));
      for (let j = 0; j < steps; j++) { dr.vr += (36 * (rt - dr.rr) - 12 * dr.vr) * h; dr.rr += dr.vr * h; }
      dr.out = sstep(0, 0.35, dr.free ? e : Math.sin(Math.PI * e));
      dsp += Math.hypot(dr.vx, dr.vy) * (dr.rr / (dr.r || 1));
    });
    // độ nhoè ảnh theo tốc độ biến dạng (px), lắng dần
    const sp = Math.abs(vel.dx) * 0.008 + Math.abs(vel.sy) * g.Ry0 * 0.02 + Math.abs(vel.sx) * g.Rx0 * 0.015 + dsp * 0.002 + Math.max(0, 1 - st.sy) * 3
      + (Math.abs(sag[0].v) + Math.abs(sag[1].v) + Math.abs(fl[0].v) + Math.abs(fl[1].v)) * 0.006;
    const lt = Math.min(P.smear, sp * P.smearGain);
    liq += (lt - liq) * Math.min(1, dt * (lt > liq ? 6 : 2.5));
    draw((now - t0) / 1000);
    d.classList.add('is-gl');
    // số đo (fps, thời gian CPU mỗi khung, trạng thái)
    const S = n.stats;
    if (S) {
      const ms = performance.now() - t1;
      S.fps = S.fps ? S.fps + (1 / dt - S.fps) * 0.1 : 1 / dt; S.ms = S.ms ? S.ms + (ms - S.ms) * 0.1 : ms; S.at = now;
      S.w = Math.round(g.W); S.h = Math.round(g.Hh); S.pr = cv.width / g.W; S.state = mode;
      S.sy = st.sy; S.free = drops.filter((q) => q.free && q.rr > 2).length; S.n = drops.length;
      S.sag = Math.max(g.pd[0] ? sag[0].L : 0, g.pd[1] ? sag[1].L : 0);
      S.frag = fg.fr; S.sv = fg.v;
      S.flow = Math.max(g.fd[0] ? g.fd[0].y1 + g.fd[0].br - g.fd[0].y0 : 0, g.fd[1] ? g.fd[1].y1 + g.fd[1].br - g.fd[1].y0 : 0);
    }
  }
  function draw(t) {
    // canvas dùng chung với engine vật lý (cùng 1 context): đặt lại chương trình / bộ đệm / framebuffer của mình mỗi khung
    gl.useProgram(pg); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const dx = Math.abs(st.dx), ten = clamp(Math.max(Math.abs(1 - st.sx), Math.abs(1 - st.sy)) * 2.2 + st.qm, 0, 1) * clamp(P.tension, 0, 1);
    gl.uniform1f(U.uH, cv.height); gl.uniform1f(U.uDpr, cv.width / g.W);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uTw, t * P.wobSpeed); gl.uniform1f(U.uEdge, Math.max(0.1, P.edge));
    gl.uniform1f(U.uWob, (1 + Math.min(1, liq / 6)) * P.wobble); gl.uniform1f(U.uLiq, liq);
    // độ dính 2 nửa: cổ giữ tới khi khe ~Ks/2 rồi đứt; khe càng rộng càng nhả → 2 mũi chỗ đứt co tròn lại (sức căng bề mặt), không nhọn
    //  (2 nửa còn chồng lên nhau thì dính ít: smooth-min phồng chỗ eo thêm ~k/4 → không đội đỉnh ảnh lên dưới cụm trên)
    const gapC = 2 * (dx - g.Rx0 * st.sx * 0.97), kc = Math.min(g.Ks, dx * 0.9) * (1 - clamp(P.snap, 0, 1) * sstep(0.35, 0.75, gapC / g.Ks));
    gl.uniform1f(U.uK0, g.k0); gl.uniform1f(U.uKc, Math.max(0.001, kc)); gl.uniform1f(U.uTen, ten);
    gl.uniform1f(U.uSeedR, Math.min(1, dx * 2 / g.S) * 2.3);
    gl.uniform4f(U.uCL, cL.cx, cL.cy, cL.sx, cL.sy); gl.uniform4f(U.uML, cL.mx, cL.my, cL.ax, cL.ay);
    gl.uniform4f(U.uCR, cR.cx, cR.cy, cR.sx, cR.sy); gl.uniform4f(U.uMR, cR.mx, cR.my, cR.ax, cR.ay);
    // giọt nặng 2 bên (không có thì z = 0 → shader bỏ qua)
    const [pL, pR] = g.pd || [];
    gl.uniform4f(U.uPL, pL ? pL.cx : 0, pL ? pL.cy : 0, pL ? pL.sx : 0, pL ? pL.sy : 0);
    gl.uniform4f(U.uPR, pR ? pR.cx : 0, pR ? pR.cy : 0, pR ? pR.sx : 0, pR ? pR.sy : 0);
    gl.uniform2f(U.uPT, pL ? pL.syT : 1, pR ? pR.syT : 1);
    gl.uniform4f(U.uPY, pL ? pL.my : 0, pL ? pL.ay : 1, pR ? pR.my : 0, pR ? pR.ay : 1);
    gl.uniform2f(U.uKp, pL ? pL.k : 1, pR ? pR.k : 1);
    // dòng chảy 2 bên (không có thì nửa bề ngang = 0 → shader bỏ qua)
    [[g.fd?.[0], U.uFL, U.uHL, U.uGL, U.uJL], [g.fd?.[1], U.uFR, U.uHR, U.uGR, U.uJR]].forEach(([f, uF, uH, uG, uJ]) => {
      if (!f) { gl.uniform4f(uF, 0, 0, 0, 0); return; }
      gl.uniform4f(uF, f.cx, f.y0, f.y1, f.hw); gl.uniform4f(uH, f.hw0, f.ramp, f.N, f.A);
      gl.uniform4f(uG, f.bx, f.by, f.br, f.k); gl.uniform4f(uJ, f.yJ, f.restJ, f.ayT, f.fx);
    });
    gl.uniform2f(U.uFw, flowK(), P.flowSpeed);
    // ôm cụm chữ: 2 khối riêng (trái, phải) trên 1 dải quanh cụm chữ — hở ở trên (tiêu đề nằm trong khe), 2 đầu dưới gần chạm → cầu gooey
    {
      const wr = rg.w, pad = Math.max(0, P.ringPad), hx = g.tw + pad, hy = Math.max(1, (rg.yB - rg.yT) / 2), j = rg.j;
      // bo góc lỗ: đủ tròn nhưng góc cụm chữ vẫn nằm trong lỗ (bo r cắt vào góc ~0.41 r theo mỗi cạnh)
      const rr = Math.max(1, Math.min(hx, hy, pad / 0.41));
      const Ty = Math.max(0, P.ringT) * g.Hh, gw = Math.sqrt(sstep(0, 0.3, wr));
      const Tx = Math.max(Ty, g.c0x - hx + 40);                                       // 2 bên chạm mép hộp (gợn mép ngoài chừa vài vịnh trắng)
      const R = (Math.hypot(g.W, g.Hh) + Ty) * wr ** 1.2;
      gl.uniform4f(U.uRB, g.c0x, (rg.yT + rg.yB) / 2, hx, hy);
      gl.uniform4f(U.uRP, rr, Ty * gw, wr, R);
      gl.uniform4f(U.uRW, Math.max(0, P.ringWave), Math.max(0, P.ringIn), Math.max(1, P.ringK * g.k0), Math.max(1, P.ringGoo * Ty * gw));   // độ dính 2 khối theo bề dày → cổ gooey tròn mềm
      const c = g.cat, ch = c ? c.w / 2 + 40 : 80;
      if (c) gl.uniform4f(U.uRT, c.l + c.w / 2, (c.t + c.b) / 2, c.w / 2 + 14, (c.b - c.t) / 2 + 10);
      else gl.uniform4f(U.uRT, -1e4, -1e4, 1, 1);
      // chỗ dừng 2 khối: TRÊN hở rộng, lệch nhau (1 bên ngắn, 1 bên dài, ngẫu nhiên mỗi lần mở), tiêu đề nằm trong khe ·
      //  DƯỚI 2 đầu bo tròn đứng sát nhau → cầu gooey thắt eo (ringNeck: 1 = liền hẳn, nhỏ dần = eo mảnh, khe rộng hơn)
      let a = Math.max(ch, (0.3 + 0.3 * j[0]) * hx), b = Math.max(ch, (0.65 + 0.3 * j[1]) * hx);
      if (j[2] < 0.5) [a, b] = [b, a];
      const tc = Math.max(10, 0.4 * Ty), nk = clamp(P.ringNeck, 0, 1), gp = (1 - nk) * 0.5 * Ty;
      const bm = g.c0x + (j[3] - 0.5) * 0.12 * hx;
      gl.uniform4f(U.uRX, g.c0x - a, bm - gp, g.c0x + b, bm + gp);
      gl.uniform4f(U.uRQ, Tx * gw, tc, 0, 0);
      // khối thứ 3: 1 bên (ngẫu nhiên mỗi lần mở) tách thành khối trên / dưới, chỗ tách theo phần lỗ đang thấy trong hộp
      const vT = Math.max(rg.yT, 0), vB = Math.min(rg.yB, g.Hh), y3 = vT + clamp(P.ring3Y, 0, 1) * Math.max(0, vB - vT);
      gl.uniform4f(U.uR3, P.ring3 > 0 && vB - vT > 40 ? (j[4] < 0.5 ? -1 : 1) : 0, y3, Math.max(0, P.ring3Gap) * Ty * 0.5, P.ring3Tilt);
      // ảnh phủ kín hộp (object-fit: cover; dọc canh theo coverY)
      const sc = Math.max(g.W / g.imW, g.Hh / g.imH);
      gl.uniform4f(U.uRC, g.imOx - (g.W - g.imW * sc) / 2 / sc, g.imOy - (g.Hh - g.imH * sc) * clamp(P.coverY, 0, 1) / sc, 1 / sc, 0);
      gl.uniform2f(U.uRS, 0, 0);
    }
    // vỡ hạt: cỡ ô theo cỡ ảnh (Figma), gốc lưới bám cụm chữ (hạt trôi cùng chất lỏng khi cuộn)
    gl.uniform4f(U.uFg, fg.fr, Math.max(8, P.fragSize * g.k0), clamp(P.fragGoo, 0, 1), 0);
    gl.uniform2f(U.uFa, g.c0x, (rg.yT + rg.yB) / 2);
    dBuf.fill(0); mBuf.fill(0);                                                    // ô giọt không dùng: bán kính 0 → shader bỏ qua
    // khoảng cách kết dính: 2 mép cách nhau dưới "stick" px thì nối cầu chất lỏng (smooth-min k = 2 × khoảng cách đó).
    //  Giọt đang thắt ra / nhập vào (còn nhỏ) thì dính ít theo cỡ, không phồng mặt lõi.
    const kS = Math.max(2, 2 * Math.max(0, P.stick) * g.k0);
    drops.forEach((dr, i) => {
      const C = dr.side < 0 ? cL : cR, rr = Math.max(0, dr.rr);
      dBuf.set([dr.x, dr.y, rr, Math.max(0.001, kS * clamp(rr / (0.5 * (dr.r || 1)), 0, 1))], i * 4);
      // ảnh trong giọt: sát lõi thì cùng tỉ lệ với lõi (liền mạch), rời ra thì tròn lại (không bị ép dẹp theo lõi)
      mBuf.set([dr.mx, dr.my, C.ax, lerp(C.ay, C.ax, dr.out || 0)], i * 4);
    });
    gl.uniform4fv(U.uD, dBuf); gl.uniform4fv(U.uDM, mBuf);
    gl.uniform2f(U.uImSz, g.imW, g.imH); gl.uniform2f(U.uImO, g.imOx, g.imOy);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, profTex);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  let lost = false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; texOk = false; d.classList.remove('is-gl'); cancelAnimationFrame(raf); raf = 0; });

  return {
    start(url) {
      if (lost) return;
      loadImage(url);                                                              // ảnh khác lần trước (data-fill) → nạp texture mới
      g.W = 0; pending = true;                                                     // khung đầu (khi ảnh sẵn): đo + giọt tụ lại
      if (!ro) {
        ro = new ResizeObserver(() => { if (raf) g.W = 0; });
        ro.observe(n.box); ro.observe(n.txt);
      }
      document.fonts?.ready.then(() => { if (raf) g.W = 0; });
      t0 = t0 || performance.now(); last = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    // đổi thông số → đo lại (cỡ hộp / ảnh / cột chữ có thể đã đổi); giọt tự xếp lại nếu số / cỡ đổi (xem frame)
    refresh() { g.W = 0; },
    // xem lại lúc mở (giọt xếp ngẫu nhiên mới, ảnh nở + tụ lại) · xếp lại giọt tại chỗ
    replay() { g.W = 0; pending = true; },
    reseed(here) { if (g.W) seedDrops(!here); },
    info: () => {
      const restX = (c, x) => c.mx + (x - c.cx) * c.ax;
      const map = cL && {                                                          // ảnh mỗi nửa: toạ độ nghỉ ở mép lộ ra ngoài cùng → mép trong
        L: [restX(cL, Math.max(0, cL.cx - g.Rx0 * cL.sx)), restX(cL, cL.cx + g.Rx0 * cL.sx)],
        R: [restX(cR, cR.cx - g.Rx0 * cR.sx), restX(cR, Math.min(g.W, cR.cx + g.Rx0 * cR.sx))],
      };
      return { mode, tex: texOk, gl2: isGL2, st: { ...st }, vel: { ...vel }, liq, map, ring: { ...rg }, frag: { ...fg }, cores: [cL, cR], g: { ...g }, sag: sag.map((q) => q.L), pd: g.pd, fl: fl.map((q) => q.L), fd: g.fd,
        drops: drops.map((dr) => ({ x: dr.x, y: dr.y, r: dr.rr, free: dr.free, e: dr.e })) };
    },
  };
}

// bán kính theo góc của mặt nạ Figma: vẽ SVG ra canvas 400 × 400 (tâm blob ở giữa), dò từ ngoài vào cho từng góc.
// Kênh R = hình Figma (làm mượt nhẹ) · kênh G = bản làm tròn mạnh (chỉ giữ thuỳ lớn) cho lúc chất lỏng đang biến dạng.
function packProfile(r) {
  const N = r.length, out = new Uint8Array(N * 4);
  const blur = (src, rad) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = -rad; j <= rad; j++) s += src[(i + j + N) % N]; o[i] = s / (2 * rad + 1); } return o; };
  const fine = blur(r, 2), round = blur(blur(blur(r, 14), 14), 14);
  for (let i = 0; i < N; i++) { out[i * 4] = Math.round((fine[i] / 200) * 255); out[i * 4 + 1] = Math.round((round[i] / 200) * 255); out[i * 4 + 3] = 255; }
  return out;
}
function sampleProfile(url) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      try {
        const N = 256, W = 400, c = document.createElement('canvas');
        c.width = c.height = W;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 200 - MW / 2, 200 - MH / 2, MW, MH);
        const a = x.getImageData(0, 0, W, W).data, r = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          const th = (i / N) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
          let k = 199;
          for (; k > 0; k -= 0.5) { if (a[(Math.round(200 + sn * k) * W + Math.round(200 + cs * k)) * 4 + 3] > 127) break; }
          r[i] = k;
        }
        res(r.some((v) => v > 20) ? packProfile(r) : null);
      } catch { res(null); }
    };
    im.onerror = () => res(null);
    im.src = url;
  });
}
function profileFallback() {
  const N = 256, r = new Float32Array(N);
  for (let i = 0; i < N; i++) { const th = (i / N) * Math.PI * 2; r[i] = 182 + 6 * Math.sin(5 * th + 1) + 4 * Math.sin(7 * th + 2.4) + 3 * Math.sin(3 * th); }
  return packProfile(r);
}
