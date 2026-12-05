/**
 * 动画规划（PPT整体框架设计层 · 动画层）
 *
 * 只回答四件事：这页要不要动、动哪几层、动多久、为什么不动。
 * 不负责像素；像素由 make-pptx.py 的 p:timing / p:transition 原生写入。
 */
import {
  MOTION_LEVELS, SCENE_RULES, normalizeScene, inferScene,
  EFFECTS, BLACKLIST, TRANSITIONS, NO_ANIMATION, RECIPES,
} from './animationkb.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function roleOf(page) {
  const r = String(page.pageRole || page.role || 'content').toLowerCase();
  if (r === 'cover' || r === 'section' || r === 'closing') return r;
  if (page.chart) return 'data';
  if ((page.metrics || []).length) return 'kpi';
  return r;
}

function isDynamic(page, role) {
  const claim = String(page.claim || page.title || page.assertion || '');
  if (role === 'cover' || role === 'section') return true;
  if (role === 'closing') return false;
  if (page.chart || role === 'data') return true;
  if ((page.metrics || []).length) return true;
  if (page.steps || page.compare || page.timeline) return true;
  if (page.body && /分步|第一步|第二步|流程|路径|演进|从.+到|对比|前后|增长|下降|变化/.test(String(page.body))) return true;
  return /分步|第一步|第二步|流程|路径|演进|从.+到|对比|前后|增长|下降|变化|三步|四步/.test(claim);
}

function transitionFor(role, level, used, allowMorph) {
  if (level === 'none') return null;
  if (allowMorph && role === 'section' && !used.has('morph')) {
    used.add('morph');
    return 'morph';
  }
  if (role === 'section' && level !== 'low' && !used.has('push')) {
    used.add('push');
    return 'push';
  }
  used.add('fade');
  return 'fade';
}

function effectList(page, role, level) {
  const max = MOTION_LEVELS[level].maxEffectsPerPage;
  if (max <= 0) return [];
  const out = [];
  const push = (target, effect, duration, delay, extra = {}) => {
    if (out.length >= max) return;
    out.push({ target, effect, duration, delay, ...extra });
  };

  if (role === 'cover') {
    if (level === 'low') return out;
    push('title', 'wipe', 420, 0);
    const m = (page.metrics || [])[0];
    if (m && m.value && out.length < max) push('match', 'fade', 320, 380, { match: String(m.value) });
    return out;
  }
  if (role === 'section') {
    if (level === 'low') return out;
    push('title', 'wipe', 420, 0);
    return out;
  }
  if (role === 'closing') return out;

  push('title', 'fade', 300, 0);
  if (role === 'data' && page.chart) {
    push('chart', 'wipe', 480, 180);
    return out;
  }
  if (role === 'kpi') {
    const metrics = page.metrics || [];
    for (let i = 0; i < Math.min(2, metrics.length); i++) {
      if (metrics[i] && metrics[i].value) push('match', 'rise', 380, 160 + i * 150, { match: String(metrics[i].value) });
    }
    return out;
  }
  if (role === 'compare' || page.compare) {
    push('body', 'fade', 340, 180);
    return out;
  }
  if (role === 'timeline' || page.timeline) {
    push('body', 'fade', 340, 180);
    return out;
  }
  if (page.steps || /分步|第一步|第二步|流程|路径/.test(String(page.body || ''))) {
    push('body', 'rise', 350, 200);
    return out;
  }
  // 没有分步证据的内容页：只动标题，不逐条蹦字。
  return out;
}

function noAnim(reasonCode, page, role) {
  return {
    animation: null,
    noAnimation: {
      reason_code: reasonCode,
      evidence: reasonCode === 'R-NO-SCENE'
        ? '场景动效上限为 none'
        : reasonCode === 'R-NO-ACCESS'
          ? '无障碍/静态版要求'
          : reasonCode === 'R-NO-DYNAMIC'
            ? '页面没有分步、因果、演进或对比信息'
            : '当前能力或交付环境不满足',
      alternative: reasonCode === 'R-NO-DYNAMIC' ? '整页静态呈现，用版式层级和颜色强调' : '保留静态版',
      static_build_spec: '同一份 pages，不写 page.animation 即可',
      user_visible_statement: '本页不做动画，避免干扰阅读。',
    },
    role,
  };
}

