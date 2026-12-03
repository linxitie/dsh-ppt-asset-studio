# 发布与版本流程

本仓库就是可安装的 DSH 组合包根目录，`package.json` 自身声明 `dsh.bundle.patch`，因此 Git 仓库根目录就是包根目录。

## 一次性准备（GitHub）

目标仓库：`https://github.com/linxitie/dsh-ppt-asset-studio`。

已在本地初始化 `main` 分支并提交，`origin` 已设为 SSH：

```
git@github.com:linxitie/dsh-ppt-asset-studio.git
```

先在 GitHub 网页创建空仓库（不要勾选 README），并给本机 SSH 公钥写权限（账号 SSH key，或该仓库的 Deploy key + Allow write access）。然后：

```bash
git push -u origin main
git push origin v1.0.0
```

> 本机到 `github.com:443` 的 HTTPS 连接被网络阻断，SSH 可用，所以只用 SSH 推送。若你的网络正常，也可改成 HTTPS。`gh` 未安装，用网页建仓即可。

然后打开仓库 **Settings → Pages**，Source 选 **Deploy from a branch**，Branch 选 `main`、目录选 `/docs`，保存。

> **Custom domain 必须留空。** 这里只接受域名（如 `market.example.com`），不要粘贴 `.../market/index.json` 这类完整索引 URL，否则页面顶部会报 “custom domain is not properly formatted”。索引 URL 是给 DSH 的自定义市场填的，不是给这个输入框填的。

约 1 分钟后验证：

```bash
curl -s https://linxitie.github.io/dsh-ppt-asset-studio/market/index.json | head
curl -sI https://linxitie.github.io/dsh-ppt-asset-studio/market/icon.svg
```

市场索引 URL：

```
https://linxitie.github.io/dsh-ppt-asset-studio/market/index.json
```

把它填进 DSH 的自定义插件市场（实验性 `dsh-plugin-market` 组合包）即可在「插件 → 发现」里看到「素材工坊」。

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
- npm 包只包含运行所需文件：`index.js`、`client.js`、`源码/`、`scripts/`、`icon.*`、`locale/`、`docs/DETAIL*.md`、`LICENSE`。

## 校验

发布前用官方校验器（仅开发环境）：

```bash
npm i @deepseek-ai/dsh-plugin-market-index@0.2.1-alpha.4
DSH_MARKET_INDEX_MODULE="file:///.../lib/index.js" node scripts/publish-market.mjs
```

索引也会拒绝：非 https 的 Git URL、非 40 位 commit、缺 `en` 的本地化文本、重复版本、越界 `publishTimestamp`。

## 本地安装回归

```bash
dsh plugin --profile markettest add ./release/dsh-ppt-asset-studio-1.0.0.tgz
dsh --profile markettest --dump-config | grep dsh-ppt-asset-studio
```

本机已验证：profile 中出现 bundle；在 profile 目录（`%USERPROFILE%\.dsh\profiles\markettest2`）执行 `node -e "import('dsh-ppt-asset-studio')"` 能加载 `name/inject/apply`，tarball 内含 `icon.*`、`locale`、`docs`、`LICENSE`。

## 边界

- 没有 GitHub 凭据时无法创建远端仓库或推送；本地 commit/tag/tarball/索引都已就绪。
- Git 安装不会运行 build，本包是纯 JS、无 build 步骤，因此可直接加载。
- 若改用 npm 分发，把索引 `source.type` 改成 `npm` 并发布同版本即可；当前优先 Git。
