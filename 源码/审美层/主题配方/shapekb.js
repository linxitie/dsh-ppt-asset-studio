/**
 * 形状元素判断层（审美层 · 主题配方）
 *
 * 只做「知识 + 纯函数」：不读文件、不联网、不渲染。
 * 为什么单独成层：形状选择和图片选择是两套判断——图片先问"有没有真实证据"，
 * 形状先问"这个关系该不该用图形承载、承载到什么程度"。
 *
 * 规则来源：dsh-ppt-shape-design-kb.md（Shape Design KB v1.0）。
 * 所有阈值都是 SOFT 默认值；只有许可、对比度与几何、输出格式、
 * 可编辑与信息归属、数据诚实五类能阻断导出。
 */

export const SHAPE_ROLES = {
  structural: {
    name: '结构',
    priority: 1,
    when: '页面在分区、连接、指向、承载文本，或关系本身就是内容',
    caps: { perPage: 6 },
  },
  emphasis: {
    name: '强调',
    priority: 2,
    when: '页内只有一个关键实体，且周围至少有 2 个并列项可被压暗',
    caps: { perPage: 1 },
    pageRoles: ['cover', 'content', 'data'],
    requires: ['unique_key_entity', 'gte_2_parallel'],
  },
  enrichment: {
    name: '信息增强',
    priority: 3,
    when: '文本覆盖率低，断言是并列/构成/枚举，形状本身必须携带信息',
    caps: { perPage: 4 },
    pageRoles: ['content', 'data', 'section'],
  },
  creative: {
    name: '创意',
    priority: 4,
    when: '封面/章节/过渡/结尾，允许一个破格母题；高 stakes 或打印件应降级',
    caps: { perPage: 1 },
    pageRoles: ['cover', 'section', 'transition', 'closing'],
    requires: ['creative_intent'],
  },
};

export const SHAPE_FAMILIES = {
  'SH-01': { name: '分区 / 容器块', invariant: 'partition', use: '卡片、色块、栏位；承载并列与分组', auto: true },
  'SH-02': { name: '连接与箭头', invariant: 'connect', use: '方向、依赖、因果；连接线必须绑定端点', auto: true },
  'SH-03': { name: '标注气泡', invariant: 'annotate', use: '解释一个局部，不替代正文', auto: true },
  'SH-04': { name: '符号图标', invariant: 'symbol', use: '同库、2px/24 网格、必须配文字标签', auto: true },
  'SH-05': { name: '强调圈定', invariant: 'emphasis', use: '只用色差/尺寸/圈定/指向，一页一个', auto: true },
  'SH-06': { name: '流程 / 结构节点', invariant: 'node', use: '圆角矩形=起止、矩形=步骤、菱形=决策', auto: true },
  'SH-07': { name: '装饰纹样', invariant: 'decorate', use: '仅非论证页，低透明，靠页边带', auto: true },
  'SH-08': { name: '创意异形', invariant: 'metaphor', use: '布尔/顶点/任意多边形；必须写清本体与喻体', auto: 'partial' },
  'SH-09': { name: '蒙版 / 裁切', invariant: 'mask', use: '把图或内容装进一个非矩形轮廓', auto: true },
  'SH-10': { name: '文本承载形', invariant: 'carry_text', use: '固定容器 + autofit none；先算行高再定高度', auto: true },
};

export const SHAPE_EFFECTS = {
  'FX-01': {
    name: '阴影',
    use: '只表达层级；整篇一种方向，不用纯黑',
    defaults: { blur: 20, distance: 4, opacity: 0.78, color: 'rgba(8,14,24,0.32)' },
    unless: ['页面是纯平面信息图', '阴影会压到相邻卡片的文字'],
  },
  'FX-02': { name: '映像', use: '仅拟物且有反射平面', auto: false },
  'FX-03': { name: '发光', use: '深底、短文本或符号、低强度', defaults: { blur: 18, opacity: 0.45 }, auto: true },
  'FX-04': { name: '柔化边缘', use: '氛围层；与三维互斥', auto: true },
  'FX-05': { name: '棱台', use: '拟物；禁用于数据图形与正文', auto: false },
  'FX-06': { name: '三维旋转', use: '禁文字与数据；文本不随透视', auto: 'partial' },
};

