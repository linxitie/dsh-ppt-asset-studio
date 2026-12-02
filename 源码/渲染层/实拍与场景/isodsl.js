/**
 * isodsl.js — 参数化 2.5D 等距场景编译器（v1）
 *
 * 设计原则（对应《优化方案.txt》）：
 *   能用参数算出来的，绝不让模型画出来。
 *   模型只输出 {preset, layers, nodes, links, notes} 这样十几到几十个字段的场景 JSON，
 *   本文件负责投影、材质、光效、连线、标签、版式，渲染成一张 1920x1080 SVG。
 *
 * 坐标：x/y 为等距平面网格（可为小数），z 为高度层。u 为一个网格边长（px）。
 * 投影：sx = ox + (x - y) * COS30 * u；sy = oy + (x + y) * SIN30 * u - z * u
 */

export const W = 1920;
export const H = 1080;
export const M = 120;
const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

const nf = (v) => Number(v).toFixed(2);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const ISO_MATERIALS = {
  tech:    { top: '#3C86E8', left: '#17427E', right: '#0B2445', edge: '#8FD0FF', glow: '#2E9BFF', ink: '#DCEBFF' },
  deep:    { top: '#2A6EA8', left: '#0C2B49', right: '#061A2C', edge: '#5FB6FF', glow: '#00A8FF', ink: '#CFE6FF' },
  ice:     { top: '#9FD8FF', left: '#4F9BD4', right: '#2C6FA8', edge: '#E6F7FF', glow: '#7FD8FF', ink: '#0B2445' },
  glass:   { top: 'rgba(150,215,255,0.30)', left: 'rgba(42,110,168,0.26)', right: 'rgba(8,38,64,0.34)', edge: 'rgba(120,220,255,0.78)', glow: '#45D6FF', ink: '#DCEBFF' },
  paper:   { top: '#FFFFFF', left: '#DCE7F2', right: '#B9CBDD', edge: '#7FA6C8', glow: '#7FB6E8', ink: '#16324F' },
  gold:    { top: '#E8C98A', left: '#B08A46', right: '#7A5B24', edge: '#FFE7B0', glow: '#E8B860', ink: '#2A1C08' },
  red:     { top: '#D9484E', left: '#8E1F27', right: '#5A1118', edge: '#FF9A9A', glow: '#E23E57', ink: '#FFE8E8' },
};

export const ISO_PRESETS = {
  'tech-blue': {
    bg: ['#061426', '#0A2340', '#020912'], grid: '#5FA8E8', gridOp: 0.085,
    accent: '#38B6FF', accent2: '#7CE7FF', ink: '#EAF4FF', sub: '#8FB4D6',
    material: 'tech', page: 'dark', glow: 0.34,
  },
  'police-night': {
    bg: ['#04101F', '#082A4A', '#01060D'], grid: '#3F8FD0', gridOp: 0.075,
    accent: '#00C2FF', accent2: '#FF4D5A', ink: '#E8F4FF', sub: '#7EA6C8',
    material: 'deep', page: 'dark', glow: 0.42,
  },
  'glass-light': {
    bg: ['#F7FAFD', '#E8F1F8', '#DCE8F3'], grid: '#7FA6C8', gridOp: 0.12,
    accent: '#2E7BE0', accent2: '#18B6C9', ink: '#10263D', sub: '#5C7893',
    material: 'glass', page: 'light', glow: 0.18,
  },
  'blueprint': {
    bg: ['#F2F7FC', '#E4EFF9', '#D6E6F4'], grid: '#2E6BD6', gridOp: 0.13,
    accent: '#1E5FBF', accent2: '#E23E57', ink: '#0C2340', sub: '#54708C',
    material: 'paper', page: 'light', glow: 0.12,
  },
  'red-gold': { bg: ['#250607', '#4A0E12', '#120304'], grid: '#E0B36A', gridOp: 0.07, accent: '#E0B36A', accent2: '#FF5A5F', ink: '#FFF1E0', sub: '#D9A8A0', material: 'red', page: 'dark', glow: 0.34 },
  'gold-ink': {
    bg: ['#0E1418', '#1A232A', '#070B0E'], grid: '#C9A96A', gridOp: 0.08,
    accent: '#E8C98A', accent2: '#8FD0FF', ink: '#F4EBDD', sub: '#A79B86',
    material: 'gold', page: 'dark', glow: 0.26,
  },
};

function defs(p) {
  const mats = Object.entries(ISO_MATERIALS).map(([k, m]) =>
    '<linearGradient id="m-' + k + '-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + m.top + '" stop-opacity="0.98"/><stop offset="100%" stop-color="' + m.top + '" stop-opacity="0.74"/></linearGradient>'
    + '<linearGradient id="m-' + k + '-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + m.left + '"/><stop offset="100%" stop-color="' + m.left + '" stop-opacity="0.55"/></linearGradient>'
    + '<linearGradient id="m-' + k + '-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + m.right + '"/><stop offset="100%" stop-color="' + m.right + '" stop-opacity="0.62"/></linearGradient>'
    // 顶面用径向高光而不是一条斜渐变：等距块的"高光在左上、暗部在右下"更接近参考图的四阶着色。
    + '<radialGradient id="m-' + k + '-top" cx="34%" cy="26%" r="82%"><stop offset="0%" stop-color="' + m.top + '" stop-opacity="1"/><stop offset="58%" stop-color="' + m.top + '" stop-opacity="0.92"/><stop offset="100%" stop-color="' + m.left + '" stop-opacity="0.88"/></radialGradient>'
  ).join('');
  return '<defs>' + mats
    + '<radialGradient id="bgGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="' + p.glow + '"/><stop offset="52%" stop-color="' + p.accent + '" stop-opacity="' + (p.glow * 0.28).toFixed(3) + '"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="vig" cx="50%" cy="44%" r="76%"><stop offset="0%" stop-color="' + p.bg[1] + '" stop-opacity="0"/><stop offset="70%" stop-color="' + p.bg[2] + '" stop-opacity="' + (p.page === 'dark' ? 0.30 : 0.12) + '"/><stop offset="100%" stop-color="' + p.bg[2] + '" stop-opacity="' + (p.page === 'dark' ? 0.86 : 0.28) + '"/></radialGradient>'
    + '<linearGradient id="hair" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0"/><stop offset="40%" stop-color="' + p.accent + '" stop-opacity="0.55"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="fadeB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + p.bg[0] + '" stop-opacity="0"/><stop offset="100%" stop-color="' + p.bg[0] + '" stop-opacity="0.92"/></linearGradient>'
    + '<filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="18"/></filter>'
    + '<filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    + '<filter id="glowSoft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    + '<filter id="contact" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="6"/></filter>'
    + '<filter id="rim" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    + '</defs>';
}

function pageBg(p, seed = 1) {
  let s = '<rect width="' + W + '" height="' + H + '" fill="url(#pageGrad)"/>';
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#vig)"/>';
  // 细网格：只保留 1px，低透明度，读作"制图纸"
  const step = 64;
  for (let x = 0; x <= W; x += step) s += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '" stroke="' + p.grid + '" stroke-opacity="' + (p.gridOp * 0.55) + '" stroke-width="1"/>';
  for (let y = 0; y <= H; y += step) s += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="' + p.grid + '" stroke-opacity="' + (p.gridOp * 0.55) + '" stroke-width="1"/>';
  s += '<circle cx="' + nf(W * 0.64) + '" cy="' + nf(H * 0.46) + '" r="' + nf(W * 0.46) + '" fill="url(#bgGlow)"/>';
  if (p.page === 'dark') {
    s += '<rect x="0" y="0" width="' + W + '" height="2" fill="url(#hair)" opacity="0.9"/>';
    s += '<rect x="0" y="' + (H - 2) + '" width="' + W + '" height="2" fill="url(#hair)" opacity="0.35"/>';
  }
  return s;
}

function proj(x, y, z, u, ox, oy) {
  return [ox + (x - y) * COS30 * u, oy + (x + y) * SIN30 * u - z * u];
}

function poly(pts, fill, extra = '') {
  return '<polygon points="' + pts.map(q => nf(q[0]) + ',' + nf(q[1])).join(' ') + '" fill="' + fill + '" ' + extra + '/>';
}

function box(x, y, z, a, h, u, ox, oy, mat, o = {}) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.tech;
  const op = o.op == null ? 1 : o.op;
  const top = [];
  const bot = [];
  for (const [dx, dy] of [[-a, -a], [a, -a], [a, a], [-a, a]]) {
    top.push(proj(x + dx, y + dy, z + h, u, ox, oy));
    bot.push(proj(x + dx, y + dy, z, u, ox, oy));
  }
  let s = '<g opacity="' + op + '"' + (o.glow ? ' filter="url(#glowSoft)"' : '') + '>';
  // 侧面：只画朝向观众的两面（右下 + 左下）
  s += poly([bot[1], bot[2], top[2], top[1]], 'url(#m-' + mat + '-r)', 'stroke="' + m.edge + '" stroke-opacity="0.36" stroke-width="1"');
  s += poly([bot[2], bot[3], top[3], top[2]], 'url(#m-' + mat + '-l)', 'stroke="' + m.edge + '" stroke-opacity="0.30" stroke-width="1"');
  s += poly(top, 'url(#m-' + mat + '-t)', 'stroke="' + m.edge + '" stroke-opacity="0.62" stroke-width="1.15"');
  // 顶面内描边 + 一边高光，避免"纯色块"
  s += '<polygon points="' + top.map(q => nf(q[0]) + ',' + nf(q[1])).join(' ') + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="0.8" transform="translate(0,-2)"/>';
  s += '<line x1="' + nf(top[0][0]) + '" y1="' + nf(top[0][1]) + '" x2="' + nf(top[1][0]) + '" y2="' + nf(top[1][1]) + '" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.2"/>';
  if (o.icon) s += glyph(o.icon, (top[0][0] + top[2][0]) / 2, (top[0][1] + top[2][1]) / 2 - 3, a * u * 0.55, o.iconColor || m.ink, 0.95);
  if (o.win) {
    // 玻璃幕墙：在朝前的两个侧面上画细窗格，远看是"楼"而不是"块"
    const face = (p0, p1, p2, p3, cols, rows) => {
      let q = '';
      for (let c = 1; c < cols; c++) {
        const t = c / cols;
        const ax = p0[0] + (p1[0] - p0[0]) * t, ay = p0[1] + (p1[1] - p0[1]) * t;
        const bx = p3[0] + (p2[0] - p3[0]) * t, by = p3[1] + (p2[1] - p3[1]) * t;
        q += '<line x1="' + nf(ax) + '" y1="' + nf(ay) + '" x2="' + nf(bx) + '" y2="' + nf(by) + '" stroke="#BFE8FF" stroke-opacity="0.16" stroke-width="0.8"/>';
      }
      for (let r = 1; r < rows; r++) {
        const t = r / rows;
        q += '<line x1="' + nf(p0[0] + (p3[0] - p0[0]) * t) + '" y1="' + nf(p0[1] + (p3[1] - p0[1]) * t) + '" x2="' + nf(p1[0] + (p2[0] - p1[0]) * t) + '" y2="' + nf(p1[1] + (p2[1] - p1[1]) * t) + '" stroke="#BFE8FF" stroke-opacity="0.12" stroke-width="0.8"/>';
      }
      return q;
    };
    s += face(bot[1], bot[2], top[2], top[1], 3, Math.max(2, Math.round(h * 3)));
    s += face(bot[2], bot[3], top[3], top[2], 2, Math.max(2, Math.round(h * 3)));
  }
  s += '</g>';
  return s;
}

