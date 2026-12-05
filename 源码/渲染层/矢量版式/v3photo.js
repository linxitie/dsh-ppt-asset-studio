/**
 * v3 封面 · 实拍/艺术图背景层（photo layer）
 *
 * 为什么单开一个模块：矢量封面已经把"材质、层次、家具"做满，但它终究是插画；
 * 参考图里那种密度来自真实图像。这里把图片当"版式的一部分"用，而不是铺一张图再压暗——
 * 三种版式分别对应三类原始素材：
 *   split：竖构图（挂轴、长卷、海报式照片）→ 右侧整幅画心，左侧文字，最不浪费构图
 *   band ：横幅艺术品/纹理 → 下半条撕纸边画带，上半留白给标题，像画册跨页
 *   full ：横构图实拍（风景、科技）→ 满版，左侧用底色渐变撑出文字安全区
 * 文字永远画在图片之后，且遮罩强度按"图片亮度 + 该侧细节密度"决定，保证可读。
 */
import { W, H, nf, mix, mulberry32 } from '../基础绘图/atelier.js';
import { sealMark, verticalText, kicker, F } from '../基础绘图/atelier.js';
import { M, T } from '../../审美层/主题配方/v3.js';

/** 每种 kit 默认用哪种版式（竖构图素材走 split，横幅走 band，实拍走 full） */
export const PHOTO_LAYOUT = {
  ink: 'band', classic: 'band', fresh: 'split', water: 'split', cute: 'split',
  pop: 'band', comic: 'full', flow: 'full',
};