export function decidePage(page, idx, ctx) {
  const role = roleOf(page);
  const level = ctx.level;
  const dynamic = isDynamic(page, role);
  if (ctx.accessibility) return { page: idx + 1, role, ...noAnim('R-NO-ACCESS', page, role) };
  if (level === 'none') return { page: idx + 1, role, ...noAnim('R-NO-SCENE', page, role) };
  if (!dynamic) return { page: idx + 1, role, ...noAnim('R-NO-DYNAMIC', page, role) };

  const transition = transitionFor(role, level, ctx.usedTransitions, ctx.allowMorph);
  const effects = effectList(page, role, level);
  if (!transition && !effects.length) return { page: idx + 1, role, ...noAnim('R-NO-DYNAMIC', page, role) };
  return {
    page: idx + 1,
    role,
    purpose: (RECIPES[role] || RECIPES.content).purpose,
    animation: {
      ...(transition ? { transition } : {}),
      effects,
    },
    why: (RECIPES[role] || RECIPES.content).note,
    noAnimation: null,
  };
}

export function auditAnimation(plan) {
  const issues = [];
  const pages = plan.pagePlans || [];
  const level = plan.motion || 'low';
  const rule = MOTION_LEVELS[level] || MOTION_LEVELS.low;
  const transitionStyles = new Set();
  let animated = 0;
  for (const p of pages) {
    const a = p.animation;
    if (!a) continue;
    animated++;
    if (a.transition) transitionStyles.add(a.transition);
    const effects = a.effects || [];
    if (effects.length > rule.maxEffectsPerPage) {
      issues.push({ level: 'error', page: p.page, code: 'ANI-COUNT', message: '单页动画 ' + effects.length + ' 个，超过 ' + rule.maxEffectsPerPage });
    }
    for (const e of effects) {
      if (BLACKLIST.includes(e.effect)) issues.push({ level: 'error', page: p.page, code: 'ANI-BLACKLIST', message: '黑名单效果 ' + e.effect });
      if (!EFFECTS[e.effect]) issues.push({ level: 'error', page: p.page, code: 'ANI-UNKNOWN', message: '未知效果 ' + e.effect });
      if (e.effect !== 'bgzoom' && (e.duration < 250 || e.duration > 700)) {
        issues.push({ level: 'warn', page: p.page, code: 'ANI-DURATION', message: '时长 ' + e.duration + 'ms 不在 250–700ms' });
      }
    }
    if (effects.filter((e) => e.effect === 'path').length > 1) {
      issues.push({ level: 'error', page: p.page, code: 'ANI-PATH', message: '单页路径移动超过 1 个' });
    }
  }
  if (transitionStyles.size > 2) issues.push({ level: 'error', code: 'ANI-TRANSITION', message: '切换样式 ' + transitionStyles.size + ' 种，超过 2 种' });
  if (pages.length && animated === pages.length) issues.push({ level: 'warn', code: 'ANI-EVERY', message: '每一页都有动画，容易被判成模板罐头' });
  if (pages.length && animated / pages.length > rule.maxAnimatedPagesRatio) {
    issues.push({ level: 'warn', code: 'ANI-RATIO', message: '动画页占比 ' + Math.round(animated / pages.length * 100) + '%，超过场景上限' });
  }
  for (const p of pages) {
    if (!p.animation && !p.noAnimation) issues.push({ level: 'error', page: p.page, code: 'ANI-REASON', message: '没有动画但缺少 no_animation 说明' });
  }
  const errors = issues.filter((i) => i.level === 'error').length;
  const warns = issues.filter((i) => i.level === 'warn').length;
  return { score: clamp(100 - errors * 12 - warns * 4, 0, 100), issues, animatedPages: animated, totalPages: pages.length };
}

