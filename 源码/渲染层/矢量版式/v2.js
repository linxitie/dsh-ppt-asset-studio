/**
 * v2 版式引擎（对照参考图重做的一层）
 *
 * 为什么要另起一层：v1 的通用版式只解决"能看"，参考图的差距集中在四件事上——
 * 1) 封面是「构图」不是「居中大字」：主视觉（光球/线框球/花枝/山形/光带）占据 40-60% 画面，
 *    标题与它错位咬合，还要有英文行、细线、署名带这些二级信息；
 * 2) 内容页是「图解」不是「四张卡」：时间轴、模块矩阵、中心节点、数据面板各有连接关系；
 * 3) 装饰是「成体系的纹样」：网格网、环带、水波、花枝、光带——同族复用，不能随手撒点；
 * 4) 留白与字号梯度是硬约束：眉标/标题/英文/正文/页脚五级，最大最小差 4 倍以上。
 *
 * 本文件只做确定性合成（无随机外部依赖），风格差异全部来自 card.layout / ornament 声明。
 */
import {
  W,
  H,
  MARGIN,
  esc,
  mix,
  nf,
  clamp,
  isCJK,
  textWidth,
  mulberry32,
  hashString,
  fitTitle,
  defsShared,
  resolveText,
  vignette,
  grainOverlay,
  bokeh,
  rays,
  particles,
  seal,
  hairline,
  chipLabel,
} from '../基础绘图/compose.js';
import {
  dotGlobe,
  hudRing,
  paperFiber,
  brushMountains,
  inkSplatter,
  fireworks,
  goldShards,
  silkRibbon,
  swooshRibbon,
  roughEdgeFilter,
  paperFiberFilter,
  roughEdgeSoftFilter,
  halftone,
  burstRays,
  speedLines,
  hexField,
  birdsPair,
  blossom,
  displayCase,
  paperAged,
  halftoneField,
  mechSilhouette,
  carSilhouette,
} from '../基础绘图/textures.js';

const F = {
  sans: "'Microsoft YaHei','PingFang SC','Noto Sans SC','Source Han Sans SC',system-ui,sans-serif",
  serif: "'Noto Serif SC','Source Han Serif SC','Songti SC','SimSun',serif",
  hand: "'LXGW WenKai','STXingkai','Segoe Print','KaiTi','STKaiti','Microsoft YaHei',cursive",
  mono: "'JetBrains Mono','Cascadia Mono','Consolas','Noto Sans Mono',monospace",
};

/* ───────────────────────────── 纹样库 ───────────────────────────── */

/** 网格网：按抖动栅格连成三角形（低多边形感），节点发光。
 *  参考图的科技底纹不是散点，是"三角网 + 少量高亮节点"，所以按格子连，而不是按距离连。 */
function meshNet(rnd, pal, opts = {}) {
  const cols = opts.cols ?? 22;
  const rows = opts.rows ?? 12;
  const opacity = opts.opacity ?? 0.5;
  const dx = W / (cols - 1);
  const dy = H / (rows - 1);
  const grid = [];
  for (let r = 0; r < rows; r += 1) {
    const row = [];
    for (let c = 0; c < cols; c += 1) {
      row.push({
        x: c * dx + (rnd() - 0.5) * dx * 0.6,
        y: r * dy + (rnd() - 0.5) * dy * 0.6,
        hot: rnd(),
      });
    }
    grid.push(row);
  }
  let tris = '';
  let dots = '';
  for (let r = 0; r < rows - 1; r += 1) {
    for (let c = 0; c < cols - 1; c += 1) {
      const a = grid[r][c];
      const b = grid[r][c + 1];
      const d = grid[r + 1][c];
      const e = grid[r + 1][c + 1];
      tris += `<path d="M${nf(a.x)},${nf(a.y)} L${nf(b.x)},${nf(b.y)} L${nf(d.x)},${nf(d.y)} Z"/>`;
      tris += `<path d="M${nf(b.x)},${nf(b.y)} L${nf(e.x)},${nf(e.y)} L${nf(d.x)},${nf(d.y)} Z"/>`;
      if (a.hot > 0.93) dots += `<circle cx="${nf(a.x)}" cy="${nf(a.y)}" r="3.4"/>`;
      if (e.hot > 0.95) dots += `<circle cx="${nf(e.x)}" cy="${nf(e.y)}" r="2.4"/>`;
    }
  }
  return `<g opacity="${opacity}">
    <g stroke="${pal.acc}" stroke-width="1" fill="none" opacity="0.3">${tris}</g>
    <g fill="${mix(pal.acc, '#FFFFFF', 0.5)}">${dots}</g>
  </g>`;
}

/** 环带簇：三层椭圆环 + 刻度 + 节点光点。大数据/科技封面的主视觉。 */
function torusCluster(cx, cy, r, pal, seed = 7) {
  const rnd = mulberry32(seed);
  let rings = '';
  const specs = [
    { rx: r, ry: r * 0.38, rot: -16, w: 5, o: 0.9, c: pal.acc },
    { rx: r * 0.78, ry: r * 0.3, rot: 22, w: 3, o: 0.7, c: pal.acc2 },
    { rx: r * 1.16, ry: r * 0.46, rot: -42, w: 2, o: 0.45, c: pal.acc },
  ];
  for (const s of specs) {
    rings += `<ellipse cx="${cx}" cy="${cy}" rx="${nf(s.rx)}" ry="${nf(s.ry)}" transform="rotate(${s.rot} ${cx} ${cy})" fill="none" stroke="${s.c}" stroke-width="${s.w}" opacity="${s.o}"/>`;
  }
  // 环上刻度：参考图的三环是"仪表盘"，不是装饰椭圆
  let ticks = '';
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * (r * 1.02);
    const y1 = cy + Math.sin(a) * (r * 0.39);
    const len = i % 4 === 0 ? 16 : 8;
    const x2 = cx + Math.cos(a) * (r * 1.02 + len);
    const y2 = cy + Math.sin(a) * (r * 0.39 + len * 0.4);
    ticks += `<line x1="${nf(x1)}" y1="${nf(y1)}" x2="${nf(x2)}" y2="${nf(y2)}" stroke="${pal.acc}" stroke-width="2" opacity="${i % 4 === 0 ? 0.55 : 0.28}"/>`;
  }
  // 环上节点
  let nodes = '';
  for (let i = 0; i < 22; i += 1) {
    const t = (i / 22) * Math.PI * 2;
    const rad = s => s;
    const x = cx + Math.cos(t) * r * rad(1) + (rnd() - 0.5) * 30;
    const y = cy + Math.sin(t) * r * 0.38 + (rnd() - 0.5) * 26;
    nodes += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(2 + rnd() * 4)}" fill="${rnd() > 0.5 ? pal.acc : pal.acc2}" opacity="${nf(0.35 + rnd() * 0.55)}"/>`;
  }
  return `<g>
    <ellipse cx="${cx}" cy="${cy}" rx="${nf(r * 1.05)}" ry="${nf(r * 0.42)}" fill="${pal.acc}" opacity="0.1" filter="url(#soft30)"/>
    ${rings}${ticks}${nodes}
    <circle cx="${cx}" cy="${cy}" r="${nf(r * 0.5)}" fill="url(#heroCore)" opacity="0.55"/>
  </g>`;
}

/** 斜向光带：发布会/汽车类封面的速度感。 */
function streaks(pal, seed = 3) {
  const rnd = mulberry32(seed);
  let s = '';
  for (let i = 0; i < 7; i += 1) {
    const y = -120 + i * 190 + rnd() * 60;
    const h = 8 + rnd() * 26;
    const op = 0.05 + rnd() * 0.16;
    s += `<rect x="-200" y="${nf(y)}" width="${W + 400}" height="${nf(h)}" fill="url(#streakGrad)" opacity="${nf(op)}" transform="rotate(-11 ${W / 2} ${H / 2})" filter="url(#soft14)"/>`;
  }
  return `<g>${s}</g>`;
}

/** 花环：沿圆弧排叶片（水滴形，沿切线旋转）+ 花簇。参考图的角落是"枝叶成框"，不是一串圆点。 */
function floralWreath(cx, cy, r, a0, a1, pal, seed, opts = {}) {
  const rnd = mulberry32(seed);
  const n = opts.count ?? 26;
  const dir = opts.dir ?? 1;
  let leaves = '';
  let flowers = '';
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const a = a0 + (a1 - a0) * t;
    const rr = r + (rnd() - 0.5) * 26;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    const tangent = (a + Math.PI / 2) * (180 / Math.PI);
    const len = 34 + rnd() * 34;
    const wid = 14 + rnd() * 12;
    const leaf = `<path d="M0,0 C${nf(len * 0.35)},${nf(-wid)} ${nf(len * 0.8)},${nf(-wid * 0.7)} ${nf(len)},0 C${nf(len * 0.8)},${nf(wid * 0.7)} ${nf(len * 0.35)},${nf(wid)} 0,0 Z" fill="${i % 4 === 0 ? pal.acc2 : mix(pal.acc, '#FFFFFF', 0.12 + rnd() * 0.45)}" opacity="${nf(0.55 + rnd() * 0.35)}"/>`;
    leaves += `<g transform="translate(${nf(x)},${nf(y)}) rotate(${nf(tangent + dir * (58 + rnd() * 26))})">${leaf}</g>`;
    if (i % 7 === 3) {
      flowers += blossom(x, y, 17 + rnd() * 8, pal, seed + i);
    }
  }
  return `<g>${leaves}${flowers}</g>`;
}

/** 角落花环：圆心放在画面角外，弧线才会"贴角成框"（原来圆心放在角内，枝叶就飘到画面中间）。
 *  两圈半径 + 主枝路径，让叶片密集叠压，接近参考图的插画密度。 */
function cornerWreath(corner, pal, seed) {
  const isLeft = corner.includes('left');
  const isTop = corner.includes('top');
  const cx = isLeft ? -60 : W + 60;
  const cy = isTop ? -60 : H + 60;
  const rad = (d) => (d * Math.PI) / 180;
  const a0 = isTop ? rad(6) : rad(186);
  const a1 = isTop ? rad(84) : rad(264);
  let out = '';
  out += floralWreath(cx, cy, 320, a0, a1, pal, seed, { count: 30, dir: isLeft ? 1 : -1 });
  out += floralWreath(cx, cy, 402, a0 + 0.05, a1 - 0.05, pal, seed + 7, { count: 26, dir: isLeft ? -1 : 1 });
  // 主枝
  const p0 = [cx + Math.cos(a0) * 356, cy + Math.sin(a0) * 356];
  const p1 = [cx + Math.cos((a0 + a1) / 2) * 388, cy + Math.sin((a0 + a1) / 2) * 388];
  const p2 = [cx + Math.cos(a1) * 330, cy + Math.sin(a1) * 330];
  out += `<path d="M${nf(p0[0])},${nf(p0[1])} Q${nf(p1[0])},${nf(p1[1])} ${nf(p2[0])},${nf(p2[1])}" stroke="${mix(pal.acc2, '#5B7A5A', 0.35)}" stroke-width="4" fill="none" opacity="0.5"/>`;
  return `<g>${out}</g>`;
}

