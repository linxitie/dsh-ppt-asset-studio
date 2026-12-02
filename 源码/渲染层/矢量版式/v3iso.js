/**
 * 2.5D 等距插画引擎（iso）：为"讲清一个复杂系统怎么转"的评审/布道场景做的成稿套件。
 *
 * 为什么单独开一套而不是复用 v3-flow：flow 是"淡蓝纸 + 细线 + 一个玻璃台"，
 * 讲的是"我们有数据"；评审要讲的是"数据从哪来、在哪汇、往哪去、坏了怎么回滚"。
 * 所以这套的版面骨架是**一张可读的等距拓扑图**：底座分层、节点有标签、管道有方向、
 * 反馈回路用逆向虚线，节点接收时用脉冲环。文字一律横排（等距面贴字会斜，评审现场读不动），
 * 标签靠引线挂到节点旁边——这也是真实架构图的画法。
 *
 * 配色是甲方给定的一套（警务蓝/藏蓝/科技蓝/浅白/中国红），任何一处不按这套走都会破坏"公安底色"。
 * 所有 <text> 都是裸 text，pptx.js 的 extractText 能抽成真文本框。
 */
import { W, H, esc, nf, mix, mulberry32 } from '../基础绘图/atelier.js';
import { F } from '../基础绘图/atelier.js';
import { motionLayer } from './v3motion.js';

export const IM = 120;

/* 甲方指定配色：不要改数值，改了整个册子就不是"公安底色"了 */
export const ISO_PAL = {
  police: '#002B5B', // 警务蓝 主色：大标题、主背景块
  navy: '#1A2B4C',   // 藏蓝   辅助：正文、深层背景
  tech: '#00A8FF',   // 科技蓝 强调：连接线、高亮数据
  paper: '#F5F7FA',  // 浅白   背景：页面底色
  red: '#D32F2F',    // 中国红 点缀：核心关键词、印章
  orange: '#FF8A3D', // 橙色点缀（提示词要求）
};

const T = (x, y, str, o = {}) => {
  const { size = 24, fill = '#000', family = 'sans', weight = 400, tracking = 0, anchor = 'start', opacity = 1, italic = false, stroke, strokeW = 0 } = o;
  let s = '<text x="' + nf(x) + '" y="' + nf(y) + '" font-family="' + F[family] + '" font-size="' + nf(size) + '" font-weight="' + weight + '" fill="' + fill + '"';
  if (tracking) s += ' letter-spacing="' + nf(tracking) + '"';
  if (anchor !== 'start') s += ' text-anchor="' + anchor + '"';
  if (opacity !== 1) s += ' opacity="' + nf(opacity) + '"';
  if (italic) s += ' font-style="italic"';
  if (stroke && strokeW) s += ' stroke="' + stroke + '" stroke-width="' + nf(strokeW) + '" paint-order="stroke" stroke-linejoin="round"';
  s += '>' + esc(str) + '</text>';
  return s;
};

/* ───────────────── 等距基元 ───────────────── */
const K = 0.866; // cos30
const J = 0.5;   // sin30

/** 等距网格：两条 30° 方向的极细线，只在深色页用，给空间感不抢内容 */
function isoGrid(color, opacity = 0.12, step = 92) {
  let s = '<g opacity="' + opacity + '">';
  for (let i = -H; i < W + H; i += step) {
    s += '<line x1="' + i + '" y1="0" x2="' + (i + H * K) + '" y2="' + H + '" stroke="' + color + '" stroke-width="1"/>';
    s += '<line x1="' + i + '" y1="0" x2="' + (i - H * K) + '" y2="' + H + '" stroke="' + color + '" stroke-width="1"/>';
  }
  return s + '</g>';
}

const rhombus = (cx, cy, a) => {
  const b = a * J;
  return 'M' + nf(cx - a) + ' ' + nf(cy) + ' L' + nf(cx) + ' ' + nf(cy - b) + ' L' + nf(cx + a) + ' ' + nf(cy) + ' L' + nf(cx) + ' ' + nf(cy + b) + ' Z';
};

/**
 * 平板（底座的一层）：菱形面 + 侧厚，边缘一条科技蓝高光。
 * 三层叠起来就是"一体化数字底座"——评审最爱看的那张图。
 */
function slab(cx, cy, a, th, o = {}) {
  const { top = '#123A61', side = '#0A2138', edge = ISO_PAL.tech, edgeOp = 0.5, op = 1 } = o;
  const b = a * J;
  let s = '<g opacity="' + op + '">';
  // 侧面：左侧 + 右侧两块
  s += '<path d="M' + nf(cx - a) + ' ' + nf(cy) + ' L' + nf(cx) + ' ' + nf(cy + b) + ' L' + nf(cx) + ' ' + nf(cy + b + th) + ' L' + nf(cx - a) + ' ' + nf(cy + th) + ' Z" fill="' + mix(side, '#000000', 0.25) + '"/>';
  s += '<path d="M' + nf(cx + a) + ' ' + nf(cy) + ' L' + nf(cx) + ' ' + nf(cy + b) + ' L' + nf(cx) + ' ' + nf(cy + b + th) + ' L' + nf(cx + a) + ' ' + nf(cy + th) + ' Z" fill="' + side + '"/>';
  // 顶面
  s += '<path d="' + rhombus(cx, cy, a) + '" fill="' + top + '"/>';
  s += '<path d="' + rhombus(cx, cy, a) + '" fill="none" stroke="' + edge + '" stroke-width="1.4" stroke-opacity="' + edgeOp + '"/>';
  // 顶面内一道更小的菱形，做出"玻璃台"的厚度感
  s += '<path d="' + rhombus(cx, cy, a * 0.86) + '" fill="none" stroke="' + mix(edge, '#FFFFFF', 0.3) + '" stroke-width="0.9" stroke-opacity="' + edgeOp * 0.5 + '"/>';
  return s + '</g>';
}

