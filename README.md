# dsh-ppt-asset-studio · 素材工坊

> 目录已按“整体框架 → 设计思维 → 审美 → 渲染 → 素材 → 导出”中文化分层，入口与工具链保留技术名。完整目录树、各层职责与迁移对照见 [目录说明.md](./目录说明.md)。

DSH 插件：一句提示词 → **四页成套 PPT 素材模版**（封面 / 章节 / 内容 / 数据），可选再出 **位图 PNG、入场动图 GIF、竖版海报**。产物落在工作区 `.asset-studio/`，并自动在**右侧栏「素材工坊」**里预览，可单页下载。

不绘图、不调用图像 API，全部由确定性 SVG 合成器生成：同样的 `seed + 风格 + 配色 + 文案` 必然得到同一份素材（可复现、可 diff、可手改）。位图/动图/海报都是"同一份设计换产物形态"——不是四套各做各的。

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
| `kb` | **设计知识库检索**：自然语言 → 规则块（232 块 / 71.5k tokens），或按 `id` / `rule` / `table` 取 | `query` / `id` / `table` / `rule` / `sources` / `limit` |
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
2. `make-pptx-layers.py` 的渐变**只覆盖 python-pptx 默认的两个停靠点**。蒙版常是 0 / 0.55 / 1 三段（不透明→半透→全透），第三段被丢掉后 PowerPoint 把第二段的不透明度一路铺到右边，导出稿整片发闷。现在按规格重建整个 gsLst，并把形状级 opacity 乘进每个停靠点（渐变 + 半透明以前在 pptx 里等于完全不透明）。
3. `render-pptx.ps1` **必须是纯 ASCII**：PowerShell 5.1 把无 BOM 的 UTF-8 当 ANSI 读，一句中文注释就 UnexpectedToken。同一个坑也适用于每日任务的 .cmd 包装。

另有一个 JS 级 bug：`const rel` 原来写在 execute 尾部，而 police5/verify/clean 分支在函数前部——同作用域 TDZ，前面的分支一调用就 ReferenceError。已提到函数开头。

## 文字擦除（`clean`，2.11）

为了让"自带大字的参考图"也能进背景池。落地文件 `scripts/clean-image.py`；方案存档在 `docs/素材净化-图像清洗方案.md`。

```
action=clean photo=<图片> rects=["x,y,w,h"] mode=auto|laplace|clone|inpaint
```

### 三种填充，按背景性质选，不按面积选

| 背景 | 做法 | 为什么 |
| --- | --- | --- |
| 平滑渐变 / 暗场 | `laplace`：1/22 尺寸上做边界扩散（内部=边界的调和插值）再放大 | Telea 抹大区域会得到一块"塑料片"；Laplace 解出来的是无缝过渡，亮度走向也对 |
| 小面积 + 有纹理 | `clone`：借同尺寸邻域补丁 + seamlessClone | 纹理可以"偷"，结构不能"编" |
| 兜底 | `inpaint`：多尺度 Telea + 羽化 + 补颗粒 | 只在小区域可信 |

auto 的决策：框**外**环的 Laplacian std <10 → laplace；面积 ≤2.5% → clone；否则**拒绝**（返回 ok:false + refused + hint，不落盘）。量环而不是量框内：框里有字，字边缘会把值抬到 27，于是"天空 + 一行大字"被误判成复杂纹理。

### 两条纪律

1. **不生成原图不存在的内容**。带经纬线的地球、监控大屏，被标题压住的正好是主体，任何填充都是疤——宁可拒绝并建议改裁切。
2. **颗粒按高频能量给，不按颜色标准差**。平滑渐变上颜色标准差可以很大（深夜蓝→浅蓝），高频却接近零；照颜色标准差补颗粒就是在干净天空上撒噪点，反而把补丁标出来。

### 实测

| 图 | 检测 | 决策 | 结果 |
| --- | --- | --- | --- |
| 01 数据算法算力（标题占 26%） | 1 框 734×348 | 环 7.25 → laplace | 字形消失，但原位置是"亮弧 + 城市天际线"，仍看得出软块 → 这正是"该拒绝而模式被强制"的反例 |
| 06 地球网络（标题占 10%） | 8 框（含 HUD 误检） | 10.3% + 环 39.8 → **拒绝** | 返回裁切建议，不落盘 |
| 06 天空 341×95 | 人工给框 | 3.1% + 环 14.0 → **拒绝**（可 mode=laplace 强制） | 强制后颗粒已消除，但压在亮弧上仍留软块 |

**结论**：检测在 HUD 截图/密集 UI 上会把图标、色块一起框进来，**建议人工给 rects**；真正的收益场景是"水印/角标压在渐变或暗场上"。

## 设计知识库（2.12）

