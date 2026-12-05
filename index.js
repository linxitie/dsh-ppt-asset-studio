/**
 * 素材工坊 · 宿主侧
 *
 * 设计约束（来自插件方案 v2）：
 * 1. 模型只产「结构」，不产「像素」——这里所有视觉都由 源码/渲染层/基础绘图/compose.js 确定性合成，同一提示词永远得到同一份设计。
 * 2. 一次调用就要产出「一整套」四页素材：封面 / 章节 / 内容 / 数据，风格与配色共享，避免四张各做各的。
 * 3. 面板（client.js）只读 .asset-studio/latest.json 一个文件，因此预览链路不依赖任何 host→client 推送。
 * 4. 学到的东西必须落盘（style-cards.json），下次同义提示词直接命中，形成"记忆→模仿→触类旁通"。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { CARDS, findCard, pickPalette, FONT_STACKS } from './源码/审美层/风格与卡片/cards.js';
import { synthCard, detectFamily, analyzeBrief, paletteFromBrief } from './源码/审美层/风格与卡片/stylegen.js';
import { ARCHETYPE_IDS, mulberry32, hashString } from './源码/渲染层/基础绘图/compose.js';
import { composeSetAuto, composePhotoSchemeAuto } from './源码/PPT整体框架设计层/编排/engine.js';
import { loadIndex, queryMedia, composePhoto, toDataUri, photoIntent, pickReferences } from './源码/素材背景池/媒体与净化/media.js';
import { ensurePhotos, providerStatus, search as searchPhotos, fetchPhoto, KIT_QUERIES, describeQuality } from './源码/素材背景池/图库接入/sources.js';
import { resolveKey as resolvePexafyKey, readConfig as readPexafyConfig, writeConfig as writePexafyConfig } from './源码/素材背景池/图库接入/pexafy.js';
import { harvest, readLedger as readHarvestLedger, planBudget } from './源码/素材背景池/囤货与矢量/harvest.js';
import { harvestVectors, readVectorIndex, KIT_VECTORS } from './源码/素材背景池/囤货与矢量/vectors.js';
import { composeFrames, composePoster, POSTER_RATIOS } from './源码/渲染层/实拍与场景/scenes.js';
import { composeIsoFrames } from './源码/渲染层/实拍与场景/iso.js';
import { cleanImage, cleanManifest, cleanDirectory, cleanLegacy } from './源码/素材背景池/媒体与净化/textclean.js';
import { composeIsoScene, ISO_COMPONENTS, ISO_PRESETS, ISO_SCENE_PRESETS, ISO_SCENE_DEMO, validateIsoScene } from './源码/渲染层/实拍与场景/isodsl.js';
import { composePolice, POLICE_SETS } from './源码/渲染层/警务版式/police4.js';
import { pickPolicePhotos } from './源码/渲染层/警务版式/policepick.js';
import { composePolice5, POLICE5_SETS, buildSvg, toPptxSpec } from './源码/渲染层/警务版式/police5.js';
import { execFileSync } from 'node:child_process';
import { renderPng, renderGif } from './源码/渲染层/三维与栅格/raster.js';
import { extractText, buildPptx } from './源码/导出交付层/pptx.js';
import { ensureGifs, readGifIndex, gifDataUri, describeGif, GIF_SOURCES, refreshGifCatalog, GIF_KIT_TAGS } from './源码/素材背景池/囤货与矢量/gifs.js';
import { motionPicture } from './源码/渲染层/矢量版式/v3motion.js';
import { planDeck, extractTopic } from './源码/PPT设计思维及技巧知识库/知识内核/planner.js';
import { auditDeck } from './源码/PPT设计思维及技巧知识库/知识内核/auditor.js';
import { gateReport } from './源码/PPT设计思维及技巧知识库/知识内核/mindset.js';
import { SCENES, STRUCTURES, RULES, ELEMENTS, GRID } from './源码/PPT设计思维及技巧知识库/知识内核/knowledge.js';
import { renderPlanPage } from './源码/PPT设计思维及技巧知识库/知识内核/render.js';
import { queryKB, getChunk, kbStats, decisionTable, rulesIndex, kbReady } from './源码/PPT设计思维及技巧知识库/知识检索/kb.js';
import { restoreScene } from './源码/渲染层/实拍与场景/scene.js';
import { outlineGroup } from './源码/PPT整体框架设计层/大纲与版式/outline.js';
import { render3D, THREE_D_PALETTES } from './源码/渲染层/三维与栅格/threed.js';
import { NETSEC_OUTLINE, buildSchemes, writeLatest, saveOutline, loadOutline, outlineMarkdown, attachPhotos } from './源码/PPT整体框架设计层/大纲与版式/workflow.js';
import { CN_SLOTS, CN_CAVEAT, harvestCnPool, readCnIndex } from './源码/素材背景池/图库接入/cnpool.js';
import { renderPage as renderWfPage, setVariant as setWfVariant } from './源码/PPT整体框架设计层/大纲与版式/wfstyle.js';
import { buildPolyPptx } from './源码/导出交付层/pptxpoly.js';
import { composeAutoDeck, exportAutoDeck, parseBrief } from './源码/PPT整体框架设计层/编排/autoflow.js';
import { capabilityReport } from './源码/PPT整体框架设计层/编排/caps.js';
import { buildRegistry, writeRegistry, readRegistry, queryAssets, pickForSlot, assetStats, TAG_SCHEMA } from './源码/PPT整体框架设计层/编排/registry.js';
import { buildDeckScripts, buildPageScript, validatePageScript, PAGE_TYPES } from './源码/PPT整体框架设计层/大纲与版式/designscript.js';
import { renderScriptPage } from './源码/PPT设计思维及技巧知识库/设计脚本/script.js';
import { ingest as kbIngest, kbStats as kbPipeStats, searchKB2, collectDocs as kbCollectDocs, reviewBlock as kbReview, KB_SOURCES, KB_DOMAINS } from './源码/PPT设计思维及技巧知识库/知识检索/pipeline.js';
import { queryTemplatePool, templatePoolStats } from './源码/素材背景池/囤货与矢量/templatepool.js';
import { planDeckImages, planMarkdown } from './源码/PPT整体框架设计层/大纲与版式/imageplan.js';
import { searchImageBrief, imagePoolStats } from './源码/素材背景池/图库接入/imagepool.js';
import { splitPhotoPage, fullPhotoPage, bandPhotoPage } from './源码/渲染层/实拍与场景/imagelayout.js';
import { planDeckShapes, planShapePage, shapePlanMarkdown } from './源码/PPT整体框架设计层/大纲与版式/shapeplan.js';
import { renderShapePage, shapePageToText } from './源码/渲染层/矢量版式/shapelayout.js';
import { searchShapes, shapeQueriesFor, localShapeCatalog, localShapeMatches, readShapeCache, SHAPE_ICON_SOURCES } from './源码/素材背景池/囤货与矢量/shapesearch.js';
import { SHAPE_FAMILIES, SHAPE_RECIPES, SHAPE_EFFECTS, SHAPE_OPS, SHAPE_GEOMETRY, SHAPE_SCORING } from './源码/审美层/主题配方/shapekb.js';
import { TYPE_GEOMETRY, TYPE_FONTS, TYPE_SCENES, TYPE_ROLES, TYPE_METHODS, TYPE_SCALES, TYPE_THEMES, TYPE_PAGE_ROLES, TYPE_CHECKS, searchTypeRecipes, describeTypePlan } from './源码/审美层/主题配方/typographykb.js';
import { planDeckTypes, typePlanMarkdown } from './源码/PPT整体框架设计层/大纲与版式/typographyplan.js';
import { renderTypePage, typePageToText } from './源码/渲染层/矢量版式/typelayout.js';
import { ICON_ROLES, ICON_FAMILIES, ICON_SCENES, ICON_SCALES, ICON_GEOMETRY, ICON_SEMANTICS } from './源码/审美层/主题配方/iconkb.js';
import { planIconDeck, iconPlanMarkdown } from './源码/PPT整体框架设计层/大纲与版式/iconplan.js';
import { renderIconPage, iconPageToText, auditIconRender, ICON_THEMES } from './源码/渲染层/矢量版式/iconlayout.js';
import { searchIcons, fetchIconPack, iconCacheStats } from './源码/素材背景池/囤货与矢量/iconsource.js';
import { CHART_RELATIONS, CHART_FAMILIES, CHART_SCENES, CHART_THEMES, CHART_RULES, NO_CHART_REASONS } from './源码/审美层/主题配方/chartkb.js';
import { planChartDeck, planChartPage, chartPlanMarkdown, CHART_DEMO } from './源码/PPT整体框架设计层/大纲与版式/chartplan.js';
import { renderChartPage, chartNativeSpec, auditChartRender } from './源码/渲染层/矢量版式/chartlayout.js';
import { planAnimation, attachAnimation, auditAnimation, animationMarkdown } from './源码/PPT设计思维及技巧知识库/动画层/animationplan.js';
import { SCENE_RULES, MOTION_LEVELS, EFFECTS, TRANSITIONS, RECIPES, NO_ANIMATION, BLACKLIST, inferScene } from './源码/PPT设计思维及技巧知识库/动画层/animationkb.js';
import { fileURLToPath } from 'node:url';
import { buildDiagram } from './源码/图表连接层/布局引擎.js';
import { renderDiagramSvg } from './源码/图表连接层/矢量渲染.js';
import { diagramToDrawio, writeDrawio, exportDrawioFile, findDrawio } from './源码/图表连接层/drawio适配器.js';
import { diagramToXmind, writeXmind, readXmind, openXmind, findXmind } from './源码/图表连接层/xmind适配器.js';
import { DIAGRAM_TYPES, diagramTypeName } from './源码/图表连接层/图表规格.js';

export const name = 'ppt-asset-studio';
export const inject = ['tools'];

const STATE_DIR = '.asset-studio';

/**
 * 设计记忆库：一行一条 JSONL，字段刻意保持扁平，方便后面做检索、聚类、提示词库。
 * 为什么不用 latest.json：那是"当前一次运行"的状态，会被覆盖；记忆必须 append-only。
 */
function rememberStyle(cwd, entry) {
  const dir = path.join(cwd, STATE_DIR, 'library');
  fs.mkdirSync(dir, { recursive: true });
  const line = JSON.stringify({ at: new Date().toISOString(), ...entry });
  fs.appendFileSync(path.join(dir, 'style-memory.jsonl'), line + '\n', 'utf8');
}
const PKG_ROOT = path.dirname(fileURLToPath(import.meta.url));
const PAGES_DEFAULT = ['cover', 'section', 'content', 'data'];

/* ---------------------------------------------------------------- 工具函数 */

/** 输出里一律用相对工作区的正斜杠路径：Windows 反斜杠在 JSON 里要转义，面板也不好显示。 */
function relPath(cwd, f) {
  return path.relative(cwd, f).split(path.sep).join('/');
}

function workspaceOf(exec) {
  return exec?.agent?.session?.header?.cwd ?? process.cwd();
}

