#!/usr/bin/env node
/**
 * 模板库学习：扫一个文件夹里的 pptx，产出背景图池 + 指纹 Markdown，并写入知识库。
 *
 * 用法：
 *   node scripts/template-learn.mjs --root="D:/某文件夹" [--out=.asset-studio/library/template-learn] [--docs=docs/template-distill/auto] [--limit=0] [--no-ingest]
 *
 * 只提取事实与可复用背景，不复制原模板版式。重复跑会按 sha1 去重。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ingest } from '../源码/PPT设计思维及技巧知识库/知识检索/pipeline.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const args = {};
for (let i = 0; i < argv.length; i += 1) {
  const m = argv[i].match(/^--([^=]+)(?:=(.*))?$/);
  if (!m) continue;
  if (m[2] !== undefined) args[m[1]] = m[2];
  else if (argv[i + 1] && !argv[i + 1].startsWith('--')) { args[m[1]] = argv[i + 1]; i += 1; }
  else args[m[1]] = true;
}
if (!args.root) {
  console.error('缺少 --root=<模板文件夹>');
  process.exit(2);
}
const cwd = process.cwd();
const out = path.resolve(cwd, String(args.out || '.asset-studio/library/template-learn'));
const docs = path.resolve(cwd, String(args.docs || 'docs/template-distill/auto'));
const py = process.env.DSH_PYTHON
  || 'C:/Users/21499/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/python.exe';

const r = spawnSync(py, [
  '-X', 'utf8', path.join(HERE, 'template_learn.py'),
  '--root', String(args.root), '--out', out, '--docs', docs,
  ...(args.limit ? ['--limit', String(args.limit)] : []),
], { cwd, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
if (r.status !== 0) {
  console.error(r.stdout || '', r.stderr || '');
  process.exit(r.status || 1);
}
let summary = {};
try { summary = JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch { summary = { raw: r.stdout }; }
if (summary.md && fs.existsSync(summary.md) && !args['no-ingest']) {
  const res = ingest({ cwd, docs: [{ path: summary.md, title: path.basename(summary.md) }], source: 'template-reverse', domain: 'layout' });
  summary.kb = { added: res.added, updated: res.updated, duplicates: res.duplicates, blocks: res.blocks };
}
console.log(JSON.stringify(summary, null, 2));
