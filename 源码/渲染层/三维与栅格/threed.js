/**
 * threed.js — 参数化 3D（等距投影），产物全部是「直边多边形」：
 *   · SVG 里是 <polygon>，PNG 直接栅格化；
 *   · pptx 里是 freeform 形状，每一个面都能单独选中改色/改点。
 * 取舍：不做任意 GLB 导入（那需要渲染引擎，导出即变图片，违反可编辑原则）；
 * 做的是汇报里真正用得到的三种体：长方体、圆柱、圆环，以及它们的堆叠场景。
 */

const COS30 = Math.cos(Math.PI / 6);

export const THREE_D_PALETTES = {
  tech: { bg0: '#050B18', bg1: '#0C1B33', acc: '#22D3EE', acc2: '#3B82F6', ink: '#E8F1FF', sub: '#8FA8C8', top: '#2B6CB0', side1: '#1B4A86', side2: '#12325C', line: '#7DD3FC' },
  police: { bg0: '#04101F', bg1: '#082445', acc: '#00A8FF', acc2: '#1E5FA8', ink: '#EAF4FF', sub: '#93B4D6', top: '#1E5A96', side1: '#123B66', side2: '#0B2745', line: '#5FC6FF' },
  light: { bg0: '#F4F8FD', bg1: '#E4EDF8', acc: '#1E6FD9', acc2: '#7FB2F0', ink: '#0C2340', sub: '#4A6B8C', top: '#8FC0F2', side1: '#5E9BDD', side2: '#3D78B8', line: '#1E6FD9' },
};

function mix(a, b, t) {
  const pa = a.replace('#', '');
  const pb = b.replace('#', '');
  const n = (h, i) => parseInt(h.slice(i, i + 2), 16);
  const c = [0, 2, 4].map((i) => Math.round(n(pa, i) * (1 - t) + n(pb, i) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

function makeProjector(cx, cy, scale) {
  return (x, y, z) => [cx + (x - y) * COS30 * scale, cy + (x + y) * 0.5 * scale - z * scale];
}

function poly(pts, fill, opacity = 1, stroke = 'none', strokeW = 0) {
  return { pts, fill, opacity, stroke, strokeW };
}

export function cuboid(project, { x = 0, y = 0, z = 0, w = 1, d = 1, h = 1, pal }) {
  const P = (a, b, c) => project(x + a, y + b, z + c);
  const top = [P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)];
  const right = [P(w, 0, 0), P(w, d, 0), P(w, d, h), P(w, 0, h)];
  const left = [P(0, d, 0), P(w, d, 0), P(w, d, h), P(0, d, h)];
  return [
    poly(left, pal.side2, 1, mix(pal.side2, '#000000', 0.25), 1),
    poly(right, pal.side1, 1, mix(pal.side1, pal.line, 0.25), 1),
    poly(top, pal.top, 1, mix(pal.top, pal.line, 0.5), 1.2),
  ];
}

export function cylinder(project, { x = 0, y = 0, z = 0, r = 1, h = 1, seg = 40, pal }) {
  const faces = [];
  const ring = (zz) => Array.from({ length: seg }, (_, i) => {
    const t = (i / seg) * Math.PI * 2;
    return { t, p: project(x + Math.cos(t) * r, y + Math.sin(t) * r, zz) };
  });
  const bot = ring(z);
  const top = ring(z + h);
  const side = [];
  for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    const facing = Math.cos(t) + Math.sin(t);
    if (facing <= 0) continue;
    const j = (i + 1) % seg;
    side.push({ d: facing, face: poly([top[i].p, top[j].p, bot[j].p, bot[i].p], mix(pal.side1, pal.side2, 0.35 - facing * 0.12), 1, 'none', 0) });
  }
  side.sort((a, b) => a.d - b.d);
  faces.push(...side.map((s) => s.face));
  faces.push(poly(top.map((p) => p.p), pal.top, 1, mix(pal.top, pal.line, 0.45), 1.2));
  return faces;
}

export function ring3d(project, { x = 0, y = 0, z = 0, rOuter = 2, rInner = 1.2, h = 0.35, seg = 48, pal }) {
  const circle = (r, zz) => Array.from({ length: seg }, (_, i) => {
    const t = (i / seg) * Math.PI * 2;
    return project(x + Math.cos(t) * r, y + Math.sin(t) * r, zz);
  });
  const oT = circle(rOuter, z + h);
  const iT = circle(rInner, z + h);
  const oB = circle(rOuter, z);
  const iB = circle(rInner, z);
  const faces = [];
  for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    const j = (i + 1) % seg;
    if (Math.cos(t) + Math.sin(t) > 0) {
      faces.push(poly([oT[i], oT[j], oB[j], oB[i]], mix(pal.side1, pal.side2, 0.2), 1, 'none', 0));
      faces.push(poly([iT[j], iT[i], iB[i], iB[j]], mix(pal.side2, '#000000', 0.25), 1, 'none', 0));
    }
  }
  faces.push(poly([...oT, ...iT.slice().reverse()], pal.top, 1, mix(pal.top, pal.line, 0.5), 1.4));
  return faces;
}

