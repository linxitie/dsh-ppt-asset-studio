/**
 * SVG 渲染：和布局引擎共用同一份几何。
 * 用 SVG 而不是直接画 canvas，是因为同一份字符串既能给浏览器预览，也能交给 raster.js 出 PNG。
 */
import { FONT_SANS, FONT_SERIF, FONT_MONO } from './图表规格.js';
import { buildDiagram } from './布局引擎.js';

export function escapeXml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function textEl(x, y, text, o = {}) {
  const attrs = [
    'x="' + x + '"', 'y="' + y + '"',
    'font-size="' + (o.size || 16) + '"',
    'font-family="' + (o.family || FONT_SANS) + '"',
    'fill="' + (o.fill || '#000') + '"',
    o.weight ? 'font-weight="' + o.weight + '"' : '',
    o.anchor ? 'text-anchor="' + o.anchor + '"' : '',
    o.opacity != null ? 'opacity="' + o.opacity + '"' : '',
    o.letter ? 'letter-spacing="' + o.letter + '"' : '',
  ].filter(Boolean).join(' ');
  return '<text ' + attrs + '>' + escapeXml(text) + '</text>';
}

function roundedPath(x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  return 'M' + (x + rr) + ',' + y + 'H' + (x + w - rr) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + rr) +
    'V' + (y + h - rr) + 'Q' + (x + w) + ',' + (y + h) + ' ' + (x + w - rr) + ',' + (y + h) +
    'H' + (x + rr) + 'Q' + x + ',' + (y + h) + ' ' + x + ',' + (y + h - rr) +
    'V' + (y + rr) + 'Q' + x + ',' + y + ' ' + (x + rr) + ',' + y + 'Z';
}

function diamondPath(cx, cy, rx, ry) {
  return 'M' + cx + ',' + (cy - ry) + 'L' + (cx + rx) + ',' + cy + 'L' + cx + ',' + (cy + ry) + 'L' + (cx - rx) + ',' + cy + 'Z';
}

function drawNode(n, d) {
  const t = d.theme;
  const out = [];
  const shadow = t.dark ? 'rgba(0,0,0,.28)' : 'rgba(16,35,63,.10)';
  const x = n.x, y = n.y, w = n.w, h = n.h;
  if (n.kind === 'diamond') {
    out.push('<path d="' + diamondPath(x + w / 2, y + h / 2, w / 2, h / 2) + '" fill="' + n.fill + '" stroke="' + n.stroke + '" stroke-width="2"/>');
  } else if (n.kind === 'bar') {
    out.push('<rect x="' + x + '" y="' + (y + 2) + '" width="' + w + '" height="' + (h - 2) + '" rx="5" fill="' + shadow + '"/>');
    out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h - 4) + '" rx="5" fill="' + n.fill + '" stroke="' + n.stroke + '" stroke-width="1.4"/>');
    if (n.progress) out.push('<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + Math.max(4, (w - 4) * n.progress) + '" height="' + (h - 8) + '" rx="4" fill="rgba(255,255,255,.38)"/>');
    if (n.labelX) out.push(textEl(n.labelX, n.labelY + 4, n.label, { size: Math.max(11, n.titleSize), fill: t.ink, weight: 600 }));
    return out.join('');
  } else if (n.kind === 'wire') {
    out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + n.radius + '" fill="' + n.fill + '" stroke="' + n.stroke + '" stroke-width="1.2" stroke-dasharray="7 5"/>');
    const lines = n.titleLines || [n.label];
    const lh = n.titleSize * 1.35;
    let yy = y + (h - lines.length * lh) / 2 + n.titleSize;
    for (const line of lines) {
      out.push(textEl(x + w / 2, yy, line, { size: n.titleSize, fill: n.ink, anchor: 'middle', weight: 500 }));
      yy += lh;
    }
    return out.join('');
  } else {
    out.push('<rect x="' + (x + 3) + '" y="' + (y + 5) + '" width="' + w + '" height="' + h + '" rx="' + n.radius + '" fill="' + shadow + '"/>');
    out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + n.radius + '" fill="' + n.fill + '" stroke="' + n.stroke + '" stroke-width="1.5"/>');
    if (n.tone === 'accent' || n.tone === 'accent2' || n.tone === 'gold') {
      out.push('<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (w - 2) + '" height="4" rx="2" fill="rgba(255,255,255,.34)"/>');
    } else {
      out.push('<rect x="' + (x + 14) + '" y="' + y + '" width="' + Math.min(54, w - 28) + '" height="3" rx="1.5" fill="' + (n.tone === 'ghost' ? t.line : t.acc) + '"/>');
    }
  }
  let yy = y + n.padY + n.titleSize;
  for (const line of n.titleLines || [n.label]) {
    out.push(textEl(x + n.padX, yy, line, { size: n.titleSize, fill: n.ink, weight: 700 }));
    yy += n.titleSize * 1.32;
  }
  if (n.subLines && n.subLines.length) {
    yy += 2;
    for (const line of n.subLines) {
      out.push(textEl(x + n.padX, yy + n.subSize * 0.8, line, { size: n.subSize, fill: n.sub, weight: 400 }));
      yy += n.subSize * 1.42;
    }
  }
  if (n.bodyLines && n.bodyLines.length) {
    yy += 8;
    for (const line of n.bodyLines) {
      out.push(textEl(x + n.padX, yy, line, { size: n.bodySize, fill: n.sub, family: n.kind === 'card' ? FONT_MONO : FONT_SANS }));
      yy += n.bodySize * 1.48;
    }
  }
  return out.join('');
}

