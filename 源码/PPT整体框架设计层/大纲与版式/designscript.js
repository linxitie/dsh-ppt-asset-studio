/**
 * lib/designscript.js — 单页设计脚本（PageScript）
 *
 * 这是"素材池"和"渲染器"之间缺失的那一层。
 * 没有它：大纲只写文字，渲染器只能凭默认值猜版式，素材池取到的图没人决定放哪、多大、压几层蒙版。
 * 有了它：一页 PPT 变成一份可校验的 JSON —— 用什么版式、每个元素在哪、什么字号、配哪个动效、放哪张图。
 *
 * 三条硬纪律：
 * 1. 坐标一律 1920×1080、8px 基线、左右边距 M=120，禁止"大概居中"；
 * 2. 任何字号/对比度/边距都要过 validatePageScript，不合格就报错码，不静默放过；
 * 3. 选不到素材时宁可返回空位并记 issue，也不拿不相干的图填空。
 */

import { PALETTES, FONT_STACKS, CHART_TEMPLATES, MOTION_PRESETS, TRANSITIONS, IMAGE_SLOTS, paletteById } from '../../审美层/风格与卡片/catalogs.js';

export const W = 1920;
export const H = 1080;
export const M = 120;
export const BASELINE = 8;
const GUTTER = 24;
const COLS = 12;
const COLW = (W - M * 2 - GUTTER * (COLS - 1)) / COLS; // 118

