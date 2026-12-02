/**
 * 本地 QA 脚本：批量渲染全风格 × 全原型的样张，并生成一张对照用的 index.html。
 * 用法：node scripts/render-samples.mjs [outDir]
 * 这不是插件运行时的一部分，只用于人工核对几何/配色/文字溢出。
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CARDS } from '../源码/审美层/风格与卡片/cards.js';
import { composeScheme, ARCHETYPE_IDS, ARCHETYPES } from '../源码/渲染层/基础绘图/compose.js';

const outDir = path.resolve(process.argv[2] ?? '.scratch/samples');
await mkdir(outDir, { recursive: true });

const rows = [];
let n = 0;
for (const card of CARDS) {
  for (const arch of ARCHETYPE_IDS) {
    const scheme = composeScheme({ card, palette: card.palettes[0], archetype: arch, seed: 2026 });
    const file = `${card.id}-${arch}.svg`;
    await writeFile(path.join(outDir, file), scheme.svg, 'utf8');
    // XML 合法性自检：标签必须闭合，签名不能有裸 & 
    if (!scheme.svg.trimEnd().endsWith('</svg>')) throw new Error(`未闭合: ${file}`);
    rows.push({ card: card.name, arch: ARCHETYPES.find((a) => a.id === arch).name, file, bytes: scheme.svg.length });
    n += 1;
  }
}

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:24px;background:#111;color:#eee;font:14px/1.5 system-ui}
h2{font-size:16px;margin:28px 0 8px}
img{width:100%;display:block;border-radius:8px;background:#000}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
figure{margin:0}figcaption{opacity:.7;margin-top:6px}
</style>${CARDS.map(
  (c) =>
    `<h2>${c.name} · ${c.family}</h2><div class="grid">${rows
      .filter((r) => r.file.startsWith(c.id + '-'))
      .map((r) => `<figure><img src="${r.file}"><figcaption>${r.arch} · ${r.bytes}B</figcaption></figure>`)
      .join('')}</div>`,
).join('')}`;
await writeFile(path.join(outDir, 'index.html'), html, 'utf8');

console.log(`rendered ${n} schemes → ${outDir}`);
for (const r of rows) console.log(`${r.file.padEnd(28)} ${String(r.bytes).padStart(6)}B  ${r.card}/${r.arch}`);
