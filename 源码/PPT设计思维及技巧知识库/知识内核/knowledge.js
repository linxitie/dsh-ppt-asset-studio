// 设计知识库：把"高级 PPT 设计师"的判断拆成可执行数据。
// 三块：SCENES（场合→骨架）、STRUCTURES（思维导图→版式）、RULES（四条原则的量化阈值）+ ELEMENTS（元素技法）。

export const GRID = { unit: 8, margin: 120, cols: 12, gutter: 24, baseline: 8 };

// ── 一、场合：先当决策师 ───────────────────────────────
// pages 是页序模板，archetype 对应引擎可出的页型；density 是每页信息量档位
export const SCENES = [
  {
    id: 'report', name: '工作汇报 / 述职', keywords: ['汇报', '述职', '总结', '年度', '季度', '工作'],
    audience: '上级 / 评委', minutes: [10, 20], density: 'medium',
    goal: '让听众在 3 分钟内记住结论，剩下时间相信它',
    thesis: '三条主线，一组能对上的数', motif: '数据柱 + 趋势箭头',
    pages: ['cover', 'contents', 'context', 'progress', 'data', 'problems', 'plan', 'closing'],
    tone: '稳、克制、结论先行', fontPair: 'sans+sans', motion: 'low',
    palette: '深蓝/藏青 + 一个强调色，金色只给成绩',
    pitfalls: ['流水账', '没有对比基线', '数据页没有结论'],
  },
  {
    id: 'review', name: '方案评审 / 技术架构', keywords: ['评审', '方案', '架构', '顶层设计', '规划', '技术'],
    audience: '专家 / 技术委员会', minutes: [20, 40], density: 'high',
    goal: '把"为什么这么设计"讲成一条因果链，接受质询',
    thesis: '先定边界，再谈实现', motif: '分层剖面 + 边界线',
    pages: ['cover', 'contents', 'context', 'principles', 'architecture', 'detail', 'data', 'roadmap', 'risks', 'closing'],
    tone: '工程感、少修饰、多线框', fontPair: 'sans+mono', motion: 'low',
    palette: '同色相三档明度 + 青色高亮；警示色只给风险页',
    pitfalls: ['只有图没有约束', '分层图不讲边界', '没有取舍说明'],
  },
  {
    id: 'pitch', name: '路演 / 招商 / 立项', keywords: ['路演', '招商', '立项', '融资', '发布', '推介'],
    audience: '投资人 / 决策者', minutes: [8, 15], density: 'low',
    goal: '10 页内建立"值得投"的判断',
    thesis: '一个问题，一个解法，一组证据', motif: '光弧 + 一个大数字',
    pages: ['cover', 'hook', 'problem', 'solution', 'proof', 'market', 'model', 'team', 'ask', 'closing'],
    tone: '大图、大数字、短句', fontPair: 'display+sans', motion: 'medium',
    palette: '深底 + 单一高饱和强调色，60-30-10',
    pitfalls: ['信息过密', '没有单页主张', '数字没有来源'],
  },
  {
    id: 'training', name: '培训 / 课件', keywords: ['培训', '课件', '教学', '课程', '讲解', '科普'],
    audience: '学员', minutes: [30, 90], density: 'medium',
    goal: '一页一个知识点，能被复述',
    thesis: '一页只讲一件事，讲完能复述', motif: '知识地图（主干 + 分支）',
    pages: ['cover', 'objectives', 'contents', 'concept', 'example', 'practice', 'summary', 'closing'],
    tone: '友好、留白、图示化', fontPair: 'serif+sans', motion: 'medium',
    palette: '低饱和底色 + 一个暖色提示重点',
    pitfalls: ['一页三个重点', '术语不解释', '没有练习/回顾'],
  },
  {
    id: 'launch', name: '发布会 / 品牌', keywords: ['发布', '品牌', '新品', '宣传', '活动', '大促'],
    audience: '媒体 / 用户', minutes: [5, 12], density: 'low',
    goal: '制造一个可被拍照传播的画面',
    thesis: '一句话，一个画面', motif: '爆炸贴 + 满版图',
    pages: ['cover', 'manifesto', 'feature', 'scene', 'proof', 'price', 'cta', 'closing'],
    tone: '满版图、撞色、动效', fontPair: 'display+display', motion: 'high',
    palette: '双主色撞色，黑/白压场',
    pitfalls: ['字太小', '动效干扰阅读', '缺少一页可截图的"金句"'],
  },
  {
    id: 'police', name: '公安 / 政务汇报', keywords: ['公安', '警务', '政务', '指挥中心', '信息化', '市局', '支队'],
    audience: '局领导 / 上级机关', minutes: [15, 30], density: 'high',
    goal: '政治站位 + 一张图讲清体系 + 可验收的抓手',
    thesis: '先谋全局，再动一砖一瓦', motif: '等距底座 + 节点连线',
    pages: ['cover', 'contents', 'context', 'architecture', 'pipeline', 'data', 'standard', 'roadmap', 'closing'],
    tone: '深蓝底、克制、印章/编号等仪式感家具', fontPair: 'sans+mono', motion: 'low',
    palette: '警务蓝 #002B5B 主色 + 科技蓝 #00A8FF 高亮 + 中国红只做印章',
    pitfalls: ['通篇口号没有指标体系', '架构图没有分层边界', '敏感性表述不严谨'],
  },
];

