/**
 * Pexafy 客户端：一把 key 打通 9 个免费图库（Unsplash / Pexels / Pixabay / Kaboompics / Burst /
 * StockSnap / Picjumbo / Skitterphoto / NegativeSpace），并且是**语义检索**——
 * 拿一句话描述画面，比堆关键词更准。
 *
 * 为什么它比"各自接一个官方 API"重要：
 *   1) Pixabay 免费 key 只签发 1280 一档（拼 _1920 → 400），而 Pexafy 的 urls.full 直接给 2400px；
 *   2) 一个 key、一套 schema、一个限速，取图代码不用为每个源写一遍；
 *   3) 语义搜索能表达"氛围"（"a quiet bamboo grove in morning mist"），
 *      而关键词搜索只会给你标签里恰好有 bamboo 的图。
 *
 * 免费档：5000 次/月，20 次/分，每月 1 日 00:00 UTC 重置；facets 与 usage 不计配额。
 * 每个响应都带 X-Quota-Remaining / X-Quota-Limit / X-RateLimit-*，所以"还能拿多少"是可读的，
 * 不需要猜——每日囤货就按这个余量来分配。
 */
import fsp from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://api.pexafy.com/api/v1';
const CONFIG = ['.asset-studio', 'config.json'];

export async function readConfig(cwd) {
  try { return JSON.parse(await fsp.readFile(path.join(cwd, ...CONFIG), 'utf8')); } catch { return {}; }
}

export async function writeConfig(cwd, patch) {
  const cur = await readConfig(cwd);
  const next = { ...cur, ...patch };
  const dir = path.join(cwd, ...CONFIG.slice(0, 1));
  await fsp.mkdir(dir, { recursive: true });
  await fsp.writeFile(path.join(cwd, ...CONFIG), JSON.stringify(next, null, 2), 'utf8');
  return next;
}

/** 顺序：环境变量 > 工作区配置。工具进程拿不到 shell 环境时，配置就是唯一入口。 */
export async function resolveKey(cwd = process.cwd()) {
  const fromEnv = process.env.PEXAFY_API_KEY || process.env.DSH_PEXAFY_API_KEY;
  if (fromEnv) return fromEnv;
  const cfg = await readConfig(cwd);
  return cfg.pexafyKey || '';
}

function headers(key) {
  return { 'x-api-key': key, accept: 'application/json', 'user-agent': 'ppt-asset-studio/2.7 (pexafy)' };
}

function quotaOf(res) {
  const n = (k) => { const v = res.headers.get(k); return v == null ? null : Number(v); };
  return {
    limit: n('x-quota-limit'), remaining: n('x-quota-remaining'),
    rateLimit: n('x-ratelimit-limit'), rateRemaining: n('x-ratelimit-remaining'),
    rateReset: n('x-ratelimit-reset'),
  };
}

/**
 * 语义检索。q 建议直接写一句画面描述（Pexafy 对句子远比关键词敏感）。
 * 返回统一结构，字段与 sources.js 的 item 对齐，可直接进 fetchPhoto。
 */
export async function searchPexafy({ cwd = process.cwd(), q, perPage = 16, orientation = 'landscape', sources, threshold = 0.12, color }) {
  const key = await resolveKey(cwd);
  if (!key) return { items: [], errors: [{ provider: 'pexafy', error: 'no-key' }], quota: null };
  // 免费档按"每次请求"计费，limit/per_page 控制一次拿多少，避免为了多几张贴着限速跑。
  const params = new URLSearchParams({ q: String(q).slice(0, 500), per_page: String(Math.min(100, Math.max(1, perPage))) });
  if (orientation) params.set('orientation', orientation);
  if (threshold != null) params.set('score_threshold', String(threshold));
  if (color) params.set('color_hex', color);
  for (const s of (sources || [])) params.append('source', s);
  const res = await fetch(BASE + '/search/photos?' + params, { headers: headers(key), signal: AbortSignal.timeout(30000) });
  const quota = quotaOf(res);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    return { items: [], errors: [{ provider: 'pexafy', error: body?.error?.code || ('HTTP ' + res.status), message: body?.error?.message }], quota };
  }
  const items = (body.data || []).map((p) => {
    const url = p.urls?.full || p.urls?.large || p.image_url;
    return {
      id: p.photo_id || p.source_photo_id,
      url,
      urls: [p.urls?.full, p.urls?.large, p.urls?.regular].filter(Boolean),
      w: p.width, h: p.height,
      page: p.source_image_url || '',
      credit: (p.attribution?.plain || [p.photographer_username, p.source].filter(Boolean).join(' / ')).slice(0, 80),
      source: p.source,
      license: p.license_type === 'free' ? (p.source + ' (via Pexafy, free)' ) : String(p.license_type || 'free'),
      tags: [p.color_name, p.orientation].filter(Boolean),
      score: p.relevance_score,
      color: p.color_hex,
    };
  }).filter((x) => x.url);
  return { items, errors: [], quota, raw: body };
}

/** 余额查询（不计配额）。 */
export async function pexafyQuota(cwd = process.cwd()) {
  const key = await resolveKey(cwd);
  if (!key) return null;
  try {
    const res = await fetch(BASE + '/search/photos?q=a%20single%20leaf&per_page=1', { headers: headers(key), signal: AbortSignal.timeout(20000) });
    const q = quotaOf(res);
    await res.arrayBuffer().catch(() => {});
    return q;
  } catch { return null; }
}

export const PEXAFY_SOURCES = ['Unsplash', 'Pexels', 'Pixabay', 'Kaboompics', 'Burst', 'StockSnap', 'Picjumbo', 'Skitterphoto', 'NegativeSpace'];
