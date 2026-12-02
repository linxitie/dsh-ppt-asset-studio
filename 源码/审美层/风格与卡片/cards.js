/**
 * 风格卡库（设计记忆的静态底座）
 *
 * 一张风格卡 = 一套"能直接出片"的视觉语法：
 *   - palettes：3 套配色（每套都是完整的语义色板，不是随手取色）
 *   - motifs  ：该风格允许出现的装饰母题（太阳光芒/城市剪影/飘带…）
 *   - bg      ：背景配方（radient 走向 + 纹理类型）
 *   - type    ：字体族与字重策略（宋体/黑体/手写/等宽）
 *   - copy    ：缺省文案，保证"零输入也能出片"
 *
 * 说明：这些卡片是 composer 的输入参数，模型可以按需在运行时"学"出新卡
 * （见 index.js 的 learn 动作），因此新增风格不需要改渲染代码。
 */

import { V3_CARDS } from '../主题配方/v3cards.js';
import { ISO_DEMO } from '../../渲染层/矢量版式/v3iso.js';

/** @typedef {{id:string,name:string,bg0:string,bg1:string,bg2:string,ink:string,sub:string,acc:string,acc2:string,glow?:string}} Palette */

export const CARDS = [
  {
    id: 'hongqi',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '党建红金',
    family: '党建 / 政务 / 汇报',
    mood: '庄重、炽热、仪式感',
    keywords: ['党建', '政务', '团支书', '竞选', '全会精神', '红色', '主旋律', '汇报'],
    bg: { kind: 'radial-sun', dark: true },
    type: { head: 'serif', body: 'sans', weight: 800, tracking: 2 },
    motifs: ['rays', 'skyline', 'ribbon', 'stars', 'pigeons', 'laurel', 'seal', 'bokeh'],
    palettes: [
      { id: 'zhenghong', name: '正红鎏金', bg0: '#5E0510', bg1: '#C8102E', bg2: '#FF5A32', ink: '#FFF7E9', sub: '#FFD9A6', acc: '#F5C65B', acc2: '#FFE9B8', glow: '#FF4A2F' },
      { id: 'jianghong', name: '绛红金砂', bg0: '#38040C', bg1: '#8E0C1E', bg2: '#D8342A', ink: '#FFF2E0', sub: '#EFB88A', acc: '#D9A441', acc2: '#FFDFA6', glow: '#FF7A3C' },
      { id: 'chixia', name: '赤霞丹心', bg0: '#7C0F1B', bg1: '#CB2A2A', bg2: '#FF7C42', ink: '#FFFCF2', sub: '#FFD5AE', acc: '#FFC861', acc2: '#FFECC0', glow: '#FF9A4D' },
    ],
    copy: {
      eyebrow: '★★★ 专题学习 ★★★',
      title: '学习贯彻全会精神',
      subtitle: '凝心聚力谋发展 · 砥砺奋进新征程',
      section: '总体概况',
      sectionNo: '01',
      closing: '谢谢聆听',
      closingSub: '请各位领导批评指正',
      presenter: '汇报人：麦子',
      date: '202X',
      items: ['会议概况', '核心要义', '实践要求', '落实举措'],
      itemNotes: ['传达精神到支部', '任务分解到岗到人', '建立台账跟踪', '季度复盘通报'],
      footer: '内部学习材料',
    },
  },
  {
    id: 'shixian',
    // 实景影调留在 v1：cinematic 背景的光斑/光带比 v2 纯渐变更真实
    engine: 'v1',
    name: '实景影调',
    family: '生活 / 故事 / 品牌影像',
    mood: '真实、有光、像一段被拍下来的日常',
    keywords: ['真实', '生活', '实景', '摄影', '故事', '影像', '品牌', '情绪', '日常', '照片'],
    bg: { kind: 'cinematic', dark: true },
    type: { head: 'serif', body: 'sans', weight: 700, tracking: 1 },
    motifs: ['bokeh', 'rays', 'flare', 'seal', 'hairline'],
    palettes: [
      { id: 'yejin', name: '夜色暖金', bg0: '#07080B', bg1: '#10141C', bg2: '#1C2430', ink: '#F6F1E7', sub: '#A9A395', acc: '#E9B96A', acc2: '#7FA3C4', glow: '#FFD79A' },
      { id: 'chenxi', name: '晨曦冷蓝', bg0: '#0A0E14', bg1: '#16202B', bg2: '#2A3B4A', ink: '#F2F7FA', sub: '#9FB0BD', acc: '#8FD0E8', acc2: '#E7A96B', glow: '#BFE8F5' },
      { id: 'jiaoqing', name: '胶片青橙', bg0: '#0B0A08', bg1: '#1A1712', bg2: '#2E2A22', ink: '#FBF3E4', sub: '#B6A98F', acc: '#E07A3F', acc2: '#4E8EA8', glow: '#FFB877' },
    ],
    copy: {
      eyebrow: 'A REAL STORY',
      title: '把日常，过成值得讲述的故事',
      subtitle: '真实的光 · 真实的场景 · 真实的情绪',
      section: '场景切片',
      sectionNo: '01',
      closing: '故事还在继续',
      closingSub: '谢谢每一位出镜的人',
      presenter: '分享人：麦子',
      date: '2026',
      items: ['清晨的街角', '工作台上的一盏灯', '家人的晚餐', '路上的风景'],
      footer: '生活影像笔记',
    },
  },
  {
    id: 'shouhui',
    // 手绘留在 v1：纸纹/水彩/胶带这套背景是 v1 的强项
    engine: 'v1',
    name: '手绘水彩',
    family: '教育 / 亲子 / 公益 / 讲故事',
    mood: '温柔、手作、纸感，像随手画在纸上的笔记',
    keywords: ['手绘', '水彩', '插画', '手作', '教育', '亲子', '公益', '故事', '绘本', '纸'],
    bg: { kind: 'handdrawn', dark: false },
    type: { head: 'hand', body: 'hand', weight: 700, tracking: 1 },
    motifs: ['stickyNote', 'doodleArrow', 'tape', 'laurel'],
    palettes: [
      { id: 'shuicai', name: '水彩青绿', bg0: '#FBF7EF', bg1: '#F3EDE1', bg2: '#E6DECE', ink: '#2F3A38', sub: '#6E7C77', acc: '#2E8B84', acc2: '#E9A05A', glow: '#7FD1C8' },
      { id: 'nuanyang', name: '暖阳橘粉', bg0: '#FFF8EE', bg1: '#FDEFDC', bg2: '#F3DDBF', ink: '#3A2E26', sub: '#85705F', acc: '#DE7B4F', acc2: '#4F8FA0', glow: '#FFC08F' },
      { id: 'tianyuan', name: '田野青黄', bg0: '#F7F9F1', bg1: '#EDF2E2', bg2: '#DEE7CE', ink: '#2E3A2B', sub: '#6E7B64', acc: '#6E9B44', acc2: '#C9922F', glow: '#B9D98B' },
    ],
    copy: {
      eyebrow: '手绘笔记',
      title: '把想法，画下来',
      subtitle: '一支笔 · 一张纸 · 一个愿意讲的故事',
      section: '先画哪一笔',
      sectionNo: '01',
      closing: '这一页，留给你自己写',
      closingSub: '画完记得贴上墙',
      presenter: '主讲：麦子',
      date: '2026',
      items: ['先问对问题', '画出关键关系', '标注重点与边界', '记住这一页'],
      footer: '手绘课堂笔记',
    },
  },
  {
    id: 'jingwu',
    // 等距插画引擎：参考图那种 2.5D 系统架构图，只靠 v1/v2 的平面构图做不出来
    engine: 'iso',
    scene: 'gov',
    name: '警务科技',
    family: '公安 / 政务 / 指挥中心',
    mood: '庄重、精密、可控',
    keywords: ['公安', '警务', '信息化', '指挥中心', '数据中台', '顶层设计', '架构', '政务', '系统', '平台', '中台', '智慧城市'],
    bg: { kind: 'platinum', dark: false },
    bgKind: 'light',
    type: { head: 'sans', body: 'sans', weight: 800, tracking: 0 },
    motifs: ['isoScene', 'isoGrid', 'pipes', 'packets'],
    palettes: [
      { id: 'jingwu', name: '警务蓝', bg0: '#F5F7FA', bg1: '#FFFFFF', bg2: '#E7EEF7', ink: '#002B5B', sub: '#1A2B4C', acc: '#00A8FF', acc2: '#D32F2F', glow: '#00A8FF' },
      { id: 'jingwu-deep', name: '警务夜蓝', bg0: '#031328', bg1: '#08213C', bg2: '#0C2F52', ink: '#EAF4FF', sub: '#8FB3D0', acc: '#00A8FF', acc2: '#D32F2F', glow: '#22C3FF', dark: true },
      { id: 'jingwu-warm', name: '警务暖白', bg0: '#F7F8FA', bg1: '#FFFFFF', bg2: '#EDF1F6', ink: '#0A2440', sub: '#2A3E55', acc: '#0B7BD6', acc2: '#D32F2F', glow: '#0B7BD6' },
    ],
    copy: {
      eyebrow: 'TOP-LEVEL DESIGN',
      title: '公安信息化顶层设计',
      subtitle: '先谋全局，再动一砖一瓦',
      section: '总体架构',
      sectionNo: '01',
      closing: 'THANK YOU',
      closingSub: '让数据在体系内流动起来',
      presenter: '技术架构评审 · 对外技术布道',
      date: '202X',
      items: ['多源接入', '统一治理', '分层解耦', '闭环反馈'],
      itemNotes: ['终端与业务系统先把数据交出来', '主数据与主题库在同一口径下治理', '展示层不直连库，走服务接口', '告警回写到处置流程形成闭环'],
      insight: '规划不是计划：它要先回答"谁生产数据、谁治理数据、谁用数据"。',
      hub: '数据中台',
      hubCore: 'ONE DATA',
      footer: '技术架构评审材料',
    },
  },
  {
    id: 'keji',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '深蓝科技',
    family: '科技 / 信息化 / 架构',
    mood: '冷静、精密、未来感',
    keywords: ['科技', '信息化', '数字化', '架构', '数据', '智能', 'AI', '互联网', '平台', '技术'],
    bg: { kind: 'deep-space', dark: true },
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 4 },
    motifs: ['globe', 'isoGrid', 'hexMesh', 'particles', 'hud', 'dataStream', 'orb', 'waveGrid'],
    palettes: [
      { id: 'shenhai', name: '深海光网', bg0: '#02091A', bg1: '#062140', bg2: '#0B3B6B', ink: '#EAF7FF', sub: '#8FB9DC', acc: '#37C9FF', acc2: '#7B61FF', glow: '#29E0FF' },
      { id: 'shenkong', name: '深空青', bg0: '#03111A', bg1: '#062E3A', bg2: '#0A4A57', ink: '#E6FBFB', sub: '#86C7CF', acc: '#2FF3D0', acc2: '#4AA8FF', glow: '#22E3C8' },
      { id: 'dianlan', name: '靛蓝冰晶', bg0: '#04091F', bg1: '#101E52', bg2: '#1C3A8C', ink: '#EAF0FF', sub: '#97A9D9', acc: '#6FA8FF', acc2: '#B18CFF', glow: '#8FB6FF' },
    ],
    copy: {
      eyebrow: 'TOP-LEVEL DESIGN',
      title: '数字化顶层设计',
      subtitle: '先谋全局 · 再动一砖一瓦',
      section: '架构蓝图',
      sectionNo: '01',
      closing: 'THANK YOU',
      closingSub: '让数据成为新的生产要素',
      presenter: '技术架构评审',
      date: '202X',
      items: ['规划层', '架构层', '实施层', '运营层'],
      itemNotes: ['定方向与优先级', '画清四类架构关系', '按阶段切成路线图', '落到可验收的指标'],
      footer: '技术架构评审材料',
    },
  },
  {
    id: 'qingxin',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '清新蓝白',
    family: '通用 / 工作汇报 / 培训',
    mood: '轻盈、干净、通透',
    keywords: ['清新', '蓝色', '工作总结', '年终', '汇报', '简洁', '通用', '培训', '方案'],
    bg: { kind: 'light-wash', dark: false },
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 1 },
    motifs: ['ribbons', 'bokeh', 'dots', 'roundBadge', 'hairlineGrid'],
    palettes: [
      { id: 'haiyan', name: '海盐蓝', bg0: '#FFFFFF', bg1: '#EAF6FF', bg2: '#CFE9FF', ink: '#10365A', sub: '#4E7C9E', acc: '#1E88E5', acc2: '#64C8FF' },
      { id: 'bohe', name: '冰蓝薄荷', bg0: '#FCFFFF', bg1: '#E7FAF7', bg2: '#CBEFF0', ink: '#0E3B3E', sub: '#4C7E82', acc: '#12A8A0', acc2: '#6FD6E8' },
      { id: 'qianlan', name: '浅蓝雾灰', bg0: '#FBFCFE', bg1: '#EDF2F9', bg2: '#DCE6F2', ink: '#1B2C42', sub: '#5B6F86', acc: '#3C6FD1', acc2: '#8FB6E8' },
    ],
    copy: {
      eyebrow: 'ANNUAL REPORT',
      title: '年度工作总结',
      subtitle: '复盘 · 沉淀 · 再出发',
      section: '年度概述',
      sectionNo: '01',
      closing: '感谢聆听',
      closingSub: '期待与你继续同行',
      presenter: '汇报人：大鹏',
      date: '2026',
      items: ['年度回顾', '重点成果', '问题反思', '来年计划'],
      itemNotes: ['先立框架', '再填内容', '配色不超过三色', '留白是节奏'],
      footer: '汇报材料',
    },
  },
  {
    id: 'xueshu',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '学术论文',
    family: '学术 / 研究 / 答辩',
    mood: '克制、可信、编辑感',
    keywords: ['学术', '论文', '答辩', '研究', '科研', 'AI科学家', '实验', '报告', '论证'],
    bg: { kind: 'paper-sand', dark: false },
    type: { head: 'serif', body: 'sans', weight: 600, tracking: 1 },
    motifs: ['pastelCards', 'hairline', 'dotGrid', 'badgeStamp', 'footnote'],
    palettes: [
      { id: 'wuqing', name: '雾青学术', bg0: '#F8F8F5', bg1: '#EFF2EE', bg2: '#E2E9E4', ink: '#16241E', sub: '#5A6B62', acc: '#2F7A6A', acc2: '#C99B3F' },
      { id: 'nuansha', name: '暖砂论文', bg0: '#FBF8F3', bg1: '#F2EDE4', bg2: '#E6DCCC', ink: '#291F1B', sub: '#6B5B4B', acc: '#B4622F', acc2: '#3A7CA5' },
      { id: 'molandi', name: '莫兰迪卡片', bg0: '#F7F8FB', bg1: '#EDF0F6', bg2: '#DEE4EE', ink: '#1F2733', sub: '#5D6675', acc: '#4A6FA5', acc2: '#9B8ACB' },
    ],
    copy: {
      eyebrow: 'RESEARCH FINDINGS',
      title: '研究核心问题与发现',
      subtitle: '问题定义 · 变量设计 · 实验证据',
      section: '研究背景',
      sectionNo: '01',
      closing: '讨论与致谢',
      closingSub: '欢迎批评指正',
      presenter: '汇报人：研究员',
      date: '202X',
      items: ['研究问题', '方法设计', '关键结果', '局限讨论'],
      itemNotes: ['问题定义要窄', '变量可操作化', '证据链留缺口', '结论标注适用边界'],
      footer: '学术汇报',
    },
  },
  {
    id: 'jiaoyu',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '教育水彩',
    family: '教育 / 培训 / 课件',
    mood: '温柔、手作、亲和',
    keywords: ['教育', '培训', '课件', '课堂', '老师', '学生', '水彩', '小清新', '教案'],
    bg: { kind: 'watercolor', dark: false },
    type: { head: 'serif', body: 'sans', weight: 600, tracking: 2 },
    motifs: ['washBlobs', 'petals', 'dashedFrame', 'roundBadge', 'tape'],
    palettes: [
      { id: 'caihua', name: '水彩粉蓝', bg0: '#FEFEFF', bg1: '#EAF4FB', bg2: '#F9DEE4', ink: '#22384F', sub: '#5D7A93', acc: '#E8879A', acc2: '#6FB3D9' },
      { id: 'mohua', name: '墨蓝水痕', bg0: '#FBFCFF', bg1: '#E3EEF7', bg2: '#D3E2E8', ink: '#1D3448', sub: '#547086', acc: '#3B7EA1', acc2: '#E9A6B4' },
      { id: 'nuancao', name: '暖草日光', bg0: '#FFFDF8', bg1: '#F7F0DA', bg2: '#EFE0C2', ink: '#3A2F1F', sub: '#7A6A4C', acc: '#C88A3C', acc2: '#7FA88A' },
    ],
    copy: {
      eyebrow: 'TEACHING MATERIAL',
      title: '教育培训课件',
      subtitle: '一课一得 · 学以致用',
      section: '课程导入',
      sectionNo: '01',
      closing: '下课啦',
      closingSub: '愿你带着好问题离场',
      presenter: '主讲：老师',
      date: '202X',
      items: ['课程目标', '知识讲解', '练习活动', '课堂小结'],
      itemNotes: ['目标一句话说清', '每页只讲一个点', '留互动时间', '总结成可带走的清单'],
      footer: '教学课件',
    },
  },
  {
    id: 'shangwu',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '商务深蓝',
    family: '商务 / 融资 / 提案',
    mood: '稳健、高级、留白',
    keywords: ['商务', '融资', '路演', '提案', 'BP', '企业', '上市', '战略', '合作'],
    bg: { kind: 'platinum', dark: true },
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 6 },
    motifs: ['goldHairline', 'chevron', 'bigNumber', 'orb', 'cornerMarks'],
    palettes: [
      { id: 'wuye', name: '午夜金', bg0: '#050A16', bg1: '#0D1A31', bg2: '#1B2E4D', ink: '#F4F7FB', sub: '#9FB0C6', acc: '#C9A659', acc2: '#E9CE8A', glow: '#D8B267' },
      { id: 'shimo', name: '石墨青', bg0: '#0E1114', bg1: '#181F25', bg2: '#27323A', ink: '#F2F5F7', sub: '#9AA6B0', acc: '#4EC3A7', acc2: '#FFB86B', glow: '#4EC3A7' },
      { id: 'zangqing', name: '藏青鎏银', bg0: '#070D1C', bg1: '#122444', bg2: '#22396A', ink: '#F6F9FF', sub: '#A6B6CE', acc: '#B9C6DA', acc2: '#E4EBF6', glow: '#9FB6D8' },
    ],
    copy: {
      eyebrow: 'BUSINESS PROPOSAL',
      title: '商业计划与增长路径',
      subtitle: '市场 · 产品 · 模型 · 团队',
      section: '市场机会',
      sectionNo: '01',
      closing: 'THANK YOU',
      closingSub: '期待进一步交流',
      presenter: '汇报人：创始人',
      date: '202X',
      items: ['市场机会', '解决方案', '商业模式', '增长计划'],
      itemNotes: ['市场空间先算清', '产品差异写在痛点上', '单位经济模型', '团队补位优先'],
      footer: '商业计划书',
    },
  },
  {
    id: 'fenbi',
    // 白板留在 v1：马克笔质感依赖 v1 的 whiteboard 配方
    engine: 'v1',
    name: '白板马克笔',
    family: '创意 / 讲解 / 科普',
    mood: '手作、松弛、会讲故事',
    keywords: ['手绘', '马克笔', '白板', '科普', '创意', '讲解', '涂鸦', '便签', '科普视频'],
    bg: { kind: 'whiteboard', dark: false },
    type: { head: 'hand', body: 'hand', weight: 700, tracking: 2 },
    motifs: ['stickyNotes', 'doodleArrow', 'tape', 'wobbleFrame', 'sparkle', 'marks'],
    palettes: [
      { id: 'baiban', name: '白板马克笔', bg0: '#FDFDF9', bg1: '#F4F1E7', bg2: '#E9E4D6', ink: '#161616', sub: '#444444', acc: '#2C7BE5', acc2: '#FFC961' },
      { id: 'heiban', name: '黑板粉笔', bg0: '#1B2726', bg1: '#213231', bg2: '#2A3D3A', ink: '#F3F8F5', sub: '#BACFC8', acc: '#F1E7A0', acc2: '#7FD1C1' },
      { id: 'zhiqian', name: '牛皮纸涂鸦', bg0: '#F4E7CE', bg1: '#EBD9BA', bg2: '#DFC79F', ink: '#2A2118', sub: '#5C4A33', acc: '#B5532B', acc2: '#3C6E63' },
    ],
    copy: {
      eyebrow: 'IDEA! 很重要',
      title: '这件事为什么重要？',
      subtitle: 'What does it take to do it well?',
      section: '先讲个问题',
      sectionNo: '01',
      closing: '就讲到这里',
      closingSub: '记住这个！',
      presenter: '讲解：麦子',
      date: '202X',
      items: ['提出问题', '核心变量', '实验设计', '结论启示'],
      footer: '手绘讲解稿',
    },
  },
  {
    id: 'cyber',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '霓虹赛博',
    family: '科技 / 警示 / 观点',
    mood: '锐利、反差、有态度',
    keywords: ['赛博', '霓虹', '未来', '警示', '泡沫', '泡沫与炒作', '黑科技', '观点', '批判'],
    bg: { kind: 'cyber', dark: true },
    type: { head: 'mono', body: 'mono', weight: 700, tracking: 3 },
    motifs: ['scanlines', 'neonFrame', 'glitch', 'terminalBox', 'hud', 'particles'],
    palettes: [
      { id: 'nihongzi', name: '霓虹紫', bg0: '#06020E', bg1: '#150A2E', bg2: '#2C1050', ink: '#F7EBFF', sub: '#B08CD8', acc: '#FF2FA8', acc2: '#38F5C8', glow: '#B14BFF' },
      { id: 'saibaiqing', name: '赛博青', bg0: '#03070B', bg1: '#061A21', bg2: '#0C2E36', ink: '#E6FFFD', sub: '#7FBFBE', acc: '#23F0FF', acc2: '#FF5A3C', glow: '#23F0FF' },
      { id: 'chenghong', name: '暗夜橙红', bg0: '#0A0403', bg1: '#210A06', bg2: '#3D1408', ink: '#FFF0E4', sub: '#D39A78', acc: '#FF6B35', acc2: '#FFC145', glow: '#FF6B35' },
    ],
    copy: {
      eyebrow: '// REALITY CHECK',
      title: '泡沫、叙事与真实动机',
      subtitle: 'What AI is really for',
      section: '核心论点',
      sectionNo: '01',
      closing: '保持警惕',
      closingSub: 'Stay vigilant, stay curious.',
      presenter: '观察者：麦子',
      date: '202X',
      items: ['过度炒作', '应用局限', '经济泡沫', '权力转移'],
      footer: '观点分享',
    },
  },
  {
    id: 'guochao',
    // v2 版式引擎：封面是构图、内容页是图解，这一层才是对齐参考图的关键
    engine: 'v2',
    name: '国潮青绿',
    family: '文化 / 品牌 / 国风',
    mood: '雅致、东方、留白',
    keywords: ['国潮', '国风', '文化', '青绿', '山水', '传统', '宋韵', '品牌', '非遗'],
    bg: { kind: 'rice-paper', dark: false },
    type: { head: 'serif', body: 'serif', weight: 600, tracking: 8 },
    motifs: ['clouds', 'seal', 'mountainLayers', 'inkDots', 'verticalText'],
    palettes: [
      { id: 'qinglv', name: '青绿山水', bg0: '#F7F2E5', bg1: '#E6F0E1', bg2: '#CBE1D4', ink: '#1F332A', sub: '#5E6F5F', acc: '#2E6B57', acc2: '#B8503C' },
      { id: 'songyun', name: '宋韵朱红', bg0: '#FCF4E7', bg1: '#F2E2CB', bg2: '#E7CDAC', ink: '#31221A', sub: '#6E5544', acc: '#A63125', acc2: '#2D6A6A' },
      { id: 'danqing', name: '淡青远山', bg0: '#F5F7F4', bg1: '#E7EEE9', bg2: '#D3E0DA', ink: '#20302C', sub: '#5C6C66', acc: '#456E7A', acc2: '#A8703C' },
    ],
    copy: {
      eyebrow: '东方美学 · 当代表达',
      title: '山水之间见秩序',
      subtitle: '以古为新 · 以简驭繁',
      section: '缘起',
      sectionNo: '壹',
      closing: '敬颂时祺',
      closingSub: '愿与君共赏',
      presenter: '主讲：麦子',
      date: '岁次甲辰',
      items: ['缘起', '意匠', '造境', '余韵'],
      itemNotes: ['从传统里找母题', '留白比堆砌更难', '让纹样成体系', '气韵落在版式上'],
      footer: '文化专题',
    },
  },
  {
    id: 'pop',
    engine: 'v2',
    name: '波普撞色',
    family: '电商 / 活动 / 快消',
    mood: '喧闹、年轻、印刷感',
    keywords: ['波普', '撞色', '促销', '电商', '活动', '双十一', '快闪', '海报', '潮流'],
    bg: { kind: 'pop', dark: false },
    type: { head: 'sans', body: 'sans', weight: 800, tracking: 0 },
    motifs: ['halftone', 'burst'],
    palettes: [
      { id: 'pop-magenta', name: '洋红柠黄', bg0: '#FFF7E8', bg1: '#FFEFF6', bg2: '#FFFFFF', ink: '#1A1220', sub: '#6B5A6E', acc: '#E6007E', acc2: '#FFC400', glow: '#00B3C8' },
      { id: 'pop-cyan', name: '青蓝橙', bg0: '#F3FBFF', bg1: '#E8F4FF', bg2: '#FFFFFF', ink: '#0B1B2A', sub: '#5A6B7C', acc: '#FF6A00', acc2: '#00B3C8', glow: '#FFD400' },
    ],
    copy: {
      eyebrow: 'HOT SALE', title: '双十一 预购开启', subtitle: '狂欢节线上活动整理', section: '活动节奏', sectionNo: '01',
      closing: '一起把气氛拉满', closingSub: '谢谢观看', presenter: '策划：市场部', date: '2026', footer: 'POP UP',
      items: ['预热种草', '预售定金', '爆发日', '返场复盘'],
      itemNotes: ['种草期先铺内容', '定金锁客提高转化', '爆发日集中投放', '复盘数据沉淀资产'],
    },
  },
  {
    id: 'esport',
    engine: 'v2',
    name: '电竞霓虹',
    family: '游戏 / 赛事 / 直播',
    mood: '高能、赛博、速度感',
    keywords: ['电竞', '游戏', '赛事', '直播', '霓虹', '赛博', '机甲', '英雄'],
    bg: { kind: 'esports', dark: true },
    type: { head: 'sans', body: 'sans', weight: 800, tracking: 2 },
    motifs: ['hex', 'torus'],
    palettes: [
      { id: 'esp-cyber', name: '青紫霓虹', bg0: '#05070F', bg1: '#0A1024', bg2: '#111A38', ink: '#FFFFFF', sub: '#8FA6C8', acc: '#25E6F0', acc2: '#6A5BFF', glow: '#FF2E88' },
      { id: 'esp-flame', name: '赤焰橙', bg0: '#0B0505', bg1: '#1A0A08', bg2: '#38130C', ink: '#FFFFFF', sub: '#C79A8A', acc: '#FF7A1A', acc2: '#FF2E2E', glow: '#FFD400' },
    ],
    copy: {
      eyebrow: 'GAME ON', title: '城市英雄争霸赛', subtitle: '2026 赛季总决赛方案', section: '赛制说明', sectionNo: '01',
      closing: '下一局见', closingSub: 'SEE YOU NEXT ROUND', presenter: '主办：电竞中心', date: '2026', footer: 'ESPORTS',
      items: ['海选', '小组赛', '八强淘汰', '总决赛'],
      itemNotes: ['线上报名两千队', '双败赛制保证公平', '线下场馆直播', '决赛夜嘉年华'],
    },
  },
  {
    id: 'auto',
    engine: 'v2',
    name: '发布会深蓝',
    family: '汽车 / 硬件 / 新品',
    mood: '精密、冷冽、未来',
    keywords: ['汽车', '发布会', '新品', '硬件', '产品', '工业', '科技感', '车展'],
    bg: { kind: 'auto', dark: true },
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 1 },
    motifs: ['speed', 'grid'],
    palettes: [
      { id: 'auto-blue', name: '冰蓝', bg0: '#04070F', bg1: '#081228', bg2: '#0E1F44', ink: '#FFFFFF', sub: '#8FA9C9', acc: '#2E9BFF', acc2: '#7CE7FF', glow: '#1B4BFF' },
      { id: 'auto-steel', name: '钢银', bg0: '#0A0C10', bg1: '#141922', bg2: '#222B38', ink: '#FFFFFF', sub: '#A8B4C4', acc: '#C9D6E8', acc2: '#5FA8FF', glow: '#FFFFFF' },
    ],
    copy: {
      eyebrow: 'NEW LAUNCH', title: '汽车新品发布会', subtitle: '一场关于速度与秩序的设计', section: '产品亮点', sectionNo: '01',
      closing: '驶向下一程', closingSub: 'DRIVE FORWARD', presenter: '汇报：产品中心', date: '2026', footer: 'AUTO',
      items: ['设计语言', '三电系统', '智能座舱', '安全冗余'],
      itemNotes: ['风阻系数 0.21', '800V 高压平台', '舱驾一体芯片', '双冗余制动'],
    },
  },
  {
    id: 'cute',
    engine: 'v2',
    name: '花鸟小资',
    family: '生活方式 / 文创 / 母婴',
    mood: '柔粉、手作、轻盈',
    keywords: ['小资', '花鸟', '文创', '母婴', '生活', '可爱', '粉色', '植物', '手账'],
    bg: { kind: 'cute', dark: false },
    type: { head: 'serif', body: 'sans', weight: 600, tracking: 1 },
    motifs: ['wreath', 'bird'],
    palettes: [
      { id: 'cute-rose', name: '珊瑚粉', bg0: '#FFFCF8', bg1: '#FDEEF2', bg2: '#FFFFFF', ink: '#3B2A33', sub: '#8A7180', acc: '#E8608A', acc2: '#7FB69B', glow: '#FFD1DE' },
      { id: 'cute-mint', name: '薄荷奶绿', bg0: '#FBFEFB', bg1: '#EAF6EE', bg2: '#FFFFFF', ink: '#243B32', sub: '#6E8A7C', acc: '#4FA07C', acc2: '#F2A7A0', glow: '#D8F0E2' },
    ],
    copy: {
      eyebrow: 'COLLECT', title: '把春天装进手账', subtitle: '春季文创企划提案', section: '企划结构', sectionNo: '01',
      closing: '愿你被温柔以待', closingSub: 'THANKS', presenter: '主理人：小满', date: '2026', footer: 'CUTE',
      items: ['花材选品', '版式设计', '插画合作', '渠道计划'],
      itemNotes: ['四季花材清单', '留白与手写感', '三位插画师联名', '线下市集首站'],
    },
  },

  // v3 成套版式（封面/章节/内容/数据/封底 各有专门构图，不是同一张底图换色）
  {
    id: 'iso-guard',
    // 2.5D 等距插画引擎：为"讲清一个复杂系统怎么转"的评审场景单独做的一套
    engine: 'iso25',
    name: '公安信息化 · 2.5D',
    family: '政务 / 公安 / 技术架构',
    mood: '理性、克制、作战室',
    keywords: ['公安', '顶层设计', '2.5D', '等距', '信息化', '五横两纵', '数据流转', '技术架构', '评审'],
    bg: { kind: 'iso-deep', dark: true },
    type: { head: 'sans', body: 'sans', weight: 700, tracking: 2 },
    motifs: ['isoBase', 'isoPipes', 'dataDots', 'pulse', 'feedbackDash', 'seal'],
    palettes: [{ id: 'guard', name: '警务蓝', bg0: '#002B5B', bg1: '#0A3358', bg2: '#123F63', ink: '#F5F7FA', sub: '#9FC4E4', acc: '#00A8FF', acc2: '#D32F2F', glow: '#FF8A3D' }],
    // copy 直接内联：cards.js 与 v3iso.js 之间有 import 环（v3 -> atelier -> cards），
    // 在环里读 v3iso 的顶层常量会命中 TDZ：Cannot access 'ISO_DEMO' before initialization。
    copy: {
      eyebrow: 'TOP-LEVEL DESIGN · 顶层设计',
      title: '公安信息化顶层设计',
      subtitle: '五横两纵 · 一体化数字底座',
      lead: '先谋全局，再动一砖一瓦：把数据怎么流、系统怎么转讲成一张图。',
      presenter: '汇报人：指挥中心 · 技术架构评审',
      date: '2026.11',
      section: '总体架构与数据流转',
      sectionSub: 'SECURITY INFORMATION ARCHITECTURE',
      items: ['规划总览', '总体架构', '数据流转', '实施路径'],
      itemNotes: ['为什么现在做、边界在哪', '五横两纵怎么落成一层层', '一条数据从感知到实战', '分几期、先动哪一砖'],
      closing: '谢谢聆听',
      closingSub: '让数据多跑路，让民警少跑腿',
      metrics: [{ k: '1.76×', v: '跨警种数据调用效率' }, { k: '92%', v: '实战应用在线率' }, { k: '24h', v: '数据从产生到可用' }],
      conclusion: '结论：先通底座、再上应用——数据中台不做完，上面每加一个系统就多一条断头路。',
      flowNotes: ['视频 · 物联 · 卡口', '协议适配 · 单向摆渡', '治理 · 建模 · 服务', '指挥 · 研判 · 服务'],
    },
  },
  ...V3_CARDS,
];

