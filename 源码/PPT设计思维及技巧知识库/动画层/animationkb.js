/**
 * 动画知识层（PPT设计思维及技巧知识库 · 动画层）
 *
 * 这里只放"可被判定的规则"，不放模板。核心立场：
 * - 切换（transition）和元素动画（animation）是两层，不能混着数；
 * - 动画只为"分步/因果/演进/强调"服务，删掉动画信息不受损就不该加；
 * - 场景决定动效上限：学术答辩和内部周会默认零动效。
 */

export const KB_VERSION = '1.0.0';

export const MOTION_LEVELS = {
  none: { label: '零动效', maxEffectsPerPage: 0, maxAnimatedPagesRatio: 0, transition: null },
  low: { label: '克制', maxEffectsPerPage: 2, maxAnimatedPagesRatio: 0.45, transition: 'fade' },
  medium_low: { label: '中低', maxEffectsPerPage: 2, maxAnimatedPagesRatio: 0.6, transition: 'fade' },
  medium: { label: '中等', maxEffectsPerPage: 3, maxAnimatedPagesRatio: 0.75, transition: 'fade' },
  high: { label: '强', maxEffectsPerPage: 3, maxAnimatedPagesRatio: 0.9, transition: 'fade' },
};

export const SCENE_RULES = {
  'SCN-01': { name: '经营分析', motion: 'low', transition: 'fade', note: '先看数，再动；只让图表和结论动。' },
  'SCN-02': { name: '内部周会', motion: 'none', transition: null, note: '内部周会默认零动效，别让动画占用会议时间。' },
  'SCN-03': { name: '路演', motion: 'medium', transition: 'fade', note: '路演可以有一次主视觉推进，但每页只留一个焦点。' },
  'SCN-04': { name: '产品发布', motion: 'high', transition: 'fade', note: '发布可以强，但强在"揭示顺序"，不是特效数量。' },
  'SCN-05': { name: '客户方案', motion: 'low', transition: 'fade', note: '客户方案让方案自己说话，动画只做分步。' },
  'SCN-06': { name: '学术答辩', motion: 'none', transition: null, note: '答辩默认零动效；评委要看证据，不看转场。' },
  'SCN-07': { name: '教学培训', motion: 'medium', transition: 'fade', note: '教学可以分步出结论，但必须跟讲解节奏一致。' },
  'SCN-08': { name: '企业品牌', motion: 'medium_low', transition: 'fade', note: '品牌片可以有一次光扫/遮罩，其他页保持安静。' },
  'SCN-09': { name: '政府汇报', motion: 'low', transition: 'fade', note: '政府汇报以稳为主，切换不超过一种。' },
  'SCN-10': { name: 'Keynote', motion: 'medium', transition: 'fade', note: 'Keynote 可以有一个母题，但不要每页换花样。' },
};

const SCENE_ALIASES = {
  government: 'SCN-09', gov: 'SCN-09', 政府: 'SCN-09', 公安: 'SCN-09', 政务: 'SCN-09',
  business: 'SCN-01', 经营: 'SCN-01', 复盘: 'SCN-01', 数据: 'SCN-01',
  internal: 'SCN-02', 周会: 'SCN-02', 内部: 'SCN-02',
  pitch: 'SCN-03', 路演: 'SCN-03', 融资: 'SCN-03',
  product: 'SCN-04', 发布: 'SCN-04', 产品: 'SCN-04',
  client: 'SCN-05', 客户: 'SCN-05', 方案: 'SCN-05',
  academic: 'SCN-06', 学术: 'SCN-06', 答辩: 'SCN-06',
  education: 'SCN-07', 教学: 'SCN-07', 培训: 'SCN-07', 课件: 'SCN-07',
  brand: 'SCN-08', 品牌: 'SCN-08', 宣传: 'SCN-08',
  keynote: 'SCN-10', 演讲: 'SCN-10', 大会: 'SCN-10',
};

export function normalizeScene(scene) {
  const raw = String(scene || '').trim();
  if (!raw) return 'SCN-09';
  if (SCENE_RULES[raw]) return raw;
  const low = raw.toLowerCase();
  if (SCENE_ALIASES[raw]) return SCENE_ALIASES[raw];
  if (SCENE_ALIASES[low]) return SCENE_ALIASES[low];
  for (const [k, v] of Object.entries(SCENE_ALIASES)) {
    if (low.includes(k.toLowerCase())) return v;
  }
  return 'SCN-09';
}

