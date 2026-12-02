/**
 * 布局引擎：只做两件事——量字、排版。
 *
 * 为什么不用 draw.io 的自动布局：自动布局会按它自己的间距和字体度量走，同一份节点放回 PPT 常常
 * 文字换行位置变了、方框高度不够。这里先用本地度量算出确定坐标，draw.io 只负责「按坐标画」，
 * 于是 .drawio 文件和 PNG 预览是同一套几何。
 */
import {
  FONT_SANS, FONT_SERIF, FONT_MONO, measureText, wrapText, fitFontSize, mixHex, normalizeDiagram,
} from './图表规格.js';

const M = 96;
const GAP_X = 86;
const GAP_Y = 40;

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function shapeOf(type, n) {
  if (n.shape) return n.shape;
  if (type === 'er' || type === 'class') return 'card';
  if (type === 'network') return 'pill';
  if (type === 'gantt') return 'bar';
  if (type === 'wireframe') return 'wire';
  return 'rounded';
}

function nodeColors(n, theme) {
  const tone = n.tone || '';
  if (tone === 'accent') return { fill: theme.acc, stroke: theme.acc, ink: '#FFFFFF', sub: mixHex('#FFFFFF', theme.acc, 0.25) };
  if (tone === 'accent2') return { fill: theme.acc2, stroke: theme.acc2, ink: theme.dark ? '#04121C' : '#FFFFFF', sub: theme.dark ? '#143044' : '#EAFBFF' };
  if (tone === 'gold') return { fill: theme.gold, stroke: theme.gold, ink: theme.dark ? '#1D1405' : '#2A1B04', sub: theme.dark ? '#4A3512' : '#5A4115' };
  if (tone === 'danger') return { fill: theme.dark ? '#3A1117' : '#FDECEC', stroke: theme.dark ? '#D9534F' : '#D9534F', ink: theme.dark ? '#FFD9D6' : '#8E1B1B', sub: theme.dark ? '#E8A5A0' : '#A64B4B' };
  if (tone === 'ghost') return { fill: theme.dark ? mixHex(theme.bg, theme.ink, 0.03) : mixHex(theme.bg, theme.ink, 0.02), stroke: theme.line, ink: theme.ink, sub: theme.sub };
  return { fill: theme.surface, stroke: theme.line, ink: theme.ink, sub: theme.sub };
}

/**
 * 量一个节点需要多大。标题最多两行；正文最多 5 行。宽度不足就撑框，绝不缩到 8pt 以下。
 */
function measureNode(n, spec, theme) {
  const type = spec.type;
  const isEntity = type === 'er' || type === 'class';
  const maxW = isEntity ? 310 : type === 'architecture' ? 270 : type === 'wireframe' ? 360 : 282;
  const padX = isEntity ? 18 : 20;
  const padY = 17;
  const titleSize = type === 'architecture' ? 25 : type === 'mindmap' ? 24 : isEntity ? 22 : 23;
  const bodySize = 13;
  const subSize = 13;
  const labelW = Math.max(150, maxW - padX * 2);
  let titleLines = wrapText(n.label, labelW, titleSize, 2);
  if (!titleLines.length) titleLines = [' '];
  const subLines = n.sublabel ? wrapText(n.sublabel, labelW, subSize, 2) : [];
  const bodyLines = n.bodyLines.length ? wrapText(n.bodyLines.join('\n'), labelW, bodySize, isEntity ? 7 : 5) : [];
  const textW = Math.max(
    ...titleLines.map((l) => measureText(l, titleSize)),
    ...subLines.map((l) => measureText(l, subSize)),
    ...bodyLines.map((l) => measureText(l, bodySize)),
    measureText(n.label, titleSize) > labelW ? labelW : 0,
  );
  let w = clamp(Math.ceil(textW + padX * 2 + 18), isEntity ? 240 : 172, maxW);
  titleLines = wrapText(n.label, w - padX * 2, titleSize, 2);
  const titleH = titleLines.length * titleSize * 1.32;
  const subH = subLines.length ? subLines.length * subSize * 1.42 + 2 : 0;
  const bodyH = bodyLines.length ? bodyLines.length * bodySize * 1.48 + 11 : 0;
  let h = Math.ceil(padY * 2 + titleH + subH + bodyH);
  h = clamp(h, type === 'gantt' ? 34 : 62, isEntity ? 236 : 196);
  if (type === 'network' || type === 'wireframe') h = Math.max(54, h);
  return { w, h, titleLines, subLines, bodyLines, titleSize, subSize, bodySize, padX, padY };
}

