// PPTX 导出：把「文字」变成真正可编辑的文本框，把「视觉」留在背景图里。
//
// 为什么这么做：后期要把素材交给 harness 做内容设计，它改的一定是文字；
// 如果文字被栅格化进背景图，就只能重画整页。所以导出时先按 <text> 节点
// 把文字抽出来（并从背景里抠掉），再用 python-pptx 逐条放回成文本框。
//
// 局限（明确写下来，避免误用）：
// - 只在「无 transform 的顶层 <text>」上提取；旋转/倾斜的文字（印章、便签）
//   仍烘焙在背景里，因为它们本身是装饰，不是正文。
// - 卡片、色块、线条仍是位图。要矢量可编辑请用 SVG（PPT 里可"转换为形状"）。

import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const DESIGN_W = 1920;
const DESIGN_H = 1080;
const EMU_W = 12192000; // 13.333in，16:9
const EMU_H = 6858000;
const EMU_PER_PX = EMU_W / DESIGN_W; // 6350

function unescapeXml(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function isCJK(ch) {
  const c = ch.codePointAt(0);
  return (
    (c >= 0x3040 && c <= 0x30ff) ||
    (c >= 0x3400 && c <= 0x9fff) ||
    (c >= 0xf900 && c <= 0xfaff) ||
    (c >= 0xff00 && c <= 0xffef)
  );
}

// 估宽：CJK 取 1em，西文 0.55em；只用于给文本框定宽，不影响字号
function estimateWidth(lines, size, letterSpacing = 0) {
  let max = 0;
  for (const line of lines) {
    let w = 0;
    for (const ch of line) w += isCJK(ch) ? 1 : 0.55;
    w = w * size + Math.max(0, line.length - 1) * letterSpacing;
    if (w > max) max = w;
  }
  return max;
}

function attr(tag, name) {
  // 用 indexOf 而不是正则：属性总是以空格分隔，这样既避开 "font-family=" 里
  // 藏着 "y=" 的坑，也不用在源码里写容易丢转义的 \s。
  const hay = tag.startsWith('<') ? tag : ' ' + tag;
  const probe = ' ' + name + '="';
  const i = hay.indexOf(probe);
  if (i < 0) return null;
  const from = i + probe.length;
  const to = hay.indexOf('"', from);
  return to < 0 ? null : hay.slice(from, to);
}

/**
 * 把 SVG 拆成「无文字的背景」+「可编辑文字块」。
 * 通过一次轻量扫描跟踪 <g> 是否有 transform，只在干净上下文里提取文字。
 */
export function extractText(svg) {
  const blocks = [];
  let bg = '';
  let i = 0;
  let depth = 0;
  const transformed = []; // 每层 g 是否带 transform

  const insideTransformed = () => transformed.some(Boolean);

  while (i < svg.length) {
    const lt = svg.indexOf('<', i);
    if (lt < 0) {
      bg += svg.slice(i);
      break;
    }
    bg += svg.slice(i, lt);

    if (svg.startsWith('<!--', lt)) {
      const end = svg.indexOf('-->', lt);
      const stop = end < 0 ? svg.length : end + 3;
      bg += svg.slice(lt, stop);
      i = stop;
      continue;
    }

    const gt = svg.indexOf('>', lt);
    if (gt < 0) {
      bg += svg.slice(lt);
      break;
    }
    const tag = svg.slice(lt, gt + 1);

    if (tag.startsWith('<g') || tag.startsWith('<G')) {
      const selfClose = tag.trimEnd().endsWith('/>');
      if (!selfClose) {
        transformed.push(Boolean(attr(tag, 'transform')));
        depth += 1;
      }
      bg += tag;
      i = gt + 1;
      continue;
    }
    if (tag.startsWith('</g')) {
      if (transformed.length) {
        transformed.pop();
        depth = Math.max(0, depth - 1);
      }
      bg += tag;
      i = gt + 1;
      continue;
    }

    if (tag.startsWith('<text')) {
      const close = svg.indexOf('</text>', gt);
      const stop = close < 0 ? svg.length : close + 7;
      const whole = svg.slice(lt, stop);
      const inner = svg.slice(gt + 1, close < 0 ? svg.length : close);
      i = stop;

      const size = parseFloat(attr(tag, 'font-size') ?? '0') || 0;
      const opacity = Math.min(
        parseFloat(attr(tag, 'opacity') ?? '1'),
        parseFloat(attr(tag, 'fill-opacity') ?? '1'),
      );
      // 半透明的大号水印（章节页的 01、202X）必须继续烘焙在背景里：
      // pptx 文本框没有逐字符透明度，抽出来会变成一块实心白字盖住版面。
      const hidden = opacity < 0.55 || size < 12;
      if (insideTransformed() || hidden) {
        bg += whole; // 旋转文字/极小字保持烘焙，避免位置漂移
        continue;
      }

      const tspans = [...inner.matchAll(/<tspan[^>]*>([\s\S]*?)<\/tspan>/g)];
      let lines;
      let lineY = [];
      if (tspans.length) {
        lines = tspans.map((m) => unescapeXml(m[1].replace(/<[^>]+>/g, '')).trim());
        lineY = tspans.map((m) => parseFloat(attr(m[0].slice(0, m[0].indexOf('>')), 'y') ?? 'NaN'));
      } else {
        lines = [unescapeXml(inner.replace(/<[^>]+>/g, '')).trim()];
      }
      lines = lines.filter((l) => l.length > 0);
      if (!lines.length) {
        bg += whole;
        continue;
      }

      // 渐变/描边文字（水印、描边年份）无法用文本框复刻，直接留在背景里
      const fillAttr = (attr(tag, 'fill') ?? '').trim();
      if (!/^#[0-9a-fA-F]{3,8}$/.test(fillAttr)) {
        bg += whole;
        continue;
      }

      const anchor = attr(tag, 'text-anchor') ?? 'start';
      // 有些块把坐标写在 <tspan> 上（多行标题），文本节点自身没有 x/y，要回落到首行
      const firstTspanTag = tspans.length ? tspans[0][0].slice(0, tspans[0][0].indexOf('>')) : null;
      const xAttr = attr(tag, 'x') ?? (firstTspanTag ? attr(firstTspanTag, 'x') : null);
      const yAttr = attr(tag, 'y') ?? (firstTspanTag ? attr(firstTspanTag, 'y') : null);
      const x = parseFloat(xAttr ?? '0') || 0;
      const y = parseFloat(yAttr ?? '0') || 0;
      const color = fillAttr;
      const family = (attr(tag, 'font-family') ?? '').split(',')[0].replace(/['"]/g, '').trim();
      const weight = attr(tag, 'font-weight');
      const ls = parseFloat(attr(tag, 'letter-spacing') ?? '0') || 0;
      const vertical = /^(tb|vertical)/.test(attr(tag, 'writing-mode') ?? '');
      const dataW = parseFloat(attr(tag, 'data-w') ?? '0') || 0;
      const dataH = parseFloat(attr(tag, 'data-h') ?? '0') || 0;

      let lineHeight = size * 1.3;
      if (lineY.length > 1 && lineY.every((v) => Number.isFinite(v))) {
        const diffs = lineY.slice(1).map((v, k) => v - lineY[k]).filter((d) => d > 0);
        if (diffs.length) lineHeight = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      }

      // 文本框宽必须留余量：估算宽度只是"够用"，实际字体度量更宽时
      // PowerPoint 会折行（副标被切成两行就是这个原因），给 12% + 0.3em 缓冲
      const width = vertical && dataW ? dataW : Math.max(estimateWidth(lines, size, ls) * 1.12 + size * 0.3, 80);
      const height = vertical && dataH ? dataH : lineHeight * lines.length + size * 0.3;
      let left = x;
      if (anchor === 'middle') left = x - width / 2;
      else if (anchor === 'end') left = x - width;

      blocks.push({
        lines,
        left: Math.round(left),
        top: Math.round(y - (vertical ? size : size * 0.84)),
        width: Math.round(width),
        height: Math.round(height),
        size,
        lineHeight: Math.round(lineHeight),
        font: family || 'Microsoft YaHei',
        bold: Number(weight ?? 400) >= 600,
        color: color.startsWith('#') ? color : null,
        align: anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left',
        vertical,
        tracking: ls,
      });
      continue;
    }

    bg += tag;
    i = gt + 1;
  }

  return { bgSvg: bg, blocks };
}

const PY_CANDIDATES = [
  process.env.DSH_PYTHON,
  'C:\\Users\\21499\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe',
  'python',
  'python3',
];

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { ...opts, windowsHide: true });
    let out = '';
    let err = '';
    child.stdout?.on('data', (d) => (out += d));
    child.stderr?.on('data', (d) => (err += d));
    child.on('error', (e) => resolve({ ok: false, out, err: String(e) }));
    child.on('close', (code) => resolve({ ok: code === 0, code, out, err }));
  });
}

