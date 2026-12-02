/**
 * lib/render/script.js — PageScript → SVG 渲染器（M2）
 *
 * 只做一件事：把 deck-script.json 里每一页的 elements（位置/字号/颜色/角色）画成 1920×1080 的 SVG。
 * 为什么单独一层：脚本是"设计决策"，渲染是"把决策画出来"。混在一起，改配色就会牵动版式。
 *
 * 三条约束：
 * 1. 只认脚本给的坐标，不在这里做任何"自动居中/自动均衡"；
 * 2. 缺图就画占位框并标明槽位，绝不拿不相干的图填空；
 * 3. 文字按框宽二次折行、按框高裁切，渲染结果必须与脚本校验时的假设一致。
 */

import { wrapText } from '../../PPT整体框架设计层/大纲与版式/designscript.js';

const W = 1920;
const H = 1080;

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

function familyOf(tk, fam) {
  const f = (tk && tk.fonts) || {};
  if (fam === 'mono') return f.num || 'Consolas, monospace';
  if (fam === 'title') return f.title || f.body || 'sans-serif';
  return f.body || f.title || 'sans-serif';
}

function textSvg(e, tk) {
  const size = n(e.size, 20);
  const boxW = Math.max(40, n(e.w, 400) - 4);
  const raw = String(e.text == null ? "" : e.text).split("\n");
  const lines = [];
  raw.forEach((ln) => { wrapText(ln, size, boxW).forEach((w) => lines.push(w)); });
  const step = size * n(e.lineH, 1.45);
  const maxLines = Math.max(1, Math.floor((n(e.h, 40) + 6) / step));
  const shown = lines.slice(0, maxLines);
  const anchor = e.anchor === "middle" ? "middle" : e.anchor === "end" ? "end" : "start";
  const x = anchor === "middle" ? n(e.x) + n(e.w) / 2 : anchor === "end" ? n(e.x) + n(e.w) : n(e.x);
  const y = n(e.y) + size * 0.92;
  const spans = shown.map((l, i) => '<tspan x="' + x + '"' + (i ? ' dy="' + step.toFixed(2) + '"' : "") + ">" + esc(l) + "</tspan>");
  return '<text x="' + x + '" y="' + y.toFixed(2) + '" font-family="' + esc(familyOf(tk, e.family)) +
    '" font-size="' + size + '" font-weight="' + (e.weight || 400) + '" fill="' + esc(e.fill || tk.roles.ink) + '"' +
    (e.tracking ? ' letter-spacing="' + e.tracking + '"' : "") +
    ' text-anchor="' + anchor + '"' + (e.opacity != null ? ' opacity="' + e.opacity + '"' : "") + ">" +
    spans.join("") + "</text>";
}

function bgSvg(tk) {
  const r = tk.roles;
  return [
    '<rect width="1920" height="1080" fill="' + r.bg + '"/>',
    '<defs><radialGradient id="glowA" cx="0.78" cy="0.14" r="0.72">',
    '<stop offset="0" stop-color="' + r.acc + '" stop-opacity="0.16"/>',
    '<stop offset="1" stop-color="' + r.acc + '" stop-opacity="0"/></radialGradient>',
    '<radialGradient id="glowB" cx="0.08" cy="0.92" r="0.66">',
    '<stop offset="0" stop-color="' + r.acc2 + '" stop-opacity="0.10"/>',
    '<stop offset="1" stop-color="' + r.acc2 + '" stop-opacity="0"/></radialGradient></defs>',
    '<rect width="1920" height="1080" fill="url(#glowA)"/>',
    '<rect width="1920" height="1080" fill="url(#glowB)"/>',
    '<rect x="36" y="36" width="1848" height="1008" fill="none" stroke="' + r.line + '" stroke-width="1" opacity="0.5"/>',
  ].join("");
}

