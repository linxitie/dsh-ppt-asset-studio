/**
 * 图表版式渲染（渲染层 · 矢量版式）
 *
 * 同一份 plan 出两种东西：
 *   native=false → 完整 SVG（用于 PNG 预览与拼版）；
 *   native=true  → 只画标题/结论/来源，图区留白，由 pptx 插入原生 c:chart。
 * 这样预览与导出不会各画一套数据，也不会出现“预览有图、导出是空框”。
 */
const W = 1920;
const H = 1080;
const M = 120;
const MONO = 'Consolas, "SF Mono", monospace';
const SANS = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';

function esc(s = '') { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function rgba(hex, a) {
  const h = String(hex || '#000').replace('#', '');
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
function fmt(v) {
  const n = Number(v) || 0;
  if (Math.abs(n) >= 10000) return (n / 10000).toFixed(n % 10000 === 0 ? 0 : 1) + '万';
  if (Math.abs(n) >= 100) return String(Math.round(n));
  return String(Math.round(n * 10) / 10);
}
function wrap(text, per) {
  const chars = [...String(text || '')];
  const out = [];
  for (let i = 0; i < chars.length && out.length < 2; i += per) out.push(chars.slice(i, i + per).join(''));
  return out;
}
function wrapByWidth(text, size, maxW) {
  const per = Math.max(6, Math.floor(maxW / size / 1.02));
  return wrap(text, per);
}

function pageBase(plan, pal, total = 7) {
  return '<defs>' +
    '<linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pal.bg0 + '"/><stop offset="1" stop-color="' + pal.bg1 + '"/></linearGradient>' +
    '<pattern id="cgrid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M 48 0 L 0 0 0 48" fill="none" stroke="' + pal.grid + '" stroke-width="1"/></pattern>' +
    '<radialGradient id="chalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + pal.acc + '" stop-opacity=".12"/><stop offset="1" stop-color="' + pal.acc + '" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#cbg)"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#cgrid)" opacity=".85"/>' +
    '<rect x="1030" y="-160" width="1040" height="900" fill="url(#chalo)"/>' +
    '<rect x="0" y="0" width="' + W + '" height="5" fill="' + pal.acc + '"/>' +
    tx(96, 92, plan.kicker || 'DATA REVIEW', { family: MONO, size: 16, fill: pal.acc, tracking: 4 }) +
    '<rect x="96" y="108" width="54" height="3" fill="' + pal.acc + '"/>' +
    tx(1824, 92, 'FIG. ' + String(plan.page || 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), { family: MONO, size: 14, fill: pal.sub, anchor: 'end', tracking: 2 }) +
    tx(96, 1026, 'CHART SYSTEM / NATIVE', { family: MONO, size: 13, fill: pal.sub, opacity: .72, tracking: 3 }) +
    tx(1824, 1026, String(plan.page || 1).padStart(2, '0'), { family: MONO, size: 14, fill: pal.sub, anchor: 'end' });
}

function header(plan, pal, opts = {}) {
  const isCover = plan.layout === 'cover';
  const size = isCover ? 86 : 54;
  const lines = wrapByWidth(plan.claim || '数据图表', size, isCover ? 900 : 1260);
  const top = isCover ? 330 : 182;
  const out = lines.map((l, i) => tx(M, top + i * size * 1.18, l, { size, weight: 700, fill: pal.ink }));
  if (plan.body) {
    const by = top + (lines.length - 1) * size * 1.18 + (isCover ? 64 : 50);
    out.push(tx(M + 2, by, plan.body.slice(0, isCover ? 34 : 56), { size: isCover ? 25 : 21, fill: pal.sub }));
    out.push('<rect x="' + (M + 2) + '" y="' + (by + 24) + '" width="76" height="4" fill="' + pal.acc + '"/>');
  }
  return out.join('');
}

function sourceLine(plan, pal, y = 972) {
  const s = plan.chart && plan.chart.source ? plan.chart.source : (plan.source || '');
  if (!s) return '';
  return '<line x1="' + M + '" y1="' + (y - 24) + '" x2="' + (W - M) + '" y2="' + (y - 24) + '" stroke="' + pal.axis + '" stroke-width="1"/>' +
    tx(M, y, '来源：' + s, { size: 15, fill: pal.sub, opacity: .9 }) +
    tx(W - M, y, plan.chart && plan.chart.unit ? '单位：' + plan.chart.unit : '', { size: 15, fill: pal.sub, anchor: 'end' });
}

function keyChip(plan, pal, opts = {}) {
  if (!plan.highlight || !plan.chart) return '';
  const cat = plan.chart.categories[plan.highlight.index];
  const v = plan.chart.series[plan.highlight.seriesIndex || 0].values[plan.highlight.index];
  const label = opts.label || '重点';
  const x = W - M - 330;
  const y = opts.y || 168;
  return '<g>' +
    '<rect x="' + x + '" y="' + y + '" width="330" height="96" rx="4" fill="' + rgba(pal.acc, .10) + '" stroke="' + rgba(pal.acc, .34) + '"/>' +
    '<rect x="' + x + '" y="' + y + '" width="4" height="96" fill="' + pal.acc + '"/>' +
    tx(x + 22, y + 26, label, { family: MONO, size: 12, fill: pal.acc, tracking: 3 }) +
    tx(x + 22, y + 58, String(cat).slice(0, 10), { size: 21, weight: 700, fill: pal.ink }) +
    tx(x + 306, y + 62, fmt(v) + (plan.chart.unit || ''), { size: 25, weight: 700, fill: pal.acc, anchor: 'end' }) +
    '</g>';
}

function verdict(plan, pal, text) {
  if (!text) return '';
  return '<g><rect x="' + M + '" y="878" width="4" height="28" fill="' + pal.acc + '"/>' +
    tx(M + 18, 900, text, { size: 22, fill: pal.ink, weight: 600 }) + '</g>';
}

function emptyChartArea(plan, pal, box) {
  return '<rect x="' + box.x + '" y="' + box.y + '" width="' + box.w + '" height="' + box.h + '" fill="none" stroke="' + rgba(pal.ink, .06) + '" stroke-dasharray="4 8"/>';
}

function drawBar(plan, pal) {
  const ch = plan.chart;
  const n = ch.categories.length;
  const max = Math.max(1, ...ch.series[0].values);
  const scale = 1180 / (max * 1.16);
  const top = 382;
  const rowH = Math.min(98, 420 / Math.max(1, n - 1));
  const plotX = 430;
  const hp = plan.highlight ? plan.highlight.index : -1;
  const out = [];
  out.push('<line x1="' + plotX + '" y1="' + (top - 24) + '" x2="' + plotX + '" y2="' + (top + (n - 1) * rowH + 26) + '" stroke="' + pal.axis + '" stroke-width="1"/>');
  ch.categories.forEach((cat, i) => {
    const y = top + i * rowH;
    const v = ch.series[0].values[i];
    const bw = Math.max(6, v * scale);
    const hot = i === hp;
    out.push(tx(M, y + 7, String(i + 1).padStart(2, '0'), { family: MONO, size: 14, fill: hot ? pal.acc : pal.sub, opacity: hot ? 1 : .65, tracking: 1 }));
    out.push(tx(M + 44, y + 9, cat, { size: 23, weight: hot ? 700 : 400, fill: hot ? pal.ink : pal.sub }));
    out.push('<rect x="' + plotX + '" y="' + (y - 10) + '" width="' + bw + '" height="30" rx="2" fill="' + (hot ? pal.acc : pal.muted) + '"' + (hot ? '' : ' opacity=".92"') + '/>');
    out.push(tx(plotX + bw + 16, y + 9, fmt(v), { size: 22, weight: hot ? 700 : 400, fill: hot ? pal.acc : pal.ink }));
  });
  out.push(verdict(plan, pal, plan.verdict || '先看排序，再看第一项与其余项的差距；颜色只服务一个重点。'));
  return out.join('');
}

function drawLine(plan, pal) {
  const ch = plan.chart;
  const vals = ch.series[0].values;
  const n = vals.length;
  const x0 = 230, x1 = 1690, top = 380, h = 390;
  const vmax = Math.max(...vals) * 1.15;
  const vmin = Math.min(0, Math.min(...vals) * 0.9);
  const yOf = (v) => top + h - ((v - vmin) / Math.max(1, vmax - vmin)) * h;
  const xOf = (i) => x0 + (i / Math.max(1, n - 1)) * (x1 - x0);
  const pts = vals.map((v, i) => [xOf(i), yOf(v)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ' L' + x1 + ' ' + (top + h) + ' L' + x0 + ' ' + (top + h) + ' Z';
  const out = [];
  for (let i = 0; i <= 4; i++) {
    const y = top + (h / 4) * i;
    const v = vmax - ((vmax - vmin) / 4) * i;
    out.push('<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + pal.grid + '" stroke-width="1"/>');
    out.push(tx(x0 - 18, y + 5, fmt(v), { size: 13, fill: pal.sub, anchor: 'end', opacity: .8 }));
  }
  out.push('<defs><linearGradient id="carea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + pal.acc + '" stop-opacity=".22"/><stop offset="1" stop-color="' + pal.acc + '" stop-opacity="0"/></linearGradient></defs>');
  out.push('<path d="' + area + '" fill="url(#carea)"/>');
  out.push('<path d="' + line + '" fill="none" stroke="' + pal.acc + '" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>');
  const hp = plan.highlight ? plan.highlight.index : -1;
  pts.forEach((p, i) => {
    const hot = i === hp;
    out.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (hot ? 9 : 4.5) + '" fill="' + (hot ? pal.acc : pal.bg0) + '" stroke="' + pal.acc + '" stroke-width="2.4"/>');
    if (hot) out.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="18" fill="none" stroke="' + pal.acc + '" stroke-width="1.2" opacity=".55"/>');
    out.push(tx(p[0], p[1] - 24, fmt(vals[i]), { size: hot ? 22 : 15, weight: hot ? 700 : 400, fill: hot ? pal.acc : pal.ink, anchor: 'middle' }));
    out.push(tx(p[0], top + h + 42, ch.categories[i], { size: 16, fill: pal.sub, anchor: 'middle' }));
  });
  out.push(verdict(plan, pal, plan.verdict || '看拐点，不看每一个点；峰值只标一次。'));
  return out.join('');
}

function arcPath(cx, cy, r, a0, a1) {
  const p = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const s = p(a0), e = p(a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return 'M' + s[0] + ' ' + s[1] + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + e[0] + ' ' + e[1];
}

function drawDonut(plan, pal) {
  const ch = plan.chart;
  const vals = ch.series[0].values;
  const total = vals.reduce((a, v) => a + Math.abs(v), 0) || 1;
  const cx = 650, cy = 600, r = 300, sw = 92;
  const hp = plan.highlight ? plan.highlight.index : -1;
  let a = -Math.PI / 2;
  const out = [];
  vals.forEach((v, i) => {
    const a1 = a + (Math.abs(v) / total) * Math.PI * 2;
    const gap = 0.012;
    const hot = i === hp;
    out.push('<path d="' + arcPath(cx, cy, r, a + gap, a1 - gap) + '" stroke="' + (hot ? pal.acc : pal.series[i % pal.series.length]) + '" stroke-width="' + (hot ? sw + 8 : sw) + '" fill="none"/>');
    a = a1;
  });
  const top = vals[hp >= 0 ? hp : 0];
  out.push(tx(cx, cy - 4, fmt(top) + (ch.unit || '%'), { size: 78, weight: 700, fill: pal.acc, anchor: 'middle' }));
  out.push(tx(cx, cy + 44, ch.categories[hp >= 0 ? hp : 0], { size: 22, fill: pal.sub, anchor: 'middle' }));
  out.push(tx(cx, cy + 82, '占总数 ' + Math.round((top / total) * 100) + '%', { size: 16, fill: pal.sub, anchor: 'middle', opacity: .8 }));
  const lx = 1060;
  vals.forEach((v, i) => {
    const y = 400 + i * 62;
    const hot = i === hp;
    out.push('<rect x="' + lx + '" y="' + (y - 12) + '" width="12" height="12" fill="' + (hot ? pal.acc : pal.series[i % pal.series.length]) + '"/>');
    out.push(tx(lx + 28, y, ch.categories[i], { size: 21, weight: hot ? 700 : 400, fill: hot ? pal.ink : pal.sub }));
    out.push(tx(lx + 430, y, fmt(v) + '%', { size: 21, weight: hot ? 700 : 400, fill: hot ? pal.acc : pal.ink, anchor: 'end' }));
    out.push('<line x1="' + lx + '" y1="' + (y + 20) + '" x2="' + (lx + 430) + '" y2="' + (y + 20) + '" stroke="' + pal.grid + '"/>');
  });
  out.push(verdict(plan, pal, plan.verdict || '环形图只比占比，合计 100%；中心留给最大项。'));
  return out.join('');
}

function drawStacked(plan, pal) {
  const ch = plan.chart;
  const n = ch.categories.length;
  const totals = ch.categories.map((_, i) => ch.series.reduce((a, s) => a + s.values[i], 0));
  const max = Math.max(...totals) * 1.12;
  const x0 = 230, x1 = 1690, top = 390, h = 360;
  const groupW = (x1 - x0) / n;
  const bw = Math.min(150, groupW * 0.5);
  const out = [];
  for (let i = 0; i <= 4; i++) {
    const y = top + (h / 4) * i;
    out.push('<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + pal.grid + '"/>');
    out.push(tx(x0 - 18, y + 5, fmt(max - (max / 4) * i), { size: 13, fill: pal.sub, anchor: 'end' }));
  }
  ch.categories.forEach((cat, i) => {
    const cx = x0 + groupW * i + groupW / 2;
    let y = top + h;
    ch.series.forEach((s, j) => {
      const vh = (s.values[i] / max) * h;
      y -= vh;
      out.push('<rect x="' + (cx - bw / 2) + '" y="' + y + '" width="' + bw + '" height="' + Math.max(1, vh - 2) + '" fill="' + pal.series[j % pal.series.length] + '"/>');
    });
    out.push(tx(cx, top + h + 36, cat, { size: 17, fill: pal.sub, anchor: 'middle' }));
    out.push(tx(cx, y - 14, fmt(totals[i]), { size: 17, weight: 700, fill: pal.ink, anchor: 'middle' }));
  });
  // 图例放在图表左上、绘图区上方，避开右上角的重点卡（keyChip）。
  const lx = 230;
  ch.series.forEach((s, j) => {
    const x = lx + (j % 4) * 190;
    const y = 330;
    out.push('<rect x="' + x + '" y="' + (y - 10) + '" width="10" height="10" fill="' + pal.series[j % pal.series.length] + '"/>');
    out.push(tx(x + 18, y, s.name, { size: 15, fill: pal.sub }));
  });
  out.push(verdict(plan, pal, plan.verdict || '堆叠柱同时看总量与结构；系列不超过四个。'));
  return out.join('');
}

function drawKpi(plan, pal) {
  const mets = plan.metrics || [];
  const out = [];
  if (!mets.length) return out.join('');
  const gap = 620;
  mets.slice(0, 3).forEach((m, i) => {
    const x = M + i * gap;
    out.push('<rect x="' + x + '" y="356" width="2" height="26" fill="' + (i === 0 ? pal.acc : pal.axis) + '"/>');
    out.push(tx(x + 18, 374, String(i + 1).padStart(2, '0'), { family: MONO, size: 14, fill: pal.sub, tracking: 2 }));
    out.push(tx(x, 520, m.value, { size: 116, weight: 700, fill: i === 0 ? pal.acc : pal.ink }));
    out.push(tx(x + 2, 578, m.label, { size: 26, fill: pal.ink }));
    if (m.note) out.push(tx(x + 2, 614, m.note, { size: 17, fill: pal.sub }));
  });
  const why = plan.decision && plan.decision.reason ? plan.decision.reason : 'ABSOLUTE_VALUE_ONLY';
  const detail = plan.decision && plan.decision.detail ? plan.decision.detail : '单值绝对值不用坐标轴，大数字更快。';
  out.push('<rect x="' + M + '" y="740" width="' + (W - M * 2) + '" height="128" rx="6" fill="' + rgba(pal.ink, pal.dark ? .05 : .04) + '" stroke="' + rgba(pal.ink, .08) + '"/>');
  out.push('<rect x="' + M + '" y="740" width="4" height="128" fill="' + pal.acc + '"/>');
  out.push(tx(M + 28, 782, '为什么不出图：' + why, { size: 20, weight: 700, fill: pal.ink }));
  out.push(tx(M + 28, 818, detail, { size: 17, fill: pal.sub }));
  out.push(tx(M + 28, 846, '替代：大数字 + 一句解释  ·  结构化表格  ·  待补数据清单', { size: 15, fill: pal.sub, opacity: .88 }));
  return out.join('');
}

function drawCover(plan, pal) {
  return '<g opacity=".55"><path d="M1120 660 C1220 590 1280 700 1380 610 C1470 530 1540 620 1640 560 C1710 520 1770 540 1820 500" fill="none" stroke="' + pal.acc + '" stroke-width="2.4"/>' +
    '<circle cx="1380" cy="610" r="6" fill="' + pal.acc + '"/><circle cx="1640" cy="560" r="6" fill="' + pal.acc + '"/></g>' +
    tx(1120, 760, plan.coverNote || 'READ THE SHAPE, NOT THE PIXELS', { family: MONO, size: 14, fill: pal.sub, tracking: 3 }) +
    (plan.metrics || []).slice(0, 3).map((m, i) => tx(M + i * 520, 800, m.value, { size: 46, weight: 700, fill: i === 0 ? pal.acc : pal.ink }) + tx(M + i * 520, 834, m.label, { size: 16, fill: pal.sub })).join('');
}

function drawClosing(plan, pal) {
  return '<circle cx="960" cy="470" r="130" fill="none" stroke="' + rgba(pal.acc, .35) + '" stroke-dasharray="3 8"/>' +
    '<circle cx="960" cy="470" r="70" fill="none" stroke="' + rgba(pal.acc, .55) + '"/>' +
    tx(960, 490, '谢谢', { size: 92, weight: 700, fill: pal.ink, anchor: 'middle' }) +
    tx(960, 566, plan.body || '把判断说清楚，再谈做法', { size: 22, fill: pal.sub, anchor: 'middle' }) +
    '<line x1="800" y1="640" x2="1120" y2="640" stroke="' + pal.acc + '"/>' +
    tx(960, 690, 'DATA REVIEW · 2026', { family: MONO, size: 13, fill: pal.sub, anchor: 'middle', tracking: 3 });
}

export function renderChartPage(plan, opts = {}) {
  const pal = plan.theme || (opts.theme || {});
  const total = opts.total || plan.total || 7;
  const base = pageBase(plan, pal, total);
  if (plan.layout === 'closing') {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + base + drawClosing(plan, pal) + '</svg>';
  }
  // 无图表、无指标的封面页在 planChartPage 里会被兜底成 kpi 版式，
  // 但视觉上仍是封面；这里按角色兜一次，别让封面只剩一行标题。
  if (plan.layout === 'cover' || (plan.pageRole === 'cover' && !plan.chart)) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + base + header(plan, pal) + drawCover(plan, pal) + '</svg>';
  }
  let body = '';
  if (plan.layout === 'kpi') body = drawKpi(plan, pal);
  else if (opts.native) {
    // deck 导出时原生图表会盖在图区上，虚线框反而会从缝隙里露出来，故可关。
    if (opts.frame !== false) {
      const box = nativeBox(plan);
      body = emptyChartArea(plan, pal, box);
    }
  } else if (plan.layout === 'bar') body = drawBar(plan, pal);
  else if (plan.layout === 'line') body = drawLine(plan, pal);
  else if (plan.layout === 'donut') body = drawDonut(plan, pal);
  else if (plan.layout === 'stacked') body = drawStacked(plan, pal);
  const chip = opts.native ? '' : keyChip(plan, pal);
  const src = sourceLine(plan, pal, plan.layout === 'kpi' ? 980 : 962);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + base + header(plan, pal) + body + chip + src + '</svg>';
}

function nativeBox(plan) {
  if (plan.layout === 'bar') return { x: 120, y: 330, w: 1680, h: 560 };
  if (plan.layout === 'line') return { x: 160, y: 330, w: 1600, h: 570 };
  if (plan.layout === 'donut') return { x: 140, y: 320, w: 1640, h: 610 };
  return { x: 160, y: 330, w: 1600, h: 570 };
}

const TYPE_MAP = { bar: 'BAR_CLUSTERED', column: 'COLUMN_CLUSTERED', line: 'LINE', area: 'AREA', donut: 'DOUGHNUT', pie: 'PIE', stacked: 'COLUMN_STACKED', stacked100: 'COLUMN_STACKED_100', scatter: 'XY_SCATTER', histogram: 'COLUMN_CLUSTERED', diverging: 'BAR_CLUSTERED' };

export function chartNativeSpec(plan) {
  if (!plan.chart) return null;
  const box = nativeBox(plan);
  const ch = plan.chart;
  let categories = ch.categories.slice();
  let series = ch.series.map((s) => ({ name: s.name, values: s.values.slice(), color: s.color }));
  let highlight = plan.highlight ? { ...plan.highlight } : null;
  // PowerPoint 的条形图第一个类目在底部；反转后与 SVG 的“第一名在最上面”一致。
  if (plan.layout === 'bar') {
    categories.reverse();
    series = series.map((s) => ({ ...s, values: s.values.slice().reverse() }));
    if (highlight) highlight.index = categories.length - 1 - highlight.index;
  }
  const hot = highlight && ch.series[0] ? highlight.index : -1;
  return {
    ...box,
    centerValue: hot >= 0 ? fmt(ch.series[0].values[hot]) + (ch.unit === '%' ? '%' : '') : '',
    centerLabel: hot >= 0 ? ch.categories[hot] : '',
    type: TYPE_MAP[ch.type] || 'COLUMN_CLUSTERED',
    layout: plan.layout,
    categories,
    series,
    colors: series.map((s) => s.color),
    seriesColors: [...plan.theme.series, plan.theme.muted],
    highlight,
    showLegend: ch.showLegend,
    showValues: ch.showValues,
    numberFormat: ch.type === 'donut' ? '0"%"' : (plan.layout === 'line' ? '0.0' : '0'),
    unit: ch.unit || '',
    fontColor: plan.theme.ink,
    gridColor: plan.theme.grid,
    axisColor: plan.theme.axis,
    accent: plan.theme.acc,
    muted: plan.theme.muted,
    fontName: 'Microsoft YaHei',
  };
}

export function auditChartRender(plan) {
  const issues = [];
  if (!plan || !plan.chart) return { ok: true, issues };
  const ch = plan.chart;
  if (plan.highlight && (plan.highlight.index < 0 || plan.highlight.index >= ch.categories.length)) issues.push({ id: 'H4', message: '重点索引越界' });
  if (ch.categories.length > 12) issues.push({ id: 'H5', message: '类目过多，横向空间会挤' });
  return { ok: issues.length === 0, issues };
}

export { W as CHART_W, H as CHART_H };