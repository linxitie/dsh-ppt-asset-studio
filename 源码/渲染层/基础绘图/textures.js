/**
 * 材质层（v2.1）
 *
 * 参考图与"能用"的模板之间，差的是材质而不是版式：
 * 水墨要有笔锋与水痕、红金要有礼花与碎金、科技要有"世界地图点阵球"而不是线框球。
 * 这些都不是版式参数能补的，只能当作独立图层画。
 *
 * 本文件只产 SVG 片段，不碰版式坐标；所有随机都来自传入的种子，保证同种子同图。
 */
import { W, H, nf, mix, mulberry32 } from './compose.js';

/* ───────────────────────── 世界地图点阵球 ───────────────────────── */

/** 极简大陆轮廓（经度, 纬度）。精度只到"一眼认得出是哪块大陆"，
 *  点阵球本来就看不清海岸线，轮廓比精度更重要。 */
const CONTINENTS = [
  // 非洲
  [[-17, 15], [-5, 5], [6, 4], [9, 4], [12, -6], [12, -18], [18, -34], [26, -34], [33, -26],
    [40, -16], [41, -2], [43, 12], [35, 22], [32, 31], [20, 32], [10, 37], [0, 36], [-6, 30], [-16, 21]],
  // 欧亚
  [[-10, 36], [-9, 43], [-2, 48], [4, 52], [10, 58], [20, 66], [30, 70], [50, 70], [70, 74],
    [100, 76], [140, 72], [180, 68], [180, 60], [160, 58], [142, 48], [130, 42], [122, 30],
    [120, 22], [108, 10], [100, 4], [92, 8], [80, 8], [72, 20], [60, 24], [50, 28], [42, 37],
    [30, 40], [20, 38], [10, 37], [0, 36]],
  // 北美
  [[-168, 65], [-150, 70], [-120, 72], [-95, 74], [-70, 62], [-56, 50], [-66, 44], [-76, 36],
    [-81, 26], [-97, 26], [-105, 22], [-112, 29], [-124, 40], [-130, 55], [-150, 60]],
  // 南美
  [[-80, 9], [-60, 10], [-50, 0], [-35, -6], [-38, -21], [-48, -30], [-58, -38], [-68, -52],
    [-75, -46], [-72, -20], [-76, -5]],
  // 澳洲
  [[113, -22], [123, -14], [132, -12], [142, -16], [150, -25], [153, -33], [146, -38],
    [136, -34], [124, -33], [115, -34]],
  // 格陵兰
  [[-46, 60], [-28, 66], [-20, 74], [-22, 82], [-45, 83], [-58, 76], [-55, 66]],
  // 日本 / 英国 / 马达加斯加：小球体上的碎点，缺了会显得"地图不真"
  [[130, 32], [136, 36], [141, 42], [145, 44], [141, 38], [135, 33]],
  [[-6, 50], [-2, 51], [0, 54], [-3, 58], [-7, 56]],
  [[44, -13], [50, -16], [49, -24], [44, -22]],
];

function inPoly(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function onLand(lon, lat) {
  for (const poly of CONTINENTS) if (inPoly(lon, lat, poly)) return true;
  return false;
}

/**
 * 点阵球：把大陆轮廓采样成点，按正射投影摆到圆内。
 * - `tilt` 决定球体倾斜（参考图是俯视 18~25°，能同时看到亚欧与非洲）
 * - `spin` 决定起始经度（-30 让亚洲居中，和参考图一致）
 * - 背面点不画，边缘点变暗，天然形成球体轮廓
 */
export function dotGlobe(cx, cy, R, pal, seed = 3, opts = {}) {
  const rnd = mulberry32(seed);
  const tilt = (opts.tilt ?? 20) * (Math.PI / 180);
  const spin = (opts.spin ?? -24) * (Math.PI / 180);
  const step = opts.step ?? 2.6;
  const dot = opts.dot ?? 2.1;
  const color = opts.color ?? pal.acc;
  let dots = '';
  let n = 0;
  for (let lat = -58; lat <= 78; lat += step) {
    // 高纬每格的实际面积小，按 cos(lat) 稀释，点阵才均匀
    const lonStep = step / Math.max(0.25, Math.cos((lat * Math.PI) / 180));
    for (let lon = -180; lon < 180; lon += lonStep) {
      if (!onLand(lon, lat)) continue;
      const la = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180 + spin;
      const X = Math.cos(la) * Math.sin(lo);
      const Y = Math.cos(tilt) * Math.sin(la) - Math.sin(tilt) * Math.cos(la) * Math.cos(lo);
      const Z = Math.sin(tilt) * Math.sin(la) + Math.cos(tilt) * Math.cos(la) * Math.cos(lo);
      if (Z <= 0.04) continue;
      const x = cx + X * R;
      const y = cy - Y * R;
      const depth = Math.min(1, Z * 1.08);
      const r = dot * (0.55 + depth * 0.75) * (0.85 + rnd() * 0.3);
      dots += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(r)}" fill="${color}" opacity="${nf(0.28 + depth * 0.62)}"/>`;
      n += 1;
    }
  }
  // 经纬网：只留三条纬线 + 轮廓圈，太密会盖住点阵
  let grid = '';
  for (const gl of [-40, 0, 40]) {
    const la = (gl * Math.PI) / 180;
    const yy = cy - (Math.cos(tilt) * Math.sin(la)) * R;
    const rx = Math.cos(la) * R;
    const ry = Math.max(6, Math.abs(Math.cos(la) * Math.sin(tilt)) * R + 6);
    grid += `<ellipse cx="${cx}" cy="${nf(yy)}" rx="${nf(rx)}" ry="${nf(ry)}" fill="none" stroke="${pal.acc}" stroke-width="1" opacity="0.14"/>`;
  }
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2;
    grid += `<ellipse cx="${cx}" cy="${cy}" rx="${nf(Math.abs(Math.cos(a)) * R * 0.94 + 2)}" ry="${nf(R * 0.98)}" fill="none" stroke="${pal.acc}" stroke-width="0.8" opacity="0.1" transform="rotate(${nf((a * 180) / Math.PI * 0.12)} ${cx} ${cy})"/>`;
  }
  return `<g>
    <circle cx="${cx}" cy="${cy}" r="${nf(R * 1.32)}" fill="${pal.acc}" opacity="0.06" filter="url(#soft30)"/>
    <circle cx="${cx}" cy="${cy}" r="${nf(R + 16)}" fill="none" stroke="${pal.acc}" stroke-width="1.2" opacity="0.22"/>
    ${grid}
    ${dots}
    <circle cx="${nf(cx - R * 0.34)}" cy="${nf(cy - R * 0.38)}" r="${nf(R * 0.5)}" fill="#FFFFFF" opacity="0.05" filter="url(#soft30)"/>
  </g>`;
}

/* ───────────────────────── 水墨材质 ───────────────────────── */

