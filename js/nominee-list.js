/* =====================================================================================================================
   hero-trophy/nominee-list.js — 2 khối đề cử (Impact #de-cu · Culture & Trend #culture-trend) — Figma 6097:18835 / 6097:20733
   initNomineeList({ filter, sections }):
     1) THẺ ĐỀ CỬ (.ni-act = nút số phiếu .ni-vote + nút mũi tên .ni-go, đè đáy ảnh): 2 nút trắng nối bằng màng goo (gooMembrane,
        frontend-kit docs/08 §A) có viền trong đen 10% chạy theo cả cổ nối. Rê chuột / Tab vào nút mũi tên → nút chuyển xanh --g (màu lấn vào
        cổ nối), nút số phiếu dạt sang trái 5px, cổ goo giãn theo — cùng kiểu nav pill / nút mạng xã hội (docs/07). Rê nút số phiếu: không đổi gì.
        Ảnh phóng to khi rê: CSS thuần (.ni-th:hover). Bấm ảnh (span.ni-ph[data-wy-open]) = bấm nút ↗: nominee-detail.js tự bắt.
     2) THANH CHỌN HẠNG MỤC div.cf (Figma 4073:10559 mặc định · 4073:10562 mở danh sách), dính đáy màn bằng CSS sticky
        (đứng ngay sau khối đề cử cuối → tới cuối khối thì dừng, cuộn đi cùng trang; JS không dời viên theo cuộn):
        • danh sách dựng từ các khối .ia-cat[id] trong mỗi section `sections` (tên nhóm = data-cf-group, tên hạng mục = data-name hoặc h3);
          nhóm không có hạng mục → "Coming Soon"
        • chỉ hiện khi đang ở trong vùng danh sách đề cử (đỉnh hạng mục đầu tiên → đáy hạng mục cuối cùng); viên ghi tên hạng mục đang xem
        • bấm viên → bảng bung lên trên, hạng mục đang xem tô xanh; bấm 1 hạng mục → cuộn mượt (Lenis) tới khối đó; Esc / bấm ra ngoài → thu
   Không có JS: thanh ẩn (hidden), mỗi nút trên thẻ tự có nền xám + cổ goo bằng ảnh, rê nút mũi tên vẫn xanh (CSS).
   Trả về api (cũng gắn window.WYNominees): { open(v), stats } — stats để test đọc.
   ===================================================================================================================== */
import { gooMembrane } from './hero-trophy.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => (typeof s === 'string' ? r.querySelector(s) : s);
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

/* cuộn trang tới y (px): qua Lenis nếu có (smooth-scroll.js → window.WYLenis), không thì cuộn gốc */
function scrollToY(y, done) {
  const L = window.WYLenis, dy = Math.abs(y - scrollY);
  if (L) L.scrollTo(y, { duration: reduce.matches ? 0 : Math.min(1.6, .6 + dy / 4000), immediate: reduce.matches, force: true, onComplete: done });
  else { scrollTo({ top: y, behavior: reduce.matches ? 'instant' : 'smooth' }); setTimeout(done, 900); }
}

/* ---- 1) thẻ đề cử: màng goo nút số phiếu ↔ nút mũi tên ----
   gooPair(host, vote, go, bridge): 2 nút nối màng goo; rê / Tab `go` → `go` xanh (màu lấn vào cổ), `vote` dạt trái 5px; rê `vote`: không đổi.
   Dùng chung cho thẻ đề cử (bridge 14, nút cao 40) và popup chi tiết (nominee-detail.js, bridge 18, nút cao 50). */
export function gooPair(host, vote, go, bridge = 14, mopts = {}) {
  if (host._wyAct || !vote || !go) return false;
  host._wyAct = 1;
  const m = gooMembrane(host, [vote, go], [[0, 1]], { bridge, ring: 0, ...mopts });
  const hi = (on) => {
    if ((m.hi === go) === on) return;
    vote.style.translate = on ? '-5px 0' : '';          // nút nổi bật đứng yên, nút bên cạnh dạt ra 5px
    go.classList.toggle('is-hi', on);
    m.setHi(on ? go : null); m.redraw(300);            // 300ms ≥ transition translate .22s
  };
  go.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') hi(true); });
  go.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hi(false); });
  go.addEventListener('focus', () => { if (go.matches(':focus-visible')) hi(true); });
  go.addEventListener('blur', () => hi(false));
  host.addEventListener('transitionend', () => m.redraw());   // máy chậm: vẽ thêm 1 lần đúng trạng thái cuối
  return m;
}
/* thẻ đề cử (Figma 6817:20086): nút trắng đè lên ảnh → màng goo có viền trong 1px đen 10% chạy theo cả 2 nút + cổ nối
   (bộ lọc của gooMembrane đã có lớp viền "ring": chỉ đổi màu trắng → đen).
   Cổ nối MẢNH như cụm nav #hnav (nút 40, cách 6px, cổ 9px): cổ dày = 22.5% chiều cao nút (40 → 9, điện thoại 32 → 7.2); khe 6px do CSS. */
