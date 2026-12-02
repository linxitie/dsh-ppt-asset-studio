/**
 * caps.js — 能力账本：把 KB 的 CAP-A/S/F 三级与本插件的真实实现对上号。
 * 原则：level 只写「现在真能跑通的」，impl 指向可执行入口，note 写清降级点。
 * 用户要求把 F01/F02/F03 从 false 升级为可自动 —— 这里就是升级后的账本。
 */
export const CAPABILITIES = [
  { id: 'CAP-A01', name: '场景判定与结构选择', level: 'auto', impl: 'action=plan', note: '按 KB decision-tables 的 prompt_keywords 命中 SCN/STY/PAL。' },
  { id: 'CAP-A03', name: '行动标题与结论句', level: 'auto', impl: 'autoflow.briefToDeck', note: '标题取用户原话，不编数字；数据缺口写「待补充」。' },
  { id: 'CAP-A05', name: '柱图/条形/折线 + 结论条', level: 'auto', impl: 'v3pages.dataPage', note: '柱高由数值反算，附值标签与结论条。' },
  { id: 'CAP-A08', name: '光扫/路径动效', level: 'auto', impl: 'chrome.sweep_reveal（build/deck）', note: '0.6s 位移 + 200ms 擦除，pptx 原生动画。' },
  { id: 'CAP-S01', name: '布尔运算', level: 'semi', impl: 'v3paths.clip', note: 'SVG 用 clipPath；导出 pptx 时外观正确，但形状不可再拆。' },
  { id: 'CAP-S02', name: '图片填充字', level: 'semi', impl: 'outline + pattern', note: 'SVG 可用 clipPath 填图；pptx 里是图片层，不能改字。' },
  { id: 'CAP-S03', name: '平滑切换 Morph', level: 'semi', impl: 'build/deck transitions', note: '需要前后页同名同类型对象，由生成器保证。' },
  { id: 'CAP-F01', name: '场景还原式选图', level: 'auto', impl: 'scene.restoreScene + composeV3(background)', note: 'Pexafy/Pixabay 语义检索 → 尺寸/比例/体量闸门 → 配色与安静区打分 → 直接把图排进版面；候选与落选原因都返回，可人工换图。' },
  { id: 'CAP-F02', name: '笔画拆分（字体转轮廓）', level: 'auto', impl: 'outline.textToPaths（fontTools）', note: '标题字转真实 path，换机器不掉字；pptx 里作为图形层/图片层，不再依赖字体。' },
  { id: 'CAP-F03', name: '3D 模型', level: 'auto', impl: 'threed.render3D + pptxpoly', note: '参数化长方体/圆柱/圆环/堆叠；每个面是独立多边形，pptx 里可改点改色。任意 GLB 仍不支持（那会变成图片）。' },
  { id: 'CAP-F04', name: '品牌/人物素材生成', level: 'manual', impl: 'references/photo', note: '只取真实授权素材，不生成品牌与人脸。' },
];

export function capabilityReport() {
  const by = (lv) => CAPABILITIES.filter((c) => c.level === lv).map((c) => c.id);
  return {
    updated: '2026-11-27',
    levels: { auto: by('auto'), semi: by('semi'), manual: by('manual') },
    items: CAPABILITIES,
    note: 'auto=一句话可直接出稿；semi=能出但要按 note 验收；manual=必须人工给素材/授权。',
  };
}
