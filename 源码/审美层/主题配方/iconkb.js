/**
 * 图标元素判断层（审美层 · 主题配方）
 *
 * 只做「知识 + 纯函数」：不联网、不读文件、不渲染。
 * 为什么单独成层：图标不是"给页面加点小图案"，它要么承担导航/解释/数据，
 * 要么就不该出现。装饰性图标在论证页会制造冗余，必须先判断再检索。
 *
 * 规则来源：dsh-ppt-icon-design-kb.md（Icon Design KB v1.0）与
 * 2026-12 的补充检索（BrightCarbon、Springer 装饰图标冗余实验、Iconify API）。
 * 只有许可、对比度与几何、输出格式、可编辑与信息归属、数据诚实五类能阻断导出。
 */

export const ICON_ROLES = {
  data: {
    name: '数据',
    priority: 1,
    when: '图标是数值的单位或象形计数，去掉后数量含义不完整',
    caps: { perPage: 12 },
    pageRoles: ['data', 'content'],
    requires: ['numeric_or_unit'],
  },
  navigation: {
    name: '导航',
    priority: 2,
    when: '读者要靠图标快速定位流程节点、章节或页面位置',
    caps: { perPage: 6 },
    pageRoles: ['content', 'section', 'process'],
    requires: ['ordered_nodes'],
  },
  explanation: {
    name: '解释',
    priority: 3,
    when: '一个抽象概念需要一个具体物件来辅助理解，且文字已给出同义标签',
    caps: { perPage: 6 },
    pageRoles: ['content', 'data', 'cover', 'compare'],
    requires: ['concrete_noun', 'label_present'],
  },
  emphasis: {
    name: '强调',
    priority: 4,
    when: '页内只有一个关键实体，周围有并列项可以被压暗',
    caps: { perPage: 1 },
    pageRoles: ['cover', 'content', 'data'],
    requires: ['unique_key_entity', 'gte_2_parallel'],
  },
  enrichment: {
    name: '信息增强',
    priority: 5,
    when: '文本覆盖率低，断言本身是并列/构成枚举，图标必须携带信息',
    caps: { perPage: 6 },
    pageRoles: ['cover', 'content', 'section'],
  },
  decoration: {
    name: '装饰',
    priority: 6,
    when: '仅非论证页（封面/章节/封底），低对比、靠页边，且可一键关闭',
    caps: { perPage: 1 },
    pageRoles: ['cover', 'section', 'closing'],
    requires: ['non_argument_page', 'decor_switch'],
    defaultOff: true,
  },
};

/** 风格族：同一页只能取一个族；跨族混用会被审计记为 style_mix。 */
export const ICON_FAMILIES = {
  'IG-01': { name: '线性直角', stroke: 2, corner: 2, fill: false, iconify: ['tabler', 'lucide'], scenes: ['business', 'tech', 'government', 'report'], use: '最稳的默认族；正文、流程、指标都能用' },
  'IG-02': { name: '线性圆角', stroke: 2, corner: 4, fill: false, iconify: ['ph', 'solar'], scenes: ['tech', 'education', 'medical'], use: '比 01 柔和，适合科技/教育；同页不要与 01 混用' },
  'IG-03': { name: '双色线性', stroke: 2, corner: 3, fill: 'partial', iconify: ['solar'], scenes: ['tech', 'creative'], use: '一个主色 + 一个 30% 辅色；只用于主视觉，不铺正文' },
  'IG-04': { name: '面性填充', stroke: 0, corner: 2, fill: true, iconify: ['ph', 'material-symbols'], scenes: ['cute', 'creative', 'product'], use: '尺寸 40 以上才用；小尺寸会糊成色块' },
  'IG-05': { name: '手绘涂鸦', stroke: 2.4, corner: 0, fill: false, iconify: ['lucide'], scenes: ['creative', 'cute'], use: '必须配手写体/纸张底；商务页禁用' },
  'IG-06': { name: '圆角填充', stroke: 0, corner: 8, fill: true, iconify: ['ph', 'solar'], scenes: ['cute', 'education', 'consumer'], use: '儿童/消费场景；正文页只用 24–32' },
  'IG-07': { name: '象形计数', stroke: 0, corner: 0, fill: true, iconify: ['ph', 'material-symbols'], scenes: ['data', 'report', 'government'], use: '一个图标代表固定单位；必须写单位图例，不缩放单个图标' },
  'IG-08': { name: '等距/3D', stroke: 0, corner: 0, fill: true, iconify: [], scenes: ['tech', 'creative'], use: '仅封面/章节主视觉；不做正文图标，不批量' },
};

