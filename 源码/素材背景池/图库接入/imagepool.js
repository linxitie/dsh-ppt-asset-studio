/**
 * imagepool.js — 素材池优先的配图检索层（素材背景池）。
 *
 * 顺序固定：本地池 → 全网 → 没有就沿降级链走。
 * 不把"从网上搜到一张图"当成成功：先过许可六字段与分辨率硬否决，再按
 * 语义/实体/角色/构图/情绪/配色打分；同一素材单册最多 2 次，交由调用方传 exclude。
 */
import fs from 'node:fs';
import path from 'node:path';
import { search, fetchPhoto, loadPhotoIndex, savePhotoIndex, providerStatus } from './sources.js';
import { buildRights, scoreCandidate, hardVetoCandidate, cropFor, FALLBACK_CHAIN } from '../../审美层/主题配方/imagekb.js';

const norm = (p) => String(p || '').replace(/\\/g, '/');

function poolRecords(idx, cwd) {
  return (idx.items || [])
    .filter((x) => x && x.path && fs.existsSync(path.isAbsolute(x.path) ? x.path : path.join(cwd, x.path)))
    .map((x) => ({
      ...x,
      path: path.isAbsolute(x.path) ? x.path : path.join(cwd, x.path),
      id: x.id || x.file || path.basename(x.path),
      provider: x.provider || x.source || 'local',
      w: x.w || x.width || 0,
      h: x.h || x.height || 0,
      tags: x.tags || [],
      source_type: x.source_type || 'asset_pool',
    }));
}

function toPoolRef(rec, cwd) {
  return {
    file: norm(path.relative(cwd, rec.path)),
    source_type: rec.source_type || 'asset_pool',
    provider: rec.provider,
    license: rec.license || rec.rights?.license || '',
    author: rec.author || rec.credit || rec.rights?.author || '',
    page: rec.page || rec.original_url || rec.rights?.original_url || '',
    w: rec.w, h: rec.h, pinned: !!rec.pinned,
    dominant_color: rec.dominant || rec.dominant_color || '',
    usage_count: rec.usage_count || 0,
    feedback_score: rec.feedback_score || 0,
  };
}

function enrichPoolMetadata(rec, brief) {
  return {
    ...rec,
    bg_type_fit: brief.bg_type_candidates || [],
    layout_pattern_fit: brief.layout_candidates || [],
    topic: brief.signals?.topic || '',
    mood: brief.signals?.mood || '',
    page_role_fit: [brief.page_role],
    visual_role_fit: [brief.visual_role],
    dominant_color: rec.dominant || rec.dominant_color || '',
    orientation: rec.w && rec.h ? (rec.w >= rec.h ? 'landscape' : 'portrait') : '',
    focal_point: rec.focal_point || [0.5, 0.5],
    safe_area: brief.text_safe_area,
  };
}

/**
 * 检索一组 brief 的候选图。
 * @returns {Promise<{ok:boolean, items:Array, report:object}>}
 */
