# 发布与版本流程

本仓库就是可安装的 DSH 组合包根目录，`package.json` 自身声明 `dsh.bundle.patch`，因此 Git 仓库根目录就是包根目录。

## 当前发布状态（2026-12）

- 仓库：`https://github.com/linxitie/dsh-ppt-asset-studio`
- 远端：`git@github-ppt:linxitie/dsh-ppt-asset-studio.git`（SSH）
- 版本：`1.1.0`
- tag `v1.1.0`：`bc49aed819d485eea662e3bb5d33fcd150bb480a`；`main` 在 tag 之后另有文档提交（HEAD 以 `git log` 为准）
- 市场索引（线上）：
  `https://linxitie.github.io/dsh-ppt-asset-studio/market/index.json`
- Pages：Source = Deploy from a branch，Branch = `main`，目录 = `/docs`；Custom domain 必须留空。
- 索引 `source.commit` 锁定发布提交 `c6133685cd2f75eb4b43551269ceb98aab20d869`，不依赖 npm registry。

已验证：远端 `main` 与本地 HEAD 一致；线上索引与本地 `docs/market/index.json` 的 md5 同为 `bfdfdc6a61fbcd5b7e0cd80807043ea0`；线上版本 1.1.0、描述与索引一致。

## 每次发版

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\release.ps1 -Bump patch
```

脚本会：

1. 检查工作树干净并做语法检查；
2. `npm version <patch|minor|major> --no-git-tag-version`，提交 `release: vX.Y.Z`；
3. `node scripts/publish-market.mjs`：校验索引、生成 `docs/market/index.json`、打包 `release/*.tgz`；
4. 提交市场索引，打 `vX.Y.Z` tag；
5. `git push origin main` 与 `git push origin vX.Y.Z`。

不想推送时加 `-NoPush`，只在本地准备。

## 产物

- `release/dsh-ppt-asset-studio-<version>.tgz`：可直接 `dsh plugin --profile desktop add ./release/xxx.tgz`；
- `docs/market/index.json`：GitHub Pages 托管的 format 1 索引；
- 索引中的 `source` 是 Git 源，锁定 40 位 commit，不依赖 npm registry；
- npm 包包含运行文件、`源码/`、`scripts/`、`training/`、`examples/`、`icon.*`、`locale/`、`docs/DETAIL*.md`、`LICENSE`。

## 校验

发布前用官方校验器（仅开发环境）：

```bash
npm i @deepseek-ai/dsh-plugin-market-index@0.2.1-alpha.4
DSH_MARKET_INDEX_MODULE="file:///.../lib/index.js" node scripts/publish-market.mjs
```

索引也会拒绝：非 https 的 Git URL、非 40 位 commit、缺 `en` 的本地化文本、重复版本、越界 `publishTimestamp`。

线上验收至少做三件事：

```bash
curl -sI https://linxitie.github.io/dsh-ppt-asset-studio/market/index.json
curl -s https://linxitie.github.io/dsh-ppt-asset-studio/market/index.json | md5sum
md5sum docs/market/index.json
```

再确认线上索引里的 `version` 与 `source.commit` 是本次发布，不只看 HTTP 200。

## 本地安装回归

```bash
dsh plugin --profile markettest add ./release/dsh-ppt-asset-studio-1.1.0.tgz
dsh --profile markettest --dump-config | grep dsh-ppt-asset-studio
```

本机已验证：profile 中出现 bundle；在 profile 目录执行 `node -e "import('dsh-ppt-asset-studio')"` 能加载 `name/inject/apply`，tarball 内含 `icon.*`、`locale`、`docs`、`LICENSE`。

## 边界

- GitHub Release 尚未创建，目前只有 tag；需要发布资产时再补，不影响自定义市场安装。
- Git 安装不会运行 build，本包是纯 JS、无 build 步骤，因此可直接加载。
- 若改用 npm 分发，把索引 `source.type` 改成 `npm` 并发布同版本即可；当前优先 Git。
