
import fs from 'node:fs';
import path from 'node:path';
import { SPEC, renderPage } from './wfstyle.js';

/** 18 页大纲：每页都写「页型 / 结论式标题 / 骨架 / 视觉锤 / 图片位 / 背景」 */
export const NETSEC_OUTLINE = {
  slug: 'netsec-2026',
  title: '网络安全态势报告',
  subtitle: '2026 年度 · 结题验收会',
  meta: ['数据警务领导', '技术人员', '2026.11'],
  palette: { bg: SPEC.bg, sub: SPEC.sub, acc: SPEC.acc, gold: SPEC.gold, paper: SPEC.paper },
  pages: [
    { no: 1, type: 'cover', kicker: 'SECURITY POSTURE · 2026', title: '网络安全态势报告', lead: '一页一结论，看完知道下一步', meta: ['结题验收会', '2026.11'], vertical: '网安态势 · 结题验收', skeleton: '满版深底 + 右侧山峦插画 + 四边细金线', visual: '金线描山的脊线', image: '右侧 50% 山峦插画（程序化）', bg: '深墨绿 #1B2A41 满版' },
    { no: 2, type: 'toc', kicker: 'CONTENTS · 目录', title: '本册讲四件事', items: [
      { t: '态势总览', d: '攻击面在变，先看量级与方向' }, { t: '重点事件', d: '三起真实事件，只讲能复用的教训' },
      { t: '能力建设', d: '监测、研判、处置、复盘四段' }, { t: '验收与路线', d: '指标对得上，下一步才站得住' }],
      skeleton: '左标题 + 右插画 + 四条编号', visual: '编号 01–04 + 金线分隔', image: '右侧山峦', bg: '深墨绿' },
    { no: 3, type: 'content', kicker: 'SUMMARY · 结论摘要', title: '总体可控，短板集中在三处', lead: '先把判断说清楚，再谈做法。',
      bullets: [
        { t: '外部攻击规模化，但被挡在边界', d: '全年 1.24 亿次探测与攻击，98.6% 在边界被拦，未发生进入核心区的成功入侵。' },
        { t: '内部风险比外部更难防', d: '违规查询与弱口令占全部有效告警的 61%，这类风险靠设备补不上，只能靠权限与流程。' },
        { t: '供应链是最大不确定项', d: '三家运维厂商共用同一跳板机，一旦失守就是"合法身份"横向移动。' }],
      verdict: '结论：设备层已经够用，接下来要补的是权限、流程与供应链。', skeleton: '左结论标题 + 三条编号 + 底部结论条', visual: '编号 + 金线', image: '右下淡山', bg: '深墨绿' },
    { no: 4, type: 'section', no2: 1, kicker: '01 · OVERVIEW', title: '态势总览', lead: '先把量级、方向、节奏摆出来', vertical: '态势总览', skeleton: '章节页：巨号编号 + 标题 + 插画', visual: '220px 半透明 01', image: '右侧山峦', bg: '深墨绿' },
    { no: 5, type: 'data', kicker: 'DATA · 全年账本', title: '一年打了一点二四亿次，只漏了三次', stats: [
      { v: '1.24 亿', l: '全年攻击与探测' }, { v: '98.6%', l: '边界拦截率' }, { v: '42 分钟', l: '平均处置时长' }],
      bars: [{ v: 820 }, { v: 1160 }, { v: 980 }, { v: 1420 }, { v: 1310 }, { v: 1680 }, { v: 1920 }],
      verdict: '结论：量在涨、处置在快，唯一没解决的是"发现靠人报"。', skeleton: '三指标 + 七柱 + 结论条', visual: '116pt 大数字', image: '无（数据页不放图）', bg: '深墨绿' },
    { no: 6, type: 'content', kicker: 'THREE LINES', title: '三条主线，其实是一条链', lead: '外部打进来、内部带出去、供应链送进来。',
      bullets: [
        { t: '外部：扫描→撞库→Web 漏洞', d: '占攻击总量 74%，集中在暴露在互联网的 12 个资产。' },
        { t: '内部：越权查询与批量导出', d: '61% 的有效告警来自内部账号的异常行为，而不是设备告警。' },
        { t: '供应链：运维通道即后门', d: '共享跳板机、共享账号、共享 VPN，出事时无法定责到人。' }],
      verdict: '结论：三条线共用一套身份体系，身份不收紧，三条线都堵不住。', skeleton: '三条编号 + 结论条', visual: '编号 + 金线', image: '右下淡山', bg: '深墨绿' },
    { no: 7, type: 'timeline', kicker: 'EVOLUTION', title: '攻击面四年变了三次', steps: [
      { t: '2022', d: '以 Web 漏洞为主' }, { t: '2023', d: '转向账号撞库' }, { t: '2024', d: '供应链与运维通道' }, { t: '2025', d: 'AI 生成钓鱼' }],
      verdict: '结论：每一次变化都不是"更强的攻击"，而是"更合法的入口"。', skeleton: '圆点胶囊时间轴 + 结论条', visual: '金线时间轴 + 青点', image: '无', bg: '深墨绿' },
    { no: 8, type: 'section', no2: 2, kicker: '02 · INCIDENTS', title: '重点事件', lead: '只讲三起，每起给一条能复用的动作', vertical: '重点事件', skeleton: '章节页', visual: '巨号 02', image: '右侧山峦', bg: '深墨绿' },
    { no: 9, type: 'content', kicker: 'CASE 01', title: '勒索病毒：入口是一次远程运维', lead: '2026-03 · 某下属单位 · 影响 6 小时',
      bullets: [
        { t: '入口', d: '厂商远程运维电脑中招，凭已授权的 VPN 通道进入内网。' },
        { t: '扩散', d: '同一套本地管理员口令在 37 台终端复用，横向移动只用了 11 分钟。' },
        { t: '止损', d: '断开运维通道 + 隔离网段，6 小时内清完，未触及核心库。' }],
      verdict: '结论：把"远程运维"当成外部攻击面来管，而不是当成内部便利。', skeleton: '三段式复盘 + 结论条', visual: '三段编号', image: '右下淡山', bg: '深墨绿' },
    { no: 10, type: 'compare', kicker: 'CASE 02', title: '数据泄露：发现比处置慢了三天', cols: [
      { t: '发现侧', items: ['靠群众举报才发现', '日志只留 7 天，回溯断档', '无导出行为基线'] },
      { t: '处置侧', items: ['2 小时定位账号', '4 小时完成阻断', '但证据链已不完整'] }],
      verdict: '结论：发现能力不补，处置再快也只是"事后止损"。', skeleton: '左右等分对照 + 结论条', visual: '两栏卡片 + 金线', image: '无', bg: '深墨绿' },
    { no: 11, type: 'content', kicker: 'CASE 03', title: '供应链：三家厂商共用一台跳板机', lead: '2026-07 · 例行审计发现',
      bullets: [
        { t: '问题', d: '三家运维厂商共用同一台跳板机与同一组账号，操作日志无法归属到人。' },
        { t: '风险', d: '任意一家失守，攻击者就拥有"合法内部身份"，边界设备完全看不到。' },
        { t: '整改', d: '一厂商一账号一通道，跳板机加录屏与命令审计，已上线。' }],
      verdict: '结论：供应链安全的第一步不是查厂商，是让每个动作都能归到人。', skeleton: '三段式 + 结论条', visual: '编号', image: '右下淡山', bg: '深墨绿' },
    { no: 12, type: 'section', no2: 3, kicker: '03 · CAPABILITY', title: '能力建设', lead: '监测、研判、处置、复盘，四段都要能单独验收', vertical: '能力建设', skeleton: '章节页', visual: '巨号 03', image: '右侧山峦', bg: '深墨绿' },
    { no: 13, type: 'content', kicker: 'CAPABILITY', title: '四层能力，缺一层就断链', lead: '不追求"全能平台"，追求每一段都能被验收。',
      bullets: [
        { t: '监测：从"设备告警"到"行为基线"', d: '补上账号维度的基线，才看得见内部风险。' },
        { t: '研判：从"人工翻日志"到"剧本化"', d: '12 个高频场景固化成剧本，平均研判时间从 90 分钟降到 18 分钟。' },
        { t: '处置与复盘：每次事件留一份可复用的清单', d: '不复盘的事件等于没发生，清单进知识库才算闭环。' }],
      verdict: '结论：能力不是买了什么，而是每一段都能被单独验收。', skeleton: '三条编号 + 结论条', visual: '编号', image: '右下淡山', bg: '深墨绿' },
    { no: 14, type: 'compare', kicker: 'TECH VS PEOPLE', title: '技防补短板，人防补盲区', cols: [
      { t: '技防已经到位', items: ['边界阻断 98.6%', '终端覆盖 96%', '日志集中采集完成'] },
      { t: '人防仍是空白', items: ['权限季度复核未落地', '运维录屏刚上线', '值班只能看告警，不会写剧本'] }],
      verdict: '结论：下一年的投入重点应从"买设备"转向"定流程、养人"。', skeleton: '左右等分对照', visual: '两栏卡片', image: '无', bg: '深墨绿' },
    { no: 15, type: 'data', kicker: 'ACCEPTANCE · 验收指标', title: '六项指标，五项达标', stats: [
      { v: '5 / 6', l: '验收指标达标' }, { v: '96%', l: '终端覆盖率' }, { v: '18 分钟', l: '平均研判时长' }],
      bars: [{ v: 96 }, { v: 98 }, { v: 92 }, { v: 88 }, { v: 100 }, { v: 74 }, { v: 90 }],
      verdict: '结论：未达标的是"权限季度复核"，这是流程问题，不是技术问题。', skeleton: '三指标 + 七柱 + 结论条', visual: '116pt 大数字', image: '无', bg: '深墨绿' },
    { no: 16, type: 'content', kicker: 'RISKS', title: '还剩三个真问题', lead: '不是"还需要努力"，是三条具体的缺口。',
      bullets: [
        { t: '日志只留 7 天', d: '等保要求 6 个月，当前存储缺口约 40TB，需要扩容或分级留存。' },
        { t: '权限复核没有责任人', d: '制度写了"每季度复核"，但没写谁复核、复核结果谁签字。' },
        { t: '剧本只覆盖 12 个场景', d: '高频场景还有 9 个没固化，值班仍靠个人经验。' }],
      verdict: '结论：三个问题都不难，难的是给每个问题指定一个人和一个月。', skeleton: '三条编号 + 结论条', visual: '编号', image: '右下淡山', bg: '深墨绿' },
    { no: 17, type: 'timeline', kicker: 'ROADMAP', title: '下一步：三个季度，三件事', steps: [
      { t: 'Q1', d: '日志扩容 + 分级留存' }, { t: 'Q2', d: '权限复核落到人 + 供应链一厂商一通道' }, { t: 'Q3', d: '剧本补到 21 个 + 全员演练' }],
      verdict: '结论：路线图只写三件事，写多了就等于没写。', skeleton: '时间轴 + 结论条', visual: '金线 + 青点', image: '无', bg: '深墨绿' },
    { no: 18, type: 'closing', kicker: 'END', title: '谢谢聆听', lead: '把判断说清楚，把下一步说明白', meta: '指挥中心 · 技术架构组 ｜ 2026.11', skeleton: '封底：山峦 + 居中标题 + 金线', visual: '金线 + 花枝', image: '右侧山峦', bg: '深墨绿' },
  ],
};

