/**
 * lib/assets/catalogs.js — 素材资源池的"非图片"底座（配色 / 字体 / 图表 / 动效 / 切换 / 图标集 / 图片槽位）
 *
 * 为什么单列一个文件：
 * 1. 图片可以靠索引文件（photos/cn/vectors/gifs）动态盘点，但配色、字体、图表模板、动效参数是"规则"，必须先固化、可校验；
 * 2. 每条记录都要能回答三个问题：许可能不能商用、本机有没有、我们的渲染器支不支持——三者缺一，写进设计脚本就是假承诺；
 * 3. 这里的 contrast 全部现算，禁止手写"对比度够"，因为配色一改数字就漂。
 */

const hex2rgb = (h) => {
  const s = String(h || '').replace('#', '').trim();
  const n = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) || 0);
};
const lin = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
export function luminance(hex) {
  const [r, g, b] = hex2rgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/* ------------------------------------------------------------------ 配色 */

/**
 * 每套配色是"角色 + 已算好的对比度"，不是一坨色值。
 * roles: bg 底 / surface 卡片 / ink 正文 / sub 次级 / acc 强调 / acc2 次强调 / line 分隔
 * 选用纪律：正文 ink/bg ≥ 7、次级 sub/bg ≥ 4.5、强调色只允许出现在 ≤3 处。
 */
export const PALETTES = [
  { id: 'tech-deep', name: '科技深蓝', mood: '稳重 / 汇报', roles: { bg: '#0A1B3D', surface: '#122A52', ink: '#EAF4FF', sub: '#9FC4E4', acc: '#2E6BD6', acc2: '#8AD8FF', line: '#1E3A66' } },
  { id: 'tech-ink', name: '深空墨蓝', mood: '沉静 / 论证', roles: { bg: '#0B1420', surface: '#13202F', ink: '#E6EEF7', sub: '#93A9C0', acc: '#00A8CC', acc2: '#C9A96A', line: '#1B2B3D' } },
  { id: 'gov-red', name: '政务红金', mood: '庄重 / 党建', roles: { bg: '#7A0F14', surface: '#8E1A1F', ink: '#FFF6E8', sub: '#F0C99A', acc: '#E4B24A', acc2: '#FFE9B0', line: '#5E0A0E' } },
  { id: 'paper-ink', name: '宣纸墨色', mood: '东方 / 克制', roles: { bg: '#F3EFE6', surface: '#FBF8F1', ink: '#1F2A26', sub: '#5C6B63', acc: '#2F5648', acc2: '#B3261E', line: '#DCD3C2' } },
  { id: 'nature-green', name: '青绿山水', mood: '传统 / 清雅', roles: { bg: '#EDF2EA', surface: '#F8FAF6', ink: '#1E2E28', sub: '#5A6F64', acc: '#2C6E63', acc2: '#C2553F', line: '#D2DED2' } },
  { id: 'fresh-leaf', name: '小清新绿', mood: '轻 / 教学', roles: { bg: '#F4F8F2', surface: '#FFFFFF', ink: '#243430', sub: '#5E7368', acc: '#7FB98C', acc2: '#E29AA2', line: '#DDE8DC' } },
  { id: 'water-blue', name: '水彩纸蓝', mood: '手作 / 温和', roles: { bg: '#F2F5F8', surface: '#FFFFFF', ink: '#22303C', sub: '#5F7385', acc: '#5B8FB9', acc2: '#E39A8A', line: '#DCE4EC' } },
  { id: 'pop-sale', name: '波普促销', mood: '热闹 / 电商', roles: { bg: '#FFF3DC', surface: '#FFFFFF', ink: '#221A14', sub: '#6B4A33', acc: '#E23E57', acc2: '#F7B32B', line: '#E9D3AE' } },
  { id: 'comic-issue', name: '美漫分镜', mood: '年轻 / 潮流', roles: { bg: '#FFF8F0', surface: '#FFFFFF', ink: '#111111', sub: '#4A4A4A', acc: '#2F6BD8', acc2: '#E8382F', line: '#111111' } },
  { id: 'cute-pastel', name: '儿童马卡龙', mood: '亲子 / 轻快', roles: { bg: '#FFF6F4', surface: '#FFFFFF', ink: '#3A2C2C', sub: '#7A6363', acc: '#F2A0A8', acc2: '#9AC7E0', line: '#F3E2DE' } },
].map((p) => ({
  ...p,
  checks: {
    inkOnBg: contrast(p.roles.ink, p.roles.bg),
    subOnBg: contrast(p.roles.sub, p.roles.bg),
    accOnBg: contrast(p.roles.acc, p.roles.bg),
    inkOnSurface: contrast(p.roles.ink, p.roles.surface),
  },
  license: '自建（可自由使用）',
}));

export const paletteById = (id) => PALETTES.find((p) => p.id === id) || null;

/* ------------------------------------------------------------------ 字体 */

/**
 * 字体是"能不能用"问题，不是审美问题：
 * - system：Windows 自带，本地放映安全；但嵌入 pptx 受系统许可限制，默认不嵌入，只声明字体名；
 * - open：OFL/Apache，允许嵌入；
 * - commercial：方正/汉仪等需授权，只写规则里"可用"，不打包。
 * 每套组合给 标题 / 正文 / 数字 三档，并给失败回退链，避免客户机器上没有字体就整页崩。
 */
export const FONT_STACKS = [
  { id: 'gov-serif', name: '政务衬线', title: '"Source Han Serif SC","Noto Serif SC",SimSun,serif', body: '"Microsoft YaHei","PingFang SC",sans-serif', num: 'Georgia,"Times New Roman",serif', license: 'system+open', mood: '庄重 / 报告', use: ['cover', 'section', 'closing'] },
  { id: 'tech-sans', name: '科技无衬线', title: '"Microsoft YaHei","PingFang SC",sans-serif', body: '"Microsoft YaHei","PingFang SC",sans-serif', num: '"JetBrains Mono",Consolas,monospace', license: 'system+open', mood: '冷静 / 数据', use: ['data', 'content'] },
  { id: 'ink-serif', name: '水墨宋', title: 'STZhongsong,SimSun,"Songti SC",serif', body: '"Microsoft YaHei",sans-serif', num: 'Consolas,monospace', license: 'system', mood: '东方 / 文雅', use: ['cover', 'section'] },
  { id: 'edu-round', name: '教学圆黑', title: '"Microsoft YaHei","PingFang SC",sans-serif', body: '"Microsoft YaHei",sans-serif', num: 'Verdana,sans-serif', license: 'system', mood: '亲和 / 课件', use: ['content', 'cover'] },
  { id: 'pop-heavy', name: '促销特粗', title: '"Microsoft YaHei",Impact,sans-serif', body: '"Microsoft YaHei",sans-serif', num: 'Impact,sans-serif', license: 'system', mood: '喊话 / 大促', use: ['cover'] },
];

/** 本机字体探测：只回答"有没有"，不复制字体文件。 */
export function scanFonts(fs, dir = process.env.WINDIR ? process.env.WINDIR + '\\Fonts' : 'C:\\Windows\\Fonts') {
  const want = {
    'msyh.ttc': 'Microsoft YaHei',
    'msyhbd.ttc': 'Microsoft YaHei Bold',
    'simsun.ttc': 'SimSun',
    'simhei.ttf': 'SimHei',
    'simkai.ttf': 'KaiTi',
    'simfang.ttf': 'FangSong',
    'STZHONGS.TTF': 'STZhongsong',
    'Deng.ttf': 'DengXian',
    'SourceHanSansSC-Regular.otf': 'Source Han Sans SC',
    'SourceHanSerifSC-Regular.otf': 'Source Han Serif SC',
  };
  let names = [];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return { dir, found: [], missing: Object.keys(want) };
  }
  const lower = new Map(names.map((n) => [n.toLowerCase(), n]));
  const found = [];
  const missing = [];
  for (const [file, family] of Object.entries(want)) {
    if (lower.has(file.toLowerCase())) found.push({ file, family });
    else missing.push(file);
  }
  return { dir, found, missing };
}

