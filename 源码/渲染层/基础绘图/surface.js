/**
 * 材质层：四类素材背景（纯色 / 渐变 / 纹理 / 图片）
 *
 * 参考图之所以"看起来贵"，一半来自背景材质：不是白底放矢量，而是
 * ——渐变有方向、纹理有密度、图片有景深、纯色有轻微的明暗与颗粒。
 * 这一层只产出"背景"，构图交给 iso/v2/v1，上层用 material 参数选择。
 *
 * 图片类的现实约束：Pixabay / Pexels / 觅元素 都需要 API key 或登录态，
 * 所以这里不假装能抓图，而是提供 photoSlot()：
 *   - 有本地图/URL 就嵌（photo 参数），并叠一层双色调保证与配色一致；
 *   - 没有就退化成"渐变 + 几何"的占位，绝不产出空白页。
 */

const nf = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n) * 100) / 100 : 0);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function hexToRgb(c) {
  const h = String(c || '#000').replace('#', '');
  const v = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  const n = parseInt(v, 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
}
function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const k = Math.max(0, Math.min(1, t));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
function mulberry32(a) {
  return function rnd() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 18 套渐变（命名参考 uigradients 的用法：两到三色 + 固定角度） */
export const GRADIENTS = [
  { id: 'midnight-city', name: '午夜城市', angle: 135, stops: ['#002B5B', '#00A8FF'] },
  { id: 'deep-space', name: '深空', angle: 160, stops: ['#020617', '#0B2A4A', '#0E7490'] },
  { id: 'police-blue', name: '警务蓝', angle: 180, stops: ['#002B5B', '#0B4A80', '#0A2440'] },
  { id: 'frost', name: '霜白', angle: 180, stops: ['#FFFFFF', '#EDF2F8'] },
  { id: 'paper', name: '宣纸', angle: 180, stops: ['#FBF8F1', '#F1EADC'] },
  { id: 'sage', name: '青绿', angle: 155, stops: ['#EDF4EC', '#C8DCC4', '#5E7F63'] },
  { id: 'sunset', name: '落日', angle: 120, stops: ['#FF9A5A', '#FF5F6D', '#2B1055'] },
  { id: 'gold', name: '鎏金', angle: 150, stops: ['#6B0F0A', '#B3261E', '#F2B544'] },
  { id: 'ink', name: '水墨', angle: 170, stops: ['#F7F5EF', '#D8DCD4', '#93A39A'] },
  { id: 'mint', name: '薄荷', angle: 140, stops: ['#E7FBF5', '#A8E6CF', '#3E8E7E'] },
  { id: 'rose', name: '玫瑰奶', angle: 135, stops: ['#FFF1F2', '#FFD1DC', '#C08497'] },
  { id: 'graphite', name: '石墨', angle: 180, stops: ['#0B0F14', '#1C2733', '#33475B'] },
  { id: 'cobalt', name: '钴蓝', angle: 125, stops: ['#0A1A3C', '#1E4FA0', '#5BC8FF'] },
  { id: 'amber', name: '琥珀', angle: 160, stops: ['#2B1A05', '#8A5A2B', '#E8B872'] },
  { id: 'pop', name: '撞色', angle: 115, stops: ['#FF2D95', '#FFD400', '#22D3EE'] },
  { id: 'cute', name: '奶粉', angle: 150, stops: ['#FFF7FA', '#FFD9E4', '#BFE3D0'] },
  { id: 'esport', name: '霓虹', angle: 160, stops: ['#05010F', '#3A0CA3', '#4CC9F0'] },
  { id: 'studio', name: '影棚白', angle: 180, stops: ['#FAFBFC', '#E6EBF1', '#CBD5DF'] },
];

export function findGradient(input) {
  if (!input) return GRADIENTS[0];
  const q = String(input).trim();
  return GRADIENTS.find((g) => g.id === q || g.name === q) ?? GRADIENTS[Math.abs(hash(q)) % GRADIENTS.length];
}
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < String(s).length; i += 1) {
    h ^= String(s).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 把渐变包成 <linearGradient>（id 固定 surfaceGrad，供背景 rect 引用） */
export function gradientDefs(preset, { angle, id = 'surfaceGrad' } = {}) {
  const a = Number(angle ?? preset.angle ?? 160) * (Math.PI / 180);
  const x1 = 0.5 - Math.cos(a) / 2;
  const y1 = 0.5 - Math.sin(a) / 2;
  const x2 = 0.5 + Math.cos(a) / 2;
  const y2 = 0.5 + Math.sin(a) / 2;
  const stops = preset.stops.map((c, i) => {
    const off = preset.stops.length === 1 ? 0 : i / (preset.stops.length - 1);
    return `<stop offset="${nf(off)}" stop-color="${c}"/>`;
  }).join('');
  return `<linearGradient id="${id}" x1="${nf(x1)}" y1="${nf(y1)}" x2="${nf(x2)}" y2="${nf(y2)}">${stops}</linearGradient>`;
}

/** 低多边形三角纹理（多边形纹理背景） */
export function polygonTexture(pal, seed, { w = 1920, h = 1080, cell = 150, opacity = 0.35 } = {}) {
  const rnd = mulberry32(seed);
  const cols = Math.ceil(w / cell) + 3;
  const rows = Math.ceil(h / cell) + 3;
  // 二维点阵，避免一维下标越界（第一版 idx 算错，导致 undefined 解构）
  const grid = [];
  for (let r = 0; r < rows; r += 1) {
    const row = [];
    for (let c = 0; c < cols; c += 1) {
      row.push([(c - 1) * cell + (rnd() - 0.5) * cell * 0.7, (r - 1) * cell + (rnd() - 0.5) * cell * 0.7]);
    }
    grid.push(row);
  }
  let out = '';
  for (let r = 0; r < rows - 1; r += 1) {
    for (let c = 0; c < cols - 1; c += 1) {
      const a = grid[r][c];
      const b = grid[r][c + 1];
      const cc = grid[r + 1][c];
      const d = grid[r + 1][c + 1];
      const tris = rnd() > 0.5 ? [[a, b, d], [a, d, cc]] : [[a, b, cc], [b, d, cc]];
      for (const t of tris) {
        const shade = mix(pal.accent ?? '#00A8FF', pal.deep ?? '#002B5B', 0.25 + rnd() * 0.75);
        out += `<polygon points="${t.map(([px, py]) => `${nf(px)},${nf(py)}`).join(' ')}" fill="${shade}" opacity="${nf(opacity * (0.5 + rnd() * 0.5))}"/>`;
      }
    }
  }
  return `<g>${out}</g>`;
}

/** 图标背景：可重复的几何母题（点阵 / 十字 / 斜线 / 网格） */
export function iconPattern(pal, { glyph = 'dot', step = 44, size = 2.4, opacity = 0.22, w = 1920, h = 1080 } = {}) {
  const color = pal.accent ?? '#00A8FF';
  let cell = '';
  if (glyph === 'dot') cell = `<circle cx="${step / 2}" cy="${step / 2}" r="${size}" fill="${color}"/>`;
  else if (glyph === 'plus') cell = `<path d="M${step / 2 - size * 3},${step / 2} h${size * 6} M${step / 2},${step / 2 - size * 3} v${size * 6}" stroke="${color}" stroke-width="${size}" stroke-linecap="round"/>`;
  else if (glyph === 'line') cell = `<path d="M0,${step} L${step},0" stroke="${color}" stroke-width="${size * 0.7}"/>`;
  else cell = `<rect x="0" y="0" width="${step}" height="${step}" fill="none" stroke="${color}" stroke-width="${size * 0.5}"/>`;
  return `<defs><pattern id="iconPat" width="${step}" height="${step}" patternUnits="userSpaceOnUse">${cell}</pattern></defs>
    <rect width="${w}" height="${h}" fill="url(#iconPat)" opacity="${opacity}"/>`;
}

/** 磨砂玻璃覆盖层（近似：大范围柔光 + 细噪点 + 极淡高光条） */
export function frostedOverlay(pal, seed, { w = 1920, h = 1080, opacity = 0.5 } = {}) {
  const rnd = mulberry32(seed);
  let specks = '';
  for (let i = 0; i < 900; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 0.6 + rnd() * 1.2;
    specks += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(r)}" fill="#FFFFFF" opacity="${nf(0.05 + rnd() * 0.12)}"/>`;
  }
  return `<g opacity="${nf(opacity)}">
    <rect width="${w}" height="${h}" fill="${mix(pal.surface ?? '#FFFFFF', '#FFFFFF', 0.6)}" opacity="0.30"/>
    <rect x="0" y="0" width="${w}" height="${nf(h * 0.42)}" fill="${mix(pal.surface ?? '#FFFFFF', '#FFFFFF', 0.85)}" opacity="0.18"/>
    ${specks}
  </g>`;
}

/** 图片位：有图就嵌 + 双色调；没有就退化成渐变（不产出空白） */
export function photoSlot({ href, w = 1920, h = 1080, pal, seed = 1, fit = 'cover', duotone = true } = {}) {
  if (!href) {
    const g = findGradient('midnight-city');
    return { svg: `<rect width="${w}" height="${h}" fill="#0B1A2E"/>`, defs: gradientDefs(g), fallback: true };
  }
  const overlay = duotone
    ? `<rect width="${w}" height="${h}" fill="${mix(pal?.deep ?? '#002B5B', '#000000', 0.1)}" opacity="0.42"/>
       <rect width="${w}" height="${h}" fill="${mix(pal?.accent ?? '#00A8FF', '#000000', 0.55)}" opacity="0.18"/>`
    : '';
  return {
    defs: '',
    svg: `<image href="${esc(href)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid ${fit === 'cover' ? 'slice' : 'meet'}"/>${overlay}`,
    fallback: false,
  };
}

export const MATERIALS = [
  { id: 'solid', name: '纯色', hint: '单色底 + 轻微明暗与颗粒，最稳，适合政务/财务' },
  { id: 'gradient', name: '渐变', hint: '两到三色定向渐变，适合科技/品牌' },
  { id: 'texture', name: '纹理', hint: '低多边形 / 图标 / 磨砂，适合发布会/电商' },
  { id: 'photo', name: '图片', hint: '全图 / 分屏 / 场景还原，适合品牌与文旅' },
];

/**
 * 背景合成：返回 { defs, svg, material }
 * material=auto 时按风格卡的 bgKind 选（浅底→gradient，深底→gradient+texture）
 */
export function surfaceLayer({ material = 'auto', pal = {}, preset, photo, seed = 1, w = 1920, h = 1080 } = {}) {
  const kind = material === 'auto' ? (pal.dark ? 'gradient' : 'gradient') : material;
  const g = findGradient(preset ?? (pal.dark ? 'deep-space' : 'frost'));
  if (kind === 'solid') {
    return { material: 'solid', defs: '', svg: `<rect width="${w}" height="${h}" fill="${pal.bg ?? '#F5F7FA'}"/>` };
  }
  if (kind === 'gradient') {
    return { material: 'gradient', defs: gradientDefs(g), svg: `<rect width="${w}" height="${h}" fill="url(#surfaceGrad)"/>` };
  }
  if (kind === 'texture') {
    return {
      material: 'texture',
      defs: gradientDefs(g),
      svg: `<rect width="${w}" height="${h}" fill="url(#surfaceGrad)"/>
        ${polygonTexture(pal, seed, { w, h, cell: 170, opacity: pal.dark ? 0.34 : 0.16 })}
        ${iconPattern(pal, { glyph: pal.dark ? 'line' : 'dot', step: 46, size: 2, opacity: pal.dark ? 0.18 : 0.12, w, h })}
        ${frostedOverlay(pal, seed, { w, h, opacity: 0.35 })}`,
    };
  }
  const ps = photoSlot({ href: photo, w, h, pal, seed });
  return { material: 'photo', defs: ps.defs, svg: ps.svg, fallback: ps.fallback };
}
