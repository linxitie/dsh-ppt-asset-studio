/**
 * 文字元素判断层（审美层 · 主题配方）
 *
 * 只做「知识 + 纯函数」：不读文件、不联网、不渲染。
 * 规则来源：dsh-ppt-typography-design-kb.md（Typography Design KB v1.0）。
 *
 * 判断顺序固定为：内容气质 → 受众 → 页角色 → 字体族 → 字号/字重 → 方向/创意。
 * 不从「哪个字体高级」开始；所有 pt / 字距 / 行高都是 SOFT 起点，
 * 只有许可、可读与几何、输出格式、可编辑归属、数据诚实五类能阻断导出。
 */

export const TYPE_GEOMETRY = {
  slide: { width: 13.333, height: 7.5, unit: 'in' },
  safe: { left: 0.8, top: 0.72, right: 12.53, bottom: 6.78 },
  content: { top: 1.25, bottom: 6.6 },
  minBodyPt: 18,
  minMetaPt: 11,
  minFilePt: 9,
  contrast: { normal: 4.5, large: 3.0 },
  fontSlots: ['latin', 'ea', 'cs'],
};

/** 本机可用的字体栈；ppt 字段必须是实际安装名，避免换机静默回退。 */
export const TYPE_FONTS = {
  hei: { id: 'TF-02', name: '黑体 / 无衬线', svg: "'Microsoft YaHei','Noto Sans SC','PingFang SC',sans-serif", ppt: 'Microsoft YaHei' },
  song: { id: 'TF-01', name: '宋体 / 衬线', svg: "'Noto Serif SC','Source Han Serif SC','SimSun',serif", ppt: 'Noto Serif SC' },
  kai: { id: 'TF-03', name: '楷体', svg: "'KaiTi','STKaiti','Noto Serif SC',serif", ppt: 'KaiTi' },
  hand: { id: 'TF-06', name: '手写 / 人文', svg: "'LXGW WenKai','KaiTi','Microsoft YaHei',cursive", ppt: 'KaiTi' },
  mono: { id: 'TF-09', name: '等宽数字', svg: "'Cascadia Mono','Consolas','Microsoft YaHei',monospace", ppt: 'Consolas' },
};

export const TYPE_SCENES = {
  business: { name: '商务汇报', theme: 'light', display: 'hei', body: 'hei', num: 'mono', maxCreative: 'low', tags: ['商务', '汇报', '董事会', '经营', '方案'] },
  tech: { name: '科技发布', theme: 'tech', display: 'hei', body: 'hei', num: 'mono', maxCreative: 'medium', tags: ['科技', '发布', '未来', '数字', 'AI', '信息化'] },
  literary: { name: '文艺文化', theme: 'ink', display: 'song', body: 'hei', num: 'mono', maxCreative: 'medium', tags: ['文艺', '文化', '阅读', '书香', '诗', '展'] },
  chinese_style: { name: '中国风', theme: 'ink', display: 'song', body: 'hei', num: 'mono', maxCreative: 'high', tags: ['国风', '水墨', '古典', '青绿', '东方'] },
  government: { name: '党政庄重', theme: 'official', display: 'song', body: 'hei', num: 'mono', maxCreative: 'low', tags: ['党建', '政务', '公安', '政府', '全会', '汇报'] },
  cute: { name: '可爱亲子', theme: 'warm', display: 'hei', body: 'hei', num: 'mono', maxCreative: 'medium', tags: ['儿童', '亲子', '可爱', '幼教', '绘本'] },
  data_review: { name: '数据研报', theme: 'light', display: 'hei', body: 'hei', num: 'mono', maxCreative: 'very_low', tags: ['数据', '研报', '复盘', '指标', '分析'] },
  creative: { name: '创意营销', theme: 'light', display: 'kai', body: 'hei', num: 'mono', maxCreative: 'high', tags: ['创意', '营销', '品牌', '发布', '概念'] },
};

