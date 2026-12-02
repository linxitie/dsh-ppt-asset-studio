/**
 * v3 风格卡：八套"成套版式"（封面/章节/内容/数据/封底）对应八种审美取向。
 * 卡片本身只描述"是什么风格"，像素仍由 lib/v3pages.js 确定性合成。
 */
import { V3_KITS, V3_PALETTES } from './v3.js';
import { V3_DEMO } from './v3demo.js';

const META = {
  ink: { family: '东方 / 文化 / 阅读', mood: '留白、墨色、纸感，安静但有力' },
  classic: { family: '国风 / 政务文化 / 雅集', mood: '青绿山水、绫绢裱边、竖排题字' },
  fresh: { family: '教育 / 课件 / 清新商务', mood: '白纸、绿植、淡彩，干净通透' },
  water: { family: '教育 / 手作 / 温柔叙事', mood: '水彩晕染、撕纸拼贴、花束' },
  pop: { family: '电商 / 促销 / 活动', mood: '高饱和撞色、网点、贴纸，热闹' },
  comic: { family: '年轻 / 潮流 / 校园', mood: '美式漫画、爆炸框、粗描边' },
  cute: { family: '儿童 / 亲子 / 幼教', mood: '奶油底色、圆角、手绘小象气球' },
  flow: { family: '科技 / 数据 / 顶层设计', mood: '淡蓝科技、等距平台、细线网格' },
};

export const V3_CARDS = V3_KITS.map((kit) => {
  const pal = V3_PALETTES[kit.id];
  return {
    id: `v3-${kit.id}`,
    engine: 'v3',
    kit: kit.id,
    name: kit.name,
    family: META[kit.id].family,
    mood: META[kit.id].mood,
    keywords: kit.keywords,
    bg: { kind: kit.bg, dark: false },
    type: { head: kit.id === 'fresh' || kit.id === 'flow' ? 'sans' : 'serif', body: 'sans', weight: 700, tracking: 2 },
    motifs: [],
    palettes: [{ id: kit.id, name: `${kit.name}·主色`, ...pal }],
    copy: { ...V3_DEMO[kit.id] },
  };
});
