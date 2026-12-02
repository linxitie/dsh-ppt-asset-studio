/**
 * 高定工坊（atelier）：v3 引擎专用的材质与母题工具箱
 *
 * 为什么单独开一层：v1/v2 的问题不在"有没有装饰"，而在装饰的**做工**——
 * 大团高斯模糊、纯圆弧山、均匀网点，放大看都是"几何拼接"。
 * 参考图（图四~十一）之所以高级，靠的是四件事：
 *   1) 材质：纸纤维、水彩晕染、印刷网点、撕纸毛边——每一层都有真实介质的边界；
 *   2) 层次：底色 → 大面积淡染 → 焦点图形 → 细节（毛边/飞白/投影）→ 文字；
 *   3) 留白与对位：主视觉永远压在一个明确的位置上，文字区敢空；
 *   4) 家具：细线、印章、页码、双语小标、胶带、贴纸——这些"小东西"才像人做的稿子。
 *
 * 这一层只出"零件"，版式在 v3.js 里组装；零件全部确定性（传 seed 出同一张图）。
 */
import { W, H, esc, nf, mix, mulberry32, isCJK } from './compose.js';

export { W, H, esc, nf, mix, mulberry32 };

/* ───────────────────────── 字体 ───────────────────────── */

export const F = {
  sans: "'Microsoft YaHei','PingFang SC','Noto Sans SC','Source Han Sans SC',system-ui,sans-serif",
  serif: "'Noto Serif SC','Source Han Serif SC','Songti SC','SimSun',serif",
  hand: "'LXGW WenKai','Kaiti SC','KaiTi','STKaiti','Segoe Print',cursive",
  mono: "'JetBrains Mono','Cascadia Mono','Consolas',monospace",
  black: "'Microsoft YaHei','PingFang SC','Noto Sans SC',system-ui,sans-serif",
};

/* ───────────────────────── 基础 defs ───────────────────────── */

/**
 * 通用滤镜与图案。
 * 注意 id 全部带 v3 前缀：一张 SVG 里可能同时用到 v1/v2/v3 的零件，避免互相覆盖。
 */
export function atelierDefs(pal, { paperGrad = true } = {}) {
  return `<defs>
    <!-- 纸纤维：正片叠底，只加"颗粒"不改颜色 -->
    <filter id="v3fib" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="4" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.40  0 0 0 0 0.35  0 0 0 0.62 0"/>
    </filter>
    <!-- 粗颗粒（水彩纸/牛皮纸） -->
    <filter id="v3fibCoarse" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.34" numOctaves="3" seed="19" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.38  0 0 0 0 0.36  0 0 0 0 0.31  0 0 0 0.5 0"/>
    </filter>
    <!-- 水彩边缘：位移 + 轻微模糊，让色块边界"洇"出去 -->
    <filter id="v3wc" x="-15%" y="-15%" width="130%" height="130%">
      <feTurbulence type="fractalNoise" baseFrequency="0.011 0.015" numOctaves="4" seed="23" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="30" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.1"/>
    </filter>
    <!-- 湿边：位移更大，用于水痕/晕边 -->
    <filter id="v3wcEdge" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="5" seed="41" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <!-- 撕纸毛边 -->
    <filter id="v3torn" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.045 0.06" numOctaves="4" seed="13" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <!-- 蜡笔/铅笔：位移 + 极轻噪点，儿童手绘的边不是矢量直线 -->
    <filter id="v3crayon" x="-12%" y="-12%" width="124%" height="124%">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="31" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="4.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.35"/>
    </filter>
    <filter id="v3soft6"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="v3soft12"><feGaussianBlur stdDeviation="12"/></filter>
    <filter id="v3soft30"><feGaussianBlur stdDeviation="30"/></filter>
    <filter id="v3soft70"><feGaussianBlur stdDeviation="70"/></filter>
    <!-- textures.js 的旧名（brushMountains / inkSplatter 里引用）；与 v3soft* 等价，缺了会让墨线变成硬描边 -->
    <filter id="soft6"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="soft14"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="soft30"><feGaussianBlur stdDeviation="30"/></filter>
    <filter id="soft70"><feGaussianBlur stdDeviation="70"/></filter>
    <!-- 卡片投影：只压一层淡影，不做发光 -->
    <filter id="v3card" x="-25%" y="-25%" width="150%" height="160%">
      <feDropShadow dx="0" dy="18" stdDeviation="26" flood-color="#1A2230" flood-opacity="0.16"/>
    </filter>
    <filter id="v3cardSoft" x="-25%" y="-25%" width="150%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#1A2230" flood-opacity="0.12"/>
    </filter>
    <!-- 文字投影：dy 大、blur 大、透明度低，绝不用 glow -->
    <filter id="v3title" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.30"/>
    </filter>
    ${paperGrad
      ? `<linearGradient id="v3paper" x1="0" y1="0" x2="0.75" y2="1">
          <stop offset="0" stop-color="${pal.bg0}"/>
          <stop offset="0.55" stop-color="${mix(pal.bg0, pal.bg1, 0.55)}"/>
          <stop offset="1" stop-color="${pal.bg1}"/>
        </linearGradient>
        <radialGradient id="v3light" cx="0.22" cy="0.12" r="0.9">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.55"/>
          <stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.14"/>
          <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
        </radialGradient>`
      : ''}
    <radialGradient id="v3vig" cx="0.5" cy="0.46" r="0.78">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.20"/>
    </radialGradient>
    <pattern id="v3dots" width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r="1.5" fill="${pal.acc}" opacity="0.5"/>
    </pattern>
    <pattern id="v3grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56,0 H0 V56" fill="none" stroke="${pal.acc}" stroke-width="0.8" opacity="0.16"/>
    </pattern>
    <pattern id="v3lineH" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="${pal.ink}" stroke-width="1.2" opacity="0.12"/>
    </pattern>
  </defs>`;
}

/* ───────────────────────── 画布 ───────────────────────── */

/**
 * 纸面：底色渐变 + 左上柔光 + 极淡色晕 + 纤维 + 四角压暗。
 * 色晕只用 radialGradient（没有硬边），透明度 ≤0.16——这是"光"而不是"泡泡"。
 */