export function planAnimation({ topic = '', brief = '', scene = '', pages = [], forceLevel = '', accessibility = false } = {}) {
  const sceneId = scene ? normalizeScene(scene) : inferScene(topic + ' ' + brief);
  const sceneRule = SCENE_RULES[sceneId] || SCENE_RULES['SCN-09'];
  const level = forceLevel && MOTION_LEVELS[forceLevel] ? forceLevel : sceneRule.motion;
  const ctx = {
    level,
    accessibility: accessibility === true,
    usedTransitions: new Set(),
    allowMorph: level === 'medium' || level === 'high',
  };
  const pagePlans = pages.map((p, i) => decidePage(p, i, ctx));
  // 场景比例是硬上限：超了就撤掉优先级最低的 data/kpi/content 页。
  // 不是"每页都要动"，而是"预算内挑最值得动的几页"。
  const cap = Math.floor(pages.length * MOTION_LEVELS[level].maxAnimatedPagesRatio);
  let animated = pagePlans.filter((p) => p.animation).length;
  if (animated > cap) {
    const candidates = pagePlans
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.animation && ['data', 'kpi', 'content'].includes(p.role))
      .reverse();
    for (const { p: pp, i } of candidates) {
      if (animated <= cap) break;
      pagePlans[i] = {
        ...pp,
        animation: null,
        purpose: null,
        noAnimation: {
          reason_code: 'R-NO-BUDGET',
          evidence: '动画页 ' + animated + '/' + pages.length + '，超过场景上限 ' + Math.round(MOTION_LEVELS[level].maxAnimatedPagesRatio * 100) + '%',
          alternative: '保留静态页，用版式层级和颜色强调',
          static_build_spec: '不写 page.animation',
          user_visible_statement: '本页不做动画，让节奏停一下。',
        },
      };
      animated--;
    }
  }
  const plan = {
    ok: true,
    topic: topic || '未命名演示',
    scene: sceneId,
    sceneName: sceneRule.name,
    motion: level,
    motionLabel: MOTION_LEVELS[level].label,
    accessibility: accessibility === true,
    principles: [
      '切换层与元素动画层分开计数：切换不占 max_per_page',
      '删掉动画信息不受损 -> 不加',
      '一册切换不超过 2 种；同类动作时长一致',
      '文字不逐字、不弹跳、不旋转；不使用 3D 翻页',
    ],
    pagePlans,
    gates: {
      AG0: pagePlans.some((p) => p.animation) ? 'pass' : 'fail',
      AG1: level === 'none' ? 'fail' : 'pass',
      AG2: 'pass',
      AG3: pagePlans.every((p) => p.animation ? !!p.purpose : !!p.noAnimation) ? 'pass' : 'fail',
      AG4: 'see_audit',
      AG5: accessibility ? 'fail' : 'pass',
    },
    noAnimationPolicy: {
      reason_codes: Object.keys(NO_ANIMATION),
      required_fields: ['reason_code', 'evidence', 'alternative', 'static_build_spec', 'user_visible_statement'],
    },
  };
  plan.audit = auditAnimation(plan);
  return plan;
}

export function attachAnimation(pages, plan) {
  return pages.map((p, i) => {
    const a = plan.pagePlans[i] && plan.pagePlans[i].animation;
    return a ? { ...p, animation: a } : p;
  });
}

export function animationMarkdown(plan) {
  const L = [];
  L.push('# 动画方案 · ' + plan.topic);
  L.push('');
  L.push('- 场景：' + plan.sceneName + '（' + plan.scene + '）');
  L.push('- 动效等级：' + plan.motionLabel + '（' + plan.motion + '）');
  L.push('- 评分：' + plan.audit.score + ' / 100，动画页 ' + plan.audit.animatedPages + '/' + plan.audit.totalPages);
  L.push('');
  L.push('| 页 | 角色 | 切换 | 元素动画 | 目的 | 不动的理由 |');
  L.push('| --- | --- | --- | --- | --- | --- |');
  for (const p of plan.pagePlans) {
    const a = p.animation || {};
    const fx = (a.effects || []).map((e) => EFFECTS[e.effect]?.label + (e.match ? '(' + e.match + ')' : '') + ' ' + e.duration + 'ms').join('；') || '—';
    L.push('| ' + p.page + ' | ' + p.role + ' | ' + (a.transition || '—') + ' | ' + fx + ' | ' + (p.purpose || '—') + ' | ' + (p.noAnimation ? p.noAnimation.reason_code : '—') + ' |');
  }
  L.push('');
  L.push('## 原则');
  for (const x of plan.principles) L.push('- ' + x);
  if (plan.audit.issues.length) {
    L.push('');
    L.push('## 审计');
    for (const i of plan.audit.issues) L.push('- [' + i.level + '] ' + i.code + '：' + i.message);
  }
  return L.join('\n');
}
