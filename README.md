# dsh-ppt-asset-studio · 素材工坊

> 目录已按“整体框架 → 设计思维 → 审美 → 渲染 → 素材 → 导出”中文化分层，入口与工具链保留技术名。完整目录树、各层职责与迁移对照见 [目录说明.md](./目录说明.md)。

**当前版本 1.1.0（2026-12）**。DSH 插件：一句提示词 → 成套 PPT 素材 / 单页或整册可编辑 `.pptx` / 2.5D 矢量场景 / 11 类关系图，并可按页接入**图片、形状、字体、图标、图表、动画**六类元素层。产物落在工作区 `.asset-studio/`，右侧栏「素材工坊」即时预览、可单页下载。

设计部分不靠模型手写 SVG：版式、等距投影、图表与原生 timing 都由本地确定性引擎生成；同样的 `seed + 风格 + 配色 + 文案` 可复现、可 diff、可手改。需要实拍时再经许可与质量闸门取图，缺图不硬配。

## 安装

```bash
dsh plugin --profile desktop add dsh-ppt-asset-studio
```

本地开发时链接这个目录（改代码后重启/刷新即可生效）：

```bash
dsh plugin --profile desktop add "D:\素材生成插件\packages\ppt-asset-studio"
```

装好后**刷新一次页面**，右侧栏会出现「素材工坊」页签；提问里出现"PPT 素材 / 素材模版 / 封面 / 海报 / 动图"时，agent 会调用 `ppt_asset_studio` 直接出稿，面板自动弹到前台。

### 本地发布 / 市场索引

包已声明 `dsh.bundle.patch`、`engines.dsh`、`icon`、`locale/*.json` 与 `docs/DETAIL*.md`。生成市场索引和 tarball：

```bash
node scripts/publish-market.mjs
```

产物：

- `release/dsh-ppt-asset-studio-<version>.tgz`：可直接 `dsh plugin add ./xxx.tgz` 安装；
- `docs/market/index.json` + `docs/market/icon.svg|png`：GitHub Pages 根目录指向 `docs/` 后，索引 URL 为
  `https://linxitie.github.io/dsh-ppt-asset-studio/market/index.json`；
- 索引里的 Git 源锁定当前 `HEAD` 的 40 位 commit，推送后即可按 commit 精确安装。

版本发布流程：改 `package.json` 的 `version` → 提交 → `node scripts/publish-market.mjs` → 提交 `docs/market/index.json` → 推送。

## 工具：`ppt_asset_studio`

| action | 作用 | 关键参数 |
| --- | --- | --- |
| `plan` | **设计规划**：一句需求 → 场景/结构/页序/每页坐标/设计 token + 审计 + 预览 | `prompt` / `topic` / `thesis` / `palette` / `format=png` |
| `audit` | 只跑设计审计：分数、等级、每条问题与修法 | `prompt` |
| `catalog` | 列出可用风格卡与配色（内置 24 张 + 学到的） | — |
| `compose` | 生成一套素材（默认 4 页），可同时出 PNG/GIF/海报 | `prompt` / `style` / `title` / `subtitle` / `eyebrow` / `presenter` / `date` / `items` / `pages` / `paletteId` / `seed` / `format` / `ratio` / `fps` / `frames` / `pngScale` / `gifWidth` |
| `learn` | 学一张新风格卡并持久化 | `name` / `palette`（hex 数组）/ `description` / `keywords` |
| `references` | 按风格挑参考图（命名参考图优先，其次本地历史素材），复制到 `.asset-studio/library/reference-picks/` | `style` / `tags` / `want` |
| `photos` | 实拍素材：查各图库是否就绪（key 读到没有）+ 已入库图清单；配合 `compose` 的 `photo` 用 | `style` / `kit` / `want` / `providers` |
| `police` | 警务科技四套（位图背景 + 文本框版 pptx） | `setId` / `format` / `pngScale` |
| `police5` | 智慧警务四套（**逐形状可编辑**版：图片/蒙版/文字都是独立形状） | `setId` / `format` / `pngScale` |
| `verify` | 把导出的 pptx 用本机 PowerPoint 逐页渲回 PNG，与预览逐页比对 | `setId` / `dir`（省略=最近一次可编辑稿） |
| `clean` | 擦掉素材上的标题/水印（自动判断该扩散填充还是该拒绝） | `photo` / `rects` / `mode` |
| `kb` | **设计知识库检索**：自然语言 → 规则块（285 块 / 110k tokens，含图片元素 53 块），或按 `id` / `rule` / `table` 取 | `query` / `id` / `table` / `rule` / `sources` / `limit` |
| `image` | **图像元素层**：整册配图计划 / 带许可闸门的检索 / 素材池体检 / 三套版式预览 | `imageOp=plan\|search\|pool\|preview` / `prompt` / `pages` / `scene` / `imageBrief` / `imageLayout` / `kit` |
| `shape` | **形状元素层**：形状角色/关系族/配方目录、Iconify 全网检索、逐页形状计划、单页预览、整册 PNG + 可编辑 pptx | `shapeOp=catalog\|search\|plan\|preview\|deck` / `shapePages` / `brief` / `prompt` / `query` / `scene` / `style` |
| `type` | **文字元素层**：字体/场景/方法目录、文字配方检索、整册文字计划、首页预览、逐页质检、整册 PNG + 可编辑 pptx | `typeOp=catalog\|search\|plan\|preview\|deck\|audit` / `typePages` / `title` / `scene` / `style` |
| `icon` | **图标元素层**：先判断该不该用、再检索 Iconify、归一化、按安全区排布、审计许可与对比度，整册 PNG + 可编辑 pptx | `iconOp=catalog\|search\|plan\|preview\|deck` / `iconPages` / `brief` / `query` / `scene` / `coreLabel` |
| `animation` | **动画元素层**：先判断该不该动，再选效果、排节奏、写原生 timing，最后审计预算与禁用项 | `animationOp=catalog\|plan\|audit\|demo` / `animationPages` / `scene` / `title` |
| `scene` | **F01 场景还原式选图**：搜到现场 → 过质量闸门 → 按配色与文字侧安静区排序，直接出可用的图 | `kind` / `query` / `want` / `photoLayout` |
| `outline` | **F02 笔画拆分**：文字转真轮廓（`<path>`），不再依赖对方机器装没装字体 | `title` / `style` / `count` |
| `3d` | **F03 参数化三维**：等距投影体，每个面是独立多边形，导出 pptx 可单独改色 | `kind` / `style` |
| `iso` | **2.5D 矢量场景**：极简 JSON → 封面/分层/中心/流程/城市五种版式，出 PNG+SVG | `preset` / `archetype` / `text` / `notes` / `scene` / `showText` |
| `video` | **解说短视频**：同一场景按时间相位渲染，5–20s、可挂音轨 | `preset` / `archetype` / `seconds` / `fps` / `title` / `subtitle` / `audio` |
| `diagram` | **图表连接**：11 类关系图 → 本地 SVG/PNG + 可编辑 draw.io + XMind；可插回 pptx 指定页 | `op=types|xmind|create|insert` / `diagram` / `diagramType` / `diagramFile` / `pptx` / `page` / `insertRect` / `theme` / `showTitle` |
| `auto` | **一句话出整册**：解析 → 定风格/配色 → 取图 → 排版 → 审计 → PNG + 单个可编辑 pptx + DELIVERY.md | `brief` / `scene` / `withPhoto` / `with3d` / `count` |
| `caps` | 能力账本：哪些能力已自动、哪些半自动、哪些仍需人工 | — |
| `runs` | 回看历史生成记录 | — |

### 参考素材（`references`）

"给我一套 X 风格的素材"之后，用户往往还想看**这类设计长什么样**。`references` 就是这一步：

1. 优先在 `.asset-studio/library/references/` 的命名参考图（文件名即标签，如 `2db616e1-波普-双11促销.png`）里按标签打分——命中"波普"就给波普；
2. 命不中时补本地历史素材（用户上传过的截图/照片）；
3. 命中的图复制到 `.asset-studio/library/reference-picks/`，返回绝对路径 + 尺寸 + 标签，可直接 `read_image` 给用户看、也可以直接把路径传给 `compose` 的 `photo` 当材质。

八套 v3 kit 自带标签映射（水墨→书香中国、波普→双11、水彩→教育花束、科技→数据流……），所以"给个参考"不需要用户自己想关键词。

### `format`：产物形态

| 值 | 产物 | 典型耗时 |
| --- | --- | --- |
| `svg`（默认） | 四页矢量（可无损缩放到任意尺寸、可手改） | < 1s |
| `png` | 四页位图，`pngScale` 默认 2 → 3840×2160 | ~10-20s |
| `gif` | 封面入场动图（逐帧渲染 → ffmpeg 调色板）＋ 首帧 PNG 兜底 | ~10-30s |
| `poster` | 竖版海报，`ratio` 可选 `9:16 / 4:5 / 3:4 / 1:1` | ~5s |
| `pptx` | **可编辑 PPT**（4 页，文字是真文本框，背景为位图） | ~7-20s |
| `all` | 以上全部（含 pptx 与海报） | ~30-55s |

