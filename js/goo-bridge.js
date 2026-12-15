/*! hero-trophy/goo-bridge.js — VÒNG GOOEY NỐI SECTION 3 → SECTION 4 (storytelling)
 *
 *  Section 3 hoàn chỉnh (khối "WEYOUNG AWARDS" + mô tả), cuộn tiếp — mọi bước chạy THEO THANH CUỘN (cuộn ngược là lùi lại):
 *    1. viền gooey (mép xanh dương → xanh lá vào trong, lòng trong suốt) lướt vào từ ngoài màn, ôm sát mép khung hero
 *    2. path 'ring' (mặc định, Figma 7112:18716 khung 4 → 5): viền rời mép, co thẳng về 1 VÒNG TRÒN đúng cỡ vòng lớn bao tiêu đề
 *       Impact Awards, đứng sẵn ở ĐÚNG CHỖ vòng lớn đó sẽ tới lúc section 4 trồi lên (mốc `land`); mép gợn nhẹ
 *       path 'dot' (bản cũ): viền co thành 1 khối loang lớn mép gợn sóng, rồi thu nhỏ + trôi xuống đáy thành 1 vòng gooey nhỏ
 *    (bước 1–2 chạy trong quãng cuộn div#wy-gb, hero vẫn ghim)
 *    3. hero thôi ghim, section 4 (#de-cu, Impact Awards) cuộn lên: 'ring' — section trồi lên hợp nhất với vòng đang đứng chờ;
 *       'dot' — vòng nhỏ chìm xuống section 4 rồi phóng to thành ĐÚNG vòng lớn bao cụm tiêu đề của cover gooey section 4 (mốc `land`).
 *    4. cuộn tiếp: các vòng khác của cover TÁCH RA từ vòng lớn (phình ra ở mép → thắt cổ → đứt thành giọt riêng), lần lượt vòng gần trước,
 *       vòng xa sau, trôi tới đúng chỗ của chúng (mốc `splitEnd`) → bàn giao: cover section 4 hiện, vòng nối mờ đi trên nó.
 *       Cuộn ngược: các vòng gộp lại vào vòng lớn, vòng lớn co về vòng nhỏ…
 *  Vẽ bằng đúng shader "Gooey Glow" của cover section 4 (bản WebGL2, chép nguyên thuật toán từ wysections/wy-sections.js), cùng tham số
 *  và cùng độ mờ px. Cover không cho đọc vị trí các vòng từ ngoài → chạy song song 1 BẢN SAO vật lý của cover (cùng bố cục, cùng hạt giống
 *  ngẫu nhiên, cùng lực trôi / lò xo / va chạm / quán tính cuộn / chuột, cùng nhịp chạy) → vòng nối và các vòng tách ra tới đúng chỗ vòng
 *  thật đang đứng, lúc bàn giao không giật. Không sửa gì trong wysections/.
 *  Canvas cố định phủ màn (dưới logo / nav / thanh dưới), cắt theo đúng khung bo góc của hero + section 4 → vạch đen giữa 2 khung
 *  nằm TRÊN vòng gooey, như lớp gooey chung của wysections.
 *  Máy không có WebGL2: không chạy, section 4 giữ nguyên như cũ. Giảm chuyển động: vẫn theo cuộn, mép không gợn / không thở.
 *
 *  Dùng:
 *    import { initGooBridge } from './goo-bridge.js';
 *    initGooBridge({ el: '#hero-trophy', section: '#wy-gb', next: '#de-cu', params: { …ghi đè BRIDGE_PRESET } });
 *  HTML: div#wy-gb (quãng cuộn) đặt cuối .wy-onepage, ngay sau section#wy-s3. Section 4 = section.frame.ia#de-cu của wysections.
 */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const glerp = (a, b, k) => (a > 0 && b > 0 ? a * (b / a) ** k : lerp(a, b, k));   // nội suy theo tỉ lệ: co / nở đều mắt
const TAU = Math.PI * 2;
const pageScroll = (top, sm) => { const L = window.WYLenis; if (L) L.scrollTo(top, { immediate: !sm, force: true }); else scrollTo({ top, behavior: sm ? 'smooth' : 'instant' }); };

/* Thông số mặc định (truyền opts.params để ghi đè).
   Các mốc là phần quãng đoạn nối (0 = section 3 vừa hoàn chỉnh · 1 = hero bắt đầu thôi ghim). */
export const BRIDGE_PRESET = {
  // ---- Cuộn · Kiểu thu về (path: 'ring' = viền co thẳng về vòng tròn lớn chờ section 4 trồi lên khớp vào · 'dot' = khối loang → vòng nhỏ đáy màn)
  path: 'ring',
  // ---- Cuộn · Quãng cuộn (scrollLen: hero còn ghim thêm chừng này × chiều cao màn để chạy bước viền → vòng tròn / khối loang → vòng nhỏ)
  scrollLen: 1.6,
  // ---- Cuộn · Nhịp từng bước (edgeEnd: viền ôm khung xong · blobStart / blobEnd: viền co thành khối loang · dotEnd: thu về vòng nhỏ xong)
  edgeEnd: .22, blobStart: .3, blobEnd: .58, dotEnd: .88,
  // ---- Cuộn · Xuống section 4 (land: vòng nhỏ thành vòng lớn khi section 4 trồi lên được chừng này phần màn
  //      · splitEnd: các vòng quanh tách xong, về đúng chỗ khi section 4 lên tới chừng này (1 = mép trên chạm đỉnh màn)
  //      · splitStag: tách lần lượt — vòng gần vòng lớn tách trước, vòng xa sau; 0 = cùng lúc)
  land: .72, splitEnd: 1, splitStag: .6,
  // ---- Hình dạng · Vòng tròn (path 'ring': ringR: bán kính × vòng lớn section 4 · ringWave: độ gợn mép · ringPulse: độ thở, × bán kính)
  ringR: 1, ringWave: .03, ringPulse: .02,
  // ---- Hình dạng · Viền ôm khung (bước 1–2): siêu elip mềm thay cho chữ nhật bo góc → không còn cạnh thẳng cứng
  //      frameRound: độ "vuông" (2 = elip; 3–5 = squircle bo tròn mềm; càng lớn càng sát góc khung) · frameWave: độ gợn / thở của mép, × bán kính
  frameRound: 3.6, frameWave: .014,
  // ---- Hình dạng · Khối loang lớn (blobW / blobH: bề ngang / cao × khung hero · blobY: tâm ở phần cao khung · blobWave: độ gợn mép × bán kính)
  blobW: .84, blobH: 1.08, blobY: .56, blobWave: .07,
  // ---- Hình dạng · Vòng nhỏ (dotR: bán kính px ở màn 1440 · dotGap: khe trên thanh dưới px · dotWave: độ gợn mép · dotPulse: độ thở, × bán kính)
  dotR: 46, dotGap: 18, dotWave: .16, dotPulse: .07,
  // ---- Hình dạng · Chuyển động mép (waveSpeed: nhịp gợn / thở · stretch: giọt kéo dài theo tốc độ trôi)
  waveSpeed: 1, stretch: .5,
};