/** 等距方块（用户/服务器/数据库/应用都长这样，靠顶面图标与标签区分） */
function ibox(cx, cy, a, hpx, o = {}) {
  const { top = '#1A4E80', left = '#0C2B49', right = '#061A2C', edge = ISO_PAL.tech, edgeOp = 0.55, glow = 0 } = o;
  const b = a * J;
  const ty = cy - hpx;
  let s = '';
  if (glow > 0) {
    s += '<ellipse cx="' + nf(cx) + '" cy="' + nf(cy + 4) + '" rx="' + nf(a * 1.25) + '" ry="' + nf(b * 1.1) + '" fill="' + ISO_PAL.tech + '" opacity="' + nf(glow) + '" filter="url(#isoBlur)"/>';
  }
  // 左侧面 / 右侧面
  s += '<path d="M' + nf(cx - a) + ' ' + nf(ty) + ' L' + nf(cx) + ' ' + nf(ty + b) + ' L' + nf(cx) + ' ' + nf(cy + b) + ' L' + nf(cx - a) + ' ' + nf(cy) + ' Z" fill="' + left + '"/>';
  s += '<path d="M' + nf(cx + a) + ' ' + nf(ty) + ' L' + nf(cx) + ' ' + nf(ty + b) + ' L' + nf(cx) + ' ' + nf(cy + b) + ' L' + nf(cx + a) + ' ' + nf(cy) + ' Z" fill="' + right + '"/>';
  // 顶面
  s += '<path d="M' + nf(cx - a) + ' ' + nf(ty) + ' L' + nf(cx) + ' ' + nf(ty - b) + ' L' + nf(cx + a) + ' ' + nf(ty) + ' L' + nf(cx) + ' ' + nf(ty + b) + ' Z" fill="' + top + '"/>';
  // 棱线：等距图的"可信度"全在这几条 1px 亮边上
  s += '<path d="M' + nf(cx - a) + ' ' + nf(ty) + ' L' + nf(cx) + ' ' + nf(ty - b) + ' L' + nf(cx + a) + ' ' + nf(ty) + ' L' + nf(cx) + ' ' + nf(ty + b) + ' Z" fill="none" stroke="' + edge + '" stroke-width="1.3" stroke-opacity="' + edgeOp + '"/>';
  s += '<path d="M' + nf(cx - a) + ' ' + nf(ty) + ' L' + nf(cx - a) + ' ' + nf(cy) + ' M' + nf(cx + a) + ' ' + nf(ty) + ' L' + nf(cx + a) + ' ' + nf(cy) + ' M' + nf(cx) + ' ' + nf(ty + b) + ' L' + nf(cx) + ' ' + nf(cy + b) + '" stroke="' + edge + '" stroke-width="1.1" stroke-opacity="' + edgeOp * 0.8 + '"/>';
  return s;
}

/** 顶面小图标（普适几何 glyph，不依赖 iconfont） */
function glyph(kind, cx, cy, s = 1, color = '#EAF6FF', op = 0.95) {
  const g = '<g transform="translate(' + nf(cx) + ',' + nf(cy) + ') scale(' + nf(s) + ')" stroke="' + color + '" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="' + op + '">';
  switch (kind) {
    case 'cloud': return g + '<path d="M-16 6 a8 8 0 0 1 2-15 a11 11 0 0 1 21 3 a7 7 0 0 1 -1 12 Z"/></g>';
    case 'db': return g + '<ellipse cx="0" cy="-10" rx="14" ry="5"/><path d="M-14 -10 v18 a14 5 0 0 0 28 0 v-18"/><path d="M-14 0 a14 5 0 0 0 28 0"/></g>';
    case 'shield': return g + '<path d="M0 -16 L14 -9 V2 C14 11 7 15 0 18 C-7 15 -14 11 -14 2 V-9 Z"/><path d="M-5 1 L-1 6 L6 -4"/></g>';
    case 'screen': return g + '<rect x="-15" y="-12" width="30" height="20" rx="2"/><path d="M-6 8 v5 h12 v-5"/><path d="M-9 5 h18"/></g>';
    case 'server': return g + '<rect x="-13" y="-14" width="26" height="9" rx="1.5"/><rect x="-13" y="-2" width="26" height="9" rx="1.5"/><path d="M-8 -9.5 h3 M-8 2.5 h3"/></g>';
    case 'user': return g + '<circle cx="0" cy="-7" r="6"/><path d="M-11 12 a11 9 0 0 1 22 0"/></g>';
    case 'video': return g + '<rect x="-14" y="-8" width="19" height="16" rx="2"/><path d="M5 -3 l8 -5 v16 l-8 -5 Z"/></g>';
    case 'flow': return g + '<path d="M-14 4 C-6 -12 6 14 14 -4"/><circle cx="-14" cy="4" r="2.4" fill="' + color + '"/><circle cx="14" cy="-4" r="2.4" fill="' + color + '"/></g>';
    default: return g + '</g>';
  }
}

