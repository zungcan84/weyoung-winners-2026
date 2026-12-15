/* Layered Type — rendering core, taken from layered-type-vercel.vercel.app/core.js (one change: s.indexOffset in assignCombos). */
/* Layered Type — shared core (glyphs, layout, colour assignment, renderer).
Used by the editor (index.html) and the website embed (embed.js). */
/* =========================================================
GLYPHS — single-line (centreline) alphabet, cap height 100
y=0 top, y=100 baseline. [advance width, svg path]
========================================================= */
export const GL = {
'A':[60,'M0 100 L30 0 L60 100 M12 62 L48 62'],
'B':[52,'M0 100 L0 0 L28 0 C52 0 52 48 28 48 L0 48 M28 48 C58 48 58 100 28 100 L0 100'],
'C':[58,'M58 18 C48 2 38 0 30 0 C10 0 0 22 0 50 C0 78 10 100 30 100 C40 100 50 96 58 82'],
'D':[58,'M0 0 L0 100 L22 100 C48 100 58 78 58 50 C58 22 48 0 22 0 Z'],
'E':[52,'M52 0 L0 0 L0 100 L52 100 M0 50 L42 50'],
'F':[50,'M52 0 L0 0 L0 100 M0 50 L42 50'],
'G':[60,'M58 18 C48 2 38 0 30 0 C10 0 0 22 0 50 C0 78 10 100 30 100 C48 100 60 88 60 62 L60 56 L34 56'],
'H':[56,'M0 0 L0 100 M56 0 L56 100 M0 50 L56 50'],
'I':[0,'M0 0 L0 100'],
'J':[44,'M44 0 L44 70 C44 92 34 100 22 100 C10 100 0 92 0 78'],
'K':[54,'M0 0 L0 100 M52 0 L0 60 M18 40 L54 100'],
'L':[48,'M0 0 L0 100 L48 100'],
'M':[68,'M0 100 L0 0 L34 64 L68 0 L68 100'],
'N':[56,'M0 100 L0 0 L56 100 L56 0'],
'O':[60,'M30 0 C10 0 0 22 0 50 C0 78 10 100 30 100 C50 100 60 78 60 50 C60 22 50 0 30 0 Z'],
'P':[50,'M0 100 L0 0 L28 0 C56 0 56 54 28 54 L0 54'],
'Q':[62,'M30 0 C10 0 0 22 0 50 C0 78 10 100 30 100 C50 100 60 78 60 50 C60 22 50 0 30 0 Z M38 72 L64 106'],
'R':[54,'M0 100 L0 0 L28 0 C56 0 56 54 28 54 L0 54 M26 54 L54 100'],
'S':[56,'M54 16 C48 4 38 0 28 0 C12 0 2 10 2 26 C2 60 56 42 56 74 C56 92 44 100 28 100 C14 100 4 94 0 82'],
'T':[60,'M0 0 L60 0 M30 0 L30 100'],
'U':[56,'M0 0 L0 66 C0 90 12 100 28 100 C44 100 56 90 56 66 L56 0'],
'V':[60,'M0 0 L30 100 L60 0'],
'W':[84,'M0 0 L20 100 L42 30 L64 100 L84 0'],
'X':[56,'M0 0 L56 100 M56 0 L0 100'],
'Y':[60,'M0 0 L30 50 L60 0 M30 50 L30 100'],
'Z':[58,'M2 0 L56 0 L0 100 L58 100'],
'Đ':[58,'M0 0 L0 100 L22 100 C48 100 58 78 58 50 C58 22 48 0 22 0 Z M-14 50 L18 50'],
'0':[52,'M26 0 C8 0 0 22 0 50 C0 78 8 100 26 100 C44 100 52 78 52 50 C52 22 44 0 26 0 Z'],
'1':[24,'M0 22 L24 0 L24 100'],
'2':[56,'M2 22 C6 8 16 0 28 0 C44 0 54 10 54 26 C54 52 0 70 0 100 L56 100'],
'3':[56,'M4 12 C10 4 18 0 28 0 C44 0 52 10 52 24 C52 40 40 48 24 48 C42 48 56 56 56 74 C56 92 44 100 28 100 C16 100 6 94 0 84'],
'4':[58,'M40 100 L40 0 L0 68 L58 68'],
'5':[56,'M52 0 L8 0 L4 44 C12 40 20 38 28 38 C46 38 56 50 56 70 C56 90 44 100 28 100 C16 100 6 94 0 84'],
'6':[56,'M50 8 C44 2 36 0 30 0 C10 0 0 22 0 54 C0 82 10 100 28 100 C46 100 56 88 56 70 C56 52 46 42 28 42 C14 42 4 50 0 62'],
'7':[56,'M0 0 L56 0 L18 100'],
'8':[56,'M28 48 C12 48 4 40 4 24 C4 10 14 0 28 0 C42 0 52 10 52 24 C52 40 44 48 28 48 C10 48 0 58 0 74 C0 92 12 100 28 100 C44 100 56 92 56 74 C56 58 46 48 28 48 Z'],
'9':[56,'M6 92 C12 98 20 100 26 100 C46 100 56 78 56 46 C56 18 46 0 28 0 C10 0 0 12 0 30 C0 48 10 58 28 58 C42 58 52 50 56 38'],
'!':[0,'M0 0 L0 66 M0 96 L0 100'],
'?':[50,'M0 22 C2 8 12 0 26 0 C40 0 50 10 50 24 C50 44 26 46 26 70 M26 96 L26 100'],
'.':[0,'M0 96 L0 100'],
',':[4,'M4 94 L0 112'],
':':[0,'M0 40 L0 44 M0 92 L0 96'],
';':[4,'M4 40 L4 44 M4 92 L0 110'],
'-':[36,'M0 56 L36 56'],
'_':[56,'M0 100 L56 100'],
"'":[0,'M0 0 L0 24'],
'"':[16,'M0 0 L0 24 M16 0 L16 24'],
'/':[40,'M40 0 L0 100'],
'+':[44,'M0 54 L44 54 M22 32 L22 76'],
'=':[44,'M0 42 L44 42 M0 66 L44 66'],
'*':[40,'M20 10 L20 50 M2 20 L38 40 M38 20 L2 40'],
'(':[16,'M16 -6 C0 20 0 80 16 106'],
')':[16,'M0 -6 C16 20 16 80 0 106'],
'&':[58,'M54 100 L10 34 C4 24 4 18 4 14 C4 6 12 0 22 0 C32 0 38 6 38 16 C38 30 26 38 16 46 C6 54 0 62 0 76 C0 92 12 100 26 100 C42 100 52 88 58 66'],
'#':[56,'M18 0 L10 100 M46 0 L38 100 M0 34 L56 34 M0 66 L56 66'],
'%':[60,'M56 0 L4 100 M12 0 C4 0 0 6 0 16 C0 26 4 32 12 32 C20 32 24 26 24 16 C24 6 20 0 12 0 Z M48 68 C40 68 36 74 36 84 C36 94 40 100 48 100 C56 100 60 94 60 84 C60 74 56 68 48 68 Z'],
'@':[76,'M52 34 L48 64 C46 74 52 78 58 76 C70 72 76 60 76 46 C76 20 58 0 38 0 C16 0 0 20 0 50 C0 80 18 100 42 100 C54 100 62 96 68 90 M50 46 C46 38 40 34 34 34 C26 34 22 42 22 52 C22 62 28 68 36 68 C44 68 48 60 50 46'],
'♥':[60,'M30 100 C10 80 0 60 0 34 C0 14 10 4 22 4 C28 4 30 10 30 20 C30 10 32 4 38 4 C50 4 60 14 60 34 C60 60 50 80 30 100 Z'],
'★':[64,'M32 0 L40 34 L64 36 L44 56 L52 100 L32 76 L12 100 L20 56 L0 36 L24 34 Z'],

// ---- lowercase (x-height y=40, baseline 100, ascender 0, descender 130)
'a':[44,'M44 40 L44 100 M44 70 C44 52 36 40 22 40 C8 40 0 52 0 70 C0 88 8 100 22 100 C36 100 44 88 44 70'],
'b':[44,'M0 0 L0 100 M0 70 C0 52 8 40 22 40 C36 40 44 52 44 70 C44 88 36 100 22 100 C8 100 0 88 0 70'],
'c':[40,'M40 48 C36 42 30 40 22 40 C8 40 0 52 0 70 C0 88 8 100 22 100 C30 100 36 98 40 92'],
'd':[44,'M44 0 L44 100 M44 70 C44 52 36 40 22 40 C8 40 0 52 0 70 C0 88 8 100 22 100 C36 100 44 88 44 70'],
'đ':[44,'M44 0 L44 100 M44 70 C44 52 36 40 22 40 C8 40 0 52 0 70 C0 88 8 100 22 100 C36 100 44 88 44 70 M30 18 L56 18'],
'e':[44,'M0 70 L44 70 C44 52 36 40 22 40 C8 40 0 52 0 70 C0 88 8 100 22 100 C32 100 40 96 44 88'],
'f':[30,'M30 4 C26 1 22 0 18 0 C10 0 8 8 8 18 L8 100 M0 42 L28 42'],
'g':[44,'M44 40 L44 108 C44 124 36 130 22 130 C12 130 4 126 0 120 M44 68 C44 50 36 40 22 40 C8 40 0 50 0 68 C0 86 8 96 22 96 C36 96 44 86 44 68'],
'h':[42,'M0 0 L0 100 M0 64 C0 48 10 40 22 40 C36 40 42 48 42 62 L42 100'],
'i':[0,'M0 40 L0 100 M0 20 L0 22'],
'ı':[0,'M0 40 L0 100'],
'j':[16,'M16 40 L16 116 C16 126 10 130 0 130 M16 20 L16 22'],
'k':[40,'M0 0 L0 100 M38 40 L0 74 M14 62 L40 100'],
'l':[0,'M0 0 L0 100'],
'm':[70,'M0 100 L0 40 M0 60 C0 46 8 40 18 40 C30 40 35 48 35 60 L35 100 M35 60 C35 46 43 40 53 40 C65 40 70 48 70 60 L70 100'],
'n':[42,'M0 100 L0 40 M0 62 C0 48 10 40 22 40 C36 40 42 48 42 62 L42 100'],
'o':[44,'M22 40 C8 40 0 52 0 70 C0 88 8 100 22 100 C36 100 44 88 44 70 C44 52 36 40 22 40 Z'],
'p':[44,'M0 40 L0 130 M0 70 C0 52 8 40 22 40 C36 40 44 52 44 70 C44 88 36 100 22 100 C8 100 0 88 0 70'],
'q':[44,'M44 40 L44 130 M44 70 C44 52 36 40 22 40 C8 40 0 52 0 70 C0 88 8 100 22 100 C36 100 44 88 44 70'],
'r':[30,'M0 100 L0 40 M0 64 C0 48 12 40 30 42'],
's':[38,'M37 48 C33 42 27 40 19 40 C9 40 2 45 2 53 C2 70 38 64 38 84 C38 94 30 100 19 100 C10 100 3 97 0 91'],
't':[30,'M10 14 L10 88 C10 96 14 100 22 100 C26 100 28 99 30 98 M0 42 L28 42'],
'u':[42,'M0 40 L0 78 C0 92 10 100 22 100 C34 100 42 92 42 78 M42 40 L42 100'],
'v':[44,'M0 40 L22 100 L44 40'],
'w':[70,'M0 40 L16 100 L35 52 L54 100 L70 40'],
'x':[42,'M0 40 L42 100 M42 40 L0 100'],
'y':[44,'M0 40 L22 100 M44 40 L16 118 C13 126 8 130 0 130'],
'z':[42,'M0 40 L42 40 L0 100 L42 100'],
};
// "Đầu bằng" — original shapes, but every pointed tip is cut flat
const GL_FLAT = {
'A':[60,'M0 100 L24 0 L36 0 L60 100 M10 62 L50 62'],
'K':[54,'M0 0 L0 100 M52 0 L18 50 L0 50 M18 50 L54 100'],
'M':[68,'M0 100 L0 0 L10 0 L30 64 L38 64 L58 0 L68 0 L68 100'],
'N':[56,'M0 100 L0 0 L10 0 L46 100 L56 100 L56 0'],
'V':[60,'M0 0 L24 100 L36 100 L60 0'],
'W':[84,'M0 0 L16 100 L24 100 L37 30 L47 30 L60 100 L68 100 L84 0'],
'Y':[60,'M0 0 L24 48 L36 48 L60 0 M30 48 L30 100'],
'Z':[58,'M0 0 L56 0 L56 12 L2 88 L2 100 L58 100'],
'1':[24,'M0 14 L14 0 L24 0 L24 100'],
'4':[58,'M40 100 L40 0 L32 0 L0 60 L0 68 L58 68'],
'7':[56,'M0 0 L56 0 L56 8 L22 100'],

'k':[40,'M0 0 L0 100 M38 40 L14 62 L0 62 M14 62 L40 100'],
'v':[44,'M0 40 L18 100 L26 100 L44 40'],
'w':[70,'M0 40 L13 100 L19 100 L32 56 L38 56 L51 100 L57 100 L70 40'],
'y':[44,'M0 40 L18 94 L25 94 M44 40 L18 120 C16 126 10 130 0 130'],
'z':[42,'M0 40 L42 40 L42 48 L0 92 L0 100 L42 100'],
};
// "Vuông khối" — box-built letters; diagonal letters are trapezoids (slant in, then flat)
const GL_SQ = {
'A':[60,'M0 100 L16 0 L44 0 L60 100 M6 60 L54 60'],
'B':[54,'M0 0 L44 0 L44 46 L54 46 L54 100 L0 100 Z M0 46 L44 46'],
'C':[54,'M54 0 L0 0 L0 100 L54 100'],
'D':[56,'M0 0 L40 0 L56 16 L56 84 L40 100 L0 100 Z'],
'G':[56,'M56 0 L0 0 L0 100 L56 100 L56 52 L30 52'],
'J':[46,'M46 0 L46 100 L0 100 L0 70'],
'K':[56,'M0 0 L0 100 M56 0 L34 44 L0 44 M0 56 L34 56 L56 100'],
'M':[72,'M0 100 L10 0 L24 0 L32 64 L40 64 L48 0 L62 0 L72 100'],
'N':[60,'M0 100 L0 0 L16 0 L44 100 L60 100 L60 0'],
'O':[56,'M0 0 L56 0 L56 100 L0 100 Z'],
'P':[52,'M0 100 L0 0 L52 0 L52 54 L0 54'],
'Q':[58,'M0 0 L56 0 L56 100 L0 100 Z M34 76 L60 108'],
'R':[54,'M0 100 L0 0 L52 0 L52 54 L0 54 M28 54 L54 100'],
'S':[54,'M54 0 L12 0 L0 12 L0 50 L54 50 L54 88 L42 100 L0 100'],
'U':[56,'M0 0 L0 100 L56 100 L56 0'],
'V':[60,'M0 0 L16 100 L44 100 L60 0'],
'W':[84,'M0 0 L12 100 L30 100 L36 40 L48 40 L54 100 L72 100 L84 0'],
'X':[60,'M0 0 L20 42 L40 42 L60 0 M0 100 L20 58 L40 58 L60 100 M20 42 L20 58 M40 42 L40 58'],
'Y':[60,'M0 0 L16 48 L44 48 L60 0 M30 48 L30 100'],
'Z':[56,'M0 0 L56 0 L56 20 L0 80 L0 100 L56 100'],
'Đ':[56,'M0 0 L40 0 L56 16 L56 84 L40 100 L0 100 Z M-14 50 L18 50'],
'0':[52,'M0 0 L52 0 L52 100 L0 100 Z'],
'1':[28,'M0 16 L12 0 L28 0 L28 100'],
'2':[54,'M0 0 L54 0 L54 50 L0 50 L0 100 L54 100'],
'3':[54,'M0 0 L54 0 L54 100 L0 100 M12 50 L54 50'],
'4':[56,'M36 100 L36 0 L22 0 L0 50 L0 64 L56 64'],
'5':[54,'M54 0 L0 0 L0 46 L54 46 L54 100 L0 100'],
'6':[54,'M54 0 L0 0 L0 100 L54 100 L54 50 L0 50'],
'7':[54,'M0 0 L54 0 L54 18 L32 100'],
'8':[54,'M0 0 L54 0 L54 100 L0 100 Z M0 50 L54 50'],
'9':[54,'M54 50 L0 50 L0 0 L54 0 L54 100 L0 100'],
'?':[50,'M0 0 L50 0 L50 50 L25 50 L25 70 M25 96 L25 100'],
'(':[16,'M16 -6 L0 -6 L0 106 L16 106'],
')':[16,'M0 -6 L16 -6 L16 106 L0 106'],
'&':[58,'M58 100 L4 50 L4 0 L40 0 L40 30 L0 70 L0 100 L44 100 L58 70'],

'a':[44,'M0 40 L44 40 L44 100 L0 100 L0 70 L44 70'],
'b':[44,'M0 0 L0 100 L44 100 L44 40 L0 40'],
'c':[40,'M40 40 L0 40 L0 100 L40 100'],
'd':[44,'M44 0 L44 100 L0 100 L0 40 L44 40'],
'đ':[44,'M44 0 L44 100 L0 100 L0 40 L44 40 M30 18 L56 18'],
'e':[44,'M44 100 L0 100 L0 40 L44 40 L44 70 L0 70'],
'f':[30,'M30 0 L8 0 L8 100 M0 42 L28 42'],
'g':[44,'M44 96 L0 96 L0 40 L44 40 L44 130 L0 130'],
'h':[42,'M0 0 L0 100 M0 40 L42 40 L42 100'],
'j':[16,'M16 40 L16 130 L0 130 M16 20 L16 22'],
'k':[40,'M0 0 L0 100 M0 70 L22 70 L40 40 M22 70 L40 100'],
'm':[70,'M0 100 L0 40 L70 40 L70 100 M35 40 L35 100'],
'n':[42,'M0 100 L0 40 L42 40 L42 100'],
'o':[44,'M0 40 L44 40 L44 100 L0 100 Z'],
'p':[44,'M0 130 L0 40 L44 40 L44 100 L0 100'],
'q':[44,'M44 130 L44 40 L0 40 L0 100 L44 100'],
'r':[30,'M0 100 L0 40 L30 40'],
's':[40,'M40 40 L0 40 L0 70 L40 70 L40 100 L0 100'],
't':[30,'M10 14 L10 100 L30 100 M0 40 L28 40'],
'u':[42,'M0 40 L0 100 L42 100 L42 40'],
'v':[44,'M0 40 L12 100 L32 100 L44 40'],
'w':[70,'M0 40 L0 100 L70 100 L70 40 M35 100 L35 62'],
'x':[44,'M0 40 L16 66 L28 66 L44 40 M0 100 L16 74 L28 74 L44 100 M16 66 L16 74 M28 66 L28 74'],
'y':[44,'M0 40 L0 70 L44 70 M44 40 L44 130 L0 130'],
'z':[42,'M0 40 L42 40 L42 54 L0 86 L0 100 L42 100'],
};
export const GLYPH_SETS = {orig:{}, flat:GL_FLAT, square:GL_SQ};
const SPACE_W = 40;
// combining marks (relative to glyph centre-top)
const MARKS = {
'́':{d:'M-6 -14 L8 -30',tone:1}, // sắc
'̀':{d:'M-8 -30 L6 -14',tone:1}, // huyền
'̉':{d:'M-8 -32 C-4 -38 8 -38 8 -30 C8 -24 0 -24 0 -16',tone:1}, // hỏi
'̃':{d:'M-14 -18 C-8 -28 -4 -28 0 -22 C4 -16 8 -16 14 -26',tone:1}, // ngã
'̣':{d:'M0 116 L0 120',below:1}, // nặng
'̂':{d:'M-14 -12 L0 -26 L14 -12',hat:1}, // mũ
'̆':{d:'M-14 -26 C-12 -12 12 -12 14 -26',hat:1}, // trăng
'̛':{d:'M-4 10 C8 8 12 0 10 -12',horn:1}, // móc ơ ư
'̈':{d:'M-10 -18 L-10 -14 M10 -18 L10 -14',hat:1},
};