export const SHAPE_OPS = {
  'GO-01': { name: '调节控点', prefer: true, use: '圆角半径、箭头胖瘦、梯形斜率；保留预设形状', auto: true },
  'GO-02': { name: '编辑顶点', use: '改成有机形；必须显式 bbox，失效预设手柄', auto: true },
  'GO-03': { name: '贝塞尔控杆', use: '成对校验，避免尖角回折', auto: true },
  'GO-04': { name: '任意多边形', use: '显式 bbox；曲线另写 custGeom', auto: 'partial' },
  'GO-05': { name: '联合', use: '合并成外轮廓', auto: 'partial' },
  'GO-06': { name: '组合 XOR', use: '做镂空与双色穿插', auto: 'partial' },
  'GO-07': { name: '拆分', use: '把相交部分拆开', auto: 'partial' },
  'GO-08': { name: '相交', use: '只留重叠区', auto: 'partial' },
  'GO-09': { name: '剪除', use: '从主体挖掉一个形状', auto: 'partial' },
};

export const SHAPE_RECIPES = {
  'CR-01': { name: '图片 / 纹理填充', invariant: 'image_fill', ops: ['GO-01'], pageRoles: ['cover', 'section'], precheck: { operandsMin: 1, hasShape: true, noGrouped: true, noLine: true } },
  'CR-02': { name: '图片填充文字', invariant: 'image_in_text', ops: ['GO-08'], pageRoles: ['cover'], precheck: { operandsMin: 2, hasShape: true, noGrouped: true, noLine: true } },
  'CR-03': { name: '镂空文字', invariant: 'text_cutout', ops: ['GO-09'], pageRoles: ['cover', 'section'], precheck: { operandsMin: 2, hasShape: true, noGrouped: true, noLine: true } },
  'CR-04': { name: '拆笔画', invariant: 'stroke_split', ops: ['GO-07'], pageRoles: ['cover'], precheck: { operandsMin: 2, hasShape: true, noGrouped: true, noLine: true }, reversibility: false },
  'CR-05': { name: '异形图片', invariant: 'shaped_image', ops: ['GO-01', 'GO-09'], pageRoles: ['cover', 'content'], precheck: { operandsMin: 2, hasShape: true, noGrouped: true, noLine: true } },
  'CR-06': { name: '跨层穿插', invariant: 'layer_interleave', ops: ['GO-01'], pageRoles: ['cover', 'section', 'content'], precheck: { operandsMin: 2, hasShape: true, noGrouped: true, noLine: true } },
  'CR-07': { name: '数字渐隐', invariant: 'number_fade', ops: ['GO-01'], pageRoles: ['data', 'content'], precheck: { operandsMin: 1, hasShape: true, noGrouped: true, noLine: true } },
  'CR-08': { name: '材质 / 图案填充', invariant: 'material_fill', ops: ['GO-01'], pageRoles: ['cover', 'section', 'closing'], precheck: { operandsMin: 1, hasShape: true, noGrouped: true, noLine: true } },
};

export const SHAPE_GEOMETRY = {
  slide: { width: 13.333, height: 7.5, unit: 'in' },
  safeMargin: 0.5,
  contentBottom: 6.7,
  footerTop: 6.85,
  minimumGap: 0.12,
  padX: 0.1,
  padY: 0.05,
  minFont: 9,
  autofit: 'none',
  effectAllowance: { shadow: 0.04, glow: 0.06, reflection: 0.25, softEdge: 0.05 },
  fixOrder: ['expand_bbox', 'shorten_copy', 'reduce_font'],
};

export const SHAPE_CHECKS = {
  overflow: ['OV-01', 'OV-02', 'OV-03', 'OV-04', 'OV-05', 'OV-06'],
  alignment: ['MA-01', 'MA-02', 'MA-03', 'MA-04', 'MA-05', 'MA-06'],
  drift: ['DR-01', 'DR-02', 'DR-05', 'DR-06', 'DR-07', 'DR-09'],
  softDrift: ['DR-03', 'DR-04', 'DR-08', 'DR-10'],
  hard: ['DR-01', 'DR-02', 'DR-05', 'DR-06', 'DR-07', 'DR-09'],
};