/** 海水江崖纹：中国风的成组弧线波浪。 */
function waveBand(y, pal, rows = 3, opacity = 0.5) {
  let s = '';
  for (let row = 0; row < rows; row += 1) {
    const ry = y + row * 34;
    let d = `M-40,${nf(ry)}`;
    for (let x = -40; x < W + 80; x += 80) {
      d += ` q40,-46 80,0`;
    }
    s += `<path d="${d}" fill="none" stroke="${row % 2 ? pal.acc2 : pal.acc}" stroke-width="${nf(3.4 - row * 0.5)}" opacity="${nf(opacity - row * 0.1)}"/>`;
  }
  return s;
}

/** 山形（水墨）：三层轮廓 + 轻微模糊，底部压深。 */
function inkMountains(rnd, pal, baseY, layers = 3) {
  let s = '';
  for (let l = 0; l < layers; l += 1) {
    const yy = baseY + l * 60;
    const alpha = 0.14 + l * 0.13;
    let d = `M-60,${H} L-60,${nf(yy)}`;
    let x = -60;
    while (x < W + 60) {
      const step = 180 + rnd() * 220;
      const peak = yy - (60 + rnd() * 190) * (1 - l * 0.22);
      d += ` Q${nf(x + step * 0.45)},${nf(peak)} ${nf(x + step)},${nf(yy)}`;
      x += step;
    }
    d += ` L${W + 60},${H} Z`;
    s += `<path d="${d}" fill="${mix(mix(pal.ink, '#5B7A6A', 0.55), pal.bg0, 0.45 + l * 0.16)}" opacity="${nf(alpha + 0.12)}" ${l === 0 ? 'filter="url(#soft14)"' : ''}/>`;
  }
  return s;
}

/** 金色礼花/绸带（红金庆典封面）。 */
function goldWaves(pal, y, seed = 5) {
  const rnd = mulberry32(seed);
  let s = '';
  for (let i = 0; i < 3; i += 1) {
    const yy = y + i * 66;
    let d = `M-60,${nf(yy)}`;
    for (let x = -60; x < W + 120; x += 240) {
      d += ` q120,${nf(-70 - i * 20 + rnd() * 30)} 240,0`;
    }
    s += `<path d="${d}" fill="none" stroke="url(#goldLine)" stroke-width="${nf(10 - i * 2.4)}" opacity="${nf(0.5 - i * 0.12)}" filter="url(#soft6)"/>`;
  }
  return s;
}

/* ───────────────────────────── defs ───────────────────────────── */

function v2defs(card, pal) {
  const dark = Boolean(card?.bg?.dark);
  return `${defsShared(pal)}${roughEdgeFilter()}${roughEdgeSoftFilter()}${paperFiberFilter()}
  <radialGradient id="heroCore" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="${mix(pal.acc, '#FFFFFF', 0.55)}" stop-opacity="0.95"/>
    <stop offset="0.55" stop-color="${pal.acc}" stop-opacity="0.35"/>
    <stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="streakGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${pal.acc}" stop-opacity="0"/>
    <stop offset="0.45" stop-color="${mix(pal.acc, '#FFFFFF', 0.4)}" stop-opacity="0.85"/>
    <stop offset="1" stop-color="${pal.acc2}" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="goldLine" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${pal.acc2}" stop-opacity="0.2"/>
    <stop offset="0.35" stop-color="${mix(pal.acc2, '#FFF3C4', 0.6)}" stop-opacity="0.95"/>
    <stop offset="0.7" stop-color="${pal.acc}" stop-opacity="0.8"/>
    <stop offset="1" stop-color="${pal.acc2}" stop-opacity="0.2"/>
  </linearGradient>
  <linearGradient id="inkVeil" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${pal.bg0}" stop-opacity="0"/>
    <stop offset="0.55" stop-color="${pal.bg0}" stop-opacity="0.25"/>
    <stop offset="1" stop-color="${pal.bg0}" stop-opacity="0.72"/>
  </linearGradient>
  <linearGradient id="sideFade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${pal.bg0}" stop-opacity="${dark ? 0.9 : 0.95}"/>
    <stop offset="0.55" stop-color="${pal.bg0}" stop-opacity="0.55"/>
    <stop offset="1" stop-color="${pal.bg0}" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${pal.acc}"/>
    <stop offset="1" stop-color="${mix(pal.acc, '#000000', 0.3)}"/>
  </linearGradient>`;
}

/* ───────────────────────────── 文字块 ───────────────────────────── */

function textLine({ card, pal, text, x, y, size, color, family = 'head', weight, tracking = 0, align = 'start', opacity = 1 }) {
  const fill = color || pal.ink;
  const ff = F[card?.type?.[family] || (family === 'body' ? card?.type?.body : card?.type?.head) || 'sans'] || F.sans;
  const w = weight ?? (family === 'head' ? 800 : 400);
  return `<text x="${nf(x)}" y="${nf(y)}" font-family="${ff}" font-size="${nf(size)}" font-weight="${w}" fill="${fill}" text-anchor="${align}" letter-spacing="${nf(tracking)}" opacity="${nf(opacity)}">${esc(text)}</text>`;
}

function multiline({ card, pal, lines, x, y, size, lineHeight, color, weight = 800, align = 'start', tracking = 0 }) {
  const ff = F[card?.type?.head || 'sans'] || F.sans;
  return lines
    .map((l, i) => `<text x="${nf(x)}" y="${nf(y + i * lineHeight)}" font-family="${ff}" font-size="${nf(size)}" font-weight="${weight}" fill="${color || pal.ink}" text-anchor="${align}" letter-spacing="${nf(tracking)}">${esc(l)}</text>`)
    .join('');
}

/* ───────────────────────────── 封面：主视觉右 ───────────────────────────── */

function coverHeroRight({ card, pal, rnd, text }) {
  const dark = Boolean(card?.bg?.dark);
  const eyebrow = text.eyebrow || '';
  const fit = fitTitle(text.title, W * 0.56, 1, 124, 74);
  const fitSafe = fit.lines.length === 1 ? fit : fitTitle(text.title, W * 0.5 - MARGIN, 2, 124, 74);
  const totalH = fitSafe.lines.length * fitSafe.size * 1.24;
  const titleY = H * 0.44 - totalH / 2 + fitSafe.size * 0.86;
  const heroX = W * 0.72;
  const heroY = H * 0.46;
  const heroR = 300;

  let s = '';
  // 左→右的压暗，保证文字区干净
  s += `<rect width="${W}" height="${H}" fill="url(#sideFade)"/>`;
  s += meshNet(rnd, pal, { opacity: dark ? 0.55 : 0.28 });
  if (ornamentOf(card) === 'torus') s += torusCluster(heroX, heroY, heroR, pal, 11);
  if (ornamentOf(card) === 'globe' || ornamentOf(card) === 'dotglobe') {
    s += `<circle cx="${heroX}" cy="${heroY}" r="${heroR * 0.92}" fill="url(#heroCore)" opacity="${dark ? 0.55 : 0.35}"/>`;
    s += dotGlobe(heroX, heroY, heroR * 0.82, pal, 19, {
      step: dark ? 2.2 : 2.6,
      dot: dark ? 2.6 : 2.5,
      // 浅底上点要更深才有"亮点在球体上"的对比
      color: dark ? pal.acc : mix(pal.acc, '#0E3B34', 0.45),
      contrast: dark ? 1 : 1.25,
    });
    s += hudRing(heroX, heroY, heroR * 0.82, pal, 31);
  }
  if (ornamentOf(card) === 'streaks') s += streaks(pal, 9);
  // 机体/车形：先给一团同色氛围光，再压剪影，暗底上才有"实物立在场景里"的体积
  if (ornamentOf(card) === 'mech' || ornamentOf(card) === 'car') {
    s += `<circle cx="${heroX}" cy="${heroY}" r="${heroR * 0.95}" fill="url(#heroCore)" opacity="${dark ? 0.5 : 0.3}"/>`;
    s += ornamentOf(card) === 'car'
      ? carSilhouette(heroX, heroY + 40, 0.92, pal) + displayCase(heroX, heroY + 30, heroR * 2.1, heroR * 1.15, pal)
      : mechSilhouette(heroX, heroY + 26, 1.3, pal);
  }
  s += particles(rnd, pal, 46);
  s += bokeh(rnd, pal, 12, dark);

  s += `<rect width="${W}" height="${H}" fill="url(#bottomVeil)" opacity="${dark ? 0.55 : 0.35}"/>`;

  // 文字区
  if (eyebrow) s += textLine({ card, pal, text: eyebrow, x: MARGIN, y: titleY - fitSafe.size * 1.5, size: 26, color: pal.acc, family: 'body', tracking: 6 });
  s += multiline({ card, pal, lines: fitSafe.lines, x: MARGIN, y: titleY, size: fitSafe.size, lineHeight: fitSafe.size * 1.16, color: pal.ink, weight: 800 });
  const afterTitle = titleY + (fitSafe.lines.length - 1) * fitSafe.size * 1.16;
  s += `<rect x="${MARGIN + 2}" y="${nf(afterTitle + 46)}" width="86" height="4" fill="${pal.acc}"/>`;
  if (text.subtitle) s += textLine({ card, pal, text: text.subtitle, x: MARGIN, y: nf(afterTitle + 122), size: 34, color: dark ? mix(pal.ink, '#FFFFFF', 0.25) : pal.sub, family: 'body' });
  if (text.english) s += textLine({ card, pal, text: text.english, x: MARGIN, y: nf(afterTitle + 176), size: 22, color: pal.acc2, family: 'mono', tracking: 3, opacity: 0.8 });

  // 底部署名带
  const by = H - 116;
  s += `<rect x="${MARGIN - 24}" y="${by - 44}" width="520" height="2" fill="${pal.acc}" opacity="0.5"/>`;
  s += textLine({ card, pal, text: text.presenter || '', x: MARGIN, y: by, size: 26, color: dark ? pal.acc2 : pal.ink, family: 'body', opacity: 0.95 });
  s += textLine({ card, pal, text: text.date || '', x: MARGIN + 420, y: by, size: 26, color: pal.sub, family: 'body', opacity: 0.75 });
  s += textLine({ card, pal, text: text.footer || 'CEA · 2026', x: W - MARGIN, y: by, size: 20, color: pal.sub, family: 'mono', align: 'end', tracking: 2, opacity: 0.6 });
  return s;
}

