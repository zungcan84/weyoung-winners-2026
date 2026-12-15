/* =====================================================================================================================
   [HIỆU ỨNG] initFooterTrophy({ el, model, hero }) — cúp 3D ở footer (thay ảnh assets/footer/trophy.webp)
     • CHẤT LIỆU + ĐÈN = lớp INOX của cúp hero (hero-trophy.js), đồng bộ trực tiếp: cùng studio phản chiếu (softbox + 2 vệt màu
       thương hiệu), cùng đèn (hemisphere .25 + đèn chính inoxKey), cùng vật liệu inox (inoxColor / inoxRoughness / inoxClearcoat),
       cùng làm mịn pháp tuyến (smoothInox), cùng phơi sáng (inoxExposure, tone map Neutral), cùng hướng + góc nhìn camera.
       Thông số đọc thẳng từ cúp hero (#hero-trophy._trophyP) → đổi chất liệu trong TROPHY_PRESET là cúp footer đổi theo.
       Riêng 2 lớp in ("wy", logo) của file footer giữ màu in mờ (printColor).
     • Khung canvas .ft-trophy3d cùng TÂM với ảnh cũ (.ft-trophy); ảnh cũ giữ làm dự phòng (WebGL lỗi / chưa nạp xong),
       nạp xong cúp 3D thì footer có .is-3d → ảnh mờ đi.
     • Vị trí / tỷ lệ / độ nghiêng: FOOTER_TROPHY_PRESET (máy tính + bản riêng điện thoại ≤ 760px).
       Biến CSS --ft3-dx / --ft3-dy (cqw) / --ft3-sc gán lên footer, ảnh dự phòng dời theo.
     • Bình thường: lơ lửng nhẹ như cúp hero. Kéo ngang trên cúp → xoay quanh TRỤC DỌC của chính cúp (trục giữ nguyên độ nghiêng),
       có quán tính, thả tay một lúc thì tự về tư thế gốc. Rê chuột vào cúp → con trỏ "grab".
     • Chỉ vẽ khi footer trong màn; nạp GLB khi footer còn cách ~1.5 màn. prefers-reduced-motion: không lơ lửng, vẫn kéo xoay được.
     • Nhẹ GPU (cuộn tới footer không giật): chỉ vẽ phần khung nằm trong footer (footer cắt phần tràn), trần tổng điểm ảnh FT_PX,
       lúc chỉ lơ lửng vẽ ~30 khung/giây (kéo xoay / quán tính vẫn vẽ mọi khung).
   ===================================================================================================================== */
import { TROPHY_PRESET, studioEnv, normalSmoother, silhouetteSafe } from './hero-trophy.js';

/* Thông số mặc định (truyền params để ghi đè). */
export const FOOTER_TROPHY_PRESET = {
  // ---- Vị trí · từng breakpoint máy tính (> 760px): x<bp> / y<bp>: dời tâm cúp so với chỗ của ảnh demo (đơn vị: % bề rộng footer) ·
  //      scale<bp>: × cỡ ảnh demo. Màn nằm giữa 2 mốc → nội suy tuyến tính; nhỏ hơn 1024 / lớn hơn 2560 → giữ mốc đầu / cuối
  x1024: -.8, y1024: 14.1, scale1024: 1.33,
  x1280: 2.1, y1280: .8, scale1280: 1.04,
  x1440: .8, y1440: 3.4, scale1440: 1.12,
  x1920: 3.8, y1920: -.7, scale1920: .95,
  x2560: 5.1, y2560: -5.7, scale2560: .88,
  // ---- Độ nghiêng chéo trên màn máy tính (độ, ảnh demo 39.65)
  tilt: 35.45,
  // ---- Vị trí · điện thoại (≤ 760px)
  xMobile: .8, yMobile: -8.7, scaleMobile: .9, tiltMobile: 23.35,
  // ---- Tư thế: yaw = quay mặt trước (in "wy") sang phải (độ) · pitch = cúi về phía camera (độ) · fill = cao cúp / cao ảnh demo
  yaw: 24, pitch: 10, fill: .87,
  // ---- Chuyển động nền (như cúp hero): float = biên độ nhấp nhô (× cao cúp) · swing = lắc quanh trục (độ)
  float: .035, floatRate: .54, swing: 5, swingRate: .28,
  // ---- Kéo xoay: dragSpeed (độ / px) · friction: quán tính tắt dần (/s) · maxSpin: tốc độ tối đa (vòng/s) ·
  //      returnDelay (giây) sau khi thả mới tự về tư thế gốc · returnRate: tốc độ về (/s)
  dragSpeed: .63, friction: 2.6, maxSpin: 1.1, returnDelay: 1.4, returnRate: 1.6,
  // ---- Lớp in "wy" + logo (phần còn lại dùng chất liệu inox của cúp hero)
  printColor: '#f2f2f0', printRough: .54,
  // ---- Ánh sáng theo cúp hero: 1 = studio quay theo tư thế cúp footer để mặt trước bắt sáng y như mặt trước cúp hero · 0 = studio đứng yên như hero
  matchHero: .98,
};