### 可编辑导出（pptx）怎么做的

不是把整页截成一张图贴进 PPT——那样文字就死了。做法是：

1. 合成好的 SVG 先过一遍 `源码/导出交付层/pptx.js` 的 `extractText()`：把顶层 `<text>` 节点连同行内 `<tspan>` 抽成「文字块」（位置 / 字号 / 颜色 / 字重 / 行高 / 对齐），并从 SVG 里抠掉；
2. 抠掉文字的 SVG 栅格化成背景图（1920×1080，正好 144dpi 铺满 13.33in 幻灯）；
3. `scripts/make-pptx.py`（python-pptx）按设计稿像素 1:1 映射成文本框（1px = 6350 EMU，字号 px×0.5），背景转 JPEG q90 控制体积（4 页 ≈ 0.5MB）。

这样的分工是刻意的：**视觉留在背景，内容留给文本框**。后期把 pptx 交给 harness 做内容设计时，改的是文字；要换风格，重新 `compose` 一次即可。

已知边界：
- 旋转/倾斜文字（印章、便签、手绘下划线）与半透明水印（章节页的大 `01`）、渐变填充文字，仍然烘焙在背景里——它们在 PPT 里没有逐字符透明度，抽出来会变实心块。
- 卡片、色块、图表仍是位图。要**矢量**可编辑，用 `format=svg`：PowerPoint「插入 → 图片 → 选 SVG → 右键"转换为形状"」可拆成形状。

`style` 支持 id（`hongqi`）、中文名（`党建红金`）、别名（`党建`、`红`、`政务`、`海报`、`手绘`、`实景`）以及 `learn` 学到的名字。

### 模糊提示词也有兜底

只给"帮我做一套 PPT 素材模版"这类没有风格词的需求时，按语义兜底到**真实影调**（`shixian`）或**手绘水彩**（`shouhui`）——除非明确要"像素/几何/扁平/极简"（→ `qingxin`）。这是刻意的默认：真实感与手作感比通用商务蓝更容易被当成"设计过"。

## 内置风格（24）

| id | 名称 | 观感 |
| --- | --- | --- |
| `hongqi` | 党建红金 | 红金、旗帜、城楼剪影、绶带 |
| `shixian` | 实景影调 | 暗调摄影、暖冷光比、变形宽银幕光斑 |
| `shouhui` | 手绘水彩 | 纸纹、水彩晕染、胶带便签、手写体 |
| `keji` | 深蓝科技 | 透视地板、线框球、HUD 角标 |
| `qingxin` | 清新蓝白 | 浅色渐变、柔和光圈 |
| `xueshu` | 学术论文 | 纸沙底、衬线标题、编号卡片 |
| `jiaoyu` | 教育水彩 | 花卉水彩、网点纸、虚线边框 |
| `shangwu` | 商务深蓝 | 左右分栏、山形线稿、细字距 |
| `fenbi` | 白板马克笔 | 白板、胶带、便签、涂鸦箭头 |
| `cyber` | 霓虹赛博 | 深紫、扫描线、终端面板 |
| `guochao` | 国潮青绿 | 水墨远山、云纹、朱印 |

每张卡自带 2-3 套配色；一套素材内四页**共用同一套配色**（跨页换色是模板感的头号杀手），深浅变化交给背景配方。

## 产出目录

```
<workspace>/.asset-studio/
├── assets/<runId>/
│   ├── cover.svg|section.svg|content.svg|data.svg
│   ├── cover.png|section.png|content.png|data.png      # format=png/all
│   ├── cover.gif + cover-frame.png                     # format=gif/all
│   ├── poster.svg|poster.png                           # format=poster/all
│   ├── deck.pptx                                       # format=pptx/all（文字可编辑）
│   └── {cover,section,content,data}-bg.png             # pptx 用的无文字背景
├── latest.json          # 面板数据源：schemes[] 内联 SVG + 文件路径 + formats 元信息
├── runs.jsonl           # 每次生成的审计行
├── library/style-cards.json  # learn 学到的风格卡（≤60 张）
└── library/references/       # 用户给过的参考图存档 + INDEX.json（风格标签/母题/可模仿点）
```

`latest.json` 把 SVG **内联**存了一份，所以面板不用再读文件头，一次 `workspaceFiles.read` 就能渲染整套；PNG/GIF 只在需要下载时用 `readBytes` 按需取。

## 面板（右侧栏）

- 页签：`sidebarRightTabs.register({ kind: 'ppt-asset-studio' })`，标题「素材工坊」
- 内容：按每页真实比例渲染的内联 SVG 卡片（16:9 页面与 9:16 海报不会互相压扁），显示版式名 + 风格 · 配色；有 PNG 时多一个 `PNG` 下载，有 GIF 时头部出现 `GIF` 下载
- 自动打开：会话头部 `utilities` 里有一个哨兵组件，每 2.5s 比对 `latest.json` 的 `runId`，变化即 `openTab` + `openRightbar`
- 空态：提示可直接说「帮我做一套党建风的 PPT 素材模版」
- 下载走 `ctx.remote.workspaceFiles`（SVG 用内联字符串，PNG/GIF 用 `readBytes` → Blob），不依赖任何 host→client 推送通道

## 管线

```
prompt ──► findCard（别名/关键词/兜底）
       ──► pickPalette（一套色贯穿四页）
       ──► composeSet / composeFrames / composePoster（确定性 SVG）
       ──► raster.renderPng / renderGif（无头 Chrome + ffmpeg，仅在需要时）
       ──► latest.json（内联 SVG）+ runs.jsonl（审计）
       ──► 面板轮询渲染
```

栅格化细节：`源码/渲染层/三维与栅格/raster.js` 用 `chrome --headless=new --screenshot` 逐张出图（`--force-device-scale-factor` 控制倍率），GIF 用逐帧 PNG + `ffmpeg -filter_complex palettegen/paletteuse`（`-vf` 会因 `split` 双输出报错）；重型滤镜页偶发超时会自动换 profile 重试一次。

## 扩展

**加一张风格卡**：在 `源码/审美层/风格与卡片/cards.js` 的 `CARDS` 里追加对象（`id/name/family/mood/keywords/bg/type/motifs/palettes/copy`），背景配方用已有 `bg.kind` 或到 `源码/渲染层/基础绘图/compose.js` 的 `background()` 里新写一支。改完 `plugin_manager` 禁用 → 启用一次即可热重载。

**加一种版式**：在 `ARCHETYPES` 加 id + 写 `archXxx()`，并在 `index.js` 的 `PAGES_DEFAULT` 里排进默认页序。

**加一种产物**：仿 `源码/渲染层/实拍与场景/scenes.js` 的 `composePoster` —— 只产 SVG，再交给 `源码/渲染层/三维与栅格/raster.js` 落地，产物形态与版式解耦。

## 配置

`index.js` 的 `Config` 暴露 `maxRuns`（默认 200）等；其余可调参数集中在 `源码/渲染层/基础绘图/compose.js` 顶部常量区（`W/H/MARGIN`、字阶、栅格）与 `源码/渲染层/三维与栅格/raster.js` 的 Chrome/ffmpeg 探测。

## 故障排查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 面板空白/不出现 | 客户端半未加载 | 刷新页面；或 `plugin_manager` 禁用再启用 |
| 改了 `源码/` 但产出没变 | 宿主插件在内存中缓存旧模块 | 禁用 → 启用，再调用 |
| `format=png` 报 `no-chrome` | 找不到 Chrome/Edge | 设 `DSH_CHROME_PATH` 指向可执行文件 |
| `format=gif` 报 `no-ffmpeg` | PATH 里没有 ffmpeg | 设 `DSH_FFMPEG_PATH` |
| 中文变方框 | 系统缺中文字体 | `FONT_STACKS` 已含 `Microsoft YaHei / PingFang SC / Noto Sans SC` 回退链，Linux 请装 Noto Sans CJK |
| 手写体不生效 | 缺手写字体 | 优先 `LXGW WenKai` / `STXingkai` / `KaiTi`，都没有会退到系统无衬线 |
| `already-installed` | 重复安装 | 用 `set_bundle` 而非 `install_bundle` |

## 设计思维（plan / audit，2.11）

> 完整方法论文档：[docs/PPT设计思维手册.md](../../docs/PPT设计思维手册.md)（场景表 / 8 种结构 / 4 原则阈值 / 6 类元素技法 / 能力矩阵）。

过去这个插件只会"画"，不会"想"：给什么提示词都往同一套四页版式里塞，于是出现"几何拼接感"。2.11 补上前两段——**先决策，再设计**。

```
action=plan prompt="给市局领导汇报公安信息化顶层设计，20分钟，讲架构与落地路径"
→ 场景 police（9 页，中密度，庄重）
   结构 sequential（有先后：现场→架构→链路→标准→路线）
   页序 cover → contents → context → architecture → pipeline → data → standard → roadmap → closing
   审计 96 A（0 error / 0 warn / 4 info）
   suggestedStyle: v3-flow
```

