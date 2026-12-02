// 设计规划器：一句需求 → 场景 → 结构 → 逐页版式（含坐标）→ 设计 token。
// 输出可直接喂给渲染器，也可作为 auditor 的输入。
import { SCENES, sceneFor, structureFor, GRID, DESIGN_MINDSET } from './knowledge.js';

const W = 1920, H = 1080, M = GRID.margin;

const TYPE = {
  scale: { display: 96, h1: 48, h2: 32, h3: 22, body: 15, caption: 11, mono: 10 },
  family: { sans: "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif",
            serif: "'Songti SC','SimSun','Noto Serif SC',serif",
            mono: "'JetBrains Mono','Consolas',monospace" },
};

const PALETTES = {
  police: { bg: '#040B1C', panel: '#0E2A52', line: '#2E6BD6', hi: '#00E5FF', sub: '#8AD8FF', ink: '#EAF4FF', warn: '#D32F2F' },
  report: { bg: '#0B1B34', panel: '#14305F', line: '#3A6EA8', hi: '#F2B544', sub: '#9FC4E4', ink: '#F5F9FF', warn: '#D9534F' },
  pitch:  { bg: '#0A0A0F', panel: '#17171F', line: '#3A3A4A', hi: '#FF5A3C', sub: '#B9B9C6', ink: '#FFFFFF', warn: '#FFB020' },
  training: { bg: '#F3F6F4', panel: '#FFFFFF', line: '#CFE0D6', hi: '#2F7D5B', sub: '#5B6F66', ink: '#16302A', warn: '#C46A2E' },
  launch: { bg: '#111014', panel: '#1D1B22', line: '#3B3746', hi: '#E23E57', sub: '#C9C4CF', ink: '#FFFFFF', warn: '#F7B32B' },
};

// ── 版式配方：返回 blocks（x/y/w/h/size 都是绝对坐标，8pt 网格）──
const snap = v => Math.round(v / GRID.unit) * GRID.unit;

function textBlock(role, s, x, y, w, size, extra = {}) {
  return { kind: 'text', role, text: s, x: snap(x), y: snap(y), w: snap(w), size, ...extra };
}
function rule(x, y, w, extra = {}) {
  return { kind: 'rule', x: snap(x), y: snap(y), w: snap(w), ...extra };
}

