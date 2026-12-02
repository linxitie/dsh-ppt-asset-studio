/**
 * 确定性 SVG 素材合成器（host 与 preview 共用的唯一实现）
 *
 * 输入：风格卡 + 配色 + 版面原型 + 种子 + 文案
 * 输出：一整页 16:9 的 SVG 字符串（1920×1080，纯矢量、可无损缩放、可直接塞进 PPT）
 *
 * 设计约束（这几条决定了"看起来像人做的"）：
 *   1. 所有随机量都走种子 PRNG —— 同 seed 必出同图，可复现、可 diff。
 *   2. 颜色只从配色卡取，禁止在渲染代码里硬编码主题色（只有黑白灰允许）。
 *   3. 背景层次固定三段：基调渐变 → 母题装饰 → 噪点/暗角收边；不做单层纯色。
 *   4. 版式只用一套间距栅格（S1=48/S2=72/S3=120）与一套字号阶梯，不即兴发挥。
 */

import { FONT_STACKS } from '../../审美层/风格与卡片/cards.js';

export const W = 1920;
export const H = 1080;

const S1 = 48;
const S2 = 72;
const S3 = 120;
export const MARGIN = 120;

export const ARCHETYPES = [
  { id: 'cover', name: '封面' },
  { id: 'section', name: '章节页' },
  { id: 'content', name: '内容页' },
  { id: 'data', name: '数据页' },
  { id: 'process', name: '流程页' },
  { id: 'closing', name: '结束页' },
];

export const ARCHETYPE_IDS = ARCHETYPES.map((a) => a.id);

/* ────────────────────────────── 基础工具 ────────────────────────────── */

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const nf = (n) => (Math.round(n * 10) / 10).toString();

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

function mix(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const to = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${to(r1, r2)}${to(g1, g2)}${to(b1, b2)}`;
}

const isCJK = (ch) => /[\u3000-\u9fff\uff00-\uffef]/.test(ch);

/** 粗略但稳定的宽度估算：CJK ≈ 1em，拉丁 ≈ 0.55em，空格 0.35em */
function textWidth(text, size) {
  let w = 0;
  for (const ch of String(text)) {
    if (isCJK(ch)) w += size;
    else if (ch === ' ') w += size * 0.35;
    else w += size * 0.56;
  }
  return w;
}

/** 把标题按"每行字数尽量均衡"折行，并按可用宽度定字号 */
function fitTitle(title, maxWidth, maxLines, base, min) {
  const text = String(title ?? '').trim();
  if (text === '') return { lines: [''], size: base };
  const chars = [...text];
  let best = { lines: [text], size: base };
  for (let lines = 1; lines <= maxLines; lines += 1) {
    const per = Math.ceil(chars.length / lines);
    const chunks = [];
    for (let i = 0; i < chars.length; i += per) chunks.push(chars.slice(i, i + per).join(''));
    const widest = Math.max(...chunks.map((c) => textWidth(c, 1)));
    const size = clamp(maxWidth / widest, min, base);
    if (size >= min) {
      best = { lines: chunks, size };
      if (size >= base * 0.92) break;
    }
  }
  return best;
}

/* ───────────────────────────── 共享 defs 片段 ───────────────────────────── */

function defsShared(pal) {
  return `
  <filter id="soft6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="soft14" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="soft30" x="-45%" y="-45%" width="190%" height="190%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="soft70" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="70"/></filter>
  <linearGradient id="bottomVeil" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${pal.bg0}" stop-opacity="0"/>
    <stop offset="0.45" stop-color="${pal.bg0}" stop-opacity="0.55"/>
    <stop offset="1" stop-color="${pal.bg0}" stop-opacity="0.9"/>
  </linearGradient>
  <filter id="titleShadow" x="-12%" y="-30%" width="124%" height="180%">
    <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity="0.34"/>
  </filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="11" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncA type="linear" slope="0.11"/></feComponentTransfer>
  </filter>
  <radialGradient id="vig" cx="50%" cy="46%" r="72%">
    <stop offset="55%" stop-color="#000" stop-opacity="0"/>
    <stop offset="100%" stop-color="#000" stop-opacity="0.38"/>
  </radialGradient>
  <linearGradient id="accLine" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${pal.acc}" stop-opacity="0"/>
    <stop offset="0.5" stop-color="${pal.acc}" stop-opacity="0.95"/>
    <stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/>
  </linearGradient>`;
}

function grainOverlay(pal, dark) {
  // 纹理是"高级感"的一半：暗底走 overlay，亮底走 multiply，避免脏灰
  const mode = dark ? 'overlay' : 'multiply';
  return `<rect width="${W}" height="${H}" filter="url(#grain)" opacity="${dark ? 0.5 : 0.32}" style="mix-blend-mode:${mode}"/>`;
}

function vignette() {
  return `<rect width="${W}" height="${H}" fill="url(#vig)"/>`;
}

/* ─────────────────────────────── 母题装饰 ─────────────────────────────── */

function bokeh(rnd, pal, count, dark) {
  let s = `<g filter="url(#soft14)">`;
  for (let i = 0; i < count; i += 1) {
    const r = 20 + rnd() * 90;
    const x = rnd() * W;
    const y = rnd() * H;
    const o = dark ? 0.04 + rnd() * 0.1 : 0.05 + rnd() * 0.1;
    const c = rnd() > 0.6 ? pal.acc : pal.acc2;
    s += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(r)}" fill="${c}" opacity="${o.toFixed(3)}"/>`;
  }
  return `${s}</g>`;
}

function rays(cx, cy, count, color, opacity) {
  let s = `<g opacity="${opacity}">`;
  for (let i = 0; i < count; i += 1) {
    const a0 = (Math.PI * 2 * i) / count;
    const a1 = a0 + (Math.PI * 2) / count / 2.6;
    const R = 2600;
    const p = (a) => `${nf(cx + Math.cos(a) * R)},${nf(cy + Math.sin(a) * R)}`;
    s += `<path d="M${nf(cx)},${nf(cy)} L${p(a0)} L${p(a1)} Z" fill="${color}"/>`;
  }
  return `${s}</g>`;
}

function skyline(y, color, rnd, winColor, withGate) {
  let s = '';
  let x = -40;
  while (x < W + 40) {
    const w = 54 + rnd() * 96;
    const h = 30 + rnd() * 92;
    s += `<rect x="${nf(x)}" y="${nf(y - h)}" width="${nf(w)}" height="${nf(h + 40)}" fill="${color}"/>`;
    // 窗灯：只在高楼中部稀疏点亮，避免密集噪点
    if (rnd() > 0.45) {
      const cols = Math.max(2, Math.floor(w / 26));
      const rows = Math.max(2, Math.floor(h / 34));
      for (let c = 0; c < cols; c += 1) {
        for (let r = 0; r < rows; r += 1) {
          if (rnd() > 0.62) continue;
          s += `<rect x="${nf(x + 10 + c * 24)}" y="${nf(y - h + 16 + r * 30)}" width="7" height="9" fill="${winColor}" opacity="${(0.25 + rnd() * 0.5).toFixed(2)}"/>`;
        }
      }
    }
    x += w + 6 + rnd() * 18;
  }
  if (withGate) s += gateSilhouette(y, color);
  return s;
}

/** 简化城楼：基座 + 双层檐 + 城台，作为剪影足够可读 */
function gateSilhouette(y, color) {
  const cx = W * 0.5;
  const k = 0.52; // 整体缩放，避免剪影压过标题
  const g = [];
  g.push(`<g transform="translate(${cx},${y}) scale(${k}) translate(${-cx},${-y})">`);
  g.push(`<rect x="${cx - 250}" y="${y - 58}" width="500" height="100" fill="${color}"/>`);
  g.push(`<rect x="${cx - 180}" y="${y - 150}" width="360" height="100" fill="${color}"/>`);
  g.push(`<path d="M${cx - 230},${y - 150} L${cx - 140},${y - 210} L${cx + 140},${y - 210} L${cx + 230},${y - 150} Z" fill="${color}"/>`);
  g.push(`<path d="M${cx - 150},${y - 232} L${cx - 78},${y - 282} L${cx + 78},${y - 282} L${cx + 150},${y - 232} Z" fill="${color}"/>`);
  g.push(`<rect x="${cx - 8}" y="${y - 330}" width="16" height="50" fill="${color}"/>`);
  // 门洞留白
  g.push(`<path d="M${cx - 44},${y + 42} L${cx - 44},${y - 30} Q${cx},${y - 74} ${cx + 44},${y - 30} L${cx + 44},${y + 42} Z" fill="#000" opacity="0.42"/>`);
  g.push(`</g>`);
  return g.join('');
}

function mountains(baseY, pal, rnd, layers) {
  let s = '';
  for (let i = 0; i < layers; i += 1) {
    const t = i / Math.max(1, layers - 1);
    const y = baseY - (layers - 1 - i) * 70;
    const color = mix(pal.bg2, pal.acc, 0.18 + t * 0.42);
    const op = (0.28 + t * 0.5).toFixed(2);
    let d = `M-60,${nf(y + 240)}`;
    let x = -60;
    while (x < W + 60) {
      const step = 220 + rnd() * 200;
      const peak = y - 60 - rnd() * 210;
      d += ` Q${nf(x + step * 0.5)},${nf(peak)} ${nf(x + step)},${nf(y - 20 - rnd() * 60)}`;
      x += step;
    }
    d += ` L${W + 60},${H + 80} L-60,${H + 80} Z`;
    s += `<path d="${d}" fill="${color}" opacity="${op}"/>`;
  }
  return s;
}

function particles(rnd, pal, count) {
  let s = '';
  for (let i = 0; i < count; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 0.8 + rnd() * 2.6;
    const o = 0.25 + rnd() * 0.6;
    s += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(r)}" fill="${rnd() > 0.7 ? pal.acc2 : pal.ink}" opacity="${o.toFixed(2)}"/>`;
  }
  return s;
}

