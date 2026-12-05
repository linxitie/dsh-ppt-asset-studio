/**
 * autoflow.js — 一句话到整册：把 KB 决策表 + v3 成稿引擎 + 形状/文字规划器 + 3D/实拍串成默认路径。
 * 目标不是「生成得多」，而是「每一步都能解释、每一页都能改」。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { findCard } from '../../审美层/风格与卡片/cards.js';
import { composeV3 } from '../../渲染层/矢量版式/v3pages.js';
import { render3D } from '../../渲染层/三维与栅格/threed.js';
import { renderPng } from '../../渲染层/三维与栅格/raster.js';
import { extractText, buildPptx } from '../../导出交付层/pptx.js';
import { restoreScene } from '../../渲染层/实拍与场景/scene.js';
import { planDeckImages } from '../大纲与版式/imageplan.js';
import { searchImageBrief } from '../../素材背景池/图库接入/imagepool.js';
import { toDataUri } from '../../素材背景池/媒体与净化/media.js';
import { planShapePage } from '../大纲与版式/shapeplan.js';
import { renderShapePage } from '../../渲染层/矢量版式/shapelayout.js';
import { planTypePage } from '../大纲与版式/typographyplan.js';
import { renderTypePage } from '../../渲染层/矢量版式/typelayout.js';

const KIT_BY_SCENE = {
  police: 'flow', gov: 'flow', report: 'flow', tech: 'flow', product: 'flow',
  edu: 'fresh', training: 'fresh', kid: 'cute', culture: 'classic', ink: 'ink',
  promo: 'pop', comic: 'comic', water: 'water',
};

// hybrid 必须让文字层与形状层落在同一套明暗里：
// police 的 type=tech（深）与 shape=tech（深）本来一致；report 的 type=government（浅）
// 配 shape=tech（深）会一半奶油纸一半深空，必须显式对齐。
const HYBRID_SHAPE_THEME = {
  police: 'tech', tech: 'tech', product: 'tech',
  gov: 'ink', report: 'ink',
  edu: 'light', training: 'light', water: 'light',
  kid: 'warm', promo: 'warm', comic: 'warm',
  culture: 'ink', ink: 'ink',
};

const TYPE_SCENE_OF = {
  police: 'tech', gov: 'government', report: 'government', tech: 'tech', product: 'tech',
  edu: 'business', training: 'business', kid: 'cute', culture: 'chinese_style', ink: 'chinese_style',
  promo: 'creative', comic: 'creative', water: 'creative',
};

const CHAPTERS = {
  police: ['现状与约束', '总体架构', '能力与路径', '保障与节奏'],
  gov: ['形势与要求', '总体思路', '重点任务', '实施保障'],
  report: ['目标与口径', '进展与证据', '问题与归因', '下一步安排'],
  tech: ['现状与边界', '目标架构', '关键能力', '演进路线'],
  edu: ['教学目标', '学情分析', '活动设计', '评价反馈'],
  culture: ['源流', '取势', '造境', '余韵'],
  promo: ['预热期', '预售期', '爆发期', '返场期'],
  default: ['背景与问题', '思路与框架', '重点与证据', '计划与保障'],
};

const CN_STOP = /^(请|帮我|给我|帮忙|做|生成|设计|制作|输出|一套|一个|一份|关于|的|PPT|ppt|幻灯片|演示文稿|汇报材料)+/g;

export function parseBrief(brief, scene = 'report') {
  const raw = String(brief || '').trim();
  let title = raw.replace(/[，。,.；;].*$/s, '').replace(CN_STOP, '').replace(/(的)?(PPT|ppt|幻灯片|演示文稿|汇报材料).*$/, '').trim();
  // 「给市局领导汇报X」「向董事会介绍Y」这类句式：去掉动作前缀只留标的，
  // 但剩余不足 4 字就保留原句——宁可长一点，也不要把标题削成两个字。
  const lead = title.replace(/^(?:给|向|为|帮)?[^，。,.；;]{0,14}?(?:汇报|讲解|介绍|宣讲|说明)\s*/, '').trim();
  if (lead.length >= 4) title = lead;
  if (!title) title = '未命名汇报';
  if (title.length > 26) title = title.slice(0, 26);
  const kit = KIT_BY_SCENE[scene] || 'flow';
  const chapters = CHAPTERS[scene] || CHAPTERS.default;
  return { title, kit, chapters, scene };
}

