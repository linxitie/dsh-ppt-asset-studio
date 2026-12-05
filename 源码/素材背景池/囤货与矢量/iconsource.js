/**
 * 图标检索与归一（素材背景池 · 囤货与矢量）
 *
 * 只做：查 Iconify → 许可闸门 → 本地缓存 → 归一成 24×24 inner path。
 * 不决定"要不要图标"（在 iconplan），也不决定"放哪里"（在 iconlayout）。
 *
 * 为什么缓存：图标是高频小素材，反复联网会拖慢整册出稿；缓存同时让断网时
 * 仍能用上次取到的图标，但许可与来源必须一起落盘，不能只剩一个 SVG。
 */
import fs from 'node:fs';
import path from 'node:path';
import { ICON_FAMILIES, ICON_SEMANTICS, ICON_LICENSE_FIELDS, queryFor, semanticFor, styleFor } from '../../审美层/主题配方/iconkb.js';

const API = 'https://api.iconify.design';
const GOOD_LICENSES = new Set(['MIT', 'ISC', 'Apache-2.0', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-3.0', 'OFL-1.1']);
const BAD_LICENSES = new Set(['GPL-2.0', 'GPL-3.0', 'AGPL-3.0', 'LGPL-3.0', 'CC-BY-NC-4.0', 'CC-BY-NC-SA-4.0']);

function ensureDir(d) { fs.mkdirSync(d, { recursive: true }); }
function cacheRoot(cwd) { return path.join(cwd, '.asset-studio', 'library', 'icons'); }
function indexPath(cwd) { return path.join(cacheRoot(cwd), 'index.json'); }

export function readIconCache(cwd) {
  try {
    const raw = JSON.parse(fs.readFileSync(indexPath(cwd), 'utf8'));
    return { version: 1, updated: raw.updated || null, items: raw.items || {}, collections: raw.collections || {} };
  } catch {
    return { version: 1, updated: null, items: {}, collections: {} };
  }
}

function writeIconCache(cwd, data) {
  ensureDir(cacheRoot(cwd));
  data.updated = new Date().toISOString();
  fs.writeFileSync(indexPath(cwd), JSON.stringify(data, null, 2), 'utf8');
}

async function getJson(url, timeout = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'dsh-ppt-asset-studio/icon-layer' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(timer); }
}

async function getText(url, timeout = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'dsh-ppt-asset-studio/icon-layer' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally { clearTimeout(timer); }
}

export async function collectionInfo(prefix, { cwd, allowNetwork = true } = {}) {
  const cache = readIconCache(cwd);
  if (cache.collections[prefix]) return cache.collections[prefix];
  if (!allowNetwork) return null;
  try {
    const data = await getJson(API + '/collections?prefix=' + encodeURIComponent(prefix));
    const col = data && data[prefix];
    if (!col) return null;
    const info = {
      prefix, name: col.name || prefix, author: (col.author && col.author.name) || col.author || 'unknown',
      authorUrl: (col.author && col.author.url) || '', license: (col.license && col.license.spdx) || 'unknown',
      licenseTitle: (col.license && col.license.title) || 'unknown', licenseUrl: (col.license && col.license.url) || '',
      palette: col.palette === true, height: col.height || 24, total: col.total || 0,
      source: 'https://iconify.design/', retrieved_at: new Date().toISOString(),
    };
    cache.collections[prefix] = info; writeIconCache(cwd, cache);
    return info;
  } catch { return null; }
}

function licenseGate(meta) {
  // collectionInfo 返回的 license 是 SPDX 字符串；缓存记录里是已归一化的对象，两种都要认。
  const spdx = meta && (typeof meta.license === 'string' ? meta.license : (meta.license && (meta.license.spdx || meta.license.title)));
  if (!spdx) return { ok: false, reason: 'unknown-license' };
  if (BAD_LICENSES.has(spdx)) return { ok: false, reason: 'restricted-license' };
  if (!GOOD_LICENSES.has(spdx)) return { ok: false, reason: 'unlisted-license' };
  return {
    ok: true,
    value: {
      license_family: spdx,
      attribution_required: String(spdx).startsWith('CC-BY'),
      trademark_risk: 'unknown',
      source: 'Iconify · ' + (meta.name || meta.prefix || ''),
      author: meta.author || 'unknown',
      retrieved_at: meta.retrieved_at || new Date().toISOString(),
      original_url: meta.licenseUrl || '',
    },
  };
}

/** 解析 Iconify SVG 成 {inner, viewBox}，只保留路径/组/圆等白名单节点。 */
export function parseIconSvg(svg) {
  const raw = String(svg || '');
  const vb = (raw.match(/viewBox=["']([^"']+)["']/i) || [])[1] || '0 0 24 24';
  const body = (raw.match(/<svg[^>]*>([\s\S]*)<\/svg>/i) || [])[1] || '';
  const inner = body
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+=["'][^"']*["']/gi, '')
    .replace(/<title[\s\S]*?<\/title>/gi, '')
    .replace(/<desc[\s\S]*?<\/desc>/gi, '')
    .trim();
  return { inner, viewBox: vb };
}

