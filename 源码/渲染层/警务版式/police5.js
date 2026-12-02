/**
 * police5.js —— 智慧警务四套（2.10）
 *
 * 与 police4.js 的区别不是"又画了四套版式"，而是**换了一种生产方式**：
 * 这里每一页都是一份图层数组（见 layers.js），同一份数组同时渲染 PNG 和生成
 * 逐形状的 PPTX——图片是图片、蒙版是矩形、字是文本框。
 * 所以四套既能"导出图片"，也能"打开 pptx 逐个改"，而且两者不会跑偏。
 *
 * 一条纪律（这一版重写的主因）：**照片只放没有自带大字的那几张。**
 * 用户给的 7 张图里，01/06/07 是"设计稿"——自带"数据、算法、算力""智慧公安"
 * 这类巨型题字，直接压在我们自己的标题下面必然脏；02 是驾驶舱 HUD，自带六个
 * 功能标签，只适合当"图版"（有边框、有说明），不适合满版。
 * 所以：03/05 当实拍背景；02 当带框图版；01/06/07 全部先裁掉题字，只取
 * 下半幅的城市/地球，当"画带"用。裁切在 .scratch/police2-crop2.py 里。
 *
 * 四套各自用不同的"图与字怎么接"：
 *   A 纯色蒙版    —— 指挥中心的暗，交给一层深蓝去压
 *   B 渐变蒙版    —— 城市夜景从左侧淡出，字落在纸上
 *   C GIF + 图片  —— 大屏本身在动，动效只做环境光
 *   D 纯渐变色    —— 不放照片，用光的层次和线框撑住"底座感"
 */

import { W, H, mix, buildSvg, toPptxSpec } from '../基础绘图/layers.js';

export { W, H, buildSvg, toPptxSpec };

const M = 120;
const NAVY = '#061B3A';
const NAVY2 = '#0A2A55';
const DEEP = '#04101F';
const TECH = '#2FA8FF';
const CYAN = '#5BE1FF';
const SUB = '#9CC0DE';
const WHITE = '#FFFFFF';

/* ---------- 图层小工具 ---------- */
const T = (x, y, s, o = {}) => ({
  t: 'txt', x, y, s, size: o.size || 20, fill: o.fill || WHITE, weight: o.weight || 400,
  family: o.family || 'sans', anchor: o.anchor || 'start', tracking: o.tracking || 0,
  opacity: o.opacity == null ? 1 : o.opacity, lh: o.lh || 1.32, w: o.w, stroke: o.stroke, strokeW: o.strokeW,
});
const R = (x, y, w, h, o = {}) => ({
  t: 'rect', x, y, w, h, fill: o.fill, grad: o.grad, opacity: o.opacity == null ? 1 : o.opacity,
  radius: o.radius || 0, stroke: o.stroke, strokeW: o.strokeW,
});
const E = (x, y, w, h, o = {}) => ({
  t: 'ellipse', x, y, w, h, fill: o.fill, stroke: o.stroke, strokeW: o.strokeW,
  opacity: o.opacity == null ? 1 : o.opacity, dash: o.dash,
});
const LN = (x, y, w, o = {}) => ({ t: 'line', x, y, w, h: o.h || 2, color: o.color || WHITE, opacity: o.opacity == null ? 1 : o.opacity });
const IMG = (m, x, y, w, h, o = {}) => ({ t: 'img', src: m.src, file: m.file, x, y, w, h, opacity: o.opacity, fit: o.fit || 'cover', fade: o.fade });
const IC = (icon, x, y, size, o = {}) => ({ t: 'icon', paths: icon.paths, png: icon.png, x, y, w: size, h: size, color: o.color || WHITE, opacity: o.opacity == null ? 1 : o.opacity });

