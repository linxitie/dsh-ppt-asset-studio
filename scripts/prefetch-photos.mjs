/**
 * 预热素材库：把八套 kit 的背景图一次性抓齐（有 key 才有 Pixabay/Pexels，免 key 走 Cleveland/Picsum）。
 * 用法：node scripts/prefetch-photos.mjs [kit...] [--want=2]
 * 为什么要预热：生成时联网会让 compose 从 1s 变成 6s，且首屏容易空；预热后走本地索引，离线也能出图。
 */
import { ensurePhotos, providerStatus } from '../源码/素材背景池/图库接入/sources.js';

const args = process.argv.slice(2);
const wantArg = args.find((a) => a.startsWith('--want='));
const want = wantArg ? Number(wantArg.split('=')[1]) : 2;
const kits = args.filter((a) => !a.startsWith('--'));
const list = kits.length ? kits : ['ink', 'classic', 'fresh', 'water', 'pop', 'comic', 'cute', 'flow'];

const ready = providerStatus().filter((p) => p.ready).map((p) => p.id);
console.log('providers ready:', ready.join(', '));
for (const kit of list) {
  const got = await ensurePhotos({ cwd: process.cwd(), kit, want });
  const okList = got.items.map((i) => `${i.file} ${i.w}x${i.h} ${i.license}`);
  console.log(kit, 'ok=' + okList.length, got.report.fetched.length ? 'new=' + got.report.fetched.length : '', okList.join(' | '));
  const missing = got.report.errors.filter((e) => e.error !== 'no-key');
  if (missing.length) console.log('   errors:', JSON.stringify(missing.slice(0, 3)));
}