// ── 二、思维导图 → 版式 ───────────────────────────────
export const STRUCTURES = [
  { id: 'parallel', name: '并列式', when: '几个同等重要的点，没有先后',
    layout: '等分栅格（3/4 栏，或 2×2），每栏同构：编号→标题→一句解释', avoid: '栏宽不等、每栏字数差 2 倍以上', svg: 'columns(n)', pptx: '表格或等宽矩形组 + 统一内边距' },
  { id: 'sequential', name: '连贯式 / 流程', when: '有明确先后，缺一环就断',
    layout: '横向时间轴 / 箭头链，节点等距，节点下挂一句', avoid: '箭头太多、回头箭头', svg: 'flow(n)', pptx: 'SmartArt 流程或手绘箭头 + 对齐分布' },
  { id: 'progressive', name: '递进式', when: '层层深入（现象→原因→对策）',
    layout: '阶梯 / 同心圆 / 由浅入深的色阶，越深越重', avoid: '层级超过 4 层', svg: 'stairs(n)', pptx: '阶梯形状 + 色阶' },
  { id: 'wholepart', name: '总分式', when: '一个总论点 + 若干支撑',
    layout: '左总右分（或上总下分），总论点占 1/3 宽，分点等分剩余', avoid: '总论点被分点淹没', svg: 'lead+grid', pptx: '左侧色块 + 右侧卡片列' },
  { id: 'contrast', name: '对比式', when: '两种方案/前后/现状目标',
    layout: '中线对称，左右同构、色彩相反；差异项加高亮标记', avoid: '两边信息不对等', svg: 'split(ratio)', pptx: '两栏 + 中间竖线' },
  { id: 'matrix', name: '矩阵式', when: '两个维度交叉分类（如重要性×紧迫性）',
    layout: '2×2 象限，轴标签在外侧，象限底色按权重区分', avoid: '轴没有刻度含义', svg: 'quad()', pptx: '四象限 + 轴线' },
  { id: 'loop', name: '循环式', when: '闭环、迭代、PDCA',
    layout: '环形布局，箭头首尾相接，节点 3–5 个', avoid: '节点过多导致文字挤压', svg: 'ring(n)', pptx: '圆形排列 + 弧形箭头' },
  { id: 'pyramid', name: '金字塔 / 层级', when: '分层体系、能力模型',
    layout: '等腰梯形堆叠，底层最宽；层名在左，说明在右', avoid: '层数 > 6', svg: 'pyramid(n)', pptx: '梯形形状 + 层间细线' },
];

