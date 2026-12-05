/**
 * 图标页规划（PPT 整体框架设计层 · 大纲与版式）
 *
 * 只做：读页面语义 → 判断要不要图标、图标承担什么角色 → 选版式 → 给安全坐标。
 * 不联网、不渲染；图标路径由 iconsource 取，画由 iconlayout 画。
 *
 * 坐标单位是 1920×1080 画布 px。为什么不用英寸：图标是"视觉零件"，
 * 与形状层的英寸坐标系分开，避免 144 倍换算产生半像素漂移。
 */
import {
  ICON_GEOMETRY, ICON_ROLES, ICON_SCENES, ICON_SEMANTICS,
  decideIconNeed, normalizePageRole, normalizeScene, queryFor, semanticFor,
  styleFor, countParallelText, auditIconPlan,
} from '../../审美层/主题配方/iconkb.js';

const W = 1920;
const H = 1080;

function clean(s = '') { return String(s || '').replace(/\s+/g, ' ').trim(); }
function charLen(s = '') { return [...String(s || '')].length; }
function wrapText(s, maxChars, maxLines = 2) {
  const chars = [...String(s || '')];
  const lines = [];
  for (let i = 0; i < chars.length && lines.length < maxLines; i += maxChars) {
    let line = chars.slice(i, i + maxChars).join('');
    if (i + maxChars < chars.length && lines.length === maxLines - 1) line = line.slice(0, -1) + '…';
    lines.push(line);
  }
  return lines.length ? lines : [''];
}

export function normalizeIconPage(x, i, total) {
  if (x && typeof x === 'object') {
    const role = normalizePageRole(x.role || x.page_role, i, total);
    const points = Array.isArray(x.points) ? x.points : Array.isArray(x.items) ? x.items : [];
    return {
      ...x,
      page: x.page || i + 1,
      page_role: role,
      title: clean(x.title || x.claim || x.assertion || ''),
      body: clean(x.body || x.subtitle || ''),
      points: points.map((p) => (p && typeof p === 'object'
        ? { label: clean(p.label || p.title || ''), detail: clean(p.detail || p.body || p.note || ''), query: p.query }
        : { label: clean(p), detail: '' })),
      metrics: Array.isArray(x.metrics) ? x.metrics : [],
      left: Array.isArray(x.left) ? x.left : [],
      right: Array.isArray(x.right) ? x.right : [],
    };
  }
  return { page: i + 1, page_role: normalizePageRole('', i, total), title: clean(x), body: '', points: [], metrics: [], left: [], right: [] };
}

function pointsFromBody(body) {
  return String(body || '')
    .split(/[、；;\n]+/)
    .map((s) => s.replace(/^\s*(?:\d+[.、)]|[-•·])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 6)
    .map((label) => ({ label, detail: '' }));
}

function pageSignals(p) {
  const all = [p.title, p.body, ...p.points.map((x) => x.label + ' ' + x.detail)].join(' ');
  return {
    process: /流程|步骤|闭环|链路|路径|阶段|发起|研判|下发|处置|验收/.test(all) || /先[^。；]{0,24}再/.test(all) || (p.points.length >= 4 && /闭环|一圈|process|flow/.test(all)),
    compare: /对比|相比|优劣|差异|技防|人防|之前|之后|vs|VS/.test(all) || (p.left.length > 0 && p.right.length > 0),
    metrics: p.metrics.length >= 2 || p.points.some((x) => /\d|%|亿|万|分钟|小时/.test(x.label)),
  };
}

function chooseLayout(p) {
  if (p.layout && ['cover', 'grid', 'process', 'metrics', 'compare', 'closing', 'section'].includes(p.layout)) return p.layout;
  const role = p.page_role;
  if (role === 'cover') return 'cover';
  if (role === 'closing') return 'closing';
  if (role === 'section') return 'section';
  const sig = pageSignals(p);
  if (sig.compare) return 'compare';
  if (sig.metrics && p.page_role === 'data') return 'metrics';
  if (sig.process && p.points.length >= 3) return 'process';
  if (sig.metrics) return 'metrics';
  return 'grid';
}

function basePage(p, i, total, opts) {
  const scene = normalizeScene(opts.scene || p.scene || 'business');
  const family = opts.family || styleFor(scene).family;
  const style = styleFor(scene, family);
  const layout = chooseLayout(p);
  const need = decideIconNeed({
    pageRole: p.page_role, title: p.title, body: p.body, points: p.points,
    scene, explicit: opts.icons === false ? false : (p.icons === false ? false : null),
    decorative: opts.decorative === true || p.decorative === true,
  });
  return { p, i, total, scene, style, layout, need };
}

function mkIcon({ label, detail = '', query, role, family, box, size, slot, tone = 'default' }) {
  const q = query || queryFor(label);
  return {
    label: clean(label), detail: clean(detail), query: q, role, family,
    box, size, slot, tone,
    semantic: semanticFor(label) || null,
  };
}

