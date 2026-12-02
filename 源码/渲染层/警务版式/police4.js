// 四套「警务科技实拍」版式：每套四页（封面 / 目录 / 内页 / 封底），可单独导出图片。
//
// 四套的差别不在"滤镜"，而在**图片与文字的接法**：
//   A 纯色蒙版   —— 满版实拍压一层警务蓝，文字全部落在蒙版最厚处，最稳、最适合领导汇报。
//   B 渐变蒙版   —— 图往右退、字往左压，接缝是渐变而不是硬边，画面有纵深。
//   C 撕纸画带   —— 图只占一条带，其余留给纸面，像画册跨页，信息最"整齐"。
//   D 动效叠图   —— 满版实拍 + GIF 动效层 + 内嵌细框，最"活"，适合发布会/展厅。
//
// 三条共同纪律（否则四套会互相污染，看不出是四套）：
//   1) 左边距恒为 M=120，标题基线落在同一条 8px 网格上；
//   2) 每套只用一种"强调色行为"：A 用科技蓝短线，B 用橙色数字，C 用中国红印章，D 用白色细框；
//   3) 图片上永远有一层"安全区"（蒙版/渐变/纸面），文字绝不直接压在杂乱像素上。

export const W = 1920;
export const H = 1080;
export const M = 120;

const SANS = "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif";
const MONO = "'JetBrains Mono','Consolas','SFMono-Regular',monospace";

export const POLICE_PAL = {
  navy: '#002B5B',
  navy2: '#062F52',
  ink: '#0B1A2B',
  tech: '#00A8FF',
  red: '#D32F2F',
  orange: '#FF8A3D',
  paper: '#F5F7FA',
  white: '#FFFFFF',
  sub: '#9FC4E4',
  line: '#D6E1EC',
  body: '#3E5A72',
};

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nf = (n) => Math.round(n * 100) / 100;

export function T(x, y, str, o = {}) {
  const {
    size = 18, fill = '#FFFFFF', family = 'sans', weight = 400, tracking = 0,
    anchor = 'start', opacity = 1, italic = false, stroke = null, strokeW = 0, lh = null,
  } = o;
  const lines = String(str == null ? '' : str).split('\n');
  const ff = family === 'mono' ? MONO : SANS;
  return lines.map((ln, i) => {
    const yy = y + (lh ? i * lh : i * size * 1.35);
    return '<text x="' + nf(x) + '" y="' + nf(yy) + '" font-family="' + ff + '" font-size="' + size + '" font-weight="' + weight + '"'
      + ' fill="' + fill + '" fill-opacity="' + opacity + '"' + (italic ? ' font-style="italic"' : '')
      + (tracking ? ' letter-spacing="' + tracking + '"' : '')
      + (anchor !== 'start' ? ' text-anchor="' + anchor + '"' : '')
      + (stroke ? ' stroke="' + stroke + '" stroke-width="' + strokeW + '" paint-order="stroke"' : '')
      + '>' + esc(ln) + '</text>';
  }).join('');
}

export function rule(x, y, w, color = '#FFFFFF', h = 1, opacity = 1) {
  return '<rect x="' + nf(x) + '" y="' + nf(y) + '" width="' + nf(w) + '" height="' + h + '" fill="' + color + '" fill-opacity="' + opacity + '"/>';
}

function kicker(x, y, str, color = '#8FC7F2') {
  return rule(x, y - 5, 28, color, 1.5) + T(x + 42, y, str, { size: 14, family: 'mono', fill: color, tracking: 5 });
}

function chip(x, y, str, { color = '#FFFFFF', opacity = 0.72, size = 15 } = {}) {
  const w = Math.max(96, str.length * size + 44);
  return '<rect x="' + nf(x) + '" y="' + nf(y - 24) + '" width="' + nf(w) + '" height="38" rx="19" fill="none" stroke="' + color + '" stroke-opacity="' + opacity + '"/>'
    + T(x + w / 2, y + 2, str, { size, fill: color, opacity: 0.9, anchor: 'middle', tracking: 1 });
}

function pageIndex(x, y, page, total, color = '#FFFFFF', op = 0.66) {
  return T(x, y, String(page).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), { size: 13, family: 'mono', fill: color, opacity: op, anchor: 'end', tracking: 2 });
}

/** 页脚数据条：三个指标并排，补掉内页下半部的"空" */
function dataStrip(t, x, y, w, { color = POLICE_PAL.navy, sub = '#7C93A8', accent = POLICE_PAL.tech } = {}) {
  let out = rule(x, y, w, color, 1, 0.14);
  const cw = w / 3;
  t.metrics.forEach((m, i) => {
    const mx = x + i * cw;
    out += T(mx, y + 44, m.value, { size: 34, family: 'mono', fill: accent, weight: 600 });
    out += T(mx, y + 70, m.label, { size: 12.5, fill: sub });
  });
  return out;
}

function credit(x, y, text, color = '#FFFFFF', op = 0.5) {
  if (!text) return '';
  return T(x, y, text.slice(0, 78), { size: 11, family: 'mono', fill: color, opacity: op, anchor: 'end' });
}

function seal(x, y, size, ch = '警', color = POLICE_PAL.red) {
  const s = size;
  return '<g>'
    + '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + color + '"/>'
    + '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="' + (s - 8) + '" height="' + (s - 8) + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.6"/>'
    + T(x + s / 2, y + s * 0.62, ch, { size: s * 0.52, fill: '#FFFFFF', anchor: 'middle', weight: 700 })
    + '</g>';
}

