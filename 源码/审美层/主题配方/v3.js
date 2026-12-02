/**
 * v3 引擎：八套"成稿级"版式（kit）
 *
 * 设计原则（对应参考图四~十一）：
 *  1) 每套 kit 有自己的"纸/光/材质"底子 —— 不是把同一套几何换个颜色；
 *  2) 装饰全部是可解释的母题（竹、花枝、回纹、网点、蜡笔涂鸦、2.5D 板），有笔触、有叠压；
 *  3) 版式守纪律：120 边距、标题行宽受控、页脚/页码/kicker 三件套齐全，留白是设计的一部分；
 *  4) 文本一律用裸 <text>，保证 pptx.js 的 extractText 能抽出来变成真 PPT 文本。
 */
import {
  W, H, esc, nf, mix, mulberry32,
  F, atelierDefs, paperPage, nightPage, watercolorBlob, botanicalSprig, blossom5, bamboo,
  meanderBand, roundWindow, sealMark, verticalText, doubleRule, diamondDivider,
  cornerBrackets, softGrid, glowSpot, kicker, pageFooter, wrapTitle, fitHead, testWidth,
  tornBlock, tapeStrip, starSticker, pill, balloonCluster, doodleElephant, crayonScribble,
  isoPlate, glassCard, dataLink, printDots, comicBurst, radiateStreaks,
} from '../../渲染层/基础绘图/atelier.js';

export const M = 120;

/* ───────────────────────── 调色板 ───────────────────────── */
export const V3_PALETTES = {
  ink: { bg0: '#F8F5EC', bg1: '#EDE7D7', bg2: '#DCD3BC', ink: '#1E2A25', sub: '#66736B', acc: '#2F5648', acc2: '#B3261E', glow: '#C9B98A' },
  classic: { bg0: '#F7F2E5', bg1: '#E9E0C9', bg2: '#D6C9AC', ink: '#243139', sub: '#6D6A5C', acc: '#2C6E63', acc2: '#C2553F', glow: '#D8B96A' },
  fresh: { bg0: '#FCFEFB', bg1: '#E9F3EA', bg2: '#D5E8D8', ink: '#2B3A32', sub: '#6E8076', acc: '#7FB98C', acc2: '#E29AA2', glow: '#F2D98B' },
  water: { bg0: '#FEFCF8', bg1: '#EBF2F8', bg2: '#D8E6F0', ink: '#2A3A46', sub: '#6C7F8C', acc: '#5B8FB9', acc2: '#E39A8A', glow: '#A8C6DA' },
  pop: { bg0: '#FFF4E4', bg1: '#FFE4C4', bg2: '#F9D4A8', ink: '#2B1B2E', sub: '#7C5B4B', acc: '#E23E57', acc2: '#F7B32B', glow: '#FF6F3C' },
  comic: { bg0: '#FDF7EA', bg1: '#F5E7CC', bg2: '#E9D6B4', ink: '#17181C', sub: '#4C4C55', acc: '#2F6BD8', acc2: '#E8382F', glow: '#F5C518' },
  cute: { bg0: '#FFFDF9', bg1: '#FDF0E9', bg2: '#F8DED4', ink: '#4A4038', sub: '#8B7B6E', acc: '#F2A0A8', acc2: '#9AC7E0', glow: '#F7D98B' },
  flow: { bg0: '#F4F9FF', bg1: '#E2EEFB', bg2: '#CFE2F5', ink: '#10243C', sub: '#5B7590', acc: '#2E7BE0', acc2: '#1FB6C4', glow: '#7FC4FF' },
};

export const V3_KITS = [
  { id: 'ink', name: '水墨书香', family: 'ink', mood: '沉静/人文/东方', keywords: ['水墨', '书香', '东方', '人文', '文化', '禅'], bg: 'paper' },
  { id: 'classic', name: '青绿古典', family: 'classic', mood: '典雅/庄重/国风', keywords: ['古典', '国风', '青绿', '山水', '政务', '传统'], bg: 'paper' },
  { id: 'fresh', name: '小清新', family: 'fresh', mood: '轻盈/清新/教学', keywords: ['小清新', '清新', '教学', '绿植', '课件', '自然'], bg: 'paper' },
  { id: 'water', name: '水彩教育', family: 'water', mood: '柔和/文艺/培训', keywords: ['水彩', '教育', '培训', '文艺', '花束', '柔和'], bg: 'paper' },
  { id: 'pop', name: '波普促销', family: 'pop', mood: '热闹/促销/冲击', keywords: ['波普', '促销', '双十一', '电商', '热闹', '活动'], bg: 'pop' },
  { id: 'comic', name: '漫画美式', family: 'comic', mood: '张扬/年轻/游戏', keywords: ['漫画', '美式', '游戏', '年轻', '潮流', '二次元'], bg: 'comic' },
  { id: 'cute', name: '儿童手绘', family: 'cute', mood: '可爱/童趣/绘本', keywords: ['儿童', '可爱', '手绘', '绘本', '幼儿', '童趣'], bg: 'cute' },
  { id: 'flow', name: '数据流科技', family: 'flow', mood: '理性/科技/政企', keywords: ['科技', '数据', '信息化', '政企', '2.5D', '智慧'], bg: 'flow' },
];

