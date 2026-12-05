/**
 * 整册文字规划（PPT 整体框架设计层 · 大纲与版式）
 *
 * 只判断与排坐标，不渲染。渲染在 源码/渲染层/矢量版式/typelayout.js。
 * 坐标系用 1920×1080 像素；1pt ≈ 2px，和 make-pptx.py 的换算一致。
 */

import {
  TYPE_GEOMETRY, TYPE_SCENES, TYPE_THEMES, TYPE_SCALES, TYPE_METHODS,
  TYPE_ROLES, TYPE_PAGE_ROLES, TYPE_FONTS,
  pickTypeScene, pickFonts, normalizeTypePageRole, decideTypeRole,
  fitTypeSize, wrapTypeLines, measureTypeWidth, auditTypePlan, scoreTypePlan,
  typeColor, typeRecipeFor, describeTypePlan,
} from '../../审美层/主题配方/typographykb.js';

const W = 1920;
const H = 1080;
const M = 120;

function px(v) { return Math.round(Number(v || 0)); }

function makeBlock(id, kind, text, o = {}) {
  const size = Math.round(o.size || 36);
  const lineHeight = Math.round(o.lineHeight || size * 1.45);
  // 竖排必须先按一整行交给 PowerPoint 的 eaVert；按窄框换行会把每个字拆成独立行
  const lines = o.vertical
    ? [String(text || '')]
    : (Array.isArray(o.lines) ? o.lines : wrapTypeLines(text, o.width || 1200, size, o.maxLines || 2, o.tracking || 0));
  const width = Math.round(o.width || Math.max(...lines.map((l) => measureTypeWidth(l, size, o.tracking || 0)), 200));
  const height = Math.round(o.height || lines.length * lineHeight + size * 0.3);
  return {
    id, kind, text: String(text || ''),
    left: px(o.left), top: px(o.top), width, height,
    size, lineHeight, lines,
    weight: o.weight || (size >= 80 ? 800 : size >= 40 ? 600 : 400),
    color: o.color || '#111111',
    fontRole: o.fontRole || 'body',
    align: o.align || 'left',
    tracking: o.tracking || 0,
    opacity: o.opacity == null ? 1 : o.opacity,
    vertical: !!o.vertical,
    baked: !!o.baked,
    emphasis: !!o.emphasis,
    maxLines: o.maxLines || 2,
  };
}

function resolvedTheme(themeId) {
  return TYPE_THEMES[themeId] || TYPE_THEMES.light;
}

function blocksFor(theme) {
  return {
    ink: (id, kind, text, o = {}) => makeBlock(id, kind, text, { ...o, color: o.color || theme.ink }),
    sub: (id, kind, text, o = {}) => makeBlock(id, kind, text, { ...o, color: o.color || theme.sub }),
    acc: (id, kind, text, o = {}) => makeBlock(id, kind, text, { ...o, color: o.color || theme.acc }),
    acc2: (id, kind, text, o = {}) => makeBlock(id, kind, text, { ...o, color: o.color || theme.acc2 }),
  };
}

function baseMeta(page, opts, total, scene, theme, fonts, role) {
  const scale = TYPE_SCALES[role] || TYPE_SCALES.claim;
  const recipe = typeRecipeFor(scene, role);
  const method = role === 'cover' && scene === 'chinese_style' ? 'TC-08'
    : role === 'data' ? 'TC-10'
      : role === 'cover' || role === 'closing' ? 'TC-11'
        : role === 'claim' ? 'TC-01'
          : 'TC-06';
  return {
    page: page.page || 0,
    page_role: role,
    type_role: decideTypeRole(role, page),
    scene,
    theme: typeof theme === 'string' ? theme : theme.id,
    scale,
    font: {
      display: fonts.display,
      body: fonts.body,
      num: fonts.num,
    },
    creative_method: method,
    recipe,
    capability_level: (TYPE_METHODS[method] || {}).level || 'auto',
    /** 逐页的自适应说明：为什么是这个字体、为什么只有这个强度。 */
    rationale: [
      '场景判为 ' + (TYPE_SCENES[scene] || {}).name + '，字体先选 ' + fonts.display.name + ' 标题 / ' + fonts.body.name + ' 正文，先保证中英同一气质。',
      role === 'data' ? '数据页只允许纯色层级与超大数字，不让创意效果抢走数字。' : '',
      role === 'claim' ? '论证页文字是信息本体，只留一个强调，不把结论做进渐隐或空腔。' : '',
      role === 'cover' || role === 'closing' || role === 'section' ? '封面/章节允许一个破格母题：字墙或竖排只做氛围，主标仍保持可读。' : '',
    ].filter(Boolean).join(' '),
    risks: [
      role === 'cover' && scene === 'chinese_style' ? '竖排需字体支持直排字形；本机 PowerPoint 用 eaVert，其他渲染器可能回退。' : '',
      '换机后字体可能被替换，需在目标机做一次渲染探针。',
    ].filter(Boolean),
    alternatives: [
      role === 'cover' ? '去掉字墙，只留大标题 + 一条细线' : '',
      role === 'claim' ? '把强调降为字重差，不再换色' : '',
    ].filter(Boolean),
    total,
    brief: opts.brief || '',
  };
}