export function outlineMarkdown(o = NETSEC_OUTLINE) {
  const L = [];
  L.push('# ' + o.title + '（' + o.subtitle + '）', '');
  L.push('> 共 ' + o.pages.length + ' 页 ｜ 深墨绿满版 + 四边 1px 细金线 ｜ 右侧 50% 插画 ｜ 一页一结论', '');
  o.pages.forEach((p) => {
    L.push('## ' + String(p.no).padStart(2, '0') + '　' + p.title);
    L.push('- 页型：' + p.type + (p.type === 'section' ? '（第 ' + (p.no2 || '') + ' 章）' : ''));
    L.push('- 画面骨架：' + (p.skeleton || ''));
    L.push('- 视觉锤：' + (p.visual || ''));
    L.push('- 图片位：' + (p.image || ''));
    L.push('- 背景：' + (p.bg || ''));
    if (p.verdict) L.push('- 结论条：' + p.verdict.replace(/^结论：/, ''));
    L.push('');
  });
  return L.join('\n');
}

const SCHEMES = [
  { id: 'A', name: 'A 套 · 满版大插画', note: '插画 50%，标题 74pt，最稳的一版，适合主会场' },
  { id: 'B', name: 'B 套 · 留白居中', note: '插画下移到 62%，标题收窄到 64pt，留白更多' },
  { id: 'C', name: 'C 套 · 双线框', note: '内外双金线 + 角标，仪式感更强，适合验收会' },
  { id: 'D', name: 'D 套 · 数据压暗', note: '暗角更重、数字更大，适合数据页多的版本' },
];

