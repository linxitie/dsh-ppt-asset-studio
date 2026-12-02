/**
 * XMind 适配器：.xmind 本质是 zip + content.json。
 *
 * 为什么自己写而不是依赖 xmindcli：后者只能导出 md/txt，没有 PNG；而我们需要的「可编辑文件 + 即时预览」
 * 正好可以由「content.json + 同一份布局渲染 PNG」两部分组成。生成后用 XMind 打开仍是原生可编辑脑图。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildDiagram } from './布局引擎.js';
import { normalizeDiagram, FONT_SANS } from './图表规格.js';
import { renderDiagramSvg } from './矢量渲染.js';

const XMIND_CANDIDATES = [
  process.env.XMIND_PATH,
  'C:/Users/21499/AppData/Local/Programs/Xmind/Xmind.exe',
  'C:/Program Files/XMind/XMind.exe',
  'C:/Program Files (x86)/XMind/XMind.exe',
  '/Applications/XMind.app/Contents/MacOS/XMind',
  '/usr/bin/xmind',
];

export function findXmind() {
  for (const p of XMIND_CANDIDATES) {
    if (!p) continue;
    try { if (fs.existsSync(p)) return p; } catch { /* ignore */ }
  }
  return '';
}

function run(cmd, args, timeout = 120000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout, windowsHide: true, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ ok: !err, code: err?.code ?? 0, stdout: String(stdout || ''), stderr: String(stderr || ''), error: err });
    });
  });
}

function pt(px) {
  return Math.max(8, Math.round(px * 0.75)) + 'pt';
}

function topicStyle(level, theme) {
  const root = level === 0;
  const main = level === 1;
  return {
    id: 'style-' + level + '-' + (root ? 'r' : main ? 'm' : 's'),
    properties: {
      'fo:font-family': 'Microsoft YaHei',
      'fo:font-size': root ? '30pt' : main ? '18pt' : '13pt',
      'fo:font-weight': root ? '800' : main ? '600' : '400',
      'fo:color': root ? '#FFFFFF' : theme.ink,
      'fo:text-align': root ? 'center' : 'left',
      'svg:fill': root ? theme.acc : main ? theme.surface : theme.surface2,
      'fill-pattern': 'solid',
      'line-width': root ? '2pt' : '1pt',
      'line-color': root ? theme.acc : theme.line,
      'line-pattern': 'solid',
      'shape-class': root ? 'org.xmind.topicShape.roundedRect' : 'org.xmind.topicShape.roundedRect',
      'line-class': main ? 'org.xmind.branchConnection.roundedElbow' : 'org.xmind.branchConnection.curve',
      'arrow-end-class': 'org.xmind.arrowShape.none',
    },
  };
}

function buildTopics(spec) {
  const nodes = spec.nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const children = new Map(nodes.map((n) => [n.id, []]));
  const roots = [];
  for (const n of nodes) {
    if (n.parent && byId.has(n.parent)) children.get(n.parent).push(n);
    else roots.push(n);
  }
  if (!roots.length) roots.push(nodes[0]);
  let seq = 0;
  const make = (n, level) => {
    const kids = children.get(n.id) || [];
    const topic = {
      id: 'topic-' + (seq++),
      class: 'topic',
      title: n.label + (n.sublabel ? ' · ' + n.sublabel : ''),
      style: topicStyle(level, spec.theme),
    };
    if (kids.length) topic.children = { attached: kids.map((k) => make(k, level + 1)) };
    return topic;
  };
  const rootNode = roots[0];
  const rootTopic = make(rootNode, 0);
  rootTopic.structureClass = spec.type === 'mindmap' ? 'org.xmind.ui.logic.right' : 'org.xmind.ui.logic.right';
  // 非树形图也保留可读性：把没有被父节点接住的节点挂到根上，避免丢失。
  const attached = new Set();
  const walk = (t) => { attached.add(t); for (const c of t.children?.attached || []) walk(c); };
  walk(rootTopic);
  const extra = nodes.filter((n) => n !== rootNode && !children.get(n.parent)?.includes(n) && !n.parent);
  for (const n of extra) {
    if (!rootTopic.children) rootTopic.children = { attached: [] };
    if (!rootTopic.children.attached.some((x) => x.title.startsWith(n.label))) rootTopic.children.attached.push(make(n, 1));
  }
  return rootTopic;
}