function coverPlan(page, ctx, total) {
  const { theme, fonts, scene } = ctx;
  const b = blocksFor(theme);
  const role = 'cover';
  const plan = baseMeta(page, ctx.opts, total, scene, theme, fonts, role);
  const title = page.title || '标题在这里';
  const subtitle = page.subtitle || page.claim || '一句话说清这一册要解决什么';
  const kicker = page.kicker || page.eyebrow || 'TYPOGRAPHY · 2026';
  const meta = [page.presenter, page.date].filter(Boolean).join('  ·  ') || '汇报人：待补充  ·  2026';

  const t = fitTypeSize(title, 1460, 152, 88, 2, 0);
  const titleTop = 250;
  const titleH = t.lines.length * Math.round(t.size * 1.28) + t.size * 0.3;
  plan.blocks = [];
  plan.blocks.push(b.acc('kicker', 'kicker', kicker, { left: M, top: 118, size: 24, tracking: 8, width: 900, fontRole: 'mono', maxLines: 1 }));
  plan.blocks.push(b.ink('title', 'title', title, {
    left: M, top: titleTop, width: 1460, size: t.size, lines: t.lines,
    lineHeight: Math.round(t.size * 1.28), fontRole: 'display', maxLines: 2,
  }));
  plan.blocks.push(b.sub('subtitle', 'subtitle', subtitle, {
    left: M + 4, top: titleTop + titleH + 24, width: 1180, size: 42, fontRole: 'body', maxLines: 2,
  }));
  plan.blocks.push(b.ink('meta', 'meta', meta, {
    left: M, top: 862, width: 900, size: 24, fontRole: 'mono', tracking: 2, maxLines: 1,
  }));
  const vtext = page.vertical || '';
  // 不替用户编一个与主题无关的竖排句；只有显式给了才放。
  if (vtext) {
    plan.blocks.push(b.sub('vertical', 'vertical', vtext, {
      left: 1712, top: 138, width: 74, height: Math.min(760, [...vtext].length * 48 * 1.16),
      size: 48, fontRole: 'display', vertical: true, tracking: 10, maxLines: 20,
    }));
  }
  plan.blocks.push(b.ink('watermark', 'watermark', page.watermark || '01', {
    left: 1350, top: 700, width: 520, size: 360, fontRole: 'num', opacity: 0.07, baked: true, maxLines: 1,
  }));
  plan.blocks.push(b.sub('page', 'page', '01 / ' + String(total).padStart(2, '0'), { left: 1710, top: 1004, width: 140, size: 22, fontRole: 'mono', align: 'right', maxLines: 1 }));
  plan.decorations = [
    { type: 'rule', x1: M, y1: 178, x2: M + 96, y2: 178, color: theme.acc, width: 4 },
    { type: 'rule', x1: M, y1: titleTop + titleH + 4, x2: W - 300, y2: titleTop + titleH + 4, color: theme.line, width: 1 },
  ];
  plan.audit = auditTypePlan(plan);
  plan.score = scoreTypePlan(plan);
  return plan;
}