/** 管道：外侧柔光 + 双线管壁 + 内芯，光点沿它单向前进 */
function pipe(pts, o = {}) {
  const { color = ISO_PAL.tech, width = 1.6, dots = 4, op = 0.9, reverse = false, seed = 1, dash = false } = o;
  const d = 'M' + pts.map(([x, y]) => nf(x) + ' ' + nf(y)).join(' L ');
  let s = '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + nf(width + 6) + '" stroke-opacity="0.10" stroke-linecap="round" stroke-linejoin="round"/>';
  s += '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + nf(width) + '" stroke-opacity="' + op + '" stroke-linecap="round" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="9 11"' : '') + '/>';
  if (dots) s += flowDots(pts, { color, n: dots, reverse, seed });
  return s;
}

/** 光点：主点 + 两节拖尾，读起来就是"往一个方向流" */
function flowDots(pts, o = {}) {
  const { color = ISO_PAL.tech, n = 4, reverse = false, seed = 1, r = 3.4 } = o;
  const rnd = mulberry32(seed * 97 + 5);
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dy = pts[i][1] - pts[i - 1][1];
    const L = Math.hypot(dx, dy);
    segs.push({ i, L, acc: total, dx, dy });
    total += L;
  }
  const at = (t) => {
    const d = Math.max(0, Math.min(1, t)) * total;
    for (const sg of segs) {
      if (d <= sg.acc + sg.L || sg === segs[segs.length - 1]) {
        const k = (d - sg.acc) / sg.L;
        return [pts[sg.i - 1][0] + sg.dx * k, pts[sg.i - 1][1] + sg.dy * k];
      }
    }
    return pts[0];
  };
  let s = '';
  for (let i = 0; i < n; i++) {
    let t = (i + 0.6) / n + (rnd() - 0.5) * 0.04;
    if (reverse) t = 1 - t;
    const [x, y] = at(t);
    const dir = reverse ? -1 : 1;
    const [px2, py2] = at(t - 0.018 * dir);
    const [px3, py3] = at(t - 0.036 * dir);
    s += '<circle cx="' + nf(px3) + '" cy="' + nf(py3) + '" r="' + nf(r * 0.5) + '" fill="' + color + '" opacity="0.22"/>';
    s += '<circle cx="' + nf(px2) + '" cy="' + nf(py2) + '" r="' + nf(r * 0.72) + '" fill="' + color + '" opacity="0.4"/>';
    s += '<circle cx="' + nf(x) + '" cy="' + nf(y) + '" r="' + nf(r) + '" fill="' + mix(color, '#FFFFFF', 0.55) + '" opacity="0.95"/>';
    s += '<circle cx="' + nf(x) + '" cy="' + nf(y) + '" r="' + nf(r * 2.6) + '" fill="' + color + '" opacity="0.10"/>';
  }
  return s;
}

/** 脉冲环：节点"收到数据"的瞬间，三层同心环向外扩，最内层是实心光核 */
function pulse(cx, cy, r, color = ISO_PAL.tech, op = 1) {
  let s = '<g opacity="' + nf(op) + '">';
  s += '<circle cx="' + nf(cx) + '" cy="' + nf(cy) + '" r="' + nf(r * 0.55) + '" fill="' + color + '" opacity="0.10"/>';
  s += '<circle cx="' + nf(cx) + '" cy="' + nf(cy) + '" r="' + nf(r) + '" fill="none" stroke="' + color + '" stroke-width="1.2" stroke-opacity="0.55"/>';
  s += '<circle cx="' + nf(cx) + '" cy="' + nf(cy) + '" r="' + nf(r * 1.7) + '" fill="none" stroke="' + color + '" stroke-width="1" stroke-opacity="0.26"/>';
  s += '<circle cx="' + nf(cx) + '" cy="' + nf(cy) + '" r="' + nf(r * 2.5) + '" fill="none" stroke="' + color + '" stroke-width="0.9" stroke-opacity="0.12"/>';
  return s + '</g>';
}

/** 节点标签：横排中文 + 等宽英文，引线连到节点，画成"架构图注"而不是图注字体 */
function nodeLabel(x, y, cn, en, o = {}) {
  const { color = '#DCEBFB', dim = '#7FA3C8', size = 21, anchor = 'middle', lead = 0, leadDir = 1, accent } = o;
  let s = '';
  if (lead) s += '<line x1="' + nf(x) + '" y1="' + nf(y - 8) + '" x2="' + nf(x) + '" y2="' + nf(y - 8 - lead * leadDir) + '" stroke="' + (accent || color) + '" stroke-width="1" stroke-opacity="0.5"/>';
  s += T(x, y, cn, { size, fill: color, weight: 600, anchor, tracking: 1 });
  if (en) s += T(x, y + 17, en, { size: 10.5, fill: dim, family: 'mono', anchor, tracking: 2 });
  return s;
}

/** 深色页底：警务蓝 + 顶部冷光 + 边角括线，做出"作战室大屏"的压暗感 */
function deepPage(seed = 1) {
  let s = '<rect width="' + W + '" height="' + H + '" fill="' + ISO_PAL.police + '"/>';
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#isoVig)"/>';
  s += isoGrid('#7FB6E8', 0.09, 104);
  s += '<circle cx="' + nf(W * 0.72) + '" cy="' + nf(H * 0.34) + '" r="' + nf(W * 0.42) + '" fill="url(#isoGlow)"/>';
  // 顶边一道极细的科技蓝光带
  s += '<rect x="0" y="0" width="' + W + '" height="2" fill="url(#isoTopLine)" opacity="0.85"/>';
  return s;
}

function paperPageBg() {
  let s = '<rect width="' + W + '" height="' + H + '" fill="' + ISO_PAL.paper + '"/>';
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#isoPaperGra)"/>';
  // 浅底页的网格改灰蓝，压在 6% 以下，只当"制图纸"
  s += isoGrid('#8FA9C4', 0.07, 96);
  return s;
}