function isoGrid(pal, y0, rows, cols, rnd) {
  // 透视地板：只在画面下三分之一展开，向远处收敛但绝不越过地平线，
  // 否则会变成一把"从画面中心散开的扇子"——那是廉价科技风最常见的破绽。
  const horizon = y0;
  const bottom = H + 40;
  let s = `<g stroke="${pal.acc}" stroke-opacity="0.13" stroke-width="1.2" fill="none">`;
  // 纵向线：底部等距，顶部向中心折
  for (let c = 0; c <= cols; c += 1) {
    const xb = -400 + (c * (W + 800)) / cols;
    const xt = W * 0.5 + (xb - W * 0.5) * 0.18;
    s += `<path d="M${nf(xb)},${nf(bottom)} L${nf(xt)},${nf(horizon)}"/>`;
  }
  // 横向线：间距按透视压缩，越远越密
  for (let r = 0; r < rows; r += 1) {
    const t = Math.pow((r + 1) / rows, 2.1);
    const y = horizon + (bottom - horizon) * t;
    s += `<path d="M-400,${nf(y)} L${W + 400},${nf(y)}"/>`;
  }
  s += `</g>`;
  s += `<path d="M-400,${nf(horizon)} L${W + 400},${nf(horizon)}" stroke="${pal.acc}" stroke-opacity="0.3" stroke-width="1.6"/>`;
  // 地平线上的冷光
  s += `<ellipse cx="${W * 0.5}" cy="${nf(horizon)}" rx="${W * 0.5}" ry="60" fill="${pal.acc}" opacity="0.1" filter="url(#soft30)"/>`;
  for (let i = 0; i < 18; i += 1) {
    const x = rnd() * W;
    const y = horizon + rnd() * (bottom - horizon - 120);
    s += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(1 + rnd() * 2)}" fill="${pal.acc}" opacity="0.45"/>`;
  }
  return s;
}

function globe(cx, cy, r, pal) {
  const g = [`<g opacity="0.9">`];
  g.push(`<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r)}" fill="none" stroke="${pal.acc}" stroke-opacity="0.5" stroke-width="1.6"/>`);
  for (let i = 1; i <= 3; i += 1) {
    const rr = r * (i / 4);
    g.push(`<ellipse cx="${nf(cx)}" cy="${nf(cy)}" rx="${nf(Math.sqrt(r * r - rr * rr))}" ry="${nf(rr)}" fill="none" stroke="${pal.acc}" stroke-opacity="0.28" stroke-width="1.1"/>`);
    g.push(`<ellipse cx="${nf(cx)}" cy="${nf(cy)}" rx="${nf(rr)}" ry="${nf(r)}" fill="none" stroke="${pal.acc}" stroke-opacity="0.22" stroke-width="1.1"/>`);
  }
  g.push(`<circle cx="${nf(cx)}" cy="${nf(cy)}" r="${nf(r * 1.28)}" fill="url(#globeGlow)"/>`);
  g.push(`</g>`);
  return g.join('');
}

function hexMesh(pal, x, y, w, h, rnd) {
  let s = `<g stroke="${pal.acc}" stroke-opacity="0.22" stroke-width="1" fill="none">`;
  const size = 58;
  const dx = size * 1.5;
  const dy = size * Math.sqrt(3);
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const cx = x + col * dx;
      const cy = y + row * dy + (col % 2 ? dy / 2 : 0);
      if (cx > x + w || cy > y + h) continue;
      if (rnd() > 0.62) continue;
      let d = '';
      for (let k = 0; k < 6; k += 1) {
        const a = (Math.PI / 3) * k - Math.PI / 6;
        d += `${k === 0 ? 'M' : 'L'}${nf(cx + Math.cos(a) * size)},${nf(cy + Math.sin(a) * size)} `;
      }
      s += `<path d="${d}Z"/>`;
    }
  }
  return `${s}</g>`;
}

function hudCorners(pal, inset = 56, len = 84) {
  const c = pal.acc;
  const p = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${c}" stroke-width="2" stroke-opacity="0.55"/>`;
  return `<g>
    ${p(inset, inset + len, inset, inset)}${p(inset, inset, inset + len, inset)}
    ${p(W - inset - len, inset, W - inset, inset)}${p(W - inset, inset, W - inset, inset + len)}
    ${p(inset, H - inset - len, inset, H - inset)}${p(inset, H - inset, inset + len, H - inset)}
    ${p(W - inset - len, H - inset, W - inset, H - inset)}${p(W - inset, H - inset - len, W - inset, H - inset)}
  </g>`;
}

function hairline(pal, x1, y, x2, opacity = 0.6) {
  return `<path d="M${nf(x1)},${nf(y)} L${nf(x2)},${nf(y)}" stroke="${pal.acc}" stroke-opacity="${opacity}" stroke-width="1.4"/>`;
}

function stars5(cx, cy, r, color, opacity = 0.95) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = -Math.PI / 2 + (Math.PI / 5) * i;
    pts.push(`${nf(cx + Math.cos(a) * rad)},${nf(cy + Math.sin(a) * rad)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${color}" opacity="${opacity}"/>`;
}

function ribbon(cx, y, w, pal, label) {
  const h = 78;
  const x0 = cx - w / 2;
  const fold = 54;
  return `<g filter="url(#titleShadow)">
    <path d="M${nf(x0 - 96)},${nf(y + 16)} L${nf(x0 - 4)},${nf(y + 16)} L${nf(x0 + 26)},${nf(y + h / 2)} L${nf(x0 - 4)},${nf(y + h + 8)} L${nf(x0 - 96)},${nf(y + h + 8)} L${nf(x0 - 66)},${nf(y + h / 2 + 4)} Z" fill="${pal.acc}" opacity="0.9"/>
    <path d="M${nf(x0 + w + 96)},${nf(y + 16)} L${nf(x0 + w + 4)},${nf(y + 16)} L${nf(x0 + w - 26)},${nf(y + h / 2)} L${nf(x0 + w + 4)},${nf(y + h + 8)} L${nf(x0 + w + 96)},${nf(y + h + 8)} L${nf(x0 + w + 66)},${nf(y + h / 2 + 4)} Z" fill="${pal.acc}" opacity="0.9"/>
    <rect x="${nf(x0)}" y="${nf(y)}" width="${nf(w)}" height="${h}" fill="url(#ribbonFill)"/>
    <path d="M${nf(x0)},${nf(y)} L${nf(x0 + fold)},${nf(y + h)} L${nf(x0)},${nf(y + h)} Z" fill="#000" opacity="0.16"/>
    <path d="M${nf(x0 + w)},${nf(y)} L${nf(x0 + w - fold)},${nf(y + h)} L${nf(x0 + w)},${nf(y + h)} Z" fill="#000" opacity="0.16"/>
    <rect x="${nf(x0)}" y="${nf(y)}" width="${nf(w)}" height="8" fill="${pal.acc2}" opacity="0.7"/>
  </g>
  ${
    label
      ? `<text x="${nf(cx)}" y="${nf(y + h / 2 + 11)}" text-anchor="middle" font-family="${FONT_STACKS.serif}" font-size="32" letter-spacing="4" fill="${pal.bg0}" font-weight="700">${esc(label)}</text>`
      : ''
  }`;
}

function pigeons(rnd, pal, x, y, count) {
  // 用两段细弧拼出"飞鸟"，比实心剪影更像远处的鸟群（实心会被读成鲸鱼/逗号）
  let s = `<g stroke="${pal.ink}" stroke-opacity="0.7" stroke-width="3" fill="none" stroke-linecap="round">`;
  for (let i = 0; i < count; i += 1) {
    const px = x + rnd() * 340;
    const py = y + rnd() * 200;
    const sc = 0.5 + rnd() * 1.0;
    s += `<g transform="translate(${nf(px)},${nf(py)}) scale(${nf(sc)})">
      <path d="M0,0 q9,-11 18,-1"/><path d="M18,-1 q9,-10 18,1"/>
    </g>`;
  }
  return `${s}</g>`;
}

function laurel(cx, cy, r, pal, flip) {
  let s = `<g transform="translate(${nf(cx)},${nf(cy)}) scale(${flip ? -1 : 1},1)" fill="${pal.acc}" opacity="0.85">`;
  for (let i = 0; i < 9; i += 1) {
    const a = Math.PI * (0.16 + i * 0.075);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    const rot = (-a * 180) / Math.PI + 90;
    s += `<ellipse cx="${nf(x)}" cy="${nf(y)}" rx="26" ry="11" transform="rotate(${nf(rot)} ${nf(x)} ${nf(y)})"/>`;
  }
  return `${s}</g>`;
}

function seal(text, x, y, size, pal) {
  // 印章永远是朱红色，不跟随配色：它是"东方/公文"语汇里的固定符号
  const sealRed = '#B3261E';
  const chars = [...text].slice(0, 4);
  const step = size / (chars.length + 0.6);
  return `<g transform="translate(${x},${y}) rotate(-3)">
    <rect width="${size}" height="${size}" rx="8" fill="${sealRed}" opacity="0.92"/>
    <rect x="7" y="7" width="${size - 14}" height="${size - 14}" rx="4" fill="none" stroke="#FFF3EC" stroke-opacity="0.7" stroke-width="2.5"/>
    ${chars
      .map(
        (c, i) =>
          `<text x="${size / 2}" y="${nf(size * 0.2 + step * (i + 0.8))}" text-anchor="middle" font-family="${FONT_STACKS.serif}" font-size="${nf(size * 0.3)}" font-weight="700" fill="#FFF6F0">${esc(c)}</text>`,
      )
      .join('')}
  </g>`;
}