const snap = (v) => Math.round(v / BASELINE) * BASELINE;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const chars = (s) => [...String(s || '')].length;
/** 估算文本宽度：中文按 1em、拉丁按 0.55em，宁可估宽一点，避免实际渲染溢出。 */
const textW = (s, size) => {
  let w = 0;
  for (const ch of String(s || '')) w += /[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.55;
  return w * size;
};
const estLines = (s, size, boxW) => Math.max(1, Math.ceil(textW(s, size) / Math.max(1, boxW)));
/** 单行文本框的最小高度：字号 × 1.45，再对齐 8px。写死高度是"文字压出框"的常见来源。 */
const lh = (size, lines = 1) => snap(size * 1.45 * lines);

/** 逐字贪心折行：中英混排时按实际宽度累加，比"按字数除"准。 */
export function wrapText(text, size, boxW) {
  const out = [];
  let line = '';
  let w = 0;
  for (const ch of String(text || '')) {
    const cw = /[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(ch) ? size : size * 0.55;
    if (w + cw > boxW && line) {
      out.push(line);
      line = ch;
      w = cw;
    } else {
      line += ch;
      w += cw;
    }
  }
  if (line) out.push(line);
  return out;
}

/**
 * 把文字压进框：超行就截断并打 truncated 标记。
 * 为什么不让它溢出：溢出的字在放映时会被相邻元素盖住，比缺字更难发现。
 */
function fitEl(e) {
  if (!e.text || !e.size || !e.w || !e.h) return e;
  // 单行放不下就先缩字号（框是版式定的，字是可变的那一头）
  const maxSize = Math.floor((e.h + 6) / 1.4);
  if (e.size > maxSize) {
    e.originalSize = e.size;
    e.size = Math.max(12, maxSize);
    e.resized = true;
  }
  const lines = wrapText(e.text, e.size, e.w);
  const maxLines = Math.max(1, Math.floor((e.h + 6) / (e.size * 1.4 * (e.lineH || 1))));
  if (lines.length <= maxLines) return e;
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1];
  kept[maxLines - 1] = last.slice(0, Math.max(1, last.length - 1)) + '…';
  e.text = kept.join('\n');
  e.truncated = true;
  e.originalChars = [...String(lines.join(''))].length;
  return e;
}

/**
 * 页型表：allowed 是这一页允许的版式，只有明确列出的才能选。
 * 不做"任意页型套任意版式"，那是几何堆积的来源。
 */
export const PAGE_TYPES = {
  cover: { allowed: ['cover-hero-left', 'cover-band', 'cover-center'], required: ['title'], budget: 7 },
  toc: { allowed: ['toc-list'], required: ['title', 'bullets'], budget: 14 },
  section: { allowed: ['section-plate'], required: ['title'], budget: 8 },
  content: { allowed: ['content-2col', 'content-4col'], required: ['title', 'bullets'], budget: 16 },
  compare: { allowed: ['compare-split'], required: ['title'], budget: 12 },
  data: { allowed: ['data-bars', 'data-kpi'], required: ['title'], budget: 18 },
  timeline: { allowed: ['timeline-4'], required: ['title', 'bullets'], budget: 12 },
  process: { allowed: ['process-3'], required: ['title', 'bullets'], budget: 12 },
  quote: { allowed: ['quote-center'], required: ['quote'], budget: 5 },
  table: { allowed: ['matrix-2x2'], required: ['title'], budget: 12 },
  closing: { allowed: ['closing-center'], required: [], budget: 5 },
};

/* ------------------------------------------------------------------ 版式 */

/**
 * 每个 builder 只做一件事：把 page 内容摆进 1920×1080。
 * 返回 elements；role 决定后续动效与校验策略。
 */
const LAYOUTS = {
  'cover-hero-left': (c) => {
    const { p, tk, hasImage } = c;
    const imgW = hasImage ? 880 : 0;
    const textW = hasImage ? W - M - imgW - 96 : 1080;
    const els = [];
    if (hasImage) els.push({ role: 'image', slot: 'cover-hero', x: W - imgW - M + 60, y: 0, w: imgW + M - 60, h: H, fit: 'cover', bleed: true });
    els.push({ role: 'kicker', x: M, y: 286, w: 520, h: 28, text: p.kicker || 'TOP-LEVEL DESIGN', size: 15, family: 'mono', tracking: 4, fill: tk.roles.sub });
    els.push({ role: 'title', x: M, y: 352, w: textW, h: 200, text: p.title, size: 92, family: 'title', weight: 700, fill: tk.roles.ink, maxLines: 2 });
    if (p.lead) els.push({ role: 'lead', x: M, y: 574, w: textW - 80, h: 40, text: p.lead, size: 30, family: 'body', fill: tk.roles.sub });
    els.push({ role: 'rule', x: M, y: 646, w: 96, h: 4, fill: tk.roles.acc });
    if (p.meta) els.push({ role: 'meta', x: M, y: 946, w: textW - 120, h: 24, text: p.meta, size: 16, family: 'mono', fill: tk.roles.sub });
    return els;
  },
  'cover-band': (c) => {
    const { p, tk, hasImage } = c;
    const els = [];
    if (hasImage) els.push({ role: 'image', slot: 'band-strip', x: 0, y: H * 0.5, w: W, h: H * 0.5, fit: 'cover', bleed: true });
    els.push({ role: 'kicker', x: M, y: H * 0.16, w: 520, h: 26, text: p.kicker || 'TOP-LEVEL DESIGN', size: 14, family: 'mono', tracking: 4, fill: tk.roles.sub });
    els.push({ role: 'title', x: M, y: H * 0.16 + 54, w: 1200, h: 180, text: p.title, size: 96, family: 'title', weight: 700, fill: tk.roles.ink, maxLines: 1 });
    if (p.lead) els.push({ role: 'lead', x: M, y: H * 0.16 + 250, w: 1000, h: 36, text: p.lead, size: 28, family: 'body', fill: tk.roles.sub });
    els.push({ role: 'caption', x: M, y: H * 0.5 - 46, w: 620, h: 22, text: p.caption || 'PLATE 01', size: 13, family: 'mono', fill: tk.roles.sub });
    return els;
  },
  'cover-center': (c) => {
    const { p, tk } = c;
    const els = [
      { role: 'kicker', x: W / 2 - 120, y: 330, w: 240, h: 24, text: p.kicker || 'SECURITY POSTURE', size: 14, family: 'mono', tracking: 5, fill: tk.roles.sub, anchor: 'middle' },
      { role: 'title', x: M, y: 388, w: W - M * 2, h: 170, text: p.title, size: 96, family: 'title', weight: 700, fill: tk.roles.ink, anchor: 'middle', maxLines: 1 },
      { role: 'rule', x: W / 2 - 48, y: 592, w: 96, h: 4, fill: tk.roles.acc },
    ];
    if (p.lead) els.push({ role: 'lead', x: M, y: 640, w: W - M * 2, h: 36, text: p.lead, size: 28, family: 'body', fill: tk.roles.sub, anchor: 'middle' });
    return els;
  },
  'toc-list': (c) => {
    const { p, tk } = c;
    const items = (p.bullets || []).slice(0, 5);
    const top = 366;
    const rowH = 148;
    const els = [
      { role: 'kicker', x: M, y: 214, w: 400, h: 26, text: 'CONTENTS / 目录', size: 14, family: 'mono', tracking: 4, fill: tk.roles.acc },
      { role: 'title', x: M, y: 246, w: 1000, h: 80, text: p.title || '本册讲几件事', size: 56, family: 'title', weight: 700, fill: tk.roles.ink },
    ];
    items.forEach((b, i) => {
      const y = top + i * rowH;
      els.push({ role: 'num', x: M, y: y + 6, w: 80, h: 40, text: String(i + 1).padStart(2, '0'), size: 40, family: 'num', fill: tk.roles.acc });
      els.push({ role: 'itemTitle', x: M + 104, y, w: 760, h: 44, text: b, size: 32, family: 'title', weight: 600, fill: tk.roles.ink });
      if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'itemNote', x: M + 106, y: y + 48, w: 900, h: 26, text: p.bulletNotes[i], size: 18, family: 'body', fill: tk.roles.sub });
      els.push({ role: 'rule', x: M, y: y + rowH - 20, w: W - M * 2, h: 1, fill: tk.roles.line });
    });
    return els;
  },
  'section-plate': (c) => {
    const { p, tk, no } = c;
    const PW = 760;
    const PX = W - M - PW;
    const PY = 168;
    const PH = 744;
    const els = [
      { role: 'decor', x: PX, y: PY, w: PW, h: PH, fill: tk.roles.surface, stroke: tk.roles.line, radius: 8 },
      { role: 'bigNo', x: PX + PW - 250, y: PY + 40, w: 220, h: 160, text: String(no).padStart(2, '0'), size: 132, family: 'num', fill: tk.roles.acc, opacity: 0.22 },
      { role: 'kicker', x: M, y: 300, w: 420, h: 26, text: 'SECTION ' + String(no).padStart(2, '0'), size: 14, family: 'mono', tracking: 4, fill: tk.roles.acc },
      { role: 'title', x: M, y: 344, w: PX - M - 80, h: 100, text: p.title, size: 64, family: 'title', weight: 700, fill: tk.roles.ink, maxLines: 2 },
      { role: 'rule', x: M, y: 486, w: 96, h: 4, fill: tk.roles.acc },
    ];
    if (p.lead) els.push({ role: 'lead', x: M, y: 526, w: PX - M - 100, h: 34, text: p.lead, size: 24, family: 'body', fill: tk.roles.sub });
    (p.bullets || []).slice(0, 4).forEach((b, i) => {
      const y = 620 + i * 62;
      els.push({ role: 'bulletNo', x: M, y, w: 44, h: 24, text: String(i + 1).padStart(2, '0'), size: 15, family: 'mono', fill: tk.roles.acc });
      els.push({ role: 'bulletText', x: M + 56, y, w: PX - M - 140, h: 26, text: b, size: 19, family: 'body', fill: tk.roles.sub });
    });
    return els;
  },
  'content-4col': (c) => {
    const { p, tk } = c;
    const items = (p.bullets || []).slice(0, 4);
    const cw = (W - M * 2 - GUTTER * 3) / 4;
    const top = 320;
    const ch = 520;
    const els = [
      { role: 'kicker', x: M, y: 190, w: 420, h: 26, text: p.kicker || 'CONTENT / 内容', size: 14, family: 'mono', tracking: 4, fill: tk.roles.acc },
      { role: 'title', x: M, y: 226, w: 1200, h: 76, text: p.title, size: 52, family: 'title', weight: 700, fill: tk.roles.ink, maxLines: 1 },
    ];
    items.forEach((b, i) => {
      const x = M + i * (cw + GUTTER);
      els.push({ role: 'card', x, y: top, w: cw, h: ch, fill: tk.roles.surface, stroke: tk.roles.line, radius: 6 });
      els.push({ role: 'cardRule', x, y: top, w: cw, h: 4, fill: i % 2 ? tk.roles.acc2 : tk.roles.acc });
      els.push({ role: 'cardNo', x: x + 28, y: top + 34, w: 80, h: 30, text: String(i + 1).padStart(2, '0'), size: 26, family: 'num', fill: tk.roles.acc });
      els.push({ role: 'cardTitle', x: x + 28, y: top + 88, w: cw - 56, h: 40, text: b, size: 26, family: 'title', weight: 600, fill: tk.roles.ink });
      if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'cardBody', x: x + 28, y: top + 144, w: cw - 56, h: 300, text: p.bulletNotes[i], size: 18, family: 'body', fill: tk.roles.sub, lineH: 1.6 });
      els.push({ role: 'cardFoot', x: x + 28, y: top + ch - 44, w: cw - 56, h: 20, text: (i + 1) + ' / ' + items.length, size: 13, family: 'mono', fill: tk.roles.sub });
    });
    if (p.verdict) els.push({ role: 'verdict', x: M, y: 900, w: W - M * 2, h: 40, text: '结论：' + p.verdict, size: 20, family: 'body', fill: tk.roles.ink });
    return els;
  },
  'content-2col': (c) => {
    const { p, tk } = c;
    const items = (p.bullets || []).slice(0, 4);
    const cw = (W - M * 2 - GUTTER) / 2;
    const els = [
      { role: 'kicker', x: M, y: 190, w: 420, h: 26, text: p.kicker || 'CONTENT / 内容', size: 14, family: 'mono', tracking: 4, fill: tk.roles.acc },
      { role: 'title', x: M, y: 226, w: 1300, h: 76, text: p.title, size: 52, family: 'title', weight: 700, fill: tk.roles.ink, maxLines: 1 },
    ];
    // 三件事不要硬塞两列（右下会空一块），改成三等分：每列一卡、一行读完
    if (items.length === 3) {
      const cw3 = (W - M * 2 - GUTTER * 2) / 3;
      items.forEach((b, i) => {
        const x = M + i * (cw3 + GUTTER);
        els.push({ role: 'card', x, y: 348, w: cw3, h: 360, fill: tk.roles.surface, stroke: tk.roles.line, radius: 6 });
        els.push({ role: 'cardRule', x, y: 348, w: cw3, h: 4, fill: i % 2 ? tk.roles.acc2 : tk.roles.acc });
        els.push({ role: 'cardNo', x: x + 28, y: 380, w: 70, h: 26, text: String(i + 1).padStart(2, '0'), size: 22, family: 'num', fill: tk.roles.acc });
        els.push({ role: 'cardTitle', x: x + 28, y: 424, w: cw3 - 56, h: 76, text: b, size: 24, family: 'title', weight: 600, fill: tk.roles.ink, lineH: 1.4 });
        if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'cardBody', x: x + 28, y: 516, w: cw3 - 56, h: 110, text: p.bulletNotes[i], size: 18, family: 'body', fill: tk.roles.sub, lineH: 1.7 });
        els.push({ role: 'cardFoot', x: x + 28, y: 666, w: cw3 - 56, h: 20, text: (i + 1) + ' / 3', size: 13, family: 'mono', fill: tk.roles.sub });
      });
      if (p.verdict) els.push({ role: 'verdict', x: M, y: 780, w: W - M * 2, h: 40, text: '结论：' + p.verdict, size: 21, family: 'body', fill: tk.roles.ink });
      return els;
    }
    items.forEach((b, i) => {
      const x = M + (i % 2) * (cw + GUTTER);
      const y = 348 + Math.floor(i / 2) * 250;
      els.push({ role: 'card', x, y, w: cw, h: 220, fill: tk.roles.surface, stroke: tk.roles.line, radius: 6 });
      els.push({ role: 'cardNo', x: x + 28, y: y + 26, w: 70, h: 26, text: String(i + 1).padStart(2, '0'), size: 22, family: 'num', fill: tk.roles.acc });
      els.push({ role: 'cardTitle', x: x + 28, y: y + 64, w: cw - 56, h: 36, text: b, size: 26, family: 'title', weight: 600, fill: tk.roles.ink });
      if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'cardBody', x: x + 28, y: y + 112, w: cw - 56, h: 80, text: p.bulletNotes[i], size: 18, family: 'body', fill: tk.roles.sub, lineH: 1.55 });
    });
    if (p.verdict) els.push({ role: 'verdict', x: M, y: 900, w: W - M * 2, h: 40, text: '结论：' + p.verdict, size: 20, family: 'body', fill: tk.roles.ink });
    return els;
  },
  'compare-split': (c) => {
    const { p, tk } = c;
    const cw = (W - M * 2 - GUTTER) / 2;
    const els = [
      { role: 'title', x: M, y: 200, w: 1400, h: 76, text: p.title, size: 52, family: 'title', weight: 700, fill: tk.roles.ink },
    ];
    (p.bullets || []).slice(0, 2).forEach((b, i) => {
      const x = M + i * (cw + GUTTER);
      els.push({ role: 'card', x, y: 324, w: cw, h: 300, fill: tk.roles.surface, stroke: tk.roles.line, radius: 6 });
      els.push({ role: 'cardTitle', x: x + 32, y: 360, w: cw - 64, h: 40, text: b, size: 28, family: 'title', weight: 600, fill: i ? tk.roles.acc2 : tk.roles.acc });
      if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'cardBody', x: x + 32, y: 424, w: cw - 64, h: 150, text: p.bulletNotes[i], size: 20, family: 'body', fill: tk.roles.sub, lineH: 1.75 });
      els.push({ role: 'cardFoot', x: x + 32, y: 580, w: cw - 64, h: 20, text: 'SIDE ' + String(i + 1).padStart(2, '0'), size: 12, family: 'mono', fill: tk.roles.sub });
    });
    if (p.verdict) els.push({ role: 'verdict', x: M, y: 720, w: W - M * 2, h: 40, text: '结论：' + p.verdict, size: 21, family: 'body', fill: tk.roles.ink });
    return els;
  },
  'data-bars': (c) => {
    const { p, tk } = c;
    const mets = (p.metrics || []).slice(0, 3);
    const els = [
      { role: 'kicker', x: M, y: 176, w: 420, h: 26, text: p.kicker || 'DATA / 证据', size: 14, family: 'mono', tracking: 4, fill: tk.roles.acc },
      { role: 'title', x: M, y: 212, w: 1400, h: 72, text: p.title, size: 48, family: 'title', weight: 700, fill: tk.roles.ink, maxLines: 1 },
    ];
    mets.forEach((m, i) => {
      const x = M + i * 420;
      els.push({ role: 'metric', x, y: 326, w: 380, h: 120, text: String(m.value || ''), size: 84, family: 'num', weight: 700, fill: i === 0 ? tk.roles.acc : tk.roles.ink });
      els.push({ role: 'metricLabel', x, y: 462, w: 380, h: 26, text: String(m.label || ''), size: 17, family: 'body', fill: tk.roles.sub });
    });
    els.push({ role: 'chart', chart: p.chart || 'bar-column', data: p.chartData || null, x: M, y: 520, w: W - M * 2 - 380, h: 330 });
    if (p.verdict) els.push({ role: 'verdict', x: M, y: 900, w: W - M * 2, h: 40, text: '结论：' + p.verdict, size: 20, family: 'body', fill: tk.roles.ink });
    return els;
  },
  'data-kpi': (c) => {
    const { p, tk } = c;
    const mets = (p.metrics || []).slice(0, 3);
    const els = [{ role: 'title', x: M, y: 220, w: 1400, h: 80, text: p.title, size: 52, family: 'title', weight: 700, fill: tk.roles.ink }];
    mets.forEach((m, i) => {
      const x = M + i * 540;
      els.push({ role: 'metric', x, y: 392, w: 480, h: 176, text: String(m.value || ''), size: 118, family: 'num', weight: 700, fill: i === 0 ? tk.roles.acc : tk.roles.ink });
      els.push({ role: 'metricLabel', x, y: 580, w: 480, h: 28, text: String(m.label || ''), size: 18, family: 'body', fill: tk.roles.sub });
    });
    if (p.verdict) els.push({ role: 'verdict', x: M, y: 900, w: W - M * 2, h: 40, text: '结论：' + p.verdict, size: 20, family: 'body', fill: tk.roles.ink });
    return els;
  },
  'timeline-4': (c) => {
    const { p, tk } = c;
    const items = (p.bullets || []).slice(0, 5);
    const cw = (W - M * 2) / Math.max(items.length, 2);
    const els = [
      { role: 'title', x: M, y: 200, w: 1400, h: 76, text: p.title, size: 52, family: 'title', weight: 700, fill: tk.roles.ink },
      { role: 'rule', x: M + 40, y: 462, w: W - M * 2 - 80, h: 2, fill: tk.roles.line },
    ];
    items.forEach((b, i) => {
      const x = M + i * cw;
      els.push({ role: 'dot', x: x + 34, y: 454, w: 16, h: 16, fill: tk.roles.acc, radius: 8 });
      els.push({ role: 'itemTitle', x, y: 508, w: cw - 40, h: 40, text: b, size: 30, family: 'num', weight: 600, fill: tk.roles.acc });
      if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'itemNote', x, y: 556, w: cw - 50, h: 120, text: p.bulletNotes[i], size: 18, family: 'body', fill: tk.roles.sub, lineH: 1.65 });
      els.push({ role: 'rule', x, y: 700, w: cw - 60, h: 1, fill: tk.roles.line });
    });
    if (p.verdict) els.push({ role: 'verdict', x: M, y: 820, w: W - M * 2, h: 40, text: '结论：' + p.verdict, size: 21, family: 'body', fill: tk.roles.ink });
    return els;
  },
  'process-3': (c) => {
    const { p, tk } = c;
    const items = (p.bullets || []).slice(0, 3);
    const cw = (W - M * 2 - GUTTER * 2) / 3;
    const els = [{ role: 'title', x: M, y: 200, w: 1400, h: 76, text: p.title, size: 52, family: 'title', weight: 700, fill: tk.roles.ink }];
    items.forEach((b, i) => {
      const x = M + i * (cw + GUTTER);
      els.push({ role: 'card', x, y: 340, w: cw, h: 420, fill: tk.roles.surface, stroke: tk.roles.line, radius: 6 });
      els.push({ role: 'cardNo', x: x + 30, y: 374, w: 70, h: 30, text: '0' + (i + 1), size: 26, family: 'num', fill: tk.roles.acc });
      els.push({ role: 'cardTitle', x: x + 30, y: 420, w: cw - 60, h: 40, text: b, size: 28, family: 'title', weight: 600, fill: tk.roles.ink });
      if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'cardBody', x: x + 30, y: 480, w: cw - 60, h: 240, text: p.bulletNotes[i], size: 18, family: 'body', fill: tk.roles.sub, lineH: 1.65 });
    });
    return els;
  },
  'quote-center': (c) => {
    const { p, tk } = c;
    return [
      { role: 'quote', x: M + 160, y: 300, w: W - M * 2 - 320, h: 300, text: p.quote, size: 56, family: 'title', weight: 600, fill: tk.roles.ink, lineH: 1.5 },
      { role: 'author', x: M + 160, y: 660, w: W - M * 2 - 320, h: 32, text: '— ' + (p.author || ''), size: 20, family: 'body', fill: tk.roles.sub },
    ];
  },
  'matrix-2x2': (c) => {
    const { p, tk } = c;
    const cw = (W - M * 2 - GUTTER) / 2;
    const els = [{ role: 'title', x: M, y: 190, w: 1400, h: 72, text: p.title, size: 48, family: 'title', weight: 700, fill: tk.roles.ink }];
    (p.bullets || []).slice(0, 4).forEach((b, i) => {
      const x = M + (i % 2) * (cw + GUTTER);
      const y = 300 + Math.floor(i / 2) * 300;
      els.push({ role: 'card', x, y, w: cw, h: 270, fill: tk.roles.surface, stroke: tk.roles.line, radius: 6 });
      els.push({ role: 'cardTitle', x: x + 28, y: y + 28, w: cw - 56, h: 36, text: b, size: 26, family: 'title', weight: 600, fill: tk.roles.ink });
      if (p.bulletNotes && p.bulletNotes[i]) els.push({ role: 'cardBody', x: x + 28, y: y + 78, w: cw - 56, h: 160, text: p.bulletNotes[i], size: 17, family: 'body', fill: tk.roles.sub, lineH: 1.6 });
    });
    return els;
  },
  'closing-center': (c) => {
    const { tk, p } = c;
    return [
      { role: 'title', x: M, y: 380, w: W - M * 2, h: 120, text: p.title || '谢谢聆听', size: 84, family: 'title', weight: 700, fill: tk.roles.ink, anchor: 'middle' },
      { role: 'lead', x: M, y: 520, w: W - M * 2, h: 34, text: p.lead || '', size: 24, family: 'body', fill: tk.roles.sub, anchor: 'middle' },
      { role: 'rule', x: W / 2 - 48, y: 590, w: 96, h: 4, fill: tk.roles.acc },
      { role: 'meta', x: M, y: 930, w: W - M * 2, h: 24, text: p.meta || '', size: 15, family: 'mono', fill: tk.roles.sub, anchor: 'middle' },
    ];
  },
};

