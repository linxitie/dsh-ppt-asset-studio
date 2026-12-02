/**
 * draw.io 适配器：先在本地把几何算好，再写成 mxGraph XML。
 *
 * 关键点：不让 draw.io 自动布局。自动布局会重新量字，PPT 里的换行和方框高度就和预览不一致。
 * 这里每个节点都带确定的 x/y/width/height 和 font-size，draw.io 打开后仍然可编辑。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { FONT_SANS, FONT_MONO } from './图表规格.js';
import { buildDiagram } from './布局引擎.js';

function escapeXmlSafe(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const DRAWIO_CANDIDATES = [
  process.env.DRAWIO_PATH,
  'C:/Program Files/draw.io/draw.io.exe',
  'C:/Program Files (x86)/draw.io/draw.io.exe',
  'D:/思维导图，画图工具/draw io/draw.io/draw.io.exe',
  '/Applications/draw.io.app/Contents/MacOS/draw.io',
  '/usr/bin/drawio',
  '/opt/drawio/drawio',
];

export function findDrawio() {
  for (const p of DRAWIO_CANDIDATES) {
    if (!p) continue;
    try { if (fs.existsSync(p)) return p; } catch { /* ignore */ }
  }
  return '';
}

function run(bin, args, timeout = 120000) {
  return new Promise((resolve) => {
    execFile(bin, args, { timeout, windowsHide: true, maxBuffer: 8 << 20 }, (err, stdout, stderr) => {
      resolve({ ok: !err, code: err?.code ?? 0, stdout: String(stdout || ''), stderr: String(stderr || ''), error: err });
    });
  });
}

function styleFor(n, d) {
  const font = n.kind === 'card' ? FONT_MONO : FONT_SANS;
  const base = [
    'whiteSpace=wrap',
    'html=1',
    'fillColor=' + n.fill,
    'strokeColor=' + n.stroke,
    'fontColor=' + n.ink,
    'fontSize=' + Math.max(10, Math.round(n.titleSize)),
    'fontFamily=' + font.split(',')[0].trim(),
    'align=center',
    'verticalAlign=middle',
    'spacing=8',
    'shadow=0',
    'strokeWidth=1.5',
  ];
  if (n.kind === 'diamond') base.push('shape=rhombus', 'perimeter=rhombusPerimeter');
  else if (n.kind === 'bar') base.push('rounded=1', 'arcSize=10', 'strokeWidth=1');
  else if (n.kind === 'wire') base.push('rounded=1', 'dashed=1', 'dashPattern=7 5', 'fillColor=' + n.fill);
  else base.push('rounded=1', 'arcSize=' + (n.kind === 'pill' ? '50' : '12'));
  if (n.tone === 'accent' || n.tone === 'accent2' || n.tone === 'gold') base.push('fontStyle=1');
  return base.join(';') + ';';
}

function labelOf(n) {
  const lines = [];
  for (const l of n.titleLines || [n.label]) lines.push(l);
  if (n.subLines && n.subLines.length) {
    lines.push('<font style="font-size:' + Math.max(9, Math.round(n.subSize)) + 'px;color:' + n.sub + '">' + n.subLines.join('<br>') + '</font>');
  }
  if (n.bodyLines && n.bodyLines.length) {
    lines.push('<font style="font-size:' + Math.max(9, Math.round(n.bodySize)) + 'px;color:' + n.sub + '">' + n.bodyLines.join('<br>') + '</font>');
  }
  return lines.join('<br>');
}