function shapeSvg(e, tk) {
  const r = tk.roles;
  const x = n(e.x), y = n(e.y), w = n(e.w, 0), h = n(e.h, 0);
  if (e.role === "rule" || e.role === "cardRule") {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(1, h) + '" fill="' + esc(e.fill || r.acc) + '" opacity="' + (e.opacity != null ? e.opacity : 1) + '"/>';
  }
  if (e.role === "dot") {
    return '<circle cx="' + (x + w / 2) + '" cy="' + (y + h / 2) + '" r="' + Math.max(3, w / 2) + '" fill="' + esc(e.fill || r.acc) + '"/>';
  }
  if (e.role === "decor") {
    const cx = x + w * 0.56, cy = y + h * 0.42;
    return [
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + n(e.radius, 8) + '" fill="' + esc(e.fill || r.surface) + '" fill-opacity="0.55" stroke="' + esc(e.stroke || r.line) + '" stroke-width="1"/>',
      '<circle cx="' + cx + '" cy="' + cy + '" r="240" fill="none" stroke="' + r.acc + '" stroke-width="1" opacity="0.22"/>',
      '<circle cx="' + cx + '" cy="' + cy + '" r="150" fill="none" stroke="' + r.acc + '" stroke-width="1" opacity="0.16"/>',
      '<line x1="' + (x + 40) + '" y1="' + (y + h - 46) + '" x2="' + (x + w - 40) + '" y2="' + (y + h - 46) + '" stroke="' + r.line + '" stroke-width="1" opacity="0.6"/>',
    ].join("");
  }
  if (e.role === "card") {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + n(e.radius, 6) + '" fill="' + esc(e.fill || r.surface) + '" stroke="' + esc(e.stroke || r.line) + '" stroke-width="1"/>';
  }
  return "";
}

function chartSvg(e, tk) {
  const r = tk.roles;
  const x = n(e.x), y = n(e.y), w = n(e.w, 1200), h = n(e.h, 320);
  const data = Array.isArray(e.data) ? e.data.map((v) => n(v, 0)) : [];
  if (!data.length) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + r.line + '" stroke-dasharray="6 6"/>' +
      '<text x="' + (x + 24) + '" y="' + (y + 44) + '" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="14" fill="' + r.sub + '">CHART · 数据待补</text>';
  }
  const max = Math.max.apply(null, data.concat([1]));
  const base = y + h - 34;
  const top = y + 18;
  const stepX = w / data.length;
  const bw = Math.min(96, stepX * 0.46);
  const out = [];
  for (let i = 1; i <= 3; i++) {
    const gy = base - ((base - top) * i) / 3;
    out.push('<line x1="' + x + '" y1="' + gy.toFixed(1) + '" x2="' + (x + w) + '" y2="' + gy.toFixed(1) + '" stroke="' + r.line + '" stroke-width="1" opacity="0.55" stroke-dasharray="3 7"/>');
  }
  data.forEach((v, i) => {
    const bh = Math.max(8, ((base - top) * v) / max);
    const bx = x + stepX * i + (stepX - bw) / 2;
    const by = base - bh;
    const fill = i === data.length - 1 ? r.acc : r.sub;
    out.push('<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="2" fill="' + fill + '" opacity="' + (i === data.length - 1 ? 0.95 : 0.55) + '"/>');
    out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (by - 10).toFixed(1) + '" text-anchor="middle" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="14" fill="' + r.sub + '">' + v + "</text>");
    out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (base + 24) + '" text-anchor="middle" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="13" fill="' + r.sub + '" opacity="0.8">' + String(i + 1).padStart(2, "0") + "</text>");
  });
  out.push('<line x1="' + x + '" y1="' + base + '" x2="' + (x + w) + '" y2="' + base + '" stroke="' + r.line + '" stroke-width="1.5"/>');
  return out.join("");
}

