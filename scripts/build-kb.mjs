// build-kb.mjs — 把 ppt-design-kb 的 Markdown 规则切成可检索块，落到 .asset-studio/kb/
// 用法：node scripts/build-kb.mjs [--src=../../ppt-design-kb]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN = path.resolve(HERE, '..');
const ROOT = path.resolve(PLUGIN, '..', '..');
const argSrc = process.argv.find((a) => a.startsWith('--src='));
const SRC = argSrc ? path.resolve(ROOT, argSrc.split('=')[1]) : path.join(ROOT, 'ppt-design-kb');
const OUT = path.join(ROOT, '.asset-studio', 'kb');

const FILE_KEYS = {
  'README.md': 'readme',
  'AGENTS.md': 'agents',
  'rules/00_principles.md': 'principles',
  'rules/10_workflow.md': 'workflow',
  'rules/20_scene_style.md': 'scene',
  'rules/30_layout_hierarchy.md': 'layout',
  'rules/40_color_background.md': 'color',
  'rules/50_visual_elements.md': 'elements',
  'rules/60_charts_motion.md': 'charts',
  'rules/70_capability_engineering.md': 'capability',
  'rules/80_quality_audit.md': 'audit',
  'rules/90_examples.md': 'examples',
  'rules/15_deck_spec.md': 'deck',
  'rules/17_hard_gates.md': 'gate',
  'rules/18_stage_cards.md': 'stage',
  'rules/19_boundary_cases.md': 'boundary',
  'rules/56_shapes.md': 'shape',
  'rules/57_typography.md': 'typography',
};

// BG/IM/PT/IMG-H|A|V 是图片元素专项卡的编号；它们没有长规则前缀，必须单独列，
// 否则图片卡入库后 ruleRefs 全为空，检索只能靠正文词频，卡与卡之间也连不起来。
const RULE_RE = /\b(?:(?:SH|FX|GO|CR|TF|TC|TD|TX|TQ)-\d{1,2}|SHAPE-[HA]\d{1,2}|TYPE-[HA]\d{1,2}|W\d{2}|HARD|HEU|GATE|STG|BC|GAT|FLW|OUT|ENG|CAP|CNF|LAY|PAL|SCN|STY|AUD|BAS|GRD|COL|CRD|FIX|DEL|REV|BG|IM|PT|IMG-[HAV])-[A-Z]?\d{1,2}\b/g;

function walk(dir, base = dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name);
    const st = fs.statSync(abs);
    if (st.isDirectory()) walk(abs, base, out);
    else if (/\.md$/i.test(name)) out.push(path.relative(base, abs).split(path.sep).join('/'));
  }
  return out;
}

const normHeading = (s) => s.replace(/^#+\s*/, '').replace(/[\s*_`]/g, '').trim();

function splitMarkdown(text, fileKey) {
  const lines = text.split(/\r?\n/);
  const chunks = [];
  const stack = [];
  let buf = [];
  let startLine = 1;
  let inFence = false;
  let seq = 0;
  const fenceMark = String.fromCharCode(96).repeat(3);

  const flush = (endLine) => {
    const body = buf.join('\n').trim();
    if (!body) return;
    const title = normHeading(stack[stack.length - 1].text) || fileKey;
    const headingPath = stack.map((s) => normHeading(s.text)).join(' › ');
    // 规则 ID 常写在标题里（如 ## STG-00 · 需求理解），必须连同标题一起扫，否则卡一多就只剩零散引用。
    const ruleRefs = Array.from(new Set(((headingPath + '\n' + body).match(RULE_RE) || [])));
    const compact = body.replace(/\s+/g, '');
    const tokens = Math.round(compact.length * 0.72 + body.split(/\s+/).length * 0.25);
    chunks.push({
      id: 'KB-' + fileKey.toUpperCase() + '-' + String(++seq).padStart(3, '0'),
      source: fileKey,
      title,
      headingPath,
      lines: [startLine, endLine],
      ruleRefs,
      tokens,
      text: body.length > 2600 ? body.slice(0, 2600) + '\n…（本节过长，已截断）' : body,
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith(fenceMark)) inFence = !inFence;
    const m = !inFence && /^(#{1,3})\s+(.*)$/.exec(line);
    if (m) {
      const level = m[1].length;
      const bodySoFar = buf.join('\n').trim();
      if (bodySoFar.length > 0) {
        // 短节也要落块：像 GATE-04 这种只有两三行的卡，按 160 字门槛会被静默丢掉。
        flush(i);
        buf = [];
      }
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      stack.push({ level, text: line.trim() });
      startLine = i + 1;
      continue;
    }
    buf.push(line);
  }
  flush(lines.length);
  return chunks;
}

function main() {
  if (!fs.existsSync(SRC)) throw new Error('KB 源目录不存在: ' + SRC);
  fs.mkdirSync(OUT, { recursive: true });
  const files = walk(SRC).filter((f) => !/PPT设计知识库/.test(f));
  const chunks = [];
  const sources = [];
  for (const rel of files) {
    const key = FILE_KEYS[rel] || rel.replace(/[\/.]/g, '-').replace(/-md$/, '');
    const text = fs.readFileSync(path.join(SRC, rel), 'utf8');
    const parts = splitMarkdown(text, key);
    chunks.push(...parts);
    sources.push({ file: rel, key, bytes: Buffer.byteLength(text, 'utf8'), chunks: parts.length });
  }
  const dtPath = path.join(SRC, 'decision-tables.json');
  if (fs.existsSync(dtPath)) fs.copyFileSync(dtPath, path.join(OUT, 'decision-tables.json'));
  const index = {
    version: '4.1',
    builtAt: new Date().toISOString(),
    src: SRC,
    chunkCount: chunks.length,
    tokens: chunks.reduce((a, c) => a + c.tokens, 0),
    sources,
    chunks,
  };
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1), 'utf8');
  console.log(JSON.stringify({ ok: true, out: OUT, chunks: chunks.length, tokens: index.tokens, sources }, null, 1));
}

main();