/** 字体族：只声明本机必有或以通用族兜底，避免渲染时回退成方框
 *  注意：这里一律用单引号，因为渲染时整串会被写进双引号属性 font-family="…" */
export const FONT_STACKS = {
  sans: "'Microsoft YaHei','PingFang SC','Noto Sans SC','Source Han Sans SC',system-ui,sans-serif",
  serif: "'Noto Serif SC','Source Han Serif SC','Songti SC','SimSun',serif",
  hand: "'LXGW WenKai','STXingkai','Segoe Print','KaiTi','STKaiti','Microsoft YaHei',cursive",
  mono: "'Cascadia Mono','Consolas','Microsoft YaHei',monospace",
};

/** 别名表：让模型用中文风格词也能命中卡片 */
const ALIASES = {
  // v3 优先：这些词指向"成套版式"，旧卡只有底纹，达不到参考图的完成度
  水墨: 'v3-ink', 书香: 'v3-ink', 宣纸: 'v3-ink', 竹子: 'v3-ink',
  青绿: 'v3-classic', 古典: 'v3-classic', 国风: 'v3-classic',
  小清新: 'v3-fresh',
  水彩: 'v3-water', 花束: 'v3-water',
  波普: 'v3-pop', 促销: 'v3-pop', 双十一: 'v3-pop', 大促: 'v3-pop',
  漫画: 'v3-comic', 美式: 'v3-comic',
  儿童: 'v3-cute', 亲子: 'v3-cute', 幼教: 'v3-cute',
  数据流: 'v3-flow', 数据: 'v3-flow',
  // 公安/信息化过去落到 jingwu（等距城市拼贴，正是用户吐槽"几何拼接"的那一版）→ 改投 v3-flow
  顶层设计: 'iso-guard', 等距: 'iso-guard', '2.5D': 'iso-guard', '2.5d': 'iso-guard', 五横两纵: 'iso-guard',
  公安: 'iso-guard', 警务: 'iso-guard', 指挥中心: 'iso-guard', 信息化: 'iso-guard', 技术架构: 'iso-guard', 评审: 'iso-guard',
  党建: 'hongqi', 红色: 'hongqi', 政务: 'hongqi', 主旋律: 'hongqi', 团支书: 'hongqi', 竞选: 'hongqi',
  科技: 'keji', 深蓝: 'keji', 数字: 'keji', 赛博科技: 'keji',
  清新: 'qingxin', 蓝白: 'qingxin', 简洁: 'qingxin', 通用: 'qingxin',
  学术: 'xueshu', 论文: 'xueshu', 答辩: 'xueshu', 研究: 'xueshu',
  教育: 'jiaoyu', 培训: 'jiaoyu', 课件: 'jiaoyu',
  商务: 'shangwu', 融资: 'shangwu', 路演: 'shangwu', 高端: 'shangwu',
  手绘: 'shouhui', 水彩风: 'shouhui', 插画: 'shouhui', 绘本: 'shouhui', 手作: 'shouhui', 纸感: 'shouhui',
  马克笔: 'fenbi', 白板: 'fenbi', 涂鸦: 'fenbi', 粉笔: 'fenbi',
  实景: 'shixian', 摄影: 'shixian', 生活: 'shixian', 故事感: 'shixian', 影调: 'shixian',
  霓虹: 'cyber', 赛博: 'cyber', 未来: 'cyber', 暗黑: 'cyber',
  国潮: 'guochao', 文化: 'guochao',
  // 注意：国风/青绿 已在 v3 区指向 v3-classic，这里不要重复写键（后写的会覆盖前面的）
};

