/**
 * lib/assets/registry.js — 全维度素材注册表
 *
 * 解决的问题：图片在 photos/、中国语境图在 cn-index.json、图标在 vectors/、动效在 gifs/，
 * 外加配色/字体/图表/动效/切换这些"规则型素材"散在 catalogs.js。
 * 一个页面脚本要选素材时，不应该知道这些文件在哪，只应该问："给我一个能当封面主图、偏科技风、横图、有商用许可的东西。"
 *
 * 所以这里做三件事：
 * 1. 把四类磁盘池 + 六类规则目录归一成同一种 Asset 记录（统一 id、统一 tags、统一 quality/license）；
 * 2. 打标用固定四轴（kind/semantic/style/use），不允许自由发挥，否则半年后没人能检索；
 * 3. 查询用可解释打分，返回 score 与 why，人工能复核"为什么选了这张"。
 */

import fsSync from 'node:fs';
import path from 'node:path';
import {
  PALETTES, FONT_STACKS, CHART_TEMPLATES, MOTION_PRESETS, TRANSITIONS,
  ICON_SETS, IMAGE_SLOTS, TEXTURES, CATALOG_STATS, scanFonts,
} from '../../审美层/风格与卡片/catalogs.js';

export const TAG_SCHEMA = {
  kind: ['photo', 'vector', 'icon', 'gif', 'palette', 'font', 'chart', 'motion', 'transition', 'texture', 'slot'],
  semantic: ['政务', '警务', '科技', '数据', '城市', '自然', '人文', '教育', '医疗', '工业', '商务', '生活', '抽象'],
  style: ['深色', '浅色', '高饱和', '低饱和', '冷色', '暖色', '东方', '现代', '手绘', '波普', '极简', '纪实'],
  use: ['封面', '章节', '论据', '底纹', '人物', '图标', '装饰', '图表', '转场'],
};

const AXES = ['kind', 'semantic', 'style', 'use'];
const REGISTRY_VERSION = 2;
const REG_PATH = ['.asset-studio', 'assets', 'registry.json'];

const readJson = (p, fallback) => {
  try {
    return JSON.parse(fsSync.readFileSync(p, 'utf8'));
  } catch {
    return fallback;
  }
};
const arr = (v) => (Array.isArray(v) ? v : Array.isArray(v && v.items) ? v.items : []);
const slug = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/#/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
const aspectOf = (w, h) => (w && h ? Math.round((w / h) * 100) / 100 : null);
const nowIso = () => new Date().toISOString();
const hash36 = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
};

/** 单条记录的标签一律走这里，避免不同池子各写一套。 */
export function normalizeTags(input) {
  const out = { kind: '', semantic: [], style: [], use: [] };
  const src = input || {};
  for (const axis of AXES) {
    const v = src[axis];
    if (!v) continue;
    if (axis === 'kind') out.kind = String(Array.isArray(v) ? v[0] : v);
    else {
      const list = (Array.isArray(v) ? v : String(v).split(/[\s,，/]+/))
        .map((x) => String(x).trim())
        .filter(Boolean)
        .filter((x) => TAG_SCHEMA[axis].includes(x));
      out[axis] = [...new Set(list)];
    }
  }
  return out;
}

/* --------------------------------------------------------- 磁盘池 → Asset */