/* ------------------------------------------------------------------ 令牌 */

export function tokensFor({ paletteId, fontId, style } = {}) {
  const pal = paletteById(paletteId) || PALETTES[0];
  const stack = FONT_STACKS.find((f) => f.id === fontId) || (style === 'ink' ? FONT_STACKS[2] : FONT_STACKS[1]);
  return {
    paletteId: pal.id,
    roles: pal.roles,
    checks: pal.checks,
    fonts: { title: stack.title, body: stack.body, num: stack.num, stackId: stack.id },
    space: { M, gutter: GUTTER, baseline: BASELINE, colW: Math.round(COLW) },
    scale: { title: 92, section: 64, page: 52, lead: 28, body: 20, small: 15, mono: 13 },
  };
}

/** 页序决定转场：封面 wipe（呼应光扫）、章节 push、数据 zoom、其余 fade。 */
export function transitionFor(page, index) {
  if (page.type === 'cover') return TRANSITIONS.find((t) => t.id === 'wipe');
  if (page.type === 'section') return TRANSITIONS.find((t) => t.id === 'push');
  if (page.type === 'data') return TRANSITIONS.find((t) => t.id === 'zoom');
  if (page.type === 'closing') return TRANSITIONS.find((t) => t.id === 'fade');
  return TRANSITIONS[index % 2 ? 'fade' : 'fade'] || TRANSITIONS[0];
}

