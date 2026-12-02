import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';

const PY = ['python', 'py', 'python3'];

function run(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { maxBuffer: 1 << 26, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }, (err, stdout, stderr) => {
      if (err) resolve({ ok: false, message: String(stderr || err.message).split('\n').slice(-4).join(' ') });
      else resolve({ ok: true, stdout });
    });
  });
}

/**
 * buildPolyPptx — 多边形直出 pptx（形状可编辑）。
 * pages: [{ background?: pngPath, shapes: [{pts, fill, opacity}], texts: [{text,x,y,size,fill,font,bold,align,w,h}] }]
 */
export async function buildPolyPptx({ pages, outPath, width = 1920, height = 1080, scriptPath }) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'psta-poly-'));
  const specPath = path.join(dir, 'deck.json');
  await fs.writeFile(specPath, JSON.stringify({ out: outPath, w: width, h: height, pages }), 'utf8');
  let last = '';
  for (const py of PY) {
    const r = await run(py, ['-X', 'utf8', scriptPath, specPath]);
    if (r.ok) {
      const st = await fs.stat(outPath).catch(() => null);
      if (st) {
        await fs.rm(dir, { recursive: true, force: true });
        return { ok: true, path: outPath, bytes: st.size, pages: pages.length, shapes: pages.reduce((a, p) => a + (p.shapes || []).length, 0) };
      }
      last = 'python 成功但没有输出文件';
      continue;
    }
    last = r.message;
    if (!/No module named|not recognized|ENOENT/i.test(last)) break;
  }
  await fs.rm(dir, { recursive: true, force: true });
  return { ok: false, reason: 'pptx-poly-failed', message: last };
}