const CARD_RING = { color: '#000', opacity: 0.1 };
const CARD_NECK = 0.225;
function initCards(root) {
  let n = 0;
  const necks = [];
  root.querySelectorAll('.ni-act').forEach((act) => {
    const go = act.querySelector('.ni-go');
    const m = gooPair(act, act.querySelector('.ni-vote'), go, 9, { ring: CARD_RING.opacity });
    if (!m) return;
    n++;
    act.querySelector('.ftg-layer feFlood')?.setAttribute('flood-color', CARD_RING.color);
    const path = act.querySelector('.ftg-layer path');
    if (path) necks.push({ path, go, m });
  });
  const fit = () => necks.forEach(({ path, go, m }) => {
    const w = (go.offsetHeight * CARD_NECK || 9).toFixed(2);
    if (path.getAttribute('stroke-width') !== w) { path.setAttribute('stroke-width', w); m.redraw(); }
  });
  fit();
  matchMedia('(max-width: 760px)').addEventListener('change', fit);
  // nút "Xem toàn bộ đề cử" còn href="#" (chưa có link thật): không nhảy về đầu trang
  root.addEventListener('click', (e) => { if (e.target.closest?.('.ia-btn[href="#"]')) e.preventDefault(); });
  return n;
}

/* ---- 2) thanh chọn hạng mục ---- */
const SPY = .45;      // hạng mục đang xem = khối cuối cùng có đỉnh nằm trên đường ngang 45% chiều cao màn
const SHOW_A = .55;   // thanh hiện khi đỉnh hạng mục đầu tiên đã lên quá 55% màn …
const SHOW_B = .4;    // … và đáy hạng mục cuối cùng còn dưới 40% màn (đang xem thẻ của hạng mục cuối vẫn còn thanh; chân trang lên quá 60% màn thì ẩn)
const OFF = 60;       // bấm 1 hạng mục: đỉnh khối dừng cách đỉnh màn 60px (tên hạng mục nằm dưới tiêu đề sticky của section)
const END = 16;       // = --cf-end (hero-trophy.css): tới cuối khối đề cử, viên dừng cách đáy khối 16px

