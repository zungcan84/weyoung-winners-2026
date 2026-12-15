/*! hero-trophy/hero-trophy.js — HERO CÚP WeYoung Winner 26 (dark theme)
 *
 *  Cúp ở chính giữa hero, mặc định là INOX. Rê chuột qua cúp → lớp cúp thứ 2 mang chất liệu "xuyên sáng & phát quang" của con ngựa
 *  (ngua-3d/ngua.js = vật liệu logo trong KV, ảnh tham chiếu 1) loang ra quanh con trỏ: mép loang méo như chất lỏng, khúc xạ như qua
 *  thấu kính, quang sai màu (RGB split) tách viền hình thành dải cầu vồng như qua lăng kính, trên quầng sáng trắng tương phản cao (ảnh 2).
 *
 *  Cách dựng (mỗi khung):
 *    1. cảnh INOX → rtInox (MSAA, HDR): môi trường studio tối có softbox, thép đánh bóng. Luôn vẽ.
 *    2. cảnh NGỰA → rtGlow (MSAA, HDR) + quầng sáng: CHÉP NGUYÊN vật liệu, đèn, môi trường, bloom của ngua-3d. Chỉ vẽ khi đang có vết loang.
 *    3. mô phỏng vết loang (ping-pong ~⅓ độ phân giải): R = độ phủ, G = năng lượng (tốc độ rê). Trôi theo nhiễu xoáy, lan, phai dần.
 *    4. ghép: ngoài vết = inox; trong vết = cúp chất liệu ngựa trên nền trắng; méo theo độ dốc vết + nhiễu; quang sai 9 mẫu phổ màu.
 *  2 lớp dùng CHUNG 1 hình khối (GLB) và chung 1 nhịp lơ lửng / nghiêng, nên luôn khớp nhau tuyệt đối.
 *
 *  Dùng (trang cần importmap "three" + "three/addons/" bản r170; file này không import tĩnh three nên chữ vẫn chạy nếu 3D lỗi):
 *    import { initHeroNav, initHeroText, initTrophyHero } from './hero-trophy.js';
 *    initHeroNav('#hnav');   // nav pill ☰ · avatar (màng goo)
 *    initTopBar('#wytop');    // cụm trên cố định (logo Wy26 + nav): đổi theme theo nền
 *    initBottomBar('#wybar'); // thanh dưới cố định: logo · Cuộn xuống · bản quyền (đổi theme theo nền)
 *    const words = initHeroWords('#hero-trophy');   // chữ động WeYoung · Winners 2 bên cúp (preset assets/data/type-weyoung.json · type-winners.json)
 *    const hero = initTrophyHero({ el: '#hero-trophy', model: 'assets/models/trophy-hero.glb', introAfter: words.typed,
 *                                  params: { …ghi đè TROPHY_PRESET } });
 *    hero.finally(() => words.play(hero));   // WeYoung gõ → cúp tự quét → Winners gõ
 *  Đổi model: chỉ cần thay file GLB (chỉ lấy HÌNH KHỐI, tự đặt tâm + co giãn bằng cỡ con ngựa KV). Vật liệu luôn là bộ của trang
 *  (inox preset + chất liệu ngựa), bỏ qua vật liệu trong GLB; muốn dùng vật liệu kim loại gốc của GLB thì truyền glbMaterial: true.
 *  URL: ?lite = giảm chất lượng · ?intro=0 = bỏ lượt quét mở màn · ?reveal=x,y = ghim vết loang ở (x, y) 0..1 (để chụp hình)
 */

const DEG = Math.PI / 180;
const MIN_FRAME_MS = 10;
const KV_SCALE = .72;                                         // KV: mesh con ngựa nhân .72
const HORSE_DIAG = Math.hypot(4.181797, 2.696126) / KV_SCALE; // đường chéo mặt XY của con ngựa trước khi nhân .72 (ngua-weyoung.glb)

/* Thông số mặc định. Đổi số ở đây = đổi hero (hoặc truyền opts.params). */
export const TROPHY_PRESET = {
  // ---- Tương tác · Kích hoạt. hoverArea: 'object' = chỉ khi con trỏ nằm trên cúp (raycast) · 'hero' = rê ở đâu trong hero cũng loang
  //      hoverGrace (ms): lọt khe hở của cúp ngắn hơn chừng này vẫn tính là đang rê · touchHold (ms): điện thoại nhấc tay bao lâu thì thả
  hoverArea: 'object', hoverGrace: 220, touchHold: 600,
  // ---- Tương tác · Nghiêng theo con trỏ (độ) · follow: độ bám (1/s) · calm: bớt lắc tự do khi đang rê (0..1)
  tiltYaw: 25, tiltPitch: 14, follow: 4.1, calm: .7,
  // ---- Tương tác · Chuyển động nền (như KV). Nhịp thực = speed × (.35 + energy × 1.3) · yaw: góc quay sẵn (độ)
  speed: .95, energy: .74, float: .195, floatRate: .54, swing: .3, swingRate: .28, yaw: -5.1,
  // ---- Tương tác · Lượt quét tự động lúc mở màn (giây) — cho người xem biết cúp có lớp bên trong.
  //      introDelay: chờ sau opts.introAfter (trang chủ: chữ "WeYoung" gõ xong) · quét xong (hoặc bỏ quét) → hero báo 'ht:intro-end'
  //      introDur: thời gian quét THẬT (đếm theo đồng hồ, máy chậm / rớt khung vẫn quét xong đúng hạn, không bị kéo dài)
  intro: true, introDelay: .2, introDur: 1.6, introWave: .2,
  // ---- Vết loang · Kích thước (radius: phần chiều cao hero). Dừng yên thì nở thêm grow lần sau growTime giây; shrink: co nhanh gấp mấy lần nở
  radius: .13, grow: 1.27, growTime: 1.35, shrink: 2,
  // ---- Vết loang · Hình dạng mép (edgeScale: px CSS)
  threshold: .38, edgeWidth: .035, edgeNoise: .25, edgeScale: 150, wobble: .6, softness: 1,
  // ---- Vết loang · Trôi & phai (fade: độ phủ mất đi mỗi giây)
  swirl: .56, diffuse: 26, fade: .62,
  // ---- Vết loang · Chuyển lớp: inox tối đi khi đang loang → quầng trắng nổi hơn
  revealIn: 5, inoxDim: .22,
  // ---- Vết loang · Vết loang trên nền: rê chuột ra NỀN (ngoài cúp) cũng loang, màu tối gần nền, mờ hơn — không kéo lớp ngựa / bloom
  //      nên gần như không tốn thêm. bgStain: độ đậm (0 = tắt) · bgEdge: độ sáng viền · bgRadius: × bán kính vết trên cúp · bgFade: /s
  bgStain: .7, bgColor: '#113322', bgEdge: .3, bgRadius: .57, bgFade: .8,
  // bgIdle: chuột đứng yên quá bao nhiêu giây thì thôi đóng dấu vết nền (vết cũ tự phai) → đứng yên không còn đốm tròn, rê mới có vệt
  bgIdle: .12,
  // ---- Vết loang · Nối cúp ↔ nền: con trỏ đi từ cúp ra nền (và ngược lại) thì 2 vết hoà dần vào nhau, không đứt đoạn.
  //      blendOut / blendIn (giây): vết cúp thuôn nhỏ dần thành vết nền / vết nền nhường chỗ cho vết cúp · blend: độ hoà ở chỗ nối
  //      (mép vết cúp mềm ra, đầu vết nền nhuộm dần sang màu rìa quầng sáng)
  blend: .8, blendIn: .12, blendOut: .45,
  // ---- Quang học · Quang sai màu (px CSS) · dispersionEdge: mép vết tách màu bằng mấy phần bên trong
  dispersion: 16, dispersionEdge: .5,
  // ---- Quang học · Méo & khúc xạ · lensFollow: tâm thấu kính bám con trỏ (1/s)
  warp: 1.6, refract: 1.6, zoom: .045, lensFollow: 12,
  // ---- Quang học · Quầng sáng trắng (bloomVeil: quầng xanh phủ lên nền trắng; 1 = y như ngua-3d trên nền sáng)
  lensOpacity: 1, lensWhite: '#ffffff', lensTint: '#cdf5d6', bloomVeil: .64, streak: 0,
  // ---- Quang học · Viền tối khúc xạ quanh hình cúp trên nền trắng (0 = tắt; rimWidth: px CSS)
  rim: 0, rimWidth: 2,
  // ---- Chất liệu · Bề mặt khối: làm mịn pháp tuyến (độ). GLB dùng pháp tuyến phẳng → inox bóng chia sọc theo từng mặt nhỏ trên thành cong / gờ vát.
  //      Mặt lệch nhau dưới góc này được làm mịn, góc gãy hơn giữ sắc. 0 = giữ nguyên file (lớp lộ ra để 0 = như KV ngua-3d)
  //      smoothBack: làm mịn cả các mặt quay về phía sau (gờ bo sau đổ bóng liền, không chia sọc). Tắt: gờ sau giữ pháp tuyến của file
  //      backDim: che sáng gờ sau — gờ bo phía sau chỉ lộ 1 lát mỏng ở đường bao; làm mịn thì lát đó bắt softbox thành nét viền trắng
  //      mảnh, răng cưa. Giảm phản chiếu trên các mặt phía sau khi nhìn xiên (0 = phản chiếu đủ, có viền; 1 = tối hẳn, đường bao sạch)
  smoothInox: 89, smoothGlow: 48, smoothBack: true, backDim: .9,
  //      edgeRound: độ mềm mép = bán kính gờ bo quanh mặt trước / sau (% bề ngang cúp). Nắn lại gờ bo có sẵn trong GLB (file hiện tại ≈ 1.2%:
  //      quá nhỏ → inox gương dồn cả studio vào vài px, trông như rãnh khắc). Lớn = mép tròn mềm, phản chiếu trải rộng; nhỏ = mép sắc.
  //      0 = giữ đúng file. Model hiện tại: quá ~3% thì chỗ mảnh nhất (vòng quanh lỗ mắt, khe miệng) bắt đầu tự cắt nhau
  edgeRound: 1.5,
  //      cornerRound: bo góc trong = bán kính bo các góc LÕM trên đường viền cúp (% bề ngang): đỉnh 3 rãnh giữa các chân, khe miệng, khe đuôi,
  //      đáy chữ V giữa bờm… (file để vuông / nhọn). Dựng lại khối từ đường viền của file, góc lồi giữ nguyên. 0 = giữ đúng file.
  //      Rãnh chân hẹp nên quá ~2% thì cung không to thêm (tự giới hạn để 2 cung kề nhau không chồng lên nhau)
  cornerRound: .3,
  // ---- Chất liệu · INOX. GLB đã có vật liệu kim loại (metalness ≥ .5) thì giữ nguyên vật liệu đó, bỏ qua màu / nhám / lớp phủ
  inoxColor: '#cfd4da', inoxRoughness: .26, inoxClearcoat: .33, inoxEnv: 1.01, inoxKey: 2.3, inoxExposure: .81,
  // ---- Chất liệu · Vệt màu phản chiếu: 2 dải đèn màu trong studio của inox — mặt bên cúp xoay về phía đó thì loé màu (K: cường độ, 0 = tắt)
  accentBlue: '#18e265', accentBlueK: 1.8, accentGreen: '#18e265', accentGreenK: 5.4,
  // ---- Chất liệu · LỚP LỘ RA = chất liệu con ngựa NGUA_PRESET (ngua-3d/ngua.js) = preset KV
  green: '#0ce45b', blue: '#dcebe9', logoFlowGreen: '#0ce45b', logoFlowBlue: '#001e57',
  logoGlow: 6, logoScatter: 1.1, logoDensity: 3.6, logoPearl: .63, glowExposure: .94,
  logoFlowSpeed: 1.16, logoFlowScale: 2.37, logoFlowBlend: .85, logoFlowSoftness: 1, logoFlowDepth: 1.25,
  bloomStrength: .06, bloomRadius: 0, bloomThreshold: 4,
  // ---- Bố cục · máy tính (> 760px, màn ngang): cúp lúc mới hiện (tư thế nghỉ) rộng đúng fitCols cột của lưới 12 cột (lề --edge, khe --gut),
  //      canh giữa hero; fitH: chiều cao tối đa (phần cao hero) — màn quá thấp thì cúp nhỏ lại theo chiều cao.
  //      Điện thoại ≤ 760px / màn dọc: theo tỉ lệ hero (fit*Mobile), rồi × scaleMobile (phóng / thu thẳng, luôn có tác dụng) · pitch: cả cụm ngả về trước (độ, KV = 8)
  fitCols: 4, fitH: .45, fitHMobile: .41, fitWMobile: .87, liftMobile: .03, scaleMobile: .79, pitch: 17.5,
  // ---- Bố cục · chữ WeYoung · Winners trên điện thoại: chỉnh TÁCH khỏi cúp (initHeroWords đọc). wordSizeMobile: cao ô chữ × rộng hero ·
  //      wordTopMobile / wordBotMobile: tâm dọc nét chữ "WeYoung" / "Winners" × cao hero (0 = mép trên) · wordXMobile: dời ngang × rộng hero
  wordSizeMobile: .1287, wordTopMobile: .208, wordBotMobile: .729, wordXMobile: 0,
};

/* =====================================================================================================================
   VẬT LIỆU NGỰA — CHÉP NGUYÊN từ ngua-3d/ngua.js (fluidGLSL, thicknessField, createLogoOptics). Không sửa shader.
   ===================================================================================================================== */
const fluidGLSL = `
  uniform float uFluidTime,uFluidScale,uFluidBlend,uFluidSoftness,uFluidDepth;
  uniform vec3 uFluidGreen,uFluidBlue;
  float fluidHash(vec3 p){
    p=fract(p*.3183099+vec3(.17,.31,.49));p*=17.;
    return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
  }
  float fluidNoise(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(fluidHash(i),fluidHash(i+vec3(1,0,0)),f.x),
      mix(fluidHash(i+vec3(0,1,0)),fluidHash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(fluidHash(i+vec3(0,0,1)),fluidHash(i+vec3(1,0,1)),f.x),
      mix(fluidHash(i+vec3(0,1,1)),fluidHash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  vec3 fluidLayer(vec3 p){
    float t=uFluidTime;
    p*=uFluidScale*.74;
    vec3 warp=vec3(sin(p.y*1.2+t*.36),sin(p.x*.85-p.z*.7-t*.27),cos(p.x*.7+p.y*.8+t*.23));
    p+=warp*.6;
    float eddy=fluidNoise(p*.85+vec3(t*.11,-t*.08,t*.065));
    float swell=sin(p.y*1.2+p.x*.55-t*.38+(eddy-.5)*3.1)*.5+.5;
    float blend=smoothstep(.5-uFluidSoftness*.42,.5+uFluidSoftness*.42,swell);
    vec3 deep=mix(uFluidBlue*.42,uFluidBlue,eddy*.7+.3);
    vec3 bright=mix(uFluidGreen*.6,uFluidGreen,fluidNoise(p*.65-vec3(t*.07,0,t*.09)));
    return mix(deep,bright,blend);
  }
  vec3 fluidVolume(vec3 p,vec3 viewDirection){
    vec3 integrated=vec3(0.);
    for(int layer=0;layer<4;layer++){
      float depth=(float(layer)+.5)*.25*uFluidDepth;
      integrated+=fluidLayer(p-viewDirection*depth)*.25;
    }
    return integrated;
  }
`;

function thicknessField(T, geometry) {
  geometry.computeBoundingBox(); const bounds = geometry.boundingBox;
  const size = 256, canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#fff';
  const position = geometry.attributes.position, index = geometry.index;
  const sx = bounds.max.x - bounds.min.x, sy = bounds.max.y - bounds.min.y;
  const count = index ? index.count : position.count;
  for (let i = 0; i < count; i += 3) {
    ctx.beginPath();
    for (let j = 0; j < 3; j++) {
      const n = index ? index.getX(i + j) : i + j;
      const x = (position.getX(n) - bounds.min.x) / sx * (size - 4) + 2, y = (1 - (position.getY(n) - bounds.min.y) / sy) * (size - 4) + 2;
      if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }
  const pixels = ctx.getImageData(0, 0, size, size).data, dist = new Float32Array(size * size);
  for (let i = 0; i < dist.length; i++) dist[i] = pixels[i * 4 + 3] > 127 ? size : 0;
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) { const i = y * size + x; dist[i] = Math.min(dist[i], dist[i - 1] + 1, dist[i - size] + 1, dist[i - size - 1] + 1.414, dist[i - size + 1] + 1.414); }
  for (let y = size - 2; y > 0; y--) for (let x = size - 2; x > 0; x--) { const i = y * size + x; dist[i] = Math.min(dist[i], dist[i + 1] + 1, dist[i + size] + 1, dist[i + size + 1] + 1.414, dist[i + size - 1] + 1.414); }
  const data = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data[y * size + x] = Math.round(Math.min(1, dist[(size - 1 - y) * size + x] / 24) * 255);
  const texture = new T.DataTexture(data, size, size, T.RedFormat); texture.minFilter = T.LinearFilter; texture.magFilter = T.LinearFilter; texture.needsUpdate = true;
  return { texture, min: new T.Vector2(bounds.min.x, bounds.min.y), size: new T.Vector2(sx, sy), resolution: size };
}

function createLogoOptics(T, geometry, colors) {
  const field = thicknessField(T, geometry);
  const fluid = { uFluidTime: { value: 0 }, uFluidScale: { value: 1 }, uFluidBlend: { value: 1 }, uFluidSoftness: { value: .6 }, uFluidDepth: { value: .75 },
    uFluidGreen: { value: new T.Color('#0ce45b') }, uFluidBlue: { value: new T.Color('#17476a') } };
  const uniforms = { uThickness: { value: field.texture }, uMapMin: { value: field.min }, uMapSize: { value: field.size }, uGreen: { value: colors.green }, uBlue: { value: colors.blue },
    uGlow: { value: 2.8 }, uScatter: { value: 1.1 }, uDensity: { value: 2.3 }, uPearl: { value: .65 }, uPulse: { value: 0 }, uTime: { value: 0 }, ...fluid };
  const material = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .17, metalness: 0, clearcoat: .5, clearcoatRoughness: .14, ior: 1.36, envMapIntensity: .35, specularIntensity: .32 });
  material.name = 'Logo · subsurface glow green/blue';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vSpecimen,vSpecimenView;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSpecimen=position;
        vec3 worldView=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        vSpecimenView=vec3(dot(worldView,normalize(modelMatrix[0].xyz)),dot(worldView,normalize(modelMatrix[1].xyz)),dot(worldView,normalize(modelMatrix[2].xyz)));`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSpecimen,vSpecimenView;
      uniform sampler2D uThickness;
      uniform vec2 uMapMin,uMapSize;
      uniform vec3 uGreen,uBlue;
      uniform float uGlow,uScatter,uDensity,uPearl,uPulse,uTime;
      ${fluidGLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 fieldUV=(vSpecimen.xy-uMapMin)/uMapSize;
        fieldUV=fieldUV*(252./256.)+vec2(2./256.);
        float thickness=texture2D(uThickness,fieldUV).r;
        float gradient=smoothstep(-2.4,2.4,vSpecimen.x);
        vec3 brandColor=mix(uGreen,uBlue,gradient);
        vec3 insideColor=fluidVolume(vSpecimen,normalize(vSpecimenView));
        brandColor=mix(brandColor,insideColor,uFluidBlend);
        diffuseColor.rgb=brandColor*(.025+.075*thickness);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float viewCos=abs(dot(normal,normalize(vViewPosition)));
        float rim=pow(1.-viewCos,2.25);
        float through=exp(-thickness*uDensity*2.25);
        float flow=sin(vSpecimen.x*1.45+vSpecimen.y*2.65+rim*4.5+sin(vSpecimen.y*3.1)*.4);
        float pearlBlend=clamp(gradient+flow*uPearl*.32,0.,1.);
        vec3 glowColor=mix(uGreen,uBlue,pearlBlend);
        glowColor=mix(glowColor,mix(insideColor,vec3(.66,.9,.85),.2),uFluidBlend*.7);
        float innerLight=.035+uScatter*(through*1.5+rim*.85);
        totalEmissiveRadiance+=glowColor*uGlow*innerLight*(1.+uPulse*.4);
        totalEmissiveRadiance+=insideColor*uFluidBlend*(.28+uGlow*.35)*(1.-rim*.65);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 scatteringHalf=normalize(directionalLights[0].direction+normal*.18);
          float backlight=pow(saturate(dot(normalize(vViewPosition),-scatteringHalf)),2.5);
          reflectedLight.directDiffuse+=brandColor*directionalLights[0].color*
            (backlight+.12)*exp(-thickness*uDensity)*uScatter*.32;
        #endif`);
  };
  material.customProgramCacheKey = () => 'weyoung-subsurface-fluid-v2';
  return { material, uniforms, field };
}

/* =====================================================================================================================
   SHADER: vết loang + ghép lớp
   ===================================================================================================================== */
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}`;

/* Vết loang: trôi theo trường xoáy (curl noise) → lan nhẹ → phai tuyến tính (giữ lõi đặc lâu, mép co dần) → đóng dấu con trỏ (đoạn thẳng
   từ vị trí trước tới vị trí hiện tại, bán kính gợn theo nhiễu → mép như mực loang). R = độ phủ, G = năng lượng (phai nhanh hơn),
   B = vết loang trên NỀN (con trỏ ở ngoài cúp) — cùng trôi / lan, phai theo uFadeBg. */
const SIM_FS = `
uniform sampler2D tPrev;
uniform vec2 uTexel,uA,uB;
uniform float uAspect,uDt,uTime,uRadius,uSplat,uEnergy,uFade,uSwirl,uDiffuse,uWobble,uSoft,uSplatBg,uRadiusBg,uFadeBg;
varying vec2 vUv;
${NOISE}
vec2 curl(vec2 p){const float e=.12;
  return vec2(vnoise(p+vec2(0.,e))-vnoise(p-vec2(0.,e)),vnoise(p-vec2(e,0.))-vnoise(p+vec2(e,0.)))/(2.*e);}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.);return length(pa-ba*h);}