function slab(x, y, z, a, th, u, ox, oy, mat, o = {}) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.glass;
  const top = [];
  const bot = [];
  for (const [dx, dy] of [[-a, -a], [a, -a], [a, a], [-a, a]]) {
    top.push(proj(x + dx, y + dy, z + th / u, u, ox, oy));
    bot.push(proj(x + dx, y + dy, z, u, ox, oy));
  }
  let s = '<g opacity="' + (o.op == null ? 1 : o.op) + '">';
  s += poly([bot[1], bot[2], top[2], top[1]], 'url(#m-' + mat + '-r)', 'stroke="' + m.edge + '" stroke-opacity="0.30" stroke-width="1"');
  s += poly([bot[2], bot[3], top[3], top[2]], 'url(#m-' + mat + '-l)', 'stroke="' + m.edge + '" stroke-opacity="0.26" stroke-width="1"');
  s += poly(top, 'url(#m-' + mat + '-t)', 'stroke="' + m.edge + '" stroke-opacity="0.55" stroke-width="1.2"');
  s += '<polygon points="' + top.map(q => nf(q[0]) + ',' + nf(q[1])).join(' ') + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="0.7" transform="translate(0,-1)"/>';
  if (o.grid) {
    // 底座网格：细线，做出"平台"而不是"一片色块"
    for (let i = -a; i <= a + 0.001; i += a / 3) {
      const p1 = proj(x + i, y - a, z + th / u, u, ox, oy);
      const p2 = proj(x + i, y + a, z + th / u, u, ox, oy);
      const p3 = proj(x - a, y + i, z + th / u, u, ox, oy);
      const p4 = proj(x + a, y + i, z + th / u, u, ox, oy);
      s += '<line x1="' + nf(p1[0]) + '" y1="' + nf(p1[1]) + '" x2="' + nf(p2[0]) + '" y2="' + nf(p2[1]) + '" stroke="' + m.edge + '" stroke-opacity="0.14" stroke-width="0.8"/>';
      s += '<line x1="' + nf(p3[0]) + '" y1="' + nf(p3[1]) + '" x2="' + nf(p4[0]) + '" y2="' + nf(p4[1]) + '" stroke="' + m.edge + '" stroke-opacity="0.14" stroke-width="0.8"/>';
    }
  }
  s += '</g>';
  return s;
}

function glyph(kind, cx, cy, size, color, op = 1) {
  const s = size / 2;
  const g = (inner) => '<g transform="translate(' + nf(cx) + ',' + nf(cy) + ')" opacity="' + op + '" fill="none" stroke="' + color + '" stroke-width="' + Math.max(1.2, size * 0.075) + '" stroke-linecap="round" stroke-linejoin="round">' + inner + '</g>';
  switch (kind) {
    case 'db': return g('<ellipse cx="0" cy="' + (-s * 0.45) + '" rx="' + (s * 0.72) + '" ry="' + (s * 0.26) + '"/><path d="M' + (-s * 0.72) + ' ' + (-s * 0.45) + 'v' + (s * 0.9) + 'c0 ' + (s * 0.16) + ' ' + (s * 0.32) + ' ' + (s * 0.28) + ' ' + (s * 0.72) + ' ' + (s * 0.28) + 's' + (s * 0.72) + ' -' + (s * 0.12) + ' ' + (s * 0.72) + ' -' + (s * 0.28) + 'v-' + (s * 0.9) + '"/><path d="M' + (-s * 0.72) + ' ' + (-s * 0.12) + 'c0 ' + (s * 0.16) + ' ' + (s * 0.32) + ' ' + (s * 0.28) + ' ' + (s * 0.72) + ' ' + (s * 0.28) + 's' + (s * 0.72) + ' -' + (s * 0.12) + ' ' + (s * 0.72) + ' -' + (s * 0.28) + '"/>');
    case 'server': return g('<rect x="' + (-s * 0.66) + '" y="' + (-s * 0.78) + '" width="' + (s * 1.32) + '" height="' + (s * 1.56) + '" rx="' + (s * 0.1) + '"/><line x1="' + (-s * 0.66) + '" y1="' + (-s * 0.25) + '" x2="' + (s * 0.66) + '" y2="' + (-s * 0.25) + '"/><line x1="' + (-s * 0.66) + '" y1="' + (s * 0.25) + '" x2="' + (s * 0.66) + '" y2="' + (s * 0.25) + '"/><circle cx="' + (-s * 0.42) + '" cy="' + (-s * 0.52) + '" r="' + (s * 0.07) + '" fill="' + color + '"/><circle cx="' + (-s * 0.42) + '" cy="' + 0 + '" r="' + (s * 0.07) + '" fill="' + color + '"/>');
    case 'cloud': return g('<path d="M' + (-s * 0.78) + ' ' + (s * 0.3) + 'a' + (s * 0.34) + ' ' + (s * 0.34) + ' 0 0 1 0-' + (s * 0.66) + 'a' + (s * 0.42) + ' ' + (s * 0.42) + ' 0 0 1 ' + (s * 0.8) + ' -' + (s * 0.16) + 'a' + (s * 0.36) + ' ' + (s * 0.36) + ' 0 0 1 ' + (s * 0.52) + ' ' + (s * 0.34) + 'a' + (s * 0.3) + ' ' + (s * 0.3) + ' 0 0 1 -' + (s * 0.18) + ' ' + (s * 0.48) + 'z"/>');
    case 'shield': return g('<path d="M0 ' + (-s * 0.84) + 'l' + (s * 0.68) + ' ' + (s * 0.28) + 'v' + (s * 0.42) + 'c0 ' + (s * 0.46) + ' -' + (s * 0.28) + ' ' + (s * 0.74) + ' -' + (s * 0.68) + ' ' + (s * 0.86) + 'c-' + (s * 0.4) + ' -' + (s * 0.12) + ' -' + (s * 0.68) + ' -' + (s * 0.4) + ' -' + (s * 0.68) + ' -' + (s * 0.86) + 'v-' + (s * 0.42) + 'z"/><path d="M-' + (s * 0.22) + ' ' + 0 + 'l' + (s * 0.16) + ' ' + (s * 0.18) + 'l' + (s * 0.32) + ' -' + (s * 0.36) + '"/>');
    case 'screen': return g('<rect x="' + (-s * 0.82) + '" y="' + (-s * 0.6) + '" width="' + (s * 1.64) + '" height="' + (s * 1.04) + '" rx="' + (s * 0.08) + '"/><line x1="' + (-s * 0.28) + '" y1="' + (s * 0.44) + '" x2="' + (s * 0.28) + '" y2="' + (s * 0.44) + '"/><line x1="0" y1="' + (s * 0.44) + '" x2="0" y2="' + (s * 0.62) + '"/>');
    case 'video': return g('<rect x="' + (-s * 0.82) + '" y="' + (-s * 0.54) + '" width="' + (s * 1.02) + '" height="' + (s * 1.08) + '" rx="' + (s * 0.1) + '"/><path d="M' + (s * 0.2) + ' ' + (-s * 0.22) + 'l' + (s * 0.62) + ' -' + (s * 0.32) + 'v' + (s * 1.08) + 'l-' + (s * 0.62) + ' -' + (s * 0.32) + 'z"/>');
    case 'user': return g('<circle cx="0" cy="' + (-s * 0.42) + '" r="' + (s * 0.3) + '"/><path d="M-' + (s * 0.6) + ' ' + (s * 0.78) + 'c0-' + (s * 0.4) + ' ' + (s * 0.27) + ' -' + (s * 0.58) + ' ' + (s * 0.6) + ' -' + (s * 0.58) + 's' + (s * 0.6) + ' ' + (s * 0.18) + ' ' + (s * 0.6) + ' ' + (s * 0.58) + '"/>');
    case 'flow': return g('<circle cx="' + (-s * 0.62) + '" cy="' + (s * 0.3) + '" r="' + (s * 0.18) + '"/><circle cx="' + (s * 0.62) + '" cy="' + (-s * 0.2) + '" r="' + (s * 0.18) + '"/><path d="M-' + (s * 0.44) + ' ' + (s * 0.16) + 'C-' + (s * 0.1) + ' -' + (s * 0.5) + ' ' + (s * 0.18) + ' ' + (s * 0.42) + ' ' + (s * 0.44) + ' ' + (s * 0.02) + '"/>');
    default: return g('<circle cx="0" cy="0" r="' + (s * 0.5) + '"/>');
  }
}