function defs() {
  return '<defs>'
    + '<radialGradient id="isoGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#00A8FF" stop-opacity="0.22"/><stop offset="55%" stop-color="#00A8FF" stop-opacity="0.06"/><stop offset="100%" stop-color="#00A8FF" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="isoVig" cx="50%" cy="46%" r="72%"><stop offset="0%" stop-color="#002B5B" stop-opacity="0"/><stop offset="72%" stop-color="#001B3C" stop-opacity="0.35"/><stop offset="100%" stop-color="#00122A" stop-opacity="0.85"/></radialGradient>'
    + '<linearGradient id="isoTopLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#00A8FF" stop-opacity="0"/><stop offset="35%" stop-color="#00A8FF" stop-opacity="0.8"/><stop offset="65%" stop-color="#00A8FF" stop-opacity="0.8"/><stop offset="100%" stop-color="#00A8FF" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="isoPaperGra" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="100%" stop-color="#E7EEF7" stop-opacity="0.9"/></linearGradient>'
    + '<linearGradient id="isoRule" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#00A8FF" stop-opacity="0"/><stop offset="50%" stop-color="#00A8FF" stop-opacity="0.55"/><stop offset="100%" stop-color="#00A8FF" stop-opacity="0"/></linearGradient>'
    + '<filter id="isoBlur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>'
    + '<filter id="isoSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>'
    + '</defs>';
}

/* ───────────────── 版式 ───────────────── */

const DEMO = {
  eyebrow: 'TOP-LEVEL DESIGN · 顶层设计',
  title: '公安信息化顶层设计',
  subtitle: '五横两纵 · 一体化数字底座',
  lead: '先谋全局，再动一砖一瓦：把"数据怎么流、系统怎么转"讲成一张图。',
  presenter: '汇报人：指挥中心 · 技术架构评审',
  date: '2026.11',
  section: '总体架构与数据流转',
  sectionNo: '01',
  sectionSub: 'SECURITY INFORMATION ARCHITECTURE',
  items: ['规划总览', '总体架构', '数据流转', '实施路径'],
  itemNotes: ['为什么现在做、边界在哪', '五横两纵怎么落成一层层', '一条数据从感知到实战', '分几期、先动哪一砖'],
  closing: '谢谢聆听',
  closingSub: '让数据多跑路，让民警少跑腿',
  metrics: [
    { k: '1.76×', v: '跨警种数据调用效率' },
    { k: '92%', v: '实战应用在线率' },
    { k: '24h', v: '数据从产生到可用' },
  ],
  conclusion: '结论：先通底座、再上应用——数据中台不做完，上面每加一个系统就多一条断头路。',
  flow: ['感知前端', '接入网关', '数据中台', '实战应用'],
  flowNotes: ['视频 · 物联 · 卡口', '协议适配 · 单向摆渡', '治理 · 建模 · 服务', '指挥 · 研判 · 服务'],
};

function txt(t, k, d) {
  return t && t[k] != null ? t[k] : d;
}