const DEG = Math.PI / 180;
export const FT_BPS = [1024, 1280, 1440, 1920, 2560];   // breakpoint máy tính của vị trí / tỷ lệ
/** giá trị thông số k (x / y / scale) ở bề rộng w: nội suy giữa 2 breakpoint kề nhau; trả thêm cặp mốc + trọng số */
export function ftAt(P, k, w) {
  const B = FT_BPS, v = (b) => +P[k + b] || (k === 'scale' ? 1 : 0);
  if (w <= B[0]) return { v: v(B[0]), a: B[0], b: B[0], t: 0 };
  for (let i = 1; i < B.length; i++) if (w <= B[i]) { const t = (w - B[i - 1]) / (B[i] - B[i - 1]); return { v: v(B[i - 1]) + (v(B[i]) - v(B[i - 1])) * t, a: B[i - 1], b: B[i], t }; }
  const L = B[B.length - 1]; return { v: v(L), a: L, b: L, t: 0 };
}
const VIEW = [-.2, .05, 1];   // hướng camera = camera cúp hero (nhìn hơi chếch trái-trên)
const HERO_FOV = 23.9;

export async function initFooterTrophy({ el = '.ft--winners', model = 'assets/models/trophy-footer.glb', hero = '#hero-trophy', params } = {}) {
  const root = typeof el === 'string' ? document.querySelector(el) : el;
  if (!root || root._ftTrophy) return null;
  root._ftTrophy = 1;
  const P = Object.assign({}, FOOTER_TROPHY_PRESET, params);
  const D = { ...P };
  const heroEl = typeof hero === 'string' ? document.querySelector(hero) : hero;
  const HP = () => heroEl?._trophyP || TROPHY_PRESET;   // thông số chất liệu của cúp hero
  const mobMQ = matchMedia('(max-width: 760px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const stats = { fps: 0, ms: 0, at: 0, w: 1, h: 1, pr: 1, mobile: mobMQ.matches, state: 'wait', ready: false };

  const box = document.createElement('div');
  box.className = 'ft-trophy3d';
  box.setAttribute('aria-hidden', 'true');
  const img = root.querySelector('.ft-trophy');
  if (img) img.after(box); else root.prepend(box);

  // vị trí / tỷ lệ → biến CSS (ảnh dự phòng dời theo)
  let posKey = '';
  const place = () => {
    const m = mobMQ.matches, w = innerWidth;
    const k = m ? [P.xMobile, P.yMobile, P.scaleMobile] : ['x', 'y', 'scale'].map((n) => ftAt(P, n, w).v);
    const bp = m ? null : ftAt(P, 'x', w); stats.vw = w; stats.bp = bp && (bp.a === bp.b ? [bp.a] : [bp.a, bp.b, bp.t]);
    const key = k.join('|') + m; if (key === posKey) return false; posKey = key;
    root.style.setProperty('--ft3-dx', String(+k[0] || 0));
    root.style.setProperty('--ft3-dy', String(+k[1] || 0));
    root.style.setProperty('--ft3-sc', String(Math.max(.05, +k[2] || 1)));
    return true;
  };

  addEventListener('resize', () => { if (place()) wake(); });
  place();

  let wake = () => {};
  const api = {
    el: root, params: P, defaults: D, stats, get reduced() { return reduce.matches; }, lite: false,
    /** cuộn trang tới footer */
    show(smooth = true) {
      const y = root.getBoundingClientRect().top + scrollY;
      if (window.WYLenis) window.WYLenis.scrollTo(y, { immediate: !smooth }); else scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
    },
    refresh() { place(); wake(); },
    wake: () => wake(),
  };
  window.WYFooterTrophy = api;

  let started = false;
  const io = new IntersectionObserver((es) => {
    if (!started && es.some((e) => e.isIntersecting)) { started = true; io.disconnect(); start().catch((e) => { console.warn('[footer-trophy]', e); box.remove(); stats.state = 'error'; }); }
  }, { rootMargin: '150% 0px' });
  io.observe(root);

  async function start() {
    const [T, { GLTFLoader }] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js')]);
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;   // = neutralTM trong shader ghép của cúp hero
    box.appendChild(renderer.domElement);

    /* ---- cảnh INOX: y hệt lớp inox của cúp hero ---- */
    const scene = new T.Scene();
    const studio = studioEnv(T, renderer);
    studio.update(HP()); scene.environment = studio.texture;
    scene.add(new T.HemisphereLight('#ffffff', '#0b0b0b', .25));
    const key = new T.DirectionalLight('#ffffff', 2.4), KEY_POS = new T.Vector3(-6, 9, 8); key.position.copy(KEY_POS); scene.add(key);
    const inoxMat = silhouetteSafe(new T.MeshPhysicalMaterial({ name: 'Cúp footer · inox', color: '#cfd4da', metalness: 1, roughness: .2, clearcoat: .35, clearcoatRoughness: .06 }));   // gờ sau không loé thành viền trắng ở đường bao (P.backDim)
    const printMat = new T.MeshPhysicalMaterial({ name: 'Cúp footer · in', metalness: 0, roughness: .55 });

    const gltf = await new GLTFLoader().loadAsync(new URL(model, location.href).href);
    const obj = gltf.scene;
    obj.updateMatrixWorld(true);
    // tâm hình về gốc, trục dài = Y
    const bb = new T.Box3().setFromObject(obj), size = bb.getSize(new T.Vector3()), ctr = bb.getCenter(new T.Vector3());
    obj.position.sub(ctr); obj.updateMatrixWorld(true);
    const H = size.y;
    // vật liệu + làm mịn pháp tuyến như lớp inox cúp hero (mặt quay ra sau = -z của cúp)
    const smoothers = [];
    obj.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return;
      const isPrint = /print/i.test(o.material?.name || '') || /print/i.test(o.name);
      o.material = isPrint ? printMat : inoxMat;
      if (isPrint) return;
      if (o.geometry.index) o.geometry = o.geometry.toNonIndexed();
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      const f = new T.Vector3(0, 0, 1).applyMatrix3(new T.Matrix3().getNormalMatrix(o.matrixWorld).transpose()).normalize();
      smoothers.push(normalSmoother(o.geometry, f.toArray()));
    });

    // tilt (nghiêng chéo trên màn, quanh trục nhìn) → pose (cúi về camera) → spin (quanh trục dài) → model
    const view = new T.Vector3(...VIEW).normalize();
    const camX = new T.Vector3(0, 1, 0).cross(view).normalize();
    const tilt = new T.Group(), pose = new T.Group(), spin = new T.Group();
    scene.add(tilt); tilt.add(pose); pose.add(spin); spin.add(obj);
    const camera = new T.PerspectiveCamera(HERO_FOV, 1, .05, 100);
    const envE = new T.Euler(), envQ = new T.Quaternion(), yawQ = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);

    let lookKey = '', dirty = true;
    const applyLook = () => {   // đồng bộ chất liệu / đèn từ cúp hero (chỉ làm lại khi có số đổi)
      const h = HP();
      if (studio.pending(h)) { studio.update(h); scene.environment = studio.texture; dirty = true; }
      const k = [h.inoxColor, h.inoxRoughness, h.inoxClearcoat, h.inoxEnv, h.inoxKey, h.inoxExposure, h.smoothInox, h.smoothBack, h.backDim, P.printColor, P.printRough].join('|');
      if (k === lookKey) return;
      lookKey = k;
      inoxMat.color.set(h.inoxColor); inoxMat.roughness = h.inoxRoughness; inoxMat.clearcoat = h.inoxClearcoat;
      inoxMat.userData.wyBackDim.value = Math.min(1, Math.max(0, +(h.backDim ?? TROPHY_PRESET.backDim) || 0));   // che sáng gờ sau (uniform chung với cúp hero)
      scene.environmentIntensity = h.inoxEnv; key.intensity = h.inoxKey;
      renderer.toneMappingExposure = h.inoxExposure;
      for (const f of smoothers) f(h.smoothInox, h.smoothBack);
      printMat.color.set(P.printColor); printMat.roughness = P.printRough;
      dirty = true;
    };

    // khung canvas vuông, cạnh = cao ảnh demo × --ft-pad × tỷ lệ → cao cúp = fill × cao ảnh demo × tỷ lệ.
    // Khung này to hơn footer nhiều (màn 2048px: ~1730px vuông) mà footer (.frame overflow hidden) cắt hết phần tràn → chỉ VẼ phần
    // khung nằm trong footer: canvas đặt đúng vùng đó, camera.setViewOffset lấy đúng mảnh tương ứng của khung hình (hình không đổi).
    // Thêm trần tổng điểm ảnh FT_PX (màn mật độ cao thì hạ tỉ lệ điểm ảnh) — WebGL inox có lớp phủ bóng + khử răng cưa khá nặng
    let fitKey = '';
    const FT_PX = 3.2e6;
    const fit = () => {
      const r = box.getBoundingClientRect(), f = root.getBoundingClientRect();
      const W = Math.max(1, Math.round(r.width)), Hpx = Math.max(1, Math.round(r.height));
      const cl = (v, a) => Math.max(0, Math.min(a, v));
      const x0 = cl(Math.floor(f.left - r.left), W), y0 = cl(Math.floor(f.top - r.top), Hpx);
      const cw = Math.max(1, cl(Math.ceil(f.right - r.left), W) - x0), ch = Math.max(1, cl(Math.ceil(f.bottom - r.top), Hpx) - y0);
      const pad = parseFloat(getComputedStyle(box).getPropertyValue('--ft-pad')) || 1.18;
      const pr = Math.min(2, devicePixelRatio || 1, Math.sqrt(FT_PX / (cw * ch)));
      renderer.setPixelRatio(pr); renderer.setSize(cw, ch, false);
      Object.assign(renderer.domElement.style, { position: 'absolute', left: x0 + 'px', top: y0 + 'px', width: cw + 'px', height: ch + 'px' });
      camera.aspect = W / Hpx;
      camera.setViewOffset(W, Hpx, x0, y0, cw, ch);
      const dist = H / (P.fill / pad) / (2 * Math.tan(HERO_FOV * DEG / 2));
      camera.position.copy(view).multiplyScalar(dist); camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      Object.assign(stats, { w: W, h: Hpx, pr, crop: [x0, y0, cw, ch] });
      dirty = true;
    };
    { const ro = new ResizeObserver(() => { fitKey = ''; wake(); }); ro.observe(box); ro.observe(root); }

    // ---- tương tác: kéo xoay quanh trục dài ------------------------------------------------------------------------------
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const hit = (e) => {
      const r = renderer.domElement.getBoundingClientRect();   // canvas = mảnh khung trong footer (camera đã setViewOffset theo mảnh này)
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObject(obj, true).length > 0;
    };
    let ang = 0, vel = 0, drag = null, idle = 99, hover = false;
    root.addEventListener('pointerdown', (e) => {
      if (e.button || e.target.closest('a,button,input,label,[role=button]') || !hit(e)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), lock: e.pointerType !== 'touch' };
      if (drag.lock) { e.preventDefault(); root.setPointerCapture?.(e.pointerId); }
      vel = 0; box.classList.add('is-drag'); wake();
    });
    root.addEventListener('pointermove', (e) => {
      if (!drag) {
        if (e.pointerType === 'mouse') { const h = hit(e); if (h !== hover) { hover = h; root.classList.toggle('is-trophy-hover', h); } }
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.lock) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; if (Math.abs(dy) > Math.abs(dx)) { end(); return; } drag.lock = true; }
      const now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
      const d = dx * P.dragSpeed * DEG, max = P.maxSpin * 2 * Math.PI;
      ang += d; vel = Math.max(-max, Math.min(max, vel * .5 + (d / dt) * .5));
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now; idle = 0; wake();
    });
    const end = () => { if (!drag) return; if (performance.now() - drag.t > 100) vel = 0; drag = null; idle = 0; box.classList.remove('is-drag'); wake(); };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
    root.addEventListener('pointerleave', () => { if (hover) { hover = false; root.classList.remove('is-trophy-hover'); } });

    // ---- vòng vẽ -------------------------------------------------------------------------------------------------------
    let visible = true, raf = 0, last = performance.now(), pKey = '', drawnAt = 0;
    const t0 = last;
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }, { rootMargin: '10% 0px' }).observe(root);
    wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const TAU = 2 * Math.PI, off = () => Math.abs(ang - Math.round(ang / TAU) * TAU);
    function frame(now) {
      raf = 0;
      const c0 = performance.now();
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000, still = reduce.matches, mob = mobMQ.matches;
      const k = JSON.stringify(P) + mob;
      if (k !== pKey) { pKey = k; place(); fitKey = ''; dirty = true; }
      if (!fitKey) { fitKey = '1'; fit(); }
      applyLook();
      if (!drag) {
        ang += vel * dt; vel *= Math.exp(-P.friction * dt);
        if (Math.abs(vel) < .02) vel = 0;
        idle += dt;
        if (idle > P.returnDelay && !vel) {
          const home = Math.round(ang / TAU) * TAU;     // về tư thế gốc ở vòng gần nhất
          ang += (home - ang) * (1 - Math.exp(-P.returnRate * dt));
          if (Math.abs(home - ang) < 1e-4) ang = home;
        }
      }
      tilt.setRotationFromAxisAngle(view, -(mob ? P.tiltMobile : P.tilt) * DEG);
      // studio + đèn nghiêng CÙNG cúp (quanh trục nhìn) → mặt cúp bắt sáng y như cúp hero, chỉ là cả khung hình xoay chéo
      // + quay theo nửa độ lệch yaw so với cúp hero (góc phản xạ) → ở tư thế nghỉ mặt trước bắt đúng tấm hắt trước như cúp hero (bạc xám);
      //   kéo xoay / lắc thì studio đứng yên → mép loé, vệt màu quét qua như cúp hero
      envQ.setFromAxisAngle(camX, P.pitch * DEG).multiply(yawQ.setFromAxisAngle(Y, .5 * (P.yaw - HP().yaw) * DEG * P.matchHero)).premultiply(tilt.quaternion);
      envE.setFromQuaternion(envQ, 'XYZ'); scene.environmentRotation.set(envE.x, envE.y, envE.z, 'ZYX');   // three đảo góc từng trục (không đảo thứ tự) → khai báo ZYX để ra đúng phép xoay ngược key.position.copy(KEY_POS).applyQuaternion(envQ);
      tilt.position.set(0, still ? 0 : Math.sin(t * P.floatRate) * P.float * H, 0);
      pose.setRotationFromAxisAngle(camX, P.pitch * DEG);
      spin.rotation.y = P.yaw * DEG + ang + (still ? 0 : Math.sin(t * P.swingRate) * P.swing * DEG);
      const spinning = vel || (idle > P.returnDelay && off() > 1e-4);
      const lively = drag || spinning || dirty;
      // chỉ lơ lửng / lắc nhẹ (chậm, ≤ ~20px/s) → vẽ ~30 khung/giây là đủ mượt, đỡ nửa tải GPU lúc người xem đang cuộn trang.
      // Kéo xoay / quán tính / đổi thông số → vẽ mọi khung
      if (lively || now - drawnAt > 1000 / 30 - 4) { renderer.render(scene, camera); drawnAt = now; }
      if (!root.classList.contains('is-3d')) root.classList.add('is-3d');
      const moving = !still || lively;
      dirty = false;
      stats.fps = stats.at ? stats.fps * .9 + .1 * (1000 / Math.max(1, now - stats.at)) : 60;
      Object.assign(stats, { at: now, ms: performance.now() - c0, mobile: mob, ready: true, state: drag ? 'drag' : spinning ? 'spin' : still ? 'still' : 'float' });
      if (visible && moving) raf = requestAnimationFrame(frame);
    }
    reduce.addEventListener?.('change', wake);
    mobMQ.addEventListener?.('change', wake);
    // chất liệu cúp hero đổi lúc footer đang đứng yên (giảm chuyển động) → vẫn cập nhật
    setInterval(() => { if (visible && !raf) wake(); }, 500);
    wake();
    return true;
  }
  return api;
}