/** 满版图 + 一层或多层蒙版 */
function photoFull(href, { solid = 0, navy = POLICE_PAL.navy, bottom = 0, top = 0 } = {}) {
  let s = '<image href="' + href + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
  if (solid > 0) s += '<rect width="' + W + '" height="' + H + '" fill="' + navy + '" fill-opacity="' + solid + '"/>';
  if (bottom > 0) s += '<rect x="0" y="' + (H * 0.42) + '" width="' + W + '" height="' + (H * 0.58) + '" fill="url(#pShadeB)"/>';
  if (top > 0) s += '<rect x="0" y="0" width="' + W + '" height="' + (H * 0.4) + '" fill="url(#pShadeT)"/>';
  return s;
}

function defs() {
  return '<defs>'
    + '<linearGradient id="pShadeB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + POLICE_PAL.ink + '" stop-opacity="0"/><stop offset="1" stop-color="' + POLICE_PAL.ink + '" stop-opacity="0.78"/></linearGradient>'
    + '<linearGradient id="pShadeT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + POLICE_PAL.ink + '" stop-opacity="0.62"/><stop offset="1" stop-color="' + POLICE_PAL.ink + '" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="gLeft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + POLICE_PAL.navy + '" stop-opacity="0.98"/><stop offset="0.42" stop-color="' + POLICE_PAL.navy + '" stop-opacity="0.86"/><stop offset="0.68" stop-color="' + POLICE_PAL.navy + '" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="gLeftPaper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + POLICE_PAL.paper + '" stop-opacity="0"/><stop offset="0.72" stop-color="' + POLICE_PAL.paper + '" stop-opacity="0.94"/><stop offset="1" stop-color="' + POLICE_PAL.paper + '"/></linearGradient>'
    + '<radialGradient id="pVig" cx="50%" cy="50%" r="72%"><stop offset="0.45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.66"/></radialGradient>'
    + '<linearGradient id="pPaper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EDF2F8"/></linearGradient>'
    + '</defs>';
}

const wrapSvg = (body) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + defs() + body + '</svg>';

/* ---------------- A 纯色蒙版 · 指挥中枢 ---------------- */
function aCover(p, t) {
  let s = photoFull(p.href, { solid: 0.72, bottom: 0.5 });
  s += '<rect x="0" y="0" width="' + (W * 0.5) + '" height="' + H + '" fill="url(#gLeft)" opacity="0.55"/>';
  s += kicker(M, 286, 'POLICE · COMMAND');
  s += T(M, 396, t.title, { size: 84, weight: 700, fill: '#FFFFFF' });
  s += T(M, 452, t.subtitle, { size: 29, fill: POLICE_PAL.sub, tracking: 1 });
  s += rule(M, 492, 96, POLICE_PAL.tech, 3);
  s += T(M, 552, t.lead, { size: 17, fill: '#B9D2E6', lh: 30 });
  s += chip(M, 700, '五横', { });
  s += chip(M + 118, 700, '两纵', {});
  s += chip(M + 236, 700, '一体化底座', { size: 14 });
  s += rule(M, H - 132, W - M * 2, '#FFFFFF', 1, 0.24);
  s += T(M, H - 92, t.presenter, { size: 17, fill: '#DCE8F4' });
  s += T(M, H - 62, t.date, { size: 13, family: 'mono', fill: '#9FC4E4', tracking: 3 });
  s += pageIndex(W - M, H - 92, 1, 4);
  s += seal(W - M - 88, 96, 88, '警');
  s += credit(W - M, H - 152, t.credit);
  return s;
}

function aSection(p, t) {
  const PW = W * 0.46;
  let s = '<rect width="' + W + '" height="' + H + '" fill="' + POLICE_PAL.navy + '"/>';
  s += '<image href="' + p.href + '" x="' + PW + '" y="0" width="' + (W - PW) + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="' + PW + '" y="0" width="' + (W - PW) + '" height="' + H + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.25"/>';
  s += '<rect x="' + (PW - 1) + '" y="0" width="1.5" height="' + H + '" fill="' + POLICE_PAL.tech + '" fill-opacity="0.55"/>';
  s += kicker(M, 172, 'CONTENTS / 目录');
  s += T(M, 268, t.sectionTitle || '本册目录', { size: 52, weight: 700, fill: '#FFFFFF' });
  s += T(M + 2, 306, t.sectionSub || '', { size: 17, fill: POLICE_PAL.sub });
  const startY = 400;
  t.items.forEach((it, i) => {
    const y = startY + i * 118;
    s += T(M, y, String(i + 1).padStart(2, '0'), { size: 40, family: 'mono', fill: POLICE_PAL.tech, opacity: 0.92 });
    s += T(M + 96, y, it, { size: 27, fill: '#FFFFFF' });
    s += T(M + 96, y + 30, t.itemNotes[i] || '', { size: 14, fill: '#9FC4E4' });
    s += rule(M, y + 58, PW - M - 80, '#FFFFFF', 1, 0.16);
  });
  s += dataStrip(t, M, 852, PW - M - 80, { color: '#FFFFFF', sub: '#9FC4E4', accent: POLICE_PAL.tech });
  s += T(PW + 64, H - 64, 'PLATE 01 · ' + (t.eyebrow || 'COMMAND CENTER'), { size: 12, family: 'mono', fill: '#CFE3F3', opacity: 0.8, tracking: 3 });
  s += pageIndex(W - M, H - 64, 2, 4, '#FFFFFF', 0.7);
  s += credit(W - M, H - 96, t.credit);
  return s;
}