function initFilter(cf, secs, api) {
  const btn = cf.querySelector('.cf-btn'), lbl = cf.querySelector('.cf-lbl'), list = cf.querySelector('.cf-list');
  const panel = cf.querySelector('.cf-panel');
  if (!btn || !lbl || !list || !panel) return false;
  // viên là sticky: phải đứng NGAY SAU khối đề cử cuối (cùng cha) thì mới dính suốt 2 khối và dừng đúng ở đáy khối cuối.
  // HTML cũ đặt .cf ở đầu <main> → dời về đúng chỗ (chỉ dời 1 lần, trước khi hiện).
  const last = secs[secs.length - 1];
  if (last.nextElementSibling !== cf) last.after(cf);

  // dựng danh sách: tiêu đề nhóm + các hạng mục (link #id → không JS vẫn nhảy tới được)
  const cats = [], rows = [];
  list.textContent = '';
  for (const sec of secs) {
    const gh = document.createElement('p'); gh.className = 'cf-gh'; gh.textContent = clean(sec.dataset.cfGroup);
    const ul = document.createElement('ul'); ul.className = 'cf-ul';
    const blocks = [...sec.querySelectorAll('.ia-cat[id]')];
    rows.push(gh);
    if (!blocks.length) {
      const li = document.createElement('li'), s = document.createElement('span');
      s.className = 'cf-it is-soon'; s.textContent = 'Coming Soon'; li.append(s); ul.append(li); rows.push(li);
    }
    for (const el of blocks) {
      const h3 = el.querySelector('.ia-ct h3');
      const name = clean(el.dataset.name || h3?.querySelector('.wy-sr')?.textContent || h3?.textContent || el.id);
      const li = document.createElement('li'), a = document.createElement('a');
      a.className = 'cf-it'; a.href = '#' + el.id; a.textContent = name;
      li.append(a); ul.append(li); rows.push(li);
      cats.push({ el, name, a });
    }
    list.append(gh, ul);
  }
  rows.forEach((r, i) => r.style.setProperty('--i', Math.min(i, 14)));   // bung lần lượt (tối đa 14 nhịp, danh sách dài không chờ lâu)
  if (!cats.length) return false;

  // thanh cuộn mảnh tự vẽ (Figma: rãnh 5px trắng 10%, con trượt cao 55px trắng 20%) — chỉ hiện khi danh sách dài hơn bảng
  const track = document.createElement('span'), thumb = document.createElement('span');
  track.className = 'cf-bar'; thumb.className = 'cf-thumb'; track.setAttribute('aria-hidden', 'true');
  track.append(thumb); panel.append(track);
  const bar = () => {
    const over = list.scrollHeight - list.clientHeight;
    cf.classList.toggle('has-bar', over > 1);
    if (over > 1) thumb.style.translate = `0 ${((track.clientHeight - thumb.offsetHeight) * list.scrollTop / over).toFixed(1)}px`;
  };
  list.addEventListener('scroll', bar, { passive: true });

  let on = false, open = false, cur = null, lockUntil = 0, raf = 0;
  const setCur = (c) => {
    if (c === cur) return;
    cur = c; lbl.textContent = c.name;
    btn.setAttribute('aria-label', `Chọn hạng mục. Đang xem: ${c.name}`);
    for (const k of cats) { k.a.classList.toggle('is-on', k === c); if (k === c) k.a.setAttribute('aria-current', 'true'); else k.a.removeAttribute('aria-current'); }
  };
  const setOpen = (v, focusBack) => {
    if (v && !on) return;
    if (open === v) return;
    open = v; cf.classList.toggle('open', v); btn.setAttribute('aria-expanded', String(v));
    if (v) {   // hạng mục đang xem nằm giữa bảng
      const a = cur?.a;
      if (a) list.scrollTop = a.offsetTop - list.offsetTop - (list.clientHeight - a.offsetHeight) / 2;
      bar();
    }
    if (!v && focusBack) btn.focus();
  };
  const setOn = (v) => {
    if (on === v) return;
    on = v; cf.classList.toggle('is-on', v); cf.inert = !v;
    if (!v) setOpen(false);
  };
  // [mobile-perf] chỉ ĐỌC vị trí rồi mới đổi class (không ghi style giữa chừng → không ép layout mỗi khung).
  // Viên tự dính / tự dừng ở đáy khối đề cử nhờ CSS sticky — JS không dời viên nữa (bản cũ ghi --cf-stop mỗi khung → giật trên điện thoại).
  const update = () => {
    raf = 0;
    const vh = innerHeight;
    const a = cats[0].el.getBoundingClientRect().top, b = cats[cats.length - 1].el.getBoundingClientRect().bottom;
    const end = secs[secs.length - 1].getBoundingClientRect().bottom;      // đáy khối đề cử cuối
    const spy = performance.now() >= lockUntil;
    let c = cats[0];
    if (spy) for (const k of cats) if (k.el.getBoundingClientRect().top <= vh * SPY) c = k;
    setOn(a < vh * SHOW_A && b > vh * SHOW_B && end > btn.offsetHeight + END);   // viên (dừng cách đáy khối END) sắp trôi khỏi mép trên màn → ẩn
    if (spy) setCur(c);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(update); };

  btn.addEventListener('click', () => setOpen(!open));
  list.addEventListener('click', (e) => {
    const a = e.target.closest('a.cf-it'), c = a && cats.find((k) => k.a === a);
    if (!c || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setCur(c); lockUntil = performance.now() + 2200;   // tên trên viên đổi ngay, không nhảy qua các hạng mục ở giữa trong lúc cuộn
    setOpen(false, e.detail === 0);                    // chọn bằng bàn phím (Enter) → trả focus về viên
    scrollToY(Math.max(0, scrollY + c.el.getBoundingClientRect().top - OFF), () => { lockUntil = 0; kick(); });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false, true); });
  document.addEventListener('pointerdown', (e) => { if (open && !cf.contains(e.target)) setOpen(false); });
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { kick(); if (open) bar(); });

  cf.hidden = false; cf.inert = true;
  update();
  Object.assign(api, { open: setOpen });
  Object.defineProperty(api.stats, 'filter', { enumerable: true, get: () => ({ on, open, cur: cur?.name, n: cats.length, groups: secs.length, bar: cf.classList.contains('has-bar') }) });
  return true;
}

export function initNomineeList(opts = {}) {
  const secs = [...document.querySelectorAll(opts.sections || '[data-cf-group]')];
  const api = window.WYNominees || { stats: {} };
  if (api._init) return api;
  api._init = 1;
  api.stats.cards = secs.reduce((s, sec) => s + initCards(sec), 0);
  const cf = $(opts.filter || '#cf');
  if (cf && secs.length) initFilter(cf, secs, api);
  window.WYNominees = api;
  return api;
}