function lum(hex) {
  const s = String(hex).replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 手撕边裁切路径：和 atelier.tornBlock 同一套抖动，但这里要当 clipPath 用 */
function tornPath(id, x, y, w, h, seed = 2, jag = 13, step = 18) {
  const rnd = mulberry32(seed * 977 + 13);
  const pts = [];
  // 四条边都要描：只描上+右两条，Z 会从右下角斜着连回左上角，直接切出一个三角形缺口。
  for (let px = 0; px <= w; px += step) pts.push([x + px, y + (rnd() - 0.5) * 2 * jag]);
  for (let py = 0; py <= h; py += step) pts.push([x + w + (rnd() - 0.5) * 2 * jag, y + py]);
  for (let px = w; px >= 0; px -= step) pts.push([x + px, y + h + (rnd() - 0.5) * 2 * jag]);
  for (let py = h; py >= 0; py -= step) pts.push([x + (rnd() - 0.5) * 2 * jag, y + py]);
  const d = 'M' + pts.map(([px, py]) => nf(px) + ' ' + nf(py)).join(' L ') + ' Z';
  return { id, d };
}

const credit = (bg, pal, x, y, anchor = 'end') => {
  const px = bg.w ? ' · ' + bg.w + 'px' : '';
  if (bg.credit) {
    // 去掉 URL：Pexafy 的 attribution.plain 里带一条 https://pexafy.com/legal/... 链接，
    // 直接截 56 字会把链接截断成"https://pexafy.com/leg"——既不能点也不是署名。
    // 署名要的是"谁 / 哪个库"，来源页在 index.json 里，不靠这行字承载。
    const who = String(bg.credit).replace(/https?:\/\/\S+/g, '').replace(/[()（）\s]+/g, ' ').trim();
    return T(x, y, 'SOURCE · ' + who.slice(0, 52) + px, {
      // 署名经常压在照片上，必须描一圈纸色底边（paint-order=stroke）才读得出来，否则等于没署名
      size: 13, family: 'mono', fill: mix(pal.ink, '#FFFFFF', 0.35), anchor, tracking: 2, opacity: 0.75,
      stroke: pal.bg0, strokeW: 3.2,
    });
  }
  return '';
};

/**
 * 放图片本体。免费图库常常只签发 1280 一档（Pixabay 免费 key 即如此），
 * 拉到 1920 画布上会显出"上采样糊"。与其让它像没对准焦，不如主动加 1.15px 柔化，
 * 把它变成景深——但只在确实不够像素时才做，够 1.15 倍画布就原样上屏。
 */
const srcShown = (bg) => !bg.w || bg.w >= W * 1.15;

/** 版式 A：右幅画心（竖构图素材） */
function photoSplit(pal, rnd, t, bg) {
  const PX = W * 0.535;
  const PW = W - PX;
  let s = '';
  // 画心：先铺一层同色底（避免透明处发黑），再放图；竖长图用 meet 完整呈现
  s += `<rect x="${nf(PX)}" y="0" width="${nf(PW)}" height="${nf(H)}" fill="${mix(pal.bg1, '#FFFFFF', 0.3)}"/>`;
  const imgA = `x="${nf(PX)}" y="0" width="${nf(PW)}" height="${nf(H)}"`;
  s += srcShown(bg)
    ? `<image ${imgA} preserveAspectRatio="xMidYMid slice" href="${bg.href}"/>`
    : `<g filter="url(#phSoft)"><image ${imgA} preserveAspectRatio="xMidYMid slice" href="${bg.href}"/></g>`;
  // 靠文字一侧压一道底色渐隐，让画心与纸面接得住
  s += `<rect x="${nf(PX - 90)}" y="0" width="190" height="${H}" fill="url(#phSeam)" opacity="0.9"/>`;
  s += `<line x1="${nf(PX)}" y1="0" x2="${nf(PX)}" y2="${H}" stroke="${pal.acc}" stroke-width="2" opacity="0.35"/>`;
  // 左侧文字
  s += kicker({ x: M, y: 210, text: t.eyebrow || 'PHOTO EDITION', color: pal.acc });
  // split 的标题只能待在左栏：9 个字 × 132px 会越过 PX，压到照片主体上。
  const tLen = Math.max(4, [...String(t.title || '')].length);
  const size = Math.max(62, Math.min(132, Math.floor((PX - M - 70) / tLen / 1.04)));
  s += T(M, 372, t.title || '', { size, fill: pal.ink, family: 'serif', weight: 800, tracking: 2 });
  s += T(M, 428, t.subtitle || '', { size: 27, fill: mix(pal.ink, '#FFFFFF', 0.3), tracking: 2 });
  s += `<line x1="${M}" y1="486" x2="${M + 150}" y2="486" stroke="${pal.acc}" stroke-width="3" opacity="0.8"/>`;
  const items = (t.items || []).slice(0, 4);
  items.forEach((it, i) => {
    const y = 566 + i * 62;
    s += T(M, y, String(i + 1).padStart(2, '0'), { size: 15, family: 'mono', fill: pal.acc, tracking: 2, opacity: 0.9 });
    s += T(M + 40, y, String(it).slice(0, 22), { size: 21, fill: mix(pal.ink, '#FFFFFF', 0.15) });
    s += `<line x1="${M}" y1="${y + 26}" x2="${M + 420}" y2="${y + 26}" stroke="${pal.ink}" stroke-width="1" opacity="0.1"/>`;
  });
  s += T(M, H - 96, t.presenter || '', { size: 24, fill: mix(pal.ink, '#FFFFFF', 0.25), tracking: 2 });
  s += T(M, H - 62, t.date || '', { size: 16, family: 'mono', fill: mix(pal.ink, '#FFFFFF', 0.45), tracking: 3 });
  s += sealMark({ text: t.seal || '藏', x: W - 132, y: H - 168, size: 76 });
  s += credit(bg, pal, W - 56, H - 34);
  return s;
}

/** 版式 B：下缘撕纸画带（横幅素材） */
function photoBand(pal, rnd, t, bg) {
  // 画带压到 0.50：再低标题区就空出一大块"没人管的白"
  const BY = H * 0.500;
  const BH = H - BY;
  const tear = tornPath('phTear', 0, BY, W, BH, 7, 16, 22);
  let s = '';
  s += `<defs><clipPath id="phTearClip"><path d="${tear.d}"/></clipPath></defs>`;
  const bandImg = `x="-40" y="${nf(BY - 40)}" width="${W + 80}" height="${nf(BH + 120)}"`;
  s += srcShown(bg)
    ? `<g clip-path="url(#phTearClip)"><image ${bandImg} preserveAspectRatio="xMidYMid slice" href="${bg.href}"/></g>`
    : `<g clip-path="url(#phTearClip)" filter="url(#phSoft)"><image ${bandImg} preserveAspectRatio="xMidYMid slice" href="${bg.href}"/></g>`;
  // 撕边是"纸被拉断"的边，不是贴纸边：上沿压一层纸色渐隐 + 一道浅色毛边 + 一道投影，
  // 三样缺一件，画带就会像一张图贴在纸上。
  // 起点必须高于撕边抖动幅度（jag=16）：否则抖动出来的那 16px 图会露在渐隐上方，变成一条锯齿蓝线
  s += `<rect x="0" y="${nf(BY - 26)}" width="${W}" height="64" fill="url(#phFadeIn)" opacity="0.9"/>`;
  s += `<path d="${tear.d}" fill="none" stroke="${mix(pal.bg0, '#FFFFFF', 0.6)}" stroke-width="2.5" opacity="0.75"/>`;
  s += `<rect x="0" y="${nf(BY - 26)}" width="${W}" height="30" fill="url(#phEdgeShade)"/>`;

  // 文字区：kicker → 主标题 → 副题 → 细线，整体上移到视觉中线以上，把"空"留在标题与画带之间
  const TK = H * 0.155;
  s += kicker({ x: M, y: TK, text: t.eyebrow || 'PHOTO EDITION', color: pal.acc });
  s += T(M, TK + 150, t.title || '', { size: 128, fill: pal.ink, family: 'serif', weight: 800, tracking: 2 });
  s += T(M + 4, TK + 206, t.subtitle || '', { size: 27, fill: mix(pal.ink, '#FFFFFF', 0.28), tracking: 2 });
  s += `<line x1="${M}" y1="${nf(TK + 240)}" x2="${M + 132}" y2="${nf(TK + 240)}" stroke="${pal.acc}" stroke-width="3" opacity="0.85"/>`;
  s += verticalText({ str: t.seal || '影像', x: W - 96, y: 96, size: 26, fill: pal.ink, family: 'serif', tracking: 3, opacity: 0.7 });

  // 画带上沿的"图版说明"：一条细线 + 一行等宽小字，是画册跨页的做法，也是页面上最便宜的"家具"
  const cap = 'PLATE 01 · ' + String(t.eyebrow || 'PHOTO').split('·').pop().trim();
  s += `<line x1="${M}" y1="${nf(BY - 46)}" x2="${M + 54}" y2="${nf(BY - 46)}" stroke="${pal.acc}" stroke-width="2" opacity="0.6"/>`;
  s += T(M + 68, BY - 40, cap.toUpperCase(), { size: 14, family: 'mono', fill: mix(pal.ink, '#FFFFFF', 0.42), tracking: 3 });
  // 汇报人/日期放回纸上（图版说明那一行的右端）：压在实拍画带上永远会有"看不清"的那一天
  const who = [t.presenter, t.date].filter(Boolean).join('  ·  ');
  s += T(W - M, BY - 40, who, { size: 17, family: 'sans', fill: mix(pal.ink, '#FFFFFF', 0.42), tracking: 2, anchor: 'end' });
  s += credit(bg, pal, W - 40, H - 34);
  return s;
}

/** 版式 C：满版实拍 + 侧向渐变安全区 */
function photoFull(pal, rnd, t, bg) {
  const dark = lum(pal.bg0) < 0.4;
  const textFill = dark ? '#FFFFFF' : pal.ink;
  const subFill = dark ? mix('#FFFFFF', pal.acc, 0.35) : mix(pal.ink, '#FFFFFF', 0.3);
  let s = '';
  s += srcShown(bg)
    ? `<image x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" href="${bg.href}"/>`
    : `<g filter="url(#phSoft)"><image width="${W + 16}" height="${H + 16}" x="-8" y="-8" preserveAspectRatio="xMidYMid slice" href="${bg.href}"/></g>`;
  // 满版实拍最容易犯的错：只压一层 34% 的底色，标题正好落在亮楼/招牌上。
  // 底色抬到 46%~52%，再把左侧安全区拉到 0.80W，字才压得住任何一张随机图。
  s += `<rect width="${W}" height="${H}" fill="${pal.bg0}" opacity="${dark ? 0.52 : 0.46}"/>`;
  s += `<rect width="${nf(W * 0.80)}" height="${H}" fill="url(#phScrimSide)"/>`;
  s += `<rect x="0" y="${nf(H * 0.72)}" width="${W}" height="${nf(H * 0.28)}" fill="url(#phScrimBottom)"/>`;
  s += kicker({ x: M, y: H * 0.30, text: t.eyebrow || 'PHOTO EDITION', color: pal.acc });
  // 标题按字数缩：9 个字 × 138px 会越过安全区，压到实拍最亮的那块。
  const tLen = Math.max(4, [...String(t.title || '')].length);
  const tSize = Math.max(76, Math.min(138, Math.floor((W * 0.62 - M) / tLen)));
  s += T(M, H * 0.30 + 148, t.title || '', { size: tSize, fill: textFill, family: 'serif', weight: 800, tracking: 2 });
  s += T(M + 4, H * 0.30 + 208, t.subtitle || '', { size: 28, fill: subFill, tracking: 2 });
  s += `<line x1="${M}" y1="${nf(H * 0.30 + 246)}" x2="${M + 150}" y2="${nf(H * 0.30 + 246)}" stroke="${pal.acc}" stroke-width="3" opacity="0.9"/>`;
  s += T(M, H - 92, t.presenter || '', { size: 24, fill: textFill, tracking: 2, opacity: 0.92 });
  s += T(M, H - 58, t.date || '', { size: 15, family: 'mono', fill: subFill, tracking: 3 });
  s += sealMark({ text: t.seal || '影', x: W - 128, y: H - 150, size: 72 });
  s += credit(bg, pal, W - 44, H - 30);
  return s;
}

const PHOTO_DEFS = `
<linearGradient id="phSeam" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="var(--paper)" stop-opacity="0.94"/>
  <stop offset="1" stop-color="var(--paper)" stop-opacity="0"/>
</linearGradient>
<linearGradient id="phFadeIn" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="var(--paper)" stop-opacity="1"/>
  <stop offset="1" stop-color="var(--paper)" stop-opacity="0"/>
</linearGradient>
<linearGradient id="phScrimSide" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="var(--deep)" stop-opacity="0.97"/>
  <stop offset="0.55" stop-color="var(--deep)" stop-opacity="0.82"/>
  <stop offset="1" stop-color="var(--deep)" stop-opacity="0.10"/>
</linearGradient>
<linearGradient id="phScrimBottom" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="var(--deep)" stop-opacity="0"/>
  <stop offset="1" stop-color="var(--deep)" stop-opacity="0.8"/>
</linearGradient>
<filter id="phSoft" x="-8%" y="-8%" width="116%" height="116%">
  <feGaussianBlur stdDeviation="1.15"/>
</filter>
<linearGradient id="phEdgeShade" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="var(--deep)" stop-opacity="0"/>
  <stop offset="1" stop-color="var(--deep)" stop-opacity="0.22"/>
</linearGradient>`;

function defsFor(pal) {
  return PHOTO_DEFS
    .replaceAll('var(--paper)', pal.bg0)
    .replaceAll('var(--deep)', pal.bg0);
}

export { PHOTO_DEFS };

/** 封面入口：layout 由 kit 决定，可被 background.layout 覆盖 */
export function coverPhotoV3({ kit, pal, text: t = {}, seed = 1, background }) {
  // 浅色 kit（flow/fresh/water…）套满版照片时，纸色蒙版会把暗照片洗成灰雾。
  // 浅底一律走 split：左纸右图，文字区不靠压暗去抢可读性。
  const light = lum(pal.bg0) >= 0.6;
  const layout = background.layout || (light ? 'split' : (PHOTO_LAYOUT[kit?.id] || 'full'));
  const rnd = mulberry32(seed * 37 + layout.length);
  const body = layout === 'split' ? photoSplit(pal, rnd, t, background)
    : layout === 'band' ? photoBand(pal, rnd, t, background)
      : photoFull(pal, rnd, t, background);
  return { svg: defsFor(pal) + body, layout };
}
