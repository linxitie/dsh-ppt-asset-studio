/**
 * 素材净化（文字/水印擦除）的宿主侧包装。
 *
 * 为什么不让 index.js 直接拼 python 参数：
 * - 去字有两条链路（旧的 clean-image.py 与新的 PaddleOCR+LaMa），参数和返回字段不同；
 * - 产物必须带 QA（残字、mask 外像素差），只有 QA 通过的图才进背景库；
 * - 批量任务要写索引，不能只返回一个文件路径。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tif', '.tiff']);

const rel = (p) => path.relative(process.cwd(), p).replace(/\\/g, '/');

function runPython(script, args, cwd) {
  const buf = execFileSync('python', ['-X', 'utf8', script, ...args], {
    cwd,
    stdio: 'pipe',
    maxBuffer: 32 * 1024 * 1024,
    timeout: 20 * 60 * 1000,
  });
  return JSON.parse(buf.toString('utf8'));
}

export function cleanImage({ cwd, photo, out, rects = [], maxIter = 3 }) {
  const script = path.join(cwd, 'packages', 'ppt-asset-studio', 'scripts', 'textclean.py');
  const abs = path.isAbsolute(photo) ? photo : path.resolve(cwd, photo);
  if (!fs.existsSync(abs)) return { ok: false, reason: 'not-found', photo: rel(abs) };
  const outDir = path.join(cwd, '.asset-studio', 'library', 'photos', 'clean');
  fs.mkdirSync(outDir, { recursive: true });
  const finalOut = out
    ? (path.isAbsolute(out) ? out : path.resolve(cwd, out))
    : path.join(outDir, path.basename(abs).replace(/\.[^.]+$/, '') + '-clean.png');
  const argv = ['--in', abs, '--out', finalOut, '--max-iter', String(maxIter)];
  for (const r of rects) {
    const s = String(r).replace(/\s+/g, '');
    if (/^\d+(,\d+){3}$/.test(s)) argv.push('--rect', s);
  }
  try {
    const res = runPython(script, argv, cwd);
    const qa = res.qa || {};
    return {
      ...res,
      engine: 'paddle-ocr+lama',
      file: rel(finalOut),
      out: finalOut,
      accepted: !!qa.pass,
      note: qa.pass
        ? 'QA 通过：mask 外像素未改动、未检出高置信残字；仍建议人眼看一遍大面积文字处'
        : 'QA 未通过：仍有残字或 mask 外像素被改动，不要直接当成品；可加 rect 或换更清晰的源图',
    };
  } catch (e) {
    return { ok: false, reason: 'clean-failed', error: String(e.stderr || e.message).slice(0, 600) };
  }
}

export function cleanManifest({ cwd, manifest, outDir, rects = [], maxIter = 3, archive = false }) {
  const script = path.join(cwd, 'packages', 'ppt-asset-studio', 'scripts', 'textclean.py');
  const absManifest = path.isAbsolute(manifest) ? manifest : path.resolve(cwd, manifest);
  if (!fs.existsSync(absManifest)) return { ok: false, reason: 'manifest-not-found', manifest: rel(absManifest) };
  const finalDir = outDir
    ? (path.isAbsolute(outDir) ? outDir : path.resolve(cwd, outDir))
    : path.join(cwd, '.asset-studio', 'library', 'photos', 'clean', 'batch');
  fs.mkdirSync(finalDir, { recursive: true });
  const js = path.join(finalDir, 'clean-report.json');
  const argv = ['--manifest', absManifest, '--outdir', finalDir, '--json', js, '--max-iter', String(maxIter)];
  for (const r of rects) {
    const s = String(r).replace(/\s+/g, '');
    if (/^\d+(,\d+){3}$/.test(s)) argv.push('--rect', s);
  }
  try {
    const res = runPython(script, argv, cwd);
    const report = JSON.parse(fs.readFileSync(js, 'utf8'));
    const passed = report.results.filter((r) => r.qa?.pass);
    const rejected = report.results.filter((r) => !r.qa?.pass);
    let archiveDir = null;
    if (archive && passed.length) {
      archiveDir = path.join(finalDir, 'archive');
      fs.mkdirSync(archiveDir, { recursive: true });
      for (const r of passed) {
        if (!r.out || !fs.existsSync(r.out)) continue;
        fs.copyFileSync(r.out, path.join(archiveDir, path.basename(r.out)));
      }
      const index = {
        updatedAt: new Date().toISOString(),
        source: rel(absManifest),
        engine: 'paddle-ocr+lama',
        count: passed.length,
        items: passed.map((r) => ({
          id: r.id,
          file: path.join(rel(archiveDir), path.basename(r.out)),
          width: r.width,
          height: r.height,
          boxes: r.boxes,
          iterations: r.iterations,
          qa: r.qa,
        })),
      };
      fs.writeFileSync(path.join(archiveDir, 'index.json'), JSON.stringify(index, null, 1), 'utf8');
    }
    return {
      ok: true,
      engine: 'paddle-ocr+lama',
      dir: rel(finalDir),
      report: rel(js),
      count: report.count,
      passed: passed.length,
      rejected: rejected.length,
      archive: archiveDir ? rel(archiveDir) : null,
      failures: rejected.slice(0, 12).map((r) => ({
        id: r.id,
        reason: r.reason || 'qa-failed',
        residual: r.qa?.residual?.slice(0, 3) || [],
        maskPct: r.qa?.maskPct,
      })),
      note: '默认不自动归档：QA 通过只是门槛，大面积文字处可能仍有糊块。先看 00-去字前后对照.png，确认后再把 archive=true 或跑 scripts/archive-clean.mjs',
    };
  } catch (e) {
    return { ok: false, reason: 'clean-batch-failed', error: String(e.stderr || e.message).slice(0, 600) };
  }
}

export function cleanDirectory({ cwd, dir, outDir, rects = [], maxIter = 3, archive = false }) {
  const abs = path.isAbsolute(dir) ? dir : path.resolve(cwd, dir);
  if (!fs.existsSync(abs)) return { ok: false, reason: 'dir-not-found', dir: rel(abs) };
  const files = fs.readdirSync(abs)
    .filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
    .map((f) => path.join(abs, f));
  if (!files.length) return { ok: false, reason: 'no-images', dir: rel(abs) };
  const tmp = path.join(cwd, '.asset-studio', 'library', 'photos', 'clean', '_manifest.json');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(files.map((src) => ({ id: path.basename(src).replace(/\.[^.]+$/, ''), src })), null, 1), 'utf8');
  return cleanManifest({ cwd, manifest: tmp, outDir: outDir || path.join(abs, 'clean'), rects, maxIter, archive });
}

export function cleanLegacy({ cwd, photo, mode, rects = [] }) {
  const script = path.join(cwd, 'packages', 'ppt-asset-studio', 'scripts', 'clean-image.py');
  const abs = path.isAbsolute(photo) ? photo : path.resolve(cwd, photo);
  const outDir = path.join(cwd, '.asset-studio', 'library', 'photos', 'clean');
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, path.basename(abs).replace(/\.[^.]+$/, '') + '-clean.png');
  const argv = [abs, out];
  for (const r of rects) {
    const s = String(r).replace(/\s+/g, '');
    if (/^\d+(,\d+){3}$/.test(s)) argv.push('--rect', s);
  }
  if (mode) argv.push('--mode', String(mode));
  try {
    const res = runPython(script, argv, cwd);
    return { ...res, engine: 'legacy', file: res.written ? rel(out) : null, out };
  } catch (e) {
    return { ok: false, reason: 'legacy-clean-failed', error: String(e.stderr || e.message).slice(0, 400) };
  }
}
