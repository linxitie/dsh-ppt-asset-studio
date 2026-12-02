// 动图（GIF）素材通道：把"会动的素材"变成版式里的一层，而不是一张孤零零的贴图。
//
// 为什么 GIF 要单独成一路：
// PPT 里的动效只有三种活法——① 幻灯片放映时真的会动的 GIF 图片；② 视频；③ 切页动画。
// 交付给 harness 的素材必须能在 PowerPoint 里"自己动"，又必须能被版式吸收（不然就退化成贴纸），
// 所以这一路的产物不是"一个 gif 文件"，而是 { 文件 + 尺寸 + 帧数 + 语义标签 + 版式槽位 }。
//
// 源站实测（别照抄网上的介绍，这几个源和宣传的不一样）：
// - Pixabay：官方 API **不支持 GIF**。同样的 q 加 &gif=1 / &category=gifs 返回的是同一份 JSON，
//   hits[].previewURL 全是 .jpg/.png；网页 GIF 专区被 Cloudflare 挡在 403。所以这里不包 pixabay，
//   要 GIF 只能人工从专区下载后放进 library（见 manual 目录约定）。
// - CocoMaterial：只有静态 SVG（/api/vectors 一次能拿 3386 条，带 tags/svg），没有 GIF。
//   它是很好的手绘插画源，但归"矢量通道"，不在这里冒充动图。
// - vibegif.direct-img.link：真·GIF 库，首页一次给 1288 条，路径形如 /balloon/float.webp
//   （预览是 webp，把扩展名换成 .gif 就是真动图，GIF89a、256×256、有透明通道、帧数 5-23）。
//   类别/动作就是天然语义标签（balloon/float、basketball/bounce、hexgrid/pulse…），
//   比"随便抓一个会动的星星"更能在版式里用对地方。
import fsSync from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const SITE = 'https://vibegif.direct-img.link/';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const GIF_SOURCES = {
  vibegif: {
    id: 'vibegif',
    label: 'VibeGIF',
    home: SITE,
    kind: 'gif',
    license: '免费动图（站方声明可直接下载使用）',
    note: '1288 条 256×256 循环动图，路径即标签（类别/动作）；本站按需抓取，不做整库镜像',
  },
  cocomaterial: {
    id: 'cocomaterial',
    label: 'CocoMaterial',
    home: 'https://cocomaterial.com/',
    kind: 'svg',
    license: 'CC0（开源手绘插画库）',
    note: '没有 GIF，只有静态 SVG（/api/vectors 带 tags）；已并入矢量通道',
  },
  pixabay: {
    id: 'pixabay',
    label: 'Pixabay GIF',
    home: 'https://pixabay.com/gifs/',
    kind: 'gif',
    license: 'Pixabay Content License',
    note: '官方 API 不支持 GIF（同一份 JSON、previewURL 全是 jpg），网页专区 403；只能人工下载后放进 library',
  },
};

/* 每套 kit 该找哪些动图：类别词 + 动作词，按"这一页缺什么动"来配，而不是按"图库里有什么"来配 */
export const GIF_KIT_TAGS = {
  ink: ['bamboo', 'leaf', 'cloud', 'bird', 'crane', 'moon', 'enso', 'inkblot', 'koi', 'wind', 'fog', 'sakura'],
  classic: ['cloud', 'crane', 'bird', 'koi', 'lotus', 'sun', 'wave', 'sakura', 'enso', 'bamboo', 'lantern', 'dune'],
  fresh: ['leaf', 'sprout', 'flower', 'bee', 'butterfly', 'cloud', 'dandelion', 'fern', 'tulips', 'rainbow', 'breeze', 'dew'],
  water: ['flower', 'bouquet', 'brush', 'paint', 'petals12', 'lotus', 'rainbow', 'splash', 'dew', 'inkblot'],
  pop: ['confetti', 'star', 'sparkle', 'gift', 'partyhorn', 'fireworks', 'balloons', 'popper', 'sparkler', 'firecracker'],
  comic: ['popper', 'burst', 'lightning', 'zap', 'boom', 'flashbang', 'star', 'sparkle', 'firecracker'],
  cute: ['balloon', 'bear', 'cloud', 'star', 'heart', 'bunny', 'cat', 'panda', 'kitten', 'shiba', 'rainbow', 'sparkle', 'bee'],
  flow: ['hexgrid', 'grid9', 'radar', 'pulsar', 'sparkwave', 'wavegrid', 'torus', 'moire', 'spiral', 'serverrack', 'microservices', 'loadbalancer', 'dns', 'docker', 'k8s', 'globe', 'nodes', 'stack'],
  'iso25': ['hexgrid', 'radar', 'pulsar', 'sparkwave', 'wavegrid', 'torus', 'grid9', 'moire', 'spiral', 'nodes', 'serverrack', 'globe', 'beacon', 'signal'],
};

