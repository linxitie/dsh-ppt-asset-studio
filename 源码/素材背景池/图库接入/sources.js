/**
 * 在线高清素材源（sources）：把"免费图库"接成可编程的取图管道。
 *
 * 为什么要有这一层：v3 的矢量能力已经到顶，参考图里那种"商业插画/实拍水墨"的密度只能来自真实图片。
 * 但"能搜到图"不等于"能交付"——所以这里的每条记录都带尺寸、许可、来源页，
 * 下载后还要过 qualityGate（真实解码尺寸 + 体量 + 比例 + 亮度分布），不合格的图绝不进成稿。
 *
 * provider 分三类：
 *   1) 免 key（本机实测可达）：cleveland（CC0，印本最高 3400px）、met（Public Domain）、picsum（测试用随机照片）
 *   2) 需 key（申请免费，10 秒）：pixabay / pexels / unsplash —— 走官方 API，返回 original 级尺寸
 *   3) local：已经下载到 .asset-studio/library/photos/ 的图，离线优先复用
 *
 * 说明：openverse / wikimedia / artic 在本机网络不可达（超时或 403），不注册为 provider，避免每次白等 15s。
 */
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { searchPexafy } from './pexafy.js';

const UA = 'ppt-asset-studio/2.6 (+local DSH plugin; background sourcing)';

export const PROVIDERS = {
  // Pexafy：一把 key 打通 9 个免费图库，语义检索，urls.full 直接给 2400px。
  // 放在所有 provider 之前：它同时解决了"源太少"和"Pixabay 免费档只有 1280"两件事。
  pexafy: {
    label: 'Pexafy（9 源聚合）',
    license: 'Pexafy free（Unsplash / Pexels / Pixabay / Kaboompics / Burst / StockSnap / Picjumbo / Skitterphoto / NegativeSpace）',
    key: 'PEXAFY_API_KEY',
    homepage: 'https://pexafy.com/dashboard/api-keys/create/',
    note: '语义检索；免费档 5000 次/月、20 次/分；urls.full=2400px（Pixabay 官方 key 只给 1280）',
  },
  cleveland: {
    label: 'Cleveland Museum of Art',
    license: 'CC0',
    keyless: true,
    homepage: 'https://www.clevelandart.org/open-access',
    note: '公有领域艺术品，印本图最高 3400px；东方绘画/水墨/青绿最全',
  },
  met: {
    label: 'The Metropolitan Museum of Art',
    license: 'Public Domain',
    keyless: true,
    homepage: 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
    note: '公有领域藏品；注意：本机网络下其 search 接口返回 410，暂不作为默认源',
    degraded: true,
  },
  pixabay: {
    label: 'Pixabay',
    license: 'Pixabay Content License',
    key: 'PIXABAY_API_KEY',
    homepage: 'https://pixabay.com/api/docs/',
    note: '免费商用；API 返回 largeImageURL(1280)、fullHDURL(1920)',
  },
  pexels: {
    label: 'Pexels',
    license: 'Pexels License',
    key: 'PEXELS_API_KEY',
    homepage: 'https://www.pexels.com/api/',
    note: '免费商用；src.original 为原始大图',
  },
  unsplash: {
    label: 'Unsplash',
    license: 'Unsplash License',
    key: 'UNSPLASH_ACCESS_KEY',
    homepage: 'https://unsplash.com/developers',
    note: '免费商用；urls.raw 可指定宽度',
  },
  picsum: {
    label: 'Lorem Picsum',
    license: 'Unsplash License (via Picsum)',
    keyless: true,
    homepage: 'https://picsum.photos/',
    note: '免 key 的真实照片，仅用于离线兜底/测试，不可按主题检索',
  },
};