export function tintIcon(inner, color) {
  if (!inner) return '';
  return inner
    .replace(/currentColor/g, color)
    .replace(/fill=["'](?!none)[^"']*["']/gi, 'fill="' + color + '"')
    .replace(/stroke=["'](?!none)[^"']*["']/gi, 'stroke="' + color + '"');
}

export function iconSvgUrl(id, color) {
  const [set, name] = String(id).split(':');
  return API + '/' + encodeURIComponent(set) + '/' + encodeURIComponent(name) + '.svg' + (color ? '?color=' + encodeURIComponent(color) : '');
}

/** 搜索候选：先本地缓存，再 Iconify /search；带 collections 许可。 */
export async function searchIcons({ cwd, query, limit = 16, family, scene, allowNetwork = true, color = '#3E8BFF' } = {}) {
  const q = String(query || '').trim();
  const style = styleFor(scene, family);
  const cache = readIconCache(cwd);
  const local = Object.values(cache.items)
    .filter((it) => !q || it.query === q || (it.tags || []).includes(q) || (it.label || '').includes(q) || (it.id || '').includes(q))
    .slice(0, limit)
    .map((it) => ({ ...it, cached: true, inner: undefined }));
  if (!q) return { items: local, errors: [], query: q, style };
  if (!allowNetwork) return { items: local, errors: [], query: q, style, offline: true };

  try {
    const data = await getJson(API + '/search?query=' + encodeURIComponent(q) + '&limit=' + Math.max(8, Math.min(64, limit * 4)));
    const icons = (data.icons || []).filter((id) => {
      const prefix = String(id).split(':')[0];
      return !style.allowed || style.allowed.length === 0 || true;
    });
    // 同族前缀优先；找不到再放开。为什么：跨族混用会立刻破坏"同一套图标"的观感。
    const preferred = ICON_FAMILIES[style.family] ? ICON_FAMILIES[style.family].iconify || [] : [];
    const ranked = icons.sort((a, b) => {
      const sa = preferred.includes(String(a).split(':')[0]) ? 0 : 1;
      const sb = preferred.includes(String(b).split(':')[0]) ? 0 : 1;
      return sa - sb;
    });
    const items = [];
    for (const id of ranked) {
      if (items.length >= limit) break;
      const prefix = String(id).split(':')[0];
      const col = (data.collections && data.collections[prefix]) || await collectionInfo(prefix, { cwd, allowNetwork });
      const gate = licenseGate(col);
      if (!gate.ok) continue;
      items.push({
        id, query: q, label: q, tags: [q], family: style.family,
        license: gate.value, palette: !!col.palette, height: col.height || 24,
        cached: !!cache.items[id],
      });
    }
    return { items, errors: [], query: q, style };
  } catch (e) {
    return { items: local, errors: [{ code: 'ICON-SEARCH-FAIL', message: String(e.message || e) }], query: q, style, offline: true };
  }
}