/* tham số shader "Gooey Glow" — NGUYÊN VĂN IA_FX của wysections/wy-sections.js (Figma 4348:12660) */
const IA_FX = {
  glowColor: { r: 0.09399999678134918, g: 0.8859999775886536, b: 0.3959999978542328, a: 1 }, gooeySize: 3.6000001430511475, coreFade: 1,
  rimColor: { r: 0.5059999823570251, g: 0.6680000424385071, b: 0.9919999837875366, a: 1 }, innerSoftness: 1, glowPosition: 0.5899999737739563,
  transparentCore: true, coreColor: { r: 1, g: 1, b: 1, a: 1 }, edgeSoftness: 0.10000000149011612, threshold: 0.44999998807907104,
};
/* bố cục vòng của cover section 4 — NGUYÊN VĂN IA_CIRCLES (khung 1440×600, phần tử 0 = vòng lớn bao tiêu đề) và IA_MOB (điện thoại ≤ 760px,
   khung ref rộng 393) của wysections/wy-sections.js. Cập nhật wysections thì chép lại 2 bảng này. */
const IA_CIRCLES = [
  [720, 264, 283, 283],
  [-13.56, 34.44, 220.44, 220.44], [340, 112, 124, 131], [346.75, 340.75, 85.75, 85.75], [188.86, 359.5, 26.86, 44.5], [207, 521, 49, 44],
  [572, 537.5, 54, 48.5], [960, 64.5, 49, 84.5],
  [664.44, 183.69, 85.96, 85.96], [923.36, 255.36, 54.36, 54.36], [858, 395, 42, 42],
  [1084, 235, 66, 66], [1209, 248, 45, 45], [1082, 452, 118, 118], [1256, 352, 78, 78], [1354, 40, 130, 130], [1130, 70, 95, 95],
];
const IA_MOB = {
  ia: { top: 31.3, bot: 281, c: [
    [196, 175, 182, 182],
    [10, 52, 58, 58], [360, 24, 31, 31],
    [-25, 240, 52, 52], [405, 285, 88, 79],
    [13, 365, 34, 34], [122, 409, 26, 26], [260, 409, 37, 37],
    [283, 11, 18, 18], [369, 105, 21, 21], [295, 333, 20, 20], [97, 333, 23, 23],
  ] },
  ca: { top: 36.2, bot: 400, c: [
    [196, 229, 205, 228],
    [38, 47, 72, 50], [362, 26, 29, 29],
    [-40, 230, 90, 90], [397, 405, 64, 64],
    [2, 398, 40, 40], [262, 477, 31, 31], [85, 480, 23, 23],
    [284, 19, 18, 18], [385, 131, 20, 20], [398, 289, 20, 20], [76, 419, 22, 22],
  ] },
};
/* 1 giọt (elip, có thể có vết lõm do chuột) vào path đang mở — NGUYÊN VĂN gooShape() của wysections */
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
/* bán kính của giọt đó theo hướng (c, s) — để hoà hình vòng nhỏ → vòng lớn thật (kể cả vết lõm) */
function gooR(sh, c, s, th) {
  const re = sh.rx * sh.ry / Math.max(1e-6, Math.hypot(sh.ry * c, sh.rx * s));
  if (Math.abs(sh.dd) < .3) return re;
  const q = Math.atan2(Math.sin(th - sh.da), Math.cos(th - sh.da)) / sh.dw;
  return re - sh.dd * (q > -1 && q < 1 ? (1 - q * q) * (1 - q * q) : 0);
}