/** 宣纸纤维 + 颗粒：铺在最上层，让整页"有纸感"而不是纯渐变 */
export function paperFiber(pal, opacity = 0.5) {
  return `<rect width="${W}" height="${H}" filter="url(#paperFib)" opacity="${nf(opacity)}" style="mix-blend-mode:multiply"/>`;
}

/** 毛边/水痕：贴在任意元素上的粗糙边缘（给山、印章、色块用） */
export function roughEdgeFilter(id = 'inkRough', freq = 0.016, scale = 16) {
  return `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>
  </filter>`;
}

export function roughEdgeSoftFilter(id = 'inkRoughSoft') {
  return `<filter id="${id}" x="-15%" y="-15%" width="130%" height="130%">
    <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="0.6"/>
  </filter>`;
}

export function paperFiberFilter(id = 'paperFib') {
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0.5 0"/>
  </filter>`;
}

/**
 * 水墨山（v3）
 *
 * 上一版用"锥形笔画"堆山，放大看是仙人掌——因为真实水墨的读法是：
 *   · 山体 = 一大片淡墨晕染（边界毛，中间几乎平）
 *   · 山脊 = 一条焦墨线，靠"断笔"制造飞白
 *   · 坡面 = 若干短皴笔（沿坡向，细而毛）
 * 所以这一版把"笔画"从填充改成描线/擦笔，体积交给晕染。
 */
function taperStroke(x0, y0, x1, y1, w0, w1, bend = 0) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (x0 + x1) / 2 + nx * bend;
  const my = (y0 + y1) / 2 + ny * bend;
  const p0 = [x0 + nx * w0 / 2, y0 + ny * w0 / 2];
  const p1 = [mx + nx * (w0 + w1) / 4, my + ny * (w0 + w1) / 4];
  const p2 = [x1 + nx * w1 / 2, y1 + ny * w1 / 2];
  const p3 = [x1 - nx * w1 / 2, y1 - ny * w1 / 2];
  const p4 = [mx - nx * (w0 + w1) / 4, my - ny * (w0 + w1) / 4];
  const p5 = [x0 - nx * w0 / 2, y0 - ny * w0 / 2];
  return `M${nf(p0[0])},${nf(p0[1])} Q${nf(p1[0])},${nf(p1[1])} ${nf(p2[0])},${nf(p2[1])} L${nf(p3[0])},${nf(p3[1])} Q${nf(p4[0])},${nf(p4[1])} ${nf(p5[0])},${nf(p5[1])} Z`;
}

export function brushMountains(rnd, pal, baseY, layers = 3) {
  const mist = '<defs><linearGradient id="inkMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0.6"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs>';
  let s = mist;
  for (let l = 0; l < layers; l += 1) {
    const yy = baseY + l * (H * 0.055);
    const amp = (H * 0.09) * (1 - l * 0.18);
    // 山脊：宽缓的山包为主，偶发一个尖峰（真实山水不会一排都是锥子）
    const pts = [];
    let x = -80;
    while (x < W + 100) {
      const w = 240 + rnd() * 300;
      const sharp = rnd() > 0.72;
      const peak = yy - amp * (sharp ? 1.0 + rnd() * 0.25 : 0.45 + rnd() * 0.35);
      pts.push([x + w * 0.18, yy + 6 + rnd() * 8]);
      pts.push([x + w * 0.5, peak]);
      pts.push([x + w * 0.82, yy + 4 + rnd() * 8]);
      x += w;
    }
    const ridgeLine = `M-80,${nf(pts[0][1])} ` + pts.slice(1).map((q) => `L${nf(q[0])},${nf(q[1])}`).join(' ');
    const body = `${ridgeLine} L${W + 100},${H} L-80,${H} Z`;
    // 皴擦必须 clip 在山体内，否则笔触会越过山脊飘到天空里
    s += `<defs><clipPath id="inkClip${l}"><path d="${body}"/></clipPath></defs>`;
    const c1 = mix(mix(pal.ink, '#48635A', 0.5), pal.bg0, 0.3 + l * 0.16);
    const c2 = mix(pal.bg0, '#FFFFFF', 0.35);
    // 1) 淡墨晕染：几乎平的渐变 + 轻微位移，边缘毛而不锐
    const cDeep = mix(c1, '#1B2723', 0.45);
    s += `<defs><linearGradient id="inkM${l}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${cDeep}" stop-opacity="${nf(0.8 - l * 0.13)}"/>
        <stop offset="0.22" stop-color="${c1}" stop-opacity="${nf(0.56 - l * 0.1)}"/>
        <stop offset="0.55" stop-color="${c1}" stop-opacity="${nf(0.28 - l * 0.05)}"/>
        <stop offset="1" stop-color="${c2}" stop-opacity="0"/>
      </linearGradient></defs>`;
    s += `<path d="${body}" fill="url(#inkM${l})" filter="url(#inkRoughSoft)"/>`;
    // 湿边：脊线下沿先压一层模糊暗色，墨会顺着山脊"洇"下来，这是干渐变做不出的
    s += `<path d="${ridgeLine}" fill="none" stroke="${mix(cDeep, '#0E1614', 0.35)}" stroke-width="${nf(16 - l * 3)}" opacity="${nf(0.16 - l * 0.03)}" filter="url(#soft14)" stroke-linecap="round"/>`;
    // 2) 焦墨脊线：断笔制造飞白（实线段 + 空隙交替）
    s += `<path d="${ridgeLine}" fill="none" stroke="${mix(c1, '#1E2A25', 0.55)}" stroke-width="${nf(3.4 - l * 0.6)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="34 7 18 5 60 9 26 6" opacity="${nf(0.5 - l * 0.1)}" filter="url(#inkRoughSoft)"/>`;
    // 3) 皴笔：沿坡向的短擦笔，聚集在脊线下方
    let cun = '';
    for (let i = 0; i < 70; i += 1) {
      const bx = rnd() * (W + 60) - 30;
      const by = yy - amp * (0.05 + rnd() * 0.85);
      const l2 = 10 + rnd() * 30;
      const ang = 0.55 + rnd() * 0.5; // 30~60°，顺坡
      const ex = bx + Math.cos(ang) * l2;
      const ey = by + Math.sin(ang) * l2;
      cun += `<path d="M${nf(bx)},${nf(by)} Q${nf((bx + ex) / 2 + 4)},${nf((by + ey) / 2 - 3)} ${nf(ex)},${nf(ey)}" stroke="${mix(c1, pal.ink, 0.5)}" stroke-width="${nf(0.7 + rnd() * 1.6)}" fill="none" opacity="${nf(0.05 + rnd() * 0.1)}" stroke-linecap="round"/>`;
    }
    // 3b) 擦笔：笔肚几乎枯掉的长扫笔，方向更陡、更长，把山体内部"擦"出体积
    let ca = '';
    for (let i = 0; i < 130; i += 1) {
      const bx = rnd() * (W + 80) - 40;
      const by = yy - amp * (0.02 + rnd() * 0.95);
      const len = 26 + rnd() * 88;
      const ang = 0.9 + rnd() * 0.5;
      const ex = bx + Math.cos(ang) * len;
      const ey = by + Math.sin(ang) * len * 0.72;
      ca += `<path d="M${nf(bx)},${nf(by)} Q${nf((bx + ex) / 2 - 3)},${nf((by + ey) / 2 + 2)} ${nf(ex)},${nf(ey)}" stroke="${mix(cDeep, pal.ink, 0.35)}" stroke-width="${nf(1.6 + rnd() * 4.2)}" fill="none" opacity="${nf(0.03 + rnd() * 0.055)}" stroke-linecap="round" stroke-dasharray="${nf(6 + rnd() * 14)} ${nf(3 + rnd() * 9)}"/>`;
    }
    // 3c) 积墨：脊线与山脚处几团深墨，边缘用大模糊散开
    let blots = '';
    for (let i = 0; i < 7; i += 1) {
      const px = rnd() * W;
      const py = yy - amp * rnd() * 0.55;
      const rx = 26 + rnd() * 90;
      const ry = rx * (0.32 + rnd() * 0.34);
      blots += `<ellipse cx="${nf(px)}" cy="${nf(py)}" rx="${nf(rx)}" ry="${nf(ry)}" fill="${mix(cDeep, '#0E1614', 0.4)}" opacity="${nf(0.05 + rnd() * 0.07)}" filter="url(#soft30)" transform="rotate(${nf(-18 + rnd() * 26)} ${nf(px)} ${nf(py)})"/>`;
    }
    // 皴笔、擦笔、积墨统一 clip 在山体内，避免笔触飘到天空里像划痕
    s += `<g clip-path="url(#inkClip${l})">${cun}${ca}${blots}</g>`;
    // 4) 山脚飞白：横向干笔擦出，边界不齐
    for (let k = 0; k < 5; k += 1) {
      const by = yy + amp * (0.15 + rnd() * 0.5);
      const bx = rnd() * W;
      const len = 120 + rnd() * 360;
      s += `<path d="M${nf(bx)},${nf(by)} q${nf(len * 0.4)},${nf(-6 - rnd() * 8)} ${nf(len)},${nf(-2)}" stroke="${c1}" stroke-width="${nf(6 + rnd() * 10)}" fill="none" stroke-linecap="round" stroke-dasharray="18 10 5 16 40 12" opacity="${nf(0.1 + rnd() * 0.1)}" filter="url(#inkRoughSoft)"/>`;
    }
    // 5) 层间白雾
    s += `<rect x="-40" y="${nf(yy - amp * 0.85)}" width="${W + 80}" height="${nf(amp * 1.5)}" fill="url(#inkMist)" opacity="${nf(0.5 - l * 0.1)}"/>`;
  }
  return s;
}