/** 四套方案各出 2 页预览（封面 + 数据页），面板生成即显示 */
export function buildSchemes(outline = NETSEC_OUTLINE) {
  const cover = outline.pages.find((p) => p.type === 'cover');
  const data = outline.pages.find((p) => p.photoHref && p.type === 'content') || outline.pages.find((p) => p.type === 'data');
  const cards = [];
  SCHEMES.forEach((s) => {
    [cover, data].forEach((p) => {
      cards.push({
        id: s.id + '-' + p.type,
        styleId: 'netsec-' + s.id,
        archetype: p.type,
        title: s.name + ' · ' + p.title,
        note: s.note,
        svg: renderPage(p, s.id),
      });
    });
  });
  return { schemes: cards, variants: SCHEMES };
}

export function writeLatest(cwd, payload) {
  const dir = path.join(cwd, '.asset-studio');
  fs.mkdirSync(dir, { recursive: true });
  const body = { createdAt: new Date().toISOString(), ...payload };
  fs.writeFileSync(path.join(dir, 'latest.json'), JSON.stringify(body, null, 2), 'utf8');
  return path.join(dir, 'latest.json');
}

/** 把实拍照片挂到页上：只在"需要证据"的页放图，不是每页都塞。
 *  封面 01 / 结论摘要 03 / 三条主线 06 / 勒索复盘 09 / 供应链 11 / 四层能力 13 */