function aContent(p, t) {
  const BH = H * 0.44;
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#pPaper)"/>';
  s += '<image href="' + p.href + '" x="0" y="0" width="' + W + '" height="' + BH + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="0" y="0" width="' + W + '" height="' + BH + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.62"/>';
  s += '<rect x="0" y="' + (BH - 120) + '" width="' + W + '" height="120" fill="url(#pShadeB)" opacity="0.5"/>';
  s += kicker(M, 118, '02 / 总体架构');
  s += T(M, 214, t.contentTitle, { size: 52, weight: 700, fill: '#FFFFFF' });
  s += rule(M, 246, 84, POLICE_PAL.tech, 3);
  s += T(M, 302, t.contentLead, { size: 17, fill: '#D6E6F3', opacity: 0.92 });
  s += T(M + 640, 302, 'SECTION 02 · ' + (t.eyebrow || ''), { size: 12, family: 'mono', fill: '#CFE3F3', opacity: 0.75, tracking: 3 });
  const cols = 4, cw = (W - M * 2 - 40 * (cols - 1)) / cols;
  t.items.slice(0, 4).forEach((it, i) => {
    const x = M + i * (cw + 40);
    const y = BH + 116;
    s += T(x, y, '0' + (i + 1), { size: 36, family: 'mono', fill: POLICE_PAL.tech });
    s += rule(x, y + 26, cw, POLICE_PAL.line, 1);
    s += T(x, y + 76, it, { size: 25, weight: 600, fill: POLICE_PAL.navy });
    s += T(x, y + 116, t.itemNotes[i] || '', { size: 15, fill: POLICE_PAL.body, lh: 28 });
  });
  s += dataStrip(t, M, BH + 380, W - M * 2, { accent: POLICE_PAL.navy });
  s += rule(M, H - 116, W - M * 2, POLICE_PAL.line, 1);
  s += T(M, H - 78, 'DATA：' + (t.eyebrow || ''), { size: 12, family: 'mono', fill: '#7C93A8', tracking: 2 });
  s += pageIndex(W - M, H - 78, 3, 4, POLICE_PAL.navy, 0.6);
  s += credit(W - M, H - 52, t.credit, POLICE_PAL.navy, 0.45);
  return s;
}

function aClosing(p, t) {
  let s = '<rect width="' + W + '" height="' + H + '" fill="' + POLICE_PAL.navy + '"/>';
  s += '<image href="' + p.href + '" x="0" y="' + (H * 0.46) + '" width="' + W + '" height="' + (H * 0.54) + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="0" y="' + (H * 0.46) + '" width="' + W + '" height="' + (H * 0.54) + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.42"/>';
  s += '<rect x="0" y="' + (H * 0.40) + '" width="' + W + '" height="90" fill="url(#pShadeT)" opacity="0.5"/>';
  s += T(W / 2, 348, '谢谢聆听', { size: 78, weight: 700, fill: '#FFFFFF', anchor: 'middle' });
  s += T(W / 2, 412, t.closingSub || '让数据多跑路，让民警少跑腿', { size: 24, fill: POLICE_PAL.sub, anchor: 'middle', tracking: 1 });
  s += rule(W / 2 - 44, 456, 88, POLICE_PAL.tech, 3);
  s += T(M, H - 84, t.presenter, { size: 16, fill: '#CFE3F3' });
  s += T(W - M, H - 84, t.date, { size: 13, family: 'mono', fill: '#9FC4E4', anchor: 'end', tracking: 3 });
  s += pageIndex(W - M, H - 56, 4, 4, '#FFFFFF', 0.6);
  s += credit(W - M, H - 116, t.credit);
  return s;
}

/* ---------------- B 渐变蒙版 · 城市夜网 ---------------- */
function bCover(p, t) {
  let s = photoFull(p.href, { solid: 0.18, bottom: 0.5 });
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#gLeft)"/>';
  s += kicker(M, 276, 'PERCEPTION · NIGHT GRID');
  s += T(M, 392, t.title, { size: 82, weight: 700, fill: '#FFFFFF' });
  s += T(M, 448, t.subtitle, { size: 28, fill: '#CFE3F3' });
  s += rule(M, 486, 120, POLICE_PAL.orange, 3);
  s += T(M, 546, t.lead, { size: 17, fill: '#B9D2E6', lh: 30 });
  const my = 742;
  t.metrics.forEach((m, i) => {
    const x = M + i * 246;
    s += T(x, my, m.value, { size: 46, family: 'mono', fill: POLICE_PAL.orange, weight: 600 });
    s += T(x, my + 30, m.label, { size: 14, fill: '#CFE3F3' });
    if (i) s += rule(x - 44, my - 40, 1, '#FFFFFF', 56, 0.28);
  });
  s += rule(M, H - 132, W - M * 2, '#FFFFFF', 1, 0.22);
  s += T(M, H - 92, t.presenter, { size: 17, fill: '#DCE8F4' });
  s += T(M, H - 62, t.date, { size: 13, family: 'mono', fill: '#9FC4E4', tracking: 3 });
  s += pageIndex(W - M, H - 92, 1, 4);
  s += credit(W - M, H - 152, t.credit);
  return s;
}

function bSection(p, t) {
  const PW = W * 0.54;
  let s = '<rect width="' + W + '" height="' + H + '" fill="' + POLICE_PAL.paper + '"/>';
  s += '<image href="' + p.href + '" x="0" y="0" width="' + PW + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="0" y="0" width="' + PW + '" height="' + H + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.34"/>';
  s += '<rect x="' + (PW - 300) + '" y="0" width="300" height="' + H + '" fill="url(#gLeftPaper)"/>';
  s += T(PW - 600, H - 64, 'PLATE 02 · ' + (t.eyebrow || ''), { size: 12, family: 'mono', fill: '#FFFFFF', opacity: 0.85, tracking: 3 });
  const X = PW + 96;
  s += kicker(X, 176, 'CONTENTS / 目录');
  s += T(X, 272, t.sectionTitle || '本册目录', { size: 50, weight: 700, fill: POLICE_PAL.navy });
  s += rule(X, 302, 72, POLICE_PAL.orange, 3);
  t.items.forEach((it, i) => {
    const y = 408 + i * 116;
    s += T(X, y, String(i + 1).padStart(2, '0'), { size: 44, family: 'mono', fill: POLICE_PAL.navy, opacity: 0.22 });
    s += T(X + 92, y, it, { size: 26, fill: POLICE_PAL.navy });
    s += T(X + 92, y + 30, t.itemNotes[i] || '', { size: 14, fill: POLICE_PAL.body });
    s += rule(X + 92, y + 58, W - M - (X + 92), POLICE_PAL.line, 1);
  });
  s += dataStrip(t, X, 848, W - M - X, { accent: POLICE_PAL.orange });
  s += pageIndex(W - M, H - 72, 2, 4, POLICE_PAL.navy, 0.55);
  s += credit(W - M, H - 44, t.credit, POLICE_PAL.navy, 0.45);
  return s;
}