function imageSvg(e, tk, href, idx) {
  const r = tk.roles;
  const x = n(e.x), y = n(e.y), w = n(e.w, 600), h = n(e.h, 400);
  if (!href) {
    const lines = [];
    for (let i = -h; i < w; i += 26) {
      lines.push('<line x1="' + (x + i) + '" y1="' + (y + h) + '" x2="' + (x + i + h) + '" y2="' + y + '" stroke="' + r.line + '" stroke-width="1" opacity="0.45"/>');
    }
    return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + r.surface + '" fill-opacity="0.65"/>' +
      lines.join("") +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + r.line + '" stroke-dasharray="8 8"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + h / 2) + '" text-anchor="middle" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="15" fill="' + r.sub + '">IMAGE SLOT · ' + esc(e.slot || "cover-hero") + "</text>" +
      '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 24) + '" text-anchor="middle" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="12" fill="' + r.sub + '" opacity="0.75">未取得可用素材 · 不拿不相干的图填空</text></g>';
  }
  const clip = "imgClip" + idx;
  const scrim = e.slot === "cover-hero" ?
    '<defs><linearGradient id="scrim' + idx + '" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="' + r.bg + '" stop-opacity="0.96"/>' +
    '<stop offset="0.22" stop-color="' + r.bg + '" stop-opacity="0.10"/>' +
    '<stop offset="1" stop-color="' + r.bg + '" stop-opacity="0"/></linearGradient></defs>' +
    '<rect x="' + x + '" y="' + y + '" width="' + (w * 0.5) + '" height="' + h + '" fill="url(#scrim' + idx + ')"/>' : "";
  return '<defs><clipPath id="' + clip + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/></clipPath></defs>' +
    '<image href="' + esc(href) + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + clip + ')"/>' + scrim +
    (e.credit ? '<text x="' + (x + w - 18) + '" y="' + (y + h - 16) + '" text-anchor="end" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="11" fill="#F5F7FA" opacity="0.7">' + esc(String(e.credit).slice(0, 60)) + "</text>" : "");
}

function metaText(e) {
  if (Array.isArray(e.text)) return e.text.filter(Boolean).join("  ·  ");
  return e.text;
}

const TEXT_ROLES = new Set(["kicker", "title", "lead", "meta", "cardNo", "cardTitle", "cardBody", "cardFoot", "bigNo", "metric", "metricLabel", "verdict", "itemTitle", "itemNote", "quote", "author", "num", "bulletNo", "bulletText", "caption", "label"]);
const SHAPE_ROLES = new Set(["rule", "cardRule", "dot", "decor", "card"]);

/** 渲染一页：返回 SVG 字符串（1920×1080）。 */
export function renderScriptPage(script, opts = {}) {
  const tk = script.tokens || {};
  if (!tk.roles) throw new Error("script.tokens.roles required");
  const images = opts.images || {};
  const body = [bgSvg(tk)];
  (script.elements || []).forEach((e, i) => {
    if (SHAPE_ROLES.has(e.role)) { body.push(shapeSvg(e, tk)); return; }
    if (e.role === "chart") { body.push(chartSvg(e, tk)); return; }
    if (e.role === "image") {
      const href = e.href || images[e.assetPath] || images[e.assetId] || images[e.slot] || "";
      body.push(imageSvg(e, tk, href, i));
      return;
    }
    if (TEXT_ROLES.has(e.role) && e.text != null && e.text !== "") {
      body.push(textSvg({ ...e, text: metaText(e) }, tk));
    }
  });
  const total = (script.deck && script.deck.total) || 0;
  const no = (script.page && script.page.no) || 1;
  body.push('<text x="1896" y="1032" text-anchor="end" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="13" fill="' + tk.roles.sub + '" opacity="0.8">' + String(no).padStart(2, "0") + (total ? " / " + total : "") + "</text>");
  if (script.page && script.page.type && script.page.type !== "cover") {
    body.push('<text x="120" y="1032" font-family="' + esc(familyOf(tk, "mono")) + '" font-size="12" fill="' + tk.roles.sub + '" opacity="0.55">' + esc(String(script.deck && script.deck.title || "").slice(0, 26)) + "</text>");
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">' + body.join("") + "</svg>";
}

export default { renderScriptPage };