function photoAsset(rec, cwd, pool) {
  const file = rec.file || rec.path || rec.name;
  if (!file) return null;
  // 索引里只存文件名时，真实位置在 .asset-studio/library/photos/，不能直接拼到工作区根上
  const bare = !path.isAbsolute(file) && !file.includes('/') && !file.includes('\\');
  const abs = path.isAbsolute(file) ? file : bare ? path.join(cwd, '.asset-studio', 'library', 'photos', file) : path.join(cwd, file);
  const w = Number(rec.w || rec.width || 0) || null;
  const h = Number(rec.h || rec.height || 0) || null;
  const kind = rec.kind === 'gif' ? 'gif' : 'photo';
  const tags = normalizeTags({
    kind,
    semantic: rec.semantic || rec.kit || [],
    style: rec.style || (rec.tier === 'HD' ? ['浅色'] : []),
    use: pool === 'cn' ? ['封面', '章节'] : ['封面', '论据'],
  });
  // 池子里已有的 kit 是最可靠的题材线索（ink/classic/flow…），映射成中文语义
  const KIT_SEM = { ink: '东方', classic: '东方', fresh: '自然', water: '人文', pop: '商务', comic: '抽象', cute: '生活', flow: '科技' };
  for (const k of [rec.kit, ...(Array.isArray(rec.kits) ? rec.kits : [])]) {
    if (KIT_SEM[k] && !tags.semantic.includes(KIT_SEM[k])) tags.semantic.push(KIT_SEM[k]);
  }
  return {
    id: kind + ':' + (rec.sha ? String(rec.sha).slice(0, 12) : slug(path.basename(file))),
    type: kind,
    name: rec.name || path.basename(file),
    path: abs,
    rel: path.relative(cwd, abs).replace(/\\/g, '/'),
    w: w,
    h: h,
    aspect: aspectOf(w, h),
    bytes: Number(rec.bytes || 0) || null,
    tags,
    license: rec.license || (rec.provider === 'pixabay' ? 'Pixabay Content License' : 'unknown'),
    source: rec.provider || rec.source || pool,
    credit: rec.credit || rec.photographer || '',
    page: rec.page || '',
    tier: rec.tier || (w && w >= 1600 ? 'HD' : w ? 'HD-ready' : 'unknown'),
    pinned: !!rec.pinned,
    verified: rec.verified === true,
    fingerprint: rec.sha || hash36(abs),
    addedAt: rec.addedAt || '',
    raw: undefined,
  };
}

function vectorAsset(rec, cwd) {
  const file = rec.file || rec.path;
  if (!file) return null;
  const abs = path.isAbsolute(file) ? file : path.join(cwd, file);
  const tags = normalizeTags({
    kind: rec.type === 'icon' ? 'icon' : 'vector',
    semantic: rec.kit || rec.tags || [],
    style: ['现代'],
    use: rec.type === 'icon' ? ['图标'] : ['装饰'],
  });
  return {
    id: (rec.type === 'icon' ? 'icon:' : 'vector:') + slug(rec.set ? rec.set + '-' + rec.name : path.basename(file, '.svg')),
    type: rec.type === 'icon' ? 'icon' : 'vector',
    name: rec.name || path.basename(file),
    path: abs,
    rel: path.relative(cwd, abs).replace(/\\/g, '/'),
    w: Number(rec.w || 512),
    h: Number(rec.h || 512),
    aspect: 1,
    tags,
    license: rec.license || 'MIT',
    source: rec.set || 'iconify',
    credit: rec.author || '',
    verified: true,
    fingerprint: hash36(abs),
  };
}

/* --------------------------------------------------------- 规则目录 → Asset */

function catalogAssets(fs) {
  const out = [];
  for (const p of PALETTES) {
    out.push({
      id: 'palette:' + p.id, type: 'palette', name: p.name,
      tags: normalizeTags({ kind: 'palette', style: p.mood.includes('深') ? ['深色'] : ['浅色'], use: ['封面'] }),
      meta: { roles: p.roles, checks: p.checks, mood: p.mood },
      license: p.license, source: 'builtin', verified: true, fingerprint: p.id,
    });
  }
  for (const f of FONT_STACKS) {
    out.push({
      id: 'font:' + f.id, type: 'font', name: f.name,
      tags: normalizeTags({ kind: 'font', use: f.use[0] === 'cover' ? ['封面'] : ['图表'] }),
      meta: { title: f.title, body: f.body, num: f.num, mood: f.mood, license: f.license },
      license: f.license, source: 'builtin', verified: true, fingerprint: f.id,
    });
  }
  for (const c of CHART_TEMPLATES) {
    out.push({
      id: 'chart:' + c.id, type: 'chart', name: c.name,
      tags: normalizeTags({ kind: 'chart', use: ['图表'] }),
      meta: { when: c.when, data: c.data, renderer: c.renderer, rule: c.rule },
      // 没有渲染器的模板仍可被选中做计划，但 quality 标 planned，避免当成能出图
      quality: c.renderer ? 'ready' : 'planned',
      license: '自建', source: 'builtin', verified: !!c.renderer, fingerprint: c.id,
    });
  }
  for (const m of MOTION_PRESETS) {
    out.push({
      id: 'motion:' + m.id, type: 'motion', name: m.id,
      tags: normalizeTags({ kind: 'motion', use: ['装饰'] }),
      meta: { slot: m.slot, effect: m.effect, duration: m.duration, delay: m.delay, step: m.step, cap: m.cap, note: m.note },
      license: '自建', source: 'builtin', verified: true, fingerprint: m.id,
    });
  }
  for (const t of TRANSITIONS) {
    out.push({
      id: 'transition:' + t.id, type: 'transition', name: t.name,
      tags: normalizeTags({ kind: 'transition', use: ['转场'] }),
      meta: { when: t.when, dur: t.dur },
      license: '自建', source: 'builtin', verified: true, fingerprint: t.id,
    });
  }
  for (const s of ICON_SETS) {
    out.push({
      id: 'iconset:' + s.id, type: 'icon', name: s.name,
      tags: normalizeTags({ kind: 'icon', semantic: s.best, use: ['图标'] }),
      meta: { style: s.style, url: s.url, best: s.best },
      license: s.license, source: 'iconify', verified: true, fingerprint: s.id,
    });
  }
  for (const s of IMAGE_SLOTS) {
    out.push({
      id: 'slot:' + s.id, type: 'slot', name: s.name,
      tags: normalizeTags({ kind: 'slot', use: ['封面'] }),
      meta: { ratio: s.ratio, minW: s.minW, providers: s.providers, need: s.need },
      license: '-', source: 'builtin', verified: true, fingerprint: s.id,
    });
  }
  for (const t of TEXTURES) {
    out.push({
      id: 'texture:' + t.id, type: 'texture', name: t.name,
      tags: normalizeTags({ kind: 'texture', use: ['底纹'] }),
      meta: { renderer: t.renderer },
      license: '自建', source: 'atelier', verified: true, fingerprint: t.id,
    });
  }
  return out;
}

