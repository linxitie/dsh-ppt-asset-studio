// 四套「警务科技」模版的取图清单。
//
// 为什么把 photo id 钉死，而不是运行时再搜一次：
// 这四套的美感有 70% 来自"这张图配这套版式"——指挥大厅配纯色蒙版、夜色警车配动效叠图，
// 换了图版式就散了。钉 id 让每次生成都是同一套成稿；用户要换图，传 photo 覆盖即可。
//
// id 取自 Pexafy（9 源聚合）入库时的 photo id，落在 .asset-studio/library/photos/index.json 的 file 名里。
export const POLICE_PICKS = {
  A: { cover: '019e19ef', section: '019e21ed', content: '019e2218', closing: '019e21eb' },
  B: { cover: '019e157b', section: '019e1f88-4998', content: '019e1576', closing: '019e1f88-4ef9' },
  C: { cover: '019e1153', section: '019e50f2', content: '019e21ff', closing: '019e1f2d' },
  D: { cover: '019e258d', section: '019e1cc4-dd05', content: '019e1cc4-a072', closing: '019e1f18' },
};

import fsSync from 'node:fs';
import path from 'node:path';

export function readPolicePool(cwd) {
  // police.json：专门给这四套准备的图池（27 张首批 + 5 张机房特写），不跟 harvest 的大池混在一起，
  // 免得某天 harvest 把某张图剔掉，四套模版跟着塌。
  const dir = path.join(cwd, '.asset-studio', 'library', 'photos');
  for (const name of ['police.json', 'index.json']) {
    try {
      const j = JSON.parse(fsSync.readFileSync(path.join(dir, name), 'utf8'));
      const list = Array.isArray(j) ? j : (j.items || []);
      if (list.length) return list;
    } catch { /* 下一份 */ }
  }
  return [];
}

/** 返回 { A: { cover: {path, credit, w, h}, ... }, ... } */
export function pickPolicePhotos(cwd) {
  const pool = readPolicePool(cwd);
  const out = {};
  for (const [sid, pages] of Object.entries(POLICE_PICKS)) {
    out[sid] = {};
    for (const [arch, id] of Object.entries(pages)) {
      const rec = pool.find((r) => String(r.file || r.path || '').includes(id));
      if (rec) out[sid][arch] = { path: rec.path, credit: rec.credit || rec.provider || 'Pexafy', w: rec.w, h: rec.h };
    }
  }
  return out;
}
