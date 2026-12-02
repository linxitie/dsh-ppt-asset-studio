/** v3 内页与拼装：章节 / 内容 / 数据 / 封底 —— 与 v3.js 的封面组合成完整成稿 */
import { W, H, nf, mix, mulberry32 } from '../基础绘图/atelier.js';
import {
  F, atelierDefs, watercolorBlob, botanicalSprig, bamboo, meanderBand, sealMark,
  cornerBrackets, softGrid, glowSpot, kicker, pageFooter, wrapTitle,
  starSticker, balloonCluster, doodleElephant, crayonScribble,
  isoPlate, printDots, comicBurst, radiateStreaks, tornBlock, verticalText,
} from '../基础绘图/atelier.js';
import {
  M, V3_PALETTES, v3Kit, ground, T,
  coverInk, coverClassic, coverFresh, coverWater, coverPop, coverComic, coverCute, coverFlow,
} from '../../审美层/主题配方/v3.js';
import { V3_DEMO, V3_DATA } from '../../审美层/主题配方/v3demo.js';
import { inkHills } from '../基础绘图/textures.js';
import { coverInkV2, coverClassicV2, coverFreshV2, coverWaterV2 } from './v3covers.js';
import { coverPhotoV3 } from './v3photo.js';

/** 各 kit 的"家具"参数：卡片材质、描边、编号字体 —— 决定内页的气质差异 */
const UI = {
  ink: { cardFill: '#FFFCF2', cardStroke: '#D8CFB7', num: 'serif', numFill: '#2F5648', tagFill: '#EFE7D3', radius: 3 },
  classic: { cardFill: '#FFFBF0', cardStroke: '#D9CDB0', num: 'serif', numFill: '#2C6E63', tagFill: '#EDE3CC', radius: 3 },
  fresh: { cardFill: '#FFFFFF', cardStroke: '#D9EADD', num: 'sans', numFill: '#7FB98C', tagFill: '#EAF4EC', radius: 14 },
  water: { cardFill: '#FFFFFF', cardStroke: '#D6E4EF', num: 'serif', numFill: '#5B8FB9', tagFill: '#EDF4F9', radius: 10 },
  pop: { cardFill: '#FFFDF6', cardStroke: '#2B1B2E', num: 'black', numFill: '#E23E57', tagFill: '#F7B32B', radius: 0 },
  comic: { cardFill: '#FFFFFF', cardStroke: '#17181C', num: 'black', numFill: '#2F6BD8', tagFill: '#F5C518', radius: 0 },
  cute: { cardFill: '#FFFFFF', cardStroke: '#F4D9D0', num: 'sans', numFill: '#F2A0A8', tagFill: '#FDF0E9', radius: 22 },
  flow: { cardFill: '#FFFFFF', cardStroke: '#CFE2F5', num: 'mono', numFill: '#2E7BE0', tagFill: '#E8F2FD', radius: 14 },
};

const serifish = (kit) => (kit.id === 'fresh' || kit.id === 'flow' ? 'sans' : 'serif');