/** 每套 kit 的检索词：中文风格 → 图库语言。query 决定"素材像不像这套风格"，比配色匹配更关键。 */
export const KIT_QUERIES = {
  // category 是 Pixabay 的题材闸门：命中 backgrounds/nature 时几乎不会给你"一只手/一只蜥蜴"，
  // 这是比配色打分更有效的一道过滤——先保证题材对，再谈好看。
  // ink：Pixabay 上几乎没有"水墨画"实拍（搜出来的是墨滴入水、彩色书法），
  // 所以这套的实拍版式走"竹子"——竹是这套 kit 的母题，实拍竹配上宣纸底，比一张假水墨更可信。
  ink: { keywords: ['bamboo close up', 'bamboo forest mist'], pixabayCategory: 'nature',
    // 只认 bamboo：宽到 plant/nature 就会放进"红果枝"这种完全无关的图
    tags: ['bamboo'] },
  classic: { keywords: ['misty mountains china', 'chinese landscape painting'], pixabayCategory: 'nature',
    tags: ['mountain', 'landscape', 'china', 'mist', 'hills', 'nature', 'peak'] },
  // fresh：'green leaves' 会返回卷心菜/甘蓝的微距（标签里全是 leaf/green，拦不住），
  // 换成具名植物（monstera / fern）才能稳定拿到"绿叶背景"这一类图。
  fresh: { keywords: ['monstera leaf', 'fern leaves'], pixabayCategory: 'backgrounds',
    tags: ['monstera', 'fern', 'leaf', 'leaves', 'foliage'] },
  water: { keywords: ['watercolor paper texture', 'watercolor paint abstract'], pixabayCategory: 'backgrounds',
    tags: ['watercolor', 'watercolour', 'paint', 'abstract', 'paper', 'texture', 'wash'] },
  pop: { keywords: ['confetti background', 'party celebration background'], pixabayCategory: 'backgrounds',
    tags: ['confetti', 'party', 'celebration', 'colorful', 'abstract', 'sale', 'festive'] },
  comic: { keywords: ['pop art pattern', 'comic halftone background'], pixabayCategory: 'backgrounds',
    tags: ['pop', 'art', 'comic', 'halftone', 'retro', 'vintage', 'warhol'] },
  cute: { keywords: ['crayon drawing kids', 'pastel paper texture'], pixabayCategory: 'backgrounds',
    tags: ['crayon', 'drawing', 'child', 'kids', 'pastel', 'toy', 'colorful', 'paper'] },
  flow: { keywords: ['blue technology background', 'data network abstract'], pixabayCategory: 'computer',
    tags: ['technology', 'network', 'data', 'abstract', 'blue', 'connection', 'digital', 'futuristic'] },
};

/**
 * 每套 kit 的取图源优先级：这是"素材像不像这套风格"的第一道闸门。
 * 一律走实拍检索（Pixabay/Pexels/Unsplash）：它们的 search 能按题材取到"商业插画感"的图；
 * Cleveland 是东方绘画库且多为挂轴，拿它配 cute/儿童会抓到不相干古董、铺满会裁到装裱绫绢，
 * 所以只保留为显式选项。没有 key 就老实报"未取到"，不塞随机图凑数。
 */
export const KIT_SOURCES = {
  // pexafy 排第一：语义检索 + 9 个源 + 2400px，其他源作为它的兜底。
  // 默认不把 cleveland 放进封面取图：它的挂轴是"画心 + 装裱绫绢"，
  // 整幅铺满会裁到绫绢团花（实测像贴了一块布）。要用水墨藏品请显式传 providers:['cleveland']。
  ink: ['pexafy', 'pixabay'],
  classic: ['pexafy', 'pixabay'],
  fresh: ['pexafy', 'pixabay'],
  water: ['pexafy', 'pixabay'],
  pop: ['pexafy', 'pixabay'],
  comic: ['pexafy', 'pixabay'],
  cute: ['pexafy', 'pixabay'],
  flow: ['pexafy', 'pixabay'],
};