/**
 * 按 id / 中文别名 / 关键词命中最合适的风格卡。
 * @param {string|undefined} input
 * @param {any[]} [extra] 运行时学到的卡片（优先级低于内置同名卡片）
 */
export function findCard(input, extra = []) {
  const all = [...extra, ...CARDS];
  if (!input || typeof input !== 'string') return CARDS[0];
  const q = input.trim().toLowerCase();
  const direct = all.find((c) => c.id.toLowerCase() === q || c.name === input.trim());
  if (direct) return direct;
  for (const [alias, id] of Object.entries(ALIASES)) {
    if (input.includes(alias)) {
      const hit = all.find((c) => c.id === id);
      if (hit) return hit;
    }
  }
  let best = null;
  let bestScore = 0;
  for (const card of all) {
    let score = 0;
    for (const kw of card.keywords ?? []) {
      if (q.includes(kw.toLowerCase()) || kw.includes(q)) score += kw.length;
    }
    for (const kw of card.keywords ?? []) {
      if (input.includes(kw)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = card;
    }
  }
  if (best) return best;
  // 没有命中任何风格词时，默认给"真实/手绘"质感，而不是平铺矢量
  const byId = (id) => CARDS.find((c) => c.id === id);
  if (/生活|故事|教育|亲子|公益|绘本|手作|笔记/.test(input)) return byId('shouhui') ?? CARDS[0];
  if (/像素|几何|扁平|极简/.test(input)) return byId('qingxin') ?? CARDS[0];
  return byId('shixian') ?? CARDS[0];
}

/** 取某张卡的配色（按 id 或序号，缺省第一套） */
export function pickPalette(card, which) {
  const list = card.palettes;
  if (which === undefined || which === null || which === '') return list[0];
  const asIndex = Number(which);
  if (Number.isInteger(asIndex) && asIndex >= 1 && asIndex <= list.length) return list[asIndex - 1];
  const found = list.find((p) => p.id === which || p.name === which);
  return found ?? list[0];
}