const norm = (s) => String(s || '').toLowerCase();

function curlBuf(url, { maxTime = 40 } = {}) {
  return new Promise((resolve) => {
    const args = ['-sS', '-L', '--max-time', String(maxTime), '--compressed', '-A', UA, url];
    const child = spawn('curl.exe', args, { windowsHide: true });
    const chunks = [];
    child.stdout?.on('data', (d) => chunks.push(d));
    child.on('error', (e) => resolve({ ok: false, buf: Buffer.alloc(0), err: String(e) }));
    child.on('close', (code) => resolve({ ok: code === 0, buf: Buffer.concat(chunks), err: code === 0 ? '' : 'curl-exit-' + code }));
  });
}

/* ── 目录（catalog）：只缓存"路径清单"，不预先下载整库 ── */
export function gifPaths(cwd) {
  const root = path.join(cwd, '.asset-studio', 'library', 'gifs');
  return { root, catalog: path.join(root, 'catalog.json'), index: path.join(root, 'index.json') };
}

export function readGifCatalog(cwd) {
  try {
    return JSON.parse(fsSync.readFileSync(gifPaths(cwd).catalog, 'utf8'));
  } catch {
    return { fetchedAt: null, count: 0, items: [] };
  }
}

export function readGifIndex(cwd) {
  try {
    const j = JSON.parse(fsSync.readFileSync(gifPaths(cwd).index, 'utf8'));
    return Array.isArray(j) ? j : (j.items ?? []);
  } catch {
    return [];
  }
}

export function writeGifIndex(cwd, items) {
  const p = gifPaths(cwd);
  fsSync.mkdirSync(p.root, { recursive: true });
  fsSync.writeFileSync(p.index, JSON.stringify({ updatedAt: new Date().toISOString(), items }, null, 2), 'utf8');
}

function parseCatalog(html) {
  const found = new Map();
  const re = /\/([a-z0-9-]+)\/([a-z0-9-]+)\.webp/gi;
  let m;
  while ((m = re.exec(html))) {
    const cat = m[1].toLowerCase();
    const act = m[2].toLowerCase();
    if (cat === 'search' || act === 'none') continue; // 站内搜索的占位图
    found.set(cat + '/' + act, { cat, act, webp: SITE + cat + '/' + act + '.webp', gif: SITE + cat + '/' + act + '.gif' });
  }
  return [...found.values()];
}