`ppt-design-kb/`（16 份 Markdown、约 420KB）被切成 **232 块 / 71482 tokens**，落在 `.asset-studio/kb/index.json`，由 `源码/PPT设计思维及技巧知识库/知识检索/kb.js` 检索。切块脚本 `scripts/build-kb.mjs` 按 `#`/`##`/`###` 标题分层（跳过代码围栏），每块带稳定 ID（`KB-CHARTS-006`）、`headingPath`、行号区间和引用到的规则 ID（`LAY-04`、`PAL-03`…）；合并版 `PPT设计知识库_v4.0.md` 不重复切，避免同一段话检索出两份。

```
action=kb                            → 全库统计（各分册块数/tokens）
action=kb query="行动标题 判断句"    → 按相关度返回 ≤6 块（规则ID +9 / 标题 +4 / 路径 +2 / 正文词频 / 分册先验）
action=kb id=KB-CHARTS-006          → 直取某块（复现、引用）
action=kb rule=LAY-                  → 按规则 ID 前缀列相关块
action=kb table=chart_selector       → 读机器决策表（frame / type_scale / color_palettes / scene_presets / layout_budget / chart_selector / gates）
action=kb table=deck_spec           → 读结论驱动的“默认值 + 例外”（主结论/论点/判断句/证据/Page Plan）
action=kb table=judgment_cards      → 10 张判断卡（condition / because / unless / alternatives / counter_example）
action=kb table=hard_gates          → 五类可阻断导出的硬闸（GATE-01～05）
action=kb table=stage_cards         → S0–S9 阶段调用卡
action=kb table=runtime_prompt      → ≤1200 字运行时人格（529 字）
action=kb table=anti_patterns       → 15 条反模式钩子（现象 → 修正动作）
action=kb rule=HEU-                  → 列全部判断卡
action=kb query="结论先行 还是 先建张力" → 命中边界案例 BC-01
```

新增四份源文件：`rules/15_deck_spec.md`（HEU-11～HEU-20 判断卡，替代旧 HARD-11～HARD-20）、`rules/17_hard_gates.md`（五类硬闸 + SOFT 建议协议）、`rules/18_stage_cards.md`（S0–S9 阶段卡）、`rules/19_boundary_cases.md`（8 个互斥情境的裁决）。设计建议一律 SOFT，只有 GATE-01～05 能阻断导出；机器可读摘要写入 `源码/PPT设计思维及技巧知识库/知识内核/knowledge.js` 的 `DESIGN_MINDSET` / `DECK_SPEC`。运行时的贴标与汇总在 `源码/PPT设计思维及技巧知识库/知识内核/mindset.js`，plan / audit / auto 三个入口都返回同一份 `gate`（见 2.13）。

两条纪律：①**一次只要 3–6 块**——整库 71k tokens 灌进上下文既贵，又会把真正要用的那两条冲淡；②检索是「查规则」，不是「通读」——拿到块后按 `ruleRefs` 找原文，别凭印象改写规则。中文检索额外生成 2-gram，「场景还原式选图」这类长词也能命中（实测 KB-COLOR-023，28.8 分）。

## 全自动出稿（2.13）

`action=auto brief="给市局领导汇报公安信息化顶层设计"` 一条命令跑完：

1. **解析**：去掉「给…汇报 / 帮我做 / 生成…PPT」这类动作前缀，标题留标的（剩余 <4 字则保留原句）；场景决定风格卡（police/gov/report/tech/product→`v3-flow`，edu/training→`v3-fresh`，kid→`v3-cute`，culture→`v3-classic`）。
2. **取图（F01）**：按场景给英文检索词（中文标题丢给图库搜不到对味的现场图），`restoreScene` 检索 → 真实像素/体量/比例闸门 → 配色 + 文字侧安静区排序 → 只取 1 张进封面；检索失败**不阻断出稿**，退回纯矢量。
3. **排版**：cover / section / content / 3d / closing；3D 页用 `render3D('core')`，每个面是独立多边形。
4. **自检**：`COL-03` 正文/背景对比 ≥4.5:1、`HARD-02` 第二页是章节总览，结果写进 `DELIVERY.md`；同时用 `gateReport()` 汇总五项硬闸。**没有 audit 时 GATE-02 只判 review**（只核了对比度，边界/贴底没做渲染审计），不冒充“已审”。
5. **导出**：5 张 1920×1080 PNG + **一个** `auto-<slug>.pptx`（文字是文本框、3D 面是 freeform 多边形、封面底图是位图），约 370KB / 5 页；外加 `DELIVERY.md`（设计决策、产物清单、五项硬闸、阶段、待确认项）。

参数：`scene` 强制场景，`withPhoto=false` 出纯矢量（无网络也能跑），`with3d=false` 去掉三维页，`count` 控制页数（5–12），`seed` 复现同一版式。

### 五项硬闸怎么落到返回值

`plan` / `audit` / `auto` 都返回 `gate / verdict / canExport`，并把同一份 gate 写进 `planFile` 或 `DELIVERY.md`，避免“文档说通过、接口说另一套”。