export function v3Kit(id) {
  return V3_KITS.find((k) => k.id === id) || V3_KITS[0];
}

/* ───────────────────────── 小工具 ───────────────────────── */
const T = (x, y, str, o = {}) => {
  const { size = 24, fill = '#000', family = 'sans', weight = 400, tracking = 0, anchor = 'start', opacity = 1, italic = false, stroke, strokeW = 0, lineH } = o;
  let s = `<text x="${nf(x)}" y="${nf(y)}" font-family="${F[family]}" font-size="${nf(size)}" font-weight="${weight}" fill="${fill}"`;
  if (tracking) s += ` letter-spacing="${nf(tracking)}"`;
  if (anchor !== 'start') s += ` text-anchor="${anchor}"`;
  if (opacity !== 1) s += ` opacity="${nf(opacity)}"`;
  if (italic) s += ' font-style="italic"';
  if (stroke && strokeW) s += ` stroke="${stroke}" stroke-width="${nf(strokeW)}" stroke-linejoin="round" paint-order="stroke"`;
  s += `>${esc(str)}</text>`;
  return s;
};

/** 多行文本块：给正文/清单用，行高可控 */
function paragraph(lines, x, y, { size = 24, fill, family = 'sans', weight = 400, lineH = 1.7, tracking = 0, anchor = 'start', opacity = 1 } = {}) {
  return lines.map((ln, i) => T(x, y + i * size * lineH, ln, { size, fill, family, weight, tracking, anchor, opacity })).join('');
}

/** 顶部细规则线 + 双侧短竖，是"排版件"而非装饰 */
function topRule(x, y, w, color, opacity = 0.5) {
  return `<line x1="${nf(x)}" y1="${nf(y)}" x2="${nf(x + w)}" y2="${nf(y)}" stroke="${color}" stroke-width="1.2" opacity="${nf(opacity)}"/>`
    + `<line x1="${nf(x)}" y1="${nf(y - 8)}" x2="${nf(x)}" y2="${nf(y + 8)}" stroke="${color}" stroke-width="1.2" opacity="${nf(opacity * 0.8)}"/>`
    + `<line x1="${nf(x + w)}" y1="${nf(y - 8)}" x2="${nf(x + w)}" y2="${nf(y + 8)}" stroke="${color}" stroke-width="1.2" opacity="${nf(opacity * 0.8)}"/>`;
}

/** 标题（带描边/阴影选择），统一处理折行与最大行数 */
function head(text, x, y, { w = 900, size = 128, maxLines = 2, family = 'serif', weight = 700, fill, stroke, strokeW = 0, tracking = 2, anchor = 'start', lineH = 1.16, opacity = 1 } = {}) {
  const { lines, size: fs } = fitHead(text, w, maxLines, size, Math.round(size * 0.52), tracking);
  // 两行标题向上生长：y 是最后一行基线。若照旧向下堆，第二行会压到副题上
  // （封面副题坐标是固定的）。向上堆则不改变单行标题的位置，已有的版式全部保持原样。
  const top = lines.length > 1 ? y - (lines.length - 1) * fs * lineH : y;
  return lines.map((ln, i) => T(x, top + i * fs * lineH, ln, { size: fs, fill, family, weight, tracking, anchor, stroke, strokeW, opacity })).join('');
}

/* ───────────────────────── 背景：四种纸/场 ───────────────────────── */
function ground(kit, pal, rnd) {
  const id = kit.id;
  if (id === 'pop' || id === 'comic') return popGround(id === 'pop' ? 'pop' : 'comic', pal, rnd);
  if (id === 'cute') return cuteGround(pal, rnd);
  if (id === 'flow') return flowGround(pal, rnd);
  if (id === 'water') return waterGround(pal, rnd);
  return paperPage({ pal, rnd, grain: id === 'ink' ? 0.5 : 0.4 });
}

/** 波普/漫画底：放射状网点 + 斜向色带（参考图四、九） */
function popGround(kind, pal, rnd) {
  const cx = W * 0.46;
  const cy = H * 0.42;
  let s = '';
  s += `<rect width="${W}" height="${H}" fill="${pal.bg0}"/>`;
  // 放射三角（明暗交替）
  const rays = 26;
  for (let i = 0; i < rays; i += 1) {
    if (i % 2) continue;
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = ((i + 1) / rays) * Math.PI * 2;
    const R = 1600;
    s += `<path d="M${nf(cx)},${nf(cy)} L${nf(cx + Math.cos(a0) * R)},${nf(cy + Math.sin(a0) * R)} L${nf(cx + Math.cos(a1) * R)},${nf(cy + Math.sin(a1) * R)} Z" fill="${mix(pal.acc2, '#FFFFFF', kind === 'pop' ? 0.68 : 0.6)}" opacity="0.75"/>`;
  }
  // 网点密度向外递增，像印刷加网的渐变
  s += printDots({ cx, cy, r: 1180, color: kind === 'pop' ? mix(pal.acc, '#FFFFFF', 0.25) : mix(pal.acc, '#FFFFFF', 0.35), seed: 21, step: 26, angle: 45, max: 12, min: 0.4, opacity: 0.5, fade: true });
  s += printDots({ cx: W * 0.12, cy: H * 0.9, r: 460, color: mix(pal.acc2, '#FFFFFF', 0.1), seed: 33, step: 20, angle: 15, max: 9, opacity: 0.35 });
  s += glowSpot({ cx: W * 0.5, cy: H * 0.45, r: 620, color: '#FFFFFF', opacity: kind === 'pop' ? 0.5 : 0.62 });
  return s;
}

