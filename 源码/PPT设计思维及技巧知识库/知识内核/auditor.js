// 设计审计：把"亲密/对比/对齐/重复"变成可计算的检查，给出可执行的修法。
import { RULES, GRID } from './knowledge.js';
import { gateOfIssue } from './mindset.js';

const W = 1920, H = 1080, M = GRID.margin;

function hexToRgb(h) {
  const s = String(h).replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}
function lum(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
const snap = v => Math.round(v / GRID.unit) * GRID.unit;

// 卡片内部的编号/正文是"组内元素"，不参与页面级对齐与强调色预算
const INNER = new Set(['index', 'cardTitle', 'cardBody', 'caption', 'metricLabel']);
function blocksOf(page) {
  return (page.blocks || []).filter(b => (b.kind === 'text' || b.kind === 'chart'));
}

export function auditPage(page, tokens = {}) {
  const issues = [];
  const scale = (tokens.type && tokens.type.scale) || { display: 96, h1: 48, h2: 32, h3: 22, body: 15 };
  const pal = tokens.palette || { bg: '#0B1B34', ink: '#F5F9FF', sub: '#9FC4E4' };
  const bs = blocksOf(page);

  // 1) 越界 / 出血
  for (const b of bs) {
    if (b.kind === 'text') {
      if (b.x < M - 8) issues.push({ code: 'margin.left', level: 'warn', page: page.no, msg: '左边缘越出边距：' + b.role, fix: '对齐到 x=' + M });
      if (b.x + b.w > W - M + 8) issues.push({ code: 'margin.right', level: 'warn', page: page.no, msg: '右边缘越界：' + b.role, fix: '宽度收到 ' + (W - 2 * M) + ' 以内' });
      if (b.y < 120) issues.push({ code: 'margin.top', level: 'warn', page: page.no, msg: '顶部太挤：' + b.role, fix: '页眉基线 y=240 起' });
      if (b.y > H - 60) issues.push({ code: 'margin.bottom', level: 'error', page: page.no, msg: '贴底：' + b.role, fix: '底部留 ≥ 72' });
    }
  }

  // 2) 对齐：左边缘聚类
  const xs = [...new Set(bs.filter(b => b.kind === 'text' && b.size >= 14 && !INNER.has(b.role)).map(b => snap(b.x)))];
  if (xs.length > 3) {
    issues.push({ code: 'align.edges', level: 'warn', page: page.no, msg: '左边缘有 ' + xs.length + ' 种 x 值（' + xs.slice(0, 6).join(', ') + '）', fix: '并到 3 条以内的对齐线：边距 / 内容左栏 / 次级缩进' });
  }
  const offGrid = xs.filter(x => (x - M) % GRID.unit !== 0);
  if (offGrid.length) issues.push({ code: 'align.grid', level: 'info', page: page.no, msg: '部分左边缘不在 8px 基线栅格上：' + offGrid.join(', '), fix: '统一 snap 到 8 的倍数' });

  // 3) 亲密：相邻块间距
  const col = bs.filter(b => b.kind === 'text').sort((a, b) => a.y - b.y);
  const gaps = [];
  for (let i = 1; i < col.length; i++) {
    const g = col[i].y - (col[i - 1].y + col[i - 1].size * 1.4);
    if (g > 0) gaps.push(+g.toFixed(0));
  }
  const uniq = [...new Set(gaps)];
  if (uniq.length > 4) issues.push({ code: 'proximity.rhythm', level: 'info', page: page.no, msg: '纵向出现 ' + uniq.length + ' 种间距', fix: '收敛到 8/24/48/72 四档（组内/组间/节/章）' });

  // 4) 对比：字号层级 + 明度差
  const title = bs.find(b => b.role === 'title' || b.role === 'closing');
  const bodySize = scale.body;
  if (title && title.size / bodySize < RULES.contrast.minFontRatio) {
    issues.push({ code: 'contrast.type', level: 'warn', page: page.no, msg: '主标题/正文 = ' + (title.size / bodySize).toFixed(2) + '，低于 1.6', fix: '标题 ≥ ' + Math.ceil(bodySize * 1.6) + '，或正文降到 13' });
  }
  const cr = contrast(pal.bg, pal.ink);
  if (cr < 4.5) issues.push({ code: 'contrast.wcag', level: 'error', page: page.no, msg: '正文与背景对比 ' + cr.toFixed(1) + ':1 < 4.5', fix: '加深背景或提高文字亮度' });
  // 强调色预算：高亮色只能给"结构位"（眉标/编号/指标），正文一旦用高亮就是滥用
  const ACCENT_OK = new Set(['eyebrow', 'index', 'metric']);
  const badAccent = bs.filter(b => b.color === 'hi' && !ACCENT_OK.has(b.role));
  if (badAccent.length) issues.push({ code: 'contrast.accent', level: 'warn', page: page.no,
    msg: '正文/标题使用了强调色：' + badAccent.map(b => b.role).join(','), fix: '正文回到 82–94% 白，强调色只给眉标/编号/指标' });

  // 5) 重复：字号 / 颜色档位
  const sizes = [...new Set(bs.filter(b => b.kind === 'text').map(b => b.size))];
  if (sizes.length > 6) issues.push({ code: 'repeat.sizes', level: 'warn', page: page.no, msg: '字号 ' + sizes.length + ' 档：' + sizes.join('/'), fix: '收到 5–6 档（display/h1/h2/h3/body/caption）' });

  // 6) 密度
  const chars = bs.filter(b => b.kind === 'text').reduce((n, b) => n + String(b.text || '').length, 0);
  const dens = (page.density || tokens.density || 'medium');
  const cap = dens === 'low' ? 120 : dens === 'high' ? 420 : 260;
  if (chars > cap) issues.push({ code: 'density.text', level: 'warn', page: page.no, msg: '单页 ' + chars + ' 字，超过 ' + dens + ' 档上限 ' + cap, fix: '砍到 3 条要点，其余进备注' });

  // 7) 元素覆盖：该有图/图表的页
  const visualPages = { context: 'image', data: 'chart', proof: 'chart' };
  const need = visualPages[page.type];
  if (need && !(page.blocks || []).some(b => b.kind === need || (need === 'image' && b.role === 'hero'))) {
    issues.push({ code: 'element.missing', level: 'info', page: page.no, msg: page.type + ' 页缺少 ' + need, fix: '用实拍图/图表支撑观点，避免空口' });
  }

  for (const i of issues) i.gate = gateOfIssue(i);
  return issues;
}

export function auditDeck(plan) {
  const pages = plan.pages || [];
  const tokens = plan.tokens || {};
  let issues = [];
  for (const p of pages) issues = issues.concat(auditPage(p, tokens));

  // 跨页一致性
  // 只比较"内容页标题"：封面 display 标题与封底大字不参与跨页一致性
  const titles = pages.map(p => (p.blocks || []).find(b => b.role === 'title' && b.scale === 'h1')).filter(Boolean);
  const ty = [...new Set(titles.map(t => snap(t.y)))];
  const ts = [...new Set(titles.map(t => t.size))];
  if (ty.length > 1) issues.push({ code: 'repeat.titleY', level: 'warn', page: '-', msg: '内容页标题基线有 ' + ty.length + ' 种 y：' + ty.join('/'), fix: '统一 y=240' });
  if (ts.length > 1) issues.push({ code: 'repeat.titleSize', level: 'warn', page: '-', msg: '标题字号不统一：' + ts.join('/'), fix: '内容页统一 46' });

  const withConcl = pages.filter(p => (p.blocks || []).some(b => b.role === 'conclusion')).length;
  const contentPages = pages.filter(p => ['content3', 'data'].includes(p.layout)).length;
  if (contentPages && withConcl / contentPages < 0.8) {
    issues.push({ code: 'repeat.conclusion', level: 'info', page: '-', msg: contentPages + ' 个内容页里只有 ' + withConcl + ' 个有结论条', fix: '内容页一律"一页一结论"' });
  }

  for (const i of issues) i.gate = i.gate || gateOfIssue(i);
  const penalty = issues.reduce((n, i) => n + (i.level === 'error' ? 12 : i.level === 'warn' ? 5 : 1), 0);
  const score = Math.max(0, 100 - penalty);
  return {
    ok: true, score, grade: score >= 90 ? 'A' : score >= 78 ? 'B' : score >= 65 ? 'C' : 'D',
    counts: {
      error: issues.filter(i => i.level === 'error').length,
      warn: issues.filter(i => i.level === 'warn').length,
      info: issues.filter(i => i.level === 'info').length,
      hardGate: issues.filter(i => i.gate && i.gate !== 'SOFT').length,
    },
    issues, pages: pages.length,
  };
}