/* --------------------------------------------------------- 注册表 */

export function buildRegistry({ cwd = process.cwd() } = {}) {
  const items = [];
  const root = path.join(cwd, '.asset-studio');
  const photos = arr(readJson(path.join(root, 'library', 'photos', 'index.json'), []));
  const cn = arr(readJson(path.join(root, 'library', 'photos', 'cn-index.json'), []));
  const vectors = arr(readJson(path.join(root, 'library', 'vectors', 'index.json'), []));
  const gifs = arr(readJson(path.join(root, 'library', 'gifs', 'index.json'), []));

  for (const r of photos) {
    const a = photoAsset(r, cwd, 'photos');
    if (a) items.push(a);
  }
  for (const r of cn) {
    const a = photoAsset(r, cwd, 'cn');
    if (a) items.push(a);
  }
  for (const r of vectors) {
    const a = vectorAsset(r, cwd);
    if (a) items.push(a);
  }
  for (const r of gifs) {
    const a = photoAsset({ ...r, kind: 'gif', w: r.w || 256, h: r.h || 256 }, cwd, 'gifs');
    if (a) items.push(a);
  }
  items.push(...catalogAssets());

  // id 去重：同一张图可能同时被 photos 与 cn 收录，保留 pinned/有许可的那条
  const byId = new Map();
  for (const it of items) {
    const prev = byId.get(it.id);
    if (!prev || (!prev.pinned && it.pinned) || (prev.license === 'unknown' && it.license !== 'unknown')) byId.set(it.id, it);
  }
  const list = [...byId.values()];
  const stats = {};
  for (const it of list) stats[it.type] = (stats[it.type] || 0) + 1;

  return {
    version: REGISTRY_VERSION,
    builtAt: nowIso(),
    cwd,
    tagSchema: TAG_SCHEMA,
    items: list,
    stats: {
      total: list.length,
      byType: stats,
      verified: list.filter((i) => i.verified).length,
      pinned: list.filter((i) => i.pinned).length,
      catalogs: CATALOG_STATS(),
    },
  };
}

export function writeRegistry(cwd, reg) {
  const p = path.join(cwd, ...REG_PATH);
  fsSync.mkdirSync(path.dirname(p), { recursive: true });
  const r = reg || buildRegistry({ cwd });
  fsSync.writeFileSync(p, JSON.stringify(r, null, 2), 'utf8');
  return { path: p, stats: r.stats };
}

export function readRegistry(cwd) {
  return readJson(path.join(cwd, ...REG_PATH), null) || buildRegistry({ cwd });
}

/* --------------------------------------------------------- 查询与打分 */

