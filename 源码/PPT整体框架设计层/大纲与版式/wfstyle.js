
/**
 * 设计工作流 · 大纲 → 四套方案 → 可编辑 pptx
 *
 * 为什么单独一层：用户要的是「先对大纲，再选方案，最后出稿」，
 * 而不是一句话直接吐一叠页面。这里把三段做成可断点续跑的状态：
 *   plans/<slug>.json   —— 大纲（唯一事实源，用户改完还能再喂回来）
 *   latest.json         —— 四套方案预览（面板读它，所以必须生成即出现）
 *   decks/<slug>/       —— 选定方案后的整册产物
 *
 * 设计纪律（这套「沉静思辨 · 深墨绿 + 细金线」）：
 * 1. 满版深底 + 四边内缩 3.5% 的 1px 金线，全篇不变；
 * 2. 插画只占右半，左半永远是文字安全区，留白 ≥35%；
 * 3. 一页一结论：标题是句子，不是名词；
 * 4. 装饰 ≤6 个：金框、插画、竖排小字、页码、细分割线、印章位。
 */

export const SPEC = {
  id: 'shensi-jin',
  name: '沉静思辨 · 深墨绿细金线',
  bg: '#1B2A41',
  deep: '#101B2C',
  paper: '#F0F4F8',
  sub: '#A7BCD0',
  body: '#C9D8E6',
  acc: '#00A8CC',
  gold: '#C9A96A',
  ink: '#1A2634',
  serif: "'Source Han Serif SC','Noto Serif SC','Songti SC',SimSun,serif",
  sans: "'Source Han Sans SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif",
  mono: "'JetBrains Mono',Consolas,monospace",
};

const W = 1920, H = 1080, M = 120;

/** 四套方案 = 同一套语言下的四种"呼吸"，不是四套模板：只调留白、框线、暗角与数字权重 */
const V = { cur: 'A' };
export function setVariant(v) { V.cur = v || 'A'; }

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function T(x, y, text, o = {}) {
  const { size = 20, fill = SPEC.paper, family = SPEC.sans, weight = 400, anchor = 'start', tracking = 0, opacity = 1, lh = 1.5, italic = false } = o;
  const lines = Array.isArray(text) ? text : String(text).split('\n');
  return lines.map((ln, i) => '<text x="' + x + '" y="' + (y + i * size * lh) + '" font-family="' + family + '" font-size="' + size
    + '" font-weight="' + weight + '" fill="' + fill + '" fill-opacity="' + opacity + '" text-anchor="' + anchor
    + '" letter-spacing="' + tracking + '"' + (italic ? ' font-style="italic"' : '') + '>' + esc(ln) + '</text>').join('');
}

/** 竖排小字：writing-mode 在 resvg/浏览器都稳，别用逐字堆 */
const vtext = (x, y, s, o = {}) => '<text x="' + x + '" y="' + y + '" writing-mode="tb" glyph-orientation-vertical="0" font-family="' + (o.family || SPEC.serif)
  + '" font-size="' + (o.size || 18) + '" fill="' + (o.fill || SPEC.sub) + '" letter-spacing="' + (o.tracking ?? 6) + '" fill-opacity="' + (o.opacity ?? 1) + '">' + esc(s) + '</text>';

/** 细金线框：3.5% 内缩，全篇同一位置——它是这本册子的"装订线" */
function frame(accent = SPEC.gold) {
  const i = Math.round(W * 0.035), j = Math.round(H * 0.035);
  let s = '<rect x="' + i + '" y="' + j + '" width="' + (W - i * 2) + '" height="' + (H - j * 2) + '" fill="none" stroke="' + accent
    + '" stroke-opacity="' + (V.cur === 'C' ? '0.8' : '0.55') + '" stroke-width="' + (V.cur === 'C' ? '1.8' : '1.2') + '"/>'
    + '<rect x="' + (i + 10) + '" y="' + (j + 10) + '" width="' + (W - i * 2 - 20) + '" height="' + (H - j * 2 - 20) + '" fill="none" stroke="' + accent + '" stroke-opacity="' + (V.cur === 'C' ? '0.3' : '0.14') + '" stroke-width="0.8"/>';
  // C 套：四角角标，验收会要的那点仪式感
  if (V.cur === 'C') {
    const k = 46, pad = i - 14;
    [[pad, pad, 1, 1], [W - pad, pad, -1, 1], [pad, H - pad, 1, -1], [W - pad, H - pad, -1, -1]].forEach(([x, y, sx, sy]) => {
      s += '<path d="M ' + x + ' ' + (y + sy * k) + ' V ' + y + ' H ' + (x + sx * k) + '" fill="none" stroke="' + accent + '" stroke-opacity="0.85" stroke-width="2"/>';
    });
  }
  return s;
}