/** 把布局结果写成 draw.io 的 mxGraphModel。页面尺寸固定 1920x1080，方便直接按槽位插入。 */
export function diagramToDrawio(input, opts = {}) {
  const d = input && input.W && input.H && input.spec && input.nodes ? input : buildDiagram(input, opts);
  const W = d.W, H = d.H;
  const cells = [];
  cells.push('<mxCell id="0"/>');
  cells.push('<mxCell id="1" parent="0"/>');
  // 深色主题的标题是浅色字；draw.io 导出默认白页，不补底色就会出现“白字白底”。
  // 这块底图同时保证导出的 PNG 尺寸就是设计画布，不会被内容 bbox 裁成奇怪比例。
  cells.push('<mxCell id="bg" value="" style="rounded=0;fillColor=' + d.theme.bg + ';strokeColor=none;" vertex="1" parent="1"><mxGeometry x="0" y="0" width="' + W + '" height="' + H + '" as="geometry"/></mxCell>');
  let seq = 2;
  const idOf = new Map();
  const next = (prefix) => prefix + (seq++);
  if (d.title) {
    const tid = next('t');
    const val = '<b style="font-size:' + Math.round(d.title.size) + 'px">' + escapeXmlSafe(d.title.text) + '</b>' +
      (d.title.subtitle ? '<br><span style="font-size:' + Math.round(d.title.subSize) + 'px;color:' + d.theme.sub + '">' + escapeXmlSafe(d.title.subtitle) + '</span>' : '');
    cells.push('<mxCell id="' + tid + '" value="' + escapeXmlSafe(val) + '" style="text;html=1;align=left;verticalAlign=top;fontColor=' + d.theme.ink + ';fontFamily=' + FONT_SANS.split(',')[0].trim() + ';spacing=0;" vertex="1" parent="1"><mxGeometry x="' + d.title.x + '" y="' + (d.title.y - d.title.size) + '" width="' + (W - d.title.x * 2) + '" height="' + (d.title.size + 70) + '" as="geometry"/></mxCell>');
  }
  for (const b of d.bands || []) {
    const bid = next('b');
    if (b.circle) {
      cells.push('<mxCell id="' + bid + '" value="" style="ellipse;fillColor=' + b.fill + ';strokeColor=none;" vertex="1" parent="1"><mxGeometry x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" as="geometry"/></mxCell>');
      continue;
    }
    const label = b.label ? '<span style="font-size:' + Math.round(b.labelSize || 13) + 'px;color:' + (b.labelColor || d.theme.sub) + '">' + escapeXmlSafe(b.label) + '</span>' : '';
    cells.push('<mxCell id="' + bid + '" value="' + escapeXmlSafe(label) + '" style="rounded=0;whiteSpace=wrap;html=1;fillColor=' + b.fill + ';strokeColor=' + (b.stroke === 'none' ? 'none' : b.stroke) + ';fontColor=' + d.theme.sub + ';align=left;verticalAlign=middle;spacingLeft=14;shadow=0;" vertex="1" parent="1"><mxGeometry x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" as="geometry"/></mxCell>');
  }
  for (const g of d.guides || []) {
    if (g.kind === 'ellipse') {
      const gid = next('g');
      cells.push('<mxCell id="' + gid + '" value="" style="ellipse;fillColor=none;strokeColor=' + d.theme.line + ';dashed=1;dashPattern=8 10;opacity=55;" vertex="1" parent="1"><mxGeometry x="' + (g.cx - g.rx) + '" y="' + (g.cy - g.ry) + '" width="' + (g.rx * 2) + '" height="' + (g.ry * 2) + '" as="geometry"/></mxCell>');
    } else if (g.kind === 'rect') {
      const gid = next('g');
      cells.push('<mxCell id="' + gid + '" value="" style="rounded=0;fillColor=none;strokeColor=' + d.theme.line + ';dashed=1;dashPattern=8 8;opacity=55;" vertex="1" parent="1"><mxGeometry x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="' + g.h + '" as="geometry"/></mxCell>');
    }
  }
  for (const n of d.nodes || []) {
    const id = next('n');
    idOf.set(n.id, id);
    cells.push('<mxCell id="' + id + '" value="' + escapeXmlSafe(labelOf(n)) + '" style="' + styleFor(n, d) + '" vertex="1" parent="1"><mxGeometry x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="' + n.h + '" as="geometry"/></mxCell>');
  }
  for (const e of d.edges || []) {
    const from = idOf.get(e.from);
    const to = idOf.get(e.to);
    if (!from || !to) continue;
    const eid = next('e');
    const pts = e.points || [];
    // 关键：把我们算好的折点写进 draw.io。否则 draw.io 会按自己的锚点重排，
    // 一份向右的树会被它画成“从父节点向上/向下再折回来”的怪线。
    const style = 'edgeStyle=none;rounded=1;html=1;strokeColor=' + (e.color || d.theme.line) + ';strokeWidth=' + (e.width || 1.8) + ';fontColor=' + d.theme.ink + ';fontSize=12;labelBackgroundColor=' + (d.theme.dark ? d.theme.surface : '#FFFFFF') + ';endArrow=' + (e.arrow === false ? 'none' : 'block') + ';endFill=1;' + (e.dashed ? 'dashed=1;dashPattern=7 7;' : '');
    const val = e.label ? escapeXmlSafe(e.label) : '';
    const mids = pts.slice(1, -1);
    const way = mids.length ? '<Array as="points">' + mids.map((p) => '<mxPoint x="' + p.x + '" y="' + p.y + '"/>').join('') + '</Array>' : '';
    cells.push('<mxCell id="' + eid + '" value="' + val + '" style="' + style + '" edge="1" parent="1" source="' + from + '" target="' + to + '"><mxGeometry relative="1" as="geometry">' + way + '</mxGeometry></mxCell>');
  }
  if (d.spec.type === 'gantt' && d.periods) {
    d.periods.forEach((p, i) => {
      const id = next('p');
      cells.push('<mxCell id="' + id + '" value="' + escapeXmlSafe(p) + '" style="text;html=1;align=center;verticalAlign=middle;fontColor=' + d.theme.sub + ';fontSize=12;" vertex="1" parent="1"><mxGeometry x="' + (d.chartX + d.colW * i) + '" y="' + (d.headH - 22) + '" width="' + d.colW + '" height="24" as="geometry"/></mxCell>');
    });
  }
  const xml = '<?xml version="1.0" encoding="UTF-8"?><mxfile host="app.diagrams.net" type="device"><diagram id="page-1" name="' + escapeXmlSafe(opts.pageName || d.spec.title || 'diagram') + '"><mxGraphModel dx="1920" dy="1080" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="' + W + '" pageHeight="' + H + '" math="0" shadow="0"><root>' + cells.join('') + '</root></mxGraphModel></diagram></mxfile>';
  return xml;
}

