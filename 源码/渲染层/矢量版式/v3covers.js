/** v3 封面（第二批：用真实水墨山与更克制的版式替换早期的色块拼贴） */
import { W, H, nf, mix, mulberry32 } from '../基础绘图/atelier.js';
import {
  F, watercolorBlob, botanicalSprig, bamboo, meanderBand, sealMark, verticalText,
  tornBlock, kicker, fitHead,
} from '../基础绘图/atelier.js';
import { brushMountains, inkHills, roughEdgeSoftFilter } from '../基础绘图/textures.js';
import { M } from '../../审美层/主题配方/v3.js';

const T = (x, y, str, o = {}) => {
  const { size = 24, fill = '#000', family = 'sans', weight = 400, tracking = 0, anchor = 'start', opacity = 1, stroke, strokeW = 0, lineH } = o;
  let s = `<text x="${nf(x)}" y="${nf(y)}" font-family="${F[family]}" font-size="${nf(size)}" font-weight="${weight}" fill="${fill}"`;
  if (tracking) s += ` letter-spacing="${nf(tracking)}"`;
  if (anchor !== 'start') s += ` text-anchor="${anchor}"`;
  if (opacity !== 1) s += ` opacity="${nf(opacity)}"`;
  if (stroke && strokeW) s += ` stroke="${stroke}" stroke-width="${nf(strokeW)}" paint-order="stroke" stroke-linejoin="round"`;
  s += `>${String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`;
  return s;
};

function head(text, x, y, { w = 900, size = 128, maxLines = 2, family = 'serif', weight = 700, fill, tracking = 2, opacity = 1 }) {
  const r = fitHead(text, w, maxLines, size, Math.round(size * 0.52), tracking);
  return r.lines.map((ln, i) => T(x, y + i * r.size * 1.16, ln, { size: r.size, fill, family, weight, tracking, opacity })).join('');
}

/** 水墨：淡山为底、双竿竹为骨、大字为眼 */
export function coverInkV2(pal, rnd, t) {
  let s = roughEdgeSoftFilter('inkRoughSoft');
  // 一轮淡月：给左上大片留白一个"眼"，比一团模糊色块干净
  s += `<defs><radialGradient id="inkMoon" cx="0.5" cy="0.5" r="0.5"><stop offset="0.62" stop-color="${mix(pal.acc, '#F7F0DA', 0.5)}" stop-opacity="0.62"/><stop offset="0.88" stop-color="${mix(pal.acc, '#F7F0DA', 0.5)}" stop-opacity="0.3"/><stop offset="1" stop-color="${mix(pal.acc, '#F7F0DA', 0.5)}" stop-opacity="0"/></radialGradient></defs>`;
  s += `<circle cx="${W * 0.665}" cy="${H * 0.255}" r="248" fill="url(#inkMoon)"/>`;
  s += `<circle cx="${W * 0.665}" cy="${H * 0.255}" r="204" fill="none" stroke="${mix(pal.ink, '#FFFFFF', 0.6)}" stroke-width="1" opacity="0.25"/>`;
  s += inkHills(mulberry32(77), pal, H * 1.16, 2, { height: H * 0.34, hue: '#4A6459' });
  s += bamboo({ x: W * 0.795, y: H + 30, h: 790, pal, seed: 3, stems: 1, width: 15 });
  s += bamboo({ x: W * 0.875, y: H + 30, h: 610, pal, seed: 9, stems: 1, width: 10 });
  s += bamboo({ x: W * 0.745, y: H + 30, h: 470, pal, seed: 14, stems: 1, width: 7 });
  // 竖排题字 + 朱印
  s += verticalText({ str: t.poem || '读书破万卷', x: W - 232, y: 170, size: 33, fill: mix(pal.ink, '#FFFFFF', 0.22), family: 'serif', tracking: 3, opacity: 0.85 });
  s += sealMark({ text: t.seal || '书香', x: W - 246, y: 470, size: 78 });
  // 标题
  s += kicker({ x: M + 4, y: 286, text: t.eyebrow || 'INK · 东方美学', color: mix(pal.acc, pal.ink, 0.25) });
  s += head(t.title, M, 452, { w: 1080, size: 152, maxLines: 1, fill: pal.ink });
  s += `<line x1="${M + 4}" y1="512" x2="${M + 196}" y2="512" stroke="${pal.acc}" stroke-width="3" opacity="0.85"/>`;
  s += T(M + 4, 604, t.subtitle || '', { size: 34, fill: mix(pal.ink, '#FFFFFF', 0.32), family: 'serif', tracking: 6 });
  // 落款
  s += T(M + 4, H - 148, t.presenter || '', { size: 23, fill: pal.sub, tracking: 3 });
  s += T(M + 320, H - 148, t.date || '', { size: 19, fill: mix(pal.sub, '#FFFFFF', 0.18), family: 'mono', tracking: 2 });
  s += `<line x1="${M + 4}" y1="${H - 190}" x2="${M + 430}" y2="${H - 190}" stroke="${pal.acc}" stroke-width="1.2" opacity="0.35"/>`;
  // 左下：一小枝墨叶压角，破掉四平八稳
  s += botanicalSprig({ x: M + 30, y: H + 20, len: 300, angle: -74, pal: { ...pal, acc: mix(pal.acc, '#93A79A', 0.45) }, seed: 41, leaves: 5, flowers: 0, tone: 'ink' });
  return s;
}