export function diagramToXmind(input, opts = {}) {
  const spec = input && input.spec && input.nodes ? input.spec : normalizeDiagram(input);
  const rootTopic = buildTopics(spec);
  const sheet = {
    id: 'sheet-1',
    revisionId: 'rev-1',
    class: 'sheet',
    title: opts.sheetName || spec.title || 'Sheet 1',
    rootTopic,
    topicOverlapping: 'overlap',
    extensions: [{ provider: 'org.xmind.ui.skeleton.structure.style', content: { centralTopic: 'org.xmind.ui.map.clockwise', mainTopic: 'org.xmind.ui.logic.right' } }],
  };
  const content = [sheet];
  const metadata = { dataStructureVersion: '2', creator: { name: 'ppt-asset-studio', version: '1.0' }, layoutEngineVersion: '4' };
  const manifest = { 'file-entries': { 'content.json': {}, 'metadata.json': {} } };
  return { content, metadata, manifest, spec };
}

/** 调 Python 的 zipfile 写 .xmind；不依赖 Node 的第三方 zip 包。 */
export async function writeXmind({ input, output, sheetName, scriptPath }) {
  const payload = diagramToXmind(input, { sheetName });
  const tmp = output + '.json';
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(payload), 'utf8');
  const py = scriptPath || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/xmind-write.py');
  const r = await run(process.env.DSH_PYTHON || 'python', ['-X', 'utf8', py, tmp, output]);
  try { fs.unlinkSync(tmp); } catch { /* ignore */ }
  if (!r.ok || !fs.existsSync(output)) return { ok: false, reason: 'xmind-write-failed', stderr: (r.stderr || r.stdout || '').slice(-1000) };
  const st = fs.statSync(output);
  return { ok: true, path: output, bytes: st.size, topicCount: countTopics(payload.content[0].rootTopic) };
}

function countTopics(t) {
  return 1 + (t.children?.attached || []).reduce((s, c) => s + countTopics(c), 0);
}

/** 读 .xmind：返回 content.json 的根 topic 摘要，用于「回读确认」而不是假装导出成功。 */
export async function readXmind(file, scriptPath) {
  const py = scriptPath || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/xmind-read.py');
  const r = await run(process.env.DSH_PYTHON || 'python', ['-X', 'utf8', py, file]);
  if (!r.ok) return { ok: false, reason: 'xmind-read-failed', stderr: (r.stderr || '').slice(-1000) };
  try {
    const data = JSON.parse(r.stdout);
    return { ok: true, ...data };
  } catch (e) {
    return { ok: false, reason: 'xmind-read-json', message: String(e), stdout: r.stdout.slice(0, 500) };
  }
}

/** 用本机 XMind 打开生成的文件；不阻塞调用，也不把「打开成功」当成导出成功。 */
export function openXmind(file, exe) {
  const bin = exe || findXmind();
  if (!bin) return { ok: false, reason: 'xmind-not-found' };
  try {
    const child = spawn(bin, [file], { detached: true, stdio: 'ignore', windowsHide: false });
    child.unref();
    return { ok: true, path: file, exe: bin };
  } catch (e) {
    return { ok: false, reason: 'xmind-open-failed', message: String(e) };
  }
}

/** XMind 预览：用同一份树布局出 PNG。XMind 自己的截图受窗口大小/缩放影响，不适合直接进 PPT。 */
export async function renderXmindPreview(input, opts = {}) {
  const d = buildDiagram(input, opts);
  const svg = renderDiagramSvg(d);
  return { svg, diagram: d };
}