- **GATE-01 许可**：有外部图但缺 `credit` → fail；有 `credit` 无 `license` → review；无外部图 → pass。
- **GATE-02 可读**：severe 对比度/边界问题 → fail；有 audit → 按 issue 判 pass/review；**无 audit → review**。
- **GATE-03 数据**：数据页缺来源 → review；明确数据错误 → fail。
- **GATE-04 可重开**：`make-pptx.py` 保存后**重新 `Presentation()` 打开**并打印 `VERIFY {"slides":N,"shapes":M}`；`buildPptx` 只有在 `slides === pages.length` 时才返回 `verified:true`。GATE-04 只认 `verified:true`，否则一律 review，绝不写“已重开核验”。
- **GATE-05 来源**：只扫生成文案里的 URL，不扫 SVG 命名空间，避免把合法 `xmlns` 当编造来源。

接线稳定性靠三条：①`mindset.js` 只依赖 `knowledge.js` 常量，不依赖 KB 索引是否重建；②审计 issue 只被**贴 gate 标签**，不会被自动升级成 fail，阻断权仍只在五项硬闸；③证据不足时降级为 review，不伪报 pass。

## 图表连接层（2.15）

用户给文档大纲后，先出关系图，再决定要不要放进页面。图表层不靠模型手写 SVG 坐标，而是吃一份极简 DSL：模型只写节点/边/层级，本地负责量字、避让、等距投影与导出。

### 三种产物

| 产物 | 用途 | 是否可编辑 |
| --- | --- | --- |
| `preview.png` | 直接看、插进 PPT | 位图 |
| `diagram.drawio` / `drawio.png` | 用户在 draw.io 里继续改；CLI 已导出 PNG | 可编辑源文件 |
| `diagram.xmind` | 思维导图/组织图的 XMind 原生文件 | 可编辑源文件 |

```
action=diagram op=types
action=diagram op=create diagramType=mindmap diagram={...}
action=diagram op=create diagram={type:'architecture', title:'五层两翼', layers:[...], nodes:[...]}
action=diagram op=create diagramFile=.asset-studio/plans/netsec.json xmind=true open=true
action=diagram op=xmind diagramFile=某个.xmind
action=diagram op=insert pptx=deck.pptx page=4 diagramFile=<preview.png|overlay.png> insertRect="0.6,1.3,12.1,5.8"
```

11 类：思维导图、组织结构图、流程图、整体架构图、ER 图、UML、类图、甘特图、线框图、网络拓扑图、泳道图。主题从 PPT 现有 palette 取色（`light` / `dark` / `blueprint` / `red-gold` / `ink` / `fresh`），字号按文字量先量后定，宁可撑框也不压字。

### 连接真实应用

- **draw.io**：默认探测注册表与常见安装路径（本机 `D:/思维导图，画图工具/draw io/draw.io/draw.io.exe`）。生成 `.drawio` 后调 `drawio.exe -x -f png -o out.png in.drawio`；导出图带主题底色，避免深色图的浅色标题落在白页上。
- **XMind**：生成标准 `.xmind`（zip：`content.json` + `metadata.json` + `manifest.json`），`op=xmind` 可回读 sheet/root/topicCount；`open=true` 调 `spawn` 拉起 XMind。当前**不做 GUI 自动点击**——XMind 是 Electron 应用，没有稳定 CLI，强行注入会带来字体/缩放漂移；需要“自动截图”时优先用本地 `preview.png`，要改结构就在 XMind 里改后再回读。注意：本机 DSH 自动化会话里用 `Start-Process` 拉 `Xmind.exe` 会立即以 code 0 退出且没有窗口（文件本身写入/回读正常），所以 `open=true` 只代表“已发起打开”，不代表窗口一定出现在自动化环境。
- **Playwright/Selenium**：当前环境没有安装，也不作为依赖。适配层预留了浏览器自动化入口，但默认路径是 CLI + 本地渲染，装不上也能跑。

### 边界

- `preview.png` 是完整画布（含标题）；插进已有页面时用 `showTitle=false`，或插 `overlay.png`（透明底，只保留图形与文字）。
- 透明底依赖 Chrome 的 `--default-background-color=00000000`；如果本机 Chrome 版本不认，`overlay.png` 会退回带底版本，需改插 `preview.png`。
- draw.io 导出带 `border=24`，尺寸可能比 1920×1080 略大；插页按 `insertRect` 做 contain（保持长宽比并居中），不拉伸原图，也不按原始像素硬贴。要让图尽量大，矩形比例应接近图片本身（16:9 图配 16:9 框）。
- XMind 的字体最终由 XMind 主题决定；本地 PNG 与 XMind 画布不保证像素一致，这是“可编辑源文件 + 预览图”两条路径，不冒充同一张图。

## 能力账本（`action=caps`）