function drawEdge(e, d) {
  const t = d.theme;
  const pts = e.points || [];
  if (pts.length < 2) return '';
  const out = [];
  const color = e.color || t.line;
  const width = e.width || 1.8;
  const dash = e.dashed ? ' stroke-dasharray="7 7"' : '';
  const path = 'M' + pts.map((p) => p.x + ',' + p.y).join('L');
  // 先画一层背景描边，深色底上细线才不糊
  out.push('<path d="' + path + '" fill="none" stroke="' + (t.dark ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.6)') + '" stroke-width="' + (width + 2.4) + '" stroke-linejoin="round" stroke-linecap="round"/>');
  out.push('<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="' + width + '"' + dash + ' stroke-linejoin="round" stroke-linecap="round" marker-end="url(#dgArrow)"/>');
  if (e.label) {
    const p = e.labelPos || pts[Math.floor(pts.length / 2)];
    const size = e.labelSize || 12;
    const w = Math.max(34, String(e.label).length * size * 0.9 + 14);
    out.push('<rect x="' + (p.x - w / 2) + '" y="' + (p.y - size - 6) + '" width="' + w + '" height="' + (size + 12) + '" rx="' + (size / 2 + 2) + '" fill="' + (t.dark ? t.surface : '#FFFFFF') + '" stroke="' + t.line + '" stroke-width="0.8"/>');
    out.push(textEl(p.x, p.y - 2, e.label, { size, fill: t.ink, anchor: 'middle', weight: 500 }));
  }
  return out.join('');
}

export function renderDiagramSvg(input, opts = {}) {
  // 区分「已布局结果」与「原始 DSL」：原始 DSL 也有 nodes，但缺 W/spec，不能直接当 d 用。
  const d = input && input.W && input.H && input.spec && input.nodes ? input : buildDiagram(input, opts);
  const t = d.theme;
  const defs = '<defs><marker id="dgArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + t.line + '"/></marker></defs>';
  const out = [];
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + d.W + '" height="' + d.H + '" viewBox="0 0 ' + d.W + ' ' + d.H + '">');
  out.push(defs);
  if (!d.spec.transparent) out.push('<rect width="' + d.W + '" height="' + d.H + '" fill="' + t.bg + '"/>');
  if (d.title) {
    const ti = d.title;
    if (ti.kicker) out.push(textEl(ti.x, ti.y - 42, ti.kicker.toUpperCase(), { size: ti.kickerSize, fill: t.sub, anchor: 'start', letter: 2 }));
    out.push(textEl(ti.x, ti.y, ti.text, { size: ti.size, fill: t.ink, weight: 800 }));
    out.push('<rect x="' + ti.x + '" y="' + (ti.y + 18) + '" width="52" height="4" rx="2" fill="' + t.acc + '"/>');
    if (ti.subtitle) out.push(textEl(ti.x, ti.y + 52, ti.subtitle, { size: ti.subSize, fill: t.sub }));
  }
  for (const b of d.bands || []) {
    if (b.circle) {
      out.push('<circle cx="' + (b.x + b.w / 2) + '" cy="' + (b.y + b.h / 2) + '" r="' + (b.w / 2) + '" fill="' + b.fill + '" stroke="' + b.stroke + '"/>');
      continue;
    }
    out.push('<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="10" fill="' + b.fill + '" stroke="' + (b.stroke === 'none' ? 'none' : b.stroke) + '" stroke-width="1"/>');
    if (b.label) {
      const size = b.labelSize || 13;
      const max = Math.max(80, Math.min(160, b.label.length * size * 1.1 + 24));
      if (b.align === 'left' || !b.circle) out.push(textEl(b.x + 14, b.y + b.h / 2 + size * 0.35, b.label, { size, fill: b.labelColor || t.sub, weight: 600 }));
    }
  }
  for (const g of d.guides || []) {
    if (g.kind === 'ellipse') out.push('<ellipse cx="' + g.cx + '" cy="' + g.cy + '" rx="' + g.rx + '" ry="' + g.ry + '" fill="none" stroke="' + t.line + '" stroke-width="1" stroke-dasharray="8 10" opacity=".55"/>');
    else if (g.kind === 'rect') out.push('<rect x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="' + g.h + '" rx="10" fill="none" stroke="' + t.line + '" stroke-width="1" stroke-dasharray="8 8" opacity=".55"/>');
    else if (g.kind === 'line') out.push('<line x1="' + g.x1 + '" y1="' + g.y1 + '" x2="' + g.x2 + '" y2="' + g.y2 + '" stroke="' + t.line + '" stroke-width="1" stroke-dasharray="5 8" opacity=".4"/>');
  }
  // 甘特图的时间轴标题
  if (d.spec.type === 'gantt' && d.periods) {
    d.periods.forEach((p, i) => {
      out.push(textEl(d.chartX + d.colW * (i + 0.5), d.areaY + d.headH / 2 + 4, p, { size: 12, fill: t.sub, anchor: 'middle' }));
    });
  }
  for (const e of d.edges || []) out.push(drawEdge(e, d));
  for (const n of d.nodes || []) out.push(drawNode(n, d));
  // 甘特图的行底与阶段标签
  if (d.spec.type === 'gantt') {
    for (const n of d.nodes) {
      out.push('<line x1="' + (d.chartX - 8) + '" y1="' + (n.rowY + d.rowH) + '" x2="' + (d.chartX + d.chartW) + '" y2="' + (n.rowY + d.rowH) + '" stroke="' + t.line + '" stroke-width="0.8" opacity=".28"/>');
    }
  }
  if (d.footer) out.push(textEl(d.footer.x, d.footer.y, d.footer.text, { size: d.footer.size, fill: t.muted, letter: 1.2 }));
  out.push('</svg>');
  return out.join('');
}

export { drawNode, drawEdge };
