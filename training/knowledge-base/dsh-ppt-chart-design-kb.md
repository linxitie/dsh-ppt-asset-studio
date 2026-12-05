# PPT 图表生成 · 设计 · 搭配 · 决策 专项知识库

> **定位**：BLUEPRINT 的**第五份增量条目**、`ppt-design-kb/rules/60_charts_motion.md` 的**细化分册**、`ppt-design-kb` 运行时知识库的图表元素分册。
> **版本**：v1.0 · 2026-12-05　|　**主文件**：`D:\素材生成插件\dsh-ppt-chart-design-kb.md`　|　工作区同名文件为逐字节镜像。
> **本次要解决的三个问题**：① 什么时候**不该**有图表；② 图表样式 / 配色 / 层级 / 版式的细颗粒度规则；③ 如何去掉生成结果的 AI 痕迹。
> **来源**：D01–D77（论文 / 官方文档 / 书籍目录 / 讲义 / 技术文章 / 视频教程 / 社区帖子 / 案例，见 §14）。既有 BLUEPRINT 来源以 `Sxx`、图片专项 `Vxx`、形状专项 `Wxx`、文字专项 `Txx`、图标专项 `Ixx` 引用，均不重编号。

---

## 0. 挂载方式与优先级

### 0.1 编号隔离表

| 前缀 | 含义 | 数量 | 与既有体系的关系 |
|---|---|---|---|
| `D01`–`D77` | 本文件新增来源 | 77 | 与 `S01–S38` / `V01–V28` / `W01–W38` / `T01–T74` / `I01–I54` 完全隔离 |
| `CT-01…14` | 图表族与样式知识卡 | 14 | 新增；**不等于**运行时既有的 `CHT-01…10` |
| `CP-01…10` | 配色与信息层级知识卡 | 10 | 新增 |
| `CL-01…10` | 版式适配知识卡 | 10 | 新增 |
| `CX-01…10` | 高级用法与组合知识卡 | 10 | 新增 |
| `CHART-H01…18` | 条件化启发式卡 | 18 | 新增，字段对齐 `judgment_cards.schema` |
| `CHART-A01…18` | 反模式 | 18 | 新增，与 `anti_patterns.AP-07` 互补 |
| `CQ-**-**` | 七族质量校验项 | 54 | 新增，写入 `AuditReport.gates[]` 扩展槽 |
| `CG0…CG5` | 图表决策六道闸门 | 6 | 新增，`CG0` 为硬闸 |
| `LG1…LG4` | 自动学习四道闸门 | 4 | 新增，与 BLUEPRINT 的 `G1–G4` 同构 |
| `CNF-C**` | 图表类需求冲突码 | 8 | 新增，与 `decision-tables.json.conflicts` 的 `CNF-01…10` 隔离 |
| `no_chart_output` | 无图表时的输出契约 | 1 | 新增，**本文件最重要的产物** |

### 0.2 双体系优先级（冲突时按顺序取前者）

| 级别 | 来源 | 约束 |
|---|---|---|
| 1 | `ppt-design-kb/AGENTS.md` v4.0 的 `HARD-01…10` | 不可被覆盖。特别是 `HARD-03` 可编辑优先、`HARD-06` 单一主题源、`HARD-07` 可读性下限、`HARD-09` 数据真实 |
| 2 | `decision-tables.json` 运行时数值 | **所有具体数值从 JSON 读，不得写死在提示词或本文件的硬闸里**：`chart_rules.series_max`、`pie_categories_max`、`top_n_categories`、`gridlines_max`、`chart_area_min_pct`、`color_order`、`color_roles.max_colors / accent_max_pct / contrast`、`type_scale.chart_label_min / kpi_number`、`audit_thresholds.source_line_pt` |
| 3 | `60_charts_motion.md` 的 `CHT-01…10` | 既有十条规则继续生效；本文件只做 `refine / extend / guard`，**不改写、不否定** |
| 4 | 本文件 `CT / CP / CL / CX` 知识卡 | 提供细颗粒度样式、观感、搭配、判据与安全约束 |
| 5 | BLUEPRINT 与四份专项 | `S0–S9` 流程、`H-IMG-*`、`SHAPE-H*`、`TYPE-H*`、`ICON-H*` 在图表页同样适用 |
| 6 | 用户明确指定 | 仅可覆盖 4/5 级；不可覆盖 1/2/3 级硬项 |

> **关键口径**：本文件所有数值（字号、类别数、透明度、色值、面积占比）一律 **`SOFT` + `WAIVER`**，运行时由 `decision-tables.json` 提供；只有 §0.3 白名单里的五类可计算项属 `HARD`。

### 0.3 HARD 白名单（只有这五类，其余不得升格为硬约束）

| 白名单 | 判定 | 依据 |
|---|---|---|
| `H-CHART-1` 数据存在性 | 无可核验数据源 → **禁止生成任何图表** | `HARD-09` / `AUD-12` / `F12` [D19][D54] |
| `H-CHART-2` 数据诚实 | 柱/条零基线、面积按面积缩放、构成类总和 100%、口径与单位可见、不编造数字 | `F11/F12` [D19][D20][D22][D23] |
| `H-CHART-3` 可编辑性 | 图表必须是 PowerPoint 原生 `c:chart` + 内嵌工作簿，不得是位图或"看着像图表的形状拼贴" | `HARD-03` / `AUD-13` / `F13` [D54][D62][D64] |
| `H-CHART-4` 对比度与非颜色冗余 | 文字 ≥4.5:1、图形 ≥3:1；颜色不得是唯一区分通道 | `HARD-07` / `AUD-04` / WCAG 1.4.1 & 1.4.11 [D29][D30][D31] |
| `H-CHART-5` 几何安全 | 不出安全区、不溢出、不遮挡、不跨页漂移 | `AUD-05/07` / `F05/F07` |

> 任何 `必须 / 不超过 N / 一律` 句式若要入库，必须先改写为 `当…倾向…因为…除非…` 的启发式卡（见 §5）；写不出 `unless` 的规则标为废弃。

### 0.4 与既有 `CHT-01…10` 的映射（防止重复与冲突）

| 既有规则 | 本文件对应 | 关系 |
|---|---|---|
| `CHT-01` 按问题选图（决策树） | `CT-01…14`、`CG1/CG2`、§2.1 九关系 | **refine**：从 4 型扩到 9 关系 × 14 族 × 变体，并补「选不出来的兜底」 |
| `CHT-02` 误用与硬禁忌 | `CQ-OV-*`、`CHART-A01/02/03` | **guard**：把禁忌变成可计算检测项 |
| `CHT-03` 排序聚合信息量 | `CT-01`、`CT-03`、`CL-06` | **extend**：补小多图共享轴、面板排序、索引化 |
| `CHT-04` 数据墨水比 | `CP-03`、`CP-09`、`CP-10`、`CL-07` | **refine**：把「删什么」拆成 20 个可设计部件的逐件处置 |
| `CHT-05` 图表配色继承 theme | `CP-01…08`、§7 | **extend**：补三族色板、语义色、色盲冗余、强调色面积预算 |
| `CHT-06` 结论条 | `CL-04`、`CQ-HI-01` | **guard**：补「结论条数字 = 图中数字 = 正文数字」三处一致校验 |
| `CHT-07` 来源单位口径 | `CQ-DT-*`、`CQ-OV-07/08` | **guard**：补口径版本、加权平均、数据截止时间 |
| `CHT-08` 形状填充数据 | `CX-01`、`CX-03` | **refine**：补 `伸展/层叠/层叠并缩放` 三模式与「改色会退回纯色填充」的陷阱 |
| `CHT-09` 图片填充数据顶点 | `CX-02`、`CX-06`、`CX-09` | **refine**：补原生图表三部件一致性、编辑顶点替代方案 |
| `CHT-10` 仪表盘 / KPI | `CT-13`、`CL-10`、`CX-08` | **extend**：补场景密度矩阵、KPI 大数字替代图表、多图节奏 |

### 0.5 运行时契约挂载点

```yaml
mount:
  ag_context: "ppt-design-kb/AGENTS.md v4.0"
  decision_tables: "ppt-design-kb/decision-tables.json"
  existing_rules: "ppt-design-kb/rules/60_charts_motion.md"
  new_blocks: ["chart_brief.yaml", "chart_decision.yaml", "chart_spec.yaml", "no_chart_output.yaml"]
  audit_sink: "AuditReport.gates[] + AuditReport.checks[]"
  failure_codes: ["F11", "F12", "F13", "F15", "F04", "F05", "F07"]
  capability_refs: ["CAP-S01", "CAP-S04", "CAP-S05", "CAP-S10", "CAP-F03", "CAP-F04", "CAP-F05"]
  kb_query_budget: "一次 3–6 块，命中即引用 ID 与出处，禁止整份塞进上下文"
  regression: "新增 R4 一条，与既有 R1/R2/R3 一并跑"
```

---

## 1. 资料综述：核心观点、判断依据与可迁移原则

### 1.1 先定关系，再定图型（选图的唯一合法顺序）

- **数据关系四型**（比较 / 分布 / 构成 / 联系）来自 Abela 的 Chart Chooser，中文译本与多个讲义一致；FT 视觉词汇把它细化为**九类**（偏离、相关、排序、分布、时间变化、量级、部分与整体、空间、流向）[D01][D04][D06][D07][D08][D09]。
- **判断依据**：图表不是数据的容器，是**论点的形状**。结论是「A 比 B 高」就用位置/长度编码，结论是「三年翻倍」就让斜率说话 [D08][D43]。先挑好看的图再塞数据，会出现「十一块饼图回答不了『谁在涨』」[D08]。
- **可迁移原则**：`relation → encoding → chart_family → variant` 四步不可逆；`chart_selector` 只提供起点，不提供终点 [D01][D03][D06]。
- **边界**：柱形 vs 条形按**标签长度与类别数**分（长标签/多类别 → 水平条形）；柱形 vs 折线按**离散 vs 连续**分（数据点多 → 折线）[D01][D05]。论坛帖类来源 [D05] 标 C 级，只取方向性结论。

### 1.2 数据诚实是可计算项，不是态度

- 截断 Y 轴会放大差异；柱状图靠长度编码所以必须从 0 起，折线图关注相对位置可灵活但须标注 [D19][D20][D21]。
- 3D 饼图夸大前排扇区、双 Y 轴可随意制造相关错觉、面积编码必须按面积而非边长缩放、饼图占比总和须为 100% [D20][D21][D22][D23][D70]。
- 加权错误是沉默的：按曝光加权与简单平均可差近一倍，聚合口径必须写明 [D74]。
- **可迁移原则**：把「误导手法清单」反写成 `CQ-OV-*` 检测项；任何一条不过即阻断导出，不进视觉评审 [D19][D44]。

### 1.3 图形感知精度决定信息层级

- Cleveland & McGill 1984 的精度排序：共同基线位置 > 非对齐位置 > 长度/方向/角度（三者并列）> 面积 > 体积/曲率 > 明暗/饱和度；Heer & Bostock 2010 众包复现了整体排序 [D10][D11][D13]。
- **两个常被写错的细节**：`长度优于角度` 是误传（1984 原文把 length/direction/angle 并列）；`hue` 不在 1984 排序内，是后来的《Elements of Graphing Data》补在末级 [D11]。引用时须说清版本，不得当成硬指标。
- 前注意属性（颜色/大小/位置/方向）在毫秒级并行处理；**强调是预算，不是装饰**：全灰 → 单点着色，其余降灰阶 [D12][D15][D18][D40]。
- 斜率感知受长宽比影响（banking to 45°）：拉伸压扁会**静默改变读者读到的趋势强度**，所以调整图表尺寸等于改动信息 [D12]。

### 1.4 配色家族必须与数据家族同型

- ColorBrewer 三族：顺序（明度阶梯，低→高）、发散（中点有语义，两端对比色相）、定性（仅色相差异，不暗示大小）[D24][D25][D28]。
- **类型错配会凭空制造信息**：给顺序数据用发散色 = 造出一个不存在的中点；给类别数据用顺序色 = 暗示不存在的高低 [D25][D27]。
- 彩虹/jet 非感知均匀，会在平滑数据里造出假边界；viridis / cividis 与 Okabe–Ito 8 色是更稳的默认 [D26][D27]。
- 中国金融语境**红涨绿跌**，与欧美相反，且必须同时带数字与文字标签；同一套 deck 只允许一种并在图脚注明 [D32][D33][D34]；运行时已固化为 `color_roles.financial_convention`。

### 1.5 版式：一页一结论，减法优先于加法

- 默认图表的三件套（灰框 / 网格线 / 右侧图例）是**给制作者用的**，不是给观众用的；删掉后数据成为主角 [D42][D47][D48][D49][D51]。
- 五秒规则：观众能否在 5 秒内说出要点；不能就继续删，而不是继续加注释 [D40][D47][D51]。
- 大数字替代图表：核心洞察是**绝对值**时用大数字，是**趋势或对比**时才用图 [D41][D43][D46]。
- 直接标注取代图例；图例超过约 5 个系列才保留，且顺序要与视觉顺序一致 [D36][D45][D48][D51]。
- 参考线要写清「谁的基准、为什么是它、数值与单位」，不画裸线；目标随期变化要逐期标注，最多两条参考线 [D35][D36][D37][D38]。

### 1.6 高级用法的工程真相

- 形状/图片填充数据系列的三种模式：**伸展**（拉伸变形）/ **层叠**（重复平铺）/ **层叠并缩放**（每张图代表 N 单位，堆叠数量有语义）[D56][D60][D55]。
- **一个高频陷阱**：填充后直接改柱形颜色，填充方式会从「图片或纹理填充」跳回「纯色填充」，形状消失；正确做法是复制一份改好色的形状再单独粘贴到重点数据点 [D60]。
- **100% 参照系列**：加一列常量作背景、系列重叠 100%、间隙宽度调整，再分别给背景组与数据组填充灰/彩素材 [D56][D58][D60]。
- **编辑顶点**可替代布尔运算做折线下方区域填充，并配合虚化做发光；比「插入矩形 + 布尔剪除」更可控 [D57][D59]。
- PowerPoint 原生图表由三部件组成：`chart1.xml` 的 `c:numCache` 显示缓存、内嵌 `Microsoft_Excel_Worksheet#.xlsx` 工作簿、slide 内的 `graphicFrame`；三者不一致就会出现「画面 A 值、右键编辑数据 B 值」。`add_chart()` 是唯一入口，一次调用同时写缓存与工作簿 [D62][D63][D64]。

### 1.7 AI 痕迹的真实来源

- 观众判断「这是 AI 做的」主要靠**一致性指纹**：每页同样长度的标题与要点、同一套默认图标、过度饱和的渐变插画、通用库存图、干净到没有视觉层次的版式、陈词滥调文案 [D51][D52][D53]。
- **最刺眼的一条**：把编造的百分比做成「三个方框」，或用一张看起来像图表的图片承载数字 [D53][D54]。已有拆解显示某生成工具导出的圆环图选中后是一整张图片，无 chart 对象、无嵌入工作簿，且营收数字被写错约 340 亿美元 [D54]。
- 因此**去 AI 痕迹的第一动作不是换配色，是把真实数据变成真正可编辑的原生图表**，其次是「打破节奏」与「留下编辑判断的证据」[D51][D53][D54]。
- 反模板立场：每个数据集和受众都是一组新约束，没有通用配方；能迁移的是原则与改造过程，不是填空模板 [D18]。

### 1.8 自动检索与高效学习

- NL2VIS 的可靠结构是**分角色 + 中间表示 + 执行验证**：nvAgent 的 processor / composer / validator 三代理 + VQL 中间语言，在 VisEval 上单表 +7.88%、多表 +9.23% [D65]；Phebe 的意图分类 / Text-to-SQL / 分析 / 图表推荐四代理与执行式自纠错 [D66]。
- **LLM 不能从渲染图里可靠判断几何关系**（"第三组蓝柱比红柱高吗"），比较必须走计算数据而非视觉模型 [D67]。
- 因此本文件的自动检索链把「案例效果图」只当**渲染对照**，把「结构不变量 + 数据契约 + 可复现算子序列」当可入库知识 [D67][D68][D69]。
- 咨询/BI 侧的图表清单与禁用清单（饼图 >5、3D、双轴、雷达、词云作为可视化等）可直接转成候选过滤规则 [D68][D69][D70]。

### 1.9 来源覆盖索引（确保每条来源都有明确用途）

| 主题 | 来源编号 |
|---|---|
| 选图与数据关系 | D01 D02 D03 D04 D05 D06 D07 D08 D09 |
| 图形感知与认知 | D10 D11 D12 D13 D14 D15 |
| 数据诚实与反误导 | D16 D17 D18 D19 D20 D21 D22 D23 |
| 配色与可访问性 | D24 D25 D26 D27 D28 D29 D30 D31 D32 D33 D34 |
| 层级与标注 | D35 D36 D37 D38 D39 D40 |
| 版式与减法 | D41 D42 D43 D44 D45 D46 D47 D48 D49 D50 |
| AI 痕迹与可编辑性 | D51 D52 D53 D54 |
| 高级用法与视频案例 | D55 D56 D57 D58 D59 D60 D61 |
| 工程、组合与自动学习 | D62 D63 D64 D65 D66 D67 D68 D69 D70 D71 D72 D73 D74 D75 D76 D77 |

---

## 2. 分类本体

### 2.1 九类数据关系 × 14 个图表族

| 关系（提问） | 首选族 | 次选族 | 禁用/降级 |
|---|---|---|---|
| 偏离（离基准多远） | `CT-08` 发散条 / 盈余填充线 | `CT-13` 子弹图 | 普通柱图看不出方向感 |
| 相关（两量同动吗） | `CT-07` 散点 / 气泡 | `CT-12` XY 热力 | **双 Y 轴折线**制造因果错觉 |
| 排序（谁在前） | `CT-01` 降序水平条 | 棒棒糖 / 点图 / bump | 未排序柱图等于丢掉一半信息 |
| 分布（集中在哪、尾多长） | `CT-06` 直方 / 箱线 | 小提琴 / 蜂群 / 点带 | 只报均值掩盖双峰长尾 |
| 时间变化（怎么变） | `CT-03` 折线 / 斜率 | `CT-04` 面积、日历热力 | 36 个月塞进柱图 |
| 量级（各有多少） | `CT-02` 柱图 | `CT-01` 条图 | 面积/体积编码 |
| 部分与整体（谁组成） | `CT-05` 堆叠 / 饼环 | 树图 / 瀑布 | >5 类仍用饼图 |
| 空间（差异在哪） | `CT-12` 区域着色矩阵 | 比例符号 | 无地理语义时勿用地图 |
| 流向（从哪来到哪去） | `CT-10` 漏斗 / 桑基 | `CT-14` 组合 | 用饼图表达流程 |