function bContent(p, t) {
  const PW = W * 0.36;
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#pPaper)"/>';
  s += '<image href="' + p.href + '" x="0" y="0" width="' + PW + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="0" y="0" width="' + PW + '" height="' + H + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.42"/>';
  s += '<rect x="' + (PW - 220) + '" y="0" width="220" height="' + H + '" fill="url(#gLeftPaper)"/>';
  s += T(M, H - 80, t.contentTitle, { size: 30, fill: '#FFFFFF', weight: 600 });
  s += T(M, H - 48, 'SECTION 03', { size: 12, family: 'mono', fill: '#CFE3F3', tracking: 3 });
  const X = PW + 56;
  s += kicker(X, 154, '03 / 能力拆解');
  const cards = t.items.slice(0, 4);
  const cw = (W - X - M - 32) / 2;
  cards.forEach((it, i) => {
    const cx = X + (i % 2) * (cw + 32);
    const cy = 206 + Math.floor(i / 2) * 292;
    s += '<rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="252" fill="#FFFFFF"/>';
    s += '<rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="4" fill="' + (i % 3 === 0 ? POLICE_PAL.orange : POLICE_PAL.tech) + '"/>';
    s += T(cx + 32, cy + 74, '0' + (i + 1), { size: 30, family: 'mono', fill: POLICE_PAL.navy, opacity: 0.3 });
    s += T(cx + 32, cy + 128, it, { size: 25, weight: 600, fill: POLICE_PAL.navy });
    s += T(cx + 32, cy + 172, t.itemNotes[i] || '', { size: 15, fill: POLICE_PAL.body, lh: 26 });
    s += rule(cx + 32, cy + 214, cw - 64, POLICE_PAL.line, 1);
  });
  s += dataStrip(t, X, 812, W - M - X, { accent: POLICE_PAL.orange });
  s += pageIndex(W - M, H - 64, 3, 4, POLICE_PAL.navy, 0.55);
  s += credit(W - M, H - 36, t.credit, POLICE_PAL.navy, 0.4);
  return s;
}

function bClosing(p, t) {
  let s = photoFull(p.href, { solid: 0.3 });
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#pVig)"/>';
  s += '<rect x="60" y="60" width="' + (W - 120) + '" height="' + (H - 120) + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.32" stroke-width="1"/>';
  s += T(W / 2, 470, '谢谢聆听', { size: 82, weight: 700, fill: '#FFFFFF', anchor: 'middle' });
  s += T(W / 2, 536, t.closingSub || '', { size: 23, fill: '#D6E6F3', anchor: 'middle', tracking: 1 });
  s += rule(W / 2 - 40, 582, 80, POLICE_PAL.orange, 3);
  s += T(W / 2, 660, t.presenter + '  ·  ' + t.date, { size: 15, fill: '#CFE3F3', anchor: 'middle', tracking: 2 });
  s += pageIndex(W - M, H - 96, 4, 4, '#FFFFFF', 0.6);
  s += credit(W - M, H - 64, t.credit);
  return s;
}

/* ---------------- C 撕纸画带 · 机房秩序 ---------------- */
function tornPath(id, x, y, w, h, seed = 3, jag = 12, step = 26) {
  let s = 'M' + x + ' ' + (y + jag);
  let px = x;
  let k = seed;
  const rnd = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
  while (px < x + w) { const nx = Math.min(x + w, px + step); s += ' L' + nf(nx) + ' ' + nf(y + jag - rnd() * jag * 2); px = nx; }
  s += ' L' + (x + w) + ' ' + (y + h) + ' L' + x + ' ' + (y + h) + ' Z';
  return s;
}

function cCover(p, t) {
  const BY = H * 0.52;
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#pPaper)"/>';
  s += '<defs><clipPath id="cTear"><path d="' + tornPath('cTear', 0, 0, W, BY, 7, 26, 22) + '"/></clipPath></defs>';
  s += '<g clip-path="url(#cTear)"><image href="' + p.href + '" x="0" y="0" width="' + W + '" height="' + BY + '" preserveAspectRatio="xMidYMid slice"/>'
    + '<rect x="0" y="0" width="' + W + '" height="' + BY + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.5"/></g>';
  s += kicker(M, 218, 'PLATE 01 · ' + (t.eyebrow || 'DATA HALL'), '#E8F1F9');
  s += T(M, 322, t.title, { size: 80, weight: 700, fill: '#FFFFFF' });
  s += T(M, 372, t.subtitle, { size: 27, fill: '#D6E6F3' });
  s += rule(M, 412, 96, POLICE_PAL.red, 3);
  s += T(M, BY + 84, t.lead, { size: 17, fill: POLICE_PAL.body, lh: 30 });
  t.items.slice(0, 4).forEach((it, i) => {
    const x = M + i * 300;
    s += T(x, BY + 186, '0' + (i + 1), { size: 22, family: 'mono', fill: POLICE_PAL.tech });
    s += T(x, BY + 222, it, { size: 20, weight: 600, fill: POLICE_PAL.navy });
    s += rule(x, BY + 240, 240, POLICE_PAL.line, 1);
    s += T(x, BY + 272, t.itemNotes[i] || '', { size: 13, fill: POLICE_PAL.body, lh: 22 });
  });
  s += seal(W - M - 84, BY + 66, 84, '档');
  s += dataStrip(t, M, BY + 340, 700, { accent: POLICE_PAL.red });
  s += rule(M, H - 110, W - M * 2, POLICE_PAL.line, 1);
  s += T(M, H - 72, t.presenter + '   ·   ' + t.date, { size: 15, fill: POLICE_PAL.body });
  s += pageIndex(W - M, H - 72, 1, 4, POLICE_PAL.navy, 0.55);
  s += credit(W - M, BY + 44, t.credit, '#FFFFFF', 0.8);
  return s;
}