/* ───────────────────────────── 封面：左侧色带 ───────────────────────────── */

function coverBandLeft({ card, pal, rnd, text }) {
  const dark = Boolean(card?.bg?.dark);
  const bandW = 300;
  const fit = fitTitle(text.title, W - bandW - MARGIN * 2 - (ornamentOf(card) === 'car' || ornamentOf(card) === 'mech' ? W * 0.26 : 0), 2, 108, 66);
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#sideFade)"/>';
  s += streaks(pal, 4);
  s += meshNet(rnd, pal, { opacity: dark ? 0.35 : 0.18, cols: 30, rows: 12 });
  // 竖色带 + 竖排英文
  s += `<rect x="0" y="0" width="${bandW}" height="${H}" fill="url(#bandFill)" opacity="0.92"/>`;

  // LOGO 标记：菱形 + 内圈，色带上没有标记会显得"空一条"
  s += `<g opacity="0.9">
    <rect x="${bandW / 2 - 26}" y="${H * 0.1 - 26}" width="52" height="52" transform="rotate(45 ${bandW / 2} ${H * 0.1})" fill="none" stroke="${mix(pal.bg0, '#FFFFFF', 0.62)}" stroke-width="2.4"/>
    <circle cx="${bandW / 2}" cy="${H * 0.1}" r="9" fill="${mix(pal.bg0, '#FFFFFF', 0.75)}"/>
  </g>`;
  s += `<circle cx="${bandW / 2}" cy="${H * 0.2}" r="42" fill="none" stroke="${mix(pal.bg0, '#FFFFFF', 0.45)}" stroke-width="1.6" opacity="0.65"/>`;
  s += `<text x="${bandW / 2}" y="${H * 0.2 + 11}" text-anchor="middle" font-family="${F.mono}" font-size="28" fill="${mix(pal.bg0, '#FFFFFF', 0.78)}" opacity="0.5">${esc(String(text.page ?? 1).padStart(2, '0'))}</text>`;
  // 竖排中文题名（取标题前 6 字），给色带一个"信息主体"
  // 色带上的竖排题名用风格名（4-6 字），标题本身已经在大字区，竖排再截一段会很怪
  const vtitle = String(text.bandTitle || card?.name || '商业计划').slice(0, 6);
  // 竖排题名是版式装饰（一个字一个 text 会被 pptx 拆成 6 个文本框），
  // 用带 transform 的 <g> 包住，抽取器会把它留在背景里
  s += `<g transform="translate(0 0)">${[...vtitle]
    .map((ch, i) => `<text x="${bandW / 2 + 12}" y="${nf(H * 0.38 + i * 58)}" text-anchor="middle" font-family="${F[card?.type?.head || 'serif']}" font-size="44" fill="${mix(pal.bg0, '#FFFFFF', 0.86)}" opacity="0.92">${esc(ch)}</text>`)
    .join('')}</g>`;

  // 右侧主视觉：色带版式原本右半边只剩网格，车形/机体要占住这块
  const bandOrn = ornamentOf(card);
  if (bandOrn === 'car' || bandOrn === 'mech') {
    s += `<circle cx="${W * 0.78}" cy="${H * 0.5}" r="${H * 0.32}" fill="url(#heroCore)" opacity="${dark ? 0.55 : 0.32}"/>`;
    s += bandOrn === 'car'
      ? carSilhouette(W * 0.74, H * 0.54, 0.86, pal) + displayCase(W * 0.74, H * 0.52, 620, 330, pal)
      : mechSilhouette(W * 0.78, H * 0.5, 0.95, pal);
  }

  const x0 = bandW + MARGIN;
  const titleY = H * 0.48;
  if (text.eyebrow) s += textLine({ card, pal, text: text.eyebrow, x: x0, y: titleY - fit.size * 1.6, size: 24, color: pal.acc, family: 'body', tracking: 6 });
  s += multiline({ card, pal, lines: fit.lines, x: x0, y: titleY, size: fit.size, lineHeight: fit.size * 1.18, color: pal.ink, weight: 800 });
  const after = titleY + (fit.lines.length - 1) * fit.size * 1.18;
  if (text.subtitle) s += textLine({ card, pal, text: text.subtitle, x: x0, y: after + 88, size: 30, color: pal.sub, family: 'body' });
  s += `<rect x="${x0}" y="${nf(after + 130)}" width="600" height="1.5" fill="${pal.acc}" opacity="0.45"/>`;
  s += textLine({ card, pal, text: text.presenter || '', x: x0, y: nf(after + 196), size: 24, color: dark ? pal.acc2 : pal.ink, family: 'body', opacity: 0.9 });
  s += textLine({ card, pal, text: text.date || '', x: x0 + 360, y: nf(after + 196), size: 24, color: pal.sub, family: 'body', opacity: 0.7 });
  s += textLine({ card, pal, text: text.footer || '', x: W - MARGIN, y: H - 72, size: 20, color: pal.sub, family: 'mono', align: 'end', tracking: 2, opacity: 0.55 });
  return s;
}

/* ───────────────────────────── 封面：花枝纸（小清新/教育） ───────────────────────────── */

function coverFreshFrame({ card, pal, rnd, text }) {
  const fit = fitTitle(text.title, W * 0.62, 2, 110, 66);
  const cy = H * 0.46;
  let s = `<rect width="${W}" height="${H}" fill="url(#sideFade)" opacity="0.5"/>`;
  if (ornamentOf(card) === 'ink') s += inkMountains(rnd, pal, H * 0.62, 3);
  if (ornamentOf(card) === 'wave') s += `<g opacity="0.45">${waveBand(H * 0.74, pal, 4, 0.55)}</g>`;
  // 对角花环：圆心放到画面角外，弧线贴角成框
  s += cornerWreath('top-left', pal, 21);
  s += cornerWreath('bottom-right', pal, 33);
  s += `<rect x="${MARGIN / 2}" y="${MARGIN / 2}" width="${W - MARGIN}" height="${H - MARGIN}" fill="none" stroke="${pal.acc}" stroke-width="2" stroke-dasharray="12 10" opacity="0.35"/>`;

  const totalH = fit.lines.length * fit.size * 1.2;
  const titleY = cy - totalH / 2 + fit.size * 0.84;
  if (text.eyebrow) s += textLine({ card, pal, text: text.eyebrow, x: W / 2, y: titleY - fit.size * 1.42, size: 26, color: pal.acc, family: 'body', tracking: 8, align: 'middle' });
  s += multiline({ card, pal, lines: fit.lines, x: W / 2, y: titleY, size: fit.size, lineHeight: fit.size * 1.14, color: pal.ink, align: 'middle' });
  const after = titleY + (fit.lines.length - 1) * fit.size * 1.14;
  if (text.english) s += textLine({ card, pal, text: text.english, x: W / 2, y: nf(after + 62), size: 26, color: pal.acc2, family: 'mono', tracking: 4, align: 'middle', opacity: 0.85 });
  if (text.subtitle) s += textLine({ card, pal, text: text.subtitle, x: W / 2, y: nf(after + 118), size: 30, color: pal.sub, family: 'body', align: 'middle' });
  s += hairline(pal, W / 2 - 90, after + 156, W / 2 + 90, 0.5);
  s += textLine({ card, pal, text: text.presenter || '', x: W / 2, y: nf(after + 226), size: 26, color: pal.ink, family: 'body', align: 'middle', opacity: 0.9 });
  s += textLine({ card, pal, text: text.date || '', x: W / 2, y: nf(after + 268), size: 22, color: pal.sub, family: 'body', align: 'middle', opacity: 0.7 });
  return s;
}

/* ───────────────────────────── 封面：水墨纸本（国潮/书香） ───────────────────────────── */