/* ---- shader "Gooey Glow" bản WebGL2 — chép thuật toán iaGL() của wysections (4 lượt blurH → blurV → maxH → map) ---- */
function glowGL(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const hf = !!gl.getExtension('EXT_color_buffer_float');
  const VS = '#version 300 es\nin vec2 aP; out vec2 vUv; void main(){ vUv = aP * .5 + .5; gl_Position = vec4(aP, 0., 1.); }';
  // [mobile-perf] cùng bản rút gọn với iaGL() của wy-sections.js: Gauss rời rạc từng texel (2 texel / 1 lần đọc), 2 độ mờ bằng nhau thì tính 1 lần,
  // lượt max đọc đúng từng texel + 2 mép → ~104 lần đọc texture / điểm ảnh thay vì ~390, hình ra như cũ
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
vec4 maxPair(vec2 uv){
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
  const sh = (type, s) => { const x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  let progs;
  try {
    const vs = sh(gl.VERTEX_SHADER, VS);
    progs = FS.map((f) => {
      const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (const n of ['uTex', 'uP0', 'uP1', 'uRim', 'uGlow', 'uCore', 'uP2', 'uP3']) u[n] = gl.getUniformLocation(p, n);
      return { p, u };
    });
  } catch (e) { console.warn('[goo-bridge] WebGL2 shader:', e); return null; }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const mkTex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const inTex = mkTex(), tmps = [0, 1, 2].map(() => ({ t: mkTex(), fb: gl.createFramebuffer() }));
  let tw = 0, th = 0;
  const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d), c4 = (c, d) => { c = c || {}; return [n(c.r, d[0]), n(c.g, d[1]), n(c.b, d[2]), n(c.a, d[3])]; };
  return {
    clear() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    draw(src, P) {
      const W = src.width, H = src.height;
      if (tw !== W || th !== H) {
        for (const m of tmps) { gl.bindTexture(gl.TEXTURE_2D, m.t); gl.texImage2D(gl.TEXTURE_2D, 0, hf ? gl.RGBA16F : gl.RGBA8, W, H, 0, gl.RGBA, hf ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, m.t, 0); }
        tw = W; th = H;
      }
      gl.bindTexture(gl.TEXTURE_2D, inTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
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
    },
  };
}

/* khoảng cách từ điểm (px, py) bên trong hình chữ nhật bo góc B { x, y, w, h, r } tới mép, theo hướng (c, s) */
function rrDist(px, py, B, c, s) {
  const x0 = B.x, y0 = B.y, x1 = B.x + B.w, y1 = B.y + B.h, r = Math.min(B.r, B.w / 2, B.h / 2);
  let t = 1e9;
  if (c > 1e-9) t = Math.min(t, (x1 - px) / c); else if (c < -1e-9) t = Math.min(t, (x0 - px) / c);
  if (s > 1e-9) t = Math.min(t, (y1 - py) / s); else if (s < -1e-9) t = Math.min(t, (y0 - py) / s);
  const qx = px + c * t, qy = py + s * t;
  const kx = qx < x0 + r ? x0 + r : qx > x1 - r ? x1 - r : null, ky = qy < y0 + r ? y0 + r : qy > y1 - r ? y1 - r : null;
  if (kx !== null && ky !== null) {   // trúng góc bo: giao với cung tròn góc
    const ox = px - kx, oy = py - ky, b = ox * c + oy * s, disc = b * b - (ox * ox + oy * oy - r * r);
    if (disc >= 0) t = -b + Math.sqrt(disc);
  }
  return Math.max(0, t);
}
const ell = (a, b, c, s) => a * b / Math.max(1e-6, Math.hypot(b * c, a * s));
/* siêu elip (squircle) bán trục a, b, số mũ n: n = 2 là elip, n lớn dần thì vuông dần nhưng KHÔNG bao giờ có cạnh thẳng / góc gãy
   → viền nối luôn tròn mềm như giọt chất lỏng. Trả bán kính theo hướng (c, s) */
const sell = (a, b, n, c, s) => 1 / Math.max(1e-9, (Math.abs(c / Math.max(1e-6, a)) ** n + Math.abs(s / Math.max(1e-6, b)) ** n) ** (1 / n));
// gợn mép: vài sóng quanh vòng chạy lệch nhịp → mép "sống", không lặp đều. Trả −1..1
const wave = (th, t) => (.5 * Math.sin(3 * th + 1.3 + t * .9) + .35 * Math.sin(5 * th - .7 - t * 1.25) + .22 * Math.sin(7 * th + 2.1 + t * 1.7) + .3 * Math.sin(2 * th + .4 - t * .55)) / 1.37;
const rrPath = (B, o) => {
  const r = Math.min(B.r, B.w / 2, B.h / 2), X = +(B.x + o).toFixed(1), Y = +(B.y + o).toFixed(1), w = +B.w.toFixed(1), h = +B.h.toFixed(1), R = +r.toFixed(1);
  return `M${X + R},${Y}H${X + w - R}A${R},${R} 0 0 1 ${X + w},${Y + R}V${Y + h - R}A${R},${R} 0 0 1 ${X + w - R},${Y + h}H${X + R}A${R},${R} 0 0 1 ${X},${Y + h - R}V${Y + R}A${R},${R} 0 0 1 ${X + R},${Y}Z`;
};

export async function initGooBridge(opts = {}) {
  const pick = (s) => (typeof s === 'string' ? document.querySelector(s) : s);
  const hero = pick(opts.el || '#hero-trophy'), sec = pick(opts.section || '#wy-gb'), next = pick(opts.next || '#de-cu');
  if (!hero || !sec || !next || sec._wyGb) return false;
  sec._wyGb = 1;
  const cover = next.querySelector('.ia-cover'), head = next.querySelector('.ia-head');
  if (!cover || !head) return false;   // không có cover gooey section 4 → không có gì để nối
  const P = Object.assign({}, BRIDGE_PRESET, opts.params || {});
  const D = { ...P };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobMQ = matchMedia('(max-width: 760px)');
  const setLen = () => sec.style.setProperty('--gb-len', String(clamp(+P.scrollLen || 1, .3, 8)));
  setLen();
  setLen();

  /* ---- canvas phủ màn (tràn PAD mỗi phía: viền lướt vào từ ngoài màn không bị shader "san phẳng" ở mép canvas) ---- */
  const cv = document.createElement('canvas');
  cv.className = 'gb-cv'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true;
  document.body.append(cv);
  const fx = glowGL(cv);
  if (!fx) { cv.remove(); console.warn('[goo-bridge] không có WebGL2 → bỏ vòng nối, section 4 giữ nguyên'); return false; }
  const src = document.createElement('canvas'), g2 = src.getContext('2d');
  const N = 168, CS = Array.from({ length: N }, (_, j) => [Math.cos(j / N * TAU), Math.sin(j / N * TAU), j / N * TAU]);
  const cssPx = (name, d) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || d;

  /* ---- đo ---- */
  const M = { dirty: true, W: 0, H: 0, PAD: 90, ES: .6, blur: 21.6, fx: IA_FX, bwH: 2, rH: 32, bwN: 2, rN: 32 };   // ES = cover section 4 (0.6)
  /* [mobile-perf] màn cảm ứng: thanh địa chỉ thụt / trồi làm innerHeight đổi liên tục trong lúc cuộn → trước đây mỗi khung đều đo lại + cấp lại
     canvas / bộ đệm WebGL (giật). Giờ chỉ đo lại khi đổi BỀ NGANG; chiều cao lấy lớn nhất từng gặp (canvas đủ phủ cả khi thanh địa chỉ thụt vào). */
  const touchUI = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const vpW = () => document.documentElement.clientWidth || innerWidth;
  const vpH = () => (touchUI && vpW() === M.W ? Math.max(M.H, innerHeight) : innerHeight);
  function measure() {
    M.W = vpW(); M.H = vpH();
    const cr = cover.getBoundingClientRect(), cw = cr.width || M.W, ch = cr.height || 600;
    M.blur = IA_FX.gooeySize * .01 * Math.min(cw, ch);   // = độ mờ px của cover section 4 → cùng độ dày viền
    M.PAD = Math.round(M.blur * 3 + 24);
    const w = M.W + 2 * M.PAD, h = M.H + 2 * M.PAD;
    Object.assign(cv.style, { left: `${-M.PAD}px`, top: `${-M.PAD}px`, width: `${w}px`, height: `${h}px` });
    src.width = cv.width = Math.max(2, Math.round(w * M.ES)); src.height = cv.height = Math.max(2, Math.round(h * M.ES));
    M.fx = { ...IA_FX, gooeySize: M.blur / Math.min(w, h) * 100 };   // shader tính độ mờ theo cạnh ngắn canvas → quy về đúng px CSS
    const hs = getComputedStyle(hero), ns = getComputedStyle(next);
    M.bwH = parseFloat(hs.borderTopWidth) || 0; M.rH = parseFloat(hs.borderTopLeftRadius) || 0;
    M.bwN = parseFloat(ns.borderTopWidth) || 0; M.rN = parseFloat(ns.borderTopLeftRadius) || 0;
    M.dirty = false;
  }
  const box = (el, bw, r) => { const b = el.getBoundingClientRect(); return { x: b.left + bw, y: b.top + bw, w: b.width - 2 * bw, h: b.height - 2 * bw, r: Math.max(0, r - bw) }; };

  /* ---- BẢN SAO VẬT LÝ COVER SECTION 4 — chép đúng layout() + step() + shapes() của initImpactCover (wysections/wy-sections.js) ----
     Cover không cho đọc vị trí các vòng từ ngoài → chạy song song 1 bản mô phỏng y hệt: cùng bố cục (khung 1440×600 / IA_MOB điện thoại),
     cùng hạt giống ngẫu nhiên (7), cùng lực trôi / lò xo / va chạm / quán tính cuộn / chuột, cùng giới hạn bước (≤ 33ms) và cùng nhịp chạy
     (cover trong màn ± 120px — IntersectionObserver giống hệt — và tab đang hiện). Hệ có giảm chấn mạnh nên sai số nhỏ (lệch 1 khung) tự tắt dần.
     Toạ độ trong sim là toạ độ trong cover (gốc = góc trên trái .ia-cover). */
  const num = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };
  const sim = { B: [], T: null, rMax: 1, W: 0, H: 0, mob: false, t: 0, last: 0, lastSY: scrollY, vis: false, run: false, seed: 7, rank: [] };
  const rnd = () => ((sim.seed = (sim.seed * 16807) % 2147483647) / 2147483647);
  function simLayout() {
    const top0 = num(getComputedStyle(next).getPropertyValue('--ia-top0'), 98);
    const r = cover.getBoundingClientRect(), W = r.width, H = r.height;
    sim.W = W; sim.H = H;
    const sx = W / 1440, sy = H / 600, rs = Math.min(1.25, Math.max(.45, Math.min(sx, sy)));
    const rk = Math.min(1.45, Math.max(.45, (sx + sy) / 2));
    const hw = head.offsetWidth, hh = head.offsetHeight, tcx = W / 2, tcy = top0 + hh * .56;
    const RT = Math.max(283 * rs, Math.hypot(hw, hh) / 2 + 26 * rs);
    const port = W < H * .9, kt = RT / 283, rsP = Math.max(.38, kt * .7);
    const prev = sim.B; sim.seed = 7;
    const body = (hx, hy, rx, ry, title) => ({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, rx, ry, r: (rx + ry) / 2, title, inner: false, ph: rnd() * 6.283, w1: .14 + rnd() * .18, w2: .07 + rnd() * .1, lag: rnd(), dd: 0, dv: 0, dT: 0, da: 0, dw: .6 });
    sim.mob = mobMQ.matches;
    let B;
    if (sim.mob) {
      const set = next.classList.contains('ia--ca') ? IA_MOB.ca : IA_MOB.ia, mx = W / 393, my = hh / (set.bot - set.top);
      B = set.c.map(([cx, cy, rx, ry], i) => {
        const RX = rx * mx, RY = ry * (i === 0 ? my : mx);
        return body(W / 2 + (cx - 196.5) * mx, Math.min(top0 + (cy - set.top) * my, H - (RX + RY) / 2 - 16), RX, RY, i === 0);
      });
    } else B = IA_CIRCLES.map(([cx, cy, rx, ry], i) => {
      const title = i === 0, k = title ? kt : port ? rsP : rk, rr = (rx + ry) / 2 * k;
      const hx = port ? tcx + (cy - 264) * kt * .85 : tcx + (cx - 720) * sx;
      const hy = Math.min(port ? tcy + (cx - 720) * kt * .5 : tcy + (cy - 264) * sy, H - rr - 16);
      return body(hx, hy, rx * k, ry * k, title);
    });
    const T = B[0]; let rMax = 1;
    for (const b of B) if (!b.title) { b.inner = Math.hypot(b.hx - T.hx, b.hy - T.hy) + b.r < T.r; rMax = Math.max(rMax, b.r); }
    if (sim.mob) for (const b of B) if (!b.title && !b.inner) b.lim = Math.min(T.r + b.r * .62, Math.hypot(b.hx - T.hx, b.hy - T.hy) - 4);
    if (prev.length === B.length) prev.forEach((p, i) => { const b = B[i]; b.x = b.hx + (p.x - p.hx); b.y = b.hy + (p.y - p.hy); b.vx = p.vx; b.vy = p.vy; b.dd = p.dd; b.dv = p.dv; b.da = p.da; b.dw = p.dw; });
    sim.B = B; sim.T = T; sim.rMax = rMax;
    // thứ tự tách: vòng dính sát vòng lớn tách trước, vòng xa tách sau (theo khe giữa mép vòng lớn và mép vòng đó ở chỗ neo)
    const order = B.slice(1).map((b, j) => [j + 1, Math.hypot(b.hx - T.hx, b.hy - T.hy) - T.r - b.r]).sort((p, q) => p[1] - q[1]);
    sim.rank = [0]; order.forEach(([i], j) => { sim.rank[i] = order.length > 1 ? j / (order.length - 1) : 0; });
  }
  const ms = { x: 0, y: 0, on: false, until: 0 };   // chuột / chạm trên cover — cùng sự kiện, cùng cách đo với cover
  {
    const at = (e) => { const r = cover.getBoundingClientRect(); ms.x = e.clientX - r.left; ms.y = e.clientY - r.top; };
    cover.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { at(e); ms.on = true; } }, { passive: true });
    cover.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ms.on = false; });
    cover.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { at(e); ms.until = performance.now() + 700; } }, { passive: true });
  }
  function simStep(dt) {
    const B = sim.B, T = sim.T, W = sim.W, H = sim.H, mob = sim.mob, t = sim.t;
    const dS = scrollY - sim.lastSY; sim.lastSY = scrollY;
    const past = Math.max(0, -next.getBoundingClientRect().top);
    const cp = Math.min(1.6, past / Math.max(1, H)), e = cp * cp * (3 - 2 * Math.min(1, cp)), lift = -e * (H + T.r * 1.5);
    const hover = ms.on || performance.now() < ms.until, sc = Math.max(.6, Math.min(1, W / 1440)), HR = 190 * sc, CR = 70 * sc, floorY = H - 6;
    const acc = B.map(() => [0, 0]);
    B.forEach((b, i) => {
      const a = acc[i], hy = b.hy + lift * (b.title ? 1 : .8 + .45 * b.lag), k = b.title ? 14 : b.inner ? 2.2 : 1.1;
      a[0] += (b.hx - b.x) * k; a[1] += (hy - b.y) * k;
      if (!b.title) {
        const th = b.ph + 2.1 * Math.sin(t * b.w1 + b.ph * 3) + 1.3 * Math.sin(t * b.w2 * 1.7 + b.ph), A = (b.inner ? 22 : 42) * (mob ? .45 : Math.max(.6, W / 1440));
        a[0] += Math.cos(th) * A; a[1] += Math.sin(th) * A;
      }
      b.vy -= dS * (b.title ? .4 : .6 + .4 * (1 - b.r / sim.rMax));
      b.dT = 0;
      if (hover) {
        const dx = b.x - ms.x, dy = b.y - ms.y, d = Math.max(1, Math.hypot(dx, dy));
        if (b.title) { const R = b.r * 1.1; if (d < R) { const u = 1 - d / R, f = 260 * u / d; a[0] += dx * f; a[1] += dy * f; } }
        else { const R = HR + b.r * .5; if (d < R) { const u = 1 - d / R, f = 1500 * u * u / d; a[0] += dx * f; a[1] += dy * f; } }
        if (!b.inner && d > b.r * .55) {
          const pn = b.r + CR - d;
          if (pn > 0) { b.dT = Math.min(pn * .9, b.r * (b.title ? .12 : .38)); b.da = Math.atan2(-dy, -dx); b.dw = Math.min(1.2, Math.max(.32, Math.asin(Math.min(.95, CR / Math.max(d, CR + 1))) * 1.25)); }
        }
      }
      const pen = b.y + b.r - floorY; if (pen > 0) { a[1] -= pen * 45; if (b.vy > 0) b.vy *= .82; }
    });
    for (let i = 1; i < B.length; i++) {
      const b = B[i], dx = b.x - T.x, dy = b.y - T.y, d = Math.max(1, Math.hypot(dx, dy));
      if (b.inner) { const lim = T.r - b.r * .45; if (d > lim) { const f = (d - lim) * 40 / d; acc[i][0] -= dx * f; acc[i][1] -= dy * f; } }
      else { const lim = b.lim || T.r + b.r * .62; if (d < lim) { const f = (lim - d) * 40 / d; acc[i][0] += dx * f; acc[i][1] += dy * f; } }
      for (let j = i + 1; j < B.length; j++) {
        const c = B[j]; if (b.inner !== c.inner) continue;
        const ex = c.x - b.x, ey = c.y - b.y, dd = Math.max(1, Math.hypot(ex, ey)), lim = (b.r + c.r) * .9;
        if (dd < lim) { const f = (lim - dd) * 12 / dd, mb = c.r * c.r / (b.r * b.r + c.r * c.r), mc = 1 - mb; acc[i][0] -= ex * f * mb * 2; acc[i][1] -= ey * f * mb * 2; acc[j][0] += ex * f * mc * 2; acc[j][1] += ey * f * mc * 2; }
      }
    }
    const damp = Math.exp(-2.3 * dt), dampT = Math.exp(-7.5 * dt);
    B.forEach((b, i) => {
      const dm = b.title ? dampT : damp;
      b.vx = (b.vx + acc[i][0] * dt) * dm; b.vy = (b.vy + acc[i][1] * dt) * dm;
      const sp = Math.hypot(b.vx, b.vy); if (sp > 600) { b.vx *= 600 / sp; b.vy *= 600 / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.dv += ((b.dT - b.dd) * 220 - b.dv * 17) * dt; b.dd = Math.max(-.06 * b.r, Math.min(.45 * b.r, b.dd + b.dv * dt));
    });
  }
  /* các vòng của cover lúc này, toạ độ màn hình (vòng 0 = vòng lớn bao tiêu đề) — y như shapes() của cover */
  function simShapes() {
    const r = cover.getBoundingClientRect(), t = sim.t;
    return sim.B.map((b) => { const k = 1 + .012 * Math.sin(t * .8 + b.ph); return { x: r.left + b.x, y: r.top + b.y, rx: b.rx * k, ry: b.ry * k, dd: b.dd, da: b.da, dw: b.dw }; });
  }
  /* vòng lặp của cover chạy khi cover trong màn ± 120px và tab hiện; lúc bắt đầu chạy lại thì đặt lại mốc giờ + mốc cuộn → bản sao làm y hệt */
  function simKick() {
    if (!sim.run && sim.vis && !document.hidden && !reduced) { sim.run = true; sim.last = performance.now(); sim.lastSY = scrollY; kick(); }
  }

  /* ---- quãng cuộn ----
     a → b: div#wy-gb (hero còn ghim) = bước 1–2 · b → c1: hero thôi ghim, section 4 trồi lên, vòng nhỏ thành vòng lớn (bước 3)
     · c1 → c2: các vòng quanh tách ra khỏi vòng lớn (bước 4) · từ c2: cover section 4 tự chạy */
  const heroOuter = () => { const cs = getComputedStyle(hero); return hero.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); };
  function ranges() {
    const a = sec.getBoundingClientRect().top + scrollY - heroOuter(), b = a + sec.offsetHeight;
    const n0 = next.getBoundingClientRect().top + scrollY, land = clamp(num(P.land, .72), .3, 1.2), se = clamp(num(P.splitEnd, 1), .3, 1.6);
    const B = Math.max(a + 1, b), c1 = Math.max(B + 1, n0 - M.H * (1 - land));
    return { a, b: B, c1, c2: Math.max(c1 + 1, n0 - M.H * (1 - se)) };
  }
  function progress() { const { a, c2 } = ranges(); return clamp((scrollY - a) / (c2 - a), 0, 1); }

  /* ---- vòng tròn cho cúp (story-intro.js đặt cúp vào TÂM vòng ở khung 5) — toạ độ màn hình, cùng công thức với shape() nhưng không tính
     gợn mép / kéo giọt (tính ngay theo vị trí cuộn lúc gọi, không lệch 1 khung):
     { x, y: tâm viền lúc này (bước 2: tâm khung hero → tâm vòng chờ theo k; từ khi hero thôi ghim = tâm vòng chờ)
       · r: bán kính vòng chờ · k: 0 → 1 viền co về vòng tròn · b: mốc hero thôi ghim · ring: false khi path 'dot' (không có vòng chờ) } */
  function ringNow() {
    const real = cover._wyGoo?.running() && cover._wyGoo.shapes(), cr0 = real && real.length && cover.getBoundingClientRect();
    const T0 = cr0 ? { ...real[0], x: cr0.left + real[0].x, y: cr0.top + real[0].y } : simShapes()[0];
    if (!T0) return null;
    const { a, b, c1 } = ranges(), y = scrollY, pb = clamp((y - a) / (b - a), 0, 1);
    const F = box(hero, M.bwH, M.rH), kR = Math.max(.1, +P.ringR || 1);
    const wx = T0.x, wy = T0.y - (c1 - y), k = smooth((pb - P.blobStart) / Math.max(.01, P.dotEnd - P.blobStart));
    return { x: lerp(F.x + F.w / 2, wx, k), y: lerp(F.y + F.h / 2, wy, k), r: Math.min(T0.rx, T0.ry) * kR, k, b, ring: P.path !== 'dot' };
  }

  /* ---- bước 4: các vòng quanh tách ra từ vòng lớn ----
     Mỗi vòng xuất phát từ TRONG lòng vòng lớn (sát mép, theo hướng tới chỗ của nó, cỡ 40%) → vọt ra nhanh (mép vòng lớn phồng lên, thắt cổ,
     đứt thành giọt — shader làm mờ + cắt ngưỡng tự tạo dáng gooey này) rồi chậm dần, vừa trôi vừa nở về đúng chỗ + đúng cỡ vòng thật trong cover.
     Vọt nhanh lúc đầu → đoạn dính vào vòng lớn ngắn, vòng lớn vẫn tròn, không bị nhiều giọt cùng lúc biến thành 1 khối loang.
     Lần lượt theo sim.rank: vòng dính sát vòng lớn tách trước. Cuộn ngược: đi ngược lại = gộp vào vòng lớn. */
  function splitShapes(ps, L) {
    const T0 = L[0], TR = Math.min(T0.rx, T0.ry), st = clamp(num(P.splitStag, .6), 0, .9), out = [T0];
    for (let i = 1; i < L.length; i++) {
      const b = L[i], k = ps >= 1 ? 1 : clamp((ps - st * (sim.rank[i] || 0)) / (1 - st), 0, 1);
      if (k >= 1) { out.push(b); continue; }
      if (k <= 0) continue;   // còn nằm trọn trong lòng vòng lớn → không thấy, khỏi vẽ
      const dx = b.x - T0.x, dy = b.y - T0.y, D = Math.hypot(dx, dy), ux = D > 1e-6 ? dx / D : 0, uy = D > 1e-6 ? dy / D : 0;
      const kd = 1 - (1 - k) ** 3, f = lerp(.4, 1, smooth(k)), r0 = (b.rx + b.ry) / 2 * .4;
      const D0 = Math.min(D, Math.max(0, TR - r0 * 1.15)), Dk = lerp(D0, D, kd);
      out.push({ x: T0.x + ux * Dk, y: T0.y + uy * Dk, rx: b.rx * f, ry: b.ry * f, dd: b.dd * f, da: b.da, dw: b.dw });
    }
    return out;
  }

  /* ---- hình mỗi khung: tâm (cx, cy) + bán kính theo hướng → đa giác N đỉnh (bước 1–3) · danh sách vòng (bước 4) ---- */
  const prev = { cy: NaN, vs: 0 };
  function shape(pb, pc, ps, F, dt, L, land) {
    if (ps > 0) { prev.cy = L[0].y; prev.vs = 0; return { list: splitShapes(ps, L), cx: L[0].x, cy: L[0].y, state: 'split', op: 1, hf: 0 }; }
    const k1440 = clamp(M.W / 1440, .72, 1.25), dR = P.dotR * k1440;
    const dot = { x: M.W / 2, y: M.H - cssPx('--edge', 24) - cssPx('--bar-h', 32) - P.dotGap - dR };   // vòng nhỏ: giữa đáy màn, ngay trên thanh dưới
    const bc = { x: F.x + F.w / 2, y: F.y + F.h * P.blobY }, brx = F.w * P.blobW / 2, bry = F.h * P.blobH / 2;
    const tt = t, sw = reduced ? 0 : 1;
    let cx, cy, rf, state, op = 1, stretchOn = 0, hf = 1;   // hf: độ hiện của phần vòng nằm trên khung hero (1 = hiện)
    // path 'ring': vòng tròn đứng chờ ở chỗ vòng lớn section 4 sẽ tới lúc khớp (land = độ dời dọc từ giờ tới mốc c1), cỡ = vòng lớn
    const ring = P.path !== 'dot', T0 = L[0], kR = Math.max(.1, +P.ringR || 1);
    const rc = { x: T0.x, y: T0.y - land }, rrx = T0.rx * kR, rry = T0.ry * kR;
    const ringF = (c, s, th) => ell(rrx, rry, c, s) * (1 + (+P.ringWave || 0) * sw * wave(th, tt)) * (1 + (+P.ringPulse || 0) * sw * Math.sin(tt * 1.6));
    if (ring && pc <= 0 && pb >= P.blobStart) {
      // 2. viền rời mép khung, co thẳng về vòng tròn (tâm khung → chỗ vòng chờ), mép gợn nhẹ
      const k = smooth((pb - P.blobStart) / Math.max(.01, P.dotEnd - P.blobStart));
      // [mềm] co theo siêu elip: bán trục khung → bán trục vòng, số mũ frameRound → 2 (elip) — mọi lúc đều là 1 khối tròn mềm, không
      // còn hình "màn tivi" cạnh thẳng ở giữa chừng như khi trộn chữ nhật bo góc với vòng tròn. Độ gợn chuyển dần sang gợn của vòng
      cx = lerp(F.x + F.w / 2, rc.x, k); cy = lerp(F.y + F.h / 2, rc.y, k);
      const nF = Math.max(2, +P.frameRound || 3.6), kn = 1 - (1 - k) ** 2;
      const ax = glerp(F.w / 2, rrx, k), by = glerp(F.h / 2, rry, k), n = lerp(nF, 2, kn);
      const wA = lerp(+P.frameWave || 0, +P.ringWave || 0, k) * sw, pA = (+P.ringPulse || 0) * sw * k;
      rf = (c, s, th) => sell(ax, by, n, c, s) * (1 + wA * wave(th, tt)) * (1 + pA * Math.sin(tt * 1.6));
      state = k < 1 ? 'ringing' : 'ring';
    } else if (ring && pc > 0) {
      // 3. hero thôi ghim, section 4 cuộn lên hợp nhất với vòng đang chờ: hoà dần về ĐÚNG hình vòng lớn của cover lúc này
      const e = smooth(pc);
      cx = lerp(rc.x, T0.x, e); cy = lerp(rc.y, T0.y, e);
      rf = (c, s, th) => glerp(ringF(c, s, th), gooR(T0, c, s, th), e);
      state = 'fall'; hf = 1 - smooth((e - .6) / .4);
    } else if (pc <= 0 && pb < P.blobStart) {
      // 1. viền: hình chữ nhật bo góc nở rộng ra ngoài màn rồi co về đúng khung → vệt sáng lướt vào, ôm mép khung
      const k = smooth(pb / Math.max(.01, P.edgeEnd)), m = (1 - k) * (M.blur * 3 + 30);
      const E = { x: F.x - m, y: F.y - m, w: F.w + 2 * m, h: F.h + 2 * m, r: F.r + m };
      // [mềm] viền ôm khung = siêu elip mềm (frameRound) có mép thở nhẹ (frameWave), không phải chữ nhật bo góc cứng
      const nF = Math.max(2, +P.frameRound || 3.6), wA = (+P.frameWave || 0) * sw;
      cx = F.x + F.w / 2; cy = F.y + F.h / 2; rf = (c, s, th) => sell(E.w / 2, E.h / 2, nF, c, s) * (1 + wA * wave(th, tt));
      op = Math.min(1, k * 1.6); state = k < 1 ? 'edge' : 'frame';
    } else if (pc <= 0 && pb < P.blobEnd) {
      // 2a. viền rời mép, co thành khối loang lớn mép gợn sóng (tâm hơi thấp, đáy tràn qua mép khung)
      const k = smooth((pb - P.blobStart) / Math.max(.01, P.blobEnd - P.blobStart));
      cx = lerp(F.x + F.w / 2, bc.x, k); cy = lerp(F.y + F.h / 2, bc.y, k);
      rf = (c, s, th) => lerp(rrDist(cx, cy, F, c, s), ell(brx, bry, c, s) * (1 + P.blobWave * sw * wave(th, tt)), k);
      state = 'blob';
    } else if (pc <= 0) {
      // 2b. khối loang thu nhỏ + trôi xuống đáy → vòng nhỏ, mép tự co dãn
      const k = smooth((pb - P.blobEnd) / Math.max(.01, P.dotEnd - P.blobEnd));
      cx = lerp(bc.x, dot.x, k); cy = lerp(bc.y, dot.y, k);
      const A = lerp(P.blobWave, P.dotWave, k) * sw, pulse = 1 + P.dotPulse * sw * k * Math.sin(tt * 1.9);
      const rx = glerp(brx, dR, k) * pulse, ry = glerp(bry, dR, k) * pulse;
      rf = (c, s, th) => ell(rx, ry, c, s) * (1 + A * wave(th, tt));
      stretchOn = k; state = k < 1 ? 'shrink' : 'dot';
    } else {
      // 3. hero thôi ghim: vòng nhỏ (đứng ở đáy màn) chìm xuống section 4 đang trồi lên, phóng to dần thành vòng lớn bao tiêu đề.
      //    Hoà hình theo từng hướng: vòng nhỏ gợn → ĐÚNG hình vòng lớn của cover lúc này (cả nhịp thở 1.2% + vết lõm do chuột)
      //    → tới mốc land trùng khít, bước tách vòng nối tiếp không giật. Nội suy smoothstep → lúc khớp vòng đi cùng nhịp với section 4.
      const e = smooth(pc), T0 = L[0];
      cx = lerp(dot.x, T0.x, e); cy = lerp(dot.y, T0.y, e);
      const A = P.dotWave * sw * (1 - e), pulse = 1 + P.dotPulse * sw * (1 - e) * Math.sin(tt * 1.9);
      rf = (c, s, th) => glerp(dR * pulse * (1 + A * wave(th, tt)), gooR(T0, c, s, th), e);
      stretchOn = 1 - e; state = 'fall';
      // cuối bước trôi, đỉnh vòng lớn ló qua mép trên section 4 (cover thật bị khung section cắt ở đó) → phần ló sang hero mờ dần,
      // tới mốc land chỉ còn phần trong section 4 = y như cover
      hf = 1 - smooth((e - .6) / .4);
    }
    // giọt kéo dài theo chiều trôi (tốc độ dọc trên màn), về tròn khi đứng yên / lúc khớp vòng lớn
    const v = dt > 0 && Number.isFinite(prev.cy) ? (cy - prev.cy) / dt : 0; prev.cy = cy;
    prev.vs += (v - prev.vs) * (1 - Math.exp(-dt * 8));
    const st = reduced ? 0 : clamp(Math.abs(prev.vs) / 2600, 0, .35) * P.stretch * stretchOn;
    if (st > .002) { const f0 = rf, sy = 1 + st, sx = 1 / Math.sqrt(sy); rf = (c, s, th) => { const x = c / sx, y = s / sy, L = Math.hypot(x, y); return f0(x / L, y / L, Math.atan2(y / L, x / L)) / L; }; }
    return { cx, cy, rf, state, op, hf };
  }
  function paint(S) {
    const { ES, PAD } = M;
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, src.width, src.height); g2.fillStyle = '#fff'; g2.beginPath();
    if (S.list) {   // bước 4 / bàn giao: vẽ từng vòng y như cover (cùng hàm gooShape, cùng cách cộng hình khi tô)
      for (const s of S.list) gooShape(g2, (s.x + PAD) * ES, (s.y + PAD) * ES, s.rx * ES, s.ry * ES, (s.dd || 0) * ES, s.da || 0, s.dw || .6);
    } else {
      for (let j = 0; j < N; j++) {
        const [c, s, th] = CS[j], r = S.rf(c, s, th), X = (S.cx + c * r + PAD) * ES, Y = (S.cy + s * r + PAD) * ES;
        if (j) g2.lineTo(X, Y); else g2.moveTo(X, Y);
      }
      g2.closePath();
    }
    g2.fill();
    fx.draw(src, M.fx);
  }

  /* ---- bàn giao cho cover section 4 (mốc c2: các vòng đã tách xong, nằm đúng chỗ vòng thật) ----
     trước c2: cover ẩn (opacity 0), chỉ có vòng nối · tới c2: cover hiện ngay bên dưới, vòng nối (đang vẽ y hệt) mờ đi trong FADE ms
     → không loé, không giật · cuộn ngược qua c2: vòng nối hiện lại ngay (đang trùng cover) rồi mới ẩn cover. */
  const FADE = 240;
  let handed = null, fade = 0;
  /* [mượt] bước 4 (tách vòng, c1 → c2) do CHÍNH cover vẽ: cover._wyGoo.override nhận các vòng thật (toạ độ trong cover) → trả các vòng đang
     tách theo tiến trình cuộn lúc vẽ. Canvas cover nằm trong section 4, cuộn cùng trang → các vòng đi đúng nhịp khung section, không còn
     lệch / giật như khi vẽ trên canvas cố định của vòng nối (trước đây bàn giao ở c2, cả bước tách chạy trên canvas cố định). */
  function splitOverride(L) {
    const { c1, c2 } = ranges(), ps = clamp((scrollY - c1) / (c2 - c1), 0, 1);
    return ps >= 1 ? L : splitShapes(ps, L);
  }
  function setHanded(v, now) {
    if (v === handed) return;
    const first = handed === null; handed = v;
    // [mobile-perf] cover ẩn dưới vòng nối → cover thôi vẽ shader (chỉ chạy vật lý); tới lúc bàn giao vẽ ngay 1 khung mới rồi mới hiện
    const g = cover._wyGoo; if (g) { g.hold = !v; g.override = v ? splitOverride : null; if (v) g.paint?.(); }
    cover.style.transition = 'none';
    if (v) { cover.style.opacity = ''; fade = first || reduced ? 0 : now; }
    else { cover.style.opacity = '0'; fade = 0; }
  }

  /* ---- vòng vẽ: chạy khi vòng nối đang hiện / đang mờ đi, hoặc khi cover section 4 đang chạy (bản sao vật lý phải chạy cùng nhịp) ---- */
  const stats = { fps: 0, ms: 0, at: 0, w: 1, h: 1, pr: devicePixelRatio || 1, p: 0, pb: 0, pc: 0, ps: 0, state: 'before', shape: null, ring: null };
  let raf = 0, last = 0, t = 0, lastDraw = 0, lastSY = NaN, shown = false, lastMask = '';
  function frame(now) {
    raf = 0;
    const t0 = performance.now(), dt = last ? Math.min(.033, Math.max(0, (now - last) / 1000)) : 0; last = now;
    if (dt) stats.fps += (1 / dt - stats.fps) * .12;
    if (M.dirty || vpW() !== M.W || vpH() !== M.H) measure();
    t += dt * (+P.waveSpeed || 0);
    // bản sao vật lý cover: đúng nhịp vòng lặp của cover (bước ≤ 33ms, dừng khi cover ra khỏi màn ± 120px / tab ẩn)
    if (sim.run) {
      if (!sim.vis || document.hidden) sim.run = false;
      else { const sdt = Math.min(.033, Math.max(0, (now - sim.last) / 1000)); sim.last = now; sim.t += sdt; simStep(sdt); }
    }
    // vòng cover THẬT (wy-sections.js gắn cover._wyGoo) khi cover đang chạy → vòng nối luôn trùng khít cover, không lệch khi máy lag; chưa có thì dùng bản sao vật lý
    const real = cover._wyGoo?.running() && cover._wyGoo.shapes(), cr0 = real && real.length && cover.getBoundingClientRect();
    const L = cr0 ? real.map((s) => ({ ...s, x: cr0.left + s.x, y: cr0.top + s.y })) : simShapes();   // toạ độ trong cover → toạ độ màn hình
    const { a, b, c1, c2 } = ranges(), y = scrollY;
    const pb = clamp((y - a) / (b - a), 0, 1), pc = clamp((y - b) / (c1 - b), 0, 1), ps = clamp((y - c1) / (c2 - c1), 0, 1);
    setHanded(y >= c1 - .5, now);
    // hết bước tách thì thôi nhờ cover vẽ hộ (cover tự chạy) — để vòng lặp cover khỏi đọc vị trí khối mỗi khung
    const g = cover._wyGoo; if (g && handed) g.override = y < c2 - .5 ? splitOverride : null;
    const fading = handed && fade > 0 && now - fade < FADE;
    if (handed && !fading) fade = 0;
    const show = y > a + .5 && (y < c1 - .5 || fading);
    let S = null;
    if (show) {
      const F = box(hero, M.bwH, M.rH);
      S = handed ? { list: splitShapes(ps, L), cx: L[0].x, cy: L[0].y, state: 'done', op: 1 - (now - fade) / FADE } : shape(pb, pc, ps, F, dt, L, c1 - y);
      const scrolled = y !== lastSY;
      if (scrolled || S.list || now - lastDraw >= 32 || !shown) {   // vòng nhỏ đứng yên: mép gợn 30 khung/giây là đủ; lúc tách vòng vẽ mọi khung (vòng trôi theo cover)
        lastDraw = now; lastSY = y;
        // cắt theo khung bo góc của hero + section 4 (vạch đen giữa 2 khung nằm trên vòng gooey). Bước tách vòng / bàn giao: chỉ khung
        // section 4 (= cover thật bị khung section cắt); cuối bước trôi: phần trên khung hero mờ dần theo hf (mặt nạ dọc)
        const NB = box(next, M.bwN, M.rN), hf = S.hf ?? 0, heroOn = hf > .001 && F.y + F.h > 0;
        cv.style.clipPath = `path('${heroOn ? rrPath(F, M.PAD) : ''}${NB.y < M.H && NB.y + NB.h > 0 ? ` ${rrPath(NB, M.PAD)}` : ''}')`;
        const yN = (NB.y + M.PAD).toFixed(1), mk = heroOn && hf < .999 ? `linear-gradient(to bottom, rgba(0,0,0,${hf.toFixed(3)}) ${yN}px, #000 ${yN}px)` : '';
        if (mk !== lastMask) { lastMask = mk; cv.style.webkitMaskImage = mk; cv.style.maskImage = mk; }
        cv.style.opacity = S.op < 1 ? Math.max(0, S.op).toFixed(3) : '';
        paint(S);
        if (!shown) { cv.hidden = false; shown = true; }
      }
    } else if (shown) { cv.hidden = true; shown = false; fx.clear(); prev.cy = NaN; prev.vs = 0; }
    const T0 = L[0];
    Object.assign(stats, {
      y, n: (stats.n || 0) + 1, p: +clamp((y - a) / (c2 - a), 0, 1).toFixed(4), pb: +pb.toFixed(4), pc: +pc.toFixed(4), ps: +ps.toFixed(4), at: show ? now : stats.at, ms: performance.now() - t0,
      w: M.W, h: M.H, pr: devicePixelRatio || 1,
      state: !show ? (y >= c2 - .5 ? 'done' : y >= c1 - .5 ? 'split' : 'before') : S.state,
      shape: S ? (S.list ? { x: +S.cx.toFixed(1), y: +S.cy.toFixed(1), rx: +T0.rx.toFixed(1), ry: +T0.ry.toFixed(1), n: S.list.length } : { x: +S.cx.toFixed(1), y: +S.cy.toFixed(1), rx: +S.rf(1, 0, 0).toFixed(1), ry: +S.rf(0, 1, TAU / 4).toFixed(1) }) : null,
      ring: { x: +T0.x.toFixed(1), y: +T0.y.toFixed(1), rx: +T0.rx.toFixed(1), ry: +T0.ry.toFixed(1) },
      bridged: handed, fading, simRun: sim.run,
    });
    if (show || sim.run || fading) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) { if (performance.now() - last > 100) last = 0; raf = requestAnimationFrame(frame); } };
  /* [mobile-perf] cuộn chỉ đánh thức vòng nối khi đang ở gần đoạn nối (quãng #wy-gb trong màn ± 1 màn), hoặc vòng đang hiện / đang mờ /
     bản sao vật lý đang chạy. Trước đây MỌI khung cuộn trên cả trang đều chạy frame() → ranges() đọc vị trí 2 khối (ép tính lại layout),
     kể cả khi đang ở tận footer. Ra / vào vùng gần (kể cả nhảy cuộn xa) → IntersectionObserver kick() 1 lần để chốt trạng thái. */
  let near = true;
  const nearSet = new Set();
  const awake = () => near || shown || !!raf;
  // theo dõi cả hero, quãng nối và section 4: nhảy cuộn xa / tải lại trang giữa chừng (vd. đang ở cover section 4) vẫn chốt đúng
  // trạng thái bàn giao (trước đây chỉ theo #wy-gb → nhảy thẳng tới section 4 thì cover kẹt ở opacity 0, không vẽ)
  const nearIO = new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) nearSet.add(e.target); else nearSet.delete(e.target); } near = nearSet.size > 0; kick(); }, { rootMargin: '100% 0px' });
  for (const el of [hero, sec, next]) nearIO.observe(el);
  addEventListener('scroll', () => { if (awake()) kick(); }, { passive: true });
  /* Canvas vòng nối là position: fixed, vẽ theo vị trí khung hero / section 4 đo lúc vẽ. Lenis cuộn trang trong vòng rAF RIÊNG: nếu khung của
     vòng nối chạy TRƯỚC Lenis thì trang dịch sau khi đã vẽ → vòng + vùng cắt (clip-path / mask) lệch 1 khung so với cover thật. Máy lag (1 khung
     dài) thì lệch thấy rõ: một dải gooey của cover bị vùng cắt cũ che mất. → vẽ lại NGAY sau mỗi lần Lenis đặt vị trí cuộn (cùng khung). */
  const lenis = window.WYLenis;
  if (lenis?.on) lenis.on('scroll', () => { if (!awake()) return; if (raf) { cancelAnimationFrame(raf); raf = 0; } frame(performance.now()); });
  addEventListener('resize', () => { if (!touchUI || vpW() !== M.W) M.dirty = true; kick(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { simKick(); kick(); });
  // cùng 2 bộ quan sát như cover: đổi cỡ → bố cục lại (giữ độ lệch đang có) · vào / ra màn ± 120px → chạy / dừng (IntersectionObserver lấy es[0] như cover)
  new ResizeObserver(() => { simLayout(); M.dirty = true; kick(); }).observe(cover);
  new IntersectionObserver((es) => { sim.vis = es[0].isIntersecting; simKick(); }, { rootMargin: '120px 0px' }).observe(cover);
  simLayout(); measure(); frame(performance.now());

  /* ---- chạy thử: tự cuộn hết đoạn nối (dừng ngay khi người dùng tự cuộn / chạm / bấm phím) ---- */
  let playing = 0;
  function seek(p, sm) { const { a, c2 } = ranges(); pageScroll(a + clamp(p, 0, 1) * (c2 - a), sm && !reduced); }
  function stopPlay() { if (playing) { cancelAnimationFrame(playing); playing = 0; } }
  function play(dur) {
    stopPlay();
    let p0 = progress(); if (p0 > .97) { seek(0); p0 = 0; }
    const ms = (dur ?? 2.4 * (clamp(P.scrollLen, .3, 8) + 1)) * 1000 * (1 - p0), t0 = performance.now();
    const ease = (x) => (x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
    const step = (now) => { const x = Math.min(1, (now - t0) / ms); seek(p0 + (1 - p0) * ease(x)); playing = x < 1 ? requestAnimationFrame(step) : 0; };
    playing = requestAnimationFrame(step);
  }
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, stopPlay, { passive: true });

  const api = {
    el: hero, section: sec, next, canvas: cv, params: P, defaults: D, stats, reduced, lite: false,
    /** tiến trình 0..1 cả đoạn nối: 0 = section 3 vừa hoàn chỉnh · 1 = các vòng đã tách xong, cover section 4 tự chạy */
    get progress() { return progress(); },
    /** cuộn trang tới tiến trình p (0..1) */
    seek, play, stopPlay, get playing() { return !!playing; },
    /** mốc cuộn (px): a = section 3 vừa hoàn chỉnh · b = hero thôi ghim · c1 = vòng khớp vòng lớn, bàn giao cover (cover vẽ bước tách) · c2 = các vòng tách xong */
    ranges,
    /** vòng tròn lúc này cho cúp (story-intro.js): { x, y, r, k, b, ring } toạ độ màn hình — xem ringNow() */
    ring: ringNow,
    /** các vòng của cover section 4 theo bản sao vật lý, toạ độ màn hình { x, y, rx, ry, dd, da, dw } (vòng 0 = vòng lớn) — để kiểm tra */
    shapes: simShapes,
    refresh() { setLen(); M.dirty = true; kick(); },
  };
  window.WYBridge = api;
  return api;
}