/**
 * 水墨/青绿山：宽缓的山包 + 湿边 + 飞白（v3covers 专用）
 * 与 brushMountains 的区别：主体是"有重量的色块"而不是渐变描线，
 * 所以远看是山，近看有墨的堆积；山脊只做一条断续焦墨，不做三角锥。
 */
export function inkHills(rnd, pal, baseY, layers = 3, opts = {}) {
  const { height = H * 0.2, hue = '#3C5A50', sat = 1 } = opts;
  let s = '<g>';
  for (let l = 0; l < layers; l += 1) {
    const yy = baseY - (layers - 1 - l) * (H * 0.048);
    const amp = height * (0.95 - l * 0.1);
    let d = `M-60,${nf(H + 40)} L-60,${nf(yy)}`;
    let x = -60;
    while (x < W + 60) {
      const w = 250 + rnd() * 320;
      const hh = amp * (0.42 + rnd() * 0.58);
      d += ` C${nf(x + w * 0.2)},${nf(yy - hh * 0.92)} ${nf(x + w * 0.62)},${nf(yy - hh)} ${nf(x + w)},${nf(yy - hh * 0.08)}`;
      x += w;
    }
    d += ` L${nf(W + 60)},${nf(H + 40)} Z`;
    const deep = mix(mix(pal.ink, hue, 0.55), '#16211D', 0.28 * sat);
    const mid = mix(mix(pal.ink, hue, 0.75), pal.bg0, 0.24 + l * 0.12);
    const fade = mix(pal.bg0, '#FFFFFF', 0.3);
    s += `<defs><linearGradient id="hillG${l}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${deep}" stop-opacity="${nf(0.5 - l * 0.07)}"/>
      <stop offset="0.34" stop-color="${mid}" stop-opacity="${nf(0.4 - l * 0.06)}"/>
      <stop offset="0.82" stop-color="${mid}" stop-opacity="${nf(0.16 - l * 0.03)}"/>
      <stop offset="1" stop-color="${fade}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="hillC${l}"><path d="${d}"/></clipPath></defs>`;
    // 洇：先垫一层模糊的淡墨，让山体出纸
    s += `<path d="${d}" fill="${mid}" opacity="${nf(0.16 - l * 0.03)}" filter="url(#soft30)"/>`;
    s += `<path d="${d}" fill="url(#hillG${l})" filter="url(#inkRoughSoft)"/>`;
    // 积墨与擦笔：clip 在山体内，只在脊线下 40% 处出现
    let tex = '';
    for (let i = 0; i < 46; i += 1) {
      const bx = rnd() * (W + 80) - 40;
      const by = yy - amp * (0.05 + rnd() * 0.6);
      const len = 20 + rnd() * 70;
      const ex = bx + len * (0.5 + rnd() * 0.5);
      const ey = by + len * (0.12 + rnd() * 0.3);
      tex += `<path d="M${nf(bx)},${nf(by)} Q${nf((bx + ex) / 2)},${nf((by + ey) / 2 - 4)} ${nf(ex)},${nf(ey)}" stroke="${deep}" stroke-width="${nf(1.4 + rnd() * 4)}" fill="none" stroke-linecap="round" stroke-dasharray="${nf(8 + rnd() * 18)} ${nf(4 + rnd() * 10)}" opacity="${nf(0.04 + rnd() * 0.06)}"/>`;
    }
    s += `<g clip-path="url(#hillC${l})">${tex}</g>`;
    // 山脊：断笔焦墨
    s += `<path d="${d}" fill="none" stroke="${deep}" stroke-width="${nf(2.4 - l * 0.4)}" opacity="${nf(0.26 - l * 0.05)}" stroke-dasharray="40 9 16 6 70 12" filter="url(#inkRoughSoft)"/>`;
    // 山脚白雾：把层与层拉开
    s += `<rect x="-40" y="${nf(yy - amp * 0.22)}" width="${W + 80}" height="${nf(amp * 0.9)}" fill="url(#hillMist)" opacity="${nf(0.55 - l * 0.12)}"/>`;
  }
  s += `<defs><linearGradient id="hillMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(pal.bg0, '#FFFFFF', 0.4)}" stop-opacity="0"/><stop offset="0.55" stop-color="${mix(pal.bg0, '#FFFFFF', 0.5)}" stop-opacity="0.75"/><stop offset="1" stop-color="${mix(pal.bg0, '#FFFFFF', 0.4)}" stop-opacity="0"/></linearGradient></defs>`;
  s += '</g>';
  return s;
}