function claimPlan(page, ctx, total) {
  const { theme, fonts, scene } = ctx;
  const b = blocksFor(theme);
  const role = 'claim';
  const plan = baseMeta(page, ctx.opts, total, scene, theme, fonts, role);
  const title = page.title || page.claim || '一句话结论';
  const highlight = page.highlight || page.keyword || '';
  const body = page.body || page.points?.map((p) => p.label || p).join('；') || '';
  const t = fitTypeSize(title, 1480, 104, 68, 2, 0);
  const titleH = t.lines.length * Math.round(t.size * 1.34) + t.size * 0.3;
  let y = 176;
  plan.blocks = [];
  plan.blocks.push(b.acc('kicker', 'kicker', page.kicker || 'CLAIM · 结论先写', {
    left: M, top: 108, width: 880, size: 24, tracking: 7, fontRole: 'mono', maxLines: 1,
  }));
  plan.blocks.push(b.ink('title', 'title', title, {
    left: M, top: y, width: 1480, size: t.size, lines: t.lines, lineHeight: Math.round(t.size * 1.34), fontRole: 'display', maxLines: 2,
  }));
  y += titleH + 18;
  if (highlight) {
    const h = fitTypeSize(highlight, 1320, 78, 52, 1, 0);
    plan.blocks.push(b.acc('highlight', 'highlight', highlight, {
      left: M, top: y, width: 1320, size: h.size, lines: h.lines,
      lineHeight: Math.round(h.size * 1.3), fontRole: 'display', emphasis: true, maxLines: 1,
    }));
    y += h.lines.length * Math.round(h.size * 1.3) + 44;
  }
  if (body) {
    const lines = wrapTypeLines(body, 1390, 36, 3, 0);
    plan.blocks.push(b.sub('body', 'body', body, {
      left: M + 2, top: y + 12, width: 1390, size: 36, lines,
      lineHeight: 60, fontRole: 'body', maxLines: 3,
    }));
  }
  if (page.source) {
    plan.blocks.push(b.sub('source', 'source', page.source, {
      left: M, top: 930, width: 1000, size: 22, fontRole: 'mono', maxLines: 1,
    }));
  }
  plan.blocks.push(b.ink('watermark', 'watermark', page.index || '02', {
    left: 1430, top: 640, width: 440, size: 300, fontRole: 'num', opacity: 0.07, baked: true, maxLines: 1,
  }));
  plan.blocks.push(b.sub('page', 'page', String(page.page || 0).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), {
    left: 1700, top: 1004, width: 150, size: 22, fontRole: 'mono', align: 'right', maxLines: 1,
  }));
  plan.decorations = [
    { type: 'rule', x1: M, y1: 156, x2: M + 72, y2: 156, color: theme.acc, width: 4 },
    { type: 'rule', x1: M, y1: 892, x2: 900, y2: 892, color: theme.line, width: 1 },
  ];
  plan.audit = auditTypePlan(plan);
  plan.score = scoreTypePlan(plan);
  return plan;
}