/** 山峦插画：三层轮廓 + 金脊线 + 淡雾，右侧 50% */
function mountainsOld(x, y, w, h, seed = 1, o = {}) {
  let s = '';
  const rnd = mulberry(seed);
  for (let l = 0; l < 3; l++) {
    const base = y + h * (0.70 + l * 0.10);
    const amp = h * (0.34 - l * 0.05);
    const pts = [];
    const n = 5 + l;
    for (let i = 0; i <= n; i++) {
      const px = x + (w * i) / n;
      const py = base - amp * (0.35 + rnd() * 0.65) * (i === 0 || i === n ? 0.45 : 1);
      pts.push([px, py]);
    }
    let d = 'M ' + x + ' ' + (y + h) + ' L ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i];
      const [qx, qy] = pts[i - 1];
      const cx = (qx + px) / 2;
      d += ' C ' + cx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + py.toFixed(1) + ' ' + px.toFixed(1) + ' ' + py.toFixed(1);
    }
    d += ' L ' + (x + w) + ' ' + (y + h) + ' Z';
    const fill = o.fill || '#2C4A63';
    s += '<path d="' + d + '" fill="' + fill + '" fill-opacity="' + (0.30 + l * 0.22) + '"/>';
    s += '<path d="' + d + '" fill="none" stroke="' + SPEC.gold + '" stroke-opacity="' + (0.55 - l * 0.10) + '" stroke-width="1.3"/>';
  }
  // 雾线：三层极淡横线，插画才有空气
  for (let m = 0; m < 3; m++) {
    const my = y + h * (0.48 + m * 0.12);
    s += '<path d="M ' + (x + 20) + ' ' + my.toFixed(0) + ' H ' + (x + w - 10) + '" stroke="' + SPEC.paper + '" stroke-opacity="' + (0.05 - m * 0.012) + '" stroke-width="' + (26 + m * 10) + '"/>';
  }
  // 金脊：每层取几个折点画短线，模拟"描金"
  for (let k = 0; k < 7; k++) {
    const px = x + w * (0.12 + rnd() * 0.78), py = y + h * (0.42 + rnd() * 0.34);
    s += '<path d="M ' + px.toFixed(0) + ' ' + py.toFixed(0) + ' l ' + (26 + rnd() * 40).toFixed(0) + ' ' + (-6 - rnd() * 10).toFixed(0) + '" stroke="' + SPEC.gold + '" stroke-opacity="0.28" stroke-width="0.9"/>';
  }
  return s;
}

/** 花枝：细金茎 + 五瓣小花，贴边生长（不压字） */
function sprig(x, y, len, angle, seed = 1, o = {}) {
  const rnd = mulberry(seed);
  const rad = (angle * Math.PI) / 180;
  const ex = x + Math.cos(rad) * len, ey = y + Math.sin(rad) * len;
  let s = '<path d="M ' + x + ' ' + y + ' Q ' + (x + (ex - x) * 0.35 - 40) + ' ' + (y + (ey - y) * 0.6) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1)
    + '" fill="none" stroke="' + (o.stem || SPEC.gold) + '" stroke-opacity="' + (o.opacity ?? 0.5) + '" stroke-width="1.3"/>';
  for (let i = 1; i <= 3; i++) {
    const t = i / 3.4;
    const px = x + (ex - x) * t, py = y + (ey - y) * t;
    const r = 5 + rnd() * 3;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + rnd() * 0.4;
      s += '<ellipse cx="' + (px + Math.cos(a) * r * 0.9).toFixed(1) + '" cy="' + (py + Math.sin(a) * r * 0.9).toFixed(1) + '" rx="' + (r * 0.85).toFixed(1)
        + '" ry="' + (r * 0.5).toFixed(1) + '" transform="rotate(' + ((a * 180) / Math.PI).toFixed(0) + ' ' + (px + Math.cos(a) * r * 0.9).toFixed(1) + ' ' + (py + Math.sin(a) * r * 0.9).toFixed(1)
        + ')" fill="' + (o.petal || SPEC.gold) + '" fill-opacity="' + (0.18 + rnd() * 0.12) + '"/>';
    }
    s += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="1.6" fill="' + SPEC.acc + '" fill-opacity="0.7"/>';
  }
  return s;
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const kicker = (x, y, text, o = {}) => {
  const c = o.color || SPEC.gold;
  return '<path d="M ' + x + ' ' + (y - 5) + ' h 34" stroke="' + c + '" stroke-width="2" stroke-opacity="0.85"/>'
    + T(x + 48, y, text, { size: 13, fill: c, tracking: 5, family: SPEC.mono, opacity: 0.85 });
};