/** 元素 → 动效：按 role 查预设，body 类元素逐行错峰。 */
export function motionFor(el, presetList = MOTION_PRESETS) {
  const map = {
    title: 'title-wipe', kicker: 'sub-rise', lead: 'sub-rise', meta: 'chip-pop',
    card: 'body-stagger', cardTitle: 'body-stagger', cardBody: 'body-stagger',
    image: 'media-zoom', chart: 'media-zoom', quote: 'title-wipe', verdict: 'sub-rise',
  };
  const id = map[el.role];
  if (!id) return null;
  const p = presetList.find((x) => x.id === id);
  return p ? { preset: p.id, ...p } : null;
}

/** 大纲里的字段名有 stats/bars、bullets 可能是字符串或 {t,note}，这里先归一，builder 只认一种形状。 */
export function normalizePage(page = {}) {
  const p = { ...page };
  if (!p.metrics && Array.isArray(page.stats)) p.metrics = page.stats.map((s) => ({ value: s.v, label: s.l }));
  if (!p.chartData && Array.isArray(page.bars)) p.chartData = page.bars.map((b) => b.v);
  // 时间轴用 steps[{t,d}]、对照页用 cols[{t,items}]，不映射就会变成只有标题的空页
  if (!Array.isArray(p.bullets) && Array.isArray(page.steps)) {
    p.bullets = page.steps.map((s) => s.t || s.title || '');
    p.bulletNotes = page.steps.map((s) => s.d || s.note || '');
  }
  if (!Array.isArray(p.bullets) && Array.isArray(page.items)) {
    p.bullets = page.items.map((it) => it.t || it.title || it.name || String(it));
    p.bulletNotes = page.items.map((it) => it.d || it.note || it.desc || '');
  }
  if (!Array.isArray(p.bullets) && Array.isArray(page.cols)) {
    p.bullets = page.cols.map((c) => c.t || c.title || '');
    p.bulletNotes = page.cols.map((c) => (Array.isArray(c.items) ? c.items.join('\n') : String(c.d || '')));
  }
  if (Array.isArray(page.bullets)) {
    p.bullets = page.bullets.map((b) => (typeof b === 'string' ? b : b.t || b.title || b.name || ''));
    if (!p.bulletNotes) p.bulletNotes = page.bullets.map((b) => (typeof b === 'string' ? '' : b.note || b.desc || b.d || ''));
  }
  if (p.verdict) p.verdict = String(p.verdict).replace(/^结论[:：]\s*/, '');
  return p;
}

