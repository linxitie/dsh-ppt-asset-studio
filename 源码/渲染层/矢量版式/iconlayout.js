/**
 * 图标版式渲染（渲染层 · 矢量版式）
 *
 * 只做一件事：把 iconplan 的图标框画成 1920×1080 SVG。
 * 图标是 <g> 包住的 24×24 inner path，文字单独 <text>，便于 pptx 抽文本框。
 * 不导入 v3/atelier，避免循环依赖。
 */
import { ICON_GEOMETRY, ICON_SCENES, styleFor } from '../../审美层/主题配方/iconkb.js';

const W = 1920;
const H = 1080;
const MONO = 'Consolas, "SF Mono", monospace';
const SANS = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
const SERIF = '"Source Han Serif SC", "Songti SC", SimSun, serif';

export const ICON_THEMES = {
  tech: {
    bg0: '#050D19', bg1: '#0B1D35', panel: '#0E2139', panel2: '#122B49',
    ink: '#F2F8FF', sub: '#9FB5D0', acc: '#5B9BFF', acc2: '#2BD4C4',
    line: 'rgba(150,185,225,0.20)', grid: 'rgba(120,160,220,0.09)', dark: true,
  },
  government: {
    bg0: '#06101F', bg1: '#0A1D36', panel: '#0D2340', panel2: '#123052',
    ink: '#F4F7FB', sub: '#A7B7C9', acc: '#D8B36A', acc2: '#5B9BFF',
    line: 'rgba(200,190,170,0.20)', grid: 'rgba(180,170,140,0.08)', dark: true,
  },
  light: {
    bg0: '#F5F8FC', bg1: '#E9F0F8', panel: '#FFFFFF', panel2: '#F3F7FC',
    ink: '#15243A', sub: '#60758D', acc: '#2563EB', acc2: '#0F9E9A',
    line: 'rgba(30,55,90,0.14)', grid: 'rgba(40,80,140,0.07)', dark: false,
  },
  ink: {
    bg0: '#F4EFE4', bg1: '#EAE1D2', panel: '#FCF8EF', panel2: '#F7F0E4',
    ink: '#1B1B18', sub: '#6B6459', acc: '#8C2F2A', acc2: '#3C5A50',
    line: 'rgba(60,50,40,0.18)', grid: 'rgba(80,60,40,0.06)', dark: false,
  },
  warm: {
    bg0: '#FBF3E8', bg1: '#F4E3D0', panel: '#FFFFFF', panel2: '#FDF7EF',
    ink: '#2A211B', sub: '#7A6656', acc: '#D25B3E', acc2: '#2F7D78',
    line: 'rgba(90,60,40,0.15)', grid: 'rgba(140,90,50,0.07)', dark: false,
  },
};