function label(cx, cy, cn, en, p, o = {}) {
  const color = o.color || p.ink;
  const sub = o.sub || p.sub;
  const halo = o.halo ? ' stroke="' + o.halo + '" stroke-width="3" paint-order="stroke"' : '';
  let s = '';
  if (o.leader) {
    s += '<line x1="' + nf(cx) + '" y1="' + nf(cy - 14) + '" x2="' + nf(cx) + '" y2="' + nf(cy - 14 - o.leader) + '" stroke="' + p.accent + '" stroke-opacity="0.5" stroke-width="1"/>';
    s += '<circle cx="' + nf(cx) + '" cy="' + nf(cy - 14 - o.leader) + '" r="2.2" fill="' + p.accent + '" opacity="0.8"/>';
  }
  s += '<text x="' + nf(cx) + '" y="' + nf(cy) + '" text-anchor="' + (o.anchor || 'middle') + '" font-family="Microsoft YaHei, PingFang SC, Noto Sans SC" font-size="' + (o.size || 21) + '" font-weight="600" fill="' + color + '" letter-spacing="1"' + halo + '>' + esc(cn) + '</text>';
  if (en) s += '<text x="' + nf(cx) + '" y="' + nf(cy + (o.size || 21) * 0.82) + '" text-anchor="' + (o.anchor || 'middle') + '" font-family="Consolas, monospace" font-size="' + (o.enSize || 10.5) + '" fill="' + sub + '" letter-spacing="2"' + halo + '>' + esc(en) + '</text>';
  return s;
}

function link(a, b, u, ox, oy, p, o = {}) {
  const [x1, y1] = proj(a.x, a.y, (a.z || 0) + (a.h || 0), u, ox, oy);
  const [x2, y2] = proj(b.x, b.y, (b.z || 0) + (b.h || 0), u, ox, oy);
  const mx = (x1 + x2) / 2;
  const my = Math.min(y1, y2) - (o.arc || 56);
  const path = 'M' + nf(x1) + ' ' + nf(y1) + ' Q' + nf(mx) + ' ' + nf(my) + ' ' + nf(x2) + ' ' + nf(y2);
  const color = o.color || p.accent;
  let s = '<g opacity="' + (o.op == null ? 0.95 : o.op) + '">';
  s += '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-opacity="0.18" stroke-width="' + (o.width || 2.2) * 3.2 + '" filter="url(#soft)"/>';
  s += '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-opacity="0.72" stroke-width="' + (o.width || 2.2) + '" stroke-dasharray="' + (o.dash ? '7 7' : '0') + '"/>';
  // 流动光点：静态 SVG 里给出 4 个不同位置，拼版后仍读作"在流"
  const dots = o.dots == null ? 4 : o.dots;
  const phase = p.time || 0;
  for (let i = 0; i < dots; i++) {
    const t = ((i + 0.5) / dots + phase) % 1;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    s += '<circle cx="' + nf(x) + '" cy="' + nf(y) + '" r="' + (i === dots - 1 ? 3.6 : 2.2) + '" fill="' + (o.dotColor || '#FFFFFF') + '" opacity="' + (0.35 + 0.16 * i) + '"/>';
  }
  if (o.label) s += '<text x="' + nf(mx) + '" y="' + nf(my - 12) + '" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC" font-size="13" fill="' + (o.labelColor || p.ink) + '" opacity="0.86" letter-spacing="1">' + esc(o.label) + '</text>';
  s += '</g>';
  return s;
}

function orbit(cx, cy, rx, ry, p, op = 0.3, rot = 0) {
  return '<g transform="rotate(' + rot + ' ' + nf(cx) + ' ' + nf(cy) + ')"><ellipse cx="' + nf(cx) + '" cy="' + nf(cy) + '" rx="' + nf(rx) + '" ry="' + nf(ry) + '" fill="none" stroke="' + p.accent + '" stroke-opacity="' + op + '" stroke-width="1" stroke-dasharray="5 9"/></g>';
}

function titleBlock(p, t, o = {}) {
  if (!t.title && !t.eyebrow) return '';
  let s = '';
  s += '<line x1="' + M + '" y1="' + (o.y || 136) + '" x2="' + (M + 56) + '" y2="' + (o.y || 136) + '" stroke="' + p.accent + '" stroke-width="2"/>';
  if (t.eyebrow) s += '<text x="' + (M + 70) + '" y="' + ((o.y || 136) + 5) + '" font-family="Consolas, monospace" font-size="14" fill="' + p.accent + '" letter-spacing="4">' + esc(t.eyebrow) + '</text>';
  if (t.title) {
    const size = o.size || 56;
    s += '<text x="' + M + '" y="' + ((o.y || 136) + 78) + '" font-family="Microsoft YaHei, PingFang SC, Noto Sans SC" font-size="' + size + '" font-weight="700" fill="' + p.ink + '" letter-spacing="1">' + esc(t.title) + '</text>';
    s += '<rect x="' + M + '" y="' + ((o.y || 136) + 96) + '" width="92" height="3" fill="' + p.accent + '"/>';
  }
  if (t.subtitle) s += '<text x="' + M + '" y="' + ((o.y || 136) + 128) + '" font-family="Microsoft YaHei, PingFang SC" font-size="20" fill="' + p.sub + '" letter-spacing="1">' + esc(t.subtitle) + '</text>';
  return s;
}

function notes(items, p, x = M, y = 640) {
  let s = '';
  items.forEach((n, i) => {
    const yy = y + i * 96;
    s += '<text x="' + x + '" y="' + yy + '" font-family="Consolas, monospace" font-size="24" fill="' + p.accent + '" letter-spacing="1">0' + (i + 1) + '</text>';
    s += '<text x="' + (x + 48) + '" y="' + yy + '" font-family="Microsoft YaHei, PingFang SC" font-size="19" fill="' + p.ink + '" font-weight="600" letter-spacing="0.5">' + esc(n[0] || n) + '</text>';
    if (n[1]) s += '<text x="' + (x + 48) + '" y="' + (yy + 25) + '" font-family="Microsoft YaHei, PingFang SC" font-size="14" fill="' + p.sub + '">' + esc(n[1]) + '</text>';
    s += '<line x1="' + x + '" y1="' + (yy + 44) + '" x2="' + (x + 360) + '" y2="' + (yy + 44) + '" stroke="' + p.ink + '" stroke-opacity="0.10"/>';
  });
  return s;
}

function frame(p) {
  if (p.page !== 'dark') return '';
  const a = 46;
  return '<g opacity="0.55">'
    + '<path d="M' + a + ' ' + (a + 26) + 'V' + a + 'H' + (a + 26) + '" fill="none" stroke="' + p.accent + '" stroke-width="2"/>'
    + '<path d="M' + (W - a - 26) + ' ' + a + 'H' + (W - a) + 'V' + (a + 26) + '" fill="none" stroke="' + p.accent + '" stroke-width="2"/>'
    + '<path d="M' + a + ' ' + (H - a - 26) + 'V' + (H - a) + 'H' + (a + 26) + '" fill="none" stroke="' + p.accent + '" stroke-width="2"/>'
    + '<path d="M' + (W - a - 26) + ' ' + (H - a) + 'H' + (W - a) + 'V' + (H - a - 26) + '" fill="none" stroke="' + p.accent + '" stroke-width="2"/>'
    + '</g>';
}

function footer(p, t, o = {}) {
  return '<text x="' + M + '" y="' + (H - 46) + '" font-family="Microsoft YaHei, PingFang SC" font-size="13" fill="' + p.sub + '" letter-spacing="2">' + esc(t.footer || 'SCENE COMPILER · ISOMETRIC') + '</text>'
    + '<text x="' + (W - M) + '" y="' + (H - 46) + '" text-anchor="end" font-family="Consolas, monospace" font-size="13" fill="' + p.sub + '" letter-spacing="2">' + esc(t.page || ('01 / 01')) + '</text>';
}


/* ───────── 组件库 + 拓扑 DSL（v2） ─────────
 * 模型只声明"放什么 / 挂在哪里"，坐标由本文件求解；组件库负责几何与材质。
 * 保留 v1 的 cover/stack/hub/flow/city，新增 assembly 作为关系型场景入口。
 */

export const ISO_COMPONENTS = {
  platform: { size: [4.8, 4.8, 0.26], material: 'deep', shape: 'plate', cn: '数字底座', en: 'DIGITAL BASE' },
  layer: { size: [3.4, 3.4, 0.18], material: 'glass', shape: 'plate', cn: '能力层', en: 'CAPABILITY LAYER' },
  core: { size: [1.45, 1.45, 1.35], material: 'tech', shape: 'core', icon: 'db', cn: '一体化底座', en: 'UNIFIED BASE' },
  rack: { size: [1.0, 1.0, 1.5], material: 'deep', shape: 'rack', icon: 'server', cn: '算力节点', en: 'COMPUTE' },
  database: { size: [1.0, 1.0, 1.2], material: 'tech', shape: 'cylinder', icon: 'db', cn: '数据中台', en: 'DATA PLATFORM' },
  cloud: { size: [1.15, 1.15, 0.7], material: 'glass', shape: 'cloud', icon: 'cloud', cn: '云资源', en: 'CLOUD' },
  shield: { size: [1.0, 1.0, 0.9], material: 'deep', shape: 'shield', icon: 'shield', cn: '安全防护', en: 'SECURITY' },
  camera: { size: [0.75, 0.75, 0.7], material: 'deep', shape: 'camera', icon: 'video', cn: '感知前端', en: 'SENSING EDGE' },
  screen: { size: [1.35, 0.95, 0.55], material: 'deep', shape: 'screen', icon: 'screen', cn: '指挥大屏', en: 'COMMAND' },
  gateway: { size: [1.0, 1.0, 0.8], material: 'tech', shape: 'gateway', icon: 'flow', cn: '接入网关', en: 'GATEWAY' },
  switch: { size: [1.1, 0.8, 0.45], material: 'deep', shape: 'switch', icon: 'flow', cn: '网络交换', en: 'SWITCH' },
  building: { size: [0.9, 0.9, 1.9], material: 'deep', shape: 'building', icon: 'building', cn: '业务楼宇', en: 'BUILDING' },
  docs: { size: [0.9, 0.7, 0.35], material: 'paper', shape: 'docs', icon: 'screen', cn: '制度规范', en: 'POLICY' },
  grid: { size: [1.05, 1.05, 0.9], material: 'tech', shape: 'gateway', icon: 'flow', cn: '网格治理', en: 'GRID' },
};