function gridPlan(p, base) {
  const pts = (p.points.length ? p.points : pointsFromBody(p.body)).slice(0, 6);
  const n = pts.length;
  if (n < 2) return null;
  const cols = n <= 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const gap = 28;
  const x0 = 120, y0 = 318;
  const w = cols === 2 ? 810 : 530;
  const h = rows === 1 ? 520 : 300;
  const icons = [];
  pts.forEach((pt, idx) => {
    const c = idx % cols, r = Math.floor(idx / cols);
    const x = x0 + c * (w + gap), y = y0 + r * (h + gap);
    const size = 64;
    const box = { x: x + 42, y: y + 42, w: size, h: size };
    icons.push(mkIcon({ label: pt.label, detail: pt.detail, query: pt.query, role: base.need.role === 'emphasis' ? 'emphasis' : (base.need.role || 'explanation'), family: base.style.family, box, size, slot: 'card-' + (idx + 1) }));
  });
  return { layout: 'grid', icons, cards: { cols, rows, x0, y0, w, h, gap }, header: { title: p.title, body: p.body } };
}

function processPlan(p, base) {
  const pts = (p.points.length ? p.points : pointsFromBody(p.body)).slice(0, 5);
  if (pts.length < 2) return null;
  const n = pts.length;
  const x0 = 130, step = (W - 260) / n;
  const y = 512;
  const icons = pts.map((pt, i) => {
    const size = 48;
    const cx = x0 + step * (i + 0.5);
    const box = { x: cx - size / 2, y: y - size / 2, w: size, h: size };
    return mkIcon({ label: pt.label, detail: pt.detail, query: pt.query, role: 'navigation', family: base.style.family, box, size, slot: 'step-' + (i + 1) });
  });
  return { layout: 'process', icons, steps: { n, x0, step, y, circle: 104, labelY: y + 116, detailY: y + 156 }, header: { title: p.title, body: p.body } };
}

function metricsPlan(p, base) {
  const ms = (p.metrics.length ? p.metrics : p.points).slice(0, 3);
  if (ms.length < 2) return null;
  const icons = ms.map((m, i) => {
    const size = 52;
    const x = 120 + i * 600;
    const label = clean(m.label || m.name || '');
    return mkIcon({ label, detail: clean(m.detail || ''), query: m.query, role: 'data', family: base.style.family, box: { x, y: 330, w: size, h: size }, size, slot: 'metric-' + (i + 1), tone: 'metric' });
  });
  return { layout: 'metrics', icons, metrics: ms.map((m, i) => ({ value: clean(m.value || m.num || ''), label: clean(m.label || ''), detail: clean(m.detail || ''), x: 120 + i * 600 })), header: { title: p.title, body: p.body } };
}

function comparePlan(p, base) {
  let left = p.left; let right = p.right;
  if (!left.length || !right.length) {
    const pts = p.points.length ? p.points : pointsFromBody(p.body);
    const half = Math.ceil(pts.length / 2);
    left = left.length ? left : pts.slice(0, half);
    right = right.length ? right : pts.slice(half);
  }
  const cols = [
    { side: 'left', x: 120, w: 800, items: left.slice(0, 3) },
    { side: 'right', x: 1000, w: 800, items: right.slice(0, 3) },
  ];
  const icons = [];
  for (const col of cols) {
    col.items.forEach((it, i) => {
      const label = clean(it.label || it);
      const detail = clean(it.detail || '');
      const size = 44;
      const y = 420 + i * 150;
      icons.push(mkIcon({ label, detail, query: it.query, role: 'explanation', family: base.style.family, box: { x: col.x + 40, y, w: size, h: size }, size, slot: col.side + '-' + (i + 1) }));
    });
  }
  return { layout: 'compare', icons, compare: { cols, leftTitle: p.leftTitle || '', rightTitle: p.rightTitle || '' }, header: { title: p.title, body: p.body } };
}

function coverPlan(p, base) {
  const anchors = (p.points.length ? p.points : pointsFromBody(p.body)).slice(0, 5);
  const pts = anchors.length >= 3 ? anchors : [
    { label: p.title.slice(0, 8) || '总体目标', detail: '' },
    { label: '关键能力', detail: '' }, { label: '实施路径', detail: '' },
  ];
  const cx = 1430, cy = 520, R = 238;
  const size = 56;
  const icons = pts.slice(0, 5).map((pt, i) => {
    const a = (-Math.PI / 2) + (i * 2 * Math.PI / Math.min(5, pts.length));
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    return mkIcon({ label: pt.label, detail: pt.detail || '', query: pt.query, role: 'enrichment', family: base.style.family, box: { x: x - size / 2, y: y - size / 2, w: size, h: size }, size, slot: 'orbit-' + (i + 1) });
  });
  return { layout: 'cover', icons, orbit: { cx, cy, R }, coreLabel: p.coreLabel || '', header: { title: p.title, body: p.body } };
}