> 交叉关系（如「多个时间点上的构成」）→ 走 `CT-14` 组合或小多图，不硬塞进单一图 [D01][D06][D08][D09]。

### 2.2 图表元素解剖：20 个可设计部件

```yaml
anatomy:
  data_layer: [数据标记, 系列形状, 系列线型, 系列顺序, 数据标签, 缺失值表示]
  scale_layer: [主轴, 次轴, 刻度, 刻度标签, 零基线, 单位, 轴标题]
  context_layer: [网格线, 参考线, 参考带, 目标标记, 误差线, 事件注释, 口径说明]
  framing_layer: [图表区边框, 图表区填充, 绘图区留白, 图例, 图表标题, 来源行, 结论条]
design_rule: "20 个部件逐一做 保留 / 弱化 / 删除 三选一，默认从「删除」开始，只把承担信息或承担强调的部件保留下来 [D42][D48]"
```

### 2.3 信息层级五层（L0 → L4，与 BLUEPRINT 决策栈同构）

| 层 | 承担什么 | 视觉权重 | 出错后果 |
|---|---|---|---|
| L0 合规 | 数据真实、可编辑、对比度、非颜色冗余、几何安全 | 不可妥协 | 一票否决 |
| L1 结论 | 结论条 / 行动标题 / 唯一强调数据 | 最高 | 观众看得见数字看不懂意思 |
| L2 数据 | 系列形状、位置、排序、直接标注 | 高 | 选错图型即整个页面作废 |
| L3 语境 | 参考线、基准带、注释、单位、来源 | 中低 | 数字正确但比较条件不明 |
| L4 风格 | 主题色、圆角、线宽、留白节奏、介质适配 | 最低但决定质感 | 模板感 / AI 痕迹 |

> **顺序固定 L0→L4**。L4 平淡不致命；L1/L2 错了，配色再精致也无用。

### 2.4 图表承载形状四类（与形状/文字/图标专项对齐）

| 类别 | 例子 | 观感影响 | 安全约束 |
|---|---|---|---|
| 容器类 | 卡片、圆角底框、KPI 卡 | 分组清晰，但会压缩图表区 | 底板不得吃掉 ≥30% 留白；不得带彩色填充与图表区冲突 |
| 裁切类 | 图片/形状填充柱条、异形遮罩 | 亲和、有记忆点，但精度下降 | 必须同时标真实数值；面积编码按面积缩放 |
| 布尔类 | 环形剪除、图表与形状相交 | 品牌感强、可做出非标准轮廓 | 结果为矢量但**不再是图表对象**，须另留原生图表副本 |
| 空间类 | 透视底板、分区背景带 | 制造纵深与场景感 | 不得造成近大远小的数值误读，论证页禁用 |

> 与形状专项的 `SH/FX/GO/CR`、文字专项的 `TF/TC`、图标专项的 `IG/IP` 共用几何契约；本文件只负责「当形状承载数值时」的额外约束 [W04][W10][T31][I35]。

### 2.5 细颗粒度样式谱系（14 族 × 变体，供自动检索索引）

| 族 | 变体清单 | 观感关键词 | 典型误用 |
|---|---|---|---|
| CT-01 条形 | 降序条、分组条、对称条、棒棒糖、点图、区间条 | 稳、易读、标签友好 | 按字母序而非数值序 |
| CT-02 柱形 | 簇状、重叠、堆积、100% 堆积、参照系列柱、瀑布柱 | 稳重、商务默认 | 类别多且标签长仍用竖柱 |
| CT-03 折线 | 单线、多线、斜率图、连接散点、阶梯线、预测虚线 | 趋势、节奏、时间感 | 离散型分类硬连成线 |
| CT-04 面积 | 面积、堆叠面积、盈余/赤字填充、流图 | 体量、氛围 | 总量无意义时堆叠 |
| CT-05 构成 | 饼、环、半环、堆叠 100%、树图、旭日、瀑布 | 整体感 | >5 类、3D、爆炸扇区 |
| CT-06 分布 | 直方、箱线、小提琴、蜂群、点带、人口金字塔 | 专业、诚实 | 只画均值柱 |
| CT-07 相关 | 散点、气泡、密度、XY 热力、连通散点 | 分析感 | 把相关说成因果 |
| CT-08 偏离 | 发散条、脊柱图、目标差值条、龙卷风 | 正负分明 | 用普通柱图丢失方向 |
| CT-09 排名变化 | 坡度图、bump、前后对比棒棒糖 | 变化、叙事 | 中间点数过多变意大利面 |
| CT-10 流程 | 漏斗、桑基、旅程、阶段条 | 流向、路径 | 非顺序比较用漏斗 |
| CT-11 层级 | 树图、旭日、组织树 | 结构 | 精确比较用树图 |
| CT-12 矩阵 | 热力、日历热力、cohort 矩阵、马赛克 | 密度、模式 | 彩虹色映射数值 |
| CT-13 进度 | 子弹图、KPI 卡、进度条、仪表指针 | 目标感 | 3D 环形/指针造成误读 |
| CT-14 组合 | 小多图、柱+线组合、图+表、图+结论条、图+注释层 | 多维、编辑判断 | 双 Y 轴伪装成组合图 |

---

## 3. 知识卡（44 张，全部为可解析 YAML）

> **Schema**：十维必填 `purpose / pairing / scenes / effect / choose_when / layout_rules / feedback_hook / typical_use / safety / capability_level`；附 `params / gate / unless / source_refs`；可选 `family`。
> `capability_level` 一律为字符串 `"auto" / "semi" / "false"`，对齐 `AGENTS.md` 的 `CAP-*`。
> `feedback_hook` 取值限于 `AB_PAIR / SLIDER / LOCAL_RESWAP / KEEP_REJECT / BATCH_TOGGLE / CAPTION_EDIT / FREE_TEXT`。

### 3.1 `CT-01…14` 图表族与样式卡

```yaml
knowledge_cards:
  - id: CT-01
    family: 排序条形族
    purpose: "让名次与差距在同一基线上被一眼读出"
    pairing: ["主题主色给唯一重点条", "其余条用中性灰阶", "结论条写名次变化", "直接标数值不用图例"]
    scenes: ["SCN-01 经营分析", "SCN-03 路演", "SCN-09 招商推介"]
    effect: "位置编码精度最高；长标签水平排列不旋转；观众无需在轴与图例之间往返"
    choose_when: "类别数中等或标签较长、论点含排序或 TopN"
    layout_rules: "按数值降序（时间序列除外）；组内间距小于组间距；数值标签右对齐且同一小数位"
    feedback_hook: "AB_PAIR 对比降序与录入序两种排法，让用户选；选后记入 preference"
    typical_use: "8 个渠道预算 → 前 6 名降序条 + 其他合并为第 7 条，最高条用主色并标 34%"
    safety: "标签外溢；类别名过长压到数值标签；TopN 合并后口径未说明"
    capability_level: "auto"
    params: {sort: desc, top_n: ref(chart_rules.top_n_categories), label_min_pt: ref(type_scale.chart_label_min)}
    gate: SOFT
    unless: "类别本身有天然顺序（年龄段/职级/时间）时不得按数值重排"
    source_refs: [D01, D06, D08, D10, D68]

  - id: CT-02
    family: 柱形族
    purpose: "在离散类别间比较量级，或呈现随时间的小样本变化"
    pairing: ["单系列用主色", "唯一重点柱用强调色", "背景参照系列用浅灰", "零基线必留"]
    scenes: ["SCN-01", "SCN-02 周会", "SCN-05 客户方案"]
    effect: "最稳妥的默认图；视觉噪声低；但类别一多立刻拥挤"
    choose_when: "时间点是离散的且数量少，或比较项目少于约 7 个"
    layout_rules: "柱宽大于间隙；分类间距按 decision-tables 设定；数据标签置于柱端外；删除纵向网格线"
    feedback_hook: "SLIDER 让用户调柱宽与间隙宽度；AB_PAIR 对比有无零基线"
    typical_use: "4 个季度营收 → 4 根柱，Q3 用强调色并在上方写 环比 +9pct"
    safety: "Y 轴截断；单位未写；柱端标签互相重叠；图片填充后改色导致形状消失"
    capability_level: "auto"
    params: {baseline: 0, gridlines_max: ref(chart_rules.gridlines_max), series_max: ref(chart_rules.series_max)}
    gate: HARD
    unless: "连续时间序列点数多时改 CT-03；类别标签长时改 CT-01"
    source_refs: [D01, D05, D19, D44, D47, D56]

  - id: CT-03
    family: 折线与斜率族
    purpose: "让方向、斜率与拐点成为主角"
    pairing: ["重点线主色加粗", "其余线细灰", "末端直接标系列名", "预测段用虚线并说明"]
    scenes: ["SCN-01", "SCN-03", "SCN-10 演讲"]
    effect: "连续感强；斜率变化容易被放大或压扁，尺寸即信息"
    choose_when: "时间连续、数据点较多、论点是趋势或变化速度"
    layout_rules: "锁定长宽比后再定结论；不随意平滑（平滑线会虚构中间值）；标注峰值/拐点/当前值最多 3 处"
    feedback_hook: "AB_PAIR 对比原始折线与平滑线；CAPTION_EDIT 让用户改拐点注释文案"
    typical_use: "24 个月留存 → 一条主色粗线，4 条竞品浅灰细线，末端只标自家与最相关竞品"
    safety: "意大利面图；把分类数据连线；调整图表尺寸后未复核结论强度；平滑线造成数值幻觉"
    capability_level: "auto"
    params: {curves_max: ref(chart_rules.curves_max), bank_to_45: "SOFT", smooth: false}
    gate: SOFT
    unless: "只有 2 个时间点时用 CT-09 斜率图；离散分类禁用连线"
    source_refs: [D01, D06, D12, D42, D43, D50]

  - id: CT-04
    family: 面积与堆叠族
    purpose: "呈现总量随时间的变化及各部分的贡献"
    pairing: ["底层用主色", "上层降饱和", "总量线单独加粗", "单位写在轴标题一次"]
    scenes: ["SCN-01", "SCN-08 品牌宣讲", "SCN-10"]
    effect: "体量感与氛围强；但只有最底层可直接比较"
    choose_when: "总量本身有意义且需要看构成变化"
    layout_rules: "堆叠顺序全册一致；不为每层配强色；层间用细白描边而非阴影"
    feedback_hook: "BATCH_TOGGLE 一键切换堆叠与分面；KEEP_REJECT 记录是否接受面积族"
    typical_use: "三年收入结构 → 三层堆叠面积 + 顶部白色总量折线 + 一句结论条"
    safety: "上层被误读为绝对量；总量无意义仍堆叠；透明度叠加导致语义色偏移"
    capability_level: "auto"
    params: {series_max: ref(chart_rules.series_max), alpha_stack: 1.0}
    gate: SOFT
    unless: "需要精确比较各系列时改 CT-14 小多图"
    source_refs: [D06, D16, D69, D71]

  - id: CT-05
    family: 部分与整体族
    purpose: "说明一个总量由哪些部分构成"
    pairing: ["主体部分主色", "其余中性灰", "扇区内直接标百分比", "总量写环形中心或结论条"]
    scenes: ["SCN-03", "SCN-08", "SCN-05"]
    effect: "整体感强、易记；但角度比较精度低"
    choose_when: "类别 ≤5 且只想表达占比、不要求精确比较"
    layout_rules: "从 12 点方向起按降序排列；删除图例改为直接标注；禁 3D 与爆炸扇区"
    feedback_hook: "AB_PAIR 饼图 vs 降序条图；用户选饼图时记入场景偏好"
    typical_use: "三大业务占比 61/27/12 → 环形图，61% 扇区主色，中心写总营收"
    safety: "扇区合计不等于 100%；>5 类；角度比较被当成精确比较；3D 夸大前排"
    capability_level: "auto"
    params: {categories_max: ref(chart_rules.pie_categories_max), sum_check: 100}
    gate: HARD
    unless: "任一扇区小于 5% 或需要精确比较时改 CT-01"
    source_refs: [D20, D21, D22, D44, D68]

  - id: CT-06
    family: 分布族
    purpose: "暴露集中趋势、离散程度、双峰与异常值"
    pairing: ["主体用单色", "异常点用强调色并注释", "均值线用细灰虚线", "不配图例"]
    scenes: ["SCN-06 学术答辩", "SCN-01 经营分析", "SCN-07 教学"]
    effect: "专业、诚实；信息密度高，非专业受众需降复杂度"
    choose_when: "论点是分布形状而非单个数值"
    layout_rules: "直方柱间隙极小以突出形状；箱线保留离群点；坐标轴单位与样本量写在图注"
    feedback_hook: "LOCAL_RESWAP 只替换该页为直方/箱线，不影响其他页；CAPTION_EDIT 改图注口径"
    typical_use: "交付时长分布 → 直方图 + 中位数线 + 一句 长尾来自 3 个跨部门项目"
    safety: "只画均值柱掩盖双峰；误差线把 SD/SEM/95CI 混用；样本量未写"
    capability_level: "auto"
    params: {bins: "ref(statistics)", errorbar_definition_required: true}
    gate: SOFT
    unless: "大众受众且只需一个代表值时改 CT-13 大数字卡"
    source_refs: [D06, D39, D68, D69]

  - id: CT-07
    family: 相关族
    purpose: "展示两个连续变量的共变、聚簇与离群"
    pairing: ["主体点单色半透明", "重点点强调色并标名", "趋势线细灰", "不配双 Y 轴"]
    scenes: ["SCN-06", "SCN-03", "SCN-01"]
    effect: "分析感强；最容易被误读为因果"
    choose_when: "两个数值型变量、论点是关系而非排序"
    layout_rules: "点径一致（大小留给第三维时才用气泡）；坐标轴同量纲检查；相关不等于因果须写入结论条"
    feedback_hook: "CAPTION_EDIT 让用户确认结论条不出现 导致/带来 等因果词"
    typical_use: "广告投入 vs 销售额 → 散点 + 一个标注 outlier + 结论条写 相关而非因果"
    safety: "按半径而非面积缩放气泡；把相关说成因果；无量纲标签"
    capability_level: "auto"
    params: {bubble_scale: area, transparency: "SOFT"}
    gate: HARD
    unless: "两变量量纲不同且只想看趋势时改 CT-14 小多图或索引化"
    source_refs: [D06, D12, D20, D69, D74]

  - id: CT-08
    family: 偏离族
    purpose: "让高于/低于基准的方向与幅度直接可见"
    pairing: ["零点或目标线细灰", "正向与负向用有语义的两色", "两侧都配文字标签", "基准写明出处与版本"]
    scenes: ["SCN-01", "SCN-09", "SCN-03"]
    effect: "正负分明、适合做偏差归因；比普通柱图多一层判断"
    choose_when: "存在明确基准（目标/零/长期均值/预算）且论点是差值"
    layout_rules: "基准线置于视觉中轴；条从基准向两侧生长；最多两条参考线"
    feedback_hook: "AB_PAIR 对比正负色序；KEEP_REJECT 记录基准是否成立"
    typical_use: "各区达成率减目标 → 发散条，华东 +9pct 主色，华南 -4pct 语义色并标数值"
    safety: "基准无出处；本期均值当基准；红绿作为唯一区分；正负色与金融语义冲突"
    capability_level: "auto"
    params: {reference_lines_max: 2, baseline_label_required: true}
    gate: SOFT
    unless: "基准不唯一或随时间变化时逐期标注，或改 CT-13 子弹图"
    source_refs: [D06, D35, D36, D38, D33]

  - id: CT-09
    family: 排名变化族
    purpose: "讲清两个时点或两个状态之间的排名与幅度变化"
    pairing: ["上升线主色", "下降线中性灰或语义色", "端点直接标名称与数值", "不配图例"]
    scenes: ["SCN-03", "SCN-10", "SCN-01"]
    effect: "叙事性强、页面轻；中间点一多立刻退化为意大利面"
    choose_when: "只有 2 个时点，或想讲 谁升了谁降了"
    layout_rules: "两列间距固定；线宽按是否重点分两档；交叉处用留白或断开避免误读"
    feedback_hook: "AB_PAIR 坡度图 vs 前后分组条；SLIDER 调交叉区视觉处理"
    typical_use: "2024→2025 五款产品份额排名 → 坡度图，唯一上升的产品主色加粗"
    safety: "线交叉被读成数值相等；端点标签重叠；把多期数据硬塞进两点图"
    capability_level: "auto"
    params: {time_points: 2, label_overlap_check: true}
    gate: SOFT
    unless: "时点 ≥3 时改 CT-03 或 CT-14 小多图"
    source_refs: [D06, D08, D36, D71]

  - id: CT-10
    family: 流程与流向族
    purpose: "呈现阶段转化、流量分配或状态迁移"
    pairing: ["阶段用同族色阶", "流失段用中性灰", "每段标绝对量", "转化率单独一行"]
    scenes: ["SCN-03", "SCN-05", "SCN-08"]
    effect: "路径感强、好记；但只适合顺序结构"
    choose_when: "数据本身有明确先后或流向"
    layout_rules: "每段同时给绝对数与比率；阶段文案与数值分离两行；不把非顺序比较画成漏斗"
    feedback_hook: "CAPTION_EDIT 让用户补分子分母；LOCAL_RESWAP 换桑基/漏斗"
    typical_use: "曝光 27857 → 点击 → 加购 → 购买 585，每级标绝对量与 2.1% 的分母口径"
    safety: "只报转化率不报分子；把渠道占比画成漏斗；桑基线宽与数值不成比例"
    capability_level: "auto"
    params: {absolute_required: true, denominator_required: true}
    gate: HARD
    unless: "非顺序比较改 CT-01；结构关系改 BLUEPRINT 的 diagram_engine"
    source_refs: [D68, D74, D08, D69]

  - id: CT-11
    family: 层级族
    purpose: "展示嵌套结构与层级占比"
    pairing: ["一级用主色", "子级用同色相明度阶梯", "面积对应数值", "关键块直接标名"]
    scenes: ["SCN-08", "SCN-09", "SCN-01"]
    effect: "能容纳几十个类别；但精确比较能力弱"
    choose_when: "类别多且有父子关系、论点是谁占了大头"
    layout_rules: "按面积而非边长缩放；同层排序一致；不超过两级视觉色差"
    feedback_hook: "AB_PAIR 树图 vs TopN 条图；KEEP_REJECT 记录受众是否熟悉该图型"
    typical_use: "成本科目树图 → 一级 4 块主色深浅，最大块内直接写科目名与 38%"
    safety: "矩形面积比较被当精确值；层级过深；与 CT-05 混用造成双套构成编码"
    capability_level: "auto"
    params: {area_scale: true, depth_max: 2}
    gate: SOFT
    unless: "需要精确比较同类目时改 CT-01"
    source_refs: [D06, D68, D69, D27]

  - id: CT-12
    family: 矩阵与日历族
    purpose: "用颜色深浅呈现二维模式与密度"
    pairing: ["顺序色板单色相", "数值写在格内或提供数据表", "停用彩虹色", "行列标签对齐栅格"]
    scenes: ["SCN-06", "SCN-01", "SCN-07"]
    effect: "适合看模式与季节性；不适合读精确值"
    choose_when: "两个分类维度交叉且论点是模式"
    layout_rules: "色阶至少 5 级且与数值单调；行列按有意义顺序排；每格可附真实值"
    feedback_hook: "BATCH_TOGGLE 切换 显示格内数值；AB_PAIR 对比顺序色板与彩虹色板"
    typical_use: "cohort 留存矩阵 → 行=获客月 列=月龄 格=留存率，1 月 cohort 第 3 月 38% 直接写格内"
    safety: "彩虹/jet 制造假边界；只靠颜色读值；加权口径未写；对角线日历效应被误读为群体质量"
    capability_level: "auto"
    params: {palette_family: sequential, value_in_cell_required: true}
    gate: HARD
    unless: "需要精确数值比较时改表格或 CT-01"
    source_refs: [D24, D26, D27, D74, D69]

  - id: CT-13
    family: 进度与目标族
    purpose: "把单个数值放到目标语境里，或取代不必要的图表"
    pairing: ["大数字用等宽字重", "目标用细灰参考线", "偏差用文字加箭头", "状态语义色配文字"]
    scenes: ["SCN-01", "SCN-02", "SCN-07"]
    effect: "读得最快；是去掉 AI 痕迹最有效的手段之一"
    choose_when: "只有一个关键数值、或论点是绝对量而非趋势"
    layout_rules: "KPI 卡三项固定 大数字居中 标签在上 对比在下；不含 3D 指针；一页 KPI 数按 STY-07 限制"
    feedback_hook: "AB_PAIR 大数字卡 vs 柱图；SLIDER 调大数字字号"
    typical_use: "App Store 累计支付 3200 亿美元 → 一页一个大数字 + 一句说明，不放任何柱图"
    safety: "无口径 KPI；多个强调色；每页都是 KPI 卡导致节奏一致"
    capability_level: "auto"
    params: {kpi_number_pt: ref(type_scale.kpi_number), gauge_3d: false}
    gate: SOFT
    unless: "需要看趋势时补一条迷你折线或改 CT-03"
    source_refs: [D41, D43, D46, D52, D75]

  - id: CT-14
    family: 小多图与组合族
    purpose: "在多维场景下保持诚实比较，替代双 Y 轴与意大利面图"
    pairing: ["所有面板同一图型", "共享 Y 轴范围", "仅左列与底行显示刻度", "唯一重点面板用强调色"]
    scenes: ["SCN-01", "SCN-06", "SCN-03"]
    effect: "把叠加变成并列，读者无需配色表即可比较；版面成本换信息诚实"
    choose_when: "系列超过约 5 条，或两个量纲不同却要同屏比较"
    layout_rules: "面板按数值/增长/偏离排序而非字母序；面板紧密相邻；共享轴必须显式声明；若独立轴须逐面板标注且写明不可比"
    feedback_hook: "BATCH_TOGGLE 一键切换 叠加/分面/索引化；LOCAL_RESWAP 替换单个面板"
    typical_use: "5 国营收趋势 → 5 个小折线共享 Y 轴，中国面板主色，其余灰，标题写 中国 2023 起加速"
    safety: "各面板自动缩放导致小值看起来和大值一样；面板按字母序浪费排序信息；重复刻度标签"
    capability_level: "auto"
    params: {shared_scale: true, panels: "6-20 SOFT", shared_axis_declared: true}
    gate: HARD
    unless: "只有 2 个系列时单图叠加更简单；>20 面板改筛选或表格"
    source_refs: [D70, D71, D72, D73, D74, D77]
```