void main(){
  vec2 asp=vec2(uAspect,1.),p=vUv*asp;
  vec2 flow=(curl(p*2.4+vec2(uTime*.07,-uTime*.05))+.55*curl(p*5.1-vec2(uTime*.12,uTime*.05)))*uSwirl*.1;
  vec2 src=vUv-flow/asp*uDt;
  vec4 c=texture2D(tPrev,src);
  vec4 nb=.25*(texture2D(tPrev,src+vec2(uTexel.x,0.))+texture2D(tPrev,src-vec2(uTexel.x,0.))
              +texture2D(tPrev,src+vec2(0.,uTexel.y))+texture2D(tPrev,src-vec2(0.,uTexel.y)));
  c=mix(c,nb,clamp(uDt*uDiffuse,0.,1.));
  c.r=max(c.r-uDt*uFade,0.);
  c.b=max(c.b-uDt*uFadeBg,0.);
  c.g*=exp(-uDt*3.);
  if(uSplat>0.||uSplatBg>0.){
    float d=seg(p,uA*asp,uB*asp);
    float w=vnoise(p*6.+uTime*.8)*.62+vnoise(p*15.-uTime*1.3)*.38;
    float wob=1.-uWobble*.5+uWobble*w;
    if(uSplat>0.){
      float r=uRadius*wob;
      float s=(1.-smoothstep(r*(1.-uSoft),r,d))*uSplat;
      c.r=max(c.r,s);
      c.g=max(c.g,s*uEnergy);
    }
    if(uSplatBg>0.){
      float r=uRadiusBg*wob;
      c.b=max(c.b,(1.-smoothstep(r*(1.-uSoft),r,d))*uSplatBg);
    }
  }
  gl_FragColor=vec4(c.rgb,1.);
}`;

/* Ghép: mọi màu tính trong không gian sRGB đã tone-map, đúng như ngua-3d (OutputPass → alpha = max(alpha, độ sáng) → trình duyệt
   phủ lên nền). Ngoài vết loang: chỉ inox, sắc nét. Trong vết: méo (khúc xạ theo độ dốc vết + nhiễu chảy + phóng nhẹ như thấu kính),
   rồi lấy TAPS mẫu lệch dần theo hướng toả ra từ tâm con trỏ, mỗi mẫu nhân 1 trọng số phổ (đỏ → vàng → lục → lam) = quang sai lăng kính. */
const COMP_FS = `
uniform sampler2D tInox,tGlow,tBloom,tMask;
uniform vec2 uRes,uMaskTexel,uLens;
uniform float uPR,uTime,uExpInox,uExpGlow,uReveal,uLensR,uDisp,uWarp,uRefract,uZoom,uThresh,uLensOp,uStreak,uVeil,uRim,uRimLod;
uniform float uEdgeNoise,uEdgeScale,uEdgeW,uDispEdge,uView,uBgOn,uBgOp,uBgEdge,uBlend;
uniform vec3 uLensWhite,uLensTint,uBgCol;
varying vec2 vUv;
${NOISE}
/* vết loang trên nền (kênh B): cùng kiểu mép gợn như vết trên cúp nhưng chỉ là 1 lớp màu tối gần nền + viền sáng nhẹ ở mép,
   không méo / quang sai / quầng trắng → độ tương phản thấp, rẻ (1 lần nhiễu / điểm ảnh). Trả màu đã nhân alpha.
   Nối với vết cúp: chỗ còn đuôi kênh R (dưới ngưỡng, ngay sát vết cúp) thì vết nền sáng + đặc dần lên, nhuộm sang màu rìa quầng
   → từ quầng trắng chuyển liền sang vệt tối, không có ranh giới cứng. */
vec4 bgAt(vec2 uv,vec4 mk){
  if(uBgOn<.5||mk.b<.003)return vec4(0.);
  float v=mk.b+(vnoise(uv*uRes/(uEdgeScale*uPR)+vec2(7.3-uTime*.2,uTime*.17))-.5)*uEdgeNoise;
  float w=uEdgeW*1.3+.008;
  float m=smoothstep(uThresh-w,uThresh+w,v);
  float rim=exp(-(v-uThresh)*(v-uThresh)/(w*w*2.))*uBgEdge;
  float k=smoothstep(.015,uThresh+uEdgeW,mk.r)*uBlend;
  float a=clamp(m*mix(uBgOp*(.8+.2*smoothstep(uThresh,1.,v)),1.,k*.85)+rim*.4*(1.-k),0.,1.);
  vec3 c=mix(uBgCol,min(uBgCol*1.9+.03,vec3(1.)),clamp(rim*1.4,0.,1.));
  c=mix(c,uLensTint,k*.9);
  return vec4(c*a,a);
}
vec3 neutralTM(vec3 color,float exposure){
  const float S=.76,D=.15;
  color*=exposure;
  float x=min(color.r,min(color.g,color.b));
  float off=x<.08?x-6.25*x*x:.04;
  color-=off;
  float peak=max(color.r,max(color.g,color.b));
  if(peak<S)return color;
  float d=1.-S,np=1.-d*d/(peak+d-S);
  color*=np/peak;
  return mix(color,vec3(np),1.-1./(D*(peak-np)+1.));
}
vec3 srgb(vec3 c){c=clamp(c,0.,1.);return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
vec3 hue(float t){return clamp(vec3(abs(t*6.-3.)-1.,2.-abs(t*6.-2.),2.-abs(t*6.-4.)),0.,1.);}
/* trọng số phổ hẹp → 3 bản hình đỏ / lục / lam tách rõ, giữa có vàng / lơ (RGB split sắc nét như ảnh lăng kính), không thành nhoè */
vec3 spectralW(float t){return max(vec3(1.-abs(t-.06)/.32,1.-abs(t-.5)/.3,1.-abs(t-.94)/.32),0.)+.01;}
vec4 inoxAt(vec2 uv){
  vec4 s=texture2D(tInox,uv);
  if(s.a<1e-4)return vec4(0.);
  return vec4(srgb(neutralTM(s.rgb/s.a,uExpInox))*s.a,s.a);
}
/* streak: vệt lăng kính = 1 đường thẳng chéo qua tâm thấu kính. Bình thường mép vết loang cắt nó thành 1 đoạn ngắn; chế độ xem "Lớp lộ"
   phủ nền sáng cả hero nên truyền 0 (không thì thành sọc dài suốt màn hình) */
vec3 lensAt(vec2 uv,float raw,float streak){
  vec2 d=(uv-uLens)*vec2(uRes.x/uRes.y,1.);
  float R=max(uLensR,1e-3),r=length(d)/R;
  vec3 c=mix(uLensTint,uLensWhite,smoothstep(.2,.55,raw));
  c*=1.-.06*smoothstep(.4,1.6,r);
  float s=dot(d,vec2(.928,.372))/R-.3+.12*sin(uTime*.31);
  return mix(c,hue(clamp(.5+s*3.2,0.,.8)),exp(-s*s*120.)*streak);
}
vec4 revealAt(vec2 uv,float raw,float streak){
  vec4 g=textureLod(tGlow,uv,0.);
  vec3 p=srgb(neutralTM(g.rgb+texture2D(tBloom,uv).rgb,uExpGlow));
  // viền tối khúc xạ: vật trong suốt đặt trên hộp đèn có mép tối (ánh sáng bị bẻ đi) → hình bóng nổi rõ trên nền trắng như ảnh 2;
  // đi qua quang sai bên dưới, viền này tách thành dải cầu vồng. Alpha mờ lấy từ mipmap của rtGlow (rẻ, không cần thêm lượt blur).
  float ab=textureLod(tGlow,uv,uRimLod).a;
  float outer=ab*(1.-g.a),inner=(1.-ab)*g.a;
  p*=1.-uRim*.55*smoothstep(0.,.5,inner);
  // ngua-3d: alpha = max(alpha, độ sáng) → quầng xanh phủ lên nền. uVeil < 1: quầng chỉ phủ nhẹ để nền giữ trắng, tương phản cao
  float a=clamp(max(g.a,max(p.r,max(p.g,p.b))*uVeil),0.,1.);
  vec3 lens=lensAt(uv,raw,streak)*(1.-uRim*smoothstep(0.,.55,outer));
  return vec4(p+lens*uLensOp*(1.-a),a+uLensOp*(1.-a));
}
void main(){
  vec2 uv=vUv;
  vec4 mk=texture2D(tMask,uv);
  // chế độ xem gỡ lỗi: 1 mặt nạ vết loang (trắng = độ phủ, xanh = năng lượng, đỏ = đường mép ở ngưỡng) · 2 chỉ inox · 3 chỉ lớp lộ ra
  if(uView>.5){
    if(uView<1.5){
      vec3 c=inoxAt(uv).rgb*.3+vec3(mk.r)*.8;
      c=mix(c,vec3(.47,.58,1.),clamp(mk.b,0.,1.)*.55);   // tím = vết loang trên nền
      c=mix(c,vec3(.09,.89,.4),clamp(mk.g,0.,1.)*.7);
      float line=1.-smoothstep(0.,fwidth(mk.r)*1.5+1e-4,abs(mk.r-uThresh));
      gl_FragColor=vec4(mix(c,vec3(1.,.24,.3),line*step(.003,mk.r)),1.);return;
    }
    gl_FragColor=uView<2.5?inoxAt(uv):revealAt(uv,1.,0.);return;
  }
  vec4 bg=bgAt(uv,mk);   // nằm DƯỚI cúp và quầng: ghép sau cùng theo alpha còn trống
  if(uReveal<.5||mk.r<.003){vec4 c=inoxAt(uv);gl_FragColor=c+bg*(1.-c.a);return;}
  float asp=uRes.x/uRes.y;
  vec2 ex=vec2(uMaskTexel.x*2.,0.),ey=vec2(0.,uMaskTexel.y*2.);
  vec2 grad=vec2(texture2D(tMask,uv+ex).r-texture2D(tMask,uv-ex).r,texture2D(tMask,uv+ey).r-texture2D(tMask,uv-ey).r);
  float edge=clamp(mk.r*(1.-mk.r)*4.,0.,1.);
  vec2 q=uv*vec2(asp,1.)*3.;
  vec2 fl=vec2(vnoise(q+vec2(uTime*.4,1.7)),vnoise(q+vec2(4.3,-uTime*.33)))-.5;
  vec2 duv=(-grad*uRefract*.03+fl*uWarp*.022*(edge+mk.g*.9+.12))/vec2(asp,1.);
  vec2 base=uv+duv;
  base=uLens+(base-uLens)*(1.-uZoom*smoothstep(.35,1.,mk.r));
  vec2 dpx=(uv-uLens)*uRes;
  float L=length(dpx);
  vec2 dir=L>.5?dpx/L:vec2(.7071);
  float dist=L/(max(uLensR,1e-3)*uRes.y);
  // mép quầng (mk.r quanh ngưỡng) tách màu nhẹ hơn, sâu trong quầng (viền hình cúp) tách màu đủ mạnh
  float amt=uDisp*uPR*(.55+.75*min(dist,1.))*(.75+mk.g*.6)*smoothstep(0.,.25,mk.r)*mix(uDispEdge,1.,smoothstep(uThresh,uThresh+.35,mk.r));
  vec2 stp=dir*amt/uRes;
  float n=(vnoise(uv*uRes/(uEdgeScale*uPR)+vec2(uTime*.25,-uTime*.2))-.5)*uEdgeNoise;
  vec3 acc=vec3(0.),ws=vec3(0.);float aa=0.;
  for(int i=0;i<TAPS;i++){
    float t=float(i)/float(TAPS-1);
    vec2 s=base+stp*(t-.5);
    vec2 rb=texture2D(tMask,s).rb;
    float raw=rb.x;
    // chỗ vết cúp chạm vết nền (kênh B có mặt): mép mềm ra → quầng tan dần vào vệt nền thay vì cắt sắc
    float ew=uEdgeW*(1.+uBlend*3.*smoothstep(.05,.5,rb.y));
    float m=smoothstep(uThresh-ew,uThresh+ew,raw+n);
    vec4 c=inoxAt(s);
    if(m>0.)c=mix(c,revealAt(s,raw,uStreak),m);
    vec3 w=spectralW(t);
    acc+=c.rgb*w;ws+=w;aa+=c.a;
  }
  vec4 o=vec4(min(acc/ws,vec3(1.)),clamp(aa/float(TAPS),0.,1.));
  gl_FragColor=o+bg*(1.-o.a);
}`;

/* =====================================================================================================================
   Hình khối, môi trường
   ===================================================================================================================== */
/* Nạp GLB → gộp mọi mesh thành 1 hình khối (vị trí + pháp tuyến, đã nhân transform), đặt tâm về gốc, co giãn để đường chéo mặt XY bằng
   con ngựa KV (shader dòng màu chảy / chuyển màu xanh tính theo toạ độ vật thể nên cần cùng cỡ). GLB nào cũng dùng được.
   glbMat: true = GLB có vật liệu kim loại thì lớp inox dùng luôn vật liệu đó · mặc định false = chỉ lấy hình, vật liệu giữ bộ của trang
   (file xuất từ Blender không ghi metallicFactor = kim loại 1 theo chuẩn glTF → nếu không chặn, thay file là đổi luôn chất liệu). */
async function loadModel(T, GLTFLoader, url, glbMat = false) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const src = gltf.scene; src.updateMatrixWorld(true);
  const meshes = []; src.traverse((o) => { if (o.isMesh && o.geometry?.attributes?.position) meshes.push(o); });
  if (!meshes.length) throw Error('file GLB không có khối (mesh) nào');
  let total = 0;
  const parts = meshes.map((m) => {
    const g0 = m.geometry, idx = g0.index, pos = g0.attributes.position, nor = g0.attributes.normal;
    const n = idx ? idx.count : pos.count, Pa = new Float32Array(n * 3), Na = nor ? new Float32Array(n * 3) : null;
    for (let i = 0; i < n; i++) {
      const j = idx ? idx.getX(i) : i;
      Pa[i * 3] = pos.getX(j); Pa[i * 3 + 1] = pos.getY(j); Pa[i * 3 + 2] = pos.getZ(j);
      if (Na) { Na[i * 3] = nor.getX(j); Na[i * 3 + 1] = nor.getY(j); Na[i * 3 + 2] = nor.getZ(j); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Pa, 3));
    if (Na) g.setAttribute('normal', new T.BufferAttribute(Na, 3));
    g.applyMatrix4(m.matrixWorld); if (!Na) g.computeVertexNormals();
    total += n; return g;
  });
  const Pm = new Float32Array(total * 3), Nm = new Float32Array(total * 3);
  let o = 0; for (const g of parts) { Pm.set(g.attributes.position.array, o); Nm.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; g.dispose(); }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(Pm, 3)); geometry.setAttribute('normal', new T.BufferAttribute(Nm, 3));
  geometry.computeBoundingBox();
  const c = geometry.boundingBox.getCenter(new T.Vector3()), s = geometry.boundingBox.getSize(new T.Vector3());
  const k = HORSE_DIAG / Math.max(1e-6, Math.hypot(s.x, s.y));
  geometry.translate(-c.x, -c.y, -c.z); geometry.scale(k, k, k);
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  // glbMat + GLB đã có vật liệu kim loại (thép / inox) → giữ nguyên bản gốc cho lớp inox
  const metal = glbMat && meshes.every((m) => [].concat(m.material).every((x) => (x?.metalness ?? 0) >= .5));
  let original = null;
  if (metal) {
    const inner = new T.Group(); inner.position.set(-c.x, -c.y, -c.z); inner.add(src);
    original = new T.Group(); original.add(inner); original.scale.setScalar(k * KV_SCALE); original.name = 'Cúp · vật liệu gốc GLB';
  }
  const names = []; src.traverse((x) => { if (x.name) names.push(x.name); });
  return { geometry, original, metal, meshes: meshes.length, verts: total, names };
}

/* Môi trường của con ngựa = ngua-3d/index.html (RoomEnvironment tối bớt .55, sigma .04) */
function roomEnv(T, renderer, RoomEnvironment) {
  const pmrem = new T.PMREMGenerator(renderer), room = new RoomEnvironment();
  room.traverse((o) => { if (o.material?.isMeshBasicMaterial) o.material.color.multiplyScalar(.55); });
  const tex = pmrem.fromScene(room, .04).texture; room.dispose(); pmrem.dispose();
  return tex;
}

/* Studio tối cho inox: nền gần đen + các softbox HDR. Thép phản chiếu toàn cảnh → mặt cúp xám sáng, mép vát loé trắng,
   2 vệt màu thương hiệu phía sau (xanh lá thấp, xanh tím bên phải) loé dọc mép / mặt bên khi cúp xoay.
   Trả { texture, update(P) }: update dựng lại bản đồ phản chiếu (PMREM) khi màu / cường độ 2 vệt màu đổi, không thì bỏ qua. */
export function studioEnv(T, renderer) {
  const s = new T.Scene(); s.background = new T.Color('#0b0c0d');
  const geo = new T.PlaneGeometry(1, 1), mats = [];
  const add = (w, h, color, k, x, y, z) => {
    const mat = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide }); mats.push(mat);
    const m = new T.Mesh(geo, mat); m.scale.set(w, h, 1); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    return m;
  };
  add(12, 4, '#ffffff', 2.6, 0, 7, 1);      // trần: softbox lớn → mặt vát trên sáng
  add(1.4, 9, '#ffffff', 7, -7, .5, 1.5);   // dải trái
  add(.9, 9, '#ffffff', 4, 7, 0, -1);       // dải viền phải
  // mặt trước cúp (cúp ngả trước 8°) phản chiếu vùng trước-dưới → tấm hắt lớn ở đó quyết định màu thép
  add(18, 10, '#e4e9ee', .62, 0, -2.2, 8.5);// tấm hắt trước-dưới: mặt cúp bạc mờ
  add(10, 3.4, '#e9eef3', .42, 0, 2.4, 8);  // tấm trước-trên (yếu: cúp nghiêng theo chuột không bị trắng bệt)
  add(.8, 12, '#ffffff', 3.4, 3.4, -1.5, 8);  // dải dọc trước-phải → vệt loé quét qua mặt cúp khi xoay
  add(.6, 12, '#ffffff', 2.2, -3.8, -1.5, 8);  // dải dọc trước-trái (yếu hơn)
  add(16, 16, '#1b1e21', 1, 0, -7, 0);      // sàn tối → mặt vát dưới tối
  const green = add(6, .35, '#18e265', 3, -2, -2.4, -6);  // vệt xanh lá (sau, thấp) → viền xanh mảnh ở mép dưới
  const blue = add(.35, 5, '#7993ff', 2.4, 5, 2, -5);     // vệt xanh tím (sau, phải) → mặt bên cúp loé xanh khi xoay
  const pmrem = new T.PMREMGenerator(renderer);
  let rt = null, key = '';
  const keyOf = (P) => `${P.accentGreen}|${P.accentGreenK}|${P.accentBlue}|${P.accentBlueK}`;
  const env = {
    texture: null,
    pending: (P) => keyOf(P) !== key,
    update(P) {
      const k = keyOf(P);
      if (k === key) return false;
      key = k;
      for (const [m, c, i] of [[green, P.accentGreen, P.accentGreenK], [blue, P.accentBlue, P.accentBlueK]]) {
        m.material.color.set(c).multiplyScalar(Math.max(0, i)); m.visible = i > 0;
      }
      const old = rt; rt = pmrem.fromScene(s, .015); env.texture = rt.texture; old?.dispose();
      return true;
    },
    dispose() { rt?.dispose(); pmrem.dispose(); geo.dispose(); mats.forEach((m) => m.dispose()); },
  };
  return env;
}

/* Làm mịn pháp tuyến theo góc gãy (cho hình khối không đánh chỉ số, như GLB hiện tại và ExtrudeGeometry: mỗi tam giác 3 đỉnh riêng).
   File GLB dùng pháp tuyến phẳng → mỗi mặt nhỏ trên thành cong / gờ vát phản chiếu riêng, inox bóng gương thành sọc.
   apply(độ): tại mỗi đỉnh cộng pháp tuyến các mặt cùng vị trí lệch ≤ góc đó so với mặt đang xét, mép gãy hơn giữ sắc; 0 = trả pháp tuyến gốc.
   Trọng số = góc ở đỉnh × diện tích VÙNG ĐỒNG PHẲNG chứa mặt đó (kiểu Weighted Normal của Blender): mặt phẳng lớn (mặt trước/sau,
   đoạn thành thẳng) áp đảo → giữ phẳng tuyệt đối, gờ vát/thành cong (mặt nhỏ) uốn mượt rồi tiếp tuyến vào mặt lớn. Thiếu điều này mặt
   trước bị kéo nghiêng ở mép → tam giác dài của mặt cắt hiện vệt loang sáng/tối (inox soi rất rõ).
   Mặt quay về phía SAU cúp (pháp tuyến ngược hướng `front`) mặc định giữ nguyên pháp tuyến gốc và không tham gia làm mịn: cúp chỉ xoay
   trong khoảng nhìn từ phía trước nên các mặt này chỉ lộ ra đúng ở đường bao; làm mịn chúng thì pháp tuyến trên gờ bo phía sau quét liên
   tục ~20° → phản chiếu cắt ngang softbox → nét viền trắng mảnh chạy quanh hình bóng. apply(độ, true) = làm mịn cả phía sau; viền đó
   do silhouetteSafe xử lý (đọc thuộc tính đỉnh 'wyBack' mà hàm này gắn vào hình: hướng trước ở mặt phía sau, 0 ở mặt khác).
   Bảng nhóm đỉnh + vùng dựng 1 lần (lần đầu cần), mỗi lần đổi góc chỉ tính lại (~vài ms với 70k đỉnh). */
export function normalSmoother(geometry, front = [0, 0, 1]) {
  const nAttr = geometry.attributes.normal, orig = nAttr.array.slice();
  const pos = geometry.attributes.position.array, n = (pos.length / 3) | 0;
  let fu, wgt, group, start, members, isNeedle, cur = '0|false';
  // mặt quay về phía SAU cúp (lệch hơn ~5° khỏi mặt phẳng chứa hướng trước) → thuộc tính đỉnh 'wyBack' cho shader silhouetteSafe
  // che phản chiếu gờ sau: = hướng trước của cúp (toạ độ riêng của mesh) ở mặt sau, (0,0,0) ở mặt khác. Tính ngay (rẻ) để thuộc tính
  // luôn khớp số đỉnh của hình hiện tại
  const isBack = new Uint8Array((n / 3) | 0), backV = new Float32Array(n * 3);
  {
    const fl = Math.hypot(...front) || 1, fx = front[0] / fl, fy = front[1] / fl, fz = front[2] / fl;
    for (let t = 0, a = 0; t < isBack.length; t++, a += 9) {
      const ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2];
      const vx = pos[a + 6] - pos[a], vy = pos[a + 7] - pos[a + 1], vz = pos[a + 8] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const o = x * (orig[a] + orig[a + 3] + orig[a + 6]) + y * (orig[a + 1] + orig[a + 4] + orig[a + 7]) + z * (orig[a + 2] + orig[a + 5] + orig[a + 8]);
      const L = (Math.hypot(x, y, z) || 1) * (o < 0 ? -1 : 1);
      if ((x * fx + y * fy + z * fz) / L < -.08) { isBack[t] = 1; for (let k = a; k < a + 9; k += 3) { backV[k] = fx; backV[k + 1] = fy; backV[k + 2] = fz; } }
    }
    const old = geometry.getAttribute('wyBack');
    if (old && old.count === n && old.itemSize === 3) { old.array.set(backV); old.needsUpdate = true; }
    else geometry.setAttribute('wyBack', new nAttr.constructor(backV, 3));   // cùng lớp BufferAttribute với pháp tuyến (module không giữ THREE)
  }
  function build() {
    const tri = (n / 3) | 0, P = (i, k) => pos[i * 3 + k];
    // 1. nhóm các đỉnh trùng vị trí (CSR: start/members)
    const map = new Map(); group = new Int32Array(n); let gc = 0;
    for (let i = 0; i < n; i++) {
      const k = `${Math.round(P(i, 0) * 1e5)},${Math.round(P(i, 1) * 1e5)},${Math.round(P(i, 2) * 1e5)}`;
      let g = map.get(k); if (g === undefined) { g = gc++; map.set(k, g); } group[i] = g;
    }
    start = new Int32Array(gc + 1); for (let i = 0; i < n; i++) start[group[i] + 1]++;
    for (let g = 0; g < gc; g++) start[g + 1] += start[g];
    const fill = start.slice(0, gc); members = new Int32Array(n);
    for (let i = 0; i < n; i++) members[fill[group[i]]++] = i;
    // 2. pháp tuyến mặt (đơn vị), diện tích mặt, góc trong tại từng đỉnh
    fu = new Float32Array(tri * 3); wgt = new Float32Array(n); isNeedle = new Uint8Array(tri);
    const area = new Float64Array(tri);
    for (let t = 0; t < tri; t++) {
      const a = t * 3, b = a + 1, c = a + 2;
      const ux = P(b, 0) - P(a, 0), uy = P(b, 1) - P(a, 1), uz = P(b, 2) - P(a, 2);
      const vx = P(c, 0) - P(a, 0), vy = P(c, 1) - P(a, 1), vz = P(c, 2) - P(a, 2);
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      // tam giác dạng KIM (3 đỉnh gần thẳng hàng — Blender chia mặt đa giác thành quạt hay sinh ra): pháp tuyến tính từ nó toàn nhiễu
      // → giữ pháp tuyến gốc của file, không tham gia làm mịn (không thì thành vệt sáng mảnh vắt chéo mặt cúp)
      const L2 = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (vx - ux) ** 2 + (vy - uy) ** 2 + (vz - uz) ** 2);
      isNeedle[t] = Math.hypot(x, y, z) < 1e-3 * L2 ? 1 : 0;
      // cùng chiều với pháp tuyến gốc của file (phòng khi transform lật thứ tự đỉnh)
      const o = x * (orig[a * 3] + orig[b * 3] + orig[c * 3]) + y * (orig[a * 3 + 1] + orig[b * 3 + 1] + orig[c * 3 + 1]) + z * (orig[a * 3 + 2] + orig[b * 3 + 2] + orig[c * 3 + 2]);
      const h = Math.hypot(x, y, z), L = (h || 1) * (o < 0 ? -1 : 1);
      fu[t * 3] = x / L; fu[t * 3 + 1] = y / L; fu[t * 3 + 2] = z / L; area[t] = h / 2;
      for (const [o, p, q] of [[a, b, c], [b, c, a], [c, a, b]]) {
        const e1x = P(p, 0) - P(o, 0), e1y = P(p, 1) - P(o, 1), e1z = P(p, 2) - P(o, 2);
        const e2x = P(q, 0) - P(o, 0), e2y = P(q, 1) - P(o, 1), e2z = P(q, 2) - P(o, 2);
        const d = (e1x * e2x + e1y * e2y + e1z * e2z) / ((Math.hypot(e1x, e1y, e1z) * Math.hypot(e2x, e2y, e2z)) || 1);
        wgt[o] = Math.acos(Math.min(1, Math.max(-1, d)));
      }
    }
    // 3. vùng đồng phẳng: gộp (union-find) các mặt chung cạnh và cùng hướng (lệch < ~0.25°) → diện tích vùng
    const parent = new Int32Array(tri); for (let t = 0; t < tri; t++) parent[t] = t;
    const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const edges = new Map();
    for (let t = 0; t < tri; t++) for (let e = 0; e < 3; e++) {
      const g1 = group[t * 3 + e], g2 = group[t * 3 + (e + 1) % 3];
      const key = g1 < g2 ? g1 * gc + g2 : g2 * gc + g1, s = edges.get(key);
      if (s === undefined) { edges.set(key, t); continue; }
      if (fu[t * 3] * fu[s * 3] + fu[t * 3 + 1] * fu[s * 3 + 1] + fu[t * 3 + 2] * fu[s * 3 + 2] > 1 - 1e-5) {
        const ra = find(s), rb = find(t); if (ra !== rb) parent[ra] = rb;
      }
    }
    const region = new Float64Array(tri); let total = 0;
    for (let t = 0; t < tri; t++) { region[find(t)] += area[t]; total += area[t]; }
    for (let i = 0; i < n; i++) wgt[i] *= region[find((i / 3) | 0)] / (total || 1);
  }
  return function apply(deg, back = false) {
    deg = Math.min(180, Math.max(0, +deg || 0)); back = !!back;
    const k = `${deg}|${back}`;
    if (k === cur) return false;
    cur = k;
    const out = nAttr.array;
    if (!deg) out.set(orig);
    else {
      if (!fu) build();
      const c = Math.cos(deg * Math.PI / 180) - 1e-6;
      for (let i = 0; i < n; i++) {
        const t = ((i / 3) | 0) * 3, g = group[i];
        if (isNeedle[t / 3] || (!back && isBack[t / 3])) { out[i * 3] = orig[i * 3]; out[i * 3 + 1] = orig[i * 3 + 1]; out[i * 3 + 2] = orig[i * 3 + 2]; continue; }
        let x = 0, y = 0, z = 0;
        for (let m = start[g]; m < start[g + 1]; m++) {
          const j = members[m], s = ((j / 3) | 0) * 3;
          if (isNeedle[s / 3] || (!back && isBack[s / 3])) continue;
          if (fu[t] * fu[s] + fu[t + 1] * fu[s + 1] + fu[t + 2] * fu[s + 2] >= c) { const w = wgt[j]; x += fu[s] * w; y += fu[s + 1] * w; z += fu[s + 2] * w; }
        }
        const L = Math.hypot(x, y, z);
        if (L > 1e-8) { out[i * 3] = x / L; out[i * 3 + 1] = y / L; out[i * 3 + 2] = z / L; } else { out[i * 3] = fu[t]; out[i * 3 + 1] = fu[t + 1]; out[i * 3 + 2] = fu[t + 2]; }
      }
    }
    nAttr.needsUpdate = true;
    return true;
  };
}

/* Đường bao sạch khi làm mịn cả mặt sau (P.backDim). Cúp đứng nhìn từ phía trước (hero xoay ±~20°) nên gờ bo phía SAU chỉ lộ ra 1 lát
   mỏng 1–3px đúng ở đường bao. Làm mịn thì pháp tuyến trên lát đó quét liên tục qua cả cung bo → luôn có 1 điểm phản chiếu trúng softbox
   trần → nét viền trắng mảnh 1px chạy quanh hình bóng, răng cưa (khử răng cưa không cứu được vì lát mỏng hơn 1 điểm ảnh).
   Cách sửa: trên các mặt phía sau (thuộc tính 'wyBack' do normalSmoother đánh dấu) giảm phần phản chiếu (đèn + môi trường, cả lớp phủ
   bóng) theo uWyBackDim — như gờ sau nằm trong bóng tối của chính cúp, studio phía trước không rọi tới. Chỉ áp khi cúp đang quay mặt
   TRƯỚC về camera và điểm đó nhìn xiên (pháp tuyến · hướng nhìn < ~.3, đúng dải đường bao); cúp xoay ngang / ra sau (kéo cúp footer)
   thì mặt sau là bề mặt nhìn thấy bình thường → phản chiếu đủ, không tối.
   Gờ bo vẫn mịn (đổ bóng liền, không chia sọc), chỉ là không loé. Dùng cho mọi vật liệu inox (cúp hero + footer), chung 1 uniform:
   material.userData.wyBackDim.value = P.backDim (0 = phản chiếu đủ như mặt trước, 1 = tối hẳn). */
const BACK_DIM = { value: TROPHY_PRESET.backDim };
export function silhouetteSafe(material) {
  const prev = material.onBeforeCompile, dim = BACK_DIM;
  material.userData.wyBackDim = dim;
  material.onBeforeCompile = (sh, r) => {
    prev?.call(material, sh, r);
    sh.uniforms.uWyBackDim = dim;
    // vWyBack = mặt sau × cúp đang quay mặt TRƯỚC về camera (hướng trước · hướng nhìn > ~.25 → .65). Cúp xoay ngang / ra sau (kéo cúp
    // footer) thì mặt sau là bề mặt nhìn thấy đàng hoàng → không che
    sh.vertexShader = 'attribute vec3 wyBack;\nvarying float vWyBack;\n' + sh.vertexShader
      .replace('#include <project_vertex>', `#include <project_vertex>
  {
    vec3 wyF = normalMatrix * wyBack; float wyL = dot( wyF, wyF );
    vWyBack = wyL > 1e-8 ? smoothstep( .25, .65, dot( wyF * inversesqrt( wyL ), normalize( -mvPosition.xyz ) ) ) : 0.;
  }`);
    sh.fragmentShader = 'uniform float uWyBackDim;\nvarying float vWyBack;\n' + sh.fragmentShader
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  {
    float wyK = vWyBack * uWyBackDim * ( 1. - smoothstep( .3, .65, dot( normal, normalize( vViewPosition ) ) ) );
    reflectedLight.directSpecular *= 1. - wyK; reflectedLight.indirectSpecular *= 1. - wyK;
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect *= 1. - wyK; clearcoatSpecularIndirect *= 1. - wyK;
    #endif
  }`);
  };
  const key = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${key ? key() : ''}|wy-back-dim`;
  material.needsUpdate = true;
  return material;
}

/* Bo tròn mép (độ mềm mép): khối đùn theo trục z (mặt trước = z lớn nhất, mặt sau = z nhỏ nhất, thành đứng) có sẵn gờ bo tròn ở 2 mép
   (Blender Bevel). Gờ của file rất nhỏ thì inox gương dồn cả vòng studio (sáng → tối → sáng) vào vài px → trông như RÃNH khắc.
   set(%): nắn lại vị trí đỉnh để gờ có bán kính mới = % bề ngang cúp — mặt trước co vào, thành lùi lại, mỗi đoạn gờ giữ nguyên góc
   (cung tròn phóng to) → pháp tuyến vẫn đúng, hình bóng + phản chiếu mềm thật. Trên cung (θ = 0 ở mặt trước → 90° ở thành):
   xy' = xy + (R' − R)(sinθ − 1)·d  ·  z' = (zF − R') + R'·cosθ   (d = hướng ra ngoài trong mặt phẳng = tổng pháp tuyến xy các mặt
   thành / gờ quanh đỉnh). Đoạn thành giữa 2 gờ kéo giãn tuyến tính theo z. Đỉnh trùng vị trí chung 1 nhóm → đi cùng nhau, không nứt.
   Gờ sau đổi cùng tỉ lệ. File không phải khối đùn theo z hoặc mép vuông (không có gờ) → fileR = 0, không làm gì. */
function edgeRounder(geometry) {
  const pos = geometry.attributes.position, A = pos.array, P0 = A.slice(), nor = geometry.attributes.normal.array;
  const n = pos.count, tri = (n / 3) | 0, fz = new Float32Array(tri), fxy = new Float32Array(tri * 2), ar = new Float32Array(tri);
  let zF = -Infinity, zB = Infinity, x0 = Infinity, x1 = -Infinity, hF = -Infinity, hB = Infinity, front = 0;
  for (let i = 0; i < n; i++) { const x = P0[i * 3], z = P0[i * 3 + 2]; zF = Math.max(zF, z); zB = Math.min(zB, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  for (let t = 0; t < tri; t++) {   // pháp tuyến mặt (đơn vị, cùng chiều pháp tuyến đỉnh của file) · thành đứng → đỉnh trên / dưới của thành
    const a = t * 9;
    const ux = P0[a + 3] - P0[a], uy = P0[a + 4] - P0[a + 1], uz = P0[a + 5] - P0[a + 2];
    const vx = P0[a + 6] - P0[a], vy = P0[a + 7] - P0[a + 1], vz = P0[a + 8] - P0[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const o = x * (nor[a] + nor[a + 3] + nor[a + 6]) + y * (nor[a + 1] + nor[a + 4] + nor[a + 7]) + z * (nor[a + 2] + nor[a + 5] + nor[a + 8]);
    const h = Math.hypot(x, y, z), L = (h || 1) * (o < 0 ? -1 : 1);
    fxy[t * 2] = x / L; fxy[t * 2 + 1] = y / L; fz[t] = z / L; ar[t] = h / 2;
    const L2 = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (vx - ux) ** 2 + (vy - uy) ** 2 + (vz - uz) ** 2);
    if (h < 1e-3 * L2) { ar[t] = 0; continue; }   // tam giác dạng kim: pháp tuyến nhiễu → không dùng (xem normalSmoother)
    if (Math.abs(fz[t]) < .02) for (let k = 2; k < 9; k += 3) { hF = Math.max(hF, P0[a + k]); hB = Math.min(hB, P0[a + k]); }
    if (fz[t] > .999) front++;
  }
  const RF = zF - hF, RB = hB - zB, W = x1 - x0;
  if (!(front > 0 && RF > W * 1e-4 && RB > W * 1e-4 && hF > hB)) return { fileR: 0, set: () => false };
  const map = new Map(), group = new Int32Array(n); let gc = 0;
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(P0[i * 3] * 1e5)},${Math.round(P0[i * 3 + 1] * 1e5)},${Math.round(P0[i * 3 + 2] * 1e5)}`;
    let g = map.get(k); if (g === undefined) { g = gc++; map.set(k, g); } group[i] = g;
  }
  // trọng số = diện tích mặt: file có vài tam giác gần như suy biến (pháp tuyến vô nghĩa) — không cho chúng kéo lệch hướng nắn (gây gai)
  const d = new Float64Array(gc * 2);
  for (let i = 0; i < n; i++) { const t = (i / 3) | 0; if (Math.abs(fz[t]) > .999) continue; d[group[i] * 2] += fxy[t * 2] * ar[t]; d[group[i] * 2 + 1] += fxy[t * 2 + 1] * ar[t]; }
  for (let g = 0; g < gc; g++) { const L = Math.hypot(d[g * 2], d[g * 2 + 1]); d[g * 2] = L > 1e-12 ? d[g * 2] / L : 0; d[g * 2 + 1] = L > 1e-12 ? d[g * 2 + 1] / L : 0; }
  const rMax = .95 * (zF - zB) / (1 + RB / RF);   // 2 gờ không được chạm nhau (thành còn > 0)
  let cur = RF;
  return {
    fileR: RF / W * 100,   // bán kính gờ của file (% bề ngang)
    get now() { return cur / W * 100; },
    set(pct) {
      const v = +pct, R = v > 0 ? Math.min(rMax, Math.max(W * 1e-4, v / 100 * W)) : RF;   // 0 / trống = giữ đúng file
      if (Math.abs(R - cur) < W * 1e-6) return false;
      cur = R;
      const R2 = RB * R / RF, hF2 = zF - R, hB2 = zB + R2, kz = (hF2 - hB2) / (hF - hB);
      for (let i = 0; i < n; i++) {
        const z = P0[i * 3 + 2], g = group[i] * 2; let m = 0, z2;
        if (z > hF) { const c = Math.min(1, (z - hF) / RF); m = (R - RF) * (Math.sqrt(1 - c * c) - 1); z2 = hF2 + R * c; }
        else if (z < hB) { const c = Math.min(1, (hB - z) / RB); m = (R2 - RB) * (Math.sqrt(1 - c * c) - 1); z2 = hB2 - R2 * c; }
        else z2 = hB2 + (z - hB) * kz;
        A[i * 3] = P0[i * 3] + m * d[g]; A[i * 3 + 1] = P0[i * 3 + 1] + m * d[g + 1]; A[i * 3 + 2] = z2;
      }
      pos.needsUpdate = true;
      return true;
    },
  };
}