/** 飞白墨点：沿画面下缘撒几簇，补足"手写"随机性 */
export function inkSplatter(rnd, pal, area = [0.05, 0.55, 0.9, 0.95], count = 26) {
  let s = '';
  for (let i = 0; i < count; i += 1) {
    const x = W * (area[0] + rnd() * (area[2] - area[0]));
    const y = H * (area[1] + rnd() * (area[3] - area[1]));
    const r = 1 + rnd() * 3.6;
    s += `<ellipse cx="${nf(x)}" cy="${nf(y)}" rx="${nf(r)}" ry="${nf(r * (0.5 + rnd() * 0.6))}" fill="${pal.ink}" opacity="${nf(0.05 + rnd() * 0.16)}" transform="rotate(${nf(rnd() * 180)} ${nf(x)} ${nf(y)})"/>`;
  }
  return s;
}

/* ───────────────────────── 红金材质 ───────────────────────── */

/** 礼花爆点：参考图顶部的礼花是"放射短线 + 亮点 + 下落火星"，一条弧线不够。
 *  v2：长短不一 + 尾迹渐隐（用 stroke 渐变），避免"蒲公英"那种等长细线。 */
export function fireworks(cx, cy, R, pal, seed = 11, opts = {}) {
  const rnd = mulberry32(seed);
  const rays = opts.rays ?? 30;
  const color = opts.color ?? mix(pal.acc, '#FFE6A8', 0.45);
  const gid = `fw${Math.round(cx)}${Math.round(cy)}`;
  let s = `<defs><radialGradient id="${gid}" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${mix(color, '#FFFFFF', 0.7)}" stop-opacity="0.95"/>
      <stop offset="0.45" stop-color="${color}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </radialGradient></defs>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${nf(R * 0.46)}" fill="url(#${gid})"/>`;
  for (let i = 0; i < rays; i += 1) {
    const a = (i / rays) * Math.PI * 2 + rnd() * 0.12;
    const r0 = R * (0.1 + rnd() * 0.14);
    // 长短差 3 倍，才有"炸开"的层次
    const r1 = R * (0.36 + rnd() * rnd() * 0.86);
    const x0 = cx + Math.cos(a) * r0;
    const y0 = cy + Math.sin(a) * r0;
    const x1 = cx + Math.cos(a) * r1;
    const y1 = cy + Math.sin(a) * r1;
    s += `<line x1="${nf(x0)}" y1="${nf(y0)}" x2="${nf(x1)}" y2="${nf(y1)}" stroke="${color}" stroke-width="${nf(1.1 + rnd() * 2.2)}" stroke-linecap="round" opacity="${nf(0.3 + rnd() * 0.6)}"/>`;
    if (rnd() > 0.42) {
      s += `<circle cx="${nf(x1)}" cy="${nf(y1)}" r="${nf(1.4 + rnd() * 2.6)}" fill="${mix(color, '#FFFFFF', 0.65)}" opacity="${nf(0.55 + rnd() * 0.45)}"/>`;
    }
  }
  // 下落火星：跟着重力往下拖一小段，而不是随机点
  for (let i = 0; i < 26; i += 1) {
    const a = rnd() * Math.PI * 2;
    const rr = R * (0.55 + rnd() * 0.6);
    const x0 = cx + Math.cos(a) * rr;
    const y0 = cy + Math.sin(a) * rr;
    const len = 6 + rnd() * 26;
    s += `<line x1="${nf(x0)}" y1="${nf(y0)}" x2="${nf(x0 + (rnd() - 0.5) * 8)}" y2="${nf(y0 + len)}" stroke="${color}" stroke-width="${nf(0.8 + rnd() * 1.4)}" stroke-linecap="round" opacity="${nf(0.12 + rnd() * 0.4)}"/>`;
  }
  return s;
}

/** 金箔碎屑：矩形 + 三角混排，带轻微旋转，比纯方点更像"碎金" */
export function goldShards(rnd, pal, count = 40, area = [0, 0, 1, 0.82]) {
  let s = '';
  for (let i = 0; i < count; i += 1) {
    const x = W * (area[0] + rnd() * (area[2] - area[0]));
    const y = H * (area[1] + rnd() * (area[3] - area[1]));
    const w = 3 + rnd() * 7;
    const h = 1.6 + rnd() * 3;
    const rot = rnd() * 180;
    const o = 0.16 + rnd() * 0.5;
    const c = rnd() > 0.5 ? pal.acc2 : mix(pal.acc, '#FFF2C8', 0.5);
    s += rnd() > 0.55
      ? `<rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(h)}" fill="${c}" opacity="${nf(o)}" transform="rotate(${nf(rot)} ${nf(x)} ${nf(y)})"/>`
      : `<path d="M${nf(x)},${nf(y)} l${nf(w)},${nf(h * 0.6)} l${nf(-w * 0.8)},${nf(h)} Z" fill="${c}" opacity="${nf(o)}"/>`;
  }
  return s;
}

/** 绸带（3D 感）：两条反向正弦带 + 明暗分层，替代平面矩形缎带 */
export function silkRibbon(cx, cy, w, pal, seed = 5, opts = {}) {
  const rnd = mulberry32(seed);
  const h = opts.thick ?? 58;
  const amp = opts.amp ?? 11;
  const path = (yOff, thick) => {
    let d = `M${nf(cx - w / 2)},${nf(cy + yOff)}`;
    const n = 8;
    for (let i = 0; i < n; i += 1) {
      const x0 = cx - w / 2 + (w / n) * i;
      const x1 = cx - w / 2 + (w / n) * (i + 1);
      const up = i % 2 === 0 ? -amp : amp * 0.6;
      d += ` C${nf(x0 + w / n * 0.4)},${nf(cy + yOff + up)} ${nf(x1 - w / n * 0.4)},${nf(cy + yOff + up)} ${nf(x1)},${nf(cy + yOff + thick * 0.1)}`;
    }
    d += ` L${nf(cx + w / 2)},${nf(cy + yOff + thick)}`;
    for (let i = n - 1; i >= 0; i -= 1) {
      const x0 = cx - w / 2 + (w / n) * i;
      const x1 = cx - w / 2 + (w / n) * (i + 1);
      const up = i % 2 === 0 ? -amp : amp * 0.6;
      d += ` C${nf(x1 - w / n * 0.4)},${nf(cy + yOff + up + thick)} ${nf(x0 + w / n * 0.4)},${nf(cy + yOff + up + thick)} ${nf(x0)},${nf(cy + yOff + thick * 1.1)}`;
    }
    return `${d} Z`;
  };
  return `<g filter="url(#titleShadow)">
    <defs><linearGradient id="silk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${mix(pal.acc2, '#FFFFFF', 0.55)}"/>
      <stop offset="0.36" stop-color="${pal.acc}"/>
      <stop offset="0.62" stop-color="${mix(pal.acc, '#9C2A10', 0.45)}"/>
      <stop offset="1" stop-color="${mix(pal.acc, '#FFE1A8', 0.35)}"/>
    </linearGradient></defs>
    <path d="${path(14, h)}" fill="${mix(pal.acc, '#7A1B0A', 0.5)}" opacity="0.55"/>
    <path d="${path(0, h)}" fill="url(#silk)"/>
    <path d="${path(0, h * 0.34)}" fill="${mix(pal.acc2, '#FFFFFF', 0.7)}" opacity="${nf(0.25 + rnd() * 0.12)}"/>
  </g>`;
}

