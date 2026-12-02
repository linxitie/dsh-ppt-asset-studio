/**
 * layers.js —— 一份布局，两种后端。
 *
 * 为什么要有这层：以前 PNG 是 SVG 渲染、PPTX 是"位图背景 + 文本框"，
 * 图上那一层蒙版、那几张实拍、那几个图标，在 pptx 里全是烤死的像素，
 * 用户想挪一下图、调一下蒙版深浅，只能回插件重跑。这不是"可编辑"。
 *
 * 现在：一套图层数组（page.layers）同时喂给
 *   buildSvg(page)      → 给浏览器渲染 PNG 预览
 *   toPptxSpec(page)    → 给 python-pptx 逐个形状重建（图片是图片、矩形是矩形、字是字）
 * 两边共用同一组坐标，所以预览和 pptx 长得一样。
 *
 * 坐标系：1920×1080（px）。PPTX 侧换算成 13.333×7.5 英寸。
 */

export const W = 1920;
export const H = 1080;

const FONTS = {
  sans: "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif",
  serif: "'Songti SC','SimSun','Noto Serif SC',serif",
  mono: "'JetBrains Mono','Consolas','SFMono-Regular',monospace",
};

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export function mix(a, b, t) {
  const p = (h) => {
    const s = String(h).replace('#', '');
    const n = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
    return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
  };
  const A = p(a), B = p(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** 角度 → 线性渐变端点（0° 向右，90° 向下） */
function gradVec(angle = 90, w = W, h = H) {
  const a = (Number(angle) || 0) * Math.PI / 180;
  const dx = Math.cos(a), dy = Math.sin(a);
  const cx = w / 2, cy = h / 2;
  const len = Math.abs(w * dx) + Math.abs(h * dy);
  return {
    x1: cx - dx * len / 2, y1: cy - dy * len / 2,
    x2: cx + dx * len / 2, y2: cy + dy * len / 2,
  };
}

let _uid = 0;
const uid = (p) => p + (++_uid);

/** 一层一层吐出 <defs> 里要用的渐变/滤镜 */
function layerDefs(page) {
  const out = [];
  page.layers.forEach((l) => {
    if (l.t === 'rect' && l.grad) {
      const g = gradVec(l.grad.angle == null ? 90 : l.grad.angle, l.w, l.h);
      out.push('<linearGradient id="' + l._gid + '" gradientUnits="userSpaceOnUse" x1="' + (l.x + g.x1) + '" y1="' + (l.y + g.y1) + '" x2="' + (l.x + g.x2) + '" y2="' + (l.y + g.y2) + '">'
        + (l.grad.stops || [[0, l.grad.from], [1, l.grad.to]]).map(([o, c, a]) => '<stop offset="' + o + '" stop-color="' + c + '"'
          + (a == null ? '' : ' stop-opacity="' + a + '"') + '/>').join('')
        + '</linearGradient>');
    }
    if (l.t === 'img' && l.fade) {
      out.push('<linearGradient id="' + l._gid + '" x1="0" y1="0" x2="0" y2="1">'
        + '<stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="' + l.fade + '" stop-color="#FFFFFF" stop-opacity="1"/>'
        + '</linearGradient>');
      out.push('<mask id="' + l._mid + '" maskUnits="userSpaceOnUse" x="' + l.x + '" y="' + l.y + '" width="' + l.w + '" height="' + l.h + '">'
        + '<rect x="' + l.x + '" y="' + l.y + '" width="' + l.w + '" height="' + l.h + '" fill="url(#' + l._gid + ')"/></mask>');
    }
  });
  return out.join('');
}

function renderLayer(l) {
  const op = l.opacity == null ? '' : ' opacity="' + l.opacity + '"';
  if (l.t === 'rect') {
    const r = l.radius ? ' rx="' + l.radius + '" ry="' + l.radius + '"' : '';
    const fill = l.grad ? 'url(#' + l._gid + ')' : (l.fill || 'none');
    const stroke = l.stroke ? ' stroke="' + l.stroke + '" stroke-width="' + (l.strokeW || 1) + '"' : '';
    return '<rect x="' + l.x + '" y="' + l.y + '" width="' + l.w + '" height="' + l.h + '"' + r
      + ' fill="' + fill + '"' + (l.fillOpacity != null ? ' fill-opacity="' + l.fillOpacity + '"' : '')
      + stroke + op + '/>';
  }
  if (l.t === 'ellipse') {
    return '<ellipse cx="' + (l.x + l.w / 2) + '" cy="' + (l.y + l.h / 2) + '" rx="' + (l.w / 2) + '" ry="' + (l.h / 2) + '"'
      + ' fill="' + (l.fill || 'none') + '"' + (l.fillOpacity != null ? ' fill-opacity="' + l.fillOpacity + '"' : '')
      + (l.stroke ? ' stroke="' + l.stroke + '" stroke-width="' + (l.strokeW || 1.5) + '"' : '')
      + (l.dash ? ' stroke-dasharray="' + l.dash + '"' : '') + op + '/>';
  }
  if (l.t === 'line') {
    return '<rect x="' + l.x + '" y="' + l.y + '" width="' + l.w + '" height="' + (l.h || 2) + '" fill="' + (l.color || '#FFFFFF') + '"'
      + (l.opacity != null ? ' opacity="' + l.opacity + '"' : '') + '/>';
  }
  if (l.t === 'img') {
    const par = l.fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice';
    const mask = l.fade ? ' mask="url(#' + l._mid + ')"' : '';
    return '<image href="' + l.src + '" x="' + l.x + '" y="' + l.y + '" width="' + l.w + '" height="' + l.h
      + '" preserveAspectRatio="' + par + '"' + op + mask + '/>';
  }
  if (l.t === 'icon') {
    const s = l.w / 24;
    return '<g transform="translate(' + l.x + ' ' + l.y + ') scale(' + s + ')" fill="none" stroke="' + (l.color || '#FFFFFF')
      + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"' + op + '>' + (l.paths || '') + '</g>';
  }
  if (l.t === 'txt') {
    const lines = String(l.s == null ? '' : l.s).split('\n');
    const lh = l.lh || 1.32;
    const anchor = l.anchor === 'middle' ? 'middle' : l.anchor === 'end' ? 'end' : 'start';
    const extra = (l.stroke ? ' stroke="' + l.stroke + '" stroke-width="' + (l.strokeW || 1) + '" paint-order="stroke"' : '')
      + (l.tracking ? ' letter-spacing="' + l.tracking + '"' : '');
    const body = lines.map((ln, i) => '<tspan x="' + l.x + '" dy="' + (i === 0 ? 0 : l.size * lh) + '">' + esc(ln) + '</tspan>').join('');
    return '<text x="' + l.x + '" y="' + l.y + '" font-family="' + (FONTS[l.family] || FONTS.sans) + '" font-size="' + l.size
      + '" font-weight="' + (l.weight || 400) + '" fill="' + (l.fill || '#FFFFFF') + '" text-anchor="' + anchor + '"'
      + extra + op + '>' + body + '</text>';
  }
  return '';
}

/** 页面 → 完整 SVG 字符串（PNG 预览用） */
export function buildSvg(page) {
  _uid = 0;
  const layers = page.layers.map((l) => {
    if (l.t === 'rect' && l.grad) l._gid = uid('g');
    if (l.t === 'img' && l.fade) { l._gid = uid('f'); l._mid = uid('m'); }
    return l;
  });
  const bg = page.bg && page.bg.type === 'gradient'
    ? '<rect width="' + W + '" height="' + H + '" fill="url(#bgG)"/>'
    : '<rect width="' + W + '" height="' + H + '" fill="' + ((page.bg && page.bg.fill) || '#06142B') + '"/>';
  // 背景渐变必须和矩形渐变走同一套角度换算：早先这里只区分"0°=横向、其余=纵向"，
  // 于是 angle=35 的页面在 PNG 里是竖直渐变、在 PPTX 里是斜渐变，两边对不上。
  // gradVec 的约定（0° 向右、90° 向下）与 DrawingML 的 gradient_angle 一致，所以 pptx 侧照抄即可。
  const bgDef = page.bg && page.bg.type === 'gradient'
    ? (() => {
      const g = gradVec(page.bg.angle == null ? 90 : page.bg.angle, W, H);
      return '<linearGradient id="bgG" gradientUnits="userSpaceOnUse" x1="' + g.x1 + '" y1="' + g.y1
        + '" x2="' + g.x2 + '" y2="' + g.y2 + '">'
        + (page.bg.stops || [[0, '#06142B'], [1, '#0C3B6B']]).map(([o, c, a]) => '<stop offset="' + o + '" stop-color="' + c + '"'
          + (a == null ? '' : ' stop-opacity="' + a + '"') + '/>').join('')
        + '</linearGradient>';
    })() : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">'
    + '<defs>' + bgDef + layerDefs({ layers }) + '</defs>'
    + bg + layers.map(renderLayer).join('') + '</svg>';
}

/** 页面 → PPTX 规格（python 侧按 kind 逐个建形状） */
export function toPptxSpec(page) {
  const out = { w: W, h: H, bg: null, shapes: [] };
  if (page.bg && page.bg.type === 'gradient') {
    out.bg = { kind: 'gradient', stops: page.bg.stops, angle: page.bg.angle || 90 };
  } else {
    out.bg = { kind: 'solid', fill: (page.bg && page.bg.fill) || '#06142B' };
  }
  page.layers.forEach((l) => {
    if (l.t === 'rect') {
      const sh = { kind: 'rect', x: l.x, y: l.y, w: l.w, h: l.h, radius: l.radius || 0, opacity: l.opacity == null ? 1 : l.opacity };
      if (l.grad) sh.fill = { kind: 'gradient', stops: l.grad.stops || [[0, l.grad.from], [1, l.grad.to]], angle: l.grad.angle == null ? 90 : l.grad.angle };
      // fill:'none' 必须落成 null：写成 solid/'none' 会让 python 侧 rgb('none') 抛错
      else sh.fill = (!l.fill || l.fill === 'none') ? null : { kind: 'solid', color: l.fill };
      if (l.stroke) { sh.stroke = l.stroke; sh.strokeW = l.strokeW || 1; }
      out.shapes.push(sh);
    } else if (l.t === 'ellipse') {
      const sh = { kind: 'oval', x: l.x, y: l.y, w: l.w, h: l.h, opacity: l.opacity == null ? 1 : l.opacity };
      sh.fill = l.fill ? { kind: 'solid', color: l.fill } : null;
      if (l.stroke) { sh.stroke = l.stroke; sh.strokeW = l.strokeW || 1.5; }
      out.shapes.push(sh);
    } else if (l.t === 'line') {
      out.shapes.push({ kind: 'rect', x: l.x, y: l.y, w: l.w, h: l.h || 2, radius: 0, opacity: l.opacity == null ? 1 : l.opacity,
        fill: { kind: 'solid', color: l.color || '#FFFFFF' } });
    } else if (l.t === 'img') {
      out.shapes.push({ kind: 'pic', src: l.file || l.src, x: l.x, y: l.y, w: l.w, h: l.h, opacity: l.opacity == null ? 1 : l.opacity });
    } else if (l.t === 'icon') {
      out.shapes.push({ kind: 'pic', src: l.png, x: l.x, y: l.y, w: l.w, h: l.h, opacity: l.opacity == null ? 1 : l.opacity });
    } else if (l.t === 'txt') {
      const lines = String(l.s == null ? '' : l.s).split('\n');
      const lh = l.lh || 1.32;
      const boxH = l.size * lh * (lines.length - 1) + l.size * 1.42;
      out.shapes.push({
        kind: 'text', x: l.x, y: l.y - l.size * 0.88, w: l.anchor === 'middle' ? (l.w || 900) : (l.w || 1200), h: boxH,
        s: l.s, size: l.size, fill: l.fill || '#FFFFFF', weight: l.weight || 400,
        anchor: l.anchor || 'start', family: l.family || 'sans', opacity: l.opacity == null ? 1 : l.opacity,
        tracking: l.tracking || 0, lh,
      });
    }
  });
  return out;
}
