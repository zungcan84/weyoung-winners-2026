/*! wy-sections.js — tách từ pa-wy26.js (WeYoung Awards 2026, pa-1.9.4) — CHỈ gồm code của 4 khối:
 *    • màn loading #wy-loader                       — initLoader()
 *    • Impact Awards  section.frame.ia#de-cu         — initImpactCover() (cover gooey + tiêu đề sticky)
 *    • Culture & Trend section.frame.ia.ia--ca      — initImpactCover() (cùng hàm, mỗi .frame.ia 1 lần)
 *    • footer.frame.ft#chan-trang                    — initFooter() (nút "Bình chọn ngay" + 3 nút MXH goo + bọt khí đáy)
 *    • chữ gooey / mờ → rõ khi cuộn tới (tiêu đề hạng mục, mô tả, nút, chữ footer) — initGooeyText()
 *  Code hiệu ứng giữ NGUYÊN VĂN; chỉ thay phần "khung" (biến chung, API) cho chạy độc lập — các chỗ đổi đều ghi [tách].
 *
 *  API (global WYSections — đặt tên khác WY26 để không đụng nếu prj đích còn pa-wy26.js):
 *    WYSections.initLoader({ waitFor })   gọi SỚM NHẤT (ngay sau khi nạp file). waitFor: Promise tuỳ chọn — loader đợi cái này
 *                                         (vd. API / ảnh / cảnh 3D của bạn) + window load + font + <layered-type>. Tối đa 20s thì tự gỡ.
 *    WYSections.init({ lenis })           khởi tạo Impact + Culture & Trend + footer + chữ hiện dần. lenis: instance Lenis nếu prj có
 *                                         (để khoá cuộn khi đang loading). Gọi 1 lần; gọi lại không gắn trùng.
 *    WYSections.initImpactCover({ el })   khởi tạo riêng 1 khối .frame.ia (vd. khi render khối bằng JS sau)
 *    WYSections.initFooter()              khởi tạo riêng footer
 *    WYSections.initGooeyText({ targets, descs })   thêm selector cho chữ gooey / mờ → rõ
 *    WYSections.revealed                  Promise: xong khi màn loading tan
 *
 *  Thư viện ngoài: KHÔNG cần three.js. (Footer hiện không còn chữ "WeYoung 2026" Layered Type; logo Wy26 dùng thẻ <wy-layered-type>
 *  trong js/layered-type/ — loader đợi thẻ này, không còn nạp embed.js CDN.)
 *  Hiệu ứng gooey cần WebGPU hoặc WebGL2 (không có → tự ẩn canvas, nội dung vẫn hiện).
 */