/** 章节页：左文右图 —— 左边是"读"的信息层级，右边是一块裁切好的母题图版 */
function sectionPage(kit, pal, rnd, t, page) {
  const ui = UI[kit.id];
  const no = String(t.sectionNo || '01').padStart(2, '0');
  const PX = W - M - 780;
  const PY = 148;
  const PW = 780;
  const PH = 784;
  const PR = kit.id === 'pop' || kit.id === 'comic' ? 0 : 12;
  let s = '';
  // 图版：一块带纸边的"画框"，母题全部裁在里面，避免装饰漂在版面上
  s += `<defs><clipPath id="secClip"><rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="${PR}"/></clipPath></defs>`;
  s += `<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="${PR}" fill="${ui.cardFill}" stroke="${ui.cardStroke}" stroke-width="1.4" filter="url(#v3cardSoft)"/>`;
  let motif = '';
  if (kit.id === 'ink') {
    motif += `<circle cx="${PX + PW * 0.42}" cy="${PY + PH * 0.3}" r="150" fill="${mix(pal.acc, '#F7F0DA', 0.45)}" opacity="0.4"/>`;
    motif += bamboo({ x: PX + PW - 150, y: PY + PH + 40, h: 720, pal, seed: 6, stems: 1, width: 14 });
    motif += bamboo({ x: PX + PW - 250, y: PY + PH + 40, h: 520, pal, seed: 16, stems: 1, width: 9 });
    motif += meanderBand({ x: PX + 40, y: PY + 54, w: 300, color: pal.acc, u: 9, opacity: 0.5 });
  } else if (kit.id === 'classic') {
    // 图版里放一小片真山水：淡月 + 两层山 + 折枝，比一块水彩团有信息量
    motif += `<circle cx="${PX + PW * 0.62}" cy="${PY + PH * 0.26}" r="78" fill="${mix(pal.acc, '#F7F0DA', 0.5)}" opacity="0.36"/>`;
    motif += inkHills(mulberry32(19), pal, PY + PH + 30, 2, { height: PH * 0.26, hue: '#3E6B5E', sat: 1.05 });
    motif += verticalText({ str: '青绿千载', x: PX + PW - 96, y: PY + 210, size: 26, fill: mix(pal.ink, '#FFFFFF', 0.28), family: 'serif', tracking: 4, opacity: 0.85 });
    motif += sealMark({ text: '山水', x: PX + PW - 96, y: PY + PH - 150, size: 52 });
    motif += meanderBand({ x: PX + 44, y: PY + 34, w: 260, color: mix(pal.acc, pal.ink, 0.25), u: 8, opacity: 0.4 });
    motif += sealMark({ text: t.seal || '甲辰', x: PX + 60, y: PY + 92, size: 64 });
    motif += verticalText({ str: t.poem || '山水之间', x: PX + 96, y: PY + 250, size: 30, fill: mix(pal.ink, '#FFFFFF', 0.3), family: 'serif', tracking: 3, opacity: 0.8 });
  } else if (kit.id === 'fresh') {
    motif += watercolorBlob({ cx: PX + PW * 0.5, cy: PY + PH * 0.42, rx: 300, ry: 300, color: pal.acc, seed: 51, opacity: 0.24 });
    motif += `<circle cx="${PX + PW * 0.5}" cy="${PY + PH * 0.42}" r="222" fill="none" stroke="${pal.acc}" stroke-width="1" stroke-dasharray="3 8" opacity="0.55"/>`;
    motif += botanicalSprig({ x: PX + PW * 0.18, y: PY + PH + 30, len: 430, angle: -70, pal, seed: 29, leaves: 9, flowers: 2 });
    motif += botanicalSprig({ x: PX + PW * 0.86, y: PY + PH * 0.5, len: 400, angle: 196, pal, seed: 31, leaves: 8, flowers: 2, flip: true });
    motif += T(PX + PW * 0.5, PY + PH * 0.42 + 16, no, { size: 150, family: 'serif', fill: mix(pal.acc, pal.ink, 0.1), anchor: 'middle', opacity: 0.72 });
  } else if (kit.id === 'water') {
    motif += tornBlock({ x: PX + PW * 0.16, y: PY + 40, w: PW * 0.82, h: PH * 0.7, fill: mix(pal.acc, '#FFFFFF', 0.62), seed: 12, rotate: -4, opacity: 0.9 });
    motif += tornBlock({ x: PX + PW * 0.34, y: PY + PH * 0.46, w: PW * 0.7, h: PH * 0.6, fill: mix(pal.acc2, '#FFFFFF', 0.6), seed: 27, rotate: 3, opacity: 0.8 });
    motif += watercolorBlob({ cx: PX + PW * 0.55, cy: PY + PH * 0.4, rx: 280, ry: 260, color: pal.acc, seed: 3, opacity: 0.3 });
    motif += botanicalSprig({ x: PX + PW * 0.52, y: PY + PH + 20, len: 470, angle: -64, pal, seed: 61, leaves: 9, flowers: 3 });
    motif += botanicalSprig({ x: PX + PW * 0.72, y: PY + PH + 10, len: 380, angle: -92, pal, seed: 67, leaves: 7, flowers: 2 });
  } else if (kit.id === 'pop') {
    motif += printDots({ cx: PX + PW * 0.55, cy: PY + PH * 0.5, r: 470, color: mix(pal.acc, '#FFFFFF', 0.2), seed: 14, step: 26, angle: 45, max: 9, opacity: 0.55 });
    motif += comicBurst({ cx: PX + PW * 0.55, cy: PY + PH * 0.52, r: 190, fill: pal.acc2, stroke: '#FFFFFF', strokeWidth: 10, seed: 4 });
    motif += starSticker({ cx: PX + PW * 0.18, cy: PY + 96, r: 26, fill: pal.acc, seed: 2 });
    motif += T(PX + PW * 0.55, PY + PH * 0.52 + 26, no, { size: 132, family: 'black', fill: pal.ink, anchor: 'middle' });
  } else if (kit.id === 'comic') {
    motif += radiateStreaks({ cx: PX + PW * 0.5, cy: PY + PH * 0.5, r0: 60, r1: 700, color: mix(pal.acc, '#FFFFFF', 0.35), seed: 4, count: 18, width: 10, opacity: 0.55 });
    motif += comicBurst({ cx: PX + PW * 0.5, cy: PY + PH * 0.5, r: 200, fill: '#FFFFFF', stroke: '#17181C', strokeWidth: 8, seed: 9 });
    motif += T(PX + PW * 0.5, PY + PH * 0.5 + 26, no, { size: 132, family: 'black', fill: pal.acc, anchor: 'middle' });
  } else if (kit.id === 'cute') {
    motif += `<circle cx="${PX + PW * 0.5}" cy="${PY + PH * 0.45}" r="270" fill="${mix(pal.acc, '#FFFFFF', 0.78)}" opacity="0.7"/>`;
    motif += balloonCluster({ cx: PX + PW * 0.34, cy: PY + PH * 0.3, pal, seed: 11, n: 3, r: 44 });
    motif += doodleElephant({ cx: PX + PW * 0.56, cy: PY + PH * 0.62, k: 1.35, pal });
    motif += crayonScribble({ x: PX + PW * 0.16, y: PY + PH * 0.84, w: 300, color: pal.acc2, seed: 12, waves: 2 });
  } else {
    motif += softGrid({ y0: PY + PH * 0.5, color: mix(pal.acc, '#FFFFFF', 0.6), opacity: 0.6, step: 64 });
    motif += isoPlate({ cx: PX + PW * 0.5, cy: PY + PH * 0.66, w: 360, d: 260, h: 16, pal, top: mix(pal.acc, '#FFFFFF', 0.78), side: mix(pal.acc, '#FFFFFF', 0.4) });
    motif += isoPlate({ cx: PX + PW * 0.5, cy: PY + PH * 0.52, w: 210, d: 150, h: 70, pal, top: mix(pal.acc2, '#FFFFFF', 0.7), side: mix(pal.acc2, '#FFFFFF', 0.3), shadow: false });
    motif += `<circle cx="${PX + PW * 0.5}" cy="${PY + PH * 0.4}" r="120" fill="none" stroke="${pal.acc}" stroke-width="1.2" opacity="0.4"/>`;
  }
  s += `<g clip-path="url(#secClip)">${motif}</g>`;
  // 图版标注放在框外下方：压在山水/撕纸上永远读不清
  s += T(PX, PY + PH + 34, `SECTION ${no} · ${kit.name}`, { size: 15, family: 'mono', fill: mix(pal.sub, '#FFFFFF', 0.1), tracking: 3, opacity: 0.95 });
  s += `<line x1="${PX}" y1="${PY + PH + 14}" x2="${PX + 54}" y2="${PY + PH + 14}" stroke="${pal.acc}" stroke-width="2" opacity="0.5"/>`;

  // 左：信息层级
  s += kicker({ x: M, y: 262, text: t.eyebrow || ('SECTION ' + no), color: pal.acc });
  s += T(M + 830, 262, `${no} / ${String(page).padStart(2, '0')}`, { size: 16, family: 'mono', fill: pal.sub, anchor: 'end', tracking: 3, opacity: 0.9 });
  s += T(M, 392, t.section || t.title || '', { size: 92, family: serifish(kit), weight: 700, fill: pal.ink, tracking: 4 });
  s += T(M + 4, 442, t.title || '', { size: 28, fill: mix(pal.ink, '#FFFFFF', 0.42), tracking: 3 });
  s += `<line x1="${M}" y1="508" x2="${M + 830}" y2="508" stroke="${mix(pal.ink, '#FFFFFF', 0.8)}" stroke-width="1"/>`;
  s += `<line x1="${M}" y1="508" x2="${M + 150}" y2="508" stroke="${pal.acc}" stroke-width="3"/>`;
  const pts = (t.items && t.items.length ? t.items : ['缘起', '意匠', '造境', '余韵']).slice(0, 4);
  pts.forEach((it, i) => {
    s += T(M, 586 + i * 64, String(i + 1).padStart(2, '0'), { size: 17, family: 'mono', fill: pal.acc, opacity: 0.85 });
    s += T(M + 54, 586 + i * 64, it, { size: 27, fill: mix(pal.ink, '#FFFFFF', 0.18), tracking: 1 });
    s += `<line x1="${M + 54}" y1="${586 + i * 64 + 18}" x2="${M + 828}" y2="${586 + i * 64 + 18}" stroke="${mix(pal.ink, '#FFFFFF', 0.86)}" stroke-width="0.8" opacity="0.7"/>`;
  });
  s += pageFooter({ page, left: t.presenter || '', right: t.footer || '', color: pal.sub });
  return s;
}