function dataPlan(page, ctx, total) {
  const { theme, fonts, scene } = ctx;
  const b = blocksFor(theme);
  const role = 'data';
  const plan = baseMeta(page, ctx.opts, total, scene, theme, fonts, role);
  const metrics = Array.isArray(page.metrics) && page.metrics.length ? page.metrics.slice(0, 3) : [
    { value: '—', label: '待补充指标' },
    { value: '—', label: '待补充指标' },
    { value: '—', label: '待补充指标' },
  ];
  const t = fitTypeSize(page.title || '把关键数字放在同一行对比', 1560, 80, 52, 2, 0);
  plan.blocks = [];
  plan.decorations = [];
  plan.blocks.push(b.acc('kicker', 'kicker', page.kicker || 'DATA · 全年账本', {
    left: M, top: 108, width: 760, size: 24, tracking: 7, fontRole: 'mono', maxLines: 1,
  }));
  plan.blocks.push(b.ink('title', 'title', page.title || '把关键数字放在同一行对比', {
    left: M, top: 170, width: 1560, size: t.size, lines: t.lines, lineHeight: Math.round(t.size * 1.3), fontRole: 'display', maxLines: 2,
  }));
  const gap = 28;
  const colW = metrics.length === 3 ? Math.floor((1680 - gap * 2) / 3) : metrics.length === 2 ? 720 : 1200;
  // 三个数字用同一个字号，基线才对得齐；上限 132px，避免两列数字几乎贴在一起
  // 中文数字与单位之间不留空格：1.24 亿 → 1.24亿，42 分钟 → 42分钟
  const metricText = (v) => String(v == null ? '—' : v).replace(/\s+(?=[万亿千百十]|分钟|小时|秒|人|次|个|条|台|%|％)/g, '');
  const metricFits = metrics.map((m) => fitTypeSize(metricText(m.value), colW - 24, 160, 96, 1, 0));
  const metricSize = Math.min(132, ...metricFits.map((f) => f.size));
  const metricLines = metrics.map((m) => wrapTypeLines(metricText(m.value), colW - 24, metricSize, 1, 0));
  metrics.forEach((m, i) => {
    const left = M + i * (colW + gap);
    if (i > 0) plan.decorations.push({ type: 'bar', x: left - Math.round(gap / 2), y: 402, w: 1, h: 300, color: theme.line });
    const val = metricText(m.value);
    plan.blocks.push(b.acc(i === 0 ? 'metric-value' : 'metric-value-' + i, 'metric', val, {
      left, top: 400, width: colW, size: metricSize, lines: metricLines[i],
      lineHeight: Math.round(metricSize * 1.08), fontRole: 'num', maxLines: 1,
    }));
    plan.blocks.push(b.sub('metric-label-' + i, 'label', m.label || '', {
      left, top: 640, width: colW, size: 36, fontRole: 'body', maxLines: 1,
    }));
    plan.blocks.push(b.sub('metric-note-' + i, 'note', m.note || '口径：本册统计', {
      left, top: 706, width: colW, size: 24, fontRole: 'body', maxLines: 2,
    }));
  });
  plan.blocks.push(b.ink('conclusion', 'conclusion', page.conclusion || '结论：量在涨、处置在快，唯一没解决的是「发现靠人报」。', {
    left: M + 24, top: 862, width: 1560, size: 36, fontRole: 'body', maxLines: 2,
  }));
  plan.blocks.push(b.sub('source', 'source', page.source || '来源：日志与工单汇总，2026', {
    left: M, top: 1004, width: 900, size: 22, fontRole: 'mono', maxLines: 1,
  }));
  plan.blocks.push(b.sub('page', 'page', String(page.page || 0).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), {
    left: 1710, top: 1004, width: 140, size: 22, fontRole: 'mono', align: 'right', maxLines: 1,
  }));
  plan.decorations.push({ type: 'rule', x1: M, y1: 156, x2: M + 72, y2: 156, color: theme.acc, width: 4 });
  plan.decorations.push({ type: 'rule', x1: M, y1: 842, x2: W - M, y2: 842, color: theme.line, width: 1 });
  plan.decorations.push({ type: 'bar', x: M, y: 874, w: 6, h: 46, color: theme.acc });
  plan.audit = auditTypePlan(plan);
  plan.score = scoreTypePlan(plan);
  return plan;
}

