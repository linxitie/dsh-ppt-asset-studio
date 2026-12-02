// 规划器 → 像素：把 blocks 渲染成 1920×1080 SVG，用于「先看版式再定稿」。
import { GRID } from './knowledge.js';

const W = 1920, H = 1080, M = GRID.margin;
const F = (t) => t || "sans";
const FAM = {
  sans: "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif",
  serif: "'Songti SC','SimSun','Noto Serif SC',serif",
  mono: "'JetBrains Mono','Consolas',monospace",
};

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 中文按字宽 = size 折行；英文按 0.55 估算
function wrap(text, w, size) {
  const chars = [...String(text || '')];
  const lines = []; let line = '', width = 0;
  for (const ch of chars) {
    const cw = /[\u4e00-\u9fa5，。；：、（）“”]/.test(ch) ? size : size * 0.56;
    if (width + cw > w && line) { lines.push(line); line = ch; width = cw; }
    else { line += ch; width += cw; }
  }
  if (line) lines.push(line);
  return lines;
}

export function renderPlanPage(page, tokens) {
  const pal = tokens.palette;
  const out = [];
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
  out.push('<defs><radialGradient id="g1" cx="0.18" cy="0.08" r="0.9"><stop offset="0" stop-color="' + pal.panel + '" stop-opacity="0.95"/><stop offset="1" stop-color="' + pal.bg + '" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="g2" cx="0.92" cy="0.92" r="0.8"><stop offset="0" stop-color="' + pal.line + '" stop-opacity="0.30"/><stop offset="1" stop-color="' + pal.bg + '" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + pal.bg + '" stop-opacity="0.96"/><stop offset="1" stop-color="' + pal.bg + '" stop-opacity="0"/></linearGradient></defs>');
  out.push('<rect width="' + W + '" height="' + H + '" fill="' + pal.bg + '"/>');
  out.push('<rect width="' + W + '" height="' + H + '" fill="url(#g1)"/>');
  out.push('<rect width="' + W + '" height="' + H + '" fill="url(#g2)"/>');

  for (const b of page.blocks || []) {
    if (b.kind === 'shape' && b.role === 'card') {
      const [x, y, w, h] = b.rect;
      out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#A9D3FF" fill-opacity="0.05" stroke="' + pal.line + '" stroke-opacity="0.55"/>');
      out.push('<rect x="' + x + '" y="' + y + '" width="4" height="' + h + '" fill="' + pal.hi + '" fill-opacity="0.9"/>');
    } else if (b.kind === 'shape' && b.role === 'motif') {
      const [x, y, w, h] = b.rect;
      out.push('<g opacity="0.5"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + pal.line + '" stroke-dasharray="6 10"/>'
        + '<text x="' + (x + w / 2) + '" y="' + (y + h / 2) + '" font-family="' + FAM.mono + '" font-size="20" fill="' + pal.sub + '" text-anchor="middle">MOTIF / ' + (b.label || '图示位') + '</text></g>');
    } else if (b.kind === 'rule') {
      out.push('<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + (b.weight || 1) + '" fill="' + (b.color === 'hi' ? pal.hi : pal.line) + '" fill-opacity="' + ((b.alpha || 100) / 100) + '"/>');
    } else if (b.kind === 'image') {
      const [x, y, w, h] = b.rect;
      out.push('<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + pal.panel + '"/>'
        + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#fade)" opacity="0.5"/>'
        + '<text x="' + (x + 20) + '" y="' + (y + 34) + '" font-family="' + FAM.mono + '" font-size="13" letter-spacing="3" fill="' + pal.hi + '">PLATE · ' + esc(b.query || '') + '</text>'
        + '<text x="' + (x + w / 2) + '" y="' + (y + h / 2) + '" font-family="' + FAM.sans + '" font-size="18" fill="' + pal.sub + '" fill-opacity="0.7" text-anchor="middle">实拍图位（' + Math.round(w) + '×' + Math.round(h) + '）</text></g>');
    } else if (b.kind === 'chart') {
      const [x, y, w, h] = b.rect;
      out.push('<g><line x1="' + x + '" y1="' + (y + h) + '" x2="' + (x + w) + '" y2="' + (y + h) + '" stroke="' + pal.line + '" stroke-opacity="0.6"/>');
      for (let i = 1; i <= 3; i++) out.push('<line x1="' + x + '" y1="' + (y + h - (h / 3) * i) + '" x2="' + (x + w) + '" y2="' + (y + h - (h / 3) * i) + '" stroke="' + pal.line + '" stroke-opacity="0.18" stroke-dasharray="4 8"/>');
      const bw = Math.min(96, (w / 7) * 0.42);
      for (let i = 0; i < 7; i++) {
        const v = [0.42, 0.58, 0.36, 0.72, 0.5, 0.66, 0.88][i];
        const bx = x + (w / 7) * i + (w / 7 - bw) / 2;
        out.push('<rect x="' + bx + '" y="' + (y + h - h * v) + '" width="' + bw + '" height="' + (h * v) + '" rx="2" fill="' + (i === 6 ? pal.hi : pal.line) + '"/>');
        out.push('<text x="' + (bx + bw / 2) + '" y="' + (y + h + 22) + '" font-family="' + FAM.mono + '" font-size="12" fill="' + pal.sub + '" text-anchor="middle">0' + (i + 1) + '</text>');
      }
      out.push('</g>');
    } else if (b.kind === 'text') {
      const size = b.size;
      const fam = b.mono ? FAM.mono : FAM[b.family || 'sans'];
      const fill = b.color === 'hi' ? pal.hi : b.color === 'sub' ? pal.sub : pal.ink;
      const anchor = b.align === 'center' ? 'middle' : b.anchor === 'end' ? 'end' : 'start';
      const tx = anchor === 'middle' ? b.x + b.w / 2 : anchor === 'end' ? b.x + b.w : b.x;
      const lines = wrap(b.text, b.w, size);
      const lh = size * (b.lh || 1.35);
      lines.forEach((ln, i) => {
        out.push('<text x="' + tx + '" y="' + (b.y + size * 0.86 + i * lh) + '" font-family="' + fam + '" font-size="' + size + '"'
          + ' font-weight="' + (size >= 46 ? 700 : size >= 24 ? 600 : 400) + '"'
          + ' letter-spacing="' + (b.tracking || 0) + '" fill="' + fill + '" text-anchor="' + anchor + '">' + esc(ln) + '</text>');
      });
    }
  }

  out.push('<text x="' + (W - M) + '" y="' + (H - 40) + '" font-family="' + FAM.mono + '" font-size="12" fill="' + pal.sub + '" fill-opacity="0.6" text-anchor="end">' + String(page.no).padStart(2, '0') + ' / ' + (page.total || 12) + '</text>');
  out.push('</svg>');
  return out.join('\n');
}