const kicker = (x, y, text, color = TECH) => [
  LN(x, y - 5, 26, { color, h: 2 }),
  T(x + 38, y, text, { size: 13, family: 'mono', tracking: 4, fill: color }),
];
const pageNo = (n, total, color = '#7FA6C9') => T(W - M, H - 40, String(n).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), { size: 12, family: 'mono', tracking: 2, fill: color, opacity: 0.6, anchor: 'end' });
const seal = (x, y, ch) => [
  R(x, y, 74, 74, { fill: '#C62B2B', radius: 6 }),
  R(x + 5, y + 5, 64, 64, { fill: 'none', stroke: '#FFFFFF', strokeW: 1.2, radius: 4, opacity: 0.8 }),
  T(x + 37, y + 48, ch, { size: 30, weight: 700, anchor: 'middle', fill: WHITE }),
];
const badge = (icon, x, y, size = 56, color = TECH) => [
  R(x, y, size, size, { radius: 12, fill: WHITE, opacity: 0.08, stroke: WHITE, strokeW: 0.8 }),
  IC(icon, x + size * 0.26, y + size * 0.26, size * 0.48, { color }),
];
/** 带框图版：图上永远不压字，说明写在框外——这是"自然"与"生硬"的分界 */
const plate = (m, x, y, w, h, caption, ratio) => [
  IMG(m, x, y, w, h, { opacity: 0.98 }),
  R(x, y, w, h, { fill: 'none', stroke: WHITE, strokeW: 1, opacity: 0.32 }),
  R(x, y, w, 2, { fill: TECH, opacity: 0.85 }),
  T(x, y + h + 26, caption, { size: 12, family: 'mono', tracking: 3, fill: WHITE, opacity: 0.62 }),
];
/* ---------- A：纯色蒙版 · 指挥中枢 ---------- */
function aCover(c) {
  const t = c.copy;
  return {
    bg: { type: 'solid', fill: NAVY },
    layers: [
      IMG(c.img('p03'), 0, 0, W, H),
      R(0, 0, W, H, { fill: NAVY, opacity: 0.78 }),
      R(0, 0, 1320, H, { grad: { angle: 0, stops: [[0, NAVY, 0.98], [0.55, NAVY, 0.88], [1, NAVY, 0]] } }),
      R(0, 0, W, 6, { fill: TECH }),
      ...kicker(M, 300, 'SMART POLICING · 智慧警务'),
      T(M, 430, '数据、算法、算力', { size: 88, weight: 700 }),
      T(M, 542, '重新定义警务模式', { size: 88, weight: 700 }),
      T(M, 616, t.subtitle, { size: 27, fill: SUB }),
      LN(M, 692, 96, { color: TECH, h: 3 }),
      ...t.metrics.flatMap((m, i) => {
        const x = M + i * 300;
        return [T(x, 792, m.value, { size: 38, family: 'mono', fill: i === 0 ? TECH : WHITE, weight: 600 }),
        T(x, 828, m.label, { size: 13, fill: SUB })];
      }),
      LN(M, 900, W - M * 2, { color: WHITE, opacity: 0.16, h: 1 }),
      T(M, 946, t.presenter, { size: 16, fill: SUB }),
      T(M, 976, t.date, { size: 12, family: 'mono', fill: '#7FA6C9', tracking: 2 }),
      ...seal(W - M - 74, 82, '警'),
      ...badge(c.icon('shield-check'), W - M - 74 - 96, 92, 56, CYAN),
      pageNo(1, 4),
    ],
  };
}
function aSection(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, DEEP], [1, NAVY2]], angle: 90 },
    layers: [
      E(1700, -160, 520, 520, { stroke: TECH, strokeW: 1.2, opacity: 0.16 }),
      ...kicker(M, 200, 'CONTENTS / 目录'),
      T(M, 292, t.sectionTitle, { size: 60, weight: 700 }),
      T(M, 336, t.sectionSub, { size: 19, fill: SUB }),
      LN(M, 380, 700, { color: WHITE, opacity: 0.14, h: 1 }),
      ...t.items.flatMap((it, i) => {
        const y = 448 + i * 118;
        return [
          T(M, y, String(i + 1).padStart(2, '0'), { size: 26, family: 'mono', fill: TECH, weight: 600 }),
          T(M + 70, y, it, { size: 26 }),
          T(M + 70, y + 30, t.itemNotes[i], { size: 14, fill: SUB }),
          LN(M, y + 54, 640, { color: WHITE, opacity: 0.1, h: 1 }),
        ];
      }),
      ...plate(c.img('p05'), 1000, 236, 820, 438, 'PLATE 01 · 监所智能分析大屏'),
      E(1080, 760, 380, 380, { stroke: TECH, strokeW: 1, opacity: 0.14, dash: '6 10' }),
      pageNo(2, 4),
    ],
  };
}
function aContent(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, DEEP], [1, NAVY2]], angle: 90 },
    layers: [
      E(1500, -180, 620, 620, { stroke: TECH, strokeW: 1.2, opacity: 0.2 }),
      E(1610, -70, 400, 400, { stroke: CYAN, strokeW: 1, opacity: 0.16, dash: '6 10' }),
      ...kicker(M, 130, 'CAPABILITY / 能力层'),
      T(M, 222, t.contentTitle, { size: 52, weight: 700 }),
      T(M, 268, t.contentLead, { size: 18, fill: SUB }),
      ...t.modules.flatMap((m, i) => {
        const x = M + (i % 2) * 850;
        const y = 330 + Math.floor(i / 2) * 244;
        return [
          R(x, y, 790, 212, { radius: 16, fill: WHITE, opacity: 0.05, stroke: WHITE, strokeW: 1 }),
          ...badge(c.icon(m.icon), x + 36, y + 36, 58, TECH),
          T(x + 112, y + 78, m.title, { size: 25, weight: 600 }),
          T(x + 36, y + 136, m.note, { size: 14.5, fill: SUB, lh: 1.5, w: 700 }),
          T(x + 754, y + 46, String(i + 1).padStart(2, '0'), { size: 20, family: 'mono', fill: TECH, opacity: 0.5, anchor: 'end' }),
        ];
      }),
      R(M, 884, W - M * 2, 76, { radius: 10, fill: WHITE, opacity: 0.055, stroke: WHITE, strokeW: 1 }),
      R(M, 884, 6, 76, { fill: TECH }),
      T(M + 28, 930, t.conclusion, { size: 16, fill: WHITE, opacity: 0.88, w: 1520 }),
      T(M, 1006, t.footline, { size: 12, family: 'mono', fill: '#7FA6C9', tracking: 2, opacity: 0.8 }),
      pageNo(3, 4),
    ],
  };
}
function aClosing(c) {
  const t = c.copy;
  return {
    bg: { type: 'solid', fill: NAVY },
    layers: [
      IMG(c.img('p04'), 1060, 60, 760, 960, { opacity: 0.55 }),
      R(1060, 0, 300, H, { grad: { angle: 0, stops: [[0, NAVY, 1], [1, NAVY, 0]] } }),
      R(0, 0, W, H, { grad: { angle: 90, stops: [[0, NAVY, 0], [1, DEEP, 0.55]] } }),
      E(120, 360, 380, 380, { stroke: TECH, strokeW: 1.2, opacity: 0.18 }),
      T(M, 452, '谢谢聆听', { size: 86, weight: 700 }),
      T(M, 520, t.closingSub, { size: 23, fill: SUB }),
      LN(M, 572, 96, { color: TECH, h: 3 }),
      T(M, 646, t.presenter, { size: 15, fill: SUB }),
      T(M, 676, t.date, { size: 12, family: 'mono', fill: '#7FA6C9' }),
      ...seal(M, 736, '警'),
      pageNo(4, 4),
    ],
  };
}