function cSection(p, t) {
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#pPaper)"/>';
  const gx = M, gy = 170, gw = (W - M * 2 - 32) / 2, gh = 380;
  s += '<image href="' + p.href + '" x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.35"/>';
  s += T(gx + 40, gy + 64, 'PLATE 02', { size: 12, family: 'mono', fill: '#FFFFFF', opacity: 0.9, tracking: 3 });
  s += T(gx + 40, gy + gh - 44, t.sectionTitle || '本册目录', { size: 34, fill: '#FFFFFF', weight: 600 });
  s += '<rect x="' + (gx + gw + 32) + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" fill="' + POLICE_PAL.navy + '"/>';
  s += T(gx + gw + 32 + 40, gy + 74, 'CONTENTS', { size: 13, family: 'mono', fill: POLICE_PAL.tech, tracking: 4 });
  t.items.slice(0, 4).forEach((it, i) => {
    const y = gy + 132 + i * 56;
    s += T(gx + gw + 32 + 40, y, String(i + 1).padStart(2, '0'), { size: 15, family: 'mono', fill: '#7FD3FF' });
    s += T(gx + gw + 32 + 96, y, it, { size: 21, fill: '#FFFFFF' });
    s += rule(gx + gw + 32 + 40, y + 24, gw - 80, '#FFFFFF', 1, 0.14);
  });
  s += T(gx + gw + 32 + 40, gy + gh - 26, 'FOUR CHARTERS / 底座四件事', { size: 11, family: 'mono', fill: '#7FA6C9', tracking: 3 });
  const bl = [
    { photo: false, title: t.metrics[0].value, sub: t.metrics[0].label },
    { photo: false, title: t.metrics[1].value, sub: t.metrics[1].label },
  ];
  bl.forEach((b, i) => {
    const x = M + i * (gw + 32), y = gy + gh + 32;
    const ch2 = 232;
    s += '<rect x="' + x + '" y="' + y + '" width="' + gw + '" height="' + ch2 + '" fill="#FFFFFF"/>';
    s += rule(x, y, gw, i ? POLICE_PAL.red : POLICE_PAL.tech, 4);
    s += T(x + 40, y + 84, b.title, { size: 50, family: 'mono', fill: POLICE_PAL.navy, weight: 600 });
    s += T(x + 40, y + 118, b.sub, { size: 15, fill: POLICE_PAL.body });
    const pct = i ? 0.68 : 0.82;
    s += '<rect x="' + (x + 40) + '" y="' + (y + 152) + '" width="' + (gw - 80) + '" height="6" fill="' + POLICE_PAL.line + '"/>'
      + '<rect x="' + (x + 40) + '" y="' + (y + 152) + '" width="' + ((gw - 80) * pct) + '" height="6" fill="' + (i ? POLICE_PAL.red : POLICE_PAL.tech) + '"/>';
    s += T(x + 40, y + 190, i ? 'REDUNDANCY / 容灾切换演练' : 'CAPACITY / 资源池水位', { size: 12, family: 'mono', fill: '#8AA3B8', tracking: 2 });
    s += T(x + gw - 40, y + 190, Math.round(pct * 100) + '%', { size: 13, family: 'mono', fill: POLICE_PAL.navy, anchor: 'end' });
  });
  const fy = gy + gh + 32 + 232 + 46;
  s += rule(M, fy, W - M * 2, POLICE_PAL.line, 1);
  s += T(M, fy + 44, t.contentLead || '', { size: 21, fill: POLICE_PAL.body, lh: 34 });
  s += T(W - M, fy + 44, 'SECTION 02 · DATA HALL', { size: 11, family: 'mono', fill: '#8AA3B8', tracking: 3, anchor: 'end' });
  s += pageIndex(W - M, H - 48, 2, 4, POLICE_PAL.navy, 0.5);
  s += credit(W - M, H - 24, t.credit, POLICE_PAL.navy, 0.4);
  return s;
}

