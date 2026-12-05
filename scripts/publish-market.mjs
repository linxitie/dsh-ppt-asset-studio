#!/usr/bin/env node
// 发布辅助：生成插件市场索引 + 打包 tarball。
// 索引里的 Git 源必须锁到 40 位 commit，所以先在干净的代码提交上运行本脚本。
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const MARKET_DIR = path.join(ROOT, 'docs', 'market');
const RELEASE_DIR = path.join(ROOT, 'release');
const REPO_URL = 'https://github.com/linxitie/dsh-ppt-asset-studio';
const INDEX_URL = 'https://linxitie.github.io/dsh-ppt-asset-studio/market/index.json';

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function run(cmd, args) {
  return execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
}

function sha256(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

const commit = git(['rev-parse', 'HEAD']);
if (!/^[0-9a-f]{40}$/u.test(commit)) throw new Error(`not a 40-hex git commit: ${commit}`);
const dirty = git(['status', '--porcelain']).split('\n').filter(Boolean);
const relevantDirty = dirty.filter((line) => !line.includes('docs/market/') && !line.includes('release/'));
if (relevantDirty.length > 0) {
  console.warn('[publish] warning: working tree has uncommitted files; the index will point at HEAD, not at them:');
  for (const line of relevantDirty.slice(0, 12)) console.warn('  ' + line);
}

fs.mkdirSync(MARKET_DIR, { recursive: true });
fs.mkdirSync(RELEASE_DIR, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'icon.svg'), path.join(MARKET_DIR, 'icon.svg'));
fs.copyFileSync(path.join(ROOT, 'icon.png'), path.join(MARKET_DIR, 'icon.png'));

const timestamp = Number(process.env.SOURCE_DATE_EPOCH || Math.floor(Date.now() / 1000));
const version = pkg.version;
const index = {
  format: 1,
  title: { en: 'Asset Studio', zh: '素材工坊' },
  description: {
    en: 'PPT material sets, six element layers, 2.5D scenes, 11 diagram types and editable decks.',
    zh: '成套 PPT 素材、六类元素层、2.5D 场景、11 类图表与可编辑整册。'
  },
  metadata: {
    categories: {
      design: { title: { en: 'Design & presentation', zh: '设计与演示' } }
    },
    labels: {
      ppt: { title: { en: 'PPT', zh: 'PPT' } },
      diagram: { title: { en: 'Diagrams', zh: '图表' } },
      isometric: { title: { en: '2.5D', zh: '2.5D' } },
      'knowledge-base': { title: { en: 'Knowledge base', zh: '知识库' } }
    },
    sortKeys: {
      featured: { title: { en: 'Featured', zh: '推荐' }, order: 'asc' }
    }
  },
  plugins: [
    {
      name: pkg.name,
      title: { en: 'Asset Studio — PPT materials & full decks', zh: '素材工坊 · PPT 素材与整册生成' },
      description: {
        en: 'One prompt to editable decks with image, shape, type, icon, chart and native motion layers.',
        zh: '一句话生成可编辑整册：图片、形状、文字、图标、图表与原生动画六层可按页接入。'
      },
      icon: './icon.svg',
      author: pkg.author,
      homepage: pkg.homepage,
      repository: { url: REPO_URL },
      metadata: {
        category: 'design',
        keywords: ['ppt', 'pptx', 'slides', 'isometric', 'diagram', 'animation', 'chart', 'icon', 'typography', 'design'],
        labels: ['ppt', 'diagram', 'isometric', 'knowledge-base'],
        sortKeys: { featured: 1 }
      },
      versions: [
        {
          version,
          publishTimestamp: timestamp,
          source: { type: 'git', url: REPO_URL, commit },
          engines: { dsh: pkg.engines.dsh }
        }
      ]
    }
  ]
};

const indexPath = path.join(MARKET_DIR, 'index.json');
fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n', 'utf8');

const externalValidator = process.env.DSH_MARKET_INDEX_MODULE;
if (externalValidator) {
  const mod = await import(externalValidator);
  const parsed = mod.parseMarketIndex(index, INDEX_URL);
  console.log(`[publish] market index valid: ${parsed.plugins.length} plugin(s), icon=${parsed.plugins[0].icon}`);
  console.log('[publish] install target: ' + mod.marketInstallTarget(pkg.name, parsed.plugins[0].versions[0]).spec);
} else {
  console.log('[publish] skipped validator (set DSH_MARKET_INDEX_MODULE to the installed package entry)');
}

console.log('[publish] packing tarball…');
run('npm', ['pack', '--pack-destination', RELEASE_DIR]);
const tarball = path.join(RELEASE_DIR, `${pkg.name}-${version}.tgz`);
if (!fs.existsSync(tarball)) throw new Error('npm pack did not produce ' + tarball);
const listing = execFileSync('tar', ['-tzf', path.basename(tarball)], { encoding: 'utf8', cwd: RELEASE_DIR }).split('\n');
const required = ['package/package.json', 'package/index.js', 'package/cordis.patch.yml', 'package/icon.svg', 'package/locale/en.json', 'package/locale/zh.json', 'package/docs/DETAIL.zh.md', 'package/LICENSE'];
const missing = required.filter((file) => !listing.includes(file));
if (missing.length > 0) throw new Error('tarball missing: ' + missing.join(', '));
if (listing.some((file) => file.startsWith('package/.scratch') || file.startsWith('package/release'))) {
  throw new Error('tarball contains local scratch/release files');
}
console.log(`[publish] tarball ${path.basename(tarball)} ${fs.statSync(tarball).size} bytes, sha256 ${sha256(tarball)}`);
console.log(`[publish] index: ${indexPath}`);
console.log(`[publish] commit: ${commit}`);