const caches = new Map();
/* xScale: 1 = normal, >1 extended, <1 condensed. slant: degrees, + leans right.
Both are applied to the geometry (not the canvas), so stroke widths stay even. */
export function getGlyph(ch, set = 'square', xScale = 1, slant = 0){
const key = set + '|' + xScale + '|' + slant;
let cache = caches.get(key); if (!cache){ cache = new Map(); caches.set(key, cache); }
const t = Math.tan(slant * Math.PI / 180);
const G = new DOMMatrix([xScale, 0, -t, 1, 100 * t, 0]); // x' = xs*x + (100 - y)*tan, baseline fixed
if (cache.has(ch)) return cache.get(ch);
const def = c => (GLYPH_SETS[set] || {})[c] || GL[c];
let g = null;
if (ch === ' ' || ch === '\t') g = {w:SPACE_W * xScale, space:true};
else {
let base, marks = [];
if (GL[ch]) base = ch;
else { const n = ch.normalize('NFD'); base = n[0]; marks = [...n.slice(1)]; }
if (!GL[base] && GL[base.toUpperCase()]) base = base.toUpperCase(); // no lowercase drawn → use capital
const lower = base !== base.toUpperCase();
if (base === 'i' && marks.length) base = 'ı'; // Vietnamese í, ì… drop the dot
const my = lower ? 40 : 0; // marks sit on the x-height
if (!GL[base]) g = {w:SPACE_W * xScale, space:true};
else {
const [w, d] = def(base);
const parts = [{d, tx:0, ty:0}];
const hasHat = marks.some(m => MARKS[m]?.hat);
for (const m of marks){
const M = MARKS[m]; if (!M) continue;
if (M.below) parts.push({d:M.d, tx:w/2, ty:0});
else if (M.horn) parts.push({d:M.d, tx:w, ty:my});
else if (M.tone && hasHat) parts.push({d:M.d, tx:w/2 + 4, ty:my - 22});
else parts.push({d:M.d, tx:w/2, ty:my});
}
const path = new Path2D();
for (const p of parts){ p.m = G.multiply(new DOMMatrix([1,0,0,1,p.tx,p.ty])); path.addPath(new Path2D(p.d), p.m); }
g = {w: w * xScale, parts, path};
}
}
if (g) g.ch = ch;
cache.set(ch, g); return g;
}

