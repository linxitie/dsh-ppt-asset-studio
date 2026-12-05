/**
 * imagekb.js — 图片元素的判断层（审美层）。
 *
 * 这里不下载图片，也不画页面：只回答四个问题——
 * 1) 这一页该不该放图、放的是证据/情绪/结构还是装饰；
 * 2) 该用哪类背景与版式，文字安全区在哪；
 * 3) 去图库该搜什么（实体 → 场景 → 光影 → 情绪），哪些词必须排除；
 * 4) 一张候选图够不够格（许可六字段、分辨率、语义、角色、构图、色调）。
 *
 * 数值全部来自 rules/55_image_elements.md，默认 SOFT；只有许可/对比度/几何/
 * 可编辑/数据诚实五类能阻断。任何"因为好看"都不应绕过许可与可读性。
 */
import { IMAGE_ASSETS } from '../../PPT设计思维及技巧知识库/知识内核/knowledge.js';

export const PAGE_BUDGET = IMAGE_ASSETS.pageBudget;
export const BG_CARDS = IMAGE_ASSETS.backgrounds;
export const IMAGE_ROLE_CARDS = IMAGE_ASSETS.imageRoles;
export const LAYOUT_CARDS = IMAGE_ASSETS.layouts;
export const MASK_POLICY = IMAGE_ASSETS.maskPolicy;
export const SCORE_WEIGHTS = IMAGE_ASSETS.scoring.weights;
export const LICENSE_FIELDS = IMAGE_ASSETS.licenseFields;
export const HARD_VETO = IMAGE_ASSETS.scoring.hardVeto;
export const NEGATIVE_ALWAYS = IMAGE_ASSETS.negativeAlways;
export const BANNED_CLICHE = IMAGE_ASSETS.bannedCliche;
export const FALLBACK_CHAIN = IMAGE_ASSETS.fallbackChain;

const ROLE_ALIAS = {
  cover: 'cover', opening: 'cover', 封面: 'cover',
  section: 'section', divider: 'section', chapter: 'section', 章节: 'section', 过渡: 'section',
  transition: 'transition', 转场: 'transition',
  content: 'content', context: 'content', body: 'content', 内容: 'content', 正文: 'content',
  data: 'data', chart: 'data', 数据: 'data',
  closing: 'closing', end: 'closing', 封底: 'closing', 结尾: 'closing',
};

const MOOD_WORDS = {
  police: '庄重、克制、可信', gov: '庄重、秩序、务实', report: '冷静、清晰、有证据',
  tech: '理性、纵深、未来感', edu: '温和、明亮、可亲近', training: '开放、参与、清晰',
  culture: '静、留白、有年代感', promo: '热烈、节奏快、可传播', comic: '年轻、跳跃、强对比',
  cute: '柔软、明亮、童趣', water: '轻盈、手作、温柔',
};

const SCENE_ANCHOR = {
  police: 'police command center big screen', gov: 'government building meeting hall',
  report: 'business report desk workspace', tech: 'data center server aisle blue',
  product: 'product launch stage light', edu: 'classroom teaching students',
  training: 'training workshop people', kid: 'colorful crayon paper kids',
  culture: 'chinese ink mountain mist', promo: 'sale confetti colorful',
  comic: 'pop art halftone pattern', ink: 'bamboo forest mist', water: 'watercolor paper texture',
};

const SCENE_TERMS = {
  police: ['command center', 'control room', 'big screen', 'monitoring'],
  gov: ['government', 'capitol', 'meeting hall', 'flag'],
  report: ['office', 'desk', 'laptop', 'meeting'], tech: ['data center', 'server', 'network', 'rack'],
  product: ['stage', 'product', 'launch'], edu: ['classroom', 'teacher', 'student', 'school'],
  training: ['workshop', 'training', 'seminar'], kid: ['crayon', 'paper', 'child'],
  culture: ['ink', 'mountain', 'bamboo', 'paper'], promo: ['confetti', 'sale', 'party'],
  comic: ['pop art', 'halftone', 'comic'], ink: ['bamboo', 'ink', 'mist'], water: ['watercolor', 'paint', 'paper'],
};

