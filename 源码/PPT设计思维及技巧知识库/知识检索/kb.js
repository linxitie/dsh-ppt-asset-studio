/**
 * kb.js — PPT 设计知识库检索层
 *
 * 设计取舍：
 * 1. 不把 420KB 规则塞进上下文。build-kb.mjs 已切成 232 块（约 71k tokens），这里只按需返回 3–6 块。
 * 2. 检索用「规则 ID 精确命中 > 标题 > 正文词频 > 分册先验」四段打分：中文没有空格，所以对 query 额外生成 2-gram。
 * 3. 数值类问题（HEX / pt / 英寸）不要走检索，直接读 decision-tables.json——模型凭记忆写数值一定会漂。
 */
import fs from 'node:fs';
import path from 'node:path';

const SOURCE_HINTS = [
  { keys: ['配色', '颜色', '色板', '对比度', '背景', '渐变', '蒙版'], src: 'color' },
  { keys: ['版式', '布局', '栅格', '留白', '层级', '坐标', '对齐'], src: 'layout' },
  { keys: ['图表', '柱图', '折线', '动效', '动画', '光扫', '切换'], src: 'charts' },
  { keys: ['审计', '质量', '检查', '闸门', '失败码'], src: 'audit' },
  { keys: ['场景', '风格', '受众', '情绪', '关键词'], src: 'scene' },
  { keys: ['能力', '工程', '交付', '半自动', '人工清单', '可编辑'], src: 'capability' },
  { keys: ['流程', '阶段', '工作流', '产物', '契约', 'JSON'], src: 'workflow' },
  { keys: ['元素', '图标', '图片', '形状', '纹理', '装饰'], src: 'elements' },
  { keys: ['原则', '判断句', '行动标题', '叙事', '主结论', '论点', 'AST', 'page plan', '图片角色'], src: 'deck' },
  { keys: ['硬闸', '许可', '溯源', '编造', '对比度', '数据诚实', '可编辑', '阻断'], src: 'gate' },
  { keys: ['需求理解', '受众', '结构化', '阶段', '版本构建', '素材匹配', '校验', '回灌'], src: 'stage' },
  { keys: ['边界', '冲突', '例外', '结论先行', '阅读型', '看板', '高密度', '分拆'], src: 'boundary' },
  { keys: ['原则', '硬规则'], src: 'principles' },
  { keys: ['示例', '案例', '回归'], src: 'examples' },
];

let CACHE = { key: '', data: null, tables: null };

function paths(cwd) {
  const dir = path.join(cwd, '.asset-studio', 'kb');
  return { dir, index: path.join(dir, 'index.json'), tables: path.join(dir, 'decision-tables.json') };
}

export function kbReady(cwd) {
  const p = paths(cwd);
  return fs.existsSync(p.index);
}

function load(cwd) {
  const p = paths(cwd);
  if (!fs.existsSync(p.index)) {
    return { error: 'KB 索引不存在：先跑 node packages/ppt-asset-studio/scripts/build-kb.mjs' };
  }
  const mtime = fs.statSync(p.index).mtimeMs;
  if (CACHE.key !== p.index + ':' + mtime) {
    const data = JSON.parse(fs.readFileSync(p.index, 'utf8'));
    let tables = null;
    try {
      tables = JSON.parse(fs.readFileSync(p.tables, 'utf8'));
    } catch {
      tables = null;
    }
    CACHE = { key: p.index + ':' + mtime, data, tables };
  }
  return CACHE;
}

function termsOf(q) {
  const raw = String(q || '').toLowerCase().trim();
  const out = new Set();
  raw.split(/[\s,，、;；/|+]+/).forEach((w) => {
    if (w && w.length >= 2) out.add(w);
  });
  const compact = raw.replace(/[^\u4e00-\u9fa5a-z0-9-]/g, '');
  for (let i = 0; i < compact.length - 1; i++) out.add(compact.slice(i, i + 2));
  return Array.from(out).filter((t) => t.length >= 2).slice(0, 40);
}

function countOf(hay, needle) {
  if (!hay || !needle) return 0;
  let n = 0;
  let i = hay.indexOf(needle);
  while (i >= 0 && n < 6) {
    n += 1;
    i = hay.indexOf(needle, i + needle.length);
  }
  return n;
}