function pageno(no) {
  return T(W - 96, H - 46, String(no).padStart(2, '0') + ' / 18', { size: 11, fill: SPEC.gold, family: SPEC.mono, tracking: 3, anchor: 'end', opacity: 0.6 });
}

/** 结论条：一页一结论，永远在左下同一基线 */
function verdict(text, y = H - 132) {
  return '<path d="M ' + M + ' ' + y + ' h 3 v 34 h -3" fill="' + SPEC.acc + '"/>'
    + T(M + 20, y + 24, text, { size: 21, fill: SPEC.paper, opacity: 0.9 });
}

function bg() {
  let s = '<rect width="' + W + '" height="' + H + '" fill="' + SPEC.bg + '"/>'
    + '<rect width="' + W + '" height="' + H + '" fill="url(#vig)"/>';
  // B：底部一抹暖金雾，把留白"托"起来
  if (V.cur === 'B') s += '<ellipse cx="' + W * 0.30 + '" cy="' + H * 1.02 + '" rx="' + W * 0.52 + '" ry="' + H * 0.30 + '" fill="' + SPEC.gold + '" fill-opacity="0.055"/>';
  // D：再压一层暗角，让数字跳出来
  if (V.cur === 'D') s += '<rect width="' + W + '" height="' + H + '" fill="#0B1420" opacity="0.30"/>';
  return s;
}

function defs() {
  return '<defs>'
    + '<radialGradient id="vig" cx="0.62" cy="0.42" r="0.85"><stop offset="0" stop-color="#25405F" stop-opacity="0.55"/><stop offset="0.6" stop-color="' + SPEC.bg + '" stop-opacity="0"/><stop offset="1" stop-color="' + SPEC.deep + '" stop-opacity="0.85"/></radialGradient>'
    + '<linearGradient id="fadeR" x1="0" x2="1"><stop offset="0" stop-color="' + SPEC.bg + '"/><stop offset="0.35" stop-color="' + SPEC.bg + '" stop-opacity="0.2"/><stop offset="1" stop-color="' + SPEC.bg + '" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="fadeL" x1="0" x2="1"><stop offset="0" stop-color="' + SPEC.bg + '"/><stop offset="1" stop-color="' + SPEC.bg + '" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="mg0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#41648A" stop-opacity="0.62"/><stop offset="0.52" stop-color="#2B4763" stop-opacity="0.42"/><stop offset="1" stop-color="' + SPEC.bg + '" stop-opacity="0.06"/></linearGradient>'
    + '<linearGradient id="mg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#31506D" stop-opacity="0.72"/><stop offset="0.55" stop-color="#233B52" stop-opacity="0.48"/><stop offset="1" stop-color="' + SPEC.bg + '" stop-opacity="0.08"/></linearGradient>'
    + '<linearGradient id="mg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22394E" stop-opacity="0.82"/><stop offset="0.6" stop-color="#182A3C" stop-opacity="0.55"/><stop offset="1" stop-color="' + SPEC.bg + '" stop-opacity="0.1"/></linearGradient>'
    + '<linearGradient id="mistG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD3E4" stop-opacity="0"/><stop offset="0.5" stop-color="#BFD3E4" stop-opacity="0.10"/><stop offset="1" stop-color="#BFD3E4" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="phScr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08101C" stop-opacity="0"/><stop offset="1" stop-color="#08101C" stop-opacity="0.88"/></linearGradient>'
    + '<linearGradient id="phLeft" x1="0" x2="1"><stop offset="0" stop-color="#0B1420" stop-opacity="0.92"/><stop offset="0.55" stop-color="#0B1420" stop-opacity="0.6"/><stop offset="1" stop-color="#0B1420" stop-opacity="0.18"/></linearGradient>'
    + '<filter id="soft30" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>'
    + '</defs>';
}