export function writeDrawio(file, xml) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, xml, 'utf8');
  return file;
}

export function pngSize(buf) {
  if (!buf || buf.length < 24) return null;
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/**
 * draw.io CLI 导出。免费版 CLI 已经能处理 -x -f png -t --width -b，不需要打开 GUI。
 * 返回尺寸和体积，调用方可以据此判断是否真的是图而不是空文件。
 */
export async function exportDrawioFile({ input, output, width = 1920, border = 24, transparent = true, drawioPath }) {
  const bin = drawioPath || findDrawio();
  if (!bin) return { ok: false, reason: 'drawio-not-found', candidates: DRAWIO_CANDIDATES.filter(Boolean) };
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const args = ['-x', '-f', 'png', '--width', String(width), '-b', String(border), '-o', output];
  if (transparent) args.push('-t');
  args.push(input);
  const r = await run(bin, args);
  const st = fs.existsSync(output) ? fs.statSync(output) : null;
  if (!r.ok || !st || st.size < 500) return { ok: false, reason: 'drawio-export-failed', code: r.code, stderr: (r.stderr || '').slice(-1200), output, bytes: st?.size || 0 };
  const buf = fs.readFileSync(output);
  const size = pngSize(buf);
  return { ok: true, path: output, bytes: st.size, width: size?.width, height: size?.height, bin };
}