export const TYPE_ROLES = {
  structural: { name: '结构', when: '读者要逐字读：正文、条款、数据说明、表格', maxEmphasis: 0, creative: false },
  emphasis: { name: '强调', when: '一句话或一个数字要被第一眼看到', maxEmphasis: 1, creative: false },
  enrichment: { name: '信息增强', when: '文字用于氛围、注释、水印，不承载论证', maxEmphasis: 0, creative: true },
  creative: { name: '创意', when: '文字本身成为视觉主体：封面、章节、过渡、致谢', maxEmphasis: 1, creative: true },
  brand: { name: '品牌', when: '受 VI 约束，字体与色不可自由发挥', maxEmphasis: 1, creative: false },
};

/** 创意方法：只保留能在本机 SVG + pptx 两条链路稳定复现的项。 */
export const TYPE_METHODS = {
  'TC-01': { name: '纯色层级', level: 'auto', use: '字重 / 字号 / 颜色建立层级，最稳', roles: ['structural', 'emphasis', 'creative'] },
  'TC-06': { name: '字距与大小对比', level: 'auto', use: '用 tracking 与字号差做节奏，不改字形', roles: ['emphasis', 'creative'] },
  'TC-07': { name: '错位 / 基线偏移', level: 'auto', use: '主标与副标错开，制造动势；不得破坏阅读顺序', roles: ['creative'] },
  'TC-08': { name: '竖排', level: 'auto', use: '仅短句；行序、标点、英数处理按东亚竖排规则', roles: ['creative', 'enrichment'] },
  'TC-10': { name: '超大字 / 数字锤', level: 'auto', use: '一个数字或一个词，承担视觉锤', roles: ['emphasis', 'creative'] },
  'TC-11': { name: '低透明文字墙', level: 'auto', use: '氛围层，不承载语义；导出时烘焙为背景', roles: ['enrichment', 'creative'] },
  'TC-12': { name: '空心 / 描边', level: 'semi', use: '只用于装饰层；正文与数字不得空心', roles: ['creative'] },
  'TC-13': { name: '渐变填充', level: 'semi', use: '需渲染探针；导出降级为纯色 + 独立装饰层', roles: ['creative'] },
  'TC-16': { name: '笔画拆分', level: 'false', use: '本插件不自动执行；只输出字体/字重/拆分说明与人工清单', roles: [] },
};

export const TYPE_SCALES = {
  cover: { kicker: 24, title: 152, subtitle: 42, meta: 24, watermark: 360, body: 36 },
  section: { no: 360, title: 128, subtitle: 40, item: 34, body: 36, watermark: 420 },
  claim: { kicker: 24, title: 104, subtitle: 38, body: 36, source: 22, watermark: 300 },
  data: { title: 80, metric: 190, label: 36, note: 24, source: 22, watermark: 320 },
  quote: { quote: 76, attribution: 32, body: 34, source: 22, watermark: 300 },
  list: { kicker: 22, title: 72, item: 42, detail: 32, body: 36, source: 22, watermark: 280 },
  closing: { title: 180, subtitle: 36, meta: 22, watermark: 380 },
};

export const TYPE_THEMES = {
  light: { bg0: '#F8F5EE', bg1: '#EFE9DC', ink: '#17212B', sub: '#596570', acc: '#2456A6', acc2: '#A8442F', line: '#CFC6B6', dark: false },
  tech: { bg0: '#071120', bg1: '#0C1D33', ink: '#F2F7FF', sub: '#93A8C2', acc: '#4C8DFF', acc2: '#22D3C5', line: '#24405F', dark: true },
  ink: { bg0: '#F3EEE4', bg1: '#E9E0D1', ink: '#1C1C1A', sub: '#605A50', acc: '#8C2F2A', acc2: '#3C5A50', line: '#CFC2AE', dark: false },
  official: { bg0: '#FBF7F0', bg1: '#F3E8D8', ink: '#2A1614', sub: '#705A52', acc: '#A8261E', acc2: '#8A672C', line: '#D8C6AC', dark: false },
  warm: { bg0: '#FDF6EC', bg1: '#F7E8D4', ink: '#2C211B', sub: '#7A6656', acc: '#AA4329', acc2: '#2A716C', line: '#E2CDB4', dark: false },
};

export const TYPE_PAGE_ROLES = ['cover', 'section', 'claim', 'data', 'quote', 'list', 'closing'];

