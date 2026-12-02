/**
 * 矢量素材源（vectors）：Iconify + Storyset + Doodle Ipsum。
 *
 * 为什么矢量要和实拍并列，而不是"有实拍就够了"：
 *   实拍给的是"氛围"，矢量给的是"可以改的东西"——图标能换色、插画能拆件、脏话能删掉，
 *   而且缩放不糊。参考图里那种"标题旁边一个小图形"的克制感，实拍做不到，只有矢量能做。
 *
 * 三个源的分工：
 *   Iconify   线性/面性图标（30 万枚，20+ 套设计体系），适合做"页脚小图标、编号旁标记、母题符号"
 *   Storyset  成套扁平插画（可换主色），适合做"章节页图版"
 *   Doodle    手绘涂鸦（PNG，透明底），适合 cute/fresh/comic 的随手笔触
 *
 * 取回来的 SVG 一律过 sanitize：删 script/外部引用、删写死的 width/height（否则缩放会锁死）、
 * 把 currentColor 换成我们要的颜色——不换就会继承父级 fill，在白底上等于隐形。
 */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const VDIR = ['.asset-studio', 'library', 'vectors'];
export const vDirOf = (cwd) => path.join(cwd, ...VDIR);
const idxOf = (cwd) => path.join(vDirOf(cwd), 'index.json');

/** 每套 kit 的矢量检索词：名词优先（图标库对名词最敏感），一句一个需求。 */
export const KIT_VECTORS = {
  ink: ['bamboo', 'ink brush', 'tea ceremony'],
  classic: ['mountain', 'cloud', 'pagoda'],
  fresh: ['leaf', 'sprout', 'flower'],
  water: ['paint palette', 'paintbrush', 'flower'],
  pop: ['gift', 'party popper', 'star'],
  comic: ['burst', 'lightning', 'speech bubble'],
  cute: ['balloon', 'teddy bear', 'cloud'],
  flow: ['network', 'server', 'chart line'],
};

const UA = { 'user-agent': 'ppt-asset-studio/2.7 (vector sourcing)' };

export async function iconifySearch(query, limit = 16) {
  const url = 'https://api.iconify.design/search?query=' + encodeURIComponent(query) + '&limit=' + limit;
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error('iconify search HTTP ' + res.status);
  const j = await res.json();
  return (j.icons || []);
}

/** "ph:leaf-fill" → {set:'ph', name:'leaf-fill', url:'https://api.iconify.design/ph/leaf-fill.svg'} */
export function iconUrl(id) {
  const [set, name] = String(id).split(':');
  return { set, name, url: 'https://api.iconify.design/' + set + '/' + name + '.svg' };
}

/**
 * 把外部 SVG 收拾成"能直接塞进封面 <g> 里"的样子。
 * 关键三步：删脚本/外链、删死尺寸、把 currentColor 落成具体颜色。
 */
export function sanitizeSvg(svg, color = '#2F5648') {
  let s = String(svg)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\?xml[^>]*\?>/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/\son[a-z]+="[^"]*"/gi, '')
    .replace(/\s(width|height)="[^"]*"/gi, '');
  if (/currentColor/i.test(s)) s = s.replace(/currentColor/gi, color);
  else s = s.replace(/<svg([^>]*)>/i, '<svg$1 fill="' + color + '">');
  return s.trim();
}

export async function fetchIconSvg(id, color) {
  const { url, set, name } = iconUrl(id);
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error('iconify ' + id + ' HTTP ' + res.status);
  return { id, set, name, svg: sanitizeSvg(await res.text(), color) };
}

export async function storysetSearch(query, limit = 8) {
  const url = 'https://stories.freepiklabs.com/api/vectors?query=' + encodeURIComponent(query);
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error('storyset HTTP ' + res.status);
  const j = await res.json();
  return (j.data || []).slice(0, limit).map((d) => ({ src: d.src, preview: d.preview, page: d.url, title: d.title }));
}