/** 版式选择：内容形状优先于"有没有图"，避免数据页被套成纯数字页。 */
function preferredLayout(page, spec, hasImage) {
  if (page.layout && spec.allowed.includes(page.layout)) return page.layout;
  if (page.type === 'data') return page.chartData && page.chartData.length ? 'data-bars' : 'data-kpi';
  if (page.type === 'content') return (page.bullets || []).length >= 4 ? 'content-4col' : 'content-2col';
  if (page.type === 'cover') return hasImage ? 'cover-hero-left' : 'cover-band';
  return spec.allowed[0];
}

export function buildPageScript({ deck = {}, page = {}, index = 1, total = 1, assets = {}, constraints = {} } = {}) {
  const pageN = normalizePage(page);
  const tk = tokensFor({ paletteId: deck.paletteId, fontId: deck.fontId, style: deck.style });
  const spec = PAGE_TYPES[pageN.type] || PAGE_TYPES.content;
  const hasImage = !!assets.hero;
  const layout = preferredLayout(pageN, spec, hasImage);
  const build = LAYOUTS[layout];
  if (!build) throw new Error('unknown-layout:' + layout);

  let els = build({ p: pageN, tk, no: index, hasImage });
  // 统一挂 tokens：字号、字色、字体族（builder 只关心位置）
  els = els.map((el) => {
    const out = fitEl({ ...el, motionRef: motionFor(el) ? motionFor(el).preset : null });
    // 字号不进 8px 栅格（栅格管位置，不管字），只取整，避免 30→32 把单行框撑爆
    if (out.size) out.size = clamp(Math.round(out.size), 12, 160);
    if (out.role === 'lead' || out.role === 'bigNo') out.h = Math.max(out.h, lh(out.size || 20));
    if (out.radius) out.radius = out.radius;
    return out;
  });
  if (assets.hero) {
    const img = els.find((e) => e.role === 'image');
    if (img) {
      img.assetId = assets.hero.id;
      img.assetPath = assets.hero.path;
      img.credit = assets.hero.credit || '';
      img.license = assets.hero.license || '';
    }
  }

  const script = {
    schema: 'page-script/1',
    deck: { title: deck.title || '', style: deck.style || '', total },
    page: { no: index, type: pageN.type || 'content', title: pageN.title || '', verdict: pageN.verdict || '' },
    tokens: tk,
    layout,
    elements: els,
    transition: transitionFor(page, index),
    checks: {},
    assetsUsed: assets.hero ? [assets.hero.id] : [],
    constraints: { minBody: 16, minMargin: M, maxBullets: 4, decorCap: 6, ...constraints },
  };
  const v = validatePageScript(script);
  script.checks = { ok: v.ok, errors: v.errors.length, warnings: v.warnings.length, codes: v.issues.map((i) => i.code), score: v.score };
  return script;
}