// ── 三、四条原则的量化阈值（可被 auditor 直接检查）────────
export const RULES = {
  proximity: {
    name: '亲密', idea: '相关的靠近，无关的拉开；间距本身就是分组',
    gaps: { inner: 8, group: 24, section: 48, page: 72 },   // pt
    checks: ['同组间距 ≤ inner*3', '组间距 ≥ 组内间距 × 2', '标题与其正文间距 < 正文行距 × 2'],
    fix: '先画三个矩形把内容分组，再决定间距；不要用字号区分层级，先用距离',
  },
  contrast: {
    name: '对比', idea: '重要信息必须在三个维度上同时不同',
    minFontRatio: 1.6,          // 主标题 / 正文
    minColorDelta: 28,          // 亮度差（0-255）
    checks: ['每页只有一个"最大/最亮/最粗"', '强调色 ≤ 3 处', '正文与背景对比 ≥ 4.5:1'],
    fix: '去掉一个装饰，把省下的注意力给结论数字',
  },
  alignment: {
    name: '对齐', idea: '所有边缘要么对齐网格，要么有明确的对齐对象',
    grid: { unit: 8, margin: 120, cols: 12 },
    checks: ['左边缘不超过 3 种 x 值', '标题基线与正文首行同一网格', '图与文至少一条边对齐'],
    fix: '开参考线：左边距、内容区中线、右边界；贴着参考线放，不要目测',
  },
  repetition: {
    name: '重复', idea: '让观众把注意力花在内容上，而不是重新学习版式',
    tokens: ['页眉位置', '标题字号', '结论条形制', '页码位置', '强调色'],
    checks: ['字体家族 ≤ 2', '字号档位 ≤ 5', '强调色 ≤ 2（不含中性色）', '同类页面版式一致'],
    fix: '先定一套 token（颜色/字号/间距/页眉），再套 14 页；改一页等于改全部',
  },
};

