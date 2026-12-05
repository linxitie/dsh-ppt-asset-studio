/**
 * 数据图表知识（审美层 · 主题配方）
 *
 * 只回答四个问题：这是什么关系、该用哪一族、这个场景要不要图表、什么样算不合格。
 * 刻意不引入 v3/atelier：图表层要能独立被规划器、渲染器、pptx 导出共同引用。
 */

export const CHART_RELATIONS = {
  deviation: { id: 'deviation', label: '偏离', encoding: '位置/长度（零基线）', families: ['bar', 'column', 'diverging'], question: '比基准高还是低？' },
  correlation: { id: 'correlation', label: '相关', encoding: '二维位置', families: ['scatter', 'bubble'], question: '两个变量是否同向变化？' },
  ranking: { id: 'ranking', label: '排序', encoding: '长度（排序后）', families: ['bar', 'column'], question: '谁高谁低？' },
  distribution: { id: 'distribution', label: '分布', encoding: '位置/箱线/直方', families: ['histogram', 'box', 'strip'], question: '集中在哪、尾部多长？' },
  change: { id: 'change', label: '时间变化', encoding: '位置（时间轴）', families: ['line', 'area', 'column'], question: '随时间怎么变？' },
  magnitude: { id: 'magnitude', label: '量级', encoding: '长度（零基线）', families: ['bar', 'column'], question: '绝对量差多少？' },
  composition: { id: 'composition', label: '部分与整体', encoding: '面积/弧长（合计 100%）', families: ['donut', 'stacked', 'stacked100'], question: '各占多少？' },
  spatial: { id: 'spatial', label: '空间', encoding: '地图/坐标', families: ['map', 'scatter'], question: '在哪里、密度如何？' },
  flow: { id: 'flow', label: '流向', encoding: '带宽/箭头', families: ['sankey', 'funnel', 'waterfall'], question: '从哪里来到哪里去？' },
};

export const CHART_FAMILIES = {
  bar: { id: 'bar', name: '条形图', family: 'CT-01', relations: ['ranking', 'magnitude', 'deviation'], maxCats: 12, zeroBase: true, note: '横向标签最长，适合中文长名称与排名。' },
  column: { id: 'column', name: '柱形图', family: 'CT-02', relations: ['magnitude', 'change', 'deviation'], maxCats: 8, zeroBase: true, note: '时间点少时比折线更有分量。' },
  line: { id: 'line', name: '折线图', family: 'CT-03', relations: ['change'], maxCats: 31, zeroBase: false, note: '连续时间、看方向与拐点；必须标出峰值或末值。' },
  area: { id: 'area', name: '面积图', family: 'CT-04', relations: ['change', 'composition'], maxCats: 12, zeroBase: true, note: '强调累计量；多系列会互相遮挡，默认单系列。' },
  donut: { id: 'donut', name: '环形构成', family: 'CT-05', relations: ['composition'], maxCats: 5, zeroBase: true, note: '不超过 5 类，中心留给最大项或总数。' },
  stacked: { id: 'stacked', name: '堆叠柱', family: 'CT-14', relations: ['composition', 'change'], maxCats: 8, zeroBase: true, note: '看总量与结构同时变化；系列不超过 4 个。' },
  stacked100: { id: 'stacked100', name: '百分比堆叠', family: 'CT-14', relations: ['composition'], maxCats: 6, zeroBase: true, note: '只比结构，不比总量；必须标 100%。' },
  scatter: { id: 'scatter', name: '散点图', family: 'CT-07', relations: ['correlation'], maxCats: 200, zeroBase: false, note: '两个连续变量；不要用来放类目。' },
  histogram: { id: 'histogram', name: '直方图', family: 'CT-06', relations: ['distribution'], maxCats: 12, zeroBase: true, note: '分箱必须连续且等宽，箱数 5–12。' },
  diverging: { id: 'diverging', name: '双向条形', family: 'CT-08', relations: ['deviation'], maxCats: 10, zeroBase: true, note: '中间零线，左右各一方向；颜色表示正负而不是类别。' },
  waterfall: { id: 'waterfall', name: '瀑布图', family: 'CT-10', relations: ['flow', 'deviation'], maxCats: 10, zeroBase: true, note: '解释从期初到期末的增减，汇总柱单独着色。' },
};