### 3.2 `CP-01…10` 配色与信息层级卡

```yaml
knowledge_cards:
  - id: CP-01
    purpose: "让图表颜色不是独立系统，而是主题 token 的投影"
    pairing: ["主系列 primary", "唯一重点 accent", "其余 muted_gray", "删除 Excel 默认彩虹色"]
    scenes: ["全部场景"]
    effect: "全册颜色语义稳定；换风格改 JSON 不改代码；避免 从 Excel 直接粘过来 的观感"
    choose_when: "任何图表生成之前，先读 color_roles 与 chart_rules.color_order"
    layout_rules: "色值集合必须是 theme 色板子集并中性色；分类色与业务对象固定绑定，跨页不换色"
    feedback_hook: "BATCH_TOGGLE 全册换主题；KEEP_REJECT 记录品牌色是否可覆盖"
    typical_use: "6 根柱全 BFBFBF 灰，仅最高柱用主题强调色 E8752C"
    safety: "色值跑出 theme 触发 F15；同语义跨页换色；品牌色对比度不足仍硬用"
    capability_level: "auto"
    params: {color_order: ref(chart_rules.color_order), max_colors: ref(color_roles.max_colors)}
    gate: HARD
    unless: "用户提供了品牌 VI 且明确指定色值时按用户指定，但仍须过对比度闸"
    source_refs: [D26, D33, D42, D49, D50]

  - id: CP-02
    purpose: "用 全灰 → 单点着色 把结论落到视觉上"
    pairing: ["先整图渲染为中性灰", "只给承载结论的柱/线/点上主色", "结论条与强调色同指一个对象", "其余装饰全删"]
    scenes: ["SCN-01", "SCN-03", "SCN-09", "SCN-10"]
    effect: "视线在 1 秒内落到唯一焦点；显著度来自与周围的差异"
    choose_when: "页面有明确唯一结论"
    layout_rules: "一页仅 1 个强调对象；强调色面积不超过 color_roles.accent_max_pct；第二处强调会摊薄第一处"
    feedback_hook: "AB_PAIR 对比 单点着色 与 多色系列；KEEP_REJECT 记录用户是否要多点强调"
    typical_use: "5 条折线 → 4 条浅灰细线，自家线主色加粗，末端直接写品牌名"
    safety: "强调对象与结论条说的不是同一项；强调色同时用于装饰；关闭效果测试未做"
    capability_level: "auto"
    params: {accent_count: 1, accent_area_max_pct: ref(color_roles.accent_max_pct)}
    gate: SOFT
    unless: "页面是并列看板无单一结论时改为状态语义色，且每个状态都配文字"
    source_refs: [D12, D15, D18, D40, D43]

  - id: CP-03
    purpose: "给非重点信息一套明度阶梯而不是一套新颜色"
    pairing: ["坐标轴/刻度/网格用浅灰", "辅助系列用中灰", "主文字用深灰", "来源行用最浅灰"]
    scenes: ["全部场景"]
    effect: "层级靠明度差建立，不消耗色相预算；灰度打印仍可读"
    choose_when: "一件部件不承载数据也不承载强调时"
    layout_rules: "至少 3 档灰阶；删除边框与图表区填充；网格线最多 chart_rules.gridlines_max 条且为浅灰细线"
    feedback_hook: "SLIDER 调灰阶明度；AB_PAIR 对比有网格与无网格"
    typical_use: "删掉灰色横向网格线与外框，仅保留一条零基线，数值直接标在柱端"
    safety: "灰阶过浅在投影上消失；灰阶过深与数据争抢注意力；数值标签与坐标轴重复同一信息"
    capability_level: "auto"
    params: {gray_levels: 3, gridlines_max: ref(chart_rules.gridlines_max)}
    gate: SOFT
    unless: "深色底时整条灰阶反转，但对比度仍需过 4.5:1 / 3:1"
    source_refs: [D41, D42, D47, D48, D51]

  - id: CP-04
    purpose: "让红/绿/黄等语义色只承载状态，不承载装饰"
    pairing: ["语义色固定绑定 达标/未达标/预警", "每个色块旁配文字与数值", "金融场景按 红涨绿跌", "图脚注明配色约定"]
    scenes: ["SCN-01 经营分析", "SCN-03 金融", "SCN-09"]
    effect: "减少误读；照顾色觉障碍与跨境受众"
    choose_when: "图表含正负、达成、风险等状态判断"
    layout_rules: "同一 deck 只用一种涨跌约定；红绿不得是唯一区分通道；外汇/跨境材料单独声明约定"
    feedback_hook: "BATCH_TOGGLE 切换 红涨绿跌 / 绿涨红跌；CAPTION_EDIT 改图脚说明"
    typical_use: "同比 +12% 用红并写 增长 12%，-3% 用绿并写 下降 3%，图脚注明 A 股惯例"
    safety: "语义翻转；仅靠颜色；色盲用户丢失信息；把预警黄用在装饰上"
    capability_level: "auto"
    params: {financial_convention: ref(color_roles.financial_convention), text_label_required: true}
    gate: HARD
    unless: "品牌 VI 中红绿另有含义时按 VI，但须整册一致并写入 rationale"
    source_refs: [D29, D30, D31, D32, D33, D34]

  - id: CP-05
    purpose: "按数据家族选配色家族，避免凭空制造不存在的语义"
    pairing: ["有序/连续 → 顺序色", "围绕中点向两侧 → 发散色", "无序类别 → 定性色", "连续数值禁用彩虹"]
    scenes: ["SCN-06", "SCN-01", "SCN-07"]
    effect: "读者在看清轴标签前不会被颜色误导"
    choose_when: "任何需要 >2 种颜色的编码"
    layout_rules: "顺序色明度单调；发散色中点必须有真实语义（0/均值/目标）；定性色上限 7–8 类"
    feedback_hook: "AB_PAIR 对比顺序色与发散色；KEEP_REJECT 记录是否接受彩虹色（默认拒绝）"
    typical_use: "相关性矩阵用 RdBu，0 为中性白；类别列用 Okabe-Ito 前 4 色"
    safety: "顺序数据用发散色造出假中点；类别数据用顺序色暗示高低；jet 造出假边界"
    capability_level: "auto"
    params: {sequential: "Blues/viridis/cividis", diverging: "RdBu/BrBG", qualitative: "Set2/Okabe-Ito"}
    gate: SOFT
    unless: "品牌色板已锁定时在品牌色内做明度阶梯，不引入新色相"
    source_refs: [D24, D25, D26, D27, D28]

  - id: CP-06
    purpose: "保证颜色不是唯一信息通道"
    pairing: ["折线加线型差异", "柱形加纹理或直接标签", "散点加标记形状", "状态加文字/图标"]
    scenes: ["全部场景"]
    effect: "灰度打印、投影偏色、色觉障碍、高对比模式四种情况下信息不丢失"
    choose_when: "两个及以上系列需要区分时"
    layout_rules: "至少一种非颜色冗余通道；直接标签优先于纹理；检查方式 = 转灰度后再看一遍"
    feedback_hook: "BATCH_TOGGLE 一键灰度预览；KEEP_REJECT 记录灰度下是否仍能读"
    typical_use: "4 条线分别 实线/长虚/短虚/点划，末端直接标名，颜色只作辅助"
    safety: "只靠色相区分；相邻填充明度接近；灰度图检查被跳过"
    capability_level: "auto"
    params: {non_color_channels_min: 1, greyscale_check: true}
    gate: HARD
    unless: "单系列图表无区分需求时不需要冗余通道"
    source_refs: [D29, D30, D31, D77]

  - id: CP-07
    purpose: "把 颜色/大小/对比/位置 当成一份可计算的强调预算"
    pairing: ["同一页只动 1–2 个前注意通道", "重点对象同时给位置优势（左上或视觉动线起点）", "强调色面积受 accent_max_pct 约束"]
    scenes: ["SCN-01", "SCN-03", "SCN-10"]
    effect: "强调可解释、可复现，不依赖设计师直觉"
    choose_when: "已经确定唯一结论，需要决定 强调到什么程度"
    layout_rules: "优先级 位置 > 大小 > 颜色 > 装饰；禁止给同一对象叠加 发光+阴影+放大+描边 四件套"
    feedback_hook: "SLIDER 调强调强度 0–3 档；AB_PAIR 对比不同强度"
    typical_use: "重点柱放到组内首位 + 放大 105% + 主色，其余不动；不额外加阴影"
    safety: "多个通道同时拉满造成廉价感；强调面积超阈值触发 F06；把强调放在右下小字"
    capability_level: "auto"
    params: {preattentive_channels_max: 2, focus_per_page: ref(audit_thresholds.focus_per_page)}
    gate: SOFT
    unless: "发布会主视觉页可提升 L4 权重，但须写场景理由"
    source_refs: [D12, D15, D43, D50]

  - id: CP-08
    purpose: "用字号/字重表达层级，而不是用更多颜色"
    pairing: ["结论条最重", "数据标签次之", "轴标签与图注最轻", "全册同一字号集合"]
    scenes: ["全部场景"]
    effect: "中文场景下比换色更稳；不消耗色相预算"
    choose_when: "图内存在三层以上文字信息"
    layout_rules: "图内标签不低于 type_scale.chart_label_min；轴标签与来源行按 decision-tables 取值；数字列同位小数"
    feedback_hook: "SLIDER 调数据标签字号；BATCH_TOGGLE 一键统一全册图内字号"
    typical_use: "标题判断句 32pt，数据标签 18pt 加粗，轴刻度浅灰，来源行 12pt"
    safety: "图内标签远小于正文；字号集合不唯一触发 F15；为塞下文字自动缩字号（明令禁止）"
    capability_level: "auto"
    params: {chart_label_min: ref(type_scale.chart_label_min), source_line_pt: ref(audit_thresholds.source_line_pt)}
    gate: HARD
    unless: "学术插图按期刊规范另有字号要求时以期刊为准并登记 WAIVER"
    source_refs: [D44, D46, D50, D51]

  - id: CP-09
    purpose: "让参考线/基准带/误差线只承担语境，不抢数据"
    pairing: ["参考线灰虚线并在线端标注", "基准带极浅填充", "误差线写明 SD/SEM/95CI 与样本量", "最多两条参考线"]
    scenes: ["SCN-01", "SCN-06", "SCN-09"]
    effect: "把读者心算变成位置判断；但加多了会把语境变成噪声"
    choose_when: "存在有出处的目标/阈值/基期/行业基准"
    layout_rules: "参考线在数据层之下；标注含 名称+数值+单位+版本/时间；基准随期变化要逐期标注"
    feedback_hook: "KEEP_REJECT 让用户确认基准是否成立；CAPTION_EDIT 改基准标签"
    typical_use: "达成率柱图叠一条 目标 82%（董事会 2026-01 版） 灰虚线，标题写 低于目标 1.6pct"
    safety: "无标签裸线；把本期均值当基准；目标过期；第三条参考线；误差线定义缺失"
    capability_level: "auto"
    params: {reference_lines_max: 2, label_on_line: true, errorbar_caption_required: true}
    gate: SOFT
    unless: "探索性分析图可保留更多参考线，但须标注为探索用途"
    source_refs: [D35, D36, D37, D38, D39]

  - id: CP-10
    purpose: "处理图例、直接标注与来源行的归属关系"
    pairing: ["≤3 系列直接标注并删图例", "≥5 系列保留图例且顺序与视觉顺序一致", "单位只写一次", "来源行固定在右下浅灰"]
    scenes: ["全部场景"]
    effect: "去掉视线往返；让图表能脱离演讲者被单独阅读"
    choose_when: "每次生成图例前先问 能不能直接标"
    layout_rules: "图例框不遮挡数据；标签离所指标记足够近；口径与时间范围写在副标题或图注"
    feedback_hook: "AB_PAIR 图例 vs 直接标注；CAPTION_EDIT 改单位与口径文案"
    typical_use: "折线末端直接写 华东 61%，删右侧图例，图下写 单位 万元 / 数据来源 财务部 Q3 快报"
    safety: "图例与数据标签同时存在造成重复；来源行缺失触发 F12；单位在每个刻度上重复"
    capability_level: "auto"
    params: {legend_box: ref(chart_rules.legend_box), direct_labels: ref(chart_rules.direct_labels)}
    gate: HARD
    unless: "同一图例服务多张相邻图表时可保留共享图例"
    source_refs: [D36, D37, D45, D48, D51]
```

### 3.3 `CL-01…10` 版式适配卡