// ── 四、元素技法（每条都标了"能否自动生成"）───────────────
export const ELEMENTS = {
  image: {
    background: [
      { id: 'solid', name: '纯色背景', when: '信息密度高、要克制', auto: true },
      { id: 'gradient', name: '渐变背景', when: '科技/金融，需要纵深', auto: true, note: '两停靠点同色相、明度差 ≥ 40；角度 90–135°' },
      { id: 'texture', name: '纹理背景', when: '纸质/磨砂/低多边形，避免纯色发空', auto: true, note: '纹理透明度 6–14%，不能压过正文' },
      { id: 'photo', name: '图片背景', when: '情绪优先（发布/品牌/地域）', auto: true, note: '必须加蒙版：纯色 40–80% 或侧向渐变' },
    ],
    layouts: [
      { id: 'full', name: '全图式', rule: '满版图 + 单侧渐变蒙版 + 文字安全区 ≥ 45% 宽', mask: '0.96→0 @0.72W', auto: true },
      { id: 'split2', name: '二等分', rule: '图 50% / 文 50%，接缝处 2px 高亮线或 24px 渐隐', auto: true },
      { id: 'splitN', name: '多等分 / 多不等分', rule: '3 栏时 1:1:1 或 2:1:1；不等分必须有理由（主图更大）', auto: true },
      { id: 'cross', name: '跨屏式', rule: '图片跨越两个内容区，文字压在留白上，不压主体', auto: 'partial' },
      { id: 'scene', name: '场景还原式', rule: '图占 70% 以上、文字退到角落；用真实场景替代示意图', auto: 'manual' },
    ],
    match: ['从文案抽 3–5 个名词做检索词', '判断情绪：庄重/轻快/紧张/温暖', '优先"有人在做事"的图，不用纯风景凑数', '同一页多图必须同色调、同光位'],
  },
  shape: {
    ops: [
      { id: 'adjust', name: '形状控点', use: '圆角半径、箭头胖瘦、梯形斜率', auto: true },
      { id: 'vertex', name: '编辑顶点', use: '把标准形状改成有机形（山、云、撕纸边）', auto: true, note: 'SVG 里就是 path 的贝塞尔控制点' },
      { id: 'boolean', name: '布尔运算', use: '合并/相交/剪除：做镂空标题、异形图片框、图标组合', auto: 'partial', note: 'SVG 用 clipPath/mask 等价实现；pptx 需 build 阶段预生成路径' },
      { id: 'effects', name: '阴影/发光/柔化/三维', use: '分层：远阴影大而淡，近阴影小而深', auto: true, note: '阴影 blur 12–28、透明度 70–88%、距离 2–6' },
    ],
    logic: ['包含 → 大框套小框', '并列 → 等宽卡片', '递进 → 阶梯/箭头', '循环 → 环形', '权重 → 面积差 ≥ 2 倍'],
  },
  text: {
    styles: [
      { id: 'business', name: '商务', font: '思源黑体 / 苹方 / 微软雅黑', rule: '字号档位 4 档，行距 1.4，左对齐' },
      { id: 'tech', name: '科技', font: 'HarmonyOS Sans / DIN / JetBrains Mono', rule: '等宽字体只给数字与标签，中文用无衬线' },
      { id: 'literary', name: '文艺', font: '思源宋体 / 霞鹜文楷', rule: '字距 +2~4%，行距 1.6，可竖排' },
      { id: 'cute', name: '可爱', font: '站酷快乐体 / 圆体', rule: '字号大、笔画圆、颜色明度高' },
      { id: 'chinese', name: '中国风', font: '宋体 / 楷体 / 书法体', rule: '竖排 + 印章 + 大量留白' },
    ],
    creative: [
      { id: 'gradientFill', name: '文字渐变', auto: true, note: '同色相明度渐变；深底用亮→更亮' },
      { id: 'fadeText', name: '文字渐隐', auto: true, note: '用蒙版或逐字透明度，做"未完待续"的呼吸' },
      { id: 'imageFill', name: '图片填充文字', auto: 'partial', note: 'SVG 用 pattern；pptx 用图片 + 文字形状剪除' },
      { id: 'wordcloud', name: '文字云背景', auto: true, note: '同一词族 20–40 个词，透明度 4–8%，避开文字区' },
      { id: 'split', name: '笔画拆分', auto: false, note: '需要字体轮廓转路径，再由布尔运算切分' },
      { id: 'direction', name: '竖排 / 错位 / 交叉', auto: true, note: '竖排用于中国风与窄栏；错位必须保持基线关系' },
    ],
  },
  icon: {
    treatments: ['加轮廓（统一 2px）', '加底衬（圆/方，色块 8–12%）', '加阴影（只给主图标）', '局部变色（强调一处）'],
    uses: [
      { id: 'bg', name: '图标背景', rule: '同族图标 12–24 个，透明度 ≤ 8%，铺满不抢字' },
      { id: 'inline', name: '补充文字', rule: '列表项左侧 20–24px 图标，垂直居中于首行' },
      { id: 'cloud', name: '图标云', rule: '3–5 个尺寸档，按语义聚类，不要均匀撒' },
      { id: 'art', name: '艺术字', rule: '图标替代笔画，最多替换 1–2 个字母' },
    ],
  },
  chart: {
    rules: ['一页只讲一个结论', '重点柱用强调色，其余中性灰蓝', '去掉多余网格线，保留基线', '数值直接标在柱顶，不用图例'],
    advanced: [
      { id: 'shapeFill', name: '形状填充数据', auto: 'partial', note: '用形状高度代替柱，可做"楼层/集装箱"隐喻' },
      { id: 'imageFill', name: '图片填充数据点', auto: 'partial', note: '柱体用图片纹理，需保证同色温' },
      { id: 'annotation', name: '标注层', auto: true, note: '关键点加引线 + 一句解释，比图例有效' },
    ],
  },
  motion: {
    principles: ['动效只服务两件事：交代空间关系、控制阅读顺序', '同页 ≤ 3 种动效', '总时长 ≤ 1.2s（封面可 0.9s 光扫）'],
    recipes: [
      { id: 'sweep', name: '横向光扫揭示', auto: true, spec: '2pt 光线 0.6s 自左扫过，元素按 x 逐段 wipe 0.2s，光线 0.2s 淡出' },
      { id: 'morph', name: '平滑切换', auto: 'partial', spec: '同名形状跨页自动补间；做文字拆分/图片轮播/细节放大' },
      { id: 'path', name: '路径动画', auto: true, spec: '数字滚动、文件夹推进、光点沿线；路径点 ≤ 6 个' },
      { id: 'counter', name: '数字滚动', auto: 'partial', spec: '0→目标值 0.8s，缓出；同时只滚一个数字' },
    ],
    threeD: { name: '3D 模型 / 三维旋转', auto: false, note: 'pptx 支持 .glb 插入与三维旋转；本插件先提供等距投影（2.5D）作为稳定替代' },
  },
};