export const CHART_SCENES = {
  business: { id: 'business', label: '经营分析', density: 'high', prefer: ['bar', 'column', 'line', 'diverging'], allowChart: true, accent: '#C9553D' },
  weekly: { id: 'weekly', label: '周会复盘', density: 'medium', prefer: ['bar', 'column', 'stacked100'], allowChart: true, accent: '#2563EB' },
  pitch: { id: 'pitch', label: '路演提案', density: 'high', prefer: ['line', 'donut', 'waterfall'], allowChart: true, accent: '#0E8C7F' },
  launch: { id: 'launch', label: '发布会', density: 'low', prefer: ['column', 'donut'], allowChart: false, accent: '#B08948' },
  proposal: { id: 'proposal', label: '客户方案', density: 'medium', prefer: ['bar', 'column', 'diverging'], allowChart: true, accent: '#2563EB' },
  academic: { id: 'academic', label: '学术答辩', density: 'high', prefer: ['histogram', 'scatter', 'line', 'bar'], allowChart: true, accent: '#3B5B8C' },
  teaching: { id: 'teaching', label: '教学课件', density: 'medium', prefer: ['bar', 'line', 'stacked100'], allowChart: true, accent: '#2F7D78' },
  brand: { id: 'brand', label: '品牌叙事', density: 'medium', prefer: ['donut', 'stacked100'], allowChart: true, accent: '#B08948' },
  government: { id: 'government', label: '政府 / 招商', density: 'medium', prefer: ['column', 'line', 'bar'], allowChart: true, accent: '#C9A96A' },
  keynote: { id: 'keynote', label: '演讲', density: 'low', prefer: ['column', 'line'], allowChart: false, accent: '#D25B3E' },
  tech: { id: 'tech', label: '技术汇报', density: 'high', prefer: ['bar', 'line', 'scatter'], allowChart: true, accent: '#5B9BFF' },
  report: { id: 'report', label: '结题 / 验收', density: 'medium', prefer: ['column', 'line', 'bar'], allowChart: true, accent: '#8C2F2A' },
};

export const CHART_THEMES = {
  tech: { bg0: '#050D19', bg1: '#0C2039', ink: '#F3F8FF', sub: '#9FB4CE', acc: '#5B9BFF', acc2: '#2BD4C4', axis: 'rgba(170,200,235,0.22)', grid: 'rgba(150,185,225,0.12)', muted: '#3C5677', series: ['#5B9BFF', '#2BD4C4', '#8FA8C8', '#C9A96A'] },
  government: { bg0: '#06101F', bg1: '#0B1F38', ink: '#F4F7FB', sub: '#A7B7C9', acc: '#D8B36A', acc2: '#5B9BFF', axis: 'rgba(205,195,175,0.26)', grid: 'rgba(190,180,155,0.12)', muted: '#33465E', series: ['#D8B36A', '#5B9BFF', '#7E92A8', '#B06A5A'] },
  report: { bg0: '#F5F3EC', bg1: '#EAE4D6', ink: '#1B1B18', sub: '#6B6459', acc: '#8C2F2A', acc2: '#3C5A50', axis: 'rgba(60,50,40,0.26)', grid: 'rgba(80,60,40,0.10)', muted: '#C9C1B4', series: ['#8C2F2A', '#3C5A50', '#8A7A64', '#B08948'] },
  light: { bg0: '#F6F9FD', bg1: '#E9F1FA', ink: '#15243A', sub: '#60758D', acc: '#2563EB', acc2: '#0F9E9A', axis: 'rgba(30,55,90,0.22)', grid: 'rgba(40,80,140,0.09)', muted: '#C3D0DF', series: ['#2563EB', '#0F9E9A', '#7A8FA6', '#B08948'] },
  warm: { bg0: '#FBF3E8', bg1: '#F4E3D0', ink: '#2A211B', sub: '#7A6656', acc: '#D25B3E', acc2: '#2F7D78', axis: 'rgba(90,60,40,0.24)', grid: 'rgba(140,90,50,0.10)', muted: '#D8C6B4', series: ['#D25B3E', '#2F7D78', '#8C6F55', '#B08948'] },
};

