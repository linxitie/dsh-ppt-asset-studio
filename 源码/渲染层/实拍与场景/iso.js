/**
 * 2.5D 等距插画引擎
 *
 * 参考图（公安信息化顶层设计）能成立，不是因为"画得细"，而是因为四件事同时成立：
 * 1) 所有方块共用一套等距投影（2:1 菱形 + 三个面的固定明暗关系）；
 * 2) 组件之间有"管道"，管道是折线而不是直线，拐角带圆弧，视觉上像数据在走；
 * 3) 管道里有光点（数据包），节点接收时有脉冲光晕——静态图里用"径向渐变 + 高亮环"表达；
 * 4) 每个组件都有底座（悬浮台面）与投影，否则会像贴纸而不是立体件。
 *
 * 本文件只做确定性合成：输入 (card, pal, text, seed)，输出一整页 SVG。
 * 投影约定：屏幕 y 向下，iso 平面 (x, y) 越大越靠近观者（后画的盖住先画的）。
 */

import { surfaceLayer, findGradient } from '../基础绘图/surface.js';

export const W = 1920;
export const H = 1080;

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = Math.sin(Math.PI / 6);

const nf = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n) * 100) / 100 : 0);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  const k = Math.max(0, Math.min(1, t));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
function hex(c) {
  const h = String(c || '#000').replace('#', '');
  const v = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  const n = parseInt(v, 16);
  const ok = Number.isFinite(n);
  return ok ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
}
function mulberry32(a) {
  return function rnd() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < String(s).length; i += 1) {
    h ^= String(s).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 等距投影：平面 (x,y) + 高度 z → 屏幕坐标 */
function proj(ctx, x, y, z = 0) {
  return [ctx.cx + (x - y) * COS30 * ctx.s, ctx.cy + (x + y) * SIN30 * ctx.s - z * ctx.s];
}

/** 等距方块：底面中心 (x,y)、宽 w、深 d、高 h；返回三个面 */
function isoBox(ctx, x, y, w, d, h, colors, opts = {}) {
  const [bx, by] = proj(ctx, x, y, 0);
  const hw = (w / 2) * COS30 * ctx.s;
  const hd = (d / 2) * COS30 * ctx.s;
  const hh = h * ctx.s;
  const dz = (d / 2) * SIN30 * ctx.s;
  const dx = (w / 2) * SIN30 * ctx.s;
  // 顶面四角（底面中心 → 抬高 h）
  const T = [
    [bx, by - hh - dz + dx * 0.0],
    [bx + hw, by - hh],
    [bx, by - hh + dz],
    [bx - hw, by - hh],
  ];
  // 底面四角
  const B = T.map(([px, py]) => [px, py + hh]);
  const poly = (pts) => pts.map(([px, py]) => `${nf(px)},${nf(py)}`).join(' ');
  const r = opts.r ?? 6;
  const top = `<polygon points="${poly(T)}" fill="${colors.top}" opacity="${opts.opacity ?? 1}"/>`;
  // 左面（T3,T2,B2,B3），右面（T2,T1,B1,B2）
  const left = `<polygon points="${poly([T[3], T[2], B[2], B[3]])}" fill="${colors.left}" opacity="${opts.opacity ?? 1}"/>`;
  const right = `<polygon points="${poly([T[2], T[1], B[1], B[2]])}" fill="${colors.right}" opacity="${opts.opacity ?? 1}"/>`;
  const edges = opts.edge
    ? `<polyline points="${poly([T[3], T[2], T[1]])}" fill="none" stroke="${opts.edge}" stroke-width="${nf(opts.edgeWidth ?? 1.4)}" opacity="0.55"/>`
    : '';
  // 顶面高光（左上角一小片，做"光从左上打来"的暗示）
  const gloss = opts.gloss === false
    ? ''
    : `<polygon points="${poly(T)}" fill="#FFFFFF" opacity="0.06"/>`;
  return `${left}${right}${top}${gloss}${edges}`;
}

/** 圆柱（数据库）：顶面椭圆 + 柱体 + 椭圆高光 */
function isoCylinder(ctx, x, y, r, h, colors) {
  const [bx, by] = proj(ctx, x, y, 0);
  const rx = r * COS30 * ctx.s;
  const ry = r * SIN30 * ctx.s;
  const hh = h * ctx.s;
  return `<g>
    <path d="M${nf(bx - rx)},${nf(by - hh)} L${nf(bx - rx)},${nf(by)} A${nf(rx)},${nf(ry)} 0 0 0 ${nf(bx + rx)},${nf(by)} L${nf(bx + rx)},${nf(by - hh)} Z" fill="${colors.right}"/>
    <ellipse cx="${nf(bx)}" cy="${nf(by)}" rx="${nf(rx)}" ry="${nf(ry)}" fill="${colors.right}" opacity="0.92"/>
    <path d="M${nf(bx - rx)},${nf(by - hh)} L${nf(bx - rx)},${nf(by)}" stroke="${colors.left}" stroke-width="2" opacity="0.5"/>
    <ellipse cx="${nf(bx)}" cy="${nf(by - hh)}" rx="${nf(rx)}" ry="${nf(ry)}" fill="${colors.top}"/>
    <ellipse cx="${nf(bx - rx * 0.28)}" cy="${nf(by - hh - ry * 0.2)}" rx="${nf(rx * 0.34)}" ry="${nf(ry * 0.3)}" fill="#FFFFFF" opacity="0.18"/>
  </g>`;
}

/** 悬浮底座：等距六边形平台 + 侧壁 + 下方投影 + 台面内环光 */
function isoPad(ctx, x, y, r, pal, opts = {}) {
  const hh = (opts.h ?? 12) * ctx.s;
  const glow = opts.glow ?? 0.5;
  const ring = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    ring.push(proj(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 0));
  }
  const top = ring.map(([px, py]) => [px, py - hh]);
  const poly = (pts) => pts.map(([px, py]) => `${nf(px)},${nf(py)}`).join(' ');
  const [cx0, cy0] = proj(ctx, x, y, 0);
  // 侧壁：只画朝向观者的三条边（屏幕上更靠下的那些）
  let walls = '';
  for (let i = 0; i < 6; i += 1) {
    const a = top[i];
    const b = top[(i + 1) % 6];
    if ((a[1] + b[1]) / 2 < cy0 - hh * 0.2) continue;
    walls += `<polygon points="${poly([a, b, [b[0], b[1] + hh], [a[0], a[1] + hh]])}" fill="${mix(pal.deep, pal.accent, i % 2 ? 0.3 : 0.42)}" opacity="0.95"/>`;
  }
  return `<g>
    <ellipse cx="${nf(cx0)}" cy="${nf(cy0 + 34 + hh)}" rx="${nf(r * 1.02 * COS30 * ctx.s)}" ry="${nf(r * 0.52 * SIN30 * ctx.s)}" fill="#0B1A2E" opacity="${nf(0.1 * glow + 0.05)}" filter="url(#isoSoft)"/>
    ${walls}
    <polygon points="${poly(top)}" fill="${mix(pal.surface, '#FFFFFF', 0.5)}"/>
    <polygon points="${poly(top)}" fill="none" stroke="${pal.accent}" stroke-width="1.6" opacity="${nf(0.3 * glow)}"/>
    <polygon points="${poly(top.map(([px, py]) => [cx0 + (px - cx0) * 0.66, cy0 - hh + (py - (cy0 - hh)) * 0.66]))}" fill="${pal.accent}" opacity="${nf(0.06 * glow)}"/>
  </g>`;
}