const LAYOUTS = {
  cover(plan, p) {
    const hasPhoto = p.photo;
    const b = [];
    // 标题按字数自适应：一行用 104，两行降到 84 并把副题整体下移，禁止标题压副题
    const tw = hasPhoto ? 880 : 1120;
    const chars = [...String(plan.topic || '')].length;
    const perLine = Math.floor(tw / 104 * 0.92);
    const twoLine = chars > perLine;
    const size = twoLine ? 84 : 104;
    const ty = twoLine ? 330 : 380;
    const lines = twoLine ? 2 : 1;
    const ruleY = ty + lines * size * 1.28 + 16;
    b.push(textBlock('eyebrow', p.eyebrow || 'TOP-LEVEL DESIGN', M, 300, 900, 12, { tracking: 6, color: 'hi' }));
    b.push(textBlock('title', plan.topic, M, ty, tw, size, { scale: 'display' }));
    b.push(rule(M, ruleY, 160, { color: 'hi', weight: 6 }));
    b.push(textBlock('subtitle', p.subtitle || plan.thesis, M, ruleY + 40, hasPhoto ? 860 : 1080, 26, { color: 'sub' }));
    b.push(textBlock('meta', p.meta || '', M, H - 150, 800, 16, { color: 'sub' }));
    if (hasPhoto) b.push({ kind: 'image', role: 'hero', rect: [1080, 0, 840, H], query: p.photo, mask: 'rightToLeft' });
    else b.push({ kind: 'shape', role: 'motif', rect: [1180, 300, 560, 460], label: plan.motif || '母题', note: '由 v3 套件渲染的图示位' });
    return b;
  },
  contents(plan, p) {
    const items = p.items || [];
    const b = [textBlock('eyebrow', 'CONTENTS / 目录', M, 190, 700, 12, { tracking: 5, color: 'hi' }),
               textBlock('title', p.title || '本册讲几件事', M, 240, 1000, 46, { scale: 'h1' }),
               rule(M, 330, 120, { color: 'hi', weight: 6 })];
    items.slice(0, 6).forEach((it, i) => {
      const y = 430 + i * 88;
      b.push(textBlock('index', String(i + 1).padStart(2, '0'), M, y, 76, 26, { color: 'hi', mono: true }));
      b.push(textBlock('item', it, M + 96, y - 4, 980, 26));
      b.push(rule(M, y + 56, 1080, { color: 'line', alpha: 40 }));
    });
    return b;
  },
  context(plan, p) {
    const b = [textBlock('eyebrow', 'CONTEXT / 现场', M, 190, 700, 12, { tracking: 5, color: 'hi' }),
               textBlock('title', p.title, M, 240, 1240, 46, { scale: 'h1' }),
               rule(M, 330, 120, { color: 'hi', weight: 6 }),
               textBlock('lead', p.lead, M, 370, 1240, 17, { color: 'sub' })];
    const gap = 24, pw = (W - 2 * M - gap * 2) / 3;
    ['感知前端', '指挥中枢', '算力底座'].forEach((cap, i) => {
      const x = M + i * (pw + gap);
      b.push({ kind: 'image', role: 'plate', rect: [snap(x), 470, snap(pw), 340], query: cap });
      b.push(textBlock('caption', cap, x, 826, pw, 12, { color: 'sub' }));
    });
    b.push(textBlock('conclusion', p.conclusion || '现场决定约束：光、网、机房，任何架构都要先认这三件事。', M, 930, W - 2 * M - 40, 17));
    return b;
  },
  content3(plan, p) {
    const b = [textBlock('eyebrow', p.eyebrow || 'SECTION / 内容', M, 190, 700, 12, { tracking: 5, color: 'hi' }),
               textBlock('title', p.title, M, 240, 1240, 46, { scale: 'h1' }),
               rule(M, 330, 120, { color: 'hi', weight: 6 })];
    if (p.lead) b.push(textBlock('lead', p.lead, M, 370, 1320, 17, { color: 'sub' }));
    const items = (p.items || []).slice(0, 4);
    const gap = 32, cw = (W - 2 * M - gap * (items.length - 1)) / Math.max(items.length, 1);
    items.forEach((it, i) => {
      const x = M + i * (cw + gap);
      b.push({ kind: 'shape', role: 'card', rect: [snap(x), 470, snap(cw), 380], fill: 'panel', stroke: 'line' });
      b.push(textBlock('index', String(i + 1).padStart(2, '0'), x + 28, 500, 80, 30, { color: 'hi', mono: true }));
      b.push(textBlock('cardTitle', it.t, x + 28, 560, cw - 56, 24));
      b.push(rule(x + 28, 604, 48, { color: 'hi', weight: 4 }));
      b.push(textBlock('cardBody', it.d, x + 28, 632, cw - 56, 15, { color: 'sub', lh: 1.55 }));
    });
    b.push(rule(M, 900, W - 2 * M, { color: 'line', alpha: 30 }));
    b.push(textBlock('conclusion', p.conclusion || '', M, 930, W - 2 * M - 40, 17));
    return b;
  },
  data(plan, p) {
    const b = [textBlock('eyebrow', 'DATA / 证据', M, 190, 700, 12, { tracking: 5, color: 'hi' }),
               textBlock('title', p.title, M, 240, 1240, 46, { scale: 'h1' }),
               rule(M, 330, 120, { color: 'hi', weight: 6 })];
    (p.metrics || []).slice(0, 3).forEach((m, i) => {
      const x = M + i * 380;
      b.push(textBlock('metric', m.v, x, 400, 320, 62, { color: 'hi', mono: true }));
      b.push(textBlock('metricLabel', m.l, x, 492, 320, 14, { color: 'sub' }));
    });
    b.push({ kind: 'chart', role: 'bars', rect: [M, 580, 1180, 300], data: p.bars || [], unit: p.unit || '' });
    b.push(textBlock('conclusion', p.conclusion || '', M, 930, W - 2 * M - 40, 17));
    return b;
  },
  closing(plan, p) {
    return [textBlock('closing', p.title || '谢谢聆听', W / 2 - 420, 430, 840, 84, { anchor: 'middle', align: 'center' }),
            rule(W / 2 - 60, 560, 120, { color: 'hi', weight: 4 }),
            textBlock('subtitle', p.subtitle || plan.thesis, W / 2 - 460, 600, 920, 22, { color: 'sub', align: 'center' }),
            textBlock('meta', p.meta || '', W / 2 - 300, H - 160, 600, 14, { color: 'sub', align: 'center' })];
  },
};