/* ---------------- 页型 ---------------- */


/** 照片画面：cover 裁切 + 底部压暗 + 细金边 + 图注 + 署名。
 *  纪律：照片只做"论据"，一律带 caption（说明它证明什么）与 credit（许可要求）。 */
function photoFrame(href, x, y, w, h, o = {}) {
  const cap = o.cap || '';
  const credit = o.credit || '';
  let s = '<g>';
  s += '<image href="' + href + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice"/>';
  s += '<rect x="' + x + '" y="' + (y + h - 84) + '" width="' + w + '" height="84" fill="url(#phScr)"/>';
  s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + SPEC.gold + '" stroke-opacity="0.45" stroke-width="1"/>';
  if (cap) s += T(x + 18, y + h - 34, cap, { size: 15, fill: SPEC.paper, opacity: 0.94 });
  if (credit) s += T(x + w - 12, y + h - 14, credit, { size: 9.5, family: SPEC.mono, fill: SPEC.paper, opacity: 0.52, anchor: 'end' });
  return s + '</g>';
}

function cover(p, no) {
  const v = V.cur;
  const ph = p.photoHref;

  /* 有实拍时：四种"照片用法"，不是四种滤镜 */
  if (ph) {
    let s = '';
    const credit = p.photoCredit || '';
    if (v === 'A') {
      // 满版影调：图占全页，压深后只留标题 —— 最像画册封面
      s += '<image href="' + ph + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
      s += '<rect width="' + W + '" height="' + H + '" fill="#0B1420" opacity="0.42"/>';
      s += '<rect width="' + W + '" height="' + H + '" fill="url(#phScr)" opacity="0.85"/>';
      s += kicker(M, 690, p.kicker || 'SECURITY POSTURE · 2026');
      s += T(M, 838, p.title, { size: 88, family: SPEC.serif, weight: 700, tracking: 3 });
      s += T(M, 900, p.lead || '', { size: 28, fill: SPEC.body, opacity: 0.86, family: SPEC.serif });
      s += '<path d="M ' + M + ' 940 h 210" stroke="' + SPEC.gold + '" stroke-width="2"/>';
      s += T(M, 992, (p.meta || []).join('   ·   '), { size: 16, fill: SPEC.sub, tracking: 2 });
      s += T(W - M - 6, H - 34, credit, { size: 10, family: SPEC.mono, fill: SPEC.paper, opacity: 0.5, anchor: 'end' });
    } else if (v === 'B') {
      // 左文右图：文字与证据各占一半，最稳的汇报结构
      s += '<rect width="' + W + '" height="' + H + '" fill="' + SPEC.bg + '"/>';
      s += '<image href="' + ph + '" x="' + (W * 0.52) + '" y="0" width="' + (W * 0.48) + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>';
      s += '<rect x="' + (W * 0.52) + '" y="0" width="' + (W * 0.48) + '" height="' + H + '" fill="#0B1420" opacity="0.28"/>';
      s += '<path d="M ' + (W * 0.52) + ' 0 V ' + H + '" stroke="' + SPEC.gold + '" stroke-opacity="0.5"/>';
      s += kicker(M, 360, p.kicker || 'SECURITY POSTURE · 2026');
      s += T(M, 500, p.title, { size: 86, family: SPEC.serif, weight: 700, tracking: 3 });
      s += T(M, 566, p.lead || '', { size: 28, fill: SPEC.body, opacity: 0.84, family: SPEC.serif });
      s += '<path d="M ' + M + ' 612 h 220" stroke="' + SPEC.gold + '" stroke-width="2"/>';
      s += T(M, 680, (p.meta || []).join('   ·   '), { size: 16, fill: SPEC.sub, tracking: 2 });
      s += vtext(W * 0.52 - 42, 150, p.vertical || '网安态势 · 结题验收', { size: 18, fill: SPEC.gold, opacity: 0.8 });
      s += T(W - M, H - 34, credit, { size: 10, family: SPEC.mono, fill: SPEC.paper, opacity: 0.5, anchor: 'end' });
    } else if (v === 'C') {
      // 画框证据：图嵌双金框，标题压左 —— 验收会最"像材料"
      s += '<rect width="' + W + '" height="' + H + '" fill="' + SPEC.bg + '"/>';
      const ix = W * 0.505, iy = 150, iw = W * 0.435, ih = H - 300;
      s += photoFrame(ph, ix, iy, iw, ih, { cap: p.photoCap, credit });
      s += '<rect x="' + (ix - 16) + '" y="' + (iy - 16) + '" width="' + (iw + 32) + '" height="' + (ih + 32) + '" fill="none" stroke="' + SPEC.gold + '" stroke-opacity="0.65" stroke-width="1.5"/>';
      s += '<rect x="' + (ix - 26) + '" y="' + (iy - 26) + '" width="' + (iw + 52) + '" height="' + (ih + 52) + '" fill="none" stroke="' + SPEC.gold + '" stroke-opacity="0.24"/>';
      s += kicker(M, 372, p.kicker || 'SECURITY POSTURE · 2026');
      s += T(M, 516, p.title, { size: 82, family: SPEC.serif, weight: 700, tracking: 3 });
      s += T(M, 582, p.lead || '', { size: 27, fill: SPEC.body, opacity: 0.84, family: SPEC.serif });
      s += '<path d="M ' + M + ' 628 h 200" stroke="' + SPEC.gold + '" stroke-width="2"/>';
      s += T(M, 696, (p.meta || []).join('   ·   '), { size: 16, fill: SPEC.sub, tracking: 2 });
      s += vtext(W - M - 4, 120, p.vertical || '网安态势', { size: 18, fill: SPEC.gold, opacity: 0.8 });
    } else {
      // 图带压暗：上半图、下半字，最像"报告封面"
      s += '<rect width="' + W + '" height="' + H + '" fill="' + SPEC.bg + '"/>';
      const bh = H * 0.56;
      s += '<image href="' + ph + '" x="0" y="0" width="' + W + '" height="' + bh + '" preserveAspectRatio="xMidYMid slice"/>';
      s += '<rect x="0" y="0" width="' + W + '" height="' + bh + '" fill="#0B1420" opacity="0.34"/>';
      s += '<rect x="0" y="' + (bh - 120) + '" width="' + W + '" height="120" fill="url(#phScr)"/>';
      s += '<path d="M 0 ' + bh + ' H ' + W + '" stroke="' + SPEC.gold + '" stroke-opacity="0.55"/>';
      s += kicker(M, bh + 110, p.kicker || 'SECURITY POSTURE · 2026');
      s += T(M, bh + 240, p.title, { size: 90, family: SPEC.serif, weight: 700, tracking: 3 });
      s += T(M, bh + 300, p.lead || '', { size: 28, fill: SPEC.body, opacity: 0.84, family: SPEC.serif });
      s += '<path d="M ' + M + ' ' + (bh + 342) + ' h 220" stroke="' + SPEC.acc + '" stroke-width="3"/>';
      s += T(M, bh + 404, (p.meta || []).join('   ·   '), { size: 16, fill: SPEC.sub, tracking: 2 });
      s += T(W - M, bh - 22, credit, { size: 10, family: SPEC.mono, fill: SPEC.paper, opacity: 0.55, anchor: 'end' });
    }
    s += frame();
    return s;
  }

  // 没有实拍时退回矢量山峦：同一套语言，不临时换风格
  let s = bg();
  s += '<circle cx="' + W * 0.775 + '" cy="' + H * 0.235 + '" r="96" fill="none" stroke="' + SPEC.gold + '" stroke-opacity="0.30"/>';
  s += mountains(W * 0.42, H * 0.10, W * 0.62, H * 0.94, 11, { fill: '#31506B', fold: v === 'A' });
  s += kicker(M, 300, p.kicker || 'SECURITY POSTURE · 2026');
  s += T(M, 446, p.title, { size: 88, family: SPEC.serif, weight: 700, tracking: 3 });
  s += T(M, 512, p.lead || '', { size: 30, fill: SPEC.paper, opacity: 0.72, family: SPEC.serif });
  s += '<path d="M ' + M + ' 566 h 210" stroke="' + SPEC.gold + '" stroke-width="2" stroke-opacity="0.9"/>';
  s += T(M, 640, (p.meta || []).join('   ·   '), { size: 17, fill: SPEC.sub, tracking: 2 });
  s += vtext(W - M - 6, 128, p.vertical || '网安态势 · 结题验收', { size: 21, fill: SPEC.gold, opacity: 0.85 });
  s += frame();
  return s;
}