/* ───────────────────────── 红金：3D 飘带 ───────────────────────── */

/**
 * 横贯画面的飘带。参考图里那条是"缎带翻转"的读法：
 * 上沿亮、下沿暗、末端收窄并打一个折角，再叠一条模糊投影。
 */
export function swooshRibbon(pal, seed = 13, opts = {}) {
  const rnd = mulberry32(seed);
  const y0 = opts.y ?? H * 0.52;
  const amp = opts.amp ?? 120;
  const thick = opts.thick ?? 150;
  const edge = (dy, swell) => {
    let d = `M-120,${nf(y0 + dy)}`;
    d += ` C${nf(W * 0.18)},${nf(y0 + dy - amp * swell)} ${nf(W * 0.34)},${nf(y0 + dy + amp * 0.6 * swell)} ${nf(W * 0.52)},${nf(y0 + dy - amp * 0.25 * swell)}`;
    d += ` S${nf(W * 0.82)},${nf(y0 + dy + amp * 0.5 * swell)} ${nf(W + 140)},${nf(y0 + dy - amp * 0.35 * swell)}`;
    return d;
  };
  const band = `${edge(-thick / 2, 1)} L${nf(W + 140)},${nf(y0 + thick * 0.62)} ${edge(thick / 2, 1).replace('M', 'L').replace(/ C/, ' C')} Z`;
  const gid = `swoosh${seed}`;
  return `<g>
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0.12" y2="1">
        <stop offset="0" stop-color="${mix(pal.acc2, '#FFF5DA', 0.65)}" stop-opacity="0.95"/>
        <stop offset="0.34" stop-color="${pal.acc}" stop-opacity="0.92"/>
        <stop offset="0.62" stop-color="${mix(pal.acc, '#8E2A10', 0.5)}" stop-opacity="0.88"/>
        <stop offset="1" stop-color="${mix(pal.acc, '#5E1405', 0.66)}" stop-opacity="0.8"/>
      </linearGradient>
    </defs>
    <g filter="url(#titleShadow)" opacity="0.55" transform="translate(0,18)">
      <path d="${band}" fill="${mix(pal.acc, '#4A0E02', 0.7)}"/>
    </g>
    <path d="${band}" fill="url(#${gid})"/>
    <path d="${edge(-thick / 2, 1)}" stroke="${mix(pal.acc2, '#FFFFFF', 0.75)}" stroke-width="${nf(3 + rnd() * 2)}" fill="none" opacity="0.45"/>
    <path d="${edge(thick * 0.1, 1)}" stroke="${mix(pal.acc2, '#FFFFFF', 0.6)}" stroke-width="1.6" fill="none" opacity="0.22"/>
  </g>`;
}

/* ───────────────────────── 波普：网点与放射 ───────────────────────── */

/** 半调网点：中心密、边缘疏，波普封面靠它撑住"印刷感" */
export function halftone(cx, cy, radius, color, seed = 17, opts = {}) {
  const rnd = mulberry32(seed);
  const step = opts.step ?? 26;
  let s = '';
  for (let y = cy - radius; y < cy + radius; y += step * 0.86) {
    for (let x = cx - radius; x < cx + radius; x += step) {
      const d = Math.hypot(x - cx, y - cy) / radius;
      if (d > 1) continue;
      const r = (1 - d) * (opts.max ?? 9) * (0.7 + rnd() * 0.6);
      if (r < 0.8) continue;
      s += `<circle cx="${nf(x + (y / step) % 2 * step * 0.5)}" cy="${nf(y)}" r="${nf(r)}" fill="${color}" opacity="${nf(0.25 + (1 - d) * 0.5)}"/>`;
    }
  }
  return `<g>${s}</g>`;
}

/** 放射线背景（波普常见），从角点发散 */
export function burstRays(cx, cy, color, seed = 19, opts = {}) {
  const rnd = mulberry32(seed);
  const n = opts.count ?? 26;
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.05;
    const w = 0.03 + rnd() * 0.03;
    const R = Math.hypot(W, H) * 1.2;
    s += `<path d="M${cx},${cy} L${nf(cx + Math.cos(a - w) * R)},${nf(cy + Math.sin(a - w) * R)} L${nf(cx + Math.cos(a + w) * R)},${nf(cy + Math.sin(a + w) * R)} Z" fill="${color}" opacity="${nf(0.06 + rnd() * 0.1)}"/>`;
  }
  return s;
}

/* ───────────────────────── 电竞/汽车：速度与能量 ───────────────────────── */

/** 速度线：横向长条，长度/透明度随机，末端带渐隐 */
export function speedLines(pal, seed = 23, opts = {}) {
  const rnd = mulberry32(seed);
  const n = opts.count ?? 26;
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const y = rnd() * H;
    const len = 180 + rnd() * 900;
    const x = rnd() * W - len * 0.3;
    const h = 1 + rnd() * 5;
    const grad = `sp${i}`;
    s += `<defs><linearGradient id="${grad}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${i % 3 ? pal.acc : pal.acc2}" stop-opacity="0"/>
        <stop offset="0.5" stop-color="${i % 3 ? pal.acc : pal.acc2}" stop-opacity="${nf(0.25 + rnd() * 0.45)}"/>
        <stop offset="1" stop-color="${i % 3 ? pal.acc : pal.acc2}" stop-opacity="0"/>
      </linearGradient></defs>`;
    s += `<rect x="${nf(x)}" y="${nf(y)}" width="${nf(len)}" height="${nf(h)}" fill="url(#${grad})"/>`;
  }
  return s;
}