export function paperPage({ pal, rnd, grain = 0.42, light = 0.7, tone = 'warm' }) {
  const tints = tone === 'warm' ? [pal.acc, pal.acc2] : [pal.acc2, pal.acc];
  let s = `<rect width="${W}" height="${H}" fill="url(#v3paper)"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#v3light)" opacity="${nf(light)}"/>`;
  // 三团极淡的色晕：位置贴边角，读作"纸吸了颜色"，不是圆。
  // 色晕圆心故意压在画布外：只有边缘被"染"到，中间保持干净，读作光而不是泡泡
  const spots = [
    [-W * 0.06 + rnd() * W * 0.1, H * (0.02 + rnd() * 0.08), W * 0.4, tints[0], 0.13],
    [W * (1.02 + rnd() * 0.06), H * (0.3 + rnd() * 0.14), W * 0.32, tints[1], 0.1],
    [W * (0.42 + rnd() * 0.2), H * (1.06 + rnd() * 0.04), W * 0.46, tints[0], 0.09],
  ];
  spots.forEach(([cx, cy, r, c, o], i) => {
    s += `<ellipse cx="${nf(cx)}" cy="${nf(cy)}" rx="${nf(r)}" ry="${nf(r * 0.72)}" fill="${c}" opacity="${nf(o)}" filter="url(#v3soft70)"/>`;
  });
  s += `<rect width="${W}" height="${H}" filter="url(#v3fib)" opacity="${nf(grain)}" style="mix-blend-mode:multiply"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#v3vig)"/>`;
  return s;
}

/** 深色画布：给波普/科幻/夜场用，暗部不许死黑，要有两团彩色反光 */
export function nightPage({ pal, rnd, glow = 0.5 }) {
  let s = `<rect width="${W}" height="${H}" fill="${pal.bg2}"/>`;
  s += `<ellipse cx="${nf(W * 0.7)}" cy="${nf(H * 0.24)}" rx="${nf(W * 0.34)}" ry="${nf(H * 0.32)}" fill="${pal.acc}" opacity="${nf(0.18 * glow)}" filter="url(#v3soft70)"/>`;
  s += `<ellipse cx="${nf(W * 0.16)}" cy="${nf(H * 0.86)}" rx="${nf(W * 0.3)}" ry="${nf(H * 0.26)}" fill="${pal.acc2}" opacity="${nf(0.14 * glow)}" filter="url(#v3soft70)"/>`;
  s += `<rect width="${W}" height="${H}" filter="url(#v3fib)" opacity="0.22" style="mix-blend-mode:overlay"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#v3vig)" opacity="1.4"/>`;
  return s;
}

/* ───────────────────────── 水彩 ───────────────────────── */

/**
 * 水彩块：三层叠加才像水彩——
 *   1) 淡染层（大面积，30 位移，低透明度）
 *   2) 主色层（略小，透明度高一点）
 *   3) 湿边（同一路径描边 + 大位移，只留边缘的一圈深色）
 */
export function watercolorBlob({ cx, cy, rx, ry, color, seed = 1, opacity = 0.5, rotate = 0 }) {
  const rnd = mulberry32(seed);
  const pts = [];
  const n = 12;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.78 + rnd() * 0.34;
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]);
  }
  const path = pts
    .map(([x, y], i) => {
      const nx = pts[(i + 1) % n];
      const mx = (x + nx[0]) / 2;
      const my = (y + nx[1]) / 2;
      return `${i === 0 ? 'M' : 'Q'}${nf(cx + mx + (rnd() - 0.5) * 18)},${nf(cy + my + (rnd() - 0.5) * 18)} ${nf(cx + nx[0])},${nf(cy + nx[1])}`;
    })
    .join(' ');
  // 渐变让中心接近透明：水彩是"边上色、中间薄"，一坨均匀色块就会像贴纸
  const gid = `wcg${Math.round(cx)}${Math.round(cy)}${seed}`;
  let s = `<g transform="rotate(${nf(rotate)} ${nf(cx)} ${nf(cy)})">`;
  s += `<defs><radialGradient id="${gid}" cx="0.42" cy="0.38" r="0.72">
      <stop offset="0" stop-color="${mix(color, '#FFFFFF', 0.55)}" stop-opacity="${nf(opacity * 0.55)}"/>
      <stop offset="0.62" stop-color="${color}" stop-opacity="${nf(opacity * 0.8)}"/>
      <stop offset="1" stop-color="${color}" stop-opacity="${nf(opacity)}"/>
    </radialGradient></defs>`;
  s += `<path d="${path}Z" fill="${color}" opacity="${nf(opacity * 0.34)}" filter="url(#v3wcEdge)"/>`;
  s += `<path d="${path}Z" fill="url(#${gid})" opacity="0.95" filter="url(#v3wc)"/>`;
  s += `<path d="${path}Z" fill="none" stroke="${mix(color, '#FFFFFF', 0.22)}" stroke-width="9" opacity="${nf(opacity * 0.28)}" filter="url(#v3wcEdge)"/>`;
  s += `<path d="${path}Z" fill="none" stroke="${mix(color, '#FFFFFF', 0.55)}" stroke-width="1.8" opacity="${nf(opacity * 0.45)}" filter="url(#v3wc)"/>`;
  s += '</g>';
  return s;
}

/* ───────────────────────── 植物 ───────────────────────── */