| 能力 | 状态 | 实现 | 边界 |
| --- | --- | --- | --- |
| CAP-F01 场景还原式选图 | **auto** | `源码/渲染层/实拍与场景/scene.js` → `sources.search/fetchPhoto/rankPhotos` | 依赖图库覆盖；水墨类实拍稀缺时自动退回矢量 |
| CAP-F02 笔画拆分 | **auto** | `scripts/text2path.py` + `源码/PPT整体框架设计层/大纲与版式/outline.js`（TTFont+SVGPathPen） | 转成轮廓后是图形层，pptx 里不能再当文字改；字体需本机存在 |
| CAP-F03 3D 模型 | **auto** | `源码/渲染层/三维与栅格/threed.js` + `scripts/pptx-poly.py`（freeform） | 参数化体（core/cube/cylinder/ring/stack），不是任意网格模型 |
| CAP-S01 复杂信息图 | semi | `源码/渲染层/矢量版式/v3pages.js` 数据页 + 手工指定数值 | 需要真实数据，不能编 |
| CAP-S02 动效编排 | semi | `sweep_reveal` / GIF 动效层 | 只覆盖入场与光扫，不做逐元素剧本 |
| CAP-F04 品牌 VI 套用 | manual | 需提供色板/字体/logo | 未内置品牌库 |

auto 的判定标准不是「代码里有这个函数」，而是**不给额外输入也能产出可用结果**：F01 无 key 会诚实降级、F02 字体缺失会报错而不是静默画错、F03 导出的 pptx 用 PowerPoint 渲回与预览一致。


## 分步工作流：大纲 → 四套方案 → 整册 pptx（2.14）

为什么单开一组 action：一句话直接出整册，用户没机会在"结构"上纠偏，返工成本全在最后。这里把过程切成三个可停的点：

| action | 做什么 | 产物 |
|---|---|---|
| `outline` | 只出大纲，不渲染：逐页【页型｜结论式标题｜骨架｜视觉锤｜图片位｜背景】 | `.asset-studio/plans/<slug>.json` + `.md` |
| `schemes` | 四套方案各出封面 + 数据页，渲染 PNG 并写 `latest.json` —— 面板轮询文件，所以落盘即在右栏出现 | `.asset-studio/schemes/*.png` + `latest.json` |
| `deck` | 按选定方案（A/B/C/D）出整册：文字 `extractText` 成真文本框，背景出无字 PNG | `素材样张/12-分步出稿/<slug>-<套>/`（slide PNG + pptx + 拼版） |

四套方案不是四套模板，而是同一语言下的四种"呼吸"：

- **A 满版大插画**：山峦铺右半，1px 金折口，标题 88pt。
- **B 留白居中**：不放大插画，底部一抹暖金，留白 ≥50%。
- **C 双线框**：内外双金线 + 四角角标 + 插画套画框，验收会仪式感。
- **D 数据压暗**：全页再压 32% 暗 + 巨号页码水印 + 数字 132pt + 青色柱。

实现要点（都在 `源码/PPT整体框架设计层/大纲与版式/wfstyle.js`）：

- 山峦用"宽缓 C 曲线 + 渐变体 + 模糊洇 + 断笔金脊 + 层间雾"，不是折线三角——三角是几何图形，山的特征是宽底、偏峰、峰后还有峰。
- **不要用底色矩形去遮插画边缘**：平坦底色盖在径向暗角上，必然留下一条更亮的竖直边。要么给一条明确的金折口，要么让插画自己从 x 起笔。
- `renderPage(p, 'A'|'B'|'C'|'D')` 是纯函数，同一页对象可反复出四套，便于对比。

## 中国语境底图池（`cnpool`，2.15）

长期短板：背景图偏欧美。`源码/素材背景池/图库接入/cnpool.js` 按 6 个用途槽位补"中国语境的城市与公共空间底图"：
城市夜景（上海天际线）/ 中国街景 / 政务建筑（人民大会堂等）/ 高铁枢纽 / 路侧监控杆 / 机房。
全部来自 Pexafy 聚合源（Unsplash / Pexels / Pixabay），过 `fetchPhoto` 质量闸门，索引带 `license / credit / verified / note`。

| action | 参数 | 做什么 |
|---|---|---|
| `cnpool` | `mode:'list'` | 报账：12 张、按槽位计数、许可与注意事项 |
| `cnpool` | `mode:'harvest', slots?, want?` | 继续补图（幂等，已入库的跳过） |

**边界（写在代码与返回值里，不靠口头）**：本池不含"中国警务执勤现场"照片——Wikimedia/Openverse 本机不可达，
Pixabay/Pexafy 也没有此类开放许可图；涉警员、警车、办案场景请用自有素材或授权图库。`gov` 两张含国徽与红旗，
对外使用前按本单位规范确认。

## 全自动出稿的硬性条件（2.15）

`docs/全自动出稿-硬性条件.md` 把"全自动"拆成三档（L1 全自动 / L2 半自动 / L3 需外部条件）与 8 条硬性条件：
内容源、数据口径、图源授权、字体、渲染校验后端、运行环境（UTF-8/CRLF/文件占用）、审核、品牌资产。
结论是诚实的：**排版/配色/动画/文本抽取/pptx 组装可以全自动；内容真实、图片可用、字体正确、涉密可发不能。**

