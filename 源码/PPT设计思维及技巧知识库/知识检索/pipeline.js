/**
 * lib/kb/pipeline.js — 知识库的"可迭代入库"层
 *
 * 现状问题：kb.js 里那 232 块是"一次性切出来的"，来源只有 ppt-design-kb 一个目录，
 * 没有来源分级、没有版本、没有复核状态——用的时候无法判断"这条是国标还是模型随口说的"。
 *
 * 这一层只解决四件事：
 * 1. 来源分类（六条渠道，各自的合法性、自动化程度、节奏、产出物、护栏都写死）；
 * 2. 稳定 ID（同一篇文档重切一百次，ID 不变，引用才不会断）；
 * 3. 版本与出处（每条块带 source/url/capturedAt/reviewStatus/confidence，改稿可追溯）；
 * 4. 去重与增量（内容哈希相同就跳过，相同 ID 内容变了就升版本并退回 draft 待复核）。
 *
 * 刻意不做的事：不抓正文全文入库。版权内容只存"标题 + 要点 + 出处链接 + 抓取时间"。
 */

import fsSync from 'node:fs';
import path from 'node:path';

const STORE = ['.asset-studio', 'kb', 'pipeline.json'];

/**
 * 六条知识渠道。legal 不是免责声明，是"这条渠道能存什么"的硬边界：
 * 书籍只能存摘要+页码，网页只能存摘要+链接，平台蒸馏只能存结论。
 */
export const KB_SOURCES = [
  {
    id: 'platform-distill',
    name: '平台答案蒸馏（豆包 / Kimi / 千问 / WorkBuddy）',
    legal: '仅存结论与要点，不存原文；标注平台与提问日期',
    automation: 'semi',
    cadence: 'weekly',
    outputs: ['方法论', '检查清单', '话术模板'],
    guard: '模型幻觉高发：每条必须能被 audit 规则或样张验证，否则标 hypothesis',
  },
  {
    id: 'book-manual',
    name: '书籍 / 手册 / 国标（人工导入）',
    legal: '仅摘要 + 页码引用，不复制正文；登记 ISBN/标准号',
    automation: 'manual',
    cadence: 'monthly',
    outputs: ['规范条款', '术语表', '版式参数'],
    guard: '版权页信息必填，缺来源的块不得进 verified',
  },
  {
    id: 'web-authority',
    name: '权威站点（设计系统 / 政府公开标准）',
    legal: '只抓摘要，遵守 robots；存 citation + url + 抓取时间',
    automation: 'semi',
    cadence: 'monthly',
    outputs: ['可访问性条款', '栅格与字阶', '行业惯例'],
    guard: '同一 url 30 天内不重复抓；失联链接标 stale',
  },
  {
    id: 'open-source-skill',
    name: '开源 PPT 技能 / 工程（PPT Master、PPTAgent、Anthropic skills 等）',
    legal: '只存流程、契约、参数与失败模式，不复制代码、模板素材与文案；记录仓库与许可证',
    automation: 'semi',
    cadence: 'weekly',
    outputs: ['生产流程', '质量闸门', '导出契约'],
    guard: '必须标注仓库、许可证与证据等级；未读到正文的只能标 declared',
  },
  {
    id: 'mcp-toolchain',
    name: 'MCP 服务与工具链（office-powerpoint-mcp-server、ppt-mcp 等）',
    legal: '只存工具能力、参数边界与失败模式，不复制实现代码',
    automation: 'semi',
    cadence: 'monthly',
    outputs: ['工具清单', '调用约束', '校验步骤'],
    guard: '必须记录工具版本；未实测的能力标 declared，不得当作已验证',
  },
  {
    id: 'template-reverse',
    name: '现成模板反向学习',
    legal: '只提炼结构与参数（栅格/字号/间距/配色比例），不复制素材与文案',
    automation: 'auto',
    cadence: 'weekly',
    outputs: ['版式骨架', '配色比例', '元素预算'],
    guard: '单模板不出规则，≥5 个样本才归纳；样本来源需可追溯',
  },
  {
    id: 'model-synth',
    name: '模型合成规则（约束 / 校验条件）',
    legal: '无外部版权；由本插件生成',
    automation: 'auto',
    cadence: 'on-release',
    outputs: ['校验规则', '错误码', '阈值'],
    guard: '必须写成可执行断言（能进 validate/audit），否则只是意见',
  },
  {
    id: 'user-feedback',
    name: '用户改稿回归',
    legal: '需用户授权；只存"改了什么"的差异，不存客户原文',
    automation: 'auto',
    cadence: 'per-session',
    outputs: ['偏好权重', '避坑案例', '行业特例'],
    guard: '必须成对（before/after），单条差评不进知识库',
  },
];