function stickyNote(text, x, y, rot, fill, ink, w = 190, h = 130) {
  const lines = [...text];
  return `<g transform="translate(${nf(x)},${nf(y)}) rotate(${nf(rot)})">
    <rect width="${w}" height="${h}" rx="4" fill="${fill}" opacity="0.96"/>
    <rect width="${w}" height="${h}" rx="4" fill="none" stroke="#000" stroke-opacity="0.08"/>
    <path d="M0,0 L${w},0 L${w},${h - 18} L${w - 18},${h} L0,${h} Z" fill="#000" opacity="0.05"/>
    <text x="18" y="42" font-family="${FONT_STACKS.hand}" font-size="30" fill="${ink}">${esc(lines.slice(0, 5).join(''))}</text>
  </g>`;
}

function doodleArrow(x1, y1, x2, y2, color, bend = 0.2) {
  const mx = (x1 + x2) / 2 + (y2 - y1) * bend;
  const my = (y1 + y2) / 2 - (x2 - x1) * bend;
  const ang = Math.atan2(y2 - my, x2 - mx);
  const a1 = ang + 2.6;
  const a2 = ang - 2.6;
  return `<g stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round">
    <path d="M${nf(x1)},${nf(y1)} Q${nf(mx)},${nf(my)} ${nf(x2)},${nf(y2)}"/>
    <path d="M${nf(x2 + Math.cos(a1) * 26)},${nf(y2 + Math.sin(a1) * 26)} L${nf(x2)},${nf(y2)} L${nf(x2 + Math.cos(a2) * 26)},${nf(y2 + Math.sin(a2) * 26)}"/>
  </g>`;
}

function tape(x, y, rot, color) {
  return `<g transform="translate(${nf(x)},${nf(y)}) rotate(${nf(rot)})"><rect width="150" height="44" rx="3" fill="${color}" opacity="0.55"/></g>`;
}

function clouds(pal, y, rnd) {
  let s = `<g fill="${pal.acc}" opacity="0.16">`;
  for (let i = 0; i < 5; i += 1) {
    const cx = 120 + i * 420 + rnd() * 120;
    const cy = y + rnd() * 90;
    const sc = 0.7 + rnd() * 0.7;
    s += `<g transform="translate(${nf(cx)},${nf(cy)}) scale(${nf(sc)})">
      <path d="M0,0 q40,-46 92,-26 q36,-52 96,-16 q54,-6 62,42 q-58,22 -124,10 q-64,10 -126,-10 Z"/>
      <path d="M46,6 q34,-22 74,-6" stroke="${pal.acc}" stroke-opacity="0.5" fill="none"/>
    </g>`;
  }
  return `${s}</g>`;
}

function chipLabel(text, x, y, pal, dark, size = 26) {
  const w = textWidth(text, size) + 46;
  return `<g transform="translate(${nf(x)},${nf(y)})">
    <rect width="${nf(w)}" height="${nf(size + 26)}" rx="${nf((size + 26) / 2)}" fill="${pal.acc}" fill-opacity="${dark ? 0.16 : 0.12}" stroke="${pal.acc}" stroke-opacity="0.45"/>
    <text x="${nf(w / 2)}" y="${nf(size + 6)}" text-anchor="middle" font-family="${FONT_STACKS.sans}" font-size="${size}" fill="${pal.acc}">${esc(text)}</text>
  </g>`;
}

/* ─────────────────────────────── 背景配方 ─────────────────────────────── */