/* ------------------------------------------------------------------ 校验 */

/**
 * 校验只认"能算出来的事实"：对比度现算、边距现量、文本行数现估。
 * 每条 issue 带 code，方便回归时统计"哪类错误在增加"。
 */
export function validatePageScript(s) {
  const issues = [];
  const push = (level, code, msg, ref) => issues.push({ level, code, msg, ref });
  const tk = s.tokens;
  const cs = tk.checks || {};
  if (cs.inkOnBg < 7) push('error', 'DS-001', '正文色与底色对比度 ' + cs.inkOnBg + ' < 7', 'tokens.ink/bg');
  if (cs.subOnBg < 4.5) push('warn', 'DS-002', '次级文字对比度 ' + cs.subOnBg + ' < 4.5', 'tokens.sub/bg');
  if (cs.accOnBg < 3) push('warn', 'DS-003', '强调色对比度 ' + cs.accOnBg + ' < 3，大面积使用会糊', 'tokens.acc/bg');

  const texts = s.elements.filter((e) => e.text);
  const bullets = (s.elements.filter((e) => ['bulletText', 'itemTitle', 'cardTitle'].includes(e.role)) || []).length;
  if (bullets > (s.constraints.maxBullets || 4) + 2) push('warn', 'DS-004', '要点数 ' + bullets + ' 偏多，单页建议 ≤4', 'elements');

  let charsTotal = 0;
  let decor = 0;
  for (const e of s.elements) {
    const bleed = e.bleed || e.role === 'image' || e.role === 'bg';
    if (!bleed && (e.x < M - 0.5 || e.x + e.w > W - M + 0.5)) {
      push('error', 'DS-005', e.role + ' 越过左右安全边距', e.role);
    }
    if (e.y < 0 || e.y + e.h > H + 0.5) push('error', 'DS-006', e.role + ' 纵向越界', e.role);
    if (e.text) {
      charsTotal += chars(e.text);
      if (e.size && e.size < (s.constraints.minBody || 16) && !['meta', 'caption', 'mono'].includes(e.family)) {
        push('error', 'DS-007', e.role + ' 字号 ' + e.size + ' < 16', e.role);
      }
      const lines = estLines(e.text, e.size || 20, e.w);
      const needH = lines * (e.size || 20) * 1.4 * (e.lineH || 1);
      if (needH > e.h + 8) push('error', 'DS-008', e.role + ' 预计 ' + lines + ' 行需 ' + Math.round(needH) + 'px，框高仅 ' + e.h, e.role);
      if (e.truncated) push('warn', 'DS-016', e.role + ' 原文 ' + e.originalChars + ' 字，已截断到框内', e.role);
      if (e.resized) push('warn', 'DS-017', e.role + ' 字号由 ' + e.originalSize + ' 缩到 ' + e.size + ' 才放进框', e.role);
      if (e.maxLines && lines > e.maxLines) push('error', 'DS-009', e.role + ' 超过 ' + e.maxLines + ' 行上限（' + lines + ' 行）', e.role);
      // 多行正文（lineH>1.25）由 wrapText 折行，不能按"整段宽度"判单行溢出，否则必然误报
      if (e.anchor !== 'middle' && e.role !== 'title' && (!e.lineH || e.lineH <= 1.25) && textW(e.text, e.size || 20) > e.w * 1.02) {
        push('warn', 'DS-010', e.role + ' 单行可能溢出框宽', e.role);
      }
    }
    if (['decor', 'dot', 'cardRule', 'rule'].includes(e.role)) decor += 1;
  }
  if (charsTotal > 260) push('warn', 'DS-011', '本页文字 ' + charsTotal + ' 字，超出"一页一结论"的承载', 'page');
  if (decor > (s.constraints.decorCap || 6) + 8) push('warn', 'DS-012', '装饰元素 ' + decor + ' 个偏多', 'elements');

  // 文本框重叠：只查文字元素，装饰叠压是允许的
  for (let i = 0; i < texts.length; i += 1) {
    for (let j = i + 1; j < texts.length; j += 1) {
      const a = texts[i];
      const b = texts[j];
      const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      const inter = ix * iy;
      const minArea = Math.min(a.w * a.h, b.w * b.h);
      if (inter > minArea * 0.3) push('error', 'DS-013', a.role + ' 与 ' + b.role + ' 文字重叠', a.role + '/' + b.role);
    }
  }

  // 图片占比：声明了槽位却没素材 → 记 issue，不偷偷换成纯色块
  const img = s.elements.find((e) => e.role === 'image');
  if (img && !img.assetId) push('warn', 'DS-014', '图片槽位未取到素材', img.slot);
  if (img && img.assetId) {
    const cov = (img.w * img.h) / (W * H);
    if (cov < 0.3) push('warn', 'DS-015', '主图仅占 ' + Math.round(cov * 100) + '%，撑不住"大图"要求', 'image');
  }

  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warn');
  return {
    ok: errors.length === 0,
    issues,
    errors,
    warnings,
    score: Math.max(0, 100 - errors.length * 10 - warnings.length * 3),
  };
}