export function queryKB(cwd, opts = {}) {
  const k = load(cwd);
  if (k.error) return { ok: false, error: k.error };
  const q = String(opts.q || opts.query || '').trim();
  const limit = Math.min(12, Math.max(1, Number(opts.limit) || 6));
  const srcFilter = (opts.sources || []).map(String);
  const ruleFilter = String(opts.rule || '').toUpperCase();
  const terms = termsOf(q);
  const hintSrc = new Map();
  for (const h of SOURCE_HINTS) {
    for (const kw of h.keys) {
      if (q.includes(kw)) hintSrc.set(h.src, (hintSrc.get(h.src) || 0) + 1);
    }
  }
  const scored = [];
  for (const c of k.data.chunks) {
    if (srcFilter.length && !srcFilter.includes(c.source)) continue;
    if (ruleFilter && !(c.ruleRefs || []).some((r) => r.startsWith(ruleFilter))) continue;
    const title = (c.title || '').toLowerCase();
    const head = (c.headingPath || '').toLowerCase();
    const body = (c.text || '').toLowerCase();
    const refs = (c.ruleRefs || []).map((r) => r.toLowerCase());
    let s = 0;
    const hits = [];
    for (const t of terms) {
      let local = 0;
      if (refs.includes(t)) local += 9;
      if (title.includes(t)) local += 4;
      if (head.includes(t)) local += 2;
      const c2 = countOf(body, t);
      if (c2) local += Math.min(3, c2) * 0.8;
      if (local > 0) {
        s += local;
        hits.push(t);
      }
    }
    if (hintSrc.has(c.source)) s += 1.6 * hintSrc.get(c.source);
    if (q && (title.includes(q.toLowerCase()) || head.includes(q.toLowerCase()))) s += 6;
    if (s <= 0) continue;
    scored.push({ ...c, score: Number(s.toFixed(2)), hits: hits.slice(0, 8) });
  }
  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const picked = scored.slice(0, limit);
  return {
    ok: true,
    q,
    terms: terms.length,
    total: scored.length,
    kb: { version: k.data.version, chunks: k.data.chunkCount, tokens: k.data.tokens },
    results: picked,
    hint: '引用时写「依据 KB-<分册>-<序号>（<标题>）」；要精确数值（HEX/pt/英寸）请改用 table 读 decision-tables.json。',
  };
}

export function getChunk(cwd, id) {
  const k = load(cwd);
  if (k.error) return { ok: false, error: k.error };
  const want = String(id || '').toUpperCase();
  const c = k.data.chunks.find((x) => x.id === want || x.id.endsWith(want));
  if (!c) return { ok: false, error: '未找到块：' + id, sample: k.data.chunks.slice(0, 3).map((x) => x.id) };
  return { ok: true, chunk: c };
}

export function kbStats(cwd) {
  const k = load(cwd);
  if (k.error) return { ok: false, error: k.error };
  const byRule = {};
  for (const c of k.data.chunks) {
    for (const r of c.ruleRefs || []) {
      const fam = r.split('-')[0];
      byRule[fam] = (byRule[fam] || 0) + 1;
    }
  }
  return {
    ok: true,
    version: k.data.version,
    builtAt: k.data.builtAt,
    chunkCount: k.data.chunkCount,
    tokens: k.data.tokens,
    sources: k.data.sources,
    ruleFamilies: byRule,
    tables: k.tables ? Object.keys(k.tables) : [],
  };
}

export function decisionTable(cwd, name) {
  const k = load(cwd);
  if (k.error) return { ok: false, error: k.error };
  if (!k.tables) return { ok: false, error: 'decision-tables.json 缺失' };
  if (!name) return { ok: true, keys: Object.keys(k.tables) };
  const key = String(name);
  if (!(key in k.tables)) return { ok: false, error: '无此表：' + key, keys: Object.keys(k.tables) };
  return { ok: true, table: key, value: k.tables[key] };
}

export function rulesIndex(cwd, prefix) {
  const k = load(cwd);
  if (k.error) return { ok: false, error: k.error };
  const pre = String(prefix || '').toUpperCase();
  const map = new Map();
  for (const c of k.data.chunks) {
    for (const r of c.ruleRefs || []) {
      if (pre && !r.startsWith(pre)) continue;
      if (!map.has(r)) map.set(r, { id: r, chunk: c.id, title: c.title, source: c.source });
    }
  }
  return { ok: true, count: map.size, rules: Array.from(map.values()).sort((a, b) => a.id.localeCompare(b.id)) };
}