function sectionPlan(p, base) {
  const anchors = (p.points.length ? p.points : []).slice(0, 3);
  const size = 52;
  const icons = anchors.map((pt, i) => mkIcon({ label: pt.label, detail: pt.detail, query: pt.query, role: 'explanation', family: base.style.family, box: { x: 1220, y: 360 + i * 150, w: size, h: size }, size, slot: 'section-' + (i + 1) }));
  return { layout: 'section', icons, header: { title: p.title, body: p.body } };
}

function closingPlan(p, base) {
  if (base.need.role !== 'decoration') return { layout: 'closing', icons: [], header: { title: p.title, body: p.body } };
  const size = 64;
  const label = p.points[0] ? p.points[0].label : '闭环';
  return {
    layout: 'closing', icons: [mkIcon({ label, detail: '', role: 'decoration', family: base.style.family, box: { x: 928, y: 250, w: size, h: size }, size, slot: 'seal' })],
    header: { title: p.title, body: p.body },
  };
}

export function planIconPage(x, index, total, opts = {}) {
  const p = normalizeIconPage(x, index, total);
  const base = basePage(p, index, total, opts);
  let body = null;
  if (base.layout === 'cover') body = coverPlan(p, base);
  else if (base.layout === 'closing') body = closingPlan(p, base);
  else if (base.layout === 'section') body = sectionPlan(p, base);
  else if (base.layout === 'process') body = processPlan(p, base);
  else if (base.layout === 'metrics') body = metricsPlan(p, base);
  else if (base.layout === 'compare') body = comparePlan(p, base);
  else body = gridPlan(p, base);
  if (!body) body = gridPlan(p, base);
  if (!body) {
    body = { layout: base.layout === 'cover' ? 'cover' : 'grid', icons: [], header: { title: p.title, body: p.body } };
  }
  const icons = body.icons || [];
  const plan = {
    page: p.page, page_role: p.page_role, layout: body.layout,
    assertion: p.title, body: p.body, kicker: p.kicker || (p.page_role === 'cover' ? 'ICON SYSTEM · 2026' : 'ICON · ' + String(p.page_role).toUpperCase()),
    scene: base.scene, family: base.style.family, familyName: base.style.familyName,
    style: base.style, need: base.need.need, icon_role: base.need.role, rationale: base.need.reason,
    icons, cards: body.cards || null, steps: body.steps || null, metrics: body.metrics || null,
    compare: body.compare || null, orbit: body.orbit || null,
    header: body.header || { title: p.title, body: p.body },
    data: p.data || null,
    coreLabel: opts.coreLabel || p.coreLabel || 'ICON',
  };
  const audit = auditIconPlan(plan, { resolved: false });
  plan.audit = audit;
  plan.score = audit.score;
  return plan;
}

export function planIconDeck({ pages = [], brief = '', scene = 'business', family, decorative = false, icons, coreLabel } = {}) {
  const total = pages.length || 1;
  const planned = pages.map((p, i) => planIconPage(p, i, total, { scene, family, decorative, icons, coreLabel }));
  const byRole = {}; const byLayout = {};
  for (const p of planned) {
    const r = p.icon_role || 'none'; byRole[r] = (byRole[r] || 0) + 1;
    byLayout[p.layout] = (byLayout[p.layout] || 0) + 1;
  }
  const errors = planned.flatMap((p) => (p.audit.errors || []).map((e) => ({ ...e, page: p.page })));
  const warnings = planned.flatMap((p) => (p.audit.warnings || []).map((e) => ({ ...e, page: p.page })));
  const iconCount = planned.reduce((n, p) => n + p.icons.length, 0);
  return {
    brief, scene: normalizeScene(scene), family: family || styleFor(scene).family,
    pages: planned, total: planned.length,
    summary: { pages: planned.length, iconCount, byRole, byLayout, errors: errors.length, warnings: warnings.length, avgScore: Math.round(planned.reduce((a, p) => a + p.score, 0) / planned.length) },
    errors, warnings,
  };
}

export function iconPlanMarkdown(deck) {
  const lines = ['# 图标元素计划', '', '- 场景：' + deck.scene + ' · 风格族：' + deck.family, '- 页数：' + deck.total + ' · 图标：' + deck.summary.iconCount + ' · 平均分：' + deck.summary.avgScore, ''];
  for (const p of deck.pages) {
    lines.push('## ' + String(p.page).padStart(2, '0') + ' · ' + (p.assertion || '未命名') + ' · ' + p.layout);
    lines.push('- 判断：' + (p.need ? '需要图标' : '不加图标') + '，角色 ' + (p.icon_role || 'none'));
    lines.push('- 理由：' + p.rationale);
    for (const ic of p.icons) lines.push('  - ' + (ic.label || '') + ' → ' + (ic.query || 'no-query') + ' · ' + ic.role + ' · ' + ic.size + 'px');
    lines.push('- 审计：' + p.audit.grade + ' / ' + p.score + (p.audit.errors.length ? ' · ' + p.audit.errors.map((e) => e.code).join(',') : ''));
    lines.push('');
  }
  return lines.join('\n');
}