/** 把素材引用解析成渲染器能吃的 href（data URI 或绝对路径由调用方决定）。 */
export function resolveAssetRefs(script, resolver) {
  const out = JSON.parse(JSON.stringify(script));
  for (const e of out.elements) {
    // 图片元素的素材引用挂在 assetPath/assetId 上（不是 e.asset），写错会导致"每页都是占位框"
    if ((e.assetPath || e.assetId) && typeof resolver === 'function') {
      e.href = resolver(e.assetPath ? { id: e.assetId, path: e.assetPath } : e.assetId);
    }
  }
  return out;
}

/** 整册脚本：逐页产出，并把上一页用过的图排除，避免同一张图反复出现。 */
export function buildDeckScripts({ deck, pages, pickAsset, limit = 40 }) {
  const used = new Set();
  const scripts = [];
  pages.slice(0, limit).forEach((page, i) => {
    const index = i + 1;
    const needsImage = ['cover', 'section', 'compare'].includes(page.type) || page.image === true;
    let hero = null;
    if (needsImage && typeof pickAsset === 'function') {
      const picks = pickAsset(page, { used });
      hero = (picks || []).find((p) => p && !used.has(p.id)) || null;
      if (hero) used.add(hero.id);
    }
    const s = buildPageScript({ deck, page, index, total: pages.length, assets: { hero } });
    scripts.push(s);
  });
  return {
    schema: 'deck-script/1',
    deck: { ...deck, pages: scripts.length },
    scripts,
    summary: {
      pages: scripts.length,
      passed: scripts.filter((s) => s.checks.ok).length,
      errors: scripts.reduce((n, s) => n + s.checks.errors, 0),
      warnings: scripts.reduce((n, s) => n + s.checks.warnings, 0),
      avgScore: Math.round(scripts.reduce((n, s) => n + s.checks.score, 0) / Math.max(1, scripts.length)),
      codes: [...new Set(scripts.flatMap((s) => s.checks.codes))],
    },
  };
}