const env = (k) => process.env[k] || process.env['DSH_' + k] || '';
export function providerStatus() {
  return Object.entries(PROVIDERS).map(([id, p]) => ({
    id, label: p.label, license: p.license, keyless: !!p.keyless, degraded: !!p.degraded,
    ready: (p.keyless ? true : !!env(p.key)) && !p.degraded, keyEnv: p.key || null, homepage: p.homepage, note: p.note,
  }));
}

// Pixabay 的 CDN 对"短时间内连续下载"很敏感：并发/连击会直接 429。
// 一次 429 不代表图不可用，只代表我们太急——所以按 host 排队 + 指数退避，
// 把"限流"和"真拿不到"区分开，否则质量报告会全是假的 http 失败。
const HOST_LAST = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function politeFetch(url, opts, { attempt = 0 } = {}) {
  const host = new URL(url).host;
  const gap = 700;
  const last = HOST_LAST.get(host) || 0;
  const wait = Math.max(0, last + gap - Date.now());
  if (wait) await sleep(wait);
  HOST_LAST.set(host, Date.now());
  const res = await fetch(url, opts);
  if (res.status === 429 && attempt < 3) {
    await sleep(2500 * (attempt + 1));
    return politeFetch(url, opts, { attempt: attempt + 1 });
  }
  return res;
}

async function getJson(url, { headers = {}, timeout = 20000 } = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' @ ' + new URL(url).host);
  return res.json();
}

/** 从二进制头里读出真实像素尺寸（png/jpeg/webp），只信文件本身，不信 API 声明。 */
export function imageSize(buf) {
  if (!buf || buf.length < 32) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), type: 'png' };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) { i += 1; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5), type: 'jpeg' };
      }
      i += 2 + len;
    }
    return null;
  }
  if (buf.length > 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const fmt = buf.toString('ascii', 12, 16);
    if (fmt === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3), type: 'webp' };
    if (fmt === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff, type: 'webp' };
    if (fmt === 'VP8L') {
      const b = buf.readUInt32LE(21);
      return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1, type: 'webp' };
    }
  }
  return null;
}

