// 动效帧与海报：两类「非 16:9 静态页」的产物
//  · composeFrames：同一份封面按时间相位重排，产出 GIF 用的帧序列
//  · composePoster：竖版 / 方版海报，背景沿用 16:9 配方做「铺满裁切」，前景另起竖排栅格
import {
  W,
  H,
  esc,
  nf,
  clamp,
  mix,
  mulberry32,
  hashString,
  fitTitle,
  defsShared,
  background,
  resolveText,
  particles,
  vignette,
  grainOverlay,
  stars5,
  seal,
  ribbon,
  bokeh,
  skyline,
  chipLabel,
} from '../基础绘图/compose.js';

const FONT_SANS = "'Microsoft YaHei','PingFang SC','Noto Sans SC','Source Han Sans SC',system-ui,sans-serif";
const FONT_SERIF = "'Songti SC','SimSun','Noto Serif SC','Source Han Serif SC',Georgia,serif";

const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutSine = (t) => -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
const win = (p, a, b) => clamp((p - a) / Math.max(1e-6, b - a), 0, 1);

function fontOf(card, kind) {
  const head = card?.type?.head ?? 'sans';
  if (kind === 'head') return head === 'serif' ? FONT_SERIF : FONT_SANS;
  return FONT_SANS;
}

/**
 * 动效帧：把封面拆成「逐行揭示 + 光带扫过 + 粒子漂浮 + 缓慢推近」四段，
 * 每帧都是完整 SVG（不是动画标签），这样任何栅格化链路都能吃。
 * @returns {{svg:string,index:number,phase:number}[]}
 */
export function composeFrames({ card, pal, seed = 1, text, frames = 24, fps = 12 } = {}) {
  const copy = resolveText(card, text);
  const n = clamp(Math.round(frames) || 24, 8, 60);
  const dark = Boolean(card?.bg?.dark);
  const out = [];
  const rnd = mulberry32(hashString(`${card.id}|${pal.id}|motion|${seed}`));

  // 帧间共享的静态部分：背景、裁切路径、粒子起始位置
  const bg = background(card, pal, mulberry32(hashString(`${card.id}|${pal.id}|mbg|${seed}`)), 'mb');
  const maxW = W - 2 * 240;
  const fitted = fitTitle(copy.title, maxW, 2, 132, 72);
  const titleBase = 560;
  const lineH = Math.round(fitted.size * 1.18);
  const blockTop = titleBase - (fitted.lines.length - 1) * lineH - fitted.size;
  const blockBottom = titleBase + fitted.size * 0.34;

  const pt = Array.from({ length: 26 }, () => ({
    x: rnd() * W,
    y: rnd() * H,
    r: 1.2 + rnd() * 3.4,
    s: 24 + rnd() * 90,
    o: 0.18 + rnd() * 0.5,
  }));

  for (let i = 0; i < n; i += 1) {
    const p = i / n; // 0..1 循环相位
    const zoom = 1 + 0.055 * easeInOutSine(p);
    const eyebrowR = win(p, 0.02, 0.16);
    const subR = win(p, 0.34, 0.5);
    const ribbonR = win(p, 0.4, 0.58);
    const shine = win(p, 0.56, 0.86);

    const titleLines = fitted.lines
      .map((line, idx) => {
        const r = easeOutCubic(win(p, 0.1 + idx * 0.055, 0.32 + idx * 0.055));
        const clipId = `mr${idx}`;
        const clipH = Math.max(1, (fitted.size * 1.22) * r);
        const y = titleBase - (fitted.lines.length - 1 - idx) * lineH;
        return `<clipPath id="${clipId}"><rect x="0" y="${nf(y - fitted.size * 1.02)}" width="${W}" height="${nf(clipH)}"/></clipPath>
<g clip-path="url(#${clipId})" opacity="${nf(r)}">
  <text x="${nf(W / 2)}" y="${nf(y + (1 - r) * 26)}" text-anchor="middle" font-family="${fontOf(card, 'head')}"
        font-size="${nf(fitted.size)}" font-weight="${card?.type?.head === 'hand' ? 600 : card?.type?.weight ?? 700}" letter-spacing="${card?.type?.tracking ?? 4}"
        fill="${pal.ink}" filter="url(#titleShadow)">${esc(line)}</text>
</g>`;
      })
      .join('\n');

    const shineX = -520 + shine * (W + 1040);
    const glowDots = pt
      .map((d, k) => {
        const y = ((d.y - p * d.s * 4) % (H + 80) + H + 80) % (H + 80) - 40;
        const tw = 0.55 + 0.45 * Math.sin((p * 6.283 + k) * 1.7);
        return `<circle cx="${nf(d.x)}" cy="${nf(y)}" r="${nf(d.r)}" fill="${pal.glow ?? pal.acc}" opacity="${nf(d.o * tw)}"/>`;
      })
      .join(String.fromCharCode(10));

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(copy.title)}">
<defs>
  ${defsShared(pal)}
  <linearGradient id="mSweep" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/>
    <stop offset="0.45" stop-color="#FFFFFF" stop-opacity="${dark ? 0.32 : 0.5}"/>
    <stop offset="0.55" stop-color="#FFFFFF" stop-opacity="${dark ? 0.32 : 0.5}"/>
    <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="mTitleBand"><rect x="0" y="${nf(blockTop - fitted.size * 0.4)}" width="${W}" height="${nf(blockBottom - blockTop + fitted.size * 0.8)}"/></clipPath>
  ${bg.defs}
</defs>
<g transform="translate(${W / 2} ${H * 0.62}) scale(${nf(zoom)}) translate(${-W / 2} ${-H * 0.62})">
  ${bg.body}
</g>
<rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg0}" opacity="${dark ? 0.18 : 0.1 * (1 - p)}"/>
<text x="${W / 2}" y="${nf(blockTop - 96)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="26"
      letter-spacing="10" fill="${pal.acc}" opacity="${nf(eyebrowR)}">${esc(copy.eyebrow ?? '')}</text>
