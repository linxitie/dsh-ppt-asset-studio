/**
 * 形状检索（素材背景池 · 囤货与矢量）
 *
 * 两条通道：
 * 1) 本地：形状家族 / 创意配方 / 效果清单，永远可用，不依赖网络；
 * 2) 全网：Iconify 搜索 API（200k+ 开源图标），只取回可内联的 SVG，不落二进制。
 *
 * 为什么图标也算"形状"：PPT 里的箭头、括号、流程符号、示意图形，
 * 本质是几何路径；Iconify 的路径干净、许可明确，比让模型手写 SVG 稳定。
 * 不把搜索结果直接当装饰：先按 relation / family 匹配，再交给 shapeplan 决定角色。
 */
import fs from 'node:fs';
import path from 'node:path';

const ICONIFY_SEARCH = 'https://api.iconify.design/search';
const ICONIFY_SVG = 'https://api.iconify.design';
const CACHE_DIR = '.asset-studio/library/shapes';

const RELATION_ICONS = {
  sequence: ['arrow-right', 'arrow-down', 'chevron-right', 'list-ordered'],
  dependency: ['sitemap', 'git-branch', 'arrow-right', 'node-tree'],
  cause: ['arrow-right', 'target', 'funnel', 'git-merge'],
  hierarchy: ['sitemap', 'layers', 'stack', 'tree-structure'],
  comparison: ['scale', 'arrows-left-right', 'compare', 'columns'],
  cycle: ['sync', 'refresh', 'rotate', 'loop'],
  composition: ['grid', 'layout-grid', 'boxes', 'frame'],
  emphasis: ['star', 'target', 'zap', 'focus'],
  creative: ['sparkles', 'shapes', 'orbit', 'hexagon'],
};

const FAMILY_ICONS = {
  'SH-01': ['cards', 'layout-grid', 'columns'],
  'SH-02': ['steps', 'arrows-right-left', 'route'],
  'SH-03': ['sitemap', 'tree-structure', 'hierarchy'],
  'SH-04': ['chart-bar', 'gauge', 'trending-up'],
  'SH-05': ['scale', 'arrows-left-right', 'compare'],
  'SH-06': ['refresh', 'sync', 'rotate'],
  'SH-07': ['timeline', 'calendar', 'milestone'],
  'SH-08': ['layers', 'stack', 'box'],
  'SH-09': ['shield', 'radar', 'focus'],
  'SH-10': ['shapes', 'hexagon', 'triangle'],
};

function cachePath(cwd) {
  return path.join(cwd, CACHE_DIR, 'index.json');
}

function readCache(cwd) {
  try {
    const p = cachePath(cwd);
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
  } catch { return null; }
}

function writeCache(cwd, payload) {
  try {
    fs.mkdirSync(path.dirname(cachePath(cwd)), { recursive: true });
    fs.writeFileSync(cachePath(cwd), JSON.stringify(payload, null, 1), 'utf8');
  } catch { /* 缓存失败不影响主流程 */ }
}

async function getJson(url, timeout = 9000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'dsh-ppt-asset-studio' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

async function getText(url, timeout = 9000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(timer); }
}

/** Iconify 返回 "prefix:name"；这里只保留可内联的 path 字符串。 */
function splitIcon(id) {
  const [set, name] = String(id || '').split(':');
  return { set, name, id: set + ':' + name };
}

export function localShapeCatalog() {
  return { relations: RELATION_ICONS, families: FAMILY_ICONS };
}

export function localShapeMatches({ title = '', body = '', relation = 'composition' } = {}) {
  const q = (title + ' ' + body).toLowerCase();
  const hits = new Set();
  for (const [rel, icons] of Object.entries(RELATION_ICONS)) {
    if (q.includes(rel) || relation === rel) icons.forEach(i => hits.add(i));
  }
  const list = [...hits].map((name, i) => ({ id: 'local:' + name, set: 'local', name, source: 'local' }));
  return list.slice(0, 10);
}

/**
 * 全网形状检索。
 * @returns {{ok:boolean, query:string, count:number, items:Array, errors:string[]}}
 */
export async function searchShapes({ cwd = process.cwd(), query = '', limit = 12, color = '', svg = 6 } = {}) {
  const q = String(query || '').trim();
  if (!q) return { ok: false, query: q, count: 0, items: [], errors: ['empty-query'] };
  const url = ICONIFY_SEARCH + '?query=' + encodeURIComponent(q) + '&limit=' + Math.max(1, Math.min(64, limit));
  let payload;
  try {
    payload = await getJson(url);
  } catch (e) {
    return { ok: false, query: q, count: 0, items: [], errors: ['search-failed: ' + String(e.message || e)] };
  }
  const icons = Array.isArray(payload && payload.icons) ? payload.icons : [];
  const items = icons.map(splitIcon).filter(x => x.set && x.name);
  const withSvg = await Promise.all(items.slice(0, Math.max(0, Math.min(svg, items.length))).map(async (it) => {
    const u = ICONIFY_SVG + '/' + it.set + '/' + it.name + '.svg' + (color ? '?color=' + encodeURIComponent(color) : '');
    try {
      const body = await getText(u);
      return { ...it, url: u, svg: body.length < 20000 ? body : '' };
    } catch { return { ...it, url: u, svg: '' }; }
  }));
  const rest = items.slice(withSvg.length).map(it => ({ ...it, url: ICONIFY_SVG + '/' + it.set + '/' + it.name + '.svg' }));
  const all = [...withSvg, ...rest];
  const out = { ok: all.length > 0, query: q, count: all.length, items: all, errors: [] };
  writeCache(cwd, { at: new Date().toISOString(), query: q, items: all.slice(0, 40) });
  return out;
}

/** 给 plan 用：按 relation/family 生成 2-4 条检索词，不做网络请求。 */
export function shapeQueriesFor({ relation = 'composition', family = 'SH-01', title = '' } = {}) {
  const base = RELATION_ICONS[relation] || RELATION_ICONS.composition;
  const extra = FAMILY_ICONS[family] || [];
  const words = [...base.slice(0, 2), ...extra.slice(0, 2)];
  const out = [];
  for (const w of words) if (!out.includes(w)) out.push(w);
  if (title && out.length < 3) out.push(title.replace(/[^一-龥A-Za-z0-9 ]/g, ' ').trim());
  return out.slice(0, 4);
}

export function readShapeCache(cwd) {
  return readCache(cwd);
}

export const SHAPE_ICON_SOURCES = [
  { id: 'iconify', label: 'Iconify（200k+ 开源图标，SVG）', license: '按图标集各自许可；常见 MIT/Apache/CC0', url: 'https://iconify.design/' },
  { id: 'local', label: '本地形状家族 / 创意配方', license: '插件内置，随插件分发', url: '' },
];
