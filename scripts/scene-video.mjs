#!/usr/bin/env node
/**
 * scene-video.mjs — 把 isodsl 场景按时间相位渲染成 MP4（可选音轨）
 * 用法：
 *   node scripts/scene-video.mjs --preset tech-blue --archetype flow --seconds 8 --fps 24 --out demo.mp4 [--audio bgm.mp3]
 * 文字由 SVG text 逐帧栅格化，不经过"模型画字"，因此不会乱码。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { composeIsoScene, ISO_SCENE_DEMO } from '../源码/渲染层/实拍与场景/isodsl.js';
import { renderPng } from '../源码/渲染层/三维与栅格/raster.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : def;
}
const preset = arg('preset', 'tech-blue');
const archetype = arg('archetype', 'flow');
const seconds = Number(arg('seconds', 8));
const fps = Number(arg('fps', 24));
const out = path.resolve(arg('out', path.join(ROOT, '.scratch', 'scene-video', 'scene.mp4')));
const audio = arg('audio', '');
const title = arg('title', archetype === 'flow' ? '一条数据怎么走完一圈' : '政务云总体架构');
const subtitle = arg('subtitle', '感知 → 治理 → 服务 · 每一段都可单独验收');
const frames = Math.max(2, Math.round(seconds * fps));
const tmp = path.join(path.dirname(out), 'frames');
await fs.rm(tmp, { recursive: true, force: true });
await fs.mkdir(tmp, { recursive: true });

const scene = {
  ...ISO_SCENE_DEMO,
  preset,
  archetype,
  text: {
    eyebrow: 'SCENE COMPILER · 2026',
    title,
    subtitle,
    footer: 'SCENE COMPILER / ISOMETRIC',
    page: '01 / 08',
  },
  notes: [['感知接入', '球机、卡口、物联设备先接得进'], ['一次治理', '命名、口径、责任人先定'], ['服务输出', '接口化供给，业务按需取用']],
  time: 0,
};

for (let i = 0; i < frames; i++) {
  scene.time = i / frames;
  const svg = composeIsoScene(scene);
  const outPath = path.join(tmp, 'f' + String(i).padStart(4, '0') + '.png');
  const r = await renderPng({ svg, outPath, width: 1280, height: 720, scale: 1 });
  if (!r.ok) throw new Error('frame ' + i + ' render failed');
  if (i % 12 === 0) process.stdout.write('.');
}

const ff = process.env.DSH_FFMPEG || 'ffmpeg';
const args = ['-y', '-framerate', String(fps), '-i', path.join(tmp, 'f%04d.png')];
if (audio) args.push('-i', path.resolve(audio));
args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart');
if (audio) args.push('-c:a', 'aac', '-shortest');
args.push(out);
await new Promise((resolve, reject) => {
  const p = spawn(ff, args, { stdio: 'inherit' });
  p.on('exit', (code) => code === 0 ? resolve() : reject(new Error('ffmpeg exit ' + code)));
  p.on('error', reject);
});
const st = await fs.stat(out);
console.log(JSON.stringify({ ok: true, out, frames, seconds, fps, bytes: st.size, audio: audio || null }));