/* 封面：左侧读文字的"评审发言稿"，右侧一张能指认的底座图 */
function cover(pal, t, seed, mo = '') {
  let s = deepPage(seed) + mo;
  const tx = IM;
  const diag = { cx: W * 0.752, cy: H * 0.585 };

  s += '<ellipse cx="' + nf(diag.cx) + '" cy="' + nf(diag.cy + 90) + '" rx="430" ry="150" fill="url(#isoGlow)" opacity="0.9"/>';
  s += slab(diag.cx, diag.cy + 72, 352, 20, { top: '#0D3252', side: '#061C31', edgeOp: 0.42 });
  s += slab(diag.cx, diag.cy + 52, 292, 16, { top: '#11405F', side: '#082440', edgeOp: 0.55 });

  s += ibox(diag.cx - 138, diag.cy - 18, 50, 86, { top: '#2A6EA8', left: '#0B2B48', right: '#06182B', glow: 0.12 });
  s += glyph('db', diag.cx - 138, diag.cy - 18 - 86 - 2, 0.84);
  s += ibox(diag.cx, diag.cy - 56, 70, 120, { top: '#3B8ACB', left: '#10395C', right: '#071E33', glow: 0.2 });
  s += glyph('server', diag.cx, diag.cy - 56 - 120 - 2, 0.98);
  s += pulse(diag.cx, diag.cy - 56 - 120 - 2, 78, ISO_PAL.tech, 0.95);
  s += ibox(diag.cx + 142, diag.cy - 12, 50, 80, { top: '#2A6EA8', left: '#0B2B48', right: '#06182B', glow: 0.12 });
  s += glyph('screen', diag.cx + 142, diag.cy - 12 - 80 - 2, 0.84);

  const sat = [
    { x: diag.cx - 330, y: diag.cy - 262, cn: '感知前端', en: 'SENSING EDGE', g: 'video', lx: -74, ly: 54 },
    { x: diag.cx + 292, y: diag.cy - 296, cn: '视频专网', en: 'VIDEO NETWORK', g: 'cloud', lx: 12, ly: 72 },
    { x: diag.cx + 348, y: diag.cy + 96, cn: '安全防护', en: 'SECURITY', g: 'shield', lx: 4, ly: 68 },
    { x: diag.cx - 352, y: diag.cy + 152, cn: '标准规范', en: 'STANDARD', g: 'flow', lx: 6, ly: 78 },
  ];
  s += pipe([[sat[0].x + 28, sat[0].y + 16], [diag.cx - 262, diag.cy - 150], [diag.cx - 172, diag.cy - 96]], { dots: 3, seed: seed + 1 });
  s += pipe([[sat[1].x - 30, sat[1].y + 14], [diag.cx + 200, diag.cy - 170], [diag.cx + 50, diag.cy - 150]], { dots: 3, seed: seed + 2 });
  s += pipe([[diag.cx + 176, diag.cy + 4], [diag.cx + 278, diag.cy + 62], [sat[2].x - 30, sat[2].y - 12]], { dots: 2, reverse: true, dash: true, op: 0.55, seed: seed + 3 });
  s += pipe([[sat[3].x + 26, sat[3].y - 12], [diag.cx - 300, diag.cy + 62], [diag.cx - 176, diag.cy + 18]], { dots: 3, seed: seed + 4 });

  for (const n of sat) {
    s += ibox(n.x, n.y, 42, 44, { top: '#1E5E93', left: '#0A2742', right: '#05182A', edgeOp: 0.72 });
    s += glyph(n.g, n.x, n.y - 46, 0.72);
  }
  for (const n of sat) s += nodeLabel(n.x + n.lx, n.y + n.ly, n.cn, n.en, { size: 19 });
  // 三个组件在平台面上就地标注：评审时手指点到哪个方块，标签就在它脚下
  s += T(diag.cx - 138, diag.cy + 40, '数据仓库', { size: 15, fill: '#CFE6FA', anchor: 'middle', tracking: 1 });
  s += T(diag.cx, diag.cy + 34, '数据中台', { size: 15, fill: '#FFFFFF', anchor: 'middle', tracking: 1, weight: 600 });
  s += T(diag.cx + 142, diag.cy + 40, '指挥调度', { size: 15, fill: '#CFE6FA', anchor: 'middle', tracking: 1 });
  s += nodeLabel(diag.cx + 132, diag.cy + 156, '一体化数字底座', 'UNIFIED DIGITAL BASE', { size: 21, color: '#FFFFFF' });

  s += T(tx, 292, '— ' + txt(t, 'eyebrow', DEMO.eyebrow), { size: 17, fill: ISO_PAL.tech, family: 'mono', tracking: 5, weight: 500 });
  const title = txt(t, 'title', DEMO.title);
  s += T(tx, 404, title, { size: 72, fill: '#FFFFFF', weight: 700, tracking: 3 });
  s += '<rect x="' + tx + '" y="452" width="116" height="4" fill="' + ISO_PAL.tech + '"/>';
  s += T(tx, 502, txt(t, 'subtitle', DEMO.subtitle), { size: 30, fill: '#BFD6EE', weight: 400, tracking: 2 });
  s += T(tx, 556, txt(t, 'lead', DEMO.lead), { size: 17, fill: '#8FB2D6', tracking: 0.5 });
  ['五横', '两纵', '一体化底座'].forEach((g, i) => {
    const x = tx + i * 118;
    s += '<rect x="' + x + '" y="606" width="104" height="30" rx="15" fill="none" stroke="#2F6E9E" stroke-width="1"/>';
    s += T(x + 52, 626, g, { size: 14, fill: '#9FC4E4', anchor: 'middle', tracking: 2 });
  });
  s += T(tx, H - 128, txt(t, 'presenter', DEMO.presenter), { size: 16, fill: '#7FA3C8', tracking: 1 });
  s += T(tx, H - 96, txt(t, 'date', DEMO.date), { size: 13, fill: '#5C7FA6', family: 'mono', tracking: 2 });
  s += '<line x1="' + tx + '" y1="' + (H - 72) + '" x2="' + (W - IM) + '" y2="' + (H - 72) + '" stroke="#1E4E7C" stroke-width="1"/>';
  s += '<g transform="translate(' + (W - IM - 86) + ',' + (H - 142) + ') rotate(-2)">'
    + '<rect width="86" height="86" rx="4" fill="' + ISO_PAL.red + '"/>'
    + '<rect x="5" y="5" width="76" height="76" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-opacity="0.75"/>'
    + T(43, 40, '公', { size: 30, fill: '#FFF', weight: 700, anchor: 'middle' })
    + T(43, 72, '安', { size: 30, fill: '#FFF', weight: 700, anchor: 'middle' })
    + '</g>';
  return s;
}


