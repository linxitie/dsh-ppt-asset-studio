/**
 * 图表规格层：把「文档大纲 / 用户一句话 / 模型给的节点」收敛成统一 DSL。
 *
 * 设计约束：
 * 1. 只描述关系与文字，不描述像素。坐标由布局引擎计算，避免模型手写坐标导致文字漂移。
 * 2. 主题色从 PPT 现有 palette 推导，图表与页面共用同一套 ink / sub / acc，而不是另起一套配色。
 * 3. 所有文字先量宽再定框：宁可把框撑大，也不让字溢出或压到别的节点。
 */

export const DIAGRAM_TYPES = [
  { id: 'mindmap', name: '思维导图', keywords: ['思维导图', '脑图', 'mindmap', '大纲', '知识树'], xmind: true },
  { id: 'org', name: '组织结构图', keywords: ['组织架构', '组织结构', 'org', '汇报线'], xmind: true },
  { id: 'flowchart', name: '流程图', keywords: ['流程', 'flow', '步骤', '审批'], xmind: false },
  { id: 'architecture', name: '整体架构图', keywords: ['架构', '分层', '平台', '顶层设计', '技术栈'], xmind: false },
  { id: 'er', name: 'ER 图', keywords: ['er', '实体关系', '数据库', '表结构'], xmind: false },
  { id: 'uml', name: 'UML 图', keywords: ['uml', '用例', '时序', '状态机'], xmind: false },
  { id: 'class', name: '类图', keywords: ['类图', 'class', '对象模型'], xmind: false },
  { id: 'gantt', name: '甘特图', keywords: ['甘特', 'gantt', '排期', '里程碑', '进度'], xmind: false },
  { id: 'wireframe', name: '线框图', keywords: ['线框', 'wireframe', '页面结构', '原型'], xmind: false },
  { id: 'network', name: '网络拓扑图', keywords: ['拓扑', '网络', '节点', '连接'], xmind: false },
  { id: 'swimlane', name: '泳道图', keywords: ['泳道', 'swimlane', '跨部门', '职责'], xmind: false },
];

export const DIAGRAM_SCHEMA = {
  version: 1,
  fields: ['type', 'title', 'subtitle', 'theme', 'nodes', 'edges', 'layers', 'lanes', 'outline', 'root', 'width', 'height', 'showTitle'],
  node: ['id', 'label', 'sublabel', 'body', 'fields', 'methods', 'parent', 'group', 'layer', 'lane', 'order', 'start', 'duration', 'progress', 'milestone', 'shape', 'tone'],
  edge: ['from', 'to', 'label', 'dashed', 'arrow', 'style'],
};

export const FONT_SANS = "Microsoft YaHei, PingFang SC, Noto Sans SC, Source Han Sans SC, sans-serif";
export const FONT_SERIF = "Source Han Serif SC, Songti SC, SimSun, serif";
export const FONT_MONO = "Consolas, JetBrains Mono, monospace";

const TYPE_ALIASES = {
  tree: 'org',
  'mind-map': 'mindmap',
  mind: 'mindmap',
  process: 'flowchart',
  flow: 'flowchart',
  arch: 'architecture',
  layer: 'architecture',
  entity: 'er',
  sequence: 'uml',
  usecase: 'uml',
  wire: 'wireframe',
  topology: 'network',
  'swim-lane': 'swimlane',
};

export function normalizeDiagramType(input) {
  const raw = String(input || 'flowchart').trim().toLowerCase();
  const id = TYPE_ALIASES[raw] || raw;
  return DIAGRAM_TYPES.some((t) => t.id === id) ? id : 'flowchart';
}

export function inferDiagramType(text) {
  const s = String(text || '').toLowerCase();
  let best = { id: 'flowchart', score: 0 };
  for (const t of DIAGRAM_TYPES) {
    const score = t.keywords.reduce((n, k) => n + (s.includes(String(k).toLowerCase()) ? 1 : 0), 0);
    if (score > best.score) best = { id: t.id, score };
  }
  return best.id;
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v.slice(0, 6), 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [20, 30, 48];
}