function toc(p, no) {
  let s = bg();
  s += mountains(W * 0.58, H * 0.30, W * 0.5, H * 0.8, 21, { fill: '#203A52' });
  s += kicker(M, 190, 'CONTENTS · 目录');
  s += T(M, 278, p.title || '本册讲四件事', { size: 52, family: SPEC.serif, weight: 700 });
  (p.items || []).forEach((it, i) => {
    const y = 400 + i * 118;
    s += T(M, y, String(i + 1).padStart(2, '0'), { size: 34, family: SPEC.mono, fill: SPEC.gold, opacity: 0.8 });
    s += T(M + 90, y, it.t, { size: 32, family: SPEC.serif });
    s += T(M + 90, y + 34, it.d || '', { size: 16, fill: SPEC.sub });
    s += '<path d="M ' + M + ' ' + (y + 62) + ' h 760" stroke="' + SPEC.gold + '" stroke-opacity="0.18"/>';
  });
  s += frame();
  return s;
}

function section(p, no) {
  let s = bg();
  s += mountains(W * 0.46, H * 0.16, W * 0.60, H * 0.94, 31, { fill: '#2A4A66', fold: true });
  s += T(W - M - 300, 470, String(p.no || no).padStart(2, '0'), { size: 200, family: SPEC.serif, fill: SPEC.gold, opacity: 0.13 });
  s += kicker(M, 300, p.kicker || 'SECTION');
  s += T(M, 400, p.title, { size: 66, family: SPEC.serif, weight: 700 });
  s += T(M, 456, p.lead || '', { size: 21, fill: SPEC.sub });
  s += vtext(W - 150, 210, p.vertical || '结题验收', { size: 18 });
  s += frame();
  return s;
}

