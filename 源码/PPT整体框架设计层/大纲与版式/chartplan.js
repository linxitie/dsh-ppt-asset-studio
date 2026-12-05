/**
 * 图表规划（PPT整体框架设计层 · 大纲与版式）
 *
 * 决策顺序照 CG0→CG5：先判断有没有数据、要不要图，再定关系与族，
 * 最后只给一个重点。所有判断都写进 decision，导出后能回答“为什么是这张图”。
 */
import {
  CHART_FAMILIES, CHART_SCENES, CHART_THEMES, CHART_RELATIONS,
  normalizeScene, relationFor, chooseFamily, emphasisFor, scoreChart, auditChartPlan, styleFor,
} from '../../审美层/主题配方/chartkb.js';

const num = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const n = parseFloat(String(v == null ? '' : v).replace(/[,%\s]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export function detectChartData(page = {}) {
  const src = page.chart || page.data || (page.series ? page : null);
  if (!src) return null;
  const categories = (src.categories || src.labels || []).map((c) => String(c));
  let series = (src.series || []).map((s) => ({
    name: String(s.name || ''),
    values: (s.values || []).map(num),
    colors: s.colors || null,
  }));
  if (!series.length && Array.isArray(src.values)) series = [{ name: src.name || '数值', values: src.values.map(num) }];
  if (!categories.length || !series.length) return null;
  const len = categories.length;
  series = series.map((s) => ({ ...s, values: s.values.slice(0, len) }));
  if (series.every((s) => s.values.every((v) => v === 0))) return null;
  return { categories, series, unit: src.unit || '', period: src.period || '', source: src.source || page.source || '' };
}

function sum(series) { return series.reduce((a, s) => a + s.values.reduce((x, v) => x + Math.abs(v), 0), 0); }

function decideNoChart(page, reason, detail) {
  return {
    noChart: true,
    decision: { reason, detail, score: 100, alternatives: ['大数字 + 一句解释', '纯文字结论', '结构化表格'] },
    metrics: page.metrics || [],
  };
}

export function planChartPage(page = {}, opts = {}) {
  const sceneId = normalizeScene(opts.scene || page.scene || 'government');
  const style = styleFor(sceneId);
  const data = detectChartData(page);
  const claim = page.claim || page.title || page.assertion || '';
  const role = page.pageRole || page.role || 'content';
  if (role === 'closing') return { ...page, ...style, pageRole: 'closing', layout: 'closing', scene: sceneId, decision: { reason: 'CLOSING', score: 100 } };
  if (page.noChart || (!data && (page.metrics || []).length)) {
    const reason = page.noChartReason || (page.metrics && page.metrics.length ? 'ABSOLUTE_VALUE_ONLY' : 'NO_VERIFIABLE_DATA');
    return { ...page, ...decideNoChart(page, reason, '单个绝对值用大数字比图表更快；图表需要至少两个可比数据点。'), ...style, pageRole: 'data', layout: 'kpi', scene: sceneId };
  }
  if (!data) return { ...page, ...decideNoChart(page, 'NO_VERIFIABLE_DATA', '页面没有 categories / series，禁止编造示意数据。'), ...style, pageRole: role, layout: 'kpi', scene: sceneId };
  if (data.categories.length < 2) return { ...page, ...decideNoChart(page, 'CHART_ADDS_NO_INFORMATION', '只有一个类目时，大数字比坐标轴更直接。'), ...style, pageRole: 'data', layout: 'kpi', scene: sceneId };

  const relation = page.relation || relationFor(claim, data);
  const family = page.chartType || chooseFamily(relation, data, sceneId);
  const fam = CHART_FAMILIES[family] || CHART_FAMILIES.column;
  const highlight = emphasisFor(data, relation, page.emphasis || page.key || null);
  const candidates = ['bar', 'column', 'line', 'donut', 'stacked'].filter((f, i, a) => a.indexOf(f) === i)
    .map((f) => ({ family: f, relation, score: scoreChart({ family: f, relation }, data, sceneId) }))
    .sort((a, b) => b.score - a.score).slice(0, 3);

  const series = data.series.map((s, i) => ({
    ...s,
    color: (s.colors && s.colors[0]) || style.theme.series[i % style.theme.series.length],
  }));
  const ch = {
    type: family,
    categories: data.categories,
    series,
    unit: data.unit || page.unit || '',
    period: data.period || page.period || '',
    source: data.source || page.source || '',
    zeroBase: fam.zeroBase,
    showLegend: series.length > 1,
    showValues: family !== 'stacked' && family !== 'histogram',
    highlight: series.length === 1 ? highlight : null,
    highlightSeries: series.length > 1 ? (highlight ? highlight.seriesIndex : null) : null,
    baseColor: style.theme.muted,
    accent: style.theme.acc,
  };

  const score = Math.min(100, scoreChart({ family, relation }, data, sceneId) + 8);
  const plan = {
    ...page,
    ...style,
    pageRole: page.pageRole || 'data',
    layout: family === 'bar' ? 'bar' : family === 'line' || family === 'area' ? 'line' : family === 'donut' ? 'donut' : 'stacked',
    scene: sceneId,
    relation,
    relationLabel: (CHART_RELATIONS[relation] || {}).label || relation,
    family,
    familyName: fam.name,
    chart: ch,
    highlight,
    score,
    decision: {
      score,
      relation,
      family,
      alternatives: candidates,
      rationale: (CHART_RELATIONS[relation] || {}).encoding + '；' + fam.note,
      emphasis: highlight ? { index: highlight.index, label: data.categories[highlight.index], channel: ['color', 'label'] } : null,
      risks: family === 'donut' && data.categories.length > 5 ? ['构成类目偏多'] : [],
    },
  };
  plan.audit = auditChartPlan(plan);
  return plan;
}

export const CHART_DEMO = {
  topic: '2026 上半年警情运行分析',
  scene: 'government',
  pages: [
    { pageRole: 'cover', kicker: 'DATA REVIEW · 2026', claim: '2026 上半年警情运行分析', body: '一页一结论，先看量级、再看结构', metrics: [{ value: '1.24亿', label: '全年攻击与探测' }, { value: '98.6%', label: '边界拦截率' }, { value: '42分钟', label: '平均处置时长' }] },
    { pageRole: 'data', kicker: 'RANKING · 警情构成', claim: '哪三类警情占了七成', body: '按半年累计接报量排序，长名称用横向条形更好读', chart: { categories: ['纠纷调解', '交通警情', '求助咨询', '治安案件', '其他'], series: [{ name: '接报量', values: [42, 31, 24, 18, 9] }], unit: '万起', source: '演示数据 · 仅用于图表版式样张' } },
    { pageRole: 'data', kicker: 'TREND · 月度走势', claim: '警情量在 3 月见顶后连续回落', body: '看方向与拐点，不追求每个点都标数值', chart: { categories: ['1月', '2月', '3月', '4月', '5月', '6月'], series: [{ name: '接报量', values: [1.8, 2.1, 2.4, 2.0, 1.7, 1.6] }], unit: '万起', source: '演示数据 · 仅用于图表版式样张' } },
    { pageRole: 'data', kicker: 'COMPOSITION · 事项结构', claim: '近七成工单来自三类事项', body: '构成图只看占比，合计必须为 100%', chart: { categories: ['咨询', '投诉', '求助', '建议', '其他'], series: [{ name: '占比', values: [38, 22, 18, 12, 10] }], unit: '%', source: '演示数据 · 仅用于图表版式样张' } },
    { pageRole: 'data', kicker: 'STRUCTURE · 季度增量', claim: '视频与物联贡献了主要增量', body: '堆叠看总量与结构同时变化，系列不超过四个', chart: { categories: ['Q1', 'Q2', 'Q3', 'Q4'], series: [{ name: '视频', values: [42, 51, 58, 64] }, { name: '物联', values: [18, 26, 31, 38] }, { name: '其他', values: [10, 12, 14, 15] }], unit: '万路', source: '演示数据 · 仅用于图表版式样张' } },
    { pageRole: 'data', kicker: 'DATA · 三个数字', claim: '三个数字，先看量级', body: '单值绝对值不用坐标轴，大数字更快', metrics: [{ value: '1.24亿', label: '全年攻击与探测', note: '口径：全流量设备' }, { value: '98.6%', label: '边界拦截率', note: '口径：有效告警' }, { value: '42分钟', label: '平均处置时长', note: '口径：工单' }], noChart: true, noChartReason: 'ABSOLUTE_VALUE_ONLY' },
    { pageRole: 'closing', kicker: 'CLOSING', claim: '谢谢', body: '把判断说清楚，再谈做法' },
  ],
};

export function planChartDeck(input = {}) {
  const src = input.pages ? input : CHART_DEMO;
  const pages = (src.pages || []).map((p, i) => planChartPage({ page: i + 1, ...p }, { scene: src.scene || input.scene }));
  const charts = pages.filter((p) => p.chart).length;
  const noChart = pages.filter((p) => p.noChart).length;
  const avgScore = Math.round(pages.reduce((a, p) => a + (p.decision?.score || 0), 0) / Math.max(1, pages.length));
  return { topic: src.topic || input.topic || '数据图表样张', scene: normalizeScene(src.scene || input.scene), pages, summary: { pages: pages.length, charts, noChart, avgScore } };
}

export function chartPlanMarkdown(deck) {
  const lines = ['# ' + deck.topic, '', '场景：' + deck.scene + ' · 页数：' + deck.pages.length, ''];
  deck.pages.forEach((p, i) => {
    const tag = p.noChart ? 'NO CHART' : (p.familyName || p.layout);
    lines.push('## ' + String(i + 1).padStart(2, '0') + ' · ' + (p.claim || '') + ' ｜ ' + tag);
    if (p.body) lines.push('', '> ' + p.body);
    if (p.chart) {
      lines.push('', '- 关系：' + p.relationLabel + '（' + p.relation + '）', '- 图型：' + p.familyName + '（' + p.family + '）');
      lines.push('- 数据：' + p.chart.categories.join(' / '));
      lines.push('- 突出：' + (p.highlight ? p.chart.categories[p.highlight.index] + '（' + p.decision.emphasis.channel.join(' + ') + '）' : '无'));
      lines.push('- 备选：' + p.decision.alternatives.map((a) => a.family).join(' / '));
    }
    if (p.noChart) lines.push('', '- 不出图：' + p.decision.reason + '（' + p.decision.detail + '）');
    lines.push('- 审计：' + ((p.audit && p.audit.errors.length) ? p.audit.errors.map((e) => e.id).join(',') : 'H1–H5 通过'));
    lines.push('');
  });
  return lines.join('\n');
}