/** 折线管道：从 a 到 b，中段先升后平，拐角圆角；返回 path d */
function pipePath(ctx, a, b, opts = {}) {
  const z = opts.z ?? 26;
  const [ax, ay] = proj(ctx, a.x, a.y, a.z ?? z);
  const [bx, by] = proj(ctx, b.x, b.y, b.z ?? z);
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const lift = opts.lift ?? 0;
  // 二次贝塞尔近似圆角折线：a → 中点（抬升）→ b
  return `M${nf(ax)},${nf(ay)} Q${nf(mx)},${nf(my - lift)} ${nf(bx)},${nf(by)}`;
}

function pipe(ctx, a, b, pal, opts = {}) {
  const d = pipePath(ctx, a, b, opts);
  const wdt = opts.width ?? 14;
  const dashed = opts.dashed;
  return `<g>
    <path d="${d}" fill="none" stroke="${mix(pal.deep, '#000000', 0.25)}" stroke-width="${nf(wdt + 6)}" opacity="0.22" filter="url(#isoSoft)"/>
    <path d="${d}" fill="none" stroke="${mix(pal.accent, '#0B2A4A', 0.55)}" stroke-width="${nf(wdt)}" stroke-linecap="round" ${dashed ? 'stroke-dasharray="16 14"' : ''} opacity="0.95"/>
    <path d="${d}" fill="none" stroke="${mix(pal.accent, '#FFFFFF', 0.5)}" stroke-width="${nf(wdt * 0.34)}" stroke-linecap="round" ${dashed ? 'stroke-dasharray="8 22"' : ''} opacity="0.85"/>
  </g>`;
}

/** 数据光点：沿管道方向撒点，带径向渐变与尾迹 */
function packets(ctx, a, b, pal, seed, opts = {}) {
  const rnd = mulberry32(seed);
  const count = opts.count ?? 5;
  const d = pipePath(ctx, a, b, opts);
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const t = ((i + rnd() * 0.5) / count + (opts.phase ?? 0)) % 1;
    // 用 SVG 的 getPointAtLength 不可用，改用二次贝塞尔解析求点（与 pipePath 一致）
    const z = opts.z ?? 26;
    const [ax, ay] = proj(ctx, a.x, a.y, a.z ?? z);
    const [bx, by] = proj(ctx, b.x, b.y, b.z ?? z);
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2 - (opts.lift ?? 0);
    const u = 1 - t;
    const px = u * u * ax + 2 * u * t * mx + t * t * bx;
    const py = u * u * ay + 2 * u * t * my + t * t * by;
    const r = (opts.size ?? 4.2) * (0.7 + rnd() * 0.6);
    out += `<circle cx="${nf(px)}" cy="${nf(py)}" r="${nf(r * 3.4)}" fill="${pal.accent}" opacity="0.16" filter="url(#isoSoft)"/>
    <circle cx="${nf(px)}" cy="${nf(py)}" r="${nf(r)}" fill="#FFFFFF" opacity="0.95"/>
    <circle cx="${nf(px)}" cy="${nf(py)}" r="${nf(r * 1.9)}" fill="${pal.accent}" opacity="0.5"/>`;
  }
  return out;
}