export function hash(a,b){ let h = (Math.imul(a|0, 374761393) + Math.imul(b|0, 668265263))|0; h = Math.imul(h ^ (h>>>13), 1274126177); return ((h ^ (h>>>16))>>>0) / 4294967296; }
export function mulberry(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

export const onIdx = s => s.layers.map((l,k)=>k).filter(k=>s.layers[k].on);

/* ---------- Kerning ----------
Auto (optical) kerning from the glyph shapes: each glyph gets a left/right profile per
horizontal band; a pair is pulled together by `kern`% of its average open gap, but never
closer than two straight stems (H|H) would be. Manual pairs (s.kernPairs, glyph units) are added on top. */
const KB = 6, KY0 = -72, KY1 = 144, KN = Math.ceil((KY1 - KY0) / KB);
let _kcv = null;
function profile(g){
if (g.prof) return g.prof;
const pad = 40, w = Math.ceil(g.w + 2 * pad), h = KY1 - KY0;
if (!_kcv){ _kcv = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); }
const c = _kcv; c.canvas.width = w; c.canvas.height = h;
c.setTransform(1, 0, 0, 1, pad, -KY0); c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
c.stroke(g.path);
const d = c.getImageData(0, 0, w, h).data;
const Lp = new Float32Array(KN).fill(NaN), Rp = new Float32Array(KN).fill(NaN);
for (let y = 0; y < h; y++){
const b = Math.floor(y / KB); let row = y * w * 4, lo = -1, hi = -1;
for (let x = 0; x < w; x++) if (d[row + x * 4 + 3] > 60){ if (lo < 0) lo = x; hi = x; }
if (lo < 0) continue;
lo -= pad; hi -= pad;
if (!(Lp[b] <= lo)) Lp[b] = lo;
if (!(Rp[b] >= hi)) Rp[b] = hi;
}
return g.prof = {L: Lp, R: Rp};
}
const _kernCache = new WeakMap();
export function autoKern(a, b, strength, reach = 1){
if (!a || !b || a.space || b.space || !a.path || !b.path || strength <= 0) return 0;
let m = _kernCache.get(a); if (!m){ m = new Map(); _kernCache.set(a, m); }
const key = b.ch + '|' + b.w + '|' + strength + '|' + reach;
if (m.has(key)) return m.get(key);
const A = profile(a), B = profile(b), CAP = 45;
let minGap = Infinity, sum = 0, n = 0;
for (let i = 0; i < KN; i++){
const hasA = A.R[i] === A.R[i], hasB = B.L[i] === B.L[i];
if (!hasA && !hasB) continue;
// nearest ink within ±reach bands (≈ stroke thickness), so thick strokes cannot slide over each other
let r = -Infinity, l = Infinity;
for (let j = Math.max(0, i - reach); j <= Math.min(KN - 1, i + reach); j++){
if (A.R[j] === A.R[j]) r = Math.max(r, A.R[j]);
if (B.L[j] === B.L[j]) l = Math.min(l, B.L[j]);
}
const gap = (hasA && hasB) ? a.w - r + l : CAP;
if (hasA && hasB) minGap = Math.min(minGap, gap);
sum += Math.min(gap, CAP); n++;
}
const v = minGap === Infinity ? 0 : -Math.max(0, Math.min(minGap, strength / 100 * sum / n));
m.set(key, v); return v;
}
export function parseKernPairs(str){
const out = {};
for (const tok of String(str || '').split(/[,;\n]+/)){
const mm = tok.trim().match(/^(\S\S)\s*[:=]?\s*(-?\d+(?:\.\d+)?)$/u);
if (mm) out[mm[1]] = +mm[2];
}
return out;
}
const _kpCache = {str: null, map: {}};
// how many bands the thickest visible stroke covers (widths after the keep-order rule)
function kernReach(s){
let w = 0, prev = -1;
for (const ly of s.layers){ if (!ly.on) continue; let v = ly.width * s.widthScale; if (s.keepOrder && prev >= 0) v = Math.max(v, prev + s.minStep * s.widthScale); prev = v; w = Math.max(w, v); }
return Math.max(1, Math.round(w * (1 + (s.breathAmp || 0) * 0.5) / KB));
}
export function pairKern(a, b, s){
if (!a || !b || a.space || b.space) return 0;
let k = s.kern ? autoKern(a, b, s.kernAmt ?? 60, kernReach(s)) : 0;
if (s.kernPairs){
if (_kpCache.str !== s.kernPairs){ _kpCache.str = s.kernPairs; _kpCache.map = parseKernPairs(s.kernPairs); }
const v = _kpCache.map[a.ch + b.ch]; if (v) k += v;
}
return k;
}

export function layoutLetters(list, s){
const lines = [[]];
for (const L of list){ if (L.ch === '\n') lines.push([]); else lines[lines.length-1].push(L); }
const tr = s.tracking, lw = [];
for (const line of lines){
let x = 0, prev = null;
for (const L of line){ if (prev) x += pairKern(prev.g, L.g, s); L.tx = x; x += (L.g.space ? L.g.w * (s.spaceW ?? 100) / 100 : L.g.w) + tr; prev = L; }
lw.push(line.length ? x - tr : 0);
}
const W = Math.max(0, ...lw);
lines.forEach((line,i)=>{
const off = s.align==='center' ? (W - lw[i])/2 : s.align==='right' ? W - lw[i] : 0;
for (const L of line){ L.tx += off; L.ty = i * s.lineHeight; }
});
return {w: W, h: (lines.length-1)*s.lineHeight + 100, lines};
}

