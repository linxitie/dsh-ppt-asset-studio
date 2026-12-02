#!/usr/bin/env node
/**
 * 每日囤货入口：node scripts/daily-harvest.mjs [--kits=ink,pop] [--per-kit=1] [--no-vectors]
 *
 * 设计成"可以被计划任务反复调起"的幂等脚本：
 *   - 额度不够就自动缩小规模（planBudget 按剩余天数均摊）
 *   - 已经入库的图会跳过（ensurePhotos 只在本地不够时联网）
 *   - 每次运行都往 .asset-studio/library/harvest.log 追加一行，便于回看"哪天断过"
 */
import fs from 'node:fs';
import path from 'node:path';
import { harvest, HARVEST_KITS } from '../源码/素材背景池/囤货与矢量/harvest.js';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)(?:=(.*))?$/);
  return m ? [m[1], m[2] ?? '1'] : [a, '1'];
}));
const cwd = process.env.DSH_WORKSPACE || process.cwd();
const kits = args.kits ? String(args.kits).split(',').map((s) => s.trim()).filter(Boolean) : HARVEST_KITS;
const perKit = args['per-kit'] ? Number(args['per-kit']) : undefined;
const vectors = !('no-vectors' in args);

const lines = [];
const log = (s) => { lines.push(s); console.log(s); };
const t0 = Date.now();
const res = await harvest({ cwd, kits, searchesPerKit: perKit, vectors, log });

const summary = {
  cwd, at: res.at, key: res.key, kits,
  addedPhotos: res.addedPhotos, totalPhotos: res.totalPhotos, byKit: res.byKit,
  quotaBefore: res.quota?.remaining ?? null, quotaAfter: res.quotaAfter?.remaining ?? null,
  budget: res.budget, perKit: res.perKit,
  vectors: res.vectors.reduce((a, v) => a + (v.added || 0), 0),
  seconds: +((Date.now() - t0) / 1000).toFixed(1),
  errors: res.kits.flatMap((k) => k.errors).slice(0, 8),
};
console.log('HARVEST ' + JSON.stringify(summary));

const logPath = path.join(cwd, '.asset-studio', 'library', 'harvest.log');
fs.mkdirSync(path.dirname(logPath), { recursive: true });
fs.appendFileSync(logPath, new Date().toISOString() + ' ' + JSON.stringify(summary) + '\n' + lines.map((l) => '  ' + l).join('\n') + '\n', 'utf8');