/** 六边形阵列：电竞/发布会背景的"能量网格" */
export function hexField(cx, cy, R, pal, seed = 29, opts = {}) {
  const rnd = mulberry32(seed);
  const r0 = opts.r ?? 30;
  const gap = r0 * 1.78;
  let s = '';
  for (let row = -8; row <= 8; row += 1) {
    for (let col = -10; col <= 10; col += 1) {
      const x = cx + col * gap;
      const y = cy + row * gap * 0.86 + (col % 2 ? gap * 0.43 : 0);
      const d = Math.hypot(x - cx, y - cy) / (R * 1.5);
      if (d > 1) continue;
      const r = r0 * (1 - d * 0.65);
      const pts = [];
      for (let k = 0; k < 6; k += 1) {
        const a = (Math.PI / 3) * k - Math.PI / 6;
        pts.push(`${nf(x + Math.cos(a) * r)},${nf(y + Math.sin(a) * r)}`);
      }
      s += `<polygon points="${pts.join(' ')}" fill="${rnd() > 0.82 ? pal.acc : 'none'}" fill-opacity="${nf(0.08 + rnd() * 0.16)}" stroke="${pal.acc}" stroke-opacity="${nf(0.08 + (1 - d) * 0.3)}" stroke-width="1.1"/>`;
    }
  }
  return `<g>${s}</g>`;
}

/** 世界地图点阵球的 HUD 外环：刻度 + 旋转弧段 */
export function hudRing(cx, cy, R, pal, seed = 31) {
  const rnd = mulberry32(seed);
  let s = '';
  s += `<circle cx="${cx}" cy="${cy}" r="${nf(R * 1.1)}" fill="none" stroke="${pal.acc}" stroke-width="1.2" opacity="0.35" stroke-dasharray="2 10"/>`;
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = R * 1.16;
    const r2 = R * (i % 5 === 0 ? 1.24 : 1.19);
    s += `<line x1="${nf(cx + Math.cos(a) * r1)}" y1="${nf(cy + Math.sin(a) * r1)}" x2="${nf(cx + Math.cos(a) * r2)}" y2="${nf(cy + Math.sin(a) * r2)}" stroke="${pal.acc}" stroke-width="${i % 5 === 0 ? 2 : 1}" opacity="${i % 5 === 0 ? 0.5 : 0.25}"/>`;
  }
  for (let k = 0; k < 3; k += 1) {
    const a0 = rnd() * Math.PI * 2;
    const a1 = a0 + 0.6 + rnd() * 1.1;
    const rr = R * 1.2;
    const x0 = cx + Math.cos(a0) * rr;
    const y0 = cy + Math.sin(a0) * rr;
    const x1 = cx + Math.cos(a1) * rr;
    const y1 = cy + Math.sin(a1) * rr;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    s += `<path d="M${nf(x0)},${nf(y0)} A${nf(rr)},${nf(rr)} 0 ${large} 1 ${nf(x1)},${nf(y1)}" stroke="${pal.acc2}" stroke-width="3" fill="none" opacity="0.55" stroke-linecap="round"/>`;
  }
  return s;
}

/* ───────────────────────── 花鸟：小鸟与横幅 ───────────────────────── */

/** 一对小鸟：肚皮 + 背羽 + 喙 + 眼，站在横幅上（参考图 Collect Cute 的主体） */
export function birdsPair(cx, cy, pal, seed = 83) {
  const rnd = mulberry32(seed);
  const body = mix(pal.acc2, '#FFFFFF', 0.55);
  const wing = mix(pal.acc, '#FFFFFF', 0.25);
  const bird = (x, flip) => `<g transform="translate(${nf(x)},${nf(cy)}) scale(${flip},1)">
    <ellipse cx="0" cy="0" rx="42" ry="34" fill="${body}"/>
    <path d="M-30,-6 q30,-34 62,-6 q-24,14 -62,6 Z" fill="${wing}" opacity="0.9"/>
    <circle cx="30" cy="-24" r="20" fill="${pal.acc2}"/>
    <circle cx="37" cy="-27" r="3.4" fill="#2B2B2B"/>
    <path d="M48,-22 l16,5 l-16,6 Z" fill="${pal.acc}"/>
    <path d="M-34,4 q-22,6 -34,26 q26,-4 40,-16 Z" fill="${wing}" opacity="0.85"/>
  </g>`;
  let s = `<g>${bird(cx - 74, 1)}${bird(cx + 74, -1)}</g>`;
  // 脚下横幅：中间弧形主体 + 两端燕尾，比纯矩形更像"绶带"
  s += `<path d="M${nf(cx - 132)},${nf(cy + 44)} l-58,-16 l0,64 l58,-14 q132,30 264,0 l58,14 l0,-64 l-58,16 q-132,30 -264,0 Z" fill="${mix(pal.acc, '#FFFFFF', 0.3)}" opacity="0.95"/>`;
  s += `<path d="M${nf(cx - 132)},${nf(cy + 44)} q132,30 264,0" stroke="${mix(pal.acc, '#FFFFFF', 0.75)}" stroke-width="3" fill="none" opacity="0.85"/>`;
  s += `<text x="${cx}" y="${nf(cy + 86)}" text-anchor="middle" font-family="'Segoe Script','Segoe Print','STXingkai','KaiTi',cursive" font-size="34" fill="${mix(pal.acc, '#4A2230', 0.55)}" opacity="0.9">Collect</text>`;
  // 小果实/花苞点缀
  for (let i = 0; i < 5; i += 1) {
    const bx = cx - 130 + rnd() * 260;
    const by = cy + 92 + rnd() * 16;
    s += `<circle cx="${nf(bx)}" cy="${nf(by)}" r="${nf(3 + rnd() * 3)}" fill="${pal.acc}" opacity="0.5"/>`;
  }
  return s;
}

/** 五瓣花（花瓣带描边，避免糊成一坨）：花环里原本的圆点花换成它 */
export function blossom(cx, cy, r, pal, seed = 89) {
  const rnd = mulberry32(seed);
  const petal = mix(pal.acc, '#FFFFFF', 0.55);
  let s = '';
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2 + rnd() * 0.1;
    s += `<ellipse cx="${nf(cx + Math.cos(a) * r * 0.62)}" cy="${nf(cy + Math.sin(a) * r * 0.62)}" rx="${nf(r * 0.46)}" ry="${nf(r * 0.36)}" transform="rotate(${nf((a * 180) / Math.PI)} ${nf(cx + Math.cos(a) * r * 0.62)} ${nf(cy + Math.sin(a) * r * 0.62)})" fill="${petal}" stroke="${mix(pal.acc, '#FFFFFF', 0.2)}" stroke-width="1.2" opacity="0.95"/>`;
  }
  s += `<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r * 0.26)}" fill="${pal.acc2}"/>`;
  s += `<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r * 0.1)}" fill="${mix(pal.acc2, '#FFFFFF', 0.7)}"/>`;
  return `<g>${s}</g>`;
}

/**
 * 做旧纸面：几团褐色污渍 + 边缘虫蛀斑 + 四角加深。
 * 只叠在最上面、不改变底色，所以任何纸感风格都能安全追加。
 */