// ── 五、判断卡与硬闸：先叙事，后版式 ───────────────────
// 这里只放“默认值 + 例外 + 硬闸白名单”。默认值不是判决书，偏离只出建议；
// 只有 GATE-01..05 可以阻断导出。完整卡面见 rules/15、17、18、19。
export const DESIGN_MINDSET = {
  decisionOrder: [
    'L0 合规与可读：许可、对比度、数据诚实、可编辑、无编造来源',
    'L1 信息结构：主结论、MECE 论点、证据缺口',
    'L2 视觉秩序：分组、对齐、层级、视觉锚点',
    'L3 叙事节奏：张力、转折、记忆峰值',
    'L4 风格创意：母题、材质、动效、破格',
  ],
  // 下层不成立时，上层加分不改变“不可交付”的结论。
  hardGates: ['GATE-01', 'GATE-02', 'GATE-03', 'GATE-04', 'GATE-05'],
  softDefaults: {
    typeScale: '标题 40 / 正文 20 / 注释 12（按视距可调）',
    whitespace: '留白 ≥ 20%，内容区 65–75%',
    colors: '3 色以内 + 中性色',
    textPerSlide: '60–100 字更易扫读',
    pageCount: '10–15 页 / 15 分钟',
    emphasis: '1 个视觉锚点 + 1 个强调色',
    motion: '1 种 0.3–0.6s 过渡',
  },
  cardIds: ['HEU-11', 'HEU-12', 'HEU-13', 'HEU-14', 'HEU-15', 'HEU-16', 'HEU-17', 'HEU-18', 'HEU-19', 'HEU-20'],
  stageIds: ['STG-00', 'STG-01', 'STG-02', 'STG-03', 'STG-04', 'STG-05', 'STG-06', 'STG-07', 'STG-08', 'STG-09'],
  contextBudget: { systemPromptChars: 1200, stageCardChars: 300, recallCards: 5, recallCases: 3 },
  deliveryContract: ['design_rationale', 'risks', 'alternatives', 'provenance', 'gate_report'],
};

