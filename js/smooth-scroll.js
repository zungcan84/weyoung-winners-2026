/*! hero-trophy/smooth-scroll.js — CUỘN MƯỢT TOÀN TRANG bằng Lenis (https://github.com/darkroomengineering/lenis)
 *
 *  Lenis làm mượt cuộn bằng chuột / trackpad nhưng vẫn cuộn THẬT trang (window.scrollY đổi, sự kiện 'scroll' vẫn bắn) → mọi hiệu ứng theo cuộn
 *  sẵn có (ribbon section 2, giới thiệu giải section 3, tiêu đề sticky + gooey của Impact / Culture & Trend, position: sticky) chạy y nguyên, chỉ êm hơn.
 *    • điện thoại / màn cảm ứng: giữ cuộn gốc của máy (syncTouch: false) — vuốt vẫn có quán tính tự nhiên
 *    • máy bật "giảm chuyển động": Lenis tự cuộn tức thì (respectReducedMotion)
 *    • link neo trong trang (href="#…", vd. "Bình chọn ngay" → #de-cu) trôi mượt tới đích (chặn cú nhảy gốc của trình duyệt)
 *    • vùng tự cuộn bên trong (phần tử có data-lenis-prevent) giữ cuộn gốc, không bị Lenis nuốt
 *    • các chỗ tự cuộn bằng code (logo về đầu trang, "Cuộn xuống") đi qua window.WYLenis.scrollTo
 *  Thư viện nạp từ CDN (thẻ <script src=".../lenis.min.js"> + lenis.css trong index.html). Không nạp được thì trang cuộn gốc như cũ.
 *
 *  Dùng:
 *    import { initSmoothScroll, SMOOTH_PRESET } from './smooth-scroll.js';
 *    const lenis = initSmoothScroll({ params: { lerp: .08 } });   // trả instance Lenis (cũng gán window.WYLenis) hoặc null
 *  URL: ?smooth=0 → tắt Lenis (so sánh với cuộn gốc).
 */

/* Thông số mặc định */
export const SMOOTH_PRESET = {
  // lerp: mỗi khung đi được bao nhiêu phần quãng còn lại tới đích (nhỏ = trôi dài, mượt hơn nhưng trễ hơn; 1 = như cuộn gốc)
  lerp: .1,
  // wheelMultiplier: 1 nấc lăn chuột cuộn xa gấp bao nhiêu lần bình thường
  wheelMultiplier: 1,
};

export function initSmoothScroll(opts = {}) {
  if (window.WYLenis) return window.WYLenis;
  const Lenis = window.Lenis;
  if (typeof Lenis !== 'function' || /[?&]smooth=0\b/.test(location.search)) return null;
  const P = Object.assign({}, SMOOTH_PRESET, opts.params || {});
  const lenis = new Lenis({
    lerp: P.lerp,
    wheelMultiplier: P.wheelMultiplier,
    smoothWheel: true,
    syncTouch: false,
    anchors: false,                     // tự xử lý bên dưới: tuỳ chọn anchors của Lenis không chặn cú nhảy gốc → trang nhảy tới đích rồi giật ngược lại
    autoRaf: true,                      // Lenis tự chạy vòng vẽ, chỉ khi đang cuộn
    // vùng có thanh cuộn riêng (data-lenis-prevent cũng được Lenis tự nhận)
    prevent: (node) => !!(node.classList && (node.classList.contains('htt') || node.classList.contains('htt-body'))),
  });
  window.WYLenis = lenis;

  // link neo trong trang (href="#id", vd. "Bình chọn ngay" → #de-cu, "Xem tất cả" → #hm-…): chặn cú nhảy gốc, trôi mượt tới đích bằng Lenis.
  // href="#" trơn (link giữ chỗ) / sang trang khác / bấm kèm Ctrl·Cmd·Shift (mở tab mới) → để trình duyệt xử lý như thường.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href*="#"]');
    if (!a || (a.target && a.target !== '_self')) return;
    const u = new URL(a.getAttribute('href'), location.href);
    if (u.origin !== location.origin || u.pathname !== location.pathname || u.hash.length < 2) return;
    const to = document.getElementById(decodeURIComponent(u.hash.slice(1)));
    if (!to) return;
    e.preventDefault();
    window.WYRibbon?.stopPlay?.(); window.WYStory?.stopPlay?.();
    lenis.scrollTo(to, { force: true });
  });
  return lenis;
}
