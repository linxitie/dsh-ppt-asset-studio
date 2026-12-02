// 中国警务/政务背景图补池（2.14）
//
// 现实前提（写进代码，避免以后自己骗自己）：
// 1) Wikimedia Commons / Openverse 在本机网络不可达（fetch failed），
//    所以"开放许可的中国政府公开照片"这条最理想的路走不通。
// 2) Pixabay / Pexels 里几乎没有"中国警务执勤现场"的开放许可照片；
//    用 chinese police 检索回来的多是欧美警车或无关街景。
// 3) 因此本池的定位是"中国语境的城市与公共空间底图"：城市夜景、街景、
//    公共建筑、交通枢纽、路侧摄像头、机房。它们能撑住"公安/政务"的场所感，
//    但不能替代真实现场照——那需要自有素材或授权图库。
// 这一点在返回值的 caveat 与 index 里都写明，不做无根据的暗示。

import fs from 'node:fs';
import path from 'node:path';
import { searchPexafy } from './pexafy.js';
import { fetchPhoto } from './sources.js';

export const CN_SLOTS = [
  { slot: 'city-night', label: '城市夜景 / 天际线', queries: ['shanghai skyline night', 'china city aerial night', 'beijing street night'] },
  { slot: 'street', label: '街道 / 路口 / 车流', queries: ['chinese city street night', 'china road traffic night', 'guangzhou street night'] },
  { slot: 'gov', label: '政务建筑 / 公共建筑', queries: ['china government building', 'chinese public building architecture', 'china museum architecture'] },
  { slot: 'transit', label: '交通枢纽 / 高铁', queries: ['china high speed rail station', 'chinese airport terminal night'] },
  { slot: 'camera', label: '路侧摄像头 / 监控杆', queries: ['cctv camera street china', 'surveillance camera pole city'] },
  { slot: 'idc', label: '机房 / 数据中心', queries: ['data center server room blue', 'network operations center monitors'] },
];

export const CN_CAVEAT = '本池是"中国语境的城市与公共空间底图"（城市夜景/街景/政务建筑/交通枢纽/路侧设备/机房）。'
  + '图库里没有开放许可的"中国警务执勤现场"照片，涉及警员、警车、办案场景请用自有素材或授权图库；'
  + '不要把本池图片描述成真实现场照。';

const INDEX = (cwd) => path.join(cwd, '.asset-studio', 'library', 'photos', 'cn-index.json');

export function readCnIndex(cwd) {
  try {
    return JSON.parse(fs.readFileSync(INDEX(cwd), 'utf8'));
  } catch {
    return { version: 1, caveat: CN_CAVEAT, updatedAt: null, items: [] };
  }
}

function writeCnIndex(cwd, idx) {
  const p = INDEX(cwd);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(idx, null, 2), 'utf8');
  return p;
}

const sha12 = (s) => String(s).replace(/[^a-z0-9]/gi, '').slice(0, 12) || 'x';

/** 抓一批进池：每个 slot 取前 want 张过闸门的图。已存在（同 provider+id）则跳过。 */
export async function harvestCnPool({ cwd, slots, want = 2, allowNetwork = true, log = () => {} }) {
  const idx = readCnIndex(cwd);
  const have = new Set(idx.items.map((r) => r.key));
  const picked = [];
  const errors = [];
  const useSlots = slots && slots.length ? CN_SLOTS.filter((s) => slots.includes(s.slot)) : CN_SLOTS;

  for (const s of useSlots) {
    let got = 0;
    for (const q of s.queries) {
      if (got >= want) break;
      if (!allowNetwork) { errors.push({ slot: s.slot, error: 'offline' }); break; }
      let hits = [];
      try {
        const r = await searchPexafy({ cwd, q, perPage: 8, orientation: 'landscape' });
        hits = r.items || [];
      } catch (e) {
        errors.push({ slot: s.slot, query: q, error: String(e.message || e).slice(0, 80) });
        continue;
      }
      for (const it of hits) {
        if (got >= want) break;
        const key = it.provider + '-' + it.id;
        if (have.has(key)) { got += 1; continue; }
        // 复用既有质量闸门：full 要 1600×900、比例 1.2–2.6、≥60KB
        let res = await fetchPhoto({ cwd, item: it, target: 'full' });
        if (!res.ok) res = await fetchPhoto({ cwd, item: it, target: 'split' });
        if (!res.ok) continue;
        const rec = {
          key, slot: s.slot, slotLabel: s.label, query: q,
          provider: it.provider, license: it.license || '', page: it.page || '',
          credit: String(it.credit || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 60),
          w: res.width || it.w, h: res.height || it.h, bytes: res.bytes || 0,
          file: res.path, addedAt: new Date().toISOString(),
          caveat: s.slot === 'camera' || s.slot === 'idc' ? '' : '场景图，非真实现场照',
        };
        idx.items.push(rec);
        have.add(key);
        picked.push(rec);
        got += 1;
        log('  + ' + s.slot + ' ' + (rec.w + 'x' + rec.h) + ' ' + rec.credit.slice(0, 28));
      }
    }
    if (got === 0) errors.push({ slot: s.slot, error: 'no-candidate-passed-gate' });
  }

  idx.version = 1;
  idx.caveat = CN_CAVEAT;
  idx.updatedAt = new Date().toISOString();
  const file = writeCnIndex(cwd, idx);
  const bySlot = {};
  for (const r of idx.items) bySlot[r.slot] = (bySlot[r.slot] || 0) + 1;
  return { ok: picked.length > 0, added: picked.length, total: idx.items.length, bySlot, file, items: picked, errors, caveat: CN_CAVEAT };
}

/** 按 slot 取图（供合成/预览用），按宽高比接近 16:9 优先。 */
export function cnForSlot(cwd, slot, n = 1) {
  const idx = readCnIndex(cwd);
  return idx.items
    .filter((r) => !slot || r.slot === slot)
    .sort((a, b) => Math.abs(a.w / a.h - 16 / 9) - Math.abs(b.w / b.h - 16 / 9))
    .slice(0, n);
}
