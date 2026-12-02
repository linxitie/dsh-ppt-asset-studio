/**
 * scene.js — CAP-F01 场景还原式选图（从 false 升级为 auto）
 *
 * 流水线：语义检索 → 逐张过硬闸门（真实像素/体量/比例）→ 按 kit 配色与「安静侧」打分 → 直接排进版面。
 * 关键取舍：不做「关键词一搜、第一张就用」。候选、得分、落选原因全部返回，出稿后仍可一键换图。
 */
import path from 'node:path';
import { search, fetchPhoto, rankPhotos } from '../../素材背景池/图库接入/sources.js';
import { toDataUri } from '../../素材背景池/媒体与净化/media.js';

const LAYOUT_TEXT_SIDE = { split: 'left', band: 'top', full: 'left' };

export async function restoreScene({ cwd, kit = 'flow', query, want = 3, layout = 'full', providers = ['pexafy', 'pixabay'], log }) {
  const q = String(query || '').trim();
  // 检索本身失败（超时/限流/无 key）不能把整页设计带崩：抓图是加分项，不是前置条件。
  let found = { items: [], errors: [] };
  try {
    found = await search({ kit, providers, want: Math.max(8, want * 3), query: q || undefined });
  } catch (e) {
    return { ok: false, reason: 'search-failed', query: q, error: String((e && e.message) || e), rejected: [], errors: [], hint: '检查网络/PEXAFY_API_KEY，或直接用本地图传 photo。' };
  }
  // 只试前 8 张：每张要真实下载 + 过尺寸闸门，14 张会把一次出稿拖到分钟级。
  const cands = (found.items || []).slice(0, 8);
  const ok = [];
  const rejected = [];
  for (const item of cands) {
    let got = null;
    try {
      got = await fetchPhoto({ cwd, item, target: 'full' });
    } catch (e) {
      got = { reason: 'network', error: String((e && e.message) || e) };
    }
    if (got && got.ok) ok.push({ ...got, item });
    else rejected.push({ provider: item.provider, id: item.id, reason: got?.reason || 'unknown', w: got?.w, h: got?.h });
    if (ok.length >= Math.max(want * 2, 4)) break;
  }
  if (!ok.length) {
    return { ok: false, reason: 'no-photo-passed-gate', query: q, rejected, errors: found.errors, hint: '换一个更具体的 query（如 police command center / data center aisle），或直接用本地图传 photo' };
  }
  const ranked = await rankPhotos(ok, { kit, layout });
  const side = LAYOUT_TEXT_SIDE[layout] || 'left';
  const scored = (ranked || ok).map((p, i) => {
    const quietOk = side === 'left' ? (p.quietLeft ?? 0) >= 30 : true;
    return { p, i, quietOk, score: p.score ?? 0 };
  }).sort((a, b) => Number(b.quietOk) - Number(a.quietOk) || b.score - a.score);
  const picked = scored.slice(0, want).map((s) => s.p);
  for (const p of picked) p.href = await toDataUri(p.path);
  return {
    ok: true,
    kit,
    query: q,
    layout,
    textSide: side,
    photos: picked.map((p) => ({ path: p.path, href: p.href, w: p.w, h: p.h, provider: p.provider, credit: p.credit, license: p.license, page: p.page, score: p.score, quietLeft: p.quietLeft })),
    alternates: scored.slice(want, want + 3).map((s) => ({ path: s.p.path, score: s.score, provider: s.p.provider, credit: s.p.credit })),
    rejected: rejected.slice(0, 6),
    errors: found.errors,
    hint: '已在返回里带 href（data URI），可直接传给 compose 的 background；不满意就用 alternates 里任一张换。',
  };
}