function makeNode(n, spec, theme, i) {
  const m = measureNode(n, spec, theme);
  const c = nodeColors(n, theme);
  const shape = shapeOf(spec.type, n);
  return {
    id: n.id,
    parent: n.parent || '',
    group: n.group || n.layer || '',
    label: n.label,
    sublabel: n.sublabel,
    body: n.bodyLines,
    ...m,
    kind: shape,
    tone: n.tone || '',
    fill: n.fill || c.fill,
    stroke: n.stroke || c.stroke,
    ink: n.ink || c.ink,
    sub: n.sub || c.sub,
    radius: shape === 'pill' ? Math.min(999, m.h / 2) : shape === 'card' ? 10 : shape === 'wire' ? 6 : 12,
    icon: n.icon || '',
    index: i + 1,
  };
}

function bboxOf(items, extra = []) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const take = (x, y, w, h) => {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h);
  };
  for (const n of items) take(n.x, n.y, n.w, n.h);
  for (const b of extra) take(b.x, b.y, b.w, b.h);
  if (!Number.isFinite(x0)) return { x: 0, y: 0, w: 1, h: 1, x0: 0, y0: 0, x1: 1, y1: 1 };
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, x0, y0, x1, y1 };
}

function scalePoint(p, s, dx, dy) {
  return { x: p.x * s + dx, y: p.y * s + dy };
}

function fitContent(diagram, area) {
  const b = bboxOf(diagram.nodes, diagram.bands);
  const pad = 8;
  const availW = Math.max(120, area.w - pad * 2);
  const availH = Math.max(120, area.h - pad * 2);
  const cap = diagram.spec.type === 'mindmap' || diagram.spec.type === 'org' ? 2.2 : 1.28;
  let s = Math.min(cap, availW / Math.max(1, b.w), availH / Math.max(1, b.h));
  s = Math.max(0.32, s);
  const dx = area.x + area.w / 2 - (b.x + b.w / 2) * s;
  const dy = area.y + area.h / 2 - (b.y + b.h / 2) * s;
  for (const n of diagram.nodes) {
    n.x = n.x * s + dx; n.y = n.y * s + dy; n.w *= s; n.h *= s;
    n.titleSize *= s; n.subSize *= s; n.bodySize *= s; n.padX *= s; n.padY *= s;
  }
  for (const band of diagram.bands) {
    band.x = band.x * s + dx; band.y = band.y * s + dy; band.w *= s; band.h *= s;
    if (band.labelSize) band.labelSize *= s;
  }
  for (const e of diagram.edges) {
    e.points = e.points.map((p) => scalePoint(p, s, dx, dy));
    e.labelSize = (e.labelSize || 12) * s;
    if (e.labelPos) e.labelPos = scalePoint(e.labelPos, s, dx, dy);
  }
  for (const g of diagram.guides || []) {
    if (g.kind === 'ellipse') {
      g.cx = g.cx * s + dx; g.cy = g.cy * s + dy; g.rx *= s; g.ry *= s;
    } else if (g.kind === 'rect') {
      g.x = g.x * s + dx; g.y = g.y * s + dy; g.w *= s; g.h *= s;
    }
  }
  return s;
}