function cContent(p, t) {
  const PW = W * 0.34;
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#pPaper)"/>';
  s += '<image href="' + p.href + '" x="0" y="0" width="' + PW + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="0" y="0" width="' + PW + '" height="' + H + '" fill="' + POLICE_PAL.navy + '" fill-opacity="0.46"/>';
  s += T(M, 168, 'PLATE 03', { size: 12, family: 'mono', fill: '#FFFFFF', opacity: 0.85, tracking: 3 });
  s += '<rect x="' + M + '" y="' + (H - 118) + '" width="300" height="1" fill="#FFFFFF" fill-opacity="0.5"/>';
  s += T(M, H - 88, 'PLATE 03 · 机柜细节', { size: 13, family: 'mono', fill: '#FFFFFF', opacity: 0.82, tracking: 3 });
  s += T(M, H - 60, 'U 位、指示灯的亮灭，就是这套系统的脉搏', { size: 13, fill: '#CFE3F3', opacity: 0.9 });
  const X = PW + 84;
  s += T(X, 210, '秩序先于功能', { size: 44, weight: 700, fill: POLICE_PAL.navy });
  s += rule(X, 240, 76, POLICE_PAL.red, 3);
  t.items.slice(0, 4).forEach((it, i) => {
    const y = 330 + i * 144;
    s += T(X, y, '0' + (i + 1), { size: 16, family: 'mono', fill: POLICE_PAL.tech });
    s += T(X + 64, y, it, { size: 25, weight: 600, fill: POLICE_PAL.navy });
    s += T(X + 64, y + 34, t.itemNotes[i] || '', { size: 15, fill: POLICE_PAL.body, lh: 24 });
    s += rule(X, y + 78, W - M - X, POLICE_PAL.line, 1);
  });
  s += rule(X, 846, W - M - X, POLICE_PAL.line, 1);
  s += T(X, 884, '结论：' + (t.conclusion || '底座先整齐，应用才敢上量。'), { size: 15, fill: POLICE_PAL.body });
  s += dataStrip(t, X, 916, W - M - X, { accent: POLICE_PAL.tech });
  s += pageIndex(W - M, H - 24, 3, 4, POLICE_PAL.navy, 0.5);
  s += credit(W - M - 96, H - 24, t.credit, POLICE_PAL.navy, 0.4);
  return s;
}

function cClosing(p, t) {
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#pPaper)"/>';
  s += T(W / 2, 430, '谢谢聆听', { size: 76, weight: 700, fill: POLICE_PAL.navy, anchor: 'middle' });
  s += T(W / 2, 492, t.closingSub || '', { size: 22, fill: POLICE_PAL.body, anchor: 'middle' });
  s += rule(W / 2 - 42, 536, 84, POLICE_PAL.red, 3);
  s += T(W / 2, 596, t.presenter + '  ·  ' + t.date, { size: 15, fill: '#6D8498', anchor: 'middle', tracking: 2 });
  s += '<image href="' + p.href + '" x="0" y="' + (H - 250) + '" width="' + W + '" height="250" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="0" y="' + (H - 250) + '" width="' + W + '" height="250" fill="' + POLICE_PAL.navy + '" fill-opacity="0.34"/>';
  s += pageIndex(W - M, H - 56, 4, 4, '#FFFFFF', 0.65);
  s += credit(W - M, H - 32, t.credit);
  return s;
}

/* ---------------- D 动效叠图 · 光流入城 ---------------- */
/** D 套专用动效层：小颗粒、只铺右侧与下缘，避开标题安全区 */
function dMotion(href, archetype = 'cover') {
  if (!href) return '';
  const zones = archetype === 'cover'
    ? { x: W * 0.52, y: H * 0.10, w: W * 0.44, h: H * 0.62 }
    : archetype === 'section'
      ? { x: W * 0.30, y: H * 0.06, w: W * 0.66, h: H * 0.88 }
      : { x: W * 0.04, y: H * 0.08, w: W * 0.92, h: H * 0.84 };
  let k = 7 + archetype.length * 13;
  const rnd = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
  let tiles = '';
  const n = archetype === 'content' ? 16 : 12;
  for (let i = 0; i < n; i++) {
    const size = 40 + Math.round(rnd() * 42);
    const cx = zones.x + zones.w * rnd();
    const cy = zones.y + zones.h * rnd();
    tiles += '<image href="' + href + '" x="' + nf(cx - size / 2) + '" y="' + nf(cy - size / 2) + '" width="' + size + '" height="' + size + '"'
      + ' preserveAspectRatio="xMidYMid slice" opacity="' + nf((0.06 + rnd() * 0.10).toFixed(3)) + '"/>';
  }
  return '<g style="mix-blend-mode:screen">' + tiles + '</g>';
}

function dFrame() {
  return '<rect x="56" y="56" width="' + (W - 112) + '" height="' + (H - 112) + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="1"/>'
    + '<rect x="56" y="56" width="44" height="2" fill="' + POLICE_PAL.tech + '"/><rect x="56" y="56" width="2" height="44" fill="' + POLICE_PAL.tech + '"/>'
    + '<rect x="' + (W - 100) + '" y="' + (H - 58) + '" width="44" height="2" fill="' + POLICE_PAL.tech + '"/><rect x="' + (W - 58) + '" y="' + (H - 100) + '" width="2" height="44" fill="' + POLICE_PAL.tech + '"/>';
}

function dCover(p, t, motion) {
  let s = photoFull(p.href, { solid: 0.52, navy: POLICE_PAL.ink, bottom: 0.55 });
  if (motion) s += motion;
  s += dFrame();
  s += T(M + 20, 268, 'LIVE · ' + (t.eyebrow || 'POLICE ONLINE'), { size: 14, family: 'mono', fill: POLICE_PAL.tech, tracking: 5 });
  s += T(M + 20, 380, t.title, { size: 88, weight: 700, fill: '#FFFFFF' });
  s += T(M + 20, 436, t.subtitle, { size: 28, fill: '#CFE3F3' });
  s += rule(M + 20, 478, 110, '#FFFFFF', 2, 0.85);
  s += T(M + 20, 540, t.lead, { size: 17, fill: '#B9D2E6', lh: 30 });
  s += T(M + 20, H - 150, t.presenter, { size: 16, fill: '#DCE8F4' });
  s += T(M + 20, H - 120, t.date, { size: 13, family: 'mono', fill: '#9FC4E4', tracking: 3 });
  s += pageIndex(W - M - 20, H - 120, 1, 4);
  s += credit(W - M - 20, H - 150, t.credit);
  return s;
}