/* ------------------------------------------------------------------ 图表 */

/**
 * renderer 字段是诚实的：null = 目前没有渲染器，只能进设计脚本做计划，不能直接出图。
 * 不写 null 就会让上游以为"选了这个模板就能出图"，最后交付一张假图。
 */
export const CHART_TEMPLATES = [
  { id: 'kpi-row', name: '三指标横排', when: '一页只讲三个数，且三个数同量级', data: { metrics: '3' }, renderer: 'v3-dataPage', rule: ['CHT-KPI'] },
  { id: 'bar-column', name: '七柱对比', when: '离散类别比大小，类别 ≤7', data: { series: 1, points: '3-7' }, renderer: 'v3-dataPage', rule: ['CHT-BAR'] },
  { id: 'donut', name: '环形占比', when: '一个整体被切分，且 ≤4 块', data: { points: '2-4' }, renderer: null, rule: ['CHT-DONUT'] },
  { id: 'line-trend', name: '趋势折线', when: '连续时间，强调变化方向', data: { points: '6-24' }, renderer: null, rule: ['CHT-LINE'] },
  { id: 'waterfall', name: '瀑布拆解', when: '解释"从 A 到 B 差在哪几项"', data: { points: '4-8' }, renderer: null, rule: ['CHT-WATERFALL'] },
  { id: 'timeline', name: '圆点时间轴', when: '阶段演进，每点一句话', data: { points: '3-6' }, renderer: 'wfstyle-timeline', rule: ['CHT-TIMELINE'] },
  { id: 'matrix-2x2', name: '四象限', when: '两个维度做取舍', data: { quadrants: 4 }, renderer: null, rule: ['CHT-MATRIX'] },
  { id: 'layered-stack', name: '分层堆叠', when: '架构分层、能力分层', data: { layers: '3-6' }, renderer: 'wfstyle-content', rule: ['CHT-STACK'] },
];

/* ------------------------------------------------------------------ 动效 / 切换 */