export const ISO_TOPOLOGY_SCHEMA = {
  version: 'iso-topology/1',
  scene: {
    preset: 'tech-blue|police-night|glass-light|blueprint|gold-ink|red-gold',
    archetype: 'assembly',
    text: '{eyebrow,title,subtitle,footer,page}',
    notes: '[[标题, 说明], ...] 左侧注记，最多 4 条',
    showText: 'boolean（false 输出纯背景素材）',
  },
  component: {
    id: '唯一字符串',
    type: '从 ISO_COMPONENTS 中选择',
    at: '[x,y,z]（与 attach 二选一）',
    attach: '父组件 id + .top|.front|.back|.left|.right|.frontLeft|.frontRight',
    offset: '[dx,dy]（挂载后的平面偏移）',
    size: '[w,d,h]（可覆盖组件默认尺寸）',
    material: 'tech|deep|ice|glass|paper|gold|red',
    label: '中文标签；false 表示不标',
    en: '英文标签',
    labelSide: 'left|right|above|below（可省略，引擎自动避让）',
    glow: 'boolean',
  },
  links: [{ from: 'componentId.port', to: 'componentId.port', style: 'data|secure|thin' }],
  rule: '不要写屏幕坐标；模型只声明拓扑关系。引擎按 x+y+z 深度排序、按 30° 等距投影、按材质生成四阶明暗。',
};

const COMP_META = (c) => ISO_COMPONENTS[c.type] || ISO_COMPONENTS.rack;
const COMP_SIZE = (c) => {
  const m = COMP_META(c);
  const s = Array.isArray(c.size) && c.size.length >= 3 ? c.size : m.size;
  return [Math.max(0.1, Number(s[0]) || 1), Math.max(0.1, Number(s[1]) || 1), Math.max(0.04, Number(s[2]) || 0.2)];
};

function attachShift(parent, port, childSize) {
  const [w, d] = childSize;
  switch (port) {
    case 'top': return [0, 0, parent.size[2]];
    case 'front': return [0, parent.size[1] / 2 + d / 2, parent.size[2] / 2];
    case 'back': return [0, -parent.size[1] / 2 - d / 2, parent.size[2] / 2];
    case 'right': return [parent.size[0] / 2 + w / 2, 0, parent.size[2] / 2];
    case 'left': return [-parent.size[0] / 2 - w / 2, 0, parent.size[2] / 2];
    case 'frontLeft': return [-parent.size[0] / 2 + w / 2, parent.size[1] / 2 + d / 2, parent.size[2] / 2];
    case 'frontRight': return [parent.size[0] / 2 - w / 2, parent.size[1] / 2 + d / 2, parent.size[2] / 2];
    default: return [0, 0, parent.size[2]];
  }
}

/**
 * 拓扑求解：返回带绝对网格坐标的组件列表。
 * 这里刻意不做屏幕坐标；所有投影都留给 render。
 */
export function resolveIsoTopology(components = []) {
  const raw = Array.isArray(components) ? components : [];
  const byId = new Map();
  const state = new Map();
  const out = [];
  const visit = (c) => {
    if (!c || typeof c.id !== 'string' || !c.id) throw new Error('component.id is required');
    if (byId.has(c.id)) return byId.get(c.id);
    if (state.get(c.id) === 'visiting') throw new Error('attach cycle at ' + c.id);
    state.set(c.id, 'visiting');
    const size = COMP_SIZE(c);
    let x = 0; let y = 0; let z = 0;
    if (c.attach) {
      const [pid, port = 'top'] = String(c.attach).split('.');
      const parentRaw = raw.find((q) => q && q.id === pid);
      if (!parentRaw) throw new Error('attach target not found: ' + pid);
      const p = visit(parentRaw);
      const [dx, dy, dz] = attachShift(p, port, size);
      const off = Array.isArray(c.offset) ? c.offset : [0, 0];
      x = p.x + dx + (Number(off[0]) || 0);
      y = p.y + dy + (Number(off[1]) || 0);
      z = p.z + dz + (Number(c.gap) || 0);
    } else {
      const at = Array.isArray(c.at) ? c.at : [0, 0, 0];
      x = Number(at[0]) || 0; y = Number(at[1]) || 0; z = Number(at[2]) || 0;
    }
    const meta = COMP_META(c);
    // DSL 对用户暴露的是 label / en；内部渲染用 cn / en，二者必须在这里合流，否则自定义标签会被组件默认名覆盖。
    const cn = c.cn || (typeof c.label === 'string' ? c.label : '') || meta.cn;
    const rec = { ...c, size, x, y, z, w: size[0], d: size[1], h: size[2], material: c.material || meta.material, shape: meta.shape, icon: c.icon || meta.icon, cn, en: c.en || meta.en };
    state.set(c.id, 'done');
    byId.set(c.id, rec);
    out.push(rec);
    return rec;
  };
  raw.forEach(visit);
  return out;
}

/** 验证 DSL：未知类型、重复 id、坏挂载、环、非法 link 在渲染前拦下来。 */
export function validateIsoScene(scene = {}) {
  const issues = [];
  const push = (code, msg) => issues.push({ code, msg });
  const comps = scene.components;
  if (!Array.isArray(comps) || !comps.length) push('components.empty', 'assembly 至少需要一个 component');
  const ids = new Set();
  (comps || []).forEach((c, i) => {
    if (!c || typeof c.id !== 'string' || !c.id) push('component.id', 'component[' + i + '] 缺少 id');
    else if (ids.has(c.id)) push('component.duplicate', '重复 id: ' + c.id);
    else ids.add(c.id);
    if (!c || !ISO_COMPONENTS[c.type]) push('component.type', '未知 type: ' + (c && c.type));
    if (c && c.attach) {
      const [pid, port = 'top'] = String(c.attach).split('.');
      if (!ids.has(pid) && !(comps || []).some((q) => q && q.id === pid)) push('component.attach', c.id + ' 挂到不存在的 ' + pid);
      if (!['top', 'front', 'back', 'left', 'right', 'frontLeft', 'frontRight'].includes(port)) push('component.port', c.id + ' 使用未知端口 ' + port);
    }
    if (c && c.size && (!Array.isArray(c.size) || c.size.some((v) => !Number.isFinite(Number(v)) || Number(v) <= 0))) push('component.size', c.id + ' size 必须是正数三元组');
  });
  try { resolveIsoTopology(comps || []); } catch (e) { push('topology.cycle', e.message); }
  (scene.links || []).forEach((l, i) => {
    for (const k of ['from', 'to']) {
      const id = String(l && l[k] || '').split('.')[0];
      if (!ids.has(id)) push('link.ref', 'links[' + i + '] 指向不存在的 ' + id);
    }
  });
  return { ok: issues.length === 0, issues, schema: ISO_TOPOLOGY_SCHEMA };
}

const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function isoPlate(x, y, z, w, d, th, u, ox, oy, mat, o = {}) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.deep;
  const top = [];
  const bot = [];
  for (const [dx, dy] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) {
    top.push(proj(x + dx, y + dy, z + th, u, ox, oy));
    bot.push(proj(x + dx, y + dy, z, u, ox, oy));
  }
  let s = '<g opacity="' + (o.op == null ? 1 : o.op) + '">';
  s += poly([bot[1], bot[2], top[2], top[1]], 'url(#m-' + mat + '-r)', 'stroke="' + m.edge + '" stroke-opacity="0.34" stroke-width="1"');
  s += poly([bot[2], bot[3], top[3], top[2]], 'url(#m-' + mat + '-l)', 'stroke="' + m.edge + '" stroke-opacity="0.26" stroke-width="1"');
  s += poly(top, 'url(#m-' + mat + '-top)', 'stroke="' + m.edge + '" stroke-opacity="0.58" stroke-width="1.15"');
  s += '<polygon points="' + top.map((q) => nf(q[0]) + ',' + nf(q[1])).join(' ') + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="0.8" transform="translate(0,-1.5)"/>';
  if (o.grid) {
    for (let i = -3; i <= 3; i++) {
      const fx = (w / 2) * (i / 3);
      const p1 = proj(x + fx, y - d / 2, z + th, u, ox, oy);
      const p2 = proj(x + fx, y + d / 2, z + th, u, ox, oy);
      const p3 = proj(x - w / 2, y + fx, z + th, u, ox, oy);
      const p4 = proj(x + w / 2, y + fx, z + th, u, ox, oy);
      s += '<line x1="' + nf(p1[0]) + '" y1="' + nf(p1[1]) + '" x2="' + nf(p2[0]) + '" y2="' + nf(p2[1]) + '" stroke="' + m.edge + '" stroke-opacity="0.13" stroke-width="0.8"/>';
      s += '<line x1="' + nf(p3[0]) + '" y1="' + nf(p3[1]) + '" x2="' + nf(p4[0]) + '" y2="' + nf(p4[1]) + '" stroke="' + m.edge + '" stroke-opacity="0.13" stroke-width="0.8"/>';
    }
  }
  s += '</g>';
  return s;
}