/** 单片叶：杏仁形 + 中脉，两端收尖才像叶子 */
function leafShape(len, wid, fill, stroke, opacity = 1) {
  const d = `M0,0 C${nf(len * 0.3)},${nf(-wid)} ${nf(len * 0.72)},${nf(-wid * 0.82)} ${nf(len)},0 C${nf(len * 0.72)},${nf(wid * 0.82)} ${nf(len * 0.3)},${nf(wid)} 0,0 Z`;
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-opacity="0.55" opacity="${nf(opacity)}"/><path d="M${nf(len * 0.12)},0 Q${nf(len * 0.5)},${nf(-wid * 0.12)} ${nf(len * 0.9)},0" fill="none" stroke="${stroke}" stroke-width="1.1" stroke-opacity="0.35"/>`;
}

/**
 * 一枝植物：主干（贝塞尔弯）+ 对生叶 + 可选花。
 * 这是"小清新/教育"系列的主视觉零件：参考图里几乎每页角落都有一枝。
 */
export function botanicalSprig({ x, y, len = 460, angle = -58, pal, seed = 3, leaves = 9, flowers = 2, scale = 1, flip = false, tone = 0 }) {
  const rnd = mulberry32(seed);
  const greens = [
    mix(pal.acc, '#2F5D46', 0.45 + tone * 0.1),
    mix(pal.acc, '#5C7F62', 0.35),
    mix(pal.acc2, '#4E7358', 0.5),
  ];
  const stemC = mix(greens[0], '#2A3B33', 0.35);
  const rad = (angle * Math.PI) / 180;
  const ex = x + Math.cos(rad) * len;
  const ey = y + Math.sin(rad) * len;
  const bendX = x + Math.cos(rad) * len * 0.5 + Math.cos(rad + Math.PI / 2) * len * 0.16;
  const bendY = y + Math.sin(rad) * len * 0.5 + Math.sin(rad + Math.PI / 2) * len * 0.16;
  let s = `<g transform="translate(0,0) scale(${flip ? -1 : 1},${scale})${flip ? ` translate(${-W * 2},0)` : ''}">`;
  s += `<path d="M${nf(x)},${nf(y)} Q${nf(bendX)},${nf(bendY)} ${nf(ex)},${nf(ey)}" fill="none" stroke="${stemC}" stroke-width="${nf(2.6 * scale)}" stroke-linecap="round" opacity="0.85"/>`;
  for (let i = 0; i < leaves; i += 1) {
    const t = 0.16 + (i / Math.max(1, leaves - 1)) * 0.8;
    // 二次贝塞尔上的位置
    const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * bendX + t * t * ex;
    const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * bendY + t * t * ey;
    const side = i % 2 ? 1 : -1;
    const a = (angle + side * (52 + rnd() * 24)) * (180 / Math.PI) * 0;
    const leafAng = angle + side * (58 + rnd() * 26);
    const L = (54 + rnd() * 42) * (1 - Math.abs(t - 0.55) * 0.6) * scale;
    const wd = L * (0.3 + rnd() * 0.09);
    const fill = greens[Math.floor(rnd() * greens.length)];
    s += `<g transform="translate(${nf(px)},${nf(py)}) rotate(${nf((leafAng * 180) / Math.PI)})">${leafShape(L, wd, fill, stemC, 0.92)}</g>`;
    if (rnd() > 0.55) {
      const L2 = L * 0.62;
      s += `<g transform="translate(${nf(px)},${nf(py)}) rotate(${nf((leafAng * 180) / Math.PI + side * 34)})">${leafShape(L2, L2 * 0.32, greens[1], stemC, 0.7)}</g>`;
    }
  }
  for (let k = 0; k < flowers; k += 1) {
    const t = 0.42 + k * 0.3 + rnd() * 0.1;
    const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * bendX + t * t * ex;
    const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * bendY + t * t * ey;
    s += blossom5(px + (rnd() - 0.5) * 40, py + (rnd() - 0.5) * 40, (16 + rnd() * 12) * scale, pal, seed + k * 17);
  }
  s += '</g>';
  return s;
}

/** 五瓣花：花瓣带渐变与描边，花心点三颗，远看有层次 */
export function blossom5(cx, cy, r, pal, seed = 1) {
  const rnd = mulberry32(seed);
  const petalA = mix(pal.acc2, '#F2A6A0', 0.55);
  const petalB = mix(pal.acc, '#F7C9C0', 0.6);
  const edge = mix(pal.acc2, '#C9736B', 0.55);
  let s = '<g>';
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2 + rnd() * 0.08;
    const px = cx + Math.cos(a) * r * 0.55;
    const py = cy + Math.sin(a) * r * 0.55;
    s += `<ellipse cx="${nf(px)}" cy="${nf(py)}" rx="${nf(r * 0.56)}" ry="${nf(r * 0.4)}" transform="rotate(${nf((a * 180) / Math.PI + 90)} ${nf(px)} ${nf(py)})" fill="${k % 2 ? petalA : petalB}" stroke="${edge}" stroke-width="1.1" stroke-opacity="0.5" opacity="0.96"/>`;
  }
  s += `<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r * 0.24)}" fill="${mix(pal.acc2, '#E8B84B', 0.55)}"/>`;
  s += `<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r * 0.1)}" fill="#FFF6D8"/>`;
  s += '</g>';
  return s;
}

/** 竹：节段 + 细叶，国风页面的"骨架线" */
export function bamboo({ x, y, h = H, pal, seed = 5, stems = 2, width = 13 }) {
  const rnd = mulberry32(seed);
  const ink = mix(pal.ink, '#1F3A2E', 0.45);
  let s = '<g>';
  for (let k = 0; k < stems; k += 1) {
    const bx = x + k * (30 + rnd() * 40);
    const lean = (rnd() - 0.5) * 26;
    const topX = bx + lean;
    const seg = 3 + Math.floor(rnd() * 2);
    const strokeDir = k % 2 ? 1 : -1;
    s += `<path d="M${nf(bx)},${nf(y)} C${nf(bx + strokeDir * 8)},${nf(y - h * 0.4)} ${nf(topX - strokeDir * 10)},${nf(y - h * 0.72)} ${nf(topX)},${nf(y - h)}" fill="none" stroke="${ink}" stroke-width="${nf(width - k * 2)}" stroke-linecap="round" opacity="0.82"/>`;
    // 竹节
    for (let n = 1; n <= seg; n += 1) {
      const t = n / (seg + 1);
      const nx = bx + (topX - bx) * t * 1.0 + strokeDir * 4 * Math.sin(t * 6);
      const ny = y - h * t;
      s += `<path d="M${nf(nx - (width - k * 2) * 0.85)},${nf(ny)} q${nf((width - k * 2) * 0.85)},5 ${nf((width - k * 2) * 1.7)},0" fill="none" stroke="${ink}" stroke-width="1.6" opacity="0.5"/>`;
    }
    // 叶：从上部几节抽出，五片一组，长短错落（竹叶是"个"字形的组合）
    for (let g = 0; g < 4; g += 1) {
      const t = 0.52 + g * 0.115;
      const nx = bx + (topX - bx) * t;
      const ny = y - h * t;
      for (let i = 0; i < 5; i += 1) {
        const a = (-46 - rnd() * 54) + i * 17 - 30;
        const L = 96 + rnd() * 96;
        const ang = ((a + (i % 2 ? 8 : -8)) * Math.PI) / 180;
        const ex2 = nx + Math.cos(ang) * L * strokeDir;
        const ey2 = ny + Math.sin(ang) * L;
        // 竹叶是狭长的披针形：两段对称弧在中段鼓出，尖端收细；只画一条线会像杂草
        const dx = ex2 - nx;
        const dy = ey2 - ny;
        const len = Math.hypot(dx, dy) || 1;
        const px2 = -dy / len;
        const py2 = dx / len;
        const bulge = L * (0.085 + rnd() * 0.05);
        const m1x = nx + dx * 0.42 + px2 * bulge;
        const m1y = ny + dy * 0.42 + py2 * bulge;
        const m2x = nx + dx * 0.46 - px2 * bulge;
        const m2y = ny + dy * 0.46 - py2 * bulge;
        s += `<path d="M${nf(nx)},${nf(ny)} Q${nf(m1x)},${nf(m1y)} ${nf(ex2)},${nf(ey2)} Q${nf(m2x)},${nf(m2y)} ${nf(nx)},${nf(ny)} Z" fill="${ink}" opacity="${nf(0.5 + rnd() * 0.34)}"/>`;
      }
    }
  }
  s += '</g>';
  return s;
}