/** 场景 → 默认族 / 可用族 / 禁用族 / 色彩策略 */
export const ICON_SCENES = {
  tech: { name: '科技/信息化', family: 'IG-01', allowed: ['IG-01', 'IG-02', 'IG-03', 'IG-07', 'IG-08'], color: 'accent', density: 'medium', note: '深底用亮色描边；不要给每个节点都加发光' },
  government: { name: '政务/公安', family: 'IG-01', allowed: ['IG-01', 'IG-07'], color: 'accent', density: 'low', note: '直角、克制、少即是多；避免卡通与拟物' },
  business: { name: '商务/咨询', family: 'IG-01', allowed: ['IG-01', 'IG-02', 'IG-07'], color: 'accent', density: 'low', note: '白底细线；图标只做栏目索引，不抢数字' },
  education: { name: '教育/培训', family: 'IG-02', allowed: ['IG-02', 'IG-06', 'IG-01'], color: 'accent', density: 'medium', note: '圆角、亲和；一页不超过 4 个' },
  medical: { name: '医疗/健康', family: 'IG-02', allowed: ['IG-02', 'IG-01'], color: 'accent', density: 'low', note: '避免血滴/十字等易误读符号' },
  culture: { name: '文化/国风', family: 'IG-01', allowed: ['IG-01', 'IG-02'], color: 'ink', density: 'low', note: '图标让位于书法/印章，不做彩色图标墙' },
  cute: { name: '儿童/亲子', family: 'IG-06', allowed: ['IG-06', 'IG-05', 'IG-02'], color: 'accent', density: 'medium', note: '圆润高饱和；同页仍只用一个尺寸' },
  creative: { name: '创意/潮流', family: 'IG-05', allowed: ['IG-05', 'IG-03', 'IG-04', 'IG-08'], color: 'accent', density: 'medium', note: '允许破格，但一页只一个母题' },
  report: { name: '汇报/复盘', family: 'IG-01', allowed: ['IG-01', 'IG-07'], color: 'accent', density: 'low', note: '数据页优先象形计数，其次才是线性' },
};

/** 尺寸阶梯（px @1920×1080）。同页只取一档；跨档必须换母版而不是直接缩放。 */
export const ICON_SCALES = [20, 24, 32, 40, 48, 64];
export const ICON_GEOMETRY = {
  slide: { width: 1920, height: 1080 },
  safe: { left: 96, right: 1824, top: 120, bottom: 980 },
  defaultSize: 40,
  tilePad: 22,
  labelGap: 14,
  minGap: 16,
  grid: 8,
  radius: { sm: 10, md: 16, lg: 24, pill: 999 },
  opticalShift: { line: 0.5, filled: 0 },
  innerWhitespace: [0.2, 0.25],
  maxPerPage: 12,
  maxRolesPerPage: 2,
  maxFamiliesPerPage: 1,
  textSafe: { coverRight: 0.58, body: 0.72 },
};