/** 12 个知识域：检索与统计的最小单位，不再用"综合"这种大口袋。 */
export const KB_DOMAINS = [
  { id: 'layout', name: '版式与栅格', desc: '栏宽、边距、对齐、留白、版式骨架' },
  { id: 'typography', name: '字体与字阶', desc: '字号层级、行高、字距、中英混排' },
  { id: 'color', name: '配色与对比', desc: '角色色、对比度、深浅层次' },
  { id: 'imagery', name: '图像与插画', desc: '选图、裁切、蒙版、图文关系' },
  { id: 'chart', name: '图表与数据', desc: '图表选型、坐标轴、标注、结论条' },
  { id: 'motion', name: '动效与切换', desc: '入场、强调、转场、节奏' },
  { id: 'narrative', name: '叙事结构', desc: '大纲、页序、一页一结论' },
  { id: 'industry', name: '行业规范', desc: '政务/警务/医疗/教育等语境约束' },
  { id: 'accessibility', name: '可访问性', desc: '对比度、字号下限、色盲友好' },
  { id: 'delivery', name: '交付与兼容', desc: 'pptx 可编辑性、字体回退、放映环境' },
  { id: 'tooling', name: '工具链', desc: '渲染器、导出、批处理' },
  { id: 'review', name: '评审与验收', desc: '质量闸门、验收清单、返工标准' },
];

const DOMAIN_IDS = KB_DOMAINS.map((d) => d.id);

/* ------------------------------------------------------------------ 文本处理 */

const nowIso = () => new Date().toISOString();
export function hash36(s) {
  let h = 2166136261;
  const str = String(s);
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).padStart(7, '0');
}
const norm = (s) => String(s || '').replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();

/** 按标题切，再按段落合并到 maxChars；返回 [{headingPath, text}]。 */
export function chunkMarkdown(md, { maxChars = 900 } = {}) {
  const lines = norm(md).split('\n');
  const chunks = [];
  let stack = [];
  let buf = [];
  const flush = () => {
    if (!buf.length) return;
    let cur = '';
    for (const para of buf) {
      if (!para) continue;
      if (cur && cur.length + para.length + 1 > maxChars) {
        chunks.push({ headingPath: stack.filter(Boolean).join(' > '), text: cur.trim() });
        cur = para;
      } else {
        cur = cur ? cur + '\n' + para : para;
      }
    }
    if (cur.trim()) chunks.push({ headingPath: stack.filter(Boolean).join(' > '), text: cur.trim() });
    buf = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      flush();
      const level = h[1].length;
      stack = stack.slice(0, level - 1);
      stack[level - 1] = h[2].trim();
      continue;
    }
    if (!line.trim()) {
      flush();
      continue;
    }
    buf.push(line.trim());
  }
  flush();
  return chunks.filter((c) => c.text.length >= 20);
}

