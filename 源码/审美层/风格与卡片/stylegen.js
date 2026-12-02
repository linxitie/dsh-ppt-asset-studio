/**
 * 风格合成器（stylegen）——解决"只学会样本、不会新要求"的核心问题。
 *
 * 设计原则：
 * 1. 用户提示词不可能穷举，所以不做"词 → 卡"的查表，而做"词 → 风格坐标 → 参数"的编译：
 *    家族（谁在看） × 情绪（什么场合） × 色彩（哪一对主色） × 装饰词汇（用什么母题） × 版式（怎么排）。
 * 2. 每个坐标都有确定性的取值规则，同一条提示词永远得到同一份设计（可复现）。
 * 3. 认不出的词不报错、不退回默认卡，而是按"语义最近家族 + 该家族的第二配色"合成一张新卡，
 *    并把它写进记忆库（`style-memory.json`），下次同义提示词直接命中。
 */
import { mulberry32, hashString, mix } from '../../渲染层/基础绘图/compose.js';

/* ─────────────────────────── 色彩工具 ─────────────────────────── */

function hsl2hex(h, s, l) {
  const hh = ((h % 360) + 360) % 360 / 360;
  const ss = Math.min(1, Math.max(0, s));
  const ll = Math.min(1, Math.max(0, l));
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const to = (t) => {
    const tt = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const r = Math.round(to(hh + 1 / 3) * 255);
  const g = Math.round(to(hh) * 255);
  const b = Math.round(to(hh - 1 / 3) * 255);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** 由色相 + 明暗模式生成一套 8 色语义色板（与 cards.js 的 palette 结构一致） */
export function synthPalette({ hue, dark, name, id, accentShift = 24 }) {
  const accHue = hue + accentShift;
  const acc2Hue = hue - 150;
  return {
    id,
    name,
    bg0: dark ? hsl2hex(hue, 0.62, 0.06) : hsl2hex(hue, 0.22, 0.97),
    bg1: dark ? hsl2hex(hue, 0.58, 0.12) : hsl2hex(hue, 0.3, 0.93),
    bg2: dark ? hsl2hex(hue, 0.52, 0.2) : hsl2hex(hue, 0.34, 0.88),
    ink: dark ? hsl2hex(hue, 0.18, 0.96) : hsl2hex(hue, 0.5, 0.14),
    sub: dark ? hsl2hex(hue, 0.28, 0.72) : hsl2hex(hue, 0.2, 0.42),
    acc: hsl2hex(accHue, dark ? 0.78 : 0.6, dark ? 0.62 : 0.42),
    acc2: hsl2hex(acc2Hue, dark ? 0.58 : 0.46, dark ? 0.66 : 0.5),
    glow: hsl2hex(accHue, 0.9, 0.66),
  };
}


/* ─────────────────────────── 用途坐标（第二轴） ─────────────────────────── */

/**
 * 用途 = 这份材料要干什么。它决定版式与文案骨架，不决定颜色。
 * 与 FAMILIES（领域：谁在看、什么气质）交叉，才能覆盖"宠物医院年度总结"这类跨界要求。
 */
export const PURPOSES = [
  {
    id: 'baogao', name: '工作汇报',
    keywords: ['汇报', '述职', '总结', '复盘', '年度', '季度', '周报', '结项', '绩效', 'OKR', 'KPI', '项目进展'],
    layouts: { cover: ['hero'], content: ['grid'], data: ['panel'] },
    items: ['目标与结果', '关键动作', '问题与复盘', '下一步计划'],
    notes: ['用数字交代结果', '谁在什么时候做什么', '把偏差写清楚', '给出可验收的下一步'],
    section: '重点回顾',
  },
  {
    id: 'fangan', name: '方案提案',
    keywords: ['方案', '提案', '策划', '计划', '规划', '招商', '实施'],
    layouts: { cover: ['band'], content: ['timeline'], data: ['panel'] },
    items: ['背景与判断', '整体方案', '实施路径', '投入与产出'],
    notes: ['先把问题定义清楚', '方案只讲三条主线', '切成可执行的阶段', '预算与回收周期'],
    section: '方案框架',
  },
  {
    id: 'luyan', name: '路演融资',
    keywords: ['路演', '融资', '商业计划', 'BP', '投资人', '估值'],
    layouts: { cover: ['band'], content: ['grid'], data: ['panel'] },
    items: ['市场机会', '产品与壁垒', '增长数据', '团队与融资'],
    notes: ['用一句话讲清市场', '差异点要能被验证', '留存/复购/毛利', '钱花在哪、多久见效'],
    section: '投资逻辑',
  },
  {
    id: 'fabu', name: '产品发布',
    keywords: ['发布', '新品', '上市', '揭幕', '预售', '旗舰', '开售', '亮相'],
    layouts: { cover: ['band'], content: ['timeline'], data: ['panel'] },
    items: ['为什么是现在', '它解决了什么', '关键参数', '价格与开售'],
    notes: ['讲清时代背景', '用一个场景说明', '参数只留三个', '把购买路径说短'],
    section: '产品主张',
  },
  {
    id: 'peixun', name: '培训课件',
    keywords: ['培训', '课程', '课件', '教学', '讲座', '工作坊', '教案'],
    layouts: { cover: ['fresh'], content: ['grid'], data: ['panel'] },
    items: ['课程目标', '知识讲解', '练习活动', '课堂小结'],
    notes: ['一句话讲清学完能做什么', '每页只讲一个点', '留出互动时间', '总结成可带走的清单'],
    section: '课程结构',
  },
  {
    id: 'huodong', name: '活动营销',
    keywords: ['活动', '大促', '营销', '促销', '直播', '种草', '品牌日', '上新'],
    layouts: { cover: ['pop'], content: ['grid'], data: ['panel'] },
    items: ['活动主题', '货品与价格', '传播节奏', '转化路径'],
    notes: ['一句 slogan 打穿', '主推款只留三个', '预热—爆发—返场', '从看到买到几步'],
    section: '活动主线',
  },
  {
    id: 'pinpai', name: '品牌手册',
    keywords: ['品牌', '手册', 'VI', '形象', '传播', 'slogan', '调性'],
    layouts: { cover: ['ink'], content: ['grid'], data: ['panel'] },
    items: ['品牌主张', '视觉语言', '语言风格', '应用示例'],
    notes: ['一句话说清我们是谁', '色彩与字体的边界', '能说与不能说的词', '三个真实场景'],
    section: '品牌内核',
  },
  {
    id: 'yanjiu', name: '研究论证',
    keywords: ['研究', '论文', '答辩', '课题', '论证', '调研', '综述', '实验'],
    layouts: { cover: ['hero'], content: ['timeline'], data: ['panel'] },
    items: ['问题定义', '方法与数据', '主要发现', '局限与讨论'],
    notes: ['把问题收窄到可研究', '样本与口径写清楚', '结论标注置信度', '诚实交代边界'],
    section: '研究设计',
  },
  {
    id: 'zhengwu', name: '政务报告',
    keywords: ['政务', '党建', '全会', '精神', '表彰', '政府', '党委', '支部', '工作会'],
    layouts: { cover: ['celebrate'], content: ['grid'], data: ['panel'] },
    items: ['总体形势', '重点任务', '保障措施', '落实要求'],
    notes: ['把上级要求讲透', '任务分解到岗到人', '组织与制度保障', '明确时间节点'],
    section: '总体概况',
  },
];

export function detectPurpose(prompt = '') {
  const p = String(prompt).toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const it of PURPOSES) {
    let score = 0;
    for (const kw of it.keywords) if (p.includes(kw.toLowerCase())) score += 1 + Math.min(3, kw.length / 5);
    if (score > bestScore) { bestScore = score; best = it; }
  }
  return best ? { purpose: best, score: bestScore } : { purpose: PURPOSES[0], score: 0 };
}

/* ─────────────────────────── 家族坐标（领域轴） ─────────────────────────── */

/**
 * 家族 = 用户场景。每个家族声明：色相、明暗、字体、母题、版式、纹理。
 * keywords 里放的是"用户会说的词"，不是设计术语——这是泛化的关键。
 */
export const FAMILIES = [
  {
    id: 'gongzheng', name: '党建政务', family: '党建 / 政务 / 表彰',
    keywords: ['党建', '党委', '支部', '党课', '政务', '政府', '全会', '精神', '党史', '红色', '表彰', '宣誓', '共青团', '政协', '人大', '纪检', '乡村振兴'],
    hue: 352, dark: false, accentShift: 8,
    type: { head: 'serif', body: 'sans', weight: 800, tracking: 2 },
    bg: { kind: 'celebration', dark: false },
    ornaments: ['none'], layouts: { cover: ['celebrate'], content: ['grid'], data: ['panel'] },
    mood: '庄重、炽热、仪式感', texture: ['goldShards', 'fireworks', 'swooshRibbon'],
  },
  {
    id: 'keji', name: '科技数字', family: '科技 / 信息化 / AI',
    keywords: ['科技', '数字', '信息化', '智能', 'AI', '人工智能', '大模型', '算法', '架构', '平台', '云', '数据中台', '网络安全', '物联网', '芯片', '机器人', '算力'],
    hue: 214, dark: true, accentShift: 26,
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 4 },
    bg: { kind: 'deep-space', dark: true },
    ornaments: ['torus'], layouts: { cover: ['hero'], content: ['hub'], data: ['panel'] },
    mood: '冷静、精密、未来感', texture: ['meshNet', 'hudRing'],
  },
  {
    id: 'shangwu', name: '商务金融', family: '商业 / 金融 / 路演',
    keywords: ['商业', '金融', '投资', '融资', '路演', 'BP', '增长', '战略', '年度经营', '财报', '保险', '银行', '证券', '基金', '上市', '并购', '咨询', '提案'],
    hue: 220, dark: true, accentShift: -34,
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 3 },
    bg: { kind: 'platinum', dark: true },
    ornaments: ['streaks'], layouts: { cover: ['band'], content: ['timeline'], data: ['panel'] },
    mood: '克制、专业、有数字感', texture: ['speedLines'],
  },
  {
    id: 'wenhua', name: '国潮文化', family: '文化 / 文旅 / 非遗',
    keywords: ['文化', '国潮', '非遗', '传统', '东方', '山水', '古镇', '非遗', '节气', '书法', '茶', '香', '博物', '文物', '诗词', '雅集'],
    hue: 158, dark: false, accentShift: 150,
    type: { head: 'serif', body: 'serif', weight: 600, tracking: 3 },
    bg: { kind: 'rice-paper', dark: false },
    ornaments: ['ink'], layouts: { cover: ['ink'], content: ['ink'], data: ['panel'] },
    mood: '雅致、东方、留白', texture: ['paperAged', 'inkSplatter', 'brushMountains'],
  },
  {
    id: 'jiaoyu', name: '教育培训', family: '教育 / 课程 / 亲子',
    keywords: ['教育', '教学', '课程', '课件', '培训', '老师', '学生', '课堂', '教研', '亲子', '绘本', '儿童', '幼儿园', '成长', '招生', '校园'],
    hue: 196, dark: false, accentShift: 40,
    type: { head: 'serif', body: 'sans', weight: 700, tracking: 2 },
    bg: { kind: 'light-wash', dark: false },
    ornaments: ['wreath'], layouts: { cover: ['fresh'], content: ['grid'], data: ['panel'] },
    mood: '明快、亲和、有秩序', texture: ['wreath', 'blossom'],
  },
  {
    id: 'qingxin', name: '清新生活', family: '生活 / 健康 / 旅行',
    keywords: ['清新', '生活', '健康', '养生', '旅行', '民宿', '咖啡', '花艺', '香氛', '瑜伽', '轻食', '服饰', '家居', '母婴', '护肤', '宠物', '猫', '狗', '健身', '运动', '开业', '工作室'],
    hue: 168, dark: false, accentShift: 30,
    type: { head: 'serif', body: 'sans', weight: 600, tracking: 2 },
    bg: { kind: 'light-wash', dark: false },
    ornaments: ['wreath'], layouts: { cover: ['fresh'], content: ['grid'], data: ['panel'] },
    mood: '轻盈、松弛、有呼吸感', texture: ['wreath', 'paperFiber'],
  },
  {
    id: 'shixian', name: '实景影调', family: '品牌 / 影像 / 故事',
    keywords: ['实景', '影像', '摄影', '纪录片', '纪实', '宣传片', '品牌故事', '人物专访'],
    hue: 28, dark: true, accentShift: -14,
    type: { head: 'serif', body: 'sans', weight: 700, tracking: 1 },
    bg: { kind: 'cinematic', dark: true },
    ornaments: ['streaks'], layouts: { cover: ['hero'], content: ['timeline'], data: ['panel'] },
    mood: '光影、真实、有情绪', texture: ['bokeh', 'flare'],
  },
  {
    id: 'shouhui', name: '手绘笔记', family: '手绘 / 绘本 / 手作',
    keywords: ['手绘', '水彩', '插画', '绘本', '手账', '手作', '涂鸦', '纸感', '马克笔', '白板', '工作坊', '课堂笔记'],
    hue: 168, dark: false, accentShift: 34,
    type: { head: 'hand', body: 'hand', weight: 600, tracking: 1 },
    bg: { kind: 'handdrawn', dark: false },
    ornaments: ['none'], layouts: { cover: ['hero'], content: ['grid'], data: ['panel'] },
    mood: '温柔、手作、纸感', texture: ['paperFiber', 'tape', 'stickyNote'],
  },
  {
    id: 'dianshang', name: '电商大促', family: '电商 / 零售 / 活动',
    keywords: ['电商', '大促', '促销', '双十一', '618', '直播带货', '秒杀', '优惠', '品牌日', '上新', '转化', '零售'],
    hue: 330, dark: false, accentShift: -60,
    type: { head: 'sans', body: 'sans', weight: 800, tracking: 1 },
    bg: { kind: 'pop', dark: false },
    ornaments: ['none'], layouts: { cover: ['pop'], content: ['grid'], data: ['panel'] },
    mood: '喧闹、年轻、印刷感', texture: ['halftoneField', 'burstRays'],
  },
  {
    id: 'dianjing', name: '电竞游戏', family: '游戏 / 赛事 / 直播',
    keywords: ['电竞', '游戏', '赛事', '联赛', '战队', '直播', '主机', '手游', '争霸赛', '版本', '公测', '玩家'],
    hue: 268, dark: true, accentShift: -46,
    type: { head: 'sans', body: 'sans', weight: 800, tracking: 3 },
    bg: { kind: 'esports', dark: true },
    ornaments: ['mech'], layouts: { cover: ['hero'], content: ['grid'], data: ['panel'] },
    mood: '高能、赛博、速度感', texture: ['hexField', 'mechSilhouette'],
  },
  {
    id: 'fabu', name: '发布会', family: '产品 / 新车 / 科技发布',
    keywords: ['发布会', '新品', '上市发布', '汽车', '新车', '手机', '硬件', '旗舰', '产品线', ' keynote', '揭幕', '预售'],
    hue: 206, dark: true, accentShift: 18,
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 4 },
    bg: { kind: 'auto', dark: true },
    ornaments: ['car'], layouts: { cover: ['band'], content: ['timeline'], data: ['panel'] },
    mood: '克制、精密、有展台感', texture: ['displayCase', 'carSilhouette', 'speedLines'],
  },
  {
    id: 'xueshu', name: '学术研究', family: '学术 / 科研 / 答辩',
    keywords: ['学术', '研究', '论文', '答辩', '课题', '实验', '数据', '综述', '期刊', '科研', '学院', '博士', '硕士', '基金'],
    hue: 160, dark: false, accentShift: 40,
    type: { head: 'serif', body: 'serif', weight: 600, tracking: 2 },
    bg: { kind: 'paper-sand', dark: false },
    ornaments: ['globe'], layouts: { cover: ['hero'], content: ['timeline'], data: ['panel'] },
    mood: '严谨、克制、证据感', texture: ['dotGlobe', 'hudRing'],
  },
  {
    id: 'yiliao', name: '医疗健康', family: '医疗 / 生物 / 医药',
    keywords: ['医疗', '医院', '诊疗', '临床', '护理', '体检', '生物', '疫苗', '康复', '患者', '药', '口腔', '眼科', '宠物医院', '兽医'],
    hue: 190, dark: false, accentShift: 26,
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 2 },
    bg: { kind: 'light-wash', dark: false },
    ornaments: ['globe'], layouts: { cover: ['hero'], content: ['grid'], data: ['panel'] },
    mood: '洁净、可信、精确', texture: ['dotGlobe', 'hudRing'],
  },
  {
    id: 'falv', name: '法律服务', family: '法律 / 合规 / 风控',
    keywords: ['法律', '律师', '合规', '风控', '合同', '诉讼', '司法', '知识产权', '专利', '审计', '内控'],
    hue: 210, dark: true, accentShift: 6,
    type: { head: 'serif', body: 'sans', weight: 700, tracking: 3 },
    bg: { kind: 'platinum', dark: true },
    ornaments: ['streaks'], layouts: { cover: ['band'], content: ['grid'], data: ['panel'] },
    mood: '冷静、权威、可追溯', texture: ['speedLines', 'hairline'],
  },
  {
    id: 'lvyou', name: '文旅旅行', family: '文旅 / 酒店 / 目的地在营销',
    keywords: ['文旅', '旅游', '目的地', '酒店', '景区', '度假', '海岛', '雪山', '自驾', '旅行线路', '古镇', '民宿体验'],
    hue: 202, dark: false, accentShift: 30,
    type: { head: 'serif', body: 'sans', weight: 700, tracking: 2 },
    bg: { kind: 'light-wash', dark: false },
    ornaments: ['streaks'], layouts: { cover: ['hero'], content: ['timeline'], data: ['panel'] },
    mood: '开阔、透气、有去处', texture: ['mountains', 'clouds'],
  },
  {
    id: 'jixiao', name: '述职总结', family: '述职 / 年度总结 / 复盘',
    keywords: ['述职', '绩效', 'OKR', 'KPI', '复盘会', '结项', '项目管理', '周报'],
    hue: 212, dark: false, accentShift: 16,
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 3 },
    bg: { kind: 'light-wash', dark: false },
    ornaments: ['wreath'], layouts: { cover: ['fresh'], content: ['grid'], data: ['panel'] },
    mood: '清晰、干练、可交付', texture: ['wreath', 'hairline'],
  },
];