export function stack3d(project, { x = 0, y = 0, z = 0, w = 5, d = 5, gap = 0.5, layers = 3, pal, shrink = 0.78 }) {
  const faces = [];
  for (let i = 0; i < layers; i++) {
    const k = 1 - i * (1 - shrink) * 0.55;
    faces.push(...cuboid(project, {
      x: x + (w * (1 - k)) / 2,
      y: y + (d * (1 - k)) / 2,
      z: z + i * gap,
      w: w * k,
      d: d * k,
      h: 0.16,
      pal: { ...pal, top: mix(pal.top, '#FFFFFF', i * 0.16), side1: mix(pal.side1, '#FFFFFF', i * 0.12), side2: mix(pal.side2, '#FFFFFF', i * 0.1) },
    }));
  }
  return faces;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function render3D({
  kind = 'core',
  title = '数据底座',
  subtitle = '',
  caption = '',
  palette = 'tech',
  w = 1920,
  h = 1080,
  seed = 7,
} = {}) {
  const pal = THREE_D_PALETTES[palette] || THREE_D_PALETTES.tech;
  // 左文右物：文字安全区固定在左侧 46%，三维体放在右侧，两者永不重叠。
  const cx = w * 0.755;
  const cy = h * 0.615;
  const scale = Math.min(w, h) / 1080 * 58;
  const project = makeProjector(cx, cy, scale);
  const faces = [];

  if (kind === 'cube') {
    faces.push(...cuboid(project, { x: -1.2, y: -1.2, z: 0.9, w: 2.4, d: 2.4, h: 2.4, pal }));
  } else if (kind === 'cylinder') {
    faces.push(...cylinder(project, { x: 0, y: 0, z: 0.6, r: 1.8, h: 2.4, pal }));
  } else if (kind === 'ring') {
    faces.push(...ring3d(project, { x: 0, y: 0, z: 1.2, rOuter: 2.4, rInner: 1.5, h: 0.5, pal }));
  } else if (kind === 'stack') {
    faces.push(...stack3d(project, { x: -3, y: -3, z: 0, w: 6, d: 6, gap: 0.9, layers: 4, pal }));
  } else {
    faces.push(...stack3d(project, { x: -3.2, y: -3.2, z: 0, w: 6.4, d: 6.4, gap: 0.85, layers: 4, pal }));
    faces.push(...cuboid(project, { x: -1.5, y: -1.5, z: 3.1, w: 3, d: 3, h: 2.1, pal }));
    const sats = [[-4.6, -3.6, 3.2], [4.2, -2.4, 3.8], [-3.8, 4.4, 3.4], [4.6, 4.0, 3.0], [0, -5.4, 4.2], [0.6, 5.6, 3.6]];
    sats.forEach(([sx, sy, sz], i) => {
      faces.push(...cuboid(project, { x: sx - 0.45, y: sy - 0.45, z: sz, w: 0.9, d: 0.9, h: 0.9, pal: { ...pal, top: mix(pal.top, pal.acc, 0.45 + i * 0.05) } }));
    });
  }

  const body = faces.map((f) => {
    const pts = f.pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const st = f.stroke && f.stroke !== 'none' ? ' stroke="' + f.stroke + '" stroke-width="' + f.strokeW + '"' : '';
    return '<polygon points="' + pts + '" fill="' + f.fill + '" opacity="' + f.opacity + '"' + st + '/>';
  }).join('');

  const floorY = project(0, 0, 0)[1] + 40;
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">',
    '<defs>',
    '<linearGradient id="t3bg" x1="0" y1="0" x2="0.6" y2="1">',
    '<stop offset="0" stop-color="' + pal.bg0 + '"/><stop offset="1" stop-color="' + pal.bg1 + '"/>',
    '</linearGradient>',
    '<radialGradient id="t3glow" cx="0.5" cy="0.5" r="0.5">',
    '<stop offset="0" stop-color="' + pal.acc + '" stop-opacity="0.30"/><stop offset="1" stop-color="' + pal.acc + '" stop-opacity="0"/>',
    '</radialGradient>',
    '<radialGradient id="t3shadow" cx="0.5" cy="0.5" r="0.5">',
    '<stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="1" stop-color="#000" stop-opacity="0"/>',
    '</radialGradient>',
    '</defs>',
    '<rect width="' + w + '" height="' + h + '" fill="url(#t3bg)"/>',
    '<ellipse cx="' + cx + '" cy="' + (cy - 10) + '" rx="' + (w * 0.26) + '" ry="' + (h * 0.34) + '" fill="url(#t3glow)"/>',
    '<ellipse cx="' + cx + '" cy="' + floorY + '" rx="' + (w * 0.20) + '" ry="' + (h * 0.070) + '" fill="url(#t3shadow)"/>',
    '<g>' + body + '</g>',
    '<text x="96" y="118" font-family="Consolas,monospace" font-size="17" letter-spacing="5" fill="' + pal.acc + '">PARAMETRIC 3D · EDITABLE FACES</text>',
    '<text x="96" y="212" font-family="Microsoft YaHei,PingFang SC,sans-serif" font-size="56" font-weight="700" fill="' + pal.ink + '">' + esc(title) + '</text>',
    subtitle && subtitle !== 'PARAMETRIC 3D · EDITABLE FACES' ? '<text x="98" y="254" font-family="Consolas,monospace" font-size="16" letter-spacing="2.5" fill="' + pal.sub + '">' + esc(subtitle) + '</text>' : '',
    caption ? '<text x="96" y="' + (h - 64) + '" font-family="Microsoft YaHei,sans-serif" font-size="17" fill="' + pal.sub + '">' + esc(caption) + '</text>' : '',
    '<rect x="96" y="178" width="64" height="3" fill="' + pal.acc + '"/>',
    '</svg>',
  ].filter(Boolean).join('');

  const shapes = faces.map((f) => ({ pts: f.pts.map((p) => [Number(p[0].toFixed(1)), Number(p[1].toFixed(1))]), fill: f.fill, opacity: f.opacity }));
  // 文字单独给一份：导出 pptx 时背景只留多边形，文字用真文本框，避免“图片里有字、文本框里又有字”的重影。
  const texts = [
    { text: 'PARAMETRIC 3D · EDITABLE FACES', x: 96, y: 100, size: 17, fill: pal.acc, font: 'Consolas', w: 620 },
    { text: title, x: 96, y: 172, size: 56, fill: pal.ink, font: 'Microsoft YaHei', bold: true, w: 640 },
    ...(subtitle && subtitle !== 'PARAMETRIC 3D · EDITABLE FACES' ? [{ text: subtitle, x: 98, y: 236, size: 16, fill: pal.sub, font: 'Consolas', w: 620 }] : []),
    ...(caption ? [{ text: caption, x: 96, y: h - 82, size: 17, fill: pal.sub, font: 'Microsoft YaHei', w: 900 }] : []),
  ];
  const bgSvg = svg.replace(/<text[\s\S]*?<\/text>/g, '');
  return { svg, bgSvg, shapes, texts, palette: pal, meta: { kind, palette, faces: faces.length, w, h } };
}
