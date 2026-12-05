/**
 * 整册形状规划（PPT 整体框架设计层 · 大纲与版式）
 *
 * 输入用户需求或大纲，输出"每页该不该有形状、是什么角色、落在哪几个框里"。
 * 只做几何与判断，不渲染；渲染在 源码/渲染层/矢量版式/shapelayout.js。
 *
 * 坐标系用英寸（13.333 × 7.5），和 PPT 一致；渲染层统一 ×144 转成 1920×1080 像素。
 */

import {
  SHAPE_GEOMETRY, SHAPE_FAMILIES, SHAPE_RECIPES,
  normalizeShapePageRole, inferRelation, countParallel, isTextLight,
  decideShapeRole, effectFor, geometryAudit, scoreShapePlan,
} from '../../审美层/主题配方/shapekb.js';

const W = SHAPE_GEOMETRY.slide.width;
const H = SHAPE_GEOMETRY.slide.height;
const M = 0.72;
const CONTENT_TOP = 2.15;
const CONTENT_H = 4.35;

const THEME_OF_SCENE = {
  police: 'tech', gov: 'tech', report: 'tech', tech: 'tech', product: 'tech',
  edu: 'light', training: 'light', kid: 'warm', culture: 'ink', ink: 'ink',
  water: 'light', promo: 'warm', comic: 'warm',
};