/** 儿童底：奶油纸 + 小圆点 + 云朵涂鸦 */
function cuteGround(pal, rnd) {
  let s = paperPage({ pal, rnd, grain: 0.26, light: 0.8 });
  for (let i = 0; i < 26; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 2 + rnd() * 5;
    s += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(r)}" fill="${[pal.acc, pal.acc2, pal.glow][i % 3]}" opacity="${nf(0.1 + rnd() * 0.16)}"/>`;
  }
  // 左上角云朵：三个圆 + 一段手绘弧
  const cloud = (x, y, k, op) => `<g opacity="${nf(op)}" filter="url(#v3crayon)"><path d="M${nf(x)},${nf(y)} q${nf(-26 * k)},${nf(-34 * k)} ${nf(4 * k)},${nf(-30 * k)} q${nf(12 * k)},${nf(-30 * k)} ${nf(38 * k)},${nf(-14 * k)} q${nf(26 * k)},${nf(-6 * k)} ${nf(24 * k)},${nf(22 * k)} q${nf(4 * k)},${nf(26 * k)} ${nf(-32 * k)},${nf(22 * k)} q${nf(-30 * k)},${nf(4 * k)} ${nf(-34 * k)},${nf(0)}" fill="none" stroke="${pal.acc2}" stroke-width="${nf(3.4 * k)}" stroke-linecap="round"/></g>`;
  s += cloud(210, 220, 1.1, 0.5);
  s += cloud(1660, 190, 0.9, 0.42);
  s += cloud(1520, 980, 1.3, 0.28);
  return s;
}

/** 科技底：淡蓝渐变 + 网格 + 光斑 + 星点 */
function flowGround(pal, rnd) {
  let s = `<rect width="${W}" height="${H}" fill="url(#v3paper)"/>`;
  s += softGrid({ y0: H * 0.44, color: mix(pal.acc, '#FFFFFF', 0.62), opacity: 0.5, step: 64 });
  s += glowSpot({ cx: W * 0.82, cy: H * 0.18, r: 620, color: '#FFFFFF', opacity: 0.55 });
  s += glowSpot({ cx: W * 0.15, cy: H * 0.9, r: 700, color: mix(pal.acc, '#FFFFFF', 0.55), opacity: 0.28 });
  for (let i = 0; i < 46; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H * 0.55;
    s += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(0.8 + rnd() * 1.9)}" fill="${mix(pal.acc, '#FFFFFF', 0.2)}" opacity="${nf(0.18 + rnd() * 0.3)}"/>`;
  }
  return s;
}

/** 水彩纸：纸 + 两团淡彩 + 撕纸边 */
function waterGround(pal, rnd) {
  let s = paperPage({ pal, rnd, grain: 0.34, light: 0.85 });
  return s;
}

/* ═════════════════════════ 封面 ═════════════════════════ */

/** ink：竖排水墨，右侧竹与雾，左侧大字与朱印 */
function coverInk(pal, rnd, t) {
  let s = '';
  // 右侧：淡墨雾（水彩反相，用墨绿低透明度）
  s += watercolorBlob({ cx: W * 0.78, cy: H * 0.42, rx: 330, ry: 400, color: mix(pal.acc, '#B9C4BC', 0.5), seed: 7, opacity: 0.26, rotate: -12 });
  s += watercolorBlob({ cx: W * 0.9, cy: H * 0.82, rx: 300, ry: 240, color: mix(pal.acc, '#CBD3CB', 0.55), seed: 17, opacity: 0.2 });
  // 竹：三株，高低错落
  s += bamboo({ x: W * 0.845, y: H + 20, h: 980, pal, seed: 3, stems: 1, width: 15 });
  s += bamboo({ x: W * 0.905, y: H + 20, h: 760, pal, seed: 9, stems: 1, width: 11 });
  s += bamboo({ x: W * 0.775, y: H + 40, h: 620, pal, seed: 5, stems: 1, width: 8 });
  // 落款竖排 + 朱印
  s += verticalText({ str: t.poem || '一卷书香', x: W * 0.735, y: 150, size: 34, fill: mix(pal.ink, '#FFFFFF', 0.28), family: 'serif', tracking: 2, opacity: 0.8 });
  s += sealMark({ text: (t.seal || '书香'), x: W * 0.748, y: 470, size: 76 });
  // 左侧文字
  s += kicker({ x: M, y: 268, text: t.eyebrow || 'INK · 东方美学', color: mix(pal.acc, pal.ink, 0.3) });
  s += head(t.title, M - 6, 420, { w: 1060, size: 150, maxLines: 2, fill: pal.ink });
  s += `<line x1="${M}" y1="${nf(486 + 0)}" x2="${M + 190}" y2="486" stroke="${pal.acc}" stroke-width="3" opacity="0.9"/>`;
  s += T(M, 610, t.subtitle || '', { size: 34, fill: mix(pal.ink, '#FFFFFF', 0.3), family: 'serif', tracking: 6 });
  s += T(M, H - 150, t.presenter || '', { size: 22, fill: pal.sub, tracking: 3 });
  s += T(M + 300, H - 150, t.date || '', { size: 20, fill: mix(pal.sub, '#FFFFFF', 0.2), family: 'mono', tracking: 2 });
  s += topRule(M, H - 190, 420, pal.acc, 0.4);
  // 左下：一枝植物压角，纸张味道
  s += botanicalSprig({ x: M + 40, y: H + 30, len: 330, angle: -78, pal: { ...pal, acc: mix(pal.acc, '#8FA393', 0.4) }, seed: 41, leaves: 6, flowers: 0, tone: 'ink' });
  return s;
}