/** 内页：四栏内容卡 —— 每套 kit 的卡面材质、编号样式不同 */
function contentPage(kit, pal, rnd, t, page) {
  const ui = UI[kit.id];
  const items = (t.items && t.items.length ? t.items : ['背景与目标', '方法与路径', '阶段性成果', '下一步计划']).slice(0, 4);
  const notes = t.itemNotes || [];
  let s = '';
  if (kit.id === 'ink' || kit.id === 'classic') {
    s += watercolorBlob({ cx: W - 40, cy: 150, rx: 250, ry: 120, color: pal.acc, seed: 21, opacity: 0.08 });
    s += meanderBand({ x: W - 420, y: H - 92, w: 300, color: pal.acc, u: 8, opacity: 0.3 });
  } else if (kit.id === 'fresh' || kit.id === 'water') {
    s += botanicalSprig({ x: -40, y: H * 0.4, len: 330, angle: 70, pal, seed: 51, leaves: 7, flowers: 2 });
    s += botanicalSprig({ x: W + 30, y: H * 0.78, len: 330, angle: 210, pal, seed: 53, leaves: 7, flowers: 2, flip: true });
  } else if (kit.id === 'pop' || kit.id === 'comic') {
    s += printDots({ cx: W - 80, cy: H + 40, r: 420, color: mix(pal.acc, '#FFFFFF', 0.3), seed: 23, step: 24, angle: 45, max: 8, opacity: 0.4 });
    s += radiateStreaks({ cx: W * 0.5, cy: -100, r0: 200, r1: 620, color: mix(pal.acc2, '#FFFFFF', 0.2), seed: 4, count: 16, width: 8, opacity: 0.3 });
  } else if (kit.id === 'cute') {
    s += crayonScribble({ x: M, y: H - 86, w: 260, color: pal.acc, seed: 15, waves: 2, opacity: 0.45 });
    s += starSticker({ cx: W - 130, cy: 140, r: 18, fill: pal.glow, seed: 6 });
  } else {
    s += softGrid({ y0: H * 0.4, color: mix(pal.acc, '#FFFFFF', 0.66), opacity: 0.5, step: 64 });
    s += glowSpot({ cx: W - 200, cy: H * 0.2, r: 420, color: '#FFFFFF', opacity: 0.5 });
  }

  s += kicker({ x: M, y: 138, text: t.eyebrow || 'CONTENT', color: pal.acc });
  s += T(M, 226, t.section || t.title || '内容框架', { size: 70, family: serifish(kit), weight: 700, fill: pal.ink, tracking: 3 });
  s += `<line x1="${M}" y1="272" x2="${W - M}" y2="272" stroke="${mix(pal.ink, '#FFFFFF', 0.78)}" stroke-width="1.2" opacity="0.9"/>`;
  s += `<line x1="${M}" y1="272" x2="${M + 180}" y2="272" stroke="${pal.acc}" stroke-width="3"/>`;

  const gap = 34;
  const cw = (W - M * 2 - gap * 3) / 4;
  const top = 340;
  const ch = 520;
  items.forEach((it, i) => {
    const x = M + i * (cw + gap);
    const accent = i % 2 ? pal.acc2 : pal.acc;
    if (kit.id === 'pop' || kit.id === 'comic') {
      s += `<rect x="${nf(x + 8)}" y="${nf(top + 8)}" width="${nf(cw)}" height="${nf(ch)}" fill="${pal.ink}" opacity="0.9"/>`;
      s += `<rect x="${nf(x)}" y="${nf(top)}" width="${nf(cw)}" height="${nf(ch)}" fill="${ui.cardFill}" stroke="${ui.cardStroke}" stroke-width="3"/>`;
      s += `<rect x="${nf(x)}" y="${nf(top)}" width="${nf(cw)}" height="10" fill="${accent}"/>`;
    } else {
      s += `<rect x="${nf(x)}" y="${nf(top)}" width="${nf(cw)}" height="${nf(ch)}" rx="${ui.radius}" fill="${ui.cardFill}" stroke="${ui.cardStroke}" stroke-width="1.2" filter="url(#v3cardSoft)"/>`;
      s += `<rect x="${nf(x)}" y="${nf(top)}" width="${nf(cw)}" height="6" rx="3" fill="${accent}" opacity="0.85"/>`;
    }
    s += T(x + 28, top + 108, String(i + 1).padStart(2, '0'), { size: 64, family: ui.num, weight: 700, fill: ui.numFill, opacity: 0.92 });
    s += `<line x1="${nf(x + 28)}" y1="${nf(top + 132)}" x2="${nf(x + 74)}" y2="${nf(top + 132)}" stroke="${accent}" stroke-width="2" opacity="0.7"/>`;
    wrapTitle(it, cw - 56, 38, 2).forEach((ln, k) => {
      s += T(x + 28, top + 196 + k * 46, ln, { size: 38, family: serifish(kit), weight: 700, fill: pal.ink, tracking: 1 });
    });
    wrapTitle(notes[i] || '', cw - 56, 22, 4).forEach((ln, k) => {
      s += T(x + 28, top + 320 + k * 42, ln, { size: 22, fill: pal.sub, family: 'sans', opacity: 0.95 });
    });
    s += `<rect x="${nf(x + 28)}" y="${nf(top + ch - 62)}" width="34" height="4" fill="${accent}" opacity="0.55"/>`;
    s += T(x + cw - 28, top + ch - 34, (i + 1) + '/' + items.length, { size: 14, family: 'mono', fill: mix(pal.sub, '#FFFFFF', 0.2), anchor: 'end', tracking: 2 });
  });

  s += pageFooter({ page, left: t.presenter || '', right: t.footer || '', color: pal.sub });
  return s;
}

