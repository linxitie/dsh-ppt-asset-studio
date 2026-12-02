/**
 * lib/templatepool.js — 模板学习产出的可检索池
 *
 * 这里不做"风格规则"，只把 49 套模板拆出来的两类资产交给调用方：
 * - bg/  从 pptx 媒体里筛出的背景图（>=1200x700、1.2–2.4 比例、非透明）
 * - refs/ 203 张整页参考图（1280px JPEG，带 deck/page/role/title）
 *
 * 检索只按"类别 / 标题 / 文件名 / 色值"做关键词匹配；不引入硬性评分，
 * 因为选图这件事最终要由人（或上层模型）看一眼再定。
 */
import fs from 'node:fs';
import path from 'node:path';

const POOL = ['.asset-studio', 'library', 'templates'];

export function templatePoolDir(cwd) {
  return path.join(cwd, ...POOL);
}

export function loadTemplatePool(cwd) {
  const dir = templatePoolDir(cwd);
  const dirs = [dir, path.join(cwd, '.asset-studio', 'library', 'template-learn')];
  const read = (d, name) => {
    try { return JSON.parse(fs.readFileSync(path.join(d, name), 'utf8')); } catch { return []; }
  };
  const merge = (name, key) => {
    const map = new Map();
    for (const d of dirs) for (const r of read(d, name)) if (!map.has(r[key] || r.file)) map.set(r[key] || r.file, r);
    return [...map.values()];
  };
  return { dir, bg: merge('bg-index.json', 'id'), refs: merge('ref-index.json', 'id') };
}

function hit(text, terms) {
  const t = String(text || '').toLowerCase();
  let n = 0;
  for (const term of terms) if (term && t.includes(term.toLowerCase())) n += 1;
  return n;
}

export function queryTemplatePool(cwd, { kind = 'bg', q = '', category = '', role = '', limit = 12 } = {}) {
  const pool = loadTemplatePool(cwd);
  const rows = kind === 'ref' ? pool.refs : pool.bg.filter((r) => r.usable !== false);
  const terms = String(q || '').split(/[\s,，、/]+/).filter(Boolean);
  const scored = rows.map((r) => {
    let score = 0;
    const hay = [r.category, r.sourceDeck, r.title, r.role, r.file, (r.palette || []).join(' ')].join(' ');
    score += hit(hay, terms) * 2;
    if (category && String(r.category || '').includes(category)) score += 3;
    if (role && String(r.role || '') === role) score += 3;
    if (kind === 'bg') score += Math.max(0, 1 - (r.edge || 0)) * 0.2;
    return { ...r, score: Math.round(score * 100) / 100 };
  }).filter((r) => {
    if (category) {
      const c = String(r.category || '');
      const key = String(category).slice(0, 2);
      if (/^\d\d$/.test(key) ? !c.startsWith(key) : !c.includes(category)) return false;
    }
    if (role && String(r.role || '') !== role) return false;
    if (terms.length && r.score <= 0) return false;
    return true;
  });
  scored.sort((a, b) => b.score - a.score || String(a.file).localeCompare(String(b.file)));
  return {
    kind, q, category, role,
    total: scored.length,
    items: scored.slice(0, Math.max(1, Math.min(60, limit))).map((r) => ({
      ...r,
      path: r.path,
      rel: path.relative(cwd, r.path).split(path.sep).join('/'),
    })),
  };
}

export function templatePoolStats(cwd) {
  const { dir, bg, refs } = loadTemplatePool(cwd);
  const byCategory = {};
  const byRole = {};
  let bytes = 0;
  for (const r of bg) { byCategory[r.category] = (byCategory[r.category] || 0) + 1; bytes += r.bytes || 0; }
  for (const r of refs) byRole[r.role] = (byRole[r.role] || 0) + 1;
  return {
    dir,
    bg: bg.length,
    usableBg: bg.filter((r) => r.usable !== false).length,
    excludedBg: bg.filter((r) => r.usable === false).length,
    refs: refs.length,
    bytes,
    byCategory,
    byRole,
    sampleBg: bg.filter((r) => r.usable !== false).slice(0, 4).map((r) => ({ file: r.file, w: r.w, h: r.h, category: r.category })),
    note: 'bg=背景候选（默认查询只出 usable）；refs=整页参考图；选中后 path 可直接传给 compose 的 photo',
  };
}