/** 语义注册表：中文概念 → 英文检索词 + 首选图标 + 近义。检索失败时按 aliases 回退。 */
export const ICON_SEMANTICS = {
  camera: { zh: '视频/摄像', en: 'camera', ids: ['tabler:device-cctv', 'tabler:camera'], aliases: ['监控', '视频', '摄像', '探头', 'cctv'] },
  sensor: { zh: '感知/物联', en: 'sensor', ids: ['tabler:radar-2', 'tabler:access-point'], aliases: ['感知', '物联', '物联网', '传感', '雷达'] },
  card: { zh: '卡口/身份', en: 'id card', ids: ['tabler:id', 'tabler:credit-card'], aliases: ['卡口', '身份', '证件', '刷卡'] },
  mobile: { zh: '移动/终端', en: 'mobile device', ids: ['tabler:device-mobile', 'tabler:device-tablet'], aliases: ['移动', '终端', '手机', '警务通'] },
  network: { zh: '网络/连接', en: 'network', ids: ['tabler:network', 'tabler:topology-star-3'], aliases: ['网络', '连接', '组网', '链路'] },
  cloud: { zh: '云/云平台', en: 'cloud', ids: ['tabler:cloud', 'ph:cloud'], aliases: ['云', '云平台', '云端'] },
  server: { zh: '服务器/机房', en: 'server', ids: ['tabler:server-2', 'tabler:server'], aliases: ['服务器', '机房', '算力', '主机'] },
  database: { zh: '数据/数据库', en: 'database', ids: ['tabler:database', 'tabler:database-cog'], aliases: ['数据', '数据库', '数据中台', '数据资源'] },
  chart: { zh: '图表/分析', en: 'chart bar', ids: ['tabler:chart-bar', 'tabler:chart-histogram'], aliases: ['图表', '分析', '统计', '柱状图'] },
  trend: { zh: '增长/趋势', en: 'trending up', ids: ['tabler:trending-up', 'tabler:chart-arrows-vertical'], aliases: ['增长', '提升', '趋势', '上升'] },
  shield: { zh: '安全/防护', en: 'shield check', ids: ['tabler:shield-check', 'tabler:shield-lock'], aliases: ['安全', '防护', '防护体系', '等保', '安全防护'] },
  lock: { zh: '权限/保密', en: 'lock', ids: ['tabler:lock', 'tabler:key'], aliases: ['权限', '保密', '加密', '授权'] },
  alert: { zh: '风险/预警', en: 'alert triangle', ids: ['tabler:alert-triangle', 'tabler:alert-circle'], aliases: ['风险', '预警', '告警', '异常', '短板'] },
  users: { zh: '人员/队伍', en: 'users', ids: ['tabler:users', 'tabler:user'], aliases: ['人员', '队伍', '用户', '民警', '人'] },
  org: { zh: '组织/机构', en: 'building community', ids: ['tabler:building-community', 'tabler:building'], aliases: ['组织', '机构', '部门', '单位', '体系'] },
  target: { zh: '目标/靶心', en: 'target arrow', ids: ['tabler:target-arrow', 'tabler:target'], aliases: ['目标', '定位', '方向', '重点'] },
  command: { zh: '指挥/调度', en: 'send', ids: ['tabler:send', 'tabler:broadcast'], aliases: ['指挥', '调度', '指令', '派单', '指挥调度'] },
  dispatch: { zh: '下发/派发', en: 'arrow guide', ids: ['tabler:arrow-guide', 'tabler:send'], aliases: ['下发', '派发', '分发', '推送', '派单'] },
  launch: { zh: '发起/启动', en: 'player play', ids: ['tabler:player-play', 'tabler:rocket'], aliases: ['发起', '启动', '开始', '触发'] },
  handle: { zh: '处置/操作', en: 'tool', ids: ['tabler:tool', 'tabler:adjustments'], aliases: ['处置', '处理', '操作', '执行'] },
  app: { zh: '应用/模块', en: 'layout grid', ids: ['tabler:layout-grid', 'tabler:apps'], aliases: ['应用', '实战应用', '模块', '功能'] },
  attack: { zh: '攻击/探测', en: 'swords', ids: ['tabler:swords', 'tabler:bug'], aliases: ['攻击', '探测', '入侵', '渗透'] },
  intercept: { zh: '拦截/阻断', en: 'shield check', ids: ['tabler:shield-check', 'tabler:shield-x'], aliases: ['拦截', '阻断', '封堵', '边界阻断', '拦截率'] },
  log: { zh: '日志/记录', en: 'list details', ids: ['tabler:list-details', 'tabler:file-analytics'], aliases: ['日志', '记录', '审计', '留痕', '日志采集'] },
  duty: { zh: '值班/值守', en: 'headset', ids: ['tabler:headset', 'tabler:user-check'], aliases: ['值班', '值守', '坐席', '值班脚本'] },
  response: { zh: '响应/时效', en: 'clock', ids: ['tabler:clock', 'tabler:bolt'], aliases: ['响应', '时效', '处置时长', '平均处置时长'] },
  route: { zh: '路径/路线', en: 'route', ids: ['tabler:route', 'tabler:road'], aliases: ['路径', '路线', '路线图', '进程'] },
  flow: { zh: '流程/分支', en: 'git branch', ids: ['tabler:git-branch', 'tabler:arrows-split-2'], aliases: ['流程', '分支', '上下游', '流转'] },
  cycle: { zh: '闭环/循环', en: 'refresh', ids: ['tabler:refresh', 'tabler:rotate-clockwise'], aliases: ['闭环', '循环', '迭代', '反馈'] },
  clock: { zh: '时间/时效', en: 'clock', ids: ['tabler:clock', 'tabler:hourglass'], aliases: ['时间', '时效', '时长', '分钟', '小时'] },
  check: { zh: '完成/验收', en: 'circle check', ids: ['tabler:circle-check', 'tabler:checks'], aliases: ['完成', '验收', '达标', '通过', '闭环'] },
  search: { zh: '检索/研判', en: 'zoom scan', ids: ['tabler:zoom-scan', 'tabler:search'], aliases: ['检索', '研判', '搜索', '发现', '排查'] },
  settings: { zh: '配置/治理', en: 'settings', ids: ['tabler:settings', 'tabler:adjustments'], aliases: ['配置', '治理', '管理', '设置', '运维'] },
  doc: { zh: '文档/制度', en: 'file text', ids: ['tabler:file-text', 'tabler:file-certificate'], aliases: ['文档', '制度', '文件', '报告', '标准'] },
  ai: { zh: '智能/AI', en: 'cpu', ids: ['tabler:cpu', 'tabler:brain'], aliases: ['智能', 'AI', '人工智能', '算法', '模型'] },
  city: { zh: '城市/楼宇', en: 'building skyscraper', ids: ['tabler:building-skyscraper', 'tabler:building'], aliases: ['城市', '楼宇', '建筑', '大楼'] },
  traffic: { zh: '交通/运输', en: 'traffic lights', ids: ['tabler:traffic-lights', 'tabler:car'], aliases: ['交通', '运输', '路口', '车辆'] },
  energy: { zh: '能源/电力', en: 'bolt', ids: ['tabler:bolt', 'tabler:plug'], aliases: ['能源', '电力', '用电', '能耗'] },
  leaf: { zh: '环境/绿色', en: 'leaf', ids: ['tabler:leaf', 'tabler:plant-2'], aliases: ['环境', '绿色', '生态', '低碳'] },
  medical: { zh: '医疗/健康', en: 'heartbeat', ids: ['tabler:heartbeat', 'tabler:stethoscope'], aliases: ['医疗', '健康', '医院', '诊疗'] },
  edu: { zh: '教育/学习', en: 'school', ids: ['tabler:school', 'tabler:book'], aliases: ['教育', '学习', '课程', '教学', '培训'] },
  money: { zh: '成本/资金', en: 'coin', ids: ['tabler:coin', 'tabler:wallet'], aliases: ['成本', '资金', '预算', '投入', '费用'] },
  scale: { zh: '规模/量级', en: 'ruler measure', ids: ['tabler:ruler-measure', 'tabler:chart-bar'], aliases: ['规模', '量级', '总量', '数量'] },
  layers: { zh: '分层/架构', en: 'stack 2', ids: ['tabler:stack-2', 'tabler:layers-intersect'], aliases: ['分层', '架构', '层级', '体系', '底座'] },
  link: { zh: '协同/联动', en: 'link', ids: ['tabler:link', 'tabler:affiliate'], aliases: ['协同', '联动', '打通', '共享', '对接'] },
  flag: { zh: '里程碑/阶段', en: 'flag', ids: ['tabler:flag', 'tabler:milestone'], aliases: ['里程碑', '阶段', '节点', '起步'] },
  book: { zh: '阅读/文化', en: 'book', ids: ['tabler:book', 'tabler:books'], aliases: ['阅读', '文化', '书香', '读书'] },
  leaf2: { zh: '清新/自然', en: 'plant 2', ids: ['tabler:plant-2', 'tabler:flower'], aliases: ['清新', '自然', '植物', '花'] },
  spark: { zh: '创意/灵感', en: 'sparkles', ids: ['tabler:sparkles', 'tabler:bulb'], aliases: ['创意', '灵感', '创新', '想法'] },
  gift: { zh: '礼品/促销', en: 'gift', ids: ['tabler:gift', 'tabler:discount'], aliases: ['礼品', '促销', '大促', '优惠'] },
  rocket: { zh: '启动/增长', en: 'rocket', ids: ['tabler:rocket', 'tabler:trending-up'], aliases: ['启动', '起飞', '增长', '发布'] },
};

