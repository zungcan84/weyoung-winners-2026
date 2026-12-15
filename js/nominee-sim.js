/* =====================================================================================================================
   hero-trophy/nominee-sim.js — engine "vật lý" cho ảnh thể lỏng trong popup đề cử (DETAIL_PRESET.engine = 1)

   Ảnh không còn là 1 hình vẽ theo công thức mà là 1 khối THẠCH MỀM:
     – khối ảnh = vài chục hạt tròn xếp kín trong hình blob Figma, hạt cạnh nhau nối bằng lò xo; mỗi hạt có 1 "chỗ ở"
       (vị trí nghỉ trong khối) và bị kéo nhẹ về đó → để yên thì tự về đúng hình ảnh gốc;
     – vẽ: mọi hạt cộng chung 1 trường metaball, cắt ngưỡng ra viền → hạt gần nhau tự nối cổ gooey, rời xa thì thành giọt;
       ảnh bám theo từng hạt (mỗi hạt mang 1 mảnh ảnh của chỗ ở của nó) → khối bị đẩy thì ảnh bên trong méo theo;
     – cụm chữ là 1 THANH CHẮN chạy theo cuộn: hạt chạm vào bị đẩy dạt sang 2 bên (trượt qua 2 góc trên / dưới), lò xo nào
       vắt ngang thanh chắn thì đứt → khối tự tách thành nhiều mảnh tuỳ chỗ chữ đi qua; lò xo căng quá (cuộn mạnh, hạt văng)
       cũng đứt → vỡ thành giọt. Chữ đi qua / hạt lại gần nhau → lò xo liền lại dần (simHeal) → các mảnh chảy về dính lại.
     – tiêu đề cụm trên cũng là 1 vật chắn đứng yên (chất lỏng không che tiêu đề).
   Vẽ 2 lượt (WebGL2): hạt rải lên 1 texture field (cộng dồn, nửa độ phân giải) → lượt ghép cắt ngưỡng + lấy màu ảnh.
   Không có WebGL2 / không vẽ được vào texture số thực → trả null (popup dùng engine cũ).
   ===================================================================================================================== */
const MAXN = 112;                              // số hạt tối đa (đủ cho simGap ≥ ~30 ở cỡ ảnh Figma)

const VS_SPLAT = `#version 300 es
in vec2 aC;                 // góc quad (-1..1)
in vec4 aP;                 // hạt: tâm x, y (px CSS) · bán kính nhân (px) · trọng số
in vec3 aQ;                 // toạ độ ảnh tại tâm hạt (px, gốc = tâm blob lúc nghỉ) · bán kính hạt đo trong ảnh — CPU tính (dời cứng theo mảng / bám hạt)
uniform vec2 uBox;          // cỡ hộp (px CSS)
out vec2 vC; out vec2 vQ; out float vR; out float vW;
void main() {
  vC = aC; vQ = aQ.xy; vR = aQ.z; vW = aP.w;
  vec2 p = aP.xy + aC * aP.z;
  gl_Position = vec4(p.x / uBox.x * 2.0 - 1.0, 1.0 - p.y / uBox.y * 2.0, 0.0, 1.0);
}`;
// nhân (1 - r²)³: mượt, gọn (0 ngoài bán kính) · kênh: tổng trường · (toạ độ ảnh × w) · w  (w = k², ảnh nghiêng về hạt gần nhất → ít nhoè)
const FS_SPLAT = `#version 300 es
precision highp float;
in vec2 vC; in vec2 vQ; in float vR; in float vW;
out vec4 o;
void main() {
  float d2 = dot(vC, vC);
  if (d2 >= 1.0) discard;
  float t = 1.0 - d2, k = t * t * t * vW, kw = k * k; kw *= kw;
  o = vec4(k, kw * (vQ + vC * vR), kw);
}`;
const VS_FULL = `#version 300 es
in vec2 aV;
void main() { gl_Position = vec4(aV, 0.0, 1.0); }`;
const FS_COMP = `#version 300 es
precision highp float;
uniform sampler2D uF, uImg;
uniform vec2 uBox, uImSz, uImO;
uniform float uH, uDpr, uThr, uEdge, uObR;
uniform vec4 uOb[2];        // vật chắn (cắt sạch phần chất lỏng lấn vào): tâm x, y · nửa rộng, nửa cao (z ≤ 0: không có)
out vec4 o;
float sdRB(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uDpr;
  vec4 F = texture(uF, vec2(p.x / uBox.x, 1.0 - p.y / uBox.y));
  float f = F.r;
  float al = clamp((f - uThr) / (max(fwidth(f), 1e-5) * uEdge) + 0.5, 0.0, 1.0);
  for (int j = 0; j < 2; j++) {
    vec4 B = uOb[j];
    if (B.z > 0.0) al *= clamp(sdRB(p, B.xy, B.zw, min(uObR, min(B.z, B.w))) * uDpr + 0.5, 0.0, 1.0);
  }
  if (al <= 0.0) { o = vec4(0.0); return; }
  vec2 r = F.gb / max(F.a, 1e-6);
  vec3 c = texture(uImg, (r - uImO) / uImSz).rgb;
  o = vec4(c * al, al);
}`;