export const DECK_SPEC = {
  gateType: 'SOFT',
  masterConclusionDefault: true,
  masterConclusionUnless: ['品牌发布会先建张力', '工作坊现场共创', '归档材料按目录'],
  argumentCountDefault: [3, 4],
  argumentCountRange: [2, 6],
  titleDefault: '判断句（主语 + 结论）',
  titleExceptions: ['目录/导航页用名词', '监控看板可用对象名', '封面可用主题名'],
  astDefault: '从 X 到 Y，因为 Z',
  roles: ['钩子', '定调', '证据', '转折', '收束'],
  evidencePriority: ['own-data', 'industry-data', 'customer-voice', 'reasoning', 'analogy'],
  imageRoles: {
    evidence: { role: '证据', area: [0.5, 0.7], textMax: 0.3, note: '数据/截图，文字只给结论' },
    explanation: { role: '解释', area: [0.45, 0.55], note: '流程/结构，文图对半，文字点关键转折' },
    emotion: { role: '情绪', area: [0.6, 0.8], note: '场景/人物，一图配一句断言' },
    decoration: { role: '装饰', areaMax: 0.2, note: '抽象纹理，只做背景层；默认关闭' },
    none: { role: '无图', note: '用版式、结构图与数字' },
  },
  gestaltDefaults: { proximityGroupRatioMax: 1.5, alignmentModesMax: 2, typeLevelsMax: 3, colorsMax: 3, visualAnchorsPerPage: 1 },
  pagePlanFields: ['page_id', 'role', 'title', 'argument_id', 'evidence_type', 'visual_anchor', 'image_role', 'ast_transfer'],
  workflow: ['输入定位', '论点拆解', 'Page Plan', '视觉 Spec', '质检与交付'],
  defaultAssumptions: { audience: '直属上级/决策者', durationMin: 10, desiredAction: '争取方案通过' },
  layoutMap: {
    parallel: '横向等分卡片 / 2×2',
    sequential: '横向箭头链 / 时间轴',
    containment: '树状图 / 层叠 / 金字塔',
    contrast: '左右分栏 / 前后对照',
    matrix: '2×2 象限',
    loop: '环形 / 闭环',
    weight: '面积或长度编码，面积差 ≥ 2 倍',
    causal: '漏斗 / 因果链',
  },
  softChecks: ['标题连读成微型议论文', '视觉元素建议 ≤ 3', '字号层级建议 ≤ 3', '无文本溢出', '装饰面积建议 ≤ 20%', '结构随内容变，不套固定版式'],
};