/** 提示词 → 家族（按关键词命中数 × 词长加权，长词更具体） */
export function detectFamily(prompt = '') {
  const p = String(prompt).toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const f of FAMILIES) {
    let score = 0;
    for (const kw of f.keywords) {
      if (p.includes(kw.toLowerCase())) score += 1 + Math.min(3, kw.length / 4);
    }
    if (score > bestScore) { bestScore = score; best = f; }
  }
  return best ? { family: best, score: bestScore } : { family: null, score: 0 };
}

/** 情绪副词：影响标题字号、留白与装饰密度（同一家族也能做出两种气质） */
const MOOD_MODS = [
  { keys: ['高端', '奢华', '轻奢', '质感', '精品'], name: '高端', density: 0.8, titleScale: 1.06, orn: 1 },
  { keys: ['年轻', '活力', '潮流', '燃', '高能'], name: '年轻', density: 1.12, titleScale: 1.12, orn: 1.25 },
  { keys: ['稳重', '严谨', '正式', '权威'], name: '稳重', density: 0.92, titleScale: 1, orn: 0.85 },
  { keys: ['温柔', '治愈', '松弛', '自然'], name: '温柔', density: 0.85, titleScale: 0.98, orn: 0.9 },
  { keys: ['极简', '克制', '留白', '北欧'], name: '极简', density: 0.7, titleScale: 1, orn: 0.6 },
];