export const SHAPE_SCORING = {
  weights: { role: 0.2, semantic: 0.15, restraint: 0.15, geometry: 0.15, style: 0.15, feasibility: 0.1, traceability: 0.1 },
  adopt: 0.72,
  ab: 0.55,
  veto: ['soft_as_hard', 'creative_without_rationale', 'missing_operand_order', 'bevel_with_soft_edge', 'blip_without_rel', 'auto_bbox_shift', 'font_under_9', 'text_rasterized', 'fabricated_url'],
};

export const SHAPE_LICENSE_FIELDS = ['license_family', 'attribution_required', 'trademark_risk', 'source', 'author', 'retrieved_at', 'original_url'];

export const SHAPE_FALLBACK = ['local_isomorph', 'mask_or_decor', 'container', 'pure_geometry', 'structural'];

export const SHAPE_QUERY_INVARIANTS = ['partition', 'connect', 'enclose', 'metaphor', 'break_frame', 'carry_text', 'mask', 'layer_interleave'];

const RELATION_WORDS = {
  sequence: ['流程', '步骤', '先', '再', '然后', '最后', '阶段', '路径', '链路', 'process', 'step', 'flow', 'pipeline', 'journey'],
  dependency: ['依赖', '前提', '上游', '下游', '输入', '输出', '接口', '依赖关系', 'dependency', 'upstream', 'downstream'],
  cause: ['因为', '所以', '导致', '原因', '结果', '根因', '因果', 'cause', 'because', 'result'],
  hierarchy: ['架构', '分层', '层级', '总体', '体系', '顶层', '金字塔', '组织', 'hierarchy', 'layer', 'architecture'],
  comparison: ['对比', '相比', '左右', '之前', '之后', '优劣', '差异', 'vs', 'compare', 'before', 'after'],
  cycle: ['循环', '闭环', '轮', '迭代', '反馈', '周期', '一圈', '走完一圈', 'cycle', 'loop', 'feedback'],
  composition: ['构成', '组成', '包含', '分为', '三个', '四个', '五个', '部分', 'composition', 'include', 'consist'],
};

function norm(text = '') { return String(text || '').toLowerCase(); }

export function normalizeShapePageRole(role, index = 0) {
  const r = String(role || '').toLowerCase();
  if (['cover', 'section', 'transition', 'content', 'data', 'closing'].includes(r)) return r;
  if (index === 0) return 'cover';
  return 'content';
}

export function inferRelation({ title = '', body = '' } = {}) {
  const t = norm(title + ' ' + body);
  let best = 'composition';
  let score = 0;
  for (const [key, words] of Object.entries(RELATION_WORDS)) {
    const n = words.reduce((acc, w) => acc + (t.includes(norm(w)) ? 1 : 0), 0);
    if (n > score) { score = n; best = key; }
  }
  return best;
}

export function countParallel(body = '') {
  const s = String(body || '');
  const bullets = (s.match(/(^|\n)\s*(?:\d+[.、)]|[-•·])\s*/g) || []).length;
  if (bullets >= 2) return bullets;
  const seps = (s.match(/[、；;]/g) || []).length + 1;
  return Math.max(1, Math.min(6, seps));
}

export function isTextLight({ title = '', body = '' } = {}) {
  const b = String(body || '').replace(/\s+/g, '');
  return b.length <= 46 && countParallel(b) <= 4;
}

/**
 * 一页只回答一个问题：这页该不该有形状，形状承担什么角色。
 * 不返回"画什么"的坐标，只返回角色、族、配方与理由；坐标在 shapeplan.js。
 */