/** 节点：底座 + 方块/圆柱 + 图标示意 + 中文标签 + 细引出线 */
function isoNode(ctx, node, pal, opts = {}) {
  const { x, y } = node;
  const kind = node.kind || 'box';
  const s = ctx.s;
  const colors = {
    top: mix(pal.surface, pal.accent, 0.18),
    left: mix(pal.deep, '#07101F', 0.3),
    right: mix(pal.accent, pal.deep, 0.55),
  };
  let body = '';
  if (node.icon) {
    // 语义图标：立在台面上的牌子，比"再画一个方块"更能表达业务含义
    const [bx, by] = proj(ctx, x, y, 0);
    body = isoBadge(bx, by, node.icon, pal, { w: node.iconW ?? 88, h: node.iconH ?? 88, lift: node.lift ?? 22 });
  } else if (kind === 'cluster') {
    // 建筑群：整块"数字底座"园区
    body = isoBuildings(ctx, x - 34, y - 70, pal, { dark: pal.dark, seed: node.seed ?? 7, base: pal.accent });
  } else if (kind === 'db') {
    body = isoCylinder(ctx, x, y, 52, 58, {
      top: mix(pal.accent, pal.surface, 0.55),
      right: mix(pal.accent, pal.deep, 0.35),
      left: mix(pal.deep, '#07101F', 0.3),
    });
    body += isoCylinder(ctx, x, y + 22, 44, 6, {
      top: mix(pal.surface, pal.accent, 0.25),
      right: mix(pal.accent, pal.deep, 0.4),
      left: mix(pal.deep, '#07101F', 0.2),
    });
  } else if (kind === 'cloud') {
    const [bx, by] = proj(ctx, x, y, 0);
    body = `<g transform="translate(${nf(bx)} ${nf(by - 54)})">
      <ellipse cx="0" cy="10" rx="74" ry="30" fill="${mix(pal.deep, '#07101F', 0.2)}" opacity="0.35" filter="url(#isoSoft)"/>
      <path d="M-58,18 A22,22 0 0 1 -34,-8 A30,30 0 0 1 22,-16 A24,24 0 0 1 58,8 A18,18 0 0 1 50,30 L-50,30 A20,20 0 0 1 -58,18 Z" fill="${mix(pal.surface, '#FFFFFF', 0.28)}" opacity="0.96"/>
      <path d="M-50,24 A16,16 0 0 0 -40,30 L44,30" fill="none" stroke="${pal.accent}" stroke-width="2" opacity="0.5"/>
    </g>`;
  } else if (kind === 'screen') {
    const [bx, by] = proj(ctx, x, y, 0);
    const w = 128;
    const h = 82;
    // 立牌：外框 + 内屏 + 底部支脚 + 屏幕内的三行"数据条"
    body = `<g transform="translate(${nf(bx)} ${nf(by - 54)})">
      <rect x="${-w / 2 - 6}" y="${-h - 6}" width="${w + 12}" height="${h + 12}" rx="8" fill="${mix(pal.deep, '#07101F', 0.28)}" opacity="0.9"/>
      <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="5" fill="${mix(pal.accent, pal.deep, 0.5)}"/>
      <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="5" fill="url(#isoScreen)"/>
      <g opacity="0.85">
        <rect x="${-w / 2 + 14}" y="${-h + 34}" width="${w - 74}" height="8" rx="4" fill="#FFFFFF"/>
        <rect x="${-w / 2 + 14}" y="${-h + 52}" width="${w - 96}" height="8" rx="4" fill="#FFFFFF" opacity="0.7"/>
        <rect x="${-w / 2 + 14}" y="${-h + 70}" width="${w - 60}" height="8" rx="4" fill="#FFFFFF" opacity="0.5"/>
      </g>
      <polygon points="${-16},0 16,0 10,26 -10,26" fill="${mix(pal.deep, '#07101F', 0.2)}"/>
      <ellipse cx="0" cy="26" rx="46" ry="10" fill="${pal.accent}" opacity="0.16" filter="url(#isoSoft)"/>
    </g>`;
  } else if (kind === 'user') {
    // 闸机主体
    body = isoBox(ctx, x, y, 96, 96, 40, { top: mix(pal.surface, '#FFFFFF', 0.4), left: mix(pal.deep, '#07101F', 0.22), right: mix(pal.accent, pal.deep, 0.5) }, { edge: pal.accent, gloss: true });
    const [ux, uy] = proj(ctx, x, y, 0);
    // 人物：头 + 肩，站在底座上（比"只有头"稳定得多）
    body += `<g transform="translate(${nf(ux)} ${nf(uy - 74)})">
      <circle cx="0" cy="-22" r="15" fill="${mix(pal.surface, '#FFFFFF', 0.62)}"/>
      <path d="M-22,10 A22,20 0 0 1 22,10 Z" fill="${mix(pal.surface, '#FFFFFF', 0.5)}"/>
      <circle cx="0" cy="-22" r="15" fill="none" stroke="${pal.accent}" stroke-width="1.4" opacity="0.5"/>
    </g>`;
  } else {
    // box：机架/服务器，叠两台
    const bw = node.big ? 140 : 108;
    body = isoBox(ctx, x, y - 26, bw, bw, 48, colors, { edge: pal.accent, gloss: true });
    body += isoBox(ctx, x, y + 6, bw, bw, 48, {
      top: mix(pal.surface, pal.accent, 0.26),
      left: mix(pal.deep, '#07101F', 0.24),
      right: mix(pal.accent, pal.deep, 0.48),
    }, { edge: pal.accent, gloss: true });
    // 机架横线
    body += isoBox(ctx, x, y + 6, bw - 16, bw - 16, 4, { top: mix(pal.accent, '#FFFFFF', 0.4), left: pal.deep, right: pal.deep }, { gloss: false });
  }
  let pad = '';
  if (node.big) {
    // 三层发光平台：参考图的"数据中台"就是一个悬浮的三层台，靠层间距+边缘光表达体量
    pad += isoPad(ctx, x, y, (node.pad ?? 100) * 1.16, pal, { glow: 0.4, h: 6 });
    pad += isoPad(ctx, x, y, (node.pad ?? 100) * 1.08, pal, { glow: 0.65, h: 14 });
  }
  pad += isoPad(ctx, x, y, node.pad ?? 92, pal, { glow: node.glow ?? 0.9 });
  const pulse = node.pulse
    ? `<ellipse cx="${nf(proj(ctx, x, y, 0)[0])}" cy="${nf(proj(ctx, x, y, 0)[1] - 60)}" rx="${nf(70 + (opts.phase ?? 0) * 16)}" ry="${nf(70 + (opts.phase ?? 0) * 16)}" fill="${pal.accent}" opacity="${nf(0.12 + (opts.phase ?? 0) * 0.06)}" filter="url(#isoSoft)"/>
       <ellipse cx="${nf(proj(ctx, x, y, 0)[0])}" cy="${nf(proj(ctx, x, y, 0)[1] - 60)}" rx="46" ry="46" fill="none" stroke="${pal.accent}" stroke-width="2" opacity="0.4"/>`
    : '';
  const [lx, ly] = proj(ctx, x, y, 0);
  const labelUp = node.labelUp;
  const labelRight = node.labelRight;
  const ly0 = labelUp ? ly - (node.pad ?? 90) - 96 : ly + (kind === 'cluster' ? (node.pad ?? 90) * 0.42 + 34 : 30);
  const lx0 = labelRight ? lx + (node.pad ?? 90) * 0.78 : lx;
  const anchor = labelRight ? 'start' : 'middle';
  // 标签属于图形的一部分：外面套一层带 transform 的 <g>，pptx 提取器会跳过它（否则背景+文本框双份字）
  const label = node.label
    ? `<g transform="translate(0 0)">
        <line x1="${labelRight ? nf(lx + (node.pad ?? 90) * 0.55) : nf(lx)}" y1="${nf(ly0)}" x2="${nf(lx0)}" y2="${nf(ly0 + 20)}" stroke="${pal.accent}" stroke-width="1.4" opacity="0.45"/>
        <circle cx="${nf(lx0)}" cy="${nf(ly0 + 20)}" r="3" fill="${pal.accent}" opacity="0.7"/>
        <text x="${nf(lx0)}" y="${nf(ly0 + 58)}" text-anchor="${anchor}" font-family="'Microsoft YaHei','PingFang SC',sans-serif" font-size="27" fill="${pal.label}" letter-spacing="1"
          stroke="${pal.halo}" stroke-width="4.5" opacity="0.95" paint-order="stroke" stroke-linejoin="round">${esc(node.label)}</text>
        ${node.sub ? `<text x="${nf(lx0)}" y="${nf(ly0 + 90)}" text-anchor="${anchor}" font-family="'Microsoft YaHei','PingFang SC',sans-serif" font-size="19" fill="${pal.label}" opacity="0.62"
          stroke="${pal.halo}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${esc(node.sub)}</text>` : ''}
      </g>`
    : '';
  return `<g class="iso-node">${pad}${pulse}${body}${label}</g>`;
}

/** 场景 defs：渐变、光晕、屏幕贴面、柔化滤镜——内嵌到别的页面时必须带着 */
export function isoDefs() {
  return `<defs>
    <linearGradient id="isoBg" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.55" stop-color="#F5F7FA"/>
      <stop offset="1" stop-color="#EDF1F7"/>
    </linearGradient>
    <radialGradient id="isoGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#00A8FF" stop-opacity="0.18"/>
      <stop offset="1" stop-color="#00A8FF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="isoScreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#00A8FF" stop-opacity="0.75"/>
      <stop offset="1" stop-color="#9BD8FF" stop-opacity="0.35"/>
    </linearGradient>
    <filter id="isoSoft" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="14"/>
    </filter>
    <linearGradient id="isoFade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#F5F7FA" stop-opacity="1"/>
      <stop offset="1" stop-color="#F5F7FA" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="isoFadeTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F5F7FA" stop-opacity="0.92"/>
      <stop offset="1" stop-color="#F5F7FA" stop-opacity="0"/>
    </linearGradient>
  </defs>`;
}

/** 场景：网格、光照、组件、管道、光点；所有坐标都在 iso 平面里指定 */
export function isoScene({ card, pal, seed = 1, nodes, links, title, subtitle, footer, cover = false, phase = 0 }) {
  const ctx = cover
    ? { cx: W * 0.635, cy: H * 0.585, s: (card?.isoScale ?? 1) * 1.06 }
    : { cx: W * 0.66, cy: H * 0.54, s: (card?.isoScale ?? 1) * 1.04 };
  const rnd = mulberry32(seed);
  const phaseNow = phase;
  // 材质是深色渐变时，文字必须翻白（否则深底深字看不见）
  let onDark = Boolean(card?.bgKind === 'dark' || pal?.dark);
  if (card?.surface?.material === 'gradient' || card?.surface?.material === 'texture') {
    const g = findGradient(card.surface.preset);
    const lum = (c) => {
      const h = String(c).replace('#', '');
      const n = parseInt(h, 16);
      const r = (n >> 16) & 255; const gg = (n >> 8) & 255; const b = n & 255;
      return (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255;
    };
    const avg = g.stops.reduce((a, c) => a + lum(c), 0) / g.stops.length;
    onDark = avg < 0.55;
  }
  if (onDark) {
    pal = { ...pal, title: '#FFFFFF', subtitle: '#D8E6F5', label: '#DCEEFF', halo: '#0A1A2E', grip: '#3E6A92', dark: true };
  }
  const bgKind = onDark ? 'dark' : 'light';
  const dark = bgKind === 'dark';

  let s = '';
  s += isoDefs();
  // 背景：给了 card.surface 就走材质层（纯色/渐变/纹理/图片），否则用默认冷白
  if (card?.surface) {
    const layer = surfaceLayer({ ...card.surface, pal, w: W, h: H });
    s += `<defs>${layer.defs}</defs>${layer.svg}`;
  } else {
    s += `<rect width="${W}" height="${H}" fill="url(#isoBg)"/>`;
  }
  s += `<ellipse cx="${W * 0.56}" cy="${H * 0.56}" rx="${W * 0.42}" ry="${H * 0.4}" fill="url(#isoGlow)"/>`;

  // 等距网格：只在下半部淡显，提示"地面"
  const gridW = 5;
  let grid = '';
  for (let i = -gridW; i <= gridW; i += 1) {
    const a = proj(ctx, i * 120, -gridW * 120, 0);
    const b = proj(ctx, i * 120, gridW * 120, 0);
    grid += `<line x1="${nf(a[0])}" y1="${nf(a[1])}" x2="${nf(b[0])}" y2="${nf(b[1])}" stroke="${pal.grip}" stroke-width="1" opacity="${dark ? 0.16 : 0.1}"/>`;
    const c = proj(ctx, -gridW * 120, i * 120, 0);
    const d = proj(ctx, gridW * 120, i * 120, 0);
    grid += `<line x1="${nf(c[0])}" y1="${nf(c[1])}" x2="${nf(d[0])}" y2="${nf(d[1])}" stroke="${pal.grip}" stroke-width="1" opacity="${dark ? 0.16 : 0.1}"/>`;
  }
  s += `<g>${grid}</g>`;

  // 管道先画（在组件下面），节点按 x+y 排序保证遮挡关系正确
  const byDepth = [...nodes].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  let pipes = '';
  for (const l of links || []) {
    const a = nodeMap.get(l.from);
    const b = nodeMap.get(l.to);
    if (!a || !b) continue;
    if (l.rail) {
      // 梁两端各让出对方台面半径，否则会从楼群中间穿过去
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ra = (a.pad ?? 90) * 0.92;
      const rb = (b.pad ?? 90) * 0.92;
      const ax = a.x + (dx / len) * ra;
      const ay = a.y + (dy / len) * ra;
      const bx2 = b.x - (dx / len) * rb;
      const by2 = b.y - (dy / len) * rb;
      pipes += isoRail(ctx, [ax, ay], [bx2, by2], pal, { z: l.z ?? 26, width: l.width ?? 26, packets: l.packets ?? 4, phase: phaseNow, second: l.second, branch: l.branch });
    } else {
      pipes += pipe(ctx, a, b, pal, { width: l.width ?? 14, dashed: l.dashed, lift: l.lift ?? 26 });
      if (!l.dashed) pipes += packets(ctx, a, b, pal, seed + hashString(`${l.from}${l.to}`), { count: l.packets ?? 5, lift: l.lift ?? 26, size: 4, phase: phaseNow });
    }
  }
  s += pipes;
  for (const n of byDepth) s += isoNode(ctx, n, pal, { phase });

  if (cover) {
    // 封面文字在左，场景在右
    s += `<g>
      ${title ? `<text x="${W * 0.07}" y="${H * 0.34}" font-family="'Microsoft YaHei','PingFang SC',sans-serif" font-size="${title.size ?? 84}" font-weight="800" fill="${pal.title}" letter-spacing="2">${esc(title.text)}</text>` : ''}
      ${subtitle ? `<text x="${W * 0.07}" y="${H * 0.34 + 78}" font-family="'Microsoft YaHei','PingFang SC',sans-serif" font-size="34" fill="${pal.subtitle}" opacity="0.85">${esc(subtitle)}</text>` : ''}
    </g>`;
  }
  if (footer) {
    s += `<text x="${W * 0.08}" y="${H - 68}" font-family="'Microsoft YaHei','PingFang SC',sans-serif" font-size="22" fill="${pal.subtitle}" opacity="0.6">${esc(footer)}</text>`;
  }
  s += `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${pal.accent}" stroke-opacity="0.06" stroke-width="2"/>`;
  return s;
}