function coverInk({ card, pal, rnd, text }) {
  const fit = fitTitle(text.title, W * 0.6, 1, 128, 76);
  const cy = H * 0.46;
  let s = '';
  // 远山先画（更淡更高），再压主山体，才有"远-中-近"三层
  s += `<g opacity="0.26">${brushMountains(rnd, { ...pal, ink: mix(pal.ink, pal.bg0, 0.42) }, H * 0.5, 1)}</g>`;
  s += brushMountains(rnd, pal, H * 0.62, 3);
  s += inkSplatter(rnd, pal, [0.04, 0.5, 0.62, 0.94], 30);
  s += `<defs><linearGradient id="inkWater" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${mix(pal.bg0, '#FFFFFF', 0.5)}" stop-opacity="0"/>
      <stop offset="0.45" stop-color="${mix(pal.bg0, '#FFFFFF', 0.55)}" stop-opacity="0.75"/>
      <stop offset="1" stop-color="${mix(pal.bg0, '#FFFFFF', 0.3)}" stop-opacity="0.95"/>
    </linearGradient></defs>`;
  // 水面留白：压在山脚之上、画面底边之上，只负责"收口"
  s += `<rect x="0" y="${H * 0.8}" width="${W}" height="${H * 0.2}" fill="url(#inkWater)" opacity="0.6"/>`;
  let refl = '';
  for (let i = 0; i < 22; i += 1) {
    const rx = rnd() * W;
    const ry = H * (0.82 + rnd() * 0.13);
    const rl = 30 + rnd() * 150;
    refl += `<path d="M${nf(rx)},${nf(ry)} h${nf(rl)}" stroke="${mix(pal.ink, '#FFFFFF', 0.62)}" stroke-width="${nf(0.8 + rnd() * 1.6)}" opacity="${nf(0.04 + rnd() * 0.07)}" stroke-linecap="round"/>`;
  }
  s += refl;
  s += paperFiber(pal, 0.55);
  s += paperAged(pal, 17, { stains: 6, worms: 30 });
  // 朱日：柔和外晕 + 实心日轮，去掉"空心圈"那种贴纸感
  s += `<defs><radialGradient id="sunInk" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${mix(pal.acc, '#FF8A5B', 0.5)}"/>
      <stop offset="0.7" stop-color="${mix(pal.acc, '#B3231F', 0.78)}"/>
      <stop offset="1" stop-color="${mix(pal.acc, '#8A1A16', 0.86)}"/>
    </radialGradient></defs>`;
  s += `<circle cx="${W * 0.17}" cy="${H * 0.17}" r="150" fill="${mix(pal.acc, '#C1272D', 0.8)}" opacity="0.16" filter="url(#soft30)"/>`;
  s += `<circle cx="${W * 0.17}" cy="${H * 0.17}" r="84" fill="url(#sunInk)" opacity="0.92"/>`;
  // 右侧竖排副题（宣纸题跋感）
  const vertical = String(text.subtitle || '').slice(0, 14);
  s += [...vertical]
    .map((ch, i) => `<text x="${W - 150}" y="${nf(190 + i * 46)}" font-family="${F[card?.type?.head || 'serif']}" font-size="34" fill="${pal.ink}" opacity="0.72">${esc(ch)}</text>`)
    .join('');
  // 主标题：横排，字距放大
  const totalH = fit.size * 1.1;
  const titleY = cy + fit.size * 0.34;
  if (text.eyebrow) s += textLine({ card, pal, text: text.eyebrow, x: MARGIN + 30, y: titleY - totalH - 40, size: 26, color: mix(pal.acc, '#5B4632', 0.5), family: 'body', tracking: 10 });
  s += multiline({ card, pal, lines: fit.lines, x: MARGIN + 30, y: titleY, size: fit.size, lineHeight: fit.size * 1.08, color: pal.ink, tracking: 8 });
  s += `<rect x="${MARGIN + 34}" y="${nf(titleY + 42)}" width="${nf(textWidth(fit.lines[0], fit.size) * 0.6)}" height="3" fill="${pal.acc}" opacity="0.55"/>`;
  if (text.subtitle) s += textLine({ card, pal, text: text.subtitle, x: MARGIN + 34, y: nf(titleY + 118), size: 30, color: mix(pal.ink, '#FFFFFF', 0.25), family: 'body', opacity: 0.85 });
  s += textLine({ card, pal, text: text.presenter || '', x: MARGIN + 34, y: H - 108, size: 26, color: pal.ink, family: 'body', opacity: 0.8 });
  s += textLine({ card, pal, text: text.date || '', x: MARGIN + 34, y: H - 66, size: 22, color: pal.ink, family: 'body', opacity: 0.6 });
  s += seal(text.seal || '墨', W - 240, H - 300, 108, pal);
  return s;
}

/* ───────────────────────────── 封面：红金庆典 ───────────────────────────── */

function coverCelebration({ card, pal, rnd, text }) {
  const fit = fitTitle(text.title, W * 0.7, 2, 118, 70);
  const cy = H * 0.33;
  let s = '';
  // 光晕：红金封面靠"有无光源"区分廉价与高级
  s += `<ellipse cx="${W / 2}" cy="${H * 0.36}" rx="${W * 0.46}" ry="${H * 0.34}" fill="url(#heroCore)" opacity="0.85"/>`;
  s += `<g filter="url(#soft30)" opacity="0.5">${rays(W / 2, H * 0.02, 24, mix(pal.acc, '#FFD9A0', 0.4), 0.3)}</g>`;
  // 底部：海水江崖纹（多层描边水纹）+ 底部金色渐隐，比实心波带更像"纹样"
  for (let i = 0; i < 4; i += 1) {
    const yy = H - 210 + i * 46;
    let d = `M-60,${nf(yy)}`;
    for (let x = -60; x < W + 140; x += 140) d += ` q70,${nf(-30 - i * 4)} 140,0`;
    s += `<path d="${d}" fill="none" stroke="${i % 2 ? pal.acc2 : pal.acc}" stroke-width="${nf(2.6 - i * 0.4)}" opacity="${nf(0.34 - i * 0.06)}"/>`;
  }
  s += `<rect x="0" y="${H - 170}" width="${W}" height="170" fill="url(#seaGold)" opacity="0.5"/>`;
  s += `<defs><linearGradient id="seaGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${mix(pal.acc, '#FFE9A8', 0.4)}" stop-opacity="0"/>
      <stop offset="1" stop-color="${mix(pal.acc, '#8A3A12', 0.35)}" stop-opacity="0.8"/>
    </linearGradient></defs>`;
  s += `<g opacity="0.75">${particles(rnd, pal, 54)}</g>`;
  s += `<g opacity="0.85">${fireworks(W * 0.1, H * 0.2, 190, pal, 31)}${fireworks(W * 0.9, H * 0.15, 150, pal, 57, { color: mix(pal.acc2, '#FFFFFF', 0.25) })}</g>`;
  s += goldShards(rnd, pal, 46, [0, 0, 1, 0.8]);
  // 金色纸屑
  for (let i = 0; i < 26; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H * 0.75;
    const r = 2 + rnd() * 4;
    s += `<rect x="${nf(x)}" y="${nf(y)}" width="${nf(r * 2)}" height="${nf(r)}" fill="${pal.acc2}" opacity="${nf(0.2 + rnd() * 0.5)}" transform="rotate(${nf(rnd() * 90)} ${nf(x)} ${nf(y)})"/>`;
  }
  s += swooshRibbon(pal, 13, { y: H * 0.62, amp: 130, thick: 160 });
  s += `<rect width="${W}" height="${H}" fill="url(#inkVeil)" opacity="0.38"/>`;

  const totalH = fit.lines.length * fit.size * 1.16;
  const titleY = cy - totalH / 2 + fit.size * 0.86;
  if (text.eyebrow) s += textLine({ card, pal, text: text.eyebrow, x: W / 2, y: titleY - fit.size * 1.42, size: 26, color: pal.acc2, family: 'body', tracking: 10, align: 'middle' });
  s += `<defs><linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${mix(pal.acc2, '#FFFFFF', 0.6)}"/>
      <stop offset="0.48" stop-color="${pal.acc}"/>
      <stop offset="1" stop-color="${mix(pal.acc, '#8A3A12', 0.42)}"/>
    </linearGradient></defs>`;
  s += fit.lines
    .map((l, i) => `<text x="${W / 2}" y="${nf(titleY + i * fit.size * 1.16)}" font-family="${F[card?.type?.head || 'serif']}" font-size="${nf(fit.size)}" font-weight="800" fill="url(#goldText)" text-anchor="middle" letter-spacing="5" filter="url(#titleShadow)">${esc(l)}</text>`)
    .join('');
  const after = titleY + (fit.lines.length - 1) * fit.size * 1.16;
  s += `<rect x="${W / 2 - 210}" y="${nf(after + 42)}" width="420" height="2" fill="url(#goldLine)" opacity="0.85"/>`;
  if (text.subtitle) s += textLine({ card, pal, text: text.subtitle, x: W / 2, y: nf(after + 108), size: 32, color: mix(pal.ink, '#FFF3D6', 0.55), family: 'body', align: 'middle' });
  if (text.english) s += textLine({ card, pal, text: text.english, x: W / 2, y: nf(after + 158), size: 22, color: pal.acc2, family: 'mono', tracking: 6, align: 'middle', opacity: 0.65 });

  const ry = H - 250;
  const bw = 700;
  const bh = 66;
  s += `<defs><linearGradient id="bandGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${mix(pal.acc2, '#FFF6D6', 0.55)}"/>
      <stop offset="0.42" stop-color="${mix(pal.acc, '#FFD98A', 0.32)}"/>
      <stop offset="0.58" stop-color="${pal.acc}"/>
      <stop offset="1" stop-color="${mix(pal.acc, '#8A3A12', 0.42)}"/>
    </linearGradient></defs>`;
  s += `<g filter="url(#titleShadow)">
    <path d="M${W / 2 - bw / 2},${ry + bh * 0.5} L${W / 2 - bw / 2 - 104},${ry - 2} L${W / 2 - bw / 2 - 104},${ry + bh + 2} Z" fill="${mix(pal.acc, '#7A1B0A', 0.55)}"/>
    <path d="M${W / 2 + bw / 2},${ry + bh * 0.5} L${W / 2 + bw / 2 + 104},${ry - 2} L${W / 2 + bw / 2 + 104},${ry + bh + 2} Z" fill="${mix(pal.acc, '#7A1B0A', 0.55)}"/>
    <rect x="${W / 2 - bw / 2}" y="${ry}" width="${bw}" height="${bh}" fill="url(#bandGold)"/>
    <rect x="${W / 2 - bw / 2}" y="${ry}" width="${bw}" height="3" fill="${mix(pal.acc2, '#FFFFFF', 0.6)}" opacity="0.75"/>
    <rect x="${W / 2 - bw / 2}" y="${ry + bh - 3}" width="${bw}" height="3" fill="${mix(pal.acc, '#5E0510', 0.5)}" opacity="0.6"/>
  </g>`;
  s += textLine({ card, pal, text: text.presenter || '', x: W / 2, y: ry + 42, size: 29, color: '#5E0510', family: 'serif', align: 'middle', weight: 700 });
  s += textLine({ card, pal, text: text.date || '', x: W - MARGIN, y: H - 84, size: 24, color: pal.acc2, family: 'serif', align: 'end', tracking: 4, opacity: 0.85 });
  return s;
}

/* ───────────────────────────── 章节页 ───────────────────────────── */