function isoBoxRect(x, y, z, w, d, h, u, ox, oy, mat, o = {}) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.tech;
  const top = [];
  const bot = [];
  for (const [dx, dy] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) {
    top.push(proj(x + dx, y + dy, z + h, u, ox, oy));
    bot.push(proj(x + dx, y + dy, z, u, ox, oy));
  }
  let s = '<g opacity="' + (o.op == null ? 1 : o.op) + '"' + (o.glow ? ' filter="url(#glowSoft)"' : '') + '>';
  s += poly([bot[1], bot[2], top[2], top[1]], 'url(#m-' + mat + '-r)', 'stroke="' + m.edge + '" stroke-opacity="0.42" stroke-width="1"');
  s += poly([bot[2], bot[3], top[3], top[2]], 'url(#m-' + mat + '-l)', 'stroke="' + m.edge + '" stroke-opacity="0.30" stroke-width="1"');
  s += poly(top, 'url(#m-' + mat + '-top)', 'stroke="' + m.edge + '" stroke-opacity="0.66" stroke-width="1.2"');
  s += '<polygon points="' + top.map((q) => nf(q[0]) + ',' + nf(q[1])).join(' ') + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="0.8" transform="translate(0,-2)"/>';
  s += '<line x1="' + nf(top[0][0]) + '" y1="' + nf(top[0][1]) + '" x2="' + nf(top[1][0]) + '" y2="' + nf(top[1][1]) + '" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="1.2"/>';
  if (o.win) {
    for (let c = 1; c < 4; c++) {
      const a = lerpP(bot[1], bot[2], c / 4); const b = lerpP(top[1], top[2], c / 4);
      s += '<line x1="' + nf(a[0]) + '" y1="' + nf(a[1]) + '" x2="' + nf(b[0]) + '" y2="' + nf(b[1]) + '" stroke="#BFE8FF" stroke-opacity="0.15" stroke-width="0.8"/>';
    }
    for (let r = 1; r < 3; r++) {
      const a = lerpP(bot[1], top[1], r / 3); const b = lerpP(bot[2], top[2], r / 3);
      s += '<line x1="' + nf(a[0]) + '" y1="' + nf(a[1]) + '" x2="' + nf(b[0]) + '" y2="' + nf(b[1]) + '" stroke="#BFE8FF" stroke-opacity="0.10" stroke-width="0.8"/>';
    }
  }
  if (o.icon) {
    const cx = (top[0][0] + top[2][0]) / 2; const cy = (top[0][1] + top[2][1]) / 2;
    s += glyph(o.icon, cx, cy - 2, Math.min(w, d) * u * 0.42, o.iconColor || m.ink, 0.94);
  }
  s += '</g>';
  return s;
}

function isoCylinder(x, y, z, r, h, u, ox, oy, mat, o = {}) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.tech;
  const [cx, cyTop] = proj(x, y, z + h, u, ox, oy);
  const [, cyBot] = proj(x, y, z, u, ox, oy);
  const rx = r * 1.224744871 * u;
  const ry = r * 0.707106781 * u;
  let s = '<g opacity="' + (o.op == null ? 1 : o.op) + '"' + (o.glow ? ' filter="url(#glowSoft)"' : '') + '>';
  s += '<path d="M' + nf(cx - rx) + ' ' + nf(cyTop) + ' L' + nf(cx - rx) + ' ' + nf(cyBot) + ' A' + nf(rx) + ' ' + nf(ry) + ' 0 0 0 ' + nf(cx + rx) + ' ' + nf(cyBot) + ' L' + nf(cx + rx) + ' ' + nf(cyTop) + ' Z" fill="url(#m-' + mat + '-r)" stroke="' + m.edge + '" stroke-opacity="0.35"/>';
  for (let i = 1; i < 4; i++) {
    const yy = cyBot + (cyTop - cyBot) * (i / 4);
    s += '<path d="M' + nf(cx - rx) + ' ' + nf(yy) + ' A' + nf(rx) + ' ' + nf(ry) + ' 0 0 0 ' + nf(cx + rx) + ' ' + nf(yy) + '" fill="none" stroke="' + m.edge + '" stroke-opacity="0.18" stroke-width="1"/>';
  }
  s += '<ellipse cx="' + nf(cx) + '" cy="' + nf(cyTop) + '" rx="' + nf(rx) + '" ry="' + nf(ry) + '" fill="url(#m-' + mat + '-top)" stroke="' + m.edge + '" stroke-opacity="0.7" stroke-width="1.2"/>';
  s += '<ellipse cx="' + nf(cx) + '" cy="' + nf(cyTop) + '" rx="' + nf(rx * 0.64) + '" ry="' + nf(ry * 0.64) + '" fill="none" stroke="#FFFFFF" stroke-opacity="0.24" stroke-width="0.9"/>';
  if (o.icon) s += glyph(o.icon, cx, cyTop - ry * 0.1, r * u * 0.9, o.iconColor || m.ink, 0.92);
  s += '</g>';
  return s;
}

function isoRack(x, y, z, w, d, h, u, ox, oy, mat, o = {}) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.deep;
  const top = []; const bot = [];
  for (const [dx, dy] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) {
    top.push(proj(x + dx, y + dy, z + h, u, ox, oy));
    bot.push(proj(x + dx, y + dy, z, u, ox, oy));
  }
  let s = '<g opacity="' + (o.op == null ? 1 : o.op) + '"' + (o.glow ? ' filter="url(#glowSoft)"' : '') + '>';
  s += poly([bot[1], bot[2], top[2], top[1]], 'url(#m-' + mat + '-r)', 'stroke="' + m.edge + '" stroke-opacity="0.42" stroke-width="1"');
  s += poly([bot[2], bot[3], top[3], top[2]], 'url(#m-' + mat + '-l)', 'stroke="' + m.edge + '" stroke-opacity="0.28" stroke-width="1"');
  s += poly(top, 'url(#m-' + mat + '-top)', 'stroke="' + m.edge + '" stroke-opacity="0.7" stroke-width="1.2"');
  // 前面板：4 条散热缝 + 3 个指示灯，是"机柜"而不是"方块"的关键
  const face = [bot[1], bot[2], top[2], top[1]];
  for (let i = 1; i <= 4; i++) {
    const a = lerpP(face[0], face[1], i / 5); const b = lerpP(face[3], face[2], i / 5);
    s += '<line x1="' + nf(a[0]) + '" y1="' + nf(a[1]) + '" x2="' + nf(b[0]) + '" y2="' + nf(b[1]) + '" stroke="' + m.edge + '" stroke-opacity="0.28" stroke-width="1.1"/>';
  }
  for (let i = 0; i < 3; i++) {
    const p = lerpP(face[0], face[1], 0.18 + i * 0.22);
    const q = lerpP(face[3], face[2], 0.18 + i * 0.22);
    s += '<circle cx="' + nf(p[0] + (q[0] - p[0]) * 0.82) + '" cy="' + nf(p[1] + (q[1] - p[1]) * 0.82) + '" r="2.1" fill="' + (i === 0 ? '#7CFFB2' : p.accent2) + '" opacity="0.92"/>';
  }
  s += glyph('server', (top[0][0] + top[2][0]) / 2, (top[0][1] + top[2][1]) / 2 - 2, Math.min(w, d) * u * 0.44, m.ink, 0.92);
  s += '</g>';
  return s;
}

function isoCamera(x, y, z, w, d, h, u, ox, oy, mat) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.deep;
  let s = isoBoxRect(x, y, z, w * 0.18, d * 0.18, h * 2.2, u, ox, oy, 'deep', { op: 0.95 });
  s += isoBoxRect(x + w * 0.22, y, z + h * 2.05, w * 0.95, d * 0.7, h * 0.46, u, ox, oy, mat, { icon: 'video', glow: true });
  const [cx, cy] = proj(x + w * 0.22, y, z + h * 2.05 + h * 0.23, u, ox, oy);
  s += '<circle cx="' + nf(cx + w * u * 0.55) + '" cy="' + nf(cy + 4) + '" r="' + nf(w * u * 0.1) + '" fill="' + m.edge + '" opacity="0.8"/>';
  return s;
}

function isoCloud(x, y, z, w, d, h, u, ox, oy, mat) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.glass;
  let s = isoCylinder(x, y, z, w * 0.42, h * 0.42, u, ox, oy, mat, { op: 0.95 });
  const [cx, cy] = proj(x, y, z + h * 0.95, u, ox, oy);
  s += '<g filter="url(#glowSoft)">' + glyph('cloud', cx, cy, w * u * 0.55, m.ink, 0.95) + '</g>';
  s += '<ellipse cx="' + nf(cx) + '" cy="' + nf(cy + h * u * 0.34) + '" rx="' + nf(w * u * 0.32) + '" ry="' + nf(w * u * 0.1) + '" fill="' + m.glow + '" opacity="0.22" filter="url(#soft)"/>';
  return s;
}

function isoShield(x, y, z, w, d, h, u, ox, oy, mat) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.deep;
  let s = isoBoxRect(x, y, z, w, d, h * 0.38, u, ox, oy, mat, { op: 0.95 });
  const [cx, cy] = proj(x, y, z + h * 0.9, u, ox, oy);
  s += '<g filter="url(#glowSoft)">' + glyph('shield', cx, cy, w * u * 0.58, m.ink, 0.96) + '</g>';
  s += '<circle cx="' + nf(cx) + '" cy="' + nf(cy) + '" r="' + nf(w * u * 0.42) + '" fill="' + m.glow + '" opacity="0.12"/>';
  return s;
}

function isoGateway(x, y, z, w, d, h, u, ox, oy, mat) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.tech;
  let s = isoBoxRect(x, y, z, w, d, h, u, ox, oy, mat, { icon: 'flow', glow: true });
  const [cx, cy] = proj(x, y, z + h, u, ox, oy);
  const rx = w * 0.54 * 1.15 * u; const ry = d * 0.54 * 0.72 * u;
  s += '<ellipse cx="' + nf(cx) + '" cy="' + nf(cy) + '" rx="' + nf(rx) + '" ry="' + nf(ry) + '" fill="none" stroke="' + pAccent(m) + '" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="8 7"/>';
  return s;
}
const pAccent = (m) => m.glow;

function isoScreen(x, y, z, w, d, h, u, ox, oy, mat) {
  let s = isoBoxRect(x, y, z, w * 0.92, d * 0.72, h * 0.32, u, ox, oy, mat, { op: 0.95 });
  const zz = z + h * 0.36;
  const top = [];
  for (const [dx, dy] of [[-w * 0.42, -d * 0.3], [w * 0.42, -d * 0.3], [w * 0.42, d * 0.3], [-w * 0.42, d * 0.3]]) top.push(proj(x + dx, y + dy, zz + h * 0.55, u, ox, oy));
  s += poly(top, '#071626', 'stroke="' + (ISO_MATERIALS[mat] || ISO_MATERIALS.deep).edge + '" stroke-opacity="0.7" stroke-width="1.2"');
  for (let i = 0; i < 4; i++) {
    const a = lerpP(top[0], top[1], 0.18 + i * 0.2); const b = lerpP(top[3], top[2], 0.18 + i * 0.2);
    s += '<line x1="' + nf(a[0]) + '" y1="' + nf(a[1] - 4) + '" x2="' + nf(b[0]) + '" y2="' + nf(b[1] - 4) + '" stroke="#5FD8FF" stroke-opacity="0.68" stroke-width="1"/>';
  }
  const a = lerpP(top[0], top[1], 0.5); const b = lerpP(top[3], top[2], 0.5);
  s += '<polyline points="' + nf(a[0]) + ',' + nf(a[1] - 6) + ' ' + nf((a[0] + b[0]) / 2) + ',' + nf((a[1] + b[1]) / 2 - 22) + ' ' + nf(b[0]) + ',' + nf(b[1] - 8) + '" fill="none" stroke="#7CFFB2" stroke-width="2" stroke-opacity="0.8"/>';
  return s;
}

