/**
 * 每日囤货（harvest）：把"免费额度"变成"躺在硬盘里的素材"。
 *
 * 为什么要有这一层：图库 API 的额度是**按月刷新、过期作废**的。7000 次/月不用，月底就是 0 件藏品；
 * 每天用掉几十次，一个月就能攒下几百张过闸门的高清图，而且全都带许可与来源页。
 * 之后用户点"生成"时优先命中本地库（离线、零延迟、不消耗额度），额度只用来"补新图"。
 *
 * 预算怎么算：免费档 5000 次/月、20 次/分。每次 harvest 每套 kit 只发 1-2 次搜索请求
 * （一次请求 per_page=40，能带回几十个候选），所以 8 套 ≈ 8-16 次/天 ≈ 240-480 次/月，
 * 用掉不到一成额度——剩下九成留给用户临时生成时按需检索。
 * 真正的稀缺资源不是请求数，是**下载后的筛选**，所以预算按"当月剩余天数"均摊并留 10% 应急。
 */
import fsp from 'node:fs/promises';
import path from 'node:path';
import { ensurePhotos, loadPhotoIndex, KIT_QUERIES } from '../图库接入/sources.js';
import { harvestVectors, KIT_VECTORS } from './vectors.js';
import { ensureGifs } from './gifs.js';
import { pexafyQuota, resolveKey } from '../图库接入/pexafy.js';

export const HARVEST_KITS = ['ink', 'classic', 'fresh', 'water', 'pop', 'comic', 'cute', 'flow'];
const LEDGER = ['.asset-studio', 'library', 'photos', 'quota.json'];

export async function readLedger(cwd) {
  try { return JSON.parse(await fsp.readFile(path.join(cwd, ...LEDGER), 'utf8')); } catch { return { runs: [] }; }
}
async function writeLedger(cwd, led) {
  const p = path.join(cwd, ...LEDGER);
  await fsp.mkdir(path.dirname(p), { recursive: true });
  await fsp.writeFile(p, JSON.stringify({ ...led, runs: (led.runs || []).slice(-60) }, null, 1), 'utf8');
}

/**
 * 当日预算。remaining 是 Pexafy 响应头里的 X-Quota-Remaining（当月剩余）。
 * 留 10% 应急：用户当场点"生成"时也要能搜，不能把额度all花在囤货上。
 */
export function planBudget({ remaining = 0, dayOfMonth = 1, daysInMonth = 30, kits = HARVEST_KITS.length }) {
  const daysLeft = Math.max(1, daysInMonth - dayOfMonth + 1);
  const usable = Math.max(0, remaining) * 0.9;
  const perDay = Math.floor(usable / daysLeft);
  const searchesPerKit = Math.max(1, Math.min(3, Math.floor(perDay / Math.max(1, kits)) || 1));
  return { daysLeft, perDay, searchesPerKit, plannedSearches: searchesPerKit * kits, remaining };
}

/** 按日期轮换检索词：同一个月里每天搜的侧重点不同，素材池才不会 8 套都是同一张。 */
export function queryForDay(kit, dayOfMonth) {
  const qs = (KIT_QUERIES[kit]?.keywords || ['abstract background']);
  return qs[(dayOfMonth - 1) % qs.length];
}

export async function harvest({
  cwd = process.cwd(), kits = HARVEST_KITS, searchesPerKit, wantPerSearch = 3,
  vectors = true, vectorWant = 2, gifs = true, gifWant = 2, allowNetwork = true, log = () => {},
} = {}) {
  const led = await readLedger(cwd);
  const key = await resolveKey(cwd);
  if (key && !process.env.PEXAFY_API_KEY) process.env.PEXAFY_API_KEY = key;
  const now = new Date();
  const quota = key ? await pexafyQuota(cwd) : null;
  const budget = planBudget({
    remaining: quota?.remaining ?? 2500,
    dayOfMonth: now.getDate(),
    daysInMonth: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
    kits: kits.length,
  });
  const perKit = Math.max(1, Math.min(3, searchesPerKit || budget.searchesPerKit));
  const idx0 = await loadPhotoIndex(cwd);
  const before = idx0.items.length;
  const out = { at: now.toISOString(), key: !!key, quota, budget, perKit, kits: [], vectors: [], gifs: [], errors: [] };

  for (const kit of kits) {
    const mine = idx0.items.filter((x) => x.kit === kit).length;
    const rec = { kit, before: mine, queries: [], added: 0, errors: [] };
    for (let i = 0; i < perKit; i++) {
      const q = queryForDay(kit, now.getDate() + i);
      rec.queries.push(q);
      try {
        // want = 已有 + 本轮目标：ensurePhotos 只有在"本地不够"时才联网，所以重跑不会重复烧额度。
        const { items, report } = await ensurePhotos({
          cwd, kit, want: mine + rec.added + wantPerSearch, providers: ['pexafy'], allowNetwork,
          query: q,
        });
        rec.added += report.fetched.length;
        rec.errors.push(...(report.errors || []).slice(0, 2));
      } catch (e) {
        rec.errors.push({ query: q, error: String(e.message || e) });
      }
    }
    if (vectors) {
      try {
        const v = await harvestVectors({ cwd, kit, want: vectorWant, log });
        out.vectors.push({ kit, added: v.added, errors: v.errors.length });
      } catch (e) { out.vectors.push({ kit, added: 0, error: String(e.message || e) }); }
    }
    if (gifs) {
      // 动图不消耗 Pexafy 额度（VibeGIF 是公开站点），但同样"每天补一点"：
      // 一次补两张，八套一个月下来就是几百张可用动效，且都过 256px / 4 帧的闸门。
      try {
        const g = await ensureGifs({ cwd, kit, want: gifWant, allowNetwork, log });
        out.gifs.push({ kit, added: g.report.added, have: g.report.have, errors: g.report.errors.slice(0, 2) });
      } catch (e) { out.gifs.push({ kit, added: 0, error: String(e.message || e) }); }
    }
    out.kits.push(rec);
    log(kit + ': +' + rec.added + ' photos' + (rec.errors.length ? ', errors ' + rec.errors.length : ''));
  }

  const idx1 = await loadPhotoIndex(cwd);
  out.totalPhotos = idx1.items.length;
  out.addedPhotos = idx1.items.length - before;
  out.byKit = Object.fromEntries(HARVEST_KITS.map((k) => [k, idx1.items.filter((x) => x.kit === k).length]));
  out.quotaAfter = key ? await pexafyQuota(cwd) : null;
  led.runs = [...(led.runs || []), {
    at: out.at, added: out.addedPhotos, total: out.totalPhotos,
    quotaBefore: quota?.remaining ?? null, quotaAfter: out.quotaAfter?.remaining ?? null,
  }];
  led.month = out.at.slice(0, 7);
  await writeLedger(cwd, led);
  return out;
}