function splitPoints(body = '', fallback = '') {
  const raw = String(body || '')
    .split(/\n+/)
    .flatMap((line) => line.split(/(?:^|\s)\d+[.、)]\s+|[-•·]\s*|[、；;]/))
    .map((s) => s.replace(/^[#*\-•·]\s*/, '').replace(/^\d+[.、)]\s+/, '').trim())
    .filter(Boolean);
  const list = raw.length ? raw : String(fallback || '').split(/[、；;]/).map((s) => s.trim()).filter(Boolean);
  return (list.length ? list : ['待补充']).slice(0, 5).map((s, i) => {
    const m = s.match(/^([^：:]{2,14})[：:]\s*(.+)$/);
    return m
      ? { no: String(i + 1).padStart(2, '0'), label: m[1].trim(), detail: m[2].trim() }
      : { no: String(i + 1).padStart(2, '0'), label: s.length > 14 ? s.slice(0, 14) : s, detail: s.length > 14 ? s.slice(14) : '' };
  });
}

function pointsOf(page = {}) {
  // 大纲工具通常已给出结构化 points；优先用它，避免把标签与说明重新拼成字符串再切。
  if (Array.isArray(page.points) && page.points.length) {
    return page.points.slice(0, 5).map((s, i) => {
      const o = s && typeof s === 'object' ? s : { label: String(s || '') };
      return { no: String(o.no || i + 1).padStart(2, '0'), label: String(o.label || o.title || ''), detail: String(o.detail || o.note || '') };
    });
  }
  return splitPoints(page.body || '', page.title || '');
}

function countOf(page) {
  const p = pointsOf(page);
  return Math.max(2, Math.min(5, p.length));
}

function cards(page) {
  const pts = pointsOf(page);
  const n = Math.min(4, pts.length);
  const gap = 0.32;
  const totalW = W - M * 2;
  const cw = n === 1 ? totalW : (totalW - gap * (n - 1)) / n;
  const shapes = [];
  for (let i = 0; i < n; i++) {
    shapes.push({
      id: 'card-' + (i + 1), preset: 'roundRect', role: 'card',
      geometry: { left: +(M + i * (cw + gap)).toFixed(3), top: CONTENT_TOP, width: +cw.toFixed(3), height: 3.6, unit: 'in' },
      text: { label: pts[i].label, detail: pts[i].detail, no: pts[i].no },
      fill: i === 0 && page.shape_role === 'emphasis' ? 'accent' : 'panel',
      line: 'hairline', effects: 'FX-01',
    });
  }
  return shapes;
}

function steps(page) {
  const pts = pointsOf(page);
  const n = Math.min(5, Math.max(2, pts.length));
  const gap = 0.34;
  const totalW = W - M * 2;
  const cw = (totalW - gap * (n - 1)) / n;
  const shapes = [];
  for (let i = 0; i < n; i++) {
    const left = M + i * (cw + gap);
    shapes.push({
      id: 'node-' + (i + 1), preset: 'roundRect', role: 'node',
      geometry: { left: +left.toFixed(3), top: 3.05, width: +cw.toFixed(3), height: 2.1, unit: 'in' },
      text: pts[i], fill: i === 1 ? 'accent' : 'panel', line: 'hairline', effects: 'FX-01',
    });
    if (i < n - 1) {
      shapes.push({
        id: 'link-' + (i + 1), preset: 'arrow', role: 'connector',
        geometry: { left: +(left + cw + 0.045).toFixed(3), top: 3.98, width: +(gap - 0.09).toFixed(3), height: 0.24, unit: 'in' },
        from: 'node-' + (i + 1), to: 'node-' + (i + 2), fill: 'accent2', line: 'none',
      });
    }
  }
  return shapes;
}

function cycle(page) {
  const pts = pointsOf(page);
  const n = Math.min(4, Math.max(2, pts.length));
  const cx = 8.35, cy = 4.15, r = 1.55;
  const shapes = [{
    id: 'ring', preset: 'ring', role: 'connector',
    geometry: { left: +(cx - r).toFixed(3), top: +(cy - r).toFixed(3), width: +(r * 2).toFixed(3), height: +(r * 2).toFixed(3), unit: 'in' },
    fill: 'none', line: 'accent', effects: 'none',
  }];
  const spots = [[cx, cy - r - 0.45], [cx + r + 0.15, cy - 0.45], [cx, cy + r - 0.05], [cx - r - 1.75, cy - 0.45]];
  for (let i = 0; i < n; i++) {
    const [x, y] = spots[i];
    shapes.push({
      id: 'cycle-' + (i + 1), preset: 'roundRect', role: 'node',
      geometry: { left: +x.toFixed(3), top: +y.toFixed(3), width: 1.65, height: 0.9, unit: 'in' },
      text: pts[i], fill: i === 0 ? 'accent' : 'panel', line: 'hairline', effects: 'FX-01',
    });
  }
  return shapes;
}

function compare(page) {
  const pts = pointsOf(page);
  const gap = 0.36;
  const cw = (W - M * 2 - gap) / 2;
  const shapes = [];
  for (let i = 0; i < 2; i++) {
    shapes.push({
      id: 'side-' + (i + 1), preset: 'cutCorner', role: 'panel',
      geometry: { left: +(M + i * (cw + gap)).toFixed(3), top: CONTENT_TOP, width: +cw.toFixed(3), height: CONTENT_H, unit: 'in' },
      text: { label: i === 0 ? '现状' : '目标', detail: pts[i]?.detail || pts[i]?.label || '' },
      fill: i === 0 ? 'panel' : 'accent', line: 'hairline', effects: 'FX-01',
    });
  }
  shapes.push({
    id: 'vs', preset: 'diamond', role: 'badge',
    geometry: { left: +(W / 2 - 0.42).toFixed(3), top: +(CONTENT_TOP + CONTENT_H / 2 - 0.42).toFixed(3), width: 0.84, height: 0.84, unit: 'in' },
    text: { label: 'VS', detail: '' }, fill: 'bg0', line: 'accent', effects: 'none',
  });
  return shapes;
}

function metrics(page) {
  const pts = pointsOf(page);
  const n = Math.min(3, Math.max(1, pts.length));
  const gap = 0.3;
  const cw = (W - M * 2 - gap * (n - 1)) / n;
  const shapes = [];
  for (let i = 0; i < n; i++) {
    shapes.push({
      id: 'metric-' + (i + 1), preset: 'roundRect', role: 'card',
      geometry: { left: +(M + i * (cw + gap)).toFixed(3), top: CONTENT_TOP + 0.55, width: +cw.toFixed(3), height: 3.3, unit: 'in' },
      text: { label: pts[i]?.label || '指标', detail: pts[i]?.detail || '' },
      fill: i === 0 ? 'accent' : 'panel', line: 'hairline', effects: 'FX-01',
    });
  }
  return shapes;
}

function cover(page) {
  const shapes = [
    { id: 'field', preset: 'rect', role: 'decoration', bleed: true, geometry: { left: 7.25, top: 0, width: 6.083, height: 7.5, unit: 'in' }, fill: 'panel', line: 'none', effects: 'none' },
    { id: 'ringA', preset: 'ring', role: 'decoration', geometry: { left: 8.35, top: 0.95, width: 4.1, height: 4.1, unit: 'in' }, fill: 'none', line: 'accent', effects: 'none' },
    { id: 'ringB', preset: 'ring', role: 'decoration', geometry: { left: 9.0, top: 1.6, width: 2.8, height: 2.8, unit: 'in' }, fill: 'none', line: 'hairline', effects: 'none' },
    { id: 'diamond', preset: 'diamond', role: 'decoration', geometry: { left: 9.72, top: 2.32, width: 1.36, height: 1.36, unit: 'in' }, fill: 'none', line: 'accent2', effects: 'none' },
    { id: 'plate1', preset: 'plate', role: 'decoration', geometry: { left: 8.25, top: 4.95, width: 3.75, height: 0.58, unit: 'in' }, fill: 'panel', line: 'hairline', effects: 'FX-01', text: { label: '01 / ORBIT', detail: '环形坐标' } },
    { id: 'plate2', preset: 'plate', role: 'decoration', geometry: { left: 8.52, top: 5.5, width: 3.75, height: 0.58, unit: 'in' }, fill: 'panel', line: 'hairline', effects: 'FX-01', text: { label: '02 / LAYER', detail: '层叠秩序' } },
    { id: 'plate3', preset: 'plate', role: 'decoration', geometry: { left: 8.79, top: 6.05, width: 3.75, height: 0.58, unit: 'in' }, fill: 'panel', line: 'hairline', effects: 'FX-01', text: { label: '03 / GRID', detail: '网格定位' } },
    { id: 'bar', preset: 'rect', role: 'decoration', geometry: { left: 7.62, top: 1.05, width: 0.055, height: 3.9, unit: 'in' }, fill: 'accent', line: 'none', effects: 'none' },
  ];
  return shapes;
}

function closing(page) {
  return [
    { id: 'ringA', preset: 'ring', role: 'decoration', geometry: { left: 4.75, top: 1.05, width: 3.8, height: 3.8, unit: 'in' }, fill: 'none', line: 'accent', effects: 'none' },
    { id: 'ringB', preset: 'ring', role: 'decoration', geometry: { left: 5.25, top: 1.55, width: 2.8, height: 2.8, unit: 'in' }, fill: 'none', line: 'hairline', effects: 'none' },
    { id: 'diamond', preset: 'diamond', role: 'decoration', geometry: { left: 6.16, top: 2.46, width: 0.98, height: 0.98, unit: 'in' }, fill: 'none', line: 'accent2', effects: 'none' },
    { id: 'rule', preset: 'rect', role: 'decoration', geometry: { left: 5.3, top: 5.35, width: 2.7, height: 0.03, unit: 'in' }, fill: 'accent2', line: 'none', effects: 'none' },
  ];
}

function layoutFor(page, roleInfo) {
  const rel = page.relation || roleInfo.relation;
  if (page.page_role === 'closing') return { id: 'closing', shapes: closing(page) };
  if (roleInfo.shape_role === 'creative') return { id: 'cover', shapes: cover(page) };
  if (page.page_role === 'data') return { id: 'metrics', shapes: metrics(page) };
  if (rel === 'comparison') return { id: 'compare', shapes: compare(page) };
  const nPts = pointsOf(page).length;
  if (rel === 'cycle' && nPts >= 3) return { id: 'cycle', shapes: cycle(page) };
  if (['sequence', 'dependency', 'cause'].includes(rel) && nPts >= 3) return { id: 'steps', shapes: steps(page) };
  return { id: 'cards', shapes: cards(page) };
}

function roleOf(page, index, total) {
  if (page && typeof page === 'object' && page.role) return normalizeShapePageRole(page.role, index);
  const t = String(page && page.title || page || '');
  if (index === 0) return 'cover';
  if (index === total - 1 || /谢谢|感谢|封底|结束/.test(t)) return 'closing';
  if (/^第[一二三四五六七八九十\d]+[章节部分]/.test(t)) return 'section';
  if (/(亿|万|%|％|分钟|小时|倍)/.test(t) || (/\d/.test(t) && !/[、，,]/.test(t))) return 'data';
  return 'content';
}

export function planShapePage(page = {}, index = 0, total = 1, opts = {}) {
  const role = roleOf(page, index, total);
  const title = String(page.title || page.assertion || page || '页面');
  const body = String(page.body || page.notes || '');
  const relation = page.relation || inferRelation({ title, body });
  const info = decideShapeRole({
    pageRole: role, title, body, relation,
    emphasis: page.emphasis === true || /核心|关键|唯一|最重要/.test(title),
    creative: page.creative, stakes: opts.stakes || page.stakes || 'normal',
  });
  const layout = layoutFor({ ...page, page_role: role, relation }, info);
  const theme = opts.theme || page.theme || THEME_OF_SCENE[opts.scene] || 'tech';
  const plan = {
    page: index + 1,
    page_role: role,
    assertion: title,
    kicker: page.kicker || '',
    body,
    relation,
    shape_role: info.shape_role,
    shape_family: info.shape_family,
    recipe: info.recipe,
    effect_level: info.effect_level,
    theme,
    layout: layout.id,
    shapes: layout.shapes,
    connectors: layout.shapes.filter((s) => s.role === 'connector').map((s) => s.id),
    effect: effectFor(info, { dark: ['tech', 'gold'].includes(theme) }),
    rationale: info.rationale,
    alternatives: info.alternatives,
    risks: info.downgrade ? [info.downgrade] : [],
    source_refs: ['SHAPE-KB §4', info.shape_family, info.recipe].filter(Boolean),
    points: pointsOf(page),
  };
  const audit = geometryAudit(plan.shapes, { pageRole: role });
  const score = scoreShapePlan(plan);
  return { ...plan, audit, score };
}

export function planDeckShapes({ pages = [], brief = '', scene = 'report', theme, stakes = 'normal', creative } = {}) {
  const raw = Array.isArray(pages) && pages.length ? pages : [brief || '页面'];
  const norm = raw.map((p, i) => (p && typeof p === 'object' ? p : { role: roleOf(p, i, raw.length), title: String(p) }));
  const planned = norm.map((p, i) => planShapePage(p, i, norm.length, { scene, theme, stakes, creative }));
  const byRole = {};
  const byFamily = {};
  for (const p of planned) {
    byRole[p.shape_role] = (byRole[p.shape_role] || 0) + 1;
    byFamily[p.shape_family] = (byFamily[p.shape_family] || 0) + 1;
  }
  return {
    ok: true,
    brief,
    scene,
    summary: {
      pages: planned.length,
      byRole,
      byFamily,
      creative: planned.filter((p) => p.shape_role === 'creative').length,
      emphasis: planned.filter((p) => p.shape_role === 'emphasis').length,
      hardIssues: planned.reduce((n, p) => n + p.audit.issues.filter((x) => x.severity === 'hard').length, 0),
      avgScore: +(planned.reduce((n, p) => n + p.score.score, 0) / Math.max(1, planned.length)).toFixed(3),
    },
    pages: planned,
  };
}

export function shapePlanMarkdown(plan) {
  const lines = ['# 形状规划 · ' + (plan.brief || ''), '', '| # | 页型 | 判断句 | 角色 | 族 | 版式 | 分数 |', '|---|---|---|---|---|---|---|'];
  for (const p of plan.pages) {
    lines.push('| ' + p.page + ' | ' + p.page_role + ' | ' + String(p.assertion).replace(/\|/g, '/') + ' | ' + p.shape_role + ' | ' + p.shape_family + ' | ' + p.layout + ' | ' + p.score.score + ' |');
  }
  return lines.join('\n');
}