function connect(a, b, route, opts = {}) {
  const start = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const end = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  let points;
  if (route === 'h') {
    const x1 = a.x + a.w;
    const x2 = b.x;
    const mid = (x1 + x2) / 2;
    points = [{ x: x1, y: start.y }, { x: mid, y: start.y }, { x: mid, y: end.y }, { x: x2, y: end.y }];
    start.x = x1; start.y = a.y + a.h / 2;
    end.x = x2;
    end.y = b.y + b.h / 2;
  } else if (route === 'v') {
    const y1 = a.y + a.h;
    const y2 = b.y;
    const mid = (y1 + y2) / 2;
    points = [{ x: start.x, y: y1 }, { x: start.x, y: mid }, { x: end.x, y: mid }, { x: end.x, y: y2 }];
  } else if (route === 'straight') {
    points = [start, end];
  } else {
    points = [start, end];
  }
  const labelAt = points[Math.floor(points.length / 2)] || start;
  // 带上 from/to，SVG 不需要，但 draw.io 的边必须靠它连到两个节点。
  return { from: a.id, to: b.id, ...opts, points, labelPos: labelAt };
}

function treeLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const children = new Map(nodes.map((n) => [n.id, []]));
  const roots = [];
  for (const n of nodes) {
    if (n.parent && byId.has(n.parent)) children.get(n.parent).push(n);
    else roots.push(n);
  }
  if (!roots.length) roots.push(nodes[0]);
  const edges = [];
  const bands = [];
  const guides = [];
  const horizontal = spec.type === 'mindmap';
  const down = spec.type === 'org' || spec.direction === 'vertical';

  if (horizontal) {
    const root = roots[0];
    const kids = children.get(root.id) || [];
    const both = spec.direction === 'both';
    const right = both ? kids.filter((_, i) => i % 2 === 0) : kids;
    const left = both ? kids.filter((_, i) => i % 2 === 1) : [];
    root.x = area.x + 18;
    root.y = area.y + area.h / 2 - root.h / 2;
    const side = (list, sign) => {
      const levels = [];
      const place = (n, d) => {
        levels[d] = levels[d] || [];
        levels[d].push(n);
        for (const k of children.get(n.id) || []) place(k, d + 1);
      };
      list.forEach((n) => place(n, 1));
      const widths = levels.map((l) => Math.max(0, ...l.map((n) => n.w)));
      const maxW = levels.map((l, d) => (d === 0 ? 0 : widths[d] || 0));
      let cursor = sign > 0 ? root.x + root.w + GAP_X : root.x - GAP_X;
      for (let d = 1; d < maxW.length; d++) {
        for (const n of levels[d] || []) {
          n.x = sign > 0 ? cursor : cursor - n.w;
        }
        cursor += sign * (maxW[d] + GAP_X);
      }
      const subH = (n) => {
        const ks = children.get(n.id) || [];
        if (!ks.length) return n.h;
        const sum = ks.reduce((s, k) => s + subH(k), 0) + GAP_Y * (ks.length - 1);
        return Math.max(n.h, sum);
      };
      const placeY = (n, top) => {
        const ks = children.get(n.id) || [];
        const h = subH(n);
        n.y = top + (h - n.h) / 2;
        let y = top;
        for (const k of ks) {
          const kh = subH(k);
          placeY(k, y + (kh - k.h) / 2 - (kh - kh) / 2);
          y += kh + GAP_Y;
        }
      };
      // 让父节点落在子节点整体中点，而不是固定顶部
      const placeY2 = (n, top) => {
        const ks = children.get(n.id) || [];
        if (!ks.length) { n.y = top + (subH(n) - n.h) / 2; return; }
        let y = top;
        const centers = [];
        for (const k of ks) {
          const kh = subH(k);
          placeY2(k, y);
          centers.push(k.y + k.h / 2);
          y += kh + GAP_Y;
        }
        n.y = (centers[0] + centers[centers.length - 1]) / 2 - n.h / 2;
      };
      let y = area.y + area.h / 2 - (list.reduce((s, k) => s + subH(k), 0) + GAP_Y * Math.max(0, list.length - 1)) / 2;
      for (const k of list) {
        const kh = subH(k);
        placeY2(k, y);
        y += kh + GAP_Y;
      }
      for (let d = 1; d < maxW.length; d++) {
        for (const n of levels[d] || []) {
          const p = nodes.find((p2) => (children.get(p2.id) || []).includes(n));
          if (p) edges.push(connect(p, n, sign > 0 ? 'h' : 'h', { arrow: true }));
        }
      }
    };
    side(right, 1);
    side(left, -1);
  } else {
    // 向下树：先算子树的横向宽度，再按层放。
    const root = roots[0];
    const subW = (n) => {
      const ks = children.get(n.id) || [];
      if (!ks.length) return n.w;
      const sum = ks.reduce((s, k) => s + subW(k), 0) + GAP_X * (ks.length - 1);
      return Math.max(n.w, sum);
    };
    const depthH = [];
    const walkDepth = (n, d) => {
      depthH[d] = Math.max(depthH[d] || 0, n.h);
      for (const k of children.get(n.id) || []) walkDepth(k, d + 1);
    };
    walkDepth(root, 0);
    const yAt = [];
    let yy = area.y + 6;
    for (let d = 0; d < depthH.length; d++) { yAt[d] = yy; yy += depthH[d] + (down ? 64 : 48); }
    const place = (n, left, d) => {
      const w = subW(n);
      n.x = left + (w - n.w) / 2;
      n.y = yAt[d];
      let cursor = left;
      for (const k of children.get(n.id) || []) {
        const kw = subW(k);
        place(k, cursor, d + 1);
        cursor += kw + GAP_X;
        edges.push(connect(n, k, 'v', { arrow: true }));
      }
    };
    const total = roots.reduce((s, r) => s + subW(r), 0) + GAP_X * Math.max(0, roots.length - 1);
    let cursor = area.x + area.w / 2 - total / 2;
    for (const r of roots) {
      const rw = subW(r);
      place(r, cursor, 0);
      cursor += rw + GAP_X;
    }
  }
  return { nodes, edges, bands, guides };
}