**plan 输出什么**

| 字段 | 内容 |
| --- | --- |
| `scene` / `structure` | 场景与结构的 id + 中文名 + 判定得分 |
| `pages[]` | 每页 type/layout/标题/结论/block 数；block 带绝对坐标 `x y w size role`（8px 栅格，边距 120） |
| `tokens` | 调色板、字号阶梯（display 96 / h1 48 / h2 32 / h3 22 / body 15 / caption 11）、栅格 |
| `audit` | 分数、等级、`issues[]`（每条含 `code / level / page / msg / fix`） |
| `suggestedStyle` | 该场景最合适的 v3 套件（避免又回到千篇一律的科技蓝） |
| `planFile` | 整份规划写入 `.asset-studio/plans/<时间戳>.json`，可回溯每页为什么这么排 |

**audit 查什么**（全部可计算，不是主观评价）

- 亲密：纵向间距种类 → 收敛到 8/24/48/72 四档
- 对比：标题/正文 ≥1.6 倍、正文 WCAG ≥4.5:1、强调色只许出现在眉标/编号/指标
- 对齐：左边缘 ≤3 条对齐线、坐标 snap 到 8px
- 重复：字号 ≤6 档、内容页标题基线统一、内容页 ≥80% 有结论条
- 覆盖：context 页要图、data/proof 页要图表

评分 `100 − (error×12 + warn×5 + info×1)`，A≥90 / B≥78 / C≥65。审计的价值不在分数，而在每条 issue 都带 `fix`，照着改就能过。

**能力边界（诚实版）**：自动 = 背景/版式/字号阶梯/柱图/光扫/路径动画；半自动 = 布尔运算（SVG 用 clipPath 等价，pptx 需预生成路径）、图片填充字、平滑切换（依赖同名形状）、形状填充数据；手动 = 场景还原式选图、笔画拆分（字体转轮廓）、3D 模型。硬做自动只会比手动更差。

**知识库**：`源码/PPT设计思维及技巧知识库/知识内核/knowledge.js` —— 6 场景、8 结构、4 原则、6 类元素共 40+ 条技法，每条带 `auto: true|partial|false` 标注。

## 路线图

- PDF / 多页长图：把四页 SVG 拼成单文件，再走同一套 Chrome 栅格链路
- 自动 QA：safe-zone 越界、字号下限、对比度、元素碰撞的规则化自检，失败自动重排
- 学习增强：把"用户改过的文案差异"记成 negative/positive 样本，反哺 `style-cards.json` 的权重
- 动效升级：除 GSAP 式逐帧，再支持 SMIL/CSS 动画导出（网页版可播放，PPT 里仍回落到 GIF/首帧）

## 版式引擎：v1 质感 + v2 构图

同一条流水线里跑两套渲染器，由风格卡的 `engine` 字段决定，上层无感知：

| 引擎 | 适合 | 强项 | 用的是哪些卡 |
| --- | --- | --- | --- |
| `v1` | 需要"材质"的风格 | 纸纹/水彩/胶带/电影光斑等背景配方 | `shixian` 实景影调、`shouhui` 手绘水彩、`fenbi` 白板 |
| `v2` | 需要"构图"的风格 | 主视觉占位、图解式内容页、数据面板 | `keji` `cyber` `shangwu` `hongqi` `guochao` `jiaoyu` `qingxin` `xueshu` |
| `v3` | 需要"成稿感"的风格 | 成套母题（山/竹/花/贴纸/小象/等距台）+ 五页统一版式 | `v3-ink` `v3-classic` `v3-fresh` `v3-water` `v3-pop` `v3-comic` `v3-cute` `v3-flow` |

v2 提供五种封面（`hero` 主视觉右侧 / `band` 左侧信息带 / `fresh` 花环留白 / `celebrate` 红金庆典 / `ink` 水墨朱日）、
章节页 `number`、三种内容页（`timeline` `grid` `hub`）与数据页 `panel`；分派逻辑在 `源码/PPT整体框架设计层/编排/engine.js`，
所以工具、面板、`scripts/` 下的脚本拿到的是同一种 scheme 结构。

调参入口（都在 `源码/渲染层/矢量版式/v2.js` 顶部或风格卡里）：
- `LAYOUT_OF[styleId]` 决定某风格用哪种封面/内容版式；
- `ORNAMENT_OF[styleId]` 决定主视觉（环带 `torus` / 地图球 `globe` / 光带 `streaks` / 花环 `wreath`）；
- 版式内部的间距、字号全部走 `MARGIN=120` 与五级字号梯度（眉标 24 / 标题 62-118 / 副标 28-32 / 正文 21-25 / 页脚 18-20）。

## v3 设计套件（8 套，成稿级）

前三代引擎解决的是「排得上」与「有材质」，v3 解决的是**一页看起来像被设计过**。八套 kit 各自带一整套母题与版式语言，不是换色：

| id | 名称 | 背景 | 母题 | 卡面语言 | 典型需求 |
| --- | --- | --- | --- | --- | --- |
| `v3-ink` | 书香水墨 | 宣纸（米色纸纹 + 淡月） | 淡墨远山、三竿竹、竖排题字、朱印、回纹 | 米白卡 + 3px 圆角 + 朱红顶条 | 阅读、文化、书院、品牌故事 |
| `v3-classic` | 古典青绿 | 绢底（暖米 + 绫绢带） | 青绿山水（渐变 + 擦笔 + 断笔脊线 + 山脚白雾）、折枝、回纹边 | 米色卡 + 细描边 + 青绿顶条 | 国风、政务文化、非遗、文旅 |
| `v3-fresh` | 清新教学 | 奶油纸 + 角落水彩 | 水彩圆、虚线圆、绿植丛、胶囊标签 | 白卡 + 14px 圆角 + 浅绿顶条 | 教学课件、述职、校园活动 |
| `v3-water` | 水彩教育 | 冷白纸 + 淡蓝晕 | 撕纸三层（白/蓝/粉）、花束（花瓣 + 描边 + 花蕊）、竖排标题 | 白卡 + 10px 圆角 + 蓝粉顶条 | 培训、手作、绘本、公益 |
| `v3-pop` | 波普促销 | 双色放射 + 双网点 | 斜贴纸、星贴、爆炸框、硬投影 | 白卡 + 黑描边 + 8px 硬投影 | 电商大促、活动、快闪 |
| `v3-comic` | 美漫市集 | 白底 + 红蓝放射条 | 黑白爆炸框、粗描边、蓝块、NEW 贴 | 白卡 + 3px 黑边 + 硬投影 | 市集、潮流、社团招新 |
| `v3-cute` | 儿童手绘 | 粉奶油纸 + 云朵 | 小象（耳/鼻/腿/尾全手绘）、气球束、蜡笔线 | 白卡 + 大圆角 + 粉顶条 | 幼教、亲子、绘本 |
| `v3-flow` | 数据流科技 | 浅蓝渐变 + 细网格 + 光斑 | 等距台（顶面渐变 + 两个朝外侧面 + 边线 + 刻度）、连线、HUD 角 | 白卡 + 6px 圆角 + 蓝青顶条 | 顶层设计、架构、方案汇报 |

八套共用一套**版式骨架**，但每套的家具不同：页脚署名与英文脚标、`SECTION 01 · {kit.name}` 图版标注、`n/4` 卡脚、24px 大字距眉标与细分隔线。骨架上换 kit，观感换一本册子，是「同一家公司出的八本册子」而不是八个模板。

设计纪律（v3 与前三代的分水岭）：

1. **材质先于形状**：山是「渐变 + 擦笔 + 断笔脊线 + 白雾」，不是三角形；纸是「纸纹 + 极淡色晕」，不是纯色底；撕纸有 13px 抖动的手撕边与白毛边。
2. **三层叠压**：淡染（背景 8-15% 色晕）→ 焦点（顶天立地的竹/山/象/贴纸）→ 家具（细线、印章、页码、双语小标）。缺一层就会「平」。
3. **先定文字安全区再摆装饰**：章节页图版一律 `clip-path` 裁在 780×784 框内，装饰不散落；封面标题与副题之间留 1.5 倍行高。
4. **配色克制**：每套 kit 一套主色 + 一个强调色，强调色只出现在 ≤3 处（顶条 / 编号 / 结论条 / 印章）。

产物与 v1/v2 完全一致：`format=svg/png/gif/poster/pptx/all`；pptx 里文字是真文本框（`extractText`），背景是无字位图，可直接下载。

## 材质层（`源码/渲染层/基础绘图/textures.js`）


版式只解决"排得上"，参考图的差距在材质，所以单开一层：

