/**
 * 从去字批次报告里归档"人眼验收通过"的图。
 * 为什么不自动全收：QA 只能证明"mask 外没改 + 没检出高置信残字"，
 * 证明不了"大面积文字处没有糊块/接缝"。19 张里 17 张 QA 通过，但人眼只认 5 张。
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, '.asset-studio/library/photos/clean/reference-19');
const REPORT = path.join(SRC_DIR, 'clean-report.json');
const OUT = path.join(ROOT, '素材样张/16-去字素材');
const ARCHIVE = path.join(ROOT, '.asset-studio/library/photos/clean/archive');
const PHOTO_INDEX = path.join(ROOT, '.asset-studio/library/photos/index.json');

const PICKS = [
  { id: '01', name: '01-tech-four-panels.png', note: '四宫格科技架构图：标题/图注/页脚已清，主体线条与光效保留' },
  { id: '02', name: '02-police-2.5d.png', note: '公安 2.5D 多页拼图：大标题与页内标签已清，深蓝底与 2.5D 体块保留' },
  { id: '12', name: '12-forest-bridge.png', note: '梧桐大道实拍：右侧说明文字已清，树影/桥体/路面保留' },
  { id: '13', name: '13-suzhou-cover.png', note: '苏州封面：书法标题、诗句、英文已清，左侧留白与右侧照片保留' },
  { id: '14', name: '14-ship-history.png', note: 'Apex 航运封面：标题/年份/英文已清，底部残留细字裁掉 35px', crop: [0, 0, 994, 430] },
];

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ARCHIVE, { recursive: true });
const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
const byId = new Map(report.results.map((r) => [r.id, r]));
const items = [];
for (const pick of PICKS) {
  const r = byId.get(pick.id);
  if (!r || !r.out || !fs.existsSync(r.out)) throw new Error('missing clean output ' + pick.id);
  let src = r.out;
  let w = r.width, h = r.height;
  if (pick.crop) {
    const tmp = path.join(SRC_DIR, pick.id + '-crop.png');
    const [x, y, x2, y2] = pick.crop;
    const py = "from PIL import Image;im=Image.open(r'" + src.replace(/\\/g, '\\\\') + "');im.crop((" + x + "," + y + "," + x2 + "," + y2 + ")).save(r'" + tmp.replace(/\\/g, '\\\\') + "')";
    execFileSync('python', ['-X', 'utf8', '-c', py], { stdio: 'pipe' });
    src = tmp; w = x2 - x; h = y2 - y;
  }
  const dst = path.join(OUT, pick.name);
  fs.copyFileSync(src, dst);
  fs.copyFileSync(src, path.join(ARCHIVE, pick.name));
  items.push({
    id: pick.id,
    file: '素材样张/16-去字素材/' + pick.name,
    archive: '.asset-studio/library/photos/clean/archive/' + pick.name,
    source: r.source,
    width: w, height: h,
    boxes: r.boxes, iterations: r.iterations,
    qa: r.qa,
    note: pick.note,
  });
}

// 把"人眼验收通过"的模板同步进照片池：这样 photos / compose / auto 都能直接检索到。
// 注意：池里记的是"去字后的用户参考图"，不是图库照片，license 必须如实标注，不能写成可商用。
const KIT_BY_ID = { '01': 'flow', '02': 'flow', '12': 'fresh', '13': 'classic', '14': 'flow' };
const TAGS_BY_ID = {
  '01': ['clean-template', 'tech', 'architecture', 'four-panels', 'background'],
  '02': ['clean-template', 'police', '2.5d', 'architecture', 'dark', 'background'],
  '12': ['clean-template', 'forest', 'bridge', 'nature', 'green', 'background'],
  '13': ['clean-template', 'suzhou', 'chinese', 'cover', 'photo', 'background'],
  '14': ['clean-template', 'shipping', 'blue', 'cover', 'business', 'background'],
};
const photoIndexPath = PHOTO_INDEX;
let photoIndex = { items: [] };
try { photoIndex = JSON.parse(fs.readFileSync(photoIndexPath, 'utf8')); } catch {}
photoIndex.items = Array.isArray(photoIndex.items) ? photoIndex.items : [];
for (const it of items) {
  const abs = path.join(ARCHIVE, path.basename(it.archive));
  const st = fs.statSync(abs);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex').slice(0, 16);
  const rec = {
    ok: true,
    path: abs,
    file: path.basename(abs),
    w: it.width,
    h: it.height,
    type: 'png',
    bytes: st.size,
    sha,
    provider: 'local',
    id: 'clean-' + it.id,
    license: '用户提供参考图（已去字；商用授权未核）',
    page: null,
    credit: '用户提供参考图 · 去字处理',
    query: 'clean-template',
    target: 'full',
    ratio: +(it.width / it.height).toFixed(3),
    kit: KIT_BY_ID[it.id] || 'flow',
    tags: TAGS_BY_ID[it.id] || ['clean-template', 'background'],
    layout: 'full',
    tier: 'native',
    upscale: 1,
    source: 'clean/archive',
    addedAt: new Date().toISOString(),
  };
  const at = photoIndex.items.findIndex((x) => x && (x.id === rec.id || x.path === rec.path));
  if (at >= 0) photoIndex.items[at] = { ...photoIndex.items[at], ...rec };
  else photoIndex.items.push(rec);
}
photoIndex.updatedAt = new Date().toISOString();
fs.writeFileSync(photoIndexPath, JSON.stringify(photoIndex, null, 1), 'utf8');

const index = {
  updatedAt: new Date().toISOString(),
  engine: 'PaddleOCR PP-OCRv5 + LaMa 512 ONNX',
  pooled: items.length,
  reviewed: true,
  accepted: items.length,
  rejected: report.count - items.length,
  policy: 'QA 通过只是门槛；归档另经人眼逐张复核。多页拼图/文字覆盖>30% 的截图不做全页修复，避免把模板内容一起抹掉。',
  items,
  rejectedIds: report.results.filter((r) => !PICKS.some((p) => p.id === r.id)).map((r) => ({ id: r.id, qaPass: r.qa?.pass, maskPct: r.qa?.maskPct, reason: r.reason || 'visual-review-rejected' })),
};
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1), 'utf8');
fs.writeFileSync(path.join(ARCHIVE, 'index.json'), JSON.stringify(index, null, 1), 'utf8');
console.log(JSON.stringify({ ok: true, accepted: items.length, rejected: index.rejected, out: OUT }, null, 2));