/** 关键词 → 域 + 标签。规则可读、可改，不用模型，避免"分类漂移"。 */
const DOMAIN_HINTS = {
  layout: ['栅格', '边距', '留白', '对齐', '栏', '版式', '布局', 'grid', 'margin', 'whitespace'],
  typography: ['字号', '字阶', '行高', '字距', '字体', '中英混排', 'type', 'font', 'baseline'],
  color: ['配色', '对比度', '色相', '明度', '强调色', 'palette', 'contrast', 'color'],
  imagery: ['图片', '插画', '裁切', '蒙版', '选图', 'image', 'photo', 'crop', 'mask'],
  chart: ['图表', '柱状', '折线', '坐标轴', '图例', 'chart', 'axis', 'legend'],
  motion: ['动效', '切换', '过渡', '入场', 'animation', 'transition', 'easing'],
  narrative: ['大纲', '结论', '叙事', '页序', 'storyline', 'outline'],
  industry: ['政务', '警务', '公安', '医疗', '教育', '金融', '行业'],
  accessibility: ['可访问', '无障碍', '色盲', '对比', 'accessibility', 'wcag'],
  delivery: ['导出', 'pptx', '字体嵌入', '兼容', '放映', 'export'],
  tooling: ['渲染', '引擎', '脚本', '批处理', 'render', 'pipeline'],
  review: ['评审', '验收', '质检', '返工', 'audit', 'review'],
};

export function classify(text) {
  const t = String(text || '').toLowerCase();
  const scores = {};
  for (const d of DOMAIN_IDS) {
    scores[d] = 0;
    for (const kw of DOMAIN_HINTS[d] || []) if (t.includes(kw.toLowerCase())) scores[d] += 1;
  }
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  const tags = [];
  for (const [d, n] of Object.entries(scores)) if (n > 0) tags.push(d);
  return { domain: best && best[1] > 0 ? best[0] : 'layout', scores, tags };
}

/** 稳定 ID：域 + 标题路径哈希。同一文档重切不会变，改标题会变（需人工确认是"新条目"）。 */
export function stableId(domain, sourceId, titlePath) {
  return 'KB-' + domain.slice(0, 4).toUpperCase() + '-' + hash36(sourceId + '|' + titlePath);
}

/* ------------------------------------------------------------------ 存储 */

const emptyStore = () => ({ schema: 'kb-pipeline/1', updatedAt: '', blocks: [], ledger: [], sources: {} });

export function readStore(cwd) {
  try {
    return JSON.parse(fsSync.readFileSync(path.join(cwd, ...STORE), 'utf8'));
  } catch {
    return emptyStore();
  }
}

export function writeStore(cwd, store) {
  const p = path.join(cwd, ...STORE);
  fsSync.mkdirSync(path.dirname(p), { recursive: true });
  store.updatedAt = nowIso();
  fsSync.writeFileSync(p, JSON.stringify(store, null, 2), 'utf8');
  return p;
}

/* ------------------------------------------------------------------ 入库 */

/**
 * 入库：切块 → 分类 → 去重 → 版本比对。
 * 内容哈希没变直接 skip；变了则 version+1，并强制回到 draft（必须重新复核）。
 */