| 函数 | 用途 | 关键参数 |
| --- | --- | --- |
| `dotGlobe(cx,cy,R,pal,seed,{step,dot,tilt,spin})` | 世界地图点阵球：大陆轮廓多边形 → 经纬采样 → 正射投影，背面不画、边缘变暗 | `tilt=20°`、`spin=-24°` 让亚欧居中 |
| `brushMountains(rnd,pal,baseY,layers)` | 水墨山：折线勾山脊 + `feDisplacementMap` 毛边 + 层间白雾 | 每层振幅 0.085H，越高越淡 |
| `paperFiber(pal,opacity)` | 宣纸纤维/颗粒（`feTurbulence` + 正片叠底） | 国潮 0.55 |
| `inkSplatter(rnd,pal,area,count)` | 飞白墨点 | 只在画面下缘 |
| `fireworks(cx,cy,R,pal,seed)` | 礼花：长短不一的放射线 + 亮点 + 重力尾迹 | 红金封面左右各一朵 |
| `goldShards(rnd,pal,count,area)` | 金箔碎屑（矩形/三角混排带旋转） | 46 片 |
| `silkRibbon(...)` | 绸带（保留，庆典封面改用平面金带更稳） | — |

滤镜在 `v2defs()` 里统一注入：`roughEdgeFilter()`（墨边/毛边）、`paperFiberFilter()`（纸纤维）。
同种子同图，材质层不引入任何外部依赖。

## 风格卡（15 张，`源码/审美层/风格与卡片/cards.js`）

| id | 名称 | 引擎 | 版式（封面/内容） | 主视觉 | 典型用途 |
| --- | --- | --- | --- | --- | --- |
| `hongqi` | 党建红金 | v2 | `celebrate` / `grid` | 金色 3D 飘带 + 礼花 + 金箔 | 党建、政务汇报 |
| `keji` | 深蓝科技 | v2 | `hero` / `hub` | 三角网 + 轨道环带 | 信息化、架构方案 |
| `cyber` | 霓虹赛博 | v2 | `hero` / `hub` | 环带 + 扫描线 | 前沿技术、发布会 |
| `shangwu` | 商务深蓝 | v2 | `band` / `timeline` | 左侧色带 + 光带 | 商业计划、路演 |
| `xueshu` | 学术论文 | v2 | `hero` / `timeline` | 世界地图点阵球 + HUD 环 | 论文答辩、研究报告 |
| `qingxin` | 清新蓝白 | v2 | `fresh` / `grid` | 花环 + 留白 | 教学、述职 |
| `guochao` | 国潮青绿 | v2 | `ink` / `ink` | 水墨山 + 朱日 + 宣纸 | 文化、品牌、国风 |
| `jiaoyu` | 教育水彩 | v2 | `fresh` / `grid` | 花环 + 水彩纸 | 课程、课件 |
| `pop` | 波普撞色 | v2 | `pop` / `grid` | 网点 + 放射条 + 贴纸字 | 电商大促、活动 |
| `esport` | 电竞霓虹 | v2 | `hero` / `grid` | 六边形 + 环带 + 速度线 | 赛事、游戏 |
| `auto` | 发布会深蓝 | v2 | `band` / `timeline` | 色带 + 速度线 | 新品发布、汽车 |
| `cute` | 花鸟小资 | v2 | `cute` / `grid` | 双鸟横幅 + 花环 | 文创、手账、婚礼 |
| `shixian` | 实景影调 | v1 | 电影光斑封面 | 暖调主光 + 光斑 | 品牌故事、影像 |
| `shouhui` | 手绘水彩 | v1 | 手账封面 | 纸纹 + 水彩 + 胶带 | 亲子、绘本、公益 |
| `fenbi` | 白板马克笔 | v1 | 白板封面 | 白板 + 便签 + 手绘箭头 | 工作坊、 brainstorming |

v1 负责"材质"（纸纹/水彩/光斑），v2 负责"构图"（主视觉占位、图解式内容页、数据面板）；
分派在 `源码/PPT整体框架设计层/编排/engine.js`，工具与面板拿到的 scheme 结构完全一致。

## 材质清单（`源码/渲染层/基础绘图/textures.js`，630 行）

| 函数 | 一句话 | 关键参数 |
| --- | --- | --- |
| `dotGlobe` | 大陆多边形 → 经纬采样 → 正射投影的点阵球，背面不画 | `tilt=20° spin=-24°`、`contrast`、`color` |
| `hudRing` | 虚线外环 + 60 刻度 + 3 段弧 | 半径 |
| `brushMountains` | 4 段墨阶 + 湿边 + 断笔脊线 + 皴笔 + 层间白雾 | `baseY`、`layers` |
| `paperFiber` / `paperAged` | 宣纸纤维 / 做旧（污渍 + 虫蛀 + 四角压深） | `opacity`、`stains`、`worms` |
| `inkSplatter` | 下缘飞白墨点 | `area`、`count` |
| `fireworks` / `goldShards` | 礼花 / 金箔碎屑 | 半径、数量 |
| `swooshRibbon` | 横贯画面的 3D 金带（四段渐变 + 投影） | `y`、`amp`、`thick` |
| `halftoneField` | 满幅印刷网屏，半径随距离衰减 | `step`、`angle`、`coverage` |
| `mechSilhouette` / `carSilhouette` | 机甲 / 车形剪影，纯 path | `k` 缩放 |
| `displayCase` | 发布会玻璃展罩（轮廓 + 底部反光 + 竖光） | `w`、`h` |

## 两轴风格合成（新场景不再退回默认卡）

只按样本堆卡 = 只会画见过的几张。这一版把"风格"拆成两轴：

| 轴 | 决定 | 入口 |
| --- | --- | --- |
| 领域 `FAMILIES`（16） | 色相、明暗、字体、材质、主视觉母题 | `源码/审美层/风格与卡片/stylegen.js` |
| 用途 `PURPOSES`（9） | 版式骨架、要点条数、每页说什么 | `源码/审美层/风格与卡片/stylegen.js` |

`detectFamily(prompt)` 先判领域（长相），`detectPurpose(prompt)` 再判用途（结构），
`synthCard(prompt)` 合成一张与 `cards.js` 同构的卡；**第一次是编译，第二次是检索**——
合成卡会写回 `style-cards.json`，同义提示词下次直接命中。

触发条件：`findCard()` 未命中（或显式 `style` 未命中）且领域分 ≥ 1.5；
命中内置卡时不会强行改写，避免"用户要的党建设计被换成科技风"。

```js
// 工具调用（会落到 .asset-studio/library/ 记忆）
ppt_asset_studio({ action: 'compose', prompt: '宠物医院年度总结，主题是「这一年，我们把专业做到床边」' })
// → style.id synth-yiliao、family 医疗健康、palette 自动配色，4 页 8-9s
```

## 设计记忆（`.asset-studio/library/`）

| 文件 | 内容 | 谁写 |
| --- | --- | --- |
| `style-memory.jsonl` | 每次运行：时间/提示词/卡/是否合成/家族/配色/种子/runId | compose |
| `style-cards.json` | 内置卡、学习卡、合成卡（≤60 张） | learn / compose |
| `references/INDEX.json` | 32 张参考图的标签与可模仿要点 | archive-refs |
| `DESIGN_MEMORY.md` | 人类可读的"学到什么、为什么、还不达标什么" | 手工维护 |

`DESIGN_MEMORY.md` 是这一层的关键：它记录了两轴判定、8 条实测教训、参考图→函数的对照表，
以及下一轮待补的 5 项。改渲染前先读它，别从头试错。

## 2.5D 等距引擎（`源码/iso.js`）

参考图那种"系统架构图"不是平面排版能模仿的，所以单开一个引擎：

| 能力 | 实现 | 关键参数 |
| --- | --- | --- |
| 等距投影 | `proj(ctx,x,y,z)`：`(x-y)*cos30` / `(x+y)*sin30 - z` | 2:1 菱形，全场景同一套 |
| 方块/圆柱/立牌/人物 | `isoBox` `isoCylinder` `screen` `user` 四种节点 | 顶亮、左暗、右中的固定明暗 |
| 悬浮台 | `isoPad` 六边形台面 + 侧壁 + 台面光 | `pad` 半径、`glow` 强度 |
| 数据管道 | `pipe()` 二次贝塞尔 + 内层高光 + 圆头 | `width` `dashed`（虚线=反馈回路） |
| 数据包 | `packets()` 沿管道按 t 采样，光点+光晕+尾迹 | `count` |
| 文字 | 标签带 `paint-order:stroke` 光晕，压在管道上也读得清 | `labelUp/labelRight` 避让 |

四个版式：`cover`（左文右图）、`section`（大号章节码+三件事）、`content`（左要点+右场景，左缘渐隐）、`data`（三指标+场景+结论）。
风格卡用 `engine:'iso'` + `scene:'gov'` 声明；`jingwu`（警务科技）即此引擎，配色来自提示词时自动按亮度/饱和度归类（浅白→底、警务蓝→标题、科技蓝→强调、中国红→点缀）。

## 材质层（`源码/渲染层/基础绘图/surface.js`）

四类素材背景，工具参数 `material` 选择（`auto/solid/gradient/texture/photo`）：