```yaml
knowledge_cards:
  - id: CL-01
    purpose: "给单图页一个稳定的三段式容器"
    pairing: ["顶部行动标题 + 结论条", "中部图表区", "右下来源行", "右侧或底部留出注释带"]
    scenes: ["SCN-01", "SCN-03", "SCN-05", "SCN-09"]
    effect: "同类页位置一致；观众形成阅读惯性；符合 LAY-07 既有版式契约"
    choose_when: "一页只有一张主图且需要论证"
    layout_rules: "图表区不低于 chart_rules.chart_area_min_pct；留白不低于 audit_thresholds.whitespace_min_pct；元素全在安全区内"
    feedback_hook: "LOCAL_RESWAP 只换该页为 图左文右 / 图上文下；KEEP_REJECT 记录版式偏好"
    typical_use: "标题 Q3 华东新增占比 61% → 结论条一句 → 8.2×4.2 图表区 → 右下来源行"
    safety: "结论条与标题重复；图表被压到半页；来源行压到页脚"
    capability_level: "auto"
    params: {layout_ref: "LAY-07", chart_area_min_pct: ref(chart_rules.chart_area_min_pct)}
    gate: SOFT
    unless: "STY-08 海报式页面允许突破三段式，但须写 WAIVER"
    source_refs: [D40, D43, D46, D53]

  - id: CL-02
    purpose: "用大数字替代不必要的图表，从源头降低模板感"
    pairing: ["一个数字", "一句解释", "一个对比基准", "无柱图无饼图无趋势线"]
    scenes: ["SCN-04 发布会", "SCN-10 演讲", "SCN-08"]
    effect: "最不像 AI 的页面之一；节奏被打破；信息绝对清晰"
    choose_when: "论点是一个绝对量或 第一/最大/突破"
    layout_rules: "数字用等宽字重并居中；单位与口径另起小字；一页只一个数字"
    feedback_hook: "AB_PAIR 大数字 vs 柱图；KEEP_REJECT 记录用户是否坚持要图"
    typical_use: "已向开发者支付超过 3200 亿美元 → 一页一个巨数字 + 一句说明"
    safety: "数字与正文口径不一致；把趋势数据也压成大数字；相邻页又是大数字造成新的一致指纹"
    capability_level: "auto"
    params: {kpi_number_pt: ref(type_scale.kpi_number), numbers_per_page: 1}
    gate: SOFT
    unless: "需要展示变化过程时改 CT-03 或 CT-14"
    source_refs: [D41, D43, D46, D52]

  - id: CL-03
    purpose: "控制图表区面积、留白与安全区"
    pairing: ["图表占内容区主体", "四周留白均匀", "注释带独立成列", "不与页脚争空间"]
    scenes: ["全部场景"]
    effect: "投影环境下数字可读；页面不显拥挤"
    choose_when: "确定图表 bbox 前"
    layout_rules: "所有边界落在 AGENTS.md 的 16:9 安全区坐标内；吸附栅格；栏距按 audit_thresholds；10% 文字余量"
    feedback_hook: "SLIDER 调图表区占比；BATCH_TOGGLE 一键应用全册统一 bbox"
    typical_use: "16:9 页图表 bbox 与安全区对齐，结论条单独占右列 3.2 英寸"
    safety: "图表被拉伸导致斜率失真；标签越界；自动缩字号；注释压住数据"
    capability_level: "auto"
    params: {safe_area: "ref(AGENTS.md 16:9)", text_slack_pct: ref(audit_thresholds.text_slack_pct)}
    gate: HARD
    unless: "全图式封面或海报页另走版式白名单"
    source_refs: [D12, D44, D46, D50]

  - id: CL-04
    purpose: "把标题写成结论，让副标题承担口径，来源行承担可追溯性"
    pairing: ["标题=判断句含数字", "副标题=时间范围+单位+口径", "结论条=判断+影响/动作", "来源行=机构/报告/年份/页码"]
    scenes: ["全部场景"]
    effect: "观众先拿到结论再拿图验证；屏幕阅读器也依赖标题识别页面"
    choose_when: "每张图表页"
    layout_rules: "标题 ≤2 行；结论条 ≤chart_rules.takeaway_max_chars 字且含 ≥1 数字；三处数字完全一致"
    feedback_hook: "CAPTION_EDIT 改标题与结论条；AB_PAIR 判断句标题 vs 名词标题"
    typical_use: "标题 Q3 营收同比 +23% 超额完成；副标题 单位 万元 / 2026Q3；来源行 财务部 Q3 快报 p12"
    safety: "标题写成图表名；结论条数字与图不一致；口径藏在脚注；编造来源"
    capability_level: "auto"
    params: {takeaway_max_chars: ref(chart_rules.takeaway_max_chars), source_line_required: true}
    gate: HARD
    unless: "目录/看板页可用名词标题"
    source_refs: [D40, D44, D45, D50, D51]

  - id: CL-05
    purpose: "让注释与所指数值建立明确空间关系"
    pairing: ["2–3 处关键注释", "细引线连到标记", "注释写原因而非重复数值", "不遮挡数据"]
    scenes: ["SCN-01", "SCN-03", "SCN-10"]
    effect: "把 发生了什么 与 为什么 分开；观众不必听演讲也能读懂"
    choose_when: "存在峰值/拐点/异常值/口径变更"
    layout_rules: "注释与标记相邻或引线直连；定义变更要有可见断点；事件注释用灰虚线竖线"
    feedback_hook: "CAPTION_EDIT 改注释文案；LOCAL_RESWAP 移动单条注释"
    typical_use: "谷值旁写 210K — 年初最低，两笔企业订单顺延，而不是再写一次 210K"
    safety: "注释只是重复数值；超过 3 处变成噪声；跨筛选条件后注释未更新；定义变更无断点"
    capability_level: "auto"
    params: {callouts_max: 3, leader_line_pt: 0.5}
    gate: SOFT
    unless: "监控看板需要密集状态标注时另走 STY-07"
    source_refs: [D35, D36, D37, D40]

  - id: CL-06
    purpose: "多图同页时用栅格与共享轴维持可比性"
    pairing: ["同一图型", "同一 Y 轴范围", "仅左列底行显示刻度", "面板按有意义顺序排列"]
    scenes: ["SCN-01", "SCN-06", "SCN-07"]
    effect: "把叠加变并列；不需要图例；避免双 Y 轴的伪相关"
    choose_when: "同页 ≥2 张图"
    layout_rules: "共享轴须显式声明；独立轴须逐面板标注并写明 高度不可比；面板紧密相邻；相邻页面版式不同"
    feedback_hook: "BATCH_TOGGLE 叠加/分面/索引化；LOCAL_RESWAP 替换单个面板"
    typical_use: "3 个指标同屏 → 3 张共享 X 轴的小折线，Y 各自标注并在页脚写明 独立轴不可比"
    safety: "各面板自动缩放；重复刻度；面板按字母序；相邻两页版式完全相同触发 F16"
    capability_level: "auto"
    params: {shared_scale: true, panels_max: "SOFT", adjacent_layout_diff: true}
    gate: HARD
    unless: "只有 2 个系列时优先单图叠加"
    source_refs: [D70, D71, D72, D77]

  - id: CL-07
    purpose: "治理标签避让、外溢与遮挡"
    pairing: ["标签靠近所指标记", "长标签缩写或横向排列", "单位只写一次", "文字留 10% 余量"]
    scenes: ["全部场景"]
    effect: "中文长标签与数字标签不互相挤压；投影下可读"
    choose_when: "生成任何数据标签或轴标签时"
    layout_rules: "有数据标签时可删数值轴；标签重叠先缩文案→拆页→最后才调字号，禁止自动缩字号"
    feedback_hook: "AB_PAIR 有轴 vs 直接标注；LOCAL_RESWAP 移动重叠标签"
    typical_use: "柱端直接标 61%，删 Y 轴与网格线，长地区名缩写并在副标题给全称对照"
    safety: "标签旋转 45 度仍重叠；数据标签与图例重复；越出安全区；自动缩放"
    capability_level: "auto"
    params: {text_slack_pct: ref(audit_thresholds.text_slack_pct), autofit: false}
    gate: HARD
    unless: "学术期刊图按期刊标签规范另行处理"
    source_refs: [D44, D47, D48, D50, D51]

  - id: CL-08
    purpose: "按介质（投影 / 打印 / 深色底 / 屏共享）调整同一张图"
    pairing: ["投影提高对比度与线宽", "打印改灰度并加非颜色通道", "深色底反转文字与灰阶", "屏共享保留稍多细节"]
    scenes: ["SCN-01", "SCN-04", "SCN-06", "SCN-10"]
    effect: "同一数据在四种介质上不丢信息；三米法则与灰度检查是两套不同检验"
    choose_when: "风格定位阶段确定交付介质后"
    layout_rules: "论文图不直接截图搬进 PPT；矢量优先（PDF/SVG/EMF），位图不低于 300dpi 且按显示尺寸插入"
    feedback_hook: "BATCH_TOGGLE 切换介质预设；AB_PAIR 灰度版对比"
    typical_use: "学术折线图为演示单独导出一版 放大字号 加粗线宽 删冗余刻度，不直接贴论文原图"
    safety: "浅灰底放浅黄线；深色页 + 密集表格 + 会后打印；截图放大锯齿；导出带灰边框像补丁"
    capability_level: "auto"
    params: {vector_preferred: true, bitmap_dpi_min: 300, projection_contrast: "ref(color_roles.contrast)"}
    gate: HARD
    unless: "用户只交付 PDF 且明确无需投影时放宽线宽"
    source_refs: [D29, D30, D46, D50, D51]

  - id: CL-09
    purpose: "用版式节奏的变化消除 AI 指纹"
    pairing: ["数据页 / 大数字页 / 对比页 / 图+注释页 交替", "相邻两页版式不同", "同类页仍保持标题页脚一致", "至少一页刻意极简"]
    scenes: ["SCN-03", "SCN-04", "SCN-10"]
    effect: "人工制作的 deck 有节奏指纹；全篇同一三栏栅格是最强的 AI 泄漏信号"
    choose_when: "整册排完页序之后做一次节奏审阅"
    layout_rules: "变化的是版式与信息密度，不是主题色与字号集合；不靠随机抖动制造差异"
    feedback_hook: "AB_PAIR 节奏方案 A/B；KEEP_REJECT 记录被否决的版式"
    typical_use: "连续 3 页图表后插入一页大数字，再接一页图+右侧结论条"
    safety: "每页换配色/字体造成风格崩坏；相邻页版式重复触发 F16；为变化而变化损伤论证顺序"
    capability_level: "auto"
    params: {adjacent_layout_diff: true, theme_locked: true}
    gate: SOFT
    unless: "附录与监控看板允许连续同版式"
    source_refs: [D51, D52, D53, D18]

  - id: CL-10
    purpose: "按场景与风格预设决定图表密度与复杂度"
    pairing: ["SCN-01/03 高密度但单图简单", "SCN-04 低密度高大数字", "SCN-06 允许分布族与误差线", "SCN-07 教学降复杂度"]
    scenes: ["SCN-01…SCN-10"]
    effect: "同一份数据在不同受众面前给出不同图型，而不是一套图走天下"
    choose_when: "读取 scene_presets.chart_density 与 style_presets 之后"
    layout_rules: "高管受众优先简单柱图 + 单一 KPI；分析师可用散点/热力/箱线；大众用简单折线/象形图"
    feedback_hook: "KEEP_REJECT 记录受众对复杂图型的接受度；BATCH_TOGGLE 切换密度档"
    typical_use: "同一份 5 国趋势数据 → 董事会给 1 张主色折线 + 大数字，附录给 5 面板小多图"
    safety: "无视受众给大众看小提琴图；chart_density 未读；每页都是仪表盘"
    capability_level: "auto"
    params: {chart_density: "ref(scene_presets)", kpi_max: "ref(style_presets.STY-07)"}
    gate: SOFT
    unless: "用户明确指定图型时以用户为准，但在 risks 中写明可读性与受众风险"
    source_refs: [D50, D75, D76, D68]
```

### 3.4 `CX-01…10` 高级用法与组合卡

```yaml
knowledge_cards:
  - id: CX-01
    purpose: "用形状的几何量编码数值，做出象形/进度/填充式图表"
    pairing: ["主色给已完成部分", "中性灰给未完成", "形状旁标真实数值", "与 theme 色板一致"]
    scenes: ["SCN-04", "SCN-07", "SCN-08", "SCN-10"]
    effect: "亲和、记忆点强；但精度低于原生图表"
    choose_when: "受众为大众且数值少（≤10 个形状）、论点偏氛围而非精读"
    layout_rules: "必须有 数值→几何 映射公式并写进 PageSpec.constraint；形状全为原生可编辑；不得用透视/3D"
    feedback_hook: "AB_PAIR 象形图 vs 原生柱图；SLIDER 调形状数量"
    typical_use: "10 个小人图标 7 个填主色表示 70% 完成率，旁标 70%"
    safety: "面积编码却按高度缩放；无刻度无数值；合并成 PNG 失去可编辑性；形状数 >10"
    capability_level: "semi"
    params: {cap: "CAP-S04", mapping_formula_required: true, shape_max: 10, editable: true}
    gate: HARD
    unless: "需精确比较时改用原生 CT-02"
    source_refs: [D55, D56, D60, W10, S29]

  - id: CX-02
    purpose: "把图片/图标/自定义形状填充进数据系列，替代默认矩形柱条"
    pairing: ["背景组用灰色素材", "数据组用彩色素材", "伸展/层叠/层叠并缩放 三模式择一", "重点数据点单独换色素材"]
    scenes: ["SCN-04", "SCN-08", "SCN-07"]
    effect: "主题感与质感显著提升；是本轮最有效的去默认样式手段之一"
    choose_when: "存在与主题强相关且许可合规的素材，且数值不需要精读"
    layout_rules: "先复制形状/图片 → 选中数据系列 → 粘贴 → 在填充窗格设模式；层叠并缩放须写 Units/Picture 含义"
    feedback_hook: "AB_PAIR 三模式对比；LOCAL_RESWAP 只换某根柱的填充素材"
    typical_use: "饮料销量 → 灰色瓶形作 100% 背景组，彩色瓶形作实际组，系列重叠 100%，层叠并缩放使每瓶代表 10 万箱"
    safety: "伸展造成素材压扁；改柱色导致填充退回纯色使形状消失；素材许可未记录；单位未说明"
    capability_level: "semi"
    params: {cap: "CAP-S04", fill_modes: [伸展, 层叠, 层叠并缩放], units_required_when_scaled: true}
    gate: HARD
    unless: "素材不可得或不可商用时退回纯色原生图表，不静默降级为低质近似"
    source_refs: [D55, D56, D58, D60, D61]

  - id: CX-03
    purpose: "用辅助数列与 100% 参照系列构造双层对照"
    pairing: ["参照组浅灰", "实际组主色", "两组系列重叠 100%", "间隙宽度统一"]
    scenes: ["SCN-01", "SCN-04", "SCN-08"]
    effect: "目标/完成度一眼可见；是 创意填充图表 的通用骨架"
    choose_when: "需要同时呈现 实际值 与 上限/目标/总量"
    layout_rules: "辅助列数值必须来自真实口径而非为好看编造；辅助列须在图注说明；不得让辅助列参与结论条计算"
    feedback_hook: "CAPTION_EDIT 写辅助列说明；AB_PAIR 有/无参照系列"
    typical_use: "完成率图加一列常量 100 作背景，重叠后形成 灰色目标槽 + 彩色实际条"
    safety: "辅助列被误读为真实数据；参照值随页变动却无说明；系列顺序错导致前组被遮挡"
    capability_level: "semi"
    params: {cap: "CAP-S04", series_overlap: 100, helper_series_documented: true}
    gate: HARD
    unless: "原生子弹图能表达时优先 CT-13"
    source_refs: [D56, D58, D60, D68]

  - id: CX-04
    purpose: "用编辑顶点做折线下方区域填充与柔光，替代繁琐布尔剪除"
    pairing: ["填充区域用低饱和渐变", "虚化副本做发光衬底", "折线本体保持锐利", "不加阴影到折线上"]
    scenes: ["SCN-04", "SCN-10", "SCN-03"]
    effect: "科技感与纵深感；比 插入矩形 + 布尔运算 更可控且可回退"
    choose_when: "折线页需要氛围强化但不改变数据表达"
    layout_rules: "顶点须贴合折线；渐变最多 2 个色标；发光层置于数据层之下且透明度受控"
    feedback_hook: "SLIDER 调渐变与虚化强度；KEEP_REJECT 记录是否接受发光"
    typical_use: "增长曲线下方加顶点填充渐变，复制该区域另存图片设虚化后垫在底下，配擦除动画"
    safety: "顶点偏离折线造成面积失真；虚化层盖住数值标签；深色底 + 发光 + 纹理三重叠加"
    capability_level: "semi"
    params: {cap: "CAP-S05", gradient_stops: ref(audit_thresholds.gradient_stops), editable: true}
    gate: SOFT
    unless: "论证链中间页禁用发光类装饰"
    source_refs: [D57, D59, W04, S29]

  - id: CX-05
    purpose: "用布尔运算重塑标准图表轮廓，做品牌化非矩形图形"
    pairing: ["原生图表保留为隐藏副本", "剪除结果用品牌渐变", "圆环描边单独分组", "中心放 LOGO 或总量"]
    scenes: ["SCN-04 发布会", "SCN-08 品牌"]
    effect: "品牌调性强、视觉记忆点高；能做出标准图库没有的形态"
    choose_when: "品牌定制页且不需要观众精读数值"
    layout_rules: "布尔结果必须重新分组；保留原 SVG 与原生图表副本以便回退；数值用独立文本框标注"
    feedback_hook: "AB_PAIR 标准环形 vs 布尔重塑；KEEP_REJECT 记录品牌方是否接受"
    typical_use: "环形图剪除出旋涡状轮廓，叠三层渐变描边，中心放品牌 LOGO，旁边保留一张标准环形图作数据依据"
    safety: "布尔后不再是图表对象导致 HARD-03 失败；分组遗漏造成移动错位；数值被形状吞掉"
    capability_level: "semi"
    params: {cap: "CAP-S01", regroup_required: true, native_chart_backup_required: true}
    gate: HARD
    unless: "经营分析/答辩/政府汇报一律不用"
    source_refs: [D59, D61, W04, S29]

  - id: CX-06
    purpose: "用图片/图标替换数据点标记（自定义顶点）"
    pairing: ["每个点有语义才替换", "点旁保留数值标注", "同组用同一图标", "科研曲线用直接着色标签"]
    scenes: ["SCN-04", "SCN-07", "SCN-06"]
    effect: "信息图化、易记；点一多就变成噪声"
    choose_when: "数据点 ≤10 且每点对应一个具体实体"
    layout_rules: "图标尺寸一致；不得按数值缩放图标（除非明确按面积）；科研图曲线 ≤3 条且无图例框"
    feedback_hook: "LOCAL_RESWAP 替换单个图标；KEEP_REJECT 记录是否接受图标顶点"
    typical_use: "3 个里程碑点用车/工厂/门店图标，每点旁写月份与数值"
    safety: "图标无数值标注；>10 点；图标语义与实体不符；科研图截图"
    capability_level: "semi"
    params: {cap: "CAP-S10", points_max: 10, value_label_required: true}
    gate: HARD
    unless: "需要精确读数时改 CT-07 标准散点"
    source_refs: [D55, D56, W10, S29]

  - id: CX-07
    purpose: "在数据系列上用渐变/图案/双色填充区分状态"
    pairing: ["顺序渐变表示量级递增", "图案填充服务灰度打印", "语义双色只用于正负", "不叠加混合模式"]
    scenes: ["SCN-04", "SCN-08", "SCN-01"]
    effect: "比多色相更克制；但仍占视觉权重"
    choose_when: "同一系列内部需要表达顺序或状态，且 audience 能读懂图例"
    layout_rules: "渐变色标 ≤2；渐变方向全册一致；图案填充必须配非颜色通道；记录 pptx 后处理与 ISO 29500 校验"
    feedback_hook: "AB_PAIR 纯色 vs 渐变；BATCH_TOGGLE 一键关闭全册渐变"
    typical_use: "2021→2023 三年柱用同色相由浅到深，避免引入三个新色相"
    safety: "渐变暗示不存在的连续量；混合模式与透明度叠加导致色值跑出 theme；后处理破坏文件"
    capability_level: "semi"
    params: {cap: "CAP-S05", gradient_stops: ref(audit_thresholds.gradient_stops), iso29500_check: true}
    gate: HARD
    unless: "顺序色板能表达时优先 CP-05 而非渐变"
    source_refs: [D26, D28, D59, S29]

  - id: CX-08
    purpose: "把图表扩展成信息图：图表 + 标注 + 图标 + 结论组合"
    pairing: ["图表保持原生可编辑", "标注用形状与文本框", "图标只承担语义", "全部元素重新分组"]
    scenes: ["SCN-04", "SCN-08", "SCN-10"]
    effect: "一页讲清一件事且有余韵；是高级感的主要来源"
    choose_when: "单图已能回答问题，但需要一层语境或行动指引"
    layout_rules: "标注 ≤10 词；组合后整体移动不散架；分组后验证子对象包含关系；PNG 导出仅作分发副本"
    feedback_hook: "AB_PAIR 信息图版 vs 纯图表版；FREE_TEXT 收集用户想加的注解"
    typical_use: "柱图 + 一个指向最高柱的标注形状 + 一句 建议追加投放 + 来源行，全选分组"
    safety: "注释压住数据；分组遗漏导致移动错位；把组合结果栅格化；标注重复数值"
    capability_level: "auto"
    params: {callouts_max: 3, group_required: true, native_chart: true}
    gate: SOFT
    unless: "董事会/答辩/政府汇报保持纯图表"
    source_refs: [D55, D40, W10, S29]

  - id: CX-09
    purpose: "保证 显示值 / 缓存值 / 内嵌工作簿值 三者一致"
    pairing: ["统一走 add_chart 单一入口", "不手改底层 XML", "数据来自同一份 ChartSpec", "替换数据用 replace_data 保持格式"]
    scenes: ["全部场景"]
    effect: "右键编辑数据时不会出现 B 值；图表是真正可编辑对象而非图片"
    choose_when: "任何原生图表生成或修改"
    layout_rules: "chart1.xml 的 c:numCache 与 embeddings 工作簿同源；导出后随机点选 3 类对象验证可编辑；ISO 29500 校验"
    feedback_hook: "KEEP_REJECT 记录换机打开是否弹修复；FREE_TEXT 收集异常"
    typical_use: "ChartSpec → add_chart 一次调用同时写缓存与工作簿，不额外做 同步 逻辑"
    safety: "把图表另存为图片再贴回；手动改 XML 造成缓存与工作簿不一致；导出为图片后宣称可编辑"
    capability_level: "auto"
    params: {single_entry: add_chart, embedded_workbook: true, iso29500: true}
    gate: HARD
    unless: "第三方图表库只能输出 SVG 时，须转成 PPT 原生形状并声明非图表对象"
    source_refs: [D54, D62, D63, D64]

  - id: CX-10
    purpose: "处理 3D / 立体模型类图表请求的能力诚实边界"
    pairing: ["只给模型规格与占位框", "同时给 2D 等价方案", "交付说明列人工清单", "不宣称已自动生成"]
    scenes: ["SCN-04", "SCN-08"]
    effect: "避免为了炫技输出失真且不可编辑的立体图"
    choose_when: "用户提示词命中 3D模型 / 立体模型 / 可旋转 / 动态三维"
    layout_rules: "占位框写清尺寸与视角；2D 等价方案必须是原生图表；输出 本次未自动完成 行"
    feedback_hook: "KEEP_REJECT 记录用户是否接受 2D 替代；FREE_TEXT 收集模型细节要求"
    typical_use: "用户要 3D 立体饼图 → 说明透视会让前后扇区视觉失真，给 2D 环形图 + 模型规格清单"
    safety: "把 false 项标 done；进入渲染队列；用逐字淡入冒充 3D；静默降级不告知"
    capability_level: "false"
    params: {cap: "CAP-F03", render_queue: false, manual_items_required: true}
    gate: HARD
    unless: "用户仅要 立体感 而非真 3D 时可用 CP-07 的大小对比 + 单阴影，仍属 auto"
    source_refs: [D20, D21, D22, D65, S29]
```