export async function searchImageBrief({
  cwd = process.cwd(), brief, kit = 'flow', want = 4, providers,
  allowNetwork = true, palette = [], exclude = [], includeClean = false,
} = {}) {
  if (!brief) throw new Error('searchImageBrief 需要 image_brief');
  const idx = await loadPhotoIndex(cwd);
  const excluded = new Set(exclude.map((x) => String(x)));
  const pool = poolRecords(idx, cwd)
    .filter((x) => includeClean || x.source !== 'clean/archive')
    .filter((x) => !excluded.has(String(x.file)) && !excluded.has(String(x.id)))
    .filter((x) => !kit || !x.kit || x.kit === kit);
  const poolRanked = pool
    .map((x) => {
      const veto = hardVetoCandidate(x, brief);
      const sc = scoreCandidate(x, brief, { palette });
      return { ...x, ...sc, rights: veto.rights, vetoed: veto.vetoed, vetoReasons: veto.reasons, pool_ref: toPoolRef(x, cwd) };
    })
    .filter((x) => !x.vetoed)
    .sort((a, b) => (Number(b.pinned) - Number(a.pinned)) || (b.score - a.score));
  // 低于 ab 线的不冒充候选：宁可返回空并写降级原因，也不把"配色像"当成"内容对"。
  // 情绪图只收 adopt：封面的"氛围"最容易靠配色蒙混，ab 级只配进 A/B 备选。
  const acceptable = (x) => (brief.visual_role === 'mood' ? x.verdict === 'adopt' : x.verdict !== 'fallback');
  const seenFile = new Set();
  const poolEligible = poolRanked.filter(acceptable).filter((x) => {
    const k = String(x.file || x.sha || x.id);
    if (seenFile.has(k)) return false;
    seenFile.add(k);
    return true;
  });
  const report = { kit, queries: [], poolHits: poolEligible.length, poolFallback: poolRanked.length - poolEligible.length, networkHits: 0, fetched: [], rejected: [], errors: [], providers: providerStatus().filter((p) => p.ready) };
  const items = poolEligible.slice(0, want);
  if (items.length >= want || !allowNetwork) {
    return { ok: items.length > 0, items, report: { ...report, mode: items.length ? 'pool' : 'empty', fallback: items.length ? null : FALLBACK_CHAIN } };
  }

  const queries = (brief.query_plan?.en || []).slice(0, 3).filter(Boolean);
  report.queries = queries;
  const seen = new Set();
  const cands = [];
  for (const q of queries) {
    let got;
    try {
      got = await search({ kit, providers, want: Math.max(6, want * 2), query: q });
    } catch (e) {
      report.errors.push({ query: q, error: String(e.message || e) });
      continue;
    }
    for (const it of got.items || []) {
      const key = (it.provider || '') + ':' + (it.id || it.url);
      if (seen.has(key)) continue;
      seen.add(key);
      cands.push(it);
    }
    if (cands.length >= want * 3) break;
  }
  report.networkHits = cands.length;

  for (const it of cands) {
    if (items.length >= want) break;
    let got = await fetchPhoto({ cwd, item: it, target: 'full', minWidth: 1280, minHeight: 720 }).catch((e) => ({ reason: 'fetch-error', error: String(e.message || e) }));
    if (!got?.ok) {
      got = await fetchPhoto({ cwd, item: it, target: 'split', minWidth: 1280, minHeight: 720 }).catch(() => null);
    }
    if (!got?.ok) {
      report.rejected.push({ id: it.id, provider: it.provider, reason: got?.reason || 'fetch-failed', detail: got?.error || '' });
      continue;
    }
    // Pexafy 的 tags 只有颜色名，真正的语义在图片页 URL 的 slug 里
    // （如 .../person-contemplating-in-dimly-lit-control-room-30576172）。
    const page = it.page || it.url || '';
    let title = '';
    try { title = decodeURIComponent(new URL(page).pathname.split('/').filter(Boolean).pop() || '').replace(/[-_]+/g, ' '); } catch {}
    const rec = {
      ...got, kit, source_type: 'real_photo', title, query: it.query || '', tags: it.tags || [], dominant: it.color || '',
      page: it.page || it.url || '', author: it.author || it.credit || '', source: it.source || it.provider,
      original_url: it.page || it.url || '', attribution_required: it.attribution_required !== false,
      retrieved_at: new Date().toISOString(), addedAt: new Date().toISOString(),
    };
    const rights = buildRights(rec);
    if (!rights.ok) {
      report.rejected.push({ id: it.id, provider: it.provider, reason: 'license_missing', detail: rights.missing.join(',') });
      continue;
    }
    const veto = hardVetoCandidate(rec, brief);
    if (veto.vetoed) {
      report.rejected.push({ id: it.id, provider: it.provider, reason: veto.reasons.map((r) => r.code).join('+') });
      continue;
    }
    const sc = scoreCandidate(rec, brief, { palette });
    const out = { ...enrichPoolMetadata(rec, brief), ...sc, rights: rights.rights, pool_ref: { file: norm(path.relative(cwd, got.path)), source_type: 'real_photo', provider: got.provider } };
    cands.push(out);
    items.push(out);
    idx.items.push({ ...out, id: got.id, provider: got.provider, path: got.path, file: got.file });
    report.fetched.push({ file: got.file, provider: got.provider, w: got.w, h: got.h, score: sc.score, verdict: sc.verdict });
  }
  if (report.fetched.length) await savePhotoIndex(cwd, idx);
  const eligible = items.filter(acceptable);
  const sorted = eligible.sort((a, b) => b.score - a.score);
  return {
    ok: sorted.length > 0,
    items: sorted,
    report: {
      ...report,
      mode: report.fetched.length ? (poolRanked.length ? 'pool+network' : 'network') : (poolRanked.length ? 'pool' : 'empty'),
      adopt: sorted.filter((x) => x.verdict === 'adopt').length,
      ab: sorted.filter((x) => x.verdict === 'ab').length,
      softRejected: items.length - sorted.length,
      fallback: sorted.length ? null : FALLBACK_CHAIN,
    },
  };
}

/** 池子体检：不是"有多少条"，而是"有多少条能过许可 + 有视觉元数据"。 */
export async function imagePoolStats({ cwd = process.cwd() } = {}) {
  const idx = await loadPhotoIndex(cwd);
  const items = idx.items || [];
  const ready = items.filter((x) => x.path && fs.existsSync(x.path));
  const licensed = ready.filter((x) => buildRights(x).ok);
  const byKit = ready.reduce((a, x) => { const k = x.kit || 'unassigned'; a[k] = (a[k] || 0) + 1; return a; }, {});
  const byProvider = ready.reduce((a, x) => { const k = x.provider || 'unknown'; a[k] = (a[k] || 0) + 1; return a; }, {});
  return {
    ok: true, total: items.length, onDisk: ready.length, licensed: licensed.length,
    withVisualMeta: ready.filter((x) => x.dominant || x.tags?.length).length,
    byKit, byProvider,
    cleanArchived: ready.filter((x) => x.source === 'clean/archive').length,
    note: '没有视觉元数据的链接集合不算素材池；自动配图只从 onDisk + licensed 里取。',
  };
}

export { FALLBACK_CHAIN };