- `gradient`：18 套预设（`GRADIENTS`，含 `police-blue` / `midnight-city` / `ink` / `pop`…），按角度生成 `<linearGradient>`；
- `texture`：低多边形三角网 `polygonTexture`（二维点阵，按格连三角）+ 图标底纹 `iconPattern`（dot/plus/line/grid）+ 磨砂层 `frostedOverlay`（900 颗细噪点 + 柔光带）；
- `solid`：纯色 + 轻微明暗；
- `photo`：`photoSlot` 支持传入本地路径/URL，叠双色调保证与配色一致；**没有图时自动退化成渐变**，绝不产出空白页。

深色材质会自动把标题/标签翻白（`isoScene` 按预设亮度判断 `onDark`），避免深底深字。

## 提示词解析（`源码/审美层/风格与卡片/stylegen.js` 的 `analyzeBrief`）

把用户原话拆成三样东西，供上层决策：

1. `keywords`：逐字符分词（CJK/拉丁/数字/#），去掉"用于/以及/主题/风格"等虚词，取前 24 个；
2. `palette`：正则提取 `#RRGGBB`；**给了 3 个以上色值就以用户为准**，按亮度分"底/标题"、按饱和度分"强调/点缀"（`paletteFromBrief`）；
3. `mood`：命中"高端/庄重/科技/温柔…"里的词，供字号密度参考。

解析结果会写进 `latest.json` 的 `brief` 字段，右侧「素材工坊」顶部显示色板圆点 + 关键词 + 情绪，用户能一眼看出插件"读懂了什么"。

## 实拍背景层（photo layer，2.6）

参考图里那种"商业插画 / 实拍水墨"的密度，靠矢量母题是画不出来的——所以 v3 增加一层**可选**的真实图片背景：

> 封面换用真实图片打底（三条版式），内页仍保持纯矢量。
> 整册都用图会变成图库拼贴，反而更廉价；只把"第一印象"交给照片。

### 取图源

| provider | 许可 | 需要 key | 说明 |
| --- | --- | --- | --- |
| **Pexafy** | Pexafy free（底层是 Unsplash/Pexels/Pixabay 等 9 家的免费许可） | `PEXAFY_API_KEY` | **首选源**：一把 key 打通 9 个图库、支持**语义检索**（"a quiet bamboo grove in morning mist"）、`urls.full` 直接给 **2400px**；免费档 5000 次/月、20 次/分 |
| Pixabay | Pixabay Content License（免费商用） | `PIXABAY_API_KEY` | **免费 key 只签发 1280 一档**（实测：响应只有 `webformatURL` 640 / `largeImageURL` 1280，没有 `imageURL`/`fullHDURL`；手动拼 `_1920`/`_2560` 直接 400，连发会 429） |
| Pexels | Pexels License（免费商用） | `PEXELS_API_KEY` | 取 `src.original` |
| Unsplash | Unsplash License | `UNSPLASH_ACCESS_KEY` | 取 `urls.raw&w=2400` |
| Cleveland Museum of Art | CC0 | 不需要 | 东方绘画藏品；挂轴件需裁画心，**默认不参与封面取图**，显式传 `providers:['cleveland']` 才用 |
| Lorem Picsum | Unsplash License | 不需要 | 随机真实照片，仅作管线自测 |
| The Met | Public Domain | 不需要 | 本机网络下其 search 接口返回 HTTP 410，已标记 `degraded`，不进默认源 |

申请地址：<https://pixabay.com/api/docs/> · <https://www.pexels.com/api/> · <https://unsplash.com/developers>（都是免费、几十秒）。

**没有 key 会怎样**：不会退化成随机图，也不会静默拼接——`photos` / `compose` 会明确返回"该风格需要 key，未取到图片"，页面照常出矢量稿。这是刻意的：宁可少一层，不塞不相干的图。

### 质量闸门（不合格的图进不了成稿）

下载后先解码真实像素（不信任 API 报的尺寸），再按用途过闸：

| 用途 | 尺寸 | 体量 | 比例 |
| --- | --- | --- | --- |
| `full`（满版/对开） | ≥ 1600×900 | ≥ 60KB | 1.2–2.6 |
| `split`（长卷/挂轴） | 长边 ≥ 1500 | ≥ 60KB | 不限 |

任一不满足即判 `low-res` / `aspect` / `small-bytes` / `decode` / `network`，记录原因后换下一张，绝不写进 `photos/index.json`。
入库时同时记录 `provider / license / page / credit / query / w / h / bytes / sha`，所以每张图都能追溯来源与许可。

### 自动配图只对"图库里真有同类素材"的 kit 开放

| 自动配图 | kit | 理由 |
| --- | --- | --- |
| 开 | classic / fresh / water / pop / comic / cute / flow | 黄山云海、龟背竹叶、水彩纸、彩球、波普半调人像、蜡笔、网络节点——都是稳定的同类素材 |
| 开（2.7 起） | ink（水墨书香） | 接 Pexafy 之前它是关的：Pixabay 上搜"水墨"只会返回墨滴入水、红果枝、穿唐装的小孩。语义检索能稳定拿到**真实竹林**（`bamboo grove in morning mist`），所以恢复自动配图——但语义闸门是"竹子"，不是"水墨"；题材仍可能跑偏（同一批里混进过熊猫），所以入库后发现不合适的要手工剔除 |

自动配图分两步，缺一不可：

1. **题材闸门**：`pixabayCategory`（backgrounds/nature/computer）+ 结果标签硬过滤（`KIT_QUERIES[kit].tags`）。只按颜色打分挑得出"配色对"，挑不出"题材对"——卷心菜的标签里全是 leaf/green，能骗过任何配色打分。
2. **选片打分**：`rankPhotos()` 用 Pillow 量出主色相/饱和/亮度/安静侧/对比，按 `hue 0.36 / sat 0.17 / lum 0.17 / quiet 0.08 / contrast 0.08 / 语义相关度 0.14` 排序（Pexafy 来源另加 0.04 先验）。同一批候选里可能既有黄山云海也有一只绿蜥蜴，不排序等于把选片权交给图库的默认排序。
   两个刻意的细节：**主色 acc 权重 1.0、点缀色 acc2 只有 0.78**，否则 ink 的朱红点缀会让"红果枝"和"竹林"打平；**ink 干脆只认主色**——朱红在这套里只用于印章，不参与选片。

> Windows 上跑这一步必须 `python -X utf8` + `PYTHONIOENCODING=utf-8`：默认 cp936 会把中文路径写成乱码字节，`JSON.parse` 直接失败，表现为"所有候选 no-stats"。

`photos` 动作会把没入选的 **`alternates`** 一并返回（已落盘、已过闸门）：自动挑图只保证"合格且像这套"，最终用哪张应该由人定。

### 三条版式（`源码/渲染层/矢量版式/v3photo.js`）

| 版式 | 用于 | 做法 |
| --- | --- | --- |
| `split` | fresh / water / cute | 右侧 46% 整幅画心（`slice` 裁切）+ 左侧信息栏，接缝用纸色渐变 + 2px 强调线 |
| `band` | classic / pop | 下半 50% 一条**撕纸画带**（13px 抖动手撕边 + 上沿渐隐 + 30px 投影 + `PLATE 01` 图版说明），标题落在上方留白 |
| `full` | comic / flow | 满版图 + 左/下双向遮罩（`bg0` 0.34–0.42 打底），文字按底色亮度自动翻白 |

三条版式都会在右下角烘焙 `SOURCE · <credit>`，并在右下压朱印——**署名是许可要求，也是设计家具**。

### 怎么用

```js
// 1) 直接给图（本地路径或 http URL 都行，本地图不过闸门）
ppt_asset_studio({ action: 'compose', style: 'v3-water', format: 'pptx',
                   photo: 'D:/素材/花束.jpg' })

// 2) 让插件自己取（需要 key）：photo: 'auto' 或 wantPhoto: true
ppt_asset_studio({ action: 'compose', style: 'v3-flow', format: 'png', photo: 'auto' })

// 3) 先看能取到什么，再决定用哪张
ppt_asset_studio({ action: 'photos', style: 'v3-ink', want: 6 })
```

预热（离线也能出图）：

```bash
node packages/ppt-asset-studio/scripts/prefetch-photos.mjs --want=2
```

### 容器/环境变量

插件在 DSH 宿主进程里跑，key 要放在**宿主能读到的环境变量**里：

```powershell
[Environment]::SetEnvironmentVariable('PEXELS_API_KEY','你的key','User')
[Environment]::SetEnvironmentVariable('PIXABAY_API_KEY','你的key','User')
# 改完重启 DSH（或重新登录会话），插件进程才会继承
```

`photos` 的返回里 `providers[].ready` 就是"这把 key 现在读到了没有"，不用猜。

## 素材池的日常补给（harvest，2.7）

额度是**按月清零**的：5000 次不用，月底就是 0 张图。所以素材池不是"用到再取"，而是"每天进一点货"：

```
node packages/ppt-asset-studio/scripts/daily-harvest.mjs          # 八套全跑一遍
node packages/ppt-asset-studio/scripts/daily-harvest.mjs --kits=ink --per-kit=2
```