/* ───────────────────────── 中式家具 ───────────────────────── */

/** 回纹带：一个"回"字单位 = 4u×3u 的方折线，横向重复成边框 */
export function meanderBand({ x, y, w, color, u = 12, opacity = 0.5, vertical = false }) {
  const unit = 4 * u;
  const n = Math.max(1, Math.floor(w / unit));
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const ox = x + i * unit;
    d += `M${nf(ox)},${nf(y + 3 * u)} L${nf(ox)},${nf(y)} L${nf(ox + 3 * u)},${nf(y)} L${nf(ox + 3 * u)},${nf(y + 2 * u)} L${nf(ox + u)},${nf(y + 2 * u)} L${nf(ox + u)},${nf(y + u)} L${nf(ox + 2 * u)},${nf(y + u)}`;
  }
  const g = `<path d="${d}" fill="none" stroke="${color}" stroke-width="${nf(u * 0.22)}" stroke-linecap="square" opacity="${nf(opacity)}"/>`;
  return vertical ? `<g transform="rotate(90) translate(0,${nf(-y)})">${g}</g>` : g;
}

/** 圆形开窗（月洞门/团扇）：外圈双线 + 内嵌主视觉 */
export function roundWindow({ cx, cy, r, color, band = 14, opacity = 0.55 }) {
  return `<g>
    <circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r)}" fill="none" stroke="${color}" stroke-width="${nf(band * 0.16)}" opacity="${nf(opacity)}"/>
    <circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r + band)}" fill="none" stroke="${color}" stroke-width="${nf(band * 0.1)}" opacity="${nf(opacity * 0.7)}"/>
    <circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r + band * 2.1)}" fill="none" stroke="${color}" stroke-width="1" opacity="${nf(opacity * 0.45)}" stroke-dasharray="1 9"/>
  </g>`;
}

/** 竖向排字：一字一行，中式的"脊"；不用 writing-mode，导出 PPTX 时更稳 */
export function verticalText({ str, x, y, size, fill, family = 'serif', weight = 700, gap = 1.18, tracking = 0, opacity = 1 }) {
  const chars = [...String(str || '')];
  return chars
    .map((ch, i) => `<text x="${nf(x)}" y="${nf(y + i * size * gap)}" font-family="${F[family] || F.serif}" font-size="${nf(size)}" font-weight="${weight}" fill="${fill}" text-anchor="middle" letter-spacing="${tracking}" opacity="${nf(opacity)}">${esc(ch)}</text>`)
    .join('');
}

/** 印章：朱红底 + 白字 + 1px 内描边，再压一点做旧噪点 */
export function sealMark({ text, x, y, size = 96, color = '#B3261E', rotate = -3, vertical = true, opacity = 0.94 }) {
  const chars = [...String(text || '印')];
  const fs = vertical ? size * 0.36 : Math.min(size * 0.5, (size * 0.82) / Math.max(1, chars.length));
  let inner = '';
  if (vertical) {
    chars.forEach((ch, i) => {
      inner += `<text x="${nf(x + size / 2)}" y="${nf(y + size * (0.34 + i * 0.32))}" text-anchor="middle" font-family="${F.serif}" font-size="${nf(fs)}" font-weight="700" fill="#FFF6EE" opacity="0.96">${esc(ch)}</text>`;
    });
  } else {
    inner = `<text x="${nf(x + size / 2)}" y="${nf(y + size * 0.66)}" text-anchor="middle" font-family="${F.serif}" font-size="${nf(fs)}" font-weight="700" fill="#FFF6EE" opacity="0.96">${esc(chars.join(''))}</text>`;
  }
  return `<g transform="rotate(${nf(rotate)} ${nf(x + size / 2)} ${nf(y + size / 2)})">
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(size)}" height="${nf(size)}" rx="3" fill="${color}" opacity="${nf(opacity)}"/>
    <rect x="${nf(x + 5)}" y="${nf(y + 5)}" width="${nf(size - 10)}" height="${nf(size - 10)}" rx="2" fill="none" stroke="#FFF3E8" stroke-width="1.6" opacity="0.72"/>
    ${inner}
  </g>`;
}

/** 细双线：中式/杂志都通用，靠"两条不等粗的线"拉开层次 */
export function doubleRule({ x, y, w, color, thick = 3, gap = 7, opacity = 0.9 }) {
  return `<g opacity="${nf(opacity)}">
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(thick)}" fill="${color}"/>
    <rect x="${nf(x)}" y="${nf(y + thick + gap)}" width="${nf(w)}" height="1" fill="${color}" opacity="0.55"/>
  </g>`;
}

/* ───────────────────────── 撕纸 / 胶带 / 贴纸 ───────────────────────── */