function content(p, no) {
  let s = bg();
  s += '<g opacity="0.34">' + mountains(W * 0.66, H * 0.52, W * 0.42, H * 0.6, 41, { fill: '#1E3A54' }) + '</g>';
  s += kicker(M, 160, p.kicker || 'FINDINGS');
  s += T(M, 252, p.title, { size: 50, family: SPEC.serif, weight: 700 });
  if (p.lead) s += T(M, 302, p.lead, { size: 21, fill: SPEC.body, opacity: 0.8 });
  s += '<path d="M ' + M + ' 330 h 120" stroke="' + SPEC.gold + '" stroke-width="2" stroke-opacity="0.75"/>';
  (p.bullets || []).forEach((b, i) => {
    const y = 420 + i * 128;
    s += T(M, y, String(i + 1).padStart(2, '0'), { size: 15, family: SPEC.mono, fill: SPEC.gold, opacity: 0.8 });
    s += T(M + 56, y, b.t, { size: 27, family: SPEC.serif, weight: 600 });
    if (b.d) s += T(M + 56, y + 34, b.d, { size: 17, fill: SPEC.body, opacity: 0.86, lh: 1.6 });
    s += '<path d="M ' + M + ' ' + (y + 72) + ' h 860" stroke="' + SPEC.gold + '" stroke-opacity="0.16"/>';
  });
  // 实拍论据：右侧一张，图注写"它证明什么"，不留裸图
  if (p.photoHref) s += photoFrame(p.photoHref, W - M - 720, 348, 720, 500, { cap: p.photoCap, credit: p.photoCredit });
  if (p.verdict) s += verdict(p.verdict);
  s += frame();
  return s;
}

function compare(p, no) {
  let s = bg();
  s += '<g opacity="0.3">' + mountains(W * 0.72, H * 0.58, W * 0.34, H * 0.5, 51, { fill: '#1E3A54' }) + '</g>';
  s += kicker(M, 160, p.kicker || 'COMPARE');
  s += T(M, 252, p.title, { size: 48, family: SPEC.serif, weight: 700 });
  const cw = (W - M * 2 - 80) / 2;
  (p.cols || []).forEach((c, i) => {
    const x = M + i * (cw + 80);
    s += '<rect x="' + x + '" y="340" width="' + cw + '" height="460" fill="#FFFFFF" fill-opacity="0.035" stroke="' + SPEC.gold + '" stroke-opacity="0.28"/>';
    s += T(x + 40, 404, c.t, { size: 26, family: SPEC.serif, weight: 600 });
    (c.items || []).forEach((it, j) => {
      s += T(x + 40, 470 + j * 62, '· ' + it, { size: 18, fill: SPEC.body, opacity: 0.88 });
    });
  });
  if (p.verdict) s += verdict(p.verdict);
  s += frame();
  return s;
}