function isoSwitch(x, y, z, w, d, h, u, ox, oy, mat) {
  const m = ISO_MATERIALS[mat] || ISO_MATERIALS.deep;
  let s = isoBoxRect(x, y, z, w, d, h, u, ox, oy, mat, { op: 0.98 });
  const [cx, cy] = proj(x, y, z + h, u, ox, oy);
  for (let i = 0; i < 5; i++) {
    s += '<rect x="' + nf(cx - 18 + i * 8) + '" y="' + nf(cy + 8) + '" width="4" height="2.5" fill="' + (i === 2 ? '#7CFFB2' : m.edge) + '" opacity="0.9"/>';
  }
  return s;
}

function isoDocs(x, y, z, w, d, h, u, ox, oy, mat) {
  let s = '';
  for (let i = 0; i < 3; i++) {
    s += isoPlate(x + i * 0.035, y - i * 0.035, z + i * h * 0.28, w, d, h * 0.2, u, ox, oy, i === 2 ? 'paper' : 'ice', { op: 0.98 });
  }
  return s;
}

function componentSvg(c, u, ox, oy, p) {
  const { w, d, h } = c;
  switch (c.shape) {
    case 'plate': return isoPlate(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material, { grid: c.grid !== false, op: c.op == null ? 1 : c.op });
    case 'cylinder': return isoCylinder(c.x, c.y, c.z, w * 0.46, h, u, ox, oy, c.material, { icon: c.icon, glow: c.glow });
    case 'rack': return isoRack(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material, { glow: c.glow });
    case 'cloud': return isoCloud(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material);
    case 'shield': return isoShield(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material);
    case 'camera': return isoCamera(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material);
    case 'screen': return isoScreen(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material);
    case 'gateway': return isoGateway(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material);
    case 'switch': return isoSwitch(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material);
    case 'building': return isoBoxRect(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material, { win: true, icon: c.icon });
    case 'docs': return isoDocs(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material);
    case 'core':
    default:
      return isoBoxRect(c.x, c.y, c.z, w, d, h, u, ox, oy, c.material, { icon: c.icon, glow: c.glow !== false });
  }
}

function shadowSvg(c, u, ox, oy) {
  const [cx, cy] = proj(c.x, c.y, c.z, u, ox, oy);
  const rx = Math.max(28, (c.w + c.d) * 0.5 * 1.08 * u);
  const ry = Math.max(9, (c.w + c.d) * 0.5 * 0.34 * u);
  return '<ellipse cx="' + nf(cx) + '" cy="' + nf(cy + 4) + '" rx="' + nf(rx) + '" ry="' + nf(ry) + '" fill="' + '#000000' + '" opacity="0.34" filter="url(#contact)"/>';
}

function endpoint(map, ref) {
  const [id, port = 'top'] = String(ref || '').split('.');
  const c = map.get(id);
  if (!c) return null;
  const x = c.x; const y = c.y; const z = c.z;
  if (port === 'top') return { x, y, z: z + c.h, h: 0 };
  if (port === 'front') return { x, y: y + c.d / 2, z: z + c.h / 2, h: 0 };
  if (port === 'back') return { x, y: y - c.d / 2, z: z + c.h / 2, h: 0 };
  if (port === 'left') return { x: x - c.w / 2, y, z: z + c.h / 2, h: 0 };
  if (port === 'right') return { x: x + c.w / 2, y, z: z + c.h / 2, h: 0 };
  return { x, y, z: z + c.h, h: 0 };
}

function assemblyScene(p, t, u, ox, oy, scene = {}) {
  const source = Array.isArray(scene.components) && scene.components.length ? scene.components : ISO_ASSEMBLY_DEMO.components;
  const nodes = resolveIsoTopology(source);
  const map = new Map(nodes.map((n) => [n.id, n]));
  const links = Array.isArray(scene.links) ? scene.links : ISO_ASSEMBLY_DEMO.links;
  // 地面投影：只在 assembly 里加，避免改变 v1 的观感
  let s = '<ellipse cx="' + nf(ox) + '" cy="' + nf(oy + 86) + '" rx="' + nf(460) + '" ry="' + nf(138) + '" fill="' + p.bg[2] + '" opacity="0.55" filter="url(#soft)"/>';
  const base = nodes.filter((n) => n.shape === 'plate');
  base.sort((a, b) => (a.x + a.y + a.z) - (b.x + b.y + b.z));
  const bodies = nodes.filter((n) => n.shape !== 'plate');
  // 阴影先于连线与体块，避免压住体块的边
  bodies.forEach((n) => { s += shadowSvg(n, u, ox, oy); });
  links.forEach((l) => {
    const a = endpoint(map, l.from); const b = endpoint(map, l.to);
    if (!a || !b) return;
    const style = l.style || 'data';
    const color = style === 'secure' ? p.accent2 : (style === 'thin' ? p.sub : p.accent);
    s += link(a, b, u, ox, oy, p, { width: style === 'thin' ? 1.2 : 2.0, dots: style === 'thin' ? 2 : 4, dash: style === 'secure', color, arc: l.arc == null ? 42 : l.arc });
  });
  // 底座先画；体块按 x+y+z 深度排序，解决前后穿插
  base.forEach((n) => { s += componentSvg(n, u, ox, oy, p); });
  // 底座外圈两条极淡轨道：给"平台"一个边界，也把零散节点收进构图
  s += orbit(ox, oy + 10, 512, 146, p, 0.20, 0);
  s += orbit(ox, oy + 10, 578, 166, p, 0.11, 0);
  bodies.sort((a, b) => (a.x + a.y + a.z + a.h * 0.1) - (b.x + b.y + b.z + b.h * 0.1));
  bodies.forEach((n) => { s += componentSvg(n, u, ox, oy, p); });
  // 核心标签直接压在体块正面：像产品铭牌，而不是飘在空中的便签。
  const core = nodes.find((n) => n.type === 'core' && n.label !== false);
  if (core && core.cn) {
    const [cx, cy] = proj(core.x, core.y + core.d / 2, core.z + core.h * 0.42, u, ox, oy);
    s += '<text x="' + nf(cx) + '" y="' + nf(cy) + '" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC" font-size="16" font-weight="700" fill="#FFFFFF" fill-opacity="0.9" letter-spacing="1.5">' + esc(core.cn) + '</text>';
    s += '<text x="' + nf(cx) + '" y="' + nf(cy + 15) + '" text-anchor="middle" font-family="Consolas, monospace" font-size="8" fill="#DCEBFF" fill-opacity="0.62" letter-spacing="2">' + esc(core.en || '') + '</text>';
  }
  // 两侧呼出栏：六节点如果都贴着节点放，45° 投影一定互相压字；统一到页面外侧，长短一致，读起来像画册。
  const lanes = {
    left: { x: ox - 468, anchor: 'end' },
    right: { x: ox + 458, anchor: 'start' },
  };
  const buckets = { left: [], right: [] };
  nodes.filter((n) => n.shape !== 'plate' && n.type !== 'core' && n.label !== false && (n.cn || n.en)).forEach((n) => {
    const [sx, sy] = proj(n.x, n.y, n.z + n.h, u, ox, oy);
    const key = sx < ox ? 'left' : 'right';
    buckets[key].push({ n, sx, sy });
  });
  Object.entries(buckets).forEach(([key, list]) => {
    list.sort((a, b) => a.sy - b.sy);
    const top = 300; const bottom = H - 166;
    const step = list.length > 1 ? Math.min(104, (bottom - top) / (list.length - 1)) : 0;
    const start = top + Math.max(0, (bottom - top - step * Math.max(0, list.length - 1)) / 2);
    list.forEach((item, i) => {
      const lane = lanes[key];
      const ly = start + i * step;
      const n = item.n;
      const [sx, sy] = [item.sx, item.sy];
      const toe = lane.anchor === 'end' ? lane.x + 14 : lane.x - 14;
      s += '<path d="M' + nf(sx) + ' ' + nf(sy - 2) + ' L' + nf(toe) + ' ' + nf(ly - 10) + '" fill="none" stroke="' + p.accent + '" stroke-opacity="0.42" stroke-width="1"/>';
      s += '<circle cx="' + nf(sx) + '" cy="' + nf(sy - 2) + '" r="2.4" fill="' + p.accent + '" opacity="0.9"/>';
      s += label(lane.x, ly, n.cn || '', n.en || '', p, { size: n.labelSize || 19, enSize: 9.2, anchor: lane.anchor, halo: p.bg[1] });
    });
  });
  return s;
}