export const CHART_RULES = [
  { id: 'H1', level: 'hard', text: '没有可核验数据就不出图；允许 no_chart，禁止示意数据。' },
  { id: 'H2', level: 'hard', text: '柱/条零基线、构成合计 100%、单位与口径可见，不编造。' },
  { id: 'H3', level: 'hard', text: '必须原生 c:chart + 内嵌工作簿，不能是位图或形状拼贴。' },
  { id: 'H4', level: 'hard', text: '文字对比度 ≥4.5:1、图形 ≥3:1；重点不能只靠颜色，必须叠加数值或标签。' },
  { id: 'H5', level: 'hard', text: '图表不出安全区、不溢出、不漂移；标签不互相遮盖。' },
  { id: 'S1', level: 'soft', text: '一页只讲一个结论；超过 5 个类目先问能不能合并。' },
  { id: 'S2', level: 'soft', text: '单系列不要图例；直接标注优先于图例。' },
  { id: 'S3', level: 'soft', text: '3D、双 Y 轴、彩虹色、图表截图一律不用。' },
  { id: 'S4', level: 'soft', text: '去掉坐标轴边框和多余网格；保留零基线、单位、来源。' },
];

export const NO_CHART_REASONS = {
  NO_VERIFIABLE_DATA: '没有可核验数据',
  ABSOLUTE_VALUE_ONLY: '只有单个绝对值',
  CLAIM_IS_QUALITATIVE: '结论是定性判断',
  OUTLINE_HAS_NO_NUMBERS: '大纲没有数字',
  CHART_ADDS_NO_INFORMATION: '图表不增加信息',
};

export function normalizeScene(scene = '') {
  const s = String(scene || '').toLowerCase();
  if (/公安|政务|政府|招商|公安厅|市局/.test(scene)) return 'government';
  if (/结题|验收|评审|课题/.test(scene)) return 'report';
  if (/经营|财务|银行|业务|季度|复盘/.test(scene)) return 'business';
  if (/路演|融资|商业计划|bp/.test(scene)) return 'pitch';
  if (/发布|新品|开场/.test(scene)) return 'launch';
  if (/学术|论文|答辩|实验|科研/.test(scene)) return 'academic';
  if (/教学|课程|培训|课件/.test(scene)) return 'teaching';
  if (/品牌|叙事|文化/.test(scene)) return 'brand';
  if (/技术|架构|信息化|数字化|数据/.test(scene)) return 'tech';
  if (/周会|周报|例会/.test(scene)) return 'weekly';
  if (/演讲|大会|keynote/.test(scene)) return 'keynote';
  if (/方案|客户|投标/.test(scene)) return 'proposal';
  return CHART_SCENES[s] ? s : 'business';
}

export function relationFor(claim = '', data = {}) {
  const t = String(claim || '');
  const cats = data.categories || [];
  const series = data.series || [];
  if (/占比|构成|结构|份额|比例|分布.*占|贡献了|来自/.test(t)) return 'composition';
  if (/趋势|走势|变化|增长|下降|回落|回升|同比|环比|月度|季度|年度|上半年|全年/.test(t)) return 'change';
  if (/排名|排行|TOP|前[三五七八九十]|谁高|谁低|领先|居前|榜首/.test(t)) return 'ranking';
  if (/相关|关系|影响|驱动|关联|散点/.test(t)) return 'correlation';
  if (/分布|区间|集中|尾部|长尾/.test(t)) return 'distribution';
  if (/差距|偏离|高于|低于|超出|缺口|增减/.test(t)) return 'deviation';
  if (/流向|流转|转化|漏斗|从.*到.*|去哪/.test(t)) return 'flow';
  if (/地图|区域|区位|空间/.test(t)) return 'spatial';
  if (series.length > 1 && /结构|构成|占/.test(t)) return 'composition';
  if (cats.length >= 5) return 'ranking';
  return 'magnitude';
}

export function chooseFamily(relation, data = {}, scene = 'business') {
  const cats = data.categories || [];
  const n = cats.length;
  const maxLen = Math.max(0, ...cats.map((c) => String(c).length));
  const s = CHART_SCENES[normalizeScene(scene)] || CHART_SCENES.business;
  const prefer = s.prefer || [];
  const has = (id) => prefer.includes(id);
  if (relation === 'composition') {
    // 多系列是“结构随时间/维度变化”，不是单层占比；不能硬塞环形图。
    if ((data.series || []).length > 1) return n <= 8 ? 'stacked' : 'bar';
    if (n <= 5) return 'donut';
    return n <= 8 ? 'stacked' : 'bar';
  }
  if (relation === 'change') {
    if (has('line')) return 'line';
    return n >= 6 ? 'line' : 'column';
  }
  if (relation === 'correlation') return 'scatter';
  if (relation === 'distribution') return 'histogram';
  if (relation === 'deviation') return has('diverging') ? 'diverging' : 'bar';
  if (relation === 'flow') return 'waterfall';
  if (relation === 'ranking' || relation === 'magnitude') {
    if (maxLen >= 7) return 'bar';
    return has('bar') ? 'bar' : 'column';
  }
  return 'column';
}