// 结构 → 页序（把 SCENES.pages 映射成带配方的页）
const STRUCTURE_HINT = [
  { id: 'sequential', keys: ['流程', '阶段', '路径', '步骤', '环节', '链路'] },
  { id: 'progressive', keys: ['层层', '深入', '递进', '从…到', '演进'] },
  { id: 'contrast', keys: ['对比', '现状', '目标', '前后', '优劣'] },
  { id: 'matrix', keys: ['四象限', '矩阵', '维度', '分类'] },
  { id: 'loop', keys: ['闭环', '循环', '迭代', 'PDCA'] },
  { id: 'pyramid', keys: ['分层', '体系', '能力模型', '金字塔', '几层'] },
];

function pickStructure(text) {
  let best = 'wholepart', hits = 0;
  for (const s of STRUCTURE_HINT) {
    const n = s.keys.reduce((a, k) => a + (text.includes(k) ? 1 : 0), 0);
    if (n > hits) { hits = n; best = s.id; }
  }
  return structureFor(best);
}

function pageRecipe(type, planData, idx) {
  const base = {
    no: idx + 1, type, layout: 'content3',
    title: '', lead: '', items: [], conclusion: '', photo: null,
  };
  switch (type) {
    case 'cover': return { ...base, layout: 'cover', photo: planData.photoQuery };
    case 'contents': return { ...base, layout: 'contents', items: planData.sectionNames };
    case 'context': return { ...base, layout: 'context', title: '先把现场看清楚', lead: '三个现场、三条约束，架构不是凭空画的。' };
    case 'principles': return { ...base, layout: 'content3', title: '四条设计原则', items: [
      { t: '亲密', d: '相关的靠近，无关的拉开' }, { t: '对比', d: '重要信息在三个维度同时不同' },
      { t: '对齐', d: '所有边缘要么贴网格，要么有对齐对象' }, { t: '重复', d: '一套 token 套全篇' }] };
    case 'architecture': return { ...base, layout: 'content3', title: '五层两翼，一张施工蓝图', items: [
      { t: '感知层', d: '多源接入，先解决接得进' }, { t: '网络层', d: '分级融合、安全隔离' },
      { t: '资源层', d: '警务云 + 数据平台，一套底座' }, { t: '应用层', d: '按需构建，一层一策' }] };
    case 'closing': return { ...base, layout: 'closing', title: '谢谢聆听', subtitle: planData.thesis };
    case 'pipeline': return { ...base, layout: 'content3', title: '一条数据怎么走完一圈', items: [
      { t: '采集', d: '球机、卡口、物联各管一段' }, { t: '治理', d: '一次采集、一数一源' },
      { t: '服务', d: '做成接口，按需取用' }, { t: '反馈', d: '用效果反推治理规则' }] };
    case 'progress': return { ...base, layout: 'data', title: '进度与水位', metrics: [
      { v: '68%', l: '整体完成度' }, { v: '12', l: '本期交付' }, { v: '3', l: '待决事项' }] };
    case 'data': return { ...base, layout: 'data', title: '用数据说话', metrics: [
      { v: '1.76×', l: '效率提升' }, { v: '92%', l: '任务完成率' }, { v: '24h', l: '平均交付' }] };
    case 'problems': return { ...base, layout: 'content3', title: '三个真问题', items: [
      { t: '数据孤岛', d: '各建一份，口径不一' }, { t: '重复建设', d: '同类系统三套并存' },
      { t: '运维缺位', d: '上线即失管' }, { t: '边界不清', d: '谁负责说不清' }] };
    case 'plan': return { ...base, layout: 'content3', title: '下一步怎么走', items: [
      { t: '立标准', d: '先统一数据元与代码' }, { t: '收中台', d: '一次采集、一数一源' },
      { t: '建机制', d: '谁产生、谁负责、谁维护' }, { t: '验效果', d: '每季度一次可比对' }] };
    case 'roadmap': return { ...base, layout: 'content3', title: '分三段落地', items: [
      { t: '一期', d: '底座与标准，6 个月' }, { t: '二期', d: '中台与主应用，9 个月' },
      { t: '三期', d: '智能应用与运营，12 个月' }, { t: '贯穿', d: '安全与运维同步' }] };
    case 'risks': return { ...base, layout: 'content3', title: '风险与取舍', items: [
      { t: '进度', d: '先建底座会拖慢可见成果' }, { t: '投资', d: '保护既有资源，不推倒重来' },
      { t: '组织', d: '需要一支常设架构组' }, { t: '安全', d: '等保与密码应用前置' }] };
    case 'standard': return { ...base, layout: 'content3', title: '标准，是让系统说同一种语言', items: [
      { t: '数据元', d: '统一“含义”' }, { t: '代码', d: '统一“取值与统计”' },
      { t: '接口', d: '统一“怎么调”' }, { t: '安全', d: '统一“底线”' }] };
    case 'detail': return { ...base, layout: 'content3', title: '关键设计：边界与接口', items: [
      { t: '边界', d: '每层只做一件事' }, { t: '接口', d: '标准接口交互，不直连库' },
      { t: '数据', d: '一数一源，责任到人' }, { t: '演进', d: '水平扩展不重构' }] };
    case 'summary': return { ...base, layout: 'content3', title: '一页记住五句话', items: [
      { t: '规划定方向', d: '目标、架构、标准、路线' }, { t: '体系聚整体', d: '1 个框架 + 6 层' },
      { t: '架构绘蓝图', d: '五层两翼' }, { t: '标准统语言', d: '先统一，再建设' }] };
    case 'ask': case 'cta': return { ...base, layout: 'content3', title: type === 'ask' ? '我们需要什么' : '现在开始', items: [
      { t: '资源', d: '一支 6 人架构组' }, { t: '授权', d: '数据与系统的调度权' },
      { t: '时间', d: '两个季度见首个成果' }, { t: '预算', d: '按阶段释放' }] };
    case 'proof': case 'example': return { ...base, layout: 'data', title: '证据：三组对照实验', metrics: [
      { v: '3 组', l: '对照实验' }, { v: '+18%', l: '完成率提升' }, { v: '-24%', l: '返工率下降' }] };
    default: return { ...base, layout: 'content3', title: type, items: [] };
  }
}