/** 中文/英文词 → 语义 key；用于把页面标签变成可检索的 query。 */
const KEY_BY_WORD = (() => {
  const map = {};
  for (const [key, item] of Object.entries(ICON_SEMANTICS)) {
    map[key] = key;
    map[item.en.toLowerCase()] = key;
    for (const a of item.aliases) map[String(a).toLowerCase()] = key;
  }
  return map;
})();

const CONCRETE_HINTS = ['设备', '终端', '系统', '平台', '数据', '网络', '安全', '人员', '组织', '流程', '目标', '指标', '时间', '成本', '风险', '城市', '交通', '能源', '医疗', '教育', '阅读', '礼品', '创意', '增长', '闭环', '路径', '验收', '制度', '算力', '机房', '摄像', '卡口', '云', '模型'];
const ABSTRACT_HINTS = ['重要性', '意义', '价值', '理念', '愿景', '使命', '本质', '内涵', '逻辑', '思考', '认识', '理解', '关系', '影响'];

export function normalizeScene(scene = '') {
  const s = String(scene || '').toLowerCase();
  if (ICON_SCENES[s]) return s;
  const map = {
    police: 'government', gov: 'government', public: 'government', 政务: 'government', 公安: 'government',
    tech: 'tech', 科技: 'tech', 信息化: 'tech', data: 'report', 数据: 'report',
    business: 'business', 商务: 'business', consulting: 'business', 咨询: 'business',
    edu: 'education', 教育: 'education', training: 'education', 培训: 'education',
    medical: 'medical', 医疗: 'medical', cute: 'cute', 儿童: 'cute', kid: 'cute',
    culture: 'culture', 国风: 'culture', 文化: 'culture', creative: 'creative', 创意: 'creative',
    report: 'report', 汇报: 'report', 复盘: 'report',
  };
  return map[s] || 'business';
}