export function emphasisFor(data = {}, relation = 'magnitude', explicit = null) {
  if (explicit && explicit.index != null) return { seriesIndex: Number(explicit.seriesIndex || 0), index: Number(explicit.index) };
  const series = data.series || [];
  if (!series.length) return null;
  const values = (series[0].values || []).map((v) => Math.abs(Number(v) || 0));
  if (!values.length) return null;
  if (relation === 'change') {
    const peak = values.indexOf(Math.max(...values));
    return { seriesIndex: 0, index: peak };
  }
  if (relation === 'composition' || relation === 'ranking' || relation === 'magnitude') {
    return { seriesIndex: 0, index: values.indexOf(Math.max(...values)) };
  }
  return { seriesIndex: 0, index: values.length - 1 };
}

export function scoreChart(candidate, data = {}, scene = 'business') {
  const rel = candidate.relation || 'magnitude';
  let score = 60;
  if ((CHART_FAMILIES[candidate.family] || {}).relations?.includes(rel)) score += 18;
  const s = CHART_SCENES[normalizeScene(scene)] || CHART_SCENES.business;
  if ((s.prefer || []).includes(candidate.family)) score += 12;
  if (candidate.family === 'donut' && (data.categories || []).length > 5) score -= 25;
  if (candidate.family === 'bar' && (data.categories || []).some((c) => String(c).length > 12)) score += 4;
  if (candidate.family === 'line' && (data.categories || []).length < 4) score -= 12;
  if (['scatter', 'histogram'].includes(candidate.family)) score -= 6;
  return Math.max(0, Math.min(100, score));
}

export function auditChartPlan(plan) {
  const errors = [];
  const warnings = [];
  const add = (list, id, msg) => list.push({ id, message: msg });
  if (!plan) return { ok: false, errors: [{ id: 'NO_PLAN', message: '没有图表规划' }], warnings };
  if (plan.noChart) {
    if (!plan.decision?.reason) add(errors, 'NO_REASON', 'no_chart 必须给出原因码');
    return { ok: errors.length === 0, errors, warnings, score: 100 - errors.length * 15 };
  }
  const ch = plan.chart || {};
  const cats = ch.categories || [];
  const series = ch.series || [];
  if (!cats.length || !series.length) add(errors, 'H1', '无可核验数据');
  if (ch.type === 'donut') {
    const total = series.reduce((a, s) => a + (s.values || []).reduce((x, v) => x + Math.abs(Number(v) || 0), 0), 0);
    if (total <= 0) add(errors, 'H2', '构成总和为 0');
    if (cats.length > 5) add(warnings, 'S1', '构成超过 5 类，先合并');
  }
  if (['bar', 'column', 'stacked'].includes(ch.type) && ch.zeroBase === false) add(errors, 'H2', '柱/条必须零基线');
  if ((ch.series || []).length > 1 && ch.showLegend === false) add(warnings, 'S2', '多系列没有图例');
  if ((ch.series || []).length === 1 && ch.showLegend === true) add(warnings, 'S2', '单系列不需要图例');
  if (ch.highlight && ch.highlight.index == null) add(warnings, 'H4', '重点没有指向具体数据点');
  const sc = typeof plan.score === 'number' ? plan.score : 90;
  return { ok: errors.length === 0, errors, warnings, score: Math.max(0, Math.min(100, sc - errors.length * 15 - warnings.length * 3)) };
}

export function styleFor(scene = 'business') {
  const id = normalizeScene(scene);
  const theme = CHART_THEMES[id] ? id : (id === 'report' || id === 'academic' ? 'report' : id === 'government' ? 'government' : id === 'brand' || id === 'launch' ? 'warm' : 'tech');
  return { scene: CHART_SCENES[id] || CHART_SCENES.business, theme: CHART_THEMES[theme] || CHART_THEMES.tech, themeId: theme };
}