- **预算**：读响应头里的 `X-Quota-Remaining`，减去当月剩余天数后均摊，留 10% 给"用户当场生成"；每套 kit 每次 1 次搜索（`per_page` 最多 40），一轮 8-16 次请求 ≈ 240-480 次/月，用掉不到一成。
- **幂等**：`ensurePhotos` 只在"本地不够 want 张"时才联网，重跑不会重复下载；矢量部分按 `set:name` 去重。
- **轮换检索词**：`queryForDay()` 按日期取 `KIT_QUERIES[kit].keywords` 里的不同词，避免一个月下来八套全是同一张图。
- **台账**：`.asset-studio/library/photos/quota.json`（每次运行前后的配额与入库数）+ `.asset-studio/library/harvest.log`。
- **定时**（会话不在也跑）：

```powershell
pwsh -File packages/ppt-asset-studio/scripts/register-daily-task.ps1            # 每天 09:00
pwsh -File packages/ppt-asset-studio/scripts/register-daily-task.ps1 -Remove    # 取消
```

### 人工钉选（pinned）

自动打分能保证"合格且配色对"，保证不了"这张最像这套"。实测 `bamboo` 的候选里混进过熊猫、红果枝；`comic` 的候选里混进过迷幻条纹。

人工把某张图的 `pinned` 置为 `true`（在 `photos/index.json` 里），之后**复用与候选排序都优先它**（`ensurePhotos` 与样张脚本都按 `pinned → score` 排）。
这是有意的分工：机器负责过闸门与初筛，人负责最后一眼。

## 矢量素材（vectors，2.7）

实拍给氛围，矢量给"能改的东西"——图标能换色、能缩放到任意尺寸、能只取一支。

```
ppt_asset_studio({ action: 'vectors', kits: ['ink','pop'], want: 4 })
node -e "…harvestVectors({cwd, kit:'flow', want:3})"
```

| 源 | 用途 | 端点 |
| --- | --- | --- |
| Iconify | 线性/面性图标（30 万枚，20+ 套设计体系） | `api.iconify.design/search` + `/{set}/{name}.svg` |
| Storyset（`stories.freepiklabs.com`） | 成套扁平插画 | `/api/vectors?query=` |
| Doodle Ipsum | 手绘涂鸦（透明 PNG） | `/doodleipsum.com/{w}/{style}` |

落盘规则：`.asset-studio/library/vectors/<kit>/<set>-<name>.svg`，索引在 `vectors/index.json`。
取回来的 SVG 一律过 `sanitizeSvg()`：删 `<script>`/外链/内联事件、删写死的 `width`/`height`（否则缩放锁死）、
把 `currentColor` 落成具体颜色——不落色就继承父级 fill，在白底上等于隐形。

> `graphics-api-remotion`（npm，MIT）底层调的就是上面这几个公开端点；其中 iconoodle 那个在本机不可达，所以没有接入。

## 素材净化（计划，2.8）

用户后续会提供素材图，需要**文字清洗 / logo 删除 / 水印删除**。方案与接口约定已存档在
[`docs/素材净化-图像清洗方案.md`](../../docs/素材净化-图像清洗方案.md)：检测 → 策略 → 执行 → 验证四段，
允许 `fill / patch / median-composite`，**不允许生成原图里不存在的内容**，清洗后仍保留原来源与许可。

### 关于 Smartmockups

Smartmockups 没有公开 API（`/api/v1/templates` 返回 404，属企业版能力），无法"流畅调用"。
需要设备样机（手机/笔电框）时，正确做法是**本地合成**：把成品图贴进自绘的样机框（圆角 + 阴影 + 屏幕高光），
不依赖任何外部服务。这一项尚未实现，列在路线图里。


## 动图（GIF）通道（2.8）

动图不是"多一个导出格式"，而是**版式里的一层**。交付给 harness 的 GIF 如果只能单独存成一张会动的图，
它就永远进不了成稿——所以这一路的产物是「文件 + 尺寸 + 帧数 + 透明通道 + 语义标签 + 版式槽位」。

### 源站实测（和宣传不一致的地方，直接写在这里免得再踩）

| 源 | 结论 | 说明 |
| --- | --- | --- |
| Pixabay GIF 专区 | **API 不支持** | 同一 query 加 `&gif=1` / `&category=gifs` 返回同一份 JSON，`hits[].previewURL` 全是 .jpg/.png；网页专区被 Cloudflare 挡在 403。要 GIF 只能人工下载后放进 library |
| CocoMaterial | 没有 GIF | `/api/vectors` 一次给 3386 条手绘 **SVG**（带 tags/svg），`/api/vectors?search=face` 可用；它是矢量源，不是动图源 |
| VibeGIF（vibegif.direct-img.link） | **可用** | 首页一次 1288 条，路径形如 `/balloon/float.webp`，把扩展名换成 `.gif` 就是 GIF89a、256×256、带透明通道、5-36 帧；类别/动作即语义标签 |

VibeGIF 首页是"边渲边传"、服务端不主动断连，用 curl 抓必然超时——正文其实已经到齐大半，
所以 `refreshGifCatalog()` 接受 partial 解析，解析不到才退回 sitemap。

### 两道闸门（不达标不入库）

- 尺寸：边长 ≥ 180px（源站都是 256，天然过）
- 帧数 ≥ 4、体量 8KB–4MB、必须是 `GIF87a/89a`
- 透明通道单独记 `transparent`：有它才能叠在警务蓝深底上不出现白方块

`gifs` 动作返回每条的 `w/h/frames/transparent/bytes/tags/quality`，落盘在
`.asset-studio/library/gifs/files/`，索引 `.asset-studio/library/gifs/index.json`。

### 怎么"用进 PPT"，而不是贴一张动图

- `compose` 传 `motion: true`（或某张 `.gif` 的路径）→ 引擎把它当**动效层**：
  按 `MOTION_SLOTS` 铺进封面/目录/封底的**无字区域**，`mix-blend-mode:screen` + 羽化遮罩 +
  一群 96–190px 的小颗粒（不是一整块大图），深色页上像"远处有数据在跳"，不会出现一块灰方块。
- 浅底页（内容页/数据页）**不铺**：screen 叠在浅色纸上会整片发白，把版式冲淡。
- 导出的 pptx 里，同一块区域放的是**真的 GIF 图片**（`ppt/media/image2.gif`），放映时 PowerPoint 自己播；
  SVG 里的 screen 混合在 PowerPoint 里没有对应能力，用 `alphaModFix` 透明度近似（20–22%）。
- 动图永远和矢量版式一起出现：文字、标签、管道、印章都在矢量层，GIF 只是那一层光。

### 每日补给

`harvest` 现在同时补实拍、矢量、动图：动图不消耗 Pexafy 额度，每套 kit 每天补 2 张，
按 `GIF_KIT_TAGS`（墨水/青绿/小清新/水彩/波普/美漫/儿童/数据流/2.5D）的类别词去选，
所以一个月下来八套各有几十张语义对得上的动效，而不是一堆随机闪烁。


## 警务科技四套（police，2.9）

不是"一个模板换配色"，而是**四种"图与字怎么接"的方法**。每套四页（封面 / 目录 / 内页 / 封底），
逐页可单独取用，也能整册导 pptx。

| 套 | 名称 | 蒙版方式 | 四页用图 | 适合 |
| --- | --- | --- | --- | --- |
| A | 纯色蒙版 · 指挥中枢 | 满版实拍 + 警务蓝 0.72 纯色 + 左侧加厚 | 监控大厅 / 值守电视墙 / 机房 / 球形摄像机 | 领导汇报，最稳 |
| B | 渐变蒙版 · 城市夜网 | 满版实拍 + 左→右 0.98→0 渐变 | 车流光轨 / 雨夜街口 / 十字路口 / 环岛航拍 | 方案评审，有纵深 |
| C | 撕纸画带 · 机房秩序 | 画带撕边 + 纸面 | 蓝色服务器 / 冷通道 / 交换机线束 / 盘阵 | 画册式材料，最整齐 |
| D | 动效叠图 · 光流入城 | 满版实拍 + GIF 动效层 + 内嵌白卡 | 警车蓝灯 / 夜巡车 / 街面 / 民宅前警车 | 展厅/发布，最活 |

三条纪律写在 `源码/渲染层/警务版式/police4.js` 文件头，改版式前先读：

1. 左边距恒 `M=120`，标题基线落在同一条 8px 网格上——四套放在一起才"齐"；
2. 每套只用**一种**强调色行为：A 科技蓝短线、B 橙色数字、C 中国红印章、D 白色细框。
   四种都上就是没有重点；
3. 图上永远留"安全区"（蒙版 / 渐变 / 纸面），文字不直接压杂乱像素。

### 调用

```
action=police  setId=A|B|C|D|all  format=png|pptx|all  pngScale=1
```

产物落 `.asset-studio/police/run-<id>/`：每页一张 `<A>-01-cover.png`（1920×1080，`pngScale` 可到 2 倍），
`format=pptx/all` 时另有 `<A>.pptx`（四页，文字是真文本框，背景是位图）。