const overlap = (a, b) => {
  if (!a.length || !b.length) return 0;
  let n = 0;
  for (const x of a) if (b.includes(x)) n += 1;
  return n / Math.max(a.length, b.length);
};

/**
 * 打分构成（可解释）：
 * 标签重叠 0.42 · 槽位匹配 0.18 · 质量 0.16 · 已核验 0.10 · 比例接近 0.09 · 新鲜度 0.05
 * ——不追求"最像"，追求"能复核"。
 */
export function queryAssets(cwd, opts = {}) {
  const reg = opts.registry || readRegistry(cwd);
  const { types = [], tags = [], slot = '', style = [], aspect = null, minW = 0, license = null, limit = 12, requireVerified = false, text = '' } = opts;
  const wantTags = normalizeTags({ semantic: tags, style });
  const qtext = String(text || '').toLowerCase();
  const results = [];
  for (const it of reg.items) {
    if (types.length && !types.includes(it.type)) continue;
    if (minW && (it.w || 0) < minW) continue;
    if (license && it.license !== license) continue;
    if (requireVerified && !it.verified) continue;
    if (slot && it.type === 'slot' && it.id !== 'slot:' + slot) continue;

    const sem = overlap(wantTags.semantic, it.tags.semantic);
    const sty = overlap(wantTags.style, it.tags.style);
    const use = overlap(wantTags.use, it.tags.use);
    const tagScore = Math.max(sem * 0.5 + sty * 0.3 + use * 0.2, sem, sty * 0.8);
    const slotScore = slot && (it.tags.use.includes(slot) || it.id === 'slot:' + slot) ? 1 : slot ? 0 : 0.5;
    const q = it.quality === 'ready' || it.verified ? 1 : it.quality === 'planned' ? 0.5 : 0.7;
    const ver = it.verified ? 1 : 0;
    const aspectScore = aspect && it.aspect ? Math.max(0, 1 - Math.abs(it.aspect - aspect) / Math.max(aspect, 1)) : 0.5;
    const fresh = it.addedAt ? Math.max(0, 1 - (Date.now() - Date.parse(it.addedAt)) / (1000 * 3600 * 24 * 120)) : 0.3;
    const textHit = qtext ? (it.name + ' ' + it.id + ' ' + (it.credit || '')).toLowerCase().includes(qtext) ? 1 : 0 : 0;

    let score = tagScore * 0.42 + slotScore * 0.18 + q * 0.16 + ver * 0.1 + aspectScore * 0.09 + fresh * 0.05 + textHit * 0.1;
    if (it.pinned) score += 0.08;
    if (score <= 0.05) continue;
    results.push({
      ...it,
      score: Math.round(score * 1000) / 1000,
      why: 'tag' + tagScore.toFixed(2) + ' slot' + slotScore.toFixed(2) + ' q' + q.toFixed(2) + (it.pinned ? ' pinned' : ''),
    });
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, Math.max(1, limit));
}

/** 给"槽位"直接取素材：先按槽位声明的最小宽度/比例过滤，再走通用查询。 */
export function pickForSlot(cwd, slot, opts = {}) {
  const reg = opts.registry || readRegistry(cwd);
  const def = IMAGE_SLOTS.find((s) => s.id === slot);
  if (!def) return { slot, picks: [], reason: 'unknown-slot' };
  const aspect = (def.ratio[0] + def.ratio[1]) / 2;
  const SLOT_USE = { 'cover-hero': '封面', 'city-cn': '封面', 'portrait': '人物', 'plate-evidence': '论据', 'band-strip': '论据', 'texture': '底纹' };
  const picks = queryAssets(cwd, {
    registry: reg,
    types: ['photo', 'gif'],
    slot: SLOT_USE[slot] || '封面',
    tags: opts.tags || [],
    style: opts.style || [],
    aspect,
    minW: opts.minW || def.minW,
    limit: opts.limit || 4,
  });
  return { slot, need: def.need, ratio: def.ratio, picks, reason: picks.length ? 'ok' : 'empty' };
}

export function assetStats(cwd) {
  const reg = readRegistry(cwd);
  const fonts = scanFonts(fsSync);
  return {
    ...reg.stats,
    builtAt: reg.builtAt,
    fontsOnDisk: { total: fonts.found.length, missing: fonts.missing.length },
    note: 'stat 只统计"可被设计脚本引用"的素材；planned 表示有模板无渲染器，只能进计划不能出图。',
  };
}