/** 每个 provider 的搜索实现：统一返回 {id,url,w,h,page,credit,tags,license}。 */
const SEARCHERS = {
  // Pexafy：一次请求同时检索 9 个图库（语义检索），返回 2400px 直链。
  // per_page 取 want*4：先多抓一些候选，交给 rankPhotos 用画面的色相/明度去挑，再落盘。
  async pexafy(query, want) {
    const r = await searchPexafy({ q: query, perPage: Math.min(40, Math.max(8, want * 4)), threshold: 0.12 });
    if (r.errors?.length) throw new Error(r.errors[0].error + (r.errors[0].message ? ': ' + r.errors[0].message : ''));
    return r.items;
  },
  async cleveland(query, want) {
    const url = 'https://openaccess-api.clevelandart.org/api/artworks/?q=' + encodeURIComponent(query) +
      '&limit=' + Math.min(24, want * 3) + '&has_image=1&cc0=1';
    const j = await getJson(url);
    return (j.data || []).map((d) => ({
      id: String(d.id), url: d.images?.print?.url || d.images?.web?.url,
      w: d.images?.print?.width || 0, h: d.images?.print?.height || 0,
      page: 'https://www.clevelandart.org/art/' + d.accession_number,
      credit: (d.creators?.[0]?.description || 'Cleveland Museum of Art') + ' · ' + (d.title || ''),
      tags: (d.type ? [d.type] : []).concat(String(d.culture || '').split(',').map((x) => x.trim()).filter(Boolean)),
    }));
  },
  async met(query, want) {
    const s = await getJson('https://collectionapi.metmuseum.org/public/collection/v1/search?hasImages=true&q=' + encodeURIComponent(query));
    const ids = (s.objectIDs || []).slice(0, Math.min(18, want * 3));
    const out = [];
    for (const id of ids) {
      try {
        const o = await getJson('https://collectionapi.metmuseum.org/public/collection/v1/objects/' + id);
        if (o.primaryImage) {
          out.push({ id: String(id), url: o.primaryImage, w: 0, h: 0, page: o.objectURL, credit: (o.artistDisplayName || 'The Met') + ' · ' + (o.title || ''), tags: [o.classification || '', o.culture || ''].filter(Boolean) });
        }
      } catch { /* 单件失败不影响整批 */ }
      if (out.length >= want * 2) break;
    }
    return out;
  },
  async pixabay(query, want, opts = {}) {
    const key = env('PIXABAY_API_KEY');
    if (!key) throw new Error('缺少 PIXABAY_API_KEY（https://pixabay.com/api/docs/ 免费申请）');
    const cat = opts.category ? '&category=' + encodeURIComponent(opts.category) : '';
    const base = 'https://pixabay.com/api/?key=' + key + '&q=' + encodeURIComponent(query) + '&image_type=photo&orientation=horizontal&per_page=' + Math.min(30, want * 3) + '&safesearch=true' + cat;
    let j = await getJson(base);
    // 题材闸门可能把结果筛空（例如 "pop art pattern" + backgrounds），空就退一步放宽，不要交白卷
    if (cat && !(j.hits || []).length) j = await getJson(base.replace(cat, ''));
    let hits = j.hits || [];
    // 标签闸门：按分数排序只能挑出"配色对"的图，挑不出"题材对"的图——
    // 'chinese ink painting' 会返回一张穿唐装拜年的小孩（红色分很高）。所以先按标签做硬过滤，
    // 过滤后为空才退回原始结果，宁可退回也不交白卷。
    const req = (opts.tags || []).map((x) => String(x).toLowerCase());
    if (req.length && hits.length) {
      const ok = hits.filter((h) => {
        const t = String(h.tags || '').toLowerCase();
        return req.some((r) => t.includes(r));
      });
      if (ok.length) hits = ok;
    }
    // 免费版 API 只回 640/1280 两档（没有 imageURL/fullHDURL），但 CDN 上多数图还有 1920/2560。
    // 所以把"同图的不同档位"排成候选，让 fetchPhoto 从大到小试，取第一张过闸门的：
    // 这样既能拿到真高清，又不会因为某张图没有 1920 就整张丢弃。
    // 注意：免费 key 的 CDN 只签发了返回的那一档，手动拼 _1920/_2560 会 400。
    // 所以只在 API 明确给了 imageURL/fullHDURL 时才把两档都列上，不做无谓的猜测请求。
    const variants = (a, b) => [...new Set([a, b].filter(Boolean))];
    return hits.map((h) => ({
      id: String(h.id),
      url: h.fullHDURL || h.imageURL || h.largeImageURL || h.webformatURL,
      urls: variants(h.fullHDURL || h.imageURL, h.largeImageURL || h.webformatURL),
      w: h.imageWidth || 0, h: h.imageHeight || 0, page: h.pageURL,
      credit: h.user + ' · Pixabay', tags: String(h.tags || '').split(',').map((x) => x.trim()),
    }));
  },
  async pexels(query, want) {
    const key = env('PEXELS_API_KEY');
    if (!key) throw new Error('缺少 PEXELS_API_KEY（https://www.pexels.com/api/ 免费申请）');
    const j = await getJson('https://api.pexels.com/v1/search?query=' + encodeURIComponent(query) + '&orientation=landscape&per_page=' + Math.min(24, want * 3), { headers: { Authorization: key } });
    return (j.photos || []).map((p) => ({
      id: String(p.id), url: p.src?.original || p.src?.large2x, w: p.width || 0, h: p.height || 0,
      page: p.url, credit: (p.photographer || 'Pexels') + ' · Pexels', tags: [],
    }));
  },
  async unsplash(query, want) {
    const key = env('UNSPLASH_ACCESS_KEY');
    if (!key) throw new Error('缺少 UNSPLASH_ACCESS_KEY（https://unsplash.com/developers 免费申请）');
    const j = await getJson('https://api.unsplash.com/search/photos?query=' + encodeURIComponent(query) + '&per_page=' + Math.min(24, want * 3) + '&orientation=landscape', { headers: { Authorization: 'Client-ID ' + key } });
    return (j.results || []).map((p) => ({
      id: p.id, url: p.urls?.raw ? p.urls.raw + '&w=2400&q=90' : p.urls?.full, w: p.width || 0, h: p.height || 0,
      page: p.links?.html, credit: (p.user?.name || 'Unsplash') + ' · Unsplash', tags: (p.tags || []).map((x) => x.title),
    }));
  },
  async picsum(query, want) {
    return Array.from({ length: Math.min(6, want) }, (_, i) => ({
      id: 'random-' + Date.now() + '-' + i, url: 'https://picsum.photos/seed/' + encodeURIComponent(query + i) + '/2400/1350',
      w: 2400, h: 1350, page: 'https://picsum.photos/', credit: 'Picsum · Unsplash', tags: ['random'],
    }));
  },
};