function quotePlan(page, ctx, total) {
  const { theme, fonts, scene } = ctx;
  const b = blocksFor(theme);
  const role = 'quote';
  const plan = baseMeta(page, ctx.opts, total, scene, theme, fonts, role);
  const quote = page.quote || page.title || '把复杂留给系统，把简单留给使用它的人。';
  const t = fitTypeSize(quote, 1280, 76, 48, 3, 0);
  const qH = t.lines.length * Math.round(t.size * 1.45) + t.size * 0.3;
  plan.blocks = [];
  plan.blocks.push(b.acc('mark', 'quote-mark', '“', { left: 96, top: 178, width: 200, size: 260, fontRole: 'display', opacity: 0.2, baked: true, maxLines: 1 }));
  plan.blocks.push(b.acc('kicker', 'kicker', page.kicker || 'QUOTE · 一句', { left: 220, top: 116, width: 700, size: 24, tracking: 7, fontRole: 'mono', maxLines: 1 }));
  plan.blocks.push(b.ink('quote', 'quote', quote, {
    left: 220, top: 286, width: 1280, size: t.size, lines: t.lines,
    lineHeight: Math.round(t.size * 1.45), fontRole: 'display', maxLines: 3,
  }));
  plan.blocks.push(b.sub('attribution', 'attribution', page.attribution || page.presenter || '—— 项目组', {
    left: 224, top: 286 + qH + 40, width: 900, size: 32, fontRole: 'body', maxLines: 1,
  }));
  if (page.body) {
    const lines = wrapTypeLines(page.body, 1080, 34, 2, 0);
    plan.blocks.push(b.sub('body', 'body', page.body, {
      left: 224, top: 286 + qH + 120, width: 1080, size: 34, lines, lineHeight: 56, fontRole: 'body', maxLines: 2,
    }));
  }
  plan.blocks.push(b.sub('source', 'source', page.source || '摘录自项目复盘会，2026', {
    left: 224, top: 930, width: 1000, size: 22, fontRole: 'mono', maxLines: 1,
  }));
  plan.blocks.push(b.sub('page', 'page', String(page.page || 0).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), {
    left: 1700, top: 1004, width: 150, size: 22, fontRole: 'mono', align: 'right', maxLines: 1,
  }));
  plan.decorations = [
    { type: 'rule', x1: 220, y1: 250, x2: 300, y2: 250, color: theme.acc, width: 4 },
    { type: 'rule', x1: 220, y1: 900, x2: 900, y2: 900, color: theme.line, width: 1 },
  ];
  plan.audit = auditTypePlan(plan);
  plan.score = scoreTypePlan(plan);
  return plan;
}

function listPlan(page, ctx, total) {
  const { theme, fonts, scene } = ctx;
  const b = blocksFor(theme);
  const role = 'list';
  const plan = baseMeta(page, ctx.opts, total, scene, theme, fonts, role);
  const points = (Array.isArray(page.points) && page.points.length ? page.points : [
    { label: '待补充要点', detail: '请提供 2–4 条要点；不拿与主题无关的示例充数。' },
  ]).slice(0, 4);
  const t = fitTypeSize(page.title || '还剩三个真问题', 1480, 72, 48, 1, 0);
  plan.blocks = [];
  plan.blocks.push(b.acc('kicker', 'kicker', page.kicker || 'LIST · 逐条', { left: M, top: 108, width: 760, size: 22, tracking: 7, fontRole: 'mono', maxLines: 1 }));
  plan.blocks.push(b.ink('title', 'title', page.title || '还剩三个真问题', {
    left: M, top: 164, width: 1480, size: t.size, lines: t.lines, lineHeight: Math.round(t.size * 1.28), fontRole: 'display', maxLines: 1,
  }));
  plan.decorations = [];
  const top = 316;
  const rowH = Math.min(154, Math.floor(470 / Math.max(2, points.length)));
  points.forEach((p, i) => {
    const label = typeof p === 'string' ? p : (p.label || p.title || '');
    const detail = typeof p === 'string' ? '' : (p.detail || p.note || '');
    const y = top + i * rowH;
    plan.blocks.push(b.acc('no-' + i, 'number', String(i + 1).padStart(2, '0'), {
      left: M, top: y + 6, width: 78, size: 24, fontRole: 'mono', maxLines: 1,
    }));
    plan.blocks.push(b.ink('label-' + i, 'item', label, {
      left: M + 96, top: y, width: 520, size: 42, fontRole: 'body', maxLines: 1,
    }));
    plan.blocks.push(b.sub('detail-' + i, 'detail', detail, {
      left: M + 660, top: y + 6, width: 960, size: 36, fontRole: 'body', maxLines: 2,
    }));
    plan.decorations.push({ type: 'rule', x1: M, y1: y + rowH - 34, x2: W - M, y2: y + rowH - 34, color: theme.line, width: 1 });
  });
  plan.blocks.push(b.ink('conclusion', 'conclusion', page.conclusion || '结论：三个问题都不难，难的是给每个问题指定一个人和一个月。', {
    left: M + 22, top: 862, width: 1500, size: 36, fontRole: 'body', maxLines: 2,
  }));
  plan.blocks.push(b.sub('page', 'page', String(page.page || 0).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), {
    left: 1710, top: 1004, width: 140, size: 22, fontRole: 'mono', align: 'right', maxLines: 1,
  }));
  plan.decorations.push({ type: 'rule', x1: M, y1: 148, x2: M + 72, y2: 148, color: theme.acc, width: 4 });
  plan.decorations.push({ type: 'bar', x: M, y: 870, w: 6, h: 44, color: theme.acc });
  plan.audit = auditTypePlan(plan);
  plan.score = scoreTypePlan(plan);
  return plan;
}

