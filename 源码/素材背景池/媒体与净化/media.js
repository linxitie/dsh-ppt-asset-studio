/**
 * 本地真实图库（media）：查询 + 合成 + 内联。
 *
 * 为什么要有这一层：参考图里"真实感"最强的几页（雪山、红旗、水彩花瓣、星空）本质是**照片**，
 * 矢量怎么画都到不了。外部图库在本机不可达（Openverse/Wikimedia 均超时），
 * 所以把用户历史上传的图当成本地图库，用 Pillow 合成成可用的 PPT 背景。
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';

const PY = process.env.DSH_PYTHON || 'python';

/** 读取索引（缺失时返回空，调用方自行回落矢量背景）。 */
export async function loadIndex(cwd) {
  const p = path.join(cwd, '.asset-studio', 'library', 'media', 'index.json');
  try {
    const raw = await fs.readFile(p, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { items: [] };
  }
}

const hex2rgb = (h) => {
  const s = String(h || '').replace('#', '');
  return [parseInt(s.slice(0, 2), 16) || 0, parseInt(s.slice(2, 4), 16) || 0, parseInt(s.slice(4, 6), 16) || 0];
};

function colorDistance(a, b) {
  const [r1, g1, b1] = hex2rgb(a);
  const [r2, g2, b2] = hex2rgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2) / 441.7;
}

/**
 * 按"标签 + 配色 + 比例 + 照片得分"检索。
 * 无标签的 sha256 blob 靠配色与照片得分参与竞争，不会被直接排除。
 */
export function queryMedia(index, { tags = [], colors = [], aspect = 1.777, want = 6, minGray = 14 } = {}) {
  const items = index?.items || [];
  const scored = items.map((it) => {
    let score = 0;
    const hay = (it.tags || []).join(' ').toLowerCase();
    for (const t of tags) {
      const k = String(t).toLowerCase();
      if (!k) continue;
      if (hay.includes(k)) score += 3;
    }
    if (colors.length && it.colors?.length) {
      let best = 1;
      for (const c of colors) for (const pc of it.colors) best = Math.min(best, colorDistance(c, pc.hex));
      score += (1 - best) * 2.4;
    }
    score += (1 - Math.min(1, Math.abs((it.aspect || 1) - aspect) / 1.2)) * 1.2;
    if ((it.gray || 0) >= minGray) score += 0.9; // 灰度方差大 → 更像照片而非纯色块
    if ((it.w || 0) >= 1400) score += 0.35;
    if (it.source?.includes('references')) score += 0.25; // 命名过的参考图优先，语义更可靠
    return { ...it, score: Number(score.toFixed(3)) };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, want);
}

/**
 * 命名参考图库：.asset-studio/library/references/ 下是用户给过的参考图，
 * 文件名形如 "2db616e1-波普-双11促销.png"——把文件名当标签用，比再建一份元数据更可靠。
 */
export function loadReferences(cwd) {
  const dir = path.join(cwd, '.asset-studio', 'library', 'references');
  let names = [];
  try { names = fsSync.readdirSync(dir); } catch { return []; }
  const out = [];
  for (const file of names) {
    if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
    const stem = file.replace(/\.[a-z0-9]+$/i, '');
    const parts = stem.split(/[-_]/).filter(Boolean);
    const tags = parts.filter((x) => !/^[0-9a-f]{6,}$/i.test(x));
    const full = path.join(dir, file);
    let w = 0, h = 0;
    try {
      const buf = fsSync.readFileSync(full);
      if (buf.length > 24) { w = buf.readUInt32BE(16); h = buf.readUInt32BE(20); }
    } catch { /* 尺寸读不到不影响挑选 */ }
    out.push({ id: parts[0], path: full, file, tags, w, h, aspect: h ? w / h : 1.777, source: 'local:references' });
  }
  return out;
}

/** 按标签在命名参考图里挑：命中越多分越高；全不命中时退回全部（附带 score=0，由调用方决定是否展示） */
export function pickReferences(cwd, { tags = [], want = 8 } = {}) {
  const all = loadReferences(cwd);
  const scored = all.map((it) => {
    const hay = it.tags.join(' ').toLowerCase();
    let score = 0;
    for (const t of tags) {
      const k = String(t).toLowerCase();
      if (k && hay.includes(k)) score += 3 + Math.min(2, k.length / 4);
    }
    return { ...it, score: Number(score.toFixed(2)) };
  });
  scored.sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
  return scored.slice(0, Math.max(1, want));
}

function run(cmd, args, timeout = 60000) {
  return new Promise((resolve) => {
    const ps = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    const timer = setTimeout(() => ps.kill(), timeout);
    ps.stdout.on('data', (d) => (out += d.toString()));
    ps.stderr.on('data', (d) => (err += d.toString()));
    ps.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, out, err });
    });
    ps.on('error', (e) => {
      clearTimeout(timer);
      resolve({ code: -1, out: '', err: String(e) });
    });
  });
}

/** 合成一张可直接当背景的 PNG（同参数命中缓存）。 */
export async function composePhoto({ cwd, item, width = 1920, height = 1080, scrim = 'bottom', scrimStrength = 0.8, scrimColor = '000000', duotone = '', blur = 0, vignette = 0.18, saturate = 1, brightness = 1 }) {
  const key = crypto
    .createHash('sha1')
    .update([item.path, width, height, scrim, scrimStrength, scrimColor, duotone, blur, vignette, saturate, brightness].join('|'))
    .digest('hex')
    .slice(0, 10);
  const dir = path.join(cwd, '.asset-studio', 'assets', 'media');
  await fs.mkdir(dir, { recursive: true });
  const out = path.join(dir, `${item.id || 'img'}-${key}.png`);
  try {
    const st = await fs.stat(out);
    if (st.size > 1024) return { ok: true, out, cached: true };
  } catch { /* 未缓存 */ }

  const args = [
    path.join(cwd, 'packages', 'ppt-asset-studio', 'scripts', 'composite.py'),
    '--in', item.path,
    '--out', out,
    '--w', String(width),
    '--h', String(height),
    '--scrim', scrim,
    '--scrim-color', scrimColor,
    '--scrim-strength', String(scrimStrength),
    '--blur', String(blur),
    '--vignette', String(vignette),
    '--saturate', String(saturate),
    '--brightness', String(brightness),
  ];
  if (duotone) args.push('--duotone', duotone);
  const r = await run(PY, args);
  if (r.code !== 0) return { ok: false, error: r.err || r.out || 'composite-failed' };
  return { ok: true, out, cached: false };
}

/** 把 PNG 变成 data URI（SVG 内联后 Chrome 截屏与 pptx 背景都能用）。 */
export async function toDataUri(pngPath) {
  const buf = await fs.readFile(pngPath);
  // 实拍素材是 jpg/webp：mime 写错会让 Chromium 直接拒渲染（表现为整块空白）
  const ext = String(pngPath).toLowerCase();
  const mime = ext.endsWith('.jpg') || ext.endsWith('.jpeg') ? 'image/jpeg' : ext.endsWith('.webp') ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

/** 由提示词里的配色/情绪反推"该找什么样的图"。 */
export function photoIntent({ tags = [], colors = [], mood = '' } = {}) {
  const t = [...tags.map((x) => String(x))];
  if (/红|党建|政务|庆典|年会/.test(mood)) t.push('红金', '党建');
  if (/科技|数字|数据/.test(mood)) t.push('科技', '深蓝');
  if (/清新|教育|水彩|手绘/.test(mood)) t.push('清新', '水彩');
  return { tags: [...new Set(t)], colors };
}
