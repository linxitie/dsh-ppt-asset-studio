import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';

function run(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { maxBuffer: 1 << 26, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }, (err, stdout, stderr) => {
      if (err) resolve({ ok: false, message: String(stderr || err.message).split('\n').slice(-4).join(' ') });
      else resolve({ ok: true, stdout });
    });
  });
}

const CACHE = new Map();

/** 文字 → 轮廓路径（每个字一组 d），进程内缓存，避免同一标题反复起 python。 */
export async function textToPaths({ text, font = 'Microsoft YaHei', size = 120, tracking = 0, scriptPath }) {
  const key = [text, font, size, tracking].join('|');
  if (CACHE.has(key)) return CACHE.get(key);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'psta-t2p-'));
  const specPath = path.join(dir, 'spec.json');
  await fs.writeFile(specPath, JSON.stringify({ text, font, size, tracking }), 'utf8');
  let last = '';
  for (const py of ['python', 'py', 'python3']) {
    const r = await run(py, ['-X', 'utf8', scriptPath, specPath]);
    if (r.ok) {
      await fs.rm(dir, { recursive: true, force: true });
      const data = JSON.parse(r.stdout);
      CACHE.set(key, data);
      return data;
    }
    last = r.message;
    if (!/No module named|not recognized|ENOENT/i.test(last)) break;
  }
  await fs.rm(dir, { recursive: true, force: true });
  return { ok: false, message: last };
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** 输出 <g> 里的 path 片段；fill 支持纯色。x/y 为基线左端。 */
export async function outlineGroup({ text, x = 0, y = 0, size = 120, fill = '#111111', font = 'Microsoft YaHei', tracking = 0, opacity = 1, scriptPath }) {
  const r = await textToPaths({ text, font, size, tracking, scriptPath });
  if (!r.ok) return { ok: false, message: r.message };
  const paths = r.glyphs.map((g, i) => g.d ? '<path d="' + g.d + '"/>' : '').join('');
  const svg = '<g transform="translate(' + x + ',' + y + ')" fill="' + fill + '" opacity="' + opacity + '" fill-rule="nonzero">' + paths + '</g>';
  return { ok: true, svg, width: r.width, height: r.height, font: r.font, glyphs: r.glyphs.length };
}