function background(card, pal, rnd, id) {
  const dark = card.bg.dark;
  const kind = card.bg.kind;
  let defs = '';
  let body = '';

  const baseStops = (id1, x1, y1, x2, y2) =>
    `<linearGradient id="${id1}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
       <stop offset="0" stop-color="${pal.bg0}"/><stop offset="0.55" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${pal.bg2}"/>
     </linearGradient>`;

  if (kind === 'radial-sun') {
    // 党建底不再走"正午太阳 + 放射光"的素材站套路：光源偏到左上，布光像真实晨昏，
    // 再叠一层缓慢起伏的褶皱明暗，读起来是"铺开的旗面"而不是矢量光斑。
    defs += `<radialGradient id="sky" cx="34%" cy="0.02" r="1.02">
      <stop offset="0" stop-color="${mix(pal.bg2, '#FFD9A0', 0.42)}"/>
      <stop offset="0.3" stop-color="${pal.bg2}"/>
      <stop offset="0.62" stop-color="${pal.bg1}"/>
      <stop offset="1" stop-color="${mix(pal.bg0, '#000000', 0.18)}"/>
    </radialGradient>
    <radialGradient id="sunCore" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#FFF3D6" stop-opacity="0.92"/>
      <stop offset="0.42" stop-color="${pal.acc2}" stop-opacity="0.42"/>
      <stop offset="1" stop-color="${pal.bg2}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cloth" x1="0" y1="0" x2="0.82" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.13"/>
      <stop offset="0.16" stop-color="#000000" stop-opacity="0.13"/>
      <stop offset="0.33" stop-color="#FFFFFF" stop-opacity="0.09"/>
      <stop offset="0.5" stop-color="#000000" stop-opacity="0.15"/>
      <stop offset="0.68" stop-color="#FFFFFF" stop-opacity="0.07"/>
      <stop offset="0.86" stop-color="#000000" stop-opacity="0.11"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="ribbonFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${pal.acc2}"/><stop offset="0.45" stop-color="${pal.acc}"/><stop offset="1" stop-color="${mix(pal.acc, '#000000', 0.35)}"/>
    </linearGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    // 褶皱明暗：大半径模糊把硬边化成布料起伏
    body += `<rect width="${W}" height="${H}" fill="url(#cloth)" filter="url(#soft30)" opacity="0.9"/>`;
    body += `<g filter="url(#soft14)" opacity="0.4">${rays(W * 0.34, -H * 0.06, 18, pal.acc2, 0.18)}</g>`;
    body += `<circle cx="${W * 0.34}" cy="${-60}" r="560" fill="url(#sunCore)"/>`;
    body += bokeh(rnd, pal, 18, true);
    body += `<g opacity="0.86">${skyline(H - 26, mix(pal.bg0, '#000000', 0.34), rnd, pal.acc2, true)}</g>`;
  } else if (kind === 'deep-space' || kind === 'platinum' || kind === 'cyber') {
    defs += `<radialGradient id="sky" cx="18%" cy="8%" r="1.15">
        <stop offset="0" stop-color="${kind === 'cyber' ? pal.bg2 : mix(pal.bg2, '#FFFFFF', 0.06)}"/>
        <stop offset="0.45" stop-color="${pal.bg1}"/>
        <stop offset="1" stop-color="${pal.bg0}"/>
      </radialGradient>
      <radialGradient id="orbGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="${pal.glow ?? pal.acc}" stop-opacity="0.55"/>
        <stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="${pal.acc}" stop-opacity="0.28"/>
        <stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal.acc2}"/><stop offset="1" stop-color="${pal.acc}"/>
      </linearGradient>
      <linearGradient id="panelFill" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stop-color="${pal.ink}" stop-opacity="0.1"/>
        <stop offset="1" stop-color="${pal.ink}" stop-opacity="0.02"/>
      </linearGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    if (kind === 'cyber') {
      defs += `<pattern id="scan" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="2" fill="${pal.acc}" opacity="0.05"/>
      </pattern>`;
      body += `<rect width="${W}" height="${H}" fill="url(#scan)"/>`;
      body += `<g opacity="0.5" stroke="${pal.acc}" stroke-width="1">`;
      for (let i = 0; i <= 16; i += 1) body += `<path d="M${(W / 16) * i},0 L${(W / 16) * i},${H}" stroke-opacity="0.06"/>`;
      for (let i = 0; i <= 9; i += 1) body += `<path d="M0,${(H / 9) * i} L${W},${(H / 9) * i}" stroke-opacity="0.06"/>`;
      body += `</g>`;
    }
    body += `<circle cx="${W * 0.86}" cy="${H * 0.18}" r="520" fill="url(#orbGlow)"/>`;
    body += `<circle cx="${W * 0.08}" cy="${H * 0.9}" r="380" fill="url(#orbGlow)" opacity="0.6"/>`;
    if (kind !== 'platinum') body += isoGrid(pal, H * 0.6, 7, 14, rnd);
    body += particles(rnd, pal, kind === 'cyber' ? 90 : 120);
  } else if (kind === 'light-wash') {
    defs += `<linearGradient id="sky" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stop-color="${pal.bg0}"/><stop offset="0.55" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${mix(pal.bg2, '#FFFFFF', 0.35)}"/>
      </linearGradient>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${pal.acc}"/><stop offset="1" stop-color="${pal.acc2}"/>
      </linearGradient>
      <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${pal.acc}" stop-opacity="0.16"/><stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/></radialGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    // 三条飘带：宽度、透明度递减，形成纵深
    for (let i = 0; i < 3; i += 1) {
      const y = H * (0.16 + i * 0.14);
      const o = 0.5 - i * 0.12;
      body += `<g opacity="${o}" filter="url(#soft6)">
        <path d="M-80,${nf(y)} C${W * 0.3},${nf(y - 90)} ${W * 0.6},${nf(y + 110)} ${W + 80},${nf(y - 40)} L${W + 80},${nf(y + 40)} C${W * 0.6},${nf(y + 210)} ${W * 0.3},${nf(y + 10)} -80,${nf(y + 120)} Z" fill="${pal.acc2}"/>
      </g>`;
    }
    body += `<circle cx="${W * 0.82}" cy="${H * 0.3}" r="420" fill="url(#globeGlow)"/>`;
    body += bokeh(rnd, pal, 30, false);
    defs += `<pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="${pal.acc}" opacity="0.18"/></pattern>`;
    body += `<rect width="${W}" height="${H}" fill="url(#dots)" opacity="0.55"/>`;
  } else if (kind === 'paper-sand') {
    defs += `<linearGradient id="sky" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stop-color="${pal.bg0}"/><stop offset="0.6" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${pal.bg2}"/>
      </linearGradient>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${pal.acc}"/><stop offset="1" stop-color="${pal.acc2}"/>
      </linearGradient>
      <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${pal.acc}" stop-opacity="0.1"/><stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/></radialGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    defs += `<pattern id="points" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="${pal.ink}" opacity="0.13"/></pattern>`;
    body += `<rect width="${W}" height="${H}" fill="url(#points)"/>`;
    body += `<rect x="0" y="0" width="${W}" height="14" fill="${pal.acc}" opacity="0.85"/>`;
    body += `<circle cx="${W * 0.9}" cy="${H * 0.12}" r="360" fill="url(#globeGlow)"/>`;
  } else if (kind === 'watercolor') {
    defs += `<linearGradient id="sky" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stop-color="${pal.bg0}"/><stop offset="0.6" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${pal.bg2}"/>
      </linearGradient>
      <filter id="wc" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="4" seed="7" result="t"/>
        <feDisplacementMap in="SourceGraphic" in2="t" scale="34" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="1.4"/>
      </filter>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${pal.acc}"/><stop offset="1" stop-color="${pal.acc2}"/>
      </linearGradient>
      <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${pal.acc2}" stop-opacity="0.2"/><stop offset="1" stop-color="${pal.acc2}" stop-opacity="0"/></radialGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    body += `<g filter="url(#wc)" opacity="0.55">
      <path d="M${W * 0.62},${-120} C${W * 0.78},${H * 0.3} ${W * 0.55},${H * 0.62} ${W * 0.86},${H + 140} L${W + 200},${H + 140} L${W + 200},${-120} Z" fill="${pal.acc}"/>
      <path d="M${W * 0.7},${-120} C${W * 0.9},${H * 0.36} ${W * 0.66},${H * 0.7} ${W * 0.98},${H + 140} L${W + 200},${H + 140} L${W + 200},${-120} Z" fill="${pal.acc2}"/>
    </g>`;
    body += `<g opacity="0.7">`;
    for (let i = 0; i < 16; i += 1) {
      const x = W * 0.62 + rnd() * W * 0.36;
      const y = rnd() * H;
      const r = 5 + rnd() * 9;
      body += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${nf(r)}" fill="${rnd() > 0.5 ? '#FFFFFF' : pal.acc2}" opacity="${(0.3 + rnd() * 0.5).toFixed(2)}"/>`;
    }
    body += `</g>`;
  } else if (kind === 'whiteboard') {
    defs += `<linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stop-color="${pal.bg0}"/><stop offset="0.65" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${pal.bg2}"/>
      </linearGradient>
      <filter id="wob" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="3" result="w"/>
        <feDisplacementMap in="SourceGraphic" in2="w" scale="3.2"/>
      </filter>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${pal.acc}"/><stop offset="1" stop-color="${pal.acc2}"/>
      </linearGradient>
      <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${pal.acc2}" stop-opacity="0.16"/><stop offset="1" stop-color="${pal.acc2}" stop-opacity="0"/></radialGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    // 白板上的淡淡擦痕
    body += `<g filter="url(#wob)" opacity="0.1" stroke="${pal.ink}" fill="none" stroke-width="26" stroke-linecap="round">`;
    for (let i = 0; i < 4; i += 1) {
      const y = 160 + i * 240 + rnd() * 60;
      body += `<path d="M${nf(60 + rnd() * 80)},${nf(y)} q${nf(300 + rnd() * 300)},${nf(-40 + rnd() * 70)} ${nf(700 + rnd() * 700)},${nf(-10 + rnd() * 40)}"/>`;
    }
    body += `</g>`;
  } else if (kind === 'rice-paper') {
    defs += `<linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stop-color="${pal.bg0}"/><stop offset="0.6" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${pal.bg2}"/>
      </linearGradient>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal.acc2}"/><stop offset="1" stop-color="${mix(pal.acc2, '#000000', 0.25)}"/>
      </linearGradient>
      <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${pal.acc}" stop-opacity="0.12"/><stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/></radialGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    body += mountains(H - 40, pal, rnd, 3);
    body += clouds(pal, H * 0.14, rnd);
    body += `<rect width="${W}" height="${H}" fill="url(#globeGlow)"/>`;
    // 宣纸纤维
    body += `<g opacity="0.1" stroke="${pal.ink}" stroke-width="0.8">`;
    for (let i = 0; i < 40; i += 1) {
      const y = rnd() * H;
      const x = rnd() * W;
      body += `<path d="M${nf(x)},${nf(y)} l${nf(60 + rnd() * 200)},${nf(-6 + rnd() * 12)}"/>`;
    }
    body += `</g>`;
  } else if (kind === 'cinematic') {
    // 实景影调：暖调主光 + 冷调环境 + 变形宽银幕光斑 + 地面反光。
    // 不生成照片，但把"照片级打光"的层次做出来（亮部暖、暗部冷、中间调有雾）。
    defs += `<linearGradient id="sky" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${mix(pal.bg1, pal.bg2, 0.5)}"/>
        <stop offset="0.45" stop-color="${pal.bg1}"/>
        <stop offset="1" stop-color="${pal.bg0}"/>
      </linearGradient>
      <radialGradient id="keyLight" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="${pal.glow ?? pal.acc}" stop-opacity="0.55"/>
        <stop offset="0.45" stop-color="${pal.acc2}" stop-opacity="0.2"/>
        <stop offset="1" stop-color="${pal.acc2}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="rimCool" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="${pal.acc2}" stop-opacity="0.26"/>
        <stop offset="1" stop-color="${pal.acc2}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="flare" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${pal.acc}" stop-opacity="0"/>
        <stop offset="0.42" stop-color="${pal.glow ?? pal.acc}" stop-opacity="0.5"/>
        <stop offset="0.58" stop-color="${pal.glow ?? pal.acc}" stop-opacity="0.5"/>
        <stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal.bg2}" stop-opacity="0.32"/>
        <stop offset="1" stop-color="${pal.bg0}" stop-opacity="0.9"/>
      </linearGradient>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal.acc2}"/><stop offset="1" stop-color="${pal.acc}"/>
      </linearGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    body += `<g filter="url(#soft30)" opacity="0.45">${rays(W * 0.16, -H * 0.1, 16, pal.glow ?? pal.acc, 0.5)}</g>`;
    body += `<circle cx="${W * 0.18}" cy="${H * 0.12}" r="560" fill="url(#keyLight)"/>`;
    body += `<circle cx="${W * 0.88}" cy="${H * 0.92}" r="520" fill="url(#rimCool)"/>`;
    body += `<g filter="url(#soft14)" opacity="0.5">
      <rect x="${W * 0.05}" y="${H * 0.3}" width="${W * 0.9}" height="10" fill="url(#flare)"/>
      <rect x="${W * 0.3}" y="${H * 0.314}" width="${W * 0.4}" height="4" fill="url(#flare)" opacity="0.7"/>
    </g>`;
    body += bokeh(rnd, pal, 34, true);
    body += `<rect x="0" y="${H * 0.72}" width="${W}" height="${H * 0.28}" fill="url(#floor)"/>`;
    body += `<ellipse cx="${W * 0.5}" cy="${H * 0.78}" rx="${W * 0.45}" ry="70" fill="${pal.acc}" opacity="0.07" filter="url(#soft30)"/>`;
    body += particles(rnd, pal, 70);
  } else if (kind === 'handdrawn') {
    // 手绘：纸纤维 + 水彩晕染 + 彩铅排线 + 毛边。
    // 关键不是"贴材质"，而是让底色本身不平整（大面积留白处有笔触呼吸）。
    defs += `<linearGradient id="sky" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stop-color="${pal.bg0}"/>
        <stop offset="0.6" stop-color="${pal.bg1}"/>
        <stop offset="1" stop-color="${pal.bg2}"/>
      </linearGradient>
      <filter id="wcWash" x="-25%" y="-25%" width="150%" height="150%">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.014" numOctaves="4" seed="5" result="t"/>
        <feDisplacementMap in="SourceGraphic" in2="t" scale="52" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="2.2"/>
      </filter>
      <filter id="roughEdge" x="-6%" y="-6%" width="112%" height="112%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="9" result="r"/>
        <feDisplacementMap in="SourceGraphic" in2="r" scale="2.6"/>
      </filter>
      <pattern id="pencilHatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <path d="M0,0 L0,14" stroke="${pal.ink}" stroke-opacity="0.085" stroke-width="1.1"/>
      </pattern>
      <pattern id="paperFiber" width="220" height="220" patternUnits="userSpaceOnUse">
        <path d="M8,40 q40,-18 90,4 t110,-10" stroke="${pal.ink}" stroke-opacity="0.05" stroke-width="0.9" fill="none"/>
        <path d="M0,120 q60,20 120,-6 t100,14" stroke="${pal.ink}" stroke-opacity="0.04" stroke-width="0.8" fill="none"/>
        <path d="M30,190 q50,-14 96,6 t94,-18" stroke="${pal.ink}" stroke-opacity="0.045" stroke-width="0.9" fill="none"/>
      </pattern>
      <linearGradient id="ribbonFill" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${pal.acc}"/><stop offset="1" stop-color="${mix(pal.acc, '#FFFFFF', 0.25)}"/>
      </linearGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
    // 三团水彩：右上大团、左下、中上，透明度低但有边缘沉积
    body += `<g filter="url(#wcWash)">
      <ellipse cx="${W * 0.86}" cy="${H * 0.16}" rx="${W * 0.26}" ry="${H * 0.3}" fill="${pal.acc}" opacity="0.2"/>
      <ellipse cx="${W * 0.94}" cy="${H * 0.3}" rx="${W * 0.18}" ry="${H * 0.22}" fill="${pal.acc2}" opacity="0.16"/>
      <ellipse cx="${W * 0.1}" cy="${H * 0.92}" rx="${W * 0.3}" ry="${H * 0.2}" fill="${pal.acc2}" opacity="0.14"/>
      <ellipse cx="${W * 0.45}" cy="${H * 0.05}" rx="${W * 0.22}" ry="${H * 0.12}" fill="${pal.acc}" opacity="0.1"/>
    </g>`;
    body += `<rect width="${W}" height="${H}" fill="url(#pencilHatch)"/>`;
    body += `<rect width="${W}" height="${H}" fill="url(#paperFiber)"/>`;
    body += `<g opacity="0.5" filter="url(#roughEdge)">`;
    for (let i = 0; i < 5; i += 1) {
      const y = H * (0.14 + i * 0.17);
      body += `<path d="M${nf(-40 + rnd() * 60)},${nf(y)} q${nf(200 + rnd() * 240)},${nf(-14 + rnd() * 28)} ${nf(560 + rnd() * 420)},${nf(-8 + rnd() * 16)}" stroke="${pal.ink}" stroke-opacity="0.1" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    }
    body += `</g>`;
    body += `<rect x="26" y="26" width="${W - 52}" height="${H - 52}" fill="none" stroke="${pal.ink}" stroke-opacity="0.16" stroke-width="1.6" stroke-dasharray="10 8" filter="url(#roughEdge)"/>`;
  } else {
    defs += baseStops('sky', 0, 0, 1, 1);
    defs += `<linearGradient id="ribbonFill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${pal.acc}"/><stop offset="1" stop-color="${pal.acc2}"/></linearGradient>
      <radialGradient id="globeGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${pal.acc}" stop-opacity="0.14"/><stop offset="1" stop-color="${pal.acc}" stop-opacity="0"/></radialGradient>`;
    body += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  }

  body += grainOverlay(pal, dark);
  body += vignette();
  return { defs, body };
}

/* ───────────────────────────── 文本块 / 通用版式 ───────────────────────────── */

function titleBlock({ card, pal, text, x, y, maxWidth, align, base, maxLines }) {
  const { lines, size } = fitTitle(text, maxWidth, maxLines ?? 2, base ?? 108, 54);
  const font = FONT_STACKS[card.type.head];
  const anchor = align === 'center' ? 'middle' : 'start';
  const lh = size * 1.18;
  const tspans = lines
    .map((line, i) => `<tspan x="${nf(x)}" y="${nf(y + i * lh)}">${esc(line)}</tspan>`)
    .join('');
  // 标题永远保持清晰：发光靠"底层影子"，不靠模糊字本身
  const shadow = `filter="url(#titleShadow)"`;
  return {
    size,
    height: lines.length * lh,
    svg: `<text font-family="${font}" font-size="${nf(size)}" font-weight="${card.type.weight}" fill="${pal.ink}" text-anchor="${anchor}" letter-spacing="${card.type.tracking}" ${shadow}>${tspans}</text>`,
  };
}

function subtitleBlock({ card, pal, text, x, y, maxWidth, align, size = 34, color }) {
  const font = FONT_STACKS[card.type.body];
  const lines = [];
  let cur = '';
  for (const ch of String(text ?? '')) {
    if (textWidth(cur + ch, size) > maxWidth) {
      lines.push(cur);
      cur = ch;
    } else cur += ch;
  }
  if (cur) lines.push(cur);
  const anchor = align === 'center' ? 'middle' : 'start';
  const lh = size * 1.5;
  return `<text font-family="${font}" font-size="${size}" fill="${color ?? pal.sub}" text-anchor="${anchor}" letter-spacing="1">${lines
    .map((l, i) => `<tspan x="${nf(x)}" y="${nf(y + i * lh)}">${esc(l)}</tspan>`)
    .join('')}</text>`;
}

function eyebrowBlock({ card, pal, text, x, y, align }) {
  if (!text) return '';
  const anchor = align === 'center' ? 'middle' : 'start';
  return `<text x="${nf(x)}" y="${nf(y)}" font-family="${FONT_STACKS.sans}" font-size="26" letter-spacing="8" fill="${pal.acc}" text-anchor="${anchor}">${esc(text)}</text>`;
}

function footerBar({ card, pal, text, page }) {
  const font = FONT_STACKS.sans;
  return `<g opacity="0.7">
    <text x="${MARGIN}" y="${H - 46}" font-family="${font}" font-size="22" fill="${pal.sub}" letter-spacing="2">${esc(text)}</text>
    <text x="${W - MARGIN}" y="${H - 46}" text-anchor="end" font-family="${FONT_STACKS.mono}" font-size="22" fill="${pal.sub}">${esc(card.copy.footer ?? '')} · ${page}</text>
  </g>`;
}

/**
 * 内容卡片：图标用几何字形而非 emoji（跨平台不会掉字形）
 */
function featureCard({ x, y, w, h, index, title, body, pal, dark, card }) {
  const fontH = FONT_STACKS[card.type.head];
  const fontB = FONT_STACKS[card.type.body];
  const fill = dark ? '#FFFFFF' : '#FFFFFF';
  const glyph = ['circle', 'square', 'triangle', 'diamond'][index % 4];
  const gx = x + 46;
  const gy = y + 54;
  let icon = '';
  if (glyph === 'circle') icon = `<circle cx="${gx + 16}" cy="${gy + 16}" r="15" fill="none" stroke="${pal.acc}" stroke-width="3"/><circle cx="${gx + 16}" cy="${gy + 16}" r="5" fill="${pal.acc}"/>`;
  if (glyph === 'square') icon = `<rect x="${gx + 2}" y="${gy + 2}" width="28" height="28" rx="6" fill="none" stroke="${pal.acc}" stroke-width="3"/>`;
  if (glyph === 'triangle') icon = `<path d="M${gx + 16},${gy} L${gx + 33},${gy + 30} L${gx - 1},${gy + 30} Z" fill="none" stroke="${pal.acc}" stroke-width="3"/>`;
  if (glyph === 'diamond') icon = `<rect x="${gx + 3}" y="${gy + 3}" width="26" height="26" transform="rotate(45 ${gx + 16} ${gy + 16})" fill="none" stroke="${pal.acc}" stroke-width="3"/>`;

  return `<g>
    <rect x="${nf(x)}" y="${nf(y)}" width="${nf(w)}" height="${nf(h)}" rx="18" fill="${fill}" fill-opacity="${dark ? 0.07 : 0.82}" stroke="${pal.acc}" stroke-opacity="${dark ? 0.3 : 0.22}" stroke-width="1.6"/>
    <text x="${nf(x + w - 34)}" y="${nf(y + 58)}" text-anchor="end" font-family="${FONT_STACKS.mono}" font-size="30" fill="${pal.acc}" opacity="0.5">${String(index + 1).padStart(2, '0')}</text>
    ${icon}
    <text x="${nf(x + 46)}" y="${nf(y + 140)}" font-family="${fontH}" font-size="38" font-weight="700" fill="${pal.ink}">${esc(title)}</text>
    <text x="${nf(x + 46)}" y="${nf(y + 196)}" font-family="${fontB}" font-size="26" fill="${pal.sub}">${esc(body)}</text>
    <rect x="${nf(x + 46)}" y="${nf(y + 118)}" width="56" height="4" rx="2" fill="${pal.acc}" opacity="0.85"/>
  </g>`;
}

/* ─────────────────────────────── 版面原型 ─────────────────────────────── */

function textWidth_underline(title) {
  const t = String(title ?? '');
  let w = 0;
  for (const ch of t) w += isCJK(ch) ? 1 : 0.55;
  return Math.min(760, Math.max(300, w * 96));
}

function archCover({ card, pal, rnd, text }) {
  const dark = card.bg.dark;
  const align = ['shangwu', 'xueshu', 'qingxin', 'keji', 'shixian'].includes(card.id) ? 'left' : 'center';
  const cx = align === 'center' ? W / 2 : MARGIN + 8;
  const topY = align === 'center' ? 356 : 400;
  const base = card.id === 'guochao' ? 104 : 112;
  const maxWidth = align === 'center' ? W - 460 : W * 0.52;
  const fitted = fitTitle(text.title, maxWidth, 2, base, 54);
  let s = '';
  // 眉标位置由标题实际字号反推，保证任何标题长度都不会压到字身上
  s += eyebrowBlock({
    card,
    pal,
    text: text.eyebrow,
    x: align === 'center' ? cx : cx + 4,
    y: topY - fitted.size - 44,
    align,
  });
  const { svg: titleSvg, height } = titleBlock({
    card,
    pal,
    text: text.title,
    x: cx,
    y: topY,
    maxWidth,
    align,
    base,
    maxLines: 2,
  });
  s += titleSvg;

  if (align === 'center') {
    s += `<path d="M${W / 2 - 220},${nf(topY + height + 30)} L${W / 2 + 220},${nf(topY + height + 30)}" stroke="url(#accLine)" stroke-width="2"/>`;
    s += subtitleBlock({ card, pal, text: text.subtitle, x: cx, y: topY + height + 92, maxWidth: W - 640, align: 'center', size: 34, color: card.id === 'hongqi' ? mix(pal.ink, '#FFF6E8', 0.7) : undefined });
  } else {
    s += hairline(pal, cx, topY + height + 26, cx + 180, 0.85);
    s += subtitleBlock({ card, pal, text: text.subtitle, x: cx, y: topY + height + 92, maxWidth: W * 0.44, align: 'left', size: 34 });
  }

  // 风格专属压轴装饰
  if (card.id === 'hongqi') {
    s += ribbon(W / 2, H - 300, 560, pal, text.presenter);
    s += `<g opacity="0.95">${stars5(150, 150, 46, pal.acc2)}${stars5(232, 116, 26, pal.acc2, 0.8)}${stars5(292, 168, 20, pal.acc2, 0.7)}${stars5(96, 236, 18, pal.acc2, 0.6)}</g>`;
    s += pigeons(rnd, pal, W - 520, 150, 5);
    s += seal('砥砺', W - 240, 96, 128, pal);
    s += `<text x="${MARGIN}" y="${H - 62}" font-family="${FONT_STACKS.serif}" font-size="22" letter-spacing="6" fill="${pal.acc2}" opacity="0.78">${esc(text.date)} · 内部学习材料</text>`;
  } else if (card.id === 'keji') {
    s += `<text x="${W - MARGIN}" y="${350}" text-anchor="end" font-family="${FONT_STACKS.mono}" font-size="210" font-weight="700" fill="none" stroke="${pal.acc}" stroke-opacity="0.35" stroke-width="2">${esc(text.date)}</text>`;
    s += globe(W * 0.82, H * 0.72, 220, pal);
    s += hudCorners(pal);
    s += `<g opacity="0.8">${hexMesh(pal, W * 0.62, 90, 520, 320, rnd)}</g>`;
    s += `<text x="${MARGIN}" y="${H - 88}" font-family="${FONT_STACKS.mono}" font-size="24" fill="${pal.acc}" letter-spacing="3">${esc(text.presenter)}</text>`;
  } else if (card.id === 'qingxin') {
    s += chipLabel(text.date, W - MARGIN - 210, 96, pal, false, 30);
    s += `<g opacity="0.9"><circle cx="${W * 0.8}" cy="${H * 0.62}" r="300" fill="url(#globeGlow)"/></g>`;
    s += `<text x="${MARGIN}" y="${H - 88}" font-family="${FONT_STACKS.sans}" font-size="26" fill="${pal.sub}">${esc(text.presenter)} · ${esc(text.date)}</text>`;
    s += hairline(pal, MARGIN, H - 130, W - MARGIN, 0.25);
  } else if (card.id === 'xueshu') {
    s += `<g opacity="0.75">
      <text x="${MARGIN}" y="${H - 210}" font-family="${FONT_STACKS.sans}" font-size="24" fill="${pal.sub}" letter-spacing="2">ABSTRACT</text>
      ${[0, 1, 2]
        .map((i) => `<text x="${MARGIN}" y="${H - 168 + i * 34}" font-family="${FONT_STACKS.sans}" font-size="24" fill="${pal.sub}">${esc(['本文围绕核心问题展开，给出可复现的证据链。', '方法：变量设计 + 控制变量实验 + 多样性度量。', '结论：多方案探索显著提升最终质量。'][i])}</text>`)
        .join('')}
    </g>`;
    s += `<text x="${W - MARGIN}" y="${H - 88}" text-anchor="end" font-family="${FONT_STACKS.serif}" font-size="26" fill="${pal.sub}">${esc(text.presenter)}</text>`;
    s += seal('研究', W - MARGIN - 120, 92, 120, pal);
  } else if (card.id === 'jiaoyu') {
    s += `<g opacity="0.9">`;
    for (let i = 0; i < 12; i += 1) {
      const x = W * 0.66 + rnd() * W * 0.3;
      const y = 200 + rnd() * 520;
      s += `<g transform="translate(${nf(x)},${nf(y)}) rotate(${nf(rnd() * 360)})"><ellipse rx="${nf(16 + rnd() * 16)}" ry="${nf(10 + rnd() * 10)}" fill="${rnd() > 0.4 ? pal.acc : '#FFFFFF'}" opacity="${(0.55 + rnd() * 0.4).toFixed(2)}"/></g>`;
    }
    s += `</g>`;
    s += `<rect x="${MARGIN - 26}" y="120" width="${W - (MARGIN - 26) * 2}" height="${H - 300}" fill="none" stroke="${pal.acc2}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="10 12" rx="26"/>`;
    s += `<text x="${MARGIN}" y="${H - 88}" font-family="${FONT_STACKS.sans}" font-size="26" fill="${pal.sub}">${esc(text.presenter)}</text>`;
  } else if (card.id === 'shangwu') {
    s += `<rect x="0" y="0" width="${W * 0.46}" height="${H}" fill="${pal.bg0}" opacity="0.72"/>`;
    s += `<path d="M${W * 0.46},0 L${W * 0.46 + 120},0 L${W * 0.46 - 40},${H} L${W * 0.46 - 160},${H} Z" fill="${pal.bg0}" opacity="0.5"/>`;
    s += `<g opacity="0.5" stroke="${pal.acc}" stroke-width="1.2">`;
    for (let i = 0; i < 5; i += 1) s += `<path d="M${W * 0.62 + i * 96},${H * 0.35} l80,-90 l80,90 Z" fill="none" stroke-opacity="0.5"/>`;
    s += `</g>`;
    s += `<text x="${MARGIN}" y="${H - 88}" font-family="${FONT_STACKS.sans}" font-size="24" fill="${pal.acc}" letter-spacing="4">${esc(text.presenter)}</text>`;
    s += hairline(pal, MARGIN, H - 132, MARGIN + 260, 0.8);
  } else if (card.id === 'fenbi') {
    s += tape(W * 0.16, 132, -8, pal.acc2);
    s += tape(W * 0.78, 108, 6, pal.acc2);
    s += stickyNote('先问对问题', W * 0.08, 640, -6, pal.acc2, '#1A1A1A');
    s += stickyNote('记住这个！', W * 0.76, 700, 5, mix(pal.acc, '#FFFFFF', 0.55), '#1A1A1A');
    s += doodleArrow(W * 0.2, 610, W * 0.3, 520, pal.acc, 0.24);
    s += `<text x="${W / 2}" y="${nf(topY + height + 34)}" text-anchor="middle" font-family="${FONT_STACKS.hand}" font-size="30" fill="${pal.acc}">~ ${esc(text.presenter)} ~</text>`;
  } else if (card.id === 'cyber') {
    s += hudCorners(pal, 48, 120);
    s += `<g>
      <rect x="${MARGIN}" y="${H - 250}" width="620" height="132" rx="4" fill="#000" fill-opacity="0.45" stroke="${pal.acc}" stroke-opacity="0.6"/>
      <text x="${MARGIN + 26}" y="${H - 208}" font-family="${FONT_STACKS.mono}" font-size="24" fill="${pal.acc}">> system.ready = true</text>
      <text x="${MARGIN + 26}" y="${H - 170}" font-family="${FONT_STACKS.mono}" font-size="24" fill="${pal.sub}">> signal: ${esc(text.eyebrow)}</text>
      <text x="${MARGIN + 26}" y="${H - 132}" font-family="${FONT_STACKS.mono}" font-size="24" fill="${pal.acc2}">> ${esc(text.presenter)}</text>
    </g>`;
    s += `<rect x="${W * 0.58}" y="150" width="${W * 0.3}" height="6" fill="${pal.acc}" opacity="0.6"/>`;
    s += `<rect x="${W * 0.58}" y="176" width="${W * 0.18}" height="6" fill="${pal.acc2}" opacity="0.5"/>`;
  } else if (card.id === 'shixian') {
    // 影调封面：左对齐大字 + 底部一条"片尾字幕"式信息带
    s += `<g opacity="0.9">${hairline(pal, cx, topY + height + 150, cx + 240, 0.45)}</g>`;
    s += `<text x="${cx}" y="${H - 148}" font-family="${FONT_STACKS.sans}" font-size="26" letter-spacing="6" fill="${pal.acc}">${esc(text.presenter)}</text>`;
    s += `<text x="${cx}" y="${H - 104}" font-family="${FONT_STACKS.sans}" font-size="22" letter-spacing="6" fill="${pal.sub}" opacity="0.7">${esc(text.date)}</text>`;
    s += `<text x="${W - MARGIN}" y="${H - 104}" text-anchor="end" font-family="${FONT_STACKS.mono}" font-size="20" letter-spacing="4" fill="${pal.sub}" opacity="0.55">FRAME 01 / 24</text>`;
    s += `<rect x="${cx}" y="${H - 188}" width="52" height="4" fill="${pal.acc}" opacity="0.9"/>`;
    s += `<g opacity="0.9">${seal('影', W - MARGIN - 70, 120, 92, pal)}</g>`;
  } else if (card.id === 'shouhui') {
    // 手绘封面：胶带 + 便签 + 手写署名 + 手绘下划线
    s += tape(W * 0.2, 118, -7, mix(pal.acc2, '#FFFFFF', 0.35));
    s += tape(W * 0.74, 104, 6, mix(pal.acc, '#FFFFFF', 0.45));
    // 手绘双下划线：贴在标题下沿，比模糊色块更像"刚画的"
    const uw = Math.min(620, textWidth_underline(text.title));
    s += `<g stroke="${pal.acc}" fill="none" stroke-linecap="round" opacity="0.75">
      <path d="M${nf(W / 2 - uw / 2)},${nf(topY + 26)} q${nf(uw * 0.3)},12 ${nf(uw * 0.5)},3 t${nf(uw * 0.5)},-6" stroke-width="8"/>
      <path d="M${nf(W / 2 - uw / 2 + 16)},${nf(topY + 48)} q${nf(uw * 0.28)},10 ${nf(uw * 0.46)},2 t${nf(uw * 0.44)},-4" stroke-width="4" opacity="0.6"/>
    </g>`;
    s += stickyNote('先问对问题', W * 0.07, 640, -6, pal.acc2, '#1A1A1A');
    s += stickyNote('记住这一页', W * 0.78, 690, 5, mix(pal.acc, '#FFFFFF', 0.6), '#1A1A1A');
    s += doodleArrow(W * 0.19, 606, W * 0.29, 520, pal.acc, 0.24);
    s += `<text x="${W - MARGIN}" y="${H - 104}" text-anchor="end" font-family="${FONT_STACKS.hand}" font-size="34" fill="${pal.sub}">~ ${esc(text.presenter)} ~</text>`;
    s += `<text x="${MARGIN}" y="${H - 66}" font-family="${FONT_STACKS.hand}" font-size="24" fill="${pal.sub}" opacity="0.8">${esc(text.date)} · ${esc(text.footer ?? card.copy.footer ?? '')}</text>`;
    s += `<g opacity="0.9">${seal('手绘', W - MARGIN - 60, 96, 110, pal)}</g>`;
  } else if (card.id === 'guochao') {
    s += seal('东方', W - MARGIN - 130, 96, 130, pal);
    s += `<g opacity="0.85">
      <text x="${W - MARGIN}" y="${H - 150}" text-anchor="end" font-family="${FONT_STACKS.serif}" font-size="26" fill="${pal.sub}" letter-spacing="12">${esc(text.presenter)}</text>
      <text x="${W - MARGIN}" y="${H - 104}" text-anchor="end" font-family="${FONT_STACKS.serif}" font-size="22" fill="${pal.sub}" letter-spacing="6">${esc(text.date)}</text>
    </g>`;
    s += hairline(pal, MARGIN, H - 190, MARGIN + 200, 0.5);
  }

  return s;
}

