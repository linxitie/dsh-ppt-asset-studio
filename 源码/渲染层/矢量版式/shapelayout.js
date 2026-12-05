/**
 * 形状版式渲染（渲染层 · 矢量版式）
 *
 * 只做一件事：把 shapeplan 的几何框画成 1920×1080 SVG。
 * 文字单独成 <text>，便于导出 .pptx 时抽成可编辑文本框。
 * 不导入 v3/atelier，避免和 cards→v3cards 形成循环。
 */

const W = 1920;
const H = 1080;
const S = 144; // 1in = 144px（13.333in × 144 = 1920）

export const SHAPE_THEMES = {
  tech: {
    bg0: '#081426', bg1: '#10233D', panel: '#132844', panel2: '#183352',
    ink: '#F4F8FF', sub: '#9FB3CC', acc: '#3E8BFF', acc2: '#22D3C5',
    line: 'rgba(160,190,230,0.22)', grid: 'rgba(120,160,220,0.10)',
  },
  light: {
    bg0: '#EEF3F8', bg1: '#E3ECF6', panel: '#FFFFFF', panel2: '#F5F8FC',
    ink: '#16243A', sub: '#5E7189', acc: '#2563EB', acc2: '#0F9E9A',
    line: 'rgba(30,55,90,0.14)', grid: 'rgba(30,70,130,0.08)',
  },
  ink: {
    bg0: '#F2EDE3', bg1: '#E9E0D1', panel: '#FBF7EE', panel2: '#F6EFE2',
    ink: '#1C1C1A', sub: '#6B6459', acc: '#8C2F2A', acc2: '#3C5A50',
    line: 'rgba(60,50,40,0.18)', grid: 'rgba(80,60,40,0.07)',
  },
  warm: {
    bg0: '#FBF2E7', bg1: '#F6E5D2', panel: '#FFFFFF', panel2: '#FDF7EF',
    ink: '#2A211B', sub: '#7A6656', acc: '#D25B3E', acc2: '#2F7D78',
    line: 'rgba(90,60,40,0.16)', grid: 'rgba(140,90,50,0.08)',
  },
  gold: {
    bg0: '#140D09', bg1: '#241610', panel: '#2A1B13', panel2: '#352218',
    ink: '#F7EDDC', sub: '#C9B08A', acc: '#D8A24A', acc2: '#9C3B32',
    line: 'rgba(220,190,140,0.20)', grid: 'rgba(210,170,110,0.08)',
  },
};