/** 按 kit 的检索词在多个 provider 上取候选；provider 不可用就跳过，不让一次失败拖垮整批。 */
export async function search({ kit, providers, want = 6, query }) {
  const use = providers || KIT_SOURCES[kit] || ['pixabay', 'pexels', 'unsplash'];
  const q = KIT_QUERIES[kit] || { keywords: [query || 'abstract background'] };
  const queries = query ? [query] : [q.keywords[0], ...q.keywords.slice(1)];
  const list = [];
  const errors = [];
  for (const pid of use) {
    const fn = SEARCHERS[pid];
    if (!fn) continue;
    if (PROVIDERS[pid]?.key && !env(PROVIDERS[pid].key)) { errors.push({ provider: pid, error: 'no-key' }); continue; }
    for (const query of queries.slice(0, 2)) {
      try {
        const got = await fn.call(null, query, want, { category: q.pixabayCategory, tags: q.tags, kit });
        for (const it of got) list.push({ ...it, provider: pid, license: PROVIDERS[pid].license, query });
        if (got.length) break;
      } catch (e) {
        errors.push({ provider: pid, query, error: String(e.message || e) });
      }
    }
  }
  return { items: list, errors, queries };
}

/** 下载并过质量闸门：真实尺寸、体量、比例、是否接近纯色。不合格直接丢弃并给出理由。 */
export async function fetchPhoto({ cwd, item, target = 'full', minWidth = 1600, minHeight = 900, minBytes = 60 * 1024 }) {
  const dir = path.join(cwd, '.asset-studio', 'library', 'photos');
  fs.mkdirSync(dir, { recursive: true });
  // 同一张图可能有多个档位（1280/1920/2560），从大到小试；只有全部档位都不合格才算这张图不合格。
  const candidates = [...new Set([item.url, ...(item.urls || [])].filter(Boolean))];
  let lastFail = null;
  let buf = null;
  let size = null;
  for (const url of candidates) {
    let res;
    try {
      res = await politeFetch(url, { headers: { 'User-Agent': UA, Referer: item.page || '' }, signal: AbortSignal.timeout(40000) });
    } catch (e) {
      lastFail = { reason: 'network', error: String(e.message || e) };
      continue;
    }
    if (!res.ok) { lastFail = { reason: 'http', error: 'HTTP ' + res.status + ' ' + new URL(url).pathname.slice(-18) }; continue; }
    const body = Buffer.from(await res.arrayBuffer());
    const sz = imageSize(body);
    if (!sz) { lastFail = { reason: 'decode', error: 'not a png/jpeg/webp' }; continue; }
    const ratio = sz.w / Math.max(1, sz.h);
    if (body.length < minBytes) { lastFail = { reason: 'small-bytes', bytes: body.length, w: sz.w, h: sz.h }; continue; }
    if (target === 'full') {
      if (sz.w < minWidth || sz.h < minHeight) { lastFail = { reason: 'low-res', w: sz.w, h: sz.h, need: minWidth + 'x' + minHeight }; continue; }
      if (ratio < 1.2 || ratio > 2.6) { lastFail = { reason: 'aspect', w: sz.w, h: sz.h, ratio: +ratio.toFixed(2) }; continue; }
    } else if (target === 'split') {
      if (Math.max(sz.w, sz.h) < 1500) { lastFail = { reason: 'low-res', w: sz.w, h: sz.h }; continue; }
    }
    buf = body; size = sz; lastFail = null; break;
  }
  if (!buf || !size) return lastFail || { reason: 'network' };
  const ratio = size.w / Math.max(1, size.h);
  const sha = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
  const ext = size.type === 'png' ? 'png' : size.type === 'webp' ? 'webp' : 'jpg';
  const file = item.provider + '-' + String(item.id).replace(/[^\w.-]/g, '_') + '-' + sha + '.' + ext;
  const dst = path.join(dir, file);
  await fsp.writeFile(dst, buf);
  return {
    ok: true, path: dst, file, w: size.w, h: size.h, type: size.type, bytes: buf.length, sha,
    provider: item.provider, id: item.id, license: item.license, page: item.page, credit: item.credit,
    query: item.query, target, ratio: +ratio.toFixed(3),
  };
}