const PHOTO_MAP = { 1: 1, 3: 4, 6: 9, 9: 2, 11: 14, 13: 10 };
const PHOTO_CAP = {
  1: '机房冷通道 · 算力底座',
  3: '攻击日志 · 代码层证据',
  6: '杆载多摄 · 城市感知前端',
  9: '指挥中心大屏 · 多源画面同屏',
  11: '值守席位 · 运维通道留痕',
  13: '城市夜网 · 光流即数据流',
};

export function attachPhotos(cwd, outline = NETSEC_OUTLINE) {
  let recs = [];
  try {
    recs = JSON.parse(fs.readFileSync(path.join(cwd, '.asset-studio', 'wf', 'photos.json'), 'utf8'));
  } catch {
    return outline;
  }
  const clean = (s) => String(s || '').replace(/https?:\/\/\S+/g, '').replace(/[()（）\s]+/g, ' ').trim().slice(0, 44);
  const pages = outline.pages.map((p) => {
    const idx = PHOTO_MAP[p.no];
    const rec = idx != null ? recs[idx] : null;
    if (!rec) return p;
    let b64 = '';
    try {
      b64 = fs.readFileSync(path.join(cwd, rec.small)).toString('base64');
    } catch {
      return p;
    }
    return { ...p, photoHref: 'data:image/jpeg;base64,' + b64, photoCredit: clean(rec.credit), photoCap: PHOTO_CAP[p.no] || '' };
  });
  return { ...outline, pages };
}

export function loadOutline(cwd, slug) {
  const dir = path.join(cwd, '.asset-studio', 'plans');
  try {
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
    const pick = slug ? files.find((f) => f === slug + '.json') : files.sort().reverse()[0];
    if (!pick) return null;
    return JSON.parse(fs.readFileSync(path.join(dir, pick), 'utf8'));
  } catch {
    return null;
  }
}

export function saveOutline(cwd, outline = NETSEC_OUTLINE) {
  const dir = path.join(cwd, '.asset-studio', 'plans');
  fs.mkdirSync(dir, { recursive: true });
  const json = path.join(dir, outline.slug + '.json');
  const md = path.join(dir, outline.slug + '.md');
  fs.writeFileSync(json, JSON.stringify(outline, null, 2), 'utf8');
  fs.writeFileSync(md, outlineMarkdown(outline), 'utf8');
  return { json, md };
}