function sectionNumber({ card, pal, rnd, text }) {
  const dark = Boolean(card?.bg?.dark);
  const no = String(text.sectionNo || '01').padStart(2, '0');
  let s = `<rect width="${W}" height="${H}" fill="url(#sideFade)" opacity="0.6"/>`;
  s += meshNet(rnd, pal, { opacity: dark ? 0.4 : 0.2, cols: 18, rows: 10 });
  s += `<text x="${W - 260}" y="${H * 0.72}" font-family="${F.mono}" font-size="620" font-weight="800" fill="${pal.acc}" opacity="0.14" text-anchor="end" letter-spacing="-20">${esc(no)}</text>`;
  s += `<rect x="${MARGIN}" y="${H * 0.34}" width="6" height="220" fill="${pal.acc}"/>`;
  s += textLine({ card, pal, text: text.eyebrow || '', x: MARGIN + 56, y: H * 0.38, size: 26, color: pal.acc, family: 'body', tracking: 6 });
  s += multiline({ card, pal, lines: fitTitle(text.section || text.title, 900, 2, 92, 60).lines, x: MARGIN + 56, y: H * 0.5, size: 92, lineHeight: 108, color: pal.ink });
  s += textLine({ card, pal, text: text.sectionSub || text.subtitle || '', x: MARGIN + 56, y: H * 0.5 + 74, size: 30, color: pal.sub, family: 'body' });
  // 章节页也要"有信息"：把本章三件事列出来，否则只有一个大数字，翻页时是空的
  const preview = (text.items || []).slice(0, 3);
  preview.forEach((item, i) => {
    const y = H * 0.66 + i * 78;
    s += `<text x="${MARGIN + 56}" y="${nf(y)}" font-family="${F.mono}" font-size="22" fill="${pal.acc}" opacity="0.9">${String(i + 1).padStart(2, '0')}</text>`;
    s += textLine({ card, pal, text: String(item), x: MARGIN + 118, y: nf(y), size: 30, color: pal.ink, family: 'body', opacity: 0.92 });
    s += `<line x1="${MARGIN + 56}" y1="${nf(y + 24)}" x2="${MARGIN + 700}" y2="${nf(y + 24)}" stroke="${pal.sub}" stroke-width="1" opacity="0.18"/>`;
  });
  s += textLine({ card, pal, text: `SECTION ${no}`, x: W - MARGIN, y: H - 92, size: 22, color: pal.acc2, family: 'mono', align: 'end', tracking: 6, opacity: 0.75 });
  return s;
}

/* ───────────────────────────── 内容页：时间轴 ───────────────────────────── */

function contentTimeline({ card, pal, rnd, text }) {
  const dark = Boolean(card?.bg?.dark);
  const items = (text.items || []).slice(0, 4);
  let s = `<rect width="${W}" height="${H}" fill="url(#sideFade)" opacity="0.45"/>`;
  s += meshNet(rnd, pal, { opacity: dark ? 0.28 : 0.14, cols: 22, rows: 12 });
  s += textLine({ card, pal, text: text.eyebrow || '', x: MARGIN, y: 140, size: 26, color: pal.acc, family: 'body', tracking: 6 });
  const fit = fitTitle(text.title, W - MARGIN * 2, 1, 78, 56);
  s += multiline({ card, pal, lines: fit.lines, x: MARGIN, y: 214, size: fit.size, lineHeight: 90, color: pal.ink });
  s += hairline(pal, MARGIN, 258, W - MARGIN, 0.35);
  if (text.subtitle) s += textLine({ card, pal, text: text.subtitle, x: MARGIN, y: 330, size: 30, color: pal.sub, family: 'body' });

  const lineY = 620;
  const x0 = MARGIN + 120;
  const gap = (W - MARGIN * 2 - 240) / Math.max(1, items.length - 1);
  s += `<line x1="${x0}" y1="${lineY}" x2="${nf(x0 + gap * (items.length - 1))}" y2="${lineY}" stroke="${pal.acc}" stroke-width="2" opacity="0.45"/>`;
  items.forEach((it, i) => {
    const cx = x0 + gap * i;
    s += `<circle cx="${nf(cx)}" cy="${lineY}" r="26" fill="${dark ? pal.bg0 : '#FFFFFF'}" stroke="${pal.acc}" stroke-width="3"/>`;
    s += `<text x="${nf(cx)}" y="${lineY + 10}" text-anchor="middle" font-family="${F.mono}" font-size="26" font-weight="700" fill="${pal.acc}">${String(i + 1).padStart(2, '0')}</text>`;
    s += `<text x="${nf(cx)}" y="${lineY - 66}" text-anchor="middle" font-family="${F[card?.type?.head || 'sans']}" font-size="30" font-weight="700" fill="${pal.ink}">${esc(it)}</text>`;
    const body = (text.itemBodies || [])[i] || '';
    if (body) s += `<text x="${nf(cx)}" y="${lineY + 96}" text-anchor="middle" font-family="${F[card?.type?.body || 'sans']}" font-size="24" fill="${pal.sub}" opacity="0.9">${esc(body)}</text>`;
  });
  // 结语条
  const cy = H - 196;
  s += `<rect x="${MARGIN}" y="${cy}" width="${W - MARGIN * 2}" height="88" fill="${pal.acc}" opacity="${dark ? 0.14 : 0.1}"/>`;
  s += `<rect x="${MARGIN}" y="${cy}" width="6" height="88" fill="${pal.acc}"/>`;
  s += textLine({ card, pal, text: `结论：${text.insight || '把复杂问题拆成可交付的动作，责任到人。'}`, x: MARGIN + 32, y: cy + 56, size: 28, color: pal.ink, family: 'body', opacity: 0.92 });
  s += textLine({ card, pal, text: text.footer || '', x: W - MARGIN, y: H - 62, size: 20, color: pal.sub, family: 'mono', align: 'end', opacity: 0.55 });
  return s;
}

/* ───────────────────────────── 内容页：模块矩阵 ───────────────────────────── */

function contentGrid({ card, pal, rnd, text }) {
  const dark = Boolean(card?.bg?.dark);
  const items = (text.items || []).slice(0, 6);
  let s = `<rect width="${W}" height="${H}" fill="url(#sideFade)" opacity="0.35"/>`;
  s += meshNet(rnd, pal, { opacity: dark ? 0.22 : 0.1, cols: 24, rows: 13 });
  s += textLine({ card, pal, text: text.eyebrow || '', x: MARGIN, y: 140, size: 26, color: pal.acc, family: 'body', tracking: 6 });
  s += multiline({ card, pal, lines: [text.title || ''], x: MARGIN, y: 214, size: 72, lineHeight: 86, color: pal.ink });
  s += hairline(pal, MARGIN, 252, W - MARGIN, 0.3);

  const top = 340;
  // 列数跟着条目数走：4 条要一行铺满（原来固定 3 列，第 4 张会掉到第二行变成巨卡）
  const cols = items.length <= 4 ? Math.max(2, items.length) : 3;
  const rows = Math.ceil(items.length / cols);
  const gapX = 36;
  const gapY = 32;
  const cw = (W - MARGIN * 2 - gapX * (cols - 1)) / cols;
  // 卡片高度跟着可用高度走（原来死板 302，一行的页下半截会空出一大块）
  const ch = Math.min(rows > 1 ? 300 : 320, (H - top - 268 - gapY * (rows - 1)) / rows);
  items.forEach((it, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = MARGIN + c * (cw + gapX);
    const y = top + r * (ch + gapY);
    s += `<g>
      <rect x="${nf(x)}" y="${nf(y)}" width="${nf(cw)}" height="${nf(ch)}" rx="14" fill="${dark ? mix(pal.bg1, '#FFFFFF', 0.06) : '#FFFFFF'}" stroke="${pal.acc}" stroke-opacity="0.35"/>
      <rect x="${nf(x)}" y="${nf(y)}" width="${nf(cw)}" height="6" fill="${pal.acc}" opacity="0.9"/>
      <circle cx="${nf(x + 44)}" cy="${nf(y + 58)}" r="20" fill="${pal.acc}" opacity="0.18"/>
      <text x="${nf(x + 44)}" y="${nf(y + 67)}" text-anchor="middle" font-family="${F.mono}" font-size="22" fill="${pal.acc}">${String(i + 1).padStart(2, '0')}</text>
      <text x="${nf(x + 30)}" y="${nf(y + 128)}" font-family="${F[card?.type?.head || 'sans']}" font-size="32" font-weight="700" fill="${pal.ink}">${esc(it)}</text>
    </g>`;
    const hubDefault = {
      baogao: ['做到什么程度', '谁来负责', '什么时候交', '风险怎么兜'],
      fangan: ['解决什么问题', '凭什么可行', '怎么落地', '投入与回报'],
      fabu: ['产品是什么', '解决什么痛点', '差异在哪', '什么时候上市'],
      peixun: ['学到什么', '怎么练', '怎么检验', '怎么用起来'],
      huodong: ['对谁说话', '在哪触达', '怎么参与', '怎么复盘'],
    }[synthPurposeId] || ['一句话讲清这一层的关键动作。', '给出可核查的指标与证据。', '明确责任人与时间点。', '标注风险与兜底方案。'];
    const body = (text.itemNotes || [])[i] || (text.itemBodies || [])[i] || hubDefault[i % hubDefault.length];
    // 正文按卡片宽度自动折行，避免长句溢出卡片
    const perLine = Math.max(8, Math.floor((cw - 60) / 23));
    const lines = [];
    for (let k = 0; k < body.length && lines.length < 3; k += perLine) lines.push(body.slice(k, k + perLine));
    lines.forEach((ln, li) => {
      s += `<text x="${nf(x + 30)}" y="${nf(y + 186 + li * 36)}" font-family="${F[card?.type?.body || 'sans']}" font-size="23" fill="${pal.sub}" opacity="0.9">${esc(ln)}</text>`;
    });
    s += `<line x1="${nf(x + 30)}" y1="${nf(y + 214 + (lines.length - 1) * 36)}" x2="${nf(x + 30 + Math.min(cw - 60, 96))}" y2="${nf(y + 214 + (lines.length - 1) * 36)}" stroke="${pal.acc}" stroke-width="2" opacity="0.4"/>`;
  });
  // 卡片下方补一条"结论 + 细线"，避免下半页空成白板
  const stripY = top + ch + (rows > 1 ? gapY * rows : 0) + 86;
  if (stripY < H - 160) {
    s += `<rect x="${MARGIN}" y="${nf(stripY)}" width="${W - MARGIN * 2}" height="86" rx="10" fill="${pal.acc}" opacity="0.08"/>`;
    s += `<rect x="${MARGIN}" y="${nf(stripY)}" width="5" height="86" fill="${pal.acc}"/>`;
    s += textLine({ card, pal, text: text.insight || card.copy?.insight || '一条结论：把四件事拆成可交付的动作，责任到人。', x: MARGIN + 28, y: nf(stripY + 52), size: 25, color: pal.ink, family: 'body', opacity: 0.9 });
  }
  s += `<line x1="${MARGIN}" y1="${H - 96}" x2="${W - MARGIN}" y2="${H - 96}" stroke="${pal.sub}" stroke-width="1" opacity="0.25"/>`;
  s += textLine({ card, pal, text: text.footer || '', x: W - MARGIN, y: H - 62, size: 20, color: pal.sub, family: 'mono', align: 'end', opacity: 0.55 });
  return s;
}

/* ───────────────────────────── 内容页：卷轴四栏（国潮） ───────────────────────────── */