function archSection({ card, pal, rnd, text }) {
  const dark = card.bg.dark;
  const number = String(text.sectionNo ?? '01');
  let s = '';
  // 巨号编号：描边 + 内发光，作为版面锚点而不是装饰
  s += `<text x="${MARGIN - 8}" y="${H - 180}" font-family="${FONT_STACKS.mono}" font-size="560" font-weight="700" fill="none" stroke="${pal.acc}" stroke-opacity="0.2" stroke-width="2">${esc(number)}</text>`;
  s += `<text x="${MARGIN + 10}" y="${H - 196}" font-family="${FONT_STACKS.mono}" font-size="560" font-weight="700" fill="${pal.ink}" fill-opacity="0.06">${esc(number)}</text>`;
  s += eyebrowBlock({ card, pal, text: card.copy.eyebrow, x: W * 0.52, y: 372, align: 'left' });
  const { svg } = titleBlock({ card, pal, text: text.section, x: W * 0.52, y: 462, maxWidth: W * 0.4, align: 'left', base: 96, maxLines: 2 });
  s += svg;
  s += hairline(pal, W * 0.52, 512, W * 0.52 + 160, 0.9);
  s += subtitleBlock({ card, pal, text: text.subtitle, x: W * 0.52, y: 596, maxWidth: W * 0.4, align: 'left', size: 30 });
  s += `<g opacity="0.6"><text x="${W * 0.52}" y="700" font-family="${FONT_STACKS.mono}" font-size="24" fill="${pal.sub}" letter-spacing="6">SECTION ${esc(number)}</text></g>`;
  if (card.id === 'hongqi') s += `<g opacity="0.9">${stars5(W * 0.86, 300, 40, pal.acc2)}</g>`;
  if (card.id === 'keji') s += globe(W * 0.84, H * 0.42, 150, pal);
  if (card.id === 'guochao') s += seal('章', MARGIN + 640, 300, 110, pal);
  if (card.id === 'cyber') s += hudCorners(pal, 56, 100);
  if (card.id === 'fenbi') s += doodleArrow(W * 0.44, 700, W * 0.5, 620, pal.acc2, -0.2);
  if (card.id === 'jiaoyu') s += `<rect x="${MARGIN - 30}" y="240" width="${W - MARGIN * 2 + 60}" height="${H - 420}" rx="28" fill="none" stroke="${pal.acc2}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="10 14"/>`;
  return s;
}