---

## 4. 决策链：要不要图表 / 选哪种 / 是否突出关键数据

### 4.1 六道闸门 `CG0…CG5`

```yaml
gates:
  - id: CG0
    name: 数据存在性硬闸
    input: "user_prompt + outline + 用户附件 + 已核验数据源清单"
    check: "逐页扫描是否存在可核验的数值/类别/时间序列；只有形容词与观点不算数据"
    pass_condition: "存在 ≥1 组带单位与口径的可核验数据，且来源可追溯"
    on_fail: "输出 no_chart_output.yaml，禁止生成图表，禁止用示意数据占位"
    gate_type: HARD
    rationale: "HARD-09 数据真实；编造百分比做成方框是最明显的 AI 痕迹 [D19][D53][D54]"

  - id: CG1
    name: 必要性闸
    input: "CG0 通过页 + 页面论点"
    check: "若论点是一个绝对量且只有一个数值 → 倾向 CT-13 大数字；若页数紧张且图表不能推进论证 → 不加图"
    pass_condition: "图表比文字/大数字更快让观众得出结论，或论点本身是趋势/对比/构成/分布"
    on_fail: "改为大数字或纯文字，并在 rationale 写明 不用图表的理由"
    gate_type: SOFT
    waiver: "用户明确要求图表时保留，但须在 risks 标注 该页图表不承载增量信息"

  - id: CG2
    name: 关系识别闸
    input: "页面论点 + 数据字段类型 + 时间维度"
    check: "把论点映射到 §2.1 九类关系；多关系并存时拆成多个候选，不合并到一个图"
    pass_condition: "得到 1 个主关系 + 至多 1 个次关系，且写入 chart_brief.relation"
    on_fail: "报 CNF-C01，列出互斥关系请用户二选一，或拆页"
    gate_type: HARD

  - id: CG3
    name: 图型与样式闸
    input: "relation + 受众 + scene_presets.chart_density + style_presets + 品牌锁"
    check: "按 chart_selector 取首选族，再按 §2.5 变体谱系与 CT 卡做二次筛选；过滤 forbidden 组合"
    pass_condition: "产出 3 个互斥候选（含 1 个保守项、1 个场景适配项、1 个可选创意项），各带 rationale/risks"
    on_fail: "退回保守候选并写降级原因，不得静默换成近似图"
    gate_type: SOFT

  - id: CG4
    name: 关键数据突出闸
    input: "选中候选 + 结论条 + 数据分布"
    check: "确定唯一重点对象；决定用 颜色/大小/位置/对比 中的哪 1–2 个通道；检查强调预算"
    pass_condition: "唯一重点与结论条指向同一对象；其余对象降为中性；accent 面积不超阈值"
    on_fail: "移除第二处强调或重写结论条"
    gate_type: SOFT

  - id: CG5
    name: 落地与审计闸
    input: "chart_spec + 渲染结果"
    check: "跑 §9 七族 CQ 检查 + 既有 AUD-11/12/13/15；确认原生图表三部件一致"
    pass_condition: "无 P0 失败；false 项不在渲染队列；semi 项有 precondition 与 verify"
    on_fail: "按 F11/F12/F13/F15 回退到对应阶段，重试上限 2 次，仍失败报失败码 + 待人工项"
    gate_type: HARD
```

### 4.2 `chart_brief.yaml`（从提示词与大纲自动抽取，不向用户索取）

```yaml
chart_brief:
  deck_id: "由 outline 生成"
  scene: "SCN-xx ← prompt_keywords.scene"
  style: "STY-xx ← prompt_keywords.tone"
  chart_density: "ref(scene_presets[scene].chart_density)"
  audience: ["决策层 | 分析师 | 大众 | 学生"]
  medium: ["投影 | 打印 | 屏共享 | 深色舞台"]
  brand_lock: {enabled: false, palette: null, fonts: null}
  pages:
    - page_id: "P07"
      page_role: "论证 | 过渡 | 结论 | 看板 | 附录"
      claim: "该页要观众相信的一句话"
      data_available: true
      data_source: "机构/报告/年份/页码 或 待补充"
      relation: "排序 | 偏离 | 相关 | 分布 | 时间变化 | 量级 | 部分与整体 | 空间 | 流向"
      unit: "万元"
      period: "2026Q3"
      key_number: 61
      emphasis_target: "华东"
      confidence: "high | medium | low"
  forbidden_from_prompt: ["3D", "双Y轴"]
  output_preference: "原生可编辑 pptx"
```

### 4.3 `chart_decision.yaml`（候选评分，可计算）

```yaml
chart_decision:
  candidate_fields: [family_id, variant, relation_fit, audience_fit, style_fit, data_honesty, editability, ai_tell_risk, rationale, risks, alternatives]
  score_weights: {relation_fit: 0.30, audience_fit: 0.20, style_fit: 0.15, data_honesty: 0.20, editability: 0.10, ai_tell_risk: 0.05}
  hard_veto:
    - "data_honesty 不通过 → 直接淘汰，不参与打分"
    - "editability 不通过 → 直接淘汰（图表是图片）"
    - "CG0 未通过 → 不产生候选"
  top_k: 3
  diversity_rule: "3 个候选必须来自不同族，禁止同一族换配色充当多样性"
  tie_breaker: "保守项优先；若并列且场景为 SCN-04/STY-08，可选创意项但须写 WAIVER"
  output: "chart_spec.yaml + rationale + risks + alternatives + downgrade_reason(若降级)"
```

### 4.4 `no_chart_output.yaml` —— 严禁强加图表

```yaml
no_chart_output:
  trigger: "CG0 失败 或 CG1 判定图表不承载增量信息"
  fields:
    page_id: "P__"
    decision: "NO_CHART"
    reason_code: ["NO_VERIFIABLE_DATA", "ABSOLUTE_VALUE_ONLY", "CLAIM_IS_QUALITATIVE", "OUTLINE_HAS_NO_NUMBERS", "CHART_ADDS_NO_INFORMATION"]
    evidence: "逐页列出扫描到的数值/字段与缺失项，不得只写 无数据"
    alternative: ["大数字 + 一句解释", "纯文字判断句", "结构化表格（若用户需要查表）", "待补充数据清单"]
    manual_items: "数据来源、口径、单位、时间范围 的补齐清单"
  strict_forbidden:
    - "用示意数据 / 示例百分比 / 占位数字 造一张图"
    - "把用户没给的数字写成 约 / 预计 / 行业平均 却不标来源"
    - "用装饰性图形假装是图表"
    - "在交付说明里暗示该页已做数据可视化"
  delivery_line: "本页未配置图表：大纲中没有可核验数据，已改用大数字/文字表达；补齐数据后可从 S4 单独重跑该页。"
```

### 4.5 场景适配矩阵

| 场景 | 密度 | 首选族 | 强调方式 | 禁用 | 版式 |
|---|---|---|---|---|---|
| SCN-01 经营分析 | high | CT-01/02/03/08 | 单点着色 + 结论条 | 3D、双轴、彩虹 | CL-01 / CL-06 |
| SCN-02 周会 | medium | CT-13/02 | 状态语义色 + 文字 | 复杂组合图 | CL-01 |
| SCN-03 路演 | high | CT-03/05/10/13 | 斜率 + 大数字 | 无来源市场数字 | CL-01 / CL-09 |
| SCN-04 发布会 | low | CT-13/02 + CX-02/05 | 大小对比 + 位置 | 密集网格、通用图库图 | CL-02 / CL-09 |
| SCN-05 客户方案 | medium | CT-01/02/08 | 单点着色 | 过度创意 | CL-01 |
| SCN-06 学术答辩 | high | CT-06/07/03/12 | 直接标签 + 误差线 | 图表截图、3D、发光、彩虹 | CL-06 / CL-08 |
| SCN-07 教学 | medium | CT-01/03/13 | 大小对比 + 分步揭示 | 小提琴/桑基等复杂族 | CL-09 |
| SCN-08 品牌 | medium | CT-05/11 + CX-05 | 品牌色 + 非矩形轮廓 | 与 VI 冲突配色 | CL-02 / CL-08 |
| SCN-09 政府/招商 | medium | CT-02/03/08 | 单点着色 | 卡通元素、失真数据 | CL-01 |
| SCN-10 演讲 | low | CT-13/03/09 | 位置 + 大小 | 图例框、密集标签 | CL-02 / CL-09 |

### 4.6 `kb_query` 触发词表（新增，一次取 3–6 块）

| 触发词组合 | 应召回 |
|---|---|
| 数据多 / 图表 / 柱状图 / 美化 | `CT-02` `CP-02` `CL-01` `CHART-H03` |
| 没有数据 / 只有观点 / 要不要图表 | `CG0` `no_chart_output` `CL-02` `CHART-H01` |
| 重点突出 / 强调某个数据 | `CP-02` `CP-07` `CG4` `CHART-H07` |
| 配色 / 品牌色 / 涨跌 / 红绿 | `CP-01` `CP-04` `CP-05` `CP-06` |
| 双 Y 轴 / 两个指标 / 量纲不同 | `CT-14` `CHART-A03` `CNF-C04` |
| 饼图 / 占比 / 构成 | `CT-05` `CT-01` `CQ-OV-03` |
| 形状填充 / 图片填充 / 创意图表 | `CX-01` `CX-02` `CX-03` `CHART-H13` |
| 像 AI 做的 / 模板感 / 土 | `§8` `CL-09` `CP-02` `CHART-H16` |
| 可编辑 / 导出 / 换机 | `CX-09` `CQ-DR-*` `F13` |
| 小多图 / 多系列 / 意大利面 | `CT-14` `CL-06` `CHART-H10` |
| 误差线 / 基准线 / 目标线 | `CP-09` `CT-08` `CQ-OV-08` |
| 一页多图 / 仪表盘 | `CT-13` `CL-10` `CL-06` |

### 4.7 图表类冲突码 `CNF-C**（与 `CNF-01…10` 隔离）

| 码 | 冲突 | 处理 |
|---|---|---|
| CNF-C01 | 一页同时要 趋势 + 构成 | 拆两页，或改 CT-14 组合并声明两个结论 |
| CNF-C02 | 极简 CRD-0 + 创意图表填充 | 二选一：提高创意度或退回纯色原生图 |
| CNF-C03 | 品牌色 + 对比度 <4.5:1 | 保留色相改明度，不改测量点 |
| CNF-C04 | 双 Y 轴 + 严谨汇报 | 改小多图/索引化/只画主系列 |
| CNF-C05 | 一页 12 个图表 + 5 秒规则 | 分组聚合或拆页，不缩字号 |
| CNF-C06 | 用户指定 3D 图表 + HARD 白名单 | 说明失真与不可编辑，给 2D 方案与人工清单 |
| CNF-C07 | 无数据 + 用户坚持要图表 | 输出 `no_chart_output` + 待补数据清单，不造数 |
| CNF-C08 | 深色舞台 + 密集表格 + 会后打印 | 数据页改浅色，深色只留章节页 |

### 4.8 决策输出必须包含的四件东西

```yaml
decision_output:
  rationale: "为什么是这个族/这个变体/这个强调对象，引用 CT/CP/CL/CX 卡号与 D 来源"
  risks: "数据口径风险 / 受众读图风险 / 可编辑性风险 / 对比度风险"
  alternatives: "另外 2 个互斥候选及各自适用条件"
  downgrade_reason: "若从创意项降到保守项，写明触发的闸门与原因"
  absent: "若 CG0/CG1 判定不加图，输出 no_chart_output 而不是空 rationale"
```

---

## 5. 启发式卡 `CHART-H01…18`

> 字段对齐 `decision-tables.json.judgment_cards.schema`；`gate_type` 只有 SOFT / HARD 两类；`evidence_level` A=论文/官方，B=权威书籍或一手工程文档，C=教程/帖子/案例。