function contentInk({ card, pal, rnd, text }) {
  const heads = card?.type?.head || 'serif';
  const items = (text.items || []).slice(0, 4);
  const notes = text.itemNotes || [];
  let s = '';
  // 纸面内阴影（横向两侧深、中间亮），卷轴才有弧面感
  s += `<defs><linearGradient id="scrollShade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${pal.ink}" stop-opacity="0.14"/>
      <stop offset="0.12" stop-color="${pal.ink}" stop-opacity="0.02"/>
      <stop offset="0.88" stop-color="${pal.ink}" stop-opacity="0.02"/>
      <stop offset="1" stop-color="${pal.ink}" stop-opacity="0.14"/>
    </linearGradient></defs>`;
  // 背景：淡墨一角 + 纸纹
  s += `<path d="M${W},${H * 0.55} Q${W * 0.86},${H * 0.7} ${W},${H * 0.86} Z" fill="${pal.ink}" opacity="0.05"/>`;
  s += inkSplatter(rnd, pal, [0.02, 0.82, 0.4, 0.98], 18);

  // 左侧：竖排标题 + 朱印
  const title = String(text.title || '');
  const colChars = Math.min(9, title.length);
  const cols = Math.ceil(title.length / colChars);
  const tx = MARGIN + 26;
  for (let c = 0; c < cols; c += 1) {
    const seg = [...title.slice(c * colChars, (c + 1) * colChars)];
    const x = tx + (cols - 1 - c) * 74;
    seg.forEach((ch, i) => {
      s += `<text x="${x}" y="${nf(210 + i * 78)}" font-family="${F[heads]}" font-size="66" fill="${pal.ink}" letter-spacing="0">${esc(ch)}</text>`;
    });
  }
  s += seal(text.seal || '墨', tx + 8, 210 + colChars * 78 + 26, 96, pal);
  if (text.english) {
    s += `<text x="${tx + 6}" y="${nf(210 + colChars * 78 + 160)}" font-family="${F.mono}" font-size="18" letter-spacing="5" fill="${pal.sub}" opacity="0.6">${esc(String(text.english).slice(0, 18))}</text>`;
  }

  // 右侧：四卷轴（竖排文字 + 编号印）
  const areaX = MARGIN + 380;
  const areaW = W - areaX - MARGIN;
  const gap = 26;
  const sw = (areaW - gap * (items.length - 1)) / items.length;
  const sy = 150;
  const sh = 680;
  items.forEach((it, i) => {
    const x = areaX + i * (sw + gap);
    // 卷轴：上下轴头 + 纸面
    s += `<g>
      <rect x="${nf(x)}" y="${nf(sy)}" width="${nf(sw)}" height="${nf(sh)}" fill="#FFFFFF" opacity="0.42"/>
      <rect x="${nf(x)}" y="${nf(sy)}" width="${nf(sw)}" height="${nf(sh)}" fill="url(#scrollShade)"/>
      <rect x="${nf(x)}" y="${nf(sy)}" width="${nf(sw)}" height="${nf(sh)}" fill="none" stroke="${pal.acc}" stroke-opacity="0.35"/>
      <rect x="${nf(x - 10)}" y="${nf(sy - 10)}" width="${nf(sw + 20)}" height="10" rx="5" fill="${mix(pal.acc, '#6B4A22', 0.5)}" opacity="0.7"/>
      <rect x="${nf(x - 10)}" y="${nf(sy + sh)}" width="${nf(sw + 20)}" height="10" rx="5" fill="${mix(pal.acc, '#6B4A22', 0.5)}" opacity="0.7"/>
    </g>`;
    // 竖排标题
    const chars = [...String(it)].slice(0, 7);
    chars.forEach((ch, k) => {
      s += `<text x="${nf(x + sw / 2)}" y="${nf(sy + 78 + k * 66)}" text-anchor="middle" font-family="${F[heads]}" font-size="46" fill="${pal.ink}">${esc(ch)}</text>`;
    });
    // 竖向细线 + 说明
    s += `<line x1="${nf(x + sw / 2)}" y1="${nf(sy + 92 + chars.length * 66)}" x2="${nf(x + sw / 2)}" y2="${nf(sy + 128 + chars.length * 66)}" stroke="${pal.acc}" stroke-width="2" opacity="0.45"/>`;
    // 说明：超过 7 字自动分两栏，竖排从上往下、从左往右，像真的批注
    // 超过 21 字截断并补省略号——直接在第 21 字切断会出现半句
    const rawNote = String(notes[i] || '一句话讲清这一层的关键动作。');
    const note = rawNote.length > 21 ? `${rawNote.slice(0, 20)}…` : rawNote;
    // 21 字以内按 7 字一栏竖排（2 栏），超过 14 字自动排第 3 栏
    const perCol = 7;
    const colsN = Math.min(3, Math.ceil(note.length / perCol));
    if (note) {
      const colList = [];
      const all = [...note];
      for (let c = 0; c * perCol < all.length; c += 1) colList.push(all.slice(c * perCol, (c + 1) * perCol));
      const topY = sy + 176 + chars.length * 66;
      colList.slice(0, colsN).forEach((colCharsArr, ci) => {
        const cx = x + sw / 2 - 18 + ci * 34;
        colCharsArr.forEach((ch, k) => {
          s += `<text x="${nf(cx)}" y="${nf(topY + k * 30)}" text-anchor="middle" font-family="${F.body}" font-size="21" fill="${pal.sub}" opacity="0.85">${esc(ch)}</text>`;
        });
      });
    }
    // 编号朱印
    // 编号朱印：60px、字 30px，缩到 420px 宽的面板缩略图里也要能认出是"第几讲"
    s += `<rect x="${nf(x + sw / 2 - 30)}" y="${nf(sy + sh - 96)}" width="60" height="60" rx="5" fill="#B3261E" opacity="0.94"/>`;
    s += `<text x="${nf(x + sw / 2)}" y="${nf(sy + sh - 54)}" text-anchor="middle" font-family="${F.mono}" font-size="30" fill="#FFFFFF" opacity="0.97">0${i + 1}</text>`;
  });

  // 底部：细线 + 结论
  s += `<line x1="${MARGIN + 380}" y1="${H - 150}" x2="${W - MARGIN}" y2="${H - 150}" stroke="${pal.ink}" stroke-width="1" opacity="0.2"/>`;
  s += textLine({ card, pal, text: text.insight || card.copy?.insight || '留白不是空，是让重点有地方站住。', x: MARGIN + 380, y: H - 108, size: 24, color: pal.sub, family: 'body', opacity: 0.85 });
  s += textLine({ card, pal, text: text.date || '', x: W - MARGIN, y: H - 46, size: 20, color: pal.sub, family: 'mono', align: 'end', opacity: 0.5 });
  return s;
}

/* ───────────────────────────── 内容页：中心节点 ───────────────────────────── */