/* Bo góc trong (P.cornerRound): bo tròn các góc LÕM trên đường viền cúp (file để vuông / nhọn: đỉnh rãnh giữa các chân, khe miệng…).
   Khối đùn nên làm trên mặt cắt 2D: tách đường viền từ file (vòng cạnh trên của thành đứng) → bo góc lõm bằng cung tròn → dựng lại khối
   (mặt trước / sau phẳng + gờ bo tròn y như file: cùng bán kính, cùng số đoạn). Góc lồi giữ nguyên. Sau đó gờ bo (edgeRound) + làm mịn
   pháp tuyến chạy trên khối mới như với file. File không phải khối đùn theo z có gờ bo 2 mặt bằng nhau → null (không làm gì). */

/* Đường viền của khối đùn theo z. A = mảng vị trí KHÔNG đánh chỉ số. Trả { loops (phần đặc bên TRÁI chiều đi: vòng ngoài ngược kim
   đồng hồ, lỗ thuận; .depth = độ sâu lồng nhau), zF, zB, hF, hB (z 2 mép thành), R (bán kính gờ), segs (số đoạn gờ), W (bề ngang) } */
function extrusionOutline(A) {
  const n = (A.length / 3) | 0, tri = (n / 3) | 0;
  let zF = -Infinity, zB = Infinity, x0 = Infinity, x1 = -Infinity, hF = -Infinity, hB = Infinity;
  for (let i = 0; i < n; i++) { const x = A[i * 3], z = A[i * 3 + 2]; zF = Math.max(zF, z); zB = Math.min(zB, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const W = x1 - x0, wall = new Uint8Array(tri);
  for (let t = 0; t < tri; t++) {   // thành đứng = mặt có pháp tuyến nằm ngang (bỏ tam giác suy biến)
    const a = t * 9;
    const ux = A[a + 3] - A[a], uy = A[a + 4] - A[a + 1], uz = A[a + 5] - A[a + 2], vx = A[a + 6] - A[a], vy = A[a + 7] - A[a + 1], vz = A[a + 8] - A[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, L = Math.hypot(x, y, z);
    if (L < W * W * 1e-9 || Math.abs(z / L) >= .02) continue;
    wall[t] = 1;
    for (let k = 2; k < 9; k += 3) { hF = Math.max(hF, A[a + k]); hB = Math.min(hB, A[a + k]); }
  }
  const R = zF - hF, RB = hB - zB;
  if (!(W > 0 && R > W * 1e-4 && RB > W * 1e-4 && hF > hB && Math.abs(R - RB) < R * .05)) return null;
  const eps = (zF - zB) * 1e-4, lv = new Set();
  for (let i = 0; i < n; i++) if (A[i * 3 + 2] > hF + eps) lv.add(Math.round((A[i * 3 + 2] - hF) / R * 1e3));
  const segs = Math.min(16, Math.max(1, lv.size));   // số mức z trên gờ trước (kể cả mặt trước) = số đoạn bo
  // cạnh trên của thành (2 đầu cùng z = hF) → nối thành vòng; đỉnh gộp theo xy
  const q = W * 1e-6, key = (i) => `${Math.round(A[i * 3] / q)},${Math.round(A[i * 3 + 1] / q)}`;
  const pts = new Map(), adj = new Map(), seen = new Set();
  for (let t = 0; t < tri; t++) {
    if (!wall[t]) continue;
    for (let e = 0; e < 3; e++) {
      const i = t * 3 + e, j = t * 3 + (e + 1) % 3;
      if (Math.abs(A[i * 3 + 2] - hF) > eps || Math.abs(A[j * 3 + 2] - hF) > eps) continue;
      const ki = key(i), kj = key(j); if (ki === kj) continue;
      const ek = ki < kj ? ki + '|' + kj : kj + '|' + ki; if (seen.has(ek)) continue; seen.add(ek);
      pts.set(ki, [A[i * 3], A[i * 3 + 1]]); pts.set(kj, [A[j * 3], A[j * 3 + 1]]);
      if (!adj.has(ki)) adj.set(ki, []); if (!adj.has(kj)) adj.set(kj, []);
      adj.get(ki).push(kj); adj.get(kj).push(ki);
    }
  }
  for (const l of adj.values()) if (l.length !== 2) return null;   // không khép thành vòng đơn → không phải khối đùn sạch
  const used = new Set(), loops = [];
  for (const k0 of adj.keys()) {
    if (used.has(k0)) continue;
    const loop = []; let prev = null, cur = k0;
    while (cur && !used.has(cur)) { used.add(cur); loop.push(pts.get(cur)); const nx = adj.get(cur).find((k) => k !== prev && !used.has(k)); prev = cur; cur = nx; }
    if (loop.length >= 3) loops.push(loop);
  }
  if (!loops.length) return null;
  const area = (L) => { let s = 0; for (let i = 0; i < L.length; i++) { const p = L[i], r = L[(i + 1) % L.length]; s += p[0] * r[1] - r[0] * p[1]; } return s / 2; };
  for (const L of loops) {
    L.depth = loops.filter((o) => o !== L && pointInLoop(L[0], o)).length;
    if ((area(L) > 0) === (L.depth % 2 === 1)) L.reverse();
  }
  return { loops, zF, zB, hF, hB, R, segs, W };
}

function pointInLoop(p, L) {
  let c = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const a = L[i], b = L[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

/* Bo các góc LÕM của 1 vòng (phần đặc bên trái) bằng cung bán kính r. Góc = 1 đỉnh gãy > 25°, hoặc cụm đỉnh gãy nối bằng đoạn < 0.3%
   bề ngang (file hay có đoạn vát tí hon ngay góc). Cung = Bézier bậc 2 hữu tỉ: đúng đường tròn khi 2 cạnh thẳng, tiếp tuyến khớp cả 2
   đầu khi 1 cạnh cong. Mỗi bên cắt ≤ 45% quãng tới góc kế bên → 2 cung không chồng nhau (rãnh hẹp thì cung tự nhỏ lại).
   Trả { loop, corners: số góc lõm đã bo } */
function filletConcave(L, r, W) {
  const n = L.length, eps = W * 3e-3, MIN = 25 * DEG, BEND = 2 * DEG;
  const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const ang = (u, v) => Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
  const seg = new Float64Array(n), turn = new Float64Array(n);
  for (let i = 0; i < n; i++) seg[i] = Math.hypot(L[(i + 1) % n][0] - L[i][0], L[(i + 1) % n][1] - L[i][1]);
  for (let i = 0; i < n; i++) turn[i] = ang(dir(L[(i - 1 + n) % n], L[i]), dir(L[i], L[(i + 1) % n]));
  // cụm góc: các đỉnh liên tiếp gãy > 2°, nối nhau bằng đoạn < eps; tổng góc gãy > 25° mới tính là góc (âm = lõm)
  const done = new Uint8Array(n), cl = [];
  for (let i = 0; i < n; i++) {
    if (done[i] || Math.abs(turn[i]) < BEND) continue;
    let a = i, b = i;
    while (seg[(a - 1 + n) % n] < eps && Math.abs(turn[(a - 1 + n) % n]) > BEND && (a - 1 + n) % n !== b) a = (a - 1 + n) % n;
    while (seg[b] < eps && Math.abs(turn[(b + 1) % n]) > BEND && (b + 1) % n !== a) b = (b + 1) % n;
    let sum = 0; for (let k = a; ; k = (k + 1) % n) { sum += turn[k]; done[k] = 1; if (k === b) break; }
    if (Math.abs(sum) > MIN) cl.push({ a, b, sum });
  }
  if (!cl.some((c) => c.sum < 0) || !(r > 0)) return { loop: L.map((p) => p.slice()), corners: 0 };
  cl.sort((x, y) => x.a - y.a);
  // độ dài cung tích luỹ, mở vòng từ đầu cụm 0 → chỉ cung của cụm 0 vắt qua chỗ nối
  const o = cl[0].a, P = (k) => L[(o + k) % n], idx = (i) => (i - o + n) % n;
  const s = new Float64Array(n + 1); for (let k = 0; k < n; k++) s[k + 1] = s[k] + seg[(o + k) % n];
  const len = s[n];
  const at = (v) => {   // điểm + hướng đoạn tại độ dài cung v
    v = ((v % len) + len) % len; let lo = 0, hi = n - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (s[m] <= v) lo = m; else hi = m - 1; }
    const a = P(lo), b = P(lo + 1), f = (v - s[lo]) / ((s[lo + 1] - s[lo]) || 1);
    return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], d: dir(a, b) };
  };
  const C = cl.map((c) => ({ ...c, sa: s[idx(c.a)], sb: s[idx(c.b)] }));
  const cuts = [];
  for (let ci = 0; ci < C.length; ci++) {
    const c = C[ci];
    if (c.sum >= 0) continue;   // góc lồi: giữ nguyên
    const prevEnd = ci > 0 ? C[ci - 1].sb : C[C.length - 1].sb - len, nextStart = ci < C.length - 1 ? C[ci + 1].sa : C[0].sa + len;
    const delta = Math.abs(ang(dir(P(idx(c.a) - 1 + n), P(idx(c.a))), dir(P(idx(c.b)), P(idx(c.b) + 1))));
    const w = Math.min(r * Math.tan(Math.min(delta, 170 * DEG) / 2), (c.sa - prevEnd) * .45, (nextStart - c.sb) * .45);   // quãng cắt mỗi bên
    if (!(w > W * 1e-5)) continue;
    const A0 = at(c.sa - w), B0 = at(c.sb + w), dA = A0.d, dB = B0.d;
    // điểm điều khiển = giao 2 tiếp tuyến tại 2 đầu cung (lỗi số / ngược chiều → điểm giữa cụm góc)
    let Q = null; const den = dA[0] * dB[1] - dA[1] * dB[0];
    if (Math.abs(den) > 1e-6) {
      const bx = B0.p[0] - A0.p[0], by = B0.p[1] - A0.p[1], u = (bx * dB[1] - by * dB[0]) / den, v = (bx * dA[1] - by * dA[0]) / den;
      if (u > 0 && v > 0 && u < w * 6 && v < w * 6) Q = [A0.p[0] + dA[0] * u, A0.p[1] + dA[1] * u];
    }
    if (!Q) Q = at((c.sa + c.sb) / 2).p;
    const th = Math.abs(ang(dA, dB)), wq = Math.max(.05, Math.cos(th / 2)), k = Math.max(3, Math.ceil(th / (7.5 * DEG)));
    const arc = [A0.p];
    for (let j = 1; j < k; j++) {
      const u = j / k, b0 = (1 - u) * (1 - u), b1 = 2 * u * (1 - u) * wq, b2 = u * u, d = b0 + b1 + b2;
      arc.push([(b0 * A0.p[0] + b1 * Q[0] + b2 * B0.p[0]) / d, (b0 * A0.p[1] + b1 * Q[1] + b2 * B0.p[1]) / d]);
    }
    arc.push(B0.p);
    cuts.push({ s0: c.sa - w, s1: c.sb + w, arc });
  }
  // ghép vòng mới: bỏ đỉnh nằm trong quãng bị thay, chèn cung vào đúng chỗ; cung vắt qua chỗ nối (s0 < 0) đặt cuối vòng
  const wrapCut = cuts.find((x) => x.s0 < 0), mid = cuts.filter((x) => x.s0 >= 0).sort((x, y) => x.s0 - y.s0), res = [];
  let ci = 0;
  for (let k = 0; k < n; k++) {
    while (ci < mid.length && mid[ci].s0 <= s[k]) res.push(...mid[ci++].arc);
    const v = s[k];
    if (mid.some((x) => v > x.s0 && v < x.s1) || (wrapCut && (v < wrapCut.s1 || v > wrapCut.s0 + len))) continue;
    res.push(P(k).slice());
  }
  while (ci < mid.length) res.push(...mid[ci++].arc);
  if (wrapCut) res.push(...wrapCut.arc);
  const loop = [];
  for (const p of res) { const l = loop[loop.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > W * 1e-6) loop.push(p); }
  if (loop.length > 2 && Math.hypot(loop[0][0] - loop[loop.length - 1][0], loop[0][1] - loop[loop.length - 1][1]) <= W * 1e-6) loop.pop();
  return { loop, corners: cuts.length };
}

/* Dựng khối đùn từ các vòng (phần đặc bên trái, .depth như extrusionOutline): mặt trước z = zF, mặt sau z = zB, thành đứng hB..hF, gờ bo
   tròn bán kính R với segs đoạn (θ: 0 ở mặt → 90° ở thành; z = hF + R·cosθ, lùi vào R(1 − sinθ) theo pháp tuyến góc — miter, như
   Bevel của Blender). Không đánh chỉ số + pháp tuyến phẳng như file GLB. Trả { position, normal } (Float32Array) */
function extrudeLoops(T, loops, prof) {
  const { hF, hB, R, segs } = prof, rings = [];
  for (let b = 0; b <= segs; b++) { const th = b / segs * Math.PI / 2; rings.push([hF + R * Math.cos(th), -R * (1 - Math.sin(th))]); }
  for (let b = segs; b >= 0; b--) { const th = b / segs * Math.PI / 2; rings.push([hB - R * Math.cos(th), -R * (1 - Math.sin(th))]); }
  // vector lùi ở mỗi đỉnh: pháp tuyến ra ngoài (bên phải chiều đi) trung bình 2 cạnh, kéo dài 1/cos(nửa góc) để gờ đều 2 cạnh
  const miter = loops.map((L) => L.map((p, i) => {
    const a = L[(i - 1 + L.length) % L.length], c = L[(i + 1) % L.length];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const n1x = (p[1] - a[1]) / l1, n1y = -(p[0] - a[0]) / l1, n2x = (c[1] - p[1]) / l2, n2y = -(c[0] - p[0]) / l2;
    let mx = n1x + n2x, my = n1y + n2y; const ml = Math.hypot(mx, my);
    if (ml < 1e-6) return [n1x, n1y];
    mx /= ml; my /= ml; const k = 1 / Math.max(.25, mx * n1x + my * n1y);
    return [mx * k, my * k];
  }));
  const ringPt = (li, i, r) => { const p = loops[li][i], m = miter[li][i], off = rings[r][1]; return [p[0] + m[0] * off, p[1] + m[1] * off, rings[r][0]]; };
  // nắp trước / sau: tam giác hoá vòng ngoài + các lỗ của nó (vòng đã lùi R) bằng ShapeUtils
  const caps = [];
  loops.forEach((L, li) => {
    if (L.depth % 2) return;
    const holes = loops.map((H, hi) => hi).filter((hi) => loops[hi].depth === L.depth + 1 && pointInLoop(loops[hi][0], L));
    const ids = [li, ...holes], v2 = ids.map((id) => loops[id].map((_, i) => { const p = ringPt(id, i, 0); return new T.Vector2(p[0], p[1]); }));
    const flat = ids.flatMap((id) => loops[id].map((_, i) => [id, i]));
    for (const f of T.ShapeUtils.triangulateShape(v2[0], v2.slice(1))) caps.push(f.map((k) => flat[k]));
  });
  let nv = caps.length * 6; for (const L of loops) nv += L.length * (rings.length - 1) * 6;
  const position = new Float32Array(nv * 3), normal = new Float32Array(nv * 3);
  let o = 0;
  const tri = (a, b, c) => {   // ghi 1 tam giác + pháp tuyến phẳng
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    for (const p of [a, b, c]) { position[o] = p[0]; position[o + 1] = p[1]; position[o + 2] = p[2]; normal[o] = x; normal[o + 1] = y; normal[o + 2] = z; o += 3; }
  };
  loops.forEach((L, li) => {
    for (let i = 0; i < L.length; i++) {
      const j = (i + 1) % L.length;
      for (let r = 0; r < rings.length - 1; r++) {
        const a = ringPt(li, i, r), b = ringPt(li, j, r), c = ringPt(li, j, r + 1), d = ringPt(li, i, r + 1);
        tri(a, d, c); tri(a, c, b);   // phần đặc bên trái chiều đi → pháp tuyến hướng ra ngoài
      }
    }
  });
  const last = rings.length - 1;
  for (const f of caps) {
    const [a, b, c] = f.map(([li, i]) => ringPt(li, i, 0)), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    if (ccw) tri(a, b, c); else tri(a, c, b);   // mặt trước: pháp tuyến +z
    const [a2, b2, c2] = f.map(([li, i]) => ringPt(li, i, last));
    if (ccw) tri(a2, c2, b2); else tri(a2, b2, c2);   // mặt sau: −z
  }
  return { position, normal };
}

/* set(%): dựng lại hình với bán kính bo góc trong mới (0 / trống = trả đúng hình file) → thay mảng vị trí + pháp tuyến của geometry
   (số đỉnh đổi: bên gọi gắn lại lớp inox, gờ bo, bộ làm mịn). Trả true khi hình đổi. corners = số góc lõm bo được */
function cornerRounder(T, geometry) {
  const P0 = geometry.attributes.position.array.slice(), N0 = geometry.attributes.normal.array.slice();
  const prof = extrusionOutline(P0);
  if (!prof) return null;
  let cur = 0;
  return {
    corners: prof.loops.reduce((s, L) => s + filletConcave(L, prof.W * .01, prof.W).corners, 0),
    get now() { return cur; },
    set(pct) {
      const v = Math.min(10, Math.max(0, +pct || 0));
      if (Math.abs(v - cur) < 1e-6) return false;
      cur = v;
      let position = P0.slice(), normal = N0.slice();
      if (v > 0) {
        const loops = prof.loops.map((L) => Object.assign(filletConcave(L, v / 100 * prof.W, prof.W).loop, { depth: L.depth }));
        ({ position, normal } = extrudeLoops(T, loops, prof));
      }
      geometry.setAttribute('position', new T.BufferAttribute(position, 3)); geometry.setAttribute('normal', new T.BufferAttribute(normal, 3));
      geometry.computeBoundingBox(); geometry.computeBoundingSphere();
      return true;
    },
  };
}

function rig(T, scene, obj) {
  const root = new T.Group(), swing = new T.Group();
  root.rotation.x = 8 * DEG;   // KV: cụm ngả trước 8° (rigPitch) — ánh sáng rơi lên khối như trong KV
  swing.add(obj); root.add(swing); scene.add(root);
  return { root, swing };
}

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/* =====================================================================================================================
   [HIỆU ỨNG] initTrophyHero(opts) — dựng cúp + hiệu ứng rê chuột. Trả Promise: API khi xong, false nếu bỏ qua / lỗi.
   opts: el (phần tử hero) · model (đường dẫn GLB) · params (ghi đè TROPHY_PRESET)
   ===================================================================================================================== */
export async function initTrophyHero(opts = {}) {
  const el = typeof opts.el === 'string' ? document.querySelector(opts.el) : opts.el;
  if (!el || el._wyTrophy) return false;
  el._wyTrophy = 1;
  const q = new URLSearchParams(location.search);
  const P = Object.assign({}, TROPHY_PRESET, opts.params || {});
  if (el) el._trophyP = P;   // initHeroWords đọc thông số chữ điện thoại (wordSizeMobile…) — chỉnh trong bảng là chữ đổi theo
  if (q.get('intro') === '0') P.intro = false;
  const D = { ...P };   // mặc định của trang
  const fr = (q.get('reveal') || '').split(',').map(Number);
  let pin = fr.length === 2 && fr.every((v) => Number.isFinite(v)) ? fr : null;   // vết loang ghim cố định (?reveal=x,y)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = q.has('lite') || document.documentElement.classList.contains('lite') || /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
  const msg = el.querySelector('.ht-msg');
  const say = (t) => { if (msg) msg.textContent = t; };

  try {
    const [T, { GLTFLoader }, { RoomEnvironment }, { UnrealBloomPass }, { FullScreenQuad }] = await Promise.all([
      import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/environments/RoomEnvironment.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/Pass.js')]);

    const canvas = el.querySelector('.ht-cv') || el.insertBefore(Object.assign(document.createElement('canvas'), { className: 'ht-cv' }), el.firstChild);
    canvas.setAttribute('aria-hidden', 'true');
    const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    // tone mapping + sRGB tự làm trong shader ghép (2 lớp có phơi sáng riêng) → renderer để mặc định (vẽ vào render target = tuyến tính HDR)

    const model = await loadModel(T, GLTFLoader, opts.model || 'assets/models/trophy-hero.glb', opts.glbMaterial === true);
    const geometry = model.geometry;   // lớp lộ ra (pháp tuyến gốc = như KV)
    // bo góc trong (P.cornerRound): dựng lại khối từ đường viền của file — tạo trước bộ nắn mép (giữ hình gốc của file để về 0 được).
    // GLB giữ vật liệu gốc (model.original) thì không dựng lại (lớp inox là mesh gốc)
    const corner = model.original ? null : cornerRounder(T, geometry);
    model.corner = corner;   // .corners = số góc lõm · .now = bán kính đang dùng — Tuner đọc
    if (corner) corner.set(P.cornerRound);
    // lớp inox: chung mảng vị trí (hình bóng 2 lớp luôn khớp), pháp tuyến riêng để làm mịn độc lập
    const inoxGeo = new T.BufferGeometry();
    inoxGeo.setAttribute('position', geometry.attributes.position); inoxGeo.setAttribute('normal', geometry.attributes.normal.clone());
    inoxGeo.boundingBox = geometry.boundingBox.clone(); inoxGeo.boundingSphere = geometry.boundingSphere.clone();
    let smoothGlow = normalSmoother(geometry);
    let smoothInox = [normalSmoother(inoxGeo)];
    // độ mềm mép (P.edgeRound): nắn gờ bo của file (2 lớp chung mảng vị trí → luôn khớp). Giữ pháp tuyến gốc để dựng lại bộ làm mịn
    // sau mỗi lần nắn. GLB giữ vật liệu gốc (model.original) thì không nắn (lớp inox là mesh gốc, không chung hình với lớp ngựa)
    let rounder = model.original ? null : edgeRounder(geometry);
    let N0 = rounder?.fileR ? [geometry.attributes.normal.array.slice(), inoxGeo.attributes.normal.array.slice()] : null;
    model.edge = rounder?.fileR ? rounder : null;   // .fileR = gờ bo của file · .now = đang dùng (% bề ngang) — Tuner đọc
    if (model.original) {   // GLB kim loại giữ vật liệu gốc: làm mịn thẳng các mesh gốc (đổi sang dạng không đánh chỉ số nếu cần)
      smoothInox = [];
      model.original.updateMatrixWorld(true);
      model.original.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        if (o.geometry.index) o.geometry = o.geometry.toNonIndexed();
        if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
        // hướng "trước" (+z của cúp) đổi về toạ độ riêng của mesh, để nhận ra mặt quay về phía sau
        const f = new T.Vector3(0, 0, 1).applyMatrix3(new T.Matrix3().getNormalMatrix(o.matrixWorld).transpose()).normalize();
        smoothInox.push(normalSmoother(o.geometry, f.toArray()));
        for (const m of [].concat(o.material)) if (m?.isMeshStandardMaterial && !m.userData.wySil) { silhouetteSafe(m); m.userData.wySil = 1; }
      });
    }
    el.dataset.inox = model.metal ? 'glb' : 'preset';

    /* ---- lớp INOX ---- */
    const inoxScene = new T.Scene();
    const studio = studioEnv(T, renderer);
    studio.update(P); inoxScene.environment = studio.texture;
    const inoxMat = silhouetteSafe(new T.MeshPhysicalMaterial({ name: 'Cúp · inox', color: P.inoxColor, metalness: 1, roughness: P.inoxRoughness, clearcoat: P.inoxClearcoat, clearcoatRoughness: .06 }));
    let inoxObj = model.original;
    if (!inoxObj) { inoxObj = new T.Mesh(inoxGeo, inoxMat); inoxObj.scale.setScalar(KV_SCALE); inoxObj.name = 'Cúp · inox'; }
    inoxScene.add(new T.HemisphereLight('#ffffff', '#0b0b0b', .25));
    const inoxKey = new T.DirectionalLight('#ffffff', P.inoxKey); inoxKey.position.set(-6, 9, 8); inoxScene.add(inoxKey);
    const rigI = rig(T, inoxScene, inoxObj);

    /* ---- lớp NGỰA: đèn + môi trường = ngua-3d/index.html ---- */
    const glowScene = new T.Scene();
    glowScene.environment = roomEnv(T, renderer, RoomEnvironment);
    glowScene.environmentIntensity = .45; glowScene.environmentRotation.y = -36 * DEG;
    glowScene.add(new T.HemisphereLight('#ffffff', '#ffffff', 1.55));
    const key = new T.DirectionalLight('#ffffff', 10.9);
    { const a = -76 * DEG, e = 52 * DEG; key.position.set(20 * Math.cos(e) * Math.sin(a), 20 * Math.sin(e), 20 * Math.cos(e) * Math.cos(a)); }
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, far: 45 });
    key.shadow.bias = -.0004; key.shadow.normalBias = 0; key.shadow.radius = 3.5; glowScene.add(key);
    key.shadow.autoUpdate = false;   // bóng đổ 2048² vẽ lại cách 1 khung (xem vòng vẽ) — cúp lắc chậm, mắt không thấy khác, đỡ ~1.4ms GPU / khung
    const colors = { green: new T.Color(P.green), blue: new T.Color(P.blue) };
    const optics = createLogoOptics(T, geometry, colors), u = optics.uniforms;
    const glowMesh = new T.Mesh(geometry, optics.material); glowMesh.scale.setScalar(KV_SCALE); glowMesh.name = 'Cúp · chất liệu ngựa';
    glowMesh.castShadow = true; glowMesh.receiveShadow = true;
    const rigG = rig(T, glowScene, glowMesh);

    /* ---- camera: FOV như camera KV, nhìn hơi chếch trái-trên ----
       Máy tính (> 760px, màn ngang): cúp ở tư thế nghỉ (lúc mới hiện: chưa lắc, chưa nghiêng) rộng đúng P.fitCols cột của lưới 12 cột
       (như heroGrid() của kit: lề --edge, khe --gut), cao không quá P.fitH hero, tâm hình cúp ở giữa hero. Đo trên hình chiếu thật
       của các đỉnh (không phải hộp bao) nên mép cúp khớp mép cột. Điện thoại ≤ 760px / màn dọc: theo tỉ lệ hero như cũ. */
    const camera = new T.PerspectiveCamera(23.9, 1, .1, 200);
    const VIEW = new T.Vector3(-.2, .05, 1).normalize();
    const bsize = geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(KV_SCALE);
    // trục camera cố định: camera luôn nằm trên tia VIEW nhìn về gốc, trục lên +y (= Matrix4.lookAt)
    const camX = new T.Vector3(0, 1, 0).cross(VIEW).normalize(), camY = VIEW.clone().cross(camX);
    const rest = { key: '', a: null, b: null, c: null, cMax: 0 };
    const fitO = { x: 0, y: 0, d: 1 };   // gốc toạ độ cảnh hiện ở đâu trên hero (px) + khoảng cách camera → section 3 thu nhỏ / dời cúp đúng px
    function restPose() {   // các đỉnh ở tư thế nghỉ chiếu lên 3 trục camera (≤ 60k đỉnh; tính lại khi đổi pitch / yaw)
      const key = `${P.pitch},${P.yaw}`;
      if (rest.key === key) return rest;
      const pos = geometry.attributes.position, step = Math.max(1, Math.ceil(pos.count / 60000)), n = Math.ceil(pos.count / step);
      const a = new Float32Array(n), b = new Float32Array(n), c = new Float32Array(n), p = new T.Vector3();
      const m = new T.Matrix4().makeRotationX(P.pitch * DEG).multiply(new T.Matrix4().makeRotationY(P.yaw * DEG)).scale(new T.Vector3(KV_SCALE, KV_SCALE, KV_SCALE));
      let cMax = -1e9;
      for (let i = 0, k = 0; k < n; i += step, k++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(m);
        a[k] = p.dot(camX); b[k] = p.dot(camY); c[k] = p.dot(VIEW); cMax = Math.max(cMax, c[k]);
      }
      return Object.assign(rest, { key, a, b, c, cMax });
    }
    function bounds(d) {    // khung hình chiếu khi camera cách gốc d (đơn vị tan góc nhìn; tâm khung hình = 0)
      const { a, b, c } = restPose(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < a.length; i++) {
        const z = 1 / (d - c[i]), x = a[i] * z, y = b[i] * z;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      return { x0, x1, y0, y1 };
    }
    function grid12(w) {    // lưới 12 cột của trang (frontend-kit heroGrid)
      const cs = getComputedStyle(document.documentElement), vw = document.documentElement.clientWidth || w;
      const edge = parseFloat(cs.getPropertyValue('--edge')) || 24, gut = parseFloat(cs.getPropertyValue('--gut')) || 24;
      const col = Math.max(1, (vw - edge * 2 - gut * 11) / 12);
      return { vw, edge, gut, col, span: (n) => n * col + (n - 1) * gut };
    }
    function fit(w, h) {
      camera.aspect = w / h;
      const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect;
      const desk = w > 760 && w / h >= 1.05;
      if (desk) {
        const n = Math.min(12, Math.max(1, P.fitCols)), g = grid12(w);
        const tw = g.span(n) / w * 2 * th, tH = Math.min(1, Math.max(.05, P.fitH)) * 2 * tv;   // khung mục tiêu, đơn vị tan
        let d = bsize.y / 2 / (tv * .6) + bsize.z, b = bounds(d);
        for (let it = 0; it < 12; it++) {   // cỡ hình chiếu ≈ tỉ lệ nghịch khoảng cách → nhân d với độ lệch, 3–5 vòng là khớp < 0.1px
          const s = Math.max((b.x1 - b.x0) / tw, (b.y1 - b.y0) / tH);
          if (Math.abs(s - 1) < 1e-5) break;
          d = Math.max(rest.cMax + .5, d * s); b = bounds(d);
        }
        camera.position.copy(VIEW).multiplyScalar(d); camera.lookAt(0, 0, 0);
        // dời khung nhìn cho tâm hình cúp về giữa hero (setViewOffset chỉ tịnh tiến ảnh, không đổi cỡ / phối cảnh)
        camera.setViewOffset(w, h, (b.x0 + b.x1) / 2 / (2 * th) * w, -(b.y0 + b.y1) / 2 / (2 * tv) * h, w, h);
        Object.assign(fitO, { x: w / 2 - (b.x0 + b.x1) / 2 / (2 * th) * w, y: h / 2 + (b.y0 + b.y1) / 2 / (2 * tv) * h, d });
        const pw = (b.x1 - b.x0) / (2 * th) * w, ph = (b.y1 - b.y0) / (2 * tv) * h;
        stats.fit = { mode: 'cols', cols: n, col: +g.col.toFixed(1), target: +g.span(n).toFixed(1), w: +pw.toFixed(1), h: +ph.toFixed(1),
          box: { l: (w - pw) / 2, t: (h - ph) / 2, r: (w + pw) / 2, b: (h + ph) / 2 } };
      } else {
        const dH = bsize.y / 2 / (tv * P.fitHMobile), dW = bsize.x / 2 / (th * P.fitWMobile);   // ràng buộc nào chặt hơn (xa hơn) thì quyết định
        const d = Math.max(dH, dW) / Math.min(4, Math.max(.2, +P.scaleMobile || 1)) + bsize.z / 2;
        camera.position.copy(VIEW).multiplyScalar(d); camera.lookAt(0, 0, 0);
        if (P.liftMobile) camera.setViewOffset(w, h, 0, h * P.liftMobile, w, h); else camera.clearViewOffset();
        const b = bounds(d), lift = h * (P.liftMobile || 0);
        Object.assign(fitO, { x: w / 2, y: h / 2 - lift, d });
        stats.fit = { mode: 'mobile', bind: dH >= dW ? 'h' : 'w', box: { l: w / 2 + b.x0 / (2 * th) * w, r: w / 2 + b.x1 / (2 * th) * w,
          t: h / 2 - b.y1 / (2 * tv) * h - lift, b: h / 2 - b.y0 / (2 * tv) * h - lift } };
      }
      // khung cúp lúc mới hiện (px trong hero) → các khối canh theo cúp (initHeroWords) nghe sự kiện 'ht:fit'
      if (w > 1) { el._trophyBox = stats.fit.box; el.dispatchEvent(new CustomEvent('ht:fit', { detail: stats.fit.box })); }
      camera.updateProjectionMatrix();
    }

    /* ---- render target + quầng sáng + vết loang ---- */
    const rtOpt = { type: T.HalfFloatType, samples: lite ? 2 : 4 };
    const rtInox = new T.WebGLRenderTarget(1, 1, rtOpt);
    // rtGlow có mipmap: shader ghép đọc alpha mờ (mức ~3) để vẽ viền tối khúc xạ; mọi lần đọc khác dùng textureLod(…, 0.)
    const rtGlow = new T.WebGLRenderTarget(1, 1, { ...rtOpt, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    const bloom = new UnrealBloomPass(new T.Vector2(1, 1), P.bloomStrength, P.bloomRadius, P.bloomThreshold);
    bloom.blendMaterial.colorWrite = false;   // chỉ lấy ảnh quầng sáng (renderTargetsHorizontal[0]) để tự ghép, không cộng đè vào rtGlow
    // …nhưng UnrealBloomPass vẫn vẽ lượt cộng đó (1 quad toàn màn vào rtGlow MSAA → thêm 1 lần resolve + dựng lại mipmap; đo ~6ms GPU
    // mỗi khung lúc đang loang) dù không ghi màu → bỏ hẳn lượt này. Hình không đổi.
    { const q = bloom.fsQuad, draw = q.render.bind(q); q.render = (r) => { if (q.material !== bloom.blendMaterial) draw(r); }; }
    const simOpt = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    let simA = new T.WebGLRenderTarget(1, 1, simOpt), simB = new T.WebGLRenderTarget(1, 1, simOpt);
    const simMat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: SIM_FS, depthTest: false, depthWrite: false,
      uniforms: { tPrev: { value: null }, uTexel: { value: new T.Vector2() }, uA: { value: new T.Vector2() }, uB: { value: new T.Vector2() },
        uAspect: { value: 1 }, uDt: { value: 0 }, uTime: { value: 0 }, uRadius: { value: P.radius }, uSplat: { value: 0 }, uEnergy: { value: 0 },
        uFade: { value: P.fade }, uSwirl: { value: P.swirl }, uDiffuse: { value: P.diffuse }, uWobble: { value: P.wobble }, uSoft: { value: P.softness },
        uSplatBg: { value: 0 }, uRadiusBg: { value: P.radius }, uFadeBg: { value: P.bgFade } } });
    const compMat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: COMP_FS, depthTest: false, depthWrite: false, defines: { TAPS: lite ? 6 : 9 },
      uniforms: { tInox: { value: rtInox.texture }, tGlow: { value: rtGlow.texture }, tBloom: { value: bloom.renderTargetsHorizontal[0].texture }, tMask: { value: simA.texture },
        uRes: { value: new T.Vector2(1, 1) }, uMaskTexel: { value: new T.Vector2() }, uLens: { value: new T.Vector2(.5, .5) },
        uPR: { value: 1 }, uTime: { value: 0 }, uExpInox: { value: 1 }, uExpGlow: { value: .93 }, uReveal: { value: 0 }, uLensR: { value: P.radius },
        uDisp: { value: P.dispersion }, uWarp: { value: P.warp }, uRefract: { value: P.refract }, uZoom: { value: P.zoom }, uThresh: { value: P.threshold },
        uLensOp: { value: P.lensOpacity }, uStreak: { value: P.streak }, uVeil: { value: P.bloomVeil }, uRim: { value: P.rim }, uRimLod: { value: 3 }, uLensWhite: { value: new T.Color() }, uLensTint: { value: new T.Color() },
        uEdgeNoise: { value: P.edgeNoise }, uEdgeScale: { value: P.edgeScale }, uEdgeW: { value: P.edgeWidth }, uDispEdge: { value: P.dispersionEdge }, uView: { value: 0 },
        uBgOn: { value: 0 }, uBgOp: { value: P.bgStain }, uBgEdge: { value: P.bgEdge }, uBgCol: { value: new T.Color() }, uBlend: { value: P.blend } } });
    const simQuad = new FullScreenQuad(simMat), compQuad = new FullScreenQuad(compMat);
    function clearSim() { for (const rt of [simA, simB]) { renderer.setRenderTarget(rt); renderer.clear(); } renderer.setRenderTarget(null); }

    /* ---- đổ thông số mỗi khung (đổi P lúc chạy là thấy ngay). Số gõ tay ngoài khoảng thanh trượt được kẹp ở đây cho shader khỏi lỗi ---- */
    function apply() {
      if (corner && corner.set(P.cornerRound)) {   // đổi bo góc trong → khối mới (số đỉnh đổi): gắn lại lớp inox, dựng lại bộ nắn mép + làm mịn + bản đồ độ dày
        geometry.dispose(); inoxGeo.dispose();   // bỏ bộ đệm GPU cũ, lần vẽ sau tạo lại theo mảng mới
        inoxGeo.setAttribute('position', geometry.attributes.position); inoxGeo.setAttribute('normal', geometry.attributes.normal.clone());
        inoxGeo.boundingBox = geometry.boundingBox.clone(); inoxGeo.boundingSphere = geometry.boundingSphere.clone();
        rounder = edgeRounder(geometry);
        N0 = rounder.fileR ? [geometry.attributes.normal.array.slice(), inoxGeo.attributes.normal.array.slice()] : null;
        model.edge = rounder.fileR ? rounder : null;
        smoothGlow = normalSmoother(geometry); smoothInox = [normalSmoother(inoxGeo)];
        const f = thicknessField(T, geometry);
        optics.field.texture.dispose(); optics.field = f;
        u.uThickness.value = f.texture; u.uMapMin.value = f.min; u.uMapSize.value = f.size;
        rest.key = ''; viewKey = '';
      }
      if (N0 && rounder.set(P.edgeRound)) {   // đổi độ bo mép → hình mới: dựng lại bộ làm mịn pháp tuyến (nhóm đỉnh / vùng phẳng theo hình mới) + khớp lại khung cúp
        geometry.attributes.normal.array.set(N0[0]); inoxGeo.attributes.normal.array.set(N0[1]);
        smoothGlow = normalSmoother(geometry); smoothInox = [normalSmoother(inoxGeo)];
        rest.key = ''; viewKey = '';
      }
      const vk = `${P.fitH},${P.fitCols},${P.fitHMobile},${P.fitWMobile},${P.liftMobile},${P.scaleMobile},${P.wordSizeMobile},${P.wordTopMobile},${P.wordBotMobile},${P.wordXMobile},${P.pitch},${P.yaw}`;
      if (vk !== viewKey) { viewKey = vk; fit(cssW, cssH); }
      colors.green.set(P.green); colors.blue.set(P.blue);
      u.uGlow.value = P.logoGlow; u.uScatter.value = P.logoScatter; u.uDensity.value = P.logoDensity; u.uPearl.value = P.logoPearl;
      u.uFluidScale.value = P.logoFlowScale; u.uFluidBlend.value = P.logoFlowBlend; u.uFluidSoftness.value = P.logoFlowSoftness; u.uFluidDepth.value = P.logoFlowDepth;
      u.uFluidGreen.value.set(P.logoFlowGreen); u.uFluidBlue.value.set(P.logoFlowBlue);
      bloom.strength = P.bloomStrength; bloom.radius = P.bloomRadius; bloom.threshold = P.bloomThreshold;
      if (!model.original) { inoxMat.color.set(P.inoxColor); inoxMat.roughness = P.inoxRoughness; inoxMat.clearcoat = P.inoxClearcoat; }
      inoxScene.environmentIntensity = P.inoxEnv; inoxKey.intensity = P.inoxKey;
      inoxMat.userData.wyBackDim.value = Math.min(1, Math.max(0, +P.backDim || 0));   // chung cho mọi vật liệu inox (cả GLB gốc + footer)
      for (const f of smoothInox) f(P.smoothInox, P.smoothBack);   // chỉ tính lại khi góc / công tắc đổi
      smoothGlow(P.smoothGlow, P.smoothBack);      // đổi màu / cường độ 2 vệt màu phản chiếu → dựng lại bản đồ phản chiếu, tối đa ~8 lần/giây khi đang kéo thanh trượt
      envWait = studio.pending(P);
      if (envWait && performance.now() - envAt > 120) { studio.update(P); inoxScene.environment = studio.texture; envAt = performance.now(); envWait = false; }
      const C = compMat.uniforms;
      C.uExpInox.value = P.inoxExposure; C.uExpGlow.value = P.glowExposure; C.uDisp.value = P.dispersion; C.uWarp.value = reduced ? 0 : P.warp;
      C.uRefract.value = P.refract; C.uZoom.value = P.zoom; C.uThresh.value = P.threshold; C.uLensOp.value = P.lensOpacity; C.uStreak.value = P.streak; C.uVeil.value = P.bloomVeil; C.uRim.value = P.rim;
      C.uLensWhite.value.set(P.lensWhite).convertLinearToSRGB(); C.uLensTint.value.set(P.lensTint).convertLinearToSRGB();   // shader ghép làm việc ở sRGB
      C.uBgCol.value.set(P.bgColor).convertLinearToSRGB(); C.uBgOp.value = Math.min(1, Math.max(0, P.bgStain)); C.uBgEdge.value = Math.max(0, P.bgEdge);
      C.uBlend.value = Math.min(1, Math.max(0, P.blend));
      C.uEdgeNoise.value = P.edgeNoise; C.uEdgeScale.value = Math.max(1, P.edgeScale); C.uEdgeW.value = Math.max(.001, P.edgeWidth); C.uDispEdge.value = P.dispersionEdge;
      C.uRimLod.value = Math.log2(Math.max(1, P.rimWidth * PR));   // viền tối dày ~rimWidth px CSS ở mọi tỉ lệ điểm ảnh
    }

    /* ---- kích thước: tỉ lệ điểm ảnh ≤ 1.7 (điện thoại ≤ 1.85), tổng ≤ 4.2 triệu điểm ảnh như KV ---- */
    let cssW = 1, cssH = 1, PR = 1, needsDraw = true, viewKey = '', view = 0, envAt = 0, envWait = false;
    const stats = { fps: 0, ms: 0, at: 0, w: 1, h: 1, pr: 1, hit: false, state: 'idle', radius: 0, reveal: 0, fit: null };   // số đo (gỡ lỗi)
    const dbs = new T.Vector2();
    function resize() {
      const r = el.getBoundingClientRect(); cssW = Math.max(1, Math.round(r.width)); cssH = Math.max(1, Math.round(r.height));
      PR = Math.min(cssW <= 760 ? 1.85 : (lite ? 1.5 : 1.7), devicePixelRatio || 1);
      if (cssW * cssH * PR * PR > 4.2e6) PR = Math.sqrt(4.2e6 / (cssW * cssH));
      renderer.setPixelRatio(PR); renderer.setSize(cssW, cssH, false);
      renderer.getDrawingBufferSize(dbs);
      rtInox.setSize(dbs.x, dbs.y); rtGlow.setSize(dbs.x, dbs.y);
      bloom.setSize(Math.round(cssW * .5), Math.round(cssH * .5));
      const sw = Math.max(64, Math.round(cssW * .32)), sh = Math.max(64, Math.round(cssH * .32));
      simA.setSize(sw, sh); simB.setSize(sw, sh); clearSim();
      simMat.uniforms.uTexel.value.set(1 / sw, 1 / sh); simMat.uniforms.uAspect.value = cssW / cssH;
      compMat.uniforms.uMaskTexel.value.set(1 / sw, 1 / sh); compMat.uniforms.uRes.value.copy(dbs); compMat.uniforms.uPR.value = PR;
      Object.assign(stats, { w: cssW, h: cssH, pr: PR });
      fit(cssW, cssH); needsDraw = true;
    }

    /* ---- con trỏ: chuột rê / ngón tay chạm-kéo (nhấc tay touchHold ms thì thả, như KV). Đứng trên nút / link = coi như không có con trỏ ---- */
    const ptr = { in: false, ui: false, mouse: true, uv: new T.Vector2(.5, .5), moved: false, speed: 0, t: 0, x: 0, y: 0, until: 0 };
    function setPtr(e) {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
      ptr.mouse = e.pointerType !== 'touch';   // vết loang trên nền chỉ theo chuột (chạm-kéo trên điện thoại là để cuộn trang)
      const v = ptr.t ? Math.hypot(x - ptr.x, y - ptr.y) / Math.max(8, now - ptr.t) * 1000 : 0;
      ptr.speed = ptr.speed * .6 + v * .4; ptr.t = now; ptr.x = x; ptr.y = y;
      ptr.uv.set(x / r.width, 1 - y / r.height); ptr.in = true; ptr.moved = true; ptr.bgMoved = true;
      ptr.ui = !!e.target.closest?.('a,button,input,select,textarea,label,[data-no-trophy]');
      kick();
    }
    el.addEventListener('pointermove', setPtr, { passive: true });
    el.addEventListener('pointerdown', (e) => { setPtr(e); if (e.pointerType === 'touch') ptr.until = Infinity; }, { passive: true });
    el.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') ptr.until = performance.now() + P.touchHold; });
    el.addEventListener('pointercancel', () => { ptr.until = performance.now() + P.touchHold; });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { ptr.in = false; ptr.t = 0; kick(); } });   // kick: section 3 vòng vẽ có thể đang nghỉ → cúp nghiêng về giữa

    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function hitTest(uv) { ndc.set(uv.x * 2 - 1, uv.y * 2 - 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(rigI.swing, true).length > 0; }

    /* ---- lượt quét mở màn: 1 đường chéo lượn qua cúp ---- */
    const intro = { on: false, t: 0, dur: 2.3, x0: .3, x1: .7, yc: .5, h: .3, px: 0, py: 0 };
    const v3 = new T.Vector3();
    function screenRect() {
      const b = geometry.boundingBox; let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
      for (let i = 0; i < 8; i++) {
        v3.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(glowMesh.matrixWorld).project(camera);
        const x = v3.x * .5 + .5, y = v3.y * .5 + .5; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { x0, x1, y0, y1 };
    }
    // force = true (api.intro()): chạy cả khi intro: false, giảm chuyển động hoặc đang ghim
    // Hết lượt quét — đi hết, bị cắt ngang (cuộn vào section 3) hoặc bỏ qua (intro: false / ?intro=0 / giảm chuyển động / đang ghim)
    // → 'ht:intro-end' trên hero (detail { skipped }), cờ el._introEnd = true. initHeroWords đợi tin này mới gõ chữ "Winners".
    function endIntro(skipped) {
      el._introEnd = true;
      el.dispatchEvent(new CustomEvent('ht:intro-end', { detail: { skipped: !!skipped } }));
    }
    function startIntro(force) {
      if (force !== true && (!P.intro || reduced || pin)) { endIntro(true); return; }
      const r = screenRect();
      Object.assign(intro, { on: true, t: 0, dur: Math.max(.2, P.introDur), x0: r.x0 + (r.x1 - r.x0) * .04, x1: r.x1 - (r.x1 - r.x0) * .04, yc: (r.y0 + r.y1) / 2, h: r.y1 - r.y0, px: 0, py: 0 });
      el.dispatchEvent(new CustomEvent('ht:intro-start'));
      kick();
    }

    /* ---- vòng vẽ ---- */
    const clock = { time: 0, flow: 0, wall: 0 }, tilt = { yaw: 0, pitch: 0, pres: 0 }, lens = new T.Vector2(.5, .5), prevUv = new T.Vector2();
    let lastFrame = 0, raf = 0, onScreen = true, ready = false, lastSplat = -1e9, lastHitAt = -1e9, lastRay = 0, hitCache = false;
    let hadPrev = false, dwell = 0, lensR = P.radius, revealOn = false, revealLv = 0, lastBg = -1e9, bgOn = false, simOn = false, objMix = 0, still = false;
    let glowLive = false, shadowTick = 0;   // lớp ngựa đang vẽ liên tục? · đếm khung để vẽ bóng đổ cách 1 khung
    const manual = { x: .5, y: .5, until: 0 };

    function frame(now) {
      const t0 = performance.now();
      if (lastFrame && now > lastFrame) stats.fps += (1000 / (now - lastFrame) - stats.fps) * .12;
      const rawDt = lastFrame ? (now - lastFrame) / 1000 : 0, dt = Math.min(rawDt, .05); lastFrame = now;
      apply();
      const motion = reduced ? 0 : 1;
      // nhịp thời gian như ngua.js: tốc độ × (.35 + năng lượng × 1.3); dòng màu nhân thêm "tốc độ màu chảy"
      const step = dt * P.speed * (.35 + P.energy * 1.3) * motion;
      clock.time += step; clock.flow += step * P.logoFlowSpeed; clock.wall += dt;
      u.uFluidTime.value = clock.flow; u.uTime.value = clock.time;

      if (ptr.until && now > ptr.until) { ptr.in = false; ptr.until = 0; ptr.t = 0; }
      // section 3 (story-intro.js báo qua 'aw:move'): s = cỡ cúp, dx / dy = dời tâm hình cúp (px), calm 0 → 1 = tắt dần chuyển động tự do
      // + tương tác (lơ lửng, lắc, vết loang, lượt quét) → cúp đứng ở tư thế nghỉ; nghiêng theo chuột thì theo bộ riêng aw.tilt (xem dưới)
      const aw = el._awMove, calm = aw ? Math.min(1, Math.max(0, aw.calm || 0)) : 0, live = 1 - calm;
      const present = ptr.in && !ptr.ui && calm <= 0;   // vết loang: chỉ ở hero
      ptr.speed *= Math.exp(-dt * 5);
      if (calm > 0 && intro.on) { intro.on = false; endIntro(false); }

      // lơ lửng + dao động như KV; có con trỏ thì nghiêng theo con trỏ, bớt tự xoay.
      // Nghiêng theo con trỏ chạy cả trong section 3: hero dùng P.tiltYaw / tiltPitch / follow / calm, section 3 gửi bộ riêng aw.tilt
      // (công cụ "Giới thiệu cuộn") → trộn 2 bộ theo calm. Không có aw.tilt thì nghiêng tắt dần theo calm như trước.
      const tOn = ptr.in && !ptr.ui, TS = calm > 0 ? aw.tilt || { yaw: 0, pitch: 0 } : null;
      const mixT = (a, b) => (TS ? a + ((b ?? a) - a) * calm : a);
      const tYaw = mixT(P.tiltYaw, TS?.yaw), tPitch = mixT(P.tiltPitch, TS?.pitch), tCalm = mixT(P.calm, TS?.calm);
      const k = 1 - Math.exp(-mixT(P.follow, TS?.follow) * dt);
      const yawTo = tOn ? (ptr.uv.x - .5) * 2 * tYaw * DEG : 0, pitchTo = tOn ? -(ptr.uv.y - .5) * 2 * tPitch * DEG : 0;
      tilt.yaw += (yawTo - tilt.yaw) * k * motion;
      tilt.pitch += (pitchTo - tilt.pitch) * k * motion;
      tilt.pres += ((tOn ? 1 : 0) - tilt.pres) * k;
      const tiltBusy = motion > 0 && Math.abs(yawTo - tilt.yaw) + Math.abs(pitchTo - tilt.pitch) > 6e-4;   // còn đang nghiêng tới góc đích (lệch > ~0.03°)
      const t = clock.time, sw = P.swing * (1 - tCalm * tilt.pres) * live;
      const spinY = el._srMove?.angle || 0;   // cuộn trang: cúp xoay ngược chiều dải card (spiral-ribbon.js báo qua 'sr:move')
      // thu nhỏ quanh gốc cảnh rồi dời bù (px → đơn vị cảnh ở độ sâu gốc) để TÂM HÌNH cúp tới đúng chỗ section 3 muốn
      const sc = aw ? Math.max(.02, aw.s || 1) : 1;
      let mx = 0, my = 0;
      if (aw && stats.fit) {
        const b = stats.fit.box, cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2;
        const upp = 2 * Math.tan(camera.fov * DEG / 2) * fitO.d / cssH;
        mx = (cx + (aw.dx || 0) - (fitO.x + sc * (cx - fitO.x))) * upp;
        my = -(cy + (aw.dy || 0) - (fitO.y + sc * (cy - fitO.y))) * upp;
      }
      for (const r of [rigI, rigG]) {
        r.root.rotation.x = P.pitch * DEG;
        r.root.scale.setScalar(sc);
        r.root.position.copy(camX).multiplyScalar(mx).addScaledVector(camY, my);
        r.swing.position.y = Math.sin(t * P.floatRate) * P.float * live;
        // section 3: thay chuyển động bằng tư thế nghỉ nghiêng nhẹ (aw.yaw / aw.pitch, độ) để chrome vẫn bắt sáng khi đứng yên
        r.swing.rotation.set(tilt.pitch + (aw?.pitch || 0) * DEG, P.yaw * DEG + tilt.yaw + Math.sin(t * P.swingRate) * sw + spinY + (aw?.yaw || 0) * DEG, Math.sin(t * P.swingRate * 1.36) * sw * .18 + (aw?.roll || 0) * DEG);
        r.root.updateMatrixWorld(true);
      }

      // con trỏ có nằm trên cúp không (raycast ≤ ~33 lần/giây khi rê, ~16 lần/giây khi đứng yên; hở ≤ hoverGrace ms giữa 2 lần trúng vẫn
      // tính là đang rê, để vệt không đứt ở khe hở). hoverArea 'hero' = không cần trúng cúp. src: nguồn đang đóng dấu vết loang
      let src = '', sx = 0, sy = 0, speed = 0, onObj = false;
      if (present) {
        if (P.hoverArea === 'hero') hitCache = true;
        else if (now - lastRay > (ptr.moved ? 30 : 60)) { hitCache = hitTest(ptr.uv); lastRay = now; ptr.moved = false; }
        if (hitCache) lastHitAt = now;
        onObj = hitCache || now - lastHitAt < P.hoverGrace;
      }
      // nối cúp ↔ nền: objMix 1 = đang trên cúp, 0 = trên nền; đổi dần (vào blendIn giây, ra blendOut giây) → rời cúp thì vết cúp yếu
      // + thuôn dần trong khi vết nền mọc ra cùng bề rộng, đi vào cúp thì ngược lại → 1 vệt liền, không đứt ở mép cúp
      objMix = !present ? 0 : onObj ? Math.min(1, objMix + dt / Math.max(.01, P.blendIn)) : Math.max(0, objMix - dt / Math.max(.01, P.blendOut));
      const om = smooth(objMix);
      if (present && om > .001) { src = 'pointer'; sx = ptr.uv.x; sy = ptr.uv.y; speed = ptr.speed; if (!el.classList.contains('is-used')) el.classList.add('is-used'); }
      stats.hit = present && hitCache;
      if (intro.on) {
        // đếm theo đồng hồ thật (dt của vòng vẽ bị kẹp ≤ 50ms → máy rớt khung thì lượt quét chậm lại, kéo dài như bị lag).
        // Kẹp 120ms / khung để tab vừa quay lại không nhảy cóc. Vết loang nối liền 2 điểm liên tiếp nên khung thưa vẫn ra 1 vệt liền.
        const idt = Math.min(rawDt, .12);
        intro.t += idt; const e = smooth(intro.t / intro.dur);
        const ix = intro.x0 + (intro.x1 - intro.x0) * e, iy = intro.yc + intro.h * (P.introWave * Math.sin(e * Math.PI * 2.2) - .04);
        if (!src) { src = 'intro'; sx = ix; sy = iy; speed = intro.px ? Math.hypot(ix - intro.px, iy - intro.py) * cssH / Math.max(idt, 1e-3) : 0; }
        intro.px = ix; intro.py = iy;
        if (intro.t >= intro.dur) { intro.on = false; endIntro(false); }
      }
      if (!src && manual.until > now) { src = 'manual'; sx = manual.x; sy = manual.y; }
      if (!src && pin) { src = 'pin'; sx = pin[0]; sy = pin[1]; }
      if (calm > 0) src = '';   // section 3: tắt hết vết loang (vết đang có tự phai)
      const splat = !!src, str = src === 'pointer' ? om : splat ? 1 : 0;   // độ mạnh đóng dấu vết cúp (kênh R)
      // chuột ở NỀN (hoặc đang rời cúp) → đóng dấu vết loang nền (kênh B) mạnh dần theo 1 − objMix, không kéo lớp ngựa
      // 1 = vừa rê (có pointermove từ khung trước — máy chậm khung thưa vẫn đúng), giảm dần về 0 khi đứng yên quá bgIdle giây
      const bgMove = ptr.bgMoved ? 1 : ptr.t ? Math.max(0, 1 - (performance.now() - ptr.t) / (Math.max(.02, +P.bgIdle || .12) * 1000)) : 0;
      ptr.bgMoved = false;
      const bgStr = present && ptr.mouse && P.bgStain > 0 && P.hoverArea === 'object' && (!src || src === 'pointer') ? (1 - om) * bgMove : 0;
      const bgSplat = bgStr > .001;
      if (bgSplat) { sx = ptr.uv.x; sy = ptr.uv.y; lastBg = now; }

      const S = simMat.uniforms;
      const growT = Math.max(.05, P.growTime);
      if (splat || bgSplat) { S.uB.value.set(sx, sy); S.uA.value.copy(hadPrev ? prevUv : S.uB.value); prevUv.set(sx, sy); hadPrev = true; }
      else hadPrev = false;
      if (splat) {
        dwell = Math.min(growT, dwell + dt * (1 - smooth(speed / 700)) * str);   // đứng yên lâu trên cúp → vệt loang rộng dần
        lastSplat = now; lens.lerp(S.uB.value, 1 - Math.exp(-P.lensFollow * dt));
        if (lens.distanceToSquared(S.uB.value) > .04) lens.copy(S.uB.value);
      }
      if (str < .5) dwell = Math.max(0, dwell - dt * P.shrink);
      const radius = P.radius * (1 + P.grow * smooth(dwell / growT));
      lensR += (radius - lensR) * (1 - Math.exp(-6 * dt));
      revealLv += (str - revealLv) * (1 - Math.exp(-(str > revealLv ? P.revealIn : P.fade * 1.6) * dt));

      // revealOn: vết trên cúp còn → cần lớp ngựa + bloom (nặng). bgOn: chỉ vết nền còn → chỉ chạy mô phỏng (texture 1/3 cỡ, rẻ)
      revealOn = now - lastSplat < (1 / Math.max(P.fade, .05) + .6) * 1000;
      bgOn = P.bgStain > 0 && now - lastBg < (1 / Math.max(P.bgFade, .05) + .6) * 1000;
      const wasSim = simOn; simOn = revealOn || bgOn;
      if (simOn) {
        S.tPrev.value = simA.texture; S.uDt.value = dt; S.uTime.value = clock.wall; S.uSplat.value = str;
        S.uEnergy.value = Math.min(1, .2 + speed / 1000); S.uRadius.value = radius;
        S.uFade.value = Math.max(.05, P.fade); S.uSwirl.value = P.swirl * (reduced ? .2 : 1); S.uDiffuse.value = P.diffuse;
        S.uWobble.value = P.wobble; S.uSoft.value = Math.min(1, Math.max(.02, P.softness));
        // vết nền lúc mới mọc ra (objMix còn cao) rộng bằng vết cúp, thu dần về cỡ của nó → bề rộng vệt liền mạch qua chỗ nối
        S.uSplatBg.value = bgStr; S.uRadiusBg.value = P.radius * Math.max(.1, P.bgRadius) * (1 - om) + radius * om; S.uFadeBg.value = Math.max(.05, P.bgFade);
        renderer.setRenderTarget(simB); simQuad.render(renderer); [simA, simB] = [simB, simA];
      } else if (wasSim) clearSim();
      if (revealOn || view === 3) {
        key.shadow.needsUpdate = !glowLive || (++shadowTick & 1) === 0;   // khung đầu của mỗi lần loang luôn vẽ bóng mới, sau đó cách 1 khung
        glowLive = true;
        renderer.setRenderTarget(rtGlow); renderer.render(glowScene, camera); bloom.render(renderer, null, rtGlow, dt, false);
      } else glowLive = false;

      renderer.setRenderTarget(rtInox); renderer.render(inoxScene, camera);
      const C = compMat.uniforms;
      C.uExpInox.value = P.inoxExposure * (1 - P.inoxDim * revealLv);
      C.tMask.value = simA.texture; C.uReveal.value = revealOn ? 1 : 0; C.uBgOn.value = bgOn ? 1 : 0; C.uTime.value = clock.wall; C.uLens.value.copy(lens); C.uLensR.value = lensR;
      renderer.setRenderTarget(null); compQuad.render(renderer);
      needsDraw = false;
      // làm tròn px khi cuộn có thể để calm = .9999 ngay mốc thu nhỏ xong. Section 3: nghỉ khi cúp đã nghiêng tới góc đích và không còn
      // chạm dở (ptr.until) — rê chuột / rời hero sẽ kick() lại
      still = calm >= .999 && !tiltBusy && !ptr.until;
      Object.assign(stats, { state: src || (bgSplat ? 'bg' : revealOn || bgOn ? 'fade' : still ? 'still' : 'idle'), radius: lensR, reveal: revealLv, scale: sc, tilt: [+(tilt.yaw / DEG).toFixed(2), +(tilt.pitch / DEG).toFixed(2)], at: now, ms: performance.now() - t0 });
    }

    function loop(now) {
      raf = 0;
      if (!onScreen || document.hidden) return;
      if (now - lastFrame >= MIN_FRAME_MS || !lastFrame) frame(now);
      // giảm chuyển động: không tự chạy, chỉ vẽ khi người dùng rê / vết loang đang phai / vừa đổi kích thước / đổi thông số.
      // section 3 đã tắt hết chuyển động + đã nghiêng xong theo con trỏ (still): cúp đứng yên → nghỉ, chỉ vẽ lại khi cuộn ('aw:move') / rê chuột / đổi cỡ
      const busy = revealOn || bgOn || intro.on || needsDraw || envWait || manual.until > now;
      if (busy || (!still && (!reduced || ptr.in || pin))) raf = requestAnimationFrame(loop);
    }
    function kick() {
      if (raf || !ready || !onScreen || document.hidden) return;
      if (performance.now() - lastFrame > 200) lastFrame = 0;   // nghỉ lâu → khung đầu dt = 0, không giật
      raf = requestAnimationFrame(loop);
    }

    /* ---- dựng xong: biên dịch shader trước (không giật lần rê đầu), vẽ khung đầu, hiện canvas ---- */
    apply(); resize();
    for (const r of [rigI, rigG]) { r.root.rotation.x = P.pitch * DEG; r.swing.rotation.set(0, P.yaw * DEG, 0); r.root.updateMatrixWorld(true); }
    say('Đang biên dịch shader…');
    await Promise.all([renderer.compileAsync(inoxScene, camera), renderer.compileAsync(glowScene, camera)]);
    renderer.setRenderTarget(simB); simQuad.render(renderer);
    key.shadow.needsUpdate = true;
    renderer.setRenderTarget(rtGlow); renderer.render(glowScene, camera); bloom.render(renderer, null, rtGlow, 0, false);
    clearSim();
    ready = true;
    frame(performance.now());

    new ResizeObserver(() => { resize(); if (reduced) kick(); }).observe(el);
    el.addEventListener('sr:move', () => { needsDraw = true; kick(); });   // dải cuộn → cúp xoay theo (vòng vẽ có thể đang nghỉ)
    el.addEventListener('aw:move', () => { needsDraw = true; kick(); });   // section 3 cuộn → cúp thu nhỏ / dời / đứng yên
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; kick(); }, { rootMargin: '60px 0px' }).observe(el);
    document.addEventListener('visibilitychange', kick);
    el.classList.add('is-ready'); say('');
    kick();
    // lượt quét mở màn: đợi opts.introAfter (trang chủ: màn loading tan + chữ "WeYoung" gõ xong — xem index.html) rồi mới đếm
    // introDelay, kẻo quét lúc còn bị che / chen ngang lúc chữ đang gõ
    Promise.resolve(opts.introAfter).catch(() => {}).then(() => setTimeout(startIntro, Math.max(0, P.introDelay) * 1000));

    const api = {
      el, params: P, defaults: D, renderer, camera, model, stats, reduced, lite,
      /** đóng dấu vết loang tại (x, y) 0..1 theo khung hero (góc dưới-trái là (0, 0)) trong ms mili-giây; gọi liên tục để vẽ đường quét */
      reveal(x = .5, y = .5, ms = 900) { Object.assign(manual, { x, y, until: performance.now() + ms }); kick(); },
      /** chạy lượt quét ngay (kể cả khi intro: false) */
      intro: () => startIntro(true),
      /** ghim vết loang tại (x, y) 0..1 (góc dưới-trái = (0, 0)) để xem / chụp không cần giữ chuột; pin(null) = bỏ ghim */
      pin(x, y) { pin = x == null ? null : [+x, +y]; kick(); return pin; },
      get pinned() { return pin; },
      /** chế độ xem: 0 kết quả · 1 mặt nạ vết loang · 2 chỉ inox · 3 chỉ lớp lộ ra */
      view(n) { view = Math.max(0, Math.min(3, n | 0)); compMat.uniforms.uView.value = view; needsDraw = true; kick(); return view; },
      /** vẽ lại ngay sau khi đổi params (máy bật giảm chuyển động thì vòng vẽ nghỉ khi không có tương tác) */
      refresh() { needsDraw = true; kick(); },
      dispose() {
        cancelAnimationFrame(raf); ready = false; api.onDispose?.();
        [rtInox, rtGlow, simA, simB].forEach((r) => r.dispose()); bloom.dispose(); simMat.dispose(); compMat.dispose(); simQuad.dispose(); compQuad.dispose();
        geometry.dispose(); inoxGeo.dispose(); optics.material.dispose(); optics.field.texture.dispose(); inoxMat.dispose(); studio.dispose(); renderer.dispose(); el._wyTrophy = 0;
      },
    };
    window.WYTrophy = api;
    return api;
  } catch (e) {
    console.error(e);
    el.classList.add('is-error');
    el._introEnd = true;   // không có cúp → không có lượt quét: chữ "Winners" khỏi phải đợi
    el.dispatchEvent(new CustomEvent('ht:intro-end', { detail: { skipped: true } }));
    say('Không dựng được chiếc cúp: ' + (e && e.message || e));
    return false;
  }
}