/* ---------- B：渐变蒙版 · 一张网 ---------- */
function bCover(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, DEEP], [0.55, '#082446'], [1, '#0B3E73']], angle: 35 },
    layers: [
      E(1560, 90, 520, 520, { stroke: TECH, strokeW: 1, opacity: 0.14 }),
      ...kicker(M, 250, 'ONE GRID · 全域感知'),
      T(M, 372, t.title, { size: 74, weight: 700, lh: 1.2 }),
      T(M, 486, t.subtitle, { size: 25, fill: SUB }),
      LN(M, 552, 110, { color: TECH, h: 3 }),
      ...t.metrics.flatMap((m, i) => {
        const x = M + i * 290;
        return [T(x, 648, m.value, { size: 36, family: 'mono', fill: TECH, weight: 600 }), T(x, 684, m.label, { size: 12.5, fill: SUB })];
      }),
      T(M, 764, t.lead, { size: 17, fill: WHITE, opacity: 0.78, lh: 1.65, w: 780 }),
      T(M, 986, t.presenter + '   ·   ' + t.date, { size: 13, fill: '#7FA6C9' }),
      ...plate(c.img('p02c'), 1050, 250, 750, 445, 'PLATE 01 · 数字孪生驾驶舱'),
      pageNo(1, 4),
    ],
  };
}
function bSection(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, DEEP], [1, '#0A2A55']], angle: 90 },
    layers: [
      E(1560, 600, 480, 480, { stroke: TECH, strokeW: 1, opacity: 0.12 }),
      ...kicker(M, 210, 'CONTENTS / 目录'),
      T(M, 302, t.sectionTitle, { size: 54, weight: 700 }),
      T(M, 346, t.sectionSub, { size: 19, fill: SUB }),
      LN(M, 390, 720, { color: WHITE, opacity: 0.14, h: 1 }),
      ...t.items.flatMap((it, i) => {
        const x = M + (i % 2) * 400;
        const y = 470 + Math.floor(i / 2) * 150;
        return [
          T(x, y, String(i + 1).padStart(2, '0'), { size: 22, family: 'mono', fill: TECH }),
          T(x + 48, y, it, { size: 25 }),
          T(x + 48, y + 32, t.itemNotes[i], { size: 12.5, fill: SUB, w: 320 }),
          LN(x, y + 62, 340, { color: WHITE, opacity: 0.1, h: 1 }),
        ];
      }),
      ...plate(c.img('p06b'), 980, 232, 820, 281, 'PLATE 02 · 城市级感知网络'),
      pageNo(2, 4),
    ],
  };
}
function bContent(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, '#0A2A55'], [1, DEEP]], angle: 90 },
    layers: [
      E(-140, -140, 460, 460, { stroke: TECH, strokeW: 1, opacity: 0.12 }),
      ...kicker(M, 128, 'PIPELINE / 解析链路'),
      T(M, 220, t.contentTitle, { size: 52, weight: 700 }),
      T(M, 266, t.contentLead, { size: 18, fill: SUB }),
      ...t.modules.slice(0, 3).flatMap((m, i) => {
        const x = M + i * 570;
        const steps = [
          R(x, 372, 530, 300, { radius: 14, fill: WHITE, opacity: 0.055, stroke: WHITE, strokeW: 1 }),
          ...badge(c.icon(m.icon), x + 34, 406, 58, i === 1 ? CYAN : TECH),
          T(x + 34, 516, String(i + 1).padStart(2, '0') + ' / 03', { size: 12, family: 'mono', fill: TECH, tracking: 2 }),
          T(x + 34, 556, m.title, { size: 25, weight: 600 }),
          T(x + 34, 596, m.note, { size: 14, fill: SUB, lh: 1.55, w: 450 }),
          T(x + 34, 642, m.tag, { size: 11.5, family: 'mono', fill: '#6E93B4', tracking: 2 }),
        ];
        if (i < 2) {
          steps.push(LN(x + 540, 548, 20, { color: TECH, h: 2, opacity: 0.7 }));
          steps.push(E(x + 552, 542, 12, 12, { fill: TECH, opacity: 0.9 }));
        }
        return steps;
      }),
      LN(M, 800, W - M * 2, { color: WHITE, opacity: 0.12, h: 1 }),
      ...t.metrics.flatMap((m, i) => {
        const x = M + i * 420;
        return [T(x, 880, m.value, { size: 34, family: 'mono', fill: TECH, weight: 600 }), T(x, 916, m.label, { size: 12.5, fill: SUB })];
      }),
      T(M, 986, t.footline, { size: 12, family: 'mono', fill: '#7FA6C9', tracking: 2 }),
      pageNo(3, 4),
    ],
  };
}
function bClosing(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, DEEP], [1, '#0B3E73']], angle: 45 },
    layers: [
      E(1080, 140, 720, 720, { stroke: TECH, strokeW: 1.2, opacity: 0.22 }),
      E(1180, 240, 520, 520, { stroke: CYAN, strokeW: 1, opacity: 0.16, dash: '8 12' }),
      E(1280, 340, 320, 320, { stroke: TECH, strokeW: 1, opacity: 0.34 }),
      ...[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (Math.PI * 2 * i) / 6;
        const cx = 1440 + Math.cos(a) * 360;
        const cy = 500 + Math.sin(a) * 360;
        return E(cx - 6, cy - 6, 12, 12, { fill: CYAN, opacity: 0.7 });
      }),
      T(M, 440, '谢谢聆听', { size: 84, weight: 700 }),
      T(M, 508, t.closingSub, { size: 23, fill: SUB }),
      LN(M, 558, 96, { color: TECH, h: 3 }),
      T(M, 630, t.presenter + '   ·   ' + t.date, { size: 14, fill: '#7FA6C9' }),
      ...seal(M, 700, '警'),
      pageNo(4, 4),
    ],
  };
}
/* ---------- C：GIF 动效 + 图片 · 在线警务 ---------- */
function cCoverG(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, DEEP], [1, '#0B3E73']], angle: 40 },
    layers: [
      E(1600, 40, 460, 460, { stroke: TECH, strokeW: 1, opacity: 0.14 }),
      ...kicker(M, 296, 'POLICE ONLINE · 在线警务'),
      T(M, 408, t.title, { size: 74, weight: 700, lh: 1.22 }),
      T(M, 522, t.subtitle, { size: 25, fill: SUB }),
      LN(M, 590, 110, { color: TECH, h: 3 }),
      T(M, 650, t.lead, { size: 17, fill: WHITE, opacity: 0.8, lh: 1.65, w: 720 }),
      ...t.metrics.flatMap((m, i) => [T(M + i * 280, 844, m.value, { size: 30, family: 'mono', fill: TECH, weight: 600 }), T(M + i * 280, 876, m.label, { size: 12, fill: SUB })]),
      T(M, 986, t.presenter + '   ·   ' + t.date, { size: 13, fill: '#7FA6C9' }),
      ...plate(c.img('p05'), 1010, 260, 780, 416, 'PLATE 01 · 监所智能分析大屏'),
      pageNo(1, 4),
    ],
  };
}
function cSectionG(c) {
  const t = c.copy;
  return {
    bg: { type: 'solid', fill: DEEP },
    layers: [
      R(0, 0, 820, H, { fill: '#08213F' }),
      R(0, 0, 820, H, { grad: { angle: 90, stops: [[0, DEEP, 0.1], [1, DEEP, 0.6]] } }),
      T(96, 210, '03', { size: 96, family: 'mono', fill: WHITE, opacity: 0.12, weight: 700 }),
      ...plate(c.img('p03'), 96, 300, 700, 394, 'PLATE 03 · 指挥大厅实景'),
      ...c.copy.metrics.flatMap((m, i) => [T(96 + i * 250, 826, m.value, { size: 26, family: 'mono', fill: CYAN, weight: 600 }), T(96 + i * 250, 858, m.label, { size: 11, fill: SUB })]),
      ...kicker(900, 236, 'CONTENTS / 目录'),
      T(900, 326, t.sectionTitle, { size: 50, weight: 700 }),
      T(900, 368, t.sectionSub, { size: 18, fill: SUB }),
      LN(900, 406, 780, { color: WHITE, opacity: 0.14, h: 1 }),
      ...t.items.flatMap((it, i) => {
        const y = 470 + i * 124;
        return [
          ...badge(c.icon(t.itemIcons[i]), 900, y - 32, 50, TECH),
          T(972, y, it, { size: 24 }),
          T(972, y + 28, t.itemNotes[i], { size: 13.5, fill: SUB }),
          LN(900, y + 52, 760, { color: WHITE, opacity: 0.1, h: 1 }),
        ];
      }),
      pageNo(2, 4),
    ],
  };
}
function cContentG(c) {
  const t = c.copy;
  return {
    bg: { type: 'solid', fill: DEEP },
    layers: [
      E(1500, 620, 520, 520, { stroke: TECH, strokeW: 1, opacity: 0.1 }),
      R(0, 0, W, 6, { fill: TECH, opacity: 0.35 }),
      T(M, 148, t.contentTitle, { size: 50, weight: 700 }),
      T(M, 194, t.contentLead, { size: 18, fill: SUB }),
      ...t.modules.slice(0, 3).flatMap((m, i) => {
        const x = M + i * 566;
        return [
          R(x, 276, 526, 470, { radius: 14, fill: WHITE, opacity: 0.96 }),
          ...badge(c.icon(m.icon), x + 34, 312, 54, '#1B6FBF'),
          T(x + 34, 420, m.title, { size: 26, weight: 700, fill: NAVY }),
          LN(x + 34, 442, 60, { color: '#1B6FBF', h: 3 }),
          T(x + 34, 486, m.note, { size: 14.5, fill: '#42566B', lh: 1.66, w: 440 }),
          T(x + 34, 596, m.note2, { size: 13, fill: '#6B8299', lh: 1.62, w: 440 }),
          T(x + 486, 350, String(i + 1).padStart(2, '0'), { size: 18, family: 'mono', fill: '#1B6FBF', opacity: 0.45, anchor: 'end' }),
          LN(x + 34, 690, 458, { color: '#1B6FBF', opacity: 0.25, h: 1 }),
          T(x + 34, 712, t.cardTags[i], { size: 11.5, family: 'mono', fill: '#5C7389', tracking: 2 }),
        ];
      }),
      ...t.metrics.flatMap((m, i) => [
        T(M + i * 420, 866, m.value, { size: 32, family: 'mono', fill: CYAN, weight: 600 }),
        T(M + i * 420, 902, m.label, { size: 12, fill: SUB }),
      ]),
      pageNo(3, 4),
    ],
  };
}
function cClosingG(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, DEEP], [1, NAVY2]], angle: 90 },
    layers: [
      E(1180, 620, 560, 560, { stroke: TECH, strokeW: 1, opacity: 0.14 }),
      T(M, 400, '谢谢聆听', { size: 84, weight: 700 }),
      T(M, 468, t.closingSub, { size: 22, fill: SUB }),
      LN(M, 518, 96, { color: TECH, h: 3 }),
      T(M, 590, t.presenter + '   ·   ' + t.date, { size: 14, fill: '#7FA6C9' }),
      ...seal(M, 662, '警'),
      ...plate(c.img('p06b'), 1000, 300, 840, 288, 'PLATE 04 · 城市级数据网络'),
      E(1720, 292, 96, 96, { stroke: CYAN, strokeW: 1, opacity: 0.5, dash: '5 8' }),
      IMG(c.gif(), 1736, 308, 64, 64, { opacity: 0.85 }),
      T(1712, 620, 'LIVE', { size: 10, family: 'mono', fill: CYAN, tracking: 3, opacity: 0.8 }),
      pageNo(4, 4),
    ],
  };
}
/* ---------- D：纯渐变色 · 数字底座（无照片） ---------- */
function dCover(c) {
  const t = c.copy;
  const rings = [
    E(1130, 110, 800, 800, { stroke: TECH, strokeW: 1.6, opacity: 0.3 }),
    E(1226, 206, 608, 608, { stroke: CYAN, strokeW: 1, opacity: 0.2, dash: '8 12' }),
    E(1322, 302, 416, 416, { stroke: TECH, strokeW: 1.2, opacity: 0.42 }),
    E(1408, 388, 244, 244, { stroke: CYAN, strokeW: 1, opacity: 0.26 }),
  ];
  const nodes = [[1530, 110], [1820, 400], [1530, 800], [1150, 470]];
  return {
    bg: { type: 'gradient', stops: [[0, '#04101F'], [0.55, '#082446'], [1, '#0B3E73']], angle: 35 },
    layers: [
      ...rings,
      ...nodes.flatMap(([x, y]) => [E(x - 6, y - 6, 12, 12, { fill: CYAN, opacity: 0.9 }), E(x - 17, y - 17, 34, 34, { stroke: CYAN, strokeW: 1, opacity: 0.3 })]),
      LN(1150, 470, 340, { color: CYAN, opacity: 0.28, h: 1 }),
      ...[0, 1, 2].map((i) => R(1352 - i * 26, 470 + i * 54, 300 + i * 26, 22, { radius: 8, fill: WHITE, opacity: 0.1 + i * 0.07, stroke: WHITE, strokeW: 1 })),
      // 层板标签原先压在层板下沿（y=540+i*54 正好落进下一块 22px 高的板里），
      // 现在一律左移、右对齐、贴住每块板的中线，并用一小段引线接上——三层才读得出"叠"。
      ...[0, 1, 2].flatMap((i) => [
        T(1334 - i * 26, 470 + i * 54 + 15, ['APPLICATION', 'PLATFORM', 'INFRA'][i], { size: 10, family: 'mono', fill: CYAN, tracking: 2.2, opacity: 0.7, anchor: 'end' }),
        LN(1342 - i * 26, 470 + i * 54 + 11, 10, { color: CYAN, opacity: 0.5, h: 1 }),
      ]),
      ...kicker(M, 280, 'DIGITAL BASE · 数字底座'),
      T(M, 388, t.title, { size: 78, weight: 700, lh: 1.22 }),
      T(M, 504, t.subtitle, { size: 25, fill: SUB }),
      LN(M, 570, 120, { color: TECH, h: 3 }),
      T(M, 628, t.lead, { size: 17, fill: WHITE, opacity: 0.78, lh: 1.65, w: 760 }),
      ...t.metrics.flatMap((m, i) => [T(M + i * 290, 812, m.value, { size: 32, family: 'mono', fill: TECH, weight: 600 }), T(M + i * 290, 846, m.label, { size: 12, fill: SUB })]),
      T(M, 966, t.presenter + '   ·   ' + t.date, { size: 13, fill: '#7FA6C9' }),
      pageNo(1, 4),
    ],
  };
}
function dSection(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, '#051426'], [1, '#0A2E58']], angle: 90 },
    layers: [
      E(1220, 180, 640, 640, { stroke: TECH, strokeW: 1.2, opacity: 0.18 }),
      E(1296, 256, 488, 488, { stroke: CYAN, strokeW: 1, opacity: 0.12, dash: '6 10' }),
      ...kicker(M, 190, 'CONTENTS / 目录'),
      T(M, 282, t.sectionTitle, { size: 58, weight: 700 }),
      T(M, 326, t.sectionSub, { size: 19, fill: SUB }),
      LN(M, 370, W - M * 2, { color: WHITE, opacity: 0.12, h: 1 }),
      ...t.items.flatMap((it, i) => {
        const y = 432 + i * 128;
        return [
          ...badge(c.icon(t.itemIcons[i]), M, y - 38, 60, TECH),
          T(M + 96, y, String(i + 1).padStart(2, '0'), { size: 14, family: 'mono', fill: TECH }),
          T(M + 146, y, it, { size: 27 }),
          T(M + 146, y + 31, t.itemNotes[i], { size: 14.5, fill: SUB }),
          LN(M + 96, y + 56, W - M * 2 - 96, { color: WHITE, opacity: 0.1, h: 1 }),
        ];
      }),
      pageNo(2, 4),
    ],
  };
}
function dContent(c) {
  const t = c.copy;
  const bars = t.bars;
  const max = Math.max(...bars);
  const base = 800;
  const step = (W - M * 2 - 120) / bars.length;
  return {
    bg: { type: 'gradient', stops: [[0, '#051426'], [1, '#0B3A6B']], angle: 20 },
    layers: [
      T(M, 132, t.contentTitle, { size: 48, weight: 700 }),
      T(M, 176, t.contentLead, { size: 17, fill: SUB }),
      ...t.contentMetrics.flatMap((m, i) => [
        T(M + i * 320, 268, m.value, { size: 42, family: 'mono', fill: TECH, weight: 600 }),
        T(M + i * 320, 304, m.label, { size: 12.5, fill: SUB }),
      ]),
      LN(M, 356, W - M * 2, { color: WHITE, opacity: 0.14, h: 1 }),
      ...[0.25, 0.5, 0.75, 1].map((g) => LN(M + 60, base - (base - 400) * g, W - M * 2 - 60, { color: WHITE, opacity: g === 1 ? 0.3 : 0.06, h: g === 1 ? 1.5 : 1 })),
      ...bars.flatMap((v, i) => {
        const hgt = (v / max) * (base - 420);
        const x = M + 60 + i * step;
        return [
          R(x, base - hgt, step * 0.5, hgt, { grad: { angle: 90, stops: [[0, TECH, 0.95], [1, '#0B5FA8', 0.6]] }, radius: 3 }),
          T(x + step * 0.25, base - hgt - 16, String(v), { size: 13, family: 'mono', fill: CYAN, anchor: 'middle' }),
          T(x + step * 0.25, base + 26, 'Q' + (i + 1), { size: 12, family: 'mono', fill: SUB, anchor: 'middle', opacity: 0.7 }),
        ];
      }),
      R(M, 878, W - M * 2, 74, { radius: 10, fill: WHITE, opacity: 0.06, stroke: WHITE, strokeW: 1 }),
      R(M, 878, 6, 74, { fill: TECH }),
      T(M + 28, 924, t.conclusion, { size: 16, fill: WHITE, opacity: 0.88, w: 1500 }),
      pageNo(3, 4),
    ],
  };
}
function dClosing(c) {
  const t = c.copy;
  return {
    bg: { type: 'gradient', stops: [[0, '#04101F'], [1, '#0B3E73']], angle: 30 },
    layers: [
      E(-180, 540, 520, 520, { stroke: TECH, strokeW: 1.2, opacity: 0.18 }),
      E(W - 440, -140, 580, 580, { stroke: CYAN, strokeW: 1, opacity: 0.16, dash: '8 12' }),
      T(M, 420, '谢谢聆听', { size: 86, weight: 700 }),
      T(M, 490, t.closingSub, { size: 23, fill: SUB }),
      LN(M, 542, 96, { color: TECH, h: 3 }),
      ...['network', 'database', 'shield-check'].map((n, i) => badge(c.icon(n), M + i * 94, 624, 66, i === 1 ? CYAN : TECH)),
      T(M, 748, t.presenter + '   ·   ' + t.date, { size: 14, fill: '#7FA6C9' }),
      pageNo(4, 4),
    ],
  };
}
/* ---------- 四套定义 ---------- */
export const POLICE5_SETS = [
  {
    id: 'A', name: '纯色蒙版 · 指挥中枢', mask: 'solid', tone: '最稳，适合领导汇报',
    pages: { cover: aCover, section: aSection, content: aContent, closing: aClosing },
    copy: {
      subtitle: '从"人找数据"到"数据找人"',
      metrics: [{ value: '1.24 亿', label: '日均数据汇聚' }, { value: '86%', label: '结构化覆盖率' }, { value: '≤3s', label: '以图搜图响应' }],
      presenter: '汇报人：科信处 · 智慧警务专班', date: '2026.11',
      sectionTitle: '本册讲四件事', sectionSub: '从"看得见"到"算得准"',
      items: ['感知层', '数据层', '算法层', '应用层'],
      itemNotes: ['视频、卡口、物联，先把城市接进一张网', '一次采集、一数一源，别让每个系统各存一份', '把模型做成服务，业务才敢直接用', '每一层都要能被上一层调用，否则就是孤岛'],
      contentTitle: '四层能力，一套底座', contentLead: '横向是能力层，纵向是约束：任何一层缺了，上面那层都跑不起来。',
      modules: [
        { icon: 'camera', title: '感知接入', note: '视频、卡口、物联设备统一接入，先把"看得见"做扎实。' },
        { icon: 'database', title: '数据治理', note: '一次采集、一数一源，标准先定，共享才有意义。' },
        { icon: 'cpu', title: '算法服务', note: '模型即服务，业务侧按需调用，不用自己训模型。' },
        { icon: 'device-desktop-analytics', title: '实战应用', note: '所有能力最终要落到一个民警能用的界面上。' },
      ],
      footline: 'LAYER 01–04 · 感知 / 数据 / 算法 / 应用',
      conclusion: '结论：能力层要能被上一层直接调用——凡是需要"再导一次数据"的，都还不算底座。',
      closingSub: '一屏观全警，一网调全域',
    },
  },
  {
    id: 'B', name: '渐变蒙版 · 一张网', mask: 'gradient', tone: '有纵深，适合方案评审',
    pages: { cover: bCover, section: bSection, content: bContent, closing: bClosing },
    copy: {
      title: '一张网，看清一座城',
      subtitle: '视频、卡口、物联，同一张底图',
      lead: '不是三套系统，是同一套感知能力的三张面孔：专网负责"看得清"，卡口负责"认得准"，解析负责"串得起"。',
      metrics: [{ value: '4.2 万', label: '在网视频点位' }, { value: '92%', label: '结构化覆盖率' }, { value: '24h', label: '线索闭环时长' }],
      presenter: '汇报人：视频专网 · 感知组', date: '2026.11',
      sectionTitle: '四步看清一座城', sectionSub: '从"看得见"到"追得到"',
      items: ['视频专网', '卡口感知', '图像解析', '线索串并'],
      itemNotes: ['专网独立承载，不与办公网争带宽', '卡口只做一件事：把过车变成结构化数据', '解析把画面变成可检索的字段', '串并让零散线索连成一条轨迹'],
      contentTitle: '解析链路的三段', contentLead: '采集只是开始，能不能变成可检索的字段，决定了后面所有事。',
      modules: [
        { icon: 'video', title: '接入', note: '国标/私有协议统一适配，先解决"接得进来"。', tag: 'STEP 01 · INGEST' },
        { icon: 'cpu', title: '解析', note: '车辆、人脸、行为，按需开启，别全量硬算。', tag: 'STEP 02 · INFER' },
        { icon: 'network', title: '串并', note: '时间、空间、身份三条线交叉，线索才立得住。', tag: 'STEP 03 · CORRELATE' },
      ],
      footline: 'PIPELINE · 接入 → 解析 → 串并',
      closingSub: '把每一条街巷接进同一张网',
    },
  },
  {
    id: 'C', name: 'GIF 动效 + 图片 · 在线警务', mask: 'motion', tone: '最活，适合展厅/发布',
    pages: { cover: cCoverG, section: cSectionG, content: cContentG, closing: cClosingG },
    copy: {
      title: '在线警务，一屏协同',
      subtitle: '指令直达最小作战单元',
      lead: '每一次查询、每一次比对、每一次派单，都该在几秒内回到民警手上。',
      metrics: [{ value: '3.6 万', label: '日活终端' }, { value: '12s', label: '平均查询响应' }, { value: '94%', label: '任务闭环率' }],
      presenter: '汇报人：科信处 · 应用组', date: '2026.11',
      sectionTitle: '在线警务四件事', sectionSub: '把系统做成工具',
      items: ['移动警务', '一网通办', '智能预警', '协同处置'],
      itemIcons: ['device-desktop-analytics', 'sitemap', 'alert-triangle', 'users-group'],
      itemNotes: ['执法记录、查询、审批装进一个终端', '群众端只填一次，后台自己流转', '预警要比人先到，而不是事后统计', '跨警种协同靠任务单，不靠打电话'],
      contentTitle: '一条指令的全程在线', contentLead: '从发起到闭环，每一步都留痕、都可回看。',
      modules: [
        { icon: 'device-desktop-analytics', title: '发起', note: '警情、任务、协查，统一入口，不再多头填报。', note2: '填一次，后面所有环节都从这张单子长出来。' },
        { icon: 'users-group', title: '协同', note: '任务单自动找对人，跨警种也不用打电话。', note2: '谁在处置、到哪一步，同屏可见。' },
        { icon: 'shield-check', title: '闭环', note: '处置结果回流，形成下一次研判的依据。', note2: '每一条闭环，都是下一轮模型的样本。' },
      ],
      cardTags: ['INITIATE / 01', 'COORDINATE / 02', 'CLOSE / 03'],
      closingSub: '数据多跑路，民警少跑腿',
    },
  },
  {
    id: 'D', name: '纯渐变色 · 数字底座', mask: 'pure', tone: '最克制，适合技术架构汇报',
    pages: { cover: dCover, section: dSection, content: dContent, closing: dClosing },
    copy: {
      title: '数字底座，先行一步',
      subtitle: '先谋全局，再动一砖一瓦',
      lead: '不放一张照片，也能撑住"底座感"：靠的是光的层次、线框的秩序和一组真实的数据。',
      metrics: [{ value: '5 层', label: '架构分层' }, { value: '68%', label: '算力利用率' }, { value: '15 分钟', label: '容灾切换目标' }],
      presenter: '汇报人：技术架构组 · 数据中台', date: '2026.11',
      sectionTitle: '底座的四层', sectionSub: '看不见的地方最花钱',
      items: ['基础设施层', '数据中台层', '算法服务层', '实战应用层'],
      itemIcons: ['server-2', 'database', 'cpu', 'device-desktop-analytics'],
      itemNotes: ['机房、网络、算力，先摆正', '一次采集、一数一源', '模型即服务，按需调用', '所有能力最终落到界面'],
      contentTitle: '算力水位与治理进度', contentLead: '数据是实的，图才立得住：柱高由数值反算，不做示意。',
      contentMetrics: [{ value: '68%', label: '算力利用率' }, { value: '92%', label: '数据完整率' }, { value: '2 处', label: '核心机房' }],
      bars: [42, 55, 48, 61, 58, 72, 68],
      conclusion: '结论：算力池化之后，新增应用的平均上线周期从 6 周降到 11 天。',
      closingSub: '把每一层都做实，上面才敢长东西',
    },
  },
];

/** 生成某一套某一页（ctx 提供已预加载的图片/图标/GIF） */
export function composePolice5({ setId, archetype, ctx }) {
  const set = POLICE5_SETS.find((s) => s.id === setId);
  if (!set) throw new Error('unknown set ' + setId);
  const fn = set.pages[archetype];
  if (!fn) throw new Error('unknown archetype ' + archetype);
  return fn({ img: ctx.img, icon: ctx.icon, gif: ctx.gif, copy: set.copy });
}