function archContent({ card, pal, rnd, text }) {
  const dark = card.bg.dark;
  let s = '';
  // 暗底风格的内容页：底部需要一层压暗，否则亮部会把卡片和正文吃掉
  if (dark) {
    s += `<rect x="0" y="${nf(H * 0.42)}" width="${W}" height="${nf(H * 0.58)}" fill="url(#bottomVeil)"/>`;
  }
  s += eyebrowBlock({ card, pal, text: text.eyebrow, x: MARGIN, y: 140, align: 'left' });
  const { svg, height } = titleBlock({ card, pal, text: text.title, x: MARGIN, y: 214, maxWidth: W * 0.66, align: 'left', base: 72, maxLines: 1 });
  s += svg;
  s += hairline(pal, MARGIN, 214 + 34, MARGIN + 120, 0.9);
  s += subtitleBlock({ card, pal, text: text.subtitle, x: MARGIN, y: 214 + height + 26, maxWidth: W * 0.6, align: 'left', size: 28 });

  // 要点条：填补标题与卡片之间的空白，同时给出"这一页想让你记住什么"
  const items = (text.items ?? card.copy.items).slice(0, 4);
  const CN = ['零', '一', '两', '三', '四'];
  const stripY = 452;
  s += `<g>
    <rect x="${MARGIN}" y="${stripY}" width="${W - MARGIN * 2}" height="76" rx="10" fill="${pal.acc}" fill-opacity="${dark ? 0.1 : 0.07}"/>
    <rect x="${MARGIN}" y="${stripY}" width="6" height="76" rx="3" fill="${pal.acc}"/>
    <text x="${MARGIN + 34}" y="${stripY + 50}" font-family="${FONT_STACKS[card.type.body]}" font-size="28" fill="${pal.ink}">一句话结论：把复杂问题拆成${CN[items.length] ?? items.length}个可交付的动作，责任到人。</text>
  </g>`;

  const gap = 40;
  // 卡片按实际条数铺满版心（2 条时不要缩成 1/4 宽的窄柱）
  const w = (W - MARGIN * 2 - gap * (items.length - 1)) / items.length;
  const h = 320;
  const y = 600;
  items.forEach((item, i) => {
    const body = ['一句话讲清这一层的关键动作。', '给出可核查的指标与证据。', '明确责任人与时间点。', '标注风险与兜底方案。'][i % 4];
    s += featureCard({ x: MARGIN + i * (w + gap), y, w, h, index: i, title: item, body, pal, dark, card });
  });
  if (card.id === 'keji') s += `<g opacity="0.5">${hexMesh(pal, W * 0.7, 80, 420, 200, rnd)}</g>`;
  if (card.id === 'fenbi') s += doodleArrow(W * 0.5, y - 40, W * 0.56, y - 96, pal.acc, 0.3);
  if (card.id === 'shouhui') {
    // 手绘页卡片下方留白太素：一张便签 + 一支手绘箭头，把视线引向下一页
    s += stickyNote('下一页', W * 0.07, 906, -3, mix(pal.acc, '#FFFFFF', 0.55), '#1A1A1A');
    s += doodleArrow(W * 0.22, 992, W * 0.36, 1004, pal.acc, 0.2);
  }
  return s;
}