function sectionPlan(page, ctx, total) {
  const { theme, fonts, scene } = ctx;
  const b = blocksFor(theme);
  const role = 'section';
  const plan = baseMeta(page, ctx.opts, total, scene, theme, fonts, role);
  const no = page.sectionNo || page.no || '01';
  const t = fitTypeSize(page.title || '态势总览', 1280, 128, 82, 2, 4);
  plan.blocks = [];
  // 章节号只做右下角水印：放左上会与 kicker/标题抢位，实测 360px 的「01」会压住标题第一行。
  plan.blocks.push(b.ink('watermark', 'watermark', no, { left: 1420, top: 700, width: 420, size: 300, fontRole: 'num', opacity: 0.06, baked: true, maxLines: 1 }));
  plan.blocks.push(b.acc('kicker', 'kicker', page.kicker || 'SECTION ' + no + ' · 章节', { left: M, top: 210, width: 860, size: 24, tracking: 7, fontRole: 'mono', maxLines: 1 }));
  plan.blocks.push(b.ink('title', 'title', page.title || '态势总览', {
    left: M, top: 328, width: 1280, size: t.size, lines: t.lines, lineHeight: Math.round(t.size * 1.24), fontRole: 'display', maxLines: 2,
  }));
  const secTitleH = t.lines.length * Math.round(t.size * 1.24) + t.size * 0.3;
  const subTop = Math.max(500, 328 + secTitleH + 22);
  plan.blocks.push(b.sub('subtitle', 'subtitle', page.subtitle || '先把量级、方向、节奏摆出来', {
    left: M + 4, top: subTop, width: 1040, size: 40, fontRole: 'body', maxLines: 2,
  }));
  const itemTop = subTop + 150;
  const items = (page.points || ['攻击面在变', '事件在变', '能力缺口没变']).slice(0, 4).map((p) => typeof p === 'string' ? p : (p.label || ''));
  items.forEach((s, i) => {
    plan.blocks.push(b.sub('item-' + i, 'item', String(i + 1).padStart(2, '0') + '  ' + s, {
      left: M, top: itemTop + i * 62, width: 1000, size: 36, fontRole: 'body', maxLines: 1,
    }));
  });
  plan.blocks.push(b.sub('page', 'page', String(page.page || 0).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), {
    left: 1700, top: 1004, width: 150, size: 22, fontRole: 'mono', align: 'right', maxLines: 1,
  }));
  plan.decorations = [
    { type: 'rule', x1: M, y1: 188, x2: M + 80, y2: 188, color: theme.acc, width: 4 },
    { type: 'rule', x1: M, y1: subTop + 84, x2: 900, y2: subTop + 84, color: theme.line, width: 1 },
    { type: 'bar', x: 1550, y: 250, w: 1, h: 330, color: theme.acc },
  ];
  plan.audit = auditTypePlan(plan);
  plan.score = scoreTypePlan(plan);
  return plan;
}