/** 数据页：三个主指标 + 七根柱 + 结论条 */
function dataPage(kit, pal, rnd, t, page) {
  const ui = UI[kit.id];
  const D = V3_DATA[kit.id] || {};
  const mets = t.metrics || D.metrics || [{ v: '1.76×', l: '效率提升' }, { v: '92%', l: '任务完成率' }, { v: '24h', l: '平均交付时长' }];
  let s = '';
  if (kit.bg === 'flow' || kit.id === 'ink' || kit.id === 'fresh' || kit.id === 'water') {
    s += softGrid({ y0: H * 0.52, color: mix(pal.acc, '#FFFFFF', 0.6), opacity: 0.45, step: 64 });
  } else {
    s += printDots({ cx: W - 100, cy: H + 60, r: 460, color: mix(pal.acc, '#FFFFFF', 0.28), seed: 27, step: 24, angle: 45, max: 8, opacity: 0.36 });
  }
  s += kicker({ x: M, y: 128, text: t.eyebrow || 'DATA · 证据', color: pal.acc });
  s += T(M, 214, t.section || '关键数据', { size: 66, family: serifish(kit), weight: 700, fill: pal.ink, tracking: 3 });
  mets.slice(0, 3).forEach((m, i) => {
    const x = M + i * 330;
    s += T(x, 400, m.v, { size: 96, family: kit.id === 'pop' || kit.id === 'comic' ? 'black' : 'sans', weight: 700, fill: i === 0 ? pal.acc : pal.ink });
    s += `<line x1="${nf(x)}" y1="424" x2="${nf(x + 250)}" y2="424" stroke="${mix(pal.ink, '#FFFFFF', 0.8)}" stroke-width="1"/>`;
    s += T(x, 462, m.l, { size: 24, fill: pal.sub, tracking: 2 });
  });
  const baseY = H - 214;
  const chartX = M;
  const chartW = W - M * 2;
  const vals = [0.52, 0.66, 0.58, 0.74, 0.68, 0.82, 1.0];
  const labels = t.barLabels || D.labels || ['12%', '18%', '15%', '22%', '20%', '26%', '34%'];
  // 柱高必须由数值算出来：标签写 5800、柱子却是随手画的高度，是最容易被一眼看穿的假图
  const nums = labels.map((l) => Number(String(l).replace(/[^0-9.\-]/g, '')));
  const maxN = Math.max(...nums.filter((n) => Number.isFinite(n)), 1) || 1;
  const heights = nums.map((n, i) => (Number.isFinite(n) ? 0.3 + 0.7 * (n / maxN) : vals[i]));
  const stepX = chartW / vals.length;
  const bw = Math.min(118, stepX * 0.44);
  // 网格：三条极细横线 + 左侧单位，取代“无坐标系”的占位感
  [0.35, 0.65, 1].forEach((g) => {
    const gy = baseY - 300 * g;
    s += `<line x1="${chartX}" y1="${nf(gy)}" x2="${chartX + chartW}" y2="${nf(gy)}" stroke="${mix(pal.ink, '#FFFFFF', 0.84)}" stroke-width="1" stroke-dasharray="2 8" opacity="0.9"/>`;
  });
  s += T(chartX - 8, baseY - 322, t.unit || D.unit || '单位：%', { size: 15, family: 'mono', fill: pal.sub, opacity: 0.7 });
  s += `<line x1="${chartX}" y1="${baseY}" x2="${chartX + chartW}" y2="${baseY}" stroke="${pal.ink}" stroke-width="1.6" opacity="0.55"/>`;
  heights.forEach((v, i) => {
    const h = 300 * v;
    const x = chartX + i * stepX + stepX / 2 - bw / 2;
    const on = i === vals.length - 1;
    const fill = on ? pal.acc : mix(pal.acc, '#FFFFFF', 0.42);
    const rx = (kit.id === 'pop' || kit.id === 'comic') ? '' : ' rx="4"';
    s += `<rect x="${nf(x)}" y="${nf(baseY - h)}" width="${bw}" height="${nf(h)}" fill="${fill}" opacity="${on ? 1 : 0.92}"${rx}/>`;
    // 柱顶高光条：让柱体有材质，而不是纯色方块
    s += `<rect x="${nf(x)}" y="${nf(baseY - h)}" width="${bw}" height="6" fill="${mix(pal.ink, '#FFFFFF', on ? 0.55 : 0.7)}" opacity="${on ? 0.5 : 0.35}"${rx}/>`;
    if (kit.id === 'pop' || kit.id === 'comic') s += `<rect x="${nf(x)}" y="${nf(baseY - h)}" width="${bw}" height="${nf(h)}" fill="none" stroke="${pal.ink}" stroke-width="2.8"/>`;
    s += T(x + bw / 2, baseY - h - 18, labels[i] || '', { size: 22, family: 'mono', weight: 700, fill: on ? pal.acc : mix(pal.ink, '#FFFFFF', 0.25), anchor: 'middle' });
    s += T(x + bw / 2, baseY + 34, '0' + (i + 1), { size: 16, family: 'mono', fill: pal.sub, anchor: 'middle', opacity: 0.8 });
  });
  s += `<rect x="${M}" y="${nf(H - 150)}" width="${W - M * 2}" height="66" fill="${mix(pal.acc, '#FFFFFF', 0.84)}"/>`;
  s += `<rect x="${M}" y="${nf(H - 150)}" width="7" height="66" fill="${pal.acc}"/>`;
  s += T(M + 26, H - 110, t.conclusion || D.conclusion || '结论：方案带来的质量增益已在多组对照中稳定复现。', { size: 24, fill: pal.ink, tracking: 1 });
  s += pageFooter({ page, left: t.presenter || '', right: t.footer || '', color: pal.sub });
  return s;
}