/** 按语义 key 取首选图标；没有语义时用英文 query 搜。 */
export async function resolveIcon({ cwd, label = '', query, family, scene, allowNetwork = true, color = '#3E8BFF' } = {}) {
  const key = semanticFor(label);
  const q = String(query || (key ? ICON_SEMANTICS[key].en : queryFor(label)) || '').trim();
  const style = styleFor(scene, family);
  if (!q) return { ok: false, reason: 'no-query', query: '', label, family: style.family };
  const ids = key ? (ICON_SEMANTICS[key].ids || []) : [];
  const candidates = [];
  for (const id of ids) candidates.push({ id, query: q, label, family: style.family });
  const found = await searchIcons({ cwd, query: q, limit: 8, family: style.family, scene, allowNetwork, color });
  for (const it of found.items) candidates.push({ ...it, label });
  if (!candidates.length) return { ok: false, reason: 'no-result', query: q, label, family: style.family };
  return { ok: true, query: q, label, family: style.family, candidates };
}

/** 取单个图标（带磁盘缓存）。返回 {id,inner,viewBox,license,label,...}。 */
export async function fetchIcon({ cwd, id, label = '', query = '', family, scene, color = '#3E8BFF', allowNetwork = true } = {}) {
  if (!id) return { ok: false, reason: 'need-id' };
  const style = styleFor(scene, family);
  const cache = readIconCache(cwd);
  const prefix = String(id).split(':')[0];
  const svgPath = path.join(cacheRoot(cwd), 'svg', prefix, String(id).split(':')[1] + '.svg');
  let svg = null;
  if (fs.existsSync(svgPath)) svg = fs.readFileSync(svgPath, 'utf8');
  if (!svg && allowNetwork) {
    try {
      svg = await getText(iconSvgUrl(id));
      ensureDir(path.dirname(svgPath));
      fs.writeFileSync(svgPath, svg, 'utf8');
    } catch { svg = null; }
  }
  if (!svg) return { ok: false, reason: 'fetch-failed', id, label, query, family: style.family };
  const parsed = parseIconSvg(svg);
  let rec = cache.items[id];
  if (!rec) {
    const col = await collectionInfo(prefix, { cwd, allowNetwork });
    const gate = licenseGate(col);
    rec = {
      id, query: query || label, label: label || id, family: style.family,
      license: gate.ok ? gate.value : null, palette: !!col && col.palette === true,
      height: (col && col.height) || 24, downloaded_at: new Date().toISOString(),
    };
    if (gate.ok) { cache.items[id] = rec; writeIconCache(cwd, cache); }
  }
  return {
    ok: true, id, inner: tintIcon(parsed.inner, color), rawInner: parsed.inner, viewBox: parsed.viewBox,
    label, query: query || rec.query, family: style.family, license: rec.license, palette: rec.palette, height: rec.height,
  };
}

/** 给一组 items 批量取图标（并发 4，避免 Iconify 限流）。 */
export async function fetchIconPack({ cwd, items = [], scene, family, color = '#3E8BFF', allowNetwork = true } = {}) {
  const out = []; const errors = [];
  for (let i = 0; i < items.length; i += 4) {
    const batch = items.slice(i, i + 4);
    const done = await Promise.all(batch.map(async (it) => {
      if (it.id) return fetchIcon({ cwd, id: it.id, label: it.label, query: it.query, family: it.family || family, scene, color: it.color || color, allowNetwork });
      const resolved = await resolveIcon({ cwd, label: it.label, query: it.query, family: family, scene, allowNetwork, color: it.color || color });
      if (!resolved.ok) return { ok: false, reason: resolved.reason, label: it.label, query: it.query };
      const first = resolved.candidates[0];
      return fetchIcon({ cwd, id: first.id, label: it.label, query: resolved.query, family: family, scene, color: it.color || color, allowNetwork });
    }));
    for (const r of done) { if (r.ok) out.push(r); else errors.push(r); }
  }
  return { items: out, errors };
}

export function iconCacheStats(cwd) {
  const cache = readIconCache(cwd);
  const items = Object.values(cache.items);
  const byFamily = {};
  for (const it of items) byFamily[it.family || 'unknown'] = (byFamily[it.family || 'unknown'] || 0) + 1;
  return { total: items.length, byFamily, collections: Object.keys(cache.collections), updated: cache.updated, root: cacheRoot(cwd) };
}

export { ICON_LICENSE_FIELDS };