function closingPlan(page, ctx, total) {
  const { theme, fonts, scene } = ctx;
  const b = blocksFor(theme);
  const role = 'closing';
  const plan = baseMeta(page, ctx.opts, total, scene, theme, fonts, role);
  plan.blocks = [];
  plan.blocks.push(b.sub('kicker', 'kicker', page.kicker || 'CLOSING', { left: 860, top: 210, width: 300, size: 24, tracking: 7, fontRole: 'mono', align: 'center', maxLines: 1 }));
  plan.blocks.push(b.ink('title', 'title', page.title || '谢谢', {
    left: 560, top: 330, width: 800, size: 180, fontRole: 'display', align: 'center', maxLines: 1,
  }));
  if (page.subtitle || page.text) {
    plan.blocks.push(b.sub('subtitle', 'subtitle', page.subtitle || page.text, {
      left: 560, top: 590, width: 800, size: 36, fontRole: 'body', align: 'center', maxLines: 1,
    }));
  }
  plan.blocks.push(b.sub('meta', 'meta', page.meta || '汇报人：待补充  ·  2026', {
    left: 560, top: 684, width: 800, size: 24, fontRole: 'mono', align: 'center', tracking: 2, maxLines: 1,
  }));
  plan.blocks.push(b.ink('watermark', 'watermark', String(total).padStart(2, '0'), {
    left: 1330, top: 720, width: 420, size: 380, fontRole: 'num', opacity: 0.06, baked: true, maxLines: 1,
  }));
  plan.decorations = [
    { type: 'rule', x1: 810, y1: 550, x2: 1110, y2: 550, color: theme.acc, width: 3 },
    { type: 'rule', x1: 760, y1: 740, x2: 1160, y2: 740, color: theme.line, width: 1 },
  ];
  plan.audit = auditTypePlan(plan);
  plan.score = scoreTypePlan(plan);
  return plan;
}

const BUILDERS = { cover: coverPlan, claim: claimPlan, data: dataPlan, quote: quotePlan, list: listPlan, section: sectionPlan, closing: closingPlan };

export function planTypePage(page = {}, opts = {}) {
  const role = normalizeTypePageRole(page.role || page.page_role, page.index || 0, page.total || 1, page);
  const scene = pickTypeScene(opts, page);
  const themeId = opts.theme || (TYPE_SCENES[scene] || TYPE_SCENES.business).theme;
  const theme = resolvedTheme(themeId);
  // TYPE_THEMES 是共享对象；补一个 id 让 plan 记录主题名，同时保留颜色表
  theme.id = themeId;
  const fonts = pickFonts(scene);
  const build = BUILDERS[role] || claimPlan;
  const plan = build(page, { opts, scene, theme, fonts }, page.total || opts.total || 6);
  plan.page = page.page || (page.index != null ? page.index + 1 : 1);
  plan.total = page.total || opts.total || plan.total;
  plan.scene = scene;
  plan.theme = themeId;
  plan.font = { display: fonts.display, body: fonts.body, num: fonts.num };
  plan.deckTitle = opts.title || opts.brief || page.deckTitle || '';
  plan.themeColors = theme;
  return plan;
}

export function planDeckTypes({ pages = [], brief = '', title = '', scene, theme, tone, total } = {}) {
  const list = pages.length ? pages : [{ title: brief || '标题在这里', role: 'cover' }];
  const n = total || list.length;
  const plans = list.map((p, i) => {
    const page = p && typeof p === 'object'
      ? { ...p, index: i, total: n, page: p.page || i + 1 }
      : { title: String(p), index: i, total: n, page: i + 1, role: i === 0 ? 'cover' : i === n - 1 ? 'closing' : 'claim' };
    if (i === 0 && page.role == null) page.role = 'cover';
    if (i === n - 1 && page.role == null) page.role = 'closing';
    return planTypePage(page, { brief: brief || title, title: title || brief, scene, theme, tone, total: n });
  });
  const errors = plans.reduce((a, p) => a + ((p.audit && p.audit.errors) || 0), 0);
  const warnings = plans.reduce((a, p) => a + ((p.audit && p.audit.warnings) || 0), 0);
  return {
    version: '1.0',
    brief: brief || title || '',
    scene: plans[0] ? plans[0].scene : 'business',
    theme: plans[0] ? plans[0].theme : 'light',
    pageCount: plans.length,
    summary: {
      pages: plans.length,
      scene: plans[0] ? plans[0].scene : 'business',
      theme: plans[0] ? plans[0].theme : 'light',
      errors,
      warnings,
      avgScore: Math.round(plans.reduce((a, p) => a + (p.score || 0), 0) / Math.max(1, plans.length)),
    },
    pages: plans,
  };
}

export function typePlanMarkdown(deck) {
  const out = ['# 文字元素规划 / ' + (deck.brief || ''), '', '场景：' + deck.scene + ' · 主题：' + deck.theme + ' · 页数：' + deck.pageCount, ''];
  for (const p of deck.pages) out.push(describeTypePlan(p), '');
  return out.join('\n');
}