/** 默认场景：中心数据中台 + 六向组件（参考图里最常见的一张图） */
/* ─────────────── 建筑群 / 连续梁 / 语义图标（v2 场景件） ─────────────── */

function quad(p1, p2, p3, p4, fill, extra = '') {
  return `<polygon points="${nf(p1[0])},${nf(p1[1])} ${nf(p2[0])},${nf(p2[1])} ${nf(p3[0])},${nf(p3[1])} ${nf(p4[0])},${nf(p4[1])}" fill="${fill}" ${extra}/>`;
}

/**
 * 楼体：三个可见面 + 窗格。
 * 窗格是在"面上"按 uv 铺的，所以透视会自动对——这是它比贴图更可信的原因。
 */
export function isoTower(ctx, x, y, w, d, h, pal, opts = {}) {
  const body = opts.body ?? pal.accent;
  const dark = opts.dark;
  const cTop = mix(body, '#FFFFFF', dark ? 0.22 : 0.52);
  const cRight = mix(body, pal.deep, dark ? 0.3 : 0.42);
  const cLeft = mix(body, '#050B14', dark ? 0.5 : 0.6);
  const P = (px, py, pz) => proj(ctx, px, py, pz);
  let s = '';
  s += quad(P(x, y + d, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x, y + d, h), cLeft);
  s += quad(P(x + w, y, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x + w, y, h), cRight);
  s += quad(P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h), cTop);
  s += `<polyline points="${nf(P(x, y, h)[0])},${nf(P(x, y, h)[1])} ${nf(P(x + w, y, h)[0])},${nf(P(x + w, y, h)[1])} ${nf(P(x + w, y + d, h)[0])},${nf(P(x + w, y + d, h)[1])}" fill="none" stroke="${mix(cTop, '#FFFFFF', 0.5)}" stroke-width="1.6" opacity="0.75"/>`;
  const win = opts.window ?? mix(pal.accent, '#DFF3FF', dark ? 0.55 : 0.35);
  const cols = Math.max(2, Math.round(w / 26));
  const rows = Math.max(2, Math.round(h / 30));
  const gw = w / cols;
  const gh = h / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const on = ((r * 7 + c * 3 + (opts.seed ?? 1)) % 5) !== 0;
      if (!on) continue;
      const u0 = c * gw + gw * 0.22;
      const u1 = u0 + gw * 0.5;
      const v0 = r * gh + gh * 0.26;
      const v1 = v0 + gh * 0.42;
      const op = dark ? 0.85 : 0.55;
      s += quad(P(x + u0, y + d, v0), P(x + u1, y + d, v0), P(x + u1, y + d, v1), P(x + u0, y + d, v1), win, `opacity="${op}"`);
      s += quad(P(x + w, y + u0, v0), P(x + w, y + u1, v0), P(x + w, y + u1, v1), P(x + w, y + u0, v1), win, `opacity="${nf(op * 0.8)}"`);
    }
  }
  return s;
}

