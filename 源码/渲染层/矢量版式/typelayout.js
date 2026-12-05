/**
 * 文字元素渲染（渲染层 · 矢量版式）
 *
 * 输入是 typographyplan 的 plan；输出 1920×1080 SVG。
 * 烘焙字（baked）只画进背景，抽取文字时会被排除；正文/标题全部保留为 <text>。
 */

const W = 1920;
const H = 1080;

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function n(v) { return Math.round(Number(v || 0) * 100) / 100; }

function fontStack(font, role) {
  if (!font) return "'Microsoft YaHei',sans-serif";
  const f = role === 'display' ? font.display : role === 'num' ? font.num : font.body;
  return (f && f.svg) || "'Microsoft YaHei',sans-serif";
}

function textEl(b, plan, opacityOverride) {
  const anchor = b.vertical ? 'middle' : (b.align === 'center' ? 'middle' : b.align === 'right' ? 'end' : 'start');
  const x = b.vertical ? b.left + b.width / 2 : (b.align === 'center' ? b.left + b.width / 2 : b.align === 'right' ? b.left + b.width : b.left);
  const op = opacityOverride == null ? b.opacity : opacityOverride;
  const common = [
    'font-family="' + esc(fontStack(plan.font, b.fontRole)) + '"',
    'font-size="' + n(b.size) + '"',
    'font-weight="' + (b.weight || 400) + '"',
    'fill="' + esc(b.color) + '"',
    'fill-opacity="' + n(op) + '"',
    'text-anchor="' + anchor + '"',
    b.tracking ? 'letter-spacing="' + n(b.tracking) + '"' : '',
    'data-kind="' + esc(b.kind) + '"',
    'data-block="' + esc(b.id) + '"',
    'data-w="' + n(b.width) + '"',
    'data-h="' + n(b.height) + '"',
    b.vertical ? 'writing-mode="tb" glyph-orientation-vertical="0"' : '',
    'xml:space="preserve"',
  ].filter(Boolean).join(' ');

  if (b.vertical) {
    const tx = b.left + b.width / 2;
    // 竖排 text-anchor=middle 以基线中点为锚：必须给框高的一半，
    // 用 top+size 会让长竖排的起始字被裁到画布外。
    const ty = b.top + Math.max(b.height || 0, b.size * (b.lines ? b.lines.length : 1)) / 2;
    return '<text ' + common + ' x="' + n(tx) + '" y="' + n(ty) + '">' + esc(b.text) + '</text>';
  }
  const lines = b.lines && b.lines.length ? b.lines : [b.text];
  const spans = lines.map((line, i) => {
    const y = b.top + b.size * 0.93 + i * b.lineHeight;
    return '<tspan x="' + n(x) + '" y="' + n(y) + '">' + esc(line) + '</tspan>';
  }).join('');
  return '<text ' + common + '>' + spans + '</text>';
}

function decoEl(d) {
  if (!d) return '';
  if (d.type === 'rule') {
    return '<line x1="' + n(d.x1) + '" y1="' + n(d.y1) + '" x2="' + n(d.x2) + '" y2="' + n(d.y2) +
      '" stroke="' + esc(d.color) + '" stroke-width="' + n(d.width || 1) + '" opacity="' + n(d.opacity == null ? 1 : d.opacity) + '"/>';
  }
  if (d.type === 'bar') {
    return '<rect x="' + n(d.x) + '" y="' + n(d.y) + '" width="' + n(d.w) + '" height="' + n(d.h) +
      '" fill="' + esc(d.color) + '" opacity="' + n(d.opacity == null ? 1 : d.opacity) + '"/>';
  }
  if (d.type === 'ring') {
    return '<circle cx="' + n(d.cx) + '" cy="' + n(d.cy) + '" r="' + n(d.r) + '" fill="none" stroke="' + esc(d.color) +
      '" stroke-width="' + n(d.width || 1) + '" opacity="' + n(d.opacity == null ? 1 : d.opacity) + '"/>';
  }
  return '';
}

function background(theme, plan) {
  const dark = !!theme.dark;
  const out = [];
  out.push('<rect width="' + W + '" height="' + H + '" fill="' + esc(theme.bg0) + '"/>');
  // 极淡的纸纹/网格：只做空间刻度，不抢文字
  const step = 48;
  for (let x = 0; x <= W; x += step) {
    out.push('<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '" stroke="' + esc(theme.line) + '" stroke-width="0.6" opacity="' + (dark ? 0.16 : 0.22) + '"/>');
  }
  for (let y = 0; y <= H; y += step) {
    out.push('<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="' + esc(theme.line) + '" stroke-width="0.6" opacity="' + (dark ? 0.14 : 0.2) + '"/>');
  }
  // 页脚基线，让整册有同一个“落地”位置
  out.push('<line x1="120" y1="1006" x2="1800" y2="1006" stroke="' + esc(theme.line) + '" stroke-width="1" opacity="0.8"/>');
  if (plan.page_role === 'cover' || plan.page_role === 'closing' || plan.page_role === 'section') {
    out.push('<rect x="0" y="0" width="12" height="' + H + '" fill="' + esc(theme.acc) + '" opacity="' + (dark ? 0.95 : 0.9) + '"/>');
  }
  return out.join('');
}

export function renderTypePage(plan, opts = {}) {
  const theme = plan.themeColors || {};
  const t = theme;
  const baked = (plan.blocks || []).filter((b) => b.baked);
  const live = (plan.blocks || []).filter((b) => !b.baked);
  const parts = [];
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
  parts.push(background(t, plan));
  parts.push('<g id="decorations">' + (plan.decorations || []).map(decoEl).join('') + '</g>');
  parts.push('<g id="baked">' + baked.map((b) => textEl(b, plan, b.opacity)).join('') + '</g>');
  parts.push('<g id="text">' + live.map((b) => textEl(b, plan)).join('') + '</g>');
  if (opts.debug) {
    parts.push('<g id="debug" opacity="0.6">' + live.map((b) => '<rect x="' + n(b.left) + '" y="' + n(b.top) + '" width="' + n(b.width) + '" height="' + n(b.height) + '" fill="none" stroke="#FF3366" stroke-width="1"/>').join('') + '</g>');
  }
  parts.push('</svg>');
  return parts.join('');
}

/** 只返回可编辑文本块，供 pptx 导出；baked 字不进文本层。 */
export function typePageToText(plan) {
  return (plan.blocks || []).filter((b) => !b.baked).map((b) => ({
    text: b.lines && b.lines.length > 1 ? b.lines.join('\n') : b.text,
    left: b.left, top: b.top, width: b.width, height: b.height,
    size: b.size, lineHeight: b.lineHeight, weight: b.weight, color: b.color,
    align: b.align, tracking: b.tracking, vertical: b.vertical,
    fontRole: b.fontRole, font: plan.font,
  }));
}

export function renderTypeBackground(plan) {
  // 给 pptx 用的背景版：只保留 baked / decorations / 底色，不输出任何可编辑文字
  const theme = plan.themeColors || {};
  const baked = (plan.blocks || []).filter((b) => b.baked);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
    background(theme, plan) +
    '<g id="decorations">' + (plan.decorations || []).map(decoEl).join('') + '</g>' +
    '<g id="baked">' + baked.map((b) => textEl(b, plan, b.opacity)).join('') + '</g>' +
    '</svg>';
}