/** 入场动效：duration 单位 ms，delay 指同层第一个元素的基础延迟。 */
export const MOTION_PRESETS = [
  { id: 'bg-fade', slot: 'background', effect: 'fade', duration: [520, 760], note: '满版图不能飞入，只做淡入' },
  { id: 'bg-breathe', slot: 'background', effect: 'zoom-slow', duration: [2600, 3600], note: '100%→102.5%，代替镜头推进' },
  { id: 'title-wipe', slot: 'title', effect: 'wipe-left', duration: [460, 640], delay: 140, note: '标题从左侧擦出，和光扫方向一致' },
  { id: 'sub-rise', slot: 'subtitle', effect: 'rise', duration: [420, 560], delay: 300 },
  { id: 'body-stagger', slot: 'body', effect: 'rise', duration: [380, 520], delay: 380, step: 105, cap: 1150, note: '逐行错峰，总时长封顶 1.6s' },
  { id: 'media-zoom', slot: 'media', effect: 'zoom', duration: [520, 700], delay: 260 },
  { id: 'chip-pop', slot: 'badge', effect: 'fade', duration: [280, 380], delay: 520 },
];

export const TRANSITIONS = [
  { id: 'fade', name: '淡入', when: '默认；同章节内页', dur: 650 },
  { id: 'push', name: '推入', when: '章节之间，表示"翻篇"', dur: 700 },
  { id: 'wipe', name: '擦除', when: '与光扫母题呼应（封面/章节）', dur: 700 },
  { id: 'cover', name: '覆盖', when: '强调"新的结论压过旧的"', dur: 700 },
  { id: 'split', name: '拆分', when: '前后对比页', dur: 650 },
  { id: 'zoom', name: '缩放', when: '从全局进入细节（数据页）', dur: 650 },
];

/* ------------------------------------------------------------------ 图标 / 图片槽位 */

export const ICON_SETS = [
  { id: 'lucide', name: 'Lucide', style: '线性 / 1.5px', license: 'MIT', url: 'https://api.iconify.design/lucide', best: ['界面', '流程', '通用'] },
  { id: 'tabler', name: 'Tabler', style: '线性 / 描边统一', license: 'MIT', url: 'https://api.iconify.design/tabler', best: ['后台', '系统', '安全'] },
  { id: 'ph', name: 'Phosphor', style: '多字重线性/填充', license: 'MIT', url: 'https://api.iconify.design/ph', best: ['叙事', '章节', '大图标'] },
  { id: 'material-symbols', name: 'Material Symbols', style: '实心/圆角', license: 'Apache-2.0', url: 'https://api.iconify.design/material-symbols', best: ['政务', '通用语义'] },
  { id: 'carbon', name: 'Carbon', style: 'IBM 企业风', license: 'Apache-2.0', url: 'https://api.iconify.design/carbon', best: ['数据', '云', '企业架构'] },
];

/**
 * 图片槽位 = 版式里"这块图要干什么"，不是"图里有什么"。
 * 语义检索常错（熊猫、外国警车），所以槽位先定，再用题材/风格标签收窄，最后人工钉选。
 */
export const IMAGE_SLOTS = [
  { id: 'cover-hero', name: '封面主图', ratio: [1.6, 2.0], minW: 1600, providers: ['pexafy', 'pixabay'], need: ['有主体', '左侧可压字'] },
  { id: 'plate-evidence', name: '论据图版', ratio: [1.4, 1.9], minW: 1200, providers: ['pexafy', 'pixabay'], need: ['可读出场景', '不抢文字'] },
  { id: 'band-strip', name: '撕纸画带', ratio: [2.4, 4.0], minW: 1600, providers: ['pexafy', 'pixabay'], need: ['横向延展', '下缘有细节'] },
  { id: 'texture', name: '纸/材质底纹', ratio: [1.2, 2.2], minW: 1000, providers: ['pexafy', 'pixabay'], need: ['低对比', '可平铺或大面积'] },
  { id: 'portrait', name: '人物/岗位', ratio: [0.7, 1.0], minW: 1000, providers: ['pexafy'], need: ['授权明确', '无品牌 logo'] },
  { id: 'city-cn', name: '中国城市语境', ratio: [1.6, 1.9], minW: 1600, providers: ['pexafy'], need: ['可辨识中国场景'] },
];

export const TEXTURES = [
  { id: 'paper', name: '宣纸纤维', renderer: 'atelier.paperPage' },
  { id: 'grid', name: '工程网格', renderer: 'atelier.softGrid' },
  { id: 'halftone', name: '半调网点', renderer: 'atelier.halftoneField' },
  { id: 'torn', name: '手撕纸边', renderer: 'atelier.tornBlock' },
  { id: 'radiate', name: '放射线', renderer: 'atelier.radiateStreaks' },
];

export const CATALOG_STATS = () => ({
  palettes: PALETTES.length,
  fonts: FONT_STACKS.length,
  charts: CHART_TEMPLATES.length,
  chartsRenderable: CHART_TEMPLATES.filter((c) => c.renderer).length,
  motions: MOTION_PRESETS.length,
  transitions: TRANSITIONS.length,
  icons: ICON_SETS.length,
  imageSlots: IMAGE_SLOTS.length,
  textures: TEXTURES.length,
});