/** classic：青绿山水长卷，竖题+回纹裙边+朱印 */
function coverClassic(pal, rnd, t) {
  let s = '';
  // 远山：三层水彩块，青绿渐深，底边对齐
  const layers = [
    { color: mix(pal.acc, '#BFD6C8', 0.62), y: H * 0.66, r: 1.0, op: 0.3 },
    { color: mix(pal.acc, '#9FBFB2', 0.5), y: H * 0.76, r: 1.18, op: 0.36 },
    { color: mix(pal.acc, '#6E9A8A', 0.35), y: H * 0.88, r: 1.34, op: 0.44 },
  ];
  layers.forEach((L, i) => {
    for (let k = 0; k < 3; k += 1) {
      s += watercolorBlob({
        cx: W * (0.18 + k * 0.34) + (i % 2 ? 60 : -40), cy: L.y + (k % 2) * 26,
        rx: 300 * L.r, ry: 150 * L.r, color: L.color, seed: 11 + i * 7 + k, opacity: L.op, rotate: -4,
      });
    }
  });
  // 水波纹：底部三层细弧
  for (let i = 0; i < 3; i += 1) {
    let d = `M${M},${nf(H - 96 + i * 26)}`;
    for (let x = M; x < W - M; x += 64) d += ` q16,${nf(-9 + i * 2)} 32,0 q16,${nf(9 - i * 2)} 32,0`;
    s += `<path d="${d}" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.3)}" stroke-width="${nf(2.4 - i * 0.5)}" opacity="${nf(0.5 - i * 0.12)}"/>`;
  }
  // 回纹：顶部一条细带
  s += meanderBand({ x: M, y: 96, w: 560, color: mix(pal.acc, pal.ink, 0.25), u: 10, opacity: 0.45 });
  // 右上：折枝 + 朱红小花
  s += botanicalSprig({ x: W - 300, y: 60, len: 470, angle: 118, pal, seed: 23, leaves: 8, flowers: 3, tone: 'ink' });
  // 竖排标题（右起）
  const titleChars = [...(t.title || '')];
  const fs = 96;
  s += verticalText({ str: t.title, x: W * 0.56 + (titleChars.length - 1) * 0, y: 250, size: fs, fill: pal.ink, family: 'serif', weight: 700, gap: 1.1, tracking: 4 });
  // 副题竖排，小一号，靠左一列
  s += verticalText({ str: t.subtitle || '', x: W * 0.56 - 96, y: 330, size: 32, fill: mix(pal.ink, '#FFFFFF', 0.35), family: 'serif', gap: 1.5, tracking: 3 });
  // 印章
  s += sealMark({ text: t.seal || '甲辰', x: W * 0.56 + 44, y: 300 + Math.min(titleChars.length, 9) * fs * 1.1, size: 70 });
  // 落款与页脚
  s += T(W * 0.56 - 200, H - 210, t.eyebrow || 'CLASSIC · 传统之美', { size: 22, fill: pal.sub, family: 'serif', tracking: 6 });
  s += T(W * 0.56 - 200, H - 168, t.presenter || '', { size: 26, fill: mix(pal.ink, '#FFFFFF', 0.25), family: 'serif', tracking: 2 });
  // 竖线：画面右三分之一处的"裁切线"
  s += `<line x1="${nf(W * 0.62)}" y1="${H * 0.14}" x2="${nf(W * 0.62)}" y2="${H * 0.72}" stroke="${mix(pal.acc, pal.ink, 0.3)}" stroke-width="1.2" opacity="0.3"/>`;
  return s;
}