export function detectMood(prompt = '') {
  const p = String(prompt);
  for (const m of MOOD_MODS) if (m.keys.some((k) => p.includes(k))) return m;
  return { name: '标准', density: 1, titleScale: 1, orn: 1 };
}

/** 标题抽取：提示词里引号/书名号优先，其次"关于…的"结构，最后取家族名 + 场景词 */
export function extractTitle(prompt = '') {
  const p = String(prompt);
  const quoted = p.match(/[「『"“]([^」』"”]{2,20})[」』"”]/);
  if (quoted) return quoted[1];
  const about = p.match(/(?:关于|针对|主题是|主题为)\s*([^，,。；;\n]{2,20})/);
  if (about) return about[1].trim();
  return null;
}

const slug = (s) => String(s).replace(/[^\w\u4e00-\u9fa5]+/g, '-').slice(0, 24) || 'custom';

/**
 * 合成一张"没见过"的风格卡。
 * 返回结构与 cards.js 完全一致，因此 compose/v2/engine 无需任何改动即可渲染。
 */
export function synthCard(prompt, { seed = 1, title, subtitle, familyId, purposeId } = {}) {
  const detected = detectFamily(prompt);
  const base = familyId ? FAMILIES.find((f) => f.id === familyId) ?? FAMILIES[0] : detected.family ?? FAMILIES[0];
  const pu = purposeId ? PURPOSES.find((x) => x.id === purposeId) ?? detectPurpose(prompt).purpose : detectPurpose(prompt).purpose;
  const mood = detectMood(prompt);
  const rnd = mulberry32(hashString(`${prompt}|${seed}|stylegen`));

  const hue = base.hue + Math.round((rnd() - 0.5) * 26);
  const accentShift = base.accentShift + Math.round((rnd() - 0.5) * 18);
  const pal = synthPalette({
    hue, dark: base.dark, accentShift,
    id: `auto-${base.id}`,
    name: `${base.name} · 自动配色`,
  });

  // 第二套配色：同色相、换明度关系，保证"四套方案"里也能有变化
  const pal2 = synthPalette({ hue: hue + 32, dark: base.dark, accentShift: accentShift - 20, id: `auto-${base.id}-b`, name: `${base.name} · 邻近色` });

  const t = extractTitle(prompt) ?? title ?? '';
  const fallbackTitles = {
    gongzheng: '凝心聚力 笃行致远', keji: '数智化转型的下一步', shangwu: '把增长做实',
    wenhua: '在传统里找方法', jiaoyu: '让每一节课有着落', qingxin: '把日子过成想要的样子',
    shixian: '真实，才有说服力', shouhui: '把想法，画下来', dianshang: '这一季，就现在',
    dianjing: '下一局，赢在这里', fabu: '重新定义一次', xueshu: '从问题到证据',
    yiliao: '把专业做到床边', falv: '把风险想在前面', lvyyou: '出发，去更远的地方',
    jixiao: '这一年的确定性',
  };

  const card = {
    id: `synth-${slug(base.id)}`,
    engine: 'v2',
    synthetic: true,
    name: `${base.name}（生成）`,
    family: base.family,
    mood: `${base.mood}${mood.name !== '标准' ? ` · ${mood.name}` : ''}`,
    keywords: [prompt.slice(0, 24)],
    bg: { ...base.bg },
    type: { ...base.type },
    motifs: [...base.ornaments],
    ornaments: [...base.ornaments],
    // ornamentOf() 只认 card.ornament 或内置 ORNAMENT_OF 表；
    // 合成卡的 id 不在表里，不显式给就会退化成没有主视觉
    ornament: base.ornaments[0] ?? 'none',
    layouts: pu.layouts,
    texture: base.texture,
    density: mood.density,
    titleScale: mood.titleScale,
    palettes: [pal, pal2],
    copy: {
      eyebrow: (prompt.match(/[A-Za-z]{3,}/g) ?? []).slice(0, 2).join(' ').toUpperCase() || base.family.split(' / ')[0],
      title: t || fallbackTitles[base.id] || '把这件事讲清楚',
      subtitle: subtitle || `${base.family.split(' / ')[0]} · ${pu.name}`,
      section: pu.section,
      sectionNo: '01',
      closing: '谢谢',
      closingSub: '欢迎交流与指正',
      presenter: '汇报人',
      date: String(new Date().getFullYear()),
      items: pu.items,
      itemNotes: pu.notes,
      insight: '一条结论：把复杂问题拆成可交付的动作。',
      footer: base.family.split(' / ')[0],
    },
  };
  return { card, family: base, purpose: pu, mood, palette: pal, detected: detected.score };
}


/**
 * 提示词解析：把"用户原话"拆成三样东西
 * 1) keywords：去掉虚词后的关键词（用于匹配风格与文案骨架）
 * 2) palette：用户如果直接给了色值，就用他给的（这是最硬的约束）
 * 3) mood：情绪词 → 字号/密度/装饰强度
 */
export function analyzeBrief(prompt = '') {
  const text = String(prompt);
  const hexes = [];
  const hexRe = /#[0-9a-fA-F]{6}/g;
  let m;
  while ((m = hexRe.exec(text))) hexes.push(m[0].toUpperCase());
  // 逐字符分词：CJK / 拉丁 / 数字 / # 视为词内字符，其余当分隔——
  // 逐字符分词：CJK / 拉丁 / 数字 / # 视为词内字符，其余当分隔符。
  // 不用正则字符类，避免转义写法在不同层被吃掉。
  const words = [];
  let buf = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    const isWord = (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a) || ch === '#' || ch === '·';
    if (isWord) buf += ch;
    else if (buf) { words.push(buf); buf = ''; }
  }
  if (buf) words.push(buf);
  const STOP = new Set(['用于', '以及', '并且', '同时', '能够', '需要', '帮我', '一套', '主题', '风格', '受众', '场景', '视觉', '动效', '提示词', '要求', '设计', '整页', '视角', '画面']);
  const keywords = words.filter((w) => w.length >= 2 && !STOP.has(w)).slice(0, 24);
  const moodHit = ['高端', '大气', '庄重', '稳重', '年轻', '活泼', '温柔', '清新', '科技', '未来', '复古', '国潮', '精致', '极简']
    .filter((w) => text.includes(w));
  return { text, keywords, palette: hexes, mood: moodHit.join('·') || '中性' };
}