export function semanticFor(label = '') {
  const text = String(label || '').toLowerCase();
  if (!text) return null;
  for (const [word, key] of Object.entries(KEY_BY_WORD)) {
    if (text === word) return key;
  }
  let best = null; let len = 0;
  for (const [word, key] of Object.entries(KEY_BY_WORD)) {
    if (text.includes(word) && word.length > len) { best = key; len = word.length; }
  }
  return best;
}

export function queryFor(label = '') {
  const key = semanticFor(label);
  if (key) return ICON_SEMANTICS[key].en;
  const s = String(label || '').trim();
  // 没有中文映射时，不再硬造英文；返回空串表示"这个词没有可信图标"。
  if (/^[a-zA-Z][a-zA-Z\s-]{2,}$/.test(s)) return s.toLowerCase();
  return '';
}

export function countParallelText(body = '') {
  const s = String(body || '');
  const bullets = (s.match(/(^|\n)\s*(?:\d+[.、)]|[-•·])\s*/g) || []).length;
  if (bullets >= 2) return bullets;
  const seps = (s.match(/[、；;]/g) || []).length + 1;
  return Math.max(1, Math.min(8, seps));
}

export function normalizePageRole(role, index = 0, total = 1) {
  const r = String(role || '').toLowerCase();
  if (['cover', 'section', 'content', 'data', 'closing', 'compare', 'process'].includes(r)) return r;
  if (index === 0) return 'cover';
  if (index === total - 1) return 'closing';
  return 'content';
}

/**
 * 图标五问：服务于哪句话？相关性高吗？去掉是否同样清楚？换文字是否更好？能力/距离允许吗？
 * 返回 {need, role, reason, veto}，不返回图标 id，也不联网。
 */
export function decideIconNeed({ pageRole = 'content', title = '', body = '', points = [], scene = 'business', explicit = null, decorative = false } = {}) {
  const role = normalizePageRole(pageRole);
  const text = String(title + ' ' + body + ' ' + (points || []).map((p) => (p && p.label) || p || '').join(' '));
  const labels = (points || []).map((p) => (p && (p.label || p.title)) || p || '').filter(Boolean);
  const concrete = labels.filter((l) => semanticFor(l)).length;
  const abstract = ABSTRACT_HINTS.some((w) => text.includes(w));
  const parallel = Math.max(labels.length, countParallelText(body));

  if (explicit === false) return { need: false, role: null, reason: '用户关闭图标', veto: [] };
  if (role === 'closing') {
    return decorative
      ? { need: true, role: 'decoration', reason: '封底允许一个可关闭的装饰母题', veto: [] }
      : { need: false, role: null, reason: '封底默认不加图标，让结束语独立成立', veto: [] };
  }
  if (role === 'cover') {
    if (abstract && concrete < 2) return { need: false, role: null, reason: '封面是抽象概念，图标会把它降格成说明书', veto: ['abstract_cover'] };
    return { need: true, role: 'enrichment', reason: '封面需要有记忆点的视觉母题，图标可承担 4–5 个能力锚点', veto: [] };
  }
  if (role === 'data' || role === 'process') {
    return { need: true, role: role === 'data' ? 'data' : 'navigation', reason: role === 'data' ? '图标承担单位/象形计数' : '图标帮助定位流程节点', veto: [] };
  }
  if (role === 'compare') {
    return { need: true, role: 'explanation', reason: '对照页用图标区分两侧语义，减少来回读字', veto: [] };
  }
  if (concrete >= 2 && parallel >= 2) {
    return { need: true, role: 'explanation', reason: '并列项都是可具象名词，图标能加速识别', veto: [] };
  }
  if (concrete === 1 && parallel === 1) {
    return { need: true, role: 'emphasis', reason: '页内只有一个关键实体，图标可作为视觉锚点', veto: [] };
  }
  return { need: false, role: null, reason: '标签偏抽象或并列不足，加图标只会制造冗余', veto: ['low_semantic_gain'] };
}