export function decideShapeRole({ pageRole = 'content', title = '', body = '', relation, emphasis = false, creative, stakes = 'normal' } = {}) {
  const role = normalizeShapePageRole(pageRole);
  const rel = relation || inferRelation({ title, body });
  const parallel = countParallel(body);
  const light = isTextLight({ title, body });
  const wantCreative = role === 'cover' || role === 'closing' || role === 'section' || role === 'transition';
  const creativeAllowed = wantCreative && stakes !== 'high' && stakes !== 'print' && creative !== false && (creative === true || role === 'cover' || role === 'closing');

  let shapeRole = 'structural';
  let rationale = '页面需要分区或连接，形状先当骨架';
  if (creativeAllowed && light) {
    shapeRole = 'creative';
    rationale = '非论证页且文本轻，允许一个破格母题来建立记忆点';
  } else if (emphasis && ['cover', 'content', 'data'].includes(role) && parallel >= 2) {
    shapeRole = 'emphasis';
    rationale = '只有一个关键实体，周围有并列项可压暗，强调形状能把视线钉住';
  } else if (['content', 'data', 'section'].includes(role) && light && ['composition', 'comparison', 'sequence'].includes(rel) && parallel >= 2) {
    shapeRole = 'enrichment';
    rationale = '文本覆盖率低且断言是并列/构成，形状可以承载信息而不是只做装饰';
  }

  let family = 'SH-01';
  let recipe = null;
  if (shapeRole === 'creative') {
    family = 'SH-08';
    recipe = 'CR-06';
  } else if (shapeRole === 'emphasis') {
    family = 'SH-05';
  } else if (rel === 'sequence' || rel === 'dependency' || rel === 'cause') {
    family = 'SH-06';
  } else if (rel === 'cycle') {
    family = 'SH-06';
  } else if (rel === 'comparison' || rel === 'hierarchy') {
    family = 'SH-01';
  } else if (rel === 'composition') {
    family = 'SH-01';
  }

  return {
    page_role: role,
    relation: rel,
    parallel,
    text_light: light,
    shape_role: shapeRole,
    shape_family: family,
    recipe,
    effect_level: shapeRole === 'creative' ? 'medium' : shapeRole === 'emphasis' ? 'low' : 'none',
    rationale,
    alternatives: shapeRole === 'creative'
      ? ['改用 SH-01 卡片 + 大留白', '改用 SH-09 异形图片框（有可用图片时）']
      : shapeRole === 'emphasis'
        ? ['只靠字号与颜色强调', '改成 2×2 对比矩阵']
        : ['改成纯文字层级', '改用 SH-09 蒙版承载图片'],
    downgrade: shapeRole === 'creative' ? 'stakes=high / print / 文本超 46 字时降为 structural' : null,
  };
}

export function chooseShapeFamily(roleInfo = {}) {
  return SHAPE_FAMILIES[roleInfo.shape_family] || SHAPE_FAMILIES['SH-01'];
}

export function effectFor(roleInfo = {}, { dark = false } = {}) {
  if (roleInfo.shape_role === 'creative') return dark ? 'FX-03' : 'FX-01';
  if (roleInfo.shape_role === 'emphasis') return 'FX-01';
  return 'none';
}

export function shapeQueries({ title = '', body = '', scene = 'report', roleInfo = {} } = {}) {
  const topic = String(title || body || 'shape').slice(0, 30);
  const invariants = [roleInfo.shape_family === 'SH-06' ? 'connect' : 'partition'];
  if (roleInfo.shape_role === 'creative') invariants.push('metaphor', 'break_frame');
  if (roleInfo.shape_role === 'enrichment') invariants.push('carry_text');
  return {
    invariants,
    local_recipes: [roleInfo.recipe, 'CR-01', 'CR-05'].filter(Boolean),
    en: [
      roleInfo.shape_role === 'creative' ? 'abstract geometric composition' : 'rounded card layout',
      roleInfo.shape_family === 'SH-06' ? 'process flow nodes' : 'information card grid',
      scene === 'police' ? 'command center ui panel' : scene === 'gov' ? 'government report panel' : 'presentation shape system',
    ],
    zh: [topic, '形状', '版式'],
    negative: ['screenshot', 'watermark', 'logo closeup', 'stock template collage'],
  };
}

export function shapeLicense(rec = {}) {
  const fields = {};
  for (const k of SHAPE_LICENSE_FIELDS) fields[k] = rec[k] == null ? '' : rec[k];
  const missing = SHAPE_LICENSE_FIELDS.filter((k) => !fields[k]);
  return { ...fields, complete: missing.length === 0, missing };
}

function forEachShape(shapes = [], fn) {
  for (const s of shapes) {
    fn(s);
    if (Array.isArray(s.children)) forEachShape(s.children, fn);
  }
}