/* =====================================================================================================================
   [HIỆU ỨNG] initHeroText(root) — chữ hiện kiểu WeYoung (docs/04-animation.md):
     • [data-goo-text]: "chất lỏng → chữ" 1.33s — bộ lọc SVG riêng (blur + ngưỡng alpha 0 0 0 16 −6), ký tự hiện dần theo thứ tự đọc
     • [data-blur-text]: "mờ → rõ" 1.1s (.wy-bt)
   Các phần tử lần lượt cách nhau 0.12s theo vị trí (trên trước, trái trước phải). Trả { play() } — gọi khi 3D xong; tự chạy sau 4.5s.
   ===================================================================================================================== */
export function initHeroText(sel = document) {
  const root = typeof sel === 'string' ? document.querySelector(sel) : sel;
  const api = { play() {} };
  if (!root || root._wyText) return api;
  root._wyText = 1;
  const html = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { html.classList.remove('wy-anim'); return api; }
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
  document.body.appendChild(svg);

  const goos = [...root.querySelectorAll('[data-goo-text]')].map((el, i) => {
    const id = 'wy-gt-' + i + '-' + Math.random().toString(36).slice(2, 6), chars = [];
    const sr = document.createElement('span'); sr.className = 'wy-sr'; sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    for (const node of [...el.childNodes]) {
      if (node.nodeName === 'BR') { vis.appendChild(document.createElement('br')); continue; }
      for (const part of (node.textContent || '').normalize('NFC').split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { vis.appendChild(document.createTextNode(' ')); continue; }
        const w = document.createElement('span'); w.className = 'gt-w';
        for (const ch of part) { const c = document.createElement('span'); c.className = 'gt-c'; c.textContent = ch; c.style.opacity = '0'; w.appendChild(c); chars.push(c); }
        vis.appendChild(w);
      }
    }
    el.textContent = ''; el.append(sr, vis); el.classList.add('gt-ready');
    const f = document.createElementNS(NS, 'filter'); f.id = id;
    for (const [a, v] of [['x', '-20%'], ['y', '-40%'], ['width', '140%'], ['height', '180%'], ['color-interpolation-filters', 'sRGB']]) f.setAttribute(a, v);
    const blur = document.createElementNS(NS, 'feGaussianBlur'); blur.setAttribute('in', 'SourceGraphic'); blur.setAttribute('stdDeviation', '0'); blur.setAttribute('result', 'b');
    const cm = document.createElementNS(NS, 'feColorMatrix'); cm.setAttribute('in', 'b'); cm.setAttribute('type', 'matrix'); cm.setAttribute('values', '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6');
    f.append(blur, cm); svg.appendChild(f);
    return { el, id, blur, chars };
  });
  const blurs = [...root.querySelectorAll('[data-blur-text]')];
  blurs.forEach((b) => b.classList.add('wy-bt'));

  function runGoo(g, delay) {
    const fs = parseFloat(getComputedStyle(g.el).fontSize) || 40, D = 1330, n = g.chars.length;
    let t0 = 0;
    const tick = (now) => {
      if (!t0) t0 = now + delay * 1000;
      const p = Math.min(1, Math.max(0, (now - t0) / D)), k = Math.pow(1 - p, 1.4);
      g.el.style.filter = p < 1 ? `url(#${g.id}) blur(${(fs * .27 * k).toFixed(2)}px)` : '';
      g.blur.setAttribute('stdDeviation', (fs * .252 * Math.pow(1 - p, 1.6)).toFixed(2));
      g.chars.forEach((c, i) => { const d = n > 1 ? i / (n - 1) : 0; c.style.opacity = smooth((p - d * .4) / .45).toFixed(3); });
      if (p < 1) requestAnimationFrame(tick);
    };
    g.el.style.filter = `url(#${g.id}) blur(${(fs * .27).toFixed(2)}px)`;
    requestAnimationFrame(tick);
  }

  let played = false;
  api.play = () => {
    if (played) return; played = true;
    const go = () => {
      const items = [...goos.map((g) => ({ el: g.el, run: (d) => runGoo(g, d) })), ...blurs.map((b) => ({ el: b, run: (d) => { b.style.setProperty('--bt-d', d + 's'); b.classList.add('is-in'); } }))];
      items.map((it) => { const r = it.el.getBoundingClientRect(); return { ...it, top: Math.round(r.top / 8), left: r.left }; })
        .sort((a, b) => a.top - b.top || a.left - b.left)
        .forEach((it, i) => it.run(i * .12));
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(go, go);
  };
  setTimeout(api.play, 4500);
  return api;
}

/* =====================================================================================================================
   [HIỆU ỨNG] Màng goo SVG nối các viên nút thành 1 khối chất lỏng (frontend-kit docs/08-gooey.md §A "gooMembrane").
   Màu viên do CSS quyết định (.ftg-fill / .ftg-stop). opts.ring: viền sáng mảnh chạy theo cả cổ nối (độ đậm 0..1, mặc định .16 — cần khi
   viên đen trên nền tối; viên trắng thì 0) · opts.bridge: bề dày cổ nối (px).
   items: các phần tử · pairs: các cặp [i, j] cần nối: 2 viên đứng cạnh nhau thì nối ngang, chồng nhau thì nối dọc, cổ đặt giữa phần giao.
   Viên đang mờ (menu bung / thu) thì viên + cổ nối mờ theo → qua bộ lọc, viên "tan" vào cổ như giọt nước. Viên ẩn (bề rộng 0) bỏ qua.
   Trả { draw, redraw(ms), setHi(el) }: redraw(ms) vẽ lại mỗi khung trong ms (khi CSS đang chuyển động).
   ===================================================================================================================== */
let gooN = 0;
export function gooMembrane(host, items, pairs, opts = {}) {
  const NS = 'http://www.w3.org/2000/svg', reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mk = (tag, at = {}) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const uid = 'htg' + (++gooN);
  const layer = mk('svg', { class: 'ftg-layer', 'aria-hidden': 'true' }), defs = mk('defs');
  // nhoè → cắt ngưỡng alpha (dính nhau) → lấy màu mềm ở mối nối; + viền 1px = bóng đã cắt trừ bóng co vào 1px
  const filter = mk('filter', { id: uid, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
  filter.innerHTML = `<feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/>
    <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" result="sil"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="cb"/>
    <feComponentTransfer in="cb" result="cs"><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
    <feComposite in="cs" in2="sil" operator="in" result="fill"/>
    <feMorphology in="sil" operator="erode" radius="1" result="inner"/>
    <feComposite in="sil" in2="inner" operator="out" result="edge"/>
    <feFlood flood-color="#fff" flood-opacity="${opts.ring ?? .16}" result="rc"/>
    <feComposite in="rc" in2="edge" operator="in" result="ring"/>
    <feMerge><feMergeNode in="fill"/><feMergeNode in="ring"/></feMerge>`;
  defs.append(filter);
  const g = mk('g', { filter: `url(#${uid})` });
  layer.append(defs, g); host.prepend(layer);
  const bridges = pairs.map(([i, j], n) => {
    const grad = mk('linearGradient', { id: `${uid}-${n}`, gradientUnits: 'userSpaceOnUse' });
    const a = mk('stop', { class: 'ftg-stop', offset: 0 }), b = mk('stop', { class: 'ftg-stop', offset: 1 });
    grad.append(a, b); defs.append(grad);
    const path = g.appendChild(mk('path', { fill: 'none', stroke: `url(#${uid}-${n})`, 'stroke-width': opts.bridge || 8, 'stroke-linecap': 'round' }));
    return { i, j, grad, a, b, path };
  });
  const shapes = items.map(() => g.appendChild(mk('rect', { class: 'ftg-fill' })));
  let hiEl = null;
  function draw() {
    const H = host.getBoundingClientRect(), R = items.map((el) => el.getBoundingClientRect());
    const op = items.map((el, i) => {
      if (R[i].width < 1 || R[i].height < 1) return 0;
      const cs = getComputedStyle(el);
      return cs.visibility === 'hidden' ? 0 : Math.min(1, +cs.opacity);
    });
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    shapes.forEach((s, i) => {
      const r = R[i];
      s.setAttribute('opacity', op[i]);
      if (!op[i]) return;
      s.setAttribute('x', r.left - H.left); s.setAttribute('y', r.top - H.top);
      s.setAttribute('width', r.width); s.setAttribute('height', r.height); s.setAttribute('rx', Math.min(r.width, r.height) / 2);
      x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
    });
    if (x1 > x0) {   // vùng lọc theo khung thật (+ lề cho độ nhoè), menu thả xuống không bị cắt
      filter.setAttribute('x', x0 - H.left - 40); filter.setAttribute('y', y0 - H.top - 40);
      filter.setAttribute('width', x1 - x0 + 80); filter.setAttribute('height', y1 - y0 + 80);
    }
    bridges.forEach((br) => {
      const { i, j, grad, path } = br;
      let a = R[i], b = R[j];
      const o = Math.min(op[i], op[j]);
      path.setAttribute('stroke-opacity', o);
      if (!o) { path.setAttribute('d', ''); return; }
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      br.iFirst = oy >= ox ? a.left <= b.left : a.top <= b.top;   // gradient chạy từ viên trái / trên → setHi cần biết đầu nào là viên nào
      if (!br.iFirst) [a, b] = [b, a];
      if (oy >= ox) {   // cạnh nhau → cổ ngang
        const y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2 - H.top;
        grad.setAttribute('x1', a.right - H.left - 18); grad.setAttribute('x2', b.left - H.left + 18); grad.setAttribute('y1', y); grad.setAttribute('y2', y);
        path.setAttribute('d', `M ${a.left + a.width / 2 - H.left} ${y} H ${b.left + b.width / 2 - H.left}`);
      } else {          // chồng nhau → cổ dọc
        const x = (ox > 0 ? (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2 : (a.left + a.right + b.left + b.right) / 4) - H.left;
        grad.setAttribute('y1', a.bottom - H.top - 18); grad.setAttribute('y2', b.top - H.top + 18); grad.setAttribute('x1', x); grad.setAttribute('x2', x);
        path.setAttribute('d', `M ${x} ${a.top + a.height / 2 - H.top} V ${b.top + b.height / 2 - H.top}`);
      }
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
  const ro = new ResizeObserver(() => redraw()); [host, ...items].forEach((n) => ro.observe(n));
  function setHi(el) {   // viên nổi bật: màu lấn vào cổ nối (stop .3 / .7)
    hiEl = el;
    shapes.forEach((s, i) => s.classList.toggle('is-hi', items[i] === el));
    bridges.forEach(({ i, j, a, b, iFirst = true }) => {
      const first = iFirst ? items[i] : items[j], last = iFirst ? items[j] : items[i];
      a.classList.toggle('is-hi', first === el); b.classList.toggle('is-hi', last === el);
      a.setAttribute('offset', first === el ? .3 : 0); b.setAttribute('offset', last === el ? .7 : 1);
    });
  }
  return { draw, redraw, setHi, get hi() { return hiEl; } };
}

/* =====================================================================================================================
   [HIỆU ỨNG] initHeroNav(sel) — nav pill góc trên phải (frontend-kit docs/07-icon-tuong-tac.md "Nav pill #hnav"):
     • hàng trên: ☰ · avatar, viên TRẮNG (chữ + icon đen) cao 50 cách nhau 6px, nối bằng màng goo — nổi trên nền tối của hero
     • rê chuột / focus bàn phím 1 viên: viên chuyển xanh --g (chữ + icon vẫn đen), viên bên cạnh dạt ra 5px, cổ nối giãn theo
     • bấm ☰ → .open: menu bung xuống từng mảnh (55ms / mảnh, có nảy), nối dọc bằng cổ goo; ☰ xoay thành ✕
     • thu lại: bấm ✕, Esc (trả focus về ☰), bấm ra ngoài, bấm 1 mục
   Không có JS: viên tự có nền trắng, vẫn bấm được (chỉ menu không mở).
   ===================================================================================================================== */
export function initHeroNav(sel = '#hnav') {
  const nav = typeof sel === 'string' ? document.querySelector(sel) : sel;
  if (!nav || nav._wyNav) return false;
  const burger = nav.querySelector('.hn-burger');
  const row = [...nav.querySelectorAll('.hn-row > .hn-i')], links = [...nav.querySelectorAll('.hn-menu .hn-i')];
  if (!burger || !row.length) return false;
  nav._wyNav = 1;
  const items = [...row, ...links], bi = row.indexOf(burger);
  const pairs = row.slice(1).map((_, k) => [k, k + 1]);
  links.forEach((_, k) => pairs.push([k ? row.length + k - 1 : bi, row.length + k]));
  const m = gooMembrane(nav, items, pairs, { bridge: 9, ring: 0 });

  let open = false;
  const setOpen = (v, focusBack) => {
    if (open === v) return;
    open = v; nav.classList.toggle('open', v);
    if (v) nav.classList.remove('is-hidden-scroll');
    burger.setAttribute('aria-expanded', String(v)); burger.setAttribute('aria-label', v ? 'Đóng menu' : 'Menu');
    m.redraw(v ? 1000 : 700);
    if (!v && focusBack) burger.focus();
  };
  burger.addEventListener('click', () => setOpen(!open));
  links.forEach((a) => a.addEventListener('click', () => setOpen(false)));
  // viên nào chạy xong chuyển động (bung / thu / dạt) → vẽ màng thêm 1 lần đúng trạng thái cuối
  // (máy chậm / trang đang nặng thì khung hình thưa, cửa sổ vẽ lại theo thời gian ở trên có thể hụt)
  nav.addEventListener('transitionend', (e) => { if (e.target.classList?.contains('hn-i')) m.redraw(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false, true); });
  document.addEventListener('pointerdown', (e) => { if (open && !nav.contains(e.target)) setOpen(false); });

  // nổi bật: chuột (bỏ qua chạm) + focus bàn phím; viên nổi bật đứng yên, 2 bên dạt 5px
  const highlight = (el) => {
    if (el === m.hi) return;
    items.forEach((b) => b.classList.toggle('is-hi', b === el));
    const k = row.indexOf(el);
    row.forEach((b, i) => { b.style.translate = k < 0 || i === k ? '' : `${5 * Math.sign(i - k)}px 0`; });
    const linkIndex = links.indexOf(el);
    links.forEach((b, i) => { b.style.translate = linkIndex < 0 || i === linkIndex ? '' : `0 ${5 * Math.sign(i - linkIndex)}px`; });
    m.setHi(el); m.redraw(300);
  };
  items.forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') highlight(el); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) highlight(el); });
    el.addEventListener('blur', () => { if (m.hi === el) highlight(null); });
  });
  nav.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') highlight(null); });

  // TrÃªn Ä‘iá»‡n thoáº¡i, áº©n nav khi cuá»™n xuá»‘ng vÃ  hiá»‡n láº¡i khi cuá»™n lÃªn.
  const mobileNav = matchMedia('(max-width: 760px)');
  let lastY = window.scrollY;
  let scrollRaf = 0;
  // [mobile-perf] đáy trang (chặn nảy cuộn iOS) chỉ đo lại khi đã gần tới đáy đã biết — đọc scrollHeight ở mọi khung cuộn ép tính lại layout
  let maxY = 0;
  const bottomY = (y) => { if (y > maxY - 200) maxY = document.documentElement.scrollHeight - innerHeight; return maxY; };
  addEventListener('resize', () => { maxY = 0; }, { passive: true });
  const updateVisibility = () => {
    scrollRaf = 0;
    const y = Math.max(0, Math.min(window.scrollY, bottomY(window.scrollY)));
    if (!mobileNav.matches || y < 24 || open || nav.querySelector(':focus-visible')) {
      nav.classList.remove('is-hidden-scroll');
      lastY = y;
    } else if (Math.abs(y - lastY) > 3) {
      nav.classList.toggle('is-hidden-scroll', y > lastY);
      lastY = y;
    }
  };
  const onScroll = () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateVisibility);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  mobileNav.addEventListener('change', () => {
    lastY = window.scrollY;
    nav.classList.remove('is-hidden-scroll');
  });
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden-scroll'));
  return true;
}

/* =====================================================================================================================
   [HIỆU ỨNG] initPageTop(sel) — trang luôn bắt đầu từ đầu:
     • F5 / tải lại: trình duyệt không khôi phục vị trí cuộn cũ (history.scrollRestoration = 'manual') → luôn mở ở đầu trang,
       kể cả khi URL có #… (người dùng đã tự cuộn trong lúc trang đang tải thì thôi, không kéo ngược lại)
     • bấm logo (sel, mặc định a.ht-home trên-trái): cuộn mượt về đầu trang, dừng "Chạy thử" của ribbon nếu đang chạy.
       Logo trỏ sang trang khác / bấm kèm Ctrl·Cmd·Shift (mở tab mới) thì link đi bình thường. Không có JS: link tải lại trang → vẫn ở đầu.
   ===================================================================================================================== */
/* cuộn trang tới top (px): trang có Lenis (smooth-scroll.js → window.WYLenis) thì đi qua Lenis (cùng nhịp mượt, không giành nhau),
   không thì cuộn gốc ('instant' bỏ qua CSS scroll-behavior: smooth) */
function pageScroll(top, smooth) {
  const L = window.WYLenis;
  if (L) L.scrollTo(top, { immediate: !smooth, force: true });
  else scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
}

export function initPageTop(sel = '.ht-home') {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let touched = false;
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, () => { touched = true; }, { once: true, passive: true });
  const toTop = () => { if (!touched) pageScroll(0, false); };
  toTop();
  if (document.readyState === 'complete') requestAnimationFrame(toTop);
  else addEventListener('load', () => requestAnimationFrame(toTop), { once: true });

  const homes = typeof sel === 'string' ? [...document.querySelectorAll(sel)] : [sel].filter(Boolean);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const page = (u) => u.origin + u.pathname.replace(/index\.html?$/i, '');
  for (const home of homes) {
    if (home._wyTop) continue;
    home._wyTop = 1;
    home.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (home.href && page(new URL(home.href, location.href)) !== page(location)) return;
      e.preventDefault();
      window.WYRibbon?.stopPlay?.(); window.WYStory?.stopPlay?.();
      pageScroll(0, !reduce.matches);
    });
  }
  return !!homes.length;
}

/* =====================================================================================================================
   Theme theo nền cho 2 cụm cố định (cụm trên #wytop, thanh dưới #wybar): đường ngang y (px so với màn) đang cắt khối nào?
   Khối nền SÁNG = .frame không phải .frame--dark (Impact / Culture & Trend) → cụm thêm .is-light (CSS đổi sang theme đen).
   Danh sách .frame là danh sách sống: khối thêm vào trang sau vẫn được tính. Chỉ đo khi cuộn / đổi cỡ (gộp 1 lần mỗi khung).
   ===================================================================================================================== */
const themeFrames = document.getElementsByClassName('frame');
function lightAt(y) {
  for (const f of themeFrames) {
    if (f.classList.contains('frame--dark')) continue;
    const b = f.getBoundingClientRect();
    if (b.top <= y && b.bottom >= y) return true;
  }
  return false;
}
function watchScroll(fn) {
  let raf = 0;
  const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn(); }); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  fn();
  return queue;
}