/** 最近一次「逐形状可编辑」产出的目录（.asset-studio/editable/run-*）。 */
function latestEditableRun(cwd) {
  const dir = path.join(cwd, STATE_DIR, 'editable');
  if (!fs.existsSync(dir)) return '';
  const runs = fs.readdirSync(dir)
    .filter((n) => n.startsWith('run-'))
    .map((n) => ({ n, t: fs.statSync(path.join(dir, n)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  return runs.length ? path.join(dir, runs[0].n) : '';
}

function paths(cwd) {
  const root = path.join(cwd, STATE_DIR);
  return {
    root,
    assets: path.join(root, 'assets'),
    latest: path.join(root, 'latest.json'),
    runs: path.join(root, 'runs.jsonl'),
    library: path.join(root, 'library'),
    cards: path.join(root, 'library', 'style-cards.json'),
  };
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

/** 学到的卡片：宁可丢一条坏数据，也不能让整次合成失败 */
function loadLearned(p) {
  const list = readJson(p.cards, []);
  return Array.isArray(list) ? list.filter((c) => c && c.id && c.palettes?.length) : [];
}

function slug(s) {
  return String(s || 'asset')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'asset';
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/* --------------------------------------------------------- 配色推导（学习） */

function toRgb(hex) {
  const h = String(hex || '').replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v.slice(0, 6), 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [128, 128, 128];
}

function toHex(rgb) {
  return `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function mix(a, b, t) {
  const A = toRgb(a);
  const B = toRgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}

function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function saturation(hex) {
  const [r, g, b] = toRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

/**
 * 把用户给的几个色号补全成一整套可用配色。
 * 规则先于自由发挥：暗底取最暗色，强调色取饱和度最高者，正文色按底色明暗二选一。
 */
function paletteFromHexes(hexes, name = '自定配色') {
  const clean = (hexes || []).map((h) => (String(h).startsWith('#') ? String(h) : `#${h}`)).filter((h) => /^#[0-9a-fA-F]{6}$/.test(h));
  const base = clean.length ? clean : ['#101828', '#344054', '#D0D5DD', '#F9FAFB'];
  const byLum = [...base].sort((a, b) => luminance(a) - luminance(b));
  const bg0 = byLum[0];
  const dark = luminance(bg0) < 0.32;
  // 强调色要"看起来彩色"，而不是数值饱和：近黑/近白的高饱和值没有视觉当量，用 饱和度×明度 排序
  const vivid = (hex) => {
    const v = Math.max(...toRgb(hex)) / 255;
    return saturation(hex) * v * (luminance(hex) > 0.92 ? 0.2 : 1);
  };
  const byVivid = base.filter((hex) => hex !== bg0).sort((a, b) => vivid(b) - vivid(a));
  const acc = byVivid[0] ?? (dark ? '#4FC3F7' : '#2563EB');
  const acc2 = byVivid[1] ?? mix(acc, dark ? '#FFFFFF' : '#000000', 0.35);
  const mid = byLum[Math.min(1, byLum.length - 1)];
  return {
    id: slug(name),
    name,
    bg0,
    bg1: mix(bg0, mid, dark ? 0.42 : 0.12),
    bg2: dark ? mix(bg0, mid, 0.72) : mix(bg0, mid, 0.28),
    ink: dark ? '#F2F6FA' : '#14161A',
    sub: dark ? mix('#F2F6FA', bg0, 0.42) : mix('#14161A', bg0, 0.42),
    acc,
    acc2: acc2 === acc ? mix(acc, '#FFFFFF', 0.4) : acc2,
    glow: mix(acc, '#FFFFFF', 0.35),
  };
}

/* ------------------------------------------------------- 学习：描述 → 风格卡 */

const FAMILY_HINTS = [
  { id: 'hongqi', hit: ['党建', '政务', '党政', '红色', '全会', '国徽', '红旗', 'report', 'gov'] },
  { id: 'keji', hit: ['科技', '数字', '信息', '架构', '数据', '智能', 'ai', '互联网', '平台', '云'] },
  { id: 'qingxin', hit: ['清新', '蓝白', '浅色', '清爽', '医疗', '教育', '校园'] },
  { id: 'xueshu', hit: ['学术', '论文', '研究', '答辩', '期刊', '科研'] },
  { id: 'shangwu', hit: ['商务', '汇报', '年度', '金融', '企业', '总结', '投资'] },
  { id: 'fenbi', hit: ['白板', '手绘', '马克笔', '便签', '教学', '课堂', '涂鸦'] },
  { id: 'cyber', hit: ['赛博', '霓虹', '未来', '暗黑', '故障', 'punk', '光效'] },
  { id: 'guochao', hit: ['国潮', '东方', '水墨', '山水', '中式', '宋', '禅'] },
  { id: 'jiaoyu', hit: ['水彩', '插画', '温暖', '绘本', '手账', '亲子', '花卉'] },
];

function guessFamily(desc) {
  const q = String(desc || '').toLowerCase();
  let best = 'shangwu';
  let score = 0;
  for (const f of FAMILY_HINTS) {
    const s = f.hit.reduce((acc, k) => (q.includes(k) ? acc + k.length : acc), 0);
    if (s > score) {
      score = s;
      best = f.id;
    }
  }
  return best;
}

function learnCard({ name, description, keywords, palette, family, font }) {
  const base = CARDS.find((c) => c.id === guessFamily(`${description} ${name} ${(keywords || []).join(' ')}`)) ?? CARDS[0];
  const pal = paletteFromHexes(palette, name || '自定配色');
  const dark = luminance(pal.bg0) < 0.32;
  const learned = {
    ...base,
    id: `learned-${slug(name)}`,
    name: name || '学习风格',
    family: family || base.family,
    mood: (description || base.mood).slice(0, 40),
    keywords: Array.from(new Set([...(keywords || []), name, ...(description || '').split(/[，。,\s]+/).filter((w) => w.length >= 2).slice(0, 8)].filter(Boolean))),
    bg: { kind: dark ? base.bg.kind : base.bg.kind === 'deep-space' ? 'light-wash' : base.bg.kind, dark },
    type: { head: font || base.type.head, body: font || base.type.body, weight: base.type.weight, tracking: base.type.tracking },
    palettes: [pal, ...(base.palettes || []).slice(0, 2)],
    copy: { ...base.copy, ...(name ? { title: name } : {}) },
    learnedAt: new Date().toISOString(),
    learnedFrom: description || '',
    origin: 'learned',
  };
  return learned;
}

/* --------------------------------------------------------------- 输出整理 */

function brief(card, schemes) {
  return {
    style: { id: card.id, name: card.name, family: card.family, mood: card.mood },
    palette: schemes[0] ? { id: schemes[0].paletteId, name: schemes[0].paletteName } : null,
    pages: schemes.map((s) => ({ id: s.id, archetype: s.archetype, archetypeName: s.archetypeName, paletteName: s.paletteName })),
  };
}

function persistRun(cwd, { prompt, card, schemes, archetypes, seed, texts, briefInfo, material }) {
  const p = paths(cwd);
  ensureDir(p.assets);
  ensureDir(p.library);
  const runId = `${stamp()}-${slug(card.id)}`;
  const dir = path.join(p.assets, runId);
  ensureDir(dir);

  const files = {};
  for (const s of schemes) {
    const file = path.join(dir, `${s.archetype}.svg`);
    fs.writeFileSync(file, s.svg, 'utf8');
    files[s.id] = path.relative(cwd, file).split(path.sep).join('/');
  }

  const manifest = {
    runId,
    brief: briefInfo ?? null,
    material: material ?? 'auto',
    createdAt: new Date().toISOString(),
    cwd,
    prompt: prompt || '',
    seed,
    archetypes,
    texts: texts || null,
    style: brief(card, schemes).style,
    palette: brief(card, schemes).palette,
    schemes: schemes.map((s) => ({
      ...s,
      file: files[s.id],
    })),
  };

  fs.writeFileSync(p.latest, JSON.stringify(manifest), 'utf8');
  try {
    fs.appendFileSync(
      p.runs,
      `${JSON.stringify({
        runId,
        createdAt: manifest.createdAt,
        prompt: manifest.prompt,
        styleId: card.id,
        styleName: card.name,
        archetypes,
        schemes: manifest.schemes.map((s) => ({ id: s.id, file: s.file })),
      })}\n`,
      'utf8',
    );
  } catch {
    /* 记忆失败不应影响本次产出 */
  }
  return manifest;
}

/* -------------------------------------------------------------------- 工具 */

const textOverrides = (args) => {
  const out = {};
  for (const k of ['eyebrow', 'title', 'subtitle', 'section', 'sectionNo', 'closing', 'closingSub', 'presenter', 'date', 'footer']) {
    if (typeof args[k] === 'string' && args[k].trim()) out[k] = args[k].trim();
  }
  if (Array.isArray(args.items) && args.items.length) out.items = args.items.slice(0, 6).map(String);
  // 数据页的真实数值：不给就用版式内置示例，给了就必须原样进图
  if (Array.isArray(args.metrics) && args.metrics.length) {
    out.metrics = args.metrics.slice(0, 3).map((m) => ({
      value: String(m?.value ?? m?.[0] ?? ''),
      label: String(m?.label ?? m?.[1] ?? ''),
    }));
  }
  if (args.donut && Number.isFinite(Number(args.donut.value))) {
    out.donut = { value: Number(args.donut.value), label: String(args.donut.label || '') };
  }
  if (Array.isArray(args.chart) && args.chart.length) {
    out.chart = args.chart.slice(0, 7).map((d) => ({
      label: String(d?.label ?? d?.[0] ?? ''),
      value: Number(d?.value ?? d?.[1] ?? 0),
    }));
  }
  return out;
};

const definition = defineTool({
  name: 'ppt_asset_studio',
  description:
    '生成高质量 PPT 素材模版：一整套四页（封面/章节/内容/数据），可选矢量 SVG、位图 PNG、动图 GIF、竖版海报。内置 24 套风格，含 8 套成稿级 v3 套件（水墨书香 v3-ink / 古典青绿 v3-classic / 小清新 v3-fresh / 水彩教育 v3-water / 波普促销 v3-pop / 美漫 v3-comic / 儿童手绘 v3-cute / 数据流科技 v3-flow）。当用户提到"做 PPT / 幻灯 / 素材 / 模版 / 封面 / 海报 / 汇报材料 / 配图 / 动图"时调用。action=compose 生成并写入 .asset-studio/，右侧栏「素材工坊」面板自动预览；format=svg(默认,最快) / png(位图) / gif(入场动图) / poster(竖版海报) / all；action=learn 把用户描述沉淀成可复用风格卡；action=catalog 查看内置风格；action=runs 回看历史设计记忆；action=police 生成警务科技四套实拍模版（纯色蒙版/渐变蒙版/撕纸画带/动效叠图，每套四页可单独导出）；action=assets 查/建全维度素材注册表（图片/图标/动图/配色/字体/图表/动效/切换，带标签与许可）；action=script 把大纲编译成逐页设计脚本（版式/坐标/字号/配色/动效/选图）并校验；action=kbingest 知识入库与检索（六条来源渠道、12 个知识域、版本与复核状态）；action=iso 用 2.5D 场景 DSL 出矢量背景（可传 nodes/layers/steps 覆盖内容）；action=video 把场景渲成 MP4（可挂音轨）；action=diagram 用同一份 DSL 生成思维导图/架构图/流程图/ER/UML/甘特/泳道/网络拓扑等，可导出 draw.io 可编辑源、.xmind 可编辑脑图，并把 PNG 插进现有 PPT 页。',
  parameters: {
    action: {
      type: 'string',
      required: true,
      description: 'compose=生成素材；learn=学习新风格；catalog=列出风格；references=按风格找参考图；photos=取高清实拍/艺术图并入库（Pexafy 一把 key 打通 9 源 + Pixabay，带质量闸门与许可）；harvest=按剩余额度给八套风格补货（每日可调度）；vectors=补/看矢量图标素材（Iconify）；gifs=补/看动图素材（VibeGIF，带尺寸/帧数/透明通道闸门）；police5=智慧警务四套「逐形状可编辑」版（图片/蒙版/文字都是独立形状，可直接导出 pptx）；verify=把已导出的 pptx 用本机 PowerPoint 逐页渲回 PNG 并与预览比对（证明"看到的"就是"导出的"）；clean=擦除素材上的文字/水印，自动判断该扩散填充还是该拒绝；runs=历史记录',
      enum: ['compose', 'plan', 'audit', 'kb', 'scene', 'outline', 'schemes', 'deck', '3d', 'caps', 'auto', 'learn', 'catalog', 'references', 'photos', 'harvest', 'cnpool', 'vectors', 'gifs', 'police', 'police5', 'verify', 'clean', 'runs', 'assets', 'script', 'kbingest', 'templates', 'iso', 'video', 'diagram', 'image', 'shape', 'type', 'icon', 'chart', 'animation'],
    },
    prompt: { type: 'string', description: '用户原始需求或主题描述，用于匹配风格与生成文案（compose/learn 用）' },
    style: { type: 'string', description: '风格 id / 中文名 / 关键词，如 hongqi、科技、白板、国潮；省略则按 prompt 自动匹配' },
    title: { type: 'string', description: '封面主标题' },
    subtitle: { type: 'string', description: '封面副标题（一句承诺/口号）' },
    eyebrow: { type: 'string', description: '眉标，短标签，如 "TOP-LEVEL DESIGN"' },
    presenter: { type: 'string', description: '汇报人 / 主讲 / 团队' },
    date: { type: 'string', description: '日期或届次，如 2026 或 岁次丙午' },
    items: { type: 'array', items: { type: 'string' }, description: '内容页四个要点（≤6 个）' },
    metrics: {
      type: 'array',
      description: '数据页三个关键指标：{value,label}',
      items: { type: 'object', additionalProperties: false, properties: { value: { type: 'string' }, label: { type: 'string' } } },
    },
    chart: {
      type: 'array',
      description: '数据页柱状图数据：{label,value}（≤7 根）',
      items: { type: 'object', additionalProperties: false, properties: { label: { type: 'string' }, value: { type: 'number' } } },
    },
    donut: {
      type: 'object',
      description: '数据页环形指标：{value,label}，value 为 0-100 的百分比',
      additionalProperties: false,
      properties: { value: { type: 'number' }, label: { type: 'string' } },
    },
    pages: {
      type: 'array',
      items: { type: 'string' },
      description: `要生成的页型组合，可选 ${ARCHETYPE_IDS.join('/')}；默认 cover+section+content+data`,
    },
    schemes: { type: 'number', description: '生成几页方案，默认 4（1-8）' },
    seed: { type: 'number', description: '随机种子；同样的种子+同风格=完全一致的设计' },
    setId: { type: 'string', description: 'police5 用：A=智慧警务·纯色蒙版 / B=渐变蒙版·一张网 / C=GIF+图片·在线警务 / D=纯渐变色·数字底座，all=四套；police 用：A=纯色蒙版·指挥中枢 / B=渐变蒙版·城市夜网 / C=撕纸画带·机房秩序 / D=动效叠图·光流入城，all=四套全出' },
    paletteId: { type: 'string', description: '指定配色 id（如 zhenghong），省略用该风格的第一套配色' },
    material: {
      type: 'string',
      description: '背景材质：auto=按风格自动 / solid=纯色 / gradient=渐变 / texture=纹理（低多边形+图标+磨砂）/ photo=图片（需 photo 参数）',
      enum: ['auto', 'solid', 'gradient', 'texture', 'photo'],
    },
    gradient: { type: 'string', description: '渐变预设 id 或中文名，如 midnight-city / 警务蓝 / frost' },
    photo: { type: 'string', description: '图片材质的本地路径或 URL；给 URL 时会先过质量闸门（真实尺寸≥1600×900、体量≥60KB、比例 1.2–2.6）再入库' },
    providers: { type: 'array', items: { type: 'string' }, description: 'photos/compose 用：指定取图源，如 ["pixabay","pexels","cleveland"]；省略=按 kit 的默认优先级' },
    photoLayout: { type: 'string', description: 'compose 用：封面图片版式，split=右侧整幅画心 / band=下缘撕纸画带 / full=满版加侧向渐变；省略按 kit 默认' },
    imageOp: { type: 'string', description: 'image 用：plan=逐页配图计划 / search=按一份 brief 检索 / pool=素材池体检 / preview=出 1920×1080 预览 PNG', enum: ['plan', 'search', 'pool', 'preview'] },
    imageLayout: { type: 'string', description: 'image preview 用：split / full / band，默认 split', enum: ['split', 'full', 'band'] },
    imageBrief: { type: 'object', description: 'image 用：直接给一份 image_brief（page/page_role/assertion/query_plan…），省略则由 prompt/pages 自动生成', additionalProperties: true },
    shapeOp: { type: 'string', description: 'shape 用：catalog=形状家族/配方 / search=Iconify 全网检索 / plan=逐页形状计划 / preview=单页 PNG / deck=整册 PNG+可编辑 pptx', enum: ['catalog', 'search', 'plan', 'preview', 'deck'] },
    shapePages: { type: 'array', description: 'shape 用：逐页 {title,body,role,relation}；省略则由 prompt/outline 推断', items: { type: 'object', additionalProperties: true } },
    typeOp: { type: 'string', description: 'type 用：catalog=字体/场景/方法全表 / search=检索文字配方 / plan=整册文字计划 / preview=渲首页 / deck=导出可编辑 pptx / audit=逐页质检', enum: ['catalog', 'search', 'plan', 'preview', 'deck', 'audit'] },
    typePages: { type: 'array', description: 'type 用：逐页 {title,role,text}；role=cover/claim/data/quote/list/section/closing', items: { type: 'object', additionalProperties: true } },
    iconOp: { type: 'string', description: 'icon 用：catalog / search / plan / preview / deck', enum: ['catalog', 'search', 'plan', 'preview', 'deck'] },
    iconPages: { type: 'array', description: 'icon 用：逐页 {title,body,role,points}；省略则由 prompt/outline 推断', items: { type: 'object', additionalProperties: true } },
    chartOp: { type: 'string', description: 'chart 用：catalog / plan / preview / deck；省略按 op 或 catalog', enum: ['catalog', 'plan', 'preview', 'deck'] },
    chartPages: { type: 'array', items: { type: 'object' }, description: 'chart 用：页面数组，每页 {pageRole,kicker,claim,body,chart:{categories,series,unit,source},metrics,noChart,noChartReason}' },
    chartData: { type: 'object', description: 'chart 用：单页数据 {categories,series,unit,source}，与 claim/scene 一起生成一页' },
    animationOp: { type: 'string', description: 'animation 用：catalog=规则/场景/效果表 / plan=逐页动画方案 / audit=只审计 / demo=生成 7 页可播放样张', enum: ['catalog', 'plan', 'audit', 'demo'] },
    animationPages: { type: 'array', description: 'animation 用：逐页 {pageRole,claim,body,chart,metrics,steps,compare,timeline}；省略用内置 7 页', items: { type: 'object', additionalProperties: true } },
    op: { type: 'string', description: 'assets 用：stats=注册表体检 / build=重建索引 / query=按标签与槽位检索；script 用：build=整册编译 / validate=校验已编译脚本；kbingest 用：stats / ingest / search / review' },
    types: { type: 'array', items: { type: 'string' }, description: 'assets query 用：photo/vector/gif/palette/font/chart/motion/transition/icon/texture/slot' },
    slot: { type: 'string', description: 'assets query 用：图片槽位 cover-hero/plate-evidence/band-strip/texture/portrait/city-cn' },
    outline: { type: 'string', description: "script 用：大纲来源，'netsec'=内置示例，或 json 文件路径（{title,pages:[...]}）" },
    src: { type: 'string', description: 'kbingest 用：待入库目录，默认工作区 ppt-design-kb' },
    domain: { type: 'string', description: 'kbingest 用：知识域 ' + KB_DOMAINS.map((d) => d.id).join(' / ') },
    status: { type: 'string', description: 'kbingest review 用：draft / verified / deprecated' },
    dry: { type: 'boolean', description: 'kbingest ingest 用：只统计不落盘（查新增/重复数量时用）' },
    query: { type: 'string', description: 'gifs/photos 用：按语义检索（如 hexgrid、confetti、bamboo），省略=按 kit 的主题词；kb 用：自然语言规则检索（如「行动标题怎么写」「对比度下限」「柱图结论条」）' },
    id: { type: 'string', description: 'kb 用：直接取某一块，如 KB-CHARTS-006' },
    table: { type: 'string', description: 'kb 用：读机器决策表的某个键（frame / type_scale / color_palettes / scene_presets / layout_budget / chart_selector / gates …）；省略=列出全部键' },
    rule: { type: 'string', description: 'kb 用：按规则 ID 前缀筛（HARD- / GAT- / LAY- / PAL- / SCN- / STY- / CAP- / CHT- / ANI- / COL-…）' },
    sources: { type: 'array', items: { type: 'string' }, description: 'kb 用：限定分册（principles/workflow/scene/layout/color/elements/charts/capability/audit/examples/agents/readme）' },
    limit: { type: 'number', description: 'kb 用：返回几块，默认 6（1-12）；templates 用：返回几条，默认 12' },
    kind: { type: 'string', description: 'templates 用：bg=背景图池 / ref=整页参考图池', enum: ['bg', 'ref'] },
    category: { type: 'string', description: 'templates 用：按模板分类过滤，如 01_高校答辩 / 02_科研学术 / 03_商务单页 / 04_创意风格' },
    role: { type: 'string', description: 'templates ref 用：按页角色过滤，cover/toc/section/content/data/closing' },
    brief: { type: 'string', description: 'auto 用：一句话需求，如「给市局领导汇报公安信息化顶层设计，8 页，要实拍图」；省略则回落到 prompt' },
    scene: { type: 'string', description: 'auto/plan 用：场景，police/gov/report/tech/product/edu/training/kid/culture/promo/comic/ink/water' },
    withPhoto: { type: 'boolean', description: 'auto 用：是否联网取实拍图做封面（F01 场景还原式选图）；默认 true，没有 key 时自动退回纯矢量' },
    with3d: { type: 'boolean', description: 'auto 用：是否包含一页参数化 3D（每个面都是可编辑多边形）；默认 true' },
    count: { type: 'number', description: 'auto 用：整册页数，默认 6（5-12）' },
    kind: { type: 'string', description: '3d 用：core / cube / cylinder / ring / stack；scene 用：kit 回退' },
    motion: { type: 'string', description: 'compose 用：叠加动效层。true/auto=按风格自动取一张 GIF 铺在深底页；也可给本地 .gif 路径' },
    refresh: { type: 'boolean', description: 'gifs 用：强制刷新动图目录（默认 7 天自动刷新一次）' },
    name: { type: 'string', description: 'learn 用：风格名，如 "深海蓝玻璃拟态"' },
    description: { type: 'string', description: 'learn 用：风格描述（材质、光线、氛围、参考对象）' },
    keywords: { type: 'array', items: { type: 'string' }, description: 'learn 用：触发关键词' },
    tags: { type: 'array', items: { type: 'string' }, description: 'references 用：检索标签，如 水墨/小清新/波普/科技' },
    want: { type: 'number', description: 'references 用：返回几张参考图，默认 8（1-24）' },
    palette: { type: 'array', items: { type: 'string' }, description: 'learn 用：主色号列表，3-5 个 hex' },
    rects: { type: 'array', items: { type: 'string' }, description: 'clean 用：要擦除的区域，格式 "x,y,w,h"（像素，原图坐标）；省略=自动检测（在密集 UI 图上会多框，建议人工给框）' },
    dir: { type: 'string', description: 'clean 用：批量目录；输出到目录下 clean/，并写 clean-report.json' },
    manifest: { type: 'string', description: 'clean 用：批量清单 JSON（[{id,src}]）；与 dir 二选一' },
    outDir: { type: 'string', description: 'clean 批量用：输出目录；省略=<dir>/clean 或 .asset-studio/library/photos/clean/batch' },
    maxIter: { type: 'number', description: 'clean 用：最多复检修复几轮，默认 3' },
    archive: { type: 'boolean', description: 'clean 批量用：是否把 QA 通过的图复制到 archive/；默认 false，先看对照表再决定' },
    mode: { type: 'string', description: 'clean 用：默认走 PaddleOCR+LaMa；legacy/clone/laplace/inpaint 才走旧的 clean-image.py' },
    format: {
      type: 'string',
      enum: ['svg', 'png', 'gif', 'poster', 'pptx', 'all'],
      description: '产物形态：svg=矢量（默认，秒出）；png=位图；gif=封面入场动图；poster=竖版海报；pptx=可编辑 PPT（文字是真文本框，背景为位图）；all=以上全部（较慢，约 30-60s）',
    },
    ratio: { type: 'string', description: '海报比例，可选 9:16 / 4:5 / 3:4 / 1:1，默认 9:16' },
    fps: { type: 'number', description: 'GIF 帧率，默认 10' },
    frames: { type: 'number', description: 'GIF 帧数，默认 18（8-60）' },
    pngScale: { type: 'number', description: '位图倍率，默认 2（1920x1080 → 3840x2160）' },
    gifWidth: { type: 'number', description: 'GIF 宽度，默认 1280' },
    diagram: { type: 'object', description: 'diagram 用：图表 DSL，{type,title,subtitle,theme,nodes:[{id,label,sublabel,parent}],edges:[{from,to,label}],outline,...}。坐标系由引擎计算，不需要传 x/y。', additionalProperties: true },
    diagramType: { type: 'string', description: 'diagram 用：图表类型，省略按标题/outline 推断；可选 ' + DIAGRAM_TYPES.map((t) => t.id).join(' / ') },
    diagramFile: { type: 'string', description: 'diagram 用：已有图表文件（.drawio / .xmind / .svg / .png），xmind op 用来回读，insert op 用来插图' },
    diagramOutline: { type: 'string', description: 'diagram 用：缩进大纲文本（每行一个节点，两空格一级），适合从文档大纲直接生成思维导图/组织图' },
    pptx: { type: 'string', description: 'diagram insert 用：要插入到哪个 .pptx（已有文件，会另存同路径）' },
    page: { type: 'number', description: 'diagram insert / iso 用：PPT 页码（1 基）或页脚页码' },
    insertRect: { type: 'string', description: 'diagram insert 用：插入区域英寸 "left,top,width,height"；省略放右侧 46% 区域' },
    theme: { type: 'string', description: 'diagram 用：dark/light/blueprint/red-gold/ink/fresh，或 PPT 调色板对象（bg0/ink/acc/acc2）' },
    transparent: { type: 'boolean', description: 'diagram 用：预览是否透明底；默认 false，PPT 插入保持不透明更安全' },
    border: { type: 'number', description: 'diagram 用：draw.io 导出留白像素，默认 24' },
    open: { type: 'boolean', description: 'diagram 用：生成 .xmind 后是否调用 XMind 打开；默认 false' },
    xmind: { type: 'boolean', description: 'diagram 用：create 时同时输出 .xmind 可编辑脑图；默认 false（op=xmind 会强制输出）' },
    behind: { type: 'boolean', description: 'diagram insert 用：把图片压到该页最底层；默认 false' },
    showTitle: { type: 'boolean', description: 'diagram 用：是否在图表画布里重复页面标题；插进已有页面时通常设 false' },
  },
  output: {
    schema: { type: 'string' },
    render: (_args, value) => [{ type: 'text', text: value }],
  },
  execute: async (args, exec) => {
    const cwd = workspaceOf(exec);
    const p = paths(cwd);
    const learned = loadLearned(p);
    // 注意：rel 必须在这里就定义。police5/verify/clean 这些分支在函数前部，
    // 而 `const rel` 原来写在 900 行之后——同作用域 TDZ，前面的分支一调用就 ReferenceError。
    const rel = (f) => relPath(cwd, f);

    // 把工作区配置里的 Pexafy key 提升到环境变量：sources.js 的取图闸门只看 env，
    // 而工具进程不一定继承 shell 环境——用户把 key 存进配置后，这里就是唯一注入点。
    const pexKey = await resolvePexafyKey(cwd);
    if (pexKey && !process.env.PEXAFY_API_KEY) process.env.PEXAFY_API_KEY = pexKey;


    if (args.action === 'plan' || args.action === 'audit') {
      // 设计思维三段的前两段：先把"场合/结构/页序"想清楚（plan），再用可计算规则挑错（audit）。
      const promptText = String(args.prompt || args.brief || args.text || args.topic || '').trim();
      if (!promptText) {
        return JSON.stringify({ action: args.action, ok: false, reason: 'prompt-required', hint: '例如 prompt="给市局领导汇报公安信息化顶层设计，20分钟，讲架构与落地路径"' }, null, 2);
      }
      const plan = planDeck({ prompt: promptText, topic: args.topic || undefined, thesis: args.thesis || undefined, paletteId: args.palette || undefined });
      const audit = auditDeck(plan);
      const gate = gateReport({ brief: promptText, plan, audit });
      const KIT_OF = { police: 'v3-flow', report: 'v3-flow', review: 'v3-classic', pitch: 'v3-pop', training: 'v3-fresh', launch: 'v3-comic' };

      if (args.action === 'audit') {
        return JSON.stringify({
          action: 'audit', ok: true, prompt: promptText, topic: plan.topic,
          scene: plan.scene, structure: plan.structure,
          score: audit.score, grade: audit.grade, counts: audit.counts, issues: audit.issues,
          gate, verdict: gate.verdict, canExport: gate.canExport,
          hint: gate.verdict === 'blocked' ? '硬闸未过：先看 gate.gates 里的 FAIL 项，修完再导出' : (audit.issues.length ? '按 fix 逐条改坐标/字号/层级，改完再跑一次 audit' : '这一版可以出图了：action=plan format=png，或直接 compose'),
        }, null, 2);
      }

      ensureDir(p.library);
      const planDir = path.join(p.library, 'plans');
      ensureDir(planDir);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const planFile = path.join(planDir, stamp + '.json');
      fs.writeFileSync(planFile, JSON.stringify({ prompt: promptText, plan, audit, gate }, null, 2), 'utf8');

      const previews = [];
      if (String(args.format || '') === 'png' || args.render) {
        const outDir = path.join(planDir, 'preview-' + stamp);
        ensureDir(outDir);
        for (const pg of plan.pages) {
          const svg = renderPlanPage({ ...pg, total: plan.pages.length }, plan.tokens);
          const out = path.join(outDir, 'p' + String(pg.no).padStart(2, '0') + '.svg');
          fs.writeFileSync(out, svg, 'utf8');
          previews.push(rel(out));
        }
      }

      return JSON.stringify({
        action: 'plan', ok: true,
        scene: { id: plan.scene, name: plan.sceneName, score: plan.sceneScore },
        structure: { id: plan.structure, name: plan.structureName },
        topic: plan.topic,
        outline: plan.outline,
        tokens: { palette: plan.tokens.palette, type: plan.tokens.type.scale, grid: plan.tokens.grid },
        pages: plan.pages.map((pg) => ({ no: pg.no, type: pg.type, layout: pg.layout, title: pg.title, blocks: (pg.blocks || []).length, conclusion: pg.conclusion })),
        audit: { score: audit.score, grade: audit.grade, counts: audit.counts, issues: audit.issues },
        gate, verdict: gate.verdict, canExport: gate.canExport, mindset: plan.mindset,
        assets: plan.assets,
        suggestedStyle: KIT_OF[plan.scene] || 'v3-flow',
        planFile: rel(planFile),
        previews,
        next: '先改文案/页序 → action=audit 复检 → action=compose style="' + (KIT_OF[plan.scene] || 'v3-flow') + '" 出素材',
        knowledge: { scenes: SCENES.length, structures: STRUCTURES.length, rules: Object.keys(RULES).length, elements: Object.keys(ELEMENTS).length },
      }, null, 2);
    }

    if (args.action === 'police5') {
      // 智慧警务四套（2.10）：一份图层数组同时出 PNG 与"逐形状可编辑"的 PPTX。
      // 与 action=police 的区别：police 是"位图背景 + 文本框"，这里图片/蒙版/文字在
      // pptx 里都是独立形状，用户可以自己挪图、改蒙版深浅、删图标。
      const want = String(args.setId || 'all').toUpperCase();
      const sids = want === 'ALL' ? ['A', 'B', 'C', 'D'] : [want];
      const galPath = path.join(cwd, '.asset-studio', 'library', 'photos', 'police2.json');
      if (!fs.existsSync(galPath)) {
        return JSON.stringify({ action: 'police5', ok: false, reason: 'gallery-missing', hint: '需要 .asset-studio/library/photos/police2.json（七张智慧警务图 + 补图）' }, null, 2);
      }
      const gal = JSON.parse(fs.readFileSync(galPath, 'utf8'));
      const byName = Object.fromEntries(gal.items.map((r) => [r.id, r]));
      // 图片用途是钉死的：01/06/07 自带大字，只能取裁切后的"画带"；02 是带标签的 HUD，只能进图版。
      const ALIAS = {
        p03: ['police-s2-03-智慧警务-指挥中心大屏', 'file'],
        p04: ['police-s2-04-智慧警务-警徽数字大脑', 'file'],
        p05: ['police-s2-05-智慧警务-监所异常分析', 'file'],
        p05c: ['police-s2-05-智慧警务-监所异常分析', 'crop'],
        p02: ['police-s2-02-智慧警务-环形大屏', 'file'],
        p02c: ['police-s2-02-智慧警务-环形大屏', 'crop'],
        p01b: ['police-s2-01-智慧警务-数据算法算力', 'cropband'],
        p06: ['police-s2-06-智慧公安-地球网络', 'file'],
        p06b: ['police-s2-06-智慧公安-地球网络', 'cropband'],
        p07: ['police-s2-07-智慧公安-网络球体', 'file'],
        p07b: ['police-s2-07-智慧公安-网络球体', 'cropband'],
      };
      const imgMap = {};
      const missing = [];
      for (const [k, [base, which]] of Object.entries(ALIAS)) {
        const rec = byName[base];
        if (!rec) { missing.push(base); continue; }
        const holder = which.startsWith('crop') ? rec[which] : null;
        const file = holder ? holder.file : rec.file;
        if (!fs.existsSync(file)) { missing.push(base); continue; }
        imgMap[k] = { src: await toDataUri(file), file, credit: rec.credit || '' };
      }
      if (missing.length) return JSON.stringify({ action: 'police5', ok: false, reason: 'images-missing', missing }, null, 2);

      const iconDir = path.join(cwd, '.asset-studio', 'library', 'vectors', 'police-icons');
      const iconCache = {};
      const icon = (n) => {
        if (iconCache[n]) return iconCache[n];
        const svgRaw = fs.readFileSync(path.join(iconDir, n + '.svg'), 'utf8');
        iconCache[n] = { paths: svgRaw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, ''), png: path.join(iconDir, n + '.png') };
        return iconCache[n];
      };
      let gifObj = null;
      try {
        const gif = (await readGifIndex(cwd) || []).find((g) => String(g.file || g.path || '').includes('loader-grid9'));
        if (gif?.path && fs.existsSync(gif.path)) gifObj = { src: await toDataUri(gif.path), file: gif.path };
      } catch { /* 没有动图就退化成静帧 */ }
      const ctx = { img: (k) => imgMap[k], icon, gif: () => gifObj };

      const dir = path.join(cwd, '.asset-studio', 'editable', 'run-' + Date.now().toString(36));
      fs.mkdirSync(dir, { recursive: true });
      const fmt = args.format === 'pptx' || args.format === 'all' ? args.format : 'png';
      const scale = Math.max(0.5, Math.min(2, Number(args.pngScale) || 1));
      const sets = [];
      for (const sid of sids) {
        const meta = POLICE5_SETS.find((x) => x.id === sid);
        if (!meta) continue;
        const slides = [];
        const pageOut = [];
        for (const [arch, no] of [['cover', 1], ['section', 2], ['content', 3], ['closing', 4]]) {
          const page = composePolice5({ setId: sid, archetype: arch, ctx });
          const svg = buildSvg(page);
          const png = path.join(dir, sid + '-' + String(no).padStart(2, '0') + '-' + arch + '.png');
          const r = await renderPng({ svg, outPath: png, width: 1920, height: 1080, scale });
          if (!r.ok) throw new Error('render failed: ' + png);
          pageOut.push({ page: no, archetype: arch, png: rel(png) });
          slides.push(toPptxSpec(page));
        }
        let pptx = null;
        if (fmt !== 'png') {
          const specPath = path.join(dir, sid + '.spec.json');
          fs.writeFileSync(specPath, JSON.stringify({ slides }, null, 1), 'utf8');
          const out = path.join(dir, sid + '-' + String(meta.name).replace(/[^\u4e00-\u9fa5A-Za-z0-9]+/g, '-') + '.pptx');
          try {
            execFileSync('python', ['-X', 'utf8', path.join(PKG_ROOT, 'scripts', 'make-pptx-layers.py'), specPath, out], { stdio: 'pipe' });
            if (fs.existsSync(out)) pptx = { path: rel(out), bytes: fs.statSync(out).size, slides: slides.length, editable: 'shapes' };
          } catch (e) {
            pptx = { path: null, error: String(e.stderr || e.message).slice(0, 300) };
          }
        }
        sets.push({ setId: sid, name: meta.name, mask: meta.mask, tone: meta.tone, dir: rel(dir), pages: pageOut, pptx });
      }
      return JSON.stringify({
        action: 'police5', ok: true, count: sets.length, dir: rel(dir), sets,
        note: '每套四页、每页独立 PNG；pptx 里图片/蒙版/文字是分开的形状，可直接改。A 纯色蒙版 / B 渐变蒙版 / C GIF+图片 / D 纯渐变色',
      }, null, 2);
    }

    if (args.action === 'verify') {
      // 「预览 == 导出的 pptx」校验。
      // 为什么必须有这一步：PowerPoint 的字体栅格化、半透明填充叠加、渐变角度跟 SVG 内核
      // 不是一套算法，靠肉眼翻 PDF 只能发现"差得离谱"，发现不了"柱宽偏 2px、标签压边"。
      const want = String(args.setId || 'all').toUpperCase();
      const base = args.dir ? path.resolve(cwd, String(args.dir)) : latestEditableRun(cwd);
      if (!base || !fs.existsSync(base)) {
        return JSON.stringify({ action: 'verify', ok: false, reason: 'run-missing', hint: '先 action=police5 format=pptx 生成可编辑稿' }, null, 2);
      }
      const ids = want === 'ALL' ? ['A', 'B', 'C', 'D'] : [want];
      const outRoot = path.join(cwd, STATE_DIR, 'verify', path.basename(base));
      fs.mkdirSync(outRoot, { recursive: true });
      const psScript = path.join(PKG_ROOT, 'scripts', 'render-pptx.ps1');
      const pyScript = path.join(PKG_ROOT, 'scripts', 'verify-pptx.py');
      const report = [];
      for (const sid of ids) {
        const files = fs.readdirSync(base);
        const pptxName = files.find((f) => f.startsWith(sid + '-') && f.endsWith('.pptx'));
        if (!pptxName) { report.push({ setId: sid, ok: false, reason: 'pptx-missing' }); continue; }
        const shotDir = path.join(outRoot, sid);
        try {
          execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psScript,
            '-Path', path.join(base, pptxName), '-OutDir', shotDir], { stdio: 'pipe' });
        } catch (e) {
          report.push({ setId: sid, ok: false, reason: 'render-failed', error: String(e.stderr || e.message).slice(0, 240) });
          continue;
        }
        const pages = [];
        for (const no of [1, 2, 3, 4]) {
          const stem = sid + '-' + String(no).padStart(2, '0') + '-';
          const preview = files.find((f) => f.startsWith(stem) && f.endsWith('.png'));
          const render = path.join(shotDir, 'slide-' + String(no).padStart(2, '0') + '.png');
          if (preview && fs.existsSync(render)) pages.push({ label: sid + '-' + String(no).padStart(2, '0'), preview: path.join(base, preview), render });
        }
        if (!pages.length) { report.push({ setId: sid, ok: false, reason: 'no-pairs' }); continue; }
        const pairsPath = path.join(outRoot, sid + '-pairs.json');
        const sheetPath = path.join(outRoot, 'cmp-' + sid + '.png');
        fs.writeFileSync(pairsPath, JSON.stringify({ pages, sheet: sheetPath }, null, 1), 'utf8');
        try {
          const outBuf = execFileSync('python', ['-X', 'utf8', pyScript, pairsPath, outRoot], { stdio: 'pipe' });
          const res = JSON.parse(outBuf.toString('utf8'));
          report.push({ setId: sid, ok: !!res.ok, worst: res.worst, pages: res.pages, sheet: rel(sheetPath) });
        } catch (e) {
          report.push({ setId: sid, ok: false, reason: 'verify-failed', error: String(e.stderr || e.message).slice(0, 240) });
        }
      }
      const worst = Math.max(0, ...report.filter((x) => x.ok).map((x) => x.worst || 0));
      return JSON.stringify({
        action: 'verify', ok: report.some((x) => x.ok), dir: rel(base), worst,
        sets: report,
        note: 'diff 是 480×270 下采样的平均绝对差（0-255）；主要来源是字体栅格化与半透明叠加，>25 才需要怀疑排版',
      }, null, 2);
    }

    if (args.action === 'clean') {
      // 素材净化（2.19）：默认走 PaddleOCR 检测 + LaMa 修复，整框 mask 比笔画 mask 稳。
      // 旧 clean-image.py 仍保留，只有显式 mode=legacy/clone/laplace/inpaint 时才用。
      const src = String(args.photo || '').trim();
      const dir = String(args.dir || '').trim();
      const manifest = String(args.manifest || '').trim();
      const rects = Array.isArray(args.rects) ? args.rects : [];
      const legacy = ['legacy', 'clone', 'laplace', 'inpaint'].includes(String(args.mode || ''));
      if (dir) return JSON.stringify({ action: 'clean', ...cleanDirectory({ cwd, dir, outDir: args.outDir, rects, maxIter: args.maxIter || 3, archive: args.archive === true }) }, null, 2);
      if (manifest) return JSON.stringify({ action: 'clean', ...cleanManifest({ cwd, manifest, outDir: args.outDir, rects, maxIter: args.maxIter || 3, archive: args.archive === true }) }, null, 2);
      if (!src) return JSON.stringify({ action: 'clean', ok: false, reason: 'photo-required', hint: '传 photo=<本地图片路径> 单张；或 dir=<目录> / manifest=<json> 批量。省略 rects 自动检测文字区域' }, null, 2);
      const abs = path.isAbsolute(src) ? src : path.resolve(cwd, src);
      if (!fs.existsSync(abs)) return JSON.stringify({ action: 'clean', ok: false, reason: 'not-found', photo: rel(abs) }, null, 2);
      const res = legacy
        ? cleanLegacy({ cwd, photo: abs, mode: args.mode, rects })
        : cleanImage({ cwd, photo: abs, out: args.out, rects, maxIter: args.maxIter || 3 });
      return JSON.stringify({ action: 'clean', ...res }, null, 2);
    }

    if (args.action === 'police') {
      // 四套「警务科技实拍」模版：每套四页，逐页导出 PNG，可选整册 pptx。
      // 图钉在 policepick.js 的 POLICE_PICKS（成稿的美感一半来自"这张图配这套版式"）。
      const want = String(args.setId || 'all').toUpperCase();
      const sids = want === 'ALL' ? ['A', 'B', 'C', 'D'] : [want];
      const picks = pickPolicePhotos(cwd);
      const missing = sids.flatMap((sid) => ['cover', 'section', 'content', 'closing'].filter((a) => !picks[sid]?.[a]).map((a) => sid + '/' + a));
      if (missing.length) {
        return JSON.stringify({ action: 'police', ok: false, reason: 'photos-missing', missing, hint: '先跑 action=photos 或 harvest 把警务图入库（query: police command center / police car night / data center）' }, null, 2);
      }
      const dir = path.join(cwd, '.asset-studio', 'police', 'run-' + Date.now().toString(36));
      fs.mkdirSync(dir, { recursive: true });
      const fmt = args.format === 'pptx' || args.format === 'all' ? args.format : 'png';
      const scale = Math.max(0.5, Math.min(2, Number(args.pngScale) || 1));
      // D 套的动效层：取库里那张 loader-grid9（彩色方块，screen 混合后像数据在跳）
      let gifHref = '';
      try {
        const gif = (await readGifIndex(cwd) || []).find((g) => String(g.file || g.path || '').includes('loader-grid9'));
        if (gif?.path) gifHref = 'data:image/gif;base64,' + fs.readFileSync(gif.path).toString('base64');
      } catch { /* 没有动图库就退回纯实拍 */ }
      const sets = [];
      for (const sid of sids) {
        const meta = POLICE_SETS.find((x) => x.id === sid);
        const pages = [];
        const pageOut = [];
        for (const [arch, no] of [['cover', 1], ['section', 2], ['content', 3], ['closing', 4]]) {
          const rec = picks[sid][arch];
          const credit = 'SOURCE · ' + String(rec.credit || 'Pexafy').replace(/https?:\/\/\S+/g, '').replace(/[()（）\s]+/g, ' ').trim().slice(0, 52);
          const svg = composePolice({
            setId: sid,
            archetype: arch,
            photo: { href: await toDataUri(rec.path), credit },
            motion: sid === 'D' ? gifHref : '',
          });
          const stem = sid + '-' + String(no).padStart(2, '0') + '-' + arch;
          const png = path.join(dir, stem + '.png');
          const r = await renderPng({ svg, outPath: png, width: 1920, height: 1080, scale });
          if (!r.ok) throw new Error('render failed: ' + png);
          pageOut.push({ page: no, archetype: arch, png: rel(png) });
          if (fmt !== 'png') {
            const { bgSvg, blocks } = extractText(svg);
            const bgPng = path.join(dir, stem + '-bg.png');
            await renderPng({ svg: bgSvg, outPath: bgPng, width: 1920, height: 1080, scale: 1 });
            if (blocks.length) pages.push({ bgPng, blocks });
          }
        }
        let pptx = null;
        if (fmt !== 'png' && pages.length) {
          const out = path.join(dir, sid + '.pptx');
          const res = await buildPptx({ pages, outPath: out, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
          if (res.ok) pptx = { path: rel(out), bytes: res.bytes, slides: pages.length, verified: res.verified === true };
        }
        sets.push({ setId: sid, name: meta?.name, mask: meta?.mask, tone: meta?.tone, dir: rel(dir), pages: pageOut, pptx });
      }
      return JSON.stringify({ action: 'police', ok: true, count: sets.length, dir: rel(dir), sets, note: '每套四页可单独取用；A 纯色蒙版 / B 渐变蒙版 / C 撕纸画带 / D 动效叠图（GIF 为动效层）' }, null, 2);
    }

    if (args.action === 'catalog') {
      const list = [...learned, ...CARDS].map((c) => ({
        id: c.id,
        name: c.name,
        family: c.family,
        mood: c.mood,
        dark: !!c.bg?.dark,
        palettes: (c.palettes || []).map((x) => ({ id: x.id, name: x.name, acc: x.acc })),
        learned: c.origin === 'learned',
      }));
      return JSON.stringify({ action: 'catalog', count: list.length, styles: list }, null, 2);
    }

    if (args.action === 'references') {
      // 「多源聚合」落到用户手上：不是给一个图库页面，而是按风格直接挑出可用参考图，
      // 复制到 reference-picks/ 下（路径稳定、可下载），并附尺寸/标签/来源，便于二次筛选。
      const STYLE_TAGS = {
        'v3-ink': ['水墨', '书香', '国风', '宣纸', '中国风'], 'v3-classic': ['古典', '中国风', '青绿', '山水', '国风'],
        'v3-fresh': ['小清新', '教学', '绿叶', '清新'], 'v3-water': ['水彩', '教育', '花束', '教学'],
        'v3-pop': ['波普', '促销', '双11', '电商', '红金'], 'v3-comic': ['漫画', '潮流', '美式', '波普', '促销'],
        'v3-cute': ['儿童', '手绘', '亲子', '水彩', '小清新'], 'v3-flow': ['科技', '数据', '深蓝', '顶层设计', '信息化'],
      };
      const styleId = args.style || '';
      const tags = (args.tags && args.tags.length ? args.tags : STYLE_TAGS[styleId] || [])
        .map((x) => String(x).trim()).filter(Boolean);
      const want = Math.max(1, Math.min(24, Number(args.want) || 8));
      const named = pickReferences(cwd, { tags, want });
      const matched = named.filter((x) => x.score > 0);
      const picked = matched.length ? matched : named.slice(0, want);
      const fallback = matched.length ? [] : queryMedia(await loadIndex(cwd), { tags, want: Math.min(4, want) });
      const outDir = path.join(p.library, 'reference-picks');
      fs.mkdirSync(outDir, { recursive: true });
      const items = [];
      for (const it of picked) {
        const base = path.basename(String(it.path || it.file || 'ref.png')).replace(/[\\/:*?"<>|]/g, '_');
        const dst = path.join(outDir, base);
        try { fs.copyFileSync(it.path, dst); } catch { /* 源文件可能已移动，保留原路径信息 */ }
        items.push({
          name: base.replace(/\.png$/i, ''),
          path: fs.existsSync(dst) ? dst : it.path,
          w: it.w, h: it.h, tags: it.tags || [], source: it.source, score: it.score,
          aspect: Number((it.w / Math.max(1, it.h)).toFixed(3)),
        });
      }
      const extra = fallback.map((it) => ({
        name: String(it.file || '').replace(/\.[a-z0-9]+$/i, ''), path: it.path, w: it.w, h: it.h,
        tags: it.tags || [], source: it.source, score: it.score, aspect: Number((it.w / Math.max(1, it.h)).toFixed(3)),
      }));
      return JSON.stringify({
        action: 'references', style: styleId || null, tags,
        count: items.length + extra.length, matchedTags: matched.length > 0, dir: outDir,
        hint: '命名参考图 = 用户给过的高质量设计样张（优先）；others = 本地历史素材（照片/截图）。把 path 传给 compose 的 photo 参数即可用进成稿。',
        items, others: extra,
      }, null, 2);
    }

    if (args.action === 'photos') {
      // 「能搜到」不等于「能交付」：这里只返回过了质量闸门、已落盘、带许可信息的图。
      // 未配置 key 时 pixabay/pexels/unsplash 会被跳过并明确告知，而不是静默降级成别的图。
      const styleId = String(args.style || '').trim();
      const kit = styleId.replace(/^v3-/, '') || 'ink';
      const want = Math.max(1, Math.min(8, Number(args.want) || 2));
      const providers = Array.isArray(args.providers) && args.providers.length ? args.providers : undefined;
      const got = await ensurePhotos({ cwd, kit, want, providers });
      return JSON.stringify({
        action: 'photos',
        kit,
        queries: KIT_QUERIES[kit]?.keywords || [],
        providers: providerStatus(),
        count: got.items.length,
        items: got.items.map((it) => ({
          file: it.file, path: it.path, w: it.w, h: it.h, ratio: it.ratio,
          provider: it.provider, license: it.license, credit: it.credit, page: it.page,
          target: it.target, tier: it.tier, score: it.score, why: it.why, quality: describeQuality(it),
        })),
        // 备选图：同一批候选里没被选中的那几张，已经落盘、也过了闸门。
        // 自动挑图能保证"合格且像这套风格"，但只有人知道自己要哪一张——所以把备选一并交出来。
        alternates: (got.report.ranked || [])
          .filter((r) => !got.items.some((it) => it.file === r.file))
          .map((r) => ({ file: r.file, path: '.asset-studio/library/photos/' + r.file, score: r.score, why: r.why })),
        report: got.report,
        hint: '把 path 传给 compose 的 photo（或直接 material=photo style=该风格），封面会按 split/band/full 版式把图用进去；pptx/png 导出都会带上这张图。',
      }, null, 2);
    }

    if (args.action === 'harvest') {
      // 「每天有额度就囤货」：额度按月清零，不用就是浪费；囤下来的图让之后的生成走本地库（零延迟、不耗额度）。
      const kits = Array.isArray(args.kits) && args.kits.length ? args.kits : undefined;
      const res = await harvest({
        cwd,
        kits,
        searchesPerKit: args.perKit ? Math.max(1, Math.min(3, Number(args.perKit))) : undefined,
        vectors: args.vectors !== false,
        allowNetwork: true,
      });
      return JSON.stringify({
        action: 'harvest',
        at: res.at,
        keyReady: res.key,
        quotaBefore: res.quota, quotaAfter: res.quotaAfter,
        budget: res.budget,
        added: res.addedPhotos, total: res.totalPhotos, byKit: res.byKit,
        vectors: res.vectors,
        kits: res.kits,
        hint: '每日自动囤货：pwsh -File packages/ppt-asset-studio/scripts/register-daily-task.ps1（默认每天 09:00，会话不在也会跑）',
      }, null, 2);
    }

    if (args.action === 'vectors') {
      // 矢量素材是"实拍给不了的那一半"：图标能换色、能缩放到任意尺寸、能只取其中一支。
      const kits = Array.isArray(args.kits) && args.kits.length ? args.kits : ['ink'];
      const want = Math.max(1, Math.min(8, Number(args.want) || 3));
      const added = [];
      for (const kit of kits) added.push(await harvestVectors({ cwd, kit, want }));
      const idx = await readVectorIndex(cwd);
      return JSON.stringify({
        action: 'vectors',
        added: added.reduce((a, x) => a + x.added, 0),
        total: idx.items.length,
        byKit: Object.fromEntries(kits.map((k) => [k, idx.items.filter((x) => x.kit === k).length])),
        queries: Object.fromEntries(kits.map((k) => [k, KIT_VECTORS[k] || []])),
        items: idx.items.slice(-20).map((x) => ({ id: x.id, kit: x.kit, file: x.file, bytes: x.bytes, query: x.query })),
        dir: '.asset-studio/library/vectors/',
        hint: '这些 SVG 已去掉写死的 width/height 并把 currentColor 落成具体颜色，可以直接嵌进封面或独立当素材用。',
      }, null, 2);
    }

    if (args.action === 'gifs') {
      // 动图通道：vibegif 的 1288 条 GIF 按"类别/动作"命名，天然就是语义标签。
      // 用法不是"下载一堆动图给用户"，而是"给某一套版式补齐可用的动效层"。
      if (args.refresh) {
        const fresh = await refreshGifCatalog({ cwd });
        return JSON.stringify({ action: 'gifs', refreshed: fresh.ok, catalog: fresh.count, reason: fresh.reason }, null, 2);
      }
      const kits = Array.isArray(args.kits) && args.kits.length ? args.kits : (args.style ? [String(args.style).replace(/^v3-/, '')] : ['iso25']);
      const want = Math.max(1, Math.min(6, Number(args.want) || 2));
      const out = [];
      for (const kit of kits) out.push(await ensureGifs({ cwd, kit, want, query: args.query, allowNetwork: true }));
      const idx = readGifIndex(cwd);
      return JSON.stringify({
        action: 'gifs',
        sources: GIF_SOURCES,
        added: out.reduce((a, x) => a + (x.report?.added || 0), 0),
        total: idx.length,
        items: out.flatMap((x) => x.items || []).map((r) => ({
          kit: r.kit, file: r.file, path: r.path, w: r.w, h: r.h, frames: r.frames,
          transparent: r.transparent, bytes: r.bytes, tags: r.tags, quality: describeGif(r),
        })),
        kits: Object.fromEntries(kits.map((k) => [k, GIF_KIT_TAGS[k] || []])),
        reports: out.map((x) => x.report),
        dir: '.asset-studio/library/gifs/',
        hint: '动图不单独交付成"一张会动的图"：compose 时传 motion=true（或某张 .gif 路径），它会作为动效层铺进封面/目录/封底的深色区域，导出的 pptx 里是会自动播放的 GIF 图片。',
      }, null, 2);
    }

    if (args.action === 'kb') {
      // 知识库只回 3–6 块：整库 71k tokens，灌进上下文既贵又会把真正要用的那两条冲淡。
      if (!kbReady(cwd)) {
        return JSON.stringify({ action: 'kb', ok: false, reason: 'kb-not-built', hint: '先执行：node packages/ppt-asset-studio/scripts/build-kb.mjs' }, null, 2);
      }
      if (typeof args.table === 'string' && args.table.trim()) {
        return JSON.stringify({ action: 'kb', ...decisionTable(cwd, args.table.trim()) }, null, 2);
      }
      if (args.id) return JSON.stringify({ action: 'kb', ...getChunk(cwd, args.id) }, null, 2);
      if (args.rule && !args.query) return JSON.stringify({ action: 'kb', ...rulesIndex(cwd, args.rule) }, null, 2);
      if (!args.query && !args.prompt) return JSON.stringify({ action: 'kb', ...kbStats(cwd) }, null, 2);
      const q = String(args.query || args.prompt || '').trim();
      return JSON.stringify({ action: 'kb', ...queryKB(cwd, { q, limit: args.limit, sources: args.sources, rule: args.rule }) }, null, 2);
    }

    if (args.action === 'scene') {
      // F01：不是"按颜色抓一张图"，而是先搜到现场、过质量闸门、再挑文字侧安静的那张。
      const kit = String(args.kind || args.style || 'flow');
      const q = String(args.query || args.prompt || '').trim();
      const r = await restoreScene({ cwd, kit, query: q || undefined, want: Math.min(8, Math.max(1, args.want || 4)), layout: args.photoLayout });
      return JSON.stringify({
        action: 'scene',
        ok: r.ok,
        kit,
        query: q || null,
        count: r.photos.length,
        photos: r.photos.map((x) => ({ path: rel(x.path), w: x.w, h: x.h, provider: x.provider, credit: x.credit, license: x.license, score: x.score, quietLeft: x.quietLeft, target: x.target })),
        alternates: (r.alternates || []).slice(0, 4).map((x) => ({ path: rel(x.path), provider: x.provider })),
        rejected: r.rejected,
        errors: r.errors,
        hint: '把 photos[0].path 传给 compose 的 photo 参数即可直接用；href 只给渲染用，不回传以免刷屏。',
      }, null, 2);
    }

    if (args.action === 'outline') {
      // F02：字体转轮廓。标题变成 <path>，pptx 里是图形层——不再依赖对方机器装没装字体。
      const text = String(args.title || args.query || args.prompt || '书香中国').trim();
      const size = Math.min(220, Math.max(48, Number(args.count) || 150));
      const font = args.style || 'Microsoft YaHei';
      const g = await outlineGroup({ text, x: 120, y: 520, size, font, fill: '#1E2A24', scriptPath: path.join(PKG_ROOT, 'scripts', 'text2path.py') });
      if (!g.ok) return JSON.stringify({ action: 'outline', ok: false, reason: 'text2path-failed', message: g.message, hint: '需要本机 python + fontTools，且字体文件存在（msyh.ttc/simhei.ttf/simkai.ttf）。' }, null, 2);
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">'
        + '<rect width="1920" height="1080" fill="#F5F1E8"/>'
        + g.svg
        + '<text x="120" y="600" font-family="Consolas, monospace" font-size="18" fill="#7A6F5F">OUTLINED GLYPHS · ' + String(font) + ' · ' + g.glyphs + '</text>'
        + '</svg>';
      const dir = path.join(cwd, '.asset-studio', 'outline');
      await fs.mkdir(dir, { recursive: true });
      const out = path.join(dir, 'outline-' + Date.now() + '.png');
      const png = await renderPng({ svg, outPath: out, width: 1920, height: 1080, scale: 1 });
      return JSON.stringify({ action: 'outline', text, font, size, glyphs: g.glyphs, width: Math.round(g.width), png: rel(png.path), svg: g.svg.slice(0, 400) + '…', hint: '把 svg 片段嵌进任意页面即可；pptx 导出时它是图形层，可整体改色、不能被当文字改。' }, null, 2);
    }

    if (args.action === '3d') {
      // F03：参数化三维。每个面是独立多边形，导出的 pptx 里可以单独改色/拖点。
      const kind = String(args.kind || args.query || 'core');
      const palName = String(args.style || 'tech');
      const pal = THREE_D_PALETTES[palName] || THREE_D_PALETTES.tech;
      const art = render3D({ kind, title: args.title, subtitle: args.subtitle, caption: args.description, palette: pal, w: 1920, h: 1080, seed: args.seed || 3 });
      const dir = path.join(cwd, '.asset-studio', '3d');
      await fs.mkdir(dir, { recursive: true });
      const stamp = Date.now();
      const shot = await renderPng({ svg: art.svg, outPath: path.join(dir, '3d-' + kind + '-' + stamp + '.png'), width: 1920, height: 1080, scale: 1 });
      const bg = await renderPng({ svg: art.bgSvg, outPath: path.join(dir, '3d-' + kind + '-' + stamp + '-bg.png'), width: 1920, height: 1080, scale: 1 });
      const pptxPath = path.join(dir, '3d-' + kind + '-' + stamp + '.pptx');
      const res = await buildPolyPptx({
        pages: [{ background: bg.path, shapes: art.shapes, texts: art.texts }],
        outPath: pptxPath,
        width: 1920,
        height: 1080,
        scriptPath: path.join(PKG_ROOT, 'scripts', 'pptx-poly.py'),
      });
      return JSON.stringify({ action: '3d', kind, palette: palName, faces: art.shapes.length, png: rel(shot.path), bg: rel(bg.path), pptx: res.ok ? rel(res.outPath) : null, pptxBytes: res.bytes || 0, hint: 'pptx 里每个面是 freeform 多边形，文字是文本框；PowerPoint/WPS 都能直接编辑。' }, null, 2);
    }


    /* ── 三段式工作流：outline → schemes → deck ───────────────────────── */

    if (args.action === 'outline') {
      // 第一步：只出大纲，不渲染。用户"同意/微调/换一版"之后才进下一步。
      const brief = String(args.brief || args.prompt || '').trim();
      const o = JSON.parse(JSON.stringify(NETSEC_OUTLINE));
      if (brief) o.brief = brief;
      if (args.topic) o.title = String(args.topic);
      const paths = await saveOutline(cwd, o);
      const md = outlineMarkdown(o);
      await fs.promises.mkdir(path.join(cwd, '.asset-studio', 'plans'), { recursive: true });
      await fs.promises.writeFile(path.join(cwd, '.asset-studio', 'plans', 'latest.md'), md, 'utf8');
      return JSON.stringify({
        action: 'outline', ok: true, slug: o.slug, title: o.title, subtitle: o.subtitle,
        pageCount: o.pages.length, markdown: md,
        pages: o.pages.map((x) => ({ no: x.no, type: x.type, title: x.title, skeleton: x.skeleton, visual: x.visual, image: x.image, bg: x.bg })),
        files: [rel(paths.json), rel(paths.md)],
        ask: {
          question: '这份大纲是否可以作为设计依据？',
          options: ['同意，按这份大纲出四套方案', '可以进行微调（告诉我要改哪几页）', '重新提供新的大纲方案', '其他（补充要求）'],
        },
        next: '确认后再调用 action=schemes 生成四套方案；选定 A/B/C/D 后用 action=deck 出整册 pptx。',
      }, null, 2);
    }

    if (args.action === 'schemes') {
      // 第二步：先渲染预览 PNG 落盘，再写 latest.json —— 面板是轮询文件，落盘即出现。
      const o = attachPhotos(cwd, loadOutline(cwd, args.slug) || NETSEC_OUTLINE);
      const built = buildSchemes(o);
      const dir = path.join(cwd, '.asset-studio', 'schemes');
      await fs.promises.mkdir(dir, { recursive: true });
      const cards = [];
      for (const c of built.schemes) {
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">' + c.svg + '</svg>';
        const png = path.join(dir, c.id + '.png');
        const r = await renderPng({ svg, outPath: png, width: 1920, height: 1080, scale: 0.5 });
        const variant = built.variants.find((v) => v.id === c.styleId.slice(-1));
        cards.push({
          id: c.id, styleId: c.styleId, styleName: variant ? variant.name : c.styleId,
          paletteName: '沉静思辨 · 深墨绿细金线', archetype: c.archetype,
          archetypeName: c.archetype === 'cover' ? '封面' : c.archetype === 'data' ? '数据页' : c.archetype === 'content' ? '内容页 · 实拍论据' : c.archetype,
          title: c.title, note: c.note, width: 1920, height: 1080, svg: c.svg,
          png: r.ok ? rel(png) : null,
        });
      }
      const latest = writeLatest(cwd, {
        workflow: 'outline-schemes-deck',
        outline: { slug: o.slug, title: o.title, pageCount: o.pages.length },
        schemes: cards,
        formats: { pptx: null },
        style: { id: o.slug, name: o.title },
        palette: { name: '沉静思辨 · 深墨绿细金线' },
      });
      return JSON.stringify({
        action: 'schemes', ok: true, slug: o.slug, count: cards.length,
        variants: built.variants, latest: rel(latest),
        items: cards.map((c) => ({ id: c.id, style: c.styleName, page: c.archetypeName, png: c.png, note: c.note })),
        ask: {
          question: '四套方案里选哪一套？',
          options: ['A 套 · 满版大插画', 'B 套 · 留白居中', 'C 套 · 双线框', 'D 套 · 数据压暗', '重新生成', '其他（详细要求）'],
        },
        next: '选定后调用 action=deck&style=A|B|C|D，出 18 页可编辑 pptx（文字是真文本框）。',
      }, null, 2);
    }

    if (args.action === 'deck') {
      // 第三步：按选定方案出整册。文字走 extractText 变真文本框，背景图不含字。
      const o = attachPhotos(cwd, loadOutline(cwd, args.slug) || NETSEC_OUTLINE);
      const style = String(args.style || 'A').toUpperCase().slice(0, 1);
      if (!'ABCD'.includes(style)) return JSON.stringify({ action: 'deck', ok: false, reason: 'bad-style' }, null, 2);
      setWfVariant(style);
      const outDir = path.join(cwd, '素材样张', '12-分步出稿', o.slug + '-' + style);
      await fs.promises.mkdir(outDir, { recursive: true });
      const pages = [];
      const shots = [];
      const total = o.pages.length;
      for (const p of o.pages) {
        const inner = renderWfPage({ ...p, total }, style);
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">' + inner + '</svg>';
        const ex = extractText(svg);
        const bgPath = path.join(outDir, 'bg-' + String(p.no).padStart(2, '0') + '.png');
        const r = await renderPng({ svg: ex.bgSvg, outPath: bgPath, width: 1920, height: 1080, scale: 1 });
        if (!r.ok) throw new Error('render failed page ' + p.no);
        pages.push({ bgPng: bgPath, blocks: ex.blocks });
        const shot = path.join(outDir, 'slide-' + String(p.no).padStart(2, '0') + '.png');
        await renderPng({ svg, outPath: shot, width: 1920, height: 1080, scale: 1 });
        shots.push(shot);
      }
      const pptxPath = path.join(outDir, o.slug + '-' + style + '.pptx');
      const res = await buildPptx({ pages, outPath: pptxPath, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
      const latest = writeLatest(cwd, {
        workflow: 'outline-schemes-deck', outline: { slug: o.slug, title: o.title, pageCount: total },
        schemes: shots.slice(0, 2).map((s, i) => ({ id: 'final-' + i, styleId: o.slug + '-' + style, styleName: '方案 ' + style, paletteName: '沉静思辨', archetype: i ? 'page' : 'cover', archetypeName: i ? '内页' : '封面', title: o.title, width: 1920, height: 1080, svg: '', png: rel(s) })),
        formats: { pptx: rel(pptxPath) },
        style: { id: o.slug, name: o.title }, palette: { name: '沉静思辨 · 深墨绿细金线' },
      });
      return JSON.stringify({
        action: 'deck', ok: !!res.ok, slug: o.slug, style, pages: total,
        dir: rel(outDir), pptx: rel(pptxPath), pptxBytes: res.bytes || 0,
        files: shots.map(rel), latest: rel(latest),
        hint: 'pptx 里标题/正文是文本框，金线框与山峦是矢量形状，可直接改字改色；无图库水印、无第三方 logo。',
      }, null, 2);
    }

    if (args.action === 'cnpool') {
      // 中国语境底图补池：mode=harvest 抓图，mode=list 只报账。
      // 只抓"场景"，不假装能抓到"警务现场"——caveat 每次返回，文档里也写着。
      const mode = String(args.mode || 'list');
      if (mode === 'harvest') {
        const res = await harvestCnPool({
          cwd,
          slots: Array.isArray(args.slots) ? args.slots : undefined,
          want: Math.max(1, Math.min(4, Number(args.want) || 2)),
          allowNetwork: args.allowNetwork !== false,
        });
        return JSON.stringify({
          action: 'cnpool', mode, ok: res.ok,
          added: res.added, total: res.total, bySlot: res.bySlot,
          file: rel(res.file), caveat: res.caveat,
          items: res.items.map((r) => ({ slot: r.slot, label: r.slotLabel, size: r.w + '×' + r.h, credit: r.credit, license: r.license, file: rel(r.file) })),
          errors: res.errors,
          slots: CN_SLOTS.map((s) => ({ slot: s.slot, label: s.label, queries: s.queries })),
        }, null, 2);
      }
      const ix = readCnIndex(cwd);
      const bySlot = {};
      for (const r of ix.items) bySlot[r.slot] = (bySlot[r.slot] || 0) + 1;
      return JSON.stringify({
        action: 'cnpool', mode: 'list', ok: ix.items.length > 0,
        total: ix.items.length, bySlot, updatedAt: ix.updatedAt,
        caveat: ix.caveat || CN_CAVEAT,
        items: ix.items.map((r) => ({ slot: r.slot, size: r.w + '×' + r.h, credit: r.credit, license: r.license, note: r.note || '', file: rel(r.file) })),
        hint: 'mode=harvest 可继续补图；slots 可只抓某几类（city-night/street/gov/transit/camera/idc）。',
      }, null, 2);
    }

    if (args.action === 'caps') {
      return JSON.stringify({ action: 'caps', ...capabilityReport() }, null, 2);
    }

    if (args.action === 'auto') {
      // 一句话出整册：解析 → 选风格/配色 → 取图 → 排版 → 审计 → 导出 PNG + 单个可编辑 pptx。
      const brief = String(args.brief || args.prompt || '').trim();
      if (!brief) return JSON.stringify({ action: 'auto', ok: false, reason: 'need-brief', hint: '传 brief（一句话需求）或 prompt。' }, null, 2);
      const t0 = Date.now();
      const deck = await composeAutoDeck({
        cwd, brief, scene: args.scene,
        withPhoto: args.withPhoto === true,
        with3d: args.with3d !== false,
        seed: args.seed || 7,
        pages: args.count,
        photoQuery: args.query,
      });
      const slug = (brief.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24)) || 'deck';
      const outDir = path.join(cwd, '素材样张', '11-自动出稿', slug);
      const ex = await exportAutoDeck({ pages: deck.pages, outDir, name: 'auto-' + slug, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
      const gate = gateReport({
        brief, plan: deck.plan, deck, checks: deck.checks,
        exportInfo: { ok: !!ex.pptx.ok, path: ex.pptx.path, pages: ex.pptx.pages, verified: ex.pptx.verified === true, verify: ex.pptx.verify || null },
      });
      const md = [
        '# ' + deck.plan.title,
        '',
        '> 一句话自动出稿：' + brief,
        '',
        '## 设计决策',
        '- 场景：' + deck.plan.scene + '　风格卡：v3-' + deck.plan.kit + '　配色：' + (deck.palette && deck.palette.id || '-'),
        '- 结构：' + deck.pages.map((x) => x.role).join(' → '),
        '- 实拍：' + (deck.photo && deck.photo.ok ? '已用（' + (deck.photo.photos[0].credit || '免费图库') + '）' : '未用（' + ((deck.photo && deck.photo.errors && deck.photo.errors[0] && deck.photo.errors[0].error) || 'no-photo') + '）'),
        '- 3D：' + (deck.pages.some((x) => x.role === '3d') ? '含 1 页参数化三维（每个面可单独改色）' : '无'),
        '',
        '## 产物',
        ...ex.files.map((x) => '- ' + rel(x)),
        '- ' + rel(ex.pptx.path) + '（' + Math.round((ex.pptx.bytes || 0) / 1024) + ' KB，' + ex.pptx.pages + ' 页）',
        '',
        '## 自检',
        ...(deck.checks || []).map((c) => '- ' + (c.ok ? 'PASS' : 'FAIL') + ' ' + c.id + '：' + c.detail),
        '',
        '## 硬闸',
        ...gate.gates.map((g) => '- ' + (g.status === 'pass' ? 'PASS' : g.status === 'fail' ? 'FAIL' : 'REVIEW') + ' ' + g.id + ' ' + g.name + '：' + g.detail),
        '',
        '## 阶段',
        '- ' + gate.stages.map((s) => s.id + ' ' + s.title).join(' → '),
        '',
        '## 需要你确认',
        '- 文案为结构草案：人名、数字、时间请替换为真实值（缺失处写作「待补充」）。',
        ...(deck.photo && deck.photo.ok
          ? ['- 实拍图来自免费图库，已在页面右下保留署名；若对外发布请按原许可再核一次。']
          : ['- 本册未使用实拍图；若后续补图，请把 credit / license 一并写入页面。']),
        '',
      ].join('\n');
      fs.writeFileSync(path.join(outDir, 'DELIVERY.md'), md, 'utf8');
      return JSON.stringify({
        action: 'auto', ok: gate.verdict !== 'blocked', delivered: true, brief, title: deck.plan.title, scene: deck.plan.scene,
        palette: (deck.palette && deck.palette.id) || null, pages: deck.pages.map((x) => x.role),
        gate, verdict: gate.verdict, canExport: gate.canExport,
        photo: deck.photo ? { used: !!deck.photo.ok, credit: (deck.photo.photos && deck.photo.photos[0] && deck.photo.photos[0].credit) || null, errors: deck.photo.errors || [] } : null,
        checks: deck.checks, outDir: rel(outDir),
        files: ex.files.map(rel), pptx: rel(ex.pptx.path), pptxBytes: ex.pptx.bytes, pptxPages: ex.pptx.pages,
        pptxVerified: ex.pptx.verified === true,
        ms: Date.now() - t0,
      }, null, 2);
    }



    if (args.action === 'animation') {
      const op = String(args.animationOp || args.op || 'catalog').toLowerCase();
      const level = String(args.level || 'medium');
      const baseDeck = planChartDeck({ ...CHART_DEMO, scene: args.scene || CHART_DEMO.scene });
      const customPages = Array.isArray(args.animationPages) && args.animationPages.length;
      // demo 先补一张真封面，再重排页码；否则封面与第 1 页都写 01/N，末页少号。
      const inputPages = customPages
        ? args.animationPages
        : (() => {
            const cover = planChartPage({
              pageRole: 'cover',
              kicker: 'MOTION SYSTEM · 2026',
              claim: '动画元素层',
              body: '不是每页都动，只在该动的地方动',
              coverNote: 'MOTION WITH A REASON',
            }, { scene: args.scene || CHART_DEMO.scene });
            const acceptance = {
              ...baseDeck.pages[5],
              claim: '验收指标，五项达标',
              body: '指标对得上，下一步才站得住',
              metrics: [
                { value: '5/6', label: '指标达标' },
                { value: '96%', label: '终端覆盖' },
                { value: '18分钟', label: '平均处置' },
              ],
            };
            return [cover, ...baseDeck.pages.slice(0, 5), acceptance, baseDeck.pages[6]].map((p, i) => ({ ...p, page: i + 1 }));
          })();
      const plan = planAnimation({
        topic: args.title || (op === 'demo' ? '动画元素层 · 八页样张' : baseDeck.topic),
        brief: args.prompt || '',
        scene: args.scene || baseDeck.scene,
        pages: inputPages,
        forceLevel: args.level ? level : (op === 'demo' ? 'medium' : ''),
        accessibility: args.static === true,
      });
      if (op === 'catalog') {
        return JSON.stringify({
          action: 'animation', op: 'catalog', ok: true,
          scenes: SCENE_RULES, levels: MOTION_LEVELS, effects: EFFECTS,
          transitions: TRANSITIONS, recipes: RECIPES, blacklist: BLACKLIST,
          noAnimationReasons: NO_ANIMATION,
          decisionOrder: ['AG0 有没有动态信息', 'AG1 场景是否允许动效', 'AG2 能力是否可写入', 'AG5 无障碍/交付', 'AG3 是否服务叙事', 'AG4 节奏与数量'],
          demo: inputPages.map((p, i) => ({ page: i + 1, role: p.pageRole, claim: p.claim, layout: p.layout })),
        }, null, 2);
      }
      if (op === 'plan' || op === 'audit') {
        const dir = path.join(cwd, '.asset-studio', 'library', 'animation');
        fs.mkdirSync(dir, { recursive: true });
        const base = path.join(dir, 'animation-plan-' + Date.now());
        fs.writeFileSync(base + '.json', JSON.stringify(plan, null, 2), 'utf8');
        fs.writeFileSync(base + '.md', animationMarkdown(plan), 'utf8');
        if (op === 'audit') return JSON.stringify({ action: 'animation', op: 'audit', ok: plan.audit.score >= 70, score: plan.audit.score, issues: plan.audit.issues, plan: rel(base + '.json') }, null, 2);
        return JSON.stringify({
          action: 'animation', op: 'plan', ok: true,
          scene: plan.scene, sceneName: plan.sceneName, motion: plan.motion,
          score: plan.audit.score, animatedPages: plan.audit.animatedPages, totalPages: plan.audit.totalPages,
          issues: plan.audit.issues, gates: plan.gates,
          pages: plan.pagePlans.map((p) => ({
            page: p.page, role: p.role, transition: p.animation ? p.animation.transition : null,
            effects: p.animation ? p.animation.effects : [], purpose: p.purpose || null,
            noAnimation: p.noAnimation ? p.noAnimation.reason_code : null,
          })),
          plan: rel(base + '.json'), markdown: rel(base + '.md'),
        }, null, 2);
      }
      if (op !== 'demo') return JSON.stringify({ action: 'animation', ok: false, error: 'op 只支持 catalog / plan / audit / demo' }, null, 2);

      const slug = String(plan.topic || 'animation-demo').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 26) || 'animation-demo';
      const outDir = path.join(cwd, '素材样张', '28-动画元素层', slug);
      fs.mkdirSync(outDir, { recursive: true });
      const pages = [];
      for (let i = 0; i < inputPages.length; i++) {
        const p = inputPages[i];
        const svg = renderChartPage(p, { native: true, frame: false, total: inputPages.length });
        const ex = extractText(svg);
        const png = path.join(outDir, 'slide-' + String(i + 1).padStart(2, '0') + '.png');
        await renderPng({ svg: ex.bgSvg, outPath: png, width: 1920, height: 1080, scale: 1 });
        const spec = p.chart ? chartNativeSpec(p) : null;
        const a = plan.pagePlans[i] && plan.pagePlans[i].animation;
        pages.push({ bgPng: png, blocks: ex.blocks, charts: spec ? [spec] : [], ...(a ? { animation: a } : {}) });
      }
      const pptx = path.join(outDir, slug + '-动画版.pptx');
      const built = await buildPptx({ pages, outPath: pptx, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
      fs.writeFileSync(path.join(outDir, '动画方案.md'), animationMarkdown(plan) + '\n\n## 说明\n- 动画是 PowerPoint 原生 p:timing / p:transition，可在「动画窗格」里逐条查看和改。\n- 未加动画的页面保留静态版，不强行搭配。\n', 'utf8');
      fs.writeFileSync(path.join(outDir, 'animation-plan.json'), JSON.stringify(plan, null, 2), 'utf8');
      return JSON.stringify({
        action: 'animation', op: 'demo', ok: !!built.ok, reason: built.reason, message: built.message,
        dir: rel(outDir), pptx: rel(pptx), bytes: built.bytes, pages: pages.length,
        scene: plan.scene, motion: plan.motion, score: plan.audit.score,
        animatedPages: plan.audit.animatedPages, totalPages: plan.audit.totalPages,
        issues: plan.audit.issues,
        pagePlan: plan.pagePlans.map((p) => ({ page: p.page, role: p.role, animation: p.animation, noAnimation: p.noAnimation ? p.noAnimation.reason_code : null })),
        files: fs.readdirSync(outDir),
      }, null, 2);
    }

    if (args.action === 'chart') {
      const op = String(args.chartOp || args.op || 'catalog').toLowerCase();
      const scene = args.scene || 'government';
      if (op === 'catalog') {
        return JSON.stringify({
          action: 'chart', op: 'catalog', ok: true,
          relations: CHART_RELATIONS, families: CHART_FAMILIES, scenes: CHART_SCENES,
          themes: Object.keys(CHART_THEMES), rules: CHART_RULES, noChartReasons: NO_CHART_REASONS,
          demo: CHART_DEMO.pages.map((p) => ({ pageRole: p.pageRole, claim: p.claim, layout: p.chart ? 'chart' : 'no_chart' })),
        }, null, 2);
      }
      const input = Array.isArray(args.chartPages) && args.chartPages.length
        ? { topic: args.title || '图表方案', scene, pages: args.chartPages }
        : { ...CHART_DEMO, scene };
      const deck = planChartDeck(input);
      if (op === 'plan') {
        const dir = path.join(cwd, '.asset-studio', 'library', 'charts');
        fs.mkdirSync(dir, { recursive: true });
        const base = path.join(dir, 'chart-plan-' + Date.now());
        fs.writeFileSync(base + '.json', JSON.stringify(deck, null, 2), 'utf8');
        fs.writeFileSync(base + '.md', chartPlanMarkdown(deck), 'utf8');
        return JSON.stringify({
          action: 'chart', op: 'plan', ok: true, topic: deck.topic, scene: deck.scene,
          summary: deck.summary, plan: rel(base + '.json'), markdown: rel(base + '.md'),
          decisions: deck.pages.map((p) => ({
            page: p.page, layout: p.layout, claim: p.claim,
            relation: p.chart ? p.relation : null, family: p.chart ? p.family : null,
            highlight: p.highlight ? p.chart.categories[p.highlight.index] : null,
            noChart: p.noChart || null, why: p.decision ? p.decision.why : null,
          })),
        }, null, 2);
      }
      if (op === 'preview') {
        const n = Math.max(1, Math.min(deck.pages.length, Number(args.page) || 1));
        const p = deck.pages[n - 1];
        const svg = renderChartPage(p, { native: false, total: deck.pages.length });
        const dir = path.join(cwd, '.asset-studio', 'library', 'charts');
        fs.mkdirSync(dir, { recursive: true });
        const out = path.join(dir, 'chart-preview-' + n + '.png');
        const png = await renderPng({ svg, outPath: out, width: 1920, height: 1080, scale: 1 });
        return JSON.stringify({ action: 'chart', op: 'preview', ok: png.ok !== false, page: n, layout: p.layout, claim: p.claim, png: rel(out), file: rel(out) }, null, 2);
      }
      const slug = String(deck.topic || 'chart-deck').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'chart-deck';
      const outDir = path.join(cwd, '素材样张', '27-图表元素层', slug);
      fs.mkdirSync(outDir, { recursive: true });
      const pages = [];
      for (let i = 0; i < deck.pages.length; i++) {
        const p = deck.pages[i];
        const svg = renderChartPage(p, { native: true, frame: false, total: deck.pages.length });
        const ex = extractText(svg);
        const png = path.join(outDir, 'slide-' + String(i + 1).padStart(2, '0') + '.png');
        await renderPng({ svg: ex.bgSvg, outPath: png, width: 1920, height: 1080, scale: 1 });
        const spec = p.chart ? chartNativeSpec(p) : null;
        pages.push({ bgPng: png, blocks: ex.blocks, charts: spec ? [spec] : [] });
      }
      const pptx = path.join(outDir, slug + '-图表版.pptx');
      const built = await buildPptx({ pages, outPath: pptx, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
      fs.writeFileSync(path.join(outDir, '说明.md'), chartPlanMarkdown(deck) + '\n\n- 图表在 pptx 内是原生可编辑图表（数据可右键编辑），不是截图。\n' + '- 每页强调色只给一个点；其余系列用低饱和灰蓝。\n', 'utf8');
      return JSON.stringify({ action: 'chart', op: 'deck', ok: !!built.ok, reason: built.reason, message: built.message, dir: rel(outDir), pptx: rel(pptx), bytes: built.bytes, pages: deck.pages.length, summary: deck.summary, files: fs.readdirSync(outDir) }, null, 2);
    }

    if (args.action === 'icon') {
      const op = String(args.iconOp || args.op || 'catalog').toLowerCase();
      const scene = args.scene || 'business';
      if (op === 'catalog') {
        return JSON.stringify({
          action: 'icon', op: 'catalog', ok: true,
          roles: ICON_ROLES, families: ICON_FAMILIES, scenes: ICON_SCENES, scales: ICON_SCALES,
          geometry: ICON_GEOMETRY, semantics: Object.keys(ICON_SEMANTICS), themes: Object.keys(ICON_THEMES),
          cache: iconCacheStats(cwd),
        }, null, 2);
      }
      if (op === 'search') {
        const res = await searchIcons({ cwd, query: args.query || args.prompt || '', limit: Math.max(1, Math.min(32, Number(args.limit) || 8)), scene, family: args.family, allowNetwork: args.allowNetwork !== false });
        return JSON.stringify({ action: 'icon', op: 'search', ...res }, null, 2);
      }
      const basePages = Array.isArray(args.iconPages) && args.iconPages.length
        ? args.iconPages
        : [
          { role: 'cover', title: args.title || args.prompt || '图标版式样张', body: args.subtitle || '图标只在需要时出现' },
          { role: 'content', title: '四类对象，先解决有没有', body: '同一层信息用同一种容器', points: ['视频监控', '物联接入', '身份卡口', '移动终端'] },
          { role: 'content', title: '一条链路怎么走完', body: '发起 → 研判 → 下发 → 处置 → 闭环', points: ['发起', '研判', '下发', '处置', '闭环'] },
          { role: 'content', title: '关键数字，先看量级', body: '没有单位图例时，图标只做标记', metrics: [{ value: '1.24亿', label: '全年攻击与探测', detail: '全流量设备' }, { value: '98.6%', label: '边界拦截率', detail: '有效告警' }, { value: '42分钟', label: '平均处置时长', detail: '工单' }] },
          { role: 'closing', title: '谢谢', body: '把判断说清楚，再谈做法' },
        ];
      const deck = planIconDeck({ pages: basePages, brief: args.prompt || '', scene, family: args.family, coreLabel: args.coreLabel });
      if (op === 'plan') {
        const dir = path.join(cwd, '.asset-studio', 'library', 'icons');
        fs.mkdirSync(dir, { recursive: true });
        const base = path.join(dir, 'icon-plan-' + Date.now());
        fs.writeFileSync(base + '.json', JSON.stringify(deck, null, 2), 'utf8');
        fs.writeFileSync(base + '.md', iconPlanMarkdown(deck), 'utf8');
        return JSON.stringify({ action: 'icon', op: 'plan', ok: true, summary: deck.summary, plan: rel(base + '.json'), markdown: rel(base + '.md'), pages: deck.pages.map((p) => ({ page: p.page, layout: p.layout, claim: p.assertion, need: p.need, role: p.icon_role, icons: p.icons.map((i) => i.label) })) }, null, 2);
      }
      const attach = async (plan) => {
        const color = (ICON_THEMES[scene] || ICON_THEMES.tech).acc;
        const pack = await fetchIconPack({ cwd, items: plan.icons.map((i) => ({ id: i.id, label: i.label, query: i.query })), scene, family: plan.family, color, allowNetwork: args.allowNetwork !== false });
        plan.icons = plan.icons.map((ic, i) => (pack.items[i] ? { ...ic, ...pack.items[i], label: ic.label, detail: ic.detail, box: ic.box } : ic));
        plan.auditRender = auditIconRender(plan, scene);
        return pack.errors;
      };
      if (op === 'preview') {
        const p = deck.pages[Math.max(0, Math.min(deck.pages.length - 1, (Number(args.page) || 1) - 1))];
        const errors = await attach(p);
        const svg = renderIconPage(p, { theme: scene });
        const dir = path.join(cwd, '.asset-studio', 'library', 'icons');
        fs.mkdirSync(dir, { recursive: true });
        const out = path.join(dir, 'icon-preview-' + p.page + '.png');
        const png = await renderPng({ svg, outPath: out, width: 1920, height: 1080, scale: 1 });
        return JSON.stringify({ action: 'icon', op: 'preview', ok: png.ok !== false, page: p.page, layout: p.layout, png: rel(out), errors }, null, 2);
      }
      const slug = String(args.title || args.prompt || 'icon-deck').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'icon-deck';
      const outDir = path.join(cwd, '素材样张', '26-图标元素层', slug);
      fs.mkdirSync(outDir, { recursive: true });
      const pages = []; const errors = [];
      for (const p of deck.pages) {
        errors.push(...await attach(p));
        const svg = renderIconPage(p, { theme: scene });
        const ex = extractText(svg);
        const png = path.join(outDir, 'slide-' + String(p.page).padStart(2, '0') + '.png');
        await renderPng({ svg: ex.bgSvg, outPath: png, width: 1920, height: 1080, scale: 1 });
        pages.push({ bgPng: png, blocks: ex.blocks });
      }
      const pptx = path.join(outDir, slug + '-图标版.pptx');
      const built = await buildPptx({ pages, outPath: pptx, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
      fs.writeFileSync(path.join(outDir, '说明.md'), iconPlanMarkdown(deck), 'utf8');
      return JSON.stringify({ action: 'icon', op: 'deck', ok: !!built.ok, dir: rel(outDir), pptx: rel(pptx), bytes: built.bytes, pages: deck.pages.length, summary: deck.summary, errors, files: fs.readdirSync(outDir) }, null, 2);
    }


    if (args.action === 'shape') {
      const op = String(args.shapeOp || args.op || 'catalog').toLowerCase();
      const scene = args.scene || 'report';
      if (op === 'catalog') return JSON.stringify({ action: 'shape', op: 'catalog', ok: true, families: SHAPE_FAMILIES, recipes: SHAPE_RECIPES, effects: SHAPE_EFFECTS, ops: SHAPE_OPS, geometry: SHAPE_GEOMETRY, scoring: SHAPE_SCORING, local: localShapeCatalog(), sources: SHAPE_ICON_SOURCES, cache: readShapeCache(cwd) }, null, 2);
      if (op === 'search') return JSON.stringify({ action: 'shape', op: 'search', ...(await searchShapes({ cwd, query: args.query || args.prompt || '', limit: Number(args.limit) || 12 })) }, null, 2);
      const planDeck = () => planDeckShapes({ pages: Array.isArray(args.shapePages) ? args.shapePages : [], brief: args.prompt || args.title || '', scene, theme: args.theme, stakes: args.stakes || 'normal' });
      const deck = planDeck();
      if (op === 'plan') {
        const dir = path.join(cwd, '.asset-studio', 'library', 'shapes');
        fs.mkdirSync(dir, { recursive: true });
        const base = path.join(dir, 'shape-plan-' + Date.now());
        fs.writeFileSync(base + '.json', JSON.stringify(deck, null, 2), 'utf8');
        fs.writeFileSync(base + '.md', shapePlanMarkdown(deck), 'utf8');
        return JSON.stringify({ action: 'shape', op: 'plan', ok: true, summary: deck.summary, plan: rel(base + '.json'), markdown: rel(base + '.md'), pages: deck.pages.map((p) => ({ page: p.page, layout: p.layout, claim: p.assertion, role: p.shape_role })) }, null, 2);
      }
      if (op === 'preview') {
        const p = deck.pages[Math.max(0, Math.min(deck.pages.length - 1, (Number(args.page) || 1) - 1))];
        const svg = renderShapePage(p, { total: deck.pages.length, deck: true });
        const dir = path.join(cwd, '.asset-studio', 'library', 'shapes');
        fs.mkdirSync(dir, { recursive: true });
        const out = path.join(dir, 'shape-preview-' + p.page + '.png');
        const png = await renderPng({ svg, outPath: out, width: 1920, height: 1080, scale: 1 });
        return JSON.stringify({ action: 'shape', op: 'preview', ok: png.ok !== false, page: p.page, layout: p.layout, png: rel(out) }, null, 2);
      }
      const slug = String(args.title || args.prompt || 'shape-deck').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'shape-deck';
      const outDir = path.join(cwd, '素材样张', '28-形状元素层', slug);
      fs.mkdirSync(outDir, { recursive: true });
      const pages = [];
      for (const p of deck.pages) {
        const svg = renderShapePage(p, { total: deck.pages.length, deck: true });
        const ex = extractText(svg);
        const png = path.join(outDir, 'slide-' + String(p.page).padStart(2, '0') + '.png');
        await renderPng({ svg: ex.bgSvg, outPath: png, width: 1920, height: 1080, scale: 1 });
        pages.push({ bgPng: png, blocks: ex.blocks });
      }
      const pptx = path.join(outDir, slug + '-形状版.pptx');
      const built = await buildPptx({ pages, outPath: pptx, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
      fs.writeFileSync(path.join(outDir, '说明.md'), shapePlanMarkdown(deck), 'utf8');
      return JSON.stringify({ action: 'shape', op: 'deck', ok: !!built.ok, reason: built.reason, message: built.message, dir: rel(outDir), pptx: rel(pptx), bytes: built.bytes, pages: deck.pages.length, summary: deck.summary }, null, 2);
    }

    if (args.action === 'type') {
      const op = String(args.typeOp || args.op || 'catalog').toLowerCase();
      const scene = args.scene || 'business';
      if (op === 'catalog') return JSON.stringify({ action: 'type', op: 'catalog', ok: true, geometry: TYPE_GEOMETRY, fonts: TYPE_FONTS, scenes: TYPE_SCENES, roles: TYPE_ROLES, methods: TYPE_METHODS, scales: TYPE_SCALES, themes: TYPE_THEMES, pageRoles: TYPE_PAGE_ROLES, checks: TYPE_CHECKS }, null, 2);
      if (op === 'search') return JSON.stringify({ action: 'type', op: 'search', ...searchTypeRecipes(args.query || args.prompt || '', Number(args.limit) || 6) }, null, 2);
      const deck = planDeckTypes({ pages: Array.isArray(args.typePages) ? args.typePages : [], brief: args.prompt || '', title: args.title || '', scene, theme: args.typeTheme, tone: args.tone });
      if (op === 'plan') {
        const dir = path.join(cwd, '.asset-studio', 'library', 'typography');
        fs.mkdirSync(dir, { recursive: true });
        const base = path.join(dir, 'type-plan-' + Date.now());
        fs.writeFileSync(base + '.json', JSON.stringify(deck, null, 2), 'utf8');
        fs.writeFileSync(base + '.md', typePlanMarkdown(deck), 'utf8');
        return JSON.stringify({ action: 'type', op: 'plan', ok: true, summary: deck.summary, plan: rel(base + '.json'), markdown: rel(base + '.md'), pages: deck.pages.map((p) => ({ page: p.page, role: p.page_role, layout: p.layout, title: p.title, headline: p.headline })) }, null, 2);
      }
      if (op === 'audit') return JSON.stringify({ action: 'type', op: 'audit', ok: deck.summary.errors === 0, summary: deck.summary, pages: deck.pages.map((p) => ({ page: p.page, score: p.score, errors: p.audit.errors, warnings: p.audit.warnings })) }, null, 2);
      if (op === 'preview') {
        const p = deck.pages[0];
        const svg = renderTypePage(p, { deck: true, total: deck.pages.length });
        const dir = path.join(cwd, '.asset-studio', 'library', 'typography');
        fs.mkdirSync(dir, { recursive: true });
        const out = path.join(dir, 'type-preview.png');
        const png = await renderPng({ svg, outPath: out, width: 1920, height: 1080, scale: 1 });
        return JSON.stringify({ action: 'type', op: 'preview', ok: png.ok !== false, page: 1, role: p.page_role, layout: p.layout, png: rel(out) }, null, 2);
      }
      const slug = String(args.title || args.prompt || 'type-deck').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'type-deck';
      const outDir = path.join(cwd, '素材样张', '29-文字元素层', slug);
      fs.mkdirSync(outDir, { recursive: true });
      const pages = [];
      for (const p of deck.pages) {
        const svg = renderTypePage(p, { deck: true, total: deck.pages.length });
        const ex = extractText(svg);
        const png = path.join(outDir, 'slide-' + String(p.page).padStart(2, '0') + '.png');
        await renderPng({ svg: ex.bgSvg, outPath: png, width: 1920, height: 1080, scale: 1 });
        pages.push({ bgPng: png, blocks: ex.blocks });
      }
      const pptx = path.join(outDir, slug + '-文字版.pptx');
      const built = await buildPptx({ pages, outPath: pptx, scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py') });
      fs.writeFileSync(path.join(outDir, '说明.md'), typePlanMarkdown(deck), 'utf8');
      return JSON.stringify({ action: 'type', op: 'deck', ok: !!built.ok, reason: built.reason, message: built.message, dir: rel(outDir), pptx: rel(pptx), bytes: built.bytes, pages: deck.pages.length, summary: deck.summary }, null, 2);
    }

    if (args.action === 'image') {
      const op = String(args.imageOp || args.op || 'plan').toLowerCase();
      if (op === 'pool') return JSON.stringify({ action: 'image', op: 'pool', ok: true, ...(await imagePoolStats(cwd)) }, null, 2);
      if (op === 'search') {
        const brief = args.imageBrief || { assertion: args.prompt || args.title || '配图', query_plan: [args.query || args.prompt || 'city'] };
        return JSON.stringify({ action: 'image', op: 'search', ...(await searchImageBrief({ cwd, brief, kit: args.kit || 'flow', want: Number(args.want) || 4, allowNetwork: args.allowNetwork !== false })) }, null, 2);
      }
      const deck = planDeckImages({ pages: Array.isArray(args.outlinePages) ? args.outlinePages : (Array.isArray(args.pages) ? args.pages : []), brief: args.prompt || args.title || '', scene: args.scene || 'report' });
      if (op === 'plan') {
        const dir = path.join(cwd, '.asset-studio', 'library', 'image');
        fs.mkdirSync(dir, { recursive: true });
        const base = path.join(dir, 'image-plan-' + Date.now());
        fs.writeFileSync(base + '.json', JSON.stringify(deck, null, 2), 'utf8');
        fs.writeFileSync(base + '.md', planMarkdown(deck), 'utf8');
        return JSON.stringify({ action: 'image', op: 'plan', ok: true, summary: deck.summary, plan: rel(base + '.json'), markdown: rel(base + '.md'), pages: (deck.images || []).map((p) => ({ page: p.page, role: p.page_role, need: p.need_image, visualRole: p.visual_role, layout: (p.layout_candidates || [])[0], query: p.query_plan ? [p.query_plan.en && p.query_plan.en[0], p.query_plan.zh && p.query_plan.zh[0]].filter(Boolean) : [] })) }, null, 2);
      }
      const photo = args.photo;
      if (!photo) return JSON.stringify({ action: 'image', op: 'preview', ok: false, reason: 'need-photo', hint: '预览需要 photo=本地路径或 URL；计划与检索不需要。' }, null, 2);
      const brief = args.imageBrief || (deck.images && deck.images[0]) || {};
      const layout = ['full', 'band'].includes(args.imageLayout) ? args.imageLayout : 'split';
      const href = /^https?:/i.test(photo) ? photo : await toDataUri(path.resolve(cwd, photo));
      const pageArgs = { title: brief.title || brief.assertion || args.title || '', subtitle: brief.subtitle || '', href, credit: args.credit || '', items: brief.items || [] };
      const svg = layout === 'full' ? fullPhotoPage(pageArgs) : layout === 'band' ? bandPhotoPage(pageArgs) : splitPhotoPage(pageArgs);
      const dir = path.join(cwd, '.asset-studio', 'library', 'image');
      fs.mkdirSync(dir, { recursive: true });
      const out = path.join(dir, 'image-preview-' + layout + '.png');
      const png = await renderPng({ svg, outPath: out, width: 1920, height: 1080, scale: 1 });
      return JSON.stringify({ action: 'image', op: 'preview', ok: png.ok !== false, layout, png: rel(out) }, null, 2);
    }

    if (args.action === 'diagram') {
      // 图表连接层：DSL → 本地布局/预览 → draw.io 可编辑源 + XMind 可编辑脑图 → 插回 PPT。
      // 坐标和字号都在本地算好，draw.io/XMind 只负责承载同一套几何，避免“打开后文字漂移”。
      const op = String(args.op || 'create').toLowerCase();
      const readSpec = async () => {
        let spec = args.diagram;
        if (typeof spec === 'string') {
          const f = path.resolve(cwd, spec);
          if (fs.existsSync(f)) {
            if (f.toLowerCase().endsWith('.json')) spec = JSON.parse(fs.readFileSync(f, 'utf8'));
            else spec = { title: path.basename(f, path.extname(f)), type: args.diagramType || 'flowchart', nodes: [] };
          } else {
            try { spec = JSON.parse(spec); } catch { spec = null; }
          }
        }
        if (!spec || typeof spec !== 'object') {
          spec = {
            type: args.diagramType || 'mindmap',
            title: args.title || args.prompt || '图表',
            subtitle: args.subtitle || '',
            outline: args.diagramOutline || (typeof args.outline === 'string' && !args.outline.endsWith('.json') ? args.outline : ''),
          };
        }
        if (args.diagramType) spec.type = args.diagramType;
        if (args.showTitle != null) spec.showTitle = args.showTitle === true;
        if (args.theme != null) spec.theme = args.theme;
        if (args.transparent != null) spec.transparent = args.transparent === true;
        return spec;
      };

      if (op === 'types') {
        return JSON.stringify({
          action: 'diagram', op: 'types', ok: true,
          types: DIAGRAM_TYPES.map((t) => ({ id: t.id, name: t.name, hint: t.hint })),
          themes: ['dark', 'light', 'blueprint', 'red-gold', 'ink', 'fresh'],
          tools: { drawio: findDrawio() || null, xmind: findXmind() || null },
        }, null, 2);
      }

      if (op === 'xmind' && !args.diagram && !args.diagramOutline) {
        // 回读已有 .xmind：返回主题数、根主题与树，用来核对 XMind 里到底存了什么。
        const file = path.resolve(cwd, String(args.diagramFile || ''));
        if (!file || !fs.existsSync(file)) return JSON.stringify({ action: 'diagram', op: 'xmind', ok: false, reason: 'xmind-not-found', file }, null, 2);
        const rd = await readXmind(file);
        if (args.open === true) openXmind(file);
        return JSON.stringify({ action: 'diagram', op: 'xmind', ...rd, path: rel(file), tool: findXmind() || null }, null, 2);
      }

      if (op === 'insert') {
        // 把已经生成/用户指定的 PNG 插进已有 PPT 的指定页；脚本会回读图片数，避免“命令成功但图没进去”。
        const pptx = path.resolve(cwd, String(args.pptx || ''));
        const image = path.resolve(cwd, String(args.diagramFile || args.photo || ''));
        const page = Math.max(1, Number(args.page || 1));
        if (!fs.existsSync(pptx)) return JSON.stringify({ action: 'diagram', op: 'insert', ok: false, reason: 'pptx-not-found', pptx }, null, 2);
        if (!fs.existsSync(image)) return JSON.stringify({ action: 'diagram', op: 'insert', ok: false, reason: 'image-not-found', image }, null, 2);
        const argv = ['-X', 'utf8', path.join(PKG_ROOT, 'scripts', 'insert-diagram.py'), '--pptx', pptx, '--page', String(page), '--image', image];
        if (args.insertRect) {
          const [l, t, w, h] = String(args.insertRect).split(',').map(Number);
          if ([l, t, w, h].every(Number.isFinite)) argv.push('--left', String(l), '--top', String(t), '--width', String(w), '--height', String(h));
        }
        if (args.behind === true) argv.push('--behind');
        try {
          const out = execFileSync('python', argv, { encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024 });
          return JSON.stringify({ action: 'diagram', op: 'insert', ...JSON.parse(out), image: rel(image), pptx: rel(pptx) }, null, 2);
        } catch (e) {
          return JSON.stringify({ action: 'diagram', op: 'insert', ok: false, reason: 'insert-failed', message: String(e.message || e), stderr: String(e.stderr || '') }, null, 2);
        }
      }

      const spec = await readSpec();
      const outDir = path.join(cwd, STATE_DIR, 'library', 'diagrams', stamp() + '-' + slug(spec.title || spec.type || 'diagram'));
      ensureDir(outDir);
      let d;
      try {
        d = buildDiagram(spec, { theme: spec.theme || args.theme || 'dark', transparent: spec.transparent === true });
      } catch (e) {
        return JSON.stringify({ action: 'diagram', op, ok: false, reason: 'layout-failed', message: String(e.message || e) }, null, 2);
      }
      const svg = renderDiagramSvg(d);
      const svgPath = path.join(outDir, 'preview.svg');
      const pngPath = path.join(outDir, 'preview.png');
      fs.writeFileSync(svgPath, svg, 'utf8');
      const png = await renderPng({ svg, outPath: pngPath, width: 1920, height: 1080, scale: 1 });
      if (!png.ok) return JSON.stringify({ action: 'diagram', op, ok: false, reason: 'render-failed', pngPath }, null, 2);
      // 进 PPT 用的透明底版本：不把图表画布的白底/深底整块盖到页面内容上。
      const overlaySvg = renderDiagramSvg({ ...d, spec: { ...d.spec, transparent: true } });
      const overlayPath = path.join(outDir, 'overlay.png');
      const overlay = await renderPng({ svg: overlaySvg, outPath: overlayPath, width: 1920, height: 1080, scale: 1, transparent: true });

      fs.writeFileSync(path.join(outDir, 'spec.json'), JSON.stringify({ ...d.spec, nodes: d.nodes, edges: d.edges }, null, 2), 'utf8');
      const files = { spec: rel(path.join(outDir, 'spec.json')), svg: rel(svgPath), png: rel(pngPath) };
      if (overlay.ok) files.overlay = rel(overlayPath);
      const drawioPath = path.join(outDir, 'diagram.drawio');
      writeDrawio(drawioPath, diagramToDrawio(d));
      files.drawio = rel(drawioPath);
      let drawioPng = null;
      if (findDrawio()) {
        const exported = await exportDrawioFile({ input: drawioPath, output: path.join(outDir, 'drawio.png'), width: 1920, border: Number(args.border || 24), transparent: false });
        if (exported.ok) { files.drawioPng = rel(exported.path); drawioPng = { ok: true, width: exported.width, height: exported.height, bytes: exported.bytes }; }
        else drawioPng = { ok: false, reason: exported.reason, stderr: exported.stderr };
      }
      if (op === 'xmind' || args.xmind === true) {
        const xmindPath = path.join(outDir, 'diagram.xmind');
        const xr = await writeXmind({ input: d, output: xmindPath, sheetName: d.spec.title || 'Sheet 1' });
        if (xr.ok) {
          files.xmind = rel(xmindPath);
          if (args.open === true) openXmind(xmindPath);
        }
      }
      return JSON.stringify({
        action: 'diagram', op, ok: true,
        type: d.spec.type, typeName: diagramTypeName(d.spec.type), title: d.spec.title || '', theme: d.theme.id,
        nodes: d.nodes.length, edges: d.edges.length, outDir: rel(outDir), files,
        drawio: findDrawio() || null, xmind: findXmind() || null, drawioPng,
        hint: 'preview.png 是本地同一套几何，优先用它插 PPT；diagram.drawio / diagram.xmind 是可继续编辑的源文件。',
      }, null, 2);
    }

    if (args.action === 'iso' || args.action === 'video') {
      const parse = (v, d) => {
        if (v == null) return d;
        if (typeof v === 'string') { try { return JSON.parse(v); } catch { return d; } }
        return v;
      };
      const components = parse(args.components, undefined);
      const links = parse(args.links, undefined);
      const archetype = String(args.archetype || (Array.isArray(components) && components.length ? 'assembly' : 'cover'));
      if (!ISO_SCENE_PRESETS.includes(archetype)) return JSON.stringify({ ok: false, error: 'archetype must be ' + ISO_SCENE_PRESETS.join('/') });
      const preset = String(args.preset || 'tech-blue');
      if (!ISO_PRESETS[preset]) return JSON.stringify({ ok: false, error: 'preset must be ' + Object.keys(ISO_PRESETS).join('/') });
      const scene = {
        preset, archetype,
        seed: Number(args.seed || 7),
        showText: args.showText !== false,
        text: {
          eyebrow: args.eyebrow != null ? String(args.eyebrow) : ISO_SCENE_DEMO.text.eyebrow,
          title: args.title != null ? String(args.title) : ISO_SCENE_DEMO.text.title,
          subtitle: args.subtitle != null ? String(args.subtitle) : ISO_SCENE_DEMO.text.subtitle,
          footer: args.footer != null ? String(args.footer) : ISO_SCENE_DEMO.text.footer,
          page: args.page != null ? String(args.page) : ISO_SCENE_DEMO.text.page,
        },
        notes: parse(args.notes, ISO_SCENE_DEMO.notes),
        nodes: parse(args.nodes, undefined),
        layers: parse(args.layers, undefined),
        steps: parse(args.steps, undefined),
        coreLabel: args.coreLabel ? String(args.coreLabel) : undefined,
        wings: parse(args.wings, undefined),
        components,
        links,
      };
      const topology = archetype === 'assembly' && Array.isArray(components) && components.length ? validateIsoScene(scene) : { ok: true, issues: [] };
      if (!topology.ok) return JSON.stringify({ ok: false, error: 'invalid-topology', issues: topology.issues }, null, 2);
      const outDir = path.join(cwd, STATE_DIR, 'library', args.action === 'video' ? 'video' : 'iso');
      await fs.promises.mkdir(outDir, { recursive: true });
      const slug = String(args.out || (archetype + '-' + preset + '-' + Date.now())).replace(/[^a-zA-Z0-9._-]/g, '-');
      const svg = composeIsoScene(scene);
      const svgPath = path.join(outDir, slug + '.svg');
      await fs.promises.writeFile(svgPath, svg, 'utf8');
      if (args.action === 'iso') {
        const pngPath = path.join(outDir, slug + '.png');
        const r = await renderPng({ svg, outPath: pngPath, width: 1920, height: 1080, scale: 1 });
        if (!r.ok) return JSON.stringify({ ok: false, error: 'render-failed', pngPath });
        return JSON.stringify({ action: 'iso', ok: true, archetype, preset, outDir: rel(outDir), svg: rel(svgPath), png: rel(pngPath), width: 1920, height: 1080, componentTypes: Object.keys(ISO_COMPONENTS), topology: { ok: topology.ok, issues: topology.issues } }, null, 2);
      }
      const seconds = Math.max(2, Math.min(20, Number(args.seconds || 5)));
      const fps = Math.max(10, Math.min(30, Number(args.fps || 15)));
      const mp4Path = path.join(outDir, slug + '.mp4');
      const argv = [path.join(PKG_ROOT, 'scripts', 'scene-video.mjs'), '--preset', preset, '--archetype', archetype, '--seconds', String(seconds), '--fps', String(fps), '--out', mp4Path, '--title', scene.text.title, '--subtitle', scene.text.subtitle];
      if (args.audio) argv.push('--audio', String(args.audio));
      const run = execFileSync(process.execPath, argv, { cwd, encoding: 'utf8', timeout: 300000, maxBuffer: 8 * 1024 * 1024 });
      const st = await fs.promises.stat(mp4Path);
      return JSON.stringify({ action: 'video', ok: true, archetype, preset, seconds, fps, mp4: rel(mp4Path), bytes: st.size, log: String(run).trim().split(/\r?\n/).slice(-1)[0] }, null, 2);
    }

    if (args.action === 'templates') {
      const op = String(args.op || 'stats');
      if (op === 'query') {
        const res = queryTemplatePool(cwd, {
          kind: args.kind === 'ref' ? 'ref' : 'bg',
          q: args.query ? String(args.query) : '',
          category: args.category ? String(args.category) : '',
          role: args.role ? String(args.role) : '',
          limit: Number(args.limit || 12),
        });
        return JSON.stringify({ action: 'templates', op, ...res }, null, 2);
      }
      return JSON.stringify({ action: 'templates', op: 'stats', ...templatePoolStats(cwd) }, null, 2);
    }

    if (args.action === 'assets') {
      const op = String(args.op || 'stats');
      if (op === 'build') {
        const w = writeRegistry(cwd);
        return JSON.stringify({ action: 'assets', op, path: rel(w.path), stats: w.stats }, null, 2);
      }
      if (op === 'query') {
        const picks = queryAssets(cwd, {
          types: Array.isArray(args.types) ? args.types : [],
          tags: Array.isArray(args.tags) ? args.tags : [],
          slot: args.slot ? String(args.slot) : '',
          style: args.style ? [String(args.style)] : [],
          limit: Number(args.limit || 12),
          text: args.query ? String(args.query) : '',
        });
        return JSON.stringify({
          action: 'assets', op, count: picks.length,
          picks: picks.map((x) => ({ id: x.id, type: x.type, name: x.name, path: x.rel || x.path, w: x.w, h: x.h, score: x.score, why: x.why, license: x.license, source: x.source, credit: x.credit, tags: x.tags })),
        }, null, 2);
      }
      return JSON.stringify({ action: 'assets', op: 'stats', ...assetStats(cwd), tagSchema: TAG_SCHEMA }, null, 2);
    }

    if (args.action === 'script') {
      const op = String(args.op || 'build');
      const dir = path.join(cwd, STATE_DIR, 'design');
      const file = path.join(dir, 'deck-script.json');
      if (op === 'validate') {
        let deck = null;
        try {
          deck = JSON.parse(fs.readFileSync(file, 'utf8'));
        } catch {
          return JSON.stringify({ action: 'script', op, ok: false, error: '还没有编译过脚本，先 op=build' });
        }
        const pages = (deck.scripts || []).map((s) => {
          const v = validatePageScript(s);
          return { no: s.page.no, type: s.page.type, layout: s.layout, ok: v.ok, score: v.score, codes: [...new Set(v.issues.map((i) => i.code))], issues: v.issues.map((i) => i.code + ' ' + i.msg).slice(0, 6) };
        });
        return JSON.stringify({ action: 'script', op, file: rel(file), pages: pages.length, passed: pages.filter((x) => x.ok).length, failures: pages.filter((x) => !x.ok), warnings: pages.filter((x) => x.codes.length).length, detail: pages }, null, 2);
      }
      if (op === 'render') {
        let deck = null;
        try {
          deck = JSON.parse(fs.readFileSync(file, 'utf8'));
        } catch {
          return JSON.stringify({ action: 'script', op, ok: false, error: '还没有编译过脚本，先 op=build' });
        }
        const scripts = deck.scripts || [];
        const limited = Number(args.limit || 0) > 0 ? scripts.slice(0, Number(args.limit)) : scripts;
        const outDir = path.join(dir, 'render');
        ensureDir(outDir);
        const files = [];
        for (const s of limited) {
          const images = {};
          for (const e of s.elements || []) {
            if (e.role !== 'image' || !e.assetPath) continue;
            if (!fs.existsSync(e.assetPath)) continue;
            images[e.assetPath] = await toDataUri(e.assetPath);
            e.href = images[e.assetPath];
          }
          const svg = renderScriptPage(s, { images });
          const base = 'pp-' + String(s.page.no).padStart(2, '0');
          const svgPath = path.join(outDir, base + '.svg');
          const pngPath = path.join(outDir, base + '.png');
          fs.writeFileSync(svgPath, svg, 'utf8');
          const r = await renderPng({ svg, outPath: pngPath, width: 1920, height: 1080, scale: Number(args.scale || 1) });
          files.push({ no: s.page.no, layout: s.layout, ok: !!r.ok, png: rel(r.path || pngPath), svg: rel(svgPath), bytes: r.bytes || fs.statSync(pngPath).size });
        }
        return JSON.stringify({
          action: 'script', op: 'render', ok: true, dir: rel(outDir),
          count: files.length, total: scripts.length, files,
          note: files.length < scripts.length ? '只渲染了前 ' + files.length + ' 页（limit）' : '全部页面已渲染',
        }, null, 2);
      }
      const outline = (() => {
        const src = String(args.outline || 'netsec');
        if (src === 'netsec') return NETSEC_OUTLINE;
        const f = path.isAbsolute(src) ? src : path.join(cwd, src);
        return JSON.parse(fs.readFileSync(f, 'utf8'));
      })();
      const pages = outline.pages || outline;
      const styleTags = /ink|水墨|东方/.test(String(args.style || '')) ? ['东方'] : /古|classic/.test(String(args.style || '')) ? ['人文'] : ['科技'];
      const deckMeta = { title: outline.title || (pages[0] && pages[0].title) || '', paletteId: args.paletteId || 'tech-ink', style: args.style || 'tech', total: pages.length };
      const result = buildDeckScripts({
        deck: deckMeta,
        pages,
        pickAsset: (page) => {
          const wants = page.type === 'cover' || (typeof page.image === 'string' && page.image && !page.image.startsWith('无'));
          if (!wants) return [];
          const slot = page.type === 'cover' ? 'cover-hero' : 'plate-evidence';
          const picked = pickForSlot(cwd, slot, { tags: styleTags, limit: 6 });
          return picked.picks;
        },
      });
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, JSON.stringify(result, null, 2), 'utf8');
      return JSON.stringify({
        action: 'script', op: 'build', ok: true, file: rel(file),
        deck: result.deck, summary: result.summary,
        pages: result.scripts.map((s) => ({ no: s.page.no, type: s.page.type, title: s.page.title, layout: s.layout, elements: s.elements.length, score: s.checks.score, codes: s.checks.codes, image: s.assetsUsed[0] || null })),
        sample: result.scripts[0],
      }, null, 2);
    }

    if (args.action === 'kbingest') {
      const op = String(args.op || 'stats');
      if (op === 'ingest') {
        const srcDir = path.resolve(cwd, String(args.src || 'ppt-design-kb'));
        const docs = kbCollectDocs(srcDir);
        if (!docs.length) return JSON.stringify({ action: 'kbingest', op, ok: false, error: '目录里没有 .md/.txt：' + srcDir, sources: KB_SOURCES.map((s) => s.id) }, null, 2);
        const res = kbIngest({ cwd, docs, source: String(args.source || 'book-manual'), domain: args.domain ? String(args.domain) : '', dry: !!args.dry });
        return JSON.stringify({ action: 'kbingest', op, src: srcDir, docs: res.docCount, added: res.added, updated: res.updated, skipped: res.skipped, duplicates: res.duplicates || 0, pruned: res.pruned || 0, domains: res.domains, dry: !!args.dry }, null, 2);
      }
      if (op === 'search') {
        return JSON.stringify({ action: 'kbingest', op, ...searchKB2({ cwd, query: String(args.query || ''), domain: args.domain ? String(args.domain) : '', limit: Number(args.limit || 6) }) }, null, 2);
      }
      if (op === 'review') {
        const r = kbReview({ cwd, id: String(args.id || ''), status: String(args.status || 'verified'), note: String(args.query || '') });
        return JSON.stringify({ action: 'kbingest', op, ...r }, null, 2);
      }
      return JSON.stringify({ action: 'kbingest', op: 'stats', ...kbPipeStats(cwd), sources: KB_SOURCES, domains: KB_DOMAINS }, null, 2);
    }

    if (args.action === 'runs') {
      const lines = (() => {
        try {
          return fs.readFileSync(p.runs, 'utf8').trim().split('\n').filter(Boolean);
        } catch {
          return [];
        }
      })();
      const runs = lines.slice(-12).map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return null;
        }
      }).filter(Boolean).reverse();
      return JSON.stringify({ action: 'runs', total: lines.length, recent: runs }, null, 2);
    }

    if (args.action === 'learn') {
      if (!args.name && !args.description) {
        return JSON.stringify({ ok: false, error: 'learn 需要 name 或 description' });
      }
      const card = learnCard(args);
      const list = learned.filter((c) => c.id !== card.id);
      list.unshift(card);
      ensureDir(p.library);
      fs.writeFileSync(p.cards, JSON.stringify(list.slice(0, 60), null, 2), 'utf8');
      return JSON.stringify(
        {
          action: 'learn',
          ok: true,
          style: { id: card.id, name: card.name, family: card.family, mood: card.mood, dark: !!card.bg.dark },
          palette: card.palettes[0],
          next: `action=compose style="${card.name}" 即可用这套风格出四页素材`,
        },
        null,
        2,
      );
    }

    // compose
    // 风格解析优先级：显式 style → 命中内置/学习卡 → 用 stylegen 现场合成一张新卡。
    // 这一步是"泛化"的关键：用户没提过的场景不该退回默认卡，而该长出一张能用的卡。
    const styleQuery = args.style || args.prompt || '商务';
    let card = findCard(styleQuery, learned);
    let synth = null;
    const probe = String(styleQuery);
    // findCard 永远有兜底卡，所以"没命中"要靠关键词是否真的出现在提示词里来判断
    const directHit = (card?.keywords ?? []).some((k) => probe.includes(k));
    const aliasHit = (card?.id && probe.includes(card.id)) || (card?.name && probe.includes(card.name));
    const fam = detectFamily(args.prompt || styleQuery);
    const weakHit = !directHit && !aliasHit && fam.score >= 1.5;
    if (weakHit || (args.style && !directHit && !aliasHit)) {
      synth = synthCard(args.prompt || args.style || '', {
        seed: Number(args.seed) || 7,
        title: args.title,
        subtitle: args.subtitle,
        familyId: fam.family?.id,
      });
      card = synth.card;
    }
    // 提示词解析：关键词/品牌色/情绪——用户直接给色值时以他给的为准
    const brief = analyzeBrief(args.prompt || args.style || '');
    // 材质层：纯色 / 渐变 / 纹理 / 图片（图片需 args.photo 给本地路径或 URL）
    if (args.material && args.material !== 'auto') {
      card = {
        ...card,
        surface: { material: args.material, preset: args.gradient, photo: args.photo, seed: Number(args.seed) || 7 },
      };
    }
    const texts = textOverrides(args);
    const archetypes = (Array.isArray(args.pages) && args.pages.length ? args.pages : PAGES_DEFAULT).filter((a) =>
      ARCHETYPE_IDS.includes(a),
    );
    const count = Math.max(1, Math.min(8, Number(args.schemes) || 4));
    const seed = Number(args.seed) || (Math.abs([...(args.prompt || card.id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7)) % 99991);
    // 一套素材必须共用同一套配色：跨页换色是模板感的头号杀手，深浅变化交给背景配方
    const briefPal = args.paletteId ? null : paletteFromBrief(brief);
    // composeSetAuto 是按 paletteId 在 card.palettes 里找配色的，
    // 所以"按提示词配色"必须先塞进卡里，否则永远回落到内置第一套。
    if (briefPal) card = { ...card, palettes: [briefPal, ...(card.palettes ?? [])] };
    const pal = briefPal ?? pickPalette(card, args.paletteId);
    // iso 引擎要在浅/深底之间切背景细节，把解析结果挂到卡上，版式层无需再猜
    if (briefPal) card = { ...card, bgKind: /^#(0|1|2)/i.test(briefPal.bg0) ? 'dark' : 'light' };
    // 照片版式：先按"关键词+配色"在本地真实图库检索，再把选中图合成成版式需要的几种尺寸。
    // 外部图库（Pixabay/Pexels/Openverse）在这台机器上不可达，所以默认只走本地库；
    // 配了 key/代理时 media.js 会自己升级成远程检索，这里的调用方式不变。
    const wantPhoto = (args.material || card.surface?.material) === 'photo';
    // 自动配图白名单：只有这些 kit 在图库里有稳定可信的同类素材。
    // ink 原先被排除（Pixabay 没有可信的水墨实拍）。接入 Pexafy 的语义检索后，"bamboo grove in morning mist"
    // 能稳定拿到真实竹林，所以它回到名单——但这张图的语义闸门仍是"竹子"，不是"水墨"。
    const KIT_PHOTO_SAFE = ['ink', 'classic', 'fresh', 'water', 'pop', 'comic', 'cute', 'flow'];
    let photoInfo = null;
    let bgPhoto = null;
    let schemes;
    // v3 走"图片当版式"：不是把图铺满再压暗，而是按 split/band/full 三套版式摆放，
    // 图片先过质量闸门（真实尺寸、体量、比例），再用 kit 的底色做安全区渐变。
    if (wantPhoto && card.engine === 'v3') {
      const kit = card.kit || String(card.id).replace(/^v3-/, '');
      let rec = null;
      if (args.photo && /^https?:/i.test(String(args.photo))) {
        const got = await fetchPhoto({ cwd, item: { id: 'user', url: args.photo, provider: 'user', license: '用户提供', page: '', credit: '用户提供' }, target: 'full' });
        rec = got.ok ? { ...got, kit } : null;
        if (!rec) photoInfo = { error: '图片未通过质量闸门', reason: got.reason, w: got.w, h: got.h };
      } else if (args.photo && fs.existsSync(String(args.photo))) {
        rec = { path: String(args.photo), file: path.basename(String(args.photo)), kit, provider: 'user', license: '用户提供', credit: '用户提供', w: 0, h: 0 };
      } else if (KIT_PHOTO_SAFE.includes(kit)) {
        const got = await ensurePhotos({ cwd, kit, want: 2, providers: args.providers && args.providers.length ? args.providers : undefined });
        rec = got.items[0] || null;
        photoInfo = { kit, report: got.report, candidates: got.items.length };
      } else {
        // 有些 kit 不该自动配图：图库里没有可信的同类素材，硬配就是给封面添乱。
        // ink（水墨书香）为例：Pixabay 没有"水墨画"照片，搜索会返回墨滴入水、红果枝、穿唐装的小孩——
        // 与其凑一张，不如保留纯矢量封面；用户真要实拍，把 photo=路径/URL 传进来即可。
        photoInfo = { kit, skipped: 'no-trustworthy-source', hint: '这套默认不接实拍；传 photo=<路径|URL> 可强制使用' };
      }
      if (rec) {
        bgPhoto = {
          href: await toDataUri(rec.path), credit: [rec.provider, rec.license].filter(Boolean).join(' · '),
          w: rec.w, h: rec.h, layout: args.photoLayout, file: rec.file,
        };
        photoInfo = { ...(photoInfo || {}), file: rec.file, w: rec.w, h: rec.h, license: rec.license, provider: rec.provider, quality: rec.w ? describeQuality(rec) : undefined };
      }
    }
    if (wantPhoto && card.engine !== 'v3') {
      const idx = await loadIndex(cwd);
      const intent = photoIntent({ tags: brief.keywords, colors: brief.palette, mood: brief.mood, prompt: args.prompt });
      const hits = queryMedia(idx, { tags: intent.tags, colors: intent.colors, aspect: 16 / 9, want: 6 });
      const item = hits[0];
      if (item) {
        const hero = await composePhoto({ cwd, item, width: 1920, height: 1080, scrim: 'bottom', scrimStrength: 0.9, scrimColor: '06101C', vignette: 0.24 });
        const split = await composePhoto({ cwd, item, width: 1037, height: 1080, scrim: 'none', vignette: 0.18 });
        const band = await composePhoto({ cwd, item, width: 1920, height: 497, scrim: 'none', vignette: 0.12 });
        if (hero.ok && split.ok && band.ok) {
          // toDataUri 是 async：漏 await 会把 Promise 拼进 href，整张图静默不显示
          const [heroUri, splitUri, bandUri] = await Promise.all([toDataUri(hero.path), toDataUri(split.path), toDataUri(band.path)]);
          const images = { hero: heroUri, split: splitUri, band: bandUri, plain: heroUri };
          schemes = (archetypes.length ? archetypes : PAGES_DEFAULT).slice(0, count).map((arch, i) =>
            composePhotoSchemeAuto({ card, palette: pal, archetype: arch, seed: seed + i * 7919, text: texts, images }));
          photoInfo = { id: item.id, file: item.file, source: item.source, tags: item.tags, scrim: 'bottom' };
        }
      }
    }
    if (!schemes) {
      schemes = composeSetAuto({
        card,
        count,
        archetypes: archetypes.length ? archetypes : PAGES_DEFAULT,
        paletteIds: [pal.id],
        seed,
        text: texts,
        background: bgPhoto || undefined,
      });
    }

    const manifest = persistRun(cwd, {
      prompt: args.prompt || '',
      briefInfo: { keywords: brief.keywords.slice(0, 12), palette: brief.palette, mood: brief.mood },
      material: photoInfo ? 'photo' : (card.surface?.material ?? 'auto'),
      motion: motionInfo ? { file: motionInfo.file, w: motionInfo.w, h: motionInfo.h, frames: motionInfo.frames } : null,
      photo: photoInfo,
      card,
      schemes,
      archetypes: archetypes.length ? archetypes : PAGES_DEFAULT,
      seed,
      texts,
    });

    // 合成卡落盘：stylegen 现场生成的卡写进 style-cards.json，
    // 下次同义提示词由 findCard(learned) 直接命中，且用户可以在 catalog 里看到它。
    if (card.synthetic) {
      try {
        const prev = loadLearned(p);
        const list = prev.filter((c) => c.id !== card.id);
        list.unshift({ ...card, learnedAt: new Date().toISOString(), learnedFrom: args.prompt || '' });
        fs.mkdirSync(path.dirname(p.cards), { recursive: true });
        fs.writeFileSync(p.cards, JSON.stringify(list.slice(0, 60), null, 2), 'utf8');
      } catch { /* 记忆失败不影响出图 */ }
    }

    // 设计记忆：把"什么提示词 → 什么家族/卡/配色"存下来，供后续检索与复用
    try {
      rememberStyle(cwd, {
        prompt: args.prompt || '',
        style: card.id,
        synthetic: Boolean(card.synthetic),
        family: synth ? synth.family.name : card.family,
        purpose: synth?.purpose?.id ?? synth?.purpose ?? null,
        palette: pal.name,
        paletteId: pal.id,
        seed,
        runId: manifest.runId,
      });
    } catch { /* 记忆失败不影响出图 */ }



    // ---- 可选：栅格化 / 动图 / 海报（同一份设计，换产物形态，不重做版式）
    const format = String(args.format || 'svg');
    const dir = path.join(p.assets, manifest.runId);
    const extras = { png: [], gif: null, poster: null, errors: [] };
    let elapsed = 0;

    if (format !== 'svg') {
      const t0 = Date.now();
      if (format === 'png' || format === 'all') {
        const scaleArg = Math.max(1, Math.min(3, Number(args.pngScale) || 2));
        // 每张图都要独立启动一次无头 Chrome：串行四张 30s+，全并发又会把重型滤镜页拖到超时，
        // 所以用 2 路并发——比串行快一倍，同时留出 CPU 给 Chrome 渲染。
        const queue = manifest.schemes.map((s, i) => ({ s, i }));
        const pngs = [];
        async function pngWorker() {
          while (queue.length) {
            const { s, i } = queue.shift();
            const out = path.join(dir, `${s.archetype}.png`);
            const r = await renderPng({
              svg: s.svg,
              width: s.width,
              height: s.height,
              scale: scaleArg,
              outPath: out,
              profileDir: path.join(os.tmpdir(), `psta-png-${process.pid}-${i}`),
            });
            if (r.ok) {
              s.png = rel(out);
              pngs.push(s.png);
            } else {
              extras.errors.push(`${s.archetype}: ${r.reason || "render-failed"}`);
            }
          }
        }
        await Promise.all([pngWorker(), pngWorker()]);
        extras.png = pngs;
      }

      if (format === 'gif' || format === 'all') {
        const gifW = Math.max(640, Math.min(1920, Number(args.gifWidth) || 1080));
        const gifH = Math.round((gifW * 9) / 16 / 2) * 2;
        const fpsArg = Math.max(6, Math.min(24, Number(args.fps) || 10));
        const framesArg = Math.max(8, Math.min(60, Number(args.frames) || 12));
        // composeFrames 返回 [{svg,index,phase}]，栅格层只要 svg 字符串
        // 等距页面有自己的动效（数据包流动 + 核心呼吸），不能用 v1 的标题入场帧
        const frameList = card?.engine === 'iso'
          ? composeIsoFrames({ card, pal, seed, text: texts, frames: framesArg })
          : composeFrames({ card, pal, seed, text: texts, frames: framesArg, fps: fpsArg });
        const frames = frameList.map((f) => f.svg);
        // 首帧当封面位图：GIF 在 PPT/WPS 里不一定能动，兜底图必须有
        const poster0 = path.join(dir, 'cover-frame.png');
        const pr = await renderPng({ svg: frames[0], width: gifW, height: gifH, scale: 1, outPath: poster0 });
        if (pr.ok) extras.png.push(rel(poster0));

        const gifPath = path.join(dir, 'cover.gif');
        const gr = await renderGif({ framesSvg: frames, width: gifW, height: gifH, fps: fpsArg, outPath: gifPath });
        if (gr.ok) {
          extras.gif = rel(gifPath);
          extras.gifMeta = { frames: frameList.length, fps: fpsArg, size: `${gifW}x${gifH}`, bytes: gr.bytes };
        } else {
          extras.errors.push(`gif: ${gr.reason || 'encode-failed'}`);
        }
      }

      if (format === 'poster' || format === 'all') {
        const ratio = POSTER_RATIOS[args.ratio] ? args.ratio : '9:16';
        // 海报的背景是 16:9 配方铺满裁切，v2 风格的网纹/六边形必须一起带过去，
        // 否则竖版会退化成一块纯渐变
        let posterOverlay = '';
        if ((card.engine ?? 'v1') === 'v2') {
          const v2 = await import('./源码/渲染层/矢量版式/v2.js');
          posterOverlay = v2.bgLayer(card, pal, mulberry32(hashString(`${card.id}|poster|${seed}`)));
        }
        const poster = composePoster({ card, pal, seed, text: texts, ratio, overlay: posterOverlay });
        const id = `${card.id}-poster-${pal.id}-${ratio.replace(':', 'x')}`;
        const svgFile = path.join(dir, 'poster.svg');
        fs.writeFileSync(svgFile, poster.svg, 'utf8');
        const pngFile = path.join(dir, 'poster.png');
        const rr = await renderPng({ svg: poster.svg, width: poster.width, height: poster.height, scale: 1, outPath: pngFile });
        const entry = {
          id,
          archetype: 'poster',
          archetypeName: `海报 ${ratio}`,
          styleId: card.id,
          styleName: card.name,
          paletteId: pal.id,
          paletteName: pal.name,
          width: poster.width,
          height: poster.height,
          ratio,
          svg: poster.svg,
          file: rel(svgFile),
          png: rr.ok ? rel(pngFile) : undefined,
        };
        manifest.schemes.push(entry);
        extras.poster = { ratio, svg: entry.file, png: entry.png };
      }
      if (format === 'pptx' || format === 'all') {
        // 可编辑导出：把 <text> 抽出来做文本框，背景只留视觉（不含文字），
        // 这样后期 harness 改内容时是改文字，而不是重画整页。
        // 1x（1920×1080）就够：13.33in 幻灯片对应 144dpi，2x 只会把 pptx 顶到 14MB
        const pages = [];
        const bgJobs = manifest.schemes
          .filter((s) => s.archetype !== 'poster')
          .map((s, idx) => {
            const { bgSvg, blocks } = extractText(s.svg);
            return {
              s, idx, bgSvg, blocks, bgPath: path.join(dir, `${s.archetype}-bg.png`),
              // 放映时 PowerPoint 会自己播 GIF；这里只负责把它放到和 SVG 动效层同一块区域
              pictures: motionInfo?.file && ['cover', 'section', 'closing'].includes(s.archetype)
                ? [motionPicture({ file: motionInfo.file, archetype: s.archetype })]
                : undefined,
            };
          })
          .filter((j) => j.blocks.length || true);

        // 两路并发：单页 Chrome 约 2-3s，四页串行会把 pptx 拖到 45s
        const bgQueue = bgJobs.slice();
        async function bgWorker() {
          while (bgQueue.length) {
            const job = bgQueue.shift();
            if (!job.blocks.length) {
              extras.errors.push(`${job.s.archetype}: no-text-extracted`);
              continue;
            }
            const r = await renderPng({
              svg: job.bgSvg,
              width: job.s.width,
              height: job.s.height,
              scale: 1,
              outPath: job.bgPath,
              profileDir: path.join(os.tmpdir(), `psta-bg-${process.pid}-${job.s.archetype}`),
            });
            // 并发完成顺序不等于页序：带上 idx，最后统一排序，否则 PPT 页序会乱跳
            if (r.ok) pages.push({ idx: job.idx, bgPng: job.bgPath, blocks: job.blocks, pictures: job.pictures });
            else extras.errors.push(`${job.s.archetype}: bg-${r.reason || 'render-failed'}`);
          }
        }
        await Promise.all([bgWorker(), bgWorker()]);
        pages.sort((a, b) => a.idx - b.idx);
        if (pages.length) {
          const out = path.join(dir, 'deck.pptx');
          const res = await buildPptx({
            pages,
            outPath: out,
            scriptPath: path.join(PKG_ROOT, 'scripts', 'make-pptx.py'),
          });
          if (res.ok) {
            extras.pptx = rel(out);
            extras.pptxMeta = { slides: pages.length, bytes: res.bytes, verified: res.verified === true };
          } else {
            extras.errors.push(`pptx: ${res.reason || 'build-failed'}`);
          }
        }
      }

      elapsed = Date.now() - t0;
    }

    // 把栅格产物写回契约，面板与后续脚本都只需要读 latest.json
    manifest.formats = { format, ...extras, elapsedMs: elapsed };
    fs.writeFileSync(p.latest, JSON.stringify(manifest), 'utf8');

    return JSON.stringify(
      {
        action: 'compose',
        ok: true,
        runId: manifest.runId,
        seed,
        format,
        style: manifest.style,
        palette: manifest.palette,
        preview: '.asset-studio/latest.json',
        schemes: manifest.schemes.map((s) => ({
          id: s.id,
          page: s.archetypeName,
          style: s.styleName,
          palette: s.paletteName,
          file: s.file,
          png: s.png,
          size: `${s.width}x${s.height}`,
        })),
        gif: extras.gif,
        poster: extras.poster,
        pptx: extras.pptx,
        elapsedMs: elapsed,
        errors: extras.errors.length ? extras.errors : undefined,
        next:
          format === 'svg'
            ? '右侧栏「素材工坊」已可预览这套方案；想要位图/动图/海报，再调用一次并给 format=png|gif|poster。'
            : '产物已落盘（见 png / gif / poster / pptx 字段）；pptx 内文字是真文本框，可直接交给 harness 改内容，背景仍是这套视觉。',
        fonts: FONT_STACKS ? Object.keys(FONT_STACKS) : [],
      },
      null,
      2,
    );
  },
});

export function apply(ctx) {
  ctx.effect(() => {
    const dispose = ctx.tools.register(definition);
    return () => dispose?.();
  }, 'ppt-asset-studio:tools');
}