同时给出"一句话全自动的最小闭环"需要的 5 样输入，与出稿后的 10 条验收清单。



## 资产注册表、单页设计脚本与知识管道（2.16）

前三节解决"怎么把图做出来"，这一节解决"先想清楚再动手"：把大纲和渲染之间缺的那层设计决策补上。
完整架构、数据流、里程碑见 [docs/全链路框架-v3.md](../../docs/全链路框架-v3.md)。

### 1. 资产注册表（源码/PPT整体框架设计层/编排/registry.js）

图片、图标、动图、配色、字体、图表模板、动效、切换、底纹原来各在各的目录，选素材靠 kit 名硬编码。
现在统一成一份注册表，四轴标签（kind 客观 / semantic 题材 / style 风格 / use 用途槽位）+ 许可 + 质量 + 是否人工钉选。

| 类型 | 条数 | 说明 |
| --- | --- | --- |
| photo | 605 | Pexafy 9 源 / Pixabay / 中国语境池，逐条记 license 与 credit |
| vector / icon | 86 + 5 套图标集 | Iconify，MIT / Apache-2.0 |
| gif | 35 | 256×256 透明动图 |
| palette | 10 | 自建，已算 4 组对比度 |
| font | 5 套组合 | 只探测系统字体是否存在，不打包商业字体 |
| chart | 8 | **4 个有渲染器，4 个只进计划不出图**（宁可少画，不画假图）|
| motion / transition | 7 + 6 | 时长区间与适用页型 |
| texture | 5 | 纸/网格/半调/撕边/放射 |

选材打分可解释：标签 0.42 + 槽位 0.18 + 质量 0.16 + 已核验 0.10 + 比例 0.09 + 新鲜度 0.05，pinned 加 0.08。
查询返回 score 与 why，便于排查"为什么选了这张"。

### 2. 单页设计脚本（源码/PPT整体框架设计层/大纲与版式/designscript.js）

一页 PPT 先编译成 PageScript，再交给渲染器。PageScript 里是显式字段：版式 id、1920×1080 坐标、字号、配色角色、动效引用、素材选取结果。
坐标吸附 8px 基线、12 栏、左右边距 120；字号不进栅格（栅格管位置，不管字号）。

15 种版式：cover-hero-left / cover-band / cover-center / toc-list / section-plate / content-4col / content-2col / compare-split / data-bars / data-kpi / timeline-4 / process-3 / quote-center / matrix-2x2 / closing-center。

编译后立刻校验，返回 DS 错误码（对比度、边距、越界、字号、行高、要点数、图占比、文字截断等 17 条）。
实测内置 18 页大纲：**18/18 通过，0 error，3 warning（DS-017 字号被缩小），均分 100**。

### 3. 知识管道（源码/PPT设计思维及技巧知识库/知识检索/pipeline.js）

知识来源分八条渠道（平台蒸馏 / 书籍手册 / 权威站点 / 模板反向学习 / 模型合成 / 用户改稿回归 / 开源技能工程 / MCP 工具链），每条都记合规边界与自动化档位；
知识分 12 个域（layout / typography / color / imagery / chart / motion / narrative / industry / accessibility / delivery / tooling / review）。
每块有稳定 ID、正文哈希、版本、复核状态（draft/verified/deprecated）与出处，入库幂等。

实测 ppt-design-kb：原始切片 537 段，其中 263 段是「v4.0 合集」与分册的重复正文，去重后 **274 块 / 95,527 字**，二次入库新增 0。

```bash
node packages/ppt-asset-studio/scripts/kb-ingest.mjs --src=ppt-design-kb --source=book-manual
node packages/ppt-asset-studio/scripts/kb-ingest.mjs --stats
node packages/ppt-asset-studio/scripts/kb-ingest.mjs --search="对比度下限" --domain=accessibility
```

### 4. PageScript 渲染器（源码/PPT设计思维及技巧知识库/设计脚本/script.js，M2）

脚本只描述"决策"，渲染器负责"把决策画出来"。它只认脚本给的坐标，不在这里做任何自动居中；
缺图就画带槽位标注的占位框（斜线 + "未取得可用素材"），绝不拿不相干的图填空。

- 元素角色覆盖：kicker / title / lead / meta / rule / card / cardNo / cardTitle / cardBody / cardFoot /
  bigNo / decor / metric / metricLabel / chart / verdict / dot / itemTitle / itemNote / quote / author / image。
- 背景统一为"底色 + 两团低透明度径向光 + 1px 内框"，不依赖主题色填充（PowerPoint 会覆盖 shape 渐变）。
- 图片按 `assetPath` 读成 data URI 内嵌，封面主图左侧自动加纸色渐隐，保证标题压图仍可读。
- 文字按框宽二次折行、按框高裁切，与脚本校验时的行数假设保持一致。
- 实测：18 页大纲 → 18 页 1920×1080 PNG，**35 秒**，无失败页；产物在 `.asset-studio/design/render/`。

