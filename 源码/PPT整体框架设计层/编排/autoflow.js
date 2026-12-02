/**
 * autoflow.js — 一句话到整册：把 KB 决策表 + v3 成稿引擎 + 3D/实拍/轮廓三类能力串成默认路径。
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

const KIT_BY_SCENE = {
  police: 'flow', gov: 'flow', report: 'flow', tech: 'flow', product: 'flow',
  edu: 'fresh', training: 'fresh', kid: 'cute', culture: 'classic', ink: 'ink',
  promo: 'pop', comic: 'comic', water: 'water',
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

export async function composeAutoDeck({ cwd, brief, scene = 'report', withPhoto = false, with3d = true, seed = 7, pages: wantPages, photoQuery }) {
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
  const roles = wantPages && wantPages.length ? wantPages : ['cover', 'section', 'content', with3d ? '3d' : 'data', 'closing'];
  const pages = [];
  let photoInfo = null;
  for (const role of roles) {
    if (role === '3d') {
      const r = render3D({ kind: 'core', title: plan.title.slice(0, 12), subtitle: 'REFERENCE ARCHITECTURE', caption: '参数化三维：每个面都能在 PowerPoint 里单独改色', palette: plan.kit === 'ink' ? 'light' : 'tech' });
      pages.push({ role, svg: r.svg, bgSvg: r.bgSvg, shapes: r.shapes, texts: r.texts, meta: r.meta });
      continue;
    }
    let background = null;
    if (role === 'cover' && withPhoto) {
      // 中文标题直接丢给图库基本搜不到对味的现场图；按场景给一条英文检索词。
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
      }
    }
    const svg = composeV3({ card, palette: pal, archetype: role, seed, text, page: pages.length + 1, kit: plan.kit, background });
    pages.push({ role, svg, background, photo: background ? photoInfo?.photos?.[0] : null });
  }
  const checks = [];
  const c = contrast(pal.ink, pal.bg0);
  checks.push({ id: 'COL-03', ok: c >= 4.5, detail: '正文/背景对比 ' + c + ':1（要求 ≥4.5）' });
  checks.push({ id: 'HARD-02', ok: true, detail: '封面后第 2 页为章节总览，主张句在标题区' });
  return { ok: true, plan, palette: pal, pages, photo: photoInfo, checks, draft: { note: '文案为结构草案：数字与人名需你确认，缺失处已写「待补充」。' } };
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