/* =====================================================================================================================
   [HIỆU ỨNG] initTopBar(sel) — cụm trên CỐ ĐỊNH xuyên suốt trang (logo Wy26 trên-trái · nav pill trên-phải, #wytop):
     • đổi theme theo khối nằm dưới hàng nav: nền tối (hero) → viên trắng, icon đen; nền SÁNG → .is-light: viên đen, icon + chữ trắng
       (rê / focus vẫn viên xanh, icon đen). Logo Layered Type nhiều màu, viền đậm → đọc rõ trên cả 2 nền, giữ nguyên.
     • Logo Wy26 phóng theo quãng cuộn khi ô logo footer tiến tới hàng logo cố định.
       Phóng bằng TRANSFORM (chỉ GPU ghép hình): vừa bắt đầu phóng, khung logo đặt 1 lần đúng cỡ ô footer (.is-dock-fixed) → canvas
       <layered-type> vẽ 1 lần ở cỡ lớn, rồi mỗi khung chỉ đổi translate + scale. Trước đây đổi width / height mỗi khung → thẻ logo
       cấp lại canvas + dựng lại chữ goo ở MỌI khung cuộn (giật ở cuối trang). Chữ trong canvas được engine căn theo khung (camera
       _cam: tỉ lệ S, gốc ox / oy — lúc nghỉ chữ vướng chiều cao, trong ô vướng chiều ngang) nên phép phóng tính từ camera 2 trạng thái:
       đầu quãng trùng khít logo nghỉ, cuối quãng trùng khít logo trong ô. Engine khác / chưa nạp (không có _cam) → cách cũ.
     • logo bấm về đầu trang: initPageTop · màng goo + menu: initHeroNav (gọi riêng)
   ===================================================================================================================== */