修过的两个"脚本对了但图不对"的坑：
标题为"一行结论"的页面若同时有 bullets，旧版会把第三条要点塞到右下留白；现在 3 条要点自动改三等分卡。
目录页的编号与标题原本重叠，因为第一行起点 300 小于标题框底 326；现在行距 148、起点 366。

### 5. 新增的三个 action

| action | 参数 | 作用 |
| --- | --- | --- |
| `assets` | `op=stats / build / query`，可带 `types / tags / slot / aspect / minW` | 注册表体检、重建、按标签与槽位检索 |
| `script` | `op=build / validate / render`，可带 `outline`、`palette`、`limit`、`scale` | 大纲编译成整册 PageScript、校验、渲染成 SVG+PNG（写 `.asset-studio/design/render/`） |
| `kbingest` | `op=ingest / stats / search / review` | 知识入库（可 `dry` 预览）、统计、检索、复核提级 |

**2026-11 蒸馏扩容**：把开源侧（PPT Master、Frontend Slides、PPTAgent、Anthropic pptx skill、Presenton、NemoSlides）与 MCP 侧（office-powerpoint-mcp-server、ppt-mcp）以及十家平台的公开做法，蒸馏成 4 篇规则文档并入库，新增 **87 块**；全库从 274 块 / 95,527 字增至 **361 块 / 108,678 字**，来源从 1 类增至 5 类（book-manual / open-source-skill / mcp-toolchain / platform-distill / model-synth），其中 7 条核心规则已从 draft 提为 verified。检索示例：`--search="导出 回读 校验"`、`--search="三限 页数 受众"`。

**给使用者的知识库扩充说明**（不含任何命令）：[docs/知识库扩充指南.md](../../docs/知识库扩充指南.md)。

边界：渲染器输出的是"设计稿级 PNG + SVG"，还没有把这些 PageScript 直接写成可编辑的 .pptx 文本框
（下一步是 pptx 导出适配）；知识库检索是关键词打分，不是语义向量，跨域同义说法需要标签补齐。

## 模板库学习与背景池（2.17）

把 49 套现成模板（1236 页，约 388 MB）拆成"方法"和"背景"两类资产，而不是把模板换个名字再发出去。
完整说明见 [docs/模板库学习说明.md](../../docs/模板库学习说明.md)。

### 1. 学了什么

- 分类：01 高校答辩 27 套 / 02 科研学术 8 套 / 03 商务单页 12 套 / 04 创意风格 2 套；含 1 套 577 页银行咨询合集。
- 页角色：content 743 / data 373 / cover 49 / toc 42 / closing 23 / section 6。
- 字号事实：封面 25–32pt 占 32%；内容页 8–12pt 占 46%（咨询式密排）；数据页 19–32pt 占 47%。
- 字体事实：SimSun 295 处、微软雅黑 170、Arial 99、华文黑体 24、字魂59号-创粗黑 24。

### 2. 两类池子

| 池 | 数量 | 位置 | 用途 |
| --- | --- | --- | --- |
| 背景图（可用） | 29 张 / 约 12 MB | `.asset-studio/library/templates/bg/` | 作页面底图、照片版式的图源 |
| 背景候选（不宜直接当照片） | 130 张 | 同上，索引里 `usable:false` | 线稿、图表、文字页、会议照；可查、可当版式线索，不默认出图 |
| 整页参考 | 203 张 1280px | `.asset-studio/library/templates/refs/` | 看"这一类页面怎么排"，不直接贴进成品 |

背景闸门：≥1200×700、比例 1.2–2.4、≥120 KB、非透明、最长边 2200、JPEG 88；逐张记来源 deck、分类、主色、白占比、饱和度。
再用像素规则把"线稿/图表/文字页/灰度扫描"标成 `usable:false`（白底 >82%、长直线 ≥14 条、文本块 ≥14、低饱和高锐度），最后人工剔除 5 张会议照/空白页。159 张里 **29 张**可当照片底图，其余 130 张保留为候选。

### 3. 查询入口

| action | 参数 | 作用 |
| --- | --- | --- |
| `templates` | `op=stats` | 池子体检：数量、体积、分类、页角色 |
| `templates` | `op=query` + `kind=bg\|ref` + `query/category/role/limit` | 按关键词、分类、页角色检索，返回绝对路径与相对路径 |

选中的背景 `path` 可直接传给 `compose` 的 `photo` 参数，走现成的 split / band / full 版式。

### 4. 再学一个新文件夹

```bash
node scripts/template-learn.mjs --root="D:/新模板文件夹"
```

流程：逐份 pptx 提取页数/比例/字数/图数/形状/最大字号/主题字体 → 按同一闸门抽背景（sha1 去重）→ 生成 `模板指纹-<文件夹名>.md` → 自动入库（来源 `template-reverse`，归域 `layout`）。
试跑用 `--limit=5 --no-ingest`；指定输出用 `--out=... --docs=...`。重复跑幂等。