/** 建筑群：中心高、四周低，像一座"数字底座"的园区；主楼带信号塔 */
export function isoBuildings(ctx, x, y, pal, opts = {}) {
  const seed = opts.seed ?? 7;
  const rnd = mulberry32(seed);
  const base = opts.base ?? pal.accent;
  const plan = [
    [0, 0, 96, 96, 190],
    [-118, -30, 74, 74, 132],
    [116, -22, 70, 70, 118],
    [-72, 108, 62, 62, 96],
    [86, 116, 68, 68, 108],
    [-150, 76, 54, 54, 74],
    [166, 96, 52, 52, 66],
  ];
  const items = plan.map((p, i) => ({ p, i, k: p[0] + p[1] })).sort((a, b) => a.k - b.k);
  let s = '';
  for (const { p, i } of items) {
    const [bx, by, w, d, h] = p;
    const hh = h * (0.86 + rnd() * 0.28);
    s += isoTower(ctx, x + bx, y + by, w, d, hh, pal, {
      dark: opts.dark,
      body: mix(base, pal.surface, i === 0 ? 0.06 : 0.18 + (i % 3) * 0.06),
      seed: seed + i * 13,
    });
    if (i === 0) {
      const top = proj(ctx, x + bx + w / 2, y + by + d / 2, hh);
      s += `<line x1="${nf(top[0])}" y1="${nf(top[1])}" x2="${nf(top[0])}" y2="${nf(top[1] - 46)}" stroke="${pal.accent}" stroke-width="2.4" opacity="0.8"/>`;
      s += `<circle cx="${nf(top[0])}" cy="${nf(top[1] - 48)}" r="4.5" fill="${mix(pal.accent, '#FFFFFF', 0.5)}"/>`;
      s += `<circle cx="${nf(top[0])}" cy="${nf(top[1] - 48)}" r="12" fill="${pal.accent}" opacity="0.28" filter="url(#isoSoft)"/>`;
    }
  }
  // 两栋楼的屋顶设备箱：让天际线有细节
  [[0, 0, 96, 96, 190], [116, -22, 70, 70, 118]].forEach(([bx, by, w, d, h], i) => {
    if (i === 0) return;
    const rw = w * 0.42;
    s += isoTower(ctx, x + bx + w * 0.28, y + by + d * 0.28, rw, rw, 16, pal, { dark: opts.dark, body: mix(base, pal.surface, 0.3), seed: 3 });
  });
  return s;
}

/**
 * 连续梁：高架数据通道。屏幕空间里把中轴偏移出厚度，画顶面/侧面 + 桥墩，
 * 比"一条粗线"更像工程图；数据包沿它流动。
 */