const EN_HINTS = [
  ['公安', 'police'], ['警务', 'police'], ['民警', 'police officer'], ['指挥中心', 'command center'],
  ['政务', 'government'], ['政府', 'government'], ['城市', 'city'], ['乡村', 'rural village'],
  ['数据', 'data'], ['中台', 'data platform'], ['云', 'cloud'], ['机房', 'data center server'],
  ['网络', 'network'], ['安全', 'security'], ['摄像头', 'security camera'], ['视频', 'video'],
  ['会议', 'conference room'], ['团队', 'team working'], ['办公', 'office'], ['课堂', 'classroom'],
  ['教学', 'teaching'], ['培训', 'training workshop'], ['学生', 'students'], ['实验', 'laboratory'],
  ['医疗', 'hospital'], ['金融', 'finance'], ['银行', 'bank'], ['能源', 'energy'], ['电力', 'power grid'],
  ['制造', 'factory'], ['工厂', 'factory'], ['交通', 'traffic'], ['港口', 'port'], ['物流', 'logistics'],
  ['文化', 'culture'], ['水墨', 'ink wash'], ['山', 'mountain'], ['竹', 'bamboo'], ['花', 'flower'],
  ['水彩', 'watercolor'], ['纸', 'paper texture'], ['天空', 'sky'], ['海', 'sea'], ['建筑', 'architecture'],
  ['现状', 'current situation'], ['约束', 'constraint'], ['蓝图', 'blueprint'], ['施工', 'construction site'],
  ['五层', 'five layers'], ['两翼', 'two wings'], ['态势', 'situation awareness'], ['勒索', 'ransomware attack'],
  ['泄露', 'data breach'], ['供应链', 'supply chain'], ['攻击', 'cyber attack'], ['孤岛', 'isolated systems'],
  ['专网', 'private network'], ['制度', 'policy documents'], ['组织', 'organization'], ['阵地', 'service center'],
  ['网格', 'grid management'], ['监督', 'supervision'], ['基层', 'grassroots community'], ['治理', 'governance'],
  ['能力', 'capability'], ['分层', 'layered architecture'], ['协同', 'coordination'], ['验收', 'acceptance review'],
  ['总体', 'overall'], ['架构', 'architecture'], ['体系', 'system'], ['路径', 'roadmap'], ['保障', 'support'],
  ['节奏', 'schedule'], ['顶层设计', 'top-level design'], ['信息化', 'digitalization'], ['平台', 'platform'],
];

const STOP = /^(?:的|了|和|与|及|在|对|把|为|是|我们|他们|这个|那个|一个|可以|需要|通过|进行|实现|提升|加强|推进|建设|工作|情况|有关|以及|并且|同时|已经|目前|主要|重点)+$/;

function uniq(list) { return [...new Set(list.filter(Boolean))]; }

export function normalizePageRole(role, index = 0) {
  const r = String(role || '').trim().toLowerCase();
  if (ROLE_ALIAS[r]) return ROLE_ALIAS[r];
  if (index === 0) return 'cover';
  return 'content';
}

const ZH_TERMS = [
  '公安', '警务', '民警', '政务', '政府', '城市', '乡村', '社区', '基层', '治理', '指挥', '调度',
  '信息化', '顶层', '设计', '架构', '平台', '中台', '数据', '资源', '资产', '标签', '标准', '规范',
  '网络', '安全', '视频', '感知', '物联', '接入', '网关', '应用', '支撑', '基础', '设施', '机房',
  '服务', '管理', '体系', '能力', '场景', '业务', '流程', '协同', '运营', '监测', '预警', '处置',
  '教育', '教学', '培训', '课堂', '学生', '课程', '医疗', '医院', '金融', '银行', '能源', '电力',
  '制造', '工厂', '交通', '港口', '物流', '文化', '水墨', '山水', '竹子', '花束', '水彩', '纸张',
  '科技', '未来', '生态', '创新', '发展', '规划', '路线', '验收', '指标', '成果', '问题', '风险',
  '现状', '约束', '蓝图', '施工', '五层', '两翼', '态势', '勒索', '泄露', '供应链', '攻击', '孤岛',
  '专网', '制度', '组织', '阵地', '网格', '监督', '基层', '一体化', '底座', '分层', '贯穿', '可演',
  '总体', '架构', '体系', '路径', '保障', '节奏',
];