边界：不复制原模板的母版/版式文件；不常驻监视文件夹；整页参考图仍需 PowerPoint 批量渲染，不在本命令内自动完成。

### 5. 蒸馏文档

`docs/template-distill/` 九篇：高校答辩版式、答辩叙事与字体、科研机制图、商务信息图、创意视觉语言、跨模板色彩字体、交付门禁、插件布局 ID、49 套指纹。
入库后全库 **516 块 / 134,870 字**，其中 `template-reverse` 155 块；检索"线艺罗盘 白底 商务封面"首条即对应配方。

**给使用者的知识库扩充说明**（不含命令）：[docs/知识库扩充指南.md](../../docs/知识库扩充指南.md)。



## 2.18 矢量场景（iso）与解说视频（video）

这两个 action 把"素材"从静态封面扩展到**可复用的系统图 / 机制图 / 数据流图**与**可播放的 5–20 秒解说片**，仍然不依赖任何绘图模型。

### iso：极简场景 JSON → 2.5D 矢量母版

```json
{ "preset": "tech-blue", "archetype": "flow", "showText": true,
  "text": { "eyebrow": "DATA LOOP", "title": "一条数据怎么走完一圈", "subtitle": "感知 → 治理 → 服务" },
  "notes": [["采集","球机、卡口、物联各管一段"]],
  "steps": [{"cn":"感知前端","en":"SENSING","icon":"video"}] }
```

- 六种版式：`cover`（核心底座 + 四向节点）、`stack`（五层能力/五层两翼）、`hub`（一中心六节点 + 编号图例）、`flow`（四段流水线）、`city`（楼群底座）、`assembly`（拓扑 DSL：组件 + 挂载 + 自动深度排序）。
- 六套配色：`tech-blue` / `police-night` / `glass-light` / `blueprint` / `gold-ink` / `red-gold`。
- 可选覆盖：`nodeMaterial`、`coreLabel`/`coreLabelEn`、`nodes`、`layers`、`steps`、`wings`、`u`、`ox`/`oy`、`seed`。

### assembly：只写拓扑，坐标交给引擎（2.20）

```json
{
  "preset": "red-gold",
  "archetype": "assembly",
  "text": { "eyebrow": "GRASSROOTS · 2026", "title": "党建引领基层治理", "subtitle": "把组织优势转化为治理效能" },
  "components": [
    { "id": "base", "type": "platform", "at": [0, 0, 0], "size": [5.4, 5.4, 0.28], "label": false },
    { "id": "core", "type": "core", "attach": "base.top", "size": [1.7, 1.7, 1.55], "label": "基层治理底座", "en": "GRASSROOTS BASE" },
    { "id": "grid", "type": "grid", "attach": "base.top", "offset": [2.2, 0], "size": [1.1, 1.1, 0.9], "label": "网格治理" }
  ],
  "links": [{ "from": "core.top", "to": "grid.top", "style": "data" }]
}
```

- 组件是**关系**不是坐标：`attach:"base.top"` 自动落在父体顶面；`offset:[x,y]` 只给平面位移；`gap` 给层间空隙。
- `type` 白名单 14 种（`ISO_COMPONENTS`）：platform / layer / core / rack / database / cloud / shield / camera / screen / gateway / switch / building / docs / grid。
- 端口：`top/front/back/left/right/frontLeft/frontRight`；连线用 `links[].from/to`，`style` 支持 `data/secure/thin`，弧线带流光点。
- 校验：`validateIsoScene(scene)` 返回 `{ok, issues[]}`（缺 id、重复 id、挂载目标不存在、attach 环、空组件、未知 type）；action 返回 `{ok:false, error:'invalid-topology', issues}`，不会渲染坏图。
- 排序：平台先画；体块按 `x+y+z` 深度排序，阴影先于所有体块；标签统一放到左右呼出栏，核心铭牌直接写在体块正面，避免 45° 斜排互相压字。
- 材质四阶：顶面径向高光、左中调、右暗调、冷光边线；`material` 可取 tech/deep/ice/glass/paper/gold/red。
- 成品：`素材样张/15-素材层/矢量/v9-assembly-tech.png`（tech-blue）、`v10-assembly-police.png`（police-night）、`v11-assembly-red.png`（red-gold）、`v12-stack-glass.png`（glass-light 五层栈）。四张均为 1920×1080，文字可抽取。
- `showText:false` 只出纯背景，方便二次排版；默认输出 1920×1080 PNG + 同名 SVG。
- 文字是 SVG `<text>`，经 `extractText` 后进 PPTX 是真文本框；所有几何都是本地数学投影，不存在"模型画歪"。

> 它是**系统图/机制图**的语言，不是商业插画。要"实拍感/绘画感"请走 `photos`/`references` 或 `compose` 的 photo 背景层；不要指望 2.5D 体块画出水墨或手绘。

### video：同一份场景按时间相位渲成 MP4