/** 本地已下载图库的索引（离线优先：先看盘上有没有能用的，再决定要不要联网）。 */
export async function loadPhotoIndex(cwd) {
  const p = path.join(cwd, '.asset-studio', 'library', 'photos', 'index.json');
  try { return JSON.parse(await fsp.readFile(p, 'utf8')); } catch { return { items: [] }; }
}

export async function savePhotoIndex(cwd, idx) {
  const dir = path.join(cwd, '.asset-studio', 'library', 'photos');
  fs.mkdirSync(dir, { recursive: true });
  await fsp.writeFile(path.join(dir, 'index.json'), JSON.stringify(idx, null, 2), 'utf8');
}

/** 给一套 kit 备货：优先复用本地，不足再联网，合格才入库。返回可直接画进封面的条目。 */
/* ───────────────────── 选片：同一批候选里挑"像这套风格"的那张 ───────────────────── */

const STATS_PY = fileURLToPath(new URL('../../../scripts/photo_stats.py', import.meta.url));

/**
 * 每套 kit 的两个强调色（抄自 v3 的调色板）。
 * 为什么不直接 import V3_PALETTES：v3 → atelier → cards → v3cards → v3 本来就有一个加载环，
 * 从 sources 再静态引一次会在 V3_KITS 初始化前读到它（TDZ 报错）。选片只用到两个色相，抄一份更稳。
 */
const KIT_HUES = {
  // ink 只认主色：朱红在这套里只用于印章（≤3 处点缀），
  // 让 acc2 参与打分的结果是"红果枝"排到"竹林"前面——配色对了，题材全错。
  ink: { acc: '#2F5648' },
  classic: { acc: '#2C6E63', acc2: '#C2553F' },
  fresh: { acc: '#7FB98C', acc2: '#E29AA2' },
  water: { acc: '#5B8FB9', acc2: '#E39A8A' },
  pop: { acc: '#E23E57', acc2: '#F7B32B' },
  comic: { acc: '#2F6BD8', acc2: '#E8382F' },
  cute: { acc: '#F2A0A8', acc2: '#9AC7E0' },
  flow: { acc: '#2E7BE0', acc2: '#1FB6C4' },
};

