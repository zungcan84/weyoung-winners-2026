/* press-hold.js — điện thoại: hiệu ứng "rê chuột" của desktop chuyển thành "GIỮ" (ngón tay đặt lên nút = rê vào, nhấc / kéo cuộn = rê ra).
   - CSS: nút đang giữ có class .is-press (hero-trophy.css: các luật :hover có bản .is-press tương ứng).
   - JS: các hiệu ứng hover viết bằng pointerenter/pointerleave (màng goo nav, ↗ thẻ đề cử, nút popup, MXH + Bình chọn ở footer)
     bỏ qua pointerType 'touch' → ở đây phát lại pointerenter/pointerleave giả kiểu 'mouse' nên chạy y như desktop.
   Chỉ bật trên máy không có chuột (hover: none). */
const SEL = 'a[href], button, [role="button"]';

export function initPressHold() {
  if (!matchMedia('(hover: none)').matches) return null;
  let cur = null, pid = -1;
  const fire = (el, type) => {
    try { el.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', pointerId: 1, isPrimary: true, bubbles: false })); } catch { /* trình duyệt cũ */ }
  };
  const release = () => {
    if (!cur) return;
    const el = cur; cur = null; pid = -1;
    el.classList.remove('is-press');
    for (let n = el; n && n !== document; n = n.parentNode) if (n.nodeType === 1) fire(n, 'pointerleave');   // như chuột rời trang: nav rời cả cụm
  };
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    release();
    const el = e.target.closest?.(SEL);
    if (!el || el.disabled) return;
    cur = el; pid = e.pointerId;
    el.classList.add('is-press');
    fire(el, 'pointerenter');
  }, { capture: true, passive: true });
  const up = (e) => { if (e.pointerId === pid) release(); };
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);              // kéo cuộn trang → trình duyệt huỷ chạm → thả nút
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);
  document.addEventListener('contextmenu', (e) => { if (cur && cur.contains(e.target)) e.preventDefault(); });   // giữ lâu không bật menu
  return { release };
}