function dSection(p, t, motion) {
  let s = photoFull(p.href, { solid: 0.72, navy: POLICE_PAL.ink });
  if (motion) s += motion;
  s += dFrame();
  s += '<image href="' + p.href + '" x="' + M + '" y="260" width="480" height="480" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="' + M + '" y="260" width="480" height="480" fill="' + POLICE_PAL.ink + '" fill-opacity="0.28"/>';
  s += '<rect x="' + M + '" y="260" width="480" height="480" fill="none" stroke="#FFFFFF" stroke-opacity="0.4"/>';
  const X = M + 560;
  s += T(X, 300, 'CONTENTS / 目录', { size: 13, family: 'mono', fill: POLICE_PAL.tech, tracking: 5 });
  s += T(X, 372, t.sectionTitle || '本册目录', { size: 50, weight: 700, fill: '#FFFFFF' });
  t.items.forEach((it, i) => {
    const y = 456 + i * 100;
    s += T(X, y, String(i + 1).padStart(2, '0'), { size: 34, family: 'mono', fill: POLICE_PAL.tech, opacity: 0.9 });
    s += T(X + 84, y, it, { size: 26, fill: '#FFFFFF' });
    s += T(X + 84, y + 28, t.itemNotes[i] || '', { size: 14, fill: '#9FC4E4' });
    s += rule(X, y + 50, W - M - X, '#FFFFFF', 1, 0.16);
  });
  const foot = (t.metrics || []).map((m) => m.label + ' ' + m.value).join('   ·   ');
  s += T(X, 940, foot, { size: 15, family: 'mono', fill: '#9FC4E4', tracking: 1, opacity: 0.85 });
  s += pageIndex(W - M, H - 96, 2, 4);
  s += credit(W - M, H - 66, t.credit);
  return s;
}

function dContent(p, t, motion) {
  let s = photoFull(p.href, { solid: 0.62, navy: POLICE_PAL.ink });
  if (motion) s += motion;
  const cx = M, cy = 96, cw = W - M * 2, ch = H - 192;
  s += '<rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="' + ch + '" fill="#F7FAFD" fill-opacity="0.96"/>';
  s += rule(cx, cy, cw, POLICE_PAL.tech, 4);
  s += T(cx + 64, cy + 84, '03 / 运行机制', { size: 13, family: 'mono', fill: '#6E8AA3', tracking: 4 });
  s += T(cx + 64, cy + 164, t.contentTitle, { size: 50, weight: 700, fill: POLICE_PAL.navy });
  s += rule(cx + 64, cy + 196, 84, POLICE_PAL.tech, 3);
  s += T(cx + 64, cy + 244, t.contentLead, { size: 17, fill: POLICE_PAL.body });
  const cols = 2, gapX = 64, gapY = 44;
  const cellW = (cw - 64 * 2 - gapX) / cols;
  t.items.slice(0, 4).forEach((it, i) => {
    const x = cx + 64 + (i % cols) * (cellW + gapX);
    const y = cy + 316 + Math.floor(i / cols) * 210;
    s += T(x, y, '0' + (i + 1), { size: 26, family: 'mono', fill: POLICE_PAL.tech });
    s += T(x + 52, y, it, { size: 23, weight: 600, fill: POLICE_PAL.navy });
    s += T(x + 52, y + 40, t.itemNotes[i] || '', { size: 15, fill: POLICE_PAL.body, lh: 26 });
    s += rule(x, y + 112, cellW, POLICE_PAL.line, 1);
  });
  s += rule(cx + 64, cy + 756, cw - 128, POLICE_PAL.line, 1);
  s += dataStrip(t, cx + 64, cy + 780, cw - 128, { accent: POLICE_PAL.tech });
  s += pageIndex(W - M - 24, cy + ch - 24, 3, 4, POLICE_PAL.navy, 0.55);
  s += credit(W - M - 120, cy + ch - 24, t.credit, POLICE_PAL.navy, 0.4);
  return s;
}

function dClosing(p, t, motion) {
  let s = photoFull(p.href, { solid: 0.6, navy: POLICE_PAL.ink });
  if (motion) s += motion;
  s += dFrame();
  s += T(W / 2, 470, '谢谢聆听', { size: 80, weight: 700, fill: '#FFFFFF', anchor: 'middle' });
  s += T(W / 2, 534, t.closingSub || '', { size: 22, fill: '#CFE3F3', anchor: 'middle' });
  s += rule(W / 2 - 40, 578, 80, POLICE_PAL.tech, 3);
  s += T(W / 2, 660, t.presenter + '  ·  ' + t.date, { size: 14, fill: '#9FC4E4', anchor: 'middle', tracking: 2 });
  s += pageIndex(W - M - 20, H - 96, 4, 4);
  s += credit(W - M - 20, H - 66, t.credit);
  return s;
}

export const POLICE_SETS = [
  { id: 'A', name: '纯色蒙版 · 指挥中枢', mask: 'solid', tone: '最稳，适合领导汇报' },
  { id: 'B', name: '渐变蒙版 · 城市夜网', mask: 'gradient', tone: '有纵深，适合方案/评审' },
  { id: 'C', name: '撕纸画带 · 机房秩序', mask: 'tear', tone: '最整齐，适合画册式材料' },
  { id: 'D', name: '动效叠图 · 光流入城', mask: 'motion', tone: '最活，适合展厅/发布' },
];

