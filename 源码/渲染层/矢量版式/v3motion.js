// 动效层（motion layer）：把 GIF 作为"版式里的一层"接进成稿页，而不是贴一张动图。
//
// 三条纪律：
// 1) 动图只铺在**没有字**的区域。文字安全区一旦被动效穿过，投影仪上就是一团抖动的噪点。
// 2) 一律 screen 混合 + 低透明度 + 羽化遮罩。GIF 本身是 256px 的小图，放大必然发虚；
//    与其硬撑清晰度，不如让它当"环境光"，清晰度交给矢量层。
// 3) 每一层都有对应的 pptx 矩形（MOTION_SLOTS[].pptx）。SVG 里是 screen 混合，
//    PowerPoint 里没有混合模式，就用透明度近似——同一块区域、同一个观感，位置不能漂。
// 不 import atelier：v3pages → v3motion → atelier → compose → cards → v3cards → v3 是环，
// 在模块顶层读 W 会撞 TDZ（Cannot access 'W' before initialization）。这里只用到三个常量。
const W = 1920, H = 1080;
const nf = v => Number(v).toFixed(2);

/* 每套版式的动效槽位：svg 是页面上的铺法，pptx 是导出时的方块（PowerPoint 只认矩形图） */
const scatter = (n, seed) => {
  // 小颗粒、多颗、位置固定：大块 760px 的动图会被看成"背景糊了一块"，
  // 90–190px 的一群才会读成"远处有数据在跳"。
  const out = [];
  let x = seed * 9301 + 49297;
  const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  for (let i = 0; i < n; i++) {
    out.push({
      cx: 0.08 + rnd() * 0.84,
      cy: 0.08 + rnd() * 0.84,
      s: 96 + Math.round(rnd() * 96),
      o: 0.45 + rnd() * 0.55,
    });
  }
  return out;
};

/* 每套版式的动效槽位：svg 是页面上的铺法，pptx 是导出时的方块（PowerPoint 只认矩形图） */
export const MOTION_SLOTS = {
  cover: {
    svg: { x: W * 0.34, y: 0, w: W * 0.66, h: H },
    tiles: scatter(11, 3),
    pptx: { x: W * 0.52, y: H * 0.06, size: 620, alpha: 20 },
  },
  section: {
    svg: { x: W * 0.46, y: H * 0.08, w: W * 0.54, h: H * 0.84 },
    tiles: scatter(8, 7),
    pptx: { x: W * 0.68, y: H * 0.18, size: 560, alpha: 18 },
  },
  closing: {
    svg: { x: W * 0.18, y: H * 0.22, w: W * 0.64, h: H * 0.7 },
    tiles: scatter(7, 11),
    pptx: { x: W * 0.34, y: H * 0.42, size: 520, alpha: 22 },
  },
};

export function motionSlot(archetype) {
  return (MOTION_SLOTS[archetype] ?? MOTION_SLOTS.cover).pptx;
}

/** SVG 动效层：<defs> 自带，插在底色之后、内容之前 */
export function motionLayer({ href, archetype = 'cover', seed = 1, opacity = 0.34 } = {}) {
  if (!href) return '';
  const slot = MOTION_SLOTS[archetype] ?? MOTION_SLOTS.cover;
  const s = slot.svg;
  let defs = '<defs>'
    + '<radialGradient id="moFade" cx="50%" cy="50%" r="60%">'
    + '<stop offset="0.45" stop-color="#fff"/><stop offset="1" stop-color="#000"/>'
    + '</radialGradient>'
    + '<mask id="moMask" maskUnits="userSpaceOnUse" x="' + nf(s.x) + '" y="' + nf(s.y) + '" width="' + nf(s.w) + '" height="' + nf(s.h) + '">'
    + '<rect x="' + nf(s.x) + '" y="' + nf(s.y) + '" width="' + nf(s.w) + '" height="' + nf(s.h) + '" fill="url(#moFade)"/>'
    + '</mask>'
    + '<filter id="moSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>'
    + '</defs>';
  let tiles = '';
  for (const t of slot.tiles) {
    const size = t.s;
    const cx = s.x + s.w * t.cx;
    const cy = s.y + s.h * t.cy;
    tiles += '<image href="' + href + '" x="' + nf(cx - size / 2) + '" y="' + nf(cy - size / 2) + '" width="' + nf(size) + '" height="' + nf(size) + '"'
      + ' preserveAspectRatio="xMidYMid slice" opacity="' + nf((t.o * opacity).toFixed(3)) + '" filter="url(#moSoft)"/>';
  }
  // screen：动图的亮部加到底色上，暗部消失——深色页上像"环境里的电流"，不会出现一块灰方块
  return defs + '<g mask="url(#moMask)" style="mix-blend-mode:screen">' + tiles + '</g>';
}

/** 给 pptx 的图片规格（make-pptx.py 用 alphaModFix 近似 screen） */
export function motionPicture({ file, archetype = 'cover' }) {
  if (!file) return null;
  const p = motionSlot(archetype);
  return { path: file, left: Math.round(p.x), top: Math.round(p.y), width: Math.round(p.size), height: Math.round(p.size), alpha: p.alpha, role: 'motion' };
}
