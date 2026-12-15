/* <wy-layered-type> — thẻ Layered Type cho chữ "WeYoung" · "Winners" 2 bên cúp ở hero (initHeroWords, hero-trophy.js)
   và logo Wy26 trên-trái (index.html, [mobile-perf]: trước đây logo là <layered-type> của embed.js CDN — 2 engine 2 vòng vẽ riêng).
   Bản sao embed.js CDN (event.mediacdn.vn/web_js/wy_2026/embed.js) — giữ nguyên cách chạy của chữ cũ: vẽ tối đa 30fps, dừng khi
   tab ẩn, Safari / iOS (html.lite) chữ đứng yên sau khi hiện. Chỉ khác 2 điểm:
     1. dùng core.js mới của gói "weyoung-winners-layered-type" (./core.js, giữ nguyên file của gói): thêm viền tách nền
        (olB viền đen ôm nét + olW viền trắng bên ngoài) và indexOffset (chữ cắt ra từ câu dài vẫn giữ độ lệch / nhịp thở).
     2. tên thẻ riêng <wy-layered-type> (đặt từ hồi logo còn dùng <layered-type> của embed.js CDN — 1 tên thẻ chỉ gắn được 1 class).
        Nay trang không còn nạp embed.js: mọi chữ Layered Type (logo + chữ hero) đều là thẻ này.
   Thuộc tính giống <layered-type>: preset (URL hoặc <script type="application/json"> bên trong), text, replay, loop, background.
   Đổi engine khi có gói mới: chép đè core.js; preset chép vào assets/data/type-weyoung.json · type-winners.json. */
import * as core from './core.js';

const presetCache = new Map();
// pictures inside a saved piece (drawn layer images / blob fills) travel in the JSON as data URLs: p._imgs = {id: url}
const IMGS = new Map();
core.setImageResolver(id => IMGS.get(id) || null);
function fetchPreset(url){
  if (!presetCache.has(url)) presetCache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status + ' ' + url); return r.json(); }));
  return presetCache.get(url);
}

const instances = new Set();
const LITE = document.documentElement.classList.contains('lite'); // Safari/iOS: chữ sống đứng yên sau khi gõ xong (goo qua WebGL khá nặng)
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
/* [mobile-perf] nhịp vẽ (1 vòng rAF chung cho mọi thẻ: logo Wy26 + chữ hero):
   • tối đa 30fps khi trang đứng yên; ĐANG CUỘN (có sự kiện scroll trong 180ms gần nhất) → 15fps: chữ vẫn chảy / thở,
     luồng chính rảnh hơn cho các hiệu ứng theo cuộn (cúp, dải xoắn, story, cover…). Đang gõ chữ (mở màn) vẫn giữ 30fps.
   • mỗi thẻ có bộ đếm riêng, lệch pha nhau → các thẻ vẽ ở các khung KHÁC nhau (không dồn cả 3 thẻ vào 1 khung rồi khung sau bỏ trống).
   • dừng khi tab ẩn / thẻ ra khỏi màn (IntersectionObserver). */
let last = performance.now(), scrollUntil = 0, phase = 0;
const FRAME = 1 / 30, FRAME_SCROLL = 1 / 15;
addEventListener('scroll', () => { scrollUntil = performance.now() + 180; }, { passive: true });
function tick(now){
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (document.hidden) return;
  const scrolling = now < scrollUntil;
  for (const el of instances){
    if (!el._visible) continue;
    el._acc += dt;
    const typing = el._t < (el._tDone ?? 0);
    if (el._acc < (scrolling && !typing ? FRAME_SCROLL : FRAME) - 0.004) continue;
    const step = Math.min(el._acc, 0.1); el._acc = 0;
    el._frame(step);
  }
}
requestAnimationFrame(tick);

class LayeredType extends HTMLElement {
  static get observedAttributes(){ return ['text', 'preset', 'background', 'replay']; }
  constructor(){
    super();
    const sh = this.attachShadow({mode:'open'});
    sh.innerHTML = '<style>:host{display:block;position:relative;min-height:1em}canvas{position:absolute;inset:0;width:100%;height:100%;display:block}</style><canvas></canvas>';
    this._cv = sh.querySelector('canvas');
    this._ctx = this._cv.getContext('2d');
    this._t = 0; this._cam = {S:0, ox:0, oy:0, init:false};
    this._letters = []; this._s = null; this._visible = false; this._played = false;
    this._w = 0; this._h = 0; this._dpr = 1; this._lastReplay = 0;
  }
  connectedCallback(){
    if (!this.hasAttribute('role')) this.setAttribute('role', 'img');
    this._ro = new ResizeObserver(() => this._resize()); this._ro.observe(this);
    this._io = new IntersectionObserver(es => {
      for (const e of es){
        const was = this._visible; this._visible = e.isIntersecting;
        if (this._visible && !was && this._mode() === 'view' && !this._played && this._s){ this._played = true; this.replay(); }
      }
    });
    this._io.observe(this);
    this._acc = (phase++ % 4) * FRAME / 2;   // lệch pha: thẻ thứ 1, 2, 3… vẽ ở các khung khác nhau
    instances.add(this);
    this._load();
  }
  disconnectedCallback(){ instances.delete(this); this._ro?.disconnect(); this._io?.disconnect(); }
  get _lite(){ return LITE && !this.hasAttribute('live'); }
  attributeChangedCallback(){ if (this.isConnected) this._load(); }
  _mode(){ return reduceMotion.matches ? 'none' : (this.getAttribute('replay') || 'load'); }