/** 撕纸块：毛边矩形，用于"拼贴"版式（波普、手账、儿童） */
export function tornBlock({ x, y, w, h, fill, seed = 2, rotate = 0, opacity = 1, shadow = true }) {
  const rnd = mulberry32(seed);
  // 手撕边：步长小 + 抖动大，才有纸纤维被拉断的锯齿感（±3px 在 1920 宽上等于直线）
  const step = 18;
  const jag = 13;
  let d = `M${nf(x)},${nf(y)}`;
  for (let cx2 = x; cx2 < x + w; cx2 += step) d += ` L${nf(cx2 + step)},${nf(y + (rnd() - 0.5) * jag)}`;
  for (let cy2 = y; cy2 < y + h; cy2 += step) d += ` L${nf(x + w + (rnd() - 0.5) * jag)},${nf(cy2 + step)}`;
  for (let cx2 = x + w; cx2 > x; cx2 -= step) d += ` L${nf(cx2 - step)},${nf(y + h + (rnd() - 0.5) * jag)}`;
  for (let cy2 = y + h; cy2 > y; cy2 -= step) d += ` L${nf(x + (rnd() - 0.5) * jag)},${nf(cy2 - step)}`;
  return `<g transform="rotate(${nf(rotate)} ${nf(x + w / 2)} ${nf(y + h / 2)})"${shadow ? ' filter="url(#v3cardSoft)"' : ''}>
    <path d="${d}Z" fill="${fill}" opacity="${nf(opacity)}" filter="url(#v3torn)"/>
  </g>`;
}

/** 胶带：半透明和纸胶带，带细纹理与两端不齐的边 */
export function tapeStrip({ x, y, w, h = 46, rotate = -6, color = '#F6D9C4', opacity = 0.8 }) {
  return `<g transform="rotate(${nf(rotate)} ${nf(x + w / 2)} ${nf(y + h / 2)})" opacity="${nf(opacity)}">
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(h)}" fill="${color}"/>
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(h)}" fill="url(#v3lineH)"/>
    <path d="M${nf(x)},${nf(y)} l-9,3 l4,${nf(h / 2 - 3)} l-4,3 l9,3 Z" fill="${color}"/>
    <path d="M${nf(x + w)},${nf(y)} l9,3 l-4,${nf(h / 2 - 3)} l4,3 l-9,3 Z" fill="${color}"/>
  </g>`;
}