export function styleFor(scene = 'business', family) {
  const s = normalizeScene(scene);
  const sc = ICON_SCENES[s] || ICON_SCENES.business;
  const id = family || sc.family;
  const fam = ICON_FAMILIES[id] || ICON_FAMILIES[sc.family];
  return { scene: s, family: id, familyName: fam.name, stroke: fam.stroke, corner: fam.corner, fill: fam.fill, color: sc.color, density: sc.density, allowed: sc.allowed };
}

/** 审计：只报可执行的问题；硬错误阻断导出，软问题进 warnings。 */
export function auditIconPlan(plan, opts = {}) {
  const errors = []; const warnings = [];
  const icons = plan.icons || [];
  const sizeSet = new Set(icons.map((i) => i.size));
  const roleSet = new Set(icons.map((i) => i.role));
  const famSet = new Set(icons.map((i) => i.family));
  const labelSeen = new Set();
  if (icons.length > ICON_GEOMETRY.maxPerPage) errors.push({ code: 'IQ-OV-01', message: '一页图标超过 12 个' });
  if (sizeSet.size > 1) errors.push({ code: 'IQ-MS-01', message: '同页混用了多个图标尺寸阶梯' });
  if (roleSet.size > 2) warnings.push({ code: 'IQ-AQ-01', message: '同页角色超过 2 种，读者会分不清图标在做什么' });
  if (famSet.size > 1) errors.push({ code: 'IQ-AQ-02', message: '同页混用了多个图标风格族' });
  if (roleSet.has('decoration') && plan.page_role !== 'cover' && plan.page_role !== 'closing' && plan.page_role !== 'section') {
    errors.push({ code: 'IQ-AQ-03', message: '论证页出现装饰图标' });
  }
  if (roleSet.has('emphasis') && icons.filter((i) => i.role === 'emphasis').length > 1) {
    errors.push({ code: 'IQ-AQ-04', message: '一页只能有一个强调图标' });
  }
  for (const ic of icons) {
    const box = ic.box || {};
    if (box.x < ICON_GEOMETRY.safe.left || box.y < ICON_GEOMETRY.safe.top || box.x + box.w > ICON_GEOMETRY.safe.right || box.y + box.h > ICON_GEOMETRY.safe.bottom) {
      errors.push({ code: 'IQ-OV-02', message: '图标框越出安全区：' + (ic.label || ic.id) });
    }
    if (!ic.label) errors.push({ code: 'IQ-EN-01', message: '图标缺文字标签：' + (ic.id || ic.query) });
    if (ic.label && labelSeen.has(ic.label)) warnings.push({ code: 'IQ-AQ-05', message: '同一页重复标签：' + ic.label });
    if (ic.label) labelSeen.add(ic.label);
    if (opts.resolved !== false) {
      if (!ic.license || !ic.license.spdx) errors.push({ code: 'IQ-LC-01', message: '图标许可字段不完整：' + (ic.id || ic.query) });
      if (ic.contrast != null && ic.contrast < 3) errors.push({ code: 'IQ-EN-02', message: '图标与底色对比度低于 3:1：' + (ic.label || ic.id) });
      if (!ic.inner) warnings.push({ code: 'IQ-FT-01', message: '图标未取到路径，回退为几何符号：' + (ic.label || ic.id) });
    }
  }
  if (plan.need && icons.length === 0) warnings.push({ code: 'IQ-AQ-06', message: '判断需要图标，但没有可用图标' });
  const score = Math.max(0, 100 - errors.length * 12 - warnings.length * 4);
  return { errors, warnings, score, grade: score >= 90 ? 'A' : score >= 78 ? 'B' : score >= 65 ? 'C' : 'D' };
}

export const ICON_FALLBACK = ['semantic_neighbor', 'generic_container', 'text_only', 'drop_icon'];

export const ICON_LICENSE_FIELDS = ['license_family', 'attribution_required', 'trademark_risk', 'source', 'author', 'retrieved_at', 'original_url'];