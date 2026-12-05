/**
 * 动画元素层样张：7 页，原生 p:transition + p:timing，可由 PowerPoint 动画窗格编辑。
 * 用法：node scripts/animation-demo.mjs [scene] [level]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { planChartDeck, planChartPage, CHART_DEMO } from '../源码/PPT整体框架设计层/大纲与版式/chartplan.js';
import { renderChartPage, chartNativeSpec } from '../源码/渲染层/矢量版式/chartlayout.js';
import { renderPng } from '../源码/渲染层/三维与栅格/raster.js';
import { extractText, buildPptx } from '../源码/导出交付层/pptx.js';
import { planAnimation, animationMarkdown } from '../源码/PPT设计思维及技巧知识库/动画层/animationplan.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG = path.resolve(__dirname, '..');
const CWD = path.resolve(PKG, '..', '..');
const scene = process.argv[2] || 'government';
const level = process.argv[3] || 'medium';
const baseDeck = planChartDeck({ ...CHART_DEMO, scene });
const cover = planChartPage({
  pageRole: 'cover',
  kicker: 'MOTION SYSTEM · 2026',
  claim: '动画元素层',
  body: '不是每页都动，只在该动的地方动',
  coverNote: 'MOTION WITH A REASON',
}, { scene });
// 第二张 KPI 换成验收指标，避免和第一张 KPI 内容重复（它同时是“预算已满、保持静态”的示例）。
const acceptance = {
  ...baseDeck.pages[5],
  claim: '验收指标，五项达标',
  body: '指标对得上，下一步才站得住',
  metrics: [
    { value: '5/6', label: '指标达标' },
    { value: '96%', label: '终端覆盖' },
    { value: '18分钟', label: '平均处置' },
  ],
};
// 插入封面后必须重排页码，否则封面与第 1 页都会写 01/N，末页少一个号。
const deckPages = [cover, ...baseDeck.pages.slice(0, 5), acceptance, baseDeck.pages[6]].map((p, i) => ({ ...p, page: i + 1 }));
const deck = { ...baseDeck, pages: deckPages };
const plan = planAnimation({ topic: '动画元素层 · 八页样张', scene, pages: deck.pages, forceLevel: level });
const slug = String(plan.topic).replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-').slice(0, 26) || 'animation-demo';
const outDir = path.join(CWD, '素材样张', '28-动画元素层', slug);
fs.mkdirSync(outDir, { recursive: true });
const pages = [];
for (let i = 0; i < deck.pages.length; i++) {
  const p = deck.pages[i];
  const svg = renderChartPage(p, { native: true, frame: false, total: deck.pages.length });
  const ex = extractText(svg);
  const png = path.join(outDir, 'slide-' + String(i + 1).padStart(2, '0') + '.png');
  await renderPng({ svg: ex.bgSvg, outPath: png, width: 1920, height: 1080, scale: 1 });
  const spec = p.chart ? chartNativeSpec(p) : null;
  const a = plan.pagePlans[i] && plan.pagePlans[i].animation;
  pages.push({ bgPng: png, blocks: ex.blocks, charts: spec ? [spec] : [], ...(a ? { animation: a } : {}) });
}
const out = path.join(outDir, slug + '-动画版.pptx');
const built = await buildPptx({ pages, outPath: out, scriptPath: path.join(PKG, 'scripts', 'make-pptx.py') });
fs.writeFileSync(path.join(outDir, '动画方案.md'), animationMarkdown(plan) + '\n\n## 说明\n- 动画是 PowerPoint 原生 p:timing / p:transition，可在「动画窗格」逐条编辑。\n- 未加动画的页面保留静态版，不强行搭配。\n', 'utf8');
fs.writeFileSync(path.join(outDir, 'animation-plan.json'), JSON.stringify(plan, null, 2), 'utf8');
console.log(JSON.stringify({ ok: built.ok, reason: built.reason, message: built.message, pptx: out, bytes: built.bytes, pages: pages.length, scene: plan.scene, motion: plan.motion, score: plan.audit.score, issues: plan.audit.issues }, null, 2));