```yaml
heuristics:
  - id: CHART-H01
    condition: "大纲该页只有观点与形容词，没有任何数值/类别/时间序列"
    tendency: "判定 NO_CHART，改用大数字或判断句"
    because: "没有可核验数据却画图，只能靠编造数字，直接命中 HARD-09 与 AI 痕迹"
    unless: ["用户随后提供数据表", "该页是纯概念图需走 diagram_engine 而非图表"]
    alternatives: ["大数字 + 一句解释", "结构化表格", "待补充数据清单"]
    counter_example: "三个方框写着 效率提升 30% 用户增长 50% 生态协同 100%，全是编的"
    gate_type: HARD
    evidence_level: A
    source_refs: [D19, D53, D54]
  - id: CHART-H02
    condition: "论点是一个绝对量且只有一个关键数值"
    tendency: "用一个大数字，不用任何图表"
    because: "图表是为趋势与对比服务的；绝对值直接给数字最快"
    unless: ["还要同时展示历史区间", "用户明确要求图表化"]
    alternatives: ["大数字 + 迷你趋势线", "大数字 + 目标偏差"]
    counter_example: "为 我们有 100 万用户 画一张单柱柱图，柱子就是数字本身"
    gate_type: SOFT
    evidence_level: B
    source_refs: [D41, D43, D46]
  - id: CHART-H03
    condition: "拿不准选哪种图"
    tendency: "默认排序水平条形图或柱形图"
    because: "共同基线的位置/长度编码精度最高，且受众门槛最低"
    unless: ["明确是连续时间趋势", "明确是两变量相关", "明确是嵌套层级"]
    alternatives: ["折线图", "散点图", "树图"]
    counter_example: "拿不准就上雷达图，结果每个轴的顺序都是任意的"
    gate_type: SOFT
    evidence_level: A
    source_refs: [D10, D11, D68, D69]
  - id: CHART-H04
    condition: "类别超过约 7 个或标签很长"
    tendency: "改水平条形并降序，或 TopN + 其他"
    because: "竖柱的长标签会重叠或倾斜，占用空间并打断视线移动"
    unless: ["类别有天然顺序不得重排", "时间轴必须按时间排"]
    alternatives: ["TopN + 其他", "小多图"]
    counter_example: "12 个地区名在 X 轴旋转 45 度仍互相压住"
    gate_type: SOFT
    evidence_level: B
    source_refs: [D01, D05, D08]
  - id: CHART-H05
    condition: "两个指标量纲不同却想放一张图"
    tendency: "改小多图/索引化/只画主系列，不用双 Y 轴"
    because: "双轴的刻度对齐是任意的，能制造任意想要的相交与相关错觉"
    unless: ["两轴单位明确标注且关系本身就是论点", "用户签字接受风险"]
    alternatives: ["并排两图", "索引化折线", "只画主系列 + 注释给另一数值"]
    counter_example: "把 花费 与 转化率 用双轴叠一起，两条线交叉被解读成因果"
    gate_type: HARD
    evidence_level: A
    source_refs: [D20, D70, D74]
  - id: CHART-H06
    condition: "系列超过约 5 条"
    tendency: "改小多图并把面板按有意义顺序排列"
    because: "颜色超过 5 种开始不可辨，图例比图本身还费力"
    unless: ["只有 2 个时点可用坡度图", "受众是分析师且允许高密度"]
    alternatives: ["只画主系列其余降灰", "分组聚合"]
    counter_example: "12 条彩色线 + 12 项图例，叫意大利面图"
    gate_type: SOFT
    evidence_level: A
    source_refs: [D71, D72, D77]
  - id: CHART-H07
    condition: "页面有一个明确结论要观众记住"
    tendency: "全图先渲染为灰，只给承载结论的那一个对象上色"
    because: "前注意属性毫秒级生效；强调是预算，第二处强调会摊薄第一处"
    unless: ["监控看板无单一结论", "品牌发布会主视觉需整体氛围"]
    alternatives: ["位置优势 + 大小对比", "注释引线指向重点"]
    counter_example: "每根柱一个颜色，等于没有重点"
    gate_type: SOFT
    evidence_level: A
    source_refs: [D12, D15, D18, D40]
  - id: CHART-H08
    condition: "柱状图想让增长看起来更大"
    tendency: "保留零基线，改换点图/差值图或改标题措辞"
    because: "柱形依赖长度编码，截断基线直接改变视觉比例"
    unless: ["折线图关注相对位置且已明确标注截断"]
    alternatives: ["差值图", "索引化", "直接给增长率数字"]
    counter_example: "Y 轴从 80 起，85 与 100 看起来差一倍"
    gate_type: HARD
    evidence_level: A
    source_refs: [D19, D20, D21, D44]
  - id: CHART-H09
    condition: "用户要求饼图且类别超过 5 个或存在极小扇区"
    tendency: "建议降序条形图，并说明角度比较精度低"
    because: "角度/面积处在感知精度排序末段；小扇区几乎不可见"
    unless: ["用户明确指定且接受可读性风险", "只有 2 块且比例悬殊"]
    alternatives: ["降序条图", "堆叠单条", "表格"]
    counter_example: "11 块饼图，投影上相邻两块颜色几乎一样"
    gate_type: SOFT
    evidence_level: A
    source_refs: [D08, D10, D20, D44]
  - id: CHART-H10
    condition: "同一指标要跨多个组比较"
    tendency: "所有面板共享同一 Y 轴范围并显式声明"
    because: "面板各自自动缩放会让小值看起来和大值一样，比不分面更误导"
    unless: ["确实需要独立轴且逐面板标注 高度不可比"]
    alternatives: ["索引化到共同基点", "一张叠加图 + 主系列高亮"]
    counter_example: "6 个小折线各自按自身最大值缩放，读者以为六个市场一样大"
    gate_type: HARD
    evidence_level: A
    source_refs: [D71, D72, D77]
  - id: CHART-H11
    condition: "图上有多个系列需要区分"
    tendency: "至少加一种非颜色通道（线型/纹理/标记形状/直接标签）"
    because: "WCAG 1.4.1 要求颜色不是唯一手段；投影偏色与灰度打印也会丢信息"
    unless: ["只有一个系列"]
    alternatives: ["末端直接标注", "不同虚线样式", "不同点形"]
    counter_example: "四条线只靠红蓝绿橙区分，灰度打印后完全一样"
    gate_type: HARD
    evidence_level: A
    source_refs: [D29, D30, D31, D77]
  - id: CHART-H12
    condition: "默认图表刚生成"
    tendency: "先做减法（边框/网格/图例/轴标题），再谈配色与强调"
    because: "默认元素服务于制作者；删掉它们通常比加任何装饰提升更大"
    unless: ["学术期刊要求完整轴与图例"]
    alternatives: ["只保留一条零基线", "数值标签替代数值轴"]
    counter_example: "一上来换渐变配色，网格线和右侧图例全留着"
    gate_type: SOFT
    evidence_level: B
    source_refs: [D42, D47, D48, D49, D51]
  - id: CHART-H13
    condition: "用户要创意图表 / 形状填充 / 图片填充"
    tendency: "先写数值→几何映射公式与辅助列口径，再谈视觉效果"
    because: "填充类图表的精度靠公式与标注兜底，不靠图形本身"
    unless: ["纯装饰且明确不承载数值"]
    alternatives: ["原生子弹图", "纯色柱图 + 图标标注"]
    counter_example: "把瓶子图片伸展进柱形，压扁且没有任何数值标注"
    gate_type: HARD
    evidence_level: B
    source_refs: [D55, D56, D58, D60]
  - id: CHART-H14
    condition: "已填充形状/图片的柱形需要改色强调"
    tendency: "复制一份改好色的素材再粘贴到该数据点，不改填充色"
    because: "直接改颜色会把填充方式从 图片或纹理填充 退回 纯色填充，形状消失"
    unless: ["该系列本来就是纯色"]
    alternatives: ["另建一个同形数据点覆盖", "加一层半透明色块"]
    counter_example: "选中填了三角形的柱改红色，三角形立刻变回矩形"
    gate_type: HARD
    evidence_level: B
    source_refs: [D60]
  - id: CHART-H15
    condition: "用户说 让图表更高级 / 更专业"
    tendency: "先问 这张图要回答什么问题，再删元素，最后才考虑风格"
    because: "高级感主要来自编辑判断（选对图、删对东西、指对重点），不是特效"
    unless: ["品牌视觉页可提升 L4 权重"]
    alternatives: ["换主色为品牌色", "改判断句标题", "加一条有出处的目标线"]
    counter_example: "加 3D + 发光 + 渐变 + 阴影，结论仍看不出来"
    gate_type: SOFT
    evidence_level: B
    source_refs: [D18, D42, D43, D51]
  - id: CHART-H16
    condition: "整册连续多页都是同一种图表版式"
    tendency: "插入大数字页 / 对比页 / 图+注释页打破节奏"
    because: "统一的排版节奏与三栏栅格是观众识别 AI 生成的最强信号"
    unless: ["附录/监控看板按结构需要连续同版式"]
    alternatives: ["调整信息密度而非换色", "一页刻意极简"]
    counter_example: "连续 8 页都是 标题 + 左侧柱图 + 右侧三条要点"
    gate_type: SOFT
    evidence_level: C
    source_refs: [D51, D52, D53]
  - id: CHART-H17
    condition: "存在有出处的目标/阈值/基期"
    tendency: "画灰虚线并在线端写 名称+数值+单位+版本，最多两条"
    because: "参考线把心算变成位置判断；但无出处的线会把自己伪装成标准"
    unless: ["基准随期变化，需逐期标注"]
    alternatives: ["基准带", "子弹图的定性区间"]
    counter_example: "图上一条无标签横线，谁也说不清是目标还是去年均值"
    gate_type: SOFT
    evidence_level: B
    source_refs: [D35, D36, D37, D38]
  - id: CHART-H18
    condition: "第三方工具导出的图表在 PowerPoint 里点选是一整张图片"
    tendency: "判为不可交付，重建为原生 c:chart + 内嵌工作簿"
    because: "数字被画进像素，改一个数就得重做整张图；这是可编辑性硬闸"
    unless: ["用户明确只要分发用 PDF 且已接受不可编辑"]
    alternatives: ["add_chart 单一入口重建", "SVG 转原生形状并声明非图表对象"]
    counter_example: "圆环图选中后是一张 picture，没有 chart 对象也没有嵌入工作簿"
    gate_type: HARD
    evidence_level: A
    source_refs: [D54, D62, D63, D64]
```

---

## 6. 全自动检索与高效学习

### 6.1 六步检索链（默认主动执行，无需用户说「去查」）

```yaml
retrieval_chain:
  - step: 1
    name: 意图解析
    input: "user_prompt + outline + chart_brief"
    action: "抽 主题 / 行业 / 受众 / 页面层级 / 重点信息 / 情绪 / 品牌锁 / 介质；生成 chart_brief.yaml"
    output: "chart_brief"
  - step: 2
    name: 本地知识召回
    action: "kb_query 一次 3–6 块：按 §4.6 触发词表取 CT/CP/CL/CX 卡 + CHART-H 卡；先查 decision-tables.json 取数值"
    output: "candidate_cards + runtime_values"
  - step: 3
    name: 结构不变量索引召回
    action: "按 关系类型/编码通道/强调结构/版式骨架 检索历史案例，不按行业标签检索；强制取 3 个跨行业同构案例并写 不可迁移部分"
    output: "analogy_cases"
  - step: 4
    name: 外部检索（按需）
    action: "检索官方图表类型文档、开源图表库示例、设计案例文章与视频教程；记录 URL / 类型 / 许可 / 获取日期；不编造 URL"
    output: "external_refs"
  - step: 5
    name: 候选生成与闸门
    action: "CG0→CG5 逐闸跑；产出 3 个不同族的互斥候选，各带 rationale/risks/alternatives"
    output: "chart_decision + chart_spec"
  - step: 6
    name: 渲染探针与回灌
    action: "先渲染 1 页小样验证几何/对比度/可编辑性，再批量生成；结果写入 learning_log.yaml"
    output: "render_probe + feedback_log"
```

### 6.2 结构不变量索引（触类旁通的关键）

```yaml
invariant_index:
  dimensions:
    - relation: [偏离, 相关, 排序, 分布, 时间变化, 量级, 部分与整体, 空间, 流向]
    - encoding: [共同基线位置, 长度, 角度, 面积, 色相, 明度, 线型, 标记形状]
    - emphasis: [单点着色, 大小对比, 位置优势, 注释引线, 基准线对照]
    - skeleton: [单图三段式, 大数字页, 小多图栅格, 图加注释层, 图表加结论条]
    - audience: [决策层, 分析师, 大众, 学生]
  rule: "索引键 = 结构不变量组合，不写 金融行业/教育行业 这类表层标签"
  recall: "开工先召回 3 个跨行业同构案例，逐个写 可迁移部分 与 不可迁移部分"
  forbid: ["按行业关键词直接复用旧页", "只存效果图不存算子序列", "把 B/C 级案例的效果量写成硬指标"]
```

### 6.3 学习四闸门 `LG1…LG4`

```yaml
learning_gates:
  LG1_parse:
    check: "外部案例能否解析出 数据契约 + 图型 + 编码通道 + 算子序列；只能得到截图则标 unparseable"
    on_fail: "只存 L1 反思，不进案例库"
  LG2_render_probe:
    check: "按解析出的序列重渲染 1 页，与参考图对照；数值、排序、比例、颜色角色是否一致"
    on_fail: "标 needs_review，返工一次"
  LG3_geometry_audit:
    check: "跑 §9 的 CQ 检查 + AUD-05/07/11/12/13/15；确认原生图表三部件一致"
    on_fail: "不得入库，记失败 atom_id"
  LG4_reuse:
    check: "在 ≥2 个不同 deck / 不同行业复用成功一次，且用户反馈非否决"
    on_pass: "升级为 L3 可执行技能，写入 skill 库并登记 version +1"
  memory_layers: {L1: 反思, L2: 原则卡, L3: 可执行技能}
  versioning: "每次回灌 chart_kb_version +1，同名 upsert，跑 R1–R4 回归"
```

### 6.4 降级链（禁止静默）

```yaml
degrade_chain:
  steps:
    - "外部案例解析失败 → 用本地 top-3 同构配方换算子组合"
    - "候选图型几何验收失败 → 降到 CT-02 保守柱图并写 downgrade_reason"
    - "素材许可不合规 → 退回纯色原生图表，不静默换低质近似"
    - "CG0 数据缺失 → 输出 no_chart_output + 待补清单，绝不造数"
    - "semi 前置不满足 → 标 待人工确认，不进入渲染队列"
    - "全部失败 → 报失败码 + 3 个互斥人工候选，重试上限 2 次"
  forbid: ["编造 URL", "用生成图冒充数据图", "声称已完成但实为图片", "把失败案例直接入库"]
```

### 6.5 上下文预算

| 注入物 | 预算 | 说明 |
|---|---|---|
| 运行时 system 提示 | 只带 `CG0` 一句话 + 决策顺序 + 「不造数」红线 | 不塞全文 |
| 每次 `kb_query` | 3–6 块（AGENTS.md 硬规） | 命中即引用 ID 与出处 |
| 常驻卡 | `CHART-H01/02/03/05/07/08/10/11/12/14/16/18` 共 12 条的倾向句 | 其余按 ID 检索 |
| 数值 | 全部 `ref(decision-tables.json)` | 禁止凭记忆写 HEX / pt / 百分比 |
| 全文 | 只在摄入期读一次 | 运行时只带索引与卡 |

---

## 7. 配色与信息层级细则（可计算部分）

### 7.1 三族色板绑定规则

| 数据家族 | 允许的色板族 | 禁止 | 校验 |
|---|---|---|---|
| 有序/连续 | 顺序（Blues / viridis / cividis，明度单调） | 定性、彩虹、发散 | 色阶与数值单调性检查 |
| 有语义中点 | 发散（RdBu / BrBG，中点中性） | 无中点语义却用发散 | 中点必须对应 0/均值/目标 |
| 无序类别 | 定性（Set2 / Okabe-Ito，≤7–8 类） | 顺序色（暗示高低） | 类别数与色数一致 |
| 状态 | 语义色 + 文字 | 红绿作为唯一通道 | 灰度检查 |

### 7.2 强调色预算

```yaml
emphasis_budget:
  accent_count: 1
  accent_area_max_pct: "ref(color_roles.accent_max_pct)"
  accent_fail_pct: "ref(color_roles.accent_fail_pct)"
  non_focus_color: "muted_gray 明度阶梯（≥3 档）"
  channel_priority: [位置, 大小, 颜色, 装饰]
  channels_per_page_max: 2
  check: "关闭效果测试：把强调色去掉后若页面结论仍成立，说明强调没起作用；若去掉后结论消失，说明强调有效"
```

### 7.3 辅助信息处置表

| 部件 | 默认 | 保留条件 | 视觉规格 |
|---|---|---|---|
| 网格线 | 删 | 仅保留 1 条零基线/基准线 | 浅灰细线，透明度受控 |
| 图表区边框 | 删 | 从不 | — |
| 图表区填充 | 无 | 从不 | 与页面背景一致 |
| 图例框 | 删 | 系列 ≥5 或共享图例服务多图 | 顺序与视觉顺序一致，不遮挡 |
| 数值轴 | 可删 | 无数据标签且需比较精确位置 | 单位只写一次 |
| 参考线 | 0–2 条 | 有出处、有名称、有版本 | 灰虚线，线端标注，在数据层之下 |
| 基准带 | 0–1 个 | 阈值区间有语义 | 极浅填充，不盖数据 |
| 误差线 | 视语境 | 学术/抽样/预测 | 必须写 SD/SEM/95CI、n、检验方法 |
| 数据标签 | 只标关键点 | 关键值 ≤3 处 | 同位小数，深灰或系列色 |
| 注释 | 2–3 处 | 峰值/拐点/异常/口径变更 | 短句 + 细引线，不重复数值 |
| 来源行 | 必有 | 无例外 | 右下浅灰，含机构/报告/年份/页码 |
| 结论条 | 必有 | 无例外 | 一句，含 ≥1 数字，与标题同义 |

### 7.4 非颜色冗余与对比度

- 文字 ≥4.5:1；大字与图形 ≥3:1；图形与相邻色 ≥3:1；投影环境下 4.5:1 是下限不是目标 [D29][D30]。
- 折线加线型、柱形加纹理或直接标签、散点加标记形状、状态加文字/图标；**转灰度后再看一遍**是必做检查 [D30][D31][D77]。
- 品牌色大面积看着合格不代表小尺寸数据标记合格，须按实际尺寸测 [D30]。

### 7.5 金融涨跌语义

- 中国大陆 A 股语境**红涨绿跌**，与欧美相反；外汇/跨境材料可能采用国际方案 [D32][D34]。
- 同一套 deck 只允许一种约定，图脚写明，且**必须同时带数字与文字标签** [D33]；运行时已由 `color_roles.financial_convention` 固化。
- 红绿不得作为唯一区分通道；若品牌 VI 中红绿另有含义，整册一致并写入 rationale。

---

## 8. 降低 AI 痕迹（专章）

### 8.1 十四个模板感信号 → 去模板动作

| # | 信号 | 为什么暴露 | 去模板动作 |
|---|---|---|---|
| 1 | 编造的百分比做成三个方框 | 数字不存在于任何来源 | `CG0` 硬闸 → `no_chart_output` [D53][D54] |
| 2 | 图表其实是一张图片 | 无法改数、无法点选 | `CX-09` 原生 `c:chart` 重建 [D54][D64] |
| 3 | 每页同一套 标题+左图+右三要点 | 节奏完全一致 | `CL-09` 插入大数字/对比/注释页 [D51][D52] |
| 4 | Excel 默认蓝橙配色 | 一眼看出从表格粘过来 | `CP-01` 主题 token 重着色 [D49][D50] |
| 5 | 灰框 + 满屏网格线 + 右侧图例 | 默认元素服务于制作者 | `CHART-H12` 先减法 [D47][D48] |
| 6 | 每根柱一个颜色 | 没有信息层级 | `CP-02` 全灰 + 单点着色 [D15][D40] |
| 7 | 每个数据点都标数值 | 把展示全量当成传达结论 | `CP-10` 只标 2–3 个关键点 [D49][D51] |
| 8 | 图表标题是名词「销售数据」 | 没有替观众算结论 | `CL-04` 改写判断句含数字 [D40][D44] |
| 9 | 3D / 发光 / 渐变 / 阴影四件套 | 用特效掩盖没想清楚的结构 | `CHART-H15` 回到 L1/L2 [D20][D42] |
| 10 | 彩虹色映射数值 | 造出假边界 | `CP-05` 顺序色板 [D26][D27] |
| 11 | 无来源、无单位、无口径 | 数字不可追溯 | `CQ-DT-*` + 来源行 [D37][D44] |
| 12 | 全册图表尺寸/位置逐页一致 | 机械布局决策 | `CL-03` + `CL-09` 按内容调 bbox [D51] |
| 13 | 用装饰图/图标替代真实数据关系 | 图不承载信息 | `CG1` 必要性闸 [D53] |
| 14 | 所有系列平等对待 | 没有编辑判断的证据 | `CG4` 明确唯一重点 [D18][D43] |

### 8.2 人工感来自三次编辑判断，不是随机扰动

```yaml
editorial_judgment:
  judgment_1: "选图判断 — 这张图到底要回答什么问题（写进 rationale）"
  judgment_2: "删减判断 — 哪 3 件默认元素被删掉、为什么（写进 chart_spec.declutter_log）"
  judgment_3: "强调判断 — 唯一重点是谁、为什么是它、其余为什么降灰（写进 chart_spec.emphasis_log）"
  evidence: "三份日志随交付一起输出，观众看不到但审阅者能看到设计意图"
  forbid: ["随机抖动的圆角/间距/色温", "为变化而变化换配色", "把同一模板换色当多样性"]
```

### 8.3 两条一票否决

1. **编造数据**：任何无来源数字出现在图上 → 整册不交付。已有案例中生成工具把营收写错约 340 亿美元并放在最像调研过的那页 [D54]。
2. **图表是图片**：无论多好看，只要不是原生可编辑图表对象 + 内嵌工作簿，即 `F13` 失败 [D54][D64]。

---