```bash
node scripts/scene-video.mjs --preset tech-blue --archetype flow --seconds 5 --fps 24 \
  --title "一条数据怎么走完一圈" --subtitle "感知 → 治理 → 服务" \
  --out .asset-studio/library/video/data-loop.mp4 [--audio bgm.mp3]
```

- 5–20 秒、10–30fps；默认 1280×720、H.264 crf20 + faststart；`--audio` 可挂音轨。
- 逐帧 SVG → Chrome 截图 → ffmpeg；文字逐帧栅格化，所以不会出现乱码/穿模。
- 背景素材与解说片共用同一套 `scene` 字段，改一句话就能重出一版。

### 边界（写清楚，避免误用）

- `iso` 的节点标签在密集版式里仍需人工看一眼；`stack` 五层时建议用 1920×1080 全尺寸，不要在 480px 缩略图上判断可读性。
- `video` 是"图 + 轻动效"，不是数字人讲解；需要配音请自行提供 `--audio`。
- 模板截图（plate）不等于无字素材：OCR 去字对整段正文仍然不可靠，能当背景的只有本来就干净的画面。


## 2.19 图片去字与素材净化（clean，2.19）

目标：把参考图上的标题/正文/页脚/水印擦掉，保留纹理、色彩、光影与构图，产物能直接进背景池。

### 管线

1. **检测**：PaddleOCR 3.6（PP-OCRv5_server_det/rec），1x / 2x 双尺度检测 + NMS；检测框比识别框更全，宁可多框。
2. **掩膜**：按文字框外扩 22% + 形态学膨胀 4px。**整框 mask 比笔画 mask 稳**——笔画 mask 会漏白字、把按钮形状吃掉。
3. **修复**：LaMa 512 ONNX，512 窗口 + 384 步长分块；每块只回贴 mask 内像素，mask 外逐像素保持不变。
4. **复检**：输出再跑 OCR；高置信残字补进 mask 再修一轮（默认最多 3 轮）。
5. **QA**：残字数、mask 外平均差（必须 ≤2）、mask 占比；**QA 通过 ≠ 可商用**，大面积文字处仍要人眼复核。

模型：`.asset-studio/models/lama_fp32.onnx`（208 MB，hf-mirror 下载）；ONNX 输入 `image` + `mask` 都是 512×512，**必须喂原图 + 掩膜，不能喂已挖空的图**。

### 一键用法

```bash
# 单张
node -e "..."  # 或直接调用插件 action=clean photo=<路径>
# 批量目录 / manifest
python -X utf8 scripts/textclean.py --manifest list.json --outdir clean/ --json clean-report.json
python -X utf8 scripts/textclean.py --in a.png --detect --json boxes.json
python -X utf8 scripts/textclean.py --in a.png --out b.png --rect 10,20,300,80 --max-iter 3
```

插件 action：

| 参数 | 作用 |
| --- | --- |
| `photo` | 单张；输出 `.asset-studio/library/photos/clean/<name>-clean.png` |
| `dir` / `manifest` | 批量；写 `clean-report.json`、每张 mask、前后对照所需的原图路径 |
| `rects` | 手动框 `"x0,y0,x1,y1"`，优先于自动检测 |
| `maxIter` | 复检修复轮数，默认 3 |
| `archive` | 默认 **false**；先看对照表，确认后才归档 |
| `mode=legacy` | 回退旧 `clean-image.py`（clone/laplace/inpaint） |

### 19 张参考图的实测结果

- 源图多为模板预览小图（445–2311px 宽），单张文字覆盖 5%–52%；**整页拼图（一张图里 8 页缩略）不适合自动去字**。
- 逐张人眼复核后 **5 张**可入库：`01` 四宫格科技架构、`02` 公安 2.5D 多页、`12` 梧桐大道实拍、`13` 苏州封面、`14` Apex 航运封面（裁掉底部 35px 残留细字）。
- 其余 14 张进 `rejectedIds`：03/04/06–11/15–19 是带大量正文的整页拼图，LaMa 会把字间纹理一起抹平；05 只清了封面、内页仍带字。**不把"QA 通过"当成品**。
- 交付：`素材样张/16-去字素材/`（5 张 + `00-去字前后对照.png` + `index.json` + `14-ship-history.png` 裁剪版）。
- 归档：`archive-clean.mjs` 把 5 张写进照片池（`provider:"local"`、`id:"clean-*"`、`source:"clean/archive"`、`license` 标“商用授权未核”），`photos` 池 total 599；`action=assets` 可检索到。它们**不参与自动配图**（`ensurePhotos` 跳过非 pinned 的 clean/archive），避免把干净背景自动换成截图裁切。

### 边界（必须写清）

- 文字覆盖 >30% 或正文与底纹交织时，任何修复都会留下糊块/接缝；正确做法是**换更高清的干净单页图**，或裁掉文字区只保留可用画面。
- 小尺寸截图放大后没有足够像素，无法做到商用零痕；本管线不生成原图不存在的内容。
- 默认不自动归档；批量结果先看 `00-去字前后对照.png`，确认后跑 `node scripts/archive-clean.mjs`。