/** 封底 */
function closingPage(kit, pal, rnd, t, page) {
  let s = '';
  if (kit.id === 'ink' || kit.id === 'classic') {
    s += inkHills(mulberry32(5), pal, H * 1.1, 2, { height: H * 0.22, hue: '#4A6459' });
    s += botanicalSprig({ x: W - 120, y: H, len: 460, angle: -100, pal, seed: 63, leaves: 8, flowers: 0, tone: 'ink' });
    s += botanicalSprig({ x: 100, y: H, len: 400, angle: -80, pal, seed: 65, leaves: 7, flowers: 0, tone: 'ink' });
  } else if (kit.id === 'fresh' || kit.id === 'water') {
    s += botanicalSprig({ x: 40, y: H + 10, len: 400, angle: -74, pal, seed: 67, leaves: 8, flowers: 3 });
    s += botanicalSprig({ x: W - 30, y: H + 10, len: 400, angle: -106, pal, seed: 69, leaves: 8, flowers: 3, flip: true });
  } else if (kit.id === 'pop' || kit.id === 'comic') {
    s += printDots({ cx: W * 0.5, cy: H * 0.5, r: 620, color: mix(pal.acc, '#FFFFFF', 0.3), seed: 31, step: 26, angle: 45, max: 9, opacity: 0.4 });
    s += comicBurst({ cx: W * 0.5, cy: H * 0.48, r: 210, fill: pal.acc2, stroke: '#FFFFFF', strokeWidth: 8, seed: 8 });
  } else if (kit.id === 'cute') {
    s += doodleElephant({ cx: W * 0.5, cy: H * 0.78, k: 1.35, pal });
    s += starSticker({ cx: W * 0.3, cy: H * 0.3, r: 16, fill: pal.glow, seed: 9 });
  } else {
    s += isoPlate({ cx: W * 0.5, cy: H * 0.84, w: 520, d: 300, h: 14, pal, top: mix(pal.acc, '#FFFFFF', 0.8), side: mix(pal.acc, '#FFFFFF', 0.4) });
    s += softGrid({ y0: H * 0.5, color: mix(pal.acc, '#FFFFFF', 0.6), opacity: 0.5, step: 64 });
  }
  s += T(W / 2, H * 0.4, t.closing || '谢谢聆听', { size: 110, family: serifish(kit), weight: 700, fill: pal.ink, anchor: 'middle', tracking: 8 });
  s += T(W / 2, H * 0.4 + 84, t.closingSub || 'THANKS FOR WATCHING', { size: 24, fill: pal.sub, anchor: 'middle', tracking: 8, family: 'mono' });
  s += `<line x1="${W / 2 - 90}" y1="${nf(H * 0.4 + 122)}" x2="${W / 2 + 90}" y2="${nf(H * 0.4 + 122)}" stroke="${pal.acc}" stroke-width="2" opacity="0.5"/>`;
  s += T(W / 2, H * 0.4 + 186, t.presenter || '', { size: 26, fill: mix(pal.ink, '#FFFFFF', 0.25), anchor: 'middle', tracking: 3 });
  if (kit.id === 'ink' || kit.id === 'classic') s += sealMark({ text: t.seal || '敬呈', x: W / 2 - 38, y: H * 0.4 + 226, size: 76 });
  s += pageFooter({ page, left: '', right: t.footer || '', color: pal.sub });
  return s;
}