/**
 * pages: [{ bgPng, blocks }]
 */
export async function buildPptx({ pages, outPath, scriptPath }) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'psta-pptx-'));
  const specPath = path.join(dir, 'deck.json');
  const spec = { out: outPath, designW: DESIGN_W, designH: DESIGN_H, slideW: EMU_W, slideH: EMU_H, pages };
  await fs.writeFile(specPath, JSON.stringify(spec), 'utf8');

  let lastErr = '';
  for (const py of PY_CANDIDATES) {
    if (!py) continue;
    const r = await run(py, [scriptPath, specPath], { timeout: 120000 });
    if (r.ok) {
      const st = await fs.stat(outPath).catch(() => null);
      if (st) {
        // 只认 make-pptx.py 保存后重新打开并打印的 VERIFY 行；
        // 没有这一行就说明「文件可重开」没有被验证过，返回 verified:false。
        let verified = false;
        let verify = null;
        const m = (r.out || '').match(/VERIFY (\{[^\n]*\})/);
        if (m) {
          try {
            verify = JSON.parse(m[1]);
            verified = Number(verify.slides) === pages.length;
          } catch { verify = null; }
        }
        await fs.rm(dir, { recursive: true, force: true });
        return { ok: true, path: outPath, bytes: st.size, pages: pages.length, verified, verify };
      }
      lastErr = 'python 退出成功但没生成文件';
      continue;
    }
    lastErr = (r.err || r.out || '').split('\n').slice(-6).join(' ').trim();
    if (/No module named|cannot open file|not recognized|ENOENT/i.test(lastErr) === false) break;
  }
  await fs.rm(dir, { recursive: true, force: true });
  return { ok: false, reason: 'pptx-failed', message: lastErr || 'python-pptx 不可用' };
}

export const PPTX_GEOMETRY = { DESIGN_W, DESIGN_H, EMU_W, EMU_H, EMU_PER_PX };