/** fresh：白纸+四角绿植+飘带+圆形徽标 */
function coverFresh(pal, rnd, t) {
  let s = '';
  // 细双线框（虚线，参考图的"稿纸"感）
  s += `<rect x="56" y="56" width="${W - 112}" height="${H - 112}" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.45)}" stroke-width="1.4" stroke-dasharray="14 10" opacity="0.7"/>`;
  // 飘带：两段半透明色带从左穿出
  s += `<path d="M0,${H * 0.30} C${W * 0.34},${H * 0.24} ${W * 0.6},${H * 0.40} ${W * 0.98},${H * 0.32} L${W * 0.98},${H * 0.40} C${W * 0.6},${H * 0.48} ${W * 0.34},${H * 0.32} 0,${H * 0.38} Z" fill="${mix(pal.acc, '#FFFFFF', 0.66)}" opacity="0.55"/>`;
  s += `<path d="M0,${H * 0.74} C${W * 0.30},${H * 0.80} ${W * 0.66},${H * 0.66} ${W},${H * 0.74} L${W},${H * 0.86} C${W * 0.66},${H * 0.78} ${W * 0.30},${H * 0.92} 0,${H * 0.86} Z" fill="${mix(pal.acc2, '#FFFFFF', 0.55)}" opacity="0.4"/>`;
  // 左上 & 右下：绿植枝（主视觉材质）
  s += botanicalSprig({ x: -30, y: -20, len: 520, angle: 62, pal, seed: 31, leaves: 10, flowers: 1 });
  s += botanicalSprig({ x: W + 10, y: H * 0.52, len: 430, angle: 200, pal, seed: 37, leaves: 9, flowers: 2, flip: true });
  s += botanicalSprig({ x: W * 0.42, y: H + 30, len: 300, angle: -84, pal, seed: 43, leaves: 7, flowers: 2 });
  s += botanicalSprig({ x: M + 60, y: H * 0.62, len: 260, angle: -70, pal, seed: 47, leaves: 6, flowers: 1 });
  // 右上圆形徽标
  s += roundWindow({ cx: W - 210, cy: 200, r: 84, color: mix(pal.acc, pal.ink, 0.15), band: 2, opacity: 0.5 });
  s += T(W - 210, 194, t.year || '2026', { size: 30, family: 'mono', fill: pal.acc, anchor: 'middle', tracking: 3 });
  s += T(W - 210, 228, 'SEASON', { size: 13, family: 'mono', fill: pal.sub, anchor: 'middle', tracking: 4, opacity: 0.8 });
  // 文字：左对齐，压在中部空白
  s += kicker({ x: M + 40, y: H * 0.36, text: t.eyebrow || 'FRESH · 清新教学', color: pal.acc });
  s += head(t.title, M + 36, H * 0.36 + 150, { w: 1100, size: 132, maxLines: 2, family: 'sans', weight: 700, fill: pal.ink, tracking: 3 });
  s += `<rect x="${M + 40}" y="${nf(H * 0.36 + 210)}" width="120" height="6" rx="3" fill="${pal.acc2}" opacity="0.8"/>`;
  s += T(M + 40, H * 0.36 + 268, t.subtitle || '', { size: 30, fill: mix(pal.ink, '#FFFFFF', 0.32), family: 'sans', tracking: 5 });
  // 左下：汇报信息小方块（浅绿实底）
  s += `<rect x="${M + 40}" y="${H - 196}" width="470" height="86" rx="6" fill="${mix(pal.acc, '#FFFFFF', 0.8)}"/>`;
  s += T(M + 64, H - 152, t.presenter || '', { size: 24, fill: pal.ink, family: 'sans', tracking: 1 });
  s += T(M + 64, H - 124, t.date || '', { size: 18, fill: pal.sub, family: 'mono', tracking: 2 });
  return s;
}