export function isoRail(ctx, a, b, pal, opts = {}) {
  const z = opts.z ?? 34;
  const bw = opts.width ?? 24;
  const A = proj(ctx, a[0], a[1], z);
  const B = proj(ctx, b[0], b[1], z);
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (bw / 2);
  const ny = (dx / len) * (bw / 2);
  const hh = opts.height ?? 14;
  const cTop = mix(pal.accent, '#FFFFFF', 0.28);
  const cSide = mix(pal.accent, pal.deep, 0.45);
  let s = '';
  if (opts.pillars !== false) {
    const n = Math.max(2, Math.round(len / 150));
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const px = A[0] + dx * t;
      const py = A[1] + dy * t;
      s += `<polygon points="${nf(px - 5)},${nf(py + 4)} ${nf(px + 5)},${nf(py + 4)} ${nf(px + 5)},${nf(py + hh + 10)} ${nf(px - 5)},${nf(py + hh + 10)}" fill="${mix(pal.deep, pal.accent, 0.22)}" opacity="0.85"/>`;
    }
  }
  s += `<polygon points="${nf(A[0] - nx)},${nf(A[1] - ny + hh)} ${nf(B[0] - nx)},${nf(B[1] - ny + hh)} ${nf(B[0] + nx)},${nf(B[1] + ny + hh)} ${nf(A[0] + nx)},${nf(A[1] + ny + hh)}" fill="${cSide}" opacity="0.9"/>`;
  s += `<polygon points="${nf(A[0] - nx)},${nf(A[1] - ny)} ${nf(B[0] - nx)},${nf(B[1] - ny)} ${nf(B[0] - nx)},${nf(B[1] - ny + hh)} ${nf(A[0] - nx)},${nf(A[1] - ny + hh)}" fill="${mix(cSide, '#000000', 0.2)}" opacity="0.8"/>`;
  s += `<polygon points="${nf(A[0] - nx)},${nf(A[1] - ny)} ${nf(B[0] - nx)},${nf(B[1] - ny)} ${nf(B[0] + nx)},${nf(B[1] + ny)} ${nf(A[0] + nx)},${nf(A[1] + ny)}" fill="${cTop}" opacity="0.95"/>`;
  s += `<line x1="${nf(A[0])}" y1="${nf(A[1])}" x2="${nf(B[0])}" y2="${nf(B[1])}" stroke="${mix(pal.accent, '#FFFFFF', 0.6)}" stroke-width="1.4" opacity="0.55" stroke-dasharray="10 12"/>`;
  // 两端落柱：梁不能悬空断掉，要"接进"台面
  if (opts.drops !== false) {
    const dropH = z;
    [[A, -1], [B, 1]].forEach(([P]) => {
      s += `<polygon points="${nf(P[0] - 7)},${nf(P[1] + hh)} ${nf(P[0] + 7)},${nf(P[1] + hh)} ${nf(P[0] + 7)},${nf(P[1] + hh + dropH * 0.92)} ${nf(P[0] - 7)},${nf(P[1] + hh + dropH * 0.92)}" fill="${mix(pal.deep, pal.accent, 0.3)}" opacity="0.55"/>`;
    });
  }
  // 双层：上层再画一条更窄的梁（同一走向，抬高 gap），两端用短柱连回下层
  if (opts.second) {
    const gz = opts.second.z ?? 46;
    // 上层要横向错开一点，否则两条梁在屏幕里只差一条竖线，读不出"上下两层"
    const lox = (-dy / len) * bw * 1.05;
    const loy = (dx / len) * bw * 1.05;
    const A2 = proj(ctx, a[0], a[1], z + gz);
    const B2 = proj(ctx, b[0], b[1], z + gz);
    A2[0] += lox; A2[1] += loy; B2[0] += lox; B2[1] += loy;
    const bw2 = bw * 0.62;
    const nx2 = (-dy / len) * (bw2 / 2);
    const ny2 = (dx / len) * (bw2 / 2);
    const hh2 = hh * 0.7;
    s += `<polygon points="${nf(A2[0] - nx2)},${nf(A2[1] - ny2 + hh2)} ${nf(B2[0] - nx2)},${nf(B2[1] - ny2 + hh2)} ${nf(B2[0] + nx2)},${nf(B2[1] + ny2 + hh2)} ${nf(A2[0] + nx2)},${nf(A2[1] + ny2 + hh2)}" fill="${mix(cSide, '#000000', 0.12)}" opacity="0.85"/>`;
    s += `<polygon points="${nf(A2[0] - nx2)},${nf(A2[1] - ny2)} ${nf(B2[0] - nx2)},${nf(B2[1] - ny2)} ${nf(B2[0] + nx2)},${nf(B2[1] + ny2)} ${nf(A2[0] + nx2)},${nf(A2[1] + ny2)}" fill="${cTop}" opacity="0.95"/>`;
    // 短柱：把上层"架"在下层上
    const stubs = Math.max(2, Math.round(len / 180));
    for (let i = 0; i <= stubs; i += 1) {
      const t = i / stubs;
      const px = A[0] + dx * t;
      const py = A[1] + dy * t;
      s += `<polygon points="${nf(px - 4)},${nf(py)} ${nf(px + 4)},${nf(py)} ${nf(px + 4)},${nf(py - gz)} ${nf(px - 4)},${nf(py - gz)}" fill="${mix(pal.deep, pal.accent, 0.32)}" opacity="0.8"/>`;
    }
  }

  // 分叉：从主干某点弯出一个支路（Y 形），用二次曲线采样成条带
  if (opts.branch) {
    const { at = 0.55, to, z: bz = z, width: bwd = bw * 0.72 } = opts.branch;
    const P0 = [A[0] + dx * at, A[1] + dy * at];
    const P2 = proj(ctx, to[0], to[1], bz);
    const P1 = [P0[0] + (P2[0] - P0[0]) * 0.45, P0[1] + (P2[1] - P0[1]) * 0.45 - 26];
    const seg = 14;
    const pts = [];
    for (let i = 0; i <= seg; i += 1) {
      const t = i / seg;
      const u = 1 - t;
      pts.push([u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]]);
    }
    const quads = [];
    for (let i = 0; i < seg; i += 1) {
      const p = pts[i];
      const q = pts[i + 1];
      const ex = q[0] - p[0];
      const ey = q[1] - p[1];
      const el = Math.hypot(ex, ey) || 1;
      const ox = (-ey / el) * (bwd / 2);
      const oy = (ex / el) * (bwd / 2);
      quads.push(`<polygon points="${nf(p[0] - ox)},${nf(p[1] - oy)} ${nf(q[0] - ox)},${nf(q[1] - oy)} ${nf(q[0] + ox)},${nf(q[1] + oy)} ${nf(p[0] + ox)},${nf(p[1] + oy)}" fill="${cTop}" opacity="0.92"/>`);
      quads.push(`<polygon points="${nf(p[0] - ox)},${nf(p[1] - oy + hh * 0.8)} ${nf(q[0] - ox)},${nf(q[1] - oy + hh * 0.8)} ${nf(q[0] - ox)},${nf(q[1] - oy)} ${nf(p[0] - ox)},${nf(p[1] - oy)}" fill="${mix(cSide, '#000000', 0.16)}" opacity="0.8"/>`);
    }
    s += quads.join('');
    s += `<polygon points="${nf(P2[0] - 6)},${nf(P2[1])} ${nf(P2[0] + 6)},${nf(P2[1])} ${nf(P2[0] + 6)},${nf(P2[1] + bz * 0.9)} ${nf(P2[0] - 6)},${nf(P2[1] + bz * 0.9)}" fill="${mix(pal.deep, pal.accent, 0.3)}" opacity="0.55"/>`;
  }

  const np = opts.packets ?? 4;
  for (let i = 0; i < np; i += 1) {
    const t = ((i / np) + (opts.phase ?? 0)) % 1;
    const px = A[0] + dx * t;
    const py = A[1] + dy * t - 2;
    s += `<circle cx="${nf(px)}" cy="${nf(py)}" r="9" fill="${pal.accent}" opacity="0.22"/>`;
    s += `<circle cx="${nf(px)}" cy="${nf(py)}" r="3.4" fill="${mix(pal.accent, '#FFFFFF', 0.7)}"/>`;
  }
  return s;
}

/** 语义图标：立在台面上的小牌子（盾牌/摄像头/服务器/云/雷达/人脸） */
export function isoBadge(x, y, kind, pal, opts = {}) {
  const w = opts.w ?? 86;
  const h = opts.h ?? 86;
  const y0 = y - h / 2 - (opts.lift ?? 26);
  const bg = mix(pal.surface, pal.accent, 0.16);
  const fg = mix(pal.accent, '#FFFFFF', 0.35);
  let g = '';
  switch (kind) {
    case 'shield':
      g = `<path d="M0,-18 L15,-11 V3 C15,13 7,18 0,21 C-7,18 -15,13 -15,3 V-11 Z" fill="none" stroke="${fg}" stroke-width="2.4"/>`;
      break;
    case 'camera':
      g = `<rect x="-14" y="-10" width="24" height="14" rx="3" fill="none" stroke="${fg}" stroke-width="2.2"/><circle cx="-2" cy="-3" r="4" fill="${fg}"/><path d="M10,-6 L20,-10 L20,4 L10,0 Z" fill="none" stroke="${fg}" stroke-width="2"/><path d="M0,4 V14 M-6,14 H6" stroke="${fg}" stroke-width="2.2"/>`;
      break;
    case 'server':
      g = `<rect x="-16" y="-16" width="32" height="32" rx="4" fill="none" stroke="${fg}" stroke-width="2.2"/><path d="M-10,-8 H10 M-10,-1 H10 M-10,6 H10" stroke="${fg}" stroke-width="2.2"/>`;
      break;
    case 'cloud':
      g = `<path d="M-16,6 A9,9 0 0 1 -8,-4 A11,11 0 0 1 10,-6 A8,8 0 0 1 16,6 Z" fill="none" stroke="${fg}" stroke-width="2.2"/>`;
      break;
    case 'radar':
      g = `<circle cx="0" cy="2" r="14" fill="none" stroke="${fg}" stroke-width="2"/><circle cx="0" cy="2" r="7" fill="none" stroke="${fg}" stroke-width="1.6" opacity="0.7"/><path d="M0,2 L11,-8" stroke="${fg}" stroke-width="2.2"/><circle cx="0" cy="2" r="2.4" fill="${fg}"/>`;
      break;
    case 'face':
      g = `<rect x="-13" y="-15" width="26" height="30" rx="6" fill="none" stroke="${fg}" stroke-width="2.2"/><path d="M-7,-4 H-3 M3,-4 H7 M-6,7 Q0,11 6,7" stroke="${fg}" stroke-width="2.2" fill="none"/>`;
      break;
    default:
      g = `<circle cx="0" cy="0" r="12" fill="none" stroke="${fg}" stroke-width="2.2"/>`;
  }
  return `<g>
    <ellipse cx="${nf(x)}" cy="${nf(y + 6)}" rx="${nf(w * 0.44)}" ry="9" fill="${pal.deep}" opacity="0.22" filter="url(#isoSoft)"/>
    <rect x="${nf(x - w / 2)}" y="${nf(y0)}" width="${w}" height="${h}" rx="18" fill="${bg}" stroke="${mix(pal.accent, '#FFFFFF', 0.25)}" stroke-opacity="0.55"/>
    <rect x="${nf(x - w / 2)}" y="${nf(y0)}" width="${w}" height="3" rx="1.5" fill="${mix(pal.accent, '#FFFFFF', 0.5)}" opacity="0.8"/>
    <g transform="translate(${nf(x)} ${nf(y0 + h / 2)})" opacity="0.95">${g}</g>
  </g>`;
}