function chunkZh(part) {
  if (!part) return [];
  if (part.length <= 4) return [part];
  const out = [];
  let rest = part;
  while (rest.length > 4) {
    const hit = ZH_TERMS.filter((t) => rest.startsWith(t)).sort((a, b) => b.length - a.length)[0];
    if (hit) { out.push(hit); rest = rest.slice(hit.length); }
    else { out.push(rest.slice(0, 2)); rest = rest.slice(2); }
  }
  if (rest.length >= 2) out.push(rest);
  return out;
}

/** 从标题/正文抽"可搜的实体"：英文原词优先，中文按停用词切开，再把长词切成已知术语。 */
export function extractLiteral(text = '') {
  const s = String(text || '');
  const latin = s.match(/[A-Za-z][A-Za-z0-9-]{2,}/g) || [];
  const quoted = [...s.matchAll(/[「“"]([^」”"]{2,12})[」”"]/g)].map((m) => m[1]);
  const zh = s
    .replace(/[A-Za-z0-9]+/g, ' ')
    .split(/[\s，。、；：！？,.;:!?\/|（）()《》【】\[\]·—–-]+/)
    .flatMap((part) => part.split(/(?:的|了|和|与|及|在|对|把|为|是|我们|他们|这个|那个|一个|可以|需要|通过|进行|实现|提升|加强|推进|建设|工作|情况|有关|以及|并且|同时|已经|目前|主要|重点)/))
    .flatMap((x) => chunkZh(x.trim()))
    .filter((x) => x.length >= 2 && x.length <= 8 && !STOP.test(x));
  return uniq([...quoted, ...latin, ...zh]).slice(0, 10);
}

function toEnglish(terms) {
  const out = [];
  for (const t of terms) {
    const hit = EN_HINTS.find(([zh]) => t.includes(zh));
    if (hit) out.push(hit[1]);
    else if (/^[A-Za-z]/.test(t)) out.push(t);
  }
  return uniq(out);
}

export function inferSignals({ title = '', body = '', brief = '', scene = 'report', tags = [] } = {}) {
  const text = [title, body, brief, ...tags].filter(Boolean).join(' ');
  const literal = uniq([...extractLiteral(title), ...extractLiteral(body), ...tags.map(String)]).slice(0, 8);
  const entities = toEnglish(literal);
  const keywords = uniq([...entities, ...literal]).slice(0, 12);
  const topic = literal[0] || title.slice(0, 8) || 'abstract';
  const mood = MOOD_WORDS[scene] || '克制、专业、清晰';
  const atmosphere = {
    police: 'dark navy, cool light, command center', gov: 'formal, daylight, orderly',
    report: 'clean daylight, desk, evidence', tech: 'blue light, depth, glass',
    edu: 'soft daylight, green, human', training: 'warm daylight, people, workshop',
    culture: 'ink, mist, negative space', promo: 'vivid, festive, high energy',
    comic: 'pop, halftone, high contrast', cute: 'pastel, soft, playful', water: 'watercolor, paper, airy',
  }[scene] || 'clean, neutral, professional';
  return { literal, keywords, entities, topic, mood, atmosphere, scene };
}

function makeQuery(signals, role) {
  const base = signals.entities.length ? signals.entities : signals.literal.slice(0, 3);
  // 没有场景锚点时，"police" 会搜到警灯/警车特写；"police command center big screen"
  // 才会把"人、屏、值守"一起带出来。锚点放第一条，实体词用来收窄。
  const anchor = SCENE_ANCHOR[signals.scene] || '';
  const sceneWords = role === 'evidence'
    ? 'people working, real scene, documentary photography'
    : role === 'metaphor'
      ? 'conceptual still life, minimal, symbolic'
      : 'atmosphere, wide shot, cinematic light';
  const en = uniq([
    anchor && role !== 'evidence' ? anchor : '',
    base.join(' ') + (anchor && role === 'evidence' ? ' ' + anchor : ''),
    base.slice(0, 2).join(' ') + ' ' + sceneWords,
    base[0] ? base[0] + ' ' + signals.atmosphere : '',
    anchor,
  ]).filter((x) => x.trim());
  const zh = uniq([signals.literal.slice(0, 3).join(' '), signals.topic, signals.keywords.slice(0, 2).join(' ')]).filter(Boolean);
  return {
    en,
    zh,
    metaphor_alt: role === 'metaphor' ? base.slice(0, 2).join(' → ') : '',
    negative: uniq([...NEGATIVE_ALWAYS, 'macro close up', 'abstract light bokeh', 'extreme close up texture']),
    composition_words: ['negative space on left', 'subject on right', 'room for text'],
    mood_words: signals.mood.split('、'),
  };
}

export function chooseVisualRole(pageRole, signals) {
  if (pageRole === 'data') return 'structure';
  if (pageRole === 'content') return signals.literal.length >= 2 ? 'evidence' : 'structure';
  if (pageRole === 'cover' || pageRole === 'section' || pageRole === 'transition' || pageRole === 'closing') return 'mood';
  return 'evidence';
}

export function chooseLayouts(pageRole, visualRole) {
  if (visualRole === 'structure') return ['PT-06', 'BG-03', 'BG-01'];
  if (pageRole === 'cover') return ['PT-02', 'PT-01', 'PT-10'];
  if (pageRole === 'section') return ['PT-10', 'PT-02', 'PT-07'];
  if (pageRole === 'content') return ['PT-07', 'PT-08', 'PT-09'];
  if (pageRole === 'closing') return ['PT-02', 'PT-04'];
  return ['PT-07'];
}

/** 文字压在图上时，先按图的明度给蒙版起点，再用对比度目标收敛。 */
export function maskFor({ imageLum = 100, textTone = 'light', style = 'gradient' } = {}) {
  const p = MASK_POLICY;
  let base = imageLum < 70 ? p.darkBgLightText : imageLum > 180 ? p.lightBgLightText : p.midBgWhiteText;
  if (textTone === 'dark') base = Math.max(0.12, base - 0.14);
  return {
    style,
    opacity: +base.toFixed(2),
    gradient: p.gradient,
    minWidth: p.minWidth,
    bodyContrast: p.bodyContrast,
    largeContrast: p.largeContrast,
    note: '先保证标题/正文读得出来，再谈气氛；禁止把三套蒙版取平均。',
  };
}

export function textSafeArea({ textSide = 'left', pageRole = 'cover' } = {}) {
  if (pageRole === 'content') return textSide === 'left'
    ? { x: 0.06, y: 0.16, w: 0.42, h: 0.68 }
    : { x: 0.52, y: 0.16, w: 0.42, h: 0.68 };
  return textSide === 'left'
    ? { x: 0.07, y: 0.18, w: 0.42, h: 0.64 }
    : { x: 0.51, y: 0.18, w: 0.42, h: 0.64 };
}

/** 单页图片 brief：供整体框架层排节奏，也供素材池按字段检索。 */
export function planImageBrief(page = {}, opts = {}) {
  const pageRole = normalizePageRole(page.role, page.index || 0);
  const budget = PAGE_BUDGET[pageRole] || PAGE_BUDGET.content;
  const signals = inferSignals({ title: page.title || page.assertion, body: page.body || page.lead, brief: opts.brief, scene: opts.scene, tags: page.tags });
  const visualRole = page.visualRole || chooseVisualRole(pageRole, signals);
  const layouts = chooseLayouts(pageRole, visualRole);
  const textSide = page.textSide || (pageRole === 'content' ? 'left' : 'left');
  const needImage = page.needImage !== undefined ? !!page.needImage : !['data'].includes(pageRole) && visualRole !== 'structure';
  const blend = !['data'].includes(pageRole);
  return {
    page: page.index ?? page.page ?? 1,
    page_role: pageRole,
    assertion: page.title || page.assertion || '',
    relation: page.relation || 'support',
    parent_section: page.section || opts.section || '',
    signals,
    visual_role: visualRole,
    bg_type_candidates: visualRole === 'structure' ? ['BG-01', 'BG-03'] : ['BG-06', 'BG-07', 'BG-02'],
    layout_candidates: layouts,
    text_safe_area: textSafeArea({ textSide, pageRole }),
    mask_spec: blend ? maskFor({ imageLum: page.imageLum || 110, textTone: page.textTone || 'light' }) : null,
    query_plan: makeQuery(signals, visualRole),
    need_image: needImage,
    reuse_of: null,
    rationale: [
      pageRole + ' 页的图片预算为 ' + Math.round(budget.area[0] * 100) + '–' + Math.round(budget.area[1] * 100) + '%',
      visualRole === 'evidence' ? '判断句里有可核验的实体，适合用真实照片作证据' : visualRole === 'mood' ? '这一页承担定调/呼吸，情绪图不承担事实' : '这一页用结构图或纯色底更清楚',
    ],
    risks: visualRole === 'evidence' && !signals.entities.length ? ['实体不足，检索会偏泛；建议补一条可核验的对象名'] : [],
    alternatives: visualRole === 'structure' ? ['用 diagram 引擎自绘', '用大数字 + 纯色底'] : ['降级为纯色/渐变底', '改用 2×2 多图对照'],
    downgrade_reason: needImage ? null : 'data 页默认不放照片底；用图表或大数字承载结论',
    fallback_chain: FALLBACK_CHAIN,
    license_fields: LICENSE_FIELDS,
  };
}

function hexRgb(hex) {
  const h = String(hex || '').replace('#', '');
  if (h.length < 6) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function rgbLum(rgb) {
  if (!rgb) return 0;
  const c = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function hueOf(rgb) {
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return 0;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** 许可六字段：缺任何一项就不允许当真实图落库/导出。 */
export function buildRights(rec = {}) {
  const rights = {
    source: rec.provider || rec.source || '',
    license: rec.license || '',
    author: rec.author || rec.credit || rec.photographer || '',
    attribution_required: rec.attribution_required !== undefined ? !!rec.attribution_required : true,
    retrieved_at: rec.retrieved_at || rec.addedAt || new Date().toISOString(),
    original_url: rec.original_url || rec.page || rec.url || '',
  };
  const missing = LICENSE_FIELDS.filter((k) => rights[k] === '' || rights[k] === null || rights[k] === undefined);
  return { rights, ok: missing.length === 0, missing };
}

export function hardVetoCandidate(rec = {}, brief = {}) {
  const reasons = [];
  const { rights, ok, missing } = buildRights(rec);
  if (!ok) reasons.push({ code: 'license_missing', detail: '缺字段：' + missing.join(', ') });
  const w = Number(rec.w || rec.width || 0), h = Number(rec.h || rec.height || 0);
  if (w && h && (w < 1280 || h < 720)) reasons.push({ code: 'resolution_low', detail: w + 'x' + h });
  const hay = [rec.credit, rec.title, rec.query, ...(rec.tags || [])].join(' ').toLowerCase();
  if (/watermark|stock photo collage|logo closeup/.test(hay)) reasons.push({ code: 'watermark_or_logo', detail: hay.slice(0, 80) });
  if (brief.visual_role === 'evidence' && /render|illustration|3d|c cartoon|cartoon/.test(hay)) reasons.push({ code: 'evidence_generated', detail: '证据图需要真实照片' });
  return { vetoed: reasons.length > 0, reasons, rights };
}

/** 语义/实体/角色/构图/情绪/配色六项打分；缺元数据时给中性分，不假装精确。 */
export function scoreCandidate(rec = {}, brief = {}, { palette = [] } = {}) {
  // query 是"想搜什么"，不是"图里有什么"；把 query 计入语义会让时代广场警车冒充指挥中心。
  const hay = [rec.credit, rec.title, rec.caption, rec.page, ...(rec.tags || [])].join(' ').toLowerCase();
  const terms = [...(brief.signals?.entities || []), ...(brief.signals?.literal || [])].map((x) => String(x).toLowerCase());
  const hit = terms.filter((t) => t && hay.includes(t));
  let semantic = terms.length ? clamp01(hit.length / Math.min(3, terms.length)) : 0.52;
  // 情绪图（封面/章节）不能只靠标题词命中。"police" 在元数据里可能指警灯/警车微距，
  // 但封面要的是"指挥中心/大屏/值守"；场景词全不命中时直接压低语义分，宁可回退降级链。
  const sceneTerms = SCENE_TERMS[brief.signals?.scene] || [];
  const sceneHit = sceneTerms.some((t) => hay.includes(t));
  // 情绪图是"场景对不对"，不是"标题词出现了没有"：一张指挥中心图未必带 police 字样。
  // 场景词命中即视为强语义；一个都不命中才压低，避免警灯/警车特写混进封面。
  if (brief.visual_role === 'mood' && sceneTerms.length) semantic = sceneHit ? 1 : Math.min(semantic, 0.25);
  let entity = terms.length ? clamp01(hit.filter((t) => /^[a-z]/.test(t)).length / Math.max(1, brief.signals.entities.length)) : 0.5;
  if (brief.visual_role === 'mood' && sceneHit) entity = Math.max(entity, 0.75);
  const role = brief.visual_role === 'evidence'
    ? (/photo|real|documentary|people|scene|camera/.test(hay) ? 0.9 : 0.55)
    : brief.visual_role === 'mood' ? 0.82 : 0.6;
  const ratio = (Number(rec.w) || 0) / Math.max(1, Number(rec.h) || 1);
  const composition = ratio >= 1.2 && ratio <= 2.6 ? 0.9 : ratio >= 1 ? 0.68 : 0.45;
  const mood = /calm|mist|soft|dark|blue|warm|严肃|安静|light/.test(hay + ' ' + (rec.dominant || '')) ? 0.78 : 0.6;
  let paletteFit = 0.55;
  if (palette.length && rec.dominant) {
    const h = hueOf(hexRgb(rec.dominant));
    const gaps = palette.map((p) => hueGap(h, hueOf(hexRgb(p))));
    paletteFit = clamp01(1 - Math.min(...gaps) / 120);
  }
  const breakdown = {
    semantic: +semantic.toFixed(3), entity: +entity.toFixed(3), role: +role.toFixed(3),
    composition: +composition.toFixed(3), mood: +mood.toFixed(3), palette: +paletteFit.toFixed(3),
  };
  const score = Object.entries(SCORE_WEIGHTS).reduce((a, [k, w]) => a + (breakdown[k] || 0) * w, 0);
  return { score: +score.toFixed(3), breakdown, matched: hit, verdict: score >= IMAGE_ASSETS.scoring.adopt ? 'adopt' : score >= IMAGE_ASSETS.scoring.ab ? 'ab' : 'fallback' };
}

/** 裁剪契约：只记录归一化焦点与安全区，不升采样冒充高清。 */
export function cropFor(brief = {}, { focus = [0.5, 0.5], ratio = 16 / 9 } = {}) {
  return {
    ratio,
    coverage: 'cover',
    focus: [clamp01(focus[0]), clamp01(focus[1])],
    safe_area: brief.text_safe_area || { x: 0.06, y: 0.16, w: 0.42, h: 0.68 },
    resolution_floor: '1280x720',
    upscale_allowed: false,
    on_failure: 'fallback_chain',
  };
}

export function describeImagePlan(brief) {
  if (!brief) return '';
  const role = IMAGE_ROLE_CARDS[brief.visual_role]?.name || brief.visual_role;
  return [brief.page_role, role, brief.layout_candidates?.[0], brief.need_image ? '需要图' : '不放图'].filter(Boolean).join(' · ');
}