function archData({ card, pal, rnd, text }) {
  const dark = card.bg.dark;
  let s = eyebrowBlock({ card, pal, text: 'DATA / 证据', x: MARGIN, y: 150, align: 'left' });
  const { svg, height } = titleBlock({ card, pal, text: text.title, x: MARGIN, y: 226, maxWidth: W * 0.6, align: 'left', base: 72, maxLines: 1 });
  s += svg;

  const kpis = [
    { v: '1.76×', l: '效率提升' },
    { v: '92%', l: '任务完成率' },
    { v: '24h', l: '平均交付时长' },
  ];
  kpis.forEach((k, i) => {
    const x = MARGIN + i * 300;
    s += `<text x="${x}" y="430" font-family="${FONT_STACKS.mono}" font-size="84" font-weight="700" fill="${pal.acc}">${esc(k.v)}</text>`;
    s += `<text x="${x}" y="478" font-family="${FONT_STACKS.sans}" font-size="26" fill="${pal.sub}">${esc(k.l)}</text>`;
  });

  // 柱状图
  const chartX = MARGIN;
  const chartY = 536;
  const chartW = W * 0.56;
  const chartH = 250;
  const bars = [0.42, 0.56, 0.48, 0.72, 0.66, 0.84, 0.92];
  const bw = chartW / bars.length;
  s += `<path d="M${chartX},${chartY + chartH} L${chartX + chartW},${chartY + chartH}" stroke="${pal.sub}" stroke-opacity="0.45" stroke-width="1.4"/>`;
  bars.forEach((v, i) => {
    const bh = v * chartH;
    const x = chartX + i * bw + bw * 0.22;
    s += `<rect x="${nf(x)}" y="${nf(chartY + chartH - bh)}" width="${nf(bw * 0.56)}" height="${nf(bh)}" rx="6" fill="${i === bars.length - 1 ? pal.acc : pal.acc2}" fill-opacity="${i === bars.length - 1 ? 0.95 : 0.55}"/>`;
    s += `<text x="${nf(x + bw * 0.28)}" y="${chartY + chartH + 40}" text-anchor="middle" font-family="${FONT_STACKS.mono}" font-size="22" fill="${pal.sub}">${['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7'][i]}</text>`;
  });
  // 环形图
  const cx = W * 0.78;
  const cy = chartY + 126;
  const r = 118;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${pal.sub}" stroke-opacity="0.25" stroke-width="26"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${pal.acc}" stroke-width="26" stroke-linecap="round" stroke-dasharray="${nf(2 * Math.PI * r * 0.72)} ${nf(2 * Math.PI * r)}" transform="rotate(-90 ${cx} ${cy})"/>`;
  s += `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-family="${FONT_STACKS.mono}" font-size="46" font-weight="700" fill="${pal.ink}">72%</text>`;
  s += `<text x="${cx}" y="${cy + 52}" text-anchor="middle" font-family="${FONT_STACKS.sans}" font-size="22" fill="${pal.sub}">覆盖率</text>`;

  // 结论条
  s += `<g>
    <rect x="${MARGIN}" y="${H - 200}" width="${W - MARGIN * 2}" height="86" rx="12" fill="${pal.acc}" fill-opacity="${dark ? 0.14 : 0.1}" stroke="${pal.acc}" stroke-opacity="0.35"/>
    <text x="${MARGIN + 32}" y="${H - 146}" font-family="${FONT_STACKS.sans}" font-size="28" fill="${pal.ink}">结论：多方案探索带来的质量增益，已在三组对照实验中稳定复现。</text>
  </g>`;
  if (card.id === 'keji') s += hudCorners(pal, 56, 90);
  return s;
}

function archProcess({ card, pal, rnd, text }) {
  let s = eyebrowBlock({ card, pal, text: 'PROCESS / 路线', x: MARGIN, y: 150, align: 'left' });
  const { svg } = titleBlock({ card, pal, text: text.title, x: MARGIN, y: 226, maxWidth: W * 0.62, align: 'left', base: 72, maxLines: 1 });
  s += svg;

  const steps = (text.items ?? card.copy.items).slice(0, 5);
  const y = H * 0.55;
  const x0 = MARGIN + 60;
  const x1 = W - MARGIN - 60;
  const gap = (x1 - x0) / Math.max(1, steps.length - 1);
  s += `<path d="M${nf(x0)},${nf(y)} L${nf(x1)},${nf(y)}" stroke="${pal.acc}" stroke-opacity="0.32" stroke-width="3" stroke-dasharray="14 12"/>`;
  steps.forEach((label, i) => {
    const x = x0 + gap * i;
    const active = i === 0;
    s += `<circle cx="${nf(x)}" cy="${nf(y)}" r="${active ? 44 : 34}" fill="${active ? pal.acc : (card.bg.dark ? '#0B1220' : '#FFFFFF')}" fill-opacity="${active ? 1 : 0.92}" stroke="${pal.acc}" stroke-width="${active ? 0 : 3}" stroke-opacity="0.8"/>`;
    s += `<text x="${nf(x)}" y="${nf(y + 14)}" text-anchor="middle" font-family="${FONT_STACKS.mono}" font-size="${active ? 34 : 28}" font-weight="700" fill="${active ? (card.bg.dark ? '#08111F' : '#FFFFFF') : pal.acc}">${i + 1}</text>`;
    s += `<text x="${nf(x)}" y="${nf(y - 96)}" text-anchor="middle" font-family="${FONT_STACKS[card.type.head]}" font-size="34" font-weight="700" fill="${pal.ink}">${esc(label)}</text>`;
    s += `<text x="${nf(x)}" y="${nf(y + 104)}" text-anchor="middle" font-family="${FONT_STACKS.sans}" font-size="24" fill="${pal.sub}">${esc(['明确目标', '设计方案', '试点验证', '规模推广', '持续迭代'][i % 5])}</text>`;
  });
  if (card.id === 'hongqi') s += `<g opacity="0.9">${stars5(150, 140, 30, pal.acc2)}</g>`;
  return s;
}

function archClosing({ card, pal, rnd, text }) {
  const { svg, height } = titleBlock({ card, pal, text: text.closing, x: W / 2, y: 470, maxWidth: W * 0.7, align: 'center', base: 132, maxLines: 1 });
  let s = svg;
  s += `<path d="M${W / 2 - 240},${nf(470 + height + 10)} L${W / 2 + 240},${nf(470 + height + 10)}" stroke="url(#accLine)" stroke-width="2"/>`;
  s += subtitleBlock({ card, pal, text: text.closingSub, x: W / 2, y: 470 + height + 76, maxWidth: W * 0.6, align: 'center', size: 32 });
  s += `<text x="${W / 2}" y="${H - 150}" text-anchor="middle" font-family="${FONT_STACKS.sans}" font-size="26" fill="${pal.sub}" letter-spacing="4">${esc(text.presenter)} · ${esc(text.date)}</text>`;

  if (card.id === 'hongqi') {
    s += `<g opacity="0.95">${laurel(W / 2 - 420, 300, 260, pal, false)}${laurel(W / 2 + 420, 300, 260, pal, true)}</g>`;
    s += `<g opacity="0.9">${stars5(W / 2, 240, 44, pal.acc2)}</g>`;
  }
  if (card.id === 'keji') {
    s += globe(W / 2, 300, 130, pal);
    s += hudCorners(pal, 56, 90);
  }
  if (card.id === 'cyber') s += hudCorners(pal, 48, 110);
  if (card.id === 'guochao') s += seal('余韵', W / 2 - 60, 250, 120, pal);
  if (card.id === 'fenbi') s += `<g>${tape(W / 2 - 260, 236, -6, pal.acc2)}${tape(W / 2 + 110, 226, 7, pal.acc2)}</g>`;
  if (card.id === 'jiaoyu') s += `<g opacity="0.9">${Array.from({ length: 9 }, () => {
    const x = W / 2 - 320 + rnd() * 640;
    const y = 240 + rnd() * 160;
    return `<g transform="translate(${nf(x)},${nf(y)}) rotate(${nf(rnd() * 360)})"><ellipse rx="18" ry="10" fill="${rnd() > 0.5 ? pal.acc : '#FFFFFF'}" opacity="0.8"/></g>`;
  }).join('')}</g>`;
  return s;
}

const ARCH = {
  cover: archCover,
  section: archSection,
  content: archContent,
  data: archData,
  process: archProcess,
  closing: archClosing,
};

/* ─────────────────────────────── 对外入口 ─────────────────────────────── */

function resolveText(card, text = {}) {
  const base = card.copy ?? {};
  return {
    eyebrow: text.eyebrow ?? base.eyebrow ?? '',
    title: text.title ?? base.title ?? card.name,
    subtitle: text.subtitle ?? base.subtitle ?? '',
    section: text.section ?? base.section ?? '章节',
    sectionNo: text.sectionNo ?? base.sectionNo ?? '01',
    closing: text.closing ?? base.closing ?? '谢谢',
    closingSub: text.closingSub ?? base.closingSub ?? '',
    presenter: text.presenter ?? base.presenter ?? '',
    date: text.date ?? base.date ?? '',
    items: Array.isArray(text.items) && text.items.length ? text.items : (base.items ?? []),
    // 下面这些字段以前没进 resolveText，导致"结论句/英文行/页脚/要点说明"永远为空，
    // 版式里写了也渲染不出来——统一在这里补齐，所有版式都能吃到。
    itemNotes: Array.isArray(text.itemNotes) && text.itemNotes.length ? text.itemNotes : (base.itemNotes ?? []),
    itemBodies: Array.isArray(text.itemBodies) && text.itemBodies.length ? text.itemBodies : (base.itemBodies ?? []),
    insight: text.insight ?? base.insight ?? '',
    english: text.english ?? base.english ?? '',
    footer: text.footer ?? base.footer ?? '',
    seal: text.seal ?? base.seal ?? '',
    bandTitle: text.bandTitle ?? base.bandTitle ?? '',
    hub: text.hub ?? base.hub ?? '',
    hubCore: text.hubCore ?? base.hubCore ?? '',
    metrics: Array.isArray(text.metrics) && text.metrics.length ? text.metrics : (base.metrics ?? []),
    // 数据页的真实数据：resolveText 是白名单，不显式透传就会永远用版式内置示例
    chart: Array.isArray(text.chart) && text.chart.length ? text.chart : (base.chart ?? []),
    donut: text.donut ?? base.donut ?? null,
    page: text.page,
  };
}

/**
 * 合成单页素材。
 * @param {{card:any,palette:any,archetype:string,seed:number,text?:object,page?:number}} input
 */
export function composeScheme({ card, palette, archetype, seed, text, page = 1 }) {
  const arch = ARCH[archetype] ? archetype : 'cover';
  const pal = palette ?? card.palettes[0];
  const rnd = mulberry32(hashString(`${card.id}|${pal.id}|${arch}|${seed}`));
  const copy = resolveText(card, text);

  // 背景需要 gradient id，defs 与 body 一起产出；风格化 defs 先注入
  const bg = background(card, pal, rnd, 'bg');
  const art = ARCH[arch]({ card, pal, rnd, text: copy });

  const defs = `<defs>${defsShared(pal)}${bg.defs}</defs>`;
  const footer = arch === 'cover' || arch === 'closing' ? '' : footerBar({ card, pal, text: copy.date ? `${copy.footer ?? ''}` : (card.copy.footer ?? ''), page });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(copy.title)}">
${defs}
${bg.body}
${art}
${footer}
</svg>`;

  return {
    id: `${card.id}-${arch}-${pal.id}-${seed.toString(36)}`,
    archetype: arch,
    archetypeName: ARCHETYPES.find((a) => a.id === arch)?.name ?? arch,
    paletteId: pal.id,
    paletteName: pal.name,
    styleId: card.id,
    styleName: card.name,
    width: W,
    height: H,
    title: copy.title,
    svg,
  };
}