export const POLICE_DEMO = {
  A: {
    eyebrow: 'COMMAND CENTER',
    title: '指挥中枢 · 一体化作战',
    subtitle: '一屏观全警，一网调全域',
    lead: '把警情、视频、卡口、指令收进同一张图：\n谁在看、看什么、下一步派谁去。',
    presenter: '汇报人：指挥中心 · 技术架构组',
    date: '2026.11',
    sectionTitle: '本册讲四件事',
    sectionSub: '从"看得见"到"调得动"',
    items: ['警情汇聚', '研判分析', '指令下达', '处置反馈'],
    itemNotes: ['多源警情在一张图上合并成一条时间线', '把历史同类案件摆到同一屏做对照', '指令直达最小作战单元，不再层层转述', '处置结果回流，形成下一次研判的依据'],
    contentTitle: '五横两纵，一层压一层',
    contentLead: '横向是能力层，纵向是约束：任何一层缺了，上面那层都跑不起来。',
    closingSub: '一屏观全警，一网调全域',
    metrics: [{ value: '1.76×', label: '研判效率提升' }, { value: '92%', label: '指令一次到达率' }, { value: '24h', label: '警情闭环时长' }],
  },
  B: {
    eyebrow: 'NIGHT GRID',
    title: '城市夜网 · 全域感知',
    subtitle: '把每一条街巷接进同一张网',
    lead: '视频专网、卡口、物联感知不是三套系统，\n是同一双眼睛的三个焦距。',
    presenter: '汇报人：视频专网 · 感知组',
    date: '2026.11',
    sectionTitle: '四步看清一座城',
    sectionSub: '从像素到线索',
    items: ['视频专网', '卡口感知', '图像解析', '线索串并'],
    itemNotes: ['专网独立承载，不与办公网争带宽', '卡口只做一件事：把过车变成结构化数据', '解析把画面变成可检索的字段', '串并让零散线索连成一条轨迹'],
    contentTitle: '一张网的四个焦距',
    contentLead: '清晰度不是目的，可检索才是。',
    closingSub: '把每一条街巷接进同一张网',
    metrics: [{ value: '4.2 万', label: '在网路视频点位' }, { value: '86%', label: '结构化覆盖率' }, { value: '≤3s', label: '以图搜图响应' }],
  },
  C: {
    eyebrow: 'DATA HALL',
    title: '数据机房 · 底座秩序',
    subtitle: '先把底座摆正，再谈上层应用',
    lead: '机房不是一间屋子，是一套秩序：\n电、网、算力、容灾，谁先谁后有讲究。',
    presenter: '汇报人：数据中心 · 基础设施组',
    date: '2026.11',
    sectionTitle: '底座四件事',
    sectionSub: '看不见的地方最花钱',
    items: ['机房整合', '云资源池', '数据治理', '容灾备份'],
    itemNotes: ['把散在各处的机房并成两处核心节点', '算力池化，按需分配而不是按部门分配', '一数一源，先定标准再谈共享', '同城双活，异地备份，演练比方案更重要'],
    contentTitle: '秩序先于功能',
    contentLead: '电、网、算力、容灾四件事排好序，上层应用才站得住。',
    closingSub: '先把底座摆正，再谈上层应用',
    metrics: [{ value: '2 处', label: '核心机房节点' }, { value: '68%', label: '算力利用率' }, { value: '15 分钟', label: '容灾切换目标' }],
  },
  D: {
    eyebrow: 'POLICE ONLINE',
    title: '光流入城 · 警务在线',
    subtitle: '数据多跑路，民警少跑腿',
    lead: '每一次查询、每一次比对、每一次派单，\n都该在几秒内回到民警手上。',
    presenter: '汇报人：科信处 · 应用组',
    date: '2026.11',
    sectionTitle: '在线警务四件事',
    sectionSub: '把系统做成工具',
    items: ['移动警务', '一网通办', '智能预警', '协同处置'],
    itemNotes: ['执法记录、查询、审批装进一个终端', '群众端只填一次，后台自己流转', '预警要比人先到，而不是事后统计', '跨警种协同靠任务单，不靠打电话'],
    contentTitle: '一条指令的全程在线',
    contentLead: '从发起到闭环，每一步都留痕、都可回看。',
    closingSub: '数据多跑路，民警少跑腿',
    metrics: [{ value: '3.6 万', label: '日活终端' }, { value: '12s', label: '平均查询响应' }, { value: '94%', label: '任务闭环率' }],
  },
};

/** 组装一页。p = {href, credit}，motion 为已生成的动效层 SVG 片段 */
export function composePolice({ setId, archetype, photo, text = {}, motion = '' }) {
  const t = { ...(POLICE_DEMO[setId] || POLICE_DEMO.A), ...(text || {}) };
  const p = photo || { href: '', credit: '' };
  let body = '';
  if (setId === 'A') body = archetype === 'section' ? aSection(p, t) : archetype === 'content' ? aContent(p, t) : archetype === 'closing' ? aClosing(p, t) : aCover(p, t);
  else if (setId === 'B') body = archetype === 'section' ? bSection(p, t) : archetype === 'content' ? bContent(p, t) : archetype === 'closing' ? bClosing(p, t) : bCover(p, t);
  else if (setId === 'C') body = archetype === 'section' ? cSection(p, t) : archetype === 'content' ? cContent(p, t) : archetype === 'closing' ? cClosing(p, t) : cCover(p, t);
  else {
    // D 套的 motion 传的是 GIF 的 href，由本模块的小颗粒层消化；不再走 v3motion 的大槽位
    const mo = motion ? dMotion(motion, archetype) : '';
    body = archetype === 'section' ? dSection(p, t, mo) : archetype === 'content' ? dContent(p, t, mo) : archetype === 'closing' ? dClosing(p, t, mo) : dCover(p, t, mo);
  }
  return wrapSvg('<rect width="' + W + '" height="' + H + '" fill="' + (setId === 'C' ? POLICE_PAL.paper : POLICE_PAL.navy) + '"/>' + body);
}