// 从一句话里抠出"主题"：去掉"给谁/做什么/多久"这些元信息，留下名词短语
export function extractTopic(prompt) {
  const raw = String(prompt || '').replace(/[（(][^）)]*[）)]/g, ' ').trim();
  let s = raw
    .replace(/^(请|帮我|麻烦|需要|想要)\s*/, '')
    .replace(/^(给|向|为)[^，。,；;]{0,16}?(汇报|介绍|讲解|讲|分享|培训|演示|宣讲)/, '')
    .replace(/^(做|写|准备|整理)(一[个份])?/, '')
    .replace(/[，,。；;].*$/, '')
    .replace(/\d+\s*(分钟|min|页|张).*$/i, '')
    .trim();
  // 分段打分：像"主题"的段（名词短语）胜出，像"元信息"的段（时长/受众/动作）扣分
  const GOOD = ['顶层设计', '设计', '系统', '平台', '方案', '产品', '安全', '架构', '数据', '报告', '规划', '体系', '治理', '总结', '计划', '复盘', '活动', '策略'];
  const BAD = ['分钟', '培训', '汇报', '路演', '述职', '总结会', '分享会'];
  const segs = raw.split(/[，,。；;：:\n]/).map(x => x.trim()).filter(Boolean);
  if (segs.length > 1) {
    const scored = segs.map(x => {
      let sc = Math.min([...x].length, 20);
      if (GOOD.some(g => x.includes(g))) sc += 12;
      if (BAD.some(b => x.includes(b))) sc -= 8;
      if (/^\d/.test(x)) sc -= 6;
      if (/^(讲|说|介绍|分享|聊聊|谈)/.test(x)) sc -= 10;
      return { x, sc };
    }).sort((a, b) => b.sc - a.sc);
    s = scored[0].x;
  }
  s = s
    .replace(/^(给|向|为)[^，。]{0,16}?(汇报|介绍|讲解|讲|分享|培训|演示|宣讲)/, '')
    .replace(/^\d+\s*(分钟|min)/i, '')
    .replace(/^(讲清|讲解|讲|介绍|分享|培训|说一说|聊聊)/, '')
    .replace(/^\d+\s*(分钟|min)/i, '')
    .replace(/^[：:\s]+/, '')
    .replace(/(汇报|述职|总结会|分享会)$/, '')
    .trim();
  if (!s) s = segs.sort((a, b) => b.length - a.length)[0] || raw;
  return [...s].slice(0, 18).join('') || '未命名主题';
}