### 取图为什么钉死

`源码/渲染层/警务版式/policepick.js` 的 `POLICE_PICKS` 把 16 张图的 photo id 钉死，图池单独一份
`.asset-studio/library/photos/police.json`（32 张：27 张首批 + 5 张机房特写）。

理由：这四套的美感一半来自"这张图配这套版式"——指挥大厅配纯色蒙版、夜色警车配动效叠图，
换成随便搜到的图，版式就散了。钉死保证每次生成都是同一套成稿；要换图，把新图放进图池再改 id。

### D 套的 GIF

`loader-grid9`（256×256、36 帧、透明）被当作**动效层**：14 颗 40–82px 的小方块，
`mix-blend-mode:screen`、透明度 6%–16%，只铺右侧与下缘，避开标题安全区。
它不是"贴一张会动的图"，而是深底上"远处有数据在跳"的那层光；pptx 里放的是真 GIF，放映时会自己播。

### 已知边界

- 图片来自 Pexafy（Unsplash/Pexels 等，免费许可），署名写在页脚 `SOURCE · <摄影师>`；商用前请按源站许可复核；
- 四套的文案是演示文案（`POLICE_DEMO`），真实汇报要替换成自己的口径；
- 图上没有做文字/水印清洗（方案已存档在 `docs/素材净化-图像清洗方案.md`，未实现）。


## 智慧警务四套（police5，2.10）

和「警务科技四套（police）」不是升级关系，是**两种产物形态**：

| | police（2.9） | police5（2.10） |
| --- | --- | --- |
| PNG | SVG 直出 | 同一份图层数组直出 |
| PPTX | 位图背景 + 真文本框 | **图片/蒙版/矩形/文字/图标各自独立形状** |
| 改蒙版深浅 | 回插件重跑 | 选中矩形改填充透明度 |
| 换图 | 回插件重跑 | 右键"更改图片" |

实现：`源码/渲染层/基础绘图/layers.js` 定义页面 = `{bg, layers[]}`，`buildSvg(page)` 出预览、`toPptxSpec(page)` 出规格，`scripts/make-pptx-layers.py` 用 python-pptx 逐形状重建。两边共用同一组 1920×1080 坐标，所以预览与 pptx 不会跑偏（字号换算 1px = 0.5pt，13.333in 画布）。

### 四套

| 套 | 手法 | 母题 | 适合 |
| --- | --- | --- | --- |
| A | 纯色蒙版 | 指挥大厅满版实拍 + 监所图版 + 四层能力卡 | 领导汇报 |
| B | 渐变蒙版 | 环形大屏图版 + 城市夜网图版 + 解析三段 | 方案评审 |
| C | GIF 动效 + 图片 | 监所大屏图版 + LIVE 动图 + 三张白卡 | 展厅/发布 |
| D | 纯渐变色（无照片） | 同心圆环 + 节点 + 三层堆叠层板 + 柱图 | 技术架构 |

### 一条硬规则：文字不压在自带大字的图上

七张上传图里 01/06/07 自带巨型题字、02 自带六个功能标签。直接满版铺在自己标题下面必脏。所以：03/05 当实拍背景；02 进"带框图版"（有边框 + PLATE 说明，标签变成屏幕内容）；01/06/07 先裁掉题字只取下半幅当画带（`.scratch/police2-crop2.py`，字段 `cropband`）。

### 调用

```
action=police5 setId=A|B|C|D|all format=png|pptx|all pngScale=1
```

产物在 `.asset-studio/editable/run-<id>/`：每页 PNG、每套 `.spec.json`、一份 pptx（每套 4 张幻灯片，不是拼版）。图库在 `.asset-studio/library/photos/police2.json`（44 条带标签，见同目录 `police2-INDEX.md`）。

### 已知边界

- 上传图的机构抬头已裁掉，但屏内 UI 文字属画面内容，未做净化（见 `docs/素材净化-图像清洗方案.md`）。
- 文案是演示口径，真实汇报需替换。
- pptx 中文字体回落 Microsoft YaHei，缺字体时行宽会变。

## 渲染校验（`verify`，2.11）

**为什么需要它**：SVG 预览是浏览器内核（resvg）画的，pptx 是 PowerPoint 画的。字体栅格化、半透明叠加、渐变角度，两边不是同一套算法。只翻一遍 PDF 只能发现"差得离谱"，发现不了"柱宽偏 2px、标签压边、渐变反了"。

```
action=verify setId=A|B|C|D|all dir=<可编辑稿目录，可省>
```

流程：PowerPoint COM 把 pptx 逐页 Export 成 1920×1080 PNG → 与同目录预览 PNG 一起下采样到 480×270 → 算平均绝对差与"差值 >32 的像素占比" → 拼一张"上预览 / 下实渲"的对照图（`cmp-<setId>.png`）。

判读标准：**diff 10–20 属正常**（来源是字体抗锯齿与半透明叠加的舍入），**>25 才要怀疑排版**。

### 这一路上修掉的三个真 bug（都会让"看到的"和"导出的"不是一张图）

1. `layers.js buildSvg` 的渐变方向原来只判 angle===0 ? 横 : 竖，于是 35° 在预览里是竖渐变、在 pptx 里是斜渐变。现在统一走 `gradVec()`，与 DrawingML 的 gradient_angle 同一套定义（0°=向右，90°=向下）。
## 图标元素层（2.25）

图标不是装饰，是“替一句话省掉一行解释”的部件。这一层按 **判断 → 检索 → 归一 → 排布 → 审计** 五步走，模型只给语义 label，坐标与许可校验都在本地。

### 1. 判断层

- 六种角色：`data`（量纲）、`navigation`（流程位置）、`explanation`（解释对象）、`emphasis`（全页唯一重点）、`enrichment`（视觉锚点）、`decoration`（默认关闭）。
- 一页最多 2 种角色、1 个风格族、1 个 `emphasis`；论证链中间页不出现 `enrichment/decoration`。
- 抽象封面（具体名词 < 2）直接不加图标，改用文字层级与留白。
- 封底默认 0 图标；只有显式 `decorative:true` 才放 1 个。

### 2. 检索层

- 来源：Iconify `/search`、`/<prefix>/<name>.svg`、`/collections`。
- 许可白名单：MIT / ISC / Apache-2.0 / CC0-1.0 / CC-BY-4.0 / CC-BY-3.0 / OFL-1.1；GPL、NC、unlisted 一律拒绝。
- 缓存：`.asset-studio/library/icons/index.json` + `svg/<prefix>/<name>.svg`；每个图标记录 `license_family / attribution_required / trademark_risk / source / author / retrieved_at / original_url`。
- 实测：`/search?limit=8` 仍可能返回 32 条，必须自己截断；Tabler / Phosphor 均为 24 高、`palette:false`、MIT，适合统一换色。

### 3. 归一化

SVG 先剥 `script/style/on*/title/desc`，再按 viewBox 等比缩放居中；整组 `fill/stroke` 设同一色；同页只用一种线宽与圆角；尺寸只取 20/24/32/40/48/64，同页只用一阶。

### 4. 排布层（1920×1080）

| 版式 | 关键坐标 |
|---|---|
| grid | x0=120, w=810/530, gap=28；4 项两行 h=300；图标 64 在 (x+42,y+42) |
| process | x0=130, step=(1920-260)/n, y=468, circle=104；编号 y-76，标签 y+116，细节 y+156 |
| metrics | 3 列 x=120+i*600；图标 52 在 y=330；数值基线 508/92px；标签 548、细节 582、线 610 |
| compare | 左右 x=120/1000, w=800, y=318, h=520；标题 360、线 392、条目 420 起每 150 |
| cover | orbit cx=1430 cy=520 R=238；5 节点 56；标签放环外侧 |
| closing | 装饰图标 64 在 (928,250) |

防漂移：标签与图标同组计算、文字按可用宽度 `fit()`、旋转缩放后重算 bbox、SVG 转形状后重新分组。

### 5. 审计

硬错误：>12 图标/页、尺寸混用、风格族混用、论证页 decoration、多 emphasis、越安全区、缺 label、重复 label、缺许可、对比度 < 3:1。
规划阶段只审角色/几何/风格；取图后再跑 `auditIconRender` 审许可、inner、对比度，避免把“还没下载”误报成许可错误。

### 6. 用法

```
action: 'icon'
op: catalog | search | plan | preview | deck
```

- `catalog`：角色、风格族、场景、尺寸、语义表、缓存统计。
- `search`：`{ query, limit, scene, family }`。
- `plan`：`{ iconPages|pages|outline, brief, scene, coreLabel }`，返回逐页判断、角色、版式、坐标、审计与 Markdown。
- `preview`：规划 + 取图 + 单页 PNG。
- `deck`：规划 + 取图 + 逐页 PNG + 可编辑 pptx，输出 `素材样张/26-图标元素层/<slug>/`。

### 7. 样张与验证