  _childText(){
    let t = '';
    const walk = n => {
      for (const c of n.childNodes){
        if (c.nodeType === 3) t += c.textContent;
        else if (c.nodeName === 'BR') t += '\n';
        else if (c.nodeType === 1 && c.nodeName !== 'SCRIPT' && c.nodeName !== 'STYLE') walk(c);
      }
    };
    walk(this);
    const lines = t.split('\n').map(l => l.replace(/\s+/g, ' ').trim());
    while (lines.length && !lines[0]) lines.shift();
    while (lines.length && !lines[lines.length-1]) lines.pop();
    return lines.join('\n');
  }

  async _load(){
    const token = this._loadToken = {};
    let p = {};
    try {
      const inline = this.querySelector('script[type="application/json"]');
      if (inline) p = JSON.parse(inline.textContent);
      else if (this.getAttribute('preset')) p = await fetchPreset(new URL(this.getAttribute('preset'), document.baseURI).href);
    } catch(e){ console.warn('[wy-layered-type] preset không tải được:', e); }
    if (token !== this._loadToken) return;
    for (const [id, url] of Object.entries(p._imgs || {})) if (!IMGS.has(id) && typeof url === 'string'){ const im = new Image(); im.src = url; IMGS.set(id, im); }
    const s = {...core.DEFAULTS, ...p};
    s.layers = (s.layers || core.DEFAULTS.layers).map(l => ({...l}));
    s.fit = true;
    if (reduceMotion.matches) s.breathAmp = 0;
    const bg = this.getAttribute('background') || 'transparent';
    if (bg === 'transparent') this._opaque = false;
    else if (bg === 'preset') this._opaque = !s.transparent;
    else { this._opaque = true; s.bg = bg; }
    this._s = s;
    let text = this.getAttribute('text');
    text = text != null ? text.replace(/\s*\|\s*/g, '\n') : this._childText();
    if (!text) text = s.text || '';
    this._setText(text);
    this._resize();
  }

  _setText(text){
    const s = this._s;
    text = text.normalize('NFC');
    const same = text === (s.text || '').normalize('NFC');
    this._letters = [...text].map((ch, i) => ({
      ch, birth: -10, _seen: false,
      ovr: same ? (s.overrides?.[i] ?? -1) : -1,
      xf: same ? (s.xforms?.[i] || null) : null,
      col: same ? (s.lcols?.[i] || null) : null,
      g: ch === '\n' ? null : core.getGlyph(s.caseMode === 'upper' ? ch.toUpperCase() : ch, s.glyphSet, (s.xScale ?? 100)/100, s.slant || 0),
    }));
    core.assignCombos(this._letters, s);
    this.setAttribute('aria-label', text.replace(/\n/g, ' '));
    this._cam.init = false;
    if (this._lite){ this.replay(); return; }
    const mode = this._mode();
    if (mode === 'load'){ this._played = true; this.replay(); }
    else if (mode === 'view'){
      if (this._visible){ this._played = true; this.replay(); }
      else { this._played = false; for (const L of this._letters) L.birth = Infinity; }
    }
  }

  replay(){
    if (!this._s) return;
    if (this._lite){ // Safari/iOS: chữ tĩnh — vẽ đúng 1 khung ở trạng thái cuối, không gõ, không thở
      this._t = Math.max(this._t, 30); for (const L of this._letters) L.birth = 0;
      this._tDone = this._t; this._frozen = false; return;
    }
    const t0 = this._t + 0.15; let k = 0;
    for (const L of this._letters){ L.birth = t0 + k / this._s.cps; L._seen = false; k++; }
    this._lastReplay = this._t;
    this._frozen = false;
    this._tDone = t0 + this._letters.length / this._s.cps + this._s.introDur + 4 * (this._s.layerDelay || 0) + 1.2;
  }

  _resize(){
    const r = this.getBoundingClientRect();
    if (r.height < 2 && this._s && !this.style.aspectRatio) this.style.aspectRatio = `${this._s.W} / ${this._s.H}`;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    this._w = w; this._h = h; this._dpr = dpr;
    this._cv.width = Math.round(w * dpr); this._cv.height = Math.round(h * dpr);
    if (this._s){
      // keep the editor's max-size proportional to the element (preset size is in preset-canvas pixels)
      this._rs = {...this._s, size: this._s.size * h / (this._s.H || 1080)};
      this._cam.init = false;
      const was = this._frozen; this._frozen = false;
      this._frame(0);
      if (was) this._frozen = true;
    }
  }

  _frame(dt){
    if (!this._rs || this._frozen) return;
    this._t += dt;
    const loop = +this.getAttribute('loop') || 0;
    if (loop > 0 && this._mode() !== 'none' && this._t - this._lastReplay > loop) this.replay();
    core.renderScene(this._ctx, this._rs, this._letters, this._t, this._cam, dt, this._w, this._h, this._opaque, new DOMMatrix().scale(this._dpr));
    if (this._lite && this._t >= (this._tDone ?? Infinity)) this._frozen = true;
  }
}

export const TAG = 'wy-layered-type';
if (!customElements.get(TAG)) customElements.define(TAG, LayeredType);
export { LayeredType };