export function ingest({ cwd, docs = [], source = 'book-manual', domain = '', dry = false } = {}) {
  const src = KB_SOURCES.find((s) => s.id === source);
  if (!src) throw new Error('unknown-source:' + source);
  if (domain && !DOMAIN_IDS.includes(domain)) throw new Error('unknown-domain:' + domain);

  const store = readStore(cwd);
  const byId = new Map(store.blocks.map((b) => [b.id, b]));
  // 去重键：同一段落在"合集"和"分册"里各出现一次时（id 不同），只保留一条，避免检索命中两条一样的块。
  const dedupeKey = (b) => norm(b.headingPath || b.title) + '|' + (b.contentHash || '');
  const seenKey = new Set(store.blocks.map(dedupeKey));
  const result = { source, added: 0, updated: 0, skipped: 0, duplicates: 0, blocks: [], docCount: docs.length, domains: {} };

  // 先处理分册、后处理合集：同一个章节在两边都有时，保留分册（更细的出处），不留下"合集第 N 节"这种含糊来源。
  const ordered = [...docs].sort((a, b) => String(b.path || '').split(/[\\/]/).length - String(a.path || '').split(/[\\/]/).length);
  for (const doc of ordered) {
    const baseTitle = doc.title || doc.path || 'untitled';
    // 同一篇文档里，同名标题可能被切成多块（长章节按 maxChars 拆），必须带块序号，否则后块会覆盖前块
    const docKey = hash36(doc.path || doc.url || baseTitle);
    const seen = new Map();
    const chunks = chunkMarkdown(doc.text || '');
    for (const c of chunks) {
      const hkey = docKey + '@' + baseTitle + ' > ' + c.headingPath;
      const n = (seen.get(hkey) || 0) + 1;
      seen.set(hkey, n);
      const guess = classify(c.headingPath + '\n' + c.text);
      const dom = domain || guess.domain;
      const titlePath = baseTitle + (c.headingPath ? ' > ' + c.headingPath : '') + '#' + n;
      const id = stableId(dom, src.id, titlePath);
      const contentHash = hash36(norm(c.text));
      const dkey = norm(c.headingPath || baseTitle) + '|' + contentHash;
      if (seenKey.has(dkey)) {
        // 已在库（或本轮前一篇文档）里有同一段正文：跳过，保证二次入库幂等
        result.duplicates += 1;
        continue;
      }
      seenKey.add(dkey);
      const prev = byId.get(id);
      const record = {
        id,
        domain: dom,
        title: baseTitle,
        headingPath: c.headingPath,
        text: c.text,
        chars: c.text.length,
        contentHash,
        tags: [...new Set([dom, ...guess.tags])].slice(0, 6),
        source: src.id,
        sourceName: src.name,
        url: doc.url || '',
        docPath: doc.path || '',
        capturedAt: doc.capturedAt || nowIso(),
        // 置信度是"来源可信 + 是否被复核"的函数，不是模型自评
        confidence: src.automation === 'auto' ? 0.7 : src.automation === 'semi' ? 0.6 : 0.55,
        reviewStatus: doc.reviewStatus || 'draft',
        version: 1,
        prevHash: '',
      };
      if (prev && prev.contentHash === contentHash) {
        result.skipped += 1;
        continue;
      }
      if (prev) {
        record.version = (prev.version || 1) + 1;
        record.prevHash = prev.contentHash;
        record.reviewStatus = 'draft';
        record.firstSeenAt = prev.firstSeenAt || store.blocks.find((b) => b.id === id)?.capturedAt;
        result.updated += 1;
      } else {
        record.firstSeenAt = record.capturedAt;
        result.added += 1;
      }
      byId.set(id, record);
      result.blocks.push(record);
      result.domains[dom] = (result.domains[dom] || 0) + 1;
    }
  }

  if (!dry) {
    store.blocks = [...byId.values()];
    // 跨文档去重：同一段落可能同时出现在"配色规则"与"色彩系统"两篇里（id 不同、正文相同），
    // 检索时会出现两条一模一样的块。以 contentHash 为唯一事实，保留版本最高、其次最新入库的那条。
    const keep = new Map();
    for (const b of store.blocks) {
      // key 必须带 headingPath：只有标题没有正文的块 contentHash 全都相同，只按 contentHash 去重会把它们并成一条
      const k = norm(b.headingPath || b.title) + '|' + (b.contentHash || b.id);
      const prevB = keep.get(k);
      if (!prevB
        || (b.version || 1) > (prevB.version || 1)
        || ((b.version || 1) === (prevB.version || 1) && String(b.firstSeenAt || '') > String(prevB.firstSeenAt || ''))) {
        keep.set(k, b);
      }
    }
    result.pruned = store.blocks.length - keep.size;
    store.blocks = [...keep.values()];
    store.ledger.push({
      at: nowIso(),
      source: src.id,
      docs: ordered.length,
      added: result.added,
      updated: result.updated,
      skipped: result.skipped,
      domains: result.domains,
    });
    store.ledger = store.ledger.slice(-60);
    store.sources[src.id] = {
      ...(store.sources[src.id] || {}),
      lastRunAt: nowIso(),
      lastAdded: result.added,
      lastUpdated: result.updated,
      totalBlocks: store.blocks.filter((b) => b.source === src.id).length,
    };
    writeStore(cwd, store);
  }
  return result;
}