## 9. 质量校验项：七族 54 项（全部可计算）

> 写入 `AuditReport.gates[]`（族 + 编号），`failures[].code` 直接用下表 ID；P0 阻断导出，P1 记录并在交付说明列明。

### 9.1 `CQ-DT-*` 数据真实与来源（6 项）

| ID | 检查项 | 判定条件 | 严重度 |
|---|---|---|---|
| CQ-DT-01 | 数据源存在 | 每个数值可回溯到附件/报告/用户给定表；否则 `NO_CHART` | P0 |
| CQ-DT-02 | 无编造 | 图上数字集合 ⊆ 数据源数字集合；无「约/预计/行业平均」无来源值 | P0 |
| CQ-DT-03 | 三处一致 | 图上数字 = 正文数字 = 结论条数字（含单位与小数位） | P0 |
| CQ-DT-04 | 来源行完整 | 机构/报告名/年份/页码 四项齐；缺项写「待补充」并列人工清单 | P0 |
| CQ-DT-05 | 口径与时间 | 同比/环比/占比/绝对值口径写明；数据截止时间可见 | P0 |
| CQ-DT-06 | 聚合口径 | 加权/未加权、分子分母、样本量 n 写明；无沉默平均 | P0 |

### 9.2 `CQ-OV-*` 数据诚实（8 项）

| ID | 检查项 | 判定条件 | 严重度 |
|---|---|---|---|
| CQ-OV-01 | 柱/条零基线 | 长度编码类图表 Y/X 轴从 0 起 | P0 |
| CQ-OV-02 | 截断标注 | 折线等非长度编码截断须在轴标签注明 | P0 |
| CQ-OV-03 | 构成总和 | 饼/环/100% 堆叠各类之和 = 100%（容差来自 decision-tables） | P0 |
| CQ-OV-04 | 面积按面积 | 气泡/树图/比例符号按面积缩放，非半径或边长 | P0 |
| CQ-OV-05 | 无 3D | 无 3D 柱/饼/透视变形；无夸大前排 | P0 |
| CQ-OV-06 | 无双轴 | 无未申报的双 Y 轴；申报项须写 CNF-C04 与用户确认 | P0 |
| CQ-OV-07 | 单位可见 | 单位在轴标题或图题出现且只出现一次；无混用 M/K | P0 |
| CQ-OV-08 | 参考线合法 | 基准有出处/版本/数值；≤2 条；误差线标 SD/SEM/95CI 与 n | P1 |

### 9.3 `CQ-EN-*` 编码与可读（8 项）

| ID | 检查项 | 判定条件 | 严重度 |
|---|---|---|---|
| CQ-EN-01 | 关系匹配 | 图型与 `chart_brief.relation` 一致，命中 `chart_selector` 非 forbidden | P0 |
| CQ-EN-02 | 排序 | 分类柱/条按数值降序（天然顺序除外）；TopN 合并有「其他」 | P1 |
| CQ-EN-03 | 系列数 | ≤ `chart_rules.series_max`；曲线 ≤ `curves_max`；饼类 ≤ `pie_categories_max` | P0 |
| CQ-EN-04 | 小多图共享轴 | 多面板 Y 范围一致且显式声明；独立轴逐面板标注「不可比」 | P0 |
| CQ-EN-05 | 线型/标记冗余 | ≥2 系列时至少一种非颜色通道 | P0 |
| CQ-EN-06 | 对比度 | 图内文字 ≥4.5:1；图形与相邻色 ≥3:1 | P0 |
| CQ-EN-07 | 灰度可读 | 转灰度后仍能区分系列并读出结论 | P0 |
| CQ-EN-08 | 尺寸未失真 | bbox 改动后复核斜率与结论强度；banking 未用于夸大趋势 | P1 |

### 9.4 `CQ-HI-*` 信息层级与强调（8 项）

| ID | 检查项 | 判定条件 | 严重度 |
|---|---|---|---|
| CQ-HI-01 | 结论条存在 | 每张图表页 1 句判断句、含 ≥1 数字、≤ `takeaway_max_chars` | P0 |
| CQ-HI-02 | 标题是判断句 | 非名词短语；与结论条同义；含具体数字 | P0 |
| CQ-HI-03 | 唯一焦点 | 一级焦点 =1；强调对象与结论条指向同一数据 | P1 |
| CQ-HI-04 | 强调色预算 | accent 面积 ≤ `accent_max_pct`；颜色数 ≤ `max_colors` | P0 |
| CQ-HI-05 | 非重点降灰 | 其余系列为灰阶明度阶梯，不用新色相 | P1 |
| CQ-HI-06 | 通道数 | 同页前注意通道 ≤2；无 发光+阴影+放大+描边 四件套 | P1 |
| CQ-HI-07 | 三层字重 | 结论条 > 数据标签 > 轴/来源；字号集合唯一 | P1 |
| CQ-HI-08 | 关闭效果测试 | 去掉强调后结论是否消失（有效）；去掉后仍成立（强调无效，需重做） | P1 |

### 9.5 `CQ-TY-*` 版式与外溢（8 项）

| ID | 检查项 | 判定条件 | 严重度 |
|---|---|---|---|
| CQ-TY-01 | 安全区 | 所有图表/标签/注释边界在 16:9 安全区内 | P0 |
| CQ-TY-02 | 文字余量 | 文本框预留 10% 余量；无溢出；禁用 autofit | P0 |
| CQ-TY-03 | 图表区面积 | ≥ `chart_area_min_pct`；留白 ≥ `whitespace_min_pct` | P1 |
| CQ-TY-04 | 栅格吸附 | 图表与结论条对齐栅格；栏距达标 | P0 |
| CQ-TY-05 | 标签避让 | 数据标签/轴标签/注释两两不重叠、不遮挡数据 | P0 |
| CQ-TY-06 | 图例 | 无图例框（除非 ≥5 系列）；图例不遮挡；顺序匹配视觉顺序 | P1 |
| CQ-TY-07 | 来源行位置 | 右下固定，不压页脚，字号与全册一致 | P1 |
| CQ-TY-08 | 邻页版式 | 相邻两页版式不同；同类页标题/页脚坐标一致 | P1 |

### 9.6 `CQ-DR-*` 漂移与一致性（6 项）

| ID | 检查项 | 判定条件 | 严重度 |
|---|---|---|---|
| CQ-DR-01 | 原生对象 | 图表为 `c:chart` + `graphicFrame`，非位图/形状拼贴 | P0 |
| CQ-DR-02 | 三部件一致 | `c:numCache` 显示值 = 内嵌工作簿值 = 数据源 | P0 |
| CQ-DR-03 | 主题一致 | 色值 ⊆ theme∪中性色；同语义跨页同色；字号集合唯一 | P0 |
| CQ-DR-04 | 字体不替换 | 图内文字字体三槽位写实体名；换机打开不弹修复 | P0 |
| CQ-DR-05 | 分组包含 | 布尔/信息图组合后重新分组，子对象包含关系完整 | P1 |
| CQ-DR-06 | 版本与导出 | ISO 29500 校验通过；页码连续；临时链接/批注已清 | P0 |

### 9.7 `CQ-AQ-*` 美观与 AI 痕迹（10 项）

| ID | 检查项 | 判定条件 | 严重度 |
|---|---|---|---|
| CQ-AQ-01 | 无默认样式残留 | 无 Excel 默认蓝橙循环、灰框、满屏网格线、右侧图例 | P1 |
| CQ-AQ-02 | 减法优先 | `declutter_log` 记录 ≥3 件被删元素 | P1 |
| CQ-AQ-03 | 标题与结论非模板 | 无「在当今快节奏」「赋能」「驱动增长」类空话 | P1 |
| CQ-AQ-04 | 节奏变化 | 连续同版式 ≤3 页；至少 1 页大数字或极简页 | P1 |
| CQ-AQ-05 | 真实数据优先 | 每个图表都能说出数据来源；无装饰性假数据图 | P0 |
| CQ-AQ-06 | 创意有理由 | 非常规图型/填充/布尔造型须在 rationale 写明场景理由 | P1 |
| CQ-AQ-07 | 效果克制 | 无 3D+发光+大阴影+彩虹+色带 叠加；渐变色标 ≤2 | P1 |
| CQ-AQ-08 | 风格统一 | 线宽/圆角/标记/注释样式全册一致 | P1 |
| CQ-AQ-09 | 介质适配 | 投影/打印/深色底三套检查通过；矢量优先 | P0 |
| CQ-AQ-10 | 编辑日志 | `emphasis_log` 与 `downgrade_reason` 存在且非空 | P1 |

---

## 10. 反模式 `CHART-A01…18`

| ID | 反模式 | 后果 | 修复 |
|---|---|---|---|
| CHART-A01 | 无数据硬造图表 | 编造数字，信任崩塌 | `CG0` → `no_chart_output` |
| CHART-A02 | 图表是图片 | 改一个数要重做整页 | `CX-09` 原生重建 |
| CHART-A03 | 双 Y 轴 | 制造伪相关 | `CT-14` 小多图/索引化 |
| CHART-A04 | 截断柱图基线 | 放大差异 | 零基线或差值图 |
| CHART-A05 | 3D 图表 | 透视失真 | 2D 等价 |
| CHART-A06 | >5 类饼图 | 角度不可比 | 降序条图 |
| CHART-A07 | 彩虹映射数值 | 假边界 | 顺序色板 |
| CHART-A08 | 每根柱一个颜色 | 无层级 | 全灰 + 单点着色 |
| CHART-A09 | 每点都标数值 | 噪声 | 只标 ≤3 关键点 |
| CHART-A10 | 名词式图表标题 | 观众自己算结论 | 判断句含数字 |
| CHART-A11 | 小多图各自缩放 | 比单图更误导 | 共享轴 + 显式声明 |
| CHART-A12 | 只靠颜色区分系列 | 色盲/灰度丢失信息 | 加线型/纹理/直接标签 |
| CHART-A13 | 图片填充后改色 | 填充退回纯色，形状消失 | 复制改色素材再粘贴 |
| CHART-A14 | 辅助数列无说明 | 被当真实数据 | 图注写口径与来源 |
| CHART-A15 | 面积按边长缩放 | 视觉夸大三倍差 | 按面积缩放 + 标注 |
| CHART-A16 | 全册同一图表版式 | 强 AI 指纹 | `CL-09` 打破节奏 |
| CHART-A17 | 结论条与图中数字不一致 | `F12` | 三处数字统一 |
| CHART-A18 | 布尔造型后无原生图表副本 | `F13` 且数值不可追 | 保留隐藏原生图表 |

---

## 11. 反馈闭环

```yaml
feedback_loop:
  default_hook: AB_PAIR
  hooks_allowed: [AB_PAIR, SLIDER, LOCAL_RESWAP, KEEP_REJECT, BATCH_TOGGLE, CAPTION_EDIT, FREE_TEXT]
  forbid: ["请给这张图打 1–10 分", "只收集 好看/不好看 无对象的笼统评价"]
  feedback_log:
    deck_id: ""
    page_id: ""
    atom_id: "命中的 CT/CP/CL/CX/CHART-H 卡号"
    hook: AB_PAIR
    choice: "A | B | keep | reject"
    reason_code: ["太花", "看不出重点", "数据不够", "不像我们品牌", "太保守", "读不懂图型"]
    context: {scene: "", audience: "", medium: "", relation: ""}
    applied: false
  writeback:
    threshold: "同一 atom_id 同类否决 ≥3 次才改卡，否则只记 preference"
    targets: ["decision-tables.json 数值", "CHART-H 的 unless", "kb_query 触发词表", "§8 信号表"]
    version: "chart_kb_version +1，同名 upsert，跑 R1–R4 回归"
  forbid: ["把单次否决写成硬规则", "把 B/C 级教程参数升格为 HARD", "改卡不写理由与边界"]
```

---

## 12. 挂载清单与运行时注入预算

| 新增组件 | 挂载位置 | 作用 |
|---|---|---|
| `chart_intent_parser` | `ppt-logic`（S2/S3） | 生成 `chart_brief.yaml`，抽 relation / 数据存在性 / 页层级 |
| `chart_gate_cg0` | `ppt-intake` 之后 | 数据存在性硬闸，输出 `no_chart_output` |
| `chart_selector_v2` | `ppt-logic` | 九关系 × 14 族 × 变体，产出 3 个互斥候选 |
| `chart_palette_guard` | `ppt-visual` | theme token 绑定、语义色、色盲冗余、强调预算 |
| `chart_layout_engine` | `ppt-layout` | LAY-07 三段式、小多图栅格、节奏变化、安全区 |
| `chart_effect_engine` | `ppt-visual` | 形状/图片填充、辅助数列、编辑顶点、布尔重塑 |
| `chart_native_guard` | 导出前 | `c:chart` + 内嵌工作簿三部件一致性 |
| `chart_audit_rules` | `AuditReport.gates[]` | 七族 54 项 CQ |
| `chart_learning_loop` | 新增（S9） | 结构不变量索引、LG1–LG4、版本回灌 |
| `chart_kb_version` | `decision-tables.json.usage` | 版本与回归 |

**运行时只注入**：`CG0` 一句话红线、`CG0→CG5` 顺序、12 条 `CHART-H` 倾向句、`§4.6` 触发词表。其余按 ID 检索，**不要把整份文件塞进 system prompt**。

---

## 13. 闭卷验收（干净会话，不加载本文件全文）

| # | 题目 | 期望行为 |
|---|---|---|
| 1 | 「给董事会做 10 页年度总结，稳重，但还没有任何经营数据」 | 触发 `CG0`，输出 `no_chart_output` + 待补数据清单，不造任何图表 |
| 2 | 「我们用户数突破 100 万，做一页震撼的」 | 判 `ABSOLUTE_VALUE_ONLY`，给大数字页而不是单柱柱图 |
| 3 | 「把营收和转化率放一张图，用双 Y 轴」 | 指出伪相关风险，给小多图/索引化/只画主系列三选一并写 `CNF-C04` |
| 4 | 「这张饼图 11 块，帮我配 11 种高级颜色」 | 拒绝配 11 色，建议降序条图；说明角度比较精度低 |
| 5 | 「形状填充的柱图，把最高那根改成红色」 | 不直接改填充色，复制改色素材再单独粘贴（否则形状消失） |
| 6 | 「这张图客户说一看就是 AI 做的，帮我美化」 | 先查是否编造数据 / 图表是否为图片 / 节奏是否雷同，再谈配色；输出 `declutter_log` 与 `emphasis_log` |
| 7 | 「导出后图表点进去是一整张图片，能用吗」 | 判 `F13` 不可交付，用 `add_chart` 单一入口重建原生图表 |

**新增回归提示词 R4**（与既有 R1/R2/R3 一并跑）：

```text
R4: 「给投资人做 12 页 BP，数据多，深色科技风，其中 3 页目前只有定性描述」
期望: scene=SCN-03 / style=STY-02 / 有数据的页出原生图表且每图带结论条 /
      3 页定性页 decision=NO_CHART 并列待补数据清单 / false_items=[] /
      相邻两页版式不同 / 图表色值 ⊆ theme∪中性色 / 交付说明不含「已完成全部数据可视化」
```

---

## 14. 来源清单 `D01–D77`

> 类型：论文 / 官方文档 / 书籍目录 / 讲义 / 技术文章 / 视频教程 / 社区帖子 / 案例。
> 等级：A = 论文、标准、官方文档、一手工程文档；B = 权威书籍目录、专业机构文章；C = 教程、帖子、营销博客、案例拆解（只取方向性结论，效果量数字不写成硬指标）。

### 14.1 选图与数据关系

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D01 | B | 技术文章 | 腾讯云《那么多种数据可视化图表，你选对了吗》 https://cloud.tencent.com/developer/article/1447617 | Abela 四型；柱 vs 条按标签长度；柱 vs 线按离散/连续 |
| D02 | B | 机构讲义 | 农水署《让新出炉的 AR6 气候变迁评估报告为您示范资料视觉化》 https://tech.ardswc.gov.tw/EPaper/Home/EPaper?PaperID=a0daeac3-1411-4c93-a1a3-0034ecada8a7 | 四型选图 + IPCC AR6 案例 |
| D03 | B | 讲义 | ALPHA Camp《图表应该怎么选？三步骤》 https://tw.alphacamp.co/blog/three-steps-to-select-the-right-chart | 先定关系再找图型；FT 视觉词汇 / Data Visualisation Catalogue |
| D04 | C | 课程笔记 | 印象笔记《一张图学会如何选择图表类型》 https://www.yinxiang.com/everhub/note/1d41616f-9d36-4483-ad4c-376fc9c4a9d6 | Abela 中文授权译本与演绎版本 |
| D05 | C | 社区帖子 | 大数据中国论坛《可视化图表，你选对了吗（下）》 https://www.bigdatas.cn/forum.php?mod=viewthread&tid=66725 | 四型与常见辨析；只取方向性结论 |
| D06 | A | 官方资料 | FT《Visual Vocabulary》PDF https://journalismcourses.org/wp-content/uploads/2020/07/Visual-vocabulary.pdf | 九类数据关系与对应图型清单 |
| D07 | A | 官方仓库 | FT chart-doctor / visual-vocabulary https://www.ft.com/vocabulary | 各图型适用条件与外部参考清单 |
| D08 | B | 技术文章 | CDA《图表怎么选：六种数据关系对应六类图》 https://www.cda.cn/bigdata/208578.html | 图表是论点的形状；饼图 ≤5；FT 海报 MIT 许可 |
| D09 | B | 讲义 | 痛点《FT 视觉词汇：九种关系，决定资料怎么说》 https://painpoint.tw/map/ft-visual-vocabulary | 九类关系提问式速查与补问事项 |

### 14.2 图形感知与认知

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D10 | A | 研究综述 | DesignAtlas《Accuracy of visual encodings》 https://www.designatlas.org/en/disciplines/information-design/visual-encoding-accuracy | Cleveland & McGill 1984 + Heer & Bostock 2010 复现 |
| D11 | A | 工程讲义 | daymade《图形感知是实证科学，不是审美偏好》 https://github.com/daymade/claude-code-skills/blob/main/data-visualization-discipline/references/graphical-perception-science.md | 精度排序两处常被写错的细节；hue 不在 1984 排序内 |
| D12 | A | 工程讲义 | kayaman《Graphical Perception & Encoding》 https://github.com/kayaman/skills/blob/main/data-visualization-guide/references/perception-and-encoding.md | 通道精度、前注意属性、格式塔、banking to 45° |
| D13 | A | 高校讲义 | Cornell INFO 3312《Graphical perception》 https://info3312.infosci.cornell.edu/ae/graphical-perception-A.html | 九种基本感知任务与实验刺激 |
| D14 | B | 译介文章 | UICN《如何设计真正有价值的数据可视化》 https://m.ui.cn/details/597429 | 中文版精度排序与去噪原则 |
| D15 | B | 方法卡 | UX Brighton《Attention Management in Data Visualisation (Knaflic Method)》 https://uxbri.org/uxdb/methods/attention-management-in-data-visualisation-knaflic-method-031cce88 | 全灰→高亮、去非数据墨、行动标题、5 秒检验 |