/** 星形贴纸（波普/儿童） */
export function starSticker({ cx, cy, r, fill, rotate = 0, stroke = 'none', strokeWidth = 0 }) {
  const pts = [];
  for (let k = 0; k < 10; k += 1) {
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = k % 2 ? r * 0.44 : r;
    pts.push(`${nf(cx + Math.cos(a) * rr)},${nf(cy + Math.sin(a) * rr)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${nf(strokeWidth)}" transform="rotate(${nf(rotate)} ${nf(cx)} ${nf(cy)})"/>`;
}

/** 圆标签/胶囊标签 */
export function pill({ x, y, w, h, fill, text, tx, ty, size = 24, color = '#FFFFFF', family = 'mono', tracking = 1, rotate = 0 }) {
  return `<g transform="rotate(${nf(rotate)} ${nf(x + w / 2)} ${nf(y + h / 2)})">
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(h)}" rx="${nf(h / 2)}" fill="${fill}"/>
    ${text ? `<text x="${nf(tx)}" y="${nf(ty)}" font-family="${F[family]}" font-size="${nf(size)}" font-weight="600" fill="${color}" letter-spacing="${tracking}">${esc(text)}</text>` : ''}
  </g>`;
}

/* ───────────────────────── 儿童手绘 ───────────────────────── */

/** 气球串：球体带高光与绳，下端握在手里 */
export function balloonCluster({ cx, cy, pal, seed = 4, n = 3, r = 62 }) {
  const rnd = mulberry32(seed);
  const colors = ['#F79BB0', '#8CC8E8', '#F7CE73', '#A9D9B8'];
  const knotY = cy + r * 3.1;
  let s = '<g>';
  for (let i = 0; i < n; i += 1) {
    const bx = cx + (i - (n - 1) / 2) * (r * 1.46) + (rnd() - 0.5) * 16;
    const by = cy - Math.abs(i - (n - 1) / 2) * 24 - (i === 1 ? 30 : 0) + (rnd() - 0.5) * 12;
    const rr = r * (0.84 + rnd() * 0.26);
    const c = colors[i % colors.length];
    // 气球绳：从球底拉到同一个结，略微下垂
    s += `<path d="M${nf(bx)},${nf(by + rr * 1.08)} q${nf((cx - bx) * 0.35)},${nf((knotY - by) * 0.45)} ${nf(cx - bx)},${nf(knotY - by - rr * 1.08)}\" fill="none" stroke="${mix(pal.ink, '#7E7E7E', 0.55)}" stroke-width="1.4" opacity="0.45"/>`;
    s += `<ellipse cx="${nf(bx)}" cy="${nf(by)}" rx="${nf(rr)}" ry="${nf(rr * 1.1)}" fill="${c}" opacity="0.92"/>`;
    s += `<ellipse cx="${nf(bx)}" cy="${nf(by)}" rx="${nf(rr)}" ry="${nf(rr * 1.1)}" fill="none" stroke="${mix(c, '#000000', 0.22)}" stroke-width="1" opacity="0.35"/>`;
    s += `<ellipse cx="${nf(bx - rr * 0.3)}" cy="${nf(by - rr * 0.4)}" rx="${nf(rr * 0.22)}" ry="${nf(rr * 0.32)}" fill="#FFFFFF" opacity="0.7" transform="rotate(-20 ${nf(bx)} ${nf(by)})"/>`;
    s += `<path d="M${nf(bx - rr * 0.14)},${nf(by + rr * 1.09)} l${nf(rr * 0.14)},${nf(-rr * 0.2)} l${nf(rr * 0.14)},${nf(rr * 0.2)} Z" fill="${mix(c, '#000000', 0.3)}"/>`;
  }
  s += `<circle cx="${nf(cx)}" cy="${nf(knotY)}" r="4.4" fill="${mix(pal.ink, '#8A6B5A', 0.4)}" opacity="0.6"/>`;
  s += '</g>';
  return s;
}

/** 手绘小象：圆身、大耳、卷鼻，蜡笔描边（参考图那张儿童课件的吉祥物） */
export function doodleElephant({ cx, cy, k = 1, pal, rotate = 0 }) {
  const body = mix(pal.ink, '#9AA7B4', 0.55);
  const bodyL = mix(body, '#FFFFFF', 0.35);
  const line = mix(pal.ink, '#2C3A44', 0.55);
  return `<g transform="translate(${nf(cx)},${nf(cy)}) rotate(${nf(rotate)}) scale(${nf(k)})" filter="url(#v3crayon)" opacity="0.95">
    <ellipse cx="0" cy="26" rx="92" ry="66" fill="${bodyL}"/>
    <ellipse cx="-6" cy="6" rx="78" ry="58" fill="${body}"/>
    <ellipse cx="62" cy="-16" rx="52" ry="48" fill="${bodyL}"/>
    <ellipse cx="34" cy="-46" rx="34" ry="44" fill="${mix(body, '#FFFFFF', 0.5)}" transform="rotate(-16 34 -46)"/>
    <ellipse cx="86" cy="-44" rx="30" ry="40" fill="${mix(body, '#FFFFFF', 0.5)}" transform="rotate(10 86 -44)"/>
    <path d="M104,4 q26,26 16,52 q-8,20 -28,14 q-14,-6 -8,-20" fill="none" stroke="${body}" stroke-width="20" stroke-linecap="round"/>
    <path d="M104,4 q26,26 16,52 q-8,20 -28,14 q-14,-6 -8,-20" fill="none" stroke="${line}" stroke-width="2" stroke-linecap="round" opacity="0.25"/>
    <circle cx="76" cy="-24" r="5.4" fill="${line}"/>
    <circle cx="78.6" cy="-25.8" r="1.8" fill="#FFFFFF" opacity="0.9"/>
    <path d="M112,8 q10,8 6,20" fill="none" stroke="${line}" stroke-width="3" opacity="0.35" stroke-linecap="round"/>
    <path d="M-58,74 q-6,26 8,34" fill="none" stroke="${body}" stroke-width="18" stroke-linecap="round"/>
    <path d="M-6,82 q-2,24 10,30" fill="none" stroke="${body}" stroke-width="18" stroke-linecap="round"/>
    <path d="M-92,10 q-18,10 -16,26" fill="none" stroke="${body}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="48" cy="-30" r="9" fill="${mix(pal.acc, '#FFC8D2', 0.4)}" opacity="0.5"/>
  </g>`;
}

/** 蜡笔涂鸦：一段波浪线 + 三点，用来填空白处 */
export function crayonScribble({ x, y, w, color, seed = 6, waves = 3, opacity = 0.55 }) {
  const rnd = mulberry32(seed);
  let s = '<g filter="url(#v3crayon)">';
  for (let i = 0; i < waves; i += 1) {
    const yy = y + i * 16;
    let d = `M${nf(x)},${nf(yy)}`;
    let cur = x;
    while (cur < x + w) {
      const step = 26 + rnd() * 18;
      d += ` q${nf(step / 2)},${nf(-10 - rnd() * 8)} ${nf(step)},0`;
      cur += step;
    }
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${nf(2 + rnd() * 1.6)}" stroke-linecap="round" opacity="${nf(opacity * (1 - i * 0.2))}"/>`;
  }
  s += '</g>';
  return s;
}

/* ───────────────────────── 科技（浅色/2.5D） ───────────────────────── */

/**
 * 2.5D 立体板：等距投影的薄板 + 侧面厚度 + 顶面高光 + 柔和落影。
 * 浅色科技页（参考图十）的"数据底座"就是这种板子叠出来的。
 */
export function isoPlate({ cx, cy, w, d, h = 14, pal, top, side, opacity = 1, shadow = true }) {
  const c = Math.cos(Math.PI / 6);
  const s = Math.sin(Math.PI / 6);
  const P = (x, y, z = 0) => [cx + (x - y) * c, cy + (x + y) * s - z];
  const top4 = [P(-w / 2, -d / 2, h), P(w / 2, -d / 2, h), P(w / 2, d / 2, h), P(-w / 2, d / 2, h)];
  const bot4 = [P(-w / 2, -d / 2, 0), P(w / 2, -d / 2, 0), P(w / 2, d / 2, 0), P(-w / 2, d / 2, 0)];
  const pts = (arr) => arr.map(([x, y]) => `${nf(x)},${nf(y)}`).join(' ');
  const gid = `pl${Math.round(cx)}${Math.round(cy)}${Math.round(w)}`;
  let str = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="${mix(top, '#FFFFFF', 0.5)}"/>
      <stop offset="0.55" stop-color="${top}"/>
      <stop offset="1" stop-color="${mix(top, side, 0.45)}"/>
    </linearGradient></defs>`;
  str += '<g opacity="' + nf(opacity) + '">';
  if (shadow) str += `<ellipse cx="${nf(cx)}" cy="${nf(cy + (w + d) * s * 0.44)}" rx="${nf(w * 0.78)}" ry="${nf(w * 0.26)}" fill="#7B8CA3" opacity="0.16" filter="url(#v3soft12)"/>`;
  // 可见的两个侧面：右下长边 + 左下短边（等距视角只有这两个面朝外）
  str += `<polygon points="${pts([bot4[1], bot4[2], top4[2], top4[1]])}" fill="${mix(side, '#FFFFFF', 0.12)}"/>`;
  str += `<polygon points="${pts([bot4[2], bot4[3], top4[3], top4[2]])}" fill="${mix(side, '#000000', 0.1)}"/>`;
  str += `<polygon points="${pts(top4)}" fill="url(#${gid})"/>`;
  str += `<polygon points="${pts(top4)}" fill="none" stroke="${mix(top, '#FFFFFF', 0.75)}" stroke-width="1.3" opacity="0.95"/>`;
  // 顶面内圈：一条内边线 + 沿短边的细刻度，板子才有"厚度与工艺"
  const inTop = [P(-w / 2 + 10, -d / 2 + 10, h), P(w / 2 - 10, -d / 2 + 10, h), P(w / 2 - 10, d / 2 - 10, h), P(-w / 2 + 10, d / 2 - 10, h)];
  str += `<polygon points="${pts(inTop)}" fill="none" stroke="${mix(side, top, 0.4)}" stroke-width="1" opacity="0.55"/>`;
  for (let i = 1; i < 4; i += 1) {
    const a = P(-w / 2 + (w / 4) * i, -d / 2 + 10, h);
    const b = P(-w / 2 + (w / 4) * i, -d / 2 + 22, h);
    str += `<line x1="${nf(a[0])}" y1="${nf(a[1])}" x2="${nf(b[0])}" y2="${nf(b[1])}" stroke="${mix(side, top, 0.4)}" stroke-width="1" opacity="0.4"/>`;
  }
  str += '</g>';
  return str;
}

/** 玻璃卡：浅色科技页里的"浮动信息块"，白底 + 极细边 + 淡影 */
export function glassCard({ x, y, w, h, r = 14, fill = '#FFFFFF', opacity = 0.86, stroke = '#CFE0F2', shadow = true, accent }) {
  let s = `<g${shadow ? ' filter="url(#v3cardSoft)"' : ''}>
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(h)}" rx="${nf(r)}" fill="${fill}" opacity="${nf(opacity)}" stroke="${stroke}" stroke-width="1.2"/>`;
  if (accent) s += `<rect x="${nf(x)}" y="${nf(y)}" width="5" height="${nf(h)}" rx="2.5" fill="${accent}" opacity="0.9"/>`;
  s += '</g>';
  return s;
}

/** 数据链路：细线 + 起点圆 + 终点发光点 + 沿线数据点 */
export function dataLink({ x1, y1, x2, y2, color, seed = 1, dots = 3, curve = 0.22, width = 1.4, opacity = 0.7, arrow = true }) {
  const rnd = mulberry32(seed);
  const mx = (x1 + x2) / 2 + (y2 - y1) * curve * 0.4;
  const my = (y1 + y2) / 2 - (x2 - x1) * curve * 0.4;
  let s = `<path d="M${nf(x1)},${nf(y1)} Q${nf(mx)},${nf(my)} ${nf(x2)},${nf(y2)}" fill="none" stroke="${color}" stroke-width="${nf(width)}" opacity="${nf(opacity)}" stroke-linecap="round"/>`;
  s += `<circle cx="${nf(x1)}" cy="${nf(y1)}" r="4" fill="${color}" opacity="${nf(opacity)}"/>`;
  s += `<circle cx="${nf(x2)}" cy="${nf(y2)}" r="8" fill="${color}" opacity="0.18"/>`;
  s += `<circle cx="${nf(x2)}" cy="${nf(y2)}" r="3.6" fill="${color}"/>`;
  for (let i = 1; i <= dots; i += 1) {
    const t = i / (dots + 1) + (rnd() - 0.5) * 0.08;
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    s += `<circle cx="${nf(px)}" cy="${nf(py)}" r="${nf(1.8 + rnd() * 1.4)}" fill="${color}" opacity="${nf(0.35 + rnd() * 0.4)}"/>`;
  }
  if (arrow) s += `<path d="M${nf(x2 - 9)},${nf(y2 - 3)} L${nf(x2)},${nf(y2)} L${nf(x2 - 9)},${nf(y2 + 5)}" fill="none" stroke="${color}" stroke-width="${nf(width)}" opacity="${nf(opacity)}" stroke-linecap="round"/>`;
  return s;
}

/* ───────────────────────── 印刷（波普） ───────────────────────── */

/**
 * 印刷网点：按"到圆心的距离"调半径，但比旧版多两件事——
 *   · 45°/15° 两个不同的网角叠印（真实印刷是分色的）
 *   · 网点点位轻微错位（misregistration），边界才不像 CAD 画的
 */
export function printDots({ cx, cy, r, color, seed = 1, step = 24, angle = 45, max = 11, min = 0.6, opacity = 0.9, fade = 1 }) {
  const rnd = mulberry32(seed);
  const a = (angle * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  let s = '<g>';
  for (let yy = -r; yy <= r; yy += step) {
    for (let xx = -r; xx <= r; xx += step) {
      const px = xx * ca - yy * sa;
      const py = xx * sa + yy * ca;
      const d = Math.hypot(px, py) / r;
      if (d > 1) continue;
      const rr = (1 - Math.pow(d, fade)) * max * (0.82 + rnd() * 0.32);
      if (rr < min) continue;
      s += `<circle cx="${nf(cx + px + (rnd() - 0.5) * 1.6)}" cy="${nf(cy + py + (rnd() - 0.5) * 1.6)}" r="${nf(rr)}" fill="${color}" opacity="${nf(opacity * (0.55 + (1 - d) * 0.45))}"/>`;
    }
  }
  s += '</g>';
  return s;
}

/** 漫画爆炸框：外圈锯齿 + 内圈白边，中间放文案（波普/漫画的标题容器） */
export function comicBurst({ cx, cy, r, points = 16, fill, stroke = '#FFFFFF', strokeWidth = 8, innerFill, jag = 0.62, seed = 2, rotate = 0 }) {
  const rnd = mulberry32(seed);
  const mk = (rad, jagged) => {
    const pts = [];
    const n = points * 2;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const rr = i % 2 ? rad * (jagged ? jag : jag + 0.12) : rad * (0.94 + rnd() * 0.12);
      pts.push(`${nf(cx + Math.cos(a) * rr)},${nf(cy + Math.sin(a) * rr)}`);
    }
    return pts.join(' ');
  };
  let s = `<g transform="rotate(${nf(rotate)} ${nf(cx)} ${nf(cy)})">`;
  s += `<polygon points="${mk(r, true)}" fill="${fill}" stroke="${stroke}" stroke-width="${nf(strokeWidth)}" stroke-linejoin="round"/>`;
  if (innerFill) s += `<polygon points="${mk(r * 0.8, false)}" fill="${innerFill}" opacity="0.92"/>`;
  s += '</g>';
  return s;
}

/** 速度线（放射短笔）：从焦点向外的锐利短线，漫画的"冲进来" */
export function radiateStreaks({ cx, cy, r0, r1, color, seed = 3, count = 40, width = 3, opacity = 0.5 }) {
  const rnd = mulberry32(seed);
  let s = '<g>';
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + rnd() * 0.03;
    const rA = r0 * (0.9 + rnd() * 0.3);
    const rB = r1 * (0.9 + rnd() * 0.2);
    s += `<path d="M${nf(cx + Math.cos(a) * rA)},${nf(cy + Math.sin(a) * rA)} L${nf(cx + Math.cos(a) * rB)},${nf(cy + Math.sin(a) * rB)}" stroke="${color}" stroke-width="${nf(width * (0.6 + rnd() * 0.8))}" opacity="${nf(opacity * (0.5 + rnd() * 0.5))}" stroke-linecap="round"/>`;
  }
  s += '</g>';
  return s;
}

