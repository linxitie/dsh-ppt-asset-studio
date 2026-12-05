/**
 * imagelayout.js — 图片版式的渲染层原语。
 *
 * 这里只做"把一张图放进一个安全框"：裁切/焦点/圆角/蒙版/署名。
 * 叙事与选图在 imagekb/imageplan，取图在 imagepool；三者不互相 import，避免循环。
 * 所有文字仍是 <text>，可被 pptx.extractText 抽成真文本框。
 */
import { W, H } from '../基础绘图/compose.js';

const DEFAULT_PAL = { bg0: '#0B1424', bg1: '#101F38', ink: '#FFFFFF', sub: '#A9B8CC', acc: '#4C8DFF' };
const nf = (v) => Number(v).toFixed(2);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function txt(x, y, str, o = {}) {
  const { size = 24, fill = '#FFFFFF', family = 'sans', weight = 400, anchor = 'start', tracking = 0, opacity = 1 } = o;
  const fam = family === 'serif' ? "'Noto Serif SC','Songti SC','SimSun',serif"
    : family === 'mono' ? "'JetBrains Mono','Consolas',monospace"
      : "'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif";
  return '<text x="' + nf(x) + '" y="' + nf(y) + '" font-family="' + fam + '" font-size="' + nf(size) + '" font-weight="' + weight + '" fill="' + fill + '" text-anchor="' + anchor + '" letter-spacing="' + tracking + '" opacity="' + opacity + '">' + esc(str) + '</text>';
}

function pageOpen() {
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
}

function defs(pal) {
  return '<defs>'
    + '<linearGradient id="ilSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + pal.bg0 + '" stop-opacity="0.97"/><stop offset="0.58" stop-color="' + pal.bg0 + '" stop-opacity="0.82"/><stop offset="1" stop-color="' + pal.bg0 + '" stop-opacity="0.08"/></linearGradient>'
    + '<linearGradient id="ilBottom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + pal.bg0 + '" stop-opacity="0"/><stop offset="1" stop-color="' + pal.bg0 + '" stop-opacity="0.78"/></linearGradient>'
    + '<linearGradient id="ilSeam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + pal.bg0 + '" stop-opacity="0"/><stop offset="1" stop-color="' + pal.bg0 + '" stop-opacity="0.36"/></linearGradient>'
    + '<filter id="ilSoft" x="-8%" y="-8%" width="116%" height="116%"><feGaussianBlur stdDeviation="1.15"/></filter>'
    + '</defs>';
}

/**
 * 把一个图片安全框画成 clip + image + 可选蒙版。
 * focus 是归一化焦点（0–1）。slice 裁切本身以中心为基准，焦点偏移用 6% 的平移近似，
 * 只作为"主体偏左/偏右"的补偿，不声称像素级人脸对齐。
 */
export function photoFrame({
  id = 'img', href, x = 0, y = 0, w = W, h = H, radius = 0,
  focus = [0.5, 0.5], mask = null, credit = '', pal = DEFAULT_PAL, soft = false,
} = {}) {
  if (!href) return '';
  const r = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
  const clip = 'ilc-' + String(id).replace(/[^\w-]/g, '');
  const dx = (0.5 - focus[0]) * w * 0.12;
  const dy = (0.5 - focus[1]) * h * 0.12;
  let s = '<defs><clipPath id="' + clip + '"><rect x="' + nf(x) + '" y="' + nf(y) + '" width="' + nf(w) + '" height="' + nf(h) + '" rx="' + nf(r) + '"/></clipPath></defs>';
  s += '<g clip-path="url(#' + clip + ')">';
  const img = '<image x="' + nf(x + dx) + '" y="' + nf(y + dy) + '" width="' + nf(w) + '" height="' + nf(h) + '" preserveAspectRatio="xMidYMid slice" href="' + href + '"/>';
  s += soft ? '<g filter="url(#ilSoft)">' + img + '</g>' : img;
  s += '</g>';
  if (mask) {
    const op = Number(mask.opacity ?? 0.5);
    if (mask.style === 'flat') s += '<rect x="' + nf(x) + '" y="' + nf(y) + '" width="' + nf(w) + '" height="' + nf(h) + '" rx="' + nf(r) + '" fill="' + pal.bg0 + '" opacity="' + op + '"/>';
    else if (mask.style === 'bottom') s += '<rect x="' + nf(x) + '" y="' + nf(y + h * 0.62) + '" width="' + nf(w) + '" height="' + nf(h * 0.38) + '" fill="url(#ilBottom)" opacity="' + Math.max(0.55, op) + '"/>';
    else if (mask.style === 'side') s += '<rect x="' + nf(x) + '" y="' + nf(y) + '" width="' + nf(w) + '" height="' + nf(h) + '" fill="url(#ilSide)" opacity="' + Math.max(0.6, op) + '"/>';
  }
  if (credit) s += txt(x + w - 22, y + h - 18, 'SOURCE · ' + String(credit).replace(/https?:\/\/\S+/g, '').slice(0, 58), { size: 12, family: 'mono', fill: '#FFFFFF', anchor: 'end', opacity: 0.72 });
  return s;
}

