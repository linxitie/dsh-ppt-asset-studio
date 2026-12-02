// mindset.js — 把判断卡 / 硬闸 / 阶段卡接到生成器上。
// 设计约束：生成路径不能依赖 KB 索引是否已重建；这里只用 knowledge.js 的
// DESIGN_MINDSET 常量做默认值，KB 表是它的可读镜像，不是运行时唯一来源。
import { DESIGN_MINDSET } from './knowledge.js';

const GATE_META = {
  'GATE-01': { name: '素材许可与溯源', hint: '外部图片/图标必须有 credit；license 不明时只提示复核，不冒充已授权。' },
  'GATE-02': { name: '对比度与几何完整', hint: '正文对比度 < 4.5:1 或元素贴底/越界属可阻断项。' },
  'GATE-03': { name: '数据与坐标诚实', hint: '数据页的数值必须有来源或明确标“示意”；坐标轴不得截断误导。' },
  'GATE-04': { name: '图元可编辑与文件可重开', hint: '文字应是真文本，图形应是矢量/原生形状；导出文件必须能重开。' },
  'GATE-05': { name: '无编造 URL / 来源', hint: '生成文案里不得出现未核实的链接、DOI 或机构出处。' },
};

const HARD_PATTERNS = [
  ['GATE-01', /^(license|credit|material)\./i],
  ['GATE-02', /^(contrast\.wcag|margin\.bottom|geometry\.|bounds\.)/i],
  ['GATE-03', /^(data\.|chart\.(lie|axis)|axis\.)/i],
  ['GATE-04', /^(edit\.|pptx\.|font\.missing)/i],
  ['GATE-05', /^(url\.|source\.fake|cite\.fake)/i],
];

const STAGE_TITLE = {
  'STG-00': '需求理解', 'STG-01': '受众', 'STG-02': '结构化', 'STG-03': '叙事',
  'STG-04': '风格', 'STG-05': '版式', 'STG-06': '素材', 'STG-07': '图文图表',
  'STG-08': '校验', 'STG-09': '回灌',
};

export function gateOfIssue(issue = {}) {
  const code = String(issue.code || '');
  for (const [gate, re] of HARD_PATTERNS) if (re.test(code)) return gate;
  return 'SOFT';
}

function issueCount(issues, gate) {
  return issues.filter((i) => gateOfIssue(i) === gate);
}

function pageList(plan, deck) {
  if (deck && Array.isArray(deck.pages)) return deck.pages;
  if (plan && Array.isArray(plan.pages)) return plan.pages;
  return [];
}

function photoAssets(plan, deck) {
  const out = [];
  for (const p of pageList(plan, deck)) {
    if (p.background && p.background.href) out.push({ page: p.role || p.no, ...p.background });
    if (p.photo && p.photo.href) out.push({ page: p.role || p.no, ...p.photo });
  }
  const top = deck && deck.photo;
  if (top && top.ok && Array.isArray(top.photos)) for (const ph of top.photos) out.push({ page: 'cover', ...ph });
  return out;
}

function collectText(plan, deck) {
  const parts = [];
  for (const p of pageList(plan, deck)) {
    for (const b of p.blocks || []) if (typeof b.text === 'string') parts.push(b.text);
    for (const t of p.texts || []) if (typeof t.text === 'string') parts.push(t.text);
  }
  return parts.join('\n');
}

function checkById(checks, id) {
  return (checks || []).find((c) => c && c.id === id);
}

function stageSet({ plan, deck, audit, exportInfo }) {
  const used = new Set(['STG-00', 'STG-02', 'STG-03', 'STG-04', 'STG-05']);
  if (plan || deck) used.add('STG-01');
  if (photoAssets(plan, deck).length) used.add('STG-06');
  if (pageList(plan, deck).some((p) => p.type === 'data' || p.layout === 'data' || p.role === 'data' || p.role === '3d')) used.add('STG-07');
  if (audit) used.add('STG-08');
  if (exportInfo) used.add('STG-09');
  return DESIGN_MINDSET.stageIds.filter((id) => used.has(id)).map((id) => ({ id, title: STAGE_TITLE[id], status: 'used' }));
}

function l3Verdict(plan) {
  const pages = plan && Array.isArray(plan.pages) ? plan.pages : [];
  const content = pages.filter((p) => ['content3', 'data'].includes(p.layout));
  if (!content.length) return 'pass';
  const withConclusion = content.filter((p) => (p.blocks || []).some((b) => b.role === 'conclusion')).length;
  return withConclusion / content.length >= 0.8 ? 'pass' : 'warn';
}