function contentHub({ card, pal, rnd, text }) {
  // 有用途就按用途选默认句，没有就落到通用句
  const synthPurposeId = card?.purpose || card?.purposeId || '';
  const dark = Boolean(card?.bg?.dark);
  const items = (text.items || []).slice(0, 4);
  const heads = card?.type?.head || 'sans';
  let s = `<rect width="${W}" height="${H}" fill="url(#sideFade)" opacity="0.35"/>`;
  s += meshNet(rnd, pal, { opacity: dark ? 0.26 : 0.1, cols: 20, rows: 11 });
  s += textLine({ card, pal, text: text.eyebrow || '', x: MARGIN, y: 128, size: 24, color: pal.acc, family: 'mono', tracking: 6 });
  s += multiline({ card, pal, lines: [text.title || ''], x: MARGIN, y: 200, size: 64, lineHeight: 78, color: pal.ink });
  s += textLine({ card, pal, text: text.hub || '五位一体 · 协同推进', x: MARGIN, y: 262, size: 27, color: pal.sub, family: 'body', opacity: 0.9 });

  const cx = W / 2;
  const cy = H * 0.63;
  const R = 236;
  // 外圈虚线 + 内圈光晕，形成"仪表盘"而不是空圆
  s += `<circle cx="${cx}" cy="${cy}" r="${R + 108}" fill="none" stroke="${pal.acc}" stroke-width="1.5" stroke-dasharray="7 11" opacity="0.42"/>`;
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    const r1 = R + 96;
    const r2 = R + (i % 6 === 0 ? 84 : 90);
    s += `<line x1="${nf(cx + Math.cos(a) * r1)}" y1="${nf(cy + Math.sin(a) * r1)}" x2="${nf(cx + Math.cos(a) * r2)}" y2="${nf(cy + Math.sin(a) * r2)}" stroke="${pal.acc}" stroke-width="${i % 6 === 0 ? 2 : 1}" opacity="${i % 6 === 0 ? 0.5 : 0.26}"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#heroCore)" opacity="0.7"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="126" fill="none" stroke="${pal.acc}" stroke-width="2" opacity="0.9"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="126" fill="${dark ? mix(pal.bg1, pal.acc, 0.16) : mix(pal.acc, '#FFFFFF', 0.85)}" opacity="0.85"/>`;
  s += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="${F[heads]}" font-size="38" font-weight="800" fill="${pal.acc}">${esc(text.hubCore || '核心')}</text>`;
  s += `<text x="${cx}" y="${cy + 44}" text-anchor="middle" font-family="${F.mono}" font-size="17" fill="${pal.sub}" letter-spacing="4" opacity="0.75">CORE</text>`;

  items.forEach((it, i) => {
    const a = -Math.PI / 2 + (i / items.length) * Math.PI * 2;
    const x = cx + Math.cos(a) * (R + 196);
    const y = cy + Math.sin(a) * (R + 76);
    const bw = 330;
    const bh = 116;
    s += `<line x1="${nf(cx + Math.cos(a) * 132)}" y1="${nf(cy + Math.sin(a) * 132)}" x2="${nf(x - Math.cos(a) * (bw / 2 - 6))}" y2="${nf(y - Math.sin(a) * (bh / 2 - 6))}" stroke="${pal.acc}" stroke-width="2" opacity="0.45"/>`;
    s += `<circle cx="${nf(cx + Math.cos(a) * (R + 12))}" cy="${nf(cy + Math.sin(a) * (R + 12))}" r="5" fill="${pal.acc}"/>`;
    s += `<g>
      <rect x="${nf(x - bw / 2)}" y="${nf(y - bh / 2)}" width="${bw}" height="${bh}" rx="14" fill="${dark ? mix(pal.bg1, '#FFFFFF', 0.07) : '#FFFFFF'}" stroke="${pal.acc}" stroke-opacity="0.35"/>
      <rect x="${nf(x - bw / 2)}" y="${nf(y - bh / 2)}" width="5" height="${bh}" rx="2" fill="${pal.acc}" opacity="0.75"/>
      <circle cx="${nf(x - bw / 2 + 44)}" cy="${nf(y - bh / 2 + 38)}" r="14" fill="none" stroke="${pal.acc}" stroke-width="2" opacity="0.7"/>
      <text x="${nf(x - bw / 2 + 44)}" y="${nf(y - bh / 2 + 44)}" text-anchor="middle" font-family="${F.mono}" font-size="15" fill="${pal.acc}">0${i + 1}</text>
      <text x="${nf(x - bw / 2 + 72)}" y="${nf(y - bh / 2 + 46)}" font-family="${F[heads]}" font-size="28" font-weight="700" fill="${pal.ink}">${esc(it)}</text>
      <text x="${nf(x - bw / 2 + 30)}" y="${nf(y + 22)}" font-family="${F.body}" font-size="21" fill="${pal.sub}" opacity="0.85">${esc((text.itemNotes || [])[i] || '一句话讲清这一层的关键动作。')}</text>
    </g>`;
  });
  if (text.insight) {
    s += textLine({ card, pal, text: text.insight, x: W / 2, y: H - 74, size: 24, color: pal.sub, family: 'body', align: 'middle', opacity: 0.8 });
  }
  s += textLine({ card, pal, text: text.footer || '', x: W - MARGIN, y: H - 34, size: 18, color: pal.sub, family: 'mono', align: 'end', opacity: 0.45 });
  return s;
}

/* ───────────────────────────── 数据页 ───────────────────────────── */

function dataPanel({ card, pal, rnd, text }) {
  const dark = Boolean(card?.bg?.dark);
  const num = (v) => (typeof v === 'number' ? (v < 3 ? v.toFixed(2) : String(Math.round(v))) : String(v ?? ''));
  // resolveText 会返回空数组（真值），必须判长度，否则三个指标一个都不画
  const metrics = (Array.isArray(text.metrics) && text.metrics.length)
    ? text.metrics
    : [{ value: '1.76x', label: '效率提升' }, { value: '92%', label: '任务完成率' }, { value: '24h', label: '平均交付时长' }];
  let s = '';
  s += `<rect width="${W}" height="${H}" fill="url(#sideFade)" opacity="0.35"/>`;
  s += meshNet(rnd, pal, { opacity: dark ? 0.22 : 0.08, cols: 22, rows: 11 });
  s += textLine({ card, pal, text: text.eyebrow || 'DATA / 证据', x: MARGIN, y: 126, size: 23, color: pal.acc, family: 'mono', tracking: 5 });
  s += multiline({ card, pal, lines: text.titleLines || [text.title || ''], x: MARGIN, y: 196, size: 62, lineHeight: 74, color: pal.ink });

  // 三个关键指标：横向一排，值与说明分行，绝不与图表叠
  const mx = MARGIN;
  const my = 330;
  metrics.slice(0, 3).forEach((m, i) => {
    const x = mx + i * 330;
    s += `<rect x="${x}" y="${my - 56}" width="6" height="112" fill="${pal.acc}" opacity="${i === 0 ? 1 : 0.45}"/>`;
    s += textLine({ card, pal, text: num(m.value ?? m), x: x + 26, y: my + 20, size: 68, color: i === 0 ? pal.acc : pal.ink, family: 'head', weight: 800 });
    s += textLine({ card, pal, text: m.label || '', x: x + 28, y: my + 62, size: 24, color: pal.sub, family: 'body', opacity: 0.9 });
  });

  // 图表面板
  const px = MARGIN;
  const py = 470;
  const pw = W - MARGIN * 2;
  const ph = 372;
  s += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="18" fill="${dark ? mix(pal.bg1, '#FFFFFF', 0.06) : '#FFFFFF'}" stroke="${pal.acc}" stroke-opacity="0.22"/>`;
  // 有真实数据就用真实数据（labels/values 一一对应），否则用 7 根示例柱
  const chartData = Array.isArray(text.chart) && text.chart.length
    ? text.chart
    : [58, 72, 64, 86, 78, 92, 100].map((val, i) => ({ label: `Q${i + 1}`, value: val }));
  const chartX = px + 64;
  const chartW = pw * 0.62;
  const baseY = py + ph - 78;
  const chartH = ph - 150;
  const n = chartData.length;
  const step = chartW / n;
  // 柱高按数据归一化（真实数据才有意义），标签用数据里的 label
  const maxV = Math.max(1, ...chartData.map((d) => Number(d.value) || 0));
  const hasReal = Array.isArray(text.chart) && text.chart.length > 0;
  for (let i = 0; i < n; i += 1) {
    const bw = step * 0.46;
    const d = chartData[i];
    const ratio = hasReal ? (Number(d.value) || 0) / maxV : 0.3 + rnd() * 0.62;
    const h = chartH * Math.min(1, (hasReal ? 0.18 : 0) + ratio * (hasReal ? 0.82 : 1));
    const x = chartX + i * step + (step - bw) / 2;
    s += `<rect x="${nf(x)}" y="${nf(baseY - h)}" width="${nf(bw)}" height="${nf(h)}" rx="5" fill="${i === n - 1 ? pal.acc : mix(pal.acc, pal.bg0, 0.55)}" opacity="${i === n - 1 ? 1 : 0.8}"/>`;
    if (hasReal) {
      s += `<text x="${nf(x + bw / 2)}" y="${nf(baseY - h - 12)}" text-anchor="middle" font-family="${F.mono}" font-size="19" fill="${pal.acc}" opacity="0.9">${esc(String(d.value))}</text>`;
    }
    s += `<text x="${nf(x + bw / 2)}" y="${nf(baseY + 34)}" text-anchor="middle" font-family="${F.mono}" font-size="19" fill="${pal.sub}" opacity="0.8">${esc(hasReal ? String(d.label) : `Q${i + 1}`)}</text>`;
  }
  s += `<line x1="${chartX - 16}" y1="${baseY}" x2="${chartX + chartW + 8}" y2="${baseY}" stroke="${pal.sub}" stroke-width="1.5" opacity="0.45"/>`;
  // 环形指标
  const dCx = px + pw - 190;
  const dCy = py + ph / 2 - 6;
  const dR = 92;
  const donut = text.donut && Number.isFinite(Number(text.donut.value)) ? text.donut : { value: 72, label: '覆盖率' };
  const pct = Math.max(0.05, Math.min(1, Number(donut.value) / 100));
  const C = 2 * Math.PI * dR;
  s += `<circle cx="${dCx}" cy="${dCy}" r="${dR}" fill="none" stroke="${pal.acc}" stroke-opacity="0.18" stroke-width="16"/>`;
  s += `<circle cx="${dCx}" cy="${dCy}" r="${dR}" fill="none" stroke="${pal.acc}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${nf(C * pct)} ${nf(C)}" transform="rotate(-90 ${dCx} ${dCy})"/>`;
  s += textLine({ card, pal, text: `${Math.round(donut.value)}%`, x: dCx, y: dCy + 16, size: 46, color: pal.ink, family: 'head', align: 'middle', weight: 800 });
  s += textLine({ card, pal, text: String(donut.label || ''), x: dCx, y: dCy + 56, size: 21, color: pal.sub, family: 'body', align: 'middle', opacity: 0.85 });

  // 结论条始终存在：没有结论句时给一句通用结论，避免页面下半部分空着
  const insightText = text.insight || card?.copy?.insight || '结论：三组对照实验口径一致，结论可直接对外引用。';
  s += `<rect x="${MARGIN}" y="${H - 168}" width="${W - MARGIN * 2}" height="74" rx="12" fill="${pal.acc}" opacity="0.1"/>`;
  s += `<rect x="${MARGIN}" y="${H - 168}" width="6" height="74" fill="${pal.acc}"/>`;
  s += textLine({ card, pal, text: insightText, x: MARGIN + 30, y: H - 121, size: 25, color: pal.ink, family: 'body', opacity: 0.92 });
  s += textLine({ card, pal, text: text.footer || '', x: W - MARGIN, y: H - 52, size: 19, color: pal.sub, family: 'mono', align: 'end', opacity: 0.5 });
  return s;
}


/** 不同质感的底纹：波普网点/放射，电竞六边形，汽车速度线，花鸟花环 */
export function bgLayer(card, pal, rnd) {
  const kind = card?.bg?.kind;
  if (kind === 'pop') {
    return halftone(W * 0.86, H * 0.16, 620, pal.acc2, 41, { step: 30, max: 11 })
      + halftone(W * 0.1, H * 0.92, 460, pal.acc, 43, { step: 26, max: 9, })
      + burstRays(W * 0.5, H * 0.5, pal.acc2, 45, { count: 22 });
  }
  if (kind === 'esports') return `${hexField(W * 0.5, H * 0.5, 900, pal, 51)}${speedLines(pal, 53, { count: 10 })}`;
  if (kind === 'auto') return `${speedLines(pal, 61, { count: 18 })}${hexField(W * 0.8, H * 0.7, 520, pal, 63, { r: 22 })}`;
  if (kind === 'cute') {
    return cornerWreath('top-left', pal, 71) + cornerWreath('bottom-right', pal, 73);
  }
  return '';
}


/* ───────────────────────────── 封面：波普 ───────────────────────────── */