function timeline(p, no) {
  let s = bg();
  s += kicker(M, 160, p.kicker || 'TIMELINE');
  s += T(M, 252, p.title, { size: 48, family: SPEC.serif, weight: 700 });
  const y = 560, x0 = M + 60, x1 = W - M - 60;
  s += '<path d="M ' + x0 + ' ' + y + ' H ' + x1 + '" stroke="' + SPEC.gold + '" stroke-opacity="0.5"/>';
  const n = (p.steps || []).length || 1;
  (p.steps || []).forEach((st, i) => {
    const x = x0 + ((x1 - x0) * i) / Math.max(1, n - 1);
    s += '<circle cx="' + x + '" cy="' + y + '" r="9" fill="' + SPEC.bg + '" stroke="' + SPEC.gold + '" stroke-width="1.6"/>';
    s += '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="' + SPEC.acc + '"/>';
    s += T(x, y - 42, st.t, { size: 20, family: SPEC.serif, anchor: 'middle', weight: 600 });
    s += T(x, y + 54, st.d || '', { size: 16, fill: SPEC.body, opacity: 0.85, anchor: 'middle', lh: 1.6 });
  });
  if (p.verdict) s += verdict(p.verdict);
  s += frame();
  return s;
}

function data(p, no) {
  let s = bg();
  s += kicker(M, 160, p.kicker || 'DATA');
  s += T(M, 252, p.title, { size: 48, family: SPEC.serif, weight: 700 });
  const stats = p.stats || [];
  const numSize = V.cur === 'D' ? 132 : V.cur === 'B' ? 82 : 100;
  const statX = V.cur === 'B' ? 300 : M;
  const statGap = V.cur === 'B' ? 460 : 520;
  stats.forEach((st, i) => {
    const x = statX + i * statGap;
    s += T(x, 470, st.v, { size: numSize, family: SPEC.serif, weight: 700, fill: i === 0 ? SPEC.acc : SPEC.paper });
    s += T(x, 566, st.l, { size: 15, fill: SPEC.sub, tracking: 1 });
    if (i) s += '<path d="M ' + (x - 60) + ' 386 v 122" stroke="' + SPEC.gold + '" stroke-opacity="0.22"/>';
  });
  // C 套：把图表框起来，和数据"签一份合约"
  if (V.cur === 'C') s += '<rect x="' + (M - 30) + '" y="600" width="' + (W - M * 2 + 60) + '" height="360" fill="none" stroke="' + SPEC.gold + '" stroke-opacity="0.22"/>';
  // 7 根柱
  const bx = V.cur === 'B' ? 300 : M, bw = V.cur === 'D' ? 46 : 62, gap = V.cur === 'D' ? 96 : 78, by = 902, maxH = V.cur === 'B' ? 200 : 250;
  (p.bars || []).forEach((b, i) => {
    const h = maxH * (b.v / Math.max(...(p.bars || [{ v: 1 }]).map((z) => z.v)));
    s += '<rect x="' + (bx + i * (bw + gap)) + '" y="' + (by - h) + '" width="' + bw + '" height="' + h + '" fill="' + (V.cur === 'D' ? SPEC.acc : SPEC.sub) + '" fill-opacity="' + (V.cur === 'D' ? '0.35' : '0.5') + '"/>';
    s += '<rect x="' + (bx + i * (bw + gap)) + '" y="' + (by - h) + '" width="' + bw + '" height="3" fill="' + SPEC.acc + '"/>';
    s += T(bx + i * (bw + gap) + bw / 2, by + 24, String(b.v), { size: 12, family: SPEC.mono, fill: SPEC.sub, anchor: 'middle' });
    s += '<path d="M ' + (bx + i * (bw + gap)) + ' ' + by + ' h ' + bw + '" stroke="' + SPEC.gold + '" stroke-opacity="0.3"/>';
  });
  if (p.verdict) s += verdict(p.verdict);
  s += frame();
  return s;
}