export function createSimLiquid(d, P, env) {
  const n = d._nd, cv = n.cv;
  const ctxOpt = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
  const gl = cv.getContext('webgl2', ctxOpt);
  if (!gl || typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn('[nd-sim] shader', gl.getShaderInfoLog(s)), null); };
  const prog = (vsrc, fsrc) => {
    const vs = sh(gl.VERTEX_SHADER, vsrc), fs = sh(gl.FRAGMENT_SHADER, fsrc);
    if (!vs || !fs) return null;
    const pg = gl.createProgram(); gl.attachShader(pg, vs); gl.attachShader(pg, fs); gl.linkProgram(pg);
    return gl.getProgramParameter(pg, gl.LINK_STATUS) ? pg : (console.warn('[nd-sim] link', gl.getProgramInfoLog(pg)), null);
  };
  const pS = prog(VS_SPLAT, FS_SPLAT), pC = prog(VS_FULL, FS_COMP);
  if (!pS || !pC) return null;
  const uni = (pg, names) => Object.fromEntries(names.map((k) => [k, gl.getUniformLocation(pg, k)]));
  const US = uni(pS, ['uBox']);
  const UC = uni(pC, ['uF', 'uImg', 'uBox', 'uImSz', 'uImO', 'uH', 'uDpr', 'uThr', 'uEdge', 'uObR', 'uOb']);

  // lượt rải hạt: quad dùng chung + dữ liệu từng hạt (instanced)
  const inst = new Float32Array(MAXN * 7);
  const vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
  const bQuad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bQuad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aC = gl.getAttribLocation(pS, 'aC'); gl.enableVertexAttribArray(aC); gl.vertexAttribPointer(aC, 2, gl.FLOAT, false, 0, 0);
  const bInst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bInst);
  gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  const aPl = gl.getAttribLocation(pS, 'aP'), aQl = gl.getAttribLocation(pS, 'aQ');
  gl.enableVertexAttribArray(aPl); gl.vertexAttribPointer(aPl, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(aPl, 1);
  gl.enableVertexAttribArray(aQl); gl.vertexAttribPointer(aQl, 3, gl.FLOAT, false, 28, 16); gl.vertexAttribDivisor(aQl, 1);
  // lượt ghép: 1 tam giác phủ màn
  const vaoC = gl.createVertexArray(); gl.bindVertexArray(vaoC);
  const bTri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bTri);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aV = gl.getAttribLocation(pC, 'aV'); gl.enableVertexAttribArray(aV); gl.vertexAttribPointer(aV, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // texture field (số thực nửa độ chính xác, lọc tuyến tính) + framebuffer
  const fTex = gl.createTexture(), fbo = gl.createFramebuffer();
  let fw = 0, fh = 0, fOk = false;
  function sizeField(w, h) {
    if (w === fw && h === fh) return fOk;
    fw = w; fh = h;
    gl.bindTexture(gl.TEXTURE_2D, fTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fTex, 0);
    fOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!fOk) console.warn('[nd-sim] không vẽ được vào texture số thực');
    return fOk;
  }

  // ảnh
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
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        imgW = im.naturalWidth || 4; imgH = im.naturalHeight || 5; texOk = true; g.W = 0;
      } catch (err) { console.warn('[nd-sim] ảnh không dùng được cho WebGL (CORS?) → giữ ảnh tĩnh', err); texOk = false; }
    };
    im.onerror = () => { if (id === loadId) texOk = false; };
    im.src = url;
  }

  // hình blob Figma: bán kính theo góc (256 mẫu, px Figma quanh tâm blob); chưa có thì elip
  let prof = null;
  const maskUrl = getComputedStyle(n.img).maskImage || getComputedStyle(n.img).webkitMaskImage || '';
  const mm = /url\(["']?([^"')]+)["']?\)/.exec(maskUrl);
  env.sampleProfile?.(mm ? mm[1] : 'assets/nominee/blob-mask.svg').then((pk) => {
    if (!pk) return;
    prof = new Float32Array(256);
    for (let i = 0; i < 256; i++) prof[i] = (pk[i * 4] / 255) * 200;
    if (g.W) seed(false);                                                           // hình thật về sau lần xếp đầu → xếp lại tại chỗ
  });
  const profR = (a) => {
    if (!prof) { const c = Math.cos(a), s = Math.sin(a); return 1 / Math.hypot(c / (env.MW / 2), s / (env.MH / 2)); }
    const u = (((a / (2 * Math.PI)) % 1) + 1) % 1 * 256, i = Math.floor(u), f = u - i;
    return prof[i % 256] * (1 - f) + prof[(i + 1) % 256] * f;
  };

  // ---- hình học (px CSS, gốc = góc trên-trái hộp) ----
  const g = {};
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function measure() {
    const s = n.sc.scrollTop, B = n.box.getBoundingClientRect(), bw = n.box.offsetWidth;
    if (B.width < 2 || bw < 2) return false;
    const k = B.width / bw;
    const rel = (el) => { const r = el.getBoundingClientRect(); return { l: (r.left - B.left) / k, t: (r.top - B.top) / k, w: r.width / k, b: (r.bottom - B.top) / k }; };
    const M = rel(n.media), T = rel(n.txt), Hd = rel(n.top), Bd = rel(n.body);
    if (M.w < 2) return false;
    g.W = bw; g.Hh = n.box.offsetHeight;
    g.S = M.w; g.k0 = g.S / env.SQ;
    g.c0x = M.l + (env.MX + env.MW / 2) * g.k0; g.c0y = M.t + s + (env.MY + env.MH / 2) * g.k0;
    g.T0 = T.t + s; g.E0 = T.b + s; g.H = Hd.b;
    g.bl = Bd.l; g.bw = Bd.w;                                                       // cột chữ (thanh chắn): trái · bề ngang
    const cat = n.top.querySelector('.nd-cat');
    g.cat = cat ? rel(cat) : null;
    g.cyEnd = lerp(g.c0y, Math.max(g.c0y, g.Hh / 2), clamp(P.simEndY, 0, 1));
    const pb = parseFloat(getComputedStyle(n.sc).paddingBottom) || 0;
    n.tail.style.height = Math.max(0, Math.round(g.Hh - g.H + 12 - pb)) + 'px';    // chữ cuộn hết được lên dưới cụm trên
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(g.W * dpr), h = Math.round(g.Hh * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    // ảnh phủ khung vuông, canh trên (= object-fit: cover; object-position: 50% 0) — toạ độ nghỉ tính từ tâm blob
    const ar = imgH / imgW;
    g.imW = g.S * Math.max(1, 1 / ar); g.imH = g.S * Math.max(1, ar);
    g.imOx = -(env.MX + env.MW / 2) * g.k0 - (g.imW - g.S) / 2; g.imOy = -(env.MY + env.MH / 2) * g.k0;
    if (!pts.length || g.sig !== `${P.simGap}|${g.k0.toFixed(4)}`) seed(!pts.length);
    return true;
  }

  // ---- hạt + lò xo ----
  let pts = [], links = [];
  function seed(intro) {
    const h = Math.max(12, P.simGap) * g.k0, hf = h / g.k0;                       // khoảng cách hạt (px màn · px Figma)
    g.sig = `${P.simGap}|${g.k0.toFixed(4)}`; g.h = h;
    const out = [], dy = hf * 0.866;
    for (let j = -Math.ceil(env.MH / dy); j * dy <= env.MH; j++) {
      for (let i = -Math.ceil(env.MW / hf) - 1; i * hf <= env.MW; i++) {
        const fx = (i + (j & 1 ? 0.5 : 0)) * hf, fy = j * dy;
        if (Math.hypot(fx, fy) <= profR(Math.atan2(fy, fx)) - 0.72 * hf) out.push([fx * g.k0, fy * g.k0]);
      }
    }
    if (out.length > MAXN) { out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); out.length = MAXN; }
    const old = pts, R = Math.random;
    const hx = g.hx ?? g.c0x, hy = g.hy ?? g.c0y, k = clamp(P.simIntro, 0.2, 1);
    pts = out.map(([ox, oy], i) => {
      const o = !intro && old.length ? old[Math.min(old.length - 1, Math.round((i / out.length) * old.length))] : null;
      return {
        ox, oy, ph: R() * 6.283,
        x: o ? hx + ox : hx + ox * k + (R() - 0.5) * h * 0.3, y: o ? hy + oy : hy + oy * k + (R() - 0.5) * h * 0.3,
        vx: 0, vy: 0, fx: 0, fy: 0, hit: 0, pc: 0, ix: null, iy: null,
      };
    });
    g.oyMin = Math.min(...pts.map((q) => q.oy)); g.oyMax = Math.max(...pts.map((q) => q.oy));
    links = [];
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
      const L = Math.hypot(pts[a].ox - pts[b].ox, pts[a].oy - pts[b].oy);
      if (L < 1.5 * h) links.push({ a, b, L, s: 1 });
    }
  }

  // vật chắn: cột chữ đang hiện (chạy theo cuộn) + tiêu đề cụm trên (đứng yên). x0, y0, x1, y1 (px hộp)
  const ob = { txt: null, cat: null, vy: 0, lastTop: null };
  function obstacles(s, dt) {
    const pad = Math.max(0, P.simPad);
    // lúc nghỉ (chưa cuộn) chữ không được chạm khối ảnh: màn nào chữ nằm sát ảnh hơn vùng tiếp xúc thì vật chắn lùi xuống 1 đoạn "off",
    // cuộn tới đâu đoạn lùi thu lại tới đó (chữ đuổi kịp vị trí thật sau 2 × off px cuộn) → mở popup luôn đúng hình mặc định
    const clr = 1.4 * g.h, rb = g.c0y + (g.oyMax || 0) + clr, off = Math.max(0, rb - (g.T0 - pad));
    const lag = off > 0 ? off * Math.max(0, 1 - s / (2 * off)) : 0;
    const top = Math.max(g.T0 - s + lag, g.H - 6), bot = g.E0 - s + lag;
    ob.txt = bot - top > 12 ? { x0: g.bl - pad, x1: g.bl + g.bw + pad, y0: top - pad, y1: bot + pad } : null;
    // vận tốc thanh chắn (px/s, âm = đi lên): theo mép trên của chữ, làm mượt nhẹ; nhảy cóc (mở popup, đặt lại cuộn) thì bỏ qua
    const t0 = g.T0 - s;
    if (ob.lastTop != null && dt > 0 && Math.abs(t0 - ob.lastTop) < 0.35 * g.Hh) ob.vy += ((t0 - ob.lastTop) / dt - ob.vy) * Math.min(1, dt * 12);
    else ob.vy = 0;
    ob.lastTop = t0;
    // tiêu đề cụm trên: cũng không chạm khối ảnh lúc nghỉ (đáy vật chắn không thấp hơn đỉnh khối − vùng tiếp xúc)
    const c = g.cat, rt = g.c0y + (g.oyMin || 0) - clr;
    ob.cat = c && P.simCat > 0 ? { x0: c.l - 14, x1: c.l + c.w + 14, y0: c.t - 10, y1: Math.min(c.b + 10, rt) } : null;
    if (ob.cat && ob.cat.y1 - ob.cat.y0 < 4) ob.cat = null;
  }
  // đoạn AB cắt hình chữ nhật (nới e px)?
  function crosses(A, B, r, e) {
    if (!r) return false;
    const x0 = r.x0 - e, x1 = r.x1 + e, y0 = r.y0 - e, y1 = r.y1 + e;
    let t0 = 0, t1 = 1;
    const dx = B.x - A.x, dy = B.y - A.y;
    for (const [p, q] of [[-dx, A.x - x0], [dx, x1 - A.x], [-dy, A.y - y0], [dy, y1 - A.y]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return true;
  }

  // ---- 1 bước mô phỏng ----
  // chỗ ở của hạt: tâm khối + vị trí nghỉ (× nở). Chỗ ở rơi vào cột chữ → dời sang bên của chính chỗ ở đó (nửa trái ảnh → trái),
  //  ép lại theo simSqueeze → 2 nửa thành 2 dải ôm 2 bên cột chữ, chữ đi qua thì chỗ ở về lại trong khối → tự dính lại
  function target(p, hx, hy) {
    const gr = g.gr || 1;
    let tx = hx + p.ox * gr, ty = hy + p.oy * gr;
    const r = ob.txt, m = 0.8 * g.h * gr;
    if (r && ty > r.y0 - m && ty < r.y1 + m && tx > r.x0 - m && tx < r.x1 + m) {
      const cx = (r.x0 + r.x1) / 2, sq = clamp(P.simSqueeze, 0, 1);
      tx = tx < cx ? r.x0 - m - (tx - (r.x0 - m)) * sq : r.x1 + m + (r.x1 + m - tx) * sq;
      // hạt còn nằm trên / dưới cột chữ: đi vòng — trượt dọc mép trên (dưới) ra tới góc rồi mới xuống (lên) theo 2 bên
      if (p.x > r.x0 - m && p.x < r.x1 + m) ty = p.y < (r.y0 + r.y1) / 2 ? Math.min(ty, r.y0 - m) : Math.max(ty, r.y1 + m);
    }
    p.tx = tx; p.ty = ty;
  }
  function step(dt, hx, hy) {
    const h = g.h * (g.gr || 1), ks = Math.max(0, P.simSpring), ka = Math.max(0, P.simAnchor) * (1 + 2 * sstep(0.3, 1.5, g.calm || 0)), cd = Math.max(0, P.simDrag);
    const kd = 0.35 * Math.sqrt(ks), kr = Math.max(0, P.simRepel) * ks, rmin = 0.82 * h;
    for (const p of pts) {
      p.fx = ka * (p.tx - p.x) - cd * p.vx;
      p.fy = ka * (p.ty - p.y) - cd * p.vy;
    }
    const gL = g.gr || 1;
    for (const l of links) {
      if (l.s <= 0) continue;
      const A = pts[l.a], B = pts[l.b];
      const dx = B.x - A.x, dy = B.y - A.y, D = Math.hypot(dx, dy) || 1e-4, nx = dx / D, ny = dy / D;
      const L = l.L * gL, e = clamp(D - L, -L, 2 * L);
      const f = l.s * (ks * e + kd * ((B.vx - A.vx) * nx + (B.vy - A.vy) * ny));
      A.fx += f * nx; A.fy += f * ny; B.fx -= f * nx; B.fy -= f * ny;
    }
    // đẩy nhau khi chồng lên (giữ thể tích, không xẹp thành 1 điểm khi bị dồn vào mép chữ).
    //  Không còn chữ chắn: hạt đã về gần chỗ ở thì thôi đẩy → hạt lạc đường đi xuyên qua được, mỗi mảnh ảnh về đúng chỗ (ảnh liền lại)
    const free = !ob.txt;
    if (free) for (const p of pts) p.far = clamp(Math.hypot(p.tx - p.x, p.ty - p.y) / (1.5 * h), 0, 1);
    for (let a = 0; a < pts.length; a++) {
      const A = pts[a];
      for (let b = a + 1; b < pts.length; b++) {
        const B = pts[b], dx = B.x - A.x, dy = B.y - A.y;
        if (Math.abs(dx) >= rmin || Math.abs(dy) >= rmin) continue;
        const D = Math.hypot(dx, dy);
        if (D >= rmin || D < 1e-4) continue;
        const f = kr * (rmin - D) / D * (free ? Math.min(A.far, B.far) : 1);
        A.fx -= f * dx; A.fy -= f * dy; B.fx += f * dx; B.fy += f * dy;
      }
    }
    // tường mềm quanh hộp (được tràn ra ngoài 1 đoạn, không bay mất)
    const mX = 0.3 * g.S, mY = 0.08 * g.S, kw = 4 * ks;
    for (const p of pts) {
      if (p.x < -mX) p.fx += kw * (-mX - p.x); else if (p.x > g.W + mX) p.fx += kw * (g.W + mX - p.x);
      if (p.y < -mY) p.fy += kw * (-mY - p.y); else if (p.y > g.Hh + mY) p.fy += kw * (g.Hh + mY - p.y);
      p.vx += p.fx * dt; p.vy += p.fy * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    // vật chắn: hạt đang lấn vào thì ra theo lối gần nhất (ngang được ưu tiên: simBias), mặt trên / dưới thì trượt sang 2 bên
    const m = 0.8 * h, lat = Math.max(0, P.simLat) * h, kick = clamp(P.simKick, 0, 1.5);
    const sp = (1 + Math.min(2.4, Math.abs(ob.vy) / Math.max(1, 6 * g.S))) * Math.min(1, Math.abs(ob.vy) / 60);   // cuộn nhanh → đẩy ngang mạnh hơn (tối đa ×3.4); chữ đứng yên → không gạt
    for (const r of [ob.txt, ob.cat]) {
      if (!r) continue;
      const cx = (r.x0 + r.x1) / 2, vyO = r === ob.txt ? ob.vy : 0, vb = Math.max(0.2, P.simBias);
      for (const p of pts) {
        const sg = p.x < cx ? -1 : 1;
        const inX = p.x > r.x0 - m && p.x < r.x1 + m;
        // dải tiếp xúc trên / dưới (kể cả chưa lấn): trượt ra 2 bên như chất lỏng bị rẽ
        if (inX && p.y > r.y0 - m - 0.5 * h && p.y < r.y1 + m + 0.5 * h) { p.vx += sg * lat * sp * dt; if (r === ob.txt && Math.abs(ob.vy) > 20) p.hit = 1; }
        if (!inX || p.y <= r.y0 - m || p.y >= r.y1 + m) continue;
        const ex = sg < 0 ? p.x - (r.x0 - m) : r.x1 + m - p.x, et = p.y - (r.y0 - m), eb = r.y1 + m - p.y;
        if (ex <= et * vb && ex <= eb * vb) { p.x = sg < 0 ? r.x0 - m : r.x1 + m; if (p.vx * sg < 0) p.vx = 0; }
        else if (et <= eb) { p.y = r.y0 - m; p.vy = Math.min(p.vy, vyO * kick); }
        else { p.y = r.y1 + m; p.vy = Math.max(p.vy, vyO * kick); }
      }
    }
  }
  // lò xo: đứt khi vắt ngang vật chắn / căng quá simBreak; liền lại dần (simHeal giây) khi 2 hạt lại gần và không vướng vật chắn
  function relink(dt) {
    const br = Math.max(1.2, P.simBreak), heal = dt / Math.max(0.05, P.simHeal), e = 0.25 * g.h, gL = g.gr || 1;
    for (const l of links) {
      const A = pts[l.a], B = pts[l.b], D = Math.hypot(B.x - A.x, B.y - A.y);
      const blocked = crosses(A, B, ob.txt, e) || crosses(A, B, ob.cat, e);
      if ((blocked || D > br * l.L * gL) && !g.intro) { l.s = 0; continue; }
      if (l.s < 1 && D < 2 * l.L * gL) l.s = Math.min(1, l.s + heal);
    }
  }
  // số khối (nhóm hạt nối nhau bằng lò xo còn chắc) — số đo gỡ lỗi
  function pieces() {
    const par = pts.map((_, i) => i), f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
    // mảng = khối nhìn thấy: 2 hạt đủ gần để trường chất lỏng liền nhau thì chung mảng (kể cả khi lò xo đã đứt)
    const dj = Math.pow(Math.max(1.2, P.simR) * g.h * (g.gr || 1) * Math.max(0.5, P.simJoin), 2);
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
      const A = pts[a], B = pts[b], dx = A.x - B.x, dy = A.y - B.y;
      if (dx * dx + dy * dy < dj) { const ra = f(a), rb = f(b); if (ra !== rb) par[ra] = rb; }
    }
    const sz = new Map();
    pts.forEach((_, i) => { const r = f(i); sz.set(r, (sz.get(r) || 0) + 1); });
    let big = 0, drop = 0;
    for (const v of sz.values()) if (v >= 4) big++; else drop++;
    // ảnh dời CỨNG theo từng mảng: mỗi mảng mang ảnh tịnh tiến bằng độ dời trung bình (hạt − chỗ nghỉ trong ảnh) của nó
    // → trong 1 mảng ảnh không méo (khuôn mặt giữ nguyên), chất lỏng chỉ là mặt nạ vết loang; mảng tách ra mang phần ảnh của nó đi
    // mảng rộng hơn ảnh / dạt ra xa: ảnh bị giữ trong khung ảnh (không lộ mép ảnh kéo sọc), to hơn ảnh thì phóng đều (như object-fit: cover)
    const ix0 = g.imOx, iy0 = g.imOy, ix1 = g.imOx + g.imW, iy1 = g.imOy + g.imH;
    // biên quanh tâm hạt = phần chất lỏng tràn ra ngoài tâm hạt, nhưng không quá mức vừa khít khung ảnh lúc nghỉ (nghỉ = đúng cỡ ảnh, không phóng)
    let ox0 = 1e9, ox1 = -1e9, oy0 = 1e9, oy1 = -1e9;
    for (const q of pts) { ox0 = Math.min(ox0, q.ox); ox1 = Math.max(ox1, q.ox); oy0 = Math.min(oy0, q.oy); oy1 = Math.max(oy1, q.oy); }
    const e0 = 0.75 * Math.max(1.2, P.simR) * g.h * (g.gr || 1);
    const ex = Math.max(0, Math.min(e0, ix1 - ox1, ox0 - ix0) - 1), ey = Math.max(0, Math.min(e0, iy1 - oy1, oy0 - iy0) - 1);
    const rt = ob.txt, cxc = rt ? (rt.x0 + rt.x1) / 2 : 0, half = P.simHalf > 0 && rt;
    // tách đôi: trong 1 mảng, phần nằm bên trái cột chữ và phần bên phải là 2 nhóm ảnh riêng (mảng chữ U ôm qua đầu chữ: cánh trái
    // hiện nửa trái ảnh, cánh phải hiện nửa phải; chỗ nối giữa là đường giao 2 nửa)
    // chỉ tách đôi mảng mà chữ đã thực sự lấn vào (có hạt nằm thấp hơn mép trên cột chữ, trong bề ngang cột) — lúc nghỉ / chữ còn ở dưới
    // ảnh thì cả khối dùng 1 ảnh nguyên, không có đường nối giữa mặt
    const eng = new Set();
    if (half) pts.forEach((q, i) => { if (q.y > rt.y0 - 0.5 * g.h && q.x > rt.x0 && q.x < rt.x1) eng.add(f(i)); });
    g.engN = eng.size;
    const sum = new Map();
    pts.forEach((q, i) => {
      const r0 = f(i), r = eng.has(r0) ? r0 * 2 + (q.x < cxc ? 0 : 1) : r0 * 2; let m = sum.get(r);
      if (!m) sum.set(r, (m = [0, 0, 0, 1e9, 1e9, -1e9, -1e9, 0, 0, 0, 1e9, 1e9, -1e9, -1e9, 0, 0]));
      m[0] += q.x - q.ox; m[1] += q.y - q.oy; m[2]++;
      m[3] = Math.min(m[3], q.x - ex); m[4] = Math.min(m[4], q.y - ey); m[5] = Math.max(m[5], q.x + ex); m[6] = Math.max(m[6], q.y + ey); q.pc = r;
      m.eng = eng.has(r0); m[14] += q.ox; m[15] += q.oy; m[10] = Math.min(m[10], q.ox); m[11] = Math.min(m[11], q.oy); m[12] = Math.max(m[12], q.ox); m[13] = Math.max(m[13], q.oy);
    });
    // mỗi mảng chỉ hiện PHẦN ẢNH CỦA CHÍNH CÁC HẠT TRONG NÓ (khung = chỗ nghỉ của các hạt đó + biên): mảng trái chỉ có nửa trái ảnh,
    // mảng phải chỉ có nửa phải → nhìn vẫn là 1 ảnh bị tách ra, không mảng nào lặp lại cả khuôn mặt. Mảng to hơn phần ảnh của nó thì phóng đều.
    // TÁCH ĐÔI ẢNH (simHalf): chữ đang chen giữa mà mảng nằm hẳn 1 bên cột chữ → mảng bên trái chỉ hiện NỬA TRÁI ảnh, bên phải chỉ NỬA PHẢI
    // (cắt đúng đường giữa ảnh). Nhóm to hơn phần ảnh của nó thì phần đó phóng đều cho kín.
    const icx = (ix0 + ix1) / 2;
    const scMin = (bw, bh) => Math.max(1, bw / (g.imW * 1.06), bh / (g.imH * 1.06));
    for (const m of sum.values()) {
      const bw = m[5] - m[3], bh = m[6] - m[4];
      let side = 0;                                                                  // -1 trái · 1 phải · 0 cả ảnh
      if (half && m[2] >= 4 && m.eng) side = m[0] / m[2] + m[14] / m[2] < cxc ? -1 : 1;   // tâm nhóm bên nào cột chữ
      let wx0, wx1, wy0 = iy0, wy1 = iy1;
      if (side < 0) { wx0 = ix0; wx1 = icx; } else if (side > 0) { wx0 = icx; wx1 = ix1; }
      else { wx0 = Math.max(ix0, m[10] - ex); wx1 = Math.min(ix1, m[12] + ex); wy0 = Math.max(iy0, m[11] - ey); wy1 = Math.min(iy1, m[13] + ey); }
      // phóng đều vừa đủ để phần ảnh của nhóm phủ kín nhóm (không bao giờ lấn sang nửa kia → không lặp mặt)
      const sc = Math.max(scMin(bw, bh), bw / ((wx1 - wx0) * 1.06), bh / ((wy1 - wy0) * 1.06));
      const px = (m[0] + m[14]) / m[2], py = (m[1] + m[15]) / m[2];                 // tâm mảng · tâm phần ảnh của nó
      m[7] = clamp(px - sc * (m[14] / m[2]), m[5] - sc * wx1, m[3] - sc * wx0); m[8] = clamp(py - sc * (m[15] / m[2]), m[6] - sc * wy1, m[4] - sc * wy0); m[9] = sc;
    }
    for (const q of pts) { const m = sum.get(q.pc); q.gx = m[7]; q.gy = m[8]; q.gs = m[9]; }
    return [big, drop];
  }

  // ---- khung hình ----
  let raf = 0, last = 0, t0 = 0, started = 0, pending = true, lost = false, ro = null, hitT = 0, pc = [1, 0];
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - (last || now)) / 1000 || 0.016)); last = now;
    if (!g.W && !measure()) return;
    if (!texOk) { d.classList.remove('is-gl'); return; }
    const s = n.sc.scrollTop;
    if (pending) { pending = false; g.act = 0; for (const q of pts) q.ix = null; ob.lastTop = null; ob.vy = 0; g.hx = g.c0x; g.hy = g.c0y; seed(true); started = now; }
    const t1 = performance.now();
    n.fade?.();
    // chỗ ở của khối: đầu = chỗ ảnh ban đầu, chữ trôi dần qua thì dời dần tới giữa hộp (simEndY) — chữ đi xuyên qua khối
    const u = clamp(s / Math.max(1, g.E0 - g.H), 0, 1);
    g.hx = g.c0x; g.hy = lerp(g.c0y, g.cyEnd, sstep(0, 1, u));
    obstacles(s, dt);
    g.calm = ob.txt ? 0 : (g.calm || 0) + dt;                                     // chữ đi hẳn: lực về chỗ ở mạnh dần (×3) → ảnh liền lại đúng hình
    // khối nở to khi chữ đi xuyên qua (lấp 2 bên), đọc hết chữ thì thu về cỡ ảnh
    g.gr = lerp(1, Math.max(0.5, P.simGrow), sstep(0, 0.25, u) * (1 - sstep(0.8, 1, u)));
    for (const p of pts) target(p, g.hx, g.hy);
    const steps = Math.ceil(dt * 180), hdt = dt / steps;
    for (const p of pts) p.hit = 0;
    for (let i = 0; i < steps; i++) step(hdt, g.hx, g.hy);
    g.intro = now - started < 1000;                                                 // vừa mở: giữ nguyên 1 khối (không đứt mối nối)
    relink(dt);
    pc = pieces();
    // độ méo chỉ có khi chữ đang lấn vào chất lỏng; chữ đi qua / nghỉ thì tắt dần (~1 s) → lúc nghỉ ảnh phẳng đúng như gốc
    g.act = (g.act || 0) + ((g.engN > 0 ? 1 : 0) - (g.act || 0)) * (1 - Math.exp(-dt * 3));
    // mỗi hạt kéo độ dời ảnh của nó về đích của nhóm bằng lò xo hãm tới hạn (êm: tăng tốc nhẹ rồi hãm, không nảy, không giật).
    // 2 nhóm vừa nhập (2 nửa ảnh ghép lại): các hạt xuất phát từ 2 độ dời khác nhau rồi cùng trượt về 1 đích → 2 nửa ảnh trượt dần
    // vào khớp nhau trong khoảng simMerge giây. Ổn định thì mọi hạt cùng nhóm cùng 1 độ dời → ảnh không méo.
    const om = 5 / Math.max(0.1, P.simMerge), ex = Math.exp(-om * dt);
    const spr = (p, k, c) => {                                                       // nghiệm đúng của lò xo hãm tới hạn trong dt (ổn định với mọi dt)
      const e = p[k] - c, v = p[k + 'v'] || 0, j = v + om * e;
      p[k] = c + (e + j * dt) * ex; p[k + 'v'] = (v - om * j * dt) * ex;
    };
    for (const p of pts) {
      if (p.ix == null || !Number.isFinite(p.ix + p.iy + p.ts + (p.ixv || 0) + (p.iyv || 0) + (p.tsv || 0))) { p.ix = p.gx; p.iy = p.gy; p.ts = p.gs; p.ixv = p.iyv = p.tsv = 0; }
      spr(p, 'ix', p.gx); spr(p, 'iy', p.gy); spr(p, 'ts', p.gs);
    }
    // làm mịn độ dời giữa các hạt kề nhau cùng nhóm: chỗ 2 nửa ảnh gặp nhau thành 1 dải chuyển tiếp mềm (như ảnh bị kéo giãn
    // rồi co về) thay vì từng hạt lệch 1 kiểu → không lốm đốm. Chỉ trộn phần lệch so với đích, đích chung nên không đổi kết quả cuối.
    const ka = 1 - Math.exp(-dt * 14), gL2 = (g.gr || 1) * 1.8, KS = ['ix', 'iy', 'ts', 'ixv', 'iyv', 'tsv'];
    for (let it = 0; it < 3; it++) {
      const acc = new Float64Array(pts.length * 7);
      for (const l of links) {
        const A = pts[l.a], B = pts[l.b];
        if (A.pc !== B.pc || Math.hypot(B.x - A.x, B.y - A.y) > gL2 * l.L) continue;
        for (let k = 0; k < 6; k++) { acc[l.a * 7 + k] += B[KS[k]]; acc[l.b * 7 + k] += A[KS[k]]; }
        acc[l.a * 7 + 6]++; acc[l.b * 7 + 6]++;
      }
      pts.forEach((p, i) => {
        const c = acc[i * 7 + 6]; if (!c) return;
        for (let k = 0; k < 6; k++) p[KS[k]] += (acc[i * 7 + k] / c - p[KS[k]]) * ka;
      });
    }
    if (pts.some((p) => p.hit)) hitT = now;
    draw((now - t0) / 1000);
    d.classList.add('is-gl');
    const S = n.stats;
    if (S) {
      const ms = performance.now() - t1;
      S.fps = S.fps ? S.fps + (1 / dt - S.fps) * 0.1 : 1 / dt; S.ms = S.ms ? S.ms + (ms - S.ms) * 0.1 : ms; S.at = now;
      S.w = Math.round(g.W); S.h = Math.round(g.Hh); S.pr = cv.width / g.W;
      const healing = links.some((l) => l.s < 1);
      S.state = now - started < 900 ? 'intro' : now - hitT < 300 ? 'push' : healing ? 'heal' : 'rest';
      S.pieces = pc[0]; S.drops = pc[1]; S.n = pts.length; S.sv = Math.abs(ob.vy);
    }
  }
  function draw(t) {
    if (!sizeField(Math.max(1, Math.round(cv.width * clamp(P.simRes, 0.25, 1))), Math.max(1, Math.round(cv.height * clamp(P.simRes, 0.25, 1))))) return;
    const h = g.h * (g.gr || 1), R = Math.max(1.2, P.simR) * h, wob = Math.max(0, P.simWob), w = clamp(P.simWarp, 0, 1) * (g.act || 0);
    // toạ độ ảnh mỗi hạt = ảnh cứng theo mảng ((vị trí − dời) / phóng) + độ méo của chất lỏng:
    //   – méo co giãn: hạt lệch khỏi chỗ nghỉ so với cả mảng (trừ trung bình mảng → mảng không trôi ảnh), × simWarp
    //   – kéo theo chuyển động: ảnh trễ lại sau hạt đang chạy (vận tốc × simSmear) → cuộn mạnh thì ảnh chảy, dừng thì hết
    //   mỗi hạt lệch tối đa simWarpMax px → ảnh có méo nhưng không bị kéo nát / lấy nhầm nửa ảnh bên kia
    const sm = Math.max(0, P.simSmear) * (g.act || 0), wm = Math.max(0, P.simWarpMax), dm = new Map();
    for (const p of pts) {
      const sc = p.ts || 1, rx = (p.x - p.ix) / sc, ry = (p.y - p.iy) / sc;
      p.rx = rx; p.ry = ry; p.dx = w * (p.ox - rx) - (sm * p.vx) / sc; p.dy = w * (p.oy - ry) - (sm * p.vy) / sc;
      let m = dm.get(p.pc); if (!m) dm.set(p.pc, (m = [0, 0, 0])); m[0] += w * (p.ox - rx); m[1] += w * (p.oy - ry); m[2]++;
    }
    pts.forEach((p, i) => {                                                         // mỗi hạt "thở" nhẹ → mép chất lỏng gợn sống
      const o = i * 7, sc = p.ts || 1, m = dm.get(p.pc);
      let dx = p.dx - m[0] / m[2], dy = p.dy - m[1] / m[2];
      const dl = Math.hypot(dx, dy); if (dl > wm) { dx *= wm / dl; dy *= wm / dl; }
      inst[o] = p.x; inst[o + 1] = p.y; inst[o + 2] = R; inst[o + 3] = 1 + wob * Math.sin(t * 1.3 + p.ph);
      inst[o + 4] = p.rx + dx; inst[o + 5] = p.ry + dy; inst[o + 6] = R / sc;
    });
    // lượt 1: rải hạt vào field (cộng dồn)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fw, fh);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(pS);
    gl.uniform2f(US.uBox, g.W, g.Hh); 
    gl.bindVertexArray(vaoS);
    gl.bindBuffer(gl.ARRAY_BUFFER, bInst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, pts.length * 7);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.FUNC_ADD);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pts.length);
    gl.disable(gl.BLEND);
    // lượt 2: cắt ngưỡng + màu ảnh
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(pC);
    gl.bindVertexArray(vaoC);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fTex); gl.uniform1i(UC.uF, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, imgTex); gl.uniform1i(UC.uImg, 1);
    gl.uniform2f(UC.uBox, g.W, g.Hh); gl.uniform2f(UC.uImSz, g.imW, g.imH); gl.uniform2f(UC.uImO, g.imOx, g.imOy);
    gl.uniform1f(UC.uH, cv.height); gl.uniform1f(UC.uDpr, cv.width / g.W);
    gl.uniform1f(UC.uThr, clamp(P.simT, 0.05, 2)); gl.uniform1f(UC.uEdge, Math.max(0.5, P.edge || 1));
    const cut = Math.max(0, P.simPad) * 0.5, ob4 = [];
    for (const r of [ob.txt, ob.cat]) {
      if (!r) { ob4.push(0, 0, 0, 0); continue; }
      const e = r === ob.txt ? Math.max(0, P.simPad) - cut : 0;                       // cột chữ: cắt sạch ở giữa đệm (chừa simPad / 2 quanh chữ)
      ob4.push((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, Math.max(0.01, (r.x1 - r.x0) / 2 - e), Math.max(0.01, (r.y1 - r.y0) / 2 - e));
    }
    gl.uniform4fv(UC.uOb, new Float32Array(ob4)); gl.uniform1f(UC.uObR, 18);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; texOk = false; d.classList.remove('is-gl'); cancelAnimationFrame(raf); raf = 0; });

  return {
    kind: 'sim',
    start(url) {
      if (lost) return;
      loadImage(url);
      g.W = 0; pending = true;
      if (!ro) { ro = new ResizeObserver(() => { if (raf) g.W = 0; }); ro.observe(n.box); ro.observe(n.txt); }
      document.fonts?.ready.then(() => { if (raf) g.W = 0; });
      t0 = t0 || performance.now(); last = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; const S = n.stats; if (S) { delete S.pieces; delete S.drops; } },
    refresh() { g.W = 0; },
    replay() { g.W = 0; pending = true; },
    reseed() { if (g.W) seed(false); },
    info: () => ({
      mode: 'sim', tex: texOk, gl2: true, g: { ...g }, n: pts.length, links: links.length,
      broken: links.filter((l) => l.s < 1).length, pieces: pieces(), obstacle: ob.txt && { ...ob.txt }, vy: ob.vy,
      pts: pts.map((p) => [Math.round(p.x), Math.round(p.y)]),
    }),
  };
}