${titleLines}
<g clip-path="url(#mTitleBand)" opacity="${nf(shine)}">
  <rect x="${nf(shineX)}" y="${nf(blockTop - fitted.size * 0.4)}" width="360" height="${nf(blockBottom - blockTop + fitted.size * 0.8)}"
        fill="url(#mSweep)" transform="rotate(14 ${nf(shineX)} ${nf(blockTop)})"/>
</g>
<text x="${W / 2}" y="${nf(blockTop + (blockBottom - blockTop) + 120)}" text-anchor="middle" font-family="${FONT_SANS}"
      font-size="38" letter-spacing="2" fill="${pal.sub}" opacity="${nf(subR * 0.95)}">${esc(copy.subtitle ?? '')}</text>
<g opacity="${nf(ribbonR)}" transform="translate(${W / 2} ${nf(H - 300)}) scale(${nf(0.4 + 0.6 * ribbonR)} 1) translate(${-W / 2} ${nf(-(H - 300))})">
  ${ribbon(W / 2, H - 300, 560, pal, copy.presenter ?? '')}
</g>
${glowDots}
${vignette()}
</svg>`;
    out.push({ svg, index: i, phase: Number(p.toFixed(3)) });
  }
  return out;
}

export const POSTER_RATIOS = {
  '9:16': { w: 1080, h: 1920 },
  '4:5': { w: 1200, h: 1500 },
  '3:4': { w: 1200, h: 1600 },
  '1:1': { w: 1200, h: 1200 },
};

/**
 * 竖版海报：背景沿用 16:9 配方「铺满裁切」，前景用竖排栅格重排
 * （眉标 → 巨标题 → 副标 → 分隔线 → 编号要点 → 署名 → 日期），
 * 这样同一张风格卡既能出横版汇报页，也能出朋友圈/展架海报。
 */
export function composePoster({ card, pal, seed = 1, text, ratio = '9:16', overlay = '' } = {}) {
  const dim = POSTER_RATIOS[ratio] ?? POSTER_RATIOS['9:16'];
  const { w, h } = dim;
  const copy = resolveText(card, text);
  const dark = Boolean(card?.bg?.dark);
  const bg = background(card, pal, mulberry32(hashString(`${card.id}|${pal.id}|pbg|${seed}`)), 'pb');

  // object-fit: cover —— 1920×1080 的横版配方铺满竖版画布后居中裁切
  const k = Math.max(w / W, h / H);
  const tx = (w - W * k) / 2;
  const ty = (h - H * k) / 2;

  const m = Math.round(w * 0.088);
  const eyebrowY = Math.round(h * 0.135);
  const titleTop = Math.round(h * (ratio === '1:1' ? 0.26 : 0.30));
  const maxLines = ratio === '1:1' ? 2 : 3;
  const fitted = fitTitle(copy.title, w - m * 2, maxLines, Math.round(w * 0.132), Math.round(w * 0.056));
  const lineH = Math.round(fitted.size * 1.14);
  const titleBottom = titleTop + fitted.lines.length * lineH;
  const subY = titleBottom + Math.round(h * 0.045);
  const ruleY = subY + Math.round(h * 0.038);
  const items = (copy.items ?? []).slice(0, ratio === '1:1' ? 3 : 3);
  const itemsTop = ruleY + Math.round(h * 0.05);
  const presenterY = h - Math.round(h * 0.135);
  const room = presenterY - Math.round(h * 0.075) - itemsTop;
  const rowH = Math.min(Math.round(h * 0.072), items.length ? Math.floor(room / items.length) : 0);

  const titleLines = fitted.lines
    .map((line, i) => `<text x="${m}" y="${nf(titleTop + fitted.size + i * lineH)}" font-family="${fontOf(card, 'head')}"
        font-size="${nf(fitted.size)}" font-weight="${card?.type?.head === 'hand' ? 600 : card?.type?.weight ?? 700}" letter-spacing="${card?.type?.tracking ?? 2}"
        fill="${pal.ink}" filter="url(#titleShadow)">${esc(line)}</text>`)
    .join(String.fromCharCode(10));

  const itemRows = items
    .map((label, i) => {
      const y = itemsTop + i * rowH + Math.round(rowH * 0.5);
      return `<g>
  <rect x="${m}" y="${nf(y - 21)}" width="42" height="42" rx="11" fill="${pal.acc}" fill-opacity="0.14" stroke="${pal.acc}" stroke-opacity="0.45"/>
  <text x="${nf(m + 21)}" y="${nf(y + 3)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="21" font-weight="700" fill="${pal.acc}">${i + 1}</text>
  <text x="${nf(m + 66)}" y="${nf(y + 5)}" font-family="${FONT_SANS}" font-size="${Math.round(w * 0.031)}" font-weight="600" fill="${pal.ink}">${esc(label)}</text>