export const ISO_ASSEMBLY_DEMO = {
  preset: 'tech-blue',
  archetype: 'assembly',
  text: { eyebrow: 'SYSTEM TOPOLOGY · 2026', title: '一体化数字底座', subtitle: '关系先行，坐标交给引擎', footer: 'ASSEMBLY / ISOMETRIC', page: '01 / 06' },
  notes: [['只写关系', '模型不碰坐标，挂载与深度排序由引擎求解'], ['四阶材质', '顶面高光 / 左中调 / 右暗调 / 冷光边线'], ['可复现', '同 seed 同 DSL，像素级一致']],
  components: [
    { id: 'base', type: 'platform', at: [0, 0, 0], size: [5.4, 5.4, 0.28], label: false },
    { id: 'floor', type: 'layer', attach: 'base.top', size: [3.9, 3.9, 0.2], material: 'tech', label: false },
    { id: 'core', type: 'core', attach: 'floor.top', offset: [0, 0], size: [1.62, 1.62, 1.5], icon: 'db', glow: true, label: '一体化底座', en: 'UNIFIED BASE' },
    { id: 'sense', type: 'camera', attach: 'floor.top', offset: [0, -2.8], size: [1.0, 1.0, 0.8], label: '感知前端', en: 'SENSING EDGE', material: 'deep' },
    { id: 'gate', type: 'gateway', attach: 'floor.top', offset: [2.42, -1.4], size: [1.15, 1.15, 1.0], label: '接入网关', en: 'GATEWAY' },
    { id: 'data', type: 'database', attach: 'floor.top', offset: [2.42, 1.4], size: [1.15, 1.15, 1.3], label: '数据中台', en: 'DATA PLATFORM' },
    { id: 'compute', type: 'rack', attach: 'floor.top', offset: [0, 2.8], size: [1.05, 1.05, 1.55], label: '算力节点', en: 'COMPUTE' },
    { id: 'screen', type: 'screen', attach: 'floor.top', offset: [-2.42, 1.4], size: [1.65, 1.1, 0.66], label: '指挥大屏', en: 'COMMAND' },
    { id: 'shield', type: 'shield', attach: 'floor.top', offset: [-2.42, -1.4], size: [1.15, 1.15, 1.05], label: '安全防护', en: 'SECURITY' },
  ],
  links: [
    { from: 'core.top', to: 'sense.top', style: 'data' },
    { from: 'core.top', to: 'gate.top', style: 'data' },
    { from: 'core.top', to: 'data.top', style: 'data' },
    { from: 'core.top', to: 'compute.top', style: 'data' },
    { from: 'core.top', to: 'screen.top', style: 'data' },
    { from: 'core.top', to: 'shield.top', style: 'secure' },
  ],
};


/* ───────── 场景模板 ───────── */

function coverScene(p, t, u, ox, oy, scene = {}) {
  let s = '';
  // 底座 + 三层平台 + 核心方块 + 轨道
  s += '<ellipse cx="' + nf(ox) + '" cy="' + nf(oy + 62) + '" rx="' + nf(430) + '" ry="' + nf(128) + '" fill="' + p.bg[2] + '" opacity="0.5" filter="url(#soft)"/>';
  s += slab(0, 0, 0, 3.6, 18, u, ox, oy, 'deep', { grid: true, op: 0.95 });
  s += slab(0, 0, 0.58, 2.55, 12, u, ox, oy, p.material, { grid: true, op: 0.96 });
  s += slab(0, 0, 1.12, 1.62, 10, u, ox, oy, p.material, { op: 0.98 });
  s += box(0, 0, 1.30, 1.0, 1.55, u, ox, oy, p.material, { icon: 'db', glow: true });
  s += orbit(ox, oy + 6, 380, 118, p, 0.26, 0);
  s += orbit(ox, oy + 6, 460, 144, p, 0.16, 0);
  // 四角小节点
  const nodes = scene.nodes && scene.nodes.length ? scene.nodes : [
    { x: -3.0, y: 0, z: 0.5, icon: 'shield', cn: '安全防护', en: 'SECURITY', pos: 'left' },
    { x: 3.0, y: 0, z: 0.5, icon: 'cloud', cn: '视频专网', en: 'VIDEO NETWORK', pos: 'right' },
    { x: 0, y: -3.0, z: 0.5, icon: 'video', cn: '感知前端', en: 'SENSING EDGE', pos: 'back' },
    { x: 0, y: 3.0, z: 0.5, icon: 'screen', cn: '指挥调度', en: 'COMMAND', pos: 'front' },
  ];
  nodes.forEach((n, i) => {
    s += box(n.x, n.y, n.z, 0.62, 0.72, u, ox, oy, scene.nodeMaterial || 'deep', { icon: n.icon, glow: false, op: 0.98 });
    s += link({ x: 0, y: 0, z: 1.0, h: 1.55 }, { x: n.x, y: n.y, z: n.z, h: 0.72 }, u, ox, oy, p, { arc: 34 + i * 4, dots: 3, width: 1.5 });
    const [lx, ly] = proj(n.x, n.y, n.z - 0.5, u, ox, oy);
    let tx = lx, ty = ly, anc = 'middle', off = 0;
    if (n.pos === 'left') { tx = ox - 430; ty = oy + 20; anc = 'end'; off = -8; }
    else if (n.pos === 'right') { tx = ox + 380; ty = oy + 20; anc = 'start'; off = 8; }
    else if (n.pos === 'back') { tx = ox; ty = oy - 330; }
    else { tx = ox; ty = oy + 250; }
    s += '<line x1="' + nf(lx) + '" y1="' + nf(ly) + '" x2="' + nf(tx + off) + '" y2="' + nf(ty - 6) + '" stroke="' + p.accent + '" stroke-opacity="0.42" stroke-width="1"/>';
    s += label(tx + (anc === 'start' ? 6 : anc === 'end' ? -6 : 0), ty, n.cn, n.en, p, { size: 21, enSize: 9.5, anchor: anc });
  });
  const coreCn = scene.coreLabel || '一体化数字底座';
  s += '<rect x="' + nf(ox + 300) + '" y="' + nf(oy + 172) + '" width="330" height="50" rx="25" fill="' + p.bg[2] + '" fill-opacity="0.72" stroke="' + p.accent + '" stroke-opacity="0.30"/>';
  s += '<line x1="' + nf(ox + 150) + '" y1="' + nf(oy + 128) + '" x2="' + nf(ox + 300) + '" y2="' + nf(oy + 196) + '" stroke="' + p.accent + '" stroke-opacity="0.4" stroke-width="1" stroke-dasharray="4 4"/>';
  s += label(ox + 465, oy + 203, coreCn, scene.coreLabelEn || 'UNIFIED DIGITAL BASE', p, { size: 19, enSize: 9 });
  return s;
}

function stackScene(p, t, u, ox, oy, scene = {}) {
  let s = '';
  const base = scene.layers && scene.layers.length ? scene.layers : [
    { cn: '基础设施层', en: 'INFRASTRUCTURE', icon: 'server' },
    { cn: '网络传输层', en: 'NETWORK', icon: 'flow' },
    { cn: '数据资源层', en: 'DATA RESOURCE', icon: 'db' },
    { cn: '应用支撑层', en: 'PLATFORM', icon: 'cloud' },
    { cn: '实战应用层', en: 'PRACTICE', icon: 'screen' },
  ];
  const n = base.length;
  const layers = base.map((x, i) => ({
    z: i * 0.58,
    a: 3.6 - i * (1.55 / Math.max(1, n - 1)),
    mat: i === 0 || i % 2 === 1 ? 'deep' : p.material,
    icon: x.icon || 'db',
    cn: x.cn,
    en: x.en || '',
  }));
  let labels = '';
  layers.forEach((L, i) => {
    s += slab(0, 0, L.z, L.a, 14, u, ox, oy, L.mat, { grid: true, op: 0.95 });
    s += box(0, 0, L.z + 0.14, 0.56, 0.42, u, ox, oy, L.mat, { icon: L.icon, op: 0.95 });
    // 标签必须落在整座塔的左侧包络线之外；只按"半宽-56"会在低层被外扩的板边压住。
    const anchorX = ox - 4.7 * COS30 * u - 205;
    const ly = oy - (n - 1) * 37 - 46 + i * 74;
    const [edgeX, edgeY] = proj(-L.a, 0, L.z + 0.1, u, ox, oy);
    labels += '<line x1="' + nf(anchorX + 10) + '" y1="' + nf(ly) + '" x2="' + nf(edgeX - 6) + '" y2="' + nf(edgeY) + '" stroke="' + p.accent + '" stroke-opacity="0.45" stroke-width="1"/>';
    labels += label(anchorX, ly + 7, L.cn, L.en, p, { size: 21, enSize: 9, anchor: 'end', halo: p.bg[1] });
  });
  s += labels;
  // 两纵：右侧贯通导轨
  (scene.wings || [[4.25, '标准规范', 'STANDARD'], [5.0, '安全保障', 'SECURITY']]).forEach(([x, cn, en]) => {
    const [sx, sy] = proj(x, 0, 0, u, ox, oy);
    const [, ey] = proj(x, 0, layers[layers.length - 1].z + 0.5, u, ox, oy);
    s += '<line x1="' + nf(sx) + '" y1="' + nf(sy) + '" x2="' + nf(sx) + '" y2="' + nf(ey) + '" stroke="' + p.accent + '" stroke-opacity="0.55" stroke-width="1.4"/>';
    for (let z = 0; z <= layers[layers.length - 1].z + 0.5; z += 0.52) {
      const [, yy] = proj(x, 0, z, u, ox, oy);
      s += '<line x1="' + nf(sx - 7) + '" y1="' + nf(yy) + '" x2="' + nf(sx) + '" y2="' + nf(yy) + '" stroke="' + p.accent + '" stroke-opacity="0.4"/>';
    }
    s += '<text transform="translate(' + nf(sx + 18) + ',' + nf((sy + ey) / 2) + ') rotate(90)" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC" font-size="15" fill="' + p.ink + '" letter-spacing="4">' + cn + '</text>';
  });
  return s;
}