export function initTopBar(sel = '#wytop') {
  const top = typeof sel === 'string' ? document.querySelector(sel) : sel;
  if (!top || top._wyTop) return false;
  top._wyTop = 1;
  const row = top.querySelector('.hn-row') || top;
  const logo = top.querySelector('.ht-home');
  const logoAnchor = logo?.parentElement;
  const mark = logo?.querySelector('.wy-hero-logo');   // <wy-layered-type> (js/layered-type/; trước đây <layered-type> của embed.js CDN — cùng API _resize / _cam / _s)
  const footer = document.querySelector('.ft--winners');
  const logoSlot = footer?.querySelector('.ft-logo-slot');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- phóng logo bằng transform (xem trên) ---- */
  const rawRect = Element.prototype.getBoundingClientRect;
  const px = (v) => parseFloat(v) || 0;
  let dock = null, patched = false;
  const canDock = () => !!(mark && typeof mark._resize === 'function' && mark._cam && mark._s);
  // thẻ logo tự đo cỡ bằng getBoundingClientRect (gồm cả transform của khung cha) → đang thu nhỏ bằng scale thì nó tưởng mình nhỏ,
  // vẽ lại canvas bé + đổi camera. Cho nó đo cỡ BỐ CỤC (bỏ qua transform): lúc không phóng 2 cỡ là một, không đổi gì
  const patch = () => {
    if (patched) return; patched = true;
    mark.getBoundingClientRect = function () {
      const r = rawRect.call(this), cs = getComputedStyle(this);
      return new DOMRect(r.x, r.y, px(cs.width) || r.width, px(cs.height) || r.height);
    };
  };
  // camera căn chữ của thẻ logo ở cỡ khung hiện tại (vẽ lại ngay cho chắc đúng cỡ) → gốc chữ (x, y) so với góc khung neo + tỉ lệ S.
  // base = góc canvas so với góc khung neo, tính từ CSS (transform đã tính + left / top của canvas) — không đọc vị trí trên màn vì
  // điện thoại còn thuộc tính translate trượt ẩn / hiện logo (có transition) cộng thêm
  const camAt = () => {
    const m = new DOMMatrixReadOnly(getComputedStyle(logo).transform), cs = getComputedStyle(mark);
    mark._resize();
    const c = mark._cam;
    if (!c?.init || !(c.S > 0)) return null;
    return { S: c.S, x: m.m41 + px(cs.left) + c.ox, y: m.m42 + px(cs.top) + c.oy };
  };
  const enterDock = (slot) => {
    patch();
    logo.classList.remove('is-dock-fixed'); logo.style.transform = ''; logo.style.setProperty('--wy-logo-progress', 0);
    const A = camAt();   // logo nghỉ
    if (!A) return false;
    logo.style.setProperty('--wy-dock-width', slot.width + 'px');
    logo.style.setProperty('--wy-dock-height', slot.height + 'px');
    logo.style.setProperty('--wy-dock-x', '0px'); logo.style.setProperty('--wy-dock-y', '0px');
    logo.style.setProperty('--wy-logo-progress', 1);
    logo.classList.add('is-dock-fixed');
    const B = camAt();   // khung cỡ ô, chưa dời: gốc chữ so với góc khung
    if (!B) { leaveDock(); return false; }
    dock = { A, B, w: slot.width, h: slot.height };
    return true;
  };
  const leaveDock = () => {
    dock = null;
    logo.classList.remove('is-dock-fixed');
    logo.style.transform = '';
  };
  const applyDock = (p, slot, anchor) => {
    const { A, B } = dock;
    const ex = slot.left - anchor.left + B.x, ey = slot.top - anchor.top + B.y;   // gốc chữ khi đã vào ô
    const S = A.S + (B.S - A.S) * p, k = S / B.S;
    const tx = A.x + (ex - A.x) * p - k * B.x, ty = A.y + (ey - A.y) * p - k * B.y;
    logo.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${k.toFixed(5)})`;
    logo.style.setProperty('--wy-logo-progress', p);   // chỉ để đọc (CSS .is-dock-fixed đã chốt cỡ / inset, không làm canvas đổi cỡ)
  };

  const update = watchScroll(() => {
    const r = row.getBoundingClientRect();
    top.classList.toggle('is-light', lightAt((r.top + r.bottom) / 2));
    if (!footer) return;

    const navDockY = top.getBoundingClientRect().top + 22 + row.offsetHeight / 2;
    top.classList.toggle('is-over-footer', footer.getBoundingClientRect().top <= navDockY);
    if (!logoAnchor || !logoSlot) return;

    const slot = logoSlot.getBoundingClientRect();
    const anchor = logoAnchor.getBoundingClientRect();
    // Với viewport cao hơn footer, dùng vị trí ô logo ở cuối quãng cuộn.
    const remaining = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY);
    const dockY = Math.max(anchor.top, slot.top - remaining + 1);
    const zoomDistance = Math.min(210, innerHeight * 0.24);
    const t = Math.max(0, Math.min(1, 1 - (slot.top - dockY) / zoomDistance));
    const progress = reduce.matches ? Number(t === 1) : t * t * (3 - 2 * t);
    logo.classList.toggle('is-in-footer', progress > 0);
    if (progress > 0 && (dock || canDock())) {   // phóng bằng transform (xem đầu hàm)
      if (dock && (Math.abs(slot.width - dock.w) > .5 || Math.abs(slot.height - dock.h) > .5)) leaveDock();   // đổi cỡ cửa sổ → đo lại
      if (dock || enterDock(slot)) { applyDock(progress, slot, anchor); return; }
    } else if (dock) leaveDock();
    logo.style.setProperty('--wy-logo-progress', progress);
    if (progress === 0) return;

    logo.style.setProperty('--wy-dock-width', slot.width + 'px');
    logo.style.setProperty('--wy-dock-height', slot.height + 'px');
    logo.style.setProperty('--wy-dock-x', (slot.left - anchor.left) + 'px');
    logo.style.setProperty('--wy-dock-y', (slot.top - anchor.top) + 'px');
  });
  reduce.addEventListener('change', update);
  return true;
}

/* =====================================================================================================================
   [HIỆU ỨNG] initBottomBar(sel) — thanh dưới CỐ ĐỊNH xuyên suốt trang (logo · Cuộn xuống · bản quyền), hiện suốt trang cùng cụm trên:
     • bấm "Cuộn xuống": cuộn mượt tới section kế tiếp (data-target = bộ chọn các section; không có thì cuộn 1 màn hình)
     • người dùng vừa cuộn (rời đầu trang) → .is-scrolled: "Cuộn xuống" tan đi (đã biết cuộn rồi); về hẳn đầu trang thì hiện lại
     • đã cuộn tới cuối trang: thêm .is-end lên thanh (CSS cũng ẩn "Cuộn xuống")
     • đổi theme theo khối nằm dưới thanh: nền SÁNG → .is-light (CSS đổi chữ + logo sang tối)
     • đo chiều cao thật của thanh → --bar-h trên <html> (khối mô tả / nút đứng trên thanh theo --above-bar, kể cả khi chữ xuống dòng)
   ===================================================================================================================== */
export function initBottomBar(sel = '#wybar') {
  const bar = typeof sel === 'string' ? document.querySelector(sel) : sel;
  if (!bar || bar._wyBar) return false;
  bar._wyBar = 1;
  new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px')).observe(bar);
  const cue = bar.querySelector('.wb-cue'), doc = document.scrollingElement || document.documentElement;
  const footer = document.querySelector('.ft--winners');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  watchScroll(() => {
    const y = bar.offsetTop + bar.offsetHeight / 2;
    const overFooter = !!footer && footer.getBoundingClientRect().top <= y;
    bar.classList.toggle('is-over-footer', overFooter);
    bar.inert = overFooter;
    bar.classList.toggle('is-scrolled', scrollY > 2);
    bar.classList.toggle('is-end', scrollY > 8 && scrollY + innerHeight >= doc.scrollHeight - 8);
    bar.classList.toggle('is-light', lightAt(y));
  });
  cue?.addEventListener('click', () => {
    const y = scrollY, list = document.querySelectorAll(cue.dataset.target || 'body > header, body > section, body > main > section, body > main > footer, body > footer, .wy-onepage > section');
    const next = [...list].map((s) => s.getBoundingClientRect().top + y).find((t) => t > y + 8);
    pageScroll(next ?? y + innerHeight, !reduce.matches);
  });
  return true;
}

/* =====================================================================================================================
   [HIỆU ỨNG] initHeroWords(sel, opts) — chữ động "WeYoung" · "Winners" 2 bên cúp, từ preset Layered Type (frontend-kit docs/09):
     • mỗi cụm 1 preset (gói "weyoung-winners-layered-type"): assets/data/type-weyoung.json (trái) · type-winners.json (phải)
       — đổi qua data-presets của .ht-words hoặc opts.presets [trái, phải]. Màu từng chữ (overrides), dời tay (xforms) nằm sẵn trong
       preset; indexOffset giữ độ lệch ngẫu nhiên / nhịp thở như khi 2 cụm còn là 1 câu. Hero chỉnh thêm: opts.speed (mặc định 1.3 =
       hiện nhanh hơn preset) · opts.outline (mặc định false = bỏ viền tách nền olB / olW của preset).
       Vẽ bằng thẻ <wy-layered-type> (js/layered-type/: core.js của gói + bản sao embed.js CDN) — logo Wy26 cũng dùng thẻ này
       (1 vòng vẽ chung, xem wy-layered-type.js). Xuất preset mới đè 2 file JSON là hero tự đổi theo.
     • mở màn theo thứ tự: cụm trái gõ (trái → phải, từng chữ hiện TẠI CHỖ) → cúp tự quét → quét xong mới gõ cụm phải (xem play())
     • máy tính (> 760px, màn ngang): 2 cụm 2 bên cúp, mép trong cách cúp opts.gap × rộng cúp, TÂM DỌC CHỮ = TÂM CÚP;
       điện thoại / màn dọc: cụm trái trên cúp, cụm phải dưới cúp, cùng canh giữa theo cúp
     • cỡ chữ: cao ô chữ = opts.size × cao cúp, 2 cụm cùng cỡ; thiếu chỗ tới lề thì nhỏ lại
   Canh theo khung cúp lúc mới hiện (sự kiện 'ht:fit' của initTrophyHero: resize…); 3D lỗi thì canh theo
   khung ước tính (4 cột giữa hero). Trả { play(hero), typed } — play gọi khi 3D xong + màn loading tan (tự chạy sau 4.5s);
   typed = Promise "cụm trái gõ xong" → đưa vào initTrophyHero({ introAfter }) để cúp quét đúng lúc.
   Engine chữ tự nạp (import động js/layered-type/) — không cần thêm thẻ <script> nào cho chữ hero.
   ===================================================================================================================== */
const WORD_TAG = 'wy-layered-type';   // = TAG trong js/layered-type/wy-layered-type.js

export function initHeroWords(sel = '#hero-trophy', opts = {}) {
  const root = typeof sel === 'string' ? document.querySelector(sel) : sel;
  const host = root?.querySelector('.ht-words');
  const api = { play() {}, words: null, typed: Promise.resolve() };
  if (!host || host._wyWords) return api;
  host._wyWords = api;   // gỡ lỗi: document.querySelector('.ht-words')._wyWords.layout / .words
  // size: ô chữ cao size × cao cúp · gap: khe nét chữ ↔ cúp = gap × rộng cúp (máy tính) · gapV: = gapV × cao cúp (điện thoại, trên / dưới)
  // mặc định theo layout mẫu 1440: cúp 448 × 293 · "WeYoung" rộng ~360px, cách cúp 72px, cách lề trái ~60px
  const SIZE = opts.size ?? .256, GAP = opts.gap ?? .16, GAP_V = opts.gapV ?? .1;
  // chỉnh thêm lên preset (file JSON của designer giữ nguyên, xuất lại vẫn giữ 2 chỉnh này):
  //   speed: nhịp hiện chữ nhanh gấp mấy lần preset (gõ chữ cps ×, mọc nét introDur ÷, trễ giữa các lớp layerDelay ÷) — không đổi nhịp "thở"
  //   outline: viền tách nền của preset (olB đen + olW trắng). false = bỏ — hero nền tối, không cần viền; chữ chưa tới lượt cũng không
  //            lộ khung viền mảnh (typeInPlace dàn sẵn mọi chữ, thư viện vẫn vẽ viền cho chữ còn rộng 0)
  const SPEED = Math.max(.1, opts.speed ?? 1.3), OUTLINE = opts.outline ?? false;
  const slots = [...host.querySelectorAll('.ht-word')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let words = null, box = root._trophyBox || null;

  // nạp engine + 2 preset (mỗi cụm 1 file), đo khung nét thật của từng cụm để canh theo cúp
  const ready = (async () => {
    const list = opts.presets || (host.dataset.presets || 'assets/data/type-weyoung.json assets/data/type-winners.json').trim().split(/\s+/);
    const json = (u) => { const url = new URL(u, document.baseURI).href; return fetch(url).then((r) => { if (!r.ok) throw Error(r.status + ' ' + url); return r.json(); }); };
    const [core, , ...raw] = await Promise.all([
      import('./layered-type/core.js'),
      import('./layered-type/wy-layered-type.js'),   // đăng ký thẻ <wy-layered-type> (dùng chung core.js ở trên)
      ...list.slice(0, 2).map(json),
    ]);
    if (!raw.length) throw Error('thiếu preset');
    const ps = raw.map((p) => {   // áp SPEED / OUTLINE (xem trên)
      const d = core.DEFAULTS, q = { ...p, cps: (p.cps ?? d.cps) * SPEED, introDur: (p.introDur ?? d.introDur) / SPEED, layerDelay: (p.layerDelay ?? d.layerDelay) / SPEED };
      if (!OUTLINE) { q.olB = 0; q.olW = 0; }
      return q;
    });
    words = ps.map((p) => {
      const s = { ...core.DEFAULTS, ...p }, text = (p.text || '').normalize('NFC');
      const L = [...text].map((ch, i) => ({ ch, ovr: p.overrides?.[i] ?? -1,
        g: ch === '\n' ? null : core.getGlyph(s.caseMode === 'upper' ? ch.toUpperCase() : ch, s.glyphSet, (s.xScale ?? 100) / 100, s.slant || 0) }));
      core.assignCombos(L, s);   // y như thẻ: L.i = indexOffset + thứ tự chữ, L.tx / L.ty = chỗ chữ trong hàng
      const lay = core.layoutLetters(L, s);
      const h = (i, k) => core.hash(s.seed, i * 3 + k) - .5;   // = độ lệch ngẫu nhiên của renderScene theo L.i
      const maxW = Math.max(1, ...core.onIdx(s).map((k) => s.layers[k].width)) * s.widthScale;
      const ol = Math.max(0, s.olB || 0) + Math.max(0, s.olW || 0);   // viền tách nền (đen olB + trắng olW) bọc ngoài nét dày nhất
      const pad = maxW / 2 * (1 + (reduce ? 0 : s.breathAmp)) + 4 + ol;   // = lề của renderScene (giảm chuyển động: thư viện tắt "thở")
      // khung NÉT THẬT (đơn vị chữ, gốc = mép trái hàng chữ / đỉnh ô chữ): đường giữa nét của từng chữ, đặt đúng như renderScene
      // (bước chữ + dời tay + lệch ngẫu nhiên + xoay / phóng), nới nửa bề dày nét dày nhất + viền → canh tâm / khe theo nét nhìn thấy
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      L.forEach((l, j) => {
        if (!l.g || l.g.space) return;
        const i = l.i ?? j, x = p.xforms?.[j] || null, gw = l.g.w;
        const dy = h(i, 2) * 2 * s.jitY + (x?.dy || 0), rot = (h(i, 1) * 2 * s.jitRot + (x?.r || 0)) * DEG;
        const sc = (1 + h(i, 3) * 2 * s.jitScale / 100) * (x?.s || 1), e = (maxW / 2 + ol) * sc, c = Math.cos(rot), sn = Math.sin(rot);
        const ox = l.tx + gw / 2 + (x?.dx || 0), oy = (l.ty || 0) + 50 + dy;
        for (const sp of core.glyphCenterlines?.(l.g) || [{ pts: [0, 0, gw, 0, gw, 100, 0, 100] }]) {
          for (let k = 0; k < sp.pts.length; k += 2) {
            const px = (sp.pts[k] - gw / 2) * sc, py = (sp.pts[k + 1] - 50) * sc, X = ox + px * c - py * sn, Y = oy + px * sn + py * c;
            x0 = Math.min(x0, X - e); x1 = Math.max(x1, X + e); y0 = Math.min(y0, Y - e); y1 = Math.max(y1, Y + e);
          }
        }
      });
      return { text, preset: p, lw: lay.w, lh: lay.h, pad, m: (s.margin || 0) / 100, cps: s.cps || 6, ink: { x0, x1, y0, y1 } };
    });
    api.words = words;
    layout();
    return true;
  })().catch((e) => { console.warn('[hero-trophy] chữ WeYoung · Winners: không dựng được', e); return false; });

  function fallbackBox(w, h) {   // chưa / không có 3D: khung cúp ước tính như fit() của initTrophyHero
    const cs = getComputedStyle(document.documentElement), vw = document.documentElement.clientWidth || w;
    const edge = parseFloat(cs.getPropertyValue('--edge')) || 24, gut = parseFloat(cs.getPropertyValue('--gut')) || 24;
    if (w > 760 && w / h >= 1.05) { const col = (vw - edge * 2 - gut * 11) / 12, tw = 4 * col + 3 * gut, th = tw * .653; return { l: (w - tw) / 2, r: (w + tw) / 2, t: (h - th) / 2, b: (h + th) / 2 }; }
    const tw = w * .82, th = tw * .66, cy = h * .44;
    return { l: (w - tw) / 2, r: (w + tw) / 2, t: cy - th / 2, b: cy + th / 2 };
  }
  function layout() {
    if (!words) return;
    const R = root.getBoundingClientRect(), w = R.width, h = R.height, bx = box || fallbackBox(w, h);
    const edge = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--edge')) || 24;
    const tw = bx.r - bx.l, th = bx.b - bx.t, cx = (bx.l + bx.r) / 2, cy = (bx.t + bx.b) / 2;
    const side = w > 760 && w / h >= 1.05, widest = Math.max(...words.map((W) => W.ink.x1 - W.ink.x0));
    // điện thoại / màn dọc + có thông số của cúp (TROPHY_PRESET.word*Mobile): chữ đặt THEO HERO, tách khỏi cỡ / chỗ của cúp
    const TP = !side && root._trophyP, free = !!(TP && Number.isFinite(+TP.wordSizeMobile));
    let S = free ? w * Math.max(.02, +TP.wordSizeMobile) / 100 : th * SIZE / 100;   // px / đơn vị chữ (ô chữ cao 100 đơn vị)
    const gap = side ? tw * GAP : th * GAP_V;   // khe giữa NÉT chữ và cúp
    S = Math.min(S, side ? (Math.min(bx.l, w - bx.r) - edge - gap) / widest : (w - 2 * edge) / widest);
    host.dataset.mode = side ? 'side' : 'stack';
    api.layout = { S, gap, side, box: bx, widest };
    words.forEach((W, k) => {
      const slot = slots[k]; if (!slot) return;
      // hộp <layered-type> đúng tỉ lệ hàng chữ → thư viện "fit" ra đúng cỡ S. Trong hộp: hàng chữ canh giữa ngang (mép trái ở ox),
      // đỉnh ô chữ ở oy = bh/2 − 40S (renderScene: H/2 − S·100/2 + 10S) → biết chính xác nét nằm đâu trong hộp
      const bw = S * (W.lw + 2 * W.pad) / (1 - 2 * W.m), bh = S * (W.lh + 2 * W.pad + 70) / (1 - 2 * W.m);
      const ox = (bw - S * W.lw) / 2, oy = bh / 2 - 40 * S, I = W.ink;
      const mx = free ? w / 2 + w * (+TP.wordXMobile || 0) : cx, my = free ? h * +(k ? TP.wordBotMobile : TP.wordTopMobile) : 0;
      const left = side ? (k ? bx.r + gap - (ox + S * I.x0) : bx.l - gap - (ox + S * I.x1)) : mx - (ox + S * (I.x0 + I.x1) / 2);
      const top = side ? cy - (oy + S * (I.y0 + I.y1) / 2) : free ? my - (oy + S * (I.y0 + I.y1) / 2)
        : (k ? bx.b + gap - (oy + S * I.y0) : bx.t - gap - (oy + S * I.y1));
      Object.assign(slot.style, { left: `${left}px`, top: `${top}px`, width: `${bw}px`, height: `${bh}px` });
      slot._exit = k ? w - left + 8 : -(left + bw + 8);   // quãng phải đi để khuất hẳn khỏi mép hero (trái / phải)
    });
    slide();
  }
  /* cuộn trang: 2 cụm chữ chạy sang 2 bên, khuất khỏi màn cùng nhịp với dải card (spiral-ribbon.js báo detail.words 0..1 qua 'sr:move').
     Chỉ dịch bằng thuộc tính CSS translate (compositor) → không vẽ lại chữ.
     Mô tả hero (opts.fade, mặc định .ht-description) TAN BIẾN cùng tiến trình đó = "mờ → rõ" chạy ngược (docs/04-animation:
     blur 0 → 14px + opacity 1 → 0, smoothstep theo cuộn) → chữ 2 bên ra khỏi màn đúng lúc mô tả tan hết */
  const touchUI = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const fadeEl = opts.fade === null ? null : root.querySelector(opts.fade || '.ht-description');
  function slide() {
    const a = root._srMove?.words || 0;
    slots.forEach((slot) => { slot.style.translate = a > 0 && slot._exit ? `${(slot._exit * a).toFixed(1)}px 0` : ''; });
    if (fadeEl) {
      const e = smooth(a);
      fadeEl.style.opacity = e > 0 ? (1 - e).toFixed(3) : '';
      // [mobile-perf] điện thoại / màn cảm ứng: chỉ mờ dần (opacity) — blur đổi bán kính MỖI KHUNG cuộn bắt vẽ lại cả khối chữ có bộ lọc
      // → đầu section 2 (lúc dải card vừa hiện) giật trên iPhone. Máy tính giữ hiệu ứng "rõ → mờ" như cũ
      fadeEl.style.filter = e > 0 && !reduce && !touchUI ? `blur(${(e * 14).toFixed(2)}px)` : '';
      fadeEl.style.visibility = e >= 1 ? 'hidden' : '';
    }
  }
  root.addEventListener('sr:move', slide);
  root.addEventListener('ht:fit', (e) => { box = e.detail; layout(); });
  addEventListener('resize', () => { if (!root._trophyBox) layout(); }, { passive: true });

  /* GÕ TẠI CHỖ, TRÁI → PHẢI. Layered Type canh giữa camera theo các chữ ĐÃ gõ (renderScene chỉ dàn chữ có birth ≤ t) → từ mọc ra
     từ giữa, chữ gõ trước bị đẩy dần sang trái = nhìn như chạy từ phải sang trái. Vá từng thẻ: chữ chưa tới lượt vẫn được dàn chỗ
     (birth tạm = t hiện tại → intro() = 0 → nét rộng 0, không thấy) → khung chữ cố định ngay khung đầu (đúng chỗ layout() đã tính
     cho cả từ), từng chữ hiện ra TẠI CHỖ lần lượt từ trái sang phải. Lịch gõ thật vẫn do thư viện đặt (replay) → giữ ở L._rb.
     onTyped() khi chữ cuối bắt đầu hiện + TAIL giây — đếm theo đồng hồ của chính thẻ (tab ẩn / ngoài màn thì cùng dừng). */
  const TAIL = (opts.tail ?? .6) / SPEED;
  function typeInPlace(lt, onTyped) {
    const frame = lt._frame;
    if (typeof frame !== 'function') { onTyped(); return; }   // thư viện đổi cấu trúc → thôi vá, vẫn đi tiếp chuỗi
    let fired = false;
    lt._frame = function (dt) {
      const t = this._t + dt, list = this._letters || [];
      let last = -Infinity;
      for (const L of list) {
        if (L.birth !== L._fb) L._rb = L.birth;   // thư viện vừa đặt lịch gõ mới (replay / đổi chữ)
        L.birth = L._fb = Math.min(L._rb, t);
        if (L.g && !L.g.space && L._rb > last) last = L._rb;
      }
      if (!fired && list.length && t >= last + TAIL) { fired = true; onTyped(); }
      return frame.call(this, dt);
    };
  }
  // gắn 1 cụm chữ → Promise xong khi cụm gõ xong (lưới an toàn 10s: thẻ không chạy khung nào — ngoài màn, lỗi thư viện…)
  // (vá TRƯỚC khi gắn vào trang: connectedCallback vẽ ngay khung đầu bằng _frame(0) — khung đó cũng phải là bản đã vá)
  function mount(k) {
    const W = words?.[k], slot = slots[k]; if (!W || !slot) return Promise.resolve();
    return new Promise((done) => {
      setTimeout(done, 10000);
      customElements.whenDefined(WORD_TAG).then(() => {
        const lt = document.createElement(WORD_TAG);
        const js = document.createElement('script'); js.type = 'application/json'; js.textContent = JSON.stringify(W.preset);
        lt.append(js); lt.setAttribute('replay', 'load');
        typeInPlace(lt, done);
        slot.replaceChildren(lt);
      });
    });
  }

  /* THỨ TỰ MỞ MÀN: "WeYoung" gõ trái → phải → xong thì api.typed resolve (index.html đưa vào initTrophyHero({ introAfter })
     → cúp đợi introDelay rồi tự quét) → quét xong (hero báo 'ht:intro-end'; 3D lỗi / bỏ quét cũng báo) → mới gõ "Winners".
     play(hero) — hero = Promise của initTrophyHero (không bắt buộc): 3D lỗi (resolve false) thì "Winners" gõ ngay sau "WeYoung".
     Lưới an toàn: quá opts.sweepWait ms (mặc định 15s) mà cúp CHƯA BẮT ĐẦU quét thì thôi đợi. Đã quét ('ht:intro-start') thì đợi
     tới khi quét xong (máy yếu quét lâu hơn vẫn đúng thứ tự). Trang không có cúp: initHeroWords(sel, { sweep: false }). */
  let typedDone;
  api.typed = new Promise((r) => { typedDone = r; });
  root.addEventListener('ht:intro-end', () => { root._introEnd = true; });
  const sweepEnd = (heroP) => new Promise((go) => {
    if (opts.sweep === false || root._introEnd) { go(); return; }
    root.addEventListener('ht:intro-end', () => go(), { once: true });
    if (heroP) Promise.resolve(heroP).then((h) => { if (!h) go(); }, () => go());
    const guard = setTimeout(go, opts.sweepWait ?? 15000);
    root.addEventListener('ht:intro-start', () => clearTimeout(guard), { once: true });
  });
  let played = false;
  api.play = (heroP) => {
    if (played) return; played = true;
    ready.then(async (ok) => {
      if (!ok) { typedDone(); return; }
      host.classList.add('is-in');
      await mount(0);
      typedDone();
      await sweepEnd(heroP);
      mount(1);
    });
  };
  setTimeout(() => api.play(), 4500);
  return api;
}
