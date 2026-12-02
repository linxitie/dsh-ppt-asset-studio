/**
 * 照片版式：真实图片打底 + 遮罩 + 文字层。
 *
 * 这一层解决的是"矢量画不出真实感"的问题：参考图里雪山、红旗、水彩、星空那几页，
 * 本质是照片 + 遮罩 + 排版。图片由 media.js 合成（裁切/遮罩/调色），这里只负责版式与文字。
 */
import { W, H, esc, mix, nf, fitTitle, textWidth, isCJK } from '../基础绘图/compose.js';

const F = {
  sans: "'Microsoft YaHei','PingFang SC','Noto Sans SC','Source Han Sans SC',system-ui,sans-serif",
  serif: "'Noto Serif SC','Source Han Serif SC','Songti SC','SimSun',serif",
  hand: "'LXGW WenKai','STXingkai','Segoe Print','KaiTi','STKaiti','Microsoft YaHei',cursive",
  mono: "'JetBrains Mono','Cascadia Mono','Consolas',monospace",
};

function text({ str, x, y, size, fill, family = 'sans', weight = 400, anchor = 'start', tracking = 0, opacity = 1 }) {
  return `<text x="${nf(x)}" y="${nf(y)}" font-family="${F[family] || F.sans}" font-size="${nf(size)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${tracking}" opacity="${opacity}">${esc(str)}</text>`;
}