</g>`;
    })
    .join(String.fromCharCode(10));

  const bigNo = String(copy.sectionNo ?? '01');
  const frameW = Math.max(2, Math.round(w * 0.0035));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(copy.title)}">
<defs>
  ${defsShared(pal)}
  <radialGradient id="pVig" cx="0.5" cy="0.42" r="0.8">
    <stop offset="0.5" stop-color="#000000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000000" stop-opacity="${dark ? 0.44 : 0.16}"/>
  </radialGradient>
  <linearGradient id="pVeil" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${pal.bg0}" stop-opacity="${dark ? 0.34 : 0.05}"/>
    <stop offset="0.34" stop-color="${pal.bg0}" stop-opacity="${dark ? 0.1 : 0.0}"/>
    <stop offset="0.62" stop-color="${pal.bg0}" stop-opacity="${dark ? 0.46 : 0.16}"/>
    <stop offset="1" stop-color="${pal.bg0}" stop-opacity="${dark ? 0.92 : 0.6}"/>
  </linearGradient>
  ${bg.defs}
</defs>
<g transform="translate(${nf(tx)} ${nf(ty)}) scale(${nf(k)})">${bg.body}${overlay}</g>
<rect x="0" y="0" width="${w}" height="${h}" fill="url(#pVeil)"/>
<text x="${w - m}" y="${nf(h * 0.20)}" text-anchor="end" font-family="${FONT_SANS}" font-size="${Math.round(w * 0.26)}"
      font-weight="700" fill="${pal.ink}" opacity="${dark ? 0.1 : 0.08}" letter-spacing="-6">${esc(bigNo)}</text>
${grainOverlay(pal, dark)}
<text x="${m}" y="${eyebrowY}" font-family="${FONT_SANS}" font-size="${Math.round(w * 0.027)}" letter-spacing="9" fill="${pal.acc}">${esc(copy.eyebrow ?? '')}</text>
${titleLines}
<text x="${m}" y="${nf(subY)}" font-family="${FONT_SANS}" font-size="${Math.round(w * 0.034)}" fill="${pal.sub}">${esc(copy.subtitle ?? '')}</text>
<path d="M${m},${nf(ruleY)} L${nf(m + w * 0.26)},${nf(ruleY)}" stroke="${pal.acc}" stroke-width="4"/>
${itemRows}
<rect x="${nf(m)}" y="${nf(presenterY + 26)}" width="${nf(w * 0.5)}" height="1.5" fill="${pal.ink}" opacity="0.22"/>
<text x="${m}" y="${nf(presenterY)}" font-family="${fontOf(card, 'head')}" font-size="${Math.round(w * 0.038)}" letter-spacing="4" fill="${pal.ink}">${esc(copy.presenter ?? '')}</text>
<text x="${m}" y="${nf(presenterY + 62)}" font-family="${FONT_SANS}" font-size="${Math.round(w * 0.024)}" letter-spacing="6" fill="${pal.sub}" opacity="0.7">${esc(copy.date ?? '')}</text>
<rect x="${nf(m / 2)}" y="${nf(m / 2)}" width="${nf(w - m)}" height="${nf(h - m)}" fill="none" stroke="${pal.ink}" stroke-opacity="${dark ? 0.16 : 0.1}" stroke-width="${frameW}"/>
<rect x="0" y="0" width="${w}" height="${h}" fill="url(#pVig)"/>
</svg>`;

  return {
    id: `${card.id}-poster-${pal.id}-${seed.toString(36)}`,
    archetype: 'poster',
    archetypeName: '海报',
    paletteId: pal.id,
    paletteName: pal.name,
    styleId: card.id,
    styleName: card.name,
    width: w,
    height: h,
    ratio,
    title: copy.title,
    svg,
  };
}