/** 复核：把块从 draft 提到 verified（或反向标 deprecated），并写台账。 */
export function reviewBlock({ cwd, id, status, note = '' }) {
  if (!['draft', 'verified', 'deprecated'].includes(status)) throw new Error('bad-status');
  const store = readStore(cwd);
  const b = store.blocks.find((x) => x.id === id);
  if (!b) return { ok: false, reason: 'not-found' };
  b.reviewStatus = status;
  b.confidence = status === 'verified' ? Math.min(0.95, b.confidence + 0.25) : status === 'deprecated' ? 0.1 : b.confidence;
  b.reviewNote = note;
  b.reviewedAt = nowIso();
  store.ledger.push({ at: nowIso(), action: 'review', id, status, note });
  writeStore(cwd, store);
  return { ok: true, block: b };
}

/* ------------------------------------------------------------------ 检索 */

const tok = (s) => {
  const out = new Set();
  const str = String(s || '').toLowerCase();
  for (const w of str.match(/[a-z0-9]{2,}/g) || []) out.add(w);
  const cjk = str.match(/[\u4e00-\u9fa5]/g) || [];
  for (let i = 0; i < cjk.length - 1; i += 1) out.add(cjk[i] + cjk[i + 1]);
  return [...out];
};

export function searchKB2({ cwd, query = '', domain = '', limit = 6, onlyVerified = false } = {}) {
  const store = readStore(cwd);
  const q = tok(query);
  if (!q.length) return { query, total: 0, hits: [] };
  const hits = [];
  for (const b of store.blocks) {
    if (domain && b.domain !== domain) continue;
    if (onlyVerified && b.reviewStatus !== 'verified') continue;
    const title = b.title + ' ' + b.headingPath;
    const tags = (b.tags || []).join(' ');
    let s = 0;
    for (const t of q) {
      if (title.toLowerCase().includes(t)) s += 3;
      if (tags.toLowerCase().includes(t)) s += 2;
      if (b.text.toLowerCase().includes(t)) s += 1;
    }
    if (!s) continue;
    s = s / Math.sqrt(Math.max(40, b.chars)) + (b.reviewStatus === 'verified' ? 0.2 : 0);
    hits.push({ id: b.id, domain: b.domain, title: b.headingPath || b.title, snippet: b.text.slice(0, 160).replace(/\n/g, ' '), source: b.source, reviewStatus: b.reviewStatus, version: b.version, score: Math.round(s * 100) / 100 });
  }
  hits.sort((a, b) => b.score - a.score);
  return { query, total: hits.length, hits: hits.slice(0, limit) };
}

export function kbStats(cwd) {
  const store = readStore(cwd);
  const byDomain = {};
  const byStatus = {};
  const bySource = {};
  let chars = 0;
  for (const b of store.blocks) {
    byDomain[b.domain] = (byDomain[b.domain] || 0) + 1;
    byStatus[b.reviewStatus] = (byStatus[b.reviewStatus] || 0) + 1;
    bySource[b.source] = (bySource[b.source] || 0) + 1;
    chars += b.chars || 0;
  }
  return {
    schema: store.schema,
    blocks: store.blocks.length,
    chars,
    byDomain,
    byStatus,
    bySource,
    domainsDeclared: KB_DOMAINS.length,
    sourcesDeclared: KB_SOURCES.length,
    sourceRuns: store.sources,
    ledger: store.ledger.slice(-6),
    updatedAt: store.updatedAt,
  };
}

/* ------------------------------------------------------------------ 目录导入 */

const TEXT_EXT = new Set(['.md', '.markdown', '.txt']);
export function collectDocs(dir, { source = 'manual', maxFiles = 200 } = {}) {
  const out = [];
  const walk = (d) => {
    if (out.length >= maxFiles) return;
    let names = [];
    try {
      names = fsSync.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const n of names) {
      if (out.length >= maxFiles) return;
      const p = path.join(d, n.name);
      if (n.isDirectory()) {
        if (n.name.startsWith('.') || n.name === 'node_modules') continue;
        walk(p);
      } else if (TEXT_EXT.has(path.extname(n.name).toLowerCase())) {
        try {
          out.push({ title: path.basename(n.name, path.extname(n.name)), path: p, text: fsSync.readFileSync(p, 'utf8'), source, capturedAt: nowIso() });
        } catch {
          /* 单文件读失败不影响整批 */
        }
      }
    }
  };
  walk(dir);
  return out;
}