// colour-combination assignment: neighbours (left, and the letter above) never share a colour on the same visible layer
function conflict(s, a, b){
if (!a || !b) return 0;
let c = 0; const on = onIdx(s);
if (s.strict){ const sa = new Set(on.map(k=>a[k])); for (const k of on) if (sa.has(b[k])) c++; }
else for (const k of on) if (a[k] === b[k]) c++;
return c;
}
/* ---------- Per-layer looks ----------
Every stack layer can carry its own look (stroke layers, palette, combos, weight, goo…) in layer.st; a drawing layer
without one follows the text. The editor keeps the look being edited at the top level of the state: s.live names
that layer, and while a drawing layer is live the text's own look is parked in the text layer's st. */
export const LOOK_KEYS = ['layers', 'widthScale', 'palette', 'combos', 'assign', 'strict', 'mono', 'goo', 'gooAmt', 'gooThr', 'gooKeep',
'join', 'order', 'keepOrder', 'minStep', 'dashMul', 'gapMul', 'dashFade', 'dashAnchor'];
export function lookOf(s, ly){
const stack = s.stack || [], live = s.live || 'text';
const L = typeof ly === 'string' ? stack.find(l => l.id === ly) : ly, id = L ? L.id : ly;
if (id === live) return s;
let own = L && L.st;
if (!own){ if (live === 'text') return s; own = stack.find(l => l.id === 'text')?.st; if (!own) return s; }
return {...s, ...own};
}
export function assignCombos(letters, s){
s = lookOf(s, 'text');
const i0 = s.indexOffset | 0; letters.forEach((L,i)=>L.i=i0+i); // indexOffset: a word cut out of a longer text keeps its jitter / breathing phase
const C = s.combos, n = C.length;
if (!n) return;
layoutLetters(letters, s);
const rnd = mulberry(s.seed * 7919 + 13);
let ptr = 0, prev = null;
const prevLine = []; let curLine = [];
for (const L of letters){
if (L.ch === '\n'){ prevLine.length = 0; prevLine.push(...curLine); curLine = []; prev = null; continue; }
if (L.g.space){ L.combo = -1; continue; }
let above = null, best = 1e9;
for (const A of prevLine){ const d = Math.abs((A.tx + A.g.w/2) - (L.tx + L.g.w/2)); if (d < best){ best = d; above = A; } }
if (above && best > 90) above = null;
let pick;
if (L.ovr >= 0 && L.ovr < n) pick = L.ovr;
else {
const start = s.assign === 'random' ? Math.floor(rnd()*n) : ptr;
let bestC = 1e9;
for (let k=0; k<n; k++){
const idx = (start + k) % n;
const c = conflict(s, prev && C[prev.combo], C[idx]) * 2 + conflict(s, above && C[above.combo], C[idx]);
if (c < bestC){ bestC = c; pick = idx; if (c === 0) break; }
}
ptr = pick + 1;
}
L.combo = pick; prev = L; curLine.push(L);
}
}

function intro(s, age, k){
const delay = (s.introFrom === 'bottom' ? (s.layers.length-1-k) : k) * s.layerDelay * motion(s);
const x = (age - delay) / Math.max(0.01, s.introDur);
if (x <= 0) return 0;
if (x > 3) return 1;
const f = Math.PI * (1 + 3*s.bounce);
return Math.max(0, 1 - Math.exp(-5*x) * Math.cos(f*x));
}
/* s.lagMul = motion amount from the quick slider: 0 = still (original sizes, no breathing / flow, layers appear together),
1 = the preset, 2 = the letters and layers breathe twice as far out of step */
const motion = s => s.lagMul ?? 1;
function breath(s, t, i, k){
const m = motion(s);
const ph = 2*Math.PI*(s.breathSpeed*(s.speedMul ?? 1)*t - (i*s.letterPhase + k*s.layerPhase)*m);
let v = Math.sin(ph);
if (s.breathShape === 'pulse') v = Math.pow(Math.abs(Math.sin(ph/2)), 3)*2 - 1;
return 1 + s.breathAmp * Math.min(1, m) * v;
}

/* ---------- Measured centrelines (for tapered moving dashes) ----------
Each glyph's sub-paths are flattened once into polylines with cumulative length. */
function flatten(d, m){
const subs = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0;
const tk = d.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || []; let i = 0;
const num = () => +tk[i++];
const push = (px, py) => { const q = m.transformPoint({x: px, y: py}); cur.pts.push(q.x, q.y); };
while (i < tk.length){
const c = tk[i++];
if (c === 'M'){ x = num(); y = num(); sx = x; sy = y; cur = {pts: [], closed: false}; subs.push(cur); push(x, y);
while (i < tk.length && !/[A-Z]/i.test(tk[i])){ x = num(); y = num(); push(x, y); } }
else if (c === 'L'){ do { x = num(); y = num(); push(x, y); } while (i < tk.length && !/[A-Z]/i.test(tk[i])); }
else if (c === 'C'){ do {
const x1 = num(), y1 = num(), x2 = num(), y2 = num(), x3 = num(), y3 = num();
for (let k = 1; k <= 16; k++){ const u = k / 16, v = 1 - u;
push(v*v*v*x + 3*v*v*u*x1 + 3*v*u*u*x2 + u*u*u*x3, v*v*v*y + 3*v*v*u*y1 + 3*v*u*u*y2 + u*u*u*y3); }
x = x3; y = y3;
} while (i < tk.length && !/[A-Z]/i.test(tk[i])); }
else if (c === 'Z' || c === 'z'){ if (cur){ push(sx, sy); cur.closed = true; } x = sx; y = sy; }
else return null;
}
for (const sp of subs){
const P = sp.pts, n = P.length / 2, len = new Float64Array(n);
for (let j = 1; j < n; j++) len[j] = len[j-1] + Math.hypot(P[2*j] - P[2*j-2], P[2*j+1] - P[2*j-1]);
sp.len = len; sp.L = len[n-1] || 0;
if (!sp.closed && n > 2 && Math.hypot(P[0] - P[2*n-2], P[1] - P[2*n-1]) < 0.01) sp.closed = true;
}
return subs.filter(sp => sp.L > 0.01);
}
function glyphLines(g){
if (g._lines !== undefined) return g._lines;
let out = [];
for (const p of g.parts || []){ const f = flatten(p.d, p.m); if (!f){ out = null; break; } out.push(...f); }
return g._lines = out;
}
/* centrelines of a glyph as measured polylines (used by the font exporter) */
export function glyphCenterlines(g){ return glyphLines(g); }
function pointAt(sp, d){
const len = sp.len, P = sp.pts; let lo = 0, hi = len.length - 1;
if (d <= 0) return [P[0], P[1], 0]; if (d >= sp.L) return [P[2*hi], P[2*hi+1], hi];
while (hi - lo > 1){ const mid = (lo + hi) >> 1; if (len[mid] <= d) lo = mid; else hi = mid; }
const u = (d - len[lo]) / ((len[hi] - len[lo]) || 1);
return [P[2*lo] + (P[2*hi] - P[2*lo]) * u, P[2*lo+1] + (P[2*hi+1] - P[2*lo+1]) * u, lo];
}
// append the stretch [a, b] of a sub-path to path (b may run past the end of a closed loop)
function addSpan(path, sp, a, b){
if (sp.closed && b > sp.L){ addSpan(path, sp, a, sp.L, true); return addSpan(path, sp, 0, b - sp.L, false, true); }
const [x0, y0, i0] = pointAt(sp, a), [x1, y1, i1] = pointAt(sp, b);
if (!arguments[5]) path.moveTo(x0, y0); else path.lineTo(x0, y0);
for (let j = i0 + 1; j <= i1; j++) path.lineTo(sp.pts[2*j], sp.pts[2*j+1]);
path.lineTo(x1, y1);
}
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

/* Moving dashes/dots that grow in at the start of a line and shrink away at its end. */
function strokeTapered(ctx, s, ly, w, t, lines){
const dotted = ly.style === 'dotted';
const dash0 = dotted ? 0 : Math.max(0.5, effDash(s, ly)), gap0 = Math.max(dotted ? 1 : 0.5, effGap(s, ly));
const F = Math.max(0.01, s.dashFade);
const full = new Path2D(); let any = false;
const anchor = s.dashAnchor !== false;
for (const sp of lines){
if (anchor && !sp.closed){
// fixed dot / short dash at both ends: the line keeps its full length while elements flow in and out
if (dotted){ for (const d of [0, sp.L]){ const [x, y] = pointAt(sp, d); full.moveTo(x + w/2, y); full.arc(x, y, w/2, 0, Math.PI * 2); } }
else { const h = Math.min(dash0 / 2, sp.L / 2); addSpan(full, sp, 0, h); addSpan(full, sp, sp.L - h, sp.L); }
any = true;
}
let P = dash0 + gap0, dash = dash0;
if (sp.closed){ const n = Math.max(1, Math.round(sp.L / P)); dash *= sp.L / n / P; P = sp.L / n; } // loops tile seamlessly
let s0 = (flowShift(s, ly, t, P) % P + P) % P - P;
for (let a = s0; a < sp.L; a += P){
let b = a + dash;
let f = 1, a1 = a, b1 = b;
if (!sp.closed){
const mid = (a + b) / 2;
f = smooth(Math.min(mid, sp.L - mid) / F);
if (f <= 0.002) continue;
a1 = Math.max(0, a); b1 = Math.min(sp.L, b);
if (b1 < a1) continue;
} else if (a < 0){ a1 = a + sp.L; b1 = b + sp.L; }
if (dotted){
const [x, y] = pointAt(sp, ((a1 % sp.L) + sp.L) % sp.L);
const r = w / 2 * f; full.moveTo(x + r, y); full.arc(x, y, r, 0, Math.PI * 2); any = true;
} else if (f >= 0.999){ addSpan(full, sp, a1, b1); any = true; }
else { const p = new Path2D(); addSpan(p, sp, a1, b1); ctx.lineWidth = w * f; ctx.stroke(p); }
}
}
if (!any) return;
if (dotted){ ctx.fillStyle = ctx.strokeStyle; ctx.fill(full); }
else { ctx.lineWidth = w; ctx.stroke(full); }
}