export function geometryAudit(shapes = [], { pageRole = 'content' } = {}) {
  const G = SHAPE_GEOMETRY;
  const issues = [];
  const numeric = (v) => typeof v === 'number' && Number.isFinite(v);
  forEachShape(shapes, (s) => {
    const g = s.geometry || {};
    if (!numeric(g.left) || !numeric(g.top) || !numeric(g.width) || !numeric(g.height)) {
      issues.push({ id: 'OV-01', severity: 'hard', shape: s.id, message: '形状缺少显式 bbox（left/top/width/height）' });
      return;
    }
    const allow = s.effects === 'FX-01' ? G.effectAllowance.shadow : s.effects === 'FX-03' ? G.effectAllowance.glow : 0;
    const bleed = s.role === 'background' || s.bleed === true;
    if (!bleed && (g.left < G.safeMargin - allow || g.top < G.safeMargin - allow || g.left + g.width > G.slide.width - G.safeMargin + allow)) {
      issues.push({ id: 'OV-01', severity: 'hard', shape: s.id, message: '形状超出左右/上安全边距' });
    }
    if (!bleed && g.top + g.height + allow > G.contentBottom + 0.02) {
      issues.push({ id: 'OV-03', severity: 'hard', shape: s.id, message: '形状压到内容底线或页脚' });
    }
    if (g.width <= 0 || g.height <= 0) issues.push({ id: 'OV-01', severity: 'hard', shape: s.id, message: '形状宽高必须大于 0' });
  });
  // 并列对齐：宽度/高度相同才比较；同一行内的间距必须 ≥ minimumGap
  const rows = {};
  forEachShape(shapes, (s) => {
    if (!s.geometry || s.role === 'background') return;
    const key = Math.round((s.geometry.top || 0) * 10);
    (rows[key] = rows[key] || []).push(s);
  });
  for (const row of Object.values(rows)) {
    row.sort((a, b) => (a.geometry.left || 0) - (b.geometry.left || 0));
    for (let i = 1; i < row.length; i++) {
      const gap = (row[i].geometry.left || 0) - (row[i - 1].geometry.left + row[i - 1].geometry.width || 0);
      if (gap >= -0.001 && gap < SHAPE_GEOMETRY.minimumGap) {
        issues.push({ id: 'MA-02', severity: 'soft', shape: row[i].id, message: '并列形状间距小于 0.12in' });
      }
    }
  }
  return { ok: !issues.some((x) => x.severity === 'hard'), issues };
}

export function scoreShapePlan(plan = {}) {
  const role = plan.shape_role || 'structural';
  const roleScore = ['structural', 'emphasis', 'enrichment', 'creative'].includes(role) ? 1 : 0.4;
  const semantic = plan.relation && plan.shape_family ? 0.9 : 0.5;
  const restraint = role === 'creative' || role === 'emphasis' ? 0.82 : 0.95;
  const audit = geometryAudit(plan.shapes || [], { pageRole: plan.page_role });
  const geometry = audit.ok ? 1 : 0.3;
  const style = plan.theme ? 0.92 : 0.7;
  const feasibility = (plan.recipe || role !== 'creative') ? 0.94 : 0.7;
  const traceability = (plan.rationale && plan.source_refs && plan.source_refs.length) ? 1 : 0.6;
  const w = SHAPE_SCORING.weights;
  const score = +(roleScore * w.role + semantic * w.semantic + restraint * w.restraint + geometry * w.geometry + style * w.style + feasibility * w.feasibility + traceability * w.traceability).toFixed(3);
  return {
    score,
    verdict: score >= SHAPE_SCORING.adopt ? 'adopt' : score >= SHAPE_SCORING.ab ? 'ab' : 'fallback',
    breakdown: { role: roleScore, semantic, restraint, geometry, style, feasibility, traceability },
    issues: audit.issues,
  };
}

export function describeShapePlan(plan = {}) {
  const p = plan.pages ? plan : { pages: [plan] };
  return p.pages.map((x, i) =>
    `${String(i + 1).padStart(2, '0')} [${x.page_role}] ${x.assertion || ''} · ${x.shape_role}/${x.shape_family}${x.recipe ? ' · ' + x.recipe : ''}`
  ).join('\n');
}