/* 目录：编号 + 四行可点的条目，右侧一条等距"台阶"暗示路线 */
function section(pal, t, seed, mo = '') {
  let s = deepPage(seed) + mo;
  s += T(IM, 250, '— CONTENTS / 目录', { size: 16, fill: ISO_PAL.tech, family: 'mono', tracking: 5 });
  s += T(IM, 340, '本册讲四件事', { size: 60, fill: '#FFFFFF', weight: 700, tracking: 2 });
  s += T(IM, 388, txt(t, 'sectionSub', DEMO.sectionSub), { size: 14, fill: '#6E93B8', family: 'mono', tracking: 4 });

  const items = txt(t, 'items', DEMO.items);
  const notes = txt(t, 'itemNotes', DEMO.itemNotes);
  items.forEach((it, i) => {
    const y = 520 + i * 116;
    s += T(IM, y, '0' + (i + 1), { size: 46, fill: i === 0 ? ISO_PAL.tech : '#2C5A86', weight: 700, family: 'mono', tracking: 1 });
    s += T(IM + 96, y, it, { size: 30, fill: '#EAF3FC', weight: 600, tracking: 2 });
    s += T(IM + 96, y + 28, notes[i] || '', { size: 15, fill: '#7FA3C8', tracking: 0.5 });
    s += '<line x1="' + IM + '" y1="' + (y + 54) + '" x2="' + (W * 0.52) + '" y2="' + (y + 54) + '" stroke="#1E4E7C" stroke-width="1"/>';
    if (i === 0) s += '<rect x="' + (IM - 18) + '" y="' + (y - 30) + '" width="4" height="46" fill="' + ISO_PAL.tech + '"/>';
  });

  // 右侧：三级等距台阶。三块同底齐平的"实心方台"，高度递增——
  // 比三块漂浮的菱形板好读得多：一眼就是"从现状爬到目标"。
  const cx = W * 0.80;
  const baseY = 812;
  const steps = [
    { x: cx - 176, h: 30, top: '#12405F' },
    { x: cx - 20, h: 96, top: '#17547D' },
    { x: cx + 128, h: 162, top: '#1D689B' },
  ];
  const a = 116;
  steps.forEach((st) => { s += ibox(st.x, baseY, a, st.h, { top: st.top, left: '#0A2742', right: '#05182A', edgeOp: 0.6 }); });
  // 台阶顶面连线：光点沿"升级路径"向右上走
  const topOf = (st) => [st.x, baseY - st.h];
  s += pipe([[steps[0].x, baseY - steps[0].h - 4], [steps[1].x, baseY - steps[1].h - 4], [steps[2].x, baseY - steps[2].h - 4]], { dots: 4, seed: seed + 3 });
  s += pulse(steps[2].x, baseY - steps[2].h - 30, 48, ISO_PAL.tech, 0.8);
  s += nodeLabel(steps[0].x, baseY + 46, '现状', 'AS-IS', { size: 17, anchor: 'middle' });
  s += T(steps[2].x, baseY - steps[2].h - 96, '目标', { size: 17, fill: '#BFE6FF', anchor: 'middle', weight: 600, tracking: 2 });
  s += T(steps[2].x, baseY - steps[2].h - 78, 'TO-BE', { size: 10, fill: '#7FA3C8', family: 'mono', anchor: 'middle', tracking: 2 });
  s += '<line x1="' + IM + '" y1="' + (H - 96) + '" x2="' + (W - IM) + '" y2="' + (H - 96) + '" stroke="#1E4E7C" stroke-width="1"/>';
  s += T(IM, H - 62, 'TECH ARCHITECTURE REVIEW · 内部评审材料', { size: 12, fill: '#5C7FA6', family: 'mono', tracking: 3 });
  s += T(W - IM, H - 62, '01 / 04', { size: 12, fill: '#5C7FA6', family: 'mono', tracking: 3, anchor: 'end' });
  return s;
}


/* 内容页：五横两纵。浅底 + 五层等距板 + 两根立柱，右侧三条要点 */
function content(pal, t, seed) {
  let s = paperPageBg();
  s += T(IM, 132, '— 02 / 总体架构', { size: 14, fill: ISO_PAL.tech, family: 'mono', tracking: 4 });
  s += T(IM, 208, '五横两纵，一层压一层', { size: 46, fill: ISO_PAL.navy, weight: 700, tracking: 1 });
  s += '<rect x="' + IM + '" y="236" width="96" height="3" fill="' + ISO_PAL.tech + '"/>';
  s += T(IM, 278, '横向是能力层，纵向是约束：任何一层缺了，上面那层都跑不起来。', { size: 16, fill: '#5A6E85', tracking: 0.3 });

  const cx = W * 0.66;
  const top = 330;
  const gap = 112;
  const layers = [
    { name: '实战应用层', en: 'APPLICATION', color: '#2C74AE' },
    { name: '数据中台层', en: 'DATA PLATFORM', color: '#27679E' },
    { name: '网络传输层', en: 'NETWORK', color: '#225C8E' },
    { name: '感知接入层', en: 'EDGE ACCESS', color: '#1C507D' },
    { name: '基础设施层', en: 'INFRASTRUCTURE', color: '#16426A' },
  ];
  const a0 = 300;
  // 自底向上画：下层先落，上层压在下层上，才有"一层压一层"的遮挡关系
  for (let i = layers.length - 1; i >= 0; i--) {
    const L = layers[i];
    const y = top + i * gap;
    const a = a0 - i * 9;
    s += slab(cx, y, a, 26, { top: L.color, side: '#0A2540', edgeOp: 0.7 });
    if (i < layers.length - 1) {
      // 层间供数：一根短管，从下层中心上到上层中心
      s += pipe([[cx + 40, y + 30], [cx + 40, y + gap - 8]], { dots: 1, width: 1.4, op: 0.45, seed: seed + i });
    }
  }
  // 五横的注记：全部对齐到同一列 x，再用引线点到各层左顶点
  layers.forEach((L, i) => {
    const y = top + i * gap;
    const a = a0 - i * 9;
    const lx = cx - a0 - 30;
    s += '<line x1="' + nf(lx + 12) + '" y1="' + nf(y - 4) + '" x2="' + nf(cx - a + 6) + '" y2="' + nf(y - 4) + '" stroke="#9DB6CE" stroke-width="1" stroke-dasharray="3 4"/>';
    s += T(lx, y, L.name, { size: 20, fill: ISO_PAL.navy, weight: 600, anchor: 'end', tracking: 1 });
    s += T(lx, y + 18, L.en, { size: 9.5, fill: '#7C93AB', family: 'mono', anchor: 'end', tracking: 1.6 });
  });
  // 两纵：右侧尺寸线式导轨，每条刻度指向对应层，读作"贯穿五层的约束"
  [[cx + a0 + 74, '标准规范', 'STANDARD'], [cx + a0 + 146, '安全保障', 'SECURITY']].forEach(([x, cn, en]) => {
    const yTop = top - 26;
    const yBot = top + 4 * gap + 22;
    s += '<line x1="' + nf(x) + '" y1="' + nf(yTop) + '" x2="' + nf(x) + '" y2="' + nf(yBot) + '" stroke="' + ISO_PAL.tech + '" stroke-width="1.4" stroke-opacity="0.6"/>';
    s += '<line x1="' + nf(x - 6) + '" y1="' + nf(yTop) + '" x2="' + nf(x + 6) + '" y2="' + nf(yTop) + '" stroke="' + ISO_PAL.tech + '" stroke-width="1.4" stroke-opacity="0.6"/>';
    s += '<line x1="' + nf(x - 6) + '" y1="' + nf(yBot) + '" x2="' + nf(x + 6) + '" y2="' + nf(yBot) + '" stroke="' + ISO_PAL.tech + '" stroke-width="1.4" stroke-opacity="0.6"/>';
    for (let i = 0; i < 5; i++) {
      const yy = top + i * gap;
      s += '<line x1="' + nf(x - 8) + '" y1="' + nf(yy) + '" x2="' + nf(x) + '" y2="' + nf(yy) + '" stroke="' + ISO_PAL.tech + '" stroke-width="1" stroke-opacity="0.35"/>';
    }
    s += '<g transform="translate(' + nf(x - 10) + ',' + nf(top + 196) + ') rotate(-90)">'
      + T(0, 0, cn, { size: 17, fill: ISO_PAL.navy, weight: 600, tracking: 4 })
      + T(0, 16, en, { size: 8.5, fill: '#7C93AB', family: 'mono', tracking: 2 })
      + '</g>';
  });
  s += T(cx + a0 + 110, top - 52, '两纵', { size: 15, fill: ISO_PAL.tech, anchor: 'middle', weight: 600, tracking: 4 });

  const pts = ['底座先行：机房、专网、云资源一次规划，避免每个系统自带一套。', '中台收口：数据只在中台治理一次，应用只调服务、不直连库。', '安全同步：等保与密码应用跟着架构走，不做事后补丁。'];
  pts.forEach((p, i) => {
    const y = 430 + i * 98;
    s += T(IM, y, '0' + (i + 1), { size: 26, fill: ISO_PAL.tech, weight: 700, family: 'mono' });
    s += T(IM + 52, y, p.slice(0, 19), { size: 16, fill: ISO_PAL.navy, weight: 500 });
    if (p.length > 19) s += T(IM + 52, y + 24, p.slice(19), { size: 16, fill: '#5A6E85' });
  });
  s += '<line x1="' + IM + '" y1="' + (H - 92) + '" x2="' + (W - IM) + '" y2="' + (H - 92) + '" stroke="#CBD8E6" stroke-width="1"/>';
  s += T(IM, H - 60, '公安信息化顶层设计 · 总体架构', { size: 12, fill: '#7C93AB', tracking: 2 });
  s += T(W - IM, H - 60, '02 / 04', { size: 12, fill: '#7C93AB', family: 'mono', tracking: 2, anchor: 'end' });
  return s;
}