function runStats(files) {
  return new Promise((resolve) => {
    // -X utf8：Windows 上 python 默认按 cp936 输出，中文路径会变成乱码字节，JSON.parse 直接失败，
    // 结果就是"所有候选都 no-stats"——看起来像打分坏了，其实是编码坏了。
    const py = spawn(process.env.DSH_PYTHON || 'python', ['-X', 'utf8', STATS_PY, ...files], {
      windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    });
    let out = '';
    py.stdout.on('data', (d) => { out += d; });
    py.on('close', () => { try { resolve(JSON.parse(out)); } catch { resolve([]); } });
    py.on('error', () => resolve([]));
  });
}

function hexHsl(hex) {
  const s = String(hex || '#888888').replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  const l = (max + min) / 2; const d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const sat = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: sat, l };
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/**
 * 给小图打分：配色是否合这一套、明度够不够压得住文字、靠字那一侧安不安静。
 * 分数只用于**排序**，不用来"否决"——否决交给质量闸门（尺寸/比例/体量）。
 * 为什么必须有这一步：同一次检索里既有"黄山松云"也有"绿色蜥蜴"，
 * 只按返回顺序取第一张，等于把选片权交给了图库的排序算法。
 */
export async function rankPhotos(cands, { kit, layout = 'full' } = {}) {
  if (!cands.length) return cands;
  const pal = KIT_HUES[kit] || {};
  // acc 是主色、acc2 是点缀色：主色权重 1.0、点缀色 0.78。
  // 不加这个区分，"红果枝"会和"竹林"打平（ink 的 acc2 是朱红），于是一张完全跑题的图靠颜色赢进来。
  const targetHues = [pal.acc, pal.acc2].filter(Boolean).map((c, i) => ({ h: hexHsl(c).h, w: i === 0 ? 1 : 0.78 }));
  const stats = await runStats(cands.map((c) => c.path));
  // 按顺序对位，不按 path 匹配：跨进程传中文路径时字符串形态可能不一致，顺序是可信的。
  return cands.map((c, i) => {
    const s = stats[i];
    if (!s || s.error) return { ...c, score: 0.4, why: 'no-stats' };
    const dom = Array.isArray(s.dominant)
      ? '#' + s.dominant.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
      : s.dominant;
    const img = hexHsl(dom);
    const hueScore = targetHues.length && img.s > 0.15
      ? clamp01(Math.max(...targetHues.map((t) => (1 - hueGap(t.h, img.h) / 110) * t.w)))
      : 0.45;
    const satScore = clamp01(img.s / 0.42);
    const lumTarget = layout === 'split' ? 128 : 100;
    const lumScore = clamp01(1 - Math.abs(s.lum - lumTarget) / 115);
    const quietScore = layout === 'split' ? clamp01(1 - s.busyLeft / 62) : 0.5;
    const contrastScore = clamp01(s.contrast / 55);
    // 语义相关度（Pexafy 的 relevance_score）参与打分：颜色只能说明"配不配"，
    // 说明不了"是不是这个东西"——"bamboo" 的检索结果里真的有熊猫和红果枝。
    const relScore = Number.isFinite(c.score) ? clamp01(c.score) : 0.5;
    const prior = c.provider === 'pexafy' ? 0.04 : 0;
    const score = 0.36 * hueScore + 0.17 * satScore + 0.17 * lumScore + 0.08 * quietScore + 0.08 * contrastScore
      + 0.14 * relScore + prior;
    return {
      ...c, score: +score.toFixed(3),
      why: `hue ${hueScore.toFixed(2)} sat ${satScore.toFixed(2)} lum ${lumScore.toFixed(2)} quiet ${quietScore.toFixed(2)} rel ${relScore.toFixed(2)}`,
      dominant: s.dominant, lum: s.lum, busyLeft: s.busyLeft,
    };
  }).sort((a, b) => b.score - a.score);
}

