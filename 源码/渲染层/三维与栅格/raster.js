// 位图 / GIF 编码：把合成器输出的 SVG 变成真实文件
// 依赖系统能力（Chrome headless 截图、ffmpeg 编码），全部按「探测 → 失败降级」处理，
// 绝不因为某个外部程序缺失就让 compose 整个失败。
import { execFile } from 'node:child_process';
import { promises as fs, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME_CANDIDATES = [
  process.env.DSH_CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

const FFMPEG_CANDIDATES = [
  process.env.DSH_FFMPEG_PATH,
  'ffmpeg',
  'C:\\ffmpeg\\bin\\ffmpeg.exe',
  '/usr/bin/ffmpeg',
  '/usr/local/bin/ffmpeg',
];

function run(bin, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(bin, args, { timeout: opts.timeout ?? 60000, windowsHide: true, maxBuffer: 8 << 20 }, (err, stdout, stderr) => {
      resolve({ ok: !err, code: err?.code ?? 0, stdout: String(stdout ?? ''), stderr: String(stderr ?? ''), error: err });
    });
  });
}

export function findChrome() {
  for (const c of CHROME_CANDIDATES) {
    if (!c) continue;
    if (c === 'ffmpeg') continue;
    try {
      if (existsSync(c)) return c;
    } catch { /* ignore */ }
  }
  return null;
}

async function findFfmpeg() {
  for (const bin of FFMPEG_CANDIDATES) {
    if (!bin) continue;
    const r = await run(bin, ['-version'], { timeout: 8000 });
    if (r.ok) return bin;
  }
  return null;
}

// ---------- PNG ----------

/**
 * 把一段 SVG 渲染成 PNG。
 * 走 Chrome headless 截图：--window-size 决定 CSS 像素，--force-device-scale-factor 决定倍率，
 * 最终像素 = width*scale × height*scale。
 */
export async function renderPng(opts) {
  // 重型滤镜（水彩/胶片颗粒）在 4K 下偶尔会把无头 Chrome 顶到超时，
  // 一次失败不代表设计有问题——换个 profile 重试一次，仍失败才报错。
  const first = await renderPngOnce(opts);
  if (first.ok) return first;
  if (first.reason === 'no-chrome') return first;
  const second = await renderPngOnce({ ...opts, profileDir: opts.profileDir ? `${opts.profileDir}-retry` : undefined });
  return second.ok ? second : { ...second, retried: true };
}

async function renderPngOnce({ svg, width, height, scale = 2, outPath, chromePath, profileDir, transparent = false }) {
  const chrome = chromePath || findChrome();
  if (!chrome) return { ok: false, reason: 'no-chrome', message: '未找到 Chrome/Edge，无法栅格化；请设置 DSH_CHROME_PATH' };

  const dir = path.dirname(outPath);
  await fs.mkdir(dir, { recursive: true });
  const stamp = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const htmlPath = path.join(dir, `.frame-${stamp}.html`);
  const tmpPng = path.join(dir, `.frame-${stamp}.png`);

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:${transparent ? 'transparent' : '#000'};overflow:hidden}
svg{display:block;width:${width}px;height:${height}px}
</style></head><body>${svg}</body></html>`;
  await fs.writeFile(htmlPath, html, 'utf8');

  const url = 'file:///' + htmlPath.split(path.sep).join('/');
  const r = await run(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--disable-lcd-text',
    '--force-color-profile=srgb',
    ...(transparent ? ['--default-background-color=00000000'] : []),
    `--force-device-scale-factor=${scale}`,
    `--window-size=${width},${height}`,
    ...(profileDir ? [`--user-data-dir=${profileDir}`] : []),
    '--virtual-time-budget=1500',
    `--screenshot=${tmpPng}`,
    url,
  ], { timeout: 45000 });

  let ok = false;
  try {
    const st = await fs.stat(tmpPng);
    ok = st.size > 1024;
  } catch { ok = false; }

  if (ok) {
    await fs.rename(tmpPng, outPath).catch(async () => {
      await fs.copyFile(tmpPng, outPath);
      await fs.unlink(tmpPng).catch(() => {});
    });
  }
  await fs.unlink(htmlPath).catch(() => {});
  if (!ok) await fs.unlink(tmpPng).catch(() => {});

  return ok
    ? { ok: true, path: outPath, width: width * scale, height: height * scale, scale }
    : { ok: false, reason: 'render-failed', message: (r.stderr || '').split(String.fromCharCode(10)).slice(-4).join(' ').trim() || 'chrome 未产出图片' };
}

// ---------- GIF ----------

/**
 * 把一串 SVG 帧编码成 GIF。
 * 帧先进临时目录（PNG 序列），再交给 ffmpeg 的 palettegen/paletteuse 两遍调色板，
 * 这是同等体积下抖动与色带表现最好的写法。
 */
export async function renderGif({ framesSvg, width, height, fps = 12, outPath, chromePath, scale = 1 }) {
  const ffmpeg = await findFfmpeg();
  if (!ffmpeg) return { ok: false, reason: 'no-ffmpeg', message: '未找到 ffmpeg，无法编码 GIF；请设置 DSH_FFMPEG_PATH' };

  const dir = path.dirname(outPath);
  await fs.mkdir(dir, { recursive: true });
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'psta-gif-'));
  try {
    // 每帧拉起一次 chrome（无头进程约 1.2s 启动），串行 20 帧要 30s；
    // 给每帧独立 profile 后并发 4 路，总耗时压到 ~1/3。
    const CONCURRENCY = 4;
    const pngPaths = [];
    const queue = framesSvg.map((svg, i) => ({ svg, i }));
    let failed = null;
    async function worker() {
      while (queue.length && !failed) {
        const job = queue.shift();
        const p = path.join(tmpRoot, `f${String(job.i).padStart(3, '0')}.png`);
        const r = await renderPng({
          svg: job.svg,
          width,
          height,
          scale,
          outPath: p,
          chromePath,
          profileDir: path.join(tmpRoot, `.profile-${job.i}`),
        });
        if (!r.ok) { failed = { i: job.i, ...r }; return; }
        pngPaths.push(p);
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, framesSvg.length) }, worker));
    if (failed) return { ok: false, reason: failed.reason, message: `第 ${failed.i + 1} 帧渲染失败：${failed.message}` };

    // split 会产生两路输出，必须用 -filter_complex + -map，-vf 会报 "exactly 1 input and 1 output"
    const fc = [
      '[0:v]scale=' + width * scale + ':-1:flags=lanczos,split[s0][s1]',
      '[s0]palettegen=max_colors=192:stats_mode=diff[p]',
      '[s1][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle[out]',
    ].join(';');

    const r = await run(ffmpeg, [
      '-y',
      '-framerate', String(fps),
      '-i', path.join(tmpRoot, 'f%03d.png'),
      '-filter_complex', fc,
      '-map', '[out]',
      '-loop', '0',
      outPath,
    ], { timeout: 180000 });

    if (!r.ok) {
      return { ok: false, reason: 'ffmpeg-failed', message: (r.stderr || '').split('\n').slice(-5).join(' ').trim() };
    }
    const st = await fs.stat(outPath);
    return { ok: true, path: outPath, frames: framesSvg.length, fps, bytes: st.size };
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true }).catch(() => {});
  }
}

export async function capability() {
  const chrome = findChrome();
  const ffmpeg = await findFfmpeg();
  return { chrome, ffmpeg, raster: Boolean(chrome), gif: Boolean(chrome && ffmpeg) };
}