export function paletteFromBrief(brief, fallback) {
  const p = (brief?.palette ?? []).map((c) => c.toUpperCase());
  if (p.length < 3) return null;
  // 先把给定色按"亮/暗/艳"归类：用户给的是一套品牌色，不一定按 bg→ink→acc 排列
  const lum = (c) => {
    const [r, g, b] = hex2(c);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  };
  const sat = (c) => {
    const [r, g, b] = hex2(c);
    const mx = Math.max(r, g, b) / 255;
    const mn = Math.min(r, g, b) / 255;
    return mx === 0 ? 0 : (mx - mn) / mx;
  };
  const sorted = [...p].sort((a, b) => lum(b) - lum(a));
  const light = sorted[0];
  const dark = sorted[sorted.length - 1];
  // 有近白色就说明用户想要浅底（如"浅白 #F5F7FA 用于页面底色"），否则走深底
  const useLight = lum(light) > 0.78;
  const bg0 = useLight ? light : dark;
  const ink = useLight ? dark : '#FFFFFF';
  const vivid = [...p].sort((a, b) => sat(b) * (lum(b) > 0.2 ? 1 : 0.2) - sat(a) * (lum(a) > 0.2 ? 1 : 0.2));
  const acc = vivid[0] ?? '#00A8FF';
  const acc2 = vivid.find((c) => c !== acc) ?? acc;
  return {
    id: 'from-brief',
    name: '按提示词配色',
    bg0,
    bg1: useLight ? '#FFFFFF' : mixHex(dark, '#FFFFFF', 0.12),
    bg2: useLight ? mixHex(dark, '#FFFFFF', 0.9) : mixHex(dark, '#FFFFFF', 0.22),
    ink,
    sub: mixHex(ink, bg0, 0.42),
    acc,
    acc2,
    glow: acc,
  };
}

function mixHex(a, b, t) {
  const A = hex2(a);
  const B = hex2(b);
  const k = Math.max(0, Math.min(1, t));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
function hex2(c) {
  const h = String(c || '#000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6), 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
}