function hubScene(p, t, u, ox, oy, scene = {}) {
  let s = '';
  s += slab(0, 0, 0, 3.1, 16, u, ox, oy, 'deep', { grid: true, op: 0.9 });
  s += orbit(ox, oy + 10, 340, 108, p, 0.28, 0);
  s += box(0, 0, 0.5, 0.86, 1.2, u, ox, oy, p.material, { icon: 'db', glow: true });
  const ring = 6;
  for (let i = 0; i < ring; i++) {
    const ang = (Math.PI * 2 * i) / ring - Math.PI / 2;
    const x = Math.cos(ang) * 2.55;
    const y = Math.sin(ang) * 2.55;
    s += box(x, y, 0.42, 0.56, 0.62, u, ox, oy, 'deep', { icon: ['video', 'cloud', 'server', 'shield', 'screen', 'flow'][i], op: 0.96 });
    s += link({ x: 0, y: 0, z: 0.5, h: 1.2 }, { x, y, z: 0.42, h: 0.62 }, u, ox, oy, p, { arc: 42, dots: 2, width: 1.4 });
    const [lx, ly] = proj(x, y, 0, u, ox, oy);
    s += '<circle cx="' + nf(lx) + '" cy="' + nf(ly + 40) + '" r="2.4" fill="' + p.accent2 + '" opacity="0.9"/>';
    s += '<text x="' + nf(lx) + '" y="' + nf(ly + 62) + '" text-anchor="middle" font-family="Consolas, monospace" font-size="12" fill="' + p.accent + '" letter-spacing="1">0' + (i + 1) + '</text>';
  }
  if (scene.coreLabel) {
    s += '<text x="' + nf(ox) + '" y="' + nf(oy + 178) + '" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC" font-size="22" fill="' + p.ink + '" letter-spacing="1">' + scene.coreLabel + '</text>';
    s += '<text x="' + nf(ox) + '" y="' + nf(oy + 196) + '" text-anchor="middle" font-family="Consolas, monospace" font-size="9" fill="' + p.sub + '" letter-spacing="2">' + (scene.coreLabelEn || '') + '</text>';
  }
  const legend = ['感知', '网络', '算力', '安全', '应用', '数据'].map((x, i) => '0' + (i + 1) + ' ' + x);
  legend.forEach((n, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = ox + 130 + col * 118, y = oy + 210 + row * 34;
    s += '<circle cx="' + nf(x) + '" cy="' + nf(y - 4) + '" r="3" fill="' + p.accent + '" opacity="0.85"/>';
    s += '<text x="' + nf(x + 12) + '" y="' + nf(y) + '" font-family="Microsoft YaHei, PingFang SC" font-size="14" fill="' + p.ink + '" opacity="0.86">' + n + '</text>';
  });
  return s;
}

function flowScene(p, t, u, ox, oy, scene = {}) {
  let s = '';
  const xs = [-3.6, -1.2, 1.2, 3.6];
  const icons = ['video', 'shield', 'db', 'screen'];
  const steps = scene.steps && scene.steps.length ? scene.steps : [
    { cn: '感知前端', en: 'SENSING', icon: 'video' },
    { cn: '接入网关', en: 'GATEWAY', icon: 'shield' },
    { cn: '数据中台', en: 'PLATFORM', icon: 'db' },
    { cn: '实战应用', en: 'APPLICATION', icon: 'screen' },
  ];
  const names = steps.map(x => x.cn);
  const ens = steps.map(x => x.en || '');
  const icons2 = steps.map(x => x.icon || 'db');
  s += '<line x1="' + nf(ox - 380) + '" y1="' + nf(oy + 42) + '" x2="' + nf(ox + 380) + '" y2="' + nf(oy + 42) + '" stroke="' + p.accent + '" stroke-opacity="0.28" stroke-width="1.2"/>';
  for (let i = 0; i < 4; i++) {
    const x = xs[i];
    s += slab(x, 0, 0, 0.95, 10, u, ox, oy, 'deep', { grid: true, op: 0.75 });
    s += box(x, 0, 0.14, 0.72, 0.92, u, ox, oy, p.material, { icon: icons2[i], glow: i === 2 });
    if (i < 3) {
      s += link({ x, y: 0, z: 0.14, h: 0.82 }, { x: xs[i + 1], y: 0, z: 0.14, h: 0.82 }, u, ox, oy, p, { arc: 26, dots: 4, width: 2 });
      const [mx, my] = proj((x + xs[i + 1]) / 2, 0, 0.14, u, ox, oy);
      s += '<text x="' + nf(mx) + '" y="' + nf(my - 46) + '" text-anchor="middle" font-family="Consolas, monospace" font-size="12" fill="' + p.accent + '" letter-spacing="1">' + ['≤2s', '≤30s', '≤200ms'][i] + '</text>';
    }
    const [lx, ly] = proj(x, 0, 0, u, ox, oy);
    const [bx, by] = proj(x, 0, 0.14 + 0.92, u, ox, oy);
    s += '<text x="' + nf(bx) + '" y="' + nf(by - 10) + '" text-anchor="middle" font-family="Consolas, monospace" font-size="11" fill="#FFFFFF" opacity="0.72">0' + (i + 1) + '</text>';
  }
  // 图例统一放右下：节点旁直接放标签在 45° 斜排里必然压到下一块平台
  names.forEach((n, i) => {
    const cx = 120 + i * 410;
    const cy = H - 96;
    s += '<text x="' + nf(cx) + '" y="' + nf(cy) + '" font-family="Consolas, monospace" font-size="13" fill="' + p.accent + '" letter-spacing="1">0' + (i + 1) + '</text>';
    s += '<text x="' + nf(cx + 34) + '" y="' + nf(cy) + '" font-family="Microsoft YaHei, PingFang SC" font-size="19" fill="' + p.ink + '">' + n + '</text>';
    s += '<text x="' + nf(cx + 34) + '" y="' + nf(cy + 15) + '" font-family="Consolas, monospace" font-size="8.5" fill="' + p.sub + '" letter-spacing="1.4">' + ens[i] + '</text>';
  });
  return s;
}

function cityScene(p, t, u, ox, oy) {
  let s = '';
  s += slab(0, 0, 0, 3.6, 12, u, ox, oy, 'deep', { grid: true, op: 0.85 });
  // 等距城市：高度不同的塔楼，避免"一排方块"
  const blocks = [
    [-2.2, -1.6, 1.2, 0.5], [-1.0, -2.2, 1.8, 0.55], [0.2, -1.8, 2.4, 0.62],
    [1.4, -2.4, 1.5, 0.52], [2.4, -1.2, 1.0, 0.48], [-2.4, 0.4, 1.6, 0.54],
    [-1.2, 0.8, 2.8, 0.7], [0.0, 0.2, 3.4, 0.78], [1.2, 0.6, 2.2, 0.62],
    [2.4, 0.8, 1.4, 0.5], [-1.8, 2.0, 1.1, 0.46], [-0.4, 2.2, 1.9, 0.56],
    [1.0, 2.2, 1.3, 0.5], [2.2, 2.0, 0.9, 0.44],
  ];
  const sorted = blocks.slice().sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  sorted.forEach(([x, y, h, a], i) => {
    s += box(x, y, 0.12, a, h, u, ox, oy, i % 3 === 0 ? p.material : 'deep', { op: 0.96, glow: i === 7, win: true });
    const [tx, ty] = proj(x, y, 0.12 + h, u, ox, oy);
    s += '<circle cx="' + nf(tx) + '" cy="' + nf(ty - 8) + '" r="2" fill="' + p.accent2 + '" opacity="0.9"/>';
    s += '<line x1="' + nf(tx) + '" y1="' + nf(ty - 8) + '" x2="' + nf(tx) + '" y2="' + nf(ty - 28) + '" stroke="' + p.accent + '" stroke-opacity="0.55" stroke-width="1"/>';
  });
  // 顶部雷达圈
  s += orbit(ox, oy - 150, 270, 86, p, 0.24, 0);
  s += orbit(ox, oy - 150, 190, 60, p, 0.18, 0);
  return s;
}

export const ISO_SCENE_PRESETS = ['cover', 'stack', 'hub', 'flow', 'city', 'assembly'];

export const ISO_SCENE_SCHEMA = {
  version: 'iso-scene/2',
  fields: {
    preset: 'tech-blue|police-night|glass-light|blueprint|gold-ink|red-gold',
    archetype: 'cover|stack|hub|flow|city|assembly',
    seed: 'number',
    text: '{eyebrow,title,subtitle,footer,page}',
    showText: 'boolean（false 输出纯背景素材）',
    notes: '[[标题, 说明], ...] 左侧注记，最多 4 条',
    components: 'assembly 用：[{id,type,at|attach,offset,size,material,label,en,labelSide}]',
    links: 'assembly 用：[{from:"a.top",to:"b.frontLeft",style:"data|secure|thin"}]',
  },
  node: '{x,y,z,a,h,icon,label,en,material}',
  rule: '坐标用网格单位；u 默认 74；核心节点放 (0,0)，其余按 x+y 从小到大排布，渲染器自动按深度排序。',
  topology: ISO_TOPOLOGY_SCHEMA,
};

export function composeIsoScene(scene = {}, opts = {}) {
  const preset = ISO_PRESETS[scene.preset] || ISO_PRESETS['tech-blue'];
  const p = { ...preset, time: scene.time || 0 };
  const arch = scene.archetype || 'cover';
  const u = scene.u || 74;
  const ox = scene.ox || W * 0.615;
  const oy = scene.oy || H * 0.57;
  const t = scene.text || {};
  const showText = scene.showText !== false;

  let body = '';
  if (arch === 'stack') body = stackScene(p, t, u, ox, oy, scene);
  else if (arch === 'hub') body = hubScene(p, t, u, ox, oy, scene);
  else if (arch === 'flow') body = flowScene(p, t, u, ox, oy, scene);
  else if (arch === 'assembly') body = assemblyScene(p, t, u, ox, oy, scene);
  else if (arch === 'city') body = cityScene(p, t, u, ox, oy, scene);
  else body = coverScene(p, t, u, ox, oy, scene);

  let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
  s += defs(p);
  s += '<linearGradient id="pageGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + p.bg[0] + '"/><stop offset="55%" stop-color="' + p.bg[1] + '"/><stop offset="100%" stop-color="' + p.bg[2] + '"/></linearGradient>';
  s += pageBg(p, scene.seed || 1);
  s += body;
  if (showText) {
    s += titleBlock(p, t, { y: 126, size: arch === 'cover' ? 64 : 46 });
    if (scene.notes && scene.notes.length) s += notes(scene.notes.slice(0, 4), p, M, 660);
    s += footer(p, t);
    s += frame(p);
  }
  s += '</svg>';
  return s;
}

export const ISO_SCENE_DEMO = {
  preset: 'tech-blue',
  archetype: 'cover',
  text: { eyebrow: 'TOP-LEVEL DESIGN · 2026', title: '政务云总体架构', subtitle: '五横两纵 · 一体化数字底座', footer: 'GOVERNMENT CLOUD ARCHITECTURE', page: '01 / 05' },
  notes: [['统一底座', '机房、专网、云资源一次规划'], ['中台收口', '数据只治理一次，应用只调服务'], ['安全同步', '等保与密码应用跟架构走']],
};