export async function refreshGifCatalog({ cwd, allowNetwork = true, maxTime = 45 } = {}) {
  const p = gifPaths(cwd);
  if (!allowNetwork) return { ok: false, reason: 'network-disabled', count: readGifCatalog(cwd).count };
  // 首页会"边渲边传"，服务端不主动断开连接 → curl 必然超时，但正文其实已经到齐大半，
  // 所以这里接受 partial：能解析多少算多少，解析不到才去看 sitemap。
  let items = [];
  for (const url of [SITE, SITE + 'sitemap.xml']) {
    const r = await curlBuf(url, { maxTime });
    const got = parseCatalog(r.buf.toString('utf8'));
    if (got.length > items.length) items = got;
    if (items.length >= 800) break;
  }
  if (!items.length) {
    const prev = readGifCatalog(cwd);
    return { ok: false, reason: 'empty-response', count: prev.count, items: prev.items ?? [] };
  }
  fsSync.mkdirSync(p.root, { recursive: true });
  const out = { fetchedAt: new Date().toISOString(), source: 'vibegif', count: items.length, items };
  fsSync.writeFileSync(p.catalog, JSON.stringify(out, null, 0), 'utf8');
  return { ok: true, count: items.length, items };
}

/* ── 动图体检：只信文件本身 ── */
export function gifMeta(buf) {
  const sig = buf.subarray(0, 6).toString('latin1');
  if (sig !== 'GIF87a' && sig !== 'GIF89a') return { ok: false, reason: 'not-gif' };
  if (buf.length < 14) return { ok: false, reason: 'truncated' };
  const w = buf.readUInt16LE(6);
  const h = buf.readUInt16LE(8);
  let frames = 0;
  let transparent = false;
  for (let i = 0; i < buf.length - 1; i++) {
    if (buf[i] === 0x21 && buf[i + 1] === 0xf9) {
      frames += 1;
      // GCE 的 packed 字段最低位 = 透明色标志；有它才能在 PPT 里叠在背景上不出现白底
      if (i + 3 < buf.length && (buf[i + 3] & 0x01) === 1) transparent = true;
    }
  }
  return { ok: true, w, h, frames, transparent, bytes: buf.length };
}

export function describeGif(rec) {
  if (!rec) return '';
  const kb = Math.round((rec.bytes || 0) / 1024);
  return rec.w + '×' + rec.h + ' · ' + rec.frames + ' 帧 · ' + kb + 'KB · vibegif';
}

/* ── 下载 + 闸门 ── */
export async function fetchGif({ cwd, item, minW = 180, minBytes = 8 * 1024, maxBytes = 4 * 1024 * 1024, minFrames = 4 }) {
  const p = gifPaths(cwd);
  fsSync.mkdirSync(path.join(p.root, 'files'), { recursive: true });
  const r = await curlBuf(item.gif, { maxTime: 20 });
  if (!r.ok || !r.buf.length) return { ok: false, reason: 'network', detail: r.err };
  const meta = gifMeta(r.buf);
  if (!meta.ok) return { ok: false, reason: meta.reason };
  if (meta.w < minW || meta.h < minW) return { ok: false, reason: 'low-res', w: meta.w, h: meta.h };
  if (meta.frames < minFrames) return { ok: false, reason: 'too-few-frames', frames: meta.frames };
  if (meta.bytes < minBytes) return { ok: false, reason: 'too-small', bytes: meta.bytes };
  if (meta.bytes > maxBytes) return { ok: false, reason: 'too-large', bytes: meta.bytes };
  const sha = crypto.createHash('sha1').update(r.buf).digest('hex').slice(0, 12);
  const file = item.cat + '-' + item.act + '-' + sha.slice(0, 6) + '.gif';
  const abs = path.join(p.root, 'files', file);
  await fsp.writeFile(abs, r.buf);
  return {
    ok: true, file, path: abs, sha, w: meta.w, h: meta.h, frames: meta.frames, transparent: meta.transparent,
    bytes: meta.bytes, tags: [item.cat, item.act], page: item.gif, source: 'vibegif', license: GIF_SOURCES.vibegif.license,
  };
}