;(function (global) {
  'use strict';
  if (global.WYSections && global.WYSections.__loaded) return;
  const doc = document;

  /* ============================================================ [HIỆU ỨNG] tiện ích khung nhìn
     (nguyên văn wy26.js) trên điện thoại chỉ cập nhật khi BỀ NGANG đổi — thanh địa chỉ thụt/trồi làm innerHeight đổi liên tục. */
  const VP = { w: innerWidth, h: innerHeight }, vpFns = [];
  const touchUI = matchMedia('(hover: none) and (pointer: coarse)').matches;
  addEventListener('resize', () => {
    if (touchUI && Math.abs(innerWidth - VP.w) < 1) return;
    VP.w = innerWidth; VP.h = innerHeight; vpFns.forEach((f) => f());
  });
  const onResize = (f) => vpFns.push(f);
  /* [pa-1.7.0] khoảng cách tối thiểu giữa 2 khung vẽ của các vòng WebGL ở hero (KV 3D, bọt khí): 10ms → màn 60Hz / 90Hz vẽ mọi khung,
     120Hz → 60fps, 144Hz → 72fps (trước đây vẽ theo tần số màn → màn 120/144Hz tốn GPU gấp đôi). Chuyển động tính theo thời gian thật (dt) nên tốc độ không đổi. */
  const MIN_FRAME_MS = 10;


  /* [HIỆU ỨNG] Safari/iOS (hoặc ?lite): thêm class "lite" */
  if (/^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent) || /iP(hone|ad|od)/.test(navigator.userAgent) || /[?&]lite/.test(location.search)) doc.documentElement.classList.add('lite');

  /* [tách] Bản gốc: ready = Promise của initHero (KV 3D). Ở đây: Promise truyền vào initLoader({ waitFor }) — không truyền thì coi như xong ngay. */
  let readyRes; const ready = new Promise((r) => { readyRes = r; });
  /* WYSections.revealed: hoàn tất khi màn loading gỡ xong và lớp phủ mờ (.wy-veil) BẮT ĐẦU tan → hiệu ứng chữ ở màn đầu chờ cái này mới chạy. */
  let revealRes; const revealed = new Promise((r) => { revealRes = r; });

  /* [tách] Bản gốc dùng Lenis của trang + modal. Ở đây: Lenis tuỳ chọn (init({ lenis })) — chỉ dừng cuộn khi đang loading. */
  let lenis = null;
  function syncScrollLock() {
    if (!lenis) return;
    if (doc.documentElement.classList.contains('wy-loading')) lenis.stop();
    else lenis.start();
  }

  let inited = false;
  function init(opts = {}) {
    if (opts.lenis) { lenis = opts.lenis; syncScrollLock(); }
    if (inited) return; inited = true;
    // mọi khối .frame.ia (Impact Awards #de-cu, Culture & Trend Awards #culture-trend…) — mỗi khối 1 cover gooey + tiêu đề sticky riêng,
    // cùng tham gia lớp gooey chung (GOO_LAYERS) → giọt nối liền qua ranh giới giữa các khối. Không có khối nào thì bỏ qua.
    doc.querySelectorAll('.frame.ia').forEach((el) => initImpactCover({ el }));
    initFooter({ bubbles: opts.footerBubbles }); // CTA và social gooey, tùy chọn tắt bọt khí đáy footer
    initGooeyText();     // chữ gooey / mờ → rõ theo cuộn (tiêu đề / mô tả / nút)
    initOffscreenSkip(); // [mobile-perf] khối hạng mục xa khung nhìn: bỏ qua layout / vẽ
  }

  /* ============================================================ [mobile-perf] initOffscreenSkip() — bỏ vẽ các khối hạng mục ngoài màn hình
     Gắn html.wy-cv → CSS (wy-awards.css) đặt content-visibility: auto cho .ia-cat: khối nằm xa khung nhìn được trình duyệt bỏ qua phần ruột
     (không layout / vẽ / layerize), tới gần thì vẽ lại bình thường. Chiều cao khối bị bỏ qua = cỡ GHI NHỚ lần gần nhất (contain-intrinsic-size:
     auto) → bật SAU khi trang tải xong + font xong + 2 khung (mọi khối đã layout đủ 1 lượt, trình duyệt đã ghi nhớ cỡ) → trang không đổi chiều
     cao, cuộn / nhảy tới hạng mục đúng chỗ. Đổi bề ngang màn: tạm tắt, chờ 2 khung cho mọi khối đo lại theo bề ngang mới rồi bật lại.
     Trình duyệt không hỗ trợ content-visibility: không làm gì. ?cv=0: tắt (so sánh / gỡ lỗi). */
  function initOffscreenSkip() {
    const root = doc.documentElement;
    if (!('contentVisibility' in root.style) || !doc.querySelector('.ia-cat') || /[?&]cv=0\b/.test(location.search)) return false;
    let raf = 0;
    /* [mobile] chiều cao giữ chỗ = chiều cao THẬT đo được của từng khối (ghi thẳng vào contain-intrinsic-size), không trông vào cỡ "ghi nhớ"
       của trình duyệt. Safari / iPhone không ghi nhớ cỡ cho khối chưa từng bị bỏ qua → khi bật, mọi khối xa màn co về 1000px rồi nở lại lúc
       cuộn tới; Safari không có scroll anchoring nên cuộn lên / xuống nhanh thì cả trang nhảy sang section khác. */
    const pin = () => doc.querySelectorAll('.ia-cat').forEach((el) => {
      const h = el.offsetHeight;
      if (h > 0) el.style.containIntrinsicSize = `auto ${Math.round(el.offsetWidth)}px auto ${h}px`;
    });
    const arm = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => { raf = 0; pin(); root.classList.add('wy-cv'); }); }); };
    const loaded = doc.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }));
    Promise.all([loaded, doc.fonts ? doc.fonts.ready : null]).then(arm);
    onResize(() => { root.classList.remove('wy-cv'); arm(); });
    return true;
  }

  global.WYSections = {
    __loaded: true, version: 'pa-1.9.4-sections', revealed,
    init(opts) { init(opts || {}); },
    initLoader(opts) {
      opts = opts || {};
      Promise.resolve(opts.waitFor).then(() => readyRes(), () => readyRes());
      initLoader();
    },
    initImpactCover(opts) { return initImpactCover(opts || {}); },
    initFooter() { return initFooter(); },
    initHeroBubbles(opts) { return initHeroBubbles(opts || {}); },
    initGooeyText(opts) { return initGooeyText(opts || {}); },
  };

  /* Filter SVG "goo" (blur + threshold) cho menu #hnav. */
  function ensureGooFilter() {
    if (doc.getElementById('hn-goo-svg')) return;
    doc.body.insertAdjacentHTML('beforeend', `
      <svg id="hn-goo-svg" width="0" height="0" style="position:absolute" aria-hidden="true">
        <filter id="hn-goo" x="-20%" y="-80%" width="140%" height="260%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5"/>
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" result="silhouette"/>
          <feGaussianBlur in="SourceGraphic" stdDeviation="9"/>
          <feComponentTransfer><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
          <feComposite in2="silhouette" operator="in"/>
        </filter>
      </svg>`);
  }

  /* ============================================================ [HIỆU ỨNG] gooMembrane(host, items, opts) — [pa-1.8.0] màng goo cho 1 hàng nút (cùng cách vẽ với #hnav)
     Mỗi phần tử trong items = 1 hình chữ nhật bo tròn (theo khung thật của phần tử, đo bằng getBoundingClientRect); 2 phần tử liền nhau nối bằng 1 nét
     (gradient 2 đầu → màu chảy qua cổ nối). Tất cả nằm trong <g filter="url(#hn-goo)"> → dính nhau như chất lỏng. svg.ftg-layer chèn ĐẦU host.
     Màu do CSS: .ftg-fill (hình), .ftg-stop (2 đầu nét nối), .is-hi = phần tử đang được rê (setHi).
     opts.bridge: bề dày nét nối (px, mặc định 8). Trả về { draw, redraw(ms) — vẽ lại liên tục trong ms (khi CSS đang chuyển động), setHi(el|null) }. */
  let gooMembraneN = 0;
  function gooMembrane(host, items, opts = {}) {
    ensureGooFilter();
    const NS = 'http://www.w3.org/2000/svg', reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const mk = (tag, at) => { const e = doc.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
    const layer = mk('svg', { class: 'ftg-layer', 'aria-hidden': 'true' }), defs = mk('defs', {}), g = mk('g', { filter: 'url(#hn-goo)' });
    layer.append(defs, g); host.prepend(layer);
    const shapes = items.map(() => mk('rect', { class: 'ftg-fill' }));
    g.append(...shapes);
    const uid = 'ftg' + (++gooMembraneN);
    const bridges = items.slice(1).map((_, i) => {
      const grad = mk('linearGradient', { id: uid + '-' + i, gradientUnits: 'userSpaceOnUse' });
      const a = mk('stop', { class: 'ftg-stop', offset: 0 }), b = mk('stop', { class: 'ftg-stop', offset: 1 });
      grad.append(a, b); defs.append(grad);
      const path = mk('path', { fill: 'none', stroke: 'url(#' + uid + '-' + i + ')', 'stroke-width': opts.bridge || 8, 'stroke-linecap': 'round' });
      g.append(path);
      return { i, grad, a, b, path };
    });
    function draw() {
      const H = host.getBoundingClientRect(), R = items.map((el) => el.getBoundingClientRect());
      shapes.forEach((s, i) => {
        const r = R[i];
        s.setAttribute('x', r.left - H.left); s.setAttribute('y', r.top - H.top);
        s.setAttribute('width', r.width); s.setAttribute('height', r.height); s.setAttribute('rx', Math.min(r.width, r.height) / 2);
      });
      bridges.forEach(({ i, grad, path }) => {
        const a = R[i], b = R[i + 1], y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2 - H.top;
        grad.setAttribute('x1', a.right - H.left - 18); grad.setAttribute('x2', b.left - H.left + 18);
        grad.setAttribute('y1', y); grad.setAttribute('y2', y);
        path.setAttribute('d', 'M ' + (a.left + a.width / 2 - H.left) + ' ' + y + ' H ' + (b.left + b.width / 2 - H.left));
      });
    }
    let raf = 0, until = 0;
    const loop = (now) => { draw(); raf = now < until ? requestAnimationFrame(loop) : 0; };
    const redraw = (ms = 0) => {
      if (!reduce.matches) until = Math.max(until, performance.now() + ms);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    draw();
    host.classList.add('has-membrane');
    if (global.ResizeObserver) { const ro = new ResizeObserver(() => redraw()); [host, ...items].forEach((n) => ro.observe(n)); }
    function setHi(el) {
      shapes.forEach((s, i) => s.classList.toggle('is-hi', items[i] === el));
      bridges.forEach(({ i, a, b }) => {
        const ha = items[i] === el, hb = items[i + 1] === el;
        a.classList.toggle('is-hi', ha); b.classList.toggle('is-hi', hb);
        a.setAttribute('offset', ha ? 0.3 : 0); b.setAttribute('offset', hb ? 0.7 : 1);   // màu nút được rê lấn vào cổ nối (như #hnav)
      });
    }
    return { draw, redraw, setHi };
  }

  /* ============================================================ [HIỆU ỨNG] initFooter() — [pa-1.8.0] chân trang mới footer.ft (Figma 4641:22069)
     • 3 nút mạng xã hội .ft-soc .fts-i: màng goo (gooMembrane) — rê nút nào nút đó đổi màu (pa-1.8.1: nền ĐEN + logo XANH), 2 nút bên cạnh dạt ra 5px,
       cổ goo giãn theo (y như #hnav).
     • [pa-1.8.2] bọt khí gooey ở đáy footer — cùng hàm với đáy hero: initHeroBubbles({ el: ft, layer: false, … }) (bản pa-1.8.1 "chất lỏng tự chảy" đã gỡ).
       [pa-1.8.4] PA1: ít bọt, bọt rất to, trôi chậm lên cao (count / size / shrinkVar / free / top / speed).
     • Nút "Bình chọn ngay" .ft-vote: rê chuột / Tab tới → thêm .is-on: CSS (pa-footer.css) đẩy tim .ftv-c ra trái, thu viên chữ .ftv-p;
       màng goo vẽ lại theo khung mỗi khung hình trong lúc chuyển động → tim "nảy" tách ra, cổ goo kéo giãn rồi ổn định (nền xanh → đen).
     • Chữ "WeYoung 2026" (<layered-type>) do thư viện CDN tự chạy (replay="none": vẽ sẵn, chỉ "thở"); kiểu xuất hiện mờ → rõ như tiêu đề cover
       do initGooeyText lo (khối .ft-wyb có data-blur-text) — không cần JS ở đây.
     Không dữ liệu. init() tự gọi; thiếu footer .ft thì bỏ qua; gọi lại không gắn trùng. */
  function initFooter({ bubbles = true } = {}) {
    const ft = doc.querySelector('footer.ft'); if (!ft || ft._wyFt) return;
    ft._wyFt = true;
    const soc = ft.querySelector('.ft-soc'), btns = soc ? Array.from(soc.querySelectorAll('.fts-i')) : [];
    if (btns.length) {
      const m = gooMembrane(soc, btns, { bridge: 10 });
      let hovered = null, hi = null;
      const refresh = () => {
        const act = btns.includes(hovered) ? hovered : btns.find((b) => b.matches(':focus-visible')) || null;
        if (act === hi) return;
        hi = act;
        const k = btns.indexOf(act);
        btns.forEach((b, i) => { b.style.translate = (k < 0 ? 0 : 5 * Math.sign(i - k)) + 'px 0'; b.classList.toggle('is-hi', b === act); });
        m.setHi(act); m.redraw(260);
      };
      btns.forEach((b) => {
        b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; hovered = b; refresh(); });
        b.addEventListener('pointerleave', () => { if (hovered !== b) return; hovered = null; refresh(); });
      });
      soc.addEventListener('focusin', refresh);
      soc.addEventListener('focusout', () => queueMicrotask(refresh));
    }
    doc.querySelectorAll('.ft-vote').forEach((vote) => {
      const icon = vote.querySelector('.ftv-c'), pill = vote.querySelector('.ftv-p');
      if (!icon || !pill) return;
      const m = gooMembrane(vote, [icon, pill], { bridge: 12 });
      let hov = false;
      const set = () => {
        const on = hov || vote.matches(':focus-visible');
        if (on === vote.classList.contains('is-on')) return;
        vote.classList.toggle('is-on', on);
        const seconds = parseFloat(getComputedStyle(vote).getPropertyValue('--ftv-dur')) || 0;
        m.redraw(seconds * 1000 + 80);
      };
      vote.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; hov = true; set(); });
      vote.addEventListener('pointerleave', () => { hov = false; set(); });
      vote.addEventListener('focus', set);
      vote.addEventListener('blur', set);
      vote.addEventListener('transitionend', () => m.redraw());
    });    // [pa-1.8.2] bọt khí gooey ở đáy footer = bản sao bọt khí đáy hero (cùng hàm, cùng thông số). Không vào lớp gooey chung GOO_LAYERS
    // (footer không nằm sát khối gooey nào khác → không cần nối giọt qua ranh giới).
    // [pa-1.8.4] PA1 (người dùng chọn): ÍT bọt nhưng RẤT TO, trôi chậm, bay cao — 12 bọt ở 1440, bán kính 50–120px, 20% mọc rải dọc mép đáy,
    // tan ở 0–35% vùng bọt (tính từ đỉnh vùng), tốc độ ×0.6. Vùng bọt cao 70% footer (pa-footer.css .ft --hb-h).
    if (bubbles) initHeroBubbles({ el: ft, layer: false, count: 12, size: { min: 50, max: 120, skew: 1 }, shrinkVar: true, free: .2, top: [0, .35], speed: .6 });
  }

  /* ============================================================ [HIỆU ỨNG — LOADER] màn loading: che trang tới khi hero (cảnh 3D + chữ + font) nạp xong.
     Markup #wy-loader nằm trong HTML; logic ở đây. Chữ kiểu "matrix": ký tự chạy ngẫu nhiên rồi chốt dần, thỉnh thoảng nhiễu lại.
     Đợi: window load + WY26.ready (initHero xong) + font + <layered-type> (tối đa 4s); tối thiểu ~1.4s; tối đa 20s thì tự gỡ.
     Gọi: WY26.initLoader() — nên gọi TRƯỚC initHero. (nguyên văn script loader của index.html, chỉ đổi cách chờ hero) */
  function initLoader() {
    var L = document.getElementById('wy-loader'); if (!L) { revealRes(); return; }
    var de = document.documentElement; de.classList.add('wy-loading');
    syncScrollLock();
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    var CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=/<>', rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var els = [].slice.call(L.querySelectorAll('[data-scr]')).map(function (el, i) { var t = el.textContent; return { el: el, t: t, t0: performance.now() + 120 + i * 140, glitch: 0 }; });
    var rnd = function () { return CH[(Math.random() * CH.length) | 0]; }, raf = 0, done = false;
    function tick(now) {
      for (var k = 0; k < els.length; k++) {
        var o = els[k], p = (now - o.t0) / 700, out = '';
        if (p >= 1 && now > o.glitch) { o.glitch = now + 900 + Math.random() * 2200; o.gi = []; var n = 1 + (Math.random() * 3 | 0); for (var j = 0; j < n; j++) o.gi.push(Math.random() * o.t.length | 0); o.ge = now + 160; }
        for (var i = 0; i < o.t.length; i++) {
          var c = o.t[i];
          if (c === ' ' || c === '\n') { out += c; continue; }
          var reveal = p >= (i / o.t.length);
          if (p < 0) out += ' '; else if (!reveal || (p >= 1 && now < o.ge && o.gi.indexOf(i) >= 0)) out += rnd(); else out += c;
        }
        if (o.el.textContent !== out) o.el.textContent = out;
      }
      if (!done) raf = requestAnimationFrame(tick);
    }
    if (!rm) raf = requestAnimationFrame(tick);
    var t0 = performance.now(), loaded = new Promise(function (r) { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); });
    var wy = ready.then(function () {}, function () {});   // đợi initHero xong (WY26.ready)
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    // [mobile-perf] logo Wy26 dùng thẻ <wy-layered-type> (js/layered-type/) thay <layered-type> của embed.js CDN → đợi thẻ nào có trên trang
    var ltTag = document.querySelector('layered-type') ? 'layered-type' : 'wy-layered-type';
    var lt = window.customElements ? Promise.race([customElements.whenDefined(ltTag), new Promise(function (r) { setTimeout(r, 4000); })]) : Promise.resolve();
    function hide() {
      if (done) return; done = true; cancelAnimationFrame(raf);
      /* [pa-1.6.0] lớp phủ .wy-veil (CSS: pa-hero.css mục 11): màu ghi trùng nền trang + làm mờ (backdrop blur) nằm ngay dưới màn loading.
         Màn loading (đen) tan 0.6s → lộ lớp phủ ghi mờ → lớp phủ tan dần (độ mờ + độ đục giảm) → hiện toàn bộ nội dung. */
      var veil = document.createElement('div'); veil.className = 'wy-veil'; veil.setAttribute('aria-hidden', 'true'); document.body.appendChild(veil);
      scrollTo({ top: 0, behavior: 'instant' });
      L.classList.add('out'); de.classList.remove('wy-loading');
      syncScrollLock();
      setTimeout(function () { L.remove(); }, 800);
      // [pa-1.6.2] lớp phủ tan NGAY (cùng lúc màn loading tan), kéo dài 1s (CSS) → chữ / nút bắt đầu hiện cùng lúc. 2 khung hình để transition chạy được.
      requestAnimationFrame(function () { requestAnimationFrame(function () { veil.classList.add('off'); revealRes(); }); });
      setTimeout(function () { veil.remove(); }, rm ? 60 : 1300);
    }
    /* [pa-1.7.0] CHỜ GPU "LẮNG" rồi mới mở màn: lần tải đầu (chưa có cache shader) GPU còn biên dịch shader của KV 3D / bọt khí… thêm vài giây
       → mở màn lúc đó thì trang giật ~10fps (đo trên Chrome/Windows). Đợi tới khi có 6 khung liên tiếp ≤ 50ms (≥ 20fps) — tối đa thêm 2.5 giây
       (máy yếu / tab nền vẫn mở màn). Máy đã có cache shader thì gần như không phải chờ thêm. Thay cho "chờ 2 khung hình" cũ. */
    function settle(cb) {
      var ts = performance.now(), last = ts, ok = 0;
      setTimeout(cb, 2500);
      requestAnimationFrame(function f(now) {
        ok = now - last <= 50 ? ok + 1 : 0; last = now;
        if (ok >= 6) cb(); else if (!done) requestAnimationFrame(f);
      });
    }
    Promise.all([loaded, wy, fonts, lt]).then(function () {
      // tối thiểu ~1.4s để kịp thấy chữ chạy, sau đó đợi GPU lắng (cảnh 3D đã vẽ xong các khung đầu)
      var wait = Math.max(0, 1400 - (performance.now() - t0));
      setTimeout(function () { settle(hide); }, wait);
    });
    setTimeout(hide, 20000);   // mạng chậm / lỗi: không giữ màn tải mãi
  }

  /* ============================================================ [HIỆU ỨNG — NGUYÊN VĂN FIGMA] gooeyGlowFx — shader "Gooey Glow" (pa-0.9.0)
     Nguồn: Figma 4348:12660 "Gooey (move circles inside)" — ShaderEffect, file lib/custom-effects/CodeComponentId_7e0c3411….ts do Figma MCP xuất ra.
     Chép NGUYÊN VĂN setup() / render() / WGSL / manifest; chỉ bỏ chú thích kiểu TypeScript (`_component: unknown`) để chạy được như JS thường.
     [mobile-perf] Riêng 4 hàm làm mờ / max trong WGSL được viết lại cho ít lần đọc texture hơn (~3.7 lần), cùng kết quả — xem chú thích tại blurPair.
     KHÔNG dùng gói npm @figma/expressive-components: trang là HTML tĩnh 1 file JS (quy tắc mục 1.2.5), và ShaderEffect của gói cần API
     "HTML-in-Canvas" (WICG, chưa có trên trình duyệt phát hành). Ở đây gọi thẳng setup()/render() bằng WebGPU, ảnh đầu vào = canvas 2D vẽ các vòng tròn.
     Cách dùng: frame = { params, state: {}, input: GPUTexture (ảnh vòng tròn), output: GPUTexture (canvas WebGPU) } → setup(device, frame) 1 lần → render(device, frame) mỗi khung. */
  const gooeyGlowFx = (() => {
// Property metadata is only used in Figma Design, so this is a no-op.
function defineProperties(
  _component,
  _properties,
) {}

function Effect() { }
function setup(device, frame) {
    var wgsl = `diagnostic(off,derivative_uniformity);
struct Uniforms {
  p0: vec4f,
  p1: vec4f,
  rim: vec4f,
  glow: vec4f,
  core: vec4f,
  p2: vec4f,
  p3: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var inputTex: texture_2d<f32>;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

fn inBounds(o: vec2f) -> f32 {
  return select(0.0, 1.0, o.x >= 0.0 && o.x <= 1.0 && o.y >= 0.0 && o.y <= 1.0);
}

// [mobile-perf] (thay bản Figma: 65 mẫu cách đều trong ±3σ cho MỖI độ mờ + 65 mẫu cho mỗi lượt max — ~390 lần đọc texture / điểm ảnh,
// điện thoại tụt khung) — cùng kết quả, ít đọc hơn ~3.7 lần:
//   • Gauss rời rạc theo từng texel trong ±3σ, 2 texel kề nhau gộp vào 1 lần đọc (lọc tuyến tính của GPU tự trộn đúng tỉ lệ) → ~3σ + 1 lần đọc;
//   • 2 độ mờ bằng nhau (innerSoftness = 1, tham số đang dùng) → tính 1 lần (bản cũ tính 2 lần y hệt);
//   • lượt max đọc đúng từng texel trong ±r + 2 mép ±r (giá trị lớn nhất của ảnh nội suy tuyến tính luôn nằm ở 1 texel hoặc ở mép).
fn tap(q: vec2f, m: vec4f) -> f32 {
  return dot(textureSampleLevel(inputTex, samp, q, 0.0), m) * inBounds(q);
}

fn blur1(uv: vec2f, s: f32, m: vec4f) -> f32 {
  let st = u.p1.xy * u.p0.xy;
  let R = min(max(1, i32(floor(3.0 * s))), 128);
  let k = -0.5 / (s * s);
  var acc = tap(uv, m);
  var ws = 1.0;
  for (var j = 1; j <= R; j = j + 2) {
    let w1 = exp(k * f32(j * j));
    let w2 = select(0.0, exp(k * f32((j + 1) * (j + 1))), j < R);
    let w = w1 + w2;
    let d = (f32(j) * w1 + f32(j + 1) * w2) / w;
    acc = acc + w * (tap(uv + st * d, m) + tap(uv - st * d, m));
    ws = ws + 2.0 * w;
  }
  return acc / ws;
}

fn blurPair(uv: vec2f, m1: vec4f, m2: vec4f) -> vec2f {
  let s1 = max(u.p0.z, 0.5);
  let s2 = max(u.p2.w, 0.5);
  let b1 = blur1(uv, s1, m1);
  var b2 = b1;
  if (abs(s1 - s2) >= 0.001) {
    b2 = blur1(uv, s2, m2);
  }
  return vec2f(b1, b2);
}

// giá trị lớn nhất dọc hướng u.p1.xy trong ±u.p3.x texel: cặp (r, g) nếu hi = false, cặp (b, a) nếu hi = true
fn maxPair(uv: vec2f, c: vec4f, hi: bool) -> vec2f {
  let st = u.p1.xy * u.p0.xy;
  let r = u.p3.x;
  var m = select(c.rg, c.ba, hi);
  let n = min(i32(floor(r)), 128);
  for (var j = 1; j <= n + 1; j = j + 1) {
    let d = st * select(f32(j), r, j > n);
    let a = textureSampleLevel(inputTex, samp, clamp(uv + d, vec2f(0.0), vec2f(1.0)), 0.0);
    let b = textureSampleLevel(inputTex, samp, clamp(uv - d, vec2f(0.0), vec2f(1.0)), 0.0);
    m = max(m, max(select(a.rg, a.ba, hi), select(b.rg, b.ba, hi)));
  }
  return m;
}

@fragment fn fs_blurH(@location(0) uv: vec2f) -> @location(0) vec4f {
  let b = blurPair(uv, vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0, 0.0, 0.0, 1.0));
  return vec4f(b.x, b.y, 0.0, 1.0);
}

@fragment fn fs_blurV(@location(0) uv: vec2f) -> @location(0) vec4f {
  let b = blurPair(uv, vec4f(1.0, 0.0, 0.0, 0.0), vec4f(0.0, 1.0, 0.0, 0.0));
  return vec4f(b.x, b.y, 0.0, 1.0);
}

@fragment fn fs_maxH(@location(0) uv: vec2f) -> @location(0) vec4f {
  let c = textureSampleLevel(inputTex, samp, uv, 0.0);
  let m = maxPair(uv, c, false);
  return vec4f(c.r, c.g, m.x, m.y);
}

@fragment fn fs_map(@location(0) uv: vec2f) -> @location(0) vec4f {
  let c = textureSampleLevel(inputTex, samp, uv, 0.0);
  let mm = maxPair(uv, c, true);
  let m1 = mm.x;
  let m2 = mm.y;
  let f1 = c.r;
  let f2 = c.g;
  let t = u.p0.w;
  let soft = max(u.p2.y, 0.0005);
  let edge = smoothstep(t - soft, t + soft, f1);
  let d1 = clamp((f1 - t) / max(m1 - t, 0.02), 0.0, 1.0);
  let t2 = min(t * 0.85, m2 * 0.5);
  let d2 = clamp((f2 - t2) / max(m2 - t2, 0.02), 0.0, 1.0);
  let gp = max(u.p1.z, 0.01);
  let cp = u.p1.w;
  let rimToGlow = smoothstep(0.0, gp, d1);
  let x = clamp(d2 / max(cp, 0.05), 0.0, 1.0);
  let toCore = x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
  var col = mix(u.rim.rgb, u.glow.rgb, rimToGlow);
  let ringA = mix(u.rim.a, u.glow.a, rimToGlow);
  var a = 0.0;
  if (u.p2.x > 0.5) {
    a = edge * ringA * (1.0 - toCore);
  } else {
    col = mix(col, u.core.rgb, toCore);
    a = edge * mix(ringA, u.core.a, toCore);
  }
  return vec4f(col * a, a);
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipes = null;
    frame.state.mapPipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.tmps = null;
    frame.state.tmpW = 0;
    frame.state.tmpH = 0;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniformsH = device.createBuffer({ size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    frame.state.uniformsV = device.createBuffer({ size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    frame.state.sampler = device.createSampler({
        magFilter: 'linear',
        minFilter: 'linear',
        addressModeU: 'clamp-to-edge',
        addressModeV: 'clamp-to-edge',
    });
    frame.state.placeholder = device.createTexture({
        size: [1, 1, 1],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture({ texture: frame.state.placeholder }, new Uint8Array([0, 0, 0, 0]), { bytesPerRow: 4 }, { width: 1, height: 1, depthOrArrayLayers: 1 });
}
function render(device, frame) {
    var params = frame.params || {};
    var num = function (v, d) { var n = Number(v); return Number.isFinite(n) ? n : d; };
    var col = function (c, d) {
        c = c || {};
        return [num(c.r, d[0]), num(c.g, d[1]), num(c.b, d[2]), num(c.a, d[3])];
    };
    var W = frame.output.width;
    var H = frame.output.height;
    var sigma = num(params.gooeySize, 2.5) * 0.01 * Math.min(W, H);
    var sigma2 = sigma * num(params.innerSoftness, 3);
    var maxR = sigma2 * 1.5;
    var threshold = num(params.threshold, 0.5);
    var glowPos = num(params.glowPosition, 0.35);
    var coreFade = num(params.coreFade, 0.85);
    var rim = col(params.rimColor, [0.506, 0.573, 0.992, 1]);
    var glow = col(params.glowColor, [0.094, 0.886, 0.396, 1]);
    var core = col(params.coreColor, [1, 1, 1, 1]);
    var transparentCore = params.transparentCore === false ? 0 : 1;
    var softness = num(params.edgeSoftness, 0.015);
    var base = function (dx, dy) {
        return new Float32Array([
            1 / W, 1 / H, sigma, threshold,
            dx, dy, glowPos, coreFade,
            rim[0], rim[1], rim[2], rim[3],
            glow[0], glow[1], glow[2], glow[3],
            core[0], core[1], core[2], core[3],
            transparentCore, softness, 0, sigma2,
            maxR, 0, 0, 0,
        ]);
    };
    device.queue.writeBuffer(frame.state.uniformsH, 0, base(1, 0));
    device.queue.writeBuffer(frame.state.uniformsV, 0, base(0, 1));
    if (frame.state.tmps == null || frame.state.tmpW !== W || frame.state.tmpH !== H) {
        if (frame.state.tmps != null) {
            for (var j = 0; j < frame.state.tmps.length; j++)
                frame.state.tmps[j].destroy();
        }
        frame.state.tmps = [];
        for (var n = 0; n < 3; n++) {
            frame.state.tmps.push(device.createTexture({
                size: [W, H, 1],
                format: 'rgba16float',
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
            }));
        }
        frame.state.tmpW = W;
        frame.state.tmpH = H;
    }
    var vertexState = {
        module: frame.state.module,
        entryPoint: 'vs_main',
        buffers: [{
                arrayStride: 16,
                attributes: [
                    { shaderLocation: 0, format: 'float32x2', offset: 0 },
                    { shaderLocation: 1, format: 'float32x2', offset: 8 },
                ],
            }],
    };
    var makePipe = function (entry, format) {
        return device.createRenderPipeline({
            layout: 'auto',
            vertex: vertexState,
            fragment: { module: frame.state.module, entryPoint: entry, targets: [{ format: format }] },
            primitive: { topology: 'triangle-list' },
        });
    };
    if (frame.state.pipes == null) {
        frame.state.pipes = [
            makePipe('fs_blurH', 'rgba16float'),
            makePipe('fs_blurV', 'rgba16float'),
            makePipe('fs_maxH', 'rgba16float'),
        ];
    }
    var outputFormat = frame.output.format;
    if (frame.state.mapPipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.mapPipeline = makePipe('fs_map', outputFormat);
        frame.state.pipelineFormat = outputFormat;
    }
    var inputView = frame.input != null ? frame.input.createView() : frame.state.placeholder.createView();
    var tmps = frame.state.tmps;
    var passes = [
        { pipe: frame.state.pipes[0], ub: frame.state.uniformsH, src: inputView, dst: tmps[0].createView() },
        { pipe: frame.state.pipes[1], ub: frame.state.uniformsV, src: tmps[0].createView(), dst: tmps[1].createView() },
        { pipe: frame.state.pipes[2], ub: frame.state.uniformsH, src: tmps[1].createView(), dst: tmps[2].createView() },
        { pipe: frame.state.mapPipeline, ub: frame.state.uniformsV, src: tmps[2].createView(), dst: frame.output.createView() },
    ];
    var encoder = device.createCommandEncoder();
    for (var p = 0; p < passes.length; p++) {
        var ps = passes[p];
        var bg = device.createBindGroup({
            layout: ps.pipe.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: ps.ub } },
                { binding: 1, resource: frame.state.sampler },
                { binding: 2, resource: ps.src },
            ],
        });
        var rp = encoder.beginRenderPass({
            colorAttachments: [{ view: ps.dst, loadOp: 'clear', clearValue: { r: 0, g: 0, b: 0, a: 0 }, storeOp: 'store' }],
        });
        rp.setPipeline(ps.pipe);
        rp.setBindGroup(0, bg);
        rp.setVertexBuffer(0, frame.state.quad);
        rp.draw(6);
        rp.end();
    }
    device.queue.submit([encoder.finish()]);
}
defineProperties(Effect, {
    gooeySize: {
        type: 'number', label: 'Gooey size', defaultValue: 2.5, control: 'slider', min: 0.3, max: 10, step: 0.1, unit: '%',
    },
    threshold: {
        type: 'number', label: 'Merge threshold', defaultValue: 0.5, control: 'slider', min: 0.1, max: 0.9, step: 0.01,
    },
    rimColor: {
        type: 'color', label: 'Rim color', defaultValue: { r: 0.506, g: 0.573, b: 0.992, a: 1 },
    },
    glowColor: {
        type: 'color', label: 'Glow color', defaultValue: { r: 0.094, g: 0.886, b: 0.396, a: 1 },
    },
    glowPosition: {
        type: 'number', label: 'Glow position', defaultValue: 0.35, control: 'slider', min: 0.02, max: 0.9, step: 0.01,
    },
    innerSoftness: {
        type: 'number', label: 'Inner softness', defaultValue: 3, control: 'slider', min: 1, max: 6, step: 0.1,
    },
    coreFade: {
        type: 'number', label: 'Core fade', defaultValue: 0.85, control: 'slider', min: 0.1, max: 1, step: 0.01,
    },
    transparentCore: {
        type: 'boolean', label: 'Core shows background', defaultValue: true,
    },
    coreColor: {
        type: 'color', label: 'Core color', defaultValue: { r: 1, g: 1, b: 1, a: 1 },
    },
    edgeSoftness: {
        type: 'number', label: 'Edge softness', defaultValue: 0.015, control: 'slider', min: 0.001, max: 0.1, step: 0.001,
    },
});

const manifest = {
  "version": 3,
  "renderScaleAware": true,
  "name": "Gooey Glow",
  "isAnimated": false,
  "usesMouse": false
};
    return { setup, render, manifest };
  })();

  /* ============================================================ [HIỆU ỨNG] iaGL(canvas) — bản WebGL2 của shader "Gooey Glow" (dự phòng khi trình duyệt không có WebGPU)
     Chép đúng thuật toán của gooeyGlowFx: 4 lượt blurH → blurV → maxH → map, cùng công thức + cùng bộ tham số (uniform p0..p3, rim, glow, core xếp y như render()).
     Khác duy nhất: ngôn ngữ shader (GLSL ES 3.0 thay WGSL) và trục v của ảnh (WebGL gốc dưới-trái → ảnh vào được lật dọc khi nạp).
     Trả { kind, draw(srcCanvas) } hoặc null nếu không có WebGL2. */
  function iaGL(cv) {
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    const hf = !!gl.getExtension('EXT_color_buffer_float');   // có thì dùng RGBA16F như bản WebGPU (rgba16float), không thì RGBA8
    const VS = '#version 300 es\nin vec2 aP; out vec2 vUv; void main(){ vUv = aP * .5 + .5; gl_Position = vec4(aP, 0., 1.); }';
    // [mobile-perf] cùng cách tính rút gọn như WGSL của gooeyGlowFx (xem chú thích ở đó): Gauss rời rạc từng texel, 2 texel / 1 lần đọc,
    // 2 độ mờ bằng nhau thì tính 1 lần, lượt max đọc đúng từng texel + 2 mép → ~104 lần đọc / điểm ảnh thay vì ~390, hình ra như cũ
    const HEAD = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec4 uP0, uP1, uRim, uGlow, uCore, uP2, uP3;
in vec2 vUv; out vec4 o;
float inBounds(vec2 q){ return (q.x >= 0. && q.x <= 1. && q.y >= 0. && q.y <= 1.) ? 1. : 0.; }
float tap(vec2 q, vec4 m){ return dot(textureLod(uTex, q, 0.), m) * inBounds(q); }
float blur1(vec2 uv, float s, vec4 m){
  vec2 st = uP1.xy * uP0.xy; int R = min(max(1, int(floor(3. * s))), 128); float k = -.5 / (s * s), acc = tap(uv, m), ws = 1.;
  for (int j = 1; j <= 128; j += 2) {
    if (j > R) break;
    float w1 = exp(k * float(j * j)), w2 = j < R ? exp(k * float((j + 1) * (j + 1))) : 0., w = w1 + w2, d = (float(j) * w1 + float(j + 1) * w2) / w;
    acc += w * (tap(uv + st * d, m) + tap(uv - st * d, m)); ws += 2. * w;
  }
  return acc / ws;
}
vec2 blurPair(vec2 uv, vec4 m1, vec4 m2){
  float s1 = max(uP0.z, .5), s2 = max(uP2.w, .5), b1 = blur1(uv, s1, m1);
  return vec2(b1, abs(s1 - s2) < .001 ? b1 : blur1(uv, s2, m2));
}
vec4 maxPair(vec2 uv){   // lớn nhất từng kênh dọc hướng uP1.xy trong ±uP3.x texel
  vec2 st = uP1.xy * uP0.xy; float r = uP3.x; int n = min(int(floor(r)), 128); vec4 m = textureLod(uTex, uv, 0.);
  for (int j = 1; j <= 129; j++) {
    if (j > n + 1) break;
    vec2 d = st * (j > n ? r : float(j));
    m = max(m, max(textureLod(uTex, clamp(uv + d, 0., 1.), 0.), textureLod(uTex, clamp(uv - d, 0., 1.), 0.)));
  }
  return m;
}
`;
    const FS = [
      HEAD + 'void main(){ vec2 b = blurPair(vUv, vec4(0., 0., 0., 1.), vec4(0., 0., 0., 1.)); o = vec4(b, 0., 1.); }',
      HEAD + 'void main(){ vec2 b = blurPair(vUv, vec4(1., 0., 0., 0.), vec4(0., 1., 0., 0.)); o = vec4(b, 0., 1.); }',
      HEAD + `void main(){ vec4 c = textureLod(uTex, vUv, 0.), m = maxPair(vUv); o = vec4(c.r, c.g, m.r, m.g); }`,
      HEAD + `void main(){ vec4 c = textureLod(uTex, vUv, 0.), mm = maxPair(vUv); float m1 = mm.b, m2 = mm.a;
  float f1 = c.r, f2 = c.g, t = uP0.w, soft = max(uP2.y, .0005);
  float edge = smoothstep(t - soft, t + soft, f1);
  float d1 = clamp((f1 - t) / max(m1 - t, .02), 0., 1.);
  float t2 = min(t * .85, m2 * .5); float d2 = clamp((f2 - t2) / max(m2 - t2, .02), 0., 1.);
  float gp = max(uP1.z, .01), cp = uP1.w; float rimToGlow = smoothstep(0., gp, d1);
  float x = clamp(d2 / max(cp, .05), 0., 1.); float toCore = x * x * x * (x * (x * 6. - 15.) + 10.);
  vec3 col = mix(uRim.rgb, uGlow.rgb, rimToGlow); float ringA = mix(uRim.a, uGlow.a, rimToGlow); float a = 0.;
  if (uP2.x > .5) { a = edge * ringA * (1. - toCore); } else { col = mix(col, uCore.rgb, toCore); a = edge * mix(ringA, uCore.a, toCore); }
  o = vec4(col * a, a); }`,
    ];
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    let progs;
    try {
      const vs = sh(gl.VERTEX_SHADER, VS);
      progs = FS.map((f) => {
        const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        const u = {}; for (const n of ['uTex', 'uP0', 'uP1', 'uRim', 'uGlow', 'uCore', 'uP2', 'uP3']) u[n] = gl.getUniformLocation(p, n);
        return { p, u };
      });
    } catch (e) { console.warn('[impact-cover] WebGL2 shader:', e); return null; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const mkTex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const inTex = mkTex(), tmps = [0, 1, 2].map(() => ({ t: mkTex(), fb: gl.createFramebuffer() }));
    let tw = 0, th = 0;
    const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d), c4 = (c, d) => { c = c || {}; return [n(c.r, d[0]), n(c.g, d[1]), n(c.b, d[2]), n(c.a, d[3])]; };
    return { kind: 'webgl2', draw(src, params) {
      const P = params || IA_FX, W = src.width, H = src.height;
      if (tw !== W || th !== H) {
        for (const m of tmps) { gl.bindTexture(gl.TEXTURE_2D, m.t); gl.texImage2D(gl.TEXTURE_2D, 0, hf ? gl.RGBA16F : gl.RGBA8, W, H, 0, gl.RGBA, hf ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, m.t, 0); }
        tw = W; th = H;
      }
      gl.bindTexture(gl.TEXTURE_2D, inTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      // cùng công thức tham số với render() của Figma
      const sigma = n(P.gooeySize, 2.5) * 0.01 * Math.min(W, H), sigma2 = sigma * n(P.innerSoftness, 3), maxR = sigma2 * 1.5;
      const rim = c4(P.rimColor, [0.506, 0.573, 0.992, 1]), glow = c4(P.glowColor, [0.094, 0.886, 0.396, 1]), core = c4(P.coreColor, [1, 1, 1, 1]);
      const p0 = [1 / W, 1 / H, sigma, n(P.threshold, 0.5)], p2 = [P.transparentCore === false ? 0 : 1, n(P.edgeSoftness, 0.015), 0, sigma2], p3 = [maxR, 0, 0, 0];
      const p1 = (dx, dy) => [dx, dy, n(P.glowPosition, 0.35), n(P.coreFade, 0.85)];
      const passes = [[0, inTex, tmps[0], 1, 0], [1, tmps[0].t, tmps[1], 0, 1], [2, tmps[1].t, tmps[2], 1, 0], [3, tmps[2].t, null, 0, 1]];
      gl.disable(gl.BLEND); gl.viewport(0, 0, W, H);
      for (const [pi, srcT, dst, dx, dy] of passes) {
        const { p, u } = progs[pi]; gl.useProgram(p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcT); gl.uniform1i(u.uTex, 0);
        gl.uniform4fv(u.uP0, p0); gl.uniform4fv(u.uP1, p1(dx, dy)); gl.uniform4fv(u.uRim, rim); gl.uniform4fv(u.uGlow, glow); gl.uniform4fv(u.uCore, core); gl.uniform4fv(u.uP2, p2); gl.uniform4fv(u.uP3, p3);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    } };
  }

  /* ============================================================ [HIỆU ỨNG] initImpactCover(opts) — khối #de-cu giai đoạn 2 "Impact Awards" (pa-0.9.0, Figma 4348:12658)
     Chỉ lo 2 phần có JS của section.frame.ia (phần hạng mục / thẻ đề cử là HTML + CSS thuần):
       1) TIÊU ĐỀ STICKY (.ia-stk > .ia-head): lúc đầu nằm giữa cover (đỉnh = --ia-top0). Cuộn xuống → dính trên cùng (đỉnh = --ia-stk), thu nhỏ còn
          bề ngang --ia-sw (187px), đoạn mô tả mờ dần rồi ẩn. JS chỉ ghi 3 biến lên section: --ia-y (px), --ia-s (tỉ lệ), --ia-d (độ rõ mô tả).
       2) COVER GOOEY (canvas .ia-goo): 17 vòng tròn (IA_CIRCLES, khung 1440×600; vòng 0 = vòng lớn bao cụm tiêu đề) — bố cục mặc định theo ảnh tham chiếu pa-0.9.2.
          [pa-0.9.3] rê chuột: vòng gần con trỏ bị đẩy ra + viền LÕM VÀO đúng chỗ chạm (con trỏ = viên bi ~70px; lõm ≤ 38% bán kính, vòng tiêu đề ≤ 12%),
          rời chuột thì viền phồng lại, rung nhẹ rồi tròn (thay kiểu "dẹt cả vòng" của 0.9.2). Trôi tự do nhanh hơn 0.9.2 (biên độ ~38px, nhịp gấp ~2).
          [pa-0.9.1] chậm + êm hơn (giảm chấn lớn, lực nhỏ) · canvas tràn --ia-gpad mỗi phía + "sàn mềm" ở đáy → vòng luôn tròn, không bị ép bẹt ở mép dưới
          · vòng nhỏ to hơn ~12% và nở theo bề ngang màn.
          • Trạng thái mặc định: các vòng tự trôi ngẫu nhiên quanh chỗ của mình, chạm nhau thì dính (gooey — do shader làm mờ + cắt ngưỡng).
          • Rê chuột: vòng nào gần con trỏ bị đẩy ra xa → cụm đang dính tách ra, rồi tự trôi lại. (Cảm ứng: chạm cũng đẩy.)
          • Vòng lớn bao tiêu đề: neo chặt ở chỗ cũ, chỉ dạt nhẹ (≤ ~25px) theo chuột; các vòng khác bị đẩy ra khỏi nó (chỉ được lấn mép ~38% bán kính
            để còn dính gooey ở viền) → không đè vào cụm tiêu đề. 3 vòng nằm sẵn bên trong vòng lớn (Figma) chỉ trôi trong lòng nó, thỉnh thoảng làm gợn mép.
          • Cuộn xuống: tâm neo của các vòng bị kéo lên theo mức cuộn + mỗi lần cuộn hất vận tốc lên trên (quán tính, vòng nhỏ bay nhanh hơn) → cả cụm
            dồn lên trên rồi ra khỏi khối, chỉ còn tiêu đề sticky. Cuộn ngược lên → tâm neo hạ xuống, các vòng rơi về chỗ cũ.
          • Vẽ: vòng tròn → canvas 2D (ẩn) → shader "Gooey Glow" của Figma (gooeyGlowFx, WebGPU) → canvas .ia-goo. Không có WebGPU → iaGL (WebGL2,
            cùng thuật toán). Không có cả hai → ẩn canvas (tiêu đề vẫn hiện). Canvas hiệu ứng vẽ ở 0.6× kích thước CSS cho nhẹ (vệt sáng vốn mềm).
          • Dừng vẽ khi cover ra khỏi màn hình / tab ẩn. prefers-reduced-motion: vẽ 1 khung tĩnh đúng bố cục Figma, không trôi / không phản ứng chuột.
          • [pa-1.9.3] ĐIỆN THOẠI (≤ 760px): bố cục vòng riêng theo ảnh ref (IA_MOB — mỗi cover 1 bộ 8 vòng, neo theo cụm chữ), biên độ trôi nhỏ hơn;
            màn > 760 (kể cả máy tính bảng dọc) vẫn dùng IA_CIRCLES (dọc thì xoay 90° như cũ).
     Gọi: init() tự gọi. Gọi lại không gắn trùng (cờ _wyIa). Trả true nếu khởi tạo, false nếu không có khối .frame.ia. */
  /* [pa-0.9.2] Bố cục MẶC ĐỊNH theo ảnh "default" người dùng gửi (khung 1440×600, tỉ lệ ×1.0):
     – vòng tiêu đề + nửa trái + đáy = NGUYÊN toạ độ Figma 4348:12660 (Ellipse 41, 38, 39, 32, 45, 52, 40, 42 và 3 vòng nằm trong vòng tiêu đề 37, 44, 49);
     – nửa phải: ảnh tham chiếu khác Figma (mạng lưới 6 vòng, góc phải dưới trống) → đo từ ảnh, thay cho Ellipse 47, 51, 48, 50. */
  const IA_CIRCLES = [   // [cx, cy, rx, ry]. Phần tử 0 = vòng lớn bao cụm tiêu đề.
    [720, 264, 283, 283],
    // trái
    [-13.56, 34.44, 220.44, 220.44], [340, 112, 124, 131], [346.75, 340.75, 85.75, 85.75], [188.86, 359.5, 26.86, 44.5], [207, 521, 49, 44],
    // đáy + đỉnh giữa
    [572, 537.5, 54, 48.5], [960, 64.5, 49, 84.5],
    // nằm trong vòng tiêu đề (không thấy lúc nghỉ, chỉ làm gợn mép khi trôi / bị chuột đẩy)
    [664.44, 183.69, 85.96, 85.96], [923.36, 255.36, 54.36, 54.36], [858, 395, 42, 42],
    // phải (đo từ ảnh tham chiếu): vòng có lỗ · vòng nhỏ · vòng lớn dưới · vòng giữa phải · mảng góc phải trên · cầu nối dải trên
    [1084, 235, 66, 66], [1209, 248, 45, 45], [1082, 452, 118, 118], [1256, 352, 78, 78], [1354, 40, 130, 130], [1130, 70, 95, 95],
  ];
  /* [pa-1.9.3] ĐIỆN THOẠI (≤ 760px): bố cục vòng RIÊNG cho từng cover, đo từ 2 ảnh ref người dùng gửi (đo đường viền xanh lá / xanh dương trên ảnh,
     rồi chụp lại trang so từng đoạn viền với ref; vòng nhỏ để to hơn viền đo được vài px vì shader làm mờ ăn bớt viền của vòng nhỏ).
     [cx, cy, rx, ry] theo toạ độ khung ref (rộng 393); phần tử 0 = vòng lớn bao cụm chữ. top / bot = đỉnh / đáy cụm chữ (khung tiêu đề → đáy mô tả) trong ảnh ref.
     JS ánh xạ: vị trí NGANG theo bề ngang cover (× W/393, quanh tâm) → các vòng sát / tràn mép vẫn sát mép; vị trí DỌC theo cụm chữ thật (đỉnh --ia-top0,
     cao .ia-head) → vòng lớn ôm chữ đúng tỉ lệ ref. Bán kính: vòng lớn rx × W/393, ry theo cụm chữ; các vòng khác × W/393 cả 2 chiều (luôn tròn).
     ia = Impact Awards (mặc định), ca = Culture & Trend (.ia--ca). Màn > 760 dùng IA_CIRCLES như cũ. */
  const IA_MOB = {
    ia: { top: 31.3, bot: 281, c: [
      [196, 175, 182, 182],                                        // vòng lớn bao chữ
      [10, 52, 58, 58], [360, 24, 31, 31],                         // góc trên trái · góc trên phải (dính vòng lớn)
      [-25, 240, 52, 52], [405, 285, 88, 79],                      // sườn trái · sườn phải (tràn ra ngoài khung)
      [13, 365, 34, 34], [122, 409, 26, 26], [260, 409, 37, 37],   // 3 vòng rời phía dưới
      // [pa-1.9.6] 4 vòng nhỏ BÁM quanh vòng lớn (tâm nằm ngay ngoài viền: bán kính vòng lớn + 0.2 × r → dính gooey vào viền), ở các khoảng trống:
      // trên-phải (−62°) · phải-trên (−22°) · dưới-phải (58°) · dưới-trái (122°)
      [283, 11, 18, 18], [369, 105, 21, 21], [295, 333, 20, 20], [97, 333, 23, 23],
    ] },
    ca: { top: 36.2, bot: 400, c: [
      [196, 229, 205, 228],                                        // vòng lớn (elip) bao chữ
      [38, 47, 72, 50], [362, 26, 29, 29],                         // góc trên trái · góc trên phải
      [-40, 230, 90, 90], [397, 405, 64, 64],                      // sườn trái · đáy phải (tràn ra ngoài khung)
      [2, 398, 40, 40], [262, 477, 31, 31], [85, 480, 23, 23],     // đáy trái · vòng dưới dính đáy vòng lớn · vòng nhỏ dưới trái
      // [pa-1.9.6] 4 vòng nhỏ BÁM quanh vòng lớn (elip): trên-phải (−65°) · phải-trên (−25°) · phải (15°) · dưới-trái (125°)
      [284, 19, 18, 18], [385, 131, 20, 20], [398, 289, 20, 20], [76, 419, 22, 22],
    ] },
  };
  const IA_FX = {   // tham số shader — NGUYÊN VĂN từ Figma (ShaderEffect params của 4348:12660)
    glowColor: { r: 0.09399999678134918, g: 0.8859999775886536, b: 0.3959999978542328, a: 1 }, gooeySize: 3.6000001430511475, coreFade: 1,
    rimColor: { r: 0.5059999823570251, g: 0.6680000424385071, b: 0.9919999837875366, a: 1 }, innerSoftness: 1, glowPosition: 0.5899999737739563,
    transparentCore: true, coreColor: { r: 1, g: 1, b: 1, a: 1 }, edgeSoftness: 0.10000000149011612, threshold: 0.44999998807907104,
  };
  /* [pa-1.7.0] 1 thiết bị WebGPU DÙNG CHUNG cho mọi canvas gooey (bọt khí hero + cover các khối Awards). Trước đây mỗi canvas tự xin adapter + device riêng
     → 3 device, cùng 1 shader biên dịch 3 lần ngay lúc tải trang (giành GPU với KV 3D). Tài nguyên vẽ vẫn riêng từng canvas (frame.state). */
  let gpuDeviceP = null;
  function gpuDevice() {
    return gpuDeviceP || (gpuDeviceP = (async () => {
      const adapter = await navigator.gpu.requestAdapter(); if (!adapter) throw new Error('no adapter');
      const device = await adapter.requestDevice();
      device.lost.then(() => { gpuDeviceP = null; });
      return device;
    })());
  }
  async function iaRenderer(cvRef) {
    if (navigator.gpu) {
      let ctx = null;
      try {
        const device = await gpuDevice();
        ctx = cvRef.cv.getContext('webgpu'); if (!ctx) throw new Error('no webgpu context');
        ctx.configure({ device, format: navigator.gpu.getPreferredCanvasFormat(), alphaMode: 'premultiplied' });
        const frame = { params: IA_FX, state: {}, input: null, output: null };
        gooeyGlowFx.setup(device, frame);
        let tex = null;
        return { kind: 'webgpu', draw(src, params) {
          const w = src.width, h = src.height; frame.params = params || IA_FX;
          if (!tex || tex.width !== w || tex.height !== h) {
            if (tex) tex.destroy();
            tex = device.createTexture({ size: [w, h, 1], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
          }
          device.queue.copyExternalImageToTexture({ source: src }, { texture: tex, premultipliedAlpha: true }, [w, h]);
          frame.input = tex; frame.output = ctx.getCurrentTexture();
          gooeyGlowFx.render(device, frame);
        } };
      } catch (e) {
        console.info('[impact-cover] WebGPU không dùng được → WebGL2:', e && e.message);
        if (ctx) { const c2 = cvRef.cv.cloneNode(false); cvRef.cv.replaceWith(c2); cvRef.cv = c2; }   // canvas đã lấy context webgpu thì không lấy được webgl2 nữa
      }
    }
    return iaGL(cvRef.cv);
  }
  /* ============================================================ [pa-1.6.0] LỚP GOOEY CHUNG hero ↔ section 2
     Bọt khí đáy hero (initHeroBubbles) và cover gooey section 2 (initImpactCover) là MỘT lớp: mỗi khối đăng ký các giọt của mình vào GOO_LAYERS
     (toạ độ riêng + gốc toạ độ trên màn hình); khi vẽ, canvas của khối này vẽ cả giọt của khối kia (đổi sang toạ độ của mình) trước khi qua shader
     → giọt nằm vắt qua ranh giới 2 khối hiện liền mạch ở cả 2 phía, chạm nhau thì dính gooey. Mỗi canvas vẫn nằm trong khung của khối mình
     (bị bo góc + cắt theo khung) → đường kẻ đen giữa 2 khối luôn nằm TRÊN lớp gooey. Cùng độ mờ shader (px) ở cả 2 khối → viền khớp nhau ở ranh giới. */
  const GOO_LAYERS = [];
  // 1 giọt (elip, có thể có vết lõm) vào path đang mở của g2 — toạ độ / kích thước đã đổi sang px canvas
  function gooShape(g2, X, Y, RX, RY, D, da, dw) {
    if (RX <= .4 || RY <= .4) return;
    if (Math.abs(D) < .3) { g2.moveTo(X + RX, Y); g2.ellipse(X, Y, RX, RY, 0, 0, 6.2832); return; }
    for (let j = 0; j <= 56; j++) {
      const th = j / 56 * 6.2832, c = Math.cos(th), s = Math.sin(th), re = RX * RY / Math.hypot(RY * c, RX * s);
      const q = Math.atan2(Math.sin(th - da), Math.cos(th - da)) / dw, bell = q > -1 && q < 1 ? (1 - q * q) * (1 - q * q) : 0, rr = re - D * bell;
      if (j) g2.lineTo(X + c * rr, Y + s * rr); else g2.moveTo(X + c * rr, Y + s * rr);
    }
    g2.closePath();
  }
  // vẽ giọt của các khối KHÁC vào canvas của khối `self`: me = gốc toạ độ của self trên màn hình, (px, py) = lề canvas, ES = tỉ lệ canvas / CSS
  function gooPaintOthers(self, g2, me, px, py, ES, cw, ch) {
    for (const L of GOO_LAYERS) {
      if (L === self || !L.alive()) continue;
      const o = L.origin(), dx = o.x - me.x, dy = o.y - me.y, m = 90;
      for (const s of L.shapes()) {
        const X = (s.x + dx + px) * ES, Y = (s.y + dy + py) * ES, RX = s.rx * ES, RY = s.ry * ES;
        if (X + RX < -m || X - RX > cw + m || Y + RY < -m || Y - RY > ch + m) continue;
        gooShape(g2, X, Y, RX, RY, (s.dd || 0) * ES, s.da || 0, s.dw || .6);
      }
    }
  }
  const gooBlurPx = () => { for (const L of GOO_LAYERS) if (L.blurPx) { const b = L.blurPx(); if (b > 0) return b; } return 0; };

  function initImpactCover(opts = {}) {
    const sec = opts.el || doc.querySelector(opts.sel || '.frame.ia');
    if (!sec || sec._wyIa) return false;
    const cover = sec.querySelector('.ia-cover'), head = sec.querySelector('.ia-head'), cvRef = { cv: sec.querySelector('.ia-goo') };
    if (!cover || !head || !cvRef.cv) return false;
    sec._wyIa = 1;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, ES = 0.6;
    const src = doc.createElement('canvas'), g2 = src.getContext('2d');
    const num = (v, d) => { const x = parseFloat(v); return isFinite(x) ? x : d; };
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);   // ngẫu nhiên có hạt giống → bố cục chuyển động giống nhau mỗi lần tải
    let W = 0, H = 0, PAD = 140, V = { top0: 98, stk: 24, sw: 187 }, bodies = [], T = null, rMax = 1, rend = null, fxP = IA_FX;
    const mobMQ = matchMedia('(max-width: 760px)'); let mob = false;   // [pa-1.9.3] điện thoại → bố cục IA_MOB

    /* ---- 1) tiêu đề sticky ---- */
    let lastY = '', lastS = '', lastD = '', past = 0;
    const mobQ = matchMedia('(max-width: 760px)');   // [pa-1.6.5] cùng mốc với CSS pa-impact.css
    function readVars() { const cs = getComputedStyle(sec); V = { top0: num(cs.getPropertyValue('--ia-top0'), 98), stk: num(cs.getPropertyValue('--ia-stk'), 24), sw: num(cs.getPropertyValue('--ia-sw'), 187) }; PAD = num(cs.getPropertyValue('--ia-gpad'), 140); }
    function sticky() {
      const top = sec.getBoundingClientRect().top; past = Math.max(0, -top);
      if (mobQ.matches) {   // [pa-1.6.5] điện thoại (≤ 760px): không sticky — tiêu đề đứng yên trong cover, cỡ gốc, mô tả luôn hiện (CSS: .ia-stk absolute)
        if (lastY !== 'm' + V.top0) { lastY = 'm' + V.top0; lastS = lastD = ''; sec.style.setProperty('--ia-y', V.top0 + 'px'); sec.style.setProperty('--ia-s', '1'); sec.style.setProperty('--ia-d', '1'); }
        return;
      }
      const y = top >= 0 ? V.top0 : Math.max(V.stk, top + V.top0);   // khung sticky (cao 0) nằm ở max(top, 0) → bù để cụm tiêu đề trôi tự nhiên rồi dừng ở --ia-stk
      const d0 = Math.max(1, V.top0 - V.stk), u = Math.min(1, Math.max(0, (past - d0 * .4) / (d0 * .6 + 220))), q = u * u * (3 - 2 * u);
      const s = 1 - q * (1 - V.sw / Math.max(1, head.offsetWidth)), dop = 1 - Math.min(1, past / (d0 + 60));
      const ys = y.toFixed(1) + 'px', ss = s.toFixed(4), ds = dop.toFixed(3);
      if (ys !== lastY) { lastY = ys; sec.style.setProperty('--ia-y', ys); }
      if (ss !== lastS) { lastS = ss; sec.style.setProperty('--ia-s', ss); }
      if (ds !== lastD) { lastD = ds; sec.style.setProperty('--ia-d', ds); }
    }
    // [mobile-perf] sticky() đọc vị trí khối (ép trình duyệt tính lại layout) → KHÔNG chạy ở mọi khung cuộn nữa:
    //   • cover trong màn + vòng vẽ đang chạy → loop() tự gọi sticky() mỗi khung
    //   • cover trong màn nhưng vòng vẽ không chạy (không có WebGPU/WebGL2, giảm chuyển động) → onScroll gọi
    //   • cover ngoài màn: tiêu đề đã ở trạng thái cuối (thu nhỏ hết / chưa cuộn tới) → không cần gì; lúc cover / cả khối ra-vào màn
    //     (kể cả nhảy cuộn xa qua nút chọn hạng mục) 2 IntersectionObserver gọi sticky() 1 lần cho đúng trạng thái
    let sRaf = 0; const onScroll = () => { if (!sRaf && !raf && vis) sRaf = requestAnimationFrame(() => { sRaf = 0; sticky(); }); };

    /* ---- 2) vòng tròn: bố cục theo khung thật (giữ tỉ lệ Figma quanh tâm cụm tiêu đề) ---- */
    function layout() {
      readVars();
      const r = cover.getBoundingClientRect(); W = r.width; H = r.height;
      // [pa-0.9.1] canvas rộng hơn cover PAD px mỗi phía (CSS .ia-goo) — shader coi ngoài canvas là trống nên vòng nằm sát mép canvas bị "san phẳng";
      // có lề thì vòng ở mép cover vẫn tròn (mép trên/trái/phải do bo góc của khung cắt, mép dưới có "sàn mềm" giữ vòng ở trong cover).
      src.width = cvRef.cv.width = Math.max(2, Math.round((W + 2 * PAD) * ES)); src.height = cvRef.cv.height = Math.max(2, Math.round((H + 2 * PAD) * ES));
      // shader tính độ mờ theo cạnh ngắn của canvas → bù gooeySize để độ mờ (px) vẫn đúng như Figma trên khung cover thật
      fxP = Object.assign({}, IA_FX, { gooeySize: IA_FX.gooeySize * Math.min(W, H) / Math.min(W + 2 * PAD, H + 2 * PAD) });
      const sx = W / 1440, sy = H / 600, rs = Math.min(1.25, Math.max(.45, Math.min(sx, sy)));
      const rk = Math.min(1.45, Math.max(.45, (sx + sy) / 2));   // vòng nhỏ nở theo cả bề ngang (màn rộng không bị thưa); 1440×600 = ×1.0 đúng ảnh tham chiếu [pa-0.9.2]
      const hw = head.offsetWidth, hh = head.offsetHeight, tcx = W / 2, tcy = V.top0 + hh * .56;
      const RT = Math.max(283 * rs, Math.hypot(hw, hh) / 2 + 26 * rs);   // vòng lớn luôn ôm trọn tiêu đề + mô tả
      // màn dọc (điện thoại): xoay bố cục 90° quanh vòng lớn — các vòng vốn ở 2 bên tiêu đề chuyển lên trên / xuống dưới (bề ngang hẹp, bề dọc dư)
      const port = W < H * .9, kt = RT / 283, rsP = Math.max(.38, kt * .7);
      const prev = bodies; seed = 7;
      // dd / dv / dT / da / dw: vết lõm khi chuột chạm — độ sâu (px), vận tốc, độ sâu đích, hướng điểm chạm (từ tâm), nửa bề rộng góc (rad) [pa-0.9.3]
      // w1 / w2: nhịp đổi hướng trôi [pa-0.9.3 nhanh gấp ~2 so với 0.9.1]
      const body = (hx, hy, rx, ry, title) => ({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, rx, ry, r: (rx + ry) / 2, title, inner: false, ph: rnd() * 6.283, w1: .14 + rnd() * .18, w2: .07 + rnd() * .1, lag: rnd(), dd: 0, dv: 0, dT: 0, da: 0, dw: .6 });
      mob = mobMQ.matches;
      if (mob) {   // [pa-1.9.3] điện thoại: bố cục theo ảnh ref (IA_MOB) — ngang theo bề ngang cover, dọc theo cụm chữ thật
        const set = sec.classList.contains('ia--ca') ? IA_MOB.ca : IA_MOB.ia, mx = W / 393, my = hh / (set.bot - set.top);
        bodies = set.c.map(([cx, cy, rx, ry], i) => {
          const RX = rx * mx, RY = ry * (i === 0 ? my : mx);
          return body(W / 2 + (cx - 196.5) * mx, Math.min(V.top0 + (cy - set.top) * my, H - (RX + RY) / 2 - 16), RX, RY, i === 0);
        });
      } else bodies = IA_CIRCLES.map(([cx, cy, rx, ry], i) => {
        const title = i === 0, k = title ? kt : port ? rsP : rk, rr = (rx + ry) / 2 * k;
        const hx = port ? tcx + (cy - 264) * kt * .85 : tcx + (cx - 720) * sx;
        const hy = Math.min(port ? tcy + (cx - 720) * kt * .5 : tcy + (cy - 264) * sy, H - rr - 16);   // tâm neo không thấp quá sàn
        return body(hx, hy, rx * k, ry * k, title);
      });
      T = bodies[0]; rMax = 1;
      for (const b of bodies) if (!b.title) { b.inner = Math.hypot(b.hx - T.hx, b.hy - T.hy) + b.r < T.r; rMax = Math.max(rMax, b.r); }
      // [pa-1.9.3] điện thoại: vài vòng (sườn trái, góc trên trái) cố ý lấn sâu vào vòng lớn hơn mức cho phép chung (38% bán kính) → khoảng cách tối thiểu tới
      // tâm vòng lớn lấy theo chỗ neo của chính nó, để va chạm không đẩy vòng ra khỏi chỗ trong ref. Desktop không có b.lim → công thức cũ.
      if (mob) for (const b of bodies) if (!b.title && !b.inner) b.lim = Math.min(T.r + b.r * .62, Math.hypot(b.hx - T.hx, b.hy - T.hy) - 4);
      if (prev.length === bodies.length) prev.forEach((p, i) => { const b = bodies[i]; b.x = b.hx + (p.x - p.hx); b.y = b.hy + (p.y - p.hy); b.vx = p.vx; b.vy = p.vy; b.dd = p.dd; b.dv = p.dv; b.da = p.da; b.dw = p.dw; });   // đổi cỡ: giữ độ lệch đang có, không giật
    }

    /* ---- chuột / chạm ---- */
    const ms = { x: 0, y: 0, on: false, until: 0 };
    const at = (e) => { const r = cover.getBoundingClientRect(); ms.x = e.clientX - r.left; ms.y = e.clientY - r.top; };
    cover.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { at(e); ms.on = true; } }, { passive: true });
    cover.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ms.on = false; });
    cover.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { at(e); ms.until = performance.now() + 700; } }, { passive: true });

    /* ---- vật lý ---- */
    let lastSY = scrollY;
    function step(dt, t) {
      const dS = scrollY - lastSY; lastSY = scrollY;
      const cp = Math.min(1.6, past / Math.max(1, H)), e = cp * cp * (3 - 2 * Math.min(1, cp)), lift = -e * (H + T.r * 1.5);   // tâm neo bị kéo lên theo mức cuộn
      /* [pa-0.9.1] chậm + êm hơn: lực trôi / chuột / va chạm / quán tính cuộn đều giảm; giảm chấn lớn (lò xo không nảy qua nảy lại);
         vòng lớn có giảm chấn riêng (~tới hạn với độ cứng 14) nên không rung khi chuột chạm. */
      const hover = ms.on || performance.now() < ms.until, sc = Math.max(.6, Math.min(1, W / 1440)), HR = 190 * sc, CR = 70 * sc, floorY = H - 6;   // CR: bán kính "viên bi" con trỏ khi làm lõm viền
      const acc = bodies.map(() => [0, 0]);
      bodies.forEach((b, i) => {
        const a = acc[i], hy = b.hy + lift * (b.title ? 1 : .8 + .45 * b.lag), k = b.title ? 14 : b.inner ? 2.2 : 1.1;
        a[0] += (b.hx - b.x) * k; a[1] += (hy - b.y) * k;
        if (!b.title) {   // trôi ngẫu nhiên: hướng lực đổi mượt theo thời gian, mỗi vòng một nhịp. [pa-0.9.3] nhanh hơn: biên độ ~ A / k ≈ 38px, nhịp gấp ~2
          // [pa-1.9.3] điện thoại: biên độ trôi nhỏ hơn (~17px thay vì ~23px) → các vòng dính sát mép / dính vòng lớn giữ đúng dáng ref phần lớn thời gian
          const th = b.ph + 2.1 * Math.sin(t * b.w1 + b.ph * 3) + 1.3 * Math.sin(t * b.w2 * 1.7 + b.ph), A = (b.inner ? 22 : 42) * (mob ? .45 : Math.max(.6, W / 1440));
          a[0] += Math.cos(th) * A; a[1] += Math.sin(th) * A;
        }
        b.vy -= dS * (b.title ? .4 : .6 + .4 * (1 - b.r / rMax));   // quán tính cuộn: cuộn xuống → hất lên (vòng nhỏ bay mạnh hơn một chút)
        b.dT = 0;
        if (hover) {
          const dx = b.x - ms.x, dy = b.y - ms.y, d = Math.max(1, Math.hypot(dx, dy));
          if (b.title) { const R = b.r * 1.1; if (d < R) { const u = 1 - d / R, f = 260 * u / d; a[0] += dx * f; a[1] += dy * f; } }   // vòng lớn: chỉ dạt nhẹ (≤ ~18px)
          else { const R = HR + b.r * .5; if (d < R) { const u = 1 - d / R, f = 1500 * u * u / d; a[0] += dx * f; a[1] += dy * f; } }   // vòng khác: bị đẩy ra (tách cụm)
          /* [pa-0.9.3] LÕM VIỀN đúng chỗ chạm: con trỏ = viên bi bán kính CR; bi lấn vào mép vòng bao nhiêu thì viền lõm vào bấy nhiêu, ngay hướng con trỏ,
             bề rộng vết lõm theo góc nhìn của bi từ tâm vòng. Con trỏ nằm sâu trong lòng vòng (vd. trên chữ tiêu đề) → không lõm. Vòng tiêu đề lõm ≤ 12% bán kính. */
          if (!b.inner && d > b.r * .55) {
            const pen = b.r + CR - d;
            if (pen > 0) { b.dT = Math.min(pen * .9, b.r * (b.title ? .12 : .38)); b.da = Math.atan2(-dy, -dx); b.dw = Math.min(1.2, Math.max(.32, Math.asin(Math.min(.95, CR / Math.max(d, CR + 1))) * 1.25)); }
          }
        }
        // sàn mềm ở đáy cover: vòng chạm đáy thì bị đỡ lên từ từ, giữ nguyên hình tròn (không bị ép bẹt vào mép)
        const pen = b.y + b.r - floorY; if (pen > 0) { a[1] -= pen * 45; if (b.vy > 0) b.vy *= .82; }
      });
      // va chạm: vòng nhỏ ↔ vòng nhỏ (mềm, cho phép lấn 10% để dính gooey rồi tách ra) · vòng nhỏ ↔ vòng lớn (bảo vệ tiêu đề)
      for (let i = 1; i < bodies.length; i++) {
        const b = bodies[i], dx = b.x - T.x, dy = b.y - T.y, d = Math.max(1, Math.hypot(dx, dy));
        if (b.inner) { const lim = T.r - b.r * .45; if (d > lim) { const f = (d - lim) * 40 / d; acc[i][0] -= dx * f; acc[i][1] -= dy * f; } }
        else { const lim = b.lim || T.r + b.r * .62; if (d < lim) { const f = (lim - d) * 40 / d; acc[i][0] += dx * f; acc[i][1] += dy * f; } }
        for (let j = i + 1; j < bodies.length; j++) {
          const c = bodies[j]; if (b.inner !== c.inner) continue;
          const ex = c.x - b.x, ey = c.y - b.y, dd = Math.max(1, Math.hypot(ex, ey)), lim = (b.r + c.r) * .9;
          if (dd < lim) { const f = (lim - dd) * 12 / dd, mb = c.r * c.r / (b.r * b.r + c.r * c.r), mc = 1 - mb; acc[i][0] -= ex * f * mb * 2; acc[i][1] -= ey * f * mb * 2; acc[j][0] += ex * f * mc * 2; acc[j][1] += ey * f * mc * 2; }
        }
      }
      const damp = Math.exp(-2.3 * dt), dampT = Math.exp(-7.5 * dt);   // [pa-0.9.3] giảm chấn 2.8 → 2.3 cho trôi nhanh hơn (vẫn không nảy)
      bodies.forEach((b, i) => {
        const dm = b.title ? dampT : damp;
        b.vx = (b.vx + acc[i][0] * dt) * dm; b.vy = (b.vy + acc[i][1] * dt) * dm;
        const sp = Math.hypot(b.vx, b.vy); if (sp > 600) { b.vx *= 600 / sp; b.vy *= 600 / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        // [pa-0.9.3] vết lõm: lò xo hơi thiếu giảm chấn (tỉ số ~0.57) → chuột rời đi thì viền phồng lại, rung nhẹ một nhịp rồi tròn
        b.dv += ((b.dT - b.dd) * 220 - b.dv * 17) * dt; b.dd = Math.max(-.06 * b.r, Math.min(.45 * b.r, b.dd + b.dv * dt));
      });
    }
    function paint(t) {
      g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, src.width, src.height); g2.fillStyle = '#fff'; g2.beginPath();
      /* [pa-0.9.3] vòng có vết lõm: đường bao theo góc (gooShape — cùng chiều quay với ellipse() để vùng chồng nhau vẫn hợp lại khi fill);
         bán kính elip theo góc trừ đi độ lõm × hình chuông (1 − x²)² quanh hướng chạm da, nửa bề rộng dw. */
      // [goo-bridge] goo.override: vòng nối section 3 → 4 nhờ cover vẽ bước "các vòng tách ra từ vòng lớn" ngay trên canvas của cover (cuộn
      // cùng trang, không lệch khung như canvas cố định của vòng nối) — nhận danh sách vòng thật, trả danh sách cần vẽ
      const list = goo.override ? goo.override(shapes(t)) : shapes(t);
      for (const s of list) gooShape(g2, (s.x + PAD) * ES, (s.y + PAD) * ES, s.rx * ES, s.ry * ES, (s.dd || 0) * ES, s.da || 0, s.dw || .6);   // toạ độ cover → canvas (lệch PAD)
      // [pa-1.6.0] giọt của hero (bọt khí + dải nền) nằm trong vùng canvas này → vẽ chung (liền mạch qua ranh giới 2 khối)
      const cr = cover.getBoundingClientRect(); gooPaintOthers(layer, g2, { x: cr.left, y: cr.top }, PAD, PAD, ES, src.width, src.height);
      g2.fill();
      rend.draw(src, fxP);
    }
    function shapes(t) {
      return bodies.map((b) => { const k = 1 + .012 * Math.sin(t * .8 + b.ph); return { x: b.x, y: b.y, rx: b.rx * k, ry: b.ry * k, dd: b.dd, da: b.da, dw: b.dw }; });
    }
    const layer = {
      key: 'ia', alive: () => !!rend && W > 0,
      origin: () => { const r = cover.getBoundingClientRect(); return { x: r.left, y: r.top }; },
      shapes: () => shapes(t),
      blurPx: () => IA_FX.gooeySize * .01 * Math.min(W, H),   // độ mờ shader (px CSS) của cover → hero dùng cùng số này
    };
    GOO_LAYERS.push(layer);
    // [hero-trophy] cho vòng nối section 3 → 4 (goo-bridge.js) đọc đúng các vòng cover đang vẽ (toạ độ trong cover) — khỏi chạy bản sao vật lý dễ lệch khi lag
    // [mobile-perf] hold: goo-bridge.js đặt true khi cover đang bị ẩn dưới vòng nối (opacity 0) → vẫn chạy vật lý (vòng nối đọc shapes()) nhưng
    // KHÔNG vẽ shader (trước đây 2 shader gooey cùng chạy suốt đoạn nối, điện thoại tụt khung). Lúc bàn giao, goo-bridge gọi paint() rồi mới hiện cover.
    const goo = cover._wyGoo = { shapes: () => shapes(t), running: () => !!raf || reduce, hold: false, override: null, paint: () => { if (rend && W > 0) paint(t); } };

    /* ---- vòng vẽ: chỉ chạy khi cover trong màn hình + tab đang hiện ---- */
    let raf = 0, last = 0, t = 0, vis = false;
    function loop(now) {
      raf = 0; if (!vis || doc.hidden || !rend) return;
      const dt = Math.min(.033, Math.max(0, (now - last) / 1000)); last = now; t += dt;
      sticky(); step(dt, t); if (!goo.hold) paint(t);
      raf = requestAnimationFrame(loop);
    }
    function kick() {
      if (!rend) return;
      if (reduce) { if (!goo.hold) paint(0); return; }
      if (!raf && vis && !doc.hidden) { last = performance.now(); lastSY = scrollY; raf = requestAnimationFrame(loop); }
    }
    layout(); sticky();
    addEventListener('scroll', onScroll, { passive: true });
    new ResizeObserver(() => { layout(); sticky(); if (reduce && rend && !goo.hold) paint(0); }).observe(cover);
    new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; sticky(); kick(); }, { rootMargin: '120px 0px' }).observe(cover);
    new IntersectionObserver(() => sticky(), { rootMargin: '50% 0px' }).observe(sec);   // [mobile-perf] cả khối sắp vào / vừa ra màn (lề nửa màn) → chốt trạng thái tiêu đề trước khi lộ (xem onScroll)
    doc.addEventListener('visibilitychange', kick);
    iaRenderer(cvRef).then((r) => {
      rend = r;
      if (!rend) { cvRef.cv.style.display = 'none'; console.warn('[impact-cover] không có WebGPU/WebGL2 → ẩn hiệu ứng gooey'); return; }
      kick();
    });
    return true;
  }

  /* ============================================================ [HIỆU ỨNG] initGooeyText(opts) — chữ / nút hiện ra khi vào màn hình (pa-1.5.4 → pa-1.6.1)
     TỰ CHẠY khi phần tử vào khung nhìn. Ra khỏi khung nhìn → đặt lại, lần sau vào lại thì chạy lại. Màn đầu: chờ màn loading + lớp phủ tan (WY26.revealed).
     [pa-1.6.1] THỨ TỰ: các phần tử cùng vào khung nhìn một lượt hiện lần lượt theo vị trí trên màn hình (trên → dưới, trái → phải), cách nhau STAG giây
       → thứ gì nằm trên (lộ ra trước) thì hiện trước.
       1) TIÊU ĐỀ chữ — gooey tại chỗ (1.4s): mỗi ký tự nằm ĐÚNG vị trí của nó ngay từ đầu (không dồn khối, không toả từ tâm); chữ đi qua bộ lọc SVG goo
          (feGaussianBlur + ngưỡng alpha) với độ mờ giảm dần → nét dính lỏng như chất lỏng rồi sắc lại; từng ký tự tỏ dần lần lượt từ trái sang phải.
          • Mỗi ký tự là 1 <span class="gt-c"> (giữ <br>, từ nằm trong <span class="gt-w">); chữ gốc giữ trong .wy-sr cho trình đọc màn hình.
          Mặc định: #hero .h-title · tiêu đề hạng mục (.ia-ct h3) · [data-goo-text].
       2) MỜ → RÕ (blur 14px → 0, trong suốt → rõ, 1.1s): CSS .wy-bt / .wy-bt.is-in (pa-hero.css mục 10b).
          Mặc định: mô tả hero · cụm chữ "Impact Awards" (.ia-title) · .ia-desc · mô tả hạng mục (.ia-ct p) · số đề cử + nút "Xem tất cả" ·
          nút bình chọn trên thẻ (.ni-vote) · [data-blur-text] (pa-1.8.0: thông điệp + nút "Bình chọn ngay" ở footer mới; 2 selector .ftr cũ không còn khớp gì).
     opts: { targets: [selector tiêu đề thêm], descs: [selector thêm cho kiểu mờ → rõ] }. prefers-reduced-motion: không chạy. init() tự gọi; gọi lại không gắn trùng. */
  function initGooeyText(opts = {}) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const gate = doc.documentElement.classList.contains('wy-loading') ? revealed : Promise.resolve();
    let open = false;
    const TITLES = ['#hero .h-title', '.ia-cat .ia-ct h3', '[data-goo-text]', ...(opts.targets || [])];
    const DESCS = ['#hero .h-head > p', '.ia-title', '.ia-desc', '.ia-cat .ia-ct p', '.ia-cat .ia-cnt', '.ia-cat .ia-btn',   // [pa-1.6.5] bỏ nút Vote trên thẻ đề cử (.ni-vote) — hiện ngay, không mờ → rõ
      '.ftr .f-txt', '.ftr .btn-grn', '[data-blur-text]', ...(opts.descs || [])];
    // [list] thẻ đề cử (.ni): hiện lần lượt "mờ → rõ + trồi nhẹ" (CSS .wy-ci) khi cuộn tới — luôn SAU tiêu đề + mô tả + nút của hạng mục
    const CARDS = ['.ia-cat .ni', ...(opts.cards || [])];
    const DUR = .8, STAG = .12;   // [list] tiêu đề gooey nhanh hơn (1.33s → 0.8s) để mô tả / nút / thẻ không phải chờ lâu
    // [list] khoảng nghỉ sau mỗi loại phần tử trong 1 lượt hiện: tiêu đề → mô tả → nút → thẻ (thẻ sau cách nhau GAP.card)
    //   title: chờ tiêu đề gooey gần rõ hẳn (~65% của DUR) rồi mô tả mới bắt đầu → thấy rõ thứ tự tiêu đề → mô tả → nút → thẻ
    const GAP = { title: .65, desc: .22, card: .08 };
    const items = [], descs = [];
    let svg = doc.getElementById('wy-gt-defs');
    if (!svg) { svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'wy-gt-defs'; svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; doc.body.appendChild(svg); }
    function split(el) {
      const sr = doc.createElement('span'); sr.className = 'wy-sr'; sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();
      const vis = doc.createElement('span'); vis.className = 'gt-v'; vis.setAttribute('aria-hidden', 'true');
      const chars = [];
      const walk = (node, into) => {
        for (const n of [...node.childNodes]) {
          if (n.nodeType === 3) {
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { into.appendChild(doc.createTextNode(' ')); return; }
              const w = doc.createElement('span'); w.className = 'gt-w';
              for (const ch of part) { const c = doc.createElement('span'); c.className = 'gt-c'; c.textContent = ch; w.appendChild(c); chars.push({ el: c }); }
              into.appendChild(w);
            });
          } else if (n.nodeType === 1 && n.tagName === 'BR') into.appendChild(doc.createElement('br'));
          else if (n.nodeType === 1) { const k = n.cloneNode(false); into.appendChild(k); walk(n, k); }
        }
      };
      walk(el, vis);
      el.textContent = ''; el.append(sr, vis);
      return chars;
    }
    function measure(it) {   // cỡ chữ (độ mờ goo tính theo nó) + độ trễ từng ký tự theo thứ tự đọc (trái → phải, dòng trên trước)
      it.p = -1; it.fs = parseFloat(getComputedStyle(it.el).fontSize) || 16;
      const n = it.chars.length; it.chars.forEach((c, i) => { c.d = n > 1 ? i / (n - 1) : 0; });
    }
    function render(it, v) {
      const p = Math.min(1, Math.max(0, v));
      if (Math.abs(p - it.p) < .002) return; it.p = p;
      const { el, chars, blur, fs } = it;
      if (p >= .999) { el.style.filter = ''; for (const c of chars) c.el.style.opacity = ''; return; }
      // [pa-1.6.3] độ mờ giảm 10% so với 1.6.2 · [pa-1.6.2] mờ hơn trước khi hiện: goo (nét lỏng dính nhau) + lớp blur mềm phủ ngoài (tới ~0.3× cỡ chữ) → giảm dần về 0 (ký tự không di chuyển)
      const k = Math.pow(1 - p, 1.4);
      el.style.filter = `url(#${it.id}) blur(${(fs * .27 * k).toFixed(2)}px)`;
      blur.setAttribute('stdDeviation', (fs * .252 * Math.pow(1 - p, 1.6) + .01).toFixed(2));
      for (const c of chars) {
        const q0 = Math.min(1, Math.max(0, (p - c.d * .4) / .45)), q = q0 * q0 * (3 - 2 * q0);
        c.el.style.opacity = q.toFixed(3);
      }
    }
    let raf = 0, last = 0;
    function loop(now) {
      // [list] đếm theo đồng hồ thật (trước đây mỗi khung tối đa 0.05s → máy rớt khung thì tiêu đề chạy chậm hơn mô tả / nút vốn là
      // animation CSS chạy theo giờ thật → tiêu đề hiện SAU mô tả). Giữ trần 0.25s cho trường hợp tab vừa quay lại.
      raf = 0; const dt = Math.min(.25, Math.max(0, (now - last) / 1000)); last = now; let busy = false;
      for (const it of items) { if (!it.play) continue; it.v = Math.min(1, it.v + dt / DUR); render(it, it.v); if (it.v >= 1) it.play = false; else busy = true; }
      if (busy) raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    // hiện một lượt: sắp theo vị trí trên màn hình rồi trễ lần lượt (tiêu đề: lùi điểm bắt đầu; mờ → rõ: biến --bt-d = animation-delay)
    // [list] thứ tự trong 1 lượt: theo vị trí (trên → dưới, trái → phải) → tiêu đề, mô tả, nút rồi mới tới thẻ; độ trễ cộng dồn theo loại
    //   phần tử đứng trước (GAP). Thẻ trồi vào màn sau đó (cuộn tới đâu) thì hiện ngay, các thẻ cùng hàng cách nhau GAP.card
    function reveal(list) {
      // [list] xếp hàng THEO TỪNG KHỐI (hạng mục .ia-cat / cover…): tiêu đề → mô tả → nút → thẻ luôn đúng thứ tự kể cả khi chúng trồi vào
      //   màn ở các lượt khác nhau (cuộn từ từ: tiêu đề vào trước, mô tả vào sau 1 chút). Mỗi khối nhớ mốc sớm nhất phần tử kế tiếp được
      //   bắt đầu (_wyNext, giờ performance.now): phần tử mới vào = max(lúc này, mốc đó), rồi đẩy mốc thêm GAP theo loại.
      const now = performance.now();
      list.map((el) => ({ el, r: el.getBoundingClientRect() }))
        .sort((a, b) => (Math.abs(a.r.top - b.r.top) > 8 ? a.r.top - b.r.top : a.r.left - b.r.left))
        .forEach(({ el }) => {
          const kind = el._wyGtItem ? 'title' : el._wyCard ? 'card' : 'desc';
          const g = el.closest('.ia-cat, .ia-cover') || el.parentElement || doc.body;
          const at = Math.max(now, g._wyNext || 0);   // khối khác nhau chạy song song, không chờ nhau
          g._wyNext = at + (GAP[kind] ?? STAG) * 1000;
          const d = (at - now) / 1000, it = el._wyGtItem;
          if (it) { if (it.v < 1) { if (it.v <= 0) it.v = -d / DUR; it.play = true; kick(); } }
          else { el.style.setProperty('--bt-d', d.toFixed(2) + 's'); el.classList.add('is-in'); }
        });
    }
    // [list] hiện ngay, không hiệu ứng (phần tử trồi vào từ MÉP TRÊN = đang cuộn ngược lên)
    function showNow(el) {
      const it = el._wyGtItem;
      if (it) { it.play = false; it.v = 1; render(it, 1); }
      else { el.classList.remove('is-in'); el.classList.add('is-shown'); }
    }
    function hide(el) {
      const it = el._wyGtItem;
      if (it) { it.play = false; it.v = 0; render(it, 0); } else el.classList.remove('is-in');
    }
    /* [list] chỉ chạy hiệu ứng khi CUỘN XUỐNG (phần tử trồi lên từ mép dưới). Hiện 1 lần rồi giữ nguyên + thôi theo dõi (unobserve) → cuộn
       ngược lại không chạy lại từng thứ, trang nhẹ hơn. Phần tử trồi vào từ mép trên (cuộn ngược lên, vd. sau khi tải lại / nhảy giữa
       trang) thì hiện ngay, không hiệu ứng. */
    // chiều cuộn: vuốt nhanh có thể đưa phần tử vào hẳn trong màn chỉ trong 1 khung (mép trên đã > 0) → không đủ để biết nó vào từ trên;
    // nên nhớ thêm chiều cuộn gần nhất: đang cuộn lên thì mọi phần tử mới vào đều hiện ngay
    let lastY = scrollY, upAt = 0;
    addEventListener('scroll', () => { const y = scrollY; if (y < lastY - 1) upAt = performance.now(); lastY = y; }, { passive: true });
    const goingUp = () => performance.now() - upAt < 250;
    const io = new IntersectionObserver((es) => {
      const enter = [], up = goingUp();
      for (const e of es) {
        e.target._wyOn = e.isIntersecting;
        if (!open || !e.isIntersecting) continue;
        io.unobserve(e.target);
        const top = e.rootBounds ? e.rootBounds.top : 0;
        if (up || e.boundingClientRect.top < top - 1) showNow(e.target); else enter.push(e.target);
      }
      if (enter.length) reveal(enter);
    }, { threshold: 0 });
    let n = 0;
    for (const sel of TITLES) {
      doc.querySelectorAll(sel).forEach((el) => {
        if (el._wyGt) return; el._wyGt = 1;
        const id = 'wy-gt-' + (n++);
        const f = doc.createElementNS('http://www.w3.org/2000/svg', 'filter'); f.id = id;
        for (const [k, v] of [['x', '-10%'], ['y', '-30%'], ['width', '120%'], ['height', '160%'], ['color-interpolation-filters', 'sRGB']]) f.setAttribute(k, v);
        const blur = doc.createElementNS(f.namespaceURI, 'feGaussianBlur'); blur.setAttribute('in', 'SourceGraphic'); blur.setAttribute('stdDeviation', '0');
        const cm = doc.createElementNS(f.namespaceURI, 'feColorMatrix'); cm.setAttribute('type', 'matrix'); cm.setAttribute('values', '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6');
        f.append(blur, cm); svg.appendChild(f);
        el.classList.add('gt');
        const it = { el, id, blur, chars: split(el), p: -1, v: 0, play: false, fs: 16 };
        el._wyGtItem = it; items.push(it); measure(it); render(it, 0);
        io.observe(el);
      });
    }
    for (const sel of DESCS) {
      doc.querySelectorAll(sel).forEach((el) => {
        if (el._wyGt || el._wyBt) return; el._wyBt = 1;
        el.classList.add('wy-bt'); descs.push(el); io.observe(el);
      });
    }
    for (const sel of CARDS) {
      doc.querySelectorAll(sel).forEach((el) => {
        if (el._wyGt || el._wyBt) return; el._wyBt = 1; el._wyCard = 1;
        el.classList.add('wy-ci'); descs.push(el); io.observe(el);
      });
    }
    if (!items.length && !descs.length) return false;
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => items.forEach((it) => { measure(it); render(it, it.v); }));
    gate.then(() => { open = true; const on = [...items.map((it) => it.el), ...descs].filter((el) => el._wyOn); on.forEach((el) => io.unobserve(el)); reveal(on); });
    return true;
  }

  /* ============================================================ [HIỆU ỨNG] initHeroBubbles(opts) — bọt khí gooey ở đáy hero (pa-1.4.0)
     Cùng hiệu ứng với cover gooey của section 2 (#de-cu): vòng tròn → canvas 2D ẩn → shader "Gooey Glow" (gooeyGlowFx WebGPU / iaGL WebGL2,
     qua iaRenderer, cùng tham số IA_FX: viền xanh dương → quầng xanh lá, lòng trong suốt).
       • Dải "nền bọt": vài vòng lớn nằm sát mép dưới hero (một phần khuất dưới mép), phập phồng + dạt nhẹ.
       • Bọt khí: sinh ra từ dải nền (lúc đầu dính gooey vào vòng lớn) → tự bay lên, lắc ngang nhẹ, càng lên cao càng nhỏ dần và tăng tốc
         → biến mất (bé hơn độ mờ của shader thì tự tan) ở độ cao ngẫu nhiên → sinh lại ở đáy. Bọt đi gần nhau thì dính gooey rồi tách ra.
     Markup: JS tự chèn <div class="h-bub"><canvas></canvas></div> vào #hero (trên KV 3D, dưới chữ). CSS: pa-hero.css mục 9 (--hb-h: cao vùng bọt, --hb-pad: lề canvas).
     Dừng vẽ khi hero ra khỏi màn hình / tab ẩn. prefers-reduced-motion: 1 khung tĩnh. Không có WebGPU/WebGL2 → ẩn.
     opts: { sel: '#hero' | el: phần tử khối, count: số bọt bay ở khung 1440px (mặc định 14), layer: false → không vào lớp gooey chung GOO_LAYERS,
             [pa-1.8.3] size: { min, max, skew } cỡ bọt px ở 1440 (mặc định 22 / 68 / 1), shrinkVar: true → mỗi bọt nhỏ dần theo nhịp ngẫu nhiên riêng,
             [pa-1.8.4] free: 0→1 tỉ lệ bọt mọc rải dọc mép đáy, top: [a, b] độ cao bọt tan (tỉ lệ từ đỉnh vùng bọt, mặc định [.08, .5]), speed: × tốc độ bay }.
     init() tự gọi cho #hero; [pa-1.8.2] initFooter() gọi thêm cho footer.ft (CSS .ft > .h-bub trong pa-footer.css). Gọi lại không gắn trùng. */
  function initHeroBubbles(opts = {}) {
    const hero = opts.el || doc.querySelector(opts.sel || '#hero');
    if (!hero || hero._wyBub) return false;
    hero._wyBub = 1;
    const wrap = doc.createElement('div'); wrap.className = 'h-bub'; wrap.setAttribute('aria-hidden', 'true');
    const cvRef = { cv: doc.createElement('canvas') }; wrap.appendChild(cvRef.cv);
    const kvCv = hero.querySelector(':scope > .kv-cv'); if (kvCv) kvCv.after(wrap); else hero.prepend(wrap);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, ES = 0.6;
    const src = doc.createElement('canvas'), g2 = src.getContext('2d');
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let W = 0, H = 0, PAD = 120, base = [], bubs = [], rend = null, fxP = IA_FX, sc = 1, nKeep = 0, blurCss0 = 21.6;
    // [pa-1.8.3] cỡ bọt lúc tách khỏi nền (px ở khung 1440): min + (max − min) · u^skew (u ngẫu nhiên 0→1; skew > 1 → nhiều bọt nhỏ, thỉnh thoảng bọt to).
    // Mặc định = đúng hero cũ (22 → 68, phân bố đều). opts.shrinkVar: mỗi bọt nhỏ dần theo nhịp riêng (có bọt teo nhanh, có bọt giữ cỡ tới gần lúc tan).
    const SZ = Object.assign({ min: 22, max: 68, skew: 1 }, opts.size);
    const TOP = opts.top || [.08, .5], SPEED = opts.speed || 1;   // [pa-1.8.4] độ cao bọt tan [từ, tới] · × tốc độ bay (mặc định = hero)
    /* [pa-1.5.4] VẬT LÝ như cover section 2 (initImpactCover): mỗi vòng có vận tốc + lực; quán tính cuộn (cuộn xuống → hất lên, cuộn lên → dìm xuống);
       cuộn xuống còn làm dải nền "bật" ra thêm bọt (tỉ lệ theo tốc độ cuộn) → bay lên, nhỏ dần rồi tan; rê chuột → vòng gần con trỏ bị đẩy ra (tách cụm)
       + viền lõm đúng chỗ chạm (viên bi CR), chuột rời → phồng lại, rung nhẹ một nhịp. */
    const dent = () => ({ dd: 0, dv: 0, dT: 0, da: 0, dw: .6 });
    function spawn(b, first, burst) {   // bọt mới: mọc từ một vòng nền, bay lên tới độ cao ngẫu nhiên rồi tan
      const host = burst && burst.host || base[Math.floor(rnd() * base.length)];
      // [pa-1.8.4] opts.free: tỉ lệ bọt mọc rải ngẫu nhiên dọc mép đáy (thay vì từ nóc vòng nền) — hero không truyền → không gọi rnd() thêm, giữ nguyên
      const fr = !burst && opts.free > 0 && rnd() < opts.free;
      b.x0 = host && !fr ? host.x + (rnd() - .5) * host.r * 1.1 : rnd() * W;
      b.r0 = (SZ.min + (SZ.max - SZ.min) * Math.pow(rnd(), SZ.skew)) * sc * (burst ? .75 : 1);
      b.y0 = host && !fr ? Math.min(H + b.r0 * .2, host.y - host.r * .55) : H + b.r0 * .3;   // tâm bắt đầu ở nóc vòng nền → nửa dưới dính gooey vào nền
      b.top = H * (TOP[0] + rnd() * (TOP[1] - TOP[0]));    // độ cao biến mất (tỉ lệ từ đỉnh vùng bọt; mặc định .08 → .5)
      b.v = (26 + rnd() * 34) * Math.max(.7, sc) * SPEED;  // tốc độ lên (px/s) lúc đầu
      b.sw = (8 + rnd() * 22) * sc; b.ph = rnd() * 6.283; b.w = .5 + rnd() * .9;
      b.p = first ? rnd() * .9 : 0;                         // tiến trình 0 → 1 (khung đầu: rải đều các độ cao)
      b.x = b.x0; b.y = b.y0 - (b.y0 - b.top) * b.p; b.vx = 0; b.vy = burst ? burst.vy : -b.v * .6;
      b.on = true; b.extra = !!burst; Object.assign(b, dent());
      // nhịp nhỏ dần: r = r0 · (e0 + (1 − e0) · (1 − p)^k) — hero: k .85, e0 .12 cố định (không gọi rnd() thêm → hero giữ nguyên chuỗi ngẫu nhiên cũ)
      if (opts.shrinkVar) { b.k = .4 + rnd() * 1.4; b.e0 = .05 + rnd() * .2; } else { b.k = .85; b.e0 = .12; }
    }
    function layout() {
      const cs = getComputedStyle(wrap), r = wrap.getBoundingClientRect();
      PAD = parseFloat(cs.getPropertyValue('--hb-pad')) || 120;
      W = r.width - 2 * PAD; H = r.height - PAD;           // vùng bọt thật (canvas tràn PAD trái / phải / dưới để vòng sát mép không bị san phẳng)
      if (W <= 0 || H <= 0) return;
      sc = Math.min(1.25, Math.max(.55, W / 1440));
      src.width = cvRef.cv.width = Math.max(2, Math.round((W + 2 * PAD) * ES)); src.height = cvRef.cv.height = Math.max(2, Math.round((H + PAD) * ES));
      // độ mờ của shader tính theo cạnh ngắn canvas → bù gooeySize để độ mờ (px CSS) bằng section 2 trên khung 1440×600 (3.6% × 600 = 21.6px), co theo bề ngang
      blurCss0 = 21.6 * Math.max(.7, Math.min(1, W / 1440)); blurUsed = 0;   // không có section 2 thì dùng số này; có thì paint() lấy độ mờ của section 2
      seed = 11;
      const nB = Math.max(4, Math.round(7 * W / 1440));
      base = Array.from({ length: nB }, (_, i) => {
        const r = (55 + rnd() * 65) * sc, hx = (i + .5 + (rnd() - .5) * .5) / nB * W;   // thưa hơn một chút → dải nền thành từng cụm, không liền một băng
        const hy = H + r * (.35 + rnd() * .35);
        return { hx, hy, x: hx, y: hy, vx: 0, vy: 0, r, ph: rnd() * 6.283, w: .25 + rnd() * .3, ...dent() };
      });
      nKeep = Math.max(6, Math.round((opts.count || 14) * W / 1440));
      bubs = Array.from({ length: nKeep * 3 }, (_, i) => { const b = {}; spawn(b, true); if (i >= nKeep) b.on = false; return b; });   // phần dư: bọt "bật" ra khi cuộn
    }
    /* ---- chuột: toạ độ theo vùng bọt (lớp .h-bub không nhận chuột → nghe trên #hero) ---- */
    const ms = { x: 0, y: 0, on: false, until: 0 };
    const at = (e) => { const r = wrap.getBoundingClientRect(); ms.x = e.clientX - r.left - PAD; ms.y = e.clientY - r.top; };
    hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { at(e); ms.on = true; kick(); } }, { passive: true });
    hero.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ms.on = false; });
    hero.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { at(e); ms.until = performance.now() + 700; } }, { passive: true });
    let lastSY = scrollY, burst = 0;
    function poke(b, hover, HR, CR, kPush, maxDent) {   // lực đẩy + vết lõm do con trỏ (giống section 2)
      b.dT = 0; if (!hover) return [0, 0];
      const dx = b.x - ms.x, dy = b.y - ms.y, d = Math.max(1, Math.hypot(dx, dy)), R = HR + b.r * .5; let ax = 0, ay = 0;
      if (d < R) { const u = 1 - d / R, f = kPush * u * u / d; ax = dx * f; ay = dy * f; }
      if (d > b.r * .55) { const pen = b.r + CR - d; if (pen > 0) { b.dT = Math.min(pen * .9, b.r * maxDent); b.da = Math.atan2(-dy, -dx); b.dw = Math.min(1.2, Math.max(.32, Math.asin(Math.min(.95, CR / Math.max(d, CR + 1))) * 1.25)); } }
      return [ax, ay];
    }
    const dentStep = (b, dt) => { b.dv += ((b.dT - b.dd) * 220 - b.dv * 17) * dt; b.dd = Math.max(-.06 * b.r, Math.min(.45 * b.r, b.dd + b.dv * dt)); };
    function step(dt, t) {
      const dS = scrollY - lastSY; lastSY = scrollY;
      const hover = ms.on || performance.now() < ms.until, HR = 150 * sc, CR = 60 * sc, damp = Math.exp(-2.6 * dt);
      // dải nền: lò xo về chỗ (có phập phồng), cuộn → bật lên / dìm xuống rồi về, chuột đẩy + lõm
      for (const c of base) {
        const hx = c.hx + Math.sin(t * c.w + c.ph) * 14 * sc, hy = c.hy + Math.sin(t * c.w * 1.3 + c.ph * 2) * 8 * sc;
        const [px, py] = poke(c, hover, HR, CR, 1100, .3);
        c.vx = (c.vx + ((hx - c.x) * 6 + px) * dt) * damp; c.vy = (c.vy + ((hy - c.y) * 6 + py) * dt) * damp - dS * .9;
        c.x += c.vx * dt; c.y += c.vy * dt; dentStep(c, dt);
      }
      // cuộn xuống → dải nền "bật" bọt ra (càng nhanh càng nhiều), bọt mang sẵn vận tốc lên
      if (dS > 0 && base.length) {
        burst += dS * .045;
        while (burst >= 1) {
          burst -= 1; const b = bubs.find((q) => !q.on); if (!b) { burst = 0; break; }
          const host = base[Math.floor(rnd() * base.length)];
          spawn(b, false, { host, vy: -Math.min(700, 140 + dS * 7) });
        }
      } else burst = Math.max(0, burst - dt);
      for (const b of bubs) {
        if (!b.on) continue;
        const span = Math.max(1, b.y0 - b.top);
        b.p = Math.max(b.p, Math.min(1, (b.y0 - b.y) / span));
        b.r = b.r0 * (b.e0 + (1 - b.e0) * Math.pow(1 - b.p, b.k)) * Math.min(1, .55 + b.p * 6);   // nở ra khi vừa tách khỏi nền, rồi nhỏ dần → tan
        const vt = b.v * (.7 + 1.1 * b.p) * (1 + b.p);                                    // nổi lên, nhanh dần khi lên cao
        const xs = b.x0 + Math.sin(t * b.w + b.ph) * b.sw * Math.min(1, b.p * 2.5);
        const [px, py] = poke(b, hover, HR, CR, 1500, .38);
        b.vx = (b.vx + ((xs - b.x) * 1.6 + px) * dt) * damp;
        b.vy += ((-vt - b.vy) * 1.8 + py) * dt; b.vy -= dS * (1 + .5 * (1 - b.r0 / (SZ.max * sc)));   // quán tính cuộn: cuộn xuống → hất lên
        const sp = Math.hypot(b.vx, b.vy); if (sp > 900) { b.vx *= 900 / sp; b.vy *= 900 / sp; }
        b.x += b.vx * dt; b.y += b.vy * dt; dentStep(b, dt);
        if (b.p >= 1 || b.y < -b.r0 || b.x < -PAD || b.x > W + PAD) { if (b.extra) b.on = false; else spawn(b, false); }
      }
    }
    function shapes(t) {   // giọt của hero (toạ độ vùng bọt) — dùng để vẽ ở đây và ở canvas section 2 (lớp gooey chung, pa-1.6.0)
      const out = [];
      for (const c of base) { const r = c.r * (1 + .05 * Math.sin(t * c.w * 1.7 + c.ph)); out.push({ x: c.x, y: c.y, rx: r, ry: r, dd: c.dd, da: c.da, dw: c.dw }); }
      for (const b of bubs) if (b.on) { const r = b.r ?? b.r0; if (r > .5) out.push({ x: b.x, y: b.y, rx: r, ry: r, dd: b.dd, da: b.da, dw: b.dw }); }
      return out;
    }
    const origin = () => { const r = wrap.getBoundingClientRect(); return { x: r.left + PAD, y: r.top }; };
    let blurUsed = 0;
    function paint(t) {
      // [pa-1.6.0] cùng độ mờ shader (px CSS) với cover section 2 → viền giọt khớp nhau ở ranh giới 2 khối
      const bp = gooBlurPx() || blurCss0;
      if (Math.abs(bp - blurUsed) > .05) { blurUsed = bp; fxP = Object.assign({}, IA_FX, { gooeySize: bp * ES / (.01 * Math.min(src.width, src.height)) }); }
      g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, src.width, src.height); g2.fillStyle = '#fff'; g2.beginPath();
      for (const s of shapes(t)) gooShape(g2, (s.x + PAD) * ES, s.y * ES, s.rx * ES, s.ry * ES, s.dd * ES, s.da, s.dw);
      gooPaintOthers(layer, g2, origin(), PAD, 0, ES, src.width, src.height);   // vòng của section 2 vắt lên hero
      g2.fill();
      rend.draw(src, fxP);
    }
    const layer = { key: 'hero', alive: () => !!rend && W > 0, origin, shapes: () => shapes(t) };
    if (opts.layer !== false) GOO_LAYERS.push(layer);   // layer: false (footer) → khối khác không vẽ giọt của khối này
    let raf = 0, last = 0, t = 0, vis = false;
    function loop(now) {
      raf = 0; if (!vis || doc.hidden || !rend || W <= 0) return;
      if (now - last >= MIN_FRAME_MS) {   // [pa-1.7.0] ≤ ~60fps: màn 120/144Hz không vẽ gấp đôi (xem MIN_FRAME_MS)
        const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; t += dt;
        step(dt, t); paint(t);
      }
      raf = requestAnimationFrame(loop);
    }
    function kick() {
      if (!rend || W <= 0) return;
      if (reduce) { paint(0); return; }
      if (!raf && vis && !doc.hidden) { last = performance.now(); lastSY = scrollY; raf = requestAnimationFrame(loop); }
    }
    layout();
    new ResizeObserver(() => { layout(); if (reduce && rend && W > 0) paint(0); }).observe(wrap);
    new IntersectionObserver((es) => { vis = es[0].isIntersecting; kick(); }, { rootMargin: '60px 0px' }).observe(hero);
    doc.addEventListener('visibilitychange', kick);
    iaRenderer(cvRef).then((r) => {
      rend = r;
      if (!rend) { wrap.style.display = 'none'; console.warn('[hero-bubbles] không có WebGPU/WebGL2 → ẩn bọt khí'); return; }
      kick();
    });
    return true;
  }

})(window);