export async function doodlePng({ w = 700, style = 'sketchy', shape = 'circle' } = {}) {
  const url = 'https://doodleipsum.com/' + w + '/' + style + '?shape=' + shape + '&bg=transparent';
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error('doodle HTTP ' + res.status);
  return Buffer.from(await res.arrayBuffer());
}

export async function readVectorIndex(cwd) {
  try { return JSON.parse(await fsp.readFile(idxOf(cwd), 'utf8')); } catch { return { items: [], updatedAt: null }; }
}

/**
 * 给一套 kit 补矢量素材：每种检索词取若干个图标，落盘 svg，并记进 index。
 * 幂等：同 set:name 已存在就跳过——每日囤货脚本可以反复跑，不会堆重复文件。
 */
export async function harvestVectors({ cwd, kit, want = 6, color = '#2F5648', log = () => {} }) {
  const dir = vDirOf(cwd);
  await fsp.mkdir(path.join(dir, kit), { recursive: true });
  const index = await readVectorIndex(cwd);
  const known = new Set(index.items.map((x) => x.id));
  const queries = KIT_VECTORS[kit] || ['leaf'];
  const got = [];
  const errors = [];
  // 名额留一部分给手绘插画：Iconify 全是线性图标，一整套都只有图标，成稿会显得"像按钮"
  const wantCoco = Math.max(1, Math.round(want * 0.34));
  const wantIcon = Math.max(1, want - wantCoco);
  for (const q of queries) {
    if (got.length >= wantIcon) break;
    let ids = [];
    try { ids = await iconifySearch(q, 20); } catch (e) { errors.push({ q, error: String(e.message || e) }); continue; }
    for (const id of ids) {
      if (got.length >= wantIcon) break;
      if (known.has(id)) continue;
      try {
        const ic = await fetchIconSvg(id, color);
        // 图标库里大量图标是 multi-path，一个文件 1-6KB；用 set-name 当文件名，去掉冒号避免 Windows 非法字符
        const file = path.join(dir, kit, (ic.set + '-' + ic.name).replace(/[^\w.-]/g, '_') + '.svg');
        await fsp.writeFile(file, ic.svg, 'utf8');
        const rec = { id, set: ic.set, name: ic.name, kit, query: q, file, bytes: Buffer.byteLength(ic.svg), color, addedAt: new Date().toISOString() };
        index.items.push(rec);
        known.add(id);
        got.push(rec);
      } catch (e) { errors.push({ q, id, error: String(e.message || e) }); }
    }
  }
  // 第二路：CocoMaterial（CC0 手绘）。Iconify 多是"线性图标"，成稿里当插图太小；
  // coco 是手绘插画体，适合放在封面/封底的角落当"人味"。没有 GIF，它是静态 SVG。
  for (const q of queries.slice(0, 3)) {
    if (got.length >= want) break;
    let list = [];
    try { list = await cocoSearch(q, 8); } catch (e) { errors.push({ q, source: 'cocomaterial', error: String(e.message || e) }); continue; }
    for (const it of list) {
      if (got.length >= want) break;
      const id = 'cocomaterial:' + it.name;
      if (known.has(id) || !it.svg) continue;
      // coco 站内 search 参数无效（问 watercolor 回唐吉诃德），所以只走"整库缓存 + 本地标签检索"，
      // 宁可少一张，也不往儿童课件里塞一个西班牙骑士。
      try {
        const svg = sanitizeSvg(it.svg, color);
        const file = path.join(dir, kit, ('cocomaterial-' + it.name).replace(/[^\w.-]/g, '_') + '.svg');
        await fsp.writeFile(file, svg, 'utf8');
        const rec = { id, set: 'cocomaterial', name: it.name, kit, query: q, file, bytes: Buffer.byteLength(svg), color, addedAt: new Date().toISOString() };
        index.items.push(rec); known.add(id); got.push(rec);
      } catch (e) { errors.push({ q, id, error: String(e.message || e) }); }
    }
  }

  index.updatedAt = new Date().toISOString();
  await fsp.writeFile(idxOf(cwd), JSON.stringify(index, null, 1), 'utf8');
  log('vectors ' + kit + ': +' + got.length + ' (total ' + index.items.length + ')' + (errors.length ? ', errors ' + errors.length : ''));
  return { kit, added: got.length, items: got, errors };
}