export function defaultScene(kind = 'gov', pal) {
  if (kind === 'gov') {
    return {
      nodes: [
        { id: 'core', x: 0, y: 0, kind: 'cluster', label: '数据中台', sub: '统一接入 · 治理 · 服务', pad: 168, big: true, glow: 1.1, seed: 9, lift: 0 },
        { id: 'cam', x: -330, y: -250, icon: 'camera', label: '感知前端', sub: '视频 · 物联 · 卡口', pad: 78, labelUp: true },
        { id: 'net', x: -196, y: -402, icon: 'cloud', label: '视频专网', sub: '边界 · 分流', pad: 66 },
        { id: 'sec', x: 330, y: -240, icon: 'shield', label: '安全防护', sub: '边界 · 审计 · 加密', pad: 78 },
        { id: 'db', x: -330, y: 250, icon: 'server', label: '数据仓库', sub: '主数据 · 主题库', pad: 78 },
        { id: 'cmd', x: 330, y: 250, icon: 'radar', label: '指挥调度', sub: '态势 · 预案 · 联动', pad: 78 },
      ],
      links: [
        { from: 'cam', to: 'core', rail: true, z: 58, width: 26, packets: 4, second: { z: 44 }, branch: { at: 0.42, to: [-196, -402], width: 15 } },
        { from: 'sec', to: 'core', rail: true, z: 58, width: 26, packets: 3, second: { z: 44 } },
        { from: 'db', to: 'core', rail: true, z: 62, width: 28, packets: 4 },
        { from: 'core', to: 'cmd', rail: true, z: 62, width: 28, packets: 3 },
        { from: 'cmd', to: 'cam', dashed: true, width: 10, lift: 10 },
      ],
    };
  }
  return { nodes: [], links: [] };
}

/** 章节页：大号章节码 + 标题 + 本章三件事 */
export function isoSection({ card, pal, text, seed = 1 }) {
  const n = String(text?.sectionNo ?? '01').padStart(2, '0');
  const items = (text?.items || []).slice(0, 3);
  let s = `<rect width="${W}" height="${H}" fill="${pal.bg}"/>`;
  s += `<ellipse cx="${W * 0.72}" cy="${H * 0.42}" rx="${W * 0.3}" ry="${H * 0.34}" fill="${pal.accent}" opacity="0.07" filter="url(#isoSoftBg)"/>`;
  s += `<text x="${W * 0.08}" y="${H * 0.44}" font-family="'Microsoft YaHei',sans-serif" font-size="300" font-weight="800" fill="${pal.accent}" opacity="0.1">${n}</text>`;
  s += `<rect x="${W * 0.08}" y="${H * 0.47}" width="120" height="8" fill="${pal.accent}"/>`;
  s += `<text x="${W * 0.08}" y="${H * 0.56}" font-family="'Microsoft YaHei',sans-serif" font-size="76" font-weight="800" fill="${pal.title}">${esc(text?.title || '')}</text>`;
  items.forEach((it, i) => {
    const y = H * 0.66 + i * 78;
    s += `<text x="${W * 0.08}" y="${y}" font-family="'JetBrains Mono',monospace" font-size="24" fill="${pal.accent}">${String(i + 1).padStart(2, '0')}</text>`;
    s += `<text x="${W * 0.08 + 62}" y="${y}" font-family="'Microsoft YaHei',sans-serif" font-size="30" fill="${pal.label}">${esc(it)}</text>`;
    s += `<line x1="${W * 0.08}" y1="${y + 26}" x2="${W * 0.42}" y2="${y + 26}" stroke="${pal.accent}" stroke-width="1" opacity="0.25"/>`;
  });
  return s;
}

/** 内容页：左栏三条要点 + 右侧等距场景（参考图里"一份规划要回答四件事"那种） */
export function isoContent({ card, pal, text, seed = 1 }) {
  const sc = defaultScene(card?.scene || 'gov');
  const items = (text?.items || []).slice(0, 4);
  let s = `<rect width="${W}" height="${H}" fill="${pal.bg}"/>`;
  s += `<text x="${W * 0.06}" y="${120}" font-family="'JetBrains Mono',monospace" font-size="22" letter-spacing="6" fill="${pal.accent}">${esc(text?.eyebrow || 'ARCHITECTURE')}</text>`;
  s += `<text x="${W * 0.06}" y="${200}" font-family="'Microsoft YaHei',sans-serif" font-size="60" font-weight="800" fill="${pal.title}">${esc(text?.title || '')}</text>`;
  if (text?.subtitle) s += `<text x="${W * 0.06}" y="252" font-family="'Microsoft YaHei',sans-serif" font-size="26" fill="${pal.subtitle}" opacity="0.8">${esc(text.subtitle)}</text>`;
  // 左栏：编号 + 标题 + 一句说明
  items.forEach((it, i) => {
    const y = 360 + i * 132;
    s += `<circle cx="${W * 0.075}" cy="${y - 10}" r="20" fill="none" stroke="${pal.accent}" stroke-width="1.6" opacity="0.6"/>`;
    s += `<text x="${W * 0.075}" y="${y - 2}" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="18" fill="${pal.accent}">${i + 1}</text>`;
    s += `<text x="${W * 0.11}" y="${y}" font-family="'Microsoft YaHei',sans-serif" font-size="34" font-weight="600" fill="${pal.title}">${esc(it.title || it)}</text>`;
    const note = (text?.itemNotes || [])[i];
    if (note) s += `<text x="${W * 0.11}" y="${y + 40}" font-family="'Microsoft YaHei',sans-serif" font-size="21" fill="${pal.subtitle}" opacity="0.72">${esc(note)}</text>`;
    if (i < items.length - 1) s += `<line x1="${W * 0.072}" y1="${y + 58}" x2="${W * 0.072}" y2="${y + 112}" stroke="${pal.accent}" stroke-width="1.4" opacity="0.3"/>`;
  });
  const scene = isoScene({ card: { ...card, isoScale: 0.74 }, pal, seed, nodes: sc.nodes, links: sc.links, cover: false });
  // 只取场景主体（去掉它的整页底色），叠到右半区
  const body = scene.replace(`<rect width="${W}" height="${H}" fill="url(#isoBg)"/>`, '');
  s += `<g>${body}</g>`;
  // 左缘渐隐：让场景自然溶进页面，而不是一条硬边
  s += `<rect x="${W * 0.44}" y="200" width="200" height="${H - 260}" fill="url(#isoFade)" opacity="0.85"/>`;
  if (text?.insight) {
    s += `<rect x="${W * 0.06}" y="${H - 168}" width="${W * 0.88}" height="76" rx="10" fill="${pal.accent}" opacity="0.1"/>`;
    s += `<rect x="${W * 0.06}" y="${H - 168}" width="6" height="76" fill="${pal.accent}"/>`;
    s += `<text x="${W * 0.06 + 26}" y="${H - 168 + 48}" font-family="'Microsoft YaHei',sans-serif" font-size="24" fill="${pal.label}">${esc(text.insight)}</text>`;
  }
  return s;
}