/** 古典：真实水墨山 + 回纹 + 折枝，竖排版式 */
export function coverClassicV2(pal, rnd, t) {
  let s = roughEdgeSoftFilter('inkRoughSoft');
  // 纸：一条暖色横带压在上部，像绫绢裱边
  s += `<rect x="0" y="0" width="${W}" height="86" fill="${mix(pal.acc, '#FFFFFF', 0.8)}" opacity="0.65"/>`;
  s += inkHills(mulberry32(23), pal, H * 0.965, 3, { height: H * 0.24, hue: '#3E6B5E', sat: 1.05 });
  // 水面：细弧
  for (let i = 0; i < 2; i += 1) {
    let d = `M${M},${nf(H - 92 + i * 24)}`;
    for (let x = M; x < W - M; x += 72) d += ` q18,${nf(-7 + i * 3)} 36,0 q18,${nf(7 - i * 3)} 36,0`;
    s += `<path d="${d}" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.35)}" stroke-width="${nf(2.2 - i * 0.4)}" opacity="${nf(0.45 - i * 0.1)}"/>`;
  }
  s += meanderBand({ x: M, y: 44, w: 620, color: mix(pal.acc, pal.ink, 0.28), u: 10, opacity: 0.5 });
  s += meanderBand({ x: W - M - 380, y: H - 52, w: 380, color: mix(pal.acc, pal.ink, 0.28), u: 9, opacity: 0.4 });
  // 右上折枝
  s += botanicalSprig({ x: W - 210, y: 30, len: 440, angle: 124, pal, seed: 23, leaves: 9, flowers: 3, tone: 'ink' });
  // 竖排标题：中心偏右
  const chars = [...(t.title || '')];
  const fs = 94;
  s += verticalText({ str: t.title, x: W * 0.56, y: 232, size: fs, fill: pal.ink, family: 'serif', weight: 700, gap: 1.12, tracking: 5 });
  s += verticalText({ str: t.subtitle || '', x: W * 0.56 - 104, y: 300, size: 31, fill: mix(pal.ink, '#FFFFFF', 0.38), family: 'serif', gap: 1.62, tracking: 3 });
  s += sealMark({ text: t.seal || '甲辰', x: W * 0.56 + 40, y: 232 + Math.min(chars.length, 8) * fs * 1.12 + 24, size: 68 });
  // 题跋：放在左侧空白（山水只占下缘，字压在山上是败笔）
  s += kicker({ x: M + 4, y: H * 0.40, text: t.eyebrow || 'CLASSIC · 传统之美', color: mix(pal.acc, pal.ink, 0.25) });
  s += T(M + 4, H * 0.40 + 62, t.presenter || '', { size: 30, fill: mix(pal.ink, '#FFFFFF', 0.18), family: 'serif', tracking: 3 });
  s += T(M + 4, H * 0.40 + 104, t.date || '', { size: 19, fill: pal.sub, family: 'mono', tracking: 3, opacity: 0.85 });
  s += `<line x1="${M + 4}" y1="${nf(H * 0.40 + 134)}" x2="${M + 240}" y2="${nf(H * 0.40 + 134)}" stroke="${pal.acc}" stroke-width="1.4" opacity="0.4"/>`;
  // 内框
  s += `<rect x="42" y="42" width="${W - 84}" height="${H - 84}" fill="none" stroke="${mix(pal.acc, pal.ink, 0.35)}" stroke-width="1.1" opacity="0.28"/>`;
  return s;
}