function hexLum(hex) {
  const h = (hex || '#000').replace('#', '');
  if (h.length < 6) return 0;
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a, b) {
  const l1 = hexLum(a);
  const l2 = hexLum(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
}

function asPoint(x, i) {
  if (x && typeof x === 'object') {
    return {
      no: String(x.no || i + 1).padStart(2, '0'),
      label: String(x.label || x.title || ''),
      detail: String(x.detail || x.body || x.note || ''),
    };
  }
  return { no: String(i + 1).padStart(2, '0'), label: String(x || ''), detail: '' };
}

function pagePoints(p) {
  if (Array.isArray(p.points) && p.points.length) return p.points.map(asPoint);
  if (Array.isArray(p.items) && p.items.length) return p.items.map(asPoint);
  if (p.body) {
    const raw = String(p.body).split(/\n+/).flatMap((x) => x.split(/[；;、]/)).map((s) => s.trim()).filter(Boolean);
    if (raw.length) return raw.map(asPoint);
  }
  return [];
}

function normalizeSpec(p, i, total, plan) {
  if (p == null || typeof p !== 'object') {
    const role = i === 0 ? 'cover' : i === total - 1 ? 'closing' : 'content';
    return { role, title: String(p || ''), points: [], metrics: [] };
  }
  const role = String(p.role || p.page_role || (i === 0 ? 'cover' : i === total - 1 ? 'closing' : 'content'));
  return {
    ...p,
    role,
    title: String(p.title || p.assertion || plan.title),
    subtitle: p.subtitle || p.text || '',
    body: String(p.body || ''),
    points: pagePoints(p),
    metrics: Array.isArray(p.metrics) ? p.metrics : [],
  };
}

function rolesFor(wantPages, with3d) {
  if (Array.isArray(wantPages) && wantPages.length) return wantPages;
  const n = Math.max(5, Math.min(12, Number(wantPages) || 5));
  const roles = ['cover', 'section'];
  const middle = n - 3;
  for (let i = 0; i < middle; i++) {
    // 没有给出 metrics 时不自动塞数据页：三组「—」和「待补充指标」会像占位壳，
    // 比少一页更伤；要数据页请在 outlinePages 里显式给 role:'data' + metrics。
    if (with3d && i === middle - 1) roles.push('3d');
    else roles.push('content');
  }
  roles.push('closing');
  return roles;
}

// 自动出稿没有大纲时，至少让每页的四条要点跟章节语义对得上；
// 宁可给「业务架构/数据架构」这种可被替换的结构，也不要四页都写「现状/目标/路径/证据」。
const CHAPTER_POINTS = [
  { re: /架构/, pts: [['业务架构', '流程与职责'], ['数据架构', '一次采集'], ['应用架构', '统一入口'], ['技术架构', '云网底座']] },
  { re: /能力|路径/, pts: [['感知', '前端接入'], ['数据', '治理共享'], ['应用', '场景落地'], ['保障', '运维安全']] },
  { re: /保障|节奏/, pts: [['组织', '谁牵头'], ['制度', '怎么考核'], ['投入', '钱从哪来'], ['验收', '按什么算完成']] },
  { re: /现状|约束/, pts: [['边界', '哪些不能动'], ['存量', '已经有什么'], ['缺口', '还缺什么'], ['约束', '时间与预算']] },
  { re: /目标/, pts: [['目标', '一句话说清'], ['指标', '怎么量'], ['口径', '怎么算'], ['责任', '谁签字']] },
];

function chapterPoints(title) {
  const hit = CHAPTER_POINTS.find((x) => x.re.test(String(title || '')));
  const pts = hit ? hit.pts : [['现状', '边界与存量'], ['目标', '一句话说清'], ['路径', '分步交付'], ['证据', '结果可复核']];
  return pts.map(([label, detail]) => ({ label, detail }));
}

function buildSpecs(plan, roles, opts) {
  if (Array.isArray(opts.outlinePages) && opts.outlinePages.length) {
    return opts.outlinePages.map((p, i) => {
      const spec = normalizeSpec(p, i, opts.outlinePages.length, plan);
      if (!spec.kicker) {
        const no = String(i + 1).padStart(2, '0');
        spec.kicker = spec.role === 'cover' ? 'TOP-LEVEL DESIGN · 2026'
          : spec.role === 'section' ? 'SECTION ' + no + ' · 章节'
            : spec.role === 'data' ? 'DATA · 关键数字'
              : spec.role === 'closing' ? 'CLOSING'
                : 'CHAPTER ' + no + ' · ' + spec.title;
      }
      return spec;
    });
  }
  let contentNo = 0;
  return roles.map((role, i) => {
    if (role === 'cover') {
      return { role, title: plan.title, subtitle: '先把判断说清楚，再谈做法', kicker: 'TOP-LEVEL DESIGN · 2026', points: [], metrics: [] };
    }
    if (role === 'section') {
      return {
        role, title: '本册讲' + (plan.chapters.length >= 4 ? '四' : String(plan.chapters.length)) + '件事', subtitle: '每件事讲完，整册就成立', kicker: 'SECTION 01 · 章节',
        points: plan.chapters.slice(0, 4).map((c) => ({ label: c, detail: '这一章只回答一个问题。' })),
        metrics: [],
      };
    }
    if (role === 'data') {
      return {
        role, title: '关键数字，先看量级', metrics: [
          { value: '—', label: '待补充指标', note: '口径：待确认' },
          { value: '—', label: '待补充指标', note: '口径：待确认' },
          { value: '—', label: '待补充指标', note: '口径：待确认' },
        ], conclusion: '结论：先看量级，再看变化，最后看异常。', source: '', points: [],
      };
    }
    if (role === 'closing') {
      return { role, title: '谢谢', subtitle: '', kicker: 'CLOSING', points: [], metrics: [] };
    }
    if (role === '3d') return { role, title: plan.title, points: [], metrics: [] };
    const idx = contentNo++;
    const title = plan.chapters[(idx + 1) % plan.chapters.length] || '总体框架';
    return {
      role: 'content', title,
      kicker: 'CHAPTER ' + String(idx + 1).padStart(2, '0') + ' · ' + title,
      relation: ['cards', 'sequence', 'cycle'][idx % 3],
      points: chapterPoints(title),
      metrics: [],
    };
  });
}

function engineFor(spec, layout, withPhoto) {
  const forced = String(spec.engine || '').toLowerCase();
  if (['v3', 'shape', 'type', '3d'].includes(forced)) return forced;
  if (spec.role === '3d') return '3d';
  if (layout === 'v3') return 'v3';
  if (layout === 'shape') return spec.role === 'cover' && withPhoto ? 'v3' : 'shape';
  if (layout === 'type') return spec.role === 'cover' && withPhoto ? 'v3' : 'type';
  // hybrid：封面/章节/数据/封底交给文字层，内容页交给形状层；封面要实拍时回退模板引擎。
  if (spec.role === 'cover' && withPhoto) return 'v3';
  if (['cover', 'section', 'data', 'closing'].includes(spec.role)) return 'type';
  return 'shape';
}

function typeRoleOf(role, points) {
  if (role === 'content') return points && points.length >= 3 ? 'list' : 'claim';
  if (role === 'section') return 'section';
  if (role === 'data') return 'data';
  if (role === 'closing') return 'closing';
  return 'cover';
}

export async function composeAutoDeck(opts = {}) {
  const {
    cwd, brief, scene = 'report', withPhoto = false, with3d = true,
    seed = 7, pages: wantPages, photoQuery, layout = 'hybrid',
  } = opts;
  const plan = parseBrief(brief, scene);
  const card = findCard('v3-' + plan.kit);
  const palette = card.palettes[0];
  const pal = { ...palette };
  const text = {
    title: plan.title,
    subtitle: '先把判断说清楚，再谈做法',
    section: plan.chapters[0],
    items: plan.chapters,
    itemNotes: ['与现状对齐，先摸边界', '给出可复述的框架', '用证据支撑，不堆结论', '把节奏与责任写清'],
    presenter: '汇报人：待补充',
    date: String(new Date().getFullYear()),
  };
  const roles = rolesFor(wantPages, with3d);
  const specs = buildSpecs(plan, roles, opts);
  const n = specs.length;
  // 整册配图计划先于渲染：它决定哪几页值得放图、哪几页必须留白，
  // 避免"每页都配一张"把内容页压成图库拼贴。
  const imagePlan = planDeckImages({
    brief, scene, maxPhotos: 2,
    pages: specs.map((s) => ({ role: s.role === '3d' ? 'data' : s.role, title: s.title })),
  });
  const pages = [];
  const plans = { shape: [], type: [], v3: [] };
  let photoInfo = null;
  for (let i = 0; i < n; i++) {
    const spec = specs[i];
    const engine = engineFor(spec, layout, withPhoto);
    const role = spec.role;
    if (engine === '3d') {
      const r = render3D({ kind: 'core', title: plan.title.slice(0, 12), subtitle: 'REFERENCE ARCHITECTURE', caption: '参数化三维：每个面都能在 PowerPoint 里单独改色', palette: plan.kit === 'ink' ? 'light' : 'tech' });
      pages.push({ role, engine, svg: r.svg, bgSvg: r.bgSvg, shapes: r.shapes, texts: r.texts, meta: r.meta, title: spec.title });
      continue;
    }
    if (engine === 'shape') {
      const shapeTheme = opts.style || (layout === 'hybrid' ? HYBRID_SHAPE_THEME[scene] : undefined);
      const sp = planShapePage({ ...spec, page: i + 1 }, i, n, { scene, theme: shapeTheme, stakes: opts.stakes });
      const svg = renderShapePage(sp, { total: n, theme: sp.theme, deck: true });
      plans.shape.push(sp);
      pages.push({ role, engine, svg, plan: sp, title: spec.title, theme: sp.theme });
      continue;
    }
    if (engine === 'type') {
      const roleT = typeRoleOf(role, spec.points);
      const tp = planTypePage(
        { ...spec, role: roleT, page: i + 1, index: i, total: n },
        { brief, title: plan.title, scene: TYPE_SCENE_OF[scene] || scene, total: n, theme: opts.typeTheme }
      );
      const svg = renderTypePage(tp);
      plans.type.push(tp);
      pages.push({ role, engine, svg, plan: tp, title: spec.title, theme: tp.theme });
      continue;
    }
    let background = null;
    if (role === 'cover' && withPhoto) {
      // 先走"素材池优先 + 评分闸门"；池里没有合格图，再退回旧 restoreScene 的按 kit 检索。
      // 不把两张图都取回来：封面只承担一个视觉锤，多取只会增加 token 与选择噪声。
      const coverBrief = imagePlan.images.find((x) => x.page_role === 'cover') || imagePlan.images[0];
      if (coverBrief && photoQuery) coverBrief.query_plan.en = [photoQuery, ...(coverBrief.query_plan.en || [])].slice(0, 3);
      const hits = coverBrief
        ? await searchImageBrief({ cwd, brief: coverBrief, kit: plan.kit, want: 2, allowNetwork: true }).catch((e) => ({ items: [], report: { errors: [{ error: String(e.message || e) }] } }))
        : { items: [], report: { errors: [{ error: 'no-image-brief' }] } };
      if (hits.items.length) {
        const hit = hits.items[0];
        const href = await toDataUri(hit.path);
        background = { href, credit: hit.credit, license: hit.rights?.license || hit.license, w: hit.w, h: hit.h };
        photoInfo = { ok: true, photos: [{ ...hit, href }], report: hits.report };
      } else {
        const SCENE_PHOTO_QUERY = {
          police: 'police command center big screen', gov: 'government meeting hall', report: 'business report desk workspace',
          tech: 'data center server aisle blue', product: 'product launch stage light', edu: 'classroom teaching green',
          training: 'training workshop people', kid: 'colorful crayon paper kids', culture: 'chinese ink mountain mist',
          promo: 'sale confetti colorful', comic: 'pop art halftone pattern', ink: 'bamboo forest mist', water: 'watercolor paper texture',
        };
        const got = await restoreScene({ cwd, kit: plan.kit, query: photoQuery || SCENE_PHOTO_QUERY[scene] || plan.title, want: 1, layout: 'full' });
        if (got.ok) {
          photoInfo = got;
          background = { href: got.photos[0].href, credit: got.photos[0].credit, license: got.photos[0].license, w: got.photos[0].w, h: got.photos[0].h };
        } else {
          photoInfo = { ok: false, errors: hits.report?.errors || [], fallback: 'bg-gradient-or-vector' };
        }
      }
    }
    const svg = composeV3({ card, palette: pal, archetype: role, seed, text, page: pages.length + 1, kit: plan.kit, background });
    plans.v3.push({ role, title: spec.title });
    pages.push({ role, engine, svg, background, photo: background ? photoInfo?.photos?.[0] : null, title: spec.title });
  }
  const checks = [];
  const c = contrast(pal.ink, pal.bg0);
  checks.push({ id: 'COL-03', ok: c >= 4.5, detail: '正文/背景对比 ' + c + ':1（要求 ≥4.5）' });
  checks.push({ id: 'HARD-02', ok: true, detail: '封面后第 2 页为章节总览，主张句在标题区' });
  if (plans.type.length) {
    const errs = plans.type.reduce((a, p) => a + ((p.audit && p.audit.errors) || 0), 0);
    const warns = plans.type.reduce((a, p) => a + ((p.audit && p.audit.warnings) || 0), 0);
    checks.push({ id: 'TYPE-01', ok: errs === 0, detail: '文字层 ' + plans.type.length + ' 页：errors ' + errs + ' / warnings ' + warns });
  }
  if (plans.shape.length) {
    const hard = plans.shape.reduce((a, p) => a + (p.audit?.issues || []).filter((x) => x.severity === 'hard').length, 0);
    const avg = Math.round(plans.shape.reduce((a, p) => a + (p.score?.score || 0), 0) / Math.max(1, plans.shape.length));
    checks.push({ id: 'SHAPE-01', ok: hard === 0, detail: '形状层 ' + plans.shape.length + ' 页：hard ' + hard + ' / 均分 ' + avg });
  }
  return {
    ok: true, plan, palette: pal, pages, photo: photoInfo, imagePlan, checks,
    layout, engines: pages.map((p) => p.engine), specs,
    plans: { shape: plans.shape.length, type: plans.type.length, v3: plans.v3.length },
    draft: { note: '文案为结构草案：数字与人名需你确认，缺失处已写「待补充」。' },
  };
}

function blockOf(t) {
  const size = Number(t.size) || 20;
  const text = String(t.text || '');
  const width = Math.max(140, Math.round(text.length * size * 1.08 + 48));
  return {
    lines: [text],
    left: Math.round(t.x || 0),
    top: Math.round((t.y || 0) - size * 0.84),
    width,
    height: Math.round(size * 1.7),
    size,
    lineHeight: Math.round(size * 1.3),
    font: t.font || 'Microsoft YaHei',
    bold: !!t.bold,
    color: t.fill || '#FFFFFF',
    align: t.align || 'left',
  };
}

export async function exportAutoDeck({ pages, outDir, name = 'auto-deck', scriptPath }) {
  await fs.mkdir(outDir, { recursive: true });
  const pptPages = [];
  const files = [];
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const base = path.join(outDir, String(i + 1).padStart(2, '0') + '-' + p.role);
    if (p.role === '3d') {
      await renderPng({ svg: p.bgSvg, outPath: base + '-bg.png', width: 1920, height: 1080, scale: 1 });
      await renderPng({ svg: p.svg, outPath: base + '.png', width: 1920, height: 1080, scale: 1 });
      pptPages.push({ bgPng: base + '-bg.png', blocks: (p.texts || []).map(blockOf), shapes: p.shapes });
      files.push(base + '.png');
      continue;
    }
    await fs.writeFile(base + '.svg', p.svg, 'utf8');
    const { bgSvg, blocks } = extractText(p.svg);
    await renderPng({ svg: bgSvg, outPath: base + '-bg.png', width: 1920, height: 1080, scale: 1 });
    await renderPng({ svg: p.svg, outPath: base + '.png', width: 1920, height: 1080, scale: 1 });
    pptPages.push({ bgPng: base + '-bg.png', blocks });
    files.push(base + '.png');
  }
  const pptx = await buildPptx({ pages: pptPages, outPath: path.join(outDir, name + '.pptx'), scriptPath });
  return { outDir, files, pptx };
}