const COVER_OF = {
  ink: coverInkV2, classic: coverClassicV2, fresh: coverFreshV2, water: coverWaterV2,
  pop: coverPop, comic: coverComic, cute: coverCute, flow: coverFlow,
};

/** 拼装：底色 + 封面/内页 + 文字层 */
export function composeV3({ card, palette, archetype = 'cover', seed = 1, text = {}, page = 1, kit: kitForce, background }) {
  const kit = v3Kit(kitForce || card?.kit || card?.id || 'ink');
  const pal = { ...V3_PALETTES[kit.id], ...(palette || {}) };
  const t = { ...V3_DEMO[kit.id], ...(card?.copy || {}), ...(text || {}) };
  const rnd = mulberry32(seed * 131 + page * 17 + kit.id.length);
  let s = atelierDefs(pal);
  s += ground(kit, pal, rnd);
  const arch = archetype || 'cover';
  if (arch === 'cover') {
    // 有实拍/艺术图时封面改走 photo 版式（split/band/full），矢量家具仍由 photo 层自己摆；
    // 内页保持矢量，避免整册变成图库拼贴。
    if (background && background.href) s += coverPhotoV3({ kit, pal, text: t, seed, background }).svg;
    else s += (COVER_OF[kit.id] || coverInk)(pal, rnd, t);
  } else if (arch === 'closing') {
    s += `<rect width="${W}" height="${H}" fill="${pal.bg0}" opacity="0.9"/>`;
    s += closingPage(kit, pal, rnd, t, page);
  } else if (arch === 'section') {
    s += sectionPage(kit, pal, rnd, t, page);
  } else if (arch === 'data') {
    s += dataPage(kit, pal, rnd, t, page);
  } else {
    s += contentPage(kit, pal, rnd, t, page);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
}

export function composeV3Set({ card, palette, archetypes = ['cover', 'section', 'content', 'data', 'closing'], seed = 1, text = {} }) {
  return archetypes.map((a, i) => composeV3({ card, palette, archetype: a, seed, text, page: i + 1 }));
}