/* ───────────────────────── 通用排版件 ───────────────────────── */

/** 小标签：竖线 + 大写字母距，杂志/中式都用它做"栏目名" */
export function kicker({ x, y, text, color, size = 22, tracking = 6, family = 'mono', bar = true, barColor }) {
  let s = '';
  if (bar) s += `<rect x="${nf(x)}" y="${nf(y - size * 0.86)}" width="34" height="2" fill="${barColor || color}" opacity="0.85"/>`;
  s += `<text x="${nf(x + (bar ? 48 : 0))}" y="${nf(y)}" font-family="${F[family]}" font-size="${nf(size)}" font-weight="600" fill="${color}" letter-spacing="${nf(tracking)}">${esc(text)}</text>`;
  return s;
}

/** 页码/页脚：右侧细线 + 数字，左右两栏信息 */
export function pageFooter({ page = 1, left = '', right = '', color, opacity = 0.55 }) {
  let s = '';
  if (left) s += `<text x="${120}" y="${H - 46}" font-family="${F.mono}" font-size="18" fill="${color}" opacity="${nf(opacity)}" letter-spacing="2">${esc(left)}</text>`;
  s += `<line x1="${W - 210}" y1="${H - 53}" x2="${W - 120}" y2="${H - 53}" stroke="${color}" stroke-width="1" opacity="${nf(opacity * 0.7)}"/>`;
  s += `<text x="${W - 120}" y="${H - 46}" text-anchor="end" font-family="${F.mono}" font-size="18" fill="${color}" opacity="${nf(opacity)}" letter-spacing="1">${String(page).padStart(2, '0')}${right ? ' / ' + esc(right) : ''}</text>`;
  return s;
}