export function planDeck(input = {}) {
  const text = String(input.prompt || input.topic || '');
  const { scene, score } = sceneFor(text);
  const structure = pickStructure(text);
  const topic = input.topic || extractTopic(text);
  const palette = PALETTES[input.paletteId] || PALETTES[scene.id] || PALETTES.report;

  const CONCL = {
    context: '现场决定约束：光、网、机房，任何架构都要先认这三件事。',
    architecture: '分层解耦、异构兼容：上层不重复造下层，既有资源不推倒重来。',
    pipeline: '先有链路，再谈智能：数据连不成一条线，算法只是在孤岛里自娱自乐。',
    standard: '不以规矩，不能成方圆：标准必须进系统、进流程、进考核。',
    roadmap: '三段不是三份计划，是一条主线上的三个验收点。',
    risks: '风险不是坏消息，是提前谈好的取舍。',
    detail: '边界清楚，接口才稳；接口稳，演进才不重构。',
    summary: '顶层设计的终点不是一张图纸，而是下一阶段的施工清单。',
    plan: '下一步不是"再研究"，是"先统一、再建设"。',
    problems: '问题不在技术，在口径与责任。',
    progress: '进度用可比对的指标说，不用形容词说。',
    data: '结论先给，证据后到。',
    principles: '四条原则不是审美偏好，是降低观众认知成本的手段。',
    proof: '不是"感觉更好"，是三组对照实验都更好。',
    ask: '要的不是预算，是授权与一支常设的队伍。',
    cta: '现在就能开始的第一件事：统一数据元。',
  };
  const thesis = input.thesis || scene.thesis || '把结论先说清楚';
  const pages = scene.pages.map((t, i) => pageRecipe(t, {
    topic,
    thesis,
    photoQuery: input.photoQuery || null,
    sectionNames: input.sectionNames || ['背景与约束', '总体框架', '关键设计', '落地路径', '保障机制'],
  }, i));

  for (const pg of pages) {
    pg.conclusion = pg.conclusion || CONCL[pg.type] || '';
    pg.blocks = (LAYOUTS[pg.layout] || LAYOUTS.content3)({ topic, thesis, motif: scene.motif || '母题', photoQuery: input.photoQuery || null }, pg);
    pg.density = scene.density;
  }

  const tokens = {
    grid: GRID,
    type: { ...TYPE, ratio: TYPE.scale.h1 / TYPE.scale.body },
    palette,
    motion: { level: scene.motion, recipes: ['fade', 'float_up', 'wipe_left'] },
    logo: { position: 'top-left', rule: '距边距 120，高 28' },
  };

  const outline = [
    '【场景】' + scene.name + '（' + scene.audience + '，' + scene.minutes[0] + '–' + scene.minutes[1] + ' 分钟）',
    '【主张】' + thesis,
    '【结构】' + structure.name + '：' + structure.layout,
    '【页序】' + pages.map((p, i) => (i + 1) + '.' + p.type).join(' → '),
    '【提醒】' + scene.pitfalls.join(' / '),
  ].join('\n');

  return {
    ok: true,
    scene: scene.id, sceneName: scene.name, sceneScore: score,
    structure: structure.id, structureName: structure.name,
    topic, tokens, pages, outline,
    mindset: {
      decisionOrder: DESIGN_MINDSET.decisionOrder,
      stageIds: ['STG-00', 'STG-01', 'STG-02', 'STG-03', 'STG-04', 'STG-05', 'STG-08'],
      contextBudget: DESIGN_MINDSET.contextBudget,
      deliveryContract: DESIGN_MINDSET.deliveryContract,
    },
    assets: {
      images: pages.filter(p => p.layout === 'cover' && p.photo).map(p => ({ page: p.no, use: 'hero', query: p.photo })),
      charts: pages.filter(p => p.layout === 'data').map(p => ({ page: p.no, need: '3 指标 + 7 柱 + 一条结论' })),
      icons: ['感知', '网络', '数据', '应用'].map(k => ({ page: 'architecture', query: k })),
    },
  };
}