/**
 * 一次产出"一整套"素材：默认 cover→section→content→closing 四页成套。
 * count 超出原型数量时，循环原型并轮换配色，保证四套之间既成套又不重复。
 */
export function composeSet({ card, count = 4, archetypes, paletteIds, seed = 1, text } = {}) {
  const wanted = (archetypes && archetypes.length ? archetypes : ['cover', 'section', 'content', 'closing']).filter(
    (a) => ARCH[a],
  );
  const n = clamp(Number(count) || 4, 1, 8);
  const schemes = [];
  for (let i = 0; i < n; i += 1) {
    const arch = wanted[i % wanted.length];
    const pal =
      paletteIds && paletteIds.length
        ? card.palettes[[...card.palettes.keys()].find((k) => card.palettes[k].id === paletteIds[i % paletteIds.length]) ?? 0]
        : card.palettes[i % card.palettes.length];
    schemes.push(composeScheme({ card, palette: pal, archetype: arch, seed: (Number(seed) || 1) + i * 7919, text, page: i + 1 }));
  }
  return schemes;
}

// 供 scenes.js（动效帧 / 海报）复用的内部工具，集中在这里导出，避免重复实现
export {
  esc,
  clamp,
  nf,
  mix,
  isCJK,
  textWidth,
  mulberry32,
  hashString,
  fitTitle,
  defsShared,
  background,
  resolveText,
  particles,
  rays,
  bokeh,
  vignette,
  grainOverlay,
  stars5,
  seal,
  ribbon,
  skyline,
  mountains,
  chipLabel,
  hairline,
};