export function gateReport({ brief = '', plan = null, deck = null, audit = null, checks = null, exportInfo = null } = {}) {
  const issues = (audit && Array.isArray(audit.issues)) ? audit.issues : [];
  const pages = pageList(plan, deck);
  const assets = photoAssets(plan, deck);
  const gates = [];

  // GATE-01：有实际外部素材时，credit 必须有；license 不明只判 review。
  {
    const missingCredit = assets.filter((a) => !a.credit);
    const missingLicense = assets.filter((a) => a.credit && !a.license);
    let status = 'pass', detail = '本册未使用外部素材';
    if (missingCredit.length) { status = 'fail'; detail = missingCredit.length + ' 张外部素材缺少 credit'; }
    else if (missingLicense.length) { status = 'review'; detail = missingLicense.length + ' 张素材有 credit 但未标 license，需人工核许可'; }
    else if (assets.length) { detail = assets.length + ' 张外部素材均带 credit/license'; }
    gates.push({ id: 'GATE-01', name: GATE_META['GATE-01'].name, status, detail, evidence: assets.slice(0, 3).map((a) => a.credit || '(no credit)') });
  }

  // GATE-02：审计里只有 error 级对比度/贴底才算阻断；warn 只提示复核。
  {
    const hits = issueCount(issues, 'GATE-02');
    const hard = hits.filter((i) => i.level === 'error');
    const lowContrast = checkById(checks, 'COL-03');
    let status = 'pass', detail = '对比度与边界检查通过';
    if (hard.length || (lowContrast && lowContrast.ok === false)) { status = 'fail'; detail = (hard[0] && hard[0].msg) || (lowContrast && lowContrast.detail) || '对比度/边界未达标'; }
    else if (!audit) { status = 'review'; detail = '仅核对了正文对比度，边界/贴底未做渲染审计'; }
    else if (hits.length) { status = 'review'; detail = hits[0].msg; }
    gates.push({ id: 'GATE-02', name: GATE_META['GATE-02'].name, status, detail });
  }

  // GATE-03：数据页没有来源字段时只判 review；明确的数据错误才 fail。
  {
    const hits = issueCount(issues, 'GATE-03');
    const dataPages = pages.filter((p) => p.type === 'data' || p.layout === 'data' || p.role === 'data');
    const noSource = dataPages.filter((p) => !p.source && !p.dataSource && !p.note && !p.dataNote);
    let status = 'pass', detail = '未发现无来源数据';
    if (hits.some((i) => i.level === 'error')) { status = 'fail'; detail = hits.find((i) => i.level === 'error').msg; }
    else if (noSource.length) { status = 'review'; detail = noSource.length + ' 个数据页未标来源，导出前请确认数值或标“示意”'; }
    gates.push({ id: 'GATE-03', name: GATE_META['GATE-03'].name, status, detail });
  }

  // GATE-04：只有真的重开并读回页数才算 pass。
  // “脚本退出码 0”“文件存在”都不等于能重开，避免把未验证的包说成已验证。
  {
    const hits = issueCount(issues, 'GATE-04').filter((i) => i.level === 'error');
    const exported = exportInfo && (exportInfo.path || exportInfo.ok) && (exportInfo.pages || 0) > 0;
    const reopened = exportInfo && exportInfo.verified === true;
    let status = 'pass', detail = '图元为矢量/真文本，导出文件已重开核验';
    if (hits.length) { status = 'fail'; detail = hits[0].msg; }
    else if (!exported) { status = 'review'; detail = '尚未导出，无法核对“可编辑/可重开”；plan 阶段不阻断'; }
    else if (!reopened) { status = 'review'; detail = '文件已生成，但未取得重开核验结果，导出前请人工打开确认'; }
    else {
      const v = exportInfo.verify || {};
      detail = '导出文件已重开核验：' + (v.slides ?? exportInfo.pages) + ' 页 / ' + (v.shapes ?? '?') + ' 个形状';
    }
    gates.push({ id: 'GATE-04', name: GATE_META['GATE-04'].name, status, detail });
  }

  // GATE-05：只扫生成文案，不扫 SVG 命名空间里的合法 URL。
  {
    const text = collectText(plan, deck);
    const found = text.match(/https?:\/\/\S+|www\.\S+/gi) || [];
    gates.push({
      id: 'GATE-05', name: GATE_META['GATE-05'].name,
      status: found.length ? 'fail' : 'pass',
      detail: found.length ? '生成文案出现未核实链接：' + found.slice(0, 3).join(' / ') : '生成文案未发现编造链接',
    });
  }

  const soft = issues
    .filter((i) => gateOfIssue(i) === 'SOFT')
    .map((i) => ({
      code: i.code, page: i.page, level: i.level, msg: i.msg,
      suggestion: i.fix || '按判断卡复核',
      waiver: { reason: '保留设计意图时需要说明', compensation: i.fix || '人工复核', evidence_level: 'B' },
    }));

  const blocked = gates.filter((g) => g.status === 'fail');
  const errors = issues.filter((i) => i.level === 'error').length;
  const warn = issues.filter((i) => i.level === 'warn').length;
  const verdict = blocked.length ? 'blocked' : (audit && (audit.score < 78 || errors) ? 'revise' : 'pass');
  const decision = {
    L0: blocked.length ? 'blocked' : 'pass',
    L1: pages.length >= 3 ? 'pass' : 'review',
    L2: audit ? (errors ? 'warn' : 'pass') : 'review',
    L3: l3Verdict(plan),
    L4: (plan && plan.topic) || brief ? 'pass' : 'review',
  };

  return {
    ok: blocked.length === 0,
    verdict,
    brief: String(brief || '').slice(0, 160),
    decisionOrder: DESIGN_MINDSET.decisionOrder,
    contextBudget: DESIGN_MINDSET.contextBudget,
    deliveryContract: DESIGN_MINDSET.deliveryContract,
    hardGateIds: DESIGN_MINDSET.hardGates,
    gates,
    soft,
    softCount: soft.length,
    errorCount: errors,
    warnCount: warn,
    stages: stageSet({ plan, deck, audit, exportInfo }),
    decision,
    canExport: blocked.length === 0,
  };
}

export function gateSummary(report) {
  if (!report) return '';
  return report.gates.map((g) => g.id + ' ' + (g.status === 'pass' ? 'PASS' : g.status === 'fail' ? 'FAIL' : 'REVIEW') + ' ' + g.detail).join('\n');
}