/* How far the dashes / dots of a layer have travelled at time t. The speed is snapped so that one breathing loop
(1 / (breathSpeed × speedMul) s) moves the pattern by a whole number of periods P: the loop is seamless
(timeline 0 % = 100 %, MP4 loops). Any non-zero flow keeps at least one period per loop. */
/* Colour mode: 'off' = the palette · 'bw' = darker half of the palette → black, lighter half → white
(keeps the layered look) · 'black' / 'white' = every layer one colour (for putting the text on a coloured background). */
export function monoPalette(s){
const pal = s.palette || [], m = s.mono || 'off';
if (m === 'off') return pal;
if (m === 'black') return pal.map(() => '#000000');
if (m === 'white') return pal.map(() => '#ffffff');
const lum = h => { const n = parseInt(String(h).replace('#','').padEnd(6,'0').slice(0,6), 16); return 0.2126*(n>>16&255) + 0.7152*(n>>8&255) + 0.0722*(n&255); };
const order = pal.map((h, i) => [lum(h), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const out = pal.slice(); order.forEach(([, i], r) => out[i] = r < pal.length / 2 ? '#000000' : '#ffffff');
return out;
}
// a letter's own colour (set by hand in edit mode) under the colour mode
export function monoColour(s, hex){
const m = s.mono || 'off';
if (m === 'off') return hex;
if (m === 'black') return '#000000';
if (m === 'white') return '#ffffff';
const n = parseInt(String(hex).replace('#','').padEnd(6,'0').slice(0,6), 16);
return 0.2126*(n>>16&255) + 0.7152*(n>>8&255) + 0.0722*(n&255) < 128 ? '#000000' : '#ffffff';
}
export function flowShift(s, ly, t, P){
const v = (ly.flow || 0) * Math.min(1, motion(s)), sm = s.speedMul ?? 1, bs = s.breathSpeed || 0;
if (!v) return 0;
if (bs <= 0 || !(P > 0)) return t * v * sm;
const n = Math.round(v / bs / P) || Math.sign(v);
return t * bs * sm * n * P;
}
/* global multipliers from the quick controls: dash length (dashed layers) and spacing (dashed + dotted layers) */
export const effDash = (s, ly) => ly.dash * (s.dashMul ?? 1);
export const effGap = (s, ly) => ly.gap * (s.gapMul ?? 1);
function strokeLetter(ctx, s, L, k, t, pre){
strokeLetter0(ctx, s, L, k, t, pre);
if (L._fill === k && L._c){ // drawn blob: filled with its top layer's colour (or a picture), the layers below show as rims
ctx.setTransform(pre ? pre.multiply(L._m) : L._m);
const img = L._fimg ? _imgOf(L._fimg) : null;
if (img && (img.complete === undefined || img.complete) && (img.naturalWidth || img.width)){
const c = coverRect(L.g.bb, img.naturalWidth || img.width, img.naturalHeight || img.height);
ctx.save(); ctx.clip(L.g.path, 'nonzero'); ctx.drawImage(img, c[0], c[1], c[2], c[3]); ctx.restore();
} else { ctx.fillStyle = L._c[k]; ctx.fill(L.g.path, 'nonzero'); }
}
}
export function strokeLayer(ctx, s, L, k, t, pre){ strokeLetter(ctx, s, L, k, t, pre); } // one stroke layer of a letter / item (SVG vector Liquid)
function strokeLetter0(ctx, s, L, k, t, pre){
const ly = s.layers[k]; if (!ly.on) return;
const w = L._w[k]; if (w <= 0.05) return;
ctx.setTransform(pre ? pre.multiply(L._m) : L._m);
ctx.lineWidth = w;
ctx.strokeStyle = L._c[k];
ctx.lineJoin = s.join || 'round'; ctx.miterLimit = 10;
if (ly.style !== 'solid' && ly.flow && s.dashFade > 0){
const lines = glyphLines(L.g);
if (lines){ ctx.setLineDash([]); ctx.lineCap = ly.style === 'dotted' ? 'round' : ly.cap; strokeTapered(ctx, s, ly, w, t, lines); return; }
}
if (ly.style === 'dotted'){ ctx.setLineDash([0.001, Math.max(1, effGap(s, ly))]); ctx.lineCap = 'round'; }
else if (ly.style === 'dashed'){ ctx.setLineDash([Math.max(0.5, effDash(s, ly)), Math.max(0.5, effGap(s, ly))]); ctx.lineCap = ly.cap; }
else { ctx.setLineDash([]); ctx.lineCap = ly.cap; }
if (ly.style === 'solid') ctx.lineDashOffset = 0;
else { const P = ly.style === 'dotted' ? 0.001 + Math.max(1, effGap(s, ly)) : Math.max(0.5, effDash(s, ly)) + Math.max(0.5, effGap(s, ly));
ctx.lineDashOffset = -(flowShift(s, ly, t, P) % P); } // wrapped to one period: big offsets lose precision
ctx.stroke(L.g.path);
}

/* ---------- Goo mode: shapes of the same colour on the same layer melt together ----------
Each (layer, colour) group is stroked into an offscreen canvas, then drawn back through an
SVG filter: gaussian blur → alpha threshold (metaball look), with the sharp original merged on top. */
const _gooHosts = new WeakMap(); // document / shadow root -> {defs, ids}
export function gooSupported(ctx){ return typeof document !== 'undefined'; } // native filters, or the JS fallback below
/* Safari has no canvas `filter` (or ignores url() SVG filters there). Test once; without it goo runs in JS. */
let _gooNative;
let _gooView = null;
/* Visible part of the canvas in canvas pixels {x0,y0,x1,y1}, or null = whole canvas (exports). */
export function setGooView(v){ _gooView = v; }
export function setGooNative(v){ _gooNative = v; } // testing: false forces the JS (Safari) path
function gooNative(){
if (_gooNative !== undefined) return _gooNative;
_gooNative = false;
try {
const c = document.createElement('canvas'); c.width = c.height = 16;
const x = c.getContext('2d', {willReadFrequently: true});
if (typeof x.filter !== 'string') return false;
x.filter = 'blur(3px)'; x.fillStyle = '#000'; x.fillRect(7, 7, 2, 2); x.filter = 'none';
const blurOK = x.getImageData(2, 8, 1, 1).data[3] > 0;
x.clearRect(0, 0, 16, 16);
x.filter = gooFilter(c, 0.5, 24);
x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, 8, 16); x.fillStyle = 'rgba(0,0,0,0.9)'; x.fillRect(8, 0, 8, 16); x.filter = 'none';
const lo = x.getImageData(3, 8, 1, 1).data[3], hi = x.getImageData(12, 8, 1, 1).data[3];
_gooNative = blurOK && lo < 40 && hi > 200;
} catch(e){ _gooNative = false; }
return _gooNative;
}
// separable gaussian (3 box passes) on a single alpha channel
function boxesForGauss(sigma, n = 3){
const wI = Math.sqrt(12 * sigma * sigma / n + 1); let wl = Math.floor(wI); if (wl % 2 === 0) wl--;
const wu = wl + 2, m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
return Array.from({length: n}, (_, i) => ((i < m ? wl : wu) - 1) / 2);
}
function boxH(src, dst, w, h, r){
const iarr = 1 / (r + r + 1);
for (let y = 0; y < h; y++){
let ti = y * w, li = ti, ri = ti + r; const fv = src[ti], lv = src[ti + w - 1]; let val = (r + 1) * fv;
for (let j = 0; j < r; j++) val += src[ti + Math.min(j, w - 1)];
for (let x = 0; x < w; x++){
val += src[Math.min(ri, y * w + w - 1)] - (x - r - 1 >= 0 ? src[li++] : fv);
if (ri < y * w + w - 1) ri++; else ri = y * w + w - 1;
dst[ti++] = val * iarr;
}
void lv;
}
}
function boxV(src, dst, w, h, r){
const iarr = 1 / (r + r + 1);
for (let x = 0; x < w; x++){
const fv = src[x]; let val = (r + 1) * fv;
for (let j = 0; j < r; j++) val += src[Math.min(j, h - 1) * w + x];
for (let y = 0; y < h; y++){
const add = src[Math.min(y + r, h - 1) * w + x], sub = y - r - 1 >= 0 ? src[(y - r - 1) * w + x] : fv;
val += add - sub; dst[y * w + x] = val * iarr;
}
}
}
function gaussAlpha(A, w, h, sigma){
const tmp = new Float32Array(A.length);
for (const r of boxesForGauss(sigma)){ const rr = Math.max(0, Math.round(r)); if (!rr) continue; boxH(A, tmp, w, h, rr); boxV(tmp, A, w, h, rr); }
}
/* WebGL goo (Safari): blur the low-res atlas on the GPU, then threshold at full resolution — same look as the
native filter path, a few ms per frame. Falls back to the JS path if WebGL is unavailable. */
let _gl;
export function setGooGL(v){ _gl = v === false ? null : undefined; } // testing: false disables the WebGL path
function gooGL(){
if (_gl !== undefined) return _gl;
_gl = null;
try {
const c = document.createElement('canvas');
const gl = c.getContext('webgl', {premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false}); // read back in the same task: no need to keep the buffer
if (!gl) return null;
const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const prog = fs => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); return pr; };
// gaussian with only as many taps as the radius needs (n pairs, cut at 3σ), two texels per tap (linear-filter trick)
const blur = prog(`precision highp float;uniform sampler2D t;uniform vec2 d;uniform float sg;uniform int n;varying vec2 uv;
void main(){vec4 a=texture2D(t,uv);float w=1.;float q=-1./(2.*sg*sg);
for(int j=0;j<64;j++){if(j>=n)break;float x1=float(2*j+1);float x2=x1+1.;float k1=exp(x1*x1*q);float k2=exp(x2*x2*q);float k=k1+k2;float o=(x1*k1+x2*k2)/k;
a+=(texture2D(t,uv+d*o)+texture2D(t,uv-d*o))*k;w+=2.*k;}gl_FragColor=a/w;}`);
const thr = prog(`precision highp float;uniform sampler2D t;uniform float th,C;varying vec2 uv;
void main(){vec4 c=texture2D(t,uv);float a=clamp(C*(c.a-th),0.,1.);vec3 rgb=c.a>.002?c.rgb/c.a:vec3(0.);gl_FragColor=vec4(rgb*a,a);}`);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
return t; };
const T = [tex(), tex(), tex()], F = [gl.createFramebuffer(), gl.createFramebuffer()];
const U = (p, ...names) => Object.fromEntries(names.map(nm => [nm, gl.getUniformLocation(p, nm)]));
_gl = {gl, c, blur, thr, T, F, w: 0, h: 0, max: gl.getParameter(gl.MAX_TEXTURE_SIZE), uB: U(blur, 'd', 'sg', 'n'), uT: U(thr, 'th', 'C')};
} catch(e){ console.warn('[layered-type] WebGL goo off:', e); _gl = null; }
return _gl;
}
// src: low-res atlas canvas (w×h). Returns a canvas (w·r × h·r) holding the thresholded goo, premultiplied.
function glGoo(G, src, w, h, sigma, r, th, C){
const {gl, c, blur, thr, T, F, uB, uT} = G;
if (G.w !== w || G.h !== h){
G.w = w; G.h = h;
for (let i = 1; i < 3; i++){ gl.bindTexture(gl.TEXTURE_2D, T[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
gl.bindFramebuffer(gl.FRAMEBUFFER, F[i - 1]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T[i], 0); }
}
if (c.width !== w * r || c.height !== h * r){ c.width = w * r; c.height = h * r; }
if (gl.drawingBufferWidth < w * r || gl.drawingBufferHeight < h * r) return null; // buffer got capped: let the JS path do this batch
if (gl.isContextLost()) { _gl = undefined; return null; }
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[0]);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
gl.disable(gl.BLEND);
// taps reach 3σ, two texels each; very big blurs spread them apart (still smooth: the source is already soft)
const step = Math.max(1, Math.ceil(3 * sigma / 128)), sg = Math.max(0.3, sigma / step);
gl.useProgram(blur);
const uD = uB.d;
gl.uniform1f(uB.sg, sg); gl.uniform1i(uB.n, Math.min(64, Math.max(1, Math.ceil(3 * sg / 2))));
gl.bindFramebuffer(gl.FRAMEBUFFER, F[0]); gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, T[0]);
gl.uniform2f(uD, step / w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
gl.bindFramebuffer(gl.FRAMEBUFFER, F[1]); gl.bindTexture(gl.TEXTURE_2D, T[1]);
gl.uniform2f(uD, 0, step / h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
gl.useProgram(thr);
gl.uniform1f(uT.th, th); gl.uniform1f(uT.C, C);
gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w * r, h * r); gl.bindTexture(gl.TEXTURE_2D, T[2]);
gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
return c;
}
const _rgbCache = new Map();
function hexRgb(c){
let v = _rgbCache.get(c); if (v) return v;
let h = String(c).replace('#', ''); if (h.length === 3) h = [...h].map(x => x + x).join('');
v = [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
_rgbCache.set(c, v); return v;
}
export function gooFilterMarkup(id, blur, thr, keep){
const C = 24, T = (C * thr).toFixed(3);
return `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">`
+ `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/>`
+ `<feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${C} -${T}" result="g"/>`
+ (keep ? `<feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>` : '')
+ `</filter>`;
}
function gooThreshold(thr, C = 24){
const T = (C * thr).toFixed(3);
return `<feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${C} -${T}"/>`;
}
// filter url() only resolves inside the canvas's own tree, so a canvas in a shadow root gets its own <defs>
function gooFilter(canvas, thr, C = 24){
thr = Math.round(thr * 100) / 100; C = Math.round(C * 2) / 2; const key = thr + '|' + C;
const root = document; // the filter is applied on offscreen canvases, which resolve url(#id) against the document (a shadow root's ids are not found)
let h = _gooHosts.get(root);
if (!h || !h.svg.isConnected){
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
svg.setAttribute('aria-hidden', 'true');
svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
svg.innerHTML = '<defs></defs>';
(root === document ? document.body : root).append(svg);
h = {svg, ids: new Map()}; _gooHosts.set(root, h);
}
let id = h.ids.get(key);
if (!id){
id = 'lt-goo-' + h.ids.size + '-' + Math.random().toString(36).slice(2, 7);
h.svg.firstChild.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${gooThreshold(thr, C)}</filter>`);
h.ids.set(key, id);
}
return `url(#${id})`;
}
const _gooOff = new WeakMap();
function gooCanvases(ctx){
let o = _gooOff.get(ctx);
if (!o){ o = [0, 1, 2, 3].map(() => document.createElement('canvas').getContext('2d', {willReadFrequently: !gooNative() && !gooGL()})); _gooOff.set(ctx, o); }
return o;
}
const fit = (c, w, h) => { if (c.canvas.width !== w || c.canvas.height !== h){ c.canvas.width = w; c.canvas.height = h; } else { c.setTransform(1,0,0,1,0,0); c.clearRect(0, 0, w, h); } };
/* Group letters by colour for every layer, bottom layer first. Shared with the SVG exporter. */
export function gooGroups(s, drawn, top){
const out = [];
for (let k = top; k >= 0; k--){
if (!s.layers[k].on) continue;
const by = new Map();
for (const L of drawn){ if (L._w[k] <= 0.05) continue; const c = L._c[k]; if (!by.has(c)) by.set(c, []); by.get(c).push(L); }
for (const [colour, list] of by) out.push({k, colour, list});
}
return out;
}
/* Fast path. Every (layer, colour) cluster becomes a tile in one atlas, drawn at up to ½ resolution:
the whole atlas is blurred once and alpha-thresholded once (soft ~1 px edge), then each tile is
scaled back up into place.
Two filter operations per frame, whatever the number of colours and layers. */
function drawGoo(ctx, s, drawn, t, top){
const W = ctx.canvas.width, H = ctx.canvas.height;
const groups = gooGroups(s, drawn, top); if (!groups.length) return;
const sc = Math.hypot(groups[0].list[0]._m.a, groups[0].list[0]._m.b);
const blur = Math.max(0.5, (s.gooAmt ?? 8) * sc); // screen px
const r = Math.min(2, Math.max(1, Math.round(blur / 3))); // integer downscale factor (≤ 2 keeps edges clean)
const sl = blur / r; // blur in low-res px
// the threshold runs at FULL resolution on the upscaled blur (a smooth field upscales cleanly), with a contrast
// that gives a ~1.3 px anti-aliased edge: blurred-edge slope ≈ 0.4/σ → C ≈ σ / (0.4 · 1.3)
const C = Math.min(30, Math.max(2, blur / 0.52));
const pad = blur * 3 + 2 * r;
const native = gooNative();
const thr = native ? gooFilter(ctx.canvas, s.gooThr ?? 0.5, C) : null, keep = s.gooKeep !== false;
// 1 · tiles (low-res boxes), one per cluster of overlapping letters inside a group
const tiles = [];
for (const {k, list: group} of groups){
const boxes = group.map(L => {
let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
const e = L._w[k] / 2 + 6, [lx0, ly0, lx1, ly1] = L._lb || [0, -70, L.g.w, 135];
for (const [x, y] of [[lx0 - e, ly0 - e], [lx1 + e, ly0 - e], [lx0 - e, ly1 + e], [lx1 + e, ly1 + e]]){
const p = L._m.transformPoint({x, y});
x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
}
return {x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad, list: [L]};
});
for (let merged = true; merged; ){
merged = false;
outer: for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++){
const A = boxes[i], B = boxes[j];
if (A.x0 < B.x1 && B.x0 < A.x1 && A.y0 < B.y1 && B.y0 < A.y1){
A.x0 = Math.min(A.x0, B.x0); A.y0 = Math.min(A.y0, B.y0); A.x1 = Math.max(A.x1, B.x1); A.y1 = Math.max(A.y1, B.y1);
A.list.push(...B.list); boxes.splice(j, 1); merged = true; break outer;
}
}
}
for (const B of boxes){
if (_gooView){ // only the part on screen (+ blur margin) is computed
const V = _gooView;
B.x0 = Math.max(B.x0, V.x0 - pad); B.y0 = Math.max(B.y0, V.y0 - pad); B.x1 = Math.min(B.x1, V.x1 + pad); B.y1 = Math.min(B.y1, V.y1 + pad);
if (B.x1 <= B.x0 || B.y1 <= B.y0) continue;
}
const bx0 = Math.max(0, Math.floor(B.x0 / r)), by0 = Math.max(0, Math.floor(B.y0 / r));
const bx1 = Math.min(Math.ceil(W / r), Math.ceil(B.x1 / r)), by1 = Math.min(Math.ceil(H / r), Math.ceil(B.y1 / r));
if (bx1 > bx0 && by1 > by0) tiles.push({k, list: B.list, bx0, by0, bw: bx1 - bx0, bh: by1 - by0});
}
}
// 2 · shelf-pack into batches small enough for one canvas
// iPad/iPhone Safari silently shrinks big WebGL drawing buffers → keep each batch ≤ 4096 px tall at full res there
const AW = Math.max(Math.ceil(W / r), ...tiles.map(T => T.bw)), maxH = Math.floor((native ? 8192 : 4096) / r);
const batches = []; let cur = null, x = 0, y = 0, rowH = 0;
for (const T of tiles){
if (!cur){ cur = []; batches.push(cur); x = y = rowH = 0; }
if (x + T.bw > AW){ x = 0; y += rowH; rowH = 0; }
if (y + T.bh > maxH && cur.length){ cur.AH = y; cur = []; batches.push(cur); x = y = rowH = 0; }
T.ax = x; T.ay = y; x += T.bw; rowH = Math.max(rowH, T.bh); cur.push(T); cur.AH = y + rowH;
}
// keep buffer sizes steady from frame to frame (resizing a canvas / WebGL buffer every frame is slow, worst on Safari):
// several batches all use the full height, a single one is rounded up to 256 px steps
for (const B of batches) B.AH = batches.length > 1 ? maxH : Math.min(maxH, Math.ceil(B.AH / 256) * 256);
const [a, b, c, d] = gooCanvases(ctx);
const GL = !native && gooGL();
for (const batch of batches){
const AH = batch.AH;
fit(a, AW, AH);
for (const T of batch){
const pre = new DOMMatrix([1/r, 0, 0, 1/r, T.ax - T.bx0, T.ay - T.by0]);
a.save(); a.beginPath(); a.rect(T.ax, T.ay, T.bw, T.bh); a.clip();
for (const L of T.list) strokeLetter(a, s, L, T.k, t, pre);
a.restore();
}
if (GL && AW * r <= GL.max && AH * r <= GL.max){ // WebGL path (Safari)
const out = glGoo(GL, a.canvas, AW, AH, sl, r, s.gooThr ?? 0.5, C);
if (out){
for (const T of batch){
ctx.setTransform(1,0,0,1,0,0);
ctx.drawImage(out, T.ax * r, T.ay * r, T.bw * r, T.bh * r, T.bx0 * r, T.by0 * r, T.bw * r, T.bh * r);
if (keep) for (const L of T.list) strokeLetter(ctx, s, L, T.k, t);
}
continue;
}
}
fit(b, AW, AH);
if (!native){ // JS path (no WebGL): blur the alpha of the low-res atlas, threshold with a soft ramp, tint per tile
const img = a.getImageData(0, 0, AW, AH), D = img.data, A = new Float32Array(AW * AH);
for (let i = 0; i < A.length; i++) A[i] = D[i * 4 + 3] / 255;
gaussAlpha(A, AW, AH, sl);
const th = s.gooThr ?? 0.5, C2 = Math.max(3, sl * 4.2); // ~0.6 low-res px ramp → crisp after the ≤2× upscale
for (const T of batch){
const [R, G, B] = hexRgb(T.list[0]._c[T.k]);
for (let y = T.ay; y < T.ay + T.bh; y++) for (let x = T.ax; x < T.ax + T.bw; x++){
const i = y * AW + x, v = (A[i] - th) * C2 + 0.5, o = i * 4;
D[o] = R; D[o + 1] = G; D[o + 2] = B; D[o + 3] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255;
}
}
b.putImageData(img, 0, 0);
for (const T of batch){
ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
ctx.drawImage(b.canvas, T.ax, T.ay, T.bw, T.bh, T.bx0 * r, T.by0 * r, T.bw * r, T.bh * r);
if (keep) for (const L of T.list) strokeLetter(ctx, s, L, T.k, t);
}
continue;
}
fit(c, AW * r, AH * r);
b.filter = `blur(${(blur / r).toFixed(2)}px)`; b.drawImage(a.canvas, 0, 0); b.filter = 'none';
let src = b.canvas;
if (r > 1){ // upscale the blurred field first, then threshold at full res → smooth, un-stepped edges
fit(d, AW * r, AH * r); d.imageSmoothingEnabled = true; d.imageSmoothingQuality = 'medium';
d.drawImage(b.canvas, 0, 0, AW * r, AH * r); src = d.canvas;
}
c.filter = thr; c.drawImage(src, 0, 0); c.filter = 'none';
// 3 · composite this batch's tiles (tiles are in bottom-layer-first order, batches follow that order)
for (const T of batch){
ctx.setTransform(1,0,0,1,0,0);
ctx.drawImage(c.canvas, T.ax * r, T.ay * r, T.bw * r, T.bh * r, T.bx0 * r, T.by0 * r, T.bw * r, T.bh * r); // 1:1, no resampling
if (keep) for (const L of T.list) strokeLetter(ctx, s, L, T.k, t);
}
}
}

/* Draw one frame. cam = {S,ox,oy,init} (smoothing state, kept by caller).
base = optional DOMMatrix applied first (e.g. devicePixelRatio). Returns the drawn letters. */
export function renderScene(ctx, s, letters, t, cam, dt, W, H, opaque, base){
const s0 = s; s = lookOf(s0, 'text');
ctx.setTransform(1,0,0,1,0,0);
ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
if (opaque){ ctx.fillStyle = s.bg; ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height); }
const vis = [];
for (const L of letters){ if (L.birth <= t) vis.push(L); else L._seen = false; }
const lay = layoutLetters(vis, s);
const maxW = Math.max(1, ...onIdx(s).map(k=>s.layers[k].width)) * s.widthScale;
const pad = maxW/2 * (1 + s.breathAmp) + 4 + (s.olB || 0) + (s.olW || 0);
let S = s.size / 100;
if (s.fit && lay.w > 0){
const m = s.margin/100;
const fs = Math.min(W*(1-2*m)/(lay.w + 2*pad), H*(1-2*m)/(lay.h + 2*pad + 70));
S = Math.min(S, fs);
}
const ox = W/2 - S*lay.w/2, oy = H/2 - S*lay.h/2 + S*10;
const kk = cam.init ? 1 - Math.exp(-dt*s.glide) : 1;
cam.S += (S - cam.S)*kk; cam.ox += (ox - cam.ox)*kk; cam.oy += (oy - cam.oy)*kk; cam.init = true;

const drawn = [];
for (const L of vis){
if (L.ch === '\n') continue;
if (!L._seen){ L.x = L.tx; L.y = L.ty; L._seen = true; }
else { L.x += (L.tx - L.x)*kk; L.y += (L.ty - L.y)*kk; }
if (L.g.space) continue;
const r1 = hash(s.seed, L.i*3+1)-.5, r2 = hash(s.seed, L.i*3+2)-.5, r3 = hash(s.seed, L.i*3+3)-.5;
const rot = r1*2*s.jitRot, dy = r2*2*s.jitY, sc = 1 + r3*2*s.jitScale/100;
const gw = L.g.w;
const m = base ? DOMMatrix.fromMatrix(base) : new DOMMatrix();
const xf = L.xf; // per-letter move / rotate / scale set by hand in the editor (glyph units, degrees, factor)
L._m = m.translate(cam.ox, cam.oy).scale(cam.S)
.translate(L.x + gw/2 + (xf?.dx || 0), L.y + 50 + dy + (xf?.dy || 0)).rotate(rot + (xf?.r || 0)).scale(sc * (xf?.s || 1)).translate(-gw/2, -50);
const combo = s.combos[L.combo] || [];
const pal = monoPalette(s);
L._c = s.layers.map((_, k) => L.col?.[k] ? monoColour(s, L.col[k]) : pal[combo[k] ?? k % pal.length] ?? '#000');
L._w = s.layers.map((ly, k) => ly.width * s.widthScale * intro(s, t - L.birth, k) * breath(s, t, L.i, k));
if (s.keepOrder){
let above = -1;
for (let k = 0; k < L._w.length; k++){
if (!s.layers[k].on) continue;
if (above >= 0 && L._w[above] > 0.05) L._w[k] = Math.max(L._w[k], L._w[above] + s.minStep * s.widthScale);
above = k;
}
}
drawn.push(L);
}
const stack = Array.isArray(s.stack) && s.stack.length ? s.stack : [{id: 'text'}];
const items = [];
for (const ly of stack){
if (ly.id === 'text'){ if (ly.vis !== false){ drawOutline(ctx, s, drawn); drawStrokes(ctx, s, drawn, t); } continue; }
const got = drawLayerItems(ctx, lookOf(s0, ly), ly, t, base, W, H, ly.vis !== false);
for (const L of got){ L._layer = ly.id; items.push(L); }
}
ctx.setTransform(1,0,0,1,0,0);
drawn.items = items;
return drawn;
}
/* Separation outline (dark backgrounds / photos): under every stroke layer, a black ring hugging the letters and a
white ring outside it. s.olB / s.olW = ring thickness in glyph units (0 = off). Each letter / drawn item gets one
round solid stroke of its centre line, as wide as its widest layer plus the rings (blobs are filled too). */
export function outlineWidths(s, L){
let w = 0; for (let k = 0; k < L._w.length; k++) if (s.layers[k]?.on && L._w[k] > w) w = L._w[k];
return w;
}
export function drawOutline(ctx, s, list){
const b = Math.max(0, s.olB || 0), wh = Math.max(0, s.olW || 0);
if (!(b > 0 || wh > 0) || !list.length) return;
ctx.setLineDash([]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
for (const [col, ext] of [['#ffffff', b + wh], ['#000000', b]]){
if ((col === '#ffffff' && !(wh > 0)) || !(ext > 0)) continue;
ctx.strokeStyle = ctx.fillStyle = col;
for (const L of list){
if (!L._c || !L._w) continue; // pictures have no outline
ctx.setTransform(L._m); ctx.lineWidth = outlineWidths(s, L) + 2 * ext; ctx.stroke(L.g.path);
if (L._fill >= 0) ctx.fill(L.g.path, 'nonzero');
}
}
ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawStrokes(ctx, s, list, t){
if (!list.length) return;
const top = s.layers.length - 1;
if (s.goo && gooSupported(ctx)){ drawGoo(ctx, s, list, t, top); ctx.setTransform(1,0,0,1,0,0); return; }
if (s.order === 'layer'){ for (let k=top; k>=0; k--) for (const L of list) strokeLetter(ctx, s, L, k, t); }
else for (const L of list) for (let k=top; k>=0; k--) strokeLetter(ctx, s, L, k, t);
ctx.setTransform(1,0,0,1,0,0);
}

/* ---------- Drawing layers ----------
s.stack = layers bottom → top: {id:'text'} is the typography, any other {id, name, vis, items} holds drawn items.
Item positions are canvas units around the frame centre for a canvas whose short side is 2000.
{t:'pen', p:[x,y,…], k} open line, drawn with the same layered strokes as the letters (k = stroke scale)
{t:'blob', p:[x,y,…], k} closed shape: filled with its top layer colour, the other layers as rims
{t:'img', id, x, y, w, h} picture (centre + size), looked up through setImageResolver
Optional on every item: xf {dx, dy, r, s} (move in item units, degrees, factor), c (combo, -1 = auto), col (own colours). */
let _imgOf = () => null;
/* a picture filling a box: scaled to cover it, centred → [x, y, w, h] */
export function coverRect(bb, iw, ih){
const [x0, y0, x1, y1] = bb, bw = x1 - x0, bh = y1 - y0, k = Math.max(bw / iw, bh / ih), w = iw * k, h = ih * k;
return [x0 + (bw - w) / 2, y0 + (bh - h) / 2, w, h];
}
/* drawn items have their own stroke weight (set when drawn, item.k): they do not follow the text's weight slider */
export const ITEM_WS = 0.47;
export function setImageResolver(fn){ _imgOf = fn || (() => null); }
const _itemL = new WeakMap();
function itemGlyph(it){
const k = it.k || 1;
let d, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
if (it.t === 'img'){
x0 = it.x - it.w/2; y0 = it.y - it.h/2; x1 = x0 + it.w; y1 = y0 + it.h;
d = `M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}L${x0} ${y1}Z`;
} else {
const P = it.p, n = P.length >> 1, out = [];
for (let j = 0; j < n; j++){
const x = P[2*j] / k, y = P[2*j+1] / k;
if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
out.push((j ? 'L' : 'M') + +x.toFixed(2) + ' ' + +y.toFixed(2));
}
if (n === 1){ out.push('L' + +(P[0]/k + 0.01).toFixed(2) + ' ' + +(P[1]/k).toFixed(2)); } // a dot
d = out.join('') + (it.t === 'blob' ? 'Z' : '');
}
return {d, w: x1, path: new Path2D(d), parts: [{d, m: new DOMMatrix()}], bb: [x0, y0, x1, y1]};
}
/* One pseudo-letter per item (kept across frames, so the editor can select it): same fields as a letter. */
export function itemLetter(it){
let L = _itemL.get(it);
if (!L){
L = {_it: it, ch: '', i: 0};
Object.defineProperties(L, {
xf: {get: () => it.xf || null, set: v => { it.xf = v; }, enumerable: false},
ovr: {get: () => it.c ?? -1, set: v => { it.c = v; }, enumerable: false},
col: {get: () => it.col || null, set: v => { it.col = v; }, enumerable: false},
});
_itemL.set(it, L);
}
const n = it.t === 'img' ? it.x + ',' + it.y + ',' + it.w + ',' + it.h : it.p.length + ',' + it.p[0] + ',' + it.p[it.p.length-1] + ',' + it.k;
if (L._key !== n){ L._key = n; L.g = itemGlyph(it); L._lb = L.g.bb; }
return L;
}
function drawLayerItems(ctx, s, layer, t, base, W, H, visible){
const z = Math.min(W, H) / 2000, out = [];
const pal = monoPalette(s), nC = Math.max(1, s.combos.length);
let run = [];
const flush = () => { if (visible){ drawOutline(ctx, s, run); drawStrokes(ctx, s, run, t); } run = []; };
(layer.items || []).forEach((it, i) => {
if (!it || (it.t !== 'img' && !(it.p?.length >= 2))) return;
const L = itemLetter(it), g = L.g, k = it.t === 'img' ? 1 : (it.k || 1), xf = it.xf;
const [bx0, by0, bx1, by1] = g.bb, cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
L._pv = [cx, cy]; L._u = z * k; L.i = 1000 + i;
L._m = (base ? DOMMatrix.fromMatrix(base) : new DOMMatrix()).translate(W/2, H/2).scale(z * k)
.translate(cx + (xf?.dx || 0), cy + (xf?.dy || 0)).rotate(xf?.r || 0).scale(xf?.s || 1).translate(-cx, -cy);
out.push(L);
if (it.t === 'img'){
L._w = s.layers.map(() => 0); L._c = null; L._fill = -1;
flush();
const img = _imgOf(it.id);
if (visible && img && (img.complete === undefined || img.complete) && (img.naturalWidth || img.width)){ ctx.setTransform(L._m); ctx.drawImage(img, bx0, by0, it.w, it.h); }
return;
}
const ci = it.c >= 0 ? it.c % nC : i % nC; L.combo = ci;
const combo = s.combos[ci] || [];
L._c = s.layers.map((_, j) => it.col?.[j] ? monoColour(s, it.col[j]) : pal[combo[j] ?? j % pal.length] ?? '#000');
L._w = s.layers.map((ly, j) => ly.width * ITEM_WS * breath(s, t, L.i, j));
if (s.keepOrder){
let above = -1;
for (let j = 0; j < L._w.length; j++){
if (!s.layers[j].on) continue;
if (above >= 0 && L._w[above] > 0.05) L._w[j] = Math.max(L._w[j], L._w[above] + s.minStep * ITEM_WS);
above = j;
}
}
L._fill = it.t === 'blob' ? s.layers.findIndex(l => l.on) : -1;
L._fimg = it.t === 'blob' ? it.fimg || null : null;
if (L._fimg && s.goo){ flush(); if (visible){ drawOutline(ctx, s, [L]); for (let j = s.layers.length - 1; j >= 0; j--) strokeLetter(ctx, s, L, j, t); ctx.setTransform(1,0,0,1,0,0); } return; } // a picture would be smeared by Liquid
run.push(L);
});
flush();
return out;
}

/* Default parameters (editor + embed) */
export const DEFAULTS = {"text": "WeYoung\nAwards\n2026", "align": "center", "tracking": 31, "lineHeight": 146, "fit": true, "margin": 6, "size": 3000, "jitRot": 0, "jitY": 20, "jitScale": 0, "seed": 769, "widthScale": 0.29, "keepOrder": false, "minStep": 14.5, "glyphSet": "flat", "slant": 0, "xScale": 96, "join": "round", "layers": [{"on": true, "width": 11, "style": "solid", "dash": 10, "gap": 10, "cap": "round", "flow": 0, "name": "1 · Nét liền (trên cùng)"}, {"on": true, "width": 39.5, "style": "dotted", "dash": 0, "gap": 15.5, "cap": "round", "flow": 5, "name": "2 · Chấm"}, {"on": true, "width": 56.4, "style": "dashed", "dash": 10.7, "gap": 10, "cap": "round", "flow": 5, "name": "3 · Gạch"}, {"on": true, "width": 65.1, "style": "dotted", "dash": 0, "gap": 1, "cap": "round", "flow": 5, "name": "4 · Chấm"}, {"on": true, "width": 73.8, "style": "dashed", "dash": 9.3, "gap": 23, "cap": "round", "flow": 5, "name": "5 · Gạch (dưới cùng)"}], "palette": ["#805f52", "#85a3ff", "#0f0f0f", "#e2dae2", "#18e265", "#2d22ce"], "combos": [[1, 3, 2, 4, 5], [5, 3, 0, 2, 4], [3, 5, 4, 0, 1], [4, 5, 3, 1, 0], [0, 1, 2, 3, 5], [5, 4, 2, 1, 0]], "assign": "random", "strict": false, "bg": "#ffffff", "transparent": true, "pngBgSet": false, "expAuto": true, "expW": 1920, "expH": 1080, "order": "letter", "breathAmp": 0.38, "breathSpeed": 0.63, "letterPhase": 0.09, "layerPhase": 0, "breathShape": "sin", "introDur": 2.05, "bounce": 0.11, "layerDelay": 0.335, "introFrom": "bottom", "glide": 7, "cps": 6, "W": 1920, "H": 1080, "overrides": [], "caseMode": "asis", "mono": "off", "goo": true, "gooAmt": 4, "gooThr": 0.49, "gooKeep": false, "kern": true, "kernAmt": 70, "kernPairs": "Yo -15, We -4, YO -15, EY -15, PA -15, CT -15", "fontName": "Layered Type", "spaceW": 0, "dashFade": 16, "dashAnchor": true, "lagMul": 1, "speedMul": 1, "dashMul": 1, "gapMul": 1, "xforms": [], "lcols": [], "stack": [{"id": "text", "name": "Chữ", "vis": true}], "alayer": "text", "live": "text", "olB": 0, "olW": 0};