function levelize(nodes, edges) {
  const indeg = new Map(nodes.map((n) => [n.id, 0]));
  const out = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    if (!indeg.has(e.from) || !indeg.has(e.to)) continue;
    indeg.set(e.to, indeg.get(e.to) + 1);
    out.get(e.from).push(e.to);
  }
  const level = new Map(nodes.map((n) => [n.id, 0]));
  const q = nodes.filter((n) => indeg.get(n.id) === 0).map((n) => n.id);
  if (!q.length) q.push(nodes[0].id);
  const seen = new Set();
  while (q.length) {
    const id = q.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const to of out.get(id) || []) {
      level.set(to, Math.max(level.get(to) || 0, (level.get(id) || 0) + 1));
      indeg.set(to, (indeg.get(to) || 1) - 1);
      if ((indeg.get(to) || 0) <= 0) q.push(to);
    }
  }
  return level;
}

function layeredLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = [];
  const level = levelize(nodes, spec.edges);
  const maxLevel = Math.max(0, ...level.values());
  const rows = Array.from({ length: maxLevel + 1 }, () => []);
  nodes.forEach((n, i) => rows[level.get(n.id) ?? 0].push(n));
  // 16:9 页面上，单线流程横排比竖排更省空间；多分支仍可显式 direction=vertical 切回。
  const horizontal = spec.direction === 'horizontal' || (spec.type === 'flowchart' && spec.direction !== 'vertical');
  if (horizontal) {
    const colW = Math.max(...rows.map((r) => Math.max(0, ...r.map((n) => n.w))), 180);
    let x = area.x + 6;
    let maxH = 0;
    rows.forEach((row) => {
      const gap = 34;
      const total = row.reduce((s, n) => s + n.h, 0) + gap * Math.max(0, row.length - 1);
      let y = area.y + area.h / 2 - total / 2;
      for (const n of row) {
        n.x = x + (colW - n.w) / 2;
        n.y = y;
        y += n.h + gap;
      }
      x += colW + 76;
    });
  } else {
    const gapX = 48;
    let y = area.y + 4;
    rows.forEach((row) => {
      const rowH = Math.max(0, ...row.map((n) => n.h));
      const total = row.reduce((s, n) => s + n.w, 0) + gapX * Math.max(0, row.length - 1);
      let x = area.x + area.w / 2 - total / 2;
      for (const n of row) {
        n.x = x;
        n.y = y + (rowH - n.h) / 2;
        x += n.w + gapX;
      }
      y += rowH + 74;
    });
  }
  for (const e of spec.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    edges.push(connect(a, b, horizontal ? 'h' : 'v', e));
  }
  return { nodes, edges, bands: [], guides: [] };
}

function architectureLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const bands = [];
  const edges = [];
  const groups = [];
  if (spec.layers.length) {
    groups.push(...spec.layers.map((l) => ({ label: l.label, ids: l.nodes, color: l.color })));
  } else {
    const order = new Map();
    for (const n of nodes) {
      const g = n.group || n.layer || '整体能力';
      if (!order.has(g)) order.set(g, []);
      order.get(g).push(n.id);
    }
    for (const [label, ids] of order) groups.push({ label, ids, color: '' });
  }
  // 层内节点太多时，自动拆成每行最多 6 个，避免横向挤压。
  const flat = [];
  for (const g of groups) {
    const ids = g.ids.filter((id) => byId.has(id));
    if (!ids.length) continue;
    for (let i = 0; i < ids.length; i += 6) flat.push({ label: i === 0 ? g.label : g.label + '（续）', ids: ids.slice(i, i + 6), color: g.color });
  }
  let y = area.y + 2;
  const labelW = 142;
  for (const g of flat) {
    const rowNodes = g.ids.map((id) => byId.get(id));
    const rowH = Math.max(72, ...rowNodes.map((n) => n.h)) + 52;
    bands.push({ label: g.label, x: area.x, y, w: area.w, h: rowH, fill: theme.dark ? mixHex(theme.bg, theme.ink, 0.045) : mixHex(theme.bg, theme.ink, 0.028), stroke: theme.dark ? mixHex(theme.line, theme.bg, 0.55) : mixHex(theme.line, '#FFFFFF', 0.2), labelColor: theme.sub, labelSize: 14 });
    const gap = 28;
    const usable = area.w - labelW - 40;
    // 节点少时不要挤在左边：给每格一个上限，但剩余宽度均分，并让整组在带内居中。
    const each = rowNodes.length <= 3 ? (usable - gap * (rowNodes.length - 1)) / rowNodes.length : Math.min(360, (usable - gap * (rowNodes.length - 1)) / Math.max(1, rowNodes.length));
    const total = each * rowNodes.length + gap * Math.max(0, rowNodes.length - 1);
    let x = area.x + labelW + Math.max(0, (usable - total) / 2);
    for (const n of rowNodes) {
      n.x = x + (each - n.w) / 2;
      n.y = y + (rowH - n.h) / 2;
      x += each + gap;
    }
    y += rowH + 18;
  }
  for (const e of spec.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (a && b) edges.push(connect(a, b, 'v', e));
  }
  return { nodes, edges, bands, guides: [] };
}

function gridLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const cols = nodes.length <= 2 ? 2 : nodes.length <= 4 ? 2 : nodes.length <= 6 ? 3 : 4;
  const gapX = 44;
  const gapY = 38;
  const colW = Math.min(320, (area.w - gapX * (cols - 1)) / cols);
  const rows = [];
  for (let i = 0; i < nodes.length; i += cols) rows.push(nodes.slice(i, i + cols));
  let y = area.y + 2;
  rows.forEach((row) => {
    const rowH = Math.max(...row.map((n) => n.h));
    const total = row.length * colW + gapX * (row.length - 1);
    let x = area.x + area.w / 2 - total / 2;
    for (const n of row) {
      n.x = x + (colW - n.w) / 2;
      n.y = y + (rowH - n.h) / 2;
      x += colW + gapX;
    }
    y += rowH + gapY;
  });
  const edges = [];
  for (const e of spec.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (a && b) edges.push(connect(a, b, 'h', e));
  }
  return { nodes, edges, bands: [], guides: [] };
}

function networkLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const core = byId.get(spec.core) || nodes[0];
  const rest = nodes.filter((n) => n !== core);
  const cx = area.x + area.w / 2;
  const cy = area.y + area.h / 2;
  const rx = Math.min(area.w * 0.34, 520);
  const ry = Math.min(area.h * 0.34, 300);
  core.x = cx - core.w / 2;
  core.y = cy - core.h / 2;
  if (rest.length <= 8) {
    rest.forEach((n, i) => {
      const a = -Math.PI / 2 + (i / Math.max(1, rest.length)) * Math.PI * 2;
      n.x = cx + Math.cos(a) * rx - n.w / 2;
      n.y = cy + Math.sin(a) * ry - n.h / 2;
    });
  } else {
    const inner = rest.slice(0, 8);
    const outer = rest.slice(8);
    inner.forEach((n, i) => {
      const a = -Math.PI / 2 + (i / 8) * Math.PI * 2;
      n.x = cx + Math.cos(a) * rx * 0.7 - n.w / 2;
      n.y = cy + Math.sin(a) * ry * 0.7 - n.h / 2;
    });
    outer.forEach((n, i) => {
      const a = -Math.PI / 2 + (i / Math.max(1, outer.length)) * Math.PI * 2 + 0.2;
      n.x = cx + Math.cos(a) * rx * 1.16 - n.w / 2;
      n.y = cy + Math.sin(a) * ry * 1.16 - n.h / 2;
    });
  }
  const edges = [];
  const explicit = new Set(spec.edges.map((e) => e.from + '>' + e.to));
  for (const e of spec.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (a && b) edges.push(connect(a, b, 'straight', e));
  }
  for (const n of rest) {
    if (!explicit.has(core.id + '>' + n.id) && !explicit.has(n.id + '>' + core.id)) {
      edges.push(connect(core, n, 'straight', { arrow: false, dashed: true }));
    }
  }
  const guides = [{ kind: 'ellipse', cx, cy, rx, ry, dashed: true }];
  return { nodes, edges, bands: [], guides };
}

function swimlaneLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const lanes = spec.lanes.length ? spec.lanes : [...new Set(nodes.map((n) => n.lane || '执行层'))].map((label, i) => ({ id: 'l' + i, label }));
  const bands = [];
  const laneH = Math.max(110, (area.h - 10) / Math.max(1, lanes.length));
  const labelW = 130;
  lanes.forEach((lane, i) => {
    const y = area.y + i * laneH;
    bands.push({ label: lane.label, x: area.x, y, w: area.w, h: laneH - 10, fill: theme.dark ? mixHex(theme.bg, theme.ink, i % 2 ? 0.055 : 0.03) : mixHex(theme.bg, theme.ink, i % 2 ? 0.035 : 0.018), stroke: theme.dark ? mixHex(theme.line, theme.bg, 0.6) : mixHex(theme.line, '#FFFFFF', 0.2), labelColor: theme.sub, labelSize: 15 });
  });
  const byLane = new Map(lanes.map((l) => [l.id, []]));
  nodes.forEach((n) => {
    const raw = spec.nodes.find((x) => x.id === n.id) || {};
    const lane = lanes.find((l) => l.id === raw.lane || l.label === raw.lane) || lanes[0];
    byLane.get(lane.id).push({ n, order: Number(raw.order ?? raw.x ?? 0) });
  });
  const maxCount = Math.max(1, ...([...byLane.values()].map((a) => a.length)));
  const stepX = Math.min(300, (area.w - labelW - 40) / Math.max(1, maxCount));
  for (const [laneId, arr] of byLane) {
    const li = lanes.findIndex((l) => l.id === laneId);
    arr.sort((a, b) => a.order - b.order);
    arr.forEach(({ n }, i) => {
      n.x = area.x + labelW + i * stepX + Math.max(0, (stepX - n.w) / 2);
      n.y = area.y + li * laneH + (laneH - 10 - n.h) / 2;
    });
  }
  const edges = [];
  for (const e of spec.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (a && b) edges.push(connect(a, b, 'h', e));
  }
  return { nodes, edges, bands, guides: [] };
}

function ganttLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const raw = spec.nodes;
  const periods = spec.periods.length ? spec.periods : Array.from({ length: 8 }, (_, i) => 'P' + (i + 1));
  const left = 304;
  const headH = 54;
  // 5 条任务铺满 16:9 页面，而不是全挤在顶部三分之一。
  const rowH = Math.max(56, Math.min(150, (area.h - headH - 20) / Math.max(1, nodes.length)));
  const chartX = area.x + left;
  const chartW = area.w - left - 10;
  const colW = chartW / Math.max(1, periods.length);
  const bands = [{ label: '', x: area.x, y: area.y, w: area.w, h: headH, fill: theme.dark ? mixHex(theme.bg, theme.ink, 0.06) : mixHex(theme.bg, theme.ink, 0.03), stroke: 'none', labelColor: theme.sub, labelSize: 12 }];
  const guides = [];
  for (let i = 0; i <= periods.length; i++) {
    guides.push({ kind: 'line', x1: chartX + i * colW, y1: area.y + headH, x2: chartX + i * colW, y2: area.y + headH + nodes.length * rowH, dashed: true });
  }
  nodes.forEach((n, i) => {
    const r = raw[i] || {};
    const start = Math.max(0, Number(r.start ?? i + 1) - 1);
    const dur = Math.max(1, Number(r.duration ?? 1));
    const y = area.y + headH + i * rowH;
    n.x = chartX + start * colW;
    n.h = Math.max(26, Math.min(42, rowH * 0.32));
    n.y = y + (rowH - n.h) / 2;
    n.w = Math.max(24, dur * colW - 4);
    n.kind = r.milestone ? 'diamond' : 'bar';
    n.fill = n.tone === 'gold' ? theme.gold : theme.acc;
    n.stroke = n.fill;
    n.ink = '#FFFFFF';
    n.titleLines = [n.label];
    n.sublabel = '';
    n.bodyLines = [];
    n.titleSize = 17;
    n.labelX = area.x + 18;
    n.labelY = y + rowH / 2;
    n.progress = clamp(Number(r.progress ?? 0.65), 0, 1);
    n.rowY = y;
  });
  return { nodes, edges: [], bands, guides, periods, left, chartX, chartW, colW, rowH, headH, areaY: area.y };
}