/** water：竖排标题 + 右侧撕纸水彩块 + 花束 */
function coverWater(pal, rnd, t) {
  let s = '';
  // 右侧撕纸块：两层，蓝绿与珊瑚
  s += tornBlock({ x: W * 0.60, y: -80, w: W * 0.5, h: H * 0.78, fill: mix(pal.acc, '#FFFFFF', 0.35), seed: 12, rotate: -8, opacity: 0.8 });
  s += tornBlock({ x: W * 0.70, y: H * 0.52, w: W * 0.42, h: H * 0.62, fill: mix(pal.acc2, '#FFFFFF', 0.42), seed: 27, rotate: 6, opacity: 0.6 });
  s += watercolorBlob({ cx: W * 0.78, cy: H * 0.42, rx: 380, ry: 340, color: pal.acc, seed: 5, opacity: 0.34 });
  // 花束：三枝花 + 两枝叶，集中在撕纸块上
  s += botanicalSprig({ x: W * 0.72, y: H * 0.86, len: 560, angle: -66, pal, seed: 61, leaves: 8, flowers: 3 });
  s += botanicalSprig({ x: W * 0.80, y: H * 0.9, len: 470, angle: -84, pal: { ...pal, acc2: mix(pal.acc2, '#F3C6BC', 0.4) }, seed: 67, leaves: 7, flowers: 2 });
  s += botanicalSprig({ x: W * 0.66, y: H * 0.92, len: 400, angle: -44, pal, seed: 71, leaves: 6, flowers: 2 });
  // 竖排标题（左上起，参考图十一）
  s += verticalText({ str: t.title, x: M + 60, y: 150, size: 82, fill: pal.ink, family: 'serif', weight: 700, gap: 1.14, tracking: 3 });
  const colW = 82 * 1.14 * Math.min([...t.title].length, 7);
  s += verticalText({ str: t.subtitle || '', x: M + 60 - 26, y: 150 + 40, size: 26, fill: pal.sub, family: 'sans', gap: 1.6, tracking: 2, opacity: 0.9 });
  // 标题下的横线 + 双语小标
  s += `<line x1="${M + 60}" y1="${nf(150 + colW + 60)}" x2="${M + 60 + 260}" y2="${nf(150 + colW + 60)}" stroke="${pal.acc}" stroke-width="2" opacity="0.5"/>`;
  // 左下：标签 + 汇报人
  s += kicker({ x: M + 60, y: H - 220, text: t.eyebrow || 'WATERCOLOR · 教育培训', color: pal.acc });
  s += T(M + 60, H - 170, t.presenter || '', { size: 26, fill: pal.ink, family: 'sans', tracking: 2 });
  s += T(M + 60, H - 132, t.date || '', { size: 18, fill: pal.sub, family: 'mono', tracking: 2 });
  // 左下小花
  s += blossom5(M + 340, H - 168, 26, pal, 9);
  return s;
}


/** pop：放射网点 + 倾斜色板 + 撞色标题（参考图四） */
function coverPop(pal, rnd, t) {
  let s = '';
  // 右上斜贴纸：粉底白点 + 星星
  s += `<g transform="rotate(-9 ${W * 0.80} ${H * 0.16})">`;
  s += `<rect x="${W * 0.66}" y="-40" width="520" height="300" fill="${mix(pal.acc, '#FFFFFF', 0.18)}"/>`;
  s += printDots({ cx: W * 0.83, cy: 110, r: 300, color: '#FFFFFF', seed: 9, step: 26, angle: 30, max: 8, opacity: 0.85 });
  s += '</g>';
  s += starSticker({ cx: W * 0.755, cy: 132, r: 30, fill: '#FFFFFF', seed: 3 });
  s += starSticker({ cx: W * 0.80, cy: 96, r: 20, fill: pal.glow, seed: 8 });
  // 左下黄色斜块
  s += `<g transform="rotate(6 ${M} ${H * 0.86})"><rect x="${M - 40}" y="${H * 0.80}" width="520" height="240" fill="${mix(pal.acc2, '#FFFFFF', 0.1)}" opacity="0.9"/>`;
  s += printDots({ cx: M + 180, cy: H * 0.92, r: 260, color: pal.acc, seed: 17, step: 22, angle: 45, max: 7, opacity: 0.4 });
  s += '</g>';
  // HOT SALE 胶囊
  s += `<rect x="${M}" y="${H * 0.30}" width="236" height="52" rx="26" fill="${pal.acc}"/>`;
  s += T(M + 118, H * 0.30 + 35, t.eyebrow || 'HOT SALE', { size: 24, fill: '#FFFFFF', anchor: 'middle', family: 'mono', tracking: 4 });
  // 主标题：黑体 + 粉色错位影子
  s += head(t.title, M + 8, H * 0.30 + 190, { w: 1200, size: 150, maxLines: 1, family: 'black', weight: 900, fill: mix(pal.acc, '#FFFFFF', 0.55), tracking: 0 });
  s += head(t.title, M, H * 0.30 + 182, { w: 1200, size: 150, maxLines: 1, family: 'black', weight: 900, fill: pal.ink, tracking: 0 });
  // 副标题黄色高亮块
  const subW = testWidth(t.subtitle || '', 30, 2) + 56;
  s += `<rect x="${M}" y="${H * 0.30 + 226}" width="${nf(subW)}" height="58" fill="${pal.acc2}"/>`;
  s += T(M + 22, H * 0.30 + 266, t.subtitle || '', { size: 30, fill: pal.ink, family: 'sans', weight: 600, tracking: 2 });
  // 底部信息条（灰色半透明，带左侧色标）
  s += `<rect x="${M}" y="${H - 172}" width="560" height="72" fill="#FFFFFF" opacity="0.72"/>`;
  s += `<rect x="${M}" y="${H - 172}" width="10" height="72" fill="${pal.acc}"/>`;
  s += T(M + 30, H - 128, t.presenter || '', { size: 24, fill: pal.ink, family: 'sans', tracking: 2 });
  s += T(M + 330, H - 128, t.date || '', { size: 22, fill: pal.sub, family: 'mono', tracking: 2 });
  s += '<g opacity="0.9">' + radiateStreaks({ cx: W * 0.05, cy: H * 0.98, r0: 120, r1: 620, color: '#FFFFFF', seed: 5, count: 12, width: 10, opacity: 0.35 }) + '</g>';
  return s;
}