function esc(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function px(v) { return +(Number(v || 0) * S).toFixed(1); }
function lum(hex = '#000') {
  const h = String(hex).replace('#', '');
  if (h.length < 6) return 0.5;
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function mix(a, b, t) {
  const A = String(a).replace('#', ''), B = String(b).replace('#', '');
  if (A.length < 6 || B.length < 6) return b;
  const ch = (i) => Math.round(parseInt(A.slice(i, i + 2), 16) * (1 - t) + parseInt(B.slice(i, i + 2), 16) * t);
  return '#' + [0, 2, 4].map((i) => ch(i).toString(16).padStart(2, '0')).join('');
}
function rgba(hex, a) {
  const h = String(hex).replace('#', '');
  if (h.length < 6) return 'rgba(255,255,255,' + a + ')';
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}
function tx(x, y, text, o = {}) {
  const size = o.size || 20;
  return '<text x="' + x + '" y="' + y + '" font-family="' + esc(o.family || 'Microsoft YaHei, PingFang SC, Noto Sans SC, sans-serif') +
    '" font-size="' + size + '" font-weight="' + (o.weight || 400) + '" fill="' + (o.fill || '#FFFFFF') + '"' +
    (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    (o.tracking ? ' letter-spacing="' + o.tracking + '"' : '') +
    (o.opacity != null ? ' opacity="' + o.opacity + '"' : '') +
    ' xml:space="preserve">' + esc(text) + '</text>';
}
function fit(text, base, maxW, min = 44) {
  const len = Math.max(1, [...String(text || '')].length);
  return Math.max(min, Math.min(base, Math.floor(maxW / len / 1.02)));
}
function wrap(text, perLine, maxLines = 2) {
  const chars = [...String(text || '')];
  const lines = [];
  for (let i = 0; i < chars.length && lines.length < maxLines; i += perLine) {
    let line = chars.slice(i, i + perLine).join('');
    if (i + perLine < chars.length && lines.length === maxLines - 1) line = line.slice(0, -1) + '…';
    lines.push(line);
  }
  return lines.length ? lines : [''];
}
function geom(s) {
  const g = s.geometry || {};
  return { x: px(g.left), y: px(g.top), w: px(g.width), h: px(g.height) };
}
function fillOf(key, pal) {
  if (key === 'accent') return pal.acc;
  if (key === 'accent2') return pal.acc2;
  if (key === 'bg0') return pal.bg0;
  if (key === 'panel2') return pal.panel2;
  return pal.panel;
}
function textColor(shape, pal) {
  return shape.fill === 'accent' ? (lum(pal.acc) > 0.62 ? pal.bg0 : '#FFFFFF') : pal.ink;
}
function detailColor(shape, pal) {
  return shape.fill === 'accent' ? (lum(pal.acc) > 0.62 ? rgba(pal.bg0, 0.78) : 'rgba(255,255,255,0.82)') : pal.sub;
}

function defs(pal, theme) {
  return '<defs>' +
    '<linearGradient id="bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pal.bg0 + '"/><stop offset="1" stop-color="' + pal.bg1 + '"/></linearGradient>' +
    '<linearGradient id="panelG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(pal.panel, '#FFFFFF', 0.05) + '"/><stop offset="1" stop-color="' + pal.panel + '"/></linearGradient>' +
    '<linearGradient id="accG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + mix(pal.acc, '#FFFFFF', 0.18) + '"/><stop offset="1" stop-color="' + pal.acc + '"/></linearGradient>' +
    '<radialGradient id="glowG" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="' + rgba(pal.acc, 0.62) + '"/><stop offset="0.55" stop-color="' + rgba(pal.acc, 0.20) + '"/><stop offset="1" stop-color="' + rgba(pal.acc, 0) + '"/></radialGradient>' +
    '<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#050B14" flood-opacity="0.34"/></filter>' +
    '<filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="26" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse"><path d="M 56 0 L 0 0 0 56" fill="none" stroke="' + pal.grid + '" stroke-width="1"/></pattern>' +
    '<pattern id="dots" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.5" fill="' + pal.grid + '"/></pattern>' +
    '</defs>';
}

function pageBase(pal, plan, opts = {}) {
  const dark = lum(pal.bg0) < 0.45;
  const deck = opts.deck === true;
  return '<rect width="' + W + '" height="' + H + '" fill="url(#bgG)"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#grid)" opacity="' + (dark ? 0.9 : 0.8) + '"/>' +
    (dark ? '<ellipse cx="' + (W * 0.84) + '" cy="' + (H * 0.18) + '" rx="560" ry="420" fill="url(#glowG)" opacity="0.28"/>' : '') +
    '<rect x="0" y="0" width="' + W + '" height="6" fill="' + pal.acc + '" opacity="0.9"/>' +
    '<text x="96" y="96" font-family="Consolas, monospace" font-size="17" letter-spacing="4" fill="' + pal.acc + '">' + esc(plan.kicker || ('SHAPE · ' + String(plan.shape_role || 'STRUCTURAL').toUpperCase())) + '</text>' +
    '<rect x="96" y="112" width="58" height="3" fill="' + pal.acc + '"/>' +
    '<text x="1824" y="96" font-family="Consolas, monospace" font-size="15" letter-spacing="2" fill="' + pal.sub + '" text-anchor="end">' + esc('FIG. ' + String(plan.page).padStart(2, '0') + ' / ' + (opts.total || 1)) + '</text>' +
    (deck ? '' : '<text x="96" y="1030" font-family="Consolas, monospace" font-size="14" letter-spacing="3" fill="' + pal.sub + '">' + esc('SHAPE DESIGN / ' + (plan.shape_family || 'SH-01')) + '</text>') +
    '<text x="1824" y="1030" font-family="Consolas, monospace" font-size="14" letter-spacing="3" fill="' + pal.sub + '" text-anchor="end">' + esc(String(plan.page).padStart(2, '0')) + '</text>';
}

function header(plan, pal, opts = {}) {
  const title = plan.assertion || '页面标题';
  const isCover = plan.layout === 'cover';
  const base = isCover ? 96 : 58;
  const size = fit(title, base, isCover ? 820 : 1520, isCover ? 58 : 42);
  const lines = title.length > (isCover ? 10 : 22) ? wrap(title, isCover ? 9 : 20, 2) : [title];
  const startY = isCover ? 310 : 218;
  const out = [];
  const manyPoints = (plan.points || []).length > 1;
  const sub = isCover ? '关系先行 · 坐标交给引擎' : (manyPoints ? '' : String(plan.body || ''));
  if (isCover) {
    out.push(tx(120, 208, plan.relation ? 'RELATION · ' + String(plan.relation).toUpperCase() : 'SHAPE SYSTEM', { size: 16, fill: pal.acc, tracking: 5, family: 'Consolas, monospace' }));
  }
  lines.forEach((line, i) => {
    out.push(tx(120, startY + i * (size * 1.16), line, { size, weight: 700, fill: pal.ink }));
  });
  if (sub) {
    const sy = startY + (lines.length - 1) * size * 1.16 + 62;
    const subLines = wrap(sub, isCover ? 22 : 48, 1);
    out.push(tx(122, sy, subLines[0], { size: isCover ? 24 : 20, fill: pal.sub }));
    out.push('<rect x="122" y="' + (sy + 26) + '" width="86" height="4" fill="' + pal.acc + '"/>');
  }
  return out.join('');
}

function rounded(x, y, w, h, r, fill, stroke, sw = 1.4, extra = '') {
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"' +
    (stroke ? ' stroke="' + stroke + '" stroke-width="' + sw + '"' : '') + (extra ? ' ' + extra : '') + '/>';
}

function drawCard(s, pal, layout, idx) {
  const g = geom(s);
  const accent = s.fill === 'accent';
  const fill = accent ? 'url(#accG)' : 'url(#panelG)';
  const stroke = accent ? 'none' : pal.line;
  const rad = layout === 'cover' ? 0 : 18;
  const out = [];
  out.push(rounded(g.x, g.y, g.w, g.h, rad, fill, stroke, 1.2, 'filter="url(#sh)"'));
  if (!accent) out.push('<rect x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="6" rx="3" fill="' + pal.acc + '" opacity="0.92"/>');
  if (layout === 'cover') return out.join('');
  const t = s.text || {};
  const isMetrics = layout === 'metrics';
  const isSteps = layout === 'steps';
  const isCycle = layout === 'cycle';
  const pad = isSteps || isCycle ? 24 : 38;
  const noSize = isMetrics ? 0 : 15;
  if (s.role !== 'connector' && s.role !== 'decoration') {
    if (noSize) out.push(tx(g.x + pad, g.y + (isSteps ? 54 : 58), t.no || String(idx + 1).padStart(2, '0'), { size: noSize, fill: accent ? 'rgba(255,255,255,0.78)' : pal.acc, tracking: 2, family: 'Consolas, monospace' }));
    if (!isMetrics && !isSteps && !isCycle && g.h > 1.6 * S) {
      out.push(tx(g.x + g.w - pad - 8, g.y + g.h - 34, String(idx + 1).padStart(2, '0'), { size: 150, fill: accent ? rgba('#FFFFFF', 0.12) : rgba(pal.acc, 0.13), anchor: 'end', weight: 700 }));
    }
    if (!isMetrics && !t.detail && g.h > 1.6 * S) {
      out.push(tx(g.x + pad, g.y + 150, 'KEY POINT', { size: 11, fill: accent ? rgba('#FFFFFF', 0.55) : pal.acc, tracking: 3, family: 'Consolas, monospace' }));
      for (let k = 0; k < 3; k++) out.push('<rect x="' + (g.x + pad) + '" y="' + (g.y + 182 + k * 24) + '" width="' + (g.w - pad * 2 - k * 36) + '" height="1" fill="' + (accent ? rgba('#FFFFFF', 0.22) : pal.line) + '"/>');
    }
    if (isMetrics) {
      out.push(tx(g.x + pad, g.y + 142, t.label || '', { size: fit(t.label || '', 60, g.w - pad * 2, 34), weight: 700, fill: textColor(s, pal) }));
      out.push(tx(g.x + pad, g.y + 188, t.detail || '', { size: 18, fill: detailColor(s, pal) }));
      out.push('<rect x="' + (g.x + pad) + '" y="' + (g.y + 226) + '" width="56" height="4" fill="' + (accent ? 'rgba(255,255,255,.7)' : pal.acc2) + '"/>');
    } else {
      const lh = isSteps ? 34 : isCycle ? 30 : 46;
      const labelSize = isSteps ? 27 : isCycle ? 23 : 33;
      // 无多段正文时，卡片只有标题与一句注解：把文字块放到卡片纵向中段，避免顶部堆字、下半整片空。
      const labelY = isSteps ? 108 : isCycle ? 106 : Math.round(g.h * 0.46);
      out.push(tx(g.x + pad, g.y + labelY, t.label || '', { size: Math.min(labelSize, fit(t.label || '', labelSize, g.w - pad * 2, 18)), weight: 700, fill: textColor(s, pal) }));
      const detail = t.detail || '';
      if (detail) {
        const lines = wrap(detail, isSteps ? 12 : isCycle ? 11 : 19, isSteps || isCycle ? 2 : 3);
        lines.forEach((line, i) => out.push(tx(g.x + pad, g.y + labelY + (isSteps ? 50 : isCycle ? 44 : 56) + i * lh, line, { size: isSteps || isCycle ? 15 : 19, fill: detailColor(s, pal) })));
      }
    }
  }
  return out.join('');
}

function drawCoverShape(s, pal) {
  const g = geom(s);
  const out = [];
  if (s.preset === 'ring') {
    out.push('<circle cx="' + (g.x + g.w / 2) + '" cy="' + (g.y + g.h / 2) + '" r="' + (g.w / 2) + '" fill="none" stroke="' + pal.acc + '" stroke-width="2.2" opacity="0.62"/>');
    out.push('<circle cx="' + (g.x + g.w / 2) + '" cy="' + (g.y + g.h / 2) + '" r="' + (g.w / 2 - 26) + '" fill="none" stroke="' + pal.acc + '" stroke-width="1" stroke-dasharray="5 11" opacity="0.34"/>');
  } else if (s.preset === 'circle') {
    out.push('<circle cx="' + (g.x + g.w / 2) + '" cy="' + (g.y + g.h / 2) + '" r="' + (g.w / 2) + '" fill="url(#accG)" filter="url(#glow)"/>');
    out.push('<circle cx="' + (g.x + g.w / 2 - 30) + '" cy="' + (g.y + g.h / 2 - 34) + '" r="' + (g.w * 0.19) + '" fill="' + rgba('#FFFFFF', 0.18) + '"/>');
  } else if (s.preset === 'diamond') {
    const cx = g.x + g.w / 2, cy = g.y + g.h / 2;
    out.push('<polygon points="' + cx + ',' + (cy - g.h / 2) + ' ' + (cx + g.w / 2) + ',' + cy + ' ' + cx + ',' + (cy + g.h / 2) + ' ' + (cx - g.w / 2) + ',' + cy + '" fill="none" stroke="' + pal.acc2 + '" stroke-width="1.4" opacity=".8"/>');
  } else if (s.preset === 'plate') {
    out.push('<rect x="' + (g.x + 8) + '" y="' + (g.y + 10) + '" width="' + g.w + '" height="' + g.h + '" rx="14" fill="' + rgba(pal.acc, 0.08) + '"/>');
    out.push(rounded(g.x, g.y, g.w, g.h, 14, fillOf(s.fill, pal), s.line === 'none' ? null : pal.line, 1.1, 'filter="url(#sh)"'));
    out.push('<rect x="' + (g.x + 16) + '" y="' + (g.y + 13) + '" width="3" height="' + (g.h - 26) + '" fill="' + pal.acc + '"/>');
    if (s.text && s.text.label) out.push(tx(g.x + 32, g.y + g.h / 2 + 5, s.text.label, { size: 15, fill: pal.ink, tracking: 2, family: 'Consolas, monospace' }));
    if (s.text && s.text.detail) out.push(tx(g.x + g.w - 20, g.y + g.h / 2 + 5, s.text.detail, { size: 15, fill: pal.sub, anchor: 'end' }));
  } else if (s.preset === 'rect' || s.preset === 'roundRect') {
    const r = s.preset === 'roundRect' ? 22 : 0;
    out.push(rounded(g.x, g.y, g.w, g.h, r, fillOf(s.fill, pal), s.line === 'none' ? null : pal.line, 1.2, s.effects === 'FX-01' ? 'filter="url(#sh)"' : ''));
    if (s.preset === 'roundRect') out.push('<rect x="' + (g.x + 26) + '" y="' + (g.y + 24) + '" width="' + (g.w - 52) + '" height="2" fill="' + rgba('#FFFFFF', 0.24) + '"/>');
  }
  return out.join('');
}

function drawShape(s, pal, layout, idx) {
  if (layout === 'cover') return drawCoverShape(s, pal);
  const g = geom(s);
  if (s.preset === 'ring') {
    return '<circle cx="' + (g.x + g.w / 2) + '" cy="' + (g.y + g.h / 2) + '" r="' + (g.w / 2) + '" fill="none" stroke="' + pal.acc + '" stroke-width="2.4" opacity="0.46"/>' +
      '<circle cx="' + (g.x + g.w / 2) + '" cy="' + (g.y + g.h / 2) + '" r="' + (g.w / 2 - 28) + '" fill="none" stroke="' + pal.acc + '" stroke-width="1" stroke-dasharray="4 12" opacity="0.32"/>';
  }
  if (s.preset === 'diamond') {
    const cx = g.x + g.w / 2, cy = g.y + g.h / 2;
    return '<polygon points="' + cx + ',' + (cy - g.h / 2) + ' ' + (cx + g.w / 2) + ',' + cy + ' ' + cx + ',' + (cy + g.h / 2) + ' ' + (cx - g.w / 2) + ',' + cy + '" fill="' + pal.bg0 + '" stroke="' + pal.acc + '" stroke-width="2"/>';
  }
  if (s.preset === 'arrow' || s.role === 'connector') {
    const y = g.y + g.h / 2;
    return '<line x1="' + g.x + '" y1="' + y + '" x2="' + (g.x + g.w - 8) + '" y2="' + y + '" stroke="' + pal.acc + '" stroke-width="2.2" opacity="0.72"/>' +
      '<path d="M ' + (g.x + g.w - 14) + ' ' + (y - 7) + ' L ' + (g.x + g.w) + ' ' + y + ' L ' + (g.x + g.w - 14) + ' ' + (y + 7) + '" fill="none" stroke="' + pal.acc + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  if (s.preset === 'cutCorner') {
    const c = 44;
    const d = 'M ' + g.x + ' ' + g.y + ' L ' + (g.x + g.w - c) + ' ' + g.y + ' L ' + (g.x + g.w) + ' ' + (g.y + c) + ' L ' + (g.x + g.w) + ' ' + (g.y + g.h) + ' L ' + g.x + ' ' + (g.y + g.h) + ' Z';
    const fill = s.fill === 'accent' ? 'url(#accG)' : 'url(#panelG)';
    const t = s.text || {};
    const tc = s.fill === 'accent' ? (lum(pal.acc) > 0.62 ? pal.bg0 : '#FFFFFF') : pal.ink;
    const dc = s.fill === 'accent' ? rgba('#FFFFFF', 0.84) : pal.sub;
    const out = ['<path d="' + d + '" fill="' + fill + '" stroke="' + (s.fill === 'accent' ? 'none' : pal.line) + '" stroke-width="1.2" filter="url(#sh)"/>'];
    out.push(tx(g.x + 42, g.y + 84, t.label || '', { size: 26, fill: s.fill === 'accent' ? rgba('#FFFFFF', 0.8) : pal.acc, tracking: 2, weight: 700 }));
    out.push('<rect x="' + (g.x + 42) + '" y="' + (g.y + 108) + '" width="64" height="3" fill="' + (s.fill === 'accent' ? rgba('#FFFFFF', 0.7) : pal.acc2) + '"/>');
    wrap(t.detail || '', 17, 3).forEach((line, i) => out.push(tx(g.x + 42, g.y + 170 + i * 42, line, { size: 23, fill: dc })));
    return out.join('');
  }
  if (s.preset === 'plate') {
    const fill = s.fill === 'accent' ? 'url(#accG)' : 'url(#panelG)';
    return '<rect x="' + (g.x + 8) + '" y="' + (g.y + 12) + '" width="' + g.w + '" height="' + g.h + '" rx="18" fill="' + rgba(pal.acc, 0.12) + '"/>' +
      rounded(g.x, g.y, g.w, g.h, 18, fill, s.fill === 'accent' ? 'none' : pal.line, 1.2, 'filter="url(#sh)"');
  }
  return drawCard(s, pal, layout, idx);
}

function coverDecor(pal) {
  return '<path d="M 1920 0 L 1920 620 A 420 420 0 0 1 1500 200 L 1500 0 Z" fill="' + rgba(pal.panel, 0.38) + '"/>' +
    '<circle cx="1620" cy="150" r="5" fill="' + pal.acc + '"/><circle cx="1706" cy="206" r="3" fill="' + pal.acc2 + '"/>' +
    '<path d="M 1110 960 L 1880 960" stroke="' + pal.line + '" stroke-width="1" stroke-dasharray="3 9"/>' +
    '<path d="M 1110 960 L 1110 860" stroke="' + pal.line + '" stroke-width="1" stroke-dasharray="3 9"/>';
}

function closingDecor(pal, plan) {
  const g = plan.shapes || [];
  return g.map((s) => drawShape(s, pal, 'closing', 0)).join('');
}

export function renderShapePage(plan, opts = {}) {
  const pal = { ...(SHAPE_THEMES[opts.theme || plan.theme] || SHAPE_THEMES.tech), ...(opts.palette || {}) };
  const layout = plan.layout || 'cards';
  const total = opts.total || 1;
  const deck = opts.deck === true;
  const body = [defs(pal, opts.theme || plan.theme), pageBase(pal, plan, { total, deck })];
  if (layout === 'cover' || layout === 'closing') {
    if (layout === 'cover') {
      (plan.shapes || []).forEach((s, i) => body.push(drawShape(s, pal, 'cover', i)));
      body.push(coverDecor(pal));
    } else {
      (plan.shapes || []).forEach((s, i) => body.push(drawShape(s, pal, 'cover', i)));
    }
    if (layout === 'closing') {
      body.push(tx(960, 118, 'CLOSING', { size: 16, fill: pal.acc, tracking: 6, anchor: 'middle', family: 'Consolas, monospace' }));
      body.push(tx(960, 560, plan.assertion || '谢谢', { size: 72, weight: 700, fill: pal.ink, anchor: 'middle' }));
      body.push(tx(960, 616, 'THANK YOU', { size: 16, fill: pal.acc, tracking: 7, anchor: 'middle', family: 'Consolas, monospace' }));
      body.push('<rect x="846" y="654" width="228" height="3" fill="' + pal.acc + '"/>');
    } else {
      body.push(header(plan, pal, { total }));
      if (!deck) {
        body.push(tx(122, 760, 'SHAPE MATRIX / 2026', { size: 14, fill: pal.sub, tracking: 4, family: 'Consolas, monospace' }));
        body.push('<rect x="122" y="792" width="320" height="1" fill="' + pal.line + '"/>');
      }
    }
  } else {
    body.push(header(plan, pal, { total }));
    const shapes = (plan.shapes || []).filter((s) => s.role !== 'background');
    shapes.forEach((s, i) => body.push(drawShape(s, pal, layout, i)));
    if (layout === 'cycle') {
      body.push(tx(1202, 588, '闭环', { size: 40, weight: 700, fill: pal.ink, anchor: 'middle' }));
      body.push(tx(1202, 620, 'CLOSED LOOP', { size: 11, fill: pal.acc, tracking: 4, anchor: 'middle', family: 'Consolas, monospace' }));
    }
    if (layout === 'metrics' && !deck) {
      body.push('<line x1="96" y1="850" x2="1824" y2="850" stroke="' + pal.line + '" stroke-width="1"/>');
      body.push(tx(96, 890, plan.relation === 'composition' ? '用面积与数字建立层级，不为装饰而装饰' : '指标只留三个，其余进备注', { size: 16, fill: pal.sub }));
    }
    if (layout === 'compare') {
      body.push(tx(960, 340, 'A', { size: 13, fill: pal.sub, anchor: 'middle', family: 'Consolas, monospace' }));
      body.push(tx(960, 808, 'B', { size: 13, fill: pal.sub, anchor: 'middle', family: 'Consolas, monospace' }));
      body.push(tx(960, 632, 'VS', { size: 22, weight: 700, fill: pal.acc, anchor: 'middle', family: 'Consolas, monospace' }));
    }
    if (layout === 'steps') {
      body.push('<line x1="96" y1="792" x2="1824" y2="792" stroke="' + pal.line + '" stroke-width="1" stroke-dasharray="2 8"/>');
      if (!deck) body.push(tx(96, 840, '节点顺序就是阅读顺序：先看编号，再看标题，最后看补注', { size: 16, fill: pal.sub }));
    }
    if (layout === 'cards') {
      body.push('<line x1="96" y1="840" x2="1824" y2="840" stroke="' + pal.line + '" stroke-width="1"/>');
      if (!deck) body.push(tx(96, 882, plan.points && plan.points.length ? '同一层信息用同一种容器；只让一个关键项换色' : '形状先承载信息，再谈装饰', { size: 16, fill: pal.sub }));
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + body.join('') + '</svg>';
}

export function shapePageToText(plan) {
  return [plan.assertion, plan.body, ...(plan.points || []).map((p) => p.label + ' ' + p.detail)].filter(Boolean).join('\n');
}