function rgbToHex(rgb) {
  return '#' + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function mixHex(a, b, t = 0.5) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * 主题：三种来源（命名主题 / PPT palette 对象 / 直接 hex 对象）都归一到同一组语义色。
 * surface 永远比 bg 亮/暗一档，保证节点在页面底图上「浮起来」，文字对比度 >= 4.5。
 */
export function resolveTheme(input, palette) {
  const src = input && typeof input === 'object' ? input : palette && typeof palette === 'object' ? palette : null;
  if (src) {
    const bg = src.bg0 || src.bg || src.background || '#0B1B33';
    const ink = src.ink || src.text || (luminance(bg) < 0.35 ? '#EAF4FF' : '#10233F');
    const dark = luminance(bg) < 0.35;
    const acc = src.acc || src.accent || (dark ? '#2E6BD6' : '#2563EB');
    const acc2 = src.acc2 || src.accent2 || (dark ? '#1FB6C4' : '#0EA5B7');
    return {
      id: src.id || 'palette',
      dark,
      bg,
      surface: dark ? mixHex(bg, ink, 0.075) : '#FFFFFF',
      surface2: dark ? mixHex(bg, ink, 0.13) : mixHex(bg, '#FFFFFF', 0.72),
      ink,
      sub: src.sub || (dark ? mixHex(ink, bg, 0.42) : mixHex(ink, '#FFFFFF', 0.42)),
      acc,
      acc2,
      line: src.line || (dark ? mixHex(acc, '#FFFFFF', 0.16) : mixHex(acc, '#FFFFFF', 0.52)),
      muted: dark ? mixHex(ink, bg, 0.55) : mixHex(ink, '#FFFFFF', 0.55),
      gold: src.glow || (dark ? '#E0B36A' : '#B8862E'),
    };
  }
  const key = String(input || 'dark').toLowerCase();
  const THEMES = {
    dark: { dark: true, bg: '#0B1B33', surface: '#10264A', surface2: '#16325C', ink: '#EAF4FF', sub: '#9FC0DF', acc: '#2E6BD6', acc2: '#1FB6C4', line: '#3D7BD9', gold: '#E0B36A' },
    light: { dark: false, bg: '#FFFFFF', surface: '#FFFFFF', surface2: '#F2F6FC', ink: '#10233F', sub: '#5C7A99', acc: '#2563EB', acc2: '#0EA5B7', line: '#C9D8EA', gold: '#B8862E' },
    blueprint: { dark: false, bg: '#F4F8FE', surface: '#FFFFFF', surface2: '#E8F1FC', ink: '#143B66', sub: '#5B7FA6', acc: '#1E6FD9', acc2: '#00A8CC', line: '#B9D3EE', gold: '#C08B3E' },
    'red-gold': { dark: true, bg: '#250607', surface: '#3A0B0E', surface2: '#4A0E12', ink: '#FFF1D8', sub: '#E2B98D', acc: '#E0B36A', acc2: '#D9433E', line: '#B8894C', gold: '#E0B36A' },
    ink: { dark: false, bg: '#F7F5EF', surface: '#FFFDF7', surface2: '#EFEAE0', ink: '#22221E', sub: '#6F6B61', acc: '#2F5648', acc2: '#B3261E', line: '#CFC8B9', gold: '#B3261E' },
    fresh: { dark: false, bg: '#F7FBF7', surface: '#FFFFFF', surface2: '#EDF6EC', ink: '#244033', sub: '#6E8A7B', acc: '#5B9E72', acc2: '#E29AA2', line: '#CBE0CF', gold: '#D4A24C' },
  };
  return { id: key, ...(THEMES[key] || THEMES.dark) };
}

const RE_CJK = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/;
const RE_PUNCT = /[，。；：、！？（）《》【】“”‘’·—…,.;:!?()[\]{}"'<>/\\|+=*&^%$#@~]/;

export function charEm(ch) {
  if (!ch) return 0;
  if (RE_CJK.test(ch)) return 1;
  if (ch === ' ') return 0.3;
  if (/[0-9]/.test(ch)) return 0.58;
  if (/[A-Z]/.test(ch)) return 0.64;
  if (/[a-z]/.test(ch)) return 0.54;
  if (RE_PUNCT.test(ch)) return 0.4;
  return 0.6;
}

export function measureText(text, size = 24, font = 'sans') {
  const s = String(text ?? '');
  const factor = font === 'mono' ? 0.62 : font === 'serif' ? 1.015 : 1;
  let w = 0;
  for (const ch of s) w += charEm(ch) * size * factor;
  return w;
}

/** 按字符级断行；中文逐字断，英文优先在空格/连字符处断。 */
export function wrapText(text, maxWidth, size, maxLines = 0) {
  const s = String(text ?? '').replace(/\r/g, '').trim();
  if (!s) return [];
  const paragraphs = s.split('\n');
  const out = [];
  for (const p of paragraphs) {
    const tokens = p.match(/[A-Za-z0-9_@.+/%:-]+|[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]|\s+|./gu) || [];
    let line = '';
    for (const tk of tokens) {
      const tryLine = line + tk;
      if (line && measureText(tryLine, size) > maxWidth) {
        out.push(line.trim());
        line = tk.trimStart();
      } else {
        line = tryLine;
      }
      if (maxLines && out.length >= maxLines) break;
    }
    if (line.trim()) out.push(line.trim());
    if (maxLines && out.length >= maxLines) break;
  }
  if (maxLines && out.length > maxLines) out.length = maxLines;
  if (maxLines && out.length === maxLines && measureText(out[out.length - 1], size) > maxWidth) {
    let last = out[out.length - 1];
    while (last.length > 1 && measureText(last + '…', size) > maxWidth) last = last.slice(0, -1);
    out[out.length - 1] = last + '…';
  }
  return out;
}

/** 标题按可用宽度找最大可读字号，不靠猜。 */
export function fitFontSize(text, maxWidth, maxSize, minSize = 16, step = 2) {
  for (let size = maxSize; size >= minSize; size -= step) {
    if (measureText(text, size) <= maxWidth) return size;
  }
  return minSize;
}

function titleOf(n, i) {
  return String(n.label ?? n.title ?? n.name ?? n.text ?? n.id ?? '节点 ' + (i + 1)).trim();
}

function bodyLinesOf(n) {
  const body = [];
  if (Array.isArray(n.bodyLines)) body.push(...n.bodyLines.map(String));
  else if (typeof n.bodyLines === 'string') body.push(...n.bodyLines.split(/\n+/));
  if (Array.isArray(n.body)) body.push(...n.body.map(String));
  else if (typeof n.body === 'string') body.push(...n.body.split(/\n+/));
  if (Array.isArray(n.fields)) {
    for (const f of n.fields) {
      if (typeof f === 'string') body.push(f);
      else body.push((f.pk ? 'PK ' : '') + (f.name || f.label || '') + (f.type ? ' : ' + f.type : ''));
    }
  }
  if (Array.isArray(n.methods)) for (const m of n.methods) body.push((typeof m === 'string' ? m : m.label || '') + '()');
  return body.map((x) => String(x).trim()).filter(Boolean);
}

/** 扁平节点 + parent 关系 / root 嵌套 / 缩进大纲，都归一成同一种 nodes + edges。 */
export function normalizeDiagram(input = {}) {
  const raw = input && typeof input === 'object' ? input : {};
  const type = normalizeDiagramType(raw.type || inferDiagramType(raw.title || raw.outline || ''));
  const theme = resolveTheme(raw.theme || raw.palette || 'dark', raw.palette);
  const nodes = [];
  const edges = [];
  const seen = new Set();

  const pushNode = (n, i) => {
    let id = String(n.id ?? 'n' + (i + 1));
    while (seen.has(id)) id += '_';
    seen.add(id);
    nodes.push({
      ...n,
      id,
      label: titleOf(n, i),
      sublabel: String(n.sublabel ?? n.subtitle ?? n.note ?? '').trim(),
      bodyLines: bodyLinesOf(n),
      parent: n.parent != null ? String(n.parent) : '',
    });
    return id;
  };

  const walkTree = (n, parent, depth) => {
    const id = pushNode(n, nodes.length);
    if (parent) edges.push({ from: parent, to: id });
    const kids = Array.isArray(n.children) ? n.children : Array.isArray(n.topics) ? n.topics : [];
    for (const k of kids) walkTree(k, id, depth + 1);
  };

  if (raw.root && typeof raw.root === 'object') {
    walkTree(raw.root, '', 0);
    // root 提供中心主题，nodes 提供其余节点（parent 可指向 root.id）。
    // 两者同时出现时不能只取 root，否则整张导图只剩中心一个框。
    (Array.isArray(raw.nodes) ? raw.nodes : []).forEach((n, i) => {
      if (n && n.id != null && seen.has(String(n.id))) return;
      pushNode(n, nodes.length);
    });
    for (const n of nodes) {
      if (n.parent && seen.has(n.parent)) edges.push({ from: n.parent, to: n.id });
    }
  } else if (Array.isArray(raw.nodes) && raw.nodes.length) {
    raw.nodes.forEach((n, i) => pushNode(n, i));
    for (const n of nodes) {
      if (n.parent && seen.has(n.parent)) edges.push({ from: n.parent, to: n.id });
    }
  } else if (typeof raw.outline === 'string' && raw.outline.trim()) {
    const roots = parseOutline(raw.outline);
    roots.forEach((r) => walkTree(r, '', 0));
  } else {
    const root = { label: raw.title || '中心主题' };
    walkTree(root, '', 0);
  }

  const edgeSeen = new Set();
  for (const e of Array.isArray(raw.edges) ? raw.edges : []) {
    const from = String(e.from ?? e.source ?? e.src ?? '');
    const to = String(e.to ?? e.target ?? e.dst ?? '');
    if (!from || !to || from === to || !seen.has(from) || !seen.has(to)) continue;
    const key = from + '>' + to;
    if (edgeSeen.has(key)) continue;
    edgeSeen.add(key);
    edges.push({
      from,
      to,
      label: String(e.label ?? e.text ?? '').trim(),
      dashed: Boolean(e.dashed),
      arrow: e.arrow !== false,
      style: e.style || 'solid',
    });
  }
  for (const e of edges) {
    const key = e.from + '>' + e.to;
    if (!edgeSeen.has(key)) {
      edgeSeen.add(key);
      Object.assign(e, { label: e.label || '', dashed: false, arrow: true, style: 'solid' });
    }
  }

  const layers = (Array.isArray(raw.layers) ? raw.layers : []).map((l, i) => ({
    id: String(l.id ?? 'layer' + (i + 1)),
    label: String(l.label ?? l.title ?? '第 ' + (i + 1) + ' 层'),
    nodes: Array.isArray(l.nodes) ? l.nodes.map(String) : [],
    color: l.color || '',
  }));
  const lanes = (Array.isArray(raw.lanes) ? raw.lanes : []).map((l, i) => ({
    id: String(l.id ?? 'lane' + (i + 1)),
    label: String(l.label ?? l.title ?? '泳道 ' + (i + 1)),
  }));

  return {
    type,
    theme,
    title: String(raw.title || '').trim(),
    subtitle: String(raw.subtitle || raw.note || '').trim(),
    kicker: String(raw.kicker || '').trim(),
    footer: String(raw.footer || '').trim(),
    width: clamp(Number(raw.width) || 1920, 640, 4096),
    height: clamp(Number(raw.height) || 1080, 360, 2304),
    showTitle: raw.showTitle !== false,
    // 默认不透明：透明 PNG 在深色/浅色查看器里都会出现“看不见的字”，进 PPT 也更安全。
    transparent: raw.transparent === true,
    direction: raw.direction || (type === 'mindmap' ? 'right' : type === 'flowchart' ? 'horizontal' : 'vertical'),
    nodes,
    edges,
    layers,
    lanes,
    core: raw.core ? String(raw.core) : '',
    periods: Array.isArray(raw.periods) ? raw.periods.map(String) : [],
  };
}

/** 极简大纲解析：缩进 / 制表符 / 项目符号 / 数字编号都认，输出嵌套 children。 */
export function parseOutline(text) {
  const lines = String(text || '').split(/\r?\n/).filter((l) => l.trim() && !/^\s*#/.test(l));
  const rows = lines.map((line) => {
    const m = line.match(/^(\s*)(?:[-*+•]\s+|\d+[.)、]\s*)?(.*)$/);
    const indent = (m?.[1] || '').replace(/\t/g, '    ').length;
    return { indent, label: (m?.[2] || line).trim() };
  });
  const roots = [];
  const stack = [];
  for (const row of rows) {
    const node = { label: row.label, children: [] };
    while (stack.length && stack[stack.length - 1].indent >= row.indent) stack.pop();
    if (!stack.length) roots.push(node);
    else stack[stack.length - 1].node.children.push(node);
    stack.push({ indent: row.indent, node });
  }
  return roots;
}

export function diagramTypeName(type) {
  return (DIAGRAM_TYPES.find((t) => t.id === type) || DIAGRAM_TYPES[0]).name;
}
