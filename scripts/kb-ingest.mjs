#!/usr/bin/env node
/**
 * scripts/kb-ingest.mjs — 知识入库 CLI
 *
 * 用法：
 *   node scripts/kb-ingest.mjs --src=../ppt-design-kb --source=book-manual --dry
 *   node scripts/kb-ingest.mjs --src=docs/kb-inbox --source=web-authority --domain=layout
 *   node scripts/kb-ingest.mjs --stats
 *   node scripts/kb-ingest.mjs --search="栅格 边距" --domain=layout
 *   node scripts/kb-ingest.mjs --review=KB-LAYO-abc1234 --status=verified --note="已按样张核对"
 *
 * 设计：CLI 只做参数解析与打印，全部逻辑在 lib/kb/pipeline.js，方便被插件 action 复用。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ingest, collectDocs, kbStats, searchKB2, reviewBlock, KB_SOURCES, KB_DOMAINS } from '../源码/PPT设计思维及技巧知识库/知识检索/pipeline.js';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
    return m ? [m[1], m[2] === undefined ? true : m[2]] : [a, true];
  }),
);
const cwd = process.env.DSH_WORKSPACE || process.cwd();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

if (args.help || (!args.src && !args.stats && !args.search && !args.review)) {
  console.log('kb-ingest — 知识入库\n');
  console.log('来源渠道：');
  for (const s of KB_SOURCES) console.log('  ' + s.id.padEnd(18) + s.name + '  [' + s.automation + ']');
  console.log('\n知识域：' + KB_DOMAINS.map((d) => d.id).join(', '));
  console.log('\n示例：node scripts/kb-ingest.mjs --src="../../ppt-design-kb" --source=book-manual --dry');
  process.exit(0);
}

if (args.stats) {
  console.log(JSON.stringify(kbStats(cwd), null, 2));
  process.exit(0);
}

if (args.search) {
  const r = searchKB2({ cwd, query: String(args.search), domain: args.domain ? String(args.domain) : '', limit: Number(args.limit || 8) });
  console.log(JSON.stringify(r, null, 2));
  process.exit(0);
}

if (args.review) {
  const r = reviewBlock({ cwd, id: String(args.review), status: String(args.status || 'verified'), note: String(args.note || '') });
  console.log(JSON.stringify(r.ok ? { ok: true, id: r.block.id, status: r.block.reviewStatus, confidence: r.block.confidence } : r, null, 2));
  process.exit(r.ok ? 0 : 1);
}

const srcDir = path.resolve(String(args.src).replace(/^~/, process.env.USERPROFILE || ''));
const docs = collectDocs(srcDir);
if (!docs.length) {
  console.error('没有找到 .md/.txt：' + srcDir);
  process.exit(2);
}
const res = ingest({
  cwd,
  docs,
  source: String(args.source || 'book-manual'),
  domain: args.domain ? String(args.domain) : '',
  dry: !!args.dry,
});
console.log(
  JSON.stringify(
    { src: srcDir, docs: res.docCount, added: res.added, updated: res.updated, skipped: res.skipped, domains: res.domains, dry: !!args.dry, store: path.join(cwd, '.asset-studio', 'kb', 'pipeline.json') },
    null,
    2,
  ),
);