// ── 六、图片元素判断卡：图片不是装饰，是论证的一部分 ─────────
// 完整卡面见 rules/55_image_elements.md。这里只放机器可读的默认值、预算与硬否决；
// 默认值全部为 SOFT，只有许可/对比度/几何/可编辑/数据诚实五类能阻断导出。
export const IMAGE_ASSETS = {
  gateType: 'SOFT',
  hardGates: ['license', 'contrast', 'geometry', 'editable', 'data_honesty'],
  pageBudget: {
    cover: { area: [0.6, 1], strength: 'high', roles: ['evidence', 'mood', 'metaphor'], textMax: 0.3 },
    section: { area: [0.4, 1], strength: 'medium-high', roles: ['mood', 'metaphor'] },
    transition: { area: [0.6, 1], strength: 'high', roles: ['mood'], maxConsecutive: 3 },
    content: { area: [0, 0.4], strength: 'low', roles: ['evidence', 'structure'] },
    data: { area: [0, 0.2], strength: 'lowest', roles: ['structure'], photoBackground: false },
    closing: { area: [0.4, 1], strength: 'medium', roles: ['mood'] },
  },
  backgrounds: {
    'BG-01': { name: '纯色', when: '信息密度高、要克制', fit: ['content', 'data'] },
    'BG-02': { name: '渐变', when: '科技/金融，需要纵深', fit: ['cover', 'section', 'data'] },
    'BG-03': { name: '几何纹样', when: '需要结构感但不想放照片', fit: ['content', 'data'] },
    'BG-04': { name: '图标纹样', when: '能力/生态页，图标同族且低透明', fit: ['section', 'content'] },
    'BG-05': { name: '磨砂/玻璃/材质', when: '需要质感与分层，不能压字', fit: ['cover', 'section'] },
    'BG-06': { name: '图片底', when: '情绪或场景优先', fit: ['cover', 'section', 'closing'], requiresMask: true },
    'BG-07': { name: '复合底', when: '图片 + 纯色/渐变分区，文字安全区明确', fit: ['cover', 'content'] },
  },
  imageRoles: {
    evidence: { name: '证据', use: '真实照片或截图，支撑一句可被质疑的判断', pageRoles: ['content'], license: 'six-fields' },
    mood: { name: '情绪', use: '场景/人物，建立氛围，不承担事实论证', pageRoles: ['cover', 'section', 'transition', 'closing'] },
    metaphor: { name: '隐喻', use: '必须写清本体→喻体→共享属性，单套最多 2 次', pageRoles: ['cover', 'section'], maxPerDeck: 2 },
    structure: { name: '结构', use: '流程图/架构图/关系图，由 diagram_engine 自绘，不进图片检索池', pageRoles: ['content', 'data'], engine: 'diagram' },
    decoration: { name: '装饰', use: '抽象纹理，默认关闭；内容和数据页禁用', pageRoles: ['cover'], default: false },
  },
  layouts: {
    'PT-01': { name: '均匀纯色蒙版', area: 'full', mask: 'flat' },
    'PT-02': { name: '透明渐变蒙版', area: 'full', mask: 'gradient' },
    'PT-03': { name: '模糊/双色调/暗角', area: 'full', mask: 'tone' },
    'PT-04': { name: '天然留白', area: 'full', mask: 'none', note: '只选自带安静区的图' },
    'PT-05': { name: '同图复制裁剪', area: 'multi', mask: 'none', note: '同一资产最多 1 页内两次' },
    'PT-06': { name: '素材池调用', area: 'variable', mask: 'from-pool' },
    'PT-07': { name: '50/50 分屏', area: 'half', mask: 'seam' },
    'PT-08': { name: '多等分 2×2/3×3', area: 'grid', mask: 'per-cell' },
    'PT-09': { name: '多不等分主图 50–70%', area: 'main+support', mask: 'per-cell', minRatio: 3 },
    'PT-10': { name: '跨屏/出血', area: 'bleed', mask: 'side' },
    'PT-11': { name: '场景还原', area: 'canvas+vector', mask: 'none', note: '图当画布，中文/数字/图例仍在矢量层' },
    'PT-12': { name: '异形/图片墙/条带/负空间/纹理洗', area: 'decor', mask: 'shape' },
  },
  maskPolicy: {
    darkBgLightText: 0.20,
    midBgWhiteText: 0.50,
    lightBgLightText: 0.60,
    gradient: [0.90, 0],
    bottomBand: 0.30,
    sideColumn: 0.33,
    minWidth: 1920,
    bodyContrast: 4.5,
    largeContrast: 3,
  },
  scoring: {
    weights: { semantic: 0.30, entity: 0.20, role: 0.15, composition: 0.15, mood: 0.10, palette: 0.10 },
    adopt: 0.72,
    ab: 0.55,
    hardVeto: ['license_missing', 'resolution_low', 'watermark_or_logo', 'evidence_generated', 'subject_cropped', 'fabricated_url'],
  },
  licenseFields: ['source', 'license', 'author', 'attribution_required', 'retrieved_at', 'original_url'],
  queryLayers: ['entity', 'scene_action_camera', 'light_color_style', 'mood_modifier'],
  negativeAlways: ['render', 'illustration', '3d', 'cartoon', 'watermark', 'text', 'logo closeup', 'stock photo collage'],
  bannedCliche: {
    growth: 'mountain sunrise',
    cooperation: 'handshake',
    synergy: 'puzzle pieces',
    innovation: 'lightbulb',
    global: 'globe hologram',
  },
  fallbackChain: ['user_asset', 'asset_pool', 'real_photo', 'self_drawn_diagram', 'BG_gradient_or_texture', 'big_number', 'none'],
  reuse: { perDeckMax: 2, adjacent: false },
  crop: {
    ratio: 'from layout',
    coverage: 'cover without stretching',
    safeArea: 'normalized 0-1',
    resolutionFloor: '1280x720',
    upscaleAllowed: false,
    onFailure: 'fallback_chain',
  },
};