/** comic：白描边爆炸框 + 蓝色斜切色块 + 半调（参考图九） */
function coverComic(pal, rnd, t) {
  let s = '';
  // 左上蓝色斜块（带白点）
  s += `<path d="M0,${H * 0.58} L${W * 0.52},${H * 0.40} L${W * 0.46},${H} L0,${H} Z" fill="${pal.acc}"/>`;
  s += printDots({ cx: W * 0.2, cy: H * 0.86, r: 420, color: '#FFFFFF', seed: 13, step: 24, angle: 45, max: 7, opacity: 0.28 });
  s += `<path d="M${W * 0.52},${H * 0.40} L${W * 0.58},${H * 0.40} L${W * 0.52},${H} L${W * 0.46},${H} Z" fill="${mix(pal.acc, '#000000', 0.18)}"/>`;
  // 右上红色爆炸
  s += comicBurst({ cx: W * 0.86, cy: H * 0.20, r: 190, fill: pal.acc2, stroke: pal.ink, strokeWidth: 6, jag: 0.66, seed: 7 });
  s += T(W * 0.86, H * 0.20 + 10, t.badge || 'NEW', { size: 44, fill: '#FFFFFF', anchor: 'middle', family: 'black', weight: 900, tracking: 2 });
  // 主标题容器：白底黑描边爆炸，右侧留白
  s += comicBurst({ cx: W * 0.46, cy: H * 0.50, r: 470, fill: '#FFFFFF', stroke: pal.ink, strokeWidth: 12, jag: 0.72, seed: 3, rotate: -3 });
  s += head(t.title, W * 0.46 - 360, H * 0.46, { w: 760, size: 132, maxLines: 2, family: 'black', weight: 900, fill: pal.ink, tracking: 2 });
  s += T(W * 0.46 - 352, H * 0.46 + 168, t.subtitle || '', { size: 30, fill: pal.sub, family: 'sans', weight: 700, tracking: 3 });
  // 小标签：黄底黑字斜贴
  s += `<g transform="rotate(-4 ${W * 0.2} ${H * 0.3})"><rect x="${W * 0.12}" y="${H * 0.26}" width="300" height="56" fill="${pal.glow}"/>`;
  s += T(W * 0.12 + 24, H * 0.26 + 38, t.eyebrow || 'COMIC ISSUE', { size: 22, family: 'mono', weight: 700, tracking: 3 });
  s += '</g>';
  // 右下角页码块
  s += `<rect x="${W - M - 170}" y="${H - M - 70}" width="170" height="70" fill="${pal.ink}"/>`;
  s += T(W - M - 85, H - M - 24, t.date || '2026', { size: 28, fill: '#FFFFFF', anchor: 'middle', family: 'mono', tracking: 3 });
  s += radiateStreaks({ cx: W * 0.46, cy: H * 0.5, r0: 500, r1: 900, color: pal.ink, seed: 2, count: 22, width: 2.4, opacity: 0.18 });
  return s;
}

/** cute：奶油纸 + 小象气球 + 圆润标题（参考图八） */
function coverCute(pal, rnd, t) {
  let s = '';
  // 大象与气球（右下主视觉）
  s += balloonCluster({ cx: W * 0.76, cy: H * 0.30, pal, seed: 6, n: 3, r: 58 });
  s += doodleElephant({ cx: W * 0.755, cy: H * 0.63, k: 1.9, pal, rotate: -4 });
  // 地面阴影与小草
  s += `<ellipse cx="${nf(W * 0.75)}" cy="${nf(H * 0.80)}" rx="300" ry="34" fill="${pal.acc}" opacity="0.13"/>`;
  s += crayonScribble({ x: W * 0.60, y: H * 0.84, w: 420, color: mix(pal.acc2, pal.acc, 0.4), seed: 8, waves: 2, opacity: 0.5 });
  // 左上小太阳 & 星星
  s += `<circle cx="150" cy="150" r="46" fill="${pal.glow}" opacity="0.55"/>`;
  s += starSticker({ cx: 210, cy: 210, r: 15, fill: pal.acc, seed: 4 });
  s += starSticker({ cx: W - 260, cy: H - 220, r: 13, fill: pal.glow, seed: 11 });
  // 标题：圆润无衬线 + 手绘波浪下划线
  s += kicker({ x: M, y: 300, text: t.eyebrow || 'KIDS · 儿童课堂', color: mix(pal.acc, '#C97F88', 0.3), family: 'sans', tracking: 4 });
  s += head(t.title, M - 4, 470, { w: 980, size: 148, maxLines: 2, family: 'sans', weight: 700, fill: pal.ink, tracking: 2 });
  s += crayonScribble({ x: M, y: 520, w: 380, color: pal.acc, seed: 21, waves: 1, opacity: 0.8 });
  s += T(M, 616, t.subtitle || '', { size: 32, fill: mix(pal.ink, '#FFFFFF', 0.3), family: 'sans', tracking: 4 });
  // 汇报信息：小胶囊
  s += `<rect x="${M}" y="${H - 196}" width="420" height="64" rx="32" fill="${mix(pal.acc2, '#FFFFFF', 0.72)}"/>`;
  s += T(M + 32, H - 154, t.presenter || '', { size: 24, fill: pal.ink, family: 'sans', tracking: 2 });
  s += T(M + 32, H - 112, t.date || '', { size: 18, fill: pal.sub, family: 'mono', tracking: 2 });
  return s;
}