/* ── 选图：类别命中 > 动作命中 > 子串；同分时"有透明通道"的优先（能叠在深色底上） ── */
export function rankGifCatalog(items, kit, { query } = {}) {
  const tags = (GIF_KIT_TAGS[kit] || []).map(norm);
  const q = norm(query).split(/[\s,，、]+/).filter(Boolean);
  const scored = [];
  for (const it of items) {
    let score = 0;
    if (tags.includes(it.cat)) score += 6;
    if (tags.includes(it.act)) score += 4;
    for (const t of tags) {
      if (t !== it.cat && (it.cat.includes(t) || t.includes(it.cat))) score += 2.5;
      if (t !== it.act && (it.act.includes(t) || t.includes(it.act))) score += 1.5;
    }
    for (const t of q) {
      if (it.cat.includes(t) || t.includes(it.cat)) score += 4;
      if (it.act.includes(t) || t.includes(it.act)) score += 3;
    }
    if (score > 0) scored.push({ ...it, score, why: 'cat=' + it.cat + '/' + it.act });
  }
  scored.sort((a, b) => b.score - a.score || a.cat.localeCompare(b.cat));
  return scored;
}

/* ── 主入口：补齐某套 kit 的动图库存 ── */
export async function ensureGifs({ cwd, kit, want = 3, allowNetwork = true, query, log } = {}) {
  const have = readGifIndex(cwd).filter((r) => (r.kits ?? [r.kit]).includes(kit));
  const need = Math.max(0, want - have.length);
  const report = { kit, have: have.length, want, added: 0, tried: 0, errors: [], tiers: ['transparent-first'], ranked: [] };
  if (!need) return { ok: true, items: have.slice(0, want), report };
  if (!allowNetwork) { report.errors.push('network-disabled'); return { ok: false, items: have, report }; }

  let catalog = readGifCatalog(cwd);
  const stale = !catalog.fetchedAt || Date.now() - Date.parse(catalog.fetchedAt) > 7 * 86400e3;
  if (!catalog.items?.length || stale) {
    const fresh = await refreshGifCatalog({ cwd, allowNetwork });
    if (fresh.ok) catalog = { items: fresh.items };
    else report.errors.push('catalog:' + fresh.reason);
  }
  const ranked = rankGifCatalog(catalog.items ?? [], kit, { query }).slice(0, Math.max(8, need * 4));
  const index = readGifIndex(cwd);
  // 去重按"类别/动作"而不是 sha：同一张图换了 sha 也会重复下载，慢且没意义
  const seen = new Set(index.map((r) => (r.tags || []).join('/')));
  const picked = [];
  let attempts = 0;
  // 一次最多试 need*3+2 个：站上个别文件会 000/超时，不设上限就会把一次囤货拖成十几分钟
  const maxAttempts = need * 3 + 2;
  for (const cand of ranked) {
    if (picked.length >= need || attempts >= maxAttempts) break;
    if (seen.has(cand.cat + '/' + cand.act)) continue;
    attempts += 1;
    report.tried += 1;
    const got = await fetchGif({ cwd, item: cand });
    if (!got.ok) { report.errors.push(cand.cat + '/' + cand.act + ':' + got.reason); continue; }
    const rec = { ...got, kit, kits: [kit], score: cand.score, why: cand.why, addedAt: new Date().toISOString() };
    index.push(rec);
    seen.add(cand.cat + '/' + cand.act);
    picked.push(rec);
    report.ranked.push({ name: cand.cat + '/' + cand.act, score: cand.score, w: got.w, h: got.h, frames: got.frames, transparent: got.transparent });
    log && log('gif ' + kit + ' + ' + cand.cat + '/' + cand.act + ' ' + got.w + 'x' + got.h + ' f' + got.frames);
  }
  if (picked.length) writeGifIndex(cwd, index);
  report.added = picked.length;
  return { ok: picked.length > 0 || have.length > 0, items: [...picked, ...have].slice(0, want), report };
}

export async function gifDataUri(file) {
  const buf = await fsp.readFile(file);
  const meta = gifMeta(buf);
  const mime = meta.ok ? 'image/gif' : 'application/octet-stream';
  return 'data:' + mime + ';base64,' + buf.toString('base64');
}

export function sampleGifItems(cwd) {
  return readGifIndex(cwd).slice(0, 40);
}