function esc(s = '') { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function lum(hex) {
  const h = String(hex || '#000').replace('#', '');
  if (h.length < 6) return 0.5;
  const c = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function rgba(hex, a) {
  const h = String(hex).replace('#', '');
  if (h.length < 6) return 'rgba(255,255,255,' + a + ')';
  return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')';
}
function tx(x, y, text, o = {}) {
  return '<text x="' + x + '" y="' + y + '" font-family="' + esc(o.family || SANS) + '" font-size="' + (o.size || 20) +
    '" font-weight="' + (o.weight || 400) + '" fill="' + (o.fill || '#FFFFFF') + '"' +
    (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    (o.tracking ? ' letter-spacing="' + o.tracking + '"' : '') +
    (o.opacity != null ? ' opacity="' + o.opacity + '"' : '') +
    ' xml:space="preserve">' + esc(text) + '</text>';
}
function fit(text, base, maxW, min = 20) {
  const n = Math.max(1, [...String(text || '')].length);
  return Math.max(min, Math.min(base, Math.floor(maxW / n / 1.02)));
}
function lineLen(size) { return Math.max(1, Math.floor(1.02 * size)); }

function header(plan, pal) {
  const isCover = plan.layout === 'cover';
  const title = plan.assertion || '页面标题';
  const size = isCover ? 88 : 54;
  const maxW = isCover ? 900 : 1560;
  const startY = isCover ? 360 : 210;
  const out = [];
  const t = [];
  const chars = [...title];
  const per = isCover ? 12 : 24;
  for (let i = 0; i < chars.length && t.length < 2; i += per) t.push(chars.slice(i, i + per).join(''));
  t.forEach((line, i) => out.push(tx(120, startY + i * size * 1.18, line, { size: fit(title, size, maxW, 42), weight: 700, fill: pal.ink })));
  const body = plan.body || '';
  if (body) {
    const by = startY + (t.length - 1) * size * 1.18 + (isCover ? 66 : 56);
    out.push(tx(122, by, body.slice(0, isCover ? 34 : 62), { size: isCover ? 25 : 21, fill: pal.sub }));
    out.push('<rect x="122" y="' + (by + 26) + '" width="78" height="4" fill="' + pal.acc + '"/>');
  }
  return out.join('');
}

function pageBase(plan, pal, opts = {}) {
  const total = opts.total || 1;
  const footer = opts.deck ? '' :
    '<text x="96" y="1026" font-family="' + esc(MONO) + '" font-size="13" letter-spacing="3" fill="' + pal.sub + '" opacity=".72">' +
    esc('ICON SYSTEM / ' + (plan.family || 'IG-01')) + '</text>';
  return '<defs>' +
    '<linearGradient id="ibg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pal.bg0 + '"/><stop offset="1" stop-color="' + pal.bg1 + '"/></linearGradient>' +
    '<linearGradient id="ipanel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + pal.panel2 + '"/><stop offset="1" stop-color="' + pal.panel + '"/></linearGradient>' +
    '<pattern id="igrid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M 48 0 L 0 0 0 48" fill="none" stroke="' + pal.grid + '" stroke-width="1"/></pattern>' +
    '<radialGradient id="ihalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + pal.acc + '" stop-opacity=".13"/><stop offset="1" stop-color="' + pal.acc + '" stop-opacity="0"/></radialGradient>' +
    '<filter id="ish" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="#02060C" flood-opacity="' + (pal.dark ? 0.4 : 0.14) + '"/></filter>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#ibg)"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#igrid)" opacity="' + (pal.dark ? 0.9 : 0.8) + '"/>' +
    (pal.dark ? '<rect x="980" y="-160" width="1080" height="920" fill="url(#ihalo)"/>' : '') +
    '<rect x="0" y="0" width="' + W + '" height="5" fill="' + pal.acc + '"/>' +
    '<text x="96" y="94" font-family="' + esc(MONO) + '" font-size="16" letter-spacing="5" fill="' + pal.acc + '">' + esc(plan.kicker || 'ICON SYSTEM') + '</text>' +
    '<rect x="96" y="110" width="52" height="3" fill="' + pal.acc + '"/>' +
    '<text x="1824" y="94" font-family="' + esc(MONO) + '" font-size="14" letter-spacing="2" fill="' + pal.sub + '" text-anchor="end">' + esc('FIG. ' + String(plan.page).padStart(2, '0') + ' / ' + total) + '</text>' +
    footer +
    '<text x="1824" y="1026" font-family="' + esc(MONO) + '" font-size="14" letter-spacing="2" fill="' + pal.sub + '" text-anchor="end">' + esc(String(plan.page).padStart(2, '0')) + '</text>';
}

/** 画一个图标本体；viewBox 可能是 24 或 256，按尺寸等比缩放。 */
function iconBody(ic, x, y, size, color) {
  if (!ic.inner) {
    return '<circle cx="' + (x + size / 2) + '" cy="' + (y + size / 2) + '" r="' + (size * 0.28) + '" fill="none" stroke="' + color + '" stroke-width="' + Math.max(1.5, size * 0.06) + '"/>' +
      '<circle cx="' + (x + size / 2) + '" cy="' + (y + size / 2) + '" r="' + (size * 0.06) + '" fill="' + color + '"/>';
  }
  const vb = String(ic.viewBox || '0 0 24 24').split(/\s+/).map(Number);
  const vw = vb[2] || 24, vh = vb[3] || 24;
  const k = size / Math.max(vw, vh);
  return '<g transform="translate(' + (x + (size - vw * k) / 2) + ' ' + (y + (size - vh * k) / 2) + ') scale(' + k.toFixed(4) + ')" fill="' + color + '" stroke="' + color + '">' + ic.inner + '</g>';
}

function iconTile(ic, pal, shape = 'rounded') {
  const b = ic.box;
  const pad = 20;
  const x = b.x - pad, y = b.y - pad, s = b.w + pad * 2;
  const accent = ic.role === 'data' || ic.role === 'emphasis';
  const color = accent && pal.acc2 ? pal.acc2 : pal.acc;
  const tileFill = pal.dark ? rgba(color, accent ? 0.16 : 0.10) : rgba(color, accent ? 0.12 : 0.08);
  const stroke = rgba(color, 0.28);
  let out = '';
  if (shape === 'circle') {
    out += '<circle cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" r="' + (s / 2) + '" fill="' + tileFill + '" stroke="' + stroke + '" stroke-width="1"/>';
    out += '<circle cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" r="' + (s / 2 - 7) + '" fill="none" stroke="' + rgba(color, 0.12) + '" stroke-width="1" stroke-dasharray="3 7"/>';
  } else {
    out += '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="16" fill="' + tileFill + '" stroke="' + stroke + '" stroke-width="1"/>';
    out += '<rect x="' + (x + 10) + '" y="' + (y + 10) + '" width="' + (s - 20) + '" height="1" fill="' + rgba('#FFFFFF', 0.14) + '"/>';
  }
  out += iconBody(ic, b.x, b.y, b.w, color);
  ic._color = color;
  ic._bg = pal.panel;
  ic.contrast = +contrast(color, pal.panel).toFixed(2);
  return out;
}

function wrapLines(text, maxChars, maxLines = 2) {
  const chars = [...String(text || '')];
  const lines = [];
  for (let i = 0; i < chars.length && lines.length < maxLines; i += maxChars) {
    let line = chars.slice(i, i + maxChars).join('');
    if (i + maxChars < chars.length && lines.length === maxLines - 1) line = line.slice(0, -1) + '…';
    lines.push(line);
  }
  return lines.length ? lines : [''];
}

function drawGrid(plan, pal) {
  const c = plan.cards;
  const out = [];
  const cols = c.cols;
  plan.icons.forEach((ic, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = c.x0 + col * (c.w + c.gap), y = c.y0 + row * (c.h + c.gap);
    out.push('<rect x="' + x + '" y="' + y + '" width="' + c.w + '" height="' + c.h + '" rx="20" fill="url(#ipanel)" stroke="' + pal.line + '" stroke-width="1" filter="url(#ish)"/>');
    out.push('<rect x="' + x + '" y="' + y + '" width="' + c.w + '" height="5" rx="2.5" fill="' + pal.acc + '" opacity="' + (i === 0 ? 0.95 : 0.35) + '"/>');
    out.push(iconTile(ic, pal, 'rounded'));
    const labelX = x + 42 + 64 + 34;
    const labelY = y + 90;
    out.push(tx(labelX, labelY, ic.label, { size: fit(ic.label, c.cols === 2 ? 34 : 28, c.w - 190, 18), weight: 700, fill: pal.ink }));
    const detail = ic.detail || '';
    if (detail) {
      wrapLines(detail, c.cols === 2 ? 24 : 15, 2).forEach((line, k) => out.push(tx(labelX, labelY + 36 + k * 26, line, { size: 15, fill: pal.sub })));
    }
    out.push('<text x="' + (x + c.w - 34) + '" y="' + (y + c.h - 30) + '" text-anchor="end" font-family="' + esc(MONO) + '" font-size="96" font-weight="700" fill="' + pal.acc + '" opacity=".06">' + String(i + 1).padStart(2, '0') + '</text>');
    out.push('<text x="' + (x + 42) + '" y="' + (y + c.h - 26) + '" font-family="' + esc(MONO) + '" font-size="12" letter-spacing="3" fill="' + pal.sub + '" opacity=".55">' + String(i + 1).padStart(2, '0') + ' / ' + String(plan.icons.length).padStart(2, '0') + '</text>');
  });
  return out.join('');
}

function drawProcess(plan, pal) {
  const st = plan.steps;
  const out = [];
  const cy = st.y;
  const first = st.x0 + st.step / 2, last = st.x0 + st.step * (st.n - 0.5);
  out.push('<line x1="' + first + '" y1="' + cy + '" x2="' + last + '" y2="' + cy + '" stroke="' + pal.line + '" stroke-width="2" stroke-dasharray="4 10"/>');
  plan.icons.forEach((ic, i) => {
    const cx = st.x0 + st.step * (i + 0.5);
    out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (st.circle / 2 + 8) + '" fill="none" stroke="' + rgba(pal.acc, 0.16) + '" stroke-width="1"/>');
    out.push(tx(cx, cy - st.circle / 2 - 24, String(i + 1).padStart(2, '0'), { size: 13, fill: pal.acc, anchor: 'middle', family: MONO, tracking: 2 }));
    out.push(iconTile(ic, pal, 'circle'));
    out.push(tx(cx, st.labelY, ic.label, { size: fit(ic.label, 24, st.step - 24, 16), weight: 700, fill: pal.ink, anchor: 'middle' }));
    if (ic.detail) {
      wrapLines(ic.detail, 11, 2).forEach((line, k) => out.push(tx(cx, st.detailY + k * 24, line, { size: 15, fill: pal.sub, anchor: 'middle' })));
    }
  });
  // 底部进度尺：把“几步、走到哪”变成可读结构，而不是让下半页空着。
  out.push('<line x1="130" y1="856" x2="1790" y2="856" stroke="' + pal.line + '" stroke-width="1"/>');
  for (let i = 0; i < st.n; i++) {
    const x = st.x0 + st.step * (i + 0.5);
    out.push('<line x1="' + x + '" y1="848" x2="' + x + '" y2="864" stroke="' + rgba(pal.acc, 0.55) + '" stroke-width="2"/>');
  }
  out.push(tx(130, 900, 'PROCESS · ' + String(st.n).padStart(2, '0') + ' STEPS', { size: 13, fill: pal.sub, family: MONO, tracking: 4 }));
  out.push(tx(1790, 900, 'FROM INPUT TO CLOSED LOOP', { size: 13, fill: pal.sub, family: MONO, tracking: 2, anchor: 'end' }));
  // 方向箭头放在节点之间，而不是压在线段正中。
  for (let i = 1; i < st.n; i++) {
    const x = st.x0 + st.step * i;
    out.push('<path d="M ' + (x - 7) + ' ' + (cy - 6) + ' L ' + x + ' ' + cy + ' L ' + (x - 7) + ' ' + (cy + 6) + '" fill="none" stroke="' + rgba(pal.acc, 0.55) + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>');
  }
  return out.join('');
}

function drawMetrics(plan, pal) {
  const out = [];
  (plan.metrics || []).forEach((m, i) => {
    const x = m.x;
    const ic = plan.icons[i];
    if (ic) out.push(iconTile(ic, pal, 'rounded'));
    out.push(tx(x, 508, m.value || '—', { size: fit(m.value || '—', 92, 470, 58), weight: 700, fill: i === 0 ? pal.acc : pal.ink }));
    out.push(tx(x, 548, m.label || '', { size: 20, fill: pal.ink }));
    out.push(tx(x, 582, m.detail || '', { size: 15, fill: pal.sub }));
    out.push('<rect x="' + x + '" y="' + 610 + '" width="' + 470 + '" height="1" fill="' + pal.line + '"/>');
  });
  const note = (plan.data && plan.data.note) || '图标承担单位与象形计数；没有单位图例时，图标只做标记，不放大单个图标。';
  out.push('<line x1="120" y1="852" x2="1790" y2="852" stroke="' + pal.line + '" stroke-width="1"/>');
  out.push(tx(120, 892, 'METRICS · ' + String((plan.metrics || []).length).padStart(2, '0'), { size: 13, fill: pal.sub, family: MONO, tracking: 4 }));
  out.push(tx(120, 938, note, { size: 15, fill: pal.sub }));
  out.push('<text x="1760" y="990" text-anchor="end" font-family="' + esc(MONO) + '" font-size="150" font-weight="700" fill="' + pal.acc + '" opacity=".05">03</text>');
  return out.join('');
}

function drawCompare(plan, pal) {
  const out = [];
  const cols = plan.compare.cols;
  const titles = [plan.compare.leftTitle || 'A · 现状 / 约束', plan.compare.rightTitle || 'B · 目标 / 做法'];
  cols.forEach((col, ci) => {
    out.push('<rect x="' + col.x + '" y="318" width="' + col.w + '" height="520" rx="20" fill="url(#ipanel)" stroke="' + pal.line + '" stroke-width="1" filter="url(#ish)"/>');
    out.push(tx(col.x + 40, 360, titles[ci], { size: 17, weight: 700, fill: ci === 0 ? pal.sub : pal.acc, family: MONO, tracking: 2 }));
    out.push('<line x1="' + (col.x + 40) + '" y1="392" x2="' + (col.x + col.w - 40) + '" y2="392" stroke="' + pal.line + '" stroke-width="1"/>');
  });
  plan.icons.forEach((ic) => {
    const col = ic.slot && ic.slot.startsWith('right') ? cols[1] : cols[0];
    out.push(iconTile(ic, pal, 'rounded'));
    const labelX = ic.box.x + ic.box.w + 30;
    out.push(tx(labelX, ic.box.y + 32, ic.label, { size: fit(ic.label, 26, col.w - 150, 18), weight: 700, fill: pal.ink }));
    if (ic.detail) out.push(tx(labelX, ic.box.y + 60, ic.detail.slice(0, 26), { size: 15, fill: pal.sub }));
  });
  out.push('<circle cx="960" cy="580" r="40" fill="' + (pal.dark ? pal.bg1 : pal.panel) + '" stroke="' + pal.line + '" stroke-width="1"/>');
  out.push(tx(960, 588, 'VS', { size: 18, weight: 700, fill: pal.acc, anchor: 'middle', family: MONO, tracking: 2 }));
  return out.join('');
}

function drawCover(plan, pal) {
  const out = [];
  const o = plan.orbit;
  if (o) {
    out.push('<circle cx="' + o.cx + '" cy="' + o.cy + '" r="' + (o.R + 92) + '" fill="none" stroke="' + rgba(pal.acc, 0.10) + '" stroke-width="1"/>');
    out.push('<circle cx="' + o.cx + '" cy="' + o.cy + '" r="' + o.R + '" fill="none" stroke="' + rgba(pal.acc, 0.30) + '" stroke-width="1.2" stroke-dasharray="5 9"/>');
    out.push('<circle cx="' + o.cx + '" cy="' + o.cy + '" r="' + 136 + '" fill="none" stroke="' + rgba(pal.acc, 0.16) + '" stroke-width="1"/>');
    out.push('<circle cx="' + o.cx + '" cy="' + o.cy + '" r="4" fill="' + pal.acc + '"/>');
    out.push(tx(o.cx, o.cy + 54, plan.coreLabel || 'ICON', { size: 13, fill: pal.sub, anchor: 'middle', family: MONO, tracking: 5 }));
  }
  plan.icons.forEach((ic) => {
    out.push(iconTile(ic, pal, 'circle'));
    // 标签放在节点外侧，避免压住环线；上/下节点用不同基线。
    const cx = ic.box.x + ic.box.w / 2;
    const below = ic.box.y > (o ? o.cy : 540);
    const ly = below ? ic.box.y + ic.box.h + 58 : ic.box.y - 48;
    out.push(tx(cx, ly, ic.label, { size: fit(ic.label, 18, 190, 13), fill: pal.ink, anchor: 'middle', weight: 700 }));
  });
  // 封面左下信息：不写假数据，只写系统与年份。
  out.push(tx(122, 748, 'ICON SYSTEM / 2026', { size: 13, fill: pal.sub, family: MONO, tracking: 4 }));
  out.push('<line x1="122" y1="780" x2="430" y2="780" stroke="' + pal.line + '" stroke-width="1"/>');
  out.push(tx(122, 820, plan.familyName || plan.family, { size: 13, fill: pal.sub, family: MONO, tracking: 2 }));
  return out.join('');
}

function drawClosing(plan, pal) {
  const out = [];
  out.push(tx(960, 160, 'CLOSING', { size: 14, fill: pal.acc, anchor: 'middle', family: MONO, tracking: 7 }));
  if (plan.icons[0]) {
    out.push('<circle cx="960" cy="286" r="74" fill="none" stroke="' + rgba(pal.acc, 0.28) + '" stroke-width="1" stroke-dasharray="4 8"/>');
    out.push(iconTile(plan.icons[0], pal, 'circle'));
  }
  out.push(tx(960, 560, plan.assertion || '谢谢', { size: fit(plan.assertion || '谢谢', 82, 1200, 56), weight: 700, fill: pal.ink, anchor: 'middle' }));
  out.push(tx(960, 610, plan.body || '把判断说清楚，再谈做法', { size: 22, fill: pal.sub, anchor: 'middle' }));
  out.push('<rect x="850" y="656" width="220" height="3" fill="' + pal.acc + '"/>');
  out.push(tx(960, 720, 'ICON SYSTEM · ' + (plan.family || 'IG-01'), { size: 12, fill: pal.sub, anchor: 'middle', family: MONO, tracking: 3 }));
  return out.join('');
}

export function renderIconPage(plan, opts = {}) {
  const pal = { ...(ICON_THEMES[opts.theme || plan.scene] || ICON_THEMES.tech), ...(opts.palette || {}) };
  const out = [pageBase(plan, pal, opts)];
  if (plan.layout === 'cover') {
    out.push(header(plan, pal));
    out.push(drawCover(plan, pal));
  } else if (plan.layout === 'closing') {
    out.push(drawClosing(plan, pal));
  } else {
    out.push(header(plan, pal));
    if (plan.layout === 'grid') out.push(drawGrid(plan, pal));
    else if (plan.layout === 'process') out.push(drawProcess(plan, pal));
    else if (plan.layout === 'metrics') out.push(drawMetrics(plan, pal));
    else if (plan.layout === 'compare') out.push(drawCompare(plan, pal));
    else if (plan.layout === 'section') {
      out.push(drawTopRows(plan, pal));
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">' + out.join('') + '</svg>';
}

function drawTopRows(plan, pal) {
  const out = [];
  plan.icons.forEach((ic, i) => {
    const y = ic.box.y;
    out.push(iconTile(ic, pal, 'rounded'));
    out.push(tx(ic.box.x + ic.box.w + 36, y + 34, ic.label, { size: 28, weight: 700, fill: pal.ink }));
    if (ic.detail) out.push(tx(ic.box.x + ic.box.w + 36, y + 62, ic.detail, { size: 16, fill: pal.sub }));
  });
  return out.join('');
}

/** 取完图标后的二次审计：补上 inner 缺失与对比度。 */
export function auditIconRender(plan, theme) {
  const pal = { ...(ICON_THEMES[theme || plan.scene] || ICON_THEMES.tech) };
  const errors = []; const warnings = [];
  for (const ic of plan.icons || []) {
    if (!ic.inner) warnings.push({ code: 'IQ-FT-01', message: '图标未取到路径，已回退几何符号：' + (ic.label || ic.id) });
    const c = ic.contrast != null ? ic.contrast : +(contrast(pal.acc, pal.panel).toFixed(2));
    if (c < 3) errors.push({ code: 'IQ-EN-02', message: '图标对比度低于 3:1：' + (ic.label || ic.id) });
    if (!ic.license || !ic.license.license_family) errors.push({ code: 'IQ-LC-01', message: '图标许可字段不完整：' + (ic.label || ic.id) });
  }
  return { errors, warnings };
}

export function iconPageToText(plan) {
  return [plan.assertion, plan.body, ...(plan.icons || []).flatMap((i) => [i.label, i.detail])].filter(Boolean).join(' / ');
}