/** 数据页：三指标 + 场景缩略 + 结论 */
export function isoData({ card, pal, text, seed = 1 }) {
  const sc = defaultScene(card?.scene || 'gov');
  const metrics = (text?.metrics && text.metrics.length) ? text.metrics.slice(0, 3)
    : [{ value: '3', label: '层架构' }, { value: '6', label: '类组件' }, { value: '1', label: '张蓝图' }];
  let s = `<rect width="${W}" height="${H}" fill="${pal.bg}"/>`;
  s += `<text x="${W * 0.06}" y="120" font-family="'JetBrains Mono',monospace" font-size="22" letter-spacing="6" fill="${pal.accent}">DATA / 证据</text>`;
  s += `<text x="${W * 0.06}" y="200" font-family="'Microsoft YaHei',sans-serif" font-size="60" font-weight="800" fill="${pal.title}">${esc(text?.title || '')}</text>`;
  metrics.forEach((m, i) => {
    const x = W * 0.06 + i * W * 0.2;
    s += `<rect x="${x}" y="262" width="6" height="104" fill="${pal.accent}" opacity="${i === 0 ? 1 : 0.45}"/>`;
    s += `<text x="${x + 24}" y="332" font-family="'Microsoft YaHei',sans-serif" font-size="64" font-weight="800" fill="${i === 0 ? pal.accent : pal.title}">${esc(m.value)}</text>`;
    s += `<text x="${x + 26}" y="368" font-family="'Microsoft YaHei',sans-serif" font-size="22" fill="${pal.subtitle}" opacity="0.8">${esc(m.label || '')}</text>`;
  });
  const scene = isoScene({ card, pal, seed, nodes: sc.nodes, links: sc.links, cover: false });
  const body = scene.replace(`<rect width="${W}" height="${H}" fill="url(#isoBg)"/>`, '');
  s += `<g opacity="0.92">${body}</g>`;
  s += `<rect x="0" y="0" width="${W}" height="260" fill="url(#isoFadeTop)"/>`;
  if (text?.insight) {
    s += `<rect x="${W * 0.06}" y="${H - 150}" width="${W * 0.88}" height="72" rx="10" fill="${pal.accent}" opacity="0.1"/>`;
    s += `<rect x="${W * 0.06}" y="${H - 150}" width="6" height="72" fill="${pal.accent}"/>`;
    s += `<text x="${W * 0.06 + 26}" y="${H - 150 + 46}" font-family="'Microsoft YaHei',sans-serif" font-size="24" fill="${pal.label}">${esc(text.insight)}</text>`;
  }
  return s;
}

/** 成套四页 */
export function composeIsoSet({ card, pal, seed = 1, text = {}, archetypes = ['cover', 'section', 'content', 'data'] }) {
  const defs = `<defs>
    <filter id="isoSoftBg" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="60"/></filter>
    <clipPath id="isoClip"><rect x="${W * 0.36}" y="240" width="${W * 0.62}" height="${H - 300}"/></clipPath>
  </defs>`;
  const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isoDefs()}${defs}${body}</svg>`;
  const sc = defaultScene(card?.scene || 'gov');
  return archetypes.map((a) => {
    let body = '';
    if (a === 'cover') {
      body = isoScene({ card, pal, seed, nodes: sc.nodes, links: sc.links, cover: true,
        title: { text: text.title || '' }, subtitle: text.subtitle, footer: text.footer });
      body += `<text x="${W * 0.07}" y="${H * 0.2}" font-family="'JetBrains Mono',monospace" font-size="24" letter-spacing="8" fill="${pal.accent}">${esc(text.eyebrow || 'TOP-LEVEL DESIGN')}</text>`;
    } else if (a === 'section') body = isoSection({ card, pal, text, seed });
    else if (a === 'content') body = isoContent({ card, pal, text, seed });
    else body = isoData({ card, pal, text, seed });
    return { archetype: a, svg: wrap(body) };
  });
}



/**
 * 动效帧：同一套场景按 phase 采样。
 * 不写 SMIL/CSS 动画——静态栅格（PNG/GIF/pptx）吃不到；逐帧生成才能统一到所有产物。
 */
export function composeIsoFrames({ card, pal, seed = 1, text = {}, frames = 12 }) {
  // 传进来的可能是通用色板（bg0/ink/acc），必须先适配，否则 mix(undefined) 会产出纯黑
  pal = pal?.surface ? pal : isoPalette(pal);
  const defs = `<defs>
    <filter id="isoSoftBg" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="60"/></filter>
  </defs>`;
  const sc = defaultScene(card?.scene || 'gov');
  const out = [];
  for (let i = 0; i < frames; i += 1) {
    const phase = i / frames;
    let body = isoScene({ card, pal, seed, nodes: sc.nodes, links: sc.links, cover: true, phase,
      title: { text: text.title || '' }, subtitle: text.subtitle, footer: text.footer });
    body += `<text x="${W * 0.07}" y="${H * 0.2}" font-family="'JetBrains Mono',monospace" font-size="24" letter-spacing="8" fill="${pal.accent}">${esc(text.eyebrow || 'TOP-LEVEL DESIGN')}</text>`;
    out.push({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isoDefs()}${defs}${body}</svg>`, phase });
  }
  return out;
}

/** 把通用色板（bg0/bg1/ink/sub/acc...）适配成 iso 引擎用的语义色 */
export function isoPalette(pal) {
  const bg = pal?.bg0 || '#F5F7FA';
  const ink = pal?.ink || '#002B5B';
  return {
    bg,
    surface: pal?.bg1 || '#FFFFFF',
    deep: mix(ink, '#000000', 0.28),
    accent: pal?.acc || '#00A8FF',
    warn: pal?.acc2 || '#D32F2F',
    title: ink,
    subtitle: pal?.sub || '#1A2B4C',
    label: pal?.sub || '#0E2A47',
    grip: mix(pal?.sub || '#1A2B4C', '#FFFFFF', 0.62),
    halo: bg,
    dark: Boolean(pal?.dark),
  };
}