/** 全幅照片封面：图片已合成好遮罩，这里只放文字与细线。 */
export function photoHero({ card, pal, text: t, img }) {
  const dark = t.onDark !== false;
  const ink = dark ? '#FFFFFF' : pal.ink;
  const sub = dark ? 'rgba(255,255,255,0.82)' : pal.sub;
  const accent = t.accent || pal.acc;
  const fit = fitTitle(t.title || '', W * 0.52, 2, 116, 72);
  const baseY = H * 0.5;
  const eyebrowY = baseY - (fit.lines.length - 1) * fit.size * 1.18 - fit.size - 54;

  let s = `<image href="${img}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  // 顶部/底部细渐隐，压住图片噪点、给页脚一点底
  s += `<rect width="${W}" height="${H}" fill="url(#photoVeil)" opacity="${dark ? 0.9 : 0.5}"/>`;
  if (t.eyebrow) s += text({ str: t.eyebrow, x: W * 0.08, y: eyebrowY, size: 26, fill: accent, tracking: 7, weight: 600 });
  s += `<rect x="${W * 0.08}" y="${nf(eyebrowY + 22)}" width="96" height="3" fill="${accent}"/>`;
  const lines = fit.lines.map((ln, i) => text({ str: ln, x: W * 0.08, y: nf(baseY + i * fit.size * 1.18), size: fit.size, fill: ink, family: card?.type?.head === 'serif' ? 'serif' : 'sans', weight: 800, tracking: 1 }));
  // 标题阴影：只给文字，不给整层加模糊，否则糊成一团
  s += `<g filter="url(#photoTitleShadow)">${lines.join('')}</g>`;
  const after = baseY + (fit.lines.length - 1) * fit.size * 1.18;
  if (t.subtitle) s += text({ str: t.subtitle, x: W * 0.08, y: nf(after + 86), size: 30, fill: sub, family: 'serif' });
  if (t.presenter) s += text({ str: t.presenter, x: W * 0.08, y: H - 132, size: 26, fill: sub, tracking: 2 });
  if (t.date) s += text({ str: t.date, x: W - W * 0.08, y: H - 132, size: 22, fill: sub, anchor: 'end', family: 'mono', opacity: 0.8 });
  if (t.footer) s += text({ str: t.footer, x: W - W * 0.08, y: H - 74, size: 20, fill: sub, anchor: 'end', opacity: 0.7 });
  return s;
}

/** 分屏：左图右文（或反之），信息密度高，适合"公司/项目介绍"页。 */
export function photoSplit({ card, pal, text: t, img, side = 'left' }) {
  const imgW = W * 0.54;
  const dark = Boolean(card?.bg?.dark);
  const panel = dark ? pal.bg0 : '#FFFFFF';
  const ink = dark ? '#FFFFFF' : pal.ink;
  const sub = dark ? 'rgba(255,255,255,0.78)' : pal.sub;
  const imgX = side === 'left' ? 0 : W - imgW;
  const panelX = side === 'left' ? imgW : 0;
  const items = (t.items || []).slice(0, 4);
  const notes = t.itemNotes || [];

  let s = `<rect width="${W}" height="${H}" fill="${panel}"/>`;
  s += `<g clip-path="url(#photoHalfClip)"><image href="${img}" x="${imgX}" y="0" width="${imgW}" height="${H}" preserveAspectRatio="xMidYMid slice"/></g>`;
  // 图片内侧压一道窄遮罩，文字才不会贴着图读
  s += `<rect x="${side === 'left' ? imgW - 120 : 0}" y="0" width="120" height="${H}" fill="url(#photoSeam)"/>`;
  s += `<rect x="${imgX}" y="0" width="${imgW}" height="${H}" fill="${pal.acc}" opacity="0.06"/>`;

  const tx = panelX + (side === 'left' ? 92 : 120);
  const tw = W - imgW - 200;
  if (t.eyebrow) s += text({ str: t.eyebrow, x: tx, y: 150, size: 22, fill: pal.acc, tracking: 6, weight: 600 });
  const fit = fitTitle(t.title || '', tw, 3, 68, 44);
  s += fit.lines.map((ln, i) => text({ str: ln, x: tx, y: nf(236 + i * fit.size * 1.2), size: fit.size, fill: ink, weight: 800 })).join('');
  const afterTitle = 236 + (fit.lines.length - 1) * fit.size * 1.2;
  if (t.subtitle) s += text({ str: t.subtitle, x: tx, y: nf(afterTitle + 64), size: 26, fill: sub });
  s += `<rect x="${tx}" y="${nf(afterTitle + 96)}" width="${nf(Math.min(120, tw))}" height="3" fill="${pal.acc}"/>`;
  const listY = afterTitle + 176;
  items.forEach((it, i) => {
    const y = listY + i * 118;
    s += `<circle cx="${tx + 17}" cy="${nf(y - 9)}" r="17" fill="${pal.acc}" opacity="0.14"/>`;
    s += text({ str: String(i + 1), x: tx + 17, y: nf(y - 2), size: 18, fill: pal.acc, anchor: 'middle', family: 'mono', weight: 700 });
    s += text({ str: it, x: tx + 52, y: nf(y), size: 30, fill: ink, weight: 600 });
    if (notes[i]) s += text({ str: notes[i], x: tx + 52, y: nf(y + 38), size: 21, fill: sub });
  });
  s += `<line x1="${tx}" y1="${H - 110}" x2="${W - 120}" y2="${H - 110}" stroke="${pal.sub}" stroke-opacity="0.28"/>`;
  if (t.presenter) s += text({ str: t.presenter, x: tx, y: H - 68, size: 22, fill: sub });
  return s;
}

/** 图文带：上方一条照片带，下方内容区（参考图里"公司简介"那一类）。 */
export function photoBand({ card, pal, text: t, img }) {
  const bandH = H * 0.46;
  const ink = pal.ink;
  let s = `<rect width="${W}" height="${H}" fill="${pal.bg0}"/>`;
  s += `<g clip-path="url(#photoBandClip)"><image href="${img}" x="0" y="0" width="${W}" height="${bandH}" preserveAspectRatio="xMidYMid slice"/></g>`;
  s += `<rect y="${bandH - 160}" width="${W}" height="160" fill="url(#photoFade)"/>`;
  if (t.eyebrow) s += text({ str: t.eyebrow, x: W * 0.08, y: bandH - 96, size: 22, fill: '#FFFFFF', tracking: 6, opacity: 0.92 });
  if (t.title) s += text({ str: t.title, x: W * 0.08, y: bandH - 34, size: 62, fill: '#FFFFFF', weight: 800 });
  const items = (t.items || []).slice(0, 3);
  const notes = t.itemNotes || [];
  items.forEach((it, i) => {
    const x = W * 0.08 + i * (W * 0.278);
    const y = bandH + 128;
    s += `<rect x="${nf(x)}" y="${nf(y - 46)}" width="56" height="3" fill="${pal.acc}"/>`;
    s += text({ str: String(i + 1).padStart(2, '0'), x: nf(x), y: nf(y - 8), size: 20, fill: pal.acc, family: 'mono' });
    s += text({ str: it, x: nf(x), y: nf(y + 44), size: 30, fill: ink, weight: 700 });
    if (notes[i]) s += text({ str: notes[i], x: nf(x), y: nf(y + 92), size: 21, fill: pal.sub });
  });
  if (t.insight) {
    s += `<rect x="${W * 0.08}" y="${H - 176}" width="${W * 0.84}" height="86" fill="${pal.acc}" opacity="0.08"/>`;
    s += text({ str: t.insight, x: W * 0.08 + 28, y: H - 122, size: 24, fill: ink });
  }
  if (t.presenter) s += text({ str: t.presenter, x: W - W * 0.08, y: H - 54, size: 20, fill: pal.sub, anchor: 'end' });
  return s;
}

/** 所有照片版式共用 defs（遮罩/渐隐/标题阴影）。 */
export function photoDefs() {
  return `<defs>
    <filter id="photoTitleShadow" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="10" stdDeviation="18" flood-color="#000000" flood-opacity="0.42"/>
    </filter>
    <linearGradient id="photoVeil" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#04101C" stop-opacity="0.62"/>
      <stop offset="0.46" stop-color="#04101C" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#04101C" stop-opacity="0.28"/>
    </linearGradient>
    <linearGradient id="photoSeam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.22"/>
    </linearGradient>
    <linearGradient id="photoFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0B1524" stop-opacity="0"/>
      <stop offset="1" stop-color="#0B1524" stop-opacity="0.55"/>
    </linearGradient>
    <clipPath id="photoHalfClip"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath>
    <clipPath id="photoBandClip"><rect x="0" y="0" width="${W}" height="${H * 0.46}"/></clipPath>
  </defs>`;
}

/**
 * 照片版式成套：封面 hero / 章节 band / 内容 split / 数据 band。
 * 传进来的 `images` 是已合成好的 data URI（hero 用的遮罩与 split 用的遮罩方向不同，分开传）。
 */
export function composePhotoSet({ card, pal, text: t = {}, images = {}, seed = 1, archetypes = ['cover', 'section', 'content', 'data'] }) {
  const out = [];
  for (const arch of archetypes) {
    let body = '';
    let label = '';
    if (arch === 'cover') {
      body = photoHero({ card, pal, text: t, img: images.hero || images.plain });
      label = '封面';
    } else if (arch === 'section') {
      body = photoHero({ card, pal, text: { ...t, title: t.sectionTitle || t.title, subtitle: t.sectionSub || t.subtitle }, img: images.hero || images.plain });
      label = '章节页';
    } else if (arch === 'content') {
      body = photoSplit({ card, pal, text: t, img: images.split || images.plain });
      label = '内容页';
    } else {
      body = photoBand({ card, pal, text: t, img: images.band || images.plain });
      label = '数据页';
    }
    out.push({ archetype: arch, archetypeName: label, body });
  }
  return out;
}

export { photoDefs as photoDefinitions };