const SCENE_KEYS = [
  ['chinese_style', ['国风', '水墨', '古典', '青绿', '东方', '书香', '宣纸', '宋韵']],
  ['government', ['党建', '政务', '公安', '政府', '全会', '主旋律', '庄重']],
  ['tech', ['科技', '数字', '人工智能', 'AI', '信息化', '数据流', '未来', '智慧']],
  ['cute', ['儿童', '亲子', '可爱', '幼教', '绘本', '小学']],
  ['literary', ['文艺', '文化', '阅读', '诗', '展览', '手作']],
  ['data_review', ['研报', '复盘', '指标', '分析', '年报', '财报']],
  ['creative', ['创意', '营销', '品牌', '概念', '发布']],
  ['business', ['汇报', '方案', '经营', '董事会', '路演', '总结']],
];

export function inferTypeScene(text = '', fallback = 'business') {
  const t = String(text || '');
  let best = fallback;
  let score = 0;
  for (const [id, keys] of SCENE_KEYS) {
    const n = keys.reduce((a, k) => a + (t.includes(k) ? 1 : 0), 0);
    if (n > score) { score = n; best = id; }
  }
  return best;
}

export function normalizeTypePageRole(role, index = 0, total = 1, page = {}) {
  const r = String(role || page.page_role || page.type || '').toLowerCase();
  if (TYPE_PAGE_ROLES.includes(r)) return r;
  if (page.quote) return 'quote';
  if (page.metrics && page.metrics.length) return 'data';
  if (index === 0) return 'cover';
  if (index === total - 1) return 'closing';
  return 'claim';
}

export function decideTypeRole(pageRole, page = {}) {
  if (pageRole === 'cover' || pageRole === 'closing') return 'creative';
  if (pageRole === 'section') return 'creative';
  if (pageRole === 'quote') return 'emphasis';
  if (pageRole === 'data') return 'emphasis';
  if (pageRole === 'list') return 'structural';
  const density = String(page.density || page.info_density || '').toLowerCase();
  if (density === 'high') return 'structural';
  return 'emphasis';
}

export function pickTypeScene(opts = {}, page = {}) {
  if (opts.scene && TYPE_SCENES[opts.scene]) return opts.scene;
  if (page.scene && TYPE_SCENES[page.scene]) return page.scene;
  return inferTypeScene([opts.brief, opts.tone, page.tone, page.title, page.body].filter(Boolean).join(' '), 'business');
}

export function pickFonts(sceneId) {
  const s = TYPE_SCENES[sceneId] || TYPE_SCENES.business;
  return { display: TYPE_FONTS[s.display], body: TYPE_FONTS[s.body], num: TYPE_FONTS[s.num], scene: s };
}