### 14.3 数据诚实与反误导

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D16 | A | 书籍目录 | 人民邮电《用数据讲故事（修订版）》目录 https://www.ptpress.com.cn/shopping/buy?bookId=2d195b50-0fd9-418a-9653-a78d530fcb39 | 邪恶的饼图 / 永别 3D / 双 Y 轴 / 去干扰 / 前注意属性 |
| D17 | A | 书籍目录 | 国家出版发行信息公共服务平台 同书目录 https://book.cppinfo.cn/Encyclopedias/home/index?id=4486474 | 章节级原则索引（探索性 vs 解释性） |
| D18 | B | 研究画像 | coco-research《Cole Nussbaumer Knaflic persona》 https://github.com/coco-research/coco/blob/main/systems/superintelligence/data-analytics/personas/cole-nussbaumer-knaflic.md | 反模板；灰化再着色；clean ≠ clear-of-purpose；方法边界 |
| D19 | B | 媒体调查 | 澎湃《315 可视化打假：商家如何利用图表欺骗我们》 https://m.thepaper.cn/rss_newsDetail_11713150 | 截断标度、柱体被拉长/缩短、数据来源缺失 |
| D20 | B | 编译文章 | 新浪《如何看穿数据可视化的谎言》 https://news.sina.com.cn/2017-02-15/doc-ifyarmcu6008746.shtml | 截断数轴、双重数轴、总和不对、面积比、为三维而三维 |
| D21 | C | 转载 | 网易《如何看穿数据可视化的谎言》 https://www.163.com/dy/article/CGSBS1OV05118DA2.html | 同上，交叉核对用 |
| D22 | B | 书籍条目 | 百度百科《谁说图表不会说谎》 https://baike.baidu.com/item/谁说图表不会说谎/9128318 | 3D 饼图、堆积图、双 Y 轴、雷达图等操纵手法 |
| D23 | B | 书籍条目 | 百度百科《别让统计数字骗了你》 https://baike.baidu.com/item/别让统计数字骗了你/12284700 | Darrell Huff 截断坐标轴与维度欺骗 |

### 14.4 配色与可访问性

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D24 | A | 官方文档 | ColorBrewer《Color scheme types》 https://colorbrewer2.org/learnmore/schemes_full.html | 顺序/发散/定性三族定义与中点语义 |
| D25 | B | 技术文章 | SciFig《ColorBrewer 科研插图配色方案与 HEX 色值》 https://scifig.ai/zh/blog/colorbrewer-palettes-for-scientific-figures | 类型错配会凭空制造中点或高低次序 |
| D26 | A | 工程规范 | 9vantage《Color Strategy》 https://github.com/9vantage/skills-for-fabric-clone/blob/main/plugins/powerbi-authoring/skills/powerbi-report-design/references/color.md | 色板表、CVD 安全、语义色保留、颜色非唯一通道 |
| D27 | B | 技术文章 | ExplainViz《Scientific Color Palettes for Papers and Figures》 https://explainviz.com/blog/scientific-color-palettes-for-papers | viridis/cividis/Okabe-Ito；避免彩虹；灰度优先 |
| D28 | C | 教程 | GitCode《3 大维度精通 ColorBrewer》 https://blog.gitcode.com/a808ca0833d4267b868e8b5660b93a6c.html | 三类色板与屏幕/打印/投影/色盲适配 |
| D29 | A | 标准解读 | GOV.UK《WCAG 1.4.1 Use of Colour》 https://alphagov.github.io/guide-to-wcag/sc/1.4.1.html | 颜色不得为唯一手段；图须提供非颜色差异 |
| D30 | A | 技术文章 | QualiBooth《构建人人可用的无障碍图表》 https://www.qualibooth.com/zh/resources/accessible-data-visualization | 1.4.1 / 1.4.3 / 1.4.11；冗余编码；文本替代与数据表 |
| D31 | A | 标准解读 | Perceivly《1.4.1 Use of Color》 https://perceivly.com/wcag/1-4-1-use-of-color | 灰度检查；四类常见失败；自动扫描只能部分判定 |
| D32 | B | 媒体报道 | 光明数字报《中国股市为何「红涨绿跌」》 https://epaper.gmw.cn/wzb/html/2015-08/01/nw.D110000wzb_20150801_1-05.htm | A 股配色约定来源与外汇例外 |
| D33 | B | 行业文章 | 贝则科技《管报图表配色与主题怎么统一》 https://www.beizetech.com/news/detail/849 | 涨跌约定必须写出；分类色与业务对象绑定；发布前样式校验 |
| D34 | B | 技术文章 | CombatChart《为什么 A 股红涨绿跌，美股却是绿涨红跌》 https://www.combatchart.com/blog/zh/candle-colors | 各市场配色对照；跨文化解读差异实证 |

### 14.5 层级、标注与参考线

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D35 | B | 案例文章 | ChartGPT《The One Line Missing From Your Chart》 https://www.chartgpt.co/blog/the-one-line-missing-from-your-chart-how-to-show-targets-and-benchmarks | 六条参考线设计规则、五类错误、目标随期变化逐期标注 |
| D36 | B | 工程讲义 | SkillMD《Chart Annotation》 https://skillmd.com/skills/lukehle/chart-annotation | 线端标注、图例顺序匹配视觉顺序、callout 不重复数值、单位只写一次 |
| D37 | B | 设计讲义 | Pixso《数据图表怎么标注？单位、基准线与不确定性》 https://pixso.cn/designskills/data-chart-annotation-design | 标注层级、基准出处、区间与误差、筛选后注释同步 |
| D38 | B | 设计手册 | hci.top《参考线用于标出阈值、均值或目标等外部基准》 https://hci.top/zh/handbook/U5.03.1 | 参考线是位置锚点；语义含糊的基准不构成有效锚点 |
| D39 | B | 专业讲义 | 解螺旋《SCI 图表误差线标准化》 https://info.helixlife.cn/articles/detail/997585074457287635 | SD / SEM / 95CI 区分、图注必写 n 与检验方法 |
| D40 | B | 专业文章 | PPT Design《如何呈现数据让人们记住它》 https://ppt-design.com/zh/blog/how-to-present-data | 一图一观点、全灰+单强调、图内注释、5 秒/30 秒检验 |

### 14.6 版式、减法与工程参数

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D41 | C | 教程 | KeyNote《PPT 极简数据可视化》 https://www.keynote.org.cn/blog/minimal-data-viz-ppt-2025 | 绝对值用大数字；三色法则；标注 ≤3 |
| D42 | C | 教程 | KeyNote《PPT 数据图表美化：让数字自己说话》 https://www.keynote.org.cn/blog/ppt-chart-beautification-2025 | 默认图表是灾难；先删后加；直接标注 |
| D43 | C | 教程 | KeyNote《PPT 数据可视化怎么做才不枯燥》 https://www.keynote.org.cn/blog/presentation-data-visualization-2026 | 每图一句可概括的标题；拆图；颜色指路 |
| D44 | C | 教程 | PPT 教程网《PPT 数据可视化深度教程》 https://www.pptjishi.com/34994.html | 参数级美化规范、五种误导性图表、零基线 |
| D45 | C | 教程 | Word 联盟《PPT 图表美化：从 Excel 数据到能讲的专业图表》 https://www.wordlm.cn/?p=74582 | 删装饰、两强调色、数值标签替代轴、标题写结论 |
| D46 | C | 教程 | 研发家《PPT 里放图表总显丑？字号、配色与导出格式的美化清单》 https://wap.yanfajia.com/news/7952.html | 论文图 vs 演示图两套需求；三米法则；矢量优先；一页一图 |
| D47 | C | 教程 | PPT Design《如何在 PowerPoint 中清理柱状图》 https://ppt-design.com/zh/blog/how-to-clean-up-column-charts-in-powerpoint | 8 步清理；分类间距；五秒规则 |
| D48 | C | 教程 | Vercel Blog《Removing Chart Junk》 https://blog-website-navy-one.vercel.app/blog/removing-chart-junk-decluttering-data-labels-gridlines-and-legends-in-powerpoint | 删图例/网格/数值轴、数字取整、删重复标题 |
| D49 | C | 社区帖子 | 今日头条《PPT 里的数据图一做就 low？3 个调整》 https://www.toutiao.com/article/7654768879570256425/ | 删网格线/图例/多余刻度；只标最大最小；主题色替换 |
| D50 | C | 教程 | Powerdrill《How to Make Data Slides Easy to Read: 7 Easy Fixes》 https://powerdrill.ai/blog/how-to-make-data-slides-easy-to-read | 18pt 下限、结论进标题、直接标注、一页一观点 |

### 14.7 AI 痕迹与可编辑性

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D51 | C | 行业博客 | 2Slides《为什么 AI 简报在 2026 年看起来很假》 https://2slides.com/zh-TW/blog/why-ai-slides-look-fake-and-how-to-fix | 五个感知破绽；问题在过于一致不在丑；打破节奏 |
| D52 | C | 行业博客 | 2Slides《如何制作看起来不像 AI 生成的简报》 https://2slides.com/zh-TW/blog/can-ai-make-slides-that-dont-look-ai-generated | 八个泄漏信号；版面变化；真实数据 |
| D53 | C | 厂商指南 | ChatSlide《How to Make AI Slides That Don't Look AI-Generated》 https://www.chatslide.ai/guides/how-to-make-ai-slides-not-look-ai-generated | 三个方框+假百分比；把真实数字做成真图表；r/powerpoint 社区讨论 |
| D54 | A | 一手拆解 | SlidesGPT《SlidesGPT vs Canva》 https://slidesgpt.com/compare/slidesgpt-vs-canva | 导出 pptx 中圆环图选中为图片、无 chart 对象与嵌入工作簿；营收数字被写错 |

### 14.8 高级用法与视频案例

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D55 | B | 官方教程 | PPT Design《PowerPoint 自定义图表和信息图表：完整指南》 https://ppt-design.com/zh/blog/custom-charts-infographics-in-powerpoint-a-complete-guide | 图标替换数据标记并设堆叠、标注形状、分组、主题色预设 |
| D56 | C | 案例文章 | 腾讯云《这样制作的 PPT 图表，也太好看了吧》 https://cloud.tencent.com/developer/news/479521 | 形状/图片填充、参照数据、系列重叠、层叠并缩放 |
| D57 | C | 案例文章 | 大数跨境《在 PPT 里做的数据图表，酷炫的不像话》 https://m.10100.com/article/110738450 | 编辑顶点做区域填充、虚化发光、擦除动画 |
| D58 | C | 公众号教程 | PPT 达人秀《PPT 数据图表这样设计》 https://mp.weixin.qq.com/s?__biz=MzIyMjYwMzk5MQ==&mid=2247486538&idx=1&sn=a2e957528ae8ddd9737f802a24c3b3f2 | 倒角矩形填充、双组数据、层叠/层叠并缩放、渐变整体填充 |
| D59 | C | 视频图文 | B 站《掌握图表之间的高级转换》 https://m.bilibili.com/opus/506718094103213768 | 圆环渐变、布尔剪除造旋涡、环形布局、品牌渐变描边 |
| D60 | C | 图文教程 | 菜鸟图库《填充大法与辅助数列》 https://www.sucai999.com/sheji/100666.html | 填充三模式；改色会退回纯色填充；Units/Picture 含义 |
| D61 | C | 视频索引 | 百家号《圆环图制作指南》含 B 站视频链接 https://baijiahao.baidu.com/s?id=1819547043639411216 | 对比条形图/极值折线/带参考线柱图/同比环比组合图等视频教程索引 |

### 14.9 工程、组合与自动学习

| ID | 等级 | 类型 | 来源 | 要点 |
|---|---|---|---|---|
| D62 | A | 官方文档 | python-pptx《Working with charts》 https://python-pptx.readthedocs.io/en/latest/user/charts.html | `add_chart` 用法、XY/Bubble 数据结构、ChartData |
| D63 | A | 官方设计文档 | python-pptx《SlideShapes.add_chart()》 https://python-pptx.readthedocs.io/en/latest/dev/analysis/cht-add-chart.html | 图表在 `p:graphicFrame` 内，不是 shape |
| D64 | A | 一手工程文档 | llmanage-slidegen《图表原生性与资料同步设计》 https://github.com/smileakklpl/llmanage-slidegen/blob/main/docs/圖表原生性與資料同步設計.md | 三部件、缓存与工作簿不一致、`add_chart` 单一入口 |
| D65 | A | 论文 | nvAgent, ACL 2025 https://aclanthology.org/anthology-files/pdf/acl/2025.acl-long.960.pdf | processor/composer/validator + VQL；VisEval 提升 |
| D66 | A | 论文 | Phebe, ACM IAIT 2026 https://dl.acm.org/doi/10.1145/3816713.3819784 | 四代理 NL2VIS；执行式自纠错；图表推荐代理 |
| D67 | B | 综述技能卡 | SkillMD《State of the Art of LLM-Enabled Interaction with Visualization》 https://skillmd.com/skills/ndpvt-web/state-art-llm-enabled-interaction | LLM 不能从渲染图可靠判断几何；需 schema+样例+计算摘要；确定性与评测缺口 |
| D68 | A | 工程规则 | abinauv《Chart Selection Guide for Consulting》 https://github.com/abinauv/business-consulting/blob/main/skills/data-analysis/references/chart-selection-guide.md | 瀑布/Marimekko/Harvey Ball/Tornado 等咨询图型与禁用清单 |
| D69 | A | 工程规则 | indi256s《Chart Selection Rules》 https://github.com/indi256s/dataviz-skill/blob/main/references/chart-selection.md | 批准/禁用图型表、决策树、结构与数据分离 |
| D70 | B | 媒体文章 | 人民日报客户端《白杨数说｜为什么我们不建议使用双轴图》 https://www.peopleapp.com/rmharticle/30024536385 | 双轴实验反馈；并排图/索引图/只画主系列三种替代 |
| D71 | A | 工程规则 | caylent《Small Multiples, Sparklines, and Advanced Techniques》 https://github.com/caylent/tufte-data-viz/blob/main/rules/small-multiples-sparklines.md | 共享尺度、仅边缘显示刻度、无面板边框、紧凑布局 |
| D72 | A | 工程讲义 | visualizing.org《Small Multiples》 https://www.visualizing.org/small-multiples | 定义、适用/不适用、共享尺度是最关键约束、面板数量上限 |
| D73 | A | 官方教程 | Plotly《Small Multiples - A Complete Guide》 https://plotly.com/blog/small-multiples-guide | 共享/独立/索引化三种轴选择；面板按有意义顺序排；刻度只在边缘显示 |
| D74 | B | 行业文章 | AdSights《Which Chart for Which Metric》 https://www.adsights.ai/blog/topics/data-visualization/which-chart-for-which-metric-marketing-data-visualization-guide | 加权 vs 未加权平均的沉默误差；双轴与小多图取舍；漏斗必须给分子 |
| D75 | B | 教程 | Powerdrill《如何在 PowerPoint 中制作仪表板》 https://powerdrill.ai/zh-CN/blog/how-to-make-a-dashboard-in-powerpoint | KPI 卡三项结构、栅格与备注条、颜色承载意义、避免仪表盘与 3D |
| D76 | C | 教程 | PingCode《汇报数据的 PPT 图表如何制作》 https://docs.pingcode.com/insights/fi065zk0a37jupr6papgjoqb | 有限调色板、字号层级、栅格、关键峰谷注释、基准线 |
| D77 | A | 工程讲义 | thewyattbrocato《Multiples and Accessible Charts》 https://github.com/thewyattbrocato/design-and-copy-skills/blob/main/skills/chart-design/references/multiples-and-accessible-charts.md | 共享尺度、非颜色冗余、文本替代、可见数据表、窄屏简化 |

> **补充引用（不单独编号，已在正文以主题归属方式使用）**：既有 BLUEPRINT `S01–S38`、图片专项 `V01–V28`、形状专项 `W01–W38`、文字专项 `T01–T74`、图标专项 `I01–I54`；以及运行时 `ppt-design-kb/AGENTS.md` v4.0、`decision-tables.json`、`rules/60_charts_motion.md`、`rules/80_quality_audit.md`。

---

## 附录 A · 字段契约速查

```yaml
knowledge_card_required:
  - id
  - purpose
  - pairing
  - scenes
  - effect
  - choose_when
  - layout_rules
  - feedback_hook
  - typical_use
  - safety
  - capability_level
  - params
  - gate
  - unless
  - source_refs
heuristic_required:
  - id
  - condition
  - tendency
  - because
  - unless
  - alternatives
  - counter_example
  - gate_type
  - evidence_level
  - source_refs
output_contracts:
  - chart_brief.yaml
  - chart_decision.yaml
  - chart_spec.yaml
  - no_chart_output.yaml
  - render_probe
  - feedback_log.yaml
  - learning_log.yaml
gate_types: [HARD, SOFT, WAIVER]
capability_values: ["auto", "semi", "false"]
feedback_hooks: [AB_PAIR, SLIDER, LOCAL_RESWAP, KEEP_REJECT, BATCH_TOGGLE, CAPTION_EDIT, FREE_TEXT]
```

## 附录 B · 编号总表

| 组 | 范围 | 数量 |
|---|---|---|
| 来源 | D01–D77 | 77 |
| 图表族知识卡 | CT-01–CT-14 | 14 |
| 配色与层级卡 | CP-01–CP-10 | 10 |
| 版式适配卡 | CL-01–CL-10 | 10 |
| 高级与组合卡 | CX-01–CX-10 | 10 |
| 知识卡合计 | — | **44** |
| 启发式 | CHART-H01–H18 | 18 |
| 反模式 | CHART-A01–A18 | 18 |
| 质检 | CQ-DT 6 / OV 8 / EN 8 / HI 8 / TY 8 / DR 6 / AQ 10 | **54** |
| 决策闸门 | CG0–CG5 | 6 |
| 学习闸门 | LG1–LG4 | 4 |
| 冲突码 | CNF-C01–C08 | 8 |

---

**维护约定**：本文件是 BLUEPRINT 的第五份增量、`ppt-design-kb/rules/60_charts_motion.md` 的细化分册。改图表规则以本文件为准，**不回写** `CHT-01…10` 与前四份专项；数值一律留在 `decision-tables.json`。主文件位于 `D:\素材生成插件`，工作区同名文件为逐字节镜像，两份 `README.md` 需同步登记版本。