- `素材样张/26-图标元素层/公安信息化顶层设计/`：6 页（cover/grid/process/metrics/compare/closing），24 个图标全部来自 Tabler（MIT），`policy` 审计 0 错 0 警，`公安信息化顶层设计.pptx` 847695B / 6 页 / 104 shapes。
- PowerPoint COM 重开导出 6 张 1920×1080 PNG，与 SVG 预览逐页对照位置一致。
- 回归：`.scratch/rt-icon.mjs` 覆盖 catalog/search/plan/preview；`.scratch/rt-icon-deck.mjs` 覆盖 deck 端到端。

### 8. 边界

- 不生成品牌级图标系统，不冒充自绘；品牌 Logo 只做文件级使用，不代表商标授权。
- 数据页图标只做量纲提示；没有单位图例时不放大成象形图。
- 没有语义映射的中文标签返回空 query，此时改用文字或换标签，不硬配不相干的图标。

## 图表元素层（2.26）

图表不是装饰，是“这一页要回答什么关系”的编码。入口 action=chart，先判断该不该出图，再选图型，最后只突出一个点。

### 1. 判断顺序

1. 有没有可验证数据：没有类目/数值/序列 → 不出图。
2. 只有一个绝对值 → 大数字（ABSOLUTE_VALUE_ONLY），不画单柱。
3. 类目 < 2 → CHART_ADDS_NO_INFORMATION。
4. 再看关系：排序/构成/趋势/偏离/分布/相关/流向/空间。
5. 只允许一个强调点：第一、峰值、最大构成或明确异常。

### 2. 选型

| 关系 | 首选 | 避免 |
|---|---|---|
| 排序 | 横向 bar | 饼图、3D |
| 构成（单系列≤5） | donut | 多系列塞环形图 |
| 构成（多系列） | stacked column | 环形图 |
| 趋势 | line | 柱状逐点比高低 |
| 偏离 | diverging bar | 饼图 |
| 分布 | histogram | 饼图 |
| 相关 | scatter | 双轴硬凑 |
| 流向 | sankey/箭头链路 | 饼图 |

### 3. 原生可编辑

chartNativeSpec() → scripts/make-pptx.py:add_native_chart()，输出真正的 c:chart（带内嵌工作簿），不是图片。
- 条形图必须反转类目并重算 highlight 下标（PowerPoint 第一条在底部）。
- 环图逐扇区上色，中心数字单独叠文本框；环图没有值轴，必须跳过 value_axis。
- deck 背景用 renderChartPage({native:true, frame:false})，避免虚线框从原生图缝隙露出。

### 4. 用法

action=chart；chartOp=catalog | plan | preview | deck；可传 chartPages / chartData / scene / title / page。

- plan：逐页判断、图型、强调点、备选、Markdown。
- preview：单页 PNG。
- deck：7 页 PNG + 原生图表 pptx，输出 素材样张/27-图表元素层/<slug>/。

### 5. 样张

素材样张/27-图表元素层/2026-上半年警情运行分析/：cover / bar / line / donut / stacked / kpi(no chart) / closing，7 页；2026-上半年警情运行分析-图表版.pptx 195962B；.scratch/chart-render2/ 为 PowerPoint COM 渲回，拼版-7页.png 为总览。

### 6. 边界

- 不造数据；缺数据写“待补充”或改大数字。
- 不用饼图表达趋势，不用 3D/阴影装饰数据。
- 自动选型只保证合格与关系正确；强调点可用 highlight 覆盖。
- 图表颜色只从主题取，强调色只给一个点。

## 动画元素层（2.27）

动画不是“给每页加动效”，是“给该动的页一个提示”。入口 `action=animation`，判断顺序固定：**场景 → 页面角色 → 动态内容 → 预算 → 具体效果**。

### 1. 先判该不该动

| 场景 | 等级 | 每页效果上限 | 动画页比例上限 | 切换 |
| --- | --- | --- | --- | --- |
| 经营分析 / 客户汇报 / 政府汇报 | low | 2 | 45% | fade |
| 周会 / 答辩 | none | 0 | 0 | 无 |
| 路演 / 教学 / Keynote | medium | 3 | 75% | fade |
| 发布 / 品牌 | high / medium_low | 3 / 2 | 90% / 60% | fade |

六类静态理由：`R-NO-DYNAMIC` / `R-NO-BUDGET` / `R-NO-ACCESS` / `R-NO-HIERARCHY` / `R-NO-STABILITY` / `R-NO-EXPORT`。**不是每页都动**：比例上限是硬约束，超了从后往前撤 data/kpi/content，并写明 `R-NO-BUDGET`；封底没有新信息就不动。

### 2. 效果与时长

| 效果 | 用在哪 | 默认 |
| --- | --- | --- |
| `fade` | 标题、弱化层、替换内容 | 300ms |
| `rise` | KPI、单个关键数字、单点结论 | 380ms |
| `wipe` | 图表、图版、方向明确的生长 | 480ms |
| `zoom` | 封面唯一焦点 | 450ms |
| `bgzoom` | 满版背景，极慢 | 600ms+ |
| `path` | 只给装饰线、光扫、箭头，文字禁用 | 按路径 |

常用 250–500ms，硬上限 700ms；一册切换不超过 2 种，默认 `fade`；`morph` 标 semi，只在页面结构连续时用。黑名单：飞入 / 旋转 / 弹跳 / 逐字 / 随机效果 / 3D 立方体 / 翻页 / 震动 / 闪白。

### 3. 原生写入（可编辑）

`animationplan.js` 产出 `page.animation`，`make-pptx.py` 写进真正的 timing 节点：

- `title` 取“顶部第一块 size>=36 的文字”。KPI 数字更大，旧逻辑按字号最大会把 1.24 亿误当标题。
- `chart` / `picture` 用 `_shape_id` 定位；`match` 在 `blk.lines` 里查子串，避免把整页当目标。
- 文字只允许 fade / rise / wipe，不允许 path；path 只给装饰线。
- **只有 `page.anim === true` 才走旧整页自动动画**，默认完全不自动加；这是去掉“罐头动效”的关键。
- `morph` 写 `mc:AlternateContent`，PowerPoint 2019+ 识别，旧版回退 fade。

### 4. 用法

```js
ppt_asset_studio({ action: 'animation', animationOp: 'catalog' })
ppt_asset_studio({ action: 'animation', animationOp: 'plan', animationPages: pages, scene: 'government' })
ppt_asset_studio({ action: 'animation', animationOp: 'audit', animationPages: pages })
```

- `catalog`：场景 / 等级 / 效果 / 切换 / 配方 / 黑名单 / 静态理由 / 门禁顺序。
- `plan` / `audit`：写 `.asset-studio/library/animation/animation-plan-<ts>.json/.md`。
- `demo`：8 页样张 + 原生图表 + 可编辑 pptx。

运行时工具 schema 在会话启动时缓存，新增 action 后要重载插件；调试期用 `node packages/ppt-asset-studio/scripts/animation-demo.mjs government medium`。

### 5. 样张与验证

`素材样张/28-动画元素层/动画元素层-八页样张/`：封面 / KPI / 4 个图表页 / 静态验收指标 / 封底，共 8 页；6 页有动画，页面编号 01–08。审计 `score=100 / issues=[]`；PowerPoint COM 重开读到 transition 3849（fade）与 MainSequence 节点，标题/1.24 亿/98.6% 的目标与 0.3/0.38s 时长均正确。

**踩坑**：插入封面后必须重排 `page`，否则封面和第一页都写 01/N，末页少一个号。

### 6. 外部依据

- [iSlide：PPT 动画是加分项还是灾难？](https://www.islide.cc/blog/767)：按场合决定动不动，商务汇报克制、发布可放开。
- [Deckary: PowerPoint Animation Guide](https://deckary.com/blog/powerpoint-animation-guide)：单一效果家族、短时长、动画服务于注意力顺序。
- [Deckary: PowerPoint Transitions](https://deckary.com/blog/powerpoint-transitions)：切换只做场景分隔，不逐页炫技。

三条落到实现：①先判场景再判页；②一页最多一个注意力焦点；③能用静态层级说清就不加动画。

### 7. 边界

- 能审计“超数 / 黑名单 / 时长 / 比例 / 目标是否存在”，不能审计“这个动效是否优雅”。
- 自动选型只保证合格与克制；具体效果可被 `forceLevel` 或页面 `animation` 覆盖。
- `morph` 未在本轮样张启用；跨版本播放仍需目标机实测。
- `path` 不用于文字；路径动画的坐标是绝对坐标，换版式要重算。

## 版本

- **1.1.0**（2026-12）：六类元素层（图片 / 形状 / 字体 / 图标 / 图表 / 动画）落地；补齐 2.5D 场景、11 类原生图表与可编辑整册；训练语料入库到 `training/`，样张入库到 `examples/`；GitHub 仓库与插件市场索引上线。
- **1.0.0**（2026-12）：首个可安装版本，24 张素材卡、八套矢量母版、实拍背景层与 v3 五页型。