export function paperAged(pal, seed = 1, { stains = 5, worms = 26 } = {}) {
  const rnd = mulberry32(seed);
  let s = '<g>';
  for (let i = 0; i < stains; i += 1) {
    const cx = rnd() * W;
    const cy = rnd() * H;
    const rx = 50 + rnd() * 110;
    s += `<ellipse cx="${nf(cx)}" cy="${nf(cy)}" rx="${nf(rx)}" ry="${nf(rx * (0.4 + rnd() * 0.4))}" fill="${mix(pal.acc2, '#8A6A3A', 0.45)}" opacity="${nf(0.012 + rnd() * 0.02)}" filter="url(#soft30)"/>`;
  }
  for (let i = 0; i < worms; i += 1) {
    const onX = rnd() > 0.5;
    const cx = onX ? (rnd() > 0.5 ? rnd() * 90 : W - rnd() * 90) : rnd() * W;
    const cy = onX ? rnd() * H : (rnd() > 0.5 ? rnd() * 70 : H - rnd() * 70);
    const r = 1.6 + rnd() * 4.2;
    s += `<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r)}" fill="${mix(pal.bg0, '#6B5334', 0.55)}" opacity="${nf(0.1 + rnd() * 0.22)}"/>`;
  }
  // 四角压深，像被翻旧的纸
  const vig = `<radialGradient id="agedVig" cx="0.5" cy="0.5" r="0.78">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="${mix(pal.bg0, '#6B5334', 0.5)}" stop-opacity="0.16"/>
    </radialGradient>`;
  s += `<defs>${vig}</defs><rect width="${W}" height="${H}" fill="url(#agedVig)"/>`;
  s += '</g>';
  return s;
}

/**
 * 满幅网点：Pop 的网点要铺开、且有大小渐变，才像印刷网屏而不是贴了几团圆点。
 */
export function halftoneField(pal, seed = 1, { step = 26, angle = 22, coverage = 0.62, misregistration = 2.2 } = {}) {
  const rnd = mulberry32(seed);
  const cx0 = W * (0.5 + (rnd() - 0.5) * 0.2);
  const cy0 = H * (0.42 + (rnd() - 0.5) * 0.2);
  // 三层分别出点，再按"印版没对齐"的方式整体偏移几像素——
  // 这是波普/丝网印刷最像的那一点，单层网点永远像贴纸。
  const plates = [
    { color: mix(pal.acc, '#FF2D95', 0.65), dx: -misregistration, dy: misregistration * 0.6, op: 0.22 },
    { color: mix(pal.acc2 ?? pal.acc, '#22D3EE', 0.5), dx: misregistration, dy: -misregistration * 0.4, op: 0.18 },
    { color: mix(pal.acc, '#FFD400', 0.55), dx: misregistration * 0.3, dy: misregistration * 1.5, op: 0.16 },
  ];
  let out = '';
  plates.forEach((plate, pi) => {
    let dots = '';
    for (let y = -40; y < H + 40; y += step) {
      for (let x = -40; x < W + 40; x += step) {
        const dx = (x - cx0) / (W * 0.62);
        const dy = (y - cy0) / (H * 0.62);
        const d = Math.sqrt(dx * dx + dy * dy);
        const gate = coverage * (0.92 + (pi === 0 ? 0.08 : pi === 1 ? -0.04 : 0.02));
        if (d > gate + rnd() * 0.12) continue;
        const r = Math.max(0.8, (1 - d / (gate + 0.12)) * step * 0.62);
        dots += `<circle cx="${nf(x + (y % 2 ? step / 2 : 0))}" cy="${nf(y)}" r="${nf(r)}"/>`;
      }
    }
    out += `<g transform="rotate(${angle + (pi - 1) * 3} ${W / 2} ${H / 2}) translate(${nf(plate.dx)} ${nf(plate.dy)})" fill="${plate.color}" opacity="${nf(plate.op)}" style="mix-blend-mode:multiply">${dots}</g>`;
  });
  return out;
}

/**
 * 机体剪影（电竞）：肩甲 + 头盔 + 面罩光带的极简硬边轮廓，做剪影不追细节。
 */
export function mechSilhouette(cx, cy, k, pal) {
  const mid = mix(pal.bg1, '#6E8598', 0.32);
  const dark = mix(pal.bg1, '#000000', 0.72);
  const rim = mix(pal.acc, '#FFFFFF', 0.18);
  let scratches = '';
  for (let i = 0; i < 22; i += 1) {
    const sx = -92 + (i * 37) % 190;
    const sy = -120 + (i * 53) % 280;
    const len = 6 + (i % 5) * 7;
    scratches += `<path d="M${sx},${sy} l${len},${-(i % 3) - 1}" stroke="${mix(mid, '#FFFFFF', 0.35)}" stroke-width="0.9" opacity="${nf(0.06 + (i % 4) * 0.02)}"/>`;
  }
  return `<g transform="translate(${nf(cx)} ${nf(cy)}) scale(${nf(k)})">
    <!-- 接地投影：没有它机体像浮在空中 -->
    <ellipse cx="0" cy="200" rx="246" ry="34" fill="${mix(pal.bg0, '#000000', 0.7)}" opacity="0.6" filter="url(#soft30)"/>
    <ellipse cx="0" cy="188" rx="150" ry="18" fill="#000000" opacity="0.45" filter="url(#soft14)"/>
    <g transform="rotate(-5)">
    <defs>
      <linearGradient id="mechBody" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stop-color="${mix(mid, '#FFFFFF', 0.22)}"/>
        <stop offset="0.38" stop-color="${mid}"/>
        <stop offset="0.72" stop-color="${mix(mid, dark, 0.55)}"/>
        <stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      <linearGradient id="mechChest" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${mix(mid, dark, 0.35)}"/>
        <stop offset="1" stop-color="${dark}"/>
      </linearGradient>
    </defs>
    <!-- 天线 + 后颈 -->
    <path d="M-6,-168 L6,-168 L3,-142 L-3,-142 Z" fill="url(#mechBody)"/>
    <circle cx="0" cy="-170" r="5" fill="${rim}" opacity="0.95"/>
    <!-- 肩甲（左亮右暗，两侧不同角度才不像纸片） -->
    <path d="M-118,10 L-196,54 L-206,150 L-104,150 L-92,64 Z" fill="url(#mechBody)"/>
    <path d="M118,10 L196,54 L206,150 L104,150 L92,64 Z" fill="url(#mechChest)"/>
    <path d="M-196,54 L-206,150 L-186,150 L-178,58 Z" fill="${rim}" opacity="0.26"/>
    <path d="M196,54 L206,150 L186,150 L178,58 Z" fill="${rim}" opacity="0.12"/>
    <!-- 头盔：上宽下窄六边形 + 面罩横缝 -->
    <path d="M-96,44 L-104,-64 L-58,-136 L0,-152 L58,-136 L104,-64 L96,44 L34,72 L-34,72 Z" fill="url(#mechBody)"/>
    <path d="M-74,-112 L-30,-140 L44,-134 L20,-96 Z" fill="${mix(mid, '#FFFFFF', 0.5)}" opacity="0.16"/>
    <path d="M-84,-30 L84,-30 L70,4 L-70,4 Z" fill="${mix(pal.acc, '#04121A', 0.5)}"/>
    <path d="M-62,-26 L62,-26 L54,-6 L-54,-6 Z" fill="${rim}" opacity="0.9"/>
    <path d="M-62,-26 L62,-26 L54,-14 L-54,-14 Z" fill="#FFFFFF" opacity="0.35"/>
    <!-- 胸甲 + 能量核心（外圈辉光 + 内芯） -->
    <path d="M-70,78 L70,78 L96,170 L-96,170 Z" fill="url(#mechChest)"/>
    <circle cx="0" cy="126" r="34" fill="${pal.acc}" opacity="0.35" filter="url(#soft14)"/>
    <circle cx="0" cy="126" r="22" fill="${mix(pal.acc, '#FFFFFF', 0.3)}"/>
    <circle cx="0" cy="126" r="9" fill="#FFFFFF" opacity="0.9"/>
    <!-- 边缘冷光 + 划痕 -->
    <path d="M-96,44 L-104,-64 L-58,-136 L0,-152 L58,-136 L104,-64 L96,44" fill="none" stroke="${rim}" stroke-width="2.6" opacity="0.55"/>
    <path d="M-70,78 L70,78" stroke="${rim}" stroke-width="2" opacity="0.4"/>
    <g>${scratches}</g>
    </g>
  </g>`;
}