export function inferScene(text = '') {
  const t = String(text || '');
  const order = [
    ['SCN-06', /答辩|学术|论文|评审|结题/],
    ['SCN-07', /教学|课件|培训|课堂|课程/],
    ['SCN-04', /发布|新品|上市|产品发布/],
    ['SCN-03', /路演|融资|投资|BP/],
    ['SCN-02', /周会|例会|内部|部门会/],
    ['SCN-05', /客户|方案|提案|比稿/],
    ['SCN-08', /品牌|宣传|形象片/],
    ['SCN-10', /keynote|演讲|大会|峰会/i],
    ['SCN-01', /经营|复盘|数据|分析|汇报/],
    ['SCN-09', /政府|公安|政务|党委|政策/],
  ];
  for (const [id, re] of order) if (re.test(t)) return id;
  return 'SCN-09';
}

export const EFFECTS = {
  fade: { label: '淡入', ms: 350, route: 'ROUTE-01', use: '默认；文字与图片的通用入场' },
  rise: { label: '上浮', ms: 420, route: 'ROUTE-01', use: '结论/数字，位移不超过 0.05 页高' },
  wipe: { label: '擦除', ms: 450, route: 'ROUTE-01', use: '标题或图表，方向与阅读方向一致' },
  zoom: { label: '放大', ms: 420, route: 'ROUTE-01', use: '图片/主视觉，幅度 96.5%→100%' },
  bgzoom: { label: '背景缓推', ms: 2400, route: 'ROUTE-01', use: '满版照片封面，只做呼吸感' },
  path: { label: '路径移动', ms: 600, route: 'ROUTE-01', use: '只给装饰线/光扫，文字禁用' },
};

export const BLACKLIST = ['飞入', '旋转', '弹跳', '逐字', '随机效果', '3D立方体', '翻页', '震动', '闪白'];

export const TRANSITIONS = {
  fade: { label: '淡入淡出', risk: 'low', use: '默认，正式汇报首选' },
  push: { label: '推入', risk: 'medium', use: '章节切换，一册不超过 2 处' },
  wipe: { label: '擦除', risk: 'medium', use: '方向明确的章节推进' },
  cover: { label: '覆盖', risk: 'medium', use: '章节切换' },
  split: { label: '分割', risk: 'high', use: '少用，容易像模板' },
  zoom: { label: '缩放', risk: 'high', use: '仅发布会/Keynote' },
  morph: { label: 'Morph', risk: 'medium', use: '同名对象 1:1 演进；需 PowerPoint 2019+/365' },
};

export const NO_ANIMATION = {
  'R-NO-DYNAMIC': '这一页没有动态信息（分步、因果、演进、对比），动画只会增加噪音。',
  'R-NO-COMMON': '没有两页共用的同名对象，无法做 Morph；不要硬凑。',
  'R-NO-CAP': '目标效果超出当前可自动写入的能力（如笔画级拆分、3D）。',
  'R-NO-SCENE': '场景动效上限为 none（学术答辩/内部周会）。',
  'R-NO-DELIVER': '交付环境无法保证播放（旧版 PowerPoint/PDF/打印）。',
  'R-NO-ACCESS': '无障碍要求降低动态，或用户要求静态版。',
  'R-NO-BUDGET': '整册动画预算已用完；这一页不差动画，但删掉它更稳。',
};

export const RECIPES = {
  cover: { purpose: 'reveal', effects: ['title'], note: '封面只揭示一次；标题擦除/淡入，绝不逐字。' },
  section: { purpose: 'transition', effects: ['title'], note: '章节页让切换承担叙事，页内不再堆效果。' },
  data: { purpose: 'focus', effects: ['title', 'chart'], note: '图表只做整体擦除/淡入，不做逐系列乱飞。' },
  kpi: { purpose: 'focus', effects: ['title', 'metric'], note: '数字只上浮或淡入，最终值必须与数据一致。' },
  content: { purpose: 'step', effects: ['title', 'body'], note: '只有分步讲解才逐条出现；否则整页一次到位。' },
  compare: { purpose: 'step', effects: ['title', 'left', 'right'], note: '先左后右，间隔 0.15–0.2s。' },
  timeline: { purpose: 'sequence', effects: ['title', 'first', 'last'], note: '时间轴只动首尾节点，中间保持静态。' },
  closing: { purpose: 'none', effects: [], note: '封底不再动，让观众回到人。' },
};