/** 给封面直接取"现成的"矢量图标（不落盘），返回 <g> 可用的内部片段。 */
export async function inlineIcons({ query, count = 2, color = '#2F5648', size = 64 }) {
  const ids = await iconifySearch(query, Math.max(count * 3, 6));
  const out = [];
  for (const id of ids.slice(0, count)) {
    try {
      const { svg } = await fetchIconSvg(id, color);
      const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '');
      out.push({ id, inner, size });
    } catch { /* 单个失败跳过 */ }
  }
  return out;
}

/**
 * CocoMaterial：CC0 手绘矢量（没有 GIF —— 它只有静态 SVG）。
 * 真实接口在 /api/vectors，首页那个 1610B 的空壳 SPA 里什么也抓不到。
 */
export async function cocoCatalog(cwd, { allowNetwork = true } = {}) {
  const file = path.join(vDirOf(cwd), 'coco-catalog.json');
  try {
    const j = JSON.parse(await fsp.readFile(file, 'utf8'));
    if (j && Array.isArray(j.items) && j.items.length > 500 && Date.now() - j.at < 7 * 864e5) return j.items;
  } catch { /* 没缓存就去抓 */ }
  if (!allowNetwork) return [];
  const r = await fetch('https://cocomaterial.com/api/vectors', { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('coco catalog ' + r.status);
  const j = await r.json();
  const items = (Array.isArray(j.results) ? j.results : []).map((it) => ({
    id: String(it.id || it.name || 'coco'),
    name: String(it.name || it.id || 'coco'),
    tags: (Array.isArray(it.tags) ? it.tags : String(it.tags || '').split(/[,\s]+/)).map((t) => String(t).toLowerCase()).filter(Boolean),
    url: it.svg ? (String(it.svg).startsWith('http') ? it.svg : 'https://cocomaterial.com' + it.svg) : '',
    svg: it.svgContent || null,
  })).filter((x) => x.svg || x.url);
  await fsp.writeFile(file, JSON.stringify({ at: Date.now(), items }), 'utf8');
  return items;
}

/** 本地按标签检索：标签命中 +3，名字命中 +2；同分按名字序，保证可复现。 */
export async function cocoSearchLocal(cwd, query, want = 8, opts = {}) {
  const items = await cocoCatalog(cwd, opts);
  const toks = String(query).toLowerCase().split(/[^a-z]+/).filter((t) => t.length > 2);
  return items.map((it) => {
    let sc = 0;
    for (const t of toks) {
      if (it.tags.includes(t)) sc += 3;
      else if (it.tags.some((g) => g.includes(t) || t.includes(g))) sc += 1.5;
      if (it.name.toLowerCase().includes(t)) sc += 2;
    }
    return { ...it, score: sc };
  }).filter((x) => x.score >= 3).sort((a, b) => b.score - a.score || (a.name < b.name ? -1 : 1)).slice(0, want);
}

export async function cocoSearch(query, want = 6) {
  // 正确参数是 tags（search / q / tag 都被服务端忽略，返回的是整库首页）
  const url = 'https://cocomaterial.com/api/vectors?tags=' + encodeURIComponent(query);
  const r = await fetch(url, { signal: AbortSignal.timeout(18000) });
  if (!r.ok) throw new Error('coco ' + r.status);
  const j = await r.json();
  const list = Array.isArray(j.results) ? j.results : [];
  return list.slice(0, want).map((it) => ({
    set: 'cocomaterial', name: String(it.name || it.id || 'coco'),
    tags: (Array.isArray(it.tags) ? it.tags : String(it.tags || '').split(/[,\s]+/)).map(String).filter(Boolean),
    url: it.svg ? (String(it.svg).startsWith('http') ? it.svg : 'https://cocomaterial.com' + it.svg) : '',
    svg: it.svgContent || null,
  })).filter((x) => x.url || x.svg);
}