function closing(p, no) {
  let s = bg();
  s += mountains(W * 0.52, H * 0.30, W * 0.48, H * 0.75, 61, { fill: '#223E58' });
  s += '<g opacity="0.5">' + sprig(W * 0.62, H * 0.92, 300, -78, 9) + '</g>';
  s += T(W * 0.4, 470, p.title || '谢谢聆听', { size: 66, family: SPEC.serif, weight: 700, anchor: 'middle' });
  s += T(W * 0.4, 530, p.lead || '', { size: 20, fill: SPEC.sub, anchor: 'middle' });
  s += '<path d="M ' + (W * 0.4 - 60) + ' 570 h 120" stroke="' + SPEC.gold + '" stroke-width="2" stroke-opacity="0.8"/>';
  s += T(W * 0.4, 640, p.meta || '', { size: 15, fill: SPEC.sub, anchor: 'middle', tracking: 2 });
  s += frame();
  return s;
}

const PAGE = { cover, toc, section, content, compare, timeline, data, closing };

export function renderPage(p, scheme = 'A') {
  setVariant(scheme);
  const body = (PAGE[p.type] || content)(p, p.no);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">'
    + defs() + '<g data-scheme="' + scheme + '">' + body + '</g>'
    + pageno(p.no) + '</svg>';
}


/** 山峦：宽缓山影（C 曲线）+ 渐变体 + 模糊洇 + 金脊断笔 + 层间雾
 *  为什么不用折线峰：等边三角是"几何图形"，不是山。山的特征是宽底、偏峰、峰后还有峰。 */
function mountains(x, y, w, h, seed = 1, o = {}) {
  const rnd = mulberry(seed);
  let s = '';
  for (let l = 0; l < 3; l += 1) {
    const base = y + h * (0.62 + l * 0.095);
    const amp = h * (0.38 - l * 0.06);
    let d = 'M ' + x + ' ' + (y + h) + ' L ' + x + ' ' + base.toFixed(1);
    let ridge = 'M ' + x + ' ' + base.toFixed(1);
    let cx0 = x;
    while (cx0 < x + w - 1) {
      const seg = 200 + rnd() * 300;
      const nx = Math.min(x + w, cx0 + seg);
      const peak = base - amp * (0.40 + rnd() * 0.60);
      const c1 = ' C ' + (cx0 + seg * 0.24).toFixed(1) + ' ' + base.toFixed(1) + ' ' + (cx0 + seg * 0.56).toFixed(1) + ' ' + peak.toFixed(1) + ' ' + nx.toFixed(1) + ' ' + (peak + amp * 0.16).toFixed(1);
      d += c1; ridge += c1;
      cx0 = nx;
    }
    d += ' L ' + (x + w) + ' ' + (y + h) + ' Z';
    // 洇：模糊底，山从纸里长出来
    s += '<path d="' + d + '" fill="#2B4763" opacity="' + (0.30 - l * 0.05) + '" filter="url(#soft30)"/>';
    s += '<path d="' + d + '" fill="url(#mg' + l + ')"/>';
    // 受光边：山脊下 3px 再描一道极淡的高光，山才有"向光面"
    s += '<path d="' + ridge + '" fill="none" stroke="' + SPEC.paper + '" stroke-opacity="0.10" stroke-width="6" transform="translate(0,5)"/>';
    // 金脊：断笔，只在峰顶受光处停留
    s += '<path d="' + ridge + '" fill="none" stroke="' + SPEC.gold + '" stroke-opacity="' + (0.60 - l * 0.13) + '" stroke-width="1.3" stroke-dasharray="46 10 18 8 74 14" stroke-linecap="round"/>';
    // 层间雾：把前后层拉开，不然三座山糊成一块
    s += '<rect x="' + x + '" y="' + (base - amp * 0.34).toFixed(1) + '" width="' + w + '" height="' + (amp * 1.15).toFixed(1) + '" fill="url(#mistG)"/>';
  }
  // 山脚压暗，让插画沉下去
  s += '<rect x="' + x + '" y="' + (y + h * 0.80).toFixed(1) + '" width="' + w + '" height="' + (h * 0.24).toFixed(1) + '" fill="' + SPEC.bg + '" opacity="0.5"/>';
  // 折口金线只给封面/章节页：内页插画本来就压在暗处，再加一条竖线会切断版面
  if (o.fold) s += '<path d="M ' + x + ' ' + Math.round(H * 0.10) + ' V ' + Math.round(H * 0.90) + '" stroke="' + SPEC.gold + '" stroke-opacity="0.30" stroke-width="1"/>';
  return s;
}