/** 小清新：白纸 + 绿植压角 + 一条极淡的色带，文字块独占左侧 */
export function coverFreshV2(pal, rnd, t) {
  let s = '';
  s += watercolorBlob({ cx: W * 0.06, cy: H * 0.08, rx: 420, ry: 320, color: pal.acc, seed: 5, opacity: 0.18 });
  s += watercolorBlob({ cx: W * 0.98, cy: H * 0.94, rx: 420, ry: 320, color: pal.acc2, seed: 9, opacity: 0.16 });
  // 细虚线框
  s += `<rect x="52" y="52" width="${W - 104}" height="${H - 104}" fill="none" stroke="${mix(pal.acc, '#FFFFFF', 0.4)}" stroke-width="1.3" stroke-dasharray="12 9" opacity="0.75"/>`;
  // 极淡色带（只到标题块右侧，避免压字）
  s += `<path d="M52,${H * 0.315} C${W * 0.26},${H * 0.285} ${W * 0.44},${H * 0.345} ${W * 0.62},${H * 0.315} L${W * 0.62},${H * 0.355} C${W * 0.44},${H * 0.385} ${W * 0.26},${H * 0.325} 52,${H * 0.355} Z" fill="${mix(pal.acc, '#FFFFFF', 0.72)}" opacity="0.5"/>`;
  // 绿植：左上、右下、右中，都不进入文字安全区（x<900）
  s += botanicalSprig({ x: -30, y: -30, len: 470, angle: 64, pal, seed: 31, leaves: 10, flowers: 2 });
  s += botanicalSprig({ x: W + 20, y: H * 0.46, len: 430, angle: 196, pal, seed: 37, leaves: 9, flowers: 2, flip: true });
  s += botanicalSprig({ x: W * 0.52, y: H + 30, len: 300, angle: -88, pal, seed: 43, leaves: 7, flowers: 1 });
  s += botanicalSprig({ x: M + 10, y: H + 40, len: 250, angle: -70, pal, seed: 47, leaves: 6, flowers: 1 });
  // 右侧：一枚淡绿水彩圆，圆外绕一圈细叶，把空白的右半页"托住"
  s += `<circle cx="${W * 0.735}" cy="${H * 0.40}" r="286" fill="${mix(pal.acc, '#FFFFFF', 0.55)}" opacity="0.34"/>`;
  s += `<circle cx="${W * 0.735}" cy="${H * 0.40}" r="286" fill="none" stroke="${pal.acc}" stroke-width="1.2" opacity="0.35"/>`;
  s += `<circle cx="${W * 0.735}" cy="${H * 0.40}" r="252" fill="none" stroke="${pal.acc}" stroke-width="0.8" stroke-dasharray="2 7" opacity="0.45"/>`;
  s += T(W * 0.735, H * 0.40 - 6, t.sectionNo || '01', { size: 132, family: 'serif', fill: mix(pal.acc, pal.ink, 0.15), anchor: 'middle', opacity: 0.55 });
  s += T(W * 0.735, H * 0.40 + 64, t.section || '第一章 · 教学分析', { size: 24, family: 'sans', fill: mix(pal.ink, '#FFFFFF', 0.35), anchor: 'middle', tracking: 4, opacity: 0.9 });
  // 下缘：一排小丛叶，压住画面底边
  s += botanicalSprig({ x: W * 0.22, y: H + 30, len: 240, angle: -84, pal, seed: 51, leaves: 6, flowers: 1 });
  s += botanicalSprig({ x: W * 0.40, y: H + 24, len: 280, angle: -92, pal, seed: 53, leaves: 7, flowers: 0 });
  s += botanicalSprig({ x: W * 0.88, y: H + 30, len: 300, angle: -70, pal, seed: 57, leaves: 8, flowers: 2 });
  // 徽标
  s += `<circle cx="${W - 198}" cy="192" r="78" fill="#FFFFFF" opacity="0.8"/>`;
  s += `<circle cx="${W - 198}" cy="192" r="78" fill="none" stroke="${mix(pal.acc, pal.ink, 0.2)}" stroke-width="1.6" opacity="0.55"/>`;
  s += `<circle cx="${W - 198}" cy="192" r="66" fill="none" stroke="${pal.acc}" stroke-width="0.8" stroke-dasharray="3 5" opacity="0.6"/>`;
  s += T(W - 198, 186, t.year || '2026', { size: 30, family: 'mono', fill: pal.acc, anchor: 'middle', tracking: 3 });
  s += T(W - 198, 216, 'SEASON', { size: 12, family: 'mono', fill: pal.sub, anchor: 'middle', tracking: 4, opacity: 0.8 });
  // 文字
  s += `<rect x="${M + 20}" y="${H * 0.26 - 54}" width="216" height="34" rx="17" fill="${mix(pal.acc, '#FFFFFF', 0.7)}"/>`;
  s += T(M + 44, H * 0.26 - 31, '2026 · 春季学期', { size: 16, family: 'sans', fill: mix(pal.ink, '#FFFFFF', 0.3), tracking: 3 });
  s += kicker({ x: M + 24, y: H * 0.26, text: t.eyebrow || 'FRESH · 清新教学', color: pal.acc });
  s += head(t.title, M + 20, H * 0.26 + 166, { w: 940, size: 128, maxLines: 1, family: 'sans', weight: 700, fill: pal.ink, tracking: 3 });
  s += `<rect x="${M + 24}" y="${nf(H * 0.26 + 214)}" width="118" height="7" rx="3.5" fill="${pal.acc2}" opacity="0.85"/>`;
  s += T(M + 24, H * 0.26 + 274, t.subtitle || '', { size: 30, fill: mix(pal.ink, '#FFFFFF', 0.34), family: 'sans', tracking: 5 });
  // 汇报信息
  s += `<rect x="${M + 24}" y="${H - 188}" width="452" height="80" rx="8" fill="${mix(pal.acc, '#FFFFFF', 0.82)}"/>`;
  s += T(M + 52, H - 144, t.presenter || '', { size: 23, fill: pal.ink, family: 'sans', tracking: 1 });
  s += T(M + 52, H - 118, t.date || '', { size: 17, fill: pal.sub, family: 'mono', tracking: 2 });
  return s;
}