/** 均衡折行（CJK 每字可断，英文按词断），返回行数组 */
export function wrapTitle(title, maxWidth, size, maxLines = 2) {
  const chars = [...String(title || '')];
  const lines = [];
  let cur = '';
  for (const ch of chars) {
    const test = cur + ch;
    if (cur && testWidth(test, size) > maxWidth) {
      lines.push(cur);
      cur = ch === ' ' ? '' : ch;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  const merged = lines.slice(0, maxLines - 1);
  merged.push(lines.slice(maxLines - 1).join(''));
  return merged;
}

/** 估算字宽：CJK 1em，ASCII 0.55em，空格 0.28em */
export function testWidth(str, size, tracking = 0) {
  let w = 0;
  for (const ch of String(str || '')) {
    if (ch === ' ') w += size * 0.28;
    else if (isCJK(ch)) w += size;
    else w += size * 0.55;
    w += tracking;
  }
  return w;
}

/** 反算字号：给定可用宽度/最大行数，找能放下标题的最大字号（等比收缩，不截断） */
export function fitHead(title, maxWidth, maxLines = 2, base = 132, min = 64, tracking = 2) {
  let size = base;
  while (size > min) {
    const lines = wrapTitle(title, maxWidth, size);
    if (lines.length <= maxLines) return { lines, size };
    size -= 4;
  }
  return { lines: wrapTitle(title, maxWidth, min), size: min };
}

/* ───────────────────────── 装饰小件 ───────────────────────── */

/** 四角括号：细线角标，给"技术图纸"感，克制度极高 */
export function cornerBrackets({ inset = 64, len = 96, color, width = 2, opacity = 0.5 }) {
  const seg = (x, y, dx, dy) => `M${nf(x)},${nf(y + dy * len)} L${nf(x)},${nf(y)} L${nf(x + dx * len)},${nf(y)}`;
  return `<g fill="none" stroke="${color}" stroke-width="${nf(width)}" opacity="${nf(opacity)}">
    <path d="${seg(inset, inset, 1, 1)}"/>
    <path d="${seg(W - inset, inset, -1, 1)}"/>
    <path d="${seg(inset, H - inset, 1, -1)}"/>
    <path d="${seg(W - inset, H - inset, -1, -1)}"/>
  </g>`;
}

/** 分隔小菱形：中式/杂志的"三段式"分隔符 */
export function diamondDivider({ cx, y, w, color, opacity = 0.7 }) {
  return `<g opacity="${nf(opacity)}">
    <line x1="${nf(cx - w / 2)}" y1="${nf(y)}" x2="${nf(cx - 26)}" y2="${nf(y)}" stroke="${color}" stroke-width="1"/>
    <line x1="${nf(cx + 26)}" y1="${nf(y)}" x2="${nf(cx + w / 2)}" y2="${nf(y)}" stroke="${color}" stroke-width="1"/>
    <path d="M${nf(cx)},${nf(y - 7)} L${nf(cx + 7)},${nf(y)} L${nf(cx)},${nf(y + 7)} L${nf(cx - 7)},${nf(y)} Z" fill="${color}"/>
  </g>`;
}

/** 细网格：科技页的"底图"，只在下半部出现，避免压字 */
export function softGrid({ y0 = H * 0.55, color, opacity = 0.5, step = 72 }) {
  let s = '<g>';
  for (let y = y0; y < H; y += step) {
    const o = opacity * (0.25 + ((y - y0) / (H - y0)) * 0.75);
    s += `<line x1="0" y1="${nf(y)}" x2="${W}" y2="${nf(y)}" stroke="${color}" stroke-width="1" opacity="${nf(o)}"/>`;
  }
  for (let x = 120; x < W; x += step * 1.6) {
    s += `<line x1="${nf(x)}" y1="${nf(y0)}" x2="${nf(x)}" y2="${H}" stroke="${color}" stroke-width="1" opacity="${nf(opacity * 0.35)}"/>`;
  }
  s += '</g>';
  return s;
}

/** 柔光斑（照片感）：极低透明度的大圆，用来"提一口气"，不是装饰主角 */
export function glowSpot({ cx, cy, r, color, opacity = 0.12 }) {
  return `<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r)}" fill="${color}" opacity="${nf(opacity)}" filter="url(#v3soft70)"/>`;
}