function wireframeLayout(spec, area) {
  const theme = spec.theme;
  const nodes = spec.nodes.map((n, i) => makeNode(n, spec, theme, i));
  const frame = { x: area.x + 16, y: area.y + 8, w: area.w - 32, h: area.h - 16 };
  const barH = 48;
  const bands = [
    { label: '', x: frame.x, y: frame.y, w: frame.w, h: barH, fill: theme.dark ? mixHex(theme.bg, theme.ink, 0.08) : mixHex(theme.bg, theme.ink, 0.04), stroke: theme.line, labelColor: theme.sub, labelSize: 12 },
  ];
  const guides = [{ kind: 'rect', x: frame.x, y: frame.y, w: frame.w, h: frame.h, dashed: true }];
  const innerY = frame.y + barH + 18;
  const innerH = frame.h - barH - 30;
  const innerX = frame.x + 18;
  const innerW = frame.w - 36;
  nodes.forEach((n, i) => {
    const raw = spec.nodes[i] || {};
    const fx = Number(raw.x), fy = Number(raw.y), fw = Number(raw.w), fh = Number(raw.h);
    if ([fx, fy, fw, fh].every(Number.isFinite) && fx <= 1 && fy <= 1 && fw <= 1 && fh <= 1) {
      n.x = innerX + fx * innerW; n.y = innerY + fy * innerH; n.w = Math.max(60, fw * innerW); n.h = Math.max(32, fh * innerH);
    } else {
      const role = String(raw.role || '').toLowerCase();
      if (role === 'header') { n.x = innerX; n.y = innerY; n.w = innerW; n.h = 54; }
      else if (role === 'sidebar') { n.x = innerX; n.y = innerY + 68; n.w = Math.min(220, innerW * 0.24); n.h = innerH - 76; }
      else if (role === 'hero') { n.x = innerX + Math.min(240, innerW * 0.28); n.y = innerY + 68; n.w = innerW - Math.min(240, innerW * 0.28); n.h = Math.min(230, innerH * 0.38); }
      else if (role === 'card') {
        const col = i % 3;
        const w = (innerW - 36) / 3;
        n.x = innerX + col * (w + 18); n.y = innerY + innerH - 168; n.w = w; n.h = 150;
      } else {
        const col = i % 2;
        const w = (innerW - 20) / 2;
        n.x = innerX + col * (w + 20); n.y = innerY + 68 + Math.floor(i / 2) * 74; n.w = w; n.h = 58;
      }
    }
    n.kind = 'wire';
    n.fill = theme.dark ? mixHex(theme.bg, theme.ink, 0.06) : mixHex(theme.bg, theme.ink, 0.025);
    n.stroke = theme.dark ? mixHex(theme.line, theme.bg, 0.45) : mixHex(theme.line, '#FFFFFF', 0.2);
    n.ink = theme.ink;
    n.sub = theme.sub;
    n.titleSize = 15;
  });
  // 浏览器顶栏三个圆点 + 地址条
  bands.push({ label: '', x: frame.x + 16, y: frame.y + 15, w: 8, h: 8, circle: true, fill: '#FF6B6B', stroke: 'none' });
  bands.push({ label: '', x: frame.x + 30, y: frame.y + 15, w: 8, h: 8, circle: true, fill: '#FFC857', stroke: 'none' });
  bands.push({ label: '', x: frame.x + 44, y: frame.y + 15, w: 8, h: 8, circle: true, fill: '#4CD97B', stroke: 'none' });
  bands.push({ label: 'app.example.com / dashboard', x: frame.x + 66, y: frame.y + 11, w: Math.min(360, frame.w * 0.4), h: 18, fill: theme.dark ? mixHex(theme.bg, theme.ink, 0.12) : mixHex(theme.bg, theme.ink, 0.05), stroke: 'none', labelColor: theme.muted, labelSize: 10, align: 'left' });
  return { nodes, edges: [], bands, guides, frame };
}

function titleBlock(spec, W) {
  if (!spec.title || spec.showTitle === false) return null;
  const size = fitFontSize(spec.title, W - M * 2, 46, 26, 2);
  return { text: spec.title, subtitle: spec.subtitle, kicker: spec.kicker, x: M, y: 72, size, subSize: 19, kickerSize: 12 };
}

export function buildDiagram(input, opts = {}) {
  // 外部传进来的 nodes 只是「内容」，还没有量过字；这里统一归一化，避免调用方忘写 bodyLines 就崩。
  const spec = input && input.__laidOut ? input : normalizeDiagram(input);
  const W = opts.width || spec.width;
  const H = opts.height || spec.height;
  const theme = spec.theme;
  const title = titleBlock(spec, W);
  const top = title ? 150 : 60;
  const area = { x: M, y: top, w: W - M * 2, h: H - top - 78 };
  let laid;
  switch (spec.type) {
    case 'mindmap':
    case 'org':
      laid = treeLayout(spec, area);
      break;
    case 'architecture':
      laid = architectureLayout(spec, area);
      break;
    case 'er':
    case 'class':
    case 'uml':
      laid = gridLayout(spec, area);
      break;
    case 'network':
      laid = networkLayout(spec, area);
      break;
    case 'swimlane':
      laid = swimlaneLayout(spec, area);
      break;
    case 'gantt':
      laid = ganttLayout(spec, area);
      break;
    case 'wireframe':
      laid = wireframeLayout(spec, area);
      break;
    default:
      laid = layeredLayout(spec, area);
  }
  const diagram = {
    spec, theme, W, H, title, ...laid,
    footer: spec.footer ? { text: spec.footer, x: M, y: H - 44, size: 12 } : null,
  };
  // gantt 的时间轴是内容的一部分，不参与 fit 的 bbox；其余版式统一缩放到可用区。
  if (spec.type !== 'gantt') fitContent(diagram, area);
  return diagram;
}