/* 数据页：一条数据从感知到实战的等距管道 + 三个指标 */
function data(pal, t, seed) {
  let s = paperPageBg();
  s += T(IM, 132, '— 03 / 数据流转', { size: 14, fill: ISO_PAL.tech, family: 'mono', tracking: 4 });
  s += T(IM, 208, '一条数据怎么走完一圈', { size: 46, fill: ISO_PAL.navy, weight: 700, tracking: 1 });
  s += '<rect x="' + IM + '" y="236" width="96" height="3" fill="' + ISO_PAL.tech + '"/>';
  s += T(IM, 272, '光点是数据包，只往右走；虚线是反馈，从实战倒流回治理。', { size: 15, fill: '#5A6E85' });

  const met = txt(t, 'metrics', DEMO.metrics);
  met.forEach((m, i) => {
    const x = IM + i * 250;
    s += T(x, 372, m.k, { size: 56, fill: i === 0 ? ISO_PAL.tech : ISO_PAL.navy, weight: 700, family: 'mono', tracking: 1 });
    s += T(x, 400, m.v, { size: 14, fill: '#5A6E85', tracking: 0.6 });
  });

  const y0 = 640;
  const xs = [330, 760, 1190, 1620];
  // 数据总线：一条贯穿四节点的细导轨，节点"坐在"轨道上而不是浮着
  s += '<line x1="' + (xs[0] - 80) + '" y1="' + (y0 + 28) + '" x2="' + (xs[3] + 80) + '" y2="' + (y0 + 28) + '" stroke="#C6D6E6" stroke-width="1"/>';
  for (let i = 0; i < xs.length; i++) {
    s += '<line x1="' + xs[i] + '" y1="' + (y0 + 22) + '" x2="' + xs[i] + '" y2="' + (y0 + 34) + '" stroke="#C6D6E6" stroke-width="1"/>';
  }
  const nodes = [
    { cn: '感知前端', en: 'SENSING', g: 'video' },
    { cn: '接入网关', en: 'GATEWAY', g: 'shield' },
    { cn: '数据中台', en: 'DATA PLATFORM', g: 'db' },
    { cn: '实战应用', en: 'APPLICATION', g: 'screen' },
  ];
  for (let i = 0; i < 3; i++) {
    s += pipe([[xs[i] + 70, y0 - 6], [xs[i + 1] - 70, y0 - 6]], { dots: 4, width: 2.6, seed: seed + i * 3 });
  }
  s += pipe([[xs[3], y0 + 58], [xs[3], y0 + 168], [xs[2], y0 + 168], [xs[2], y0 + 58]], { dots: 3, reverse: true, dash: true, op: 0.7, width: 1.8, seed: seed + 21 });
  s += T((xs[2] + xs[3]) / 2, y0 + 194, '反馈：应用侧的质量问题回流治理', { size: 14, fill: '#8A6236', anchor: 'middle', tracking: 0.6 });
  nodes.forEach((n, i) => {
    s += ibox(xs[i], y0, 70, 92, { top: i === 2 ? '#3B8ACB' : '#2A6EA8', left: '#0C2B49', right: '#061A2C', glow: i === 2 ? 0.2 : 0.1 });
    s += glyph(n.g, xs[i], y0 - 94, 0.84);
    if (i === 2) s += pulse(xs[i], y0 - 52, 56, ISO_PAL.tech, 0.9);
    s += T(xs[i], y0 + 96, n.cn, { size: 19, fill: ISO_PAL.navy, weight: 600, anchor: 'middle', tracking: 1 });
    s += T(xs[i], y0 + 115, n.en, { size: 9.5, fill: '#7C93AB', family: 'mono', anchor: 'middle', tracking: 1.5 });
    s += T(xs[i], y0 + 142, txt(t, 'flowNotes', DEMO.flowNotes)[i] || '', { size: 12, fill: '#8A9BB0', anchor: 'middle' });
  });
  // 时延标注：写在管道上方，评审会直接问"这一步多久"
  ['≤2s', '≤30s', '≤200ms'].forEach((v, i) => {
    s += T((xs[i] + xs[i + 1]) / 2, y0 - 26, v, { size: 12, fill: mix(ISO_PAL.tech, '#FFFFFF', 0.15), family: 'mono', anchor: 'middle', tracking: 1 });
  });

  s += '<rect x="' + IM + '" y="' + (H - 158) + '" width="' + (W - IM * 2) + '" height="68" rx="6" fill="' + mix(ISO_PAL.tech, '#FFFFFF', 0.9) + '"/>';
  s += '<rect x="' + IM + '" y="' + (H - 158) + '" width="5" height="68" fill="' + ISO_PAL.red + '"/>';
  s += T(IM + 26, H - 114, txt(t, 'conclusion', DEMO.conclusion), { size: 17, fill: ISO_PAL.navy, weight: 500, tracking: 0.3 });
  s += T(W - IM, H - 52, '03 / 04', { size: 12, fill: '#7C93AB', family: 'mono', tracking: 2, anchor: 'end' });
  s += T(IM, H - 52, '公安信息化顶层设计 · 数据流转', { size: 12, fill: '#7C93AB', tracking: 2 });
  return s;
}