// ── 七、形状元素判断卡：形状先承载关系，再谈装饰 ─────────────
// 完整卡面见 rules/56_shapes.md（SH-01..10 / FX-01..06 / GO-01..09 / CR-01..08）。
// 数值默认 SOFT；只有五类可计算项能阻断导出（许可/几何/可编辑/可读/数据诚实）。
export const SHAPE_ASSETS = {
  gateType: 'SOFT',
  hardGates: ['license', 'geometry', 'editable', 'readability', 'data_honesty'],
  roles: {
    structural: { name: '结构性', use: '流程/架构/层级/关系，删掉就讲不清', pageRoles: ['content', 'data'], default: true },
    emphasis: { name: '强调性', use: '把核心判断从并列项中拉出来', pageRoles: ['cover', 'content', 'data'], needs: ['core_claim', 'parallel_items>=2'] },
    enrichment: { name: '丰富性', use: '文本轻、关系明确时补视觉锚点', pageRoles: ['section', 'content', 'data'], needs: ['light_text', 'relation'] },
    creative: { name: '创意性', use: '封面/封底/章节的情绪与记忆点', pageRoles: ['cover', 'section', 'closing'], needs: ['light_text', 'stakes!=regulated'] },
  },
  rolePriority: ['creative', 'emphasis', 'enrichment', 'structural'],
  families: {
    'SH-01': { name: '容器卡', invariant: '同层级同容器，只有一个关键项换色', when: '并列要点 2–4 条' },
    'SH-02': { name: '流程节点', invariant: '节点顺序=阅读顺序，箭头只指一个方向', when: '步骤/阶段 2–5 个' },
    'SH-03': { name: '层级树', invariant: '父级只出现一次，子级不跨层连线', when: '组织/架构/分类' },
    'SH-04': { name: '数据形', invariant: '长度或面积编码数值，面积差≥2 倍才可比', when: '指标/对比/趋势' },
    'SH-05': { name: '对照框', invariant: '左右同构，差异项只改一处', when: '现状 vs 目标、方案 A/B' },
    'SH-06': { name: '循环环', invariant: '首尾相接，节点数 3–4', when: '闭环/迭代/生命周期' },
    'SH-07': { name: '时间轴', invariant: '时间方向单一，刻度等距', when: '里程碑/路线图' },
    'SH-08': { name: '层叠体', invariant: '层间留缝，顶层不压住下层标签', when: '分层架构/能力堆叠' },
    'SH-09': { name: '焦点靶', invariant: '一个靶心，最多两个同心环', when: '核心/雷达/优先级' },
    'SH-10': { name: '自由构成', invariant: '只允许一种主形 + 一种辅助形', when: '封面/章节/创意页' },
  },
  effects: {
    'FX-01': { name: '柔和投影', use: '卡片与底图分离', allowance: 0.04 },
    'FX-02': { name: '内发光', use: '深底上的焦点', allowance: 0.06 },
    'FX-03': { name: '外发光', use: '只给一个核心形', allowance: 0.06 },
    'FX-04': { name: '渐变填充', use: '同色相两档，不跨色相', allowance: 0 },
    'FX-05': { name: '半透明叠层', use: '层叠体/玻璃', allowance: 0.25 },
    'FX-06': { name: '描边/虚线', use: '关系线与辅助框', allowance: 0 },
  },
  geometry: {
    slide: { width: 13.333, height: 7.5 },
    safeMargin: 0.5,
    contentBottom: 6.7,
    footerTop: 6.85,
    minimumGap: 0.12,
    padding: { x: 0.1, y: 0.05 },
    minFont: 9,
    fixOrder: ['expand_canvas', 'reduce_padding', 'shorten_text', 'reduce_effect'],
  },
  scoring: {
    weights: { role: 0.2, semantic: 0.15, restraint: 0.15, geometry: 0.15, style: 0.15, feasibility: 0.1, traceability: 0.1 },
    adopt: 0.72,
    ab: 0.55,
  },
  licenseFields: ['source', 'license', 'author', 'attribution_required', 'retrieved_at', 'original_url'],
  svgLicenseFields: ['source', 'license', 'original_url'],
  queryInvariants: ['shape', 'outline', 'icon', 'diagram', 'arrow'],
  fallbackChain: ['local_shape_family', 'iconify_shape', 'diagram_engine', 'text_only', 'none'],
};

export function sceneFor(text = '') {
  const t = String(text);
  let best = SCENES[0], score = -1;
  for (const s of SCENES) {
    const hit = s.keywords.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0);
    if (hit > score) { score = hit; best = s; }
  }
  return { scene: best, score };
}

export function structureFor(kind) {
  return STRUCTURES.find(s => s.id === kind) || STRUCTURES[0];
}