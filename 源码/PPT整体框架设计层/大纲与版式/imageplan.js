/**
 * imageplan.js — 整册配图计划（整体框架层）。
 *
 * 单页的判断在 imagekb；这里回答"整册怎么排"：
 * - 哪些页必须有图，哪些页必须没有图（数据页/高密度页）；
 * - 连续几张高情绪图要收一下，避免每页都满版；
 * - 同一张图全册最多用 2 次、不能相邻；
 * - 输出可直接交给 imagepool 检索、交给 autoflow/v3 渲染的 image_brief 列表。
 */
import { planImageBrief, describeImagePlan, PAGE_BUDGET } from '../../审美层/主题配方/imagekb.js';

const HIGH_STRENGTH = new Set(['cover', 'section', 'transition', 'closing']);

function asPage(p, i) {
  if (typeof p === 'string') return { index: i + 1, title: p };
  return { ...p, index: p.index ?? i + 1 };
}

function roleOf(page, i, total) {
  if (page.role) return page.role;
  if (i === 0) return 'cover';
  if (i === total - 1 && total > 2) return 'closing';
  // 数据页不靠位置猜：标题里有大数字/比例/时长，就按 data 处理，默认不放照片底。
  const t = String(page.title || '');
  if (/[0-9０-９一二三四五六七八九十百千万亿两点]+\s*(?:亿|万|%|％|分钟|小时|天|倍|项|个)/.test(t) || /^(?:数据|指标|统计|全年|同比|环比|图表)/.test(t)) return 'data';
  return page.role === 'section' || page.role === 'transition' ? page.role : 'content';
}

/**
 * @param {object} opts
 * @param {Array<string|object>} opts.pages 大纲页：字符串或 {role,title,body,tags}
 * @param {string} opts.brief 整册 brief
 * @param {string} opts.scene police/gov/report/...
 * @param {number} opts.maxPhotos 全册照片上限（默认按页数 1/3，至少 2）
 */
export function planDeckImages({ pages = [], brief = '', scene = 'report', maxPhotos } = {}) {
  const total = pages.length;
  const cap = Math.max(2, Math.min(maxPhotos || Math.ceil(total / 3) + 1, total));
  const images = [];
  let highRun = 0;
  let photos = 0;
  for (let i = 0; i < total; i++) {
    const page = asPage(pages[i], i);
    const role = roleOf(page, i, total);
    const b = planImageBrief({ ...page, role, index: i + 1 }, { brief, scene });
    b.sequence = i + 1;
    // 情绪图连续超过 2 页就收：不是不能放，而是让下一张图重新有"被看见"的机会。
    if (HIGH_STRENGTH.has(role) && b.visual_role === 'mood') highRun += 1;
    else highRun = 0;
    if (highRun > 2 && b.need_image) {
      b.need_image = false;
      b.downgrade_reason = '连续 3 页高情绪图，按节奏收一页；改用纯色/渐变或结构图';
      b.alternatives = ['BG-02 渐变', '大数字 + 纯色底'];
    }
    // 照片总量控制：内容页只在有明确实体时放图，且不超过全册上限。
    if (b.need_image && b.visual_role !== 'structure') {
      if (photos >= cap) {
        b.need_image = false;
        b.downgrade_reason = '达到全册照片预算 ' + cap + ' 张；其余页用结构图/纯色/大数字';
      } else photos += 1;
    }
    b.budget = PAGE_BUDGET[role] || PAGE_BUDGET.content;
    b.label = describeImagePlan(b);
    images.push(b);
  }
  const summary = {
    pages: total,
    needImage: images.filter((x) => x.need_image).length,
    photoBudget: cap,
    byRole: images.reduce((a, x) => { a[x.page_role] = (a[x.page_role] || 0) + 1; return a; }, {}),
    structureOnly: images.filter((x) => x.visual_role === 'structure').length,
    rhythm: images.map((x) => x.need_image ? (x.visual_role === 'mood' ? '●' : '○') : '·').join(''),
  };
  return { ok: true, scene, brief, cap, images, summary, notes: [
    '● = 情绪/场景图，○ = 证据图，· = 不放照片（结构/纯色/大数字）',
    '数据页默认不放照片底；证据图必须能追溯到真实照片与许可六字段',
    '同一素材全册最多 2 次且不相邻，由 imagepool 在分配时执行',
  ] };
}

/** 只取需要检索的 brief，避免为不放图的页浪费查询配额。 */
export function searchableBriefs(plan) {
  return (plan?.images || []).filter((b) => b.need_image && b.visual_role !== 'structure' && b.visual_role !== 'decoration');
}

export function planMarkdown(plan) {
  if (!plan?.images) return '';
  const lines = ['| 页 | 页型 | 角色 | 版式 | 检索词 |', '|---|---|---|---|---|'];
  for (const b of plan.images) {
    lines.push('| ' + b.page + ' | ' + b.page_role + ' | ' + b.visual_role + ' | ' + (b.layout_candidates?.[0] || '-') + ' | ' + (b.need_image ? (b.query_plan.en[0] || b.query_plan.zh[0] || '-') : '不放图') + ' |');
  }
  return lines.join('\n');
}