/** flow：2.5D 数据底座 + 连线 + 左侧标题（参考图十） */
function coverFlow(pal, rnd, t) {
  let s = '';
  const bx = W * 0.70;
  const by = H * 0.56;
  // 三层底座（由下往上收小）
  s += isoPlate({ cx: bx, cy: by + 190, w: 620, d: 440, h: 16, pal, top: mix(pal.acc, '#FFFFFF', 0.78), side: mix(pal.acc, '#FFFFFF', 0.42) });
  s += isoPlate({ cx: bx, cy: by + 60, w: 480, d: 340, h: 16, pal, top: mix(pal.acc, '#FFFFFF', 0.86), side: mix(pal.acc, '#FFFFFF', 0.52) });
  s += isoPlate({ cx: bx, cy: by - 60, w: 300, d: 220, h: 14, pal, top: mix(pal.acc2, '#FFFFFF', 0.8), side: mix(pal.acc2, '#FFFFFF', 0.45) });
  // 底座上的"建筑"：小方柱，高矮错落
  const towers = [[-140, -60, 44, 120], [10, -110, 38, 168], [120, -30, 42, 96], [-30, 40, 34, 140], [90, 80, 30, 74]];
  towers.forEach(([x, y, w0, h0], i) => {
    s += isoPlate({ cx: bx + x, cy: by + 60 + y, w: w0, d: w0 * 0.8, h: h0, pal, top: mix(pal.acc, '#FFFFFF', 0.62 + (i % 3) * 0.08), side: mix(pal.acc, '#FFFFFF', 0.24), shadow: false, opacity: 0.95 });
  });
  // 平台连线：到左侧四个节点
  const nodes = [[W * 0.30, H * 0.26], [W * 0.22, H * 0.46], [W * 0.30, H * 0.66], [W * 0.44, H * 0.80]];
  nodes.forEach(([nx, ny], i) => {
    s += dataLink({ x1: nx, y1: ny, x2: bx - 120 + i * 60, y2: by + 40 + i * 26, color: mix(pal.acc, '#FFFFFF', 0.1), seed: i + 3, dots: 3, curve: 0.2 });
    s += `<circle cx="${nf(nx)}" cy="${nf(ny)}" r="9" fill="#FFFFFF"/>`;
    s += `<circle cx="${nf(nx)}" cy="${nf(ny)}" r="9" fill="none" stroke="${pal.acc}" stroke-width="2.4"/>`;
    s += `<circle cx="${nf(nx)}" cy="${nf(ny)}" r="20" fill="none" stroke="${pal.acc}" stroke-width="1" opacity="0.35"/>`;
  });
  // 左上角 HUD 细角标
  s += cornerBrackets({ inset: 54, len: 70, color: mix(pal.acc, '#FFFFFF', 0.25), width: 1.4, opacity: 0.7 });
  // 文字
  s += kicker({ x: M + 20, y: 268, text: t.eyebrow || 'TOP-LEVEL DESIGN', color: pal.acc });
  // maxLines 1：科技封面右上就是场景插画、上方就是 eyebrow，两行标题会压到眉标。
  // 单行交给 fitHead 缩字号，宁可字小一档，也不要两层字叠在一起。
  s += head(t.title, M + 16, 430, { w: 940, size: 132, maxLines: 1, family: 'sans', weight: 700, fill: pal.ink, tracking: 1 });
  s += `<rect x="${M + 20}" y="492" width="132" height="7" rx="3.5" fill="${pal.acc2}"/>`;
  s += T(M + 20, 570, t.subtitle || '', { size: 32, fill: mix(pal.ink, '#FFFFFF', 0.32), family: 'sans', tracking: 3 });
  // 底部三组小注释（技术架构评审材料式）
  const year = t.date || '2026';
  s += T(M + 20, H - 96, t.presenter || '', { size: 22, fill: pal.sub, tracking: 2 });
  s += T(W - M - 20, H - 96, year, { size: 20, fill: pal.sub, family: 'mono', anchor: 'end', tracking: 2 });
  s += `<line x1="${M + 20}" y1="${H - 130}" x2="${W - M - 20}" y2="${H - 130}" stroke="${mix(pal.acc, '#FFFFFF', 0.5)}" stroke-width="1" opacity="0.8"/>`;
  return s;
}

export { ground, coverInk, coverClassic, coverFresh, coverWater, coverPop, coverComic, coverCute, coverFlow, T, paragraph, head, topRule };
export { popGround, cuteGround, flowGround, waterGround };
export { popGround as _popGround };