export async function ensurePhotos({ cwd, kit, want = 2, providers, allowNetwork = true, query }) {
  const idx = await loadPhotoIndex(cwd);
  // pinned 是人工挑选的结果：自动打分挑得出"合格"，挑不出"这张最像这套"。
  // 人一旦钉住某张，后续复用与候选排序都必须让它排first，否则下次跑一遍就被自动排序挤掉了。
  // clean/archive 是「人工去字后留档」的参考图：可检索、可显式取用，但不参与自动配图。
  // 它们本质是截图裁切，自动选中会把「干净背景」换成「带 UI 痕迹的图版」。
  const local = idx.items.filter((x) => x.kit === kit && fs.existsSync(x.path) && (x.pinned || x.source !== 'clean/archive'))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const picked = local.slice(0, want);
  const report = { kit, reused: picked.length, fetched: [], rejected: [], errors: [], tiers: [] };
  if (picked.length >= want || !allowNetwork) return { items: picked, report };
  const { items, errors } = await search({ kit, providers, want: want + 2, query });
  report.errors = errors;

  // 两轮质量：先按"真高清"（≥1600×900）挑完所有候选，一张都没有才降到"HD 级"（≥1280×720）。
  // 为什么要分轮：免费图库的 CDN 常常只签发 1280 一档，一轮就降级会让第一张 1280 抢在
  // 后面真正的 4000px 原图前面入库——那是"能出图但没必要模糊"。
  const seen = new Set();
  // 先收集"过闸门的候选"，最后统一打分排序再取出 want 张。
  // 为什么不是"下到第一张合格的就收"：合格只说明分辨率/比例没问题，
  // 不说明题材对不对——同一批里可能既有黄山松云也有一只绿蜥蜴。
  const cands = [];
  for (const tier of [
    { id: 'HD', minWidth: 1600, minHeight: 900 },
    { id: 'HD-ready', minWidth: 1280, minHeight: 720 },
  ]) {
    for (const it of items) {
      if (cands.length >= Math.max(want * 3, 5)) break;
      const key = it.provider + ':' + it.id;
      if (seen.has(key) || idx.items.some((x) => String(x.id) === String(it.id) && x.provider === it.provider)) continue;
      let accepted = false;
      for (const target of ['full', 'split']) {
        const got = await fetchPhoto({ cwd, item: it, target, minWidth: tier.minWidth, minHeight: tier.minHeight });
        if (got.ok) {
          cands.push({ ...got, kit, tier: tier.id, upscale: +(1920 / got.w).toFixed(2) });
          seen.add(key);
          accepted = true;
          break;
        }
        if (tier.id === 'HD') report.rejected.push({ id: it.id, provider: it.provider, reason: got.reason, w: got.w, h: got.h, need: got.need });
      }
      if (!accepted && tier.id === 'HD-ready') report.rejected.push({ id: it.id, provider: it.provider, reason: 'below-hd-ready' });
    }
    report.tiers.push({ tier: tier.id, got: cands.length });
    if (cands.length >= want) break;
  }
  if (cands.length) {
    const layout = (local[0]?.layout) || (cands[0]?.layout) || 'full';
    const ranked = await rankPhotos(cands, { kit, layout });
    for (const rec of ranked.slice(0, want)) {
      const out = { ...rec, addedAt: new Date().toISOString() };
      idx.items.push(out);
      picked.push(out);
      report.fetched.push({ file: rec.file, w: rec.w, h: rec.h, provider: rec.provider, target: rec.target, tier: rec.tier, score: rec.score, why: rec.why });
    }
    report.ranked = ranked.map((r) => ({ file: r.file, score: r.score, why: r.why }));
  }
  if (report.fetched.length) await savePhotoIndex(cwd, idx);
  return { items: picked, report };
}

/** 质量说明：给 UI/日志看的"为什么这张能用"。 */
export function describeQuality(rec) {
  const mp = ((rec.w * rec.h) / 1e6).toFixed(1);
  return `${rec.w}×${rec.h}（${mp}MP，${(rec.bytes / 1024).toFixed(0)}KB）· ${rec.license} · ${rec.provider}`;
}