function charW(ch) {
  if (/[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(ch)) return 1;
  if (/[A-Z0-9]/.test(ch)) return 0.62;
  if (/[a-z]/.test(ch)) return 0.54;
  if (/\s/.test(ch)) return 0.3;
  return 0.5;
}

export function measureTypeWidth(text, size, tracking = 0) {
  const chars = [...String(text || '')];
  const w = chars.reduce((a, c) => a + charW(c), 0) * size;
  return w + Math.max(0, chars.length - 1) * tracking;
}

/** 按宽换行；中文逐字断，英文尽量按空格断。 */
export function wrapTypeLines(text, maxWidth, size, maxLines = 3, tracking = 0) {
  const raw = String(text || '').replace(/\r/g, '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const para of raw) {
    if (measureTypeWidth(para, size, tracking) <= maxWidth) { out.push(para); continue; }
    let line = '';
    const tokens = para.includes(' ') ? para.split(/(\s+)/).filter((s) => s.length) : [...para];
    for (const tk of tokens) {
      const next = line + tk;
      if (measureTypeWidth(next, size, tracking) > maxWidth && line) {
        out.push(line.trim());
        line = /^\s+$/.test(tk) ? '' : tk;
      } else line = next;
    }
    if (line.trim()) out.push(line.trim());
  }
  if (out.length > maxLines) {
    const kept = out.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && measureTypeWidth(last + '…', size, tracking) > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = last + '…';
    return kept;
  }
  return out.length ? out : [''];
}

export function fitTypeSize(text, maxWidth, preferred, min = 40, maxLines = 2, tracking = 0) {
  // 必须先按“不截断”的自然换行判断是否放得下；否则 wrapTypeLines 的省略号
  // 会让宽度看起来合格，实际把「1.24 亿」缩成「1.2…」，直接丢数据。
  let size = preferred;
  const natural = (s) => wrapTypeLines(text, maxWidth, s, 200, tracking);
  while (size > min) {
    const lines = natural(size);
    const widest = Math.max(...lines.map((l) => measureTypeWidth(l, size, tracking)), 0);
    if (lines.length <= maxLines && widest <= maxWidth) break;
    size -= 2;
  }
  return { size, lines: wrapTypeLines(text, maxWidth, size, maxLines, tracking) };
}

export function typeColor(theme, role) {
  if (!theme) return '#111111';
  if (role === 'acc') return theme.acc;
  if (role === 'acc2') return theme.acc2;
  if (role === 'sub') return theme.sub;
  if (role === 'line') return theme.line;
  return theme.ink;
}

export function hexLum(hex = '#000000') {
  const h = String(hex).replace('#', '');
  if (h.length < 6) return 0.5;
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrastRatio(a, b) {
  const la = hexLum(a), lb = hexLum(b);
  return +((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2);
}

export function auditTypePlan(plan) {
  const issues = [];
  const theme = TYPE_THEMES[plan.theme] || TYPE_THEMES.light;
  const bgWorst = theme.dark ? theme.bg0 : theme.bg1;
  for (const b of plan.blocks || []) {
    if (b.baked) continue;
    if (b.left < 40 || b.top < 30 || b.left + b.width > 1880 || b.top + b.height > 1050) {
      issues.push({ level: 'error', code: 'TQ-01', block: b.id, message: '文字块超出安全区：' + b.id });
    }
    const smallByDesign = ['meta', 'source', 'page', 'kicker', 'note', 'label', 'number'].includes(b.kind);
    if (!smallByDesign && b.size < 36) {
      issues.push({ level: 'warn', code: 'TQ-07', block: b.id, message: '正文小于 18pt 起点：' + b.size + 'px' });
    }
    if (b.kind === 'meta' || b.kind === 'source' || b.kind === 'page') {
      if (b.size < 22) issues.push({ level: 'warn', code: 'TQ-07', block: b.id, message: '标注小于 11pt：' + b.size + 'px' });
    }
    if (b.color && b.opacity >= 0.55) {
      const cr = contrastRatio(b.color, bgWorst);
      const large = b.size >= 48 || b.weight >= 700;
      if (cr < (large ? 3 : 4.5)) {
        issues.push({ level: 'error', code: 'TQ-02', block: b.id, message: '最差点对比度 ' + cr + ':1，低于 ' + (large ? 3 : 4.5) + ':1' });
      }
    }
    if (b.width < 60 || b.height < b.size * 0.9) {
      issues.push({ level: 'error', code: 'TQ-06', block: b.id, message: '文本框过小或高度不足：' + b.id });
    }
  }
  const emphasis = (plan.blocks || []).filter((b) => b.emphasis).length;
  if (emphasis > 1) issues.push({ level: 'error', code: 'TYPE-H15', block: '-', message: '一页出现 ' + emphasis + ' 个主强调，合并为一个' });
  if (plan.type_role === 'creative' && !['cover', 'section', 'closing'].includes(plan.page_role)) {
    issues.push({ level: 'error', code: 'TYPE-H03', block: '-', message: '论证页不允许 creative 主标' });
  }
  if (plan.page_role === 'data' && ['TC-12', 'TC-13', 'TC-16'].includes(plan.creative_method)) {
    issues.push({ level: 'warn', code: 'TYPE-H01', block: '-', message: '数据页不要用空心/渐变/笔画拆分，数字必须实心可读' });
  }
  const errors = issues.filter((i) => i.level === 'error').length;
  const warns = issues.filter((i) => i.level === 'warn').length;
  return { pass: errors === 0, errors, warnings: warns, issues, score: Math.max(0, 100 - errors * 12 - warns * 4) };
}

export function typeRecipeFor(sceneId, pageRole) {
  const s = TYPE_SCENES[sceneId] || TYPE_SCENES.business;
  if (pageRole === 'cover') {
    return {
      id: 'TR-COVER-' + sceneId.toUpperCase(),
      archetype: sceneId === 'chinese_style' ? '竖排题字 + 低透明字墙' : '大标题 + 低透明页码字墙',
      method: sceneId === 'chinese_style' ? 'TC-08' : 'TC-11',
      why: sceneId === 'chinese_style' ? '竖排与宋体共同承载东方阅读习惯，字墙只做氛围' : '封面只留一个焦点，低透明字墙补足纵深',
      risk: '竖排需字体支持竖排字形；字墙不得承载语义',
    };
  }
  if (pageRole === 'data') {
    return { id: 'TR-DATA-' + sceneId.toUpperCase(), archetype: '超大数字 + 小标签', method: 'TC-10', why: '数字先于解释被看到，标签只负责口径', risk: '数字必须真实；没有数据时标示意或留空' };
  }
  if (pageRole === 'quote') {
    return { id: 'TR-QUOTE-' + sceneId.toUpperCase(), archetype: '大字引文 + 小字出处', method: 'TC-01', why: '引文靠字号与留白，不靠装饰', risk: '引文过长应拆页，不缩到不可读' };
  }
  if (pageRole === 'list') {
    return { id: 'TR-LIST-' + sceneId.toUpperCase(), archetype: '编号 + 标题 + 一句解释', method: 'TC-06', why: '列表靠固定节奏，不靠每行换样式', risk: '一页不超过 4 条' };
  }
  return { id: 'TR-CLAIM-' + sceneId.toUpperCase(), archetype: '一句结论 + 一个证据', method: 'TC-01', why: '论证页文字是信息本体，创意会增负', risk: '标题必须是结论，不是话题词' };
}

export function searchTypeRecipes(query = '', limit = 6) {
  const q = String(query || '');
  const scene = inferTypeScene(q, 'business');
  const roles = ['cover', 'data', 'quote', 'list', 'claim'];
  const items = roles.map((r) => {
    const rec = typeRecipeFor(scene, r);
    const words = [scene, rec.archetype, rec.why].join(' ');
    let score = 0.4;
    for (const ch of [...new Set(q)]) if (words.includes(ch)) score += 0.01;
    return { ...rec, scene, score: +Math.min(0.99, score).toFixed(2) };
  });
  return { scene, items: items.sort((a, b) => b.score - a.score).slice(0, limit) };
}

export function scoreTypePlan(plan) {
  const audit = plan.audit || auditTypePlan(plan);
  return Math.max(0, Math.min(100, audit.score));
}

export function describeTypePlan(plan) {
  return [
    '第 ' + plan.page + ' 页 · ' + plan.page_role + ' / ' + plan.type_role,
    '场景：' + plan.scene + ' · 主题：' + plan.theme,
    '字体：' + plan.font.display.name + ' 标题 / ' + plan.font.body.name + ' 正文 / ' + plan.font.num.name + ' 数字',
    '方法：' + plan.creative_method + ' ' + (TYPE_METHODS[plan.creative_method] || {}).name,
    '判断：' + plan.rationale,
    '风险：' + plan.risks.join('；'),
    '审计：' + (plan.audit ? (plan.audit.pass ? 'pass' : 'fail') + ' / ' + plan.audit.score : '未审计'),
  ].join('\n');
}

export const TYPE_CHECKS = [
  { id: 'TQ-01', name: '文本在 bbox / 安全区内', level: 'HARD' },
  { id: 'TQ-02', name: '最差点对比度 ≥4.5:1（大字 ≥3:1）', level: 'HARD' },
  { id: 'TQ-06', name: '单一 autofit / 文本框高度足够', level: 'HARD' },
  { id: 'TQ-11', name: '渐隐端、空腔、遮挡区不承载断言', level: 'HARD' },
  { id: 'TQ-14', name: 'latin / ea / cs 三槽位显式', level: 'HARD' },
  { id: 'TQ-18', name: '换机渲染探针', level: 'HARD' },
  { id: 'TQ-21', name: '字体气质与场景一致', level: 'SOFT' },
  { id: 'TQ-24', name: '中文/数字/长文案仍在文本层', level: 'HARD' },
  { id: 'TQ-26', name: 'capability_level 与实际能力一致', level: 'HARD' },
];