/* 封底：回到深色，只剩底座剪影 + 一句话 */
function closing(pal, t, seed, mo = '') {
  let s = deepPage(seed) + mo;
  s += T(W / 2, H * 0.40, txt(t, 'closing', DEMO.closing), { size: 76, fill: '#FFFFFF', weight: 700, anchor: 'middle', tracking: 4 });
  s += '<rect x="' + (W / 2 - 40) + '" y="' + (H * 0.44) + '" width="80" height="3" fill="' + ISO_PAL.tech + '"/>';
  s += T(W / 2, H * 0.50, txt(t, 'closingSub', DEMO.closingSub), { size: 22, fill: '#9FC4E4', anchor: 'middle', tracking: 2 });
  // 底座剪影：压到 40% 透明，做"退场"而不是再讲一遍
  s += '<g opacity="0.42">';
  s += slab(W / 2, H * 0.80, 300, 14, { top: '#0B2E4E', side: '#061C31', edgeOp: 0.3 });
  s += slab(W / 2, H * 0.77, 210, 12, { top: '#0E3659', side: '#082440', edgeOp: 0.4 });
  s += ibox(W / 2, H * 0.73, 54, 66, { top: '#1E5C93', left: '#0B2B48', right: '#06182B', glow: 0.1 });
  s += glyph('flow', W / 2, H * 0.73 - 68, 0.7);
  s += '</g>';
  s += T(IM, H - 74, txt(t, 'presenter', DEMO.presenter), { size: 14, fill: '#6E93B8', tracking: 1 });
  s += T(W - IM, H - 74, txt(t, 'date', DEMO.date), { size: 13, fill: '#5C7FA6', family: 'mono', tracking: 2, anchor: 'end' });
  return s;
}

/* ───────────────── 入口 ───────────────── */
export const ISO_ARCHETYPES = ['cover', 'section', 'content', 'data', 'closing'];

export function composeIso({ archetype = 'cover', seed = 1, text = {}, page = 1, motion = null } = {}) {
  const t = { ...DEMO, ...(text || {}) };
  const rnd = mulberry32(seed * 131 + page * 17 + 7);
  // 动效只上深底页：浅底页(body 是 paperPageBg)叠 screen 会整片发白，把版式冲淡
  const dark = archetype === 'cover' || archetype === 'section' || archetype === 'closing';
  const mo = motion && motion.href && dark ? motionLayer({ href: motion.href, archetype, seed }) : '';
  let body = '';
  switch (archetype) {
    case 'section': body = section(ISO_PAL, t, seed, mo); break;
    case 'content': body = content(ISO_PAL, t, seed); break;
    case 'data': body = data(ISO_PAL, t, seed); break;
    case 'closing': body = closing(ISO_PAL, t, seed, mo); break;
    default: body = cover(ISO_PAL, t, seed, mo);
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">'
    + defs() + '<rect width="' + W + '" height="' + H + '" fill="' + ISO_PAL.paper + '"/>' + body + '</svg>';
}

export const ISO_DEMO = DEMO;