function list(items, x, y, pal, max = 4) {
  let s = '';
  (items || []).slice(0, max).forEach((it, i) => {
    const yy = y + i * 64;
    s += txt(x, yy, String(i + 1).padStart(2, '0'), { size: 15, family: 'mono', fill: pal.acc, tracking: 2, opacity: 0.9 });
    s += txt(x + 38, yy, String(it).slice(0, 22), { size: 21, fill: pal.ink, opacity: 0.9 });
    s += '<line x1="' + nf(x) + '" y1="' + nf(yy + 24) + '" x2="' + nf(x + 400) + '" y2="' + nf(yy + 24) + '" stroke="' + pal.ink + '" stroke-width="1" opacity="0.1"/>';
  });
  return s;
}

/** 50/50 分屏：图在一侧，文字在另一侧。 */
export function splitPhotoPage({ title = '', subtitle = '', href, credit = '', items = [], side = 'right', pal = DEFAULT_PAL, mask = { style: 'side' } } = {}) {
  const p = { ...DEFAULT_PAL, ...pal };
  const imgW = W * 0.54;
  const imgX = side === 'right' ? W - imgW : 0;
  const tx = side === 'right' ? 116 : imgW + 106;
  const textW = W - imgW - 220;
  let s = pageOpen() + defs(p) + '<rect width="' + W + '" height="' + H + '" fill="' + p.bg0 + '"/>';
  s += photoFrame({ id: 'split', href, x: imgX, y: 0, w: imgW, h: H, mask, pal: p, credit });
  s += '<rect x="' + nf(side === 'right' ? imgX - 90 : 0) + '" y="0" width="190" height="' + H + '" fill="url(#ilSeam)"/>';
  s += txt(tx, 158, 'IMAGE · ' + (side === 'right' ? 'RIGHT PLATE' : 'LEFT PLATE'), { size: 20, family: 'mono', fill: p.acc, tracking: 5 });
  const size = Math.max(54, Math.min(104, Math.floor(textW / Math.max(5, [...String(title)].length))));
  s += txt(tx, 300, title, { size, fill: p.ink, family: 'serif', weight: 800, tracking: 1 });
  if (subtitle) s += txt(tx, 368, subtitle, { size: 26, fill: p.sub, tracking: 2 });
  s += '<line x1="' + tx + '" y1="410" x2="' + (tx + 132) + '" y2="410" stroke="' + p.acc + '" stroke-width="3"/>';
  s += list(items, tx, 500, p, 4);
  s += '<line x1="' + tx + '" y1="' + (H - 104) + '" x2="' + (W - 120) + '" y2="' + (H - 104) + '" stroke="' + p.sub + '" stroke-opacity="0.25"/>';
  s += txt(tx, H - 62, 'DESIGNED WITH IMAGE ELEMENT KB · v1.0', { size: 14, family: 'mono', fill: p.sub, tracking: 3 });
  return s + '</svg>';
}

/** 满版图 + 侧向安全区；标题是判断句，图上不放长文。 */
export function fullPhotoPage({ title = '', subtitle = '', href, credit = '', pal = DEFAULT_PAL, mask = { style: 'side' }, focus = [0.5, 0.5] } = {}) {
  const p = { ...DEFAULT_PAL, ...pal };
  let s = pageOpen() + defs(p);
  s += '<rect width="' + W + '" height="' + H + '" fill="' + p.bg0 + '"/>';
  s += photoFrame({ id: 'full', href, x: 0, y: 0, w: W, h: H, mask, pal: p, credit, focus });
  s += '<rect x="0" y="0" width="' + nf(W * 0.62) + '" height="' + H + '" fill="url(#ilSide)" opacity="0.94"/>';
  s += txt(120, 150, 'IMAGE ELEMENT · FULL PLATE', { size: 20, family: 'mono', fill: p.acc, tracking: 5 });
  const tLen = Math.max(4, [...String(title)].length);
  const size = Math.max(72, Math.min(136, Math.floor((W * 0.56 - 120) / tLen)));
  s += txt(120, 330, title, { size, fill: p.ink, family: 'serif', weight: 800, tracking: 1 });
  if (subtitle) s += txt(124, 400, subtitle, { size: 28, fill: p.sub, tracking: 2 });
  s += '<line x1="120" y1="444" x2="252" y2="444" stroke="' + p.acc + '" stroke-width="3"/>';
  s += txt(120, H - 78, '证据图必须可追溯：source / license / author / attribution / retrieved_at / original_url', { size: 14, family: 'mono', fill: p.sub, tracking: 1, opacity: 0.8 });
  return s + '</svg>';
}

/** 上缘画带 + 下方信息区。 */
export function bandPhotoPage({ title = '', subtitle = '', href, credit = '', items = [], pal = DEFAULT_PAL, mask = { style: 'bottom' } } = {}) {
  const p = { ...DEFAULT_PAL, ...pal };
  const bh = H * 0.5;
  let s = pageOpen() + defs(p) + '<rect width="' + W + '" height="' + H + '" fill="' + p.bg0 + '"/>';
  s += photoFrame({ id: 'band', href, x: 0, y: 0, w: W, h: bh, mask, pal: p, credit });
  s += '<rect y="' + nf(bh - 42) + '" width="' + W + '" height="42" fill="' + p.bg0 + '" opacity="0.55"/>';
  s += txt(120, 148, 'IMAGE ELEMENT · BAND PLATE', { size: 20, family: 'mono', fill: p.acc, tracking: 5 });
  s += txt(120, 310, title, { size: 96, fill: p.ink, family: 'serif', weight: 800 });
  if (subtitle) s += txt(124, 368, subtitle, { size: 26, fill: p.sub });
  s += list(items, 120, bh + 120, p, 3);
  return s + '</svg>';
}
