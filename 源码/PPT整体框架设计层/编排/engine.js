/**
 * 版式引擎分派层
 *
 * 为什么需要它：v1 擅长"质感"（纸纹、水彩、影调），v2 擅长"构图"（主视觉占位、
 * 图解式内容页）。同一张风格卡只该走一条路，否则两套背景会互相打架。
 * 所以由 card.engine 声明，这里统一出口，上层（工具/脚本/面板）不需要知道有几种引擎。
 */
import { composeScheme } from '../../渲染层/基础绘图/compose.js';
import { composeV2 } from '../../渲染层/矢量版式/v2.js';
import { composeIsoSet, isoPalette } from '../../渲染层/实拍与场景/iso.js';
import { ARCHETYPES } from '../../渲染层/基础绘图/compose.js';
import { composePhotoSet, photoDefs } from '../../渲染层/实拍与场景/photo.js';
import { composeV3 } from '../../渲染层/矢量版式/v3pages.js';
import { composeIso } from '../../渲染层/矢量版式/v3iso.js';

const NAME_OF = (id) => ARCHETYPES.find((a) => a.id === id)?.name ?? id;

/** 与 composeScheme 返回结构完全一致，便于上层无感替换 */
export function composeSchemeAuto({ card, palette, archetype, seed = 1, text, page = 1, background, motion }) {
  const pal = palette ?? card.palettes?.[0];
  if (card?.engine === 'iso25') {
    const arch = ['cover', 'section', 'content', 'data', 'closing'].includes(archetype) ? archetype : 'cover';
    const svg = composeIso({ archetype: arch, seed, text, page, motion });
    return {
      id: `${card.id}-${arch}-guard-${Number(seed).toString(36)}`,
      archetype: arch,
      archetypeName: NAME_OF(arch),
      paletteId: 'guard',
      paletteName: '警务蓝',
      styleId: card.id,
      styleName: card.name,
      width: 1920,
      height: 1080,
      title: (text && text.title) || card.copy?.title || '',
      svg,
      engine: 'iso25',
    };
  }
  if (card?.engine === 'iso') {
    const arch = ['cover', 'section', 'content', 'data'].includes(archetype) ? archetype : 'cover';
    const [one] = composeIsoSet({ card, pal: isoPalette(pal), seed, text, archetypes: [arch] });
    return {
      id: `${card.id}-${arch}-${pal.id}-${Number(seed).toString(36)}`,
      archetype: arch,
      archetypeName: NAME_OF(arch),
      paletteId: pal.id,
      paletteName: pal.name,
      styleId: card.id,
      styleName: card.name,
      width: 1920,
      height: 1080,
      title: (text && text.title) || card.copy?.title || '',
      svg: one.svg,
      engine: 'iso',
    };
  }
  if (card?.engine === 'v3') {
    const arch = ['cover', 'section', 'content', 'data', 'closing'].includes(archetype) ? archetype : 'cover';
    const svg = composeV3({ card, palette: pal, archetype: arch, seed, text, page, kit: card.kit, background });
    return {
      id: `${card.id}-${arch}-${(pal && pal.id) || 'auto'}-${Number(seed).toString(36)}`,
      archetype: arch,
      archetypeName: NAME_OF(arch),
      paletteId: (pal && pal.id) || 'auto',
      paletteName: (pal && pal.name) || '默认',
      styleId: card.id,
      styleName: card.name,
      width: 1920,
      height: 1080,
      title: (text && text.title) || card.copy?.title || '',
      svg,
      engine: 'v3',
    };
  }
  if (card?.engine !== 'v2') return composeScheme({ card, palette: pal, archetype, seed, text, page });
  const arch = ['cover', 'section', 'content', 'data', 'process', 'closing'].includes(archetype) ? archetype : 'cover';
  const svg = composeV2({ card, palette: pal, archetype: arch, seed, text, page });
  const resolved = { title: (text && text.title) || card.copy?.title || '' };
  return {
    id: `${card.id}-${arch}-${pal.id}-${Number(seed).toString(36)}`,
    archetype: arch,
    archetypeName: NAME_OF(arch),
    paletteId: pal.id,
    paletteName: pal.name,
    styleId: card.id,
    styleName: card.name,
    width: 1920,
    height: 1080,
    title: resolved.title,
    svg,
    engine: 'v2',
  };
}

/** 与 composeSet 同签名，逐页换配色也支持 */
export function composeSetAuto({ card, count = 4, archetypes, paletteIds, seed = 1, text, background, motion } = {}) {
  const wanted = (archetypes && archetypes.length ? archetypes : ['cover', 'section', 'content', 'closing']);
  const n = Math.max(1, Math.min(8, Number(count) || 4));
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const arch = wanted[i % wanted.length];
    const pal =
      paletteIds && paletteIds.length
        ? card.palettes.find((p) => p.id === paletteIds[i % paletteIds.length]) ?? card.palettes[0]
        : card.palettes[i % card.palettes.length];
    out.push(composeSchemeAuto({ card, palette: pal, archetype: arch, seed: (Number(seed) || 1) + i * 7919, text, page: i + 1, background, motion }));
  }
  return out;
}

/**
 * 照片版式：图片先由 media.js 合成好（data URI），这里只做同步装配。
 * 上层拿到结构与其它引擎完全一致，导出/预览/面板都不用改。
 */
export function composePhotoSchemeAuto({ card, palette, archetype, seed = 1, text, images }) {
  const pal = palette ?? card.palettes?.[0];
  const arch = ['cover', 'section', 'content', 'data'].includes(archetype) ? archetype : 'cover';
  const [one] = composePhotoSet({ card, pal, text, images, seed, archetypes: [arch] });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">${photoDefs()}${one.body}</svg>`;
  return {
    id: `${card.id}-${arch}-${pal.id}-${Number(seed).toString(36)}`,
    archetype: arch,
    archetypeName: NAME_OF(arch),
    paletteId: pal.id,
    paletteName: pal.name,
    styleId: card.id,
    styleName: card.name,
    width: 1920,
    height: 1080,
    title: (text && text.title) || card.copy?.title || '',
    svg,
    engine: 'photo',
  };
}