function coverPop({ card, pal, rnd, text }) {
  const fit = fitTitle(text.title, W * 0.62, 2, 138, 86);
  const totalH = fit.lines.length * fit.size * 1.12;
  const topY = H * 0.46 - totalH / 2 + fit.size * 0.86;
  let s = '';
  // 放射条纹 + 两团网点，撑住"印刷海报"的密度
  s += burstRays(W * 0.5, H * 0.5, pal.acc2, 91, { count: 26 });
  // 撕纸拼贴：roughEdge 滤镜真正用上，波普才有"手工剪贴"的边
  s += `<g filter="url(#titleShadow)" opacity="0.9">
    <path d="M${nf(W * 0.015)},${nf(H * 0.72)} L${nf(W * 0.33)},${nf(H * 0.68)} L${nf(W * 0.29)},${nf(H * 0.97)} L${nf(W * 0.005)},${nf(H * 0.98)} Z" fill="${pal.acc2}" opacity="0.5" transform="rotate(-2.2 ${nf(W * 0.17)} ${nf(H * 0.84)})"/>
    <path d="M${nf(W * 0.73)},${nf(H * 0.015)} L${nf(W * 0.995)},${nf(H * 0.05)} L${nf(W * 0.97)},${nf(H * 0.29)} L${nf(W * 0.75)},${nf(H * 0.25)} Z" fill="${pal.acc}" opacity="0.32"/>
  </g>`;
  // 满幅网屏：以中偏右上为圆心向外衰减，像印刷网点的密度梯度（两团圆点已不合适）
  s += halftoneField(pal, 93, { step: 26, angle: 22, coverage: 0.7 });
  s += halftoneField({ ...pal, acc: pal.acc2 }, 95, { step: 34, angle: -16, coverage: 0.34 });
  // 斜向色块：波普的"撕纸"版式
  s += `<path d="M${W * 0.58},${H} L${W},${H * 0.42} L${W},${H} Z" fill="${pal.acc}" opacity="0.14"/>`;
  s += `<path d="M0,${H * 0.14} L${W * 0.34},0 L${W * 0.46},0 L${W * 0.12},${H * 0.14} Z" fill="${pal.glow}" opacity="0.2"/>`;
  // 星形装饰
  for (let i = 0; i < 3; i += 1) {
    const sx = W * (0.72 + rnd() * 0.2);
    const sy = H * (0.1 + rnd() * 0.2);
    const r = 26 + rnd() * 22;
    const pts = [];
    for (let k = 0; k < 10; k += 1) {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = k % 2 ? r * 0.42 : r;
      pts.push(`${nf(sx + Math.cos(a) * rr)},${nf(sy + Math.sin(a) * rr)}`);
    }
    s += `<polygon points="${pts.join(' ')}" fill="${i % 2 ? pal.acc2 : pal.acc}" opacity="0.85" transform="rotate(${nf(rnd() * 30 - 15)} ${nf(sx)} ${nf(sy)})"/>`;
  }

  if (text.eyebrow) {
    // 胶囊宽度 = 实际字宽 + 字距 * (n-1) + 左右内边距（字距单独算，否则文字会溢出胶囊）
    const ebText = String(text.eyebrow || '');
    const pillW = textWidth(ebText, 26, 6) + 6 * Math.max(0, [...ebText].length - 1) + 64;
    s += `<rect x="${MARGIN - 10}" y="${nf(topY - fit.size * 1.72)}" width="${nf(pillW)}" height="52" rx="26" fill="${pal.acc}"/>`;
    s += textLine({ card, pal, text: text.eyebrow, x: MARGIN + 20, y: nf(topY - fit.size * 1.36), size: 26, color: '#FFFFFF', family: 'mono', tracking: 6 });
  }
  // 标题：贴纸式（先画偏移描边层，再压实色）
  s += fit.lines.map((l, i) => `<text x="${MARGIN + 6}" y="${nf(topY + i * fit.size * 1.12 + 8)}" font-family="${F.sans}" font-size="${nf(fit.size)}" font-weight="900" fill="${pal.acc}" opacity="0.35" text-anchor="start">${esc(l)}</text>`).join('');
  s += fit.lines.map((l, i) => `<text x="${MARGIN}" y="${nf(topY + i * fit.size * 1.12)}" font-family="${F.sans}" font-size="${nf(fit.size)}" font-weight="900" fill="${pal.ink}" stroke="${pal.bg2}" stroke-width="2.5" paint-order="stroke" text-anchor="start">${esc(l)}</text>`).join('');
  const after = topY + (fit.lines.length - 1) * fit.size * 1.12;
  if (text.subtitle) {
    s += `<rect x="${MARGIN}" y="${nf(after + 34)}" width="${nf(textWidth(text.subtitle, 30) + 44)}" height="62" rx="6" fill="${pal.acc2}"/>`;
    s += textLine({ card, pal, text: text.subtitle, x: MARGIN + 20, y: nf(after + 78), size: 30, color: pal.ink, family: 'body' });
  }
  s += `<rect x="${MARGIN - 24}" y="${H - 148}" width="620" height="78" rx="10" fill="${pal.bg2}" opacity="0.82"/>`;
  s += textLine({ card, pal, text: text.presenter || '', x: MARGIN, y: H - 108, size: 26, color: pal.ink, family: 'body', opacity: 0.95 });
  s += textLine({ card, pal, text: text.date || '', x: MARGIN + 330, y: H - 108, size: 26, color: pal.sub, family: 'body', opacity: 0.85 });
  s += `<rect x="${MARGIN}" y="${H - 140}" width="150" height="6" fill="${pal.acc}"/>`;
  return s;
}

/* ───────────────────────────── 封面：花鸟（横幅+双鸟） ───────────────────────────── */

function coverCute({ card, pal, rnd, text }) {
  const fit = fitTitle(text.title, W * 0.66, 1, 118, 76);
  const topY = H * 0.52;
  let s = '';
  s += birdsPair(W * 0.5, H * 0.24, pal, 97);
  if (text.eyebrow) s += textLine({ card, pal, text: text.eyebrow, x: W / 2, y: nf(topY - fit.size * 1.05), size: 26, color: pal.acc, family: 'mono', tracking: 10, align: 'middle' });
  s += fit.lines.map((l, i) => `<text x="${W / 2}" y="${nf(topY + i * fit.size * 1.12)}" text-anchor="middle" font-family="${F[card?.type?.head || 'serif']}" font-size="${nf(fit.size)}" font-weight="700" fill="${pal.ink}">${esc(l)}</text>`).join('');
  const after = topY + (fit.lines.length - 1) * fit.size * 1.12;
  s += `<rect x="${W / 2 - 90}" y="${nf(after + 30)}" width="180" height="2" fill="${pal.acc}" opacity="0.5"/>`;
  if (text.subtitle) s += textLine({ card, pal, text: text.subtitle, x: W / 2, y: nf(after + 92), size: 32, color: pal.sub, family: 'body', align: 'middle' });
  s += textLine({ card, pal, text: text.presenter || '', x: W / 2, y: nf(after + 168), size: 27, color: pal.ink, family: 'body', align: 'middle', opacity: 0.9 });
  s += textLine({ card, pal, text: text.date || '', x: W / 2, y: nf(after + 208), size: 22, color: pal.sub, family: 'body', align: 'middle', opacity: 0.7 });
  return s;
}

/* ───────────────────────────── 组装 ───────────────────────────── */

const ARCH = {
  cover: coverHeroRight,
  section: sectionNumber,
  content: contentTimeline,
  data: dataPanel,
  process: contentTimeline,
  closing: coverFreshFrame,
};

export const V2_LAYOUTS = {
  cover: { hero: coverHeroRight, band: coverBandLeft, fresh: coverFreshFrame, celebrate: coverCelebration, ink: coverInk, pop: coverPop, cute: coverCute },
  section: { number: sectionNumber },
  content: { timeline: contentTimeline, grid: contentGrid, hub: contentHub, ink: contentInk },
  data: { panel: dataPanel },
};

const LAYOUT_OF = {
  hongqi: { cover: ['celebrate'], content: ['timeline'], section: ['number'], data: ['panel'] },
  guochao: { cover: ['ink'], content: ['ink'], section: ['number'], data: ['panel'] },
  pop: { cover: ['pop'], content: ['grid'], section: ['number'], data: ['panel'] },
  esport: { cover: ['hero'], content: ['hub'], section: ['number'], data: ['panel'] },
  auto: { cover: ['band'], content: ['timeline'], section: ['number'], data: ['panel'] },
  cute: { cover: ['cute'], content: ['grid'], section: ['number'], data: ['panel'] },
  keji: { cover: ['hero'], content: ['hub'], section: ['number'], data: ['panel'] },
  shixian: { cover: ['hero'], content: ['grid'], section: ['number'], data: ['panel'] },
  shouhui: { cover: ['fresh'], content: ['grid'], section: ['number'], data: ['panel'] },
  jiaoyu: { cover: ['fresh'], content: ['grid'], section: ['number'], data: ['panel'] },
  qingxin: { cover: ['fresh'], content: ['timeline'], section: ['number'], data: ['panel'] },
  xueshu: { cover: ['hero'], content: ['grid'], section: ['number'], data: ['panel'] },
  shangwu: { cover: ['band'], content: ['timeline'], section: ['number'], data: ['panel'] },
  fenbi: { cover: ['fresh'], content: ['grid'], section: ['number'], data: ['panel'] },
  cyber: { cover: ['hero'], content: ['hub'], section: ['number'], data: ['panel'] },
};

/** 主视觉母题：卡里没写就按风格兜底（旧卡没有 ornament 字段） */
const ORNAMENT_OF = {
  keji: 'torus',
  cyber: 'torus',
  shixian: 'streaks',
  xueshu: 'globe',
  shangwu: 'streaks',
  qingxin: 'globe',
  hongqi: 'none',
  guochao: 'none',
  pop: 'none',
  esport: 'mech',
  auto: 'car',
  cute: 'none',
  shouhui: 'none',
  jiaoyu: 'none',
  fenbi: 'none',
};

function ornamentOf(card) {
  // 合成卡/学习卡的 id 不在内置表里，要能回落到它自己声明的 ornaments[0]
  return card?.ornament || ORNAMENT_OF[card?.id] || (Array.isArray(card?.ornaments) ? card.ornaments[0] : null) || 'none';
}

export function pickLayout(card, archetype) {
  const m = LAYOUT_OF[card.id];
  const keys = m?.[archetype];
  if (keys?.length && V2_LAYOUTS[archetype]?.[keys[0]]) return V2_LAYOUTS[archetype][keys[0]];
  return ARCH[archetype] || contentGrid;
}

export function composeV2({ card, palette: pal, archetype, seed = 1, text, page = 1, layout }) {
  pal = pal || card.palettes?.[0];
  const rnd = mulberry32((hashString(`${card.id}-${archetype}-${seed}-${page}`) ^ 0x9e3779b9) >>> 0);
  const resolved = resolveText(card, text || {});
  resolved.page = page;
  const fn = layout && V2_LAYOUTS[archetype]?.[layout] ? V2_LAYOUTS[archetype][layout] : pickLayout(card, archetype);

  const body = fn({ card, pal, rnd, text: resolved });
  const dark = Boolean(card?.bg?.dark);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(resolved.title || '')}">
  <defs>${v2defs(card, pal)}
    <linearGradient id="pageBg" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="${pal.bg2}"/><stop offset="0.5" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${pal.bg0}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#pageBg)"/>
  ${bgLayer(card, pal, rnd)}
  ${body}
  ${dark ? grainOverlay(pal, true) : grainOverlay(pal, false)}
  ${vignette()}
</svg>`;
}