/** 水彩教育：左侧竖排标题独占纸面，右侧撕纸色块 + 花束 */
export function coverWaterV2(pal, rnd, t) {
  let s = '';
  // 右侧：先铺一张白纸（撕边比彩纸大一圈，做出"裱"的层次），再压两块彩纸
  s += tornBlock({ x: W * 0.552, y: -120, w: W * 0.52, h: H * 0.88, fill: '#FFFFFF', seed: 7, rotate: -6, opacity: 0.92 });
  s += tornBlock({ x: W * 0.648, y: -30, w: W * 0.40, h: H * 0.64, fill: mix(pal.acc, '#FFFFFF', 0.30), seed: 12, rotate: -7, opacity: 0.9 });
  s += tornBlock({ x: W * 0.690, y: H * 0.55, w: W * 0.35, h: H * 0.60, fill: mix(pal.acc2, '#FFFFFF', 0.40), seed: 27, rotate: 5, opacity: 0.88 });
  s += watercolorBlob({ cx: W * 0.80, cy: H * 0.34, rx: 330, ry: 300, color: pal.acc, seed: 5, opacity: 0.34 });
  s += watercolorBlob({ cx: W * 0.74, cy: H * 0.80, rx: 300, ry: 240, color: pal.acc2, seed: 8, opacity: 0.28 });
  // 花束：三束不同高低，花头压住撕纸边
  s += botanicalSprig({ x: W * 0.735, y: H * 0.90, len: 560, angle: -66, pal, seed: 61, leaves: 9, flowers: 4 });
  s += botanicalSprig({ x: W * 0.815, y: H * 0.94, len: 470, angle: -88, pal: { ...pal, acc2: mix(pal.acc2, '#F3C6BC', 0.35) }, seed: 67, leaves: 8, flowers: 3 });
  s += botanicalSprig({ x: W * 0.675, y: H * 0.97, len: 400, angle: -38, pal, seed: 71, leaves: 7, flowers: 3 });
  s += botanicalSprig({ x: W * 0.90, y: H * 0.72, len: 330, angle: -108, pal, seed: 73, leaves: 6, flowers: 2 });
  // 竖排标题（左）
  s += verticalText({ str: t.title, x: M + 152, y: 168, size: 80, fill: pal.ink, family: 'serif', weight: 700, gap: 1.18, tracking: 4 });
  s += verticalText({ str: t.subtitle || '', x: M + 56, y: 206, size: 24, fill: mix(pal.ink, '#FFFFFF', 0.36), family: 'sans', gap: 1.7, tracking: 2, opacity: 0.94 });
  // 标题下横线（随字数列长度）
  const hLen = Math.min([...(t.title || '')].length, 8) * 80 * 1.18;
  s += `<line x1="${M + 152}" y1="${nf(168 + hLen + 34)}" x2="${M + 152 + 300}" y2="${nf(168 + hLen + 34)}" stroke="${pal.acc}" stroke-width="2" opacity="0.45"/>`;
  // 左下信息
  s += kicker({ x: M + 76, y: H - 224, text: t.eyebrow || 'WATERCOLOR · 教育培训', color: pal.acc });
  s += T(M + 76, H - 172, t.presenter || '', { size: 26, fill: pal.ink, family: 'sans', tracking: 2 });
  s += T(M + 76, H - 134, t.date || '', { size: 18, fill: pal.sub, family: 'mono', tracking: 2 });
  s += `<circle cx="${M + 420}" cy="${H - 176}" r="30" fill="none" stroke="${pal.acc2}" stroke-width="1.4" opacity="0.4"/>`;
  return s;
}