export function carSilhouette(cx, cy, k, pal) {
  const body = 'M-250,30 C-250,-6 -206,-26 -150,-34 C-96,-70 20,-78 96,-58 C150,-46 210,-22 250,-4 L250,30 L186,30 A34,34 0 0 0 118,30 L-118,30 A34,34 0 0 0 -186,30 Z';
  const glass = 'M-96,-40 C-46,-62 34,-64 78,-46 L40,-34 L-64,-34 Z';
  return `<g transform="translate(${nf(cx)} ${nf(cy)}) scale(${nf(k)})">
    <defs>
      <linearGradient id="carBody" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stop-color="${mix(pal.acc, '#0A1A28', 0.34)}"/>
        <stop offset="0.42" stop-color="${mix(pal.bg1, '#1B3A52', 0.42)}"/>
        <stop offset="1" stop-color="${mix(pal.bg0, '#000000', 0.45)}"/>
      </linearGradient>
      <linearGradient id="lampBeam" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${mix(pal.acc, '#FFFFFF', 0.55)}" stop-opacity="0.95"/>
        <stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <!-- 接地阴影 + 展台反光：车"落"在展台而不是飘着 -->
    <ellipse cx="0" cy="70" rx="252" ry="22" fill="${mix(pal.bg0, '#000000', 0.65)}" opacity="0.5" filter="url(#soft30)"/>
    <ellipse cx="-152" cy="62" rx="40" ry="10" fill="#000000" opacity="0.45" filter="url(#soft14)"/>
    <ellipse cx="152" cy="62" rx="40" ry="10" fill="#000000" opacity="0.45" filter="url(#soft14)"/>
    <ellipse cx="0" cy="86" rx="212" ry="14" fill="${pal.acc}" opacity="0.18" filter="url(#soft30)"/>
    <path d="${body}" fill="${mix(pal.bg1, '#000000', 0.35)}" opacity="0.95" filter="url(#soft14)"/>
    <path d="${body}" fill="url(#carBody)" opacity="0.97"/>
    <!-- 车顶高光：沿上缘一条细亮线，车漆才不像贴纸 -->
    <path d="M-150,-34 C-96,-70 20,-78 96,-58" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.65)}" stroke-width="3" opacity="0.55"/>
    <path d="${glass}" fill="${pal.acc}" opacity="0.34"/>
    <path d="${glass}" fill="#FFFFFF" opacity="0.08"/>
    <!-- 贯穿式灯带：本体 + 两侧渐隐光束 -->
    <rect x="-236" y="1" width="472" height="6" rx="3" fill="${mix(pal.acc, '#FFFFFF', 0.35)}" opacity="0.95"/>
    <rect x="-236" y="1" width="472" height="6" rx="3" fill="${pal.acc}" opacity="0.6" filter="url(#soft6)"/>
    <rect x="-300" y="0" width="120" height="8" fill="url(#lampBeam)" opacity="0.55"/>
    <rect x="180" y="0" width="120" height="8" fill="url(#lampBeam)" opacity="0.4" transform="translate(-360 0) scale(-1 1)"/>
    <!-- 轮毂：外胎 + 轮辋环 + 内芯高光 -->
    ${[-152, 152].map((wx) => `<g>
      <circle cx="${wx}" cy="30" r="34" fill="${mix(pal.bg0, '#000000', 0.5)}"/>
      <circle cx="${wx}" cy="30" r="34" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.2)}" stroke-width="2.6" opacity="0.85"/>
      <circle cx="${wx}" cy="30" r="20" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.35)}" stroke-width="3" opacity="0.55"/>
      <circle cx="${wx}" cy="30" r="8" fill="${mix(pal.acc, '#FFFFFF', 0.4)}" opacity="0.8"/>
    </g>`).join('')}
  </g>`;
}

/**
 * 展示罩：发布会常见"展台玻璃罩"——圆角轮廓 + 底部反光 + 两侧竖光。
 * 只画轮廓与高光，不填色，压在剪影之上才像"罩住"。
 */
export function displayCase(cx, cy, w, h, pal) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<g>
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(h)}" rx="18" fill="none" stroke="${pal.acc}" stroke-opacity="0.34" stroke-width="2"/>
    <rect x="${nf(x + 6)}" y="${nf(y + 6)}" width="${nf(w - 12)}" height="${nf(h - 12)}" rx="14" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.4)}" stroke-opacity="0.16" stroke-width="1"/>
    <ellipse cx="${nf(cx)}" cy="${nf(y + h - 16)}" rx="${nf(w * 0.42)}" ry="14" fill="${pal.acc}" opacity="0.22" filter="url(#soft14)"/>
    <path d="M${nf(x + 26)},${nf(y + h - 40)} L${nf(x + 26)},${nf(y + 40)}" stroke="${mix(pal.acc, '#FFFFFF', 0.6)}" stroke-width="2" opacity="0.18"/>
    <path d="M${nf(x + w - 26)},${nf(y + h - 40)} L${nf(x + w - 26)},${nf(y + 40)}" stroke="${mix(pal.acc, '#FFFFFF', 0.6)}" stroke-width="2" opacity="0.12"/>
  </g>`;
}
