# DSH PPT 生成插件 · 动画能力增强方案与知识库 v1.0

> 定位：**BLUEPRINT 的第六份增量**，也是 `ppt-design-kb/rules/60_charts_motion.md` 第 2 节 `ANI-01…08` 的**动画细化分册**。
> 动作边界：`refine / extend / guard` —— 细化既有八条动画规则、扩展组合与路径策略、给可实现性加闸门；**不改写 `ANI-*`、不覆盖 `CHT-*`、不改 `decision-tables.json` 的既有键值**。
> 主文件：`D:\素材生成插件\dsh-ppt-animation-design-kb.md`；工作区同名文件为逐字节镜像。
> 配套可挂载资产：`dsh-ppt-animation-runtime.md`（≤1200 字的 system 注入片段）、`dsh-ppt-animation-decision-tables.json`（机器可读增量）。

---

## 0. 与既有体系的关系（接入前必读）

### 0.1 编号隔离表

| 命名空间 | 前缀 | 数量 | 归属 |
|---|---|---|---|
| 来源（本册新增） | `N01–N62` | 62 | 与本册 §17 来源表一一对应 |
| 既有来源 | `S01–S38` / `V01–V28` / `W01–W38` / `T01–T74` / `I01–I54` / `D01–D77` | — | 蓝图 / 图片 / 形状 / 文字 / 图标 / 图表专项，本册只引用不新增 |
| Morph 原子维度卡 | `MO-01…10` | 10 | §5.1 |
| Morph 组合与场景卡 | `MX-01…10` | 10 | §5.2 |
| 路径动画卡 | `PA-01…10` | 10 | §5.3 |
| 节奏与组合策略卡 | `RY-01…10` | 10 | §5.4 |
| 启发式 / 反模式 | `ANIM-H01…18` / `ANIM-A01…18` | 18 / 18 | §11 / §12 |
| 质检七族 | `MQ-ND / CP / GO / RH / CS / AC / PQ` | 56 项 | §10 |
| 闸门 | `AG0–AG5` | 6 | §2 |
| 能力路由 | `ROUTE-01…08` | 8 | §3 |
| 冲突码 | `CNF-M01…08` | 8 | §4.5 |
| 配方 | `REC-M01…09` / `REC-P01` / `REC-P02` / `REC-R06` | 12 | §6.3 |
| 学习闸门 | `LG1–LG4` | 4 | §13 |

> 全部前缀与 `BG/IM/PT`、`SH/FX/GO/CR`、`TF/TC/TD/TX`、`IG/IP/IU/IX`、`CT/CP/CL/CX`、`CQ/CG` 互相隔离，不产生任何编号冲突。

### 0.2 双体系优先级

| 层级 | 来源 | 本册遵守方式 |
|---|---|---|
| L0 运行时硬闸 | `ppt-design-kb/AGENTS.md` v4.0 `HARD-01…10`、`GAT-C` | 启用 AGENTS.md 时优先；`HARD-03`（可编辑优先）、`HARD-04`（能力诚实）、`HARD-05`（不静默降级）、`HARD-07`（可读性）直接约束动画 |
| L1 数值 | `decision-tables.json` 的 `animation_rules / scene_presets.motion / creativity_dials / audit_thresholds` | **所有数值一律 `ref(decision-tables.json)`**；本册不写死时长、透明度、宽度、HEX、pt |
| L2 规则 | `ANI-01…08`、`AUD-17`、`F17`、`CAP-*` | 本册是细化分册，不改写；新增条目以 `MO/MX/PA/RY` 编号并行挂载 |
| L3 蓝图 | `BLUEPRINT §2` 的 HARD / SOFT / WAIVER 三级闸门 | 硬约束只保留五类可计算项（许可溯源、对比度与几何完整、数据与坐标诚实、图元可编辑与文件可重开、无编造 URL） |
| L4 本册 | `AG0–AG5`、`ANIM-H*`、`ANIM-A*`、`MQ-*` | 只在 L0–L3 空缺处补位；冲突时下沉，不越级 |

### 0.3 必须对齐的既有锚点（逐条）

| 既有 ID | 原文要点 | 本册处理 |
|---|---|---|
| `ANI-01` | 每页动画 ≤3、单个 0.3–0.5s；白名单淡入/擦除/放大强调/路径移动/光扫；黑名单飞入/旋转/弹跳/逐字/随机；答辩与正式汇报动效 = 无 | **不改写**；§0.5 澄清黑名单作用域只覆盖「元素入场动画」，不覆盖「切换层的 Morph 对象插值」 |
| `ANI-02` | 分步揭示 ≤3 步、沿 Z/F 动线、动画不改变最终位置 | §2 AG2 直接引用，作为「静态分步页优先」的依据 |
| `ANI-03` | 数字滚动 ≤0.5s 且最终值与数据一致、一页只强调 1 个元素 | `PA-01` 继承并补四种实现路径 |
| `ANI-04` | 光扫宽度/透明度/次数上限 | 本册不重复，只在组合卡 `MX-05` 引用 |
| `ANI-05` | Morph 前置为同名 + 同类型 + 切换加后页 + Effect Options=Objects；必须预览确认为对象级移动 | `MO-*` 全族继承；§7.2 补 `!!` 强制命名、顶点同构与 1:1 映射 |
| `ANI-06` | 图片轮播 / 展示细节 = semi；**文字拆分 = false**（`CAP-F02`），只能退化为逐字/逐词淡入并显式声明 | §3 把文字拆分成**三级**（词级 auto / 部件级 semi / 笔画级 false），不推翻 false，只把可自动的部分单独放行 |
| `ANI-07` | 路径动画 ≤1 个/页、0.3–0.5s、起终点在安全区 | `PA-*` 全族继承 |
| `ANI-08` | 3D 模型 = false，只给人工清单 | 本册不触碰 |
| `AUD-17` / `F17` | 每页动画 ≤3、0.3–0.5s、Morph 同名已验收、备注含讲稿 | §10 `MQ-RH-*` / `MQ-PQ-*` 映射到 `AuditReport.gates[]`，失败沿用 `F17` |
| `CAP-A07` | 光扫、路径动画、数字滚动、文件夹推动 = auto | §3 `ROUTE-01` |
| `CAP-S03` | Morph = semi，precondition + verify，不满足标「待人工确认」 | §3 `ROUTE-02`；本册新增 `!!` 与 OOXML 双分支写法，但**能力等级仍为 semi** |
| `CAP-F02` | 笔画拆分 false，替代方案逐词淡入并明确说「不是逐笔」 | §3 `ROUTE-06`；`ANIM-A03` 把「逐字淡入冒充逐笔」列为一票否决 |
| `CRD-0…3` | `CRD-2` 允许光扫/路径动画；`CRD-3` 仅封面/章节/金句页可用文字云/图片填充字/镂空字 | §4.4 场景矩阵按 `motion` 与 `CRD` 双轴给出可用族 |
| `CNF-05/06/10` | 答辩高动效、极简+3D 光扫、用户要求 false 项全自动 | 本册冲突码另起 `CNF-M*`，不占用既有编号 |
| `scene_presets.motion` | none / low / medium_low / medium / high 五档，覆盖 SCN-01…10 | §4.4 把它作为「要不要动画」的第一量化输入 |
| `animation_rules` | `max_per_page=3`、`duration_s=[0.3,0.5]`、`whitelist`、`blacklist`、`morph.capability=semi`、`academic_motion=none` | §15 的 JSON 增量只加 `animation_rules_ext`，不改这些键 |

### 0.4 本册的三类动作

```yaml
action_scope:
  refine:
    - "ANI-05 → MO-01..10 拆成 6 个可单独判断的变化维度 + 4 个附加维度"
    - "ANI-06 → MX-01..04 把轮播/细节/文字拆分写成可复现的状态对"
    - "ANI-07 → PA-01..10 把数字滚动扩成四法、补文件夹推动与创意封面"
  extend:
    - "六维 × 六维组合矩阵（§6.2）与 12 个可复制配方（§6.3）"
    - "AG0 无动画分支与 no_animation_output 契约（§2）"
    - "OOXML p159:morph 与 p:timing 顺序、能力路由、降级链（§7）"
    - "去 AI 痕迹专章（§9）与七族质检（§10）"
  guard:
    - "严禁在无叙事收益 / 无共同对象 / 无版本支持 / 无能力通道时加动画"
    - "严禁把 false 能力（笔画级拆分、3D 模型）汇报为已完成"
    - "严禁静默降级：Morph 退化成 Fade 必须写出 downgrade_reason"
  forbidden:
    - "改写 ANI-* / CHT-* / decision-tables.json 既有键"
    - "把 0.3–0.5s 之类的数值写进提示词或知识卡（一律 ref）"
    - "把 B/C 级教程的效果量、时长数字写成硬指标"
```

### 0.5 关键概念澄清：transition ≠ animation（本册最重要的一条）

用户点名要「翻转、位置、大小、形态、角度、裁剪」，而 `ANI-01` 黑名单含「旋转」、`decision-tables.json.animation_rules.blacklist` 含「旋转」。这不是矛盾，而是**两套机制被混叫成「动画」**：

| 层 | PowerPoint 位置 | 作用对象 | XML | 受谁约束 |
|---|---|---|---|---|
| **切换层 transition** | 「切换」选项卡 | 整页 → 整页，可自动插值**同名对象的状态差** | `p:transition` / `mc:AlternateContent > p159:morph` | `CAP-S03`、§2 AG1、§7.1 |
| **元素动画层 animation** | 「动画」选项卡 | 单个对象，进入 / 强调 / 退出 / 动作路径 | `p:timing > p:tnLst > ...` | `ANI-01` 白黑名单、`AUD-17` |

因此：

- **翻转、角度、形态、大小、位置、裁剪**在 Morph 里是切换层的**对象状态插值**，属于 `CAP-S03 semi`，**不违反** `ANI-01` 的入场效果黑名单；
- 「旋转」若作为**元素入场动画**（陀螺旋、飞入旋转）仍属黑名单，按 `CNF-M01` 处理；
- 一页「动画 ≤3」计的是元素动画事件数；Morph 是切换，**不计入**这 3 个，但计入 `MQ-RH-01` 的全册切换风格一致性；
- 两者可同页共存，但顺序必须是「切换先落地 → 元素动画再触发」，且不得让元素动画的起点落在 Morph 的中间帧上（`MQ-GO-06`）。

> 这条澄清让插件既能满足「多维多组合动画」的诉求，又不破坏既有硬规则，也不需要给 `ANI-01` 开一堆豁免。

### 0.6 六维变化本体（Morph 的原子维度）

```yaml
morph_dimensions:
  D1_position:  "位置 x/y 变化；同名对象跨页平移 [N01][N12]"
  D2_scale:     "大小 w/h 变化；可超出画布制造缩放 [N02][N12]"
  D3_angle:     "平面旋转角度；三维旋转另见 D7 [N02][N12]"
  D4_shape:     "形态变化；强制命名 !! 可让圆变方 [N02][N05]"
  D5_crop:      "裁剪窗口变化；图片放大/滚动/局部强调 [N02][N14]"
  D6_flip:      "水平/垂直翻转；官方列为 Morph 可用效果 [N02]"
  X1_color:     "颜色与格式属性插值，可与位置/大小/旋转同次发生 [N02][N12]"
  X2_text:      "文字与字符级重排，需 Effect Options=Words/Characters [N02]"
  X3_3d:        "三维旋转起止状态插值（官方支持，见 §1.10 冲突处理） [N02]"
  X4_time:      "切换持续时间统一控制整页所有对象速度，无法分层设时长 [N26]"
  composition_rule: "任意多个维度可同次组合；只需设置起止两页状态，Morph 自动插值 [N02]"
  parallax_rule:    "想做近快远慢的视差，只能靠变化幅度分层（远景小幅、近景大幅），不能靠单独时长 [N26]"
```

---

## 1. 资料综述（九大主题，观点 / 判断依据 / 可迁移原则）

### 1.1 Morph 官方能力边界与硬事实

- **核心观点**：Morph 不是「加一个动画」，而是让 PowerPoint 计算两页之间同名对象的状态差 [N01][N02]。
- **判断依据（A 级官方）**：可对文本、形状、图片、SmartArt、艺术字生成移动外观，**图表不会变化（charts don't morph），只会交叉淡出** [N01][N04][N57]。Effect Options 可选 Objects / Words / Characters [N02]。
- **可迁移原则**：`chart → morph` 一律判 `hard_veto`，图表变化改用「原生图表数据更新 + 分步静态页」或 `CX-*` 图表族 [D01–D77]。
- **版本事实**：Office 365 1511+ / 2019 / 2021 可创建并播放；PowerPoint 2016 MSI 未安装指定更新时**退化为 Fade**；`!!` 命名需 Windows 1903 / Mac 16.23 / 2019 1908 以上 [N04][N05]。

### 1.2 `!!` 强制命名与几何同构（可直接写进生成器）

- **核心观点**：默认按对象名自动匹配；`!!Name` 可**强制**把两个不同类型的对象配对 [N02][N03][N05]。
- **判断依据**：`!!` 可强制「圆 → 方」「同形状但文字不同」「两张图片」「表格/表格、SmartArt/SmartArt」；例外是图表 [N02]。规则：Morph 不把 `!!` 对象与非 `!!` 对象匹配；要求 **1:1 映射**，同名在单页内应唯一 [N02]。
- **几何硬约束**：**带多个孔的形状无法几何平滑**；编辑过顶点的自定义形状，前后应大致同顶点数、顶点位置对应、绘制方向一致（同为顺时针或逆时针）[N02]。
- **可迁移原则**：`motion_pair.yaml` 必填 `object_name`（统一 `!!` 前缀）、`object_type`、`vertex_signature`、`mapping_1to1`；生成器在写 PPTX 前先做同名与顶点签名检查，失败即降级并声明。

### 1.3 六维平方组合（用户点名的「多维、多组合」依据）

- **核心观点**：把「大小/位置、旋转角度、元素效果、形状轮廓」四类基础变化两两组合，能产生远高于单维的效果 [N12]。
- **判断依据（B 级案例）**：大小+位置+旋转 = 伪 3D 场景；大小+位置+去饱和 = 总览到重点的轮播；大小+位置+布尔相交 = 放大镜；旋转角度+效果 = 连续旋转；旋转角度+形状轮廓（同名强制）= 示意性形变；效果+形状轮廓 = 拆笔画重组成新字、动态图片目录 [N12]。
- **可迁移原则**：写成 §6.2 的六维组合矩阵与 §6.3 的 12 个配方；每个配方必须标「起页状态 / 止页状态 / 维度组合 / 前置 / 验收」。

### 1.4 文字拆分、布尔运算与三级能力

- **核心观点**：文字拆分不是一种效果，是**三种粒度**，能力级完全不同 [N17][N19][N21]。
- **判断依据**：
  - 字/词级重排 → Morph 的 Words / Characters 官方支持，可自动 [N02]；
  - 部件级（偏旁、笔画块、镂空字腔）→ 可用「合并形状-剪除/拆分」或遮罩切割生成几何部件，再跨页重排 + `!!` 强制配对，属 semi [N19][N27][N28]；
  - 笔画级（逐笔书写）→ 需字体转轮廓/转形状（**不可逆**）、取消组合、按笔顺重排图层、逐笔擦除，且部分字体（楷体_GB2312 / 仿宋_GB2312）**非免费、商用需授权**，转折笔画还要用任意多边形 + 布尔「拆分」二次处理 [N17][N18][N20][N21]。
- **可迁移原则**：`CAP-F02 false` 只管第三级；前两级按 `ROUTE-04 / ROUTE-05` 放行，但**禁止把第三级的效果描述成前两级的产出**（`ANIM-A03`）。
- **搭配规律**：布尔解构 + Morph 可做「机械零件式解构重组」；但拆分后重心与负空间会变，须重建视觉平衡、笔画间距有目的 [N19]。

### 1.5 图片轮播与展示细节

- **核心观点**：两者都是「同一批对象跨页改状态」，不是给每张图加动画 [N13][N14][N15][N16]。
- **判断依据**：轮播做法是等比例裁剪 → 排成一列 → 逐页复制并整体左移一张 → 每页把当前图放大铺满 → 全选加平滑 [N13]；也可用「矩形色块 + 图片填充 + 逐页改变填充位置」[N16]；层级需在「选择窗格」里重排并加统一阴影 [N15]。展示细节做法是复制一张同尺寸图 → 裁剪出局部 → 裁剪为形状（圆/圆角矩形）→ 校正亮度并柔化边缘 → 叠在原图上 → 两页分别裁不同部位 → 加平滑；**两页修饰参数必须用格式刷保持一致** [N14]。
- **可迁移原则**：`MX-02 / MX-03` 写成状态对模板；`MQ-GO-*` 检查裁切窗口、层级、边缘处理一致；去饱和弱化非重点图 + 还原重点图颜色是轮播的强调手段 [N12]。

### 1.6 路径动画与数字滚动的四条实现路径

- **核心观点**：同一个「数字滚动」至少有四种互不相同的实现，选哪条取决于能力通道 [N22][N52][N53][N55][N56]。
- **判断依据**：
  1. **路径 + 遮罩**：一列数字加直线路径，拖动红色控点让首尾重合，上下加与背景同色遮罩；渐变/图片背景时把背景图剪切进「设置背景格式 > 剪贴板」，遮罩改为幻灯片背景填充以免出现补丁 [N22]；
  2. **切入 + 切出组合**：多倍行距 0 把数字叠在一起，按词顺序 + 50% 延迟，切入自底部、切出到顶部，重复值调到在末位停住；文本框边界过大会拉长距离，用「文本效果 > 转换 > 正方形」压缩后拉伸矫正 [N22]；
  3. **Morph + 裁剪**：数字串粘贴为图片，两页裁不同数字，第二页加平滑 [N52][N53][N56]；
  4. **动作路径 + 白遮罩**：Excel 生成 1–100 贴为文本，加直线向上路径、Shift 保持竖直，上下白色矩形遮住圆环外数字 [N55]。
- **可迁移原则**：四种都要求**最终值与数据一致**（`ANI-03`）；方法 3/4 依赖「粘贴为图片」或「遮罩色块」，与 `HARD-03` 可编辑优先冲突时须走 `semi` 并给出可编辑数字文本框作为最终态 [N33]。

### 1.7 文件夹推动、创意封面与页面切换

- **核心观点**：路径动画用于「露出 / 推动 / 引导视线」，切换用于「结构变化信号」，二者配合才有叙事感 [N23][N25][N27][N28]。
- **判断依据**：文件夹图标沿短弧线推开露出后面产品图（`ANI-07`）；镂空文字用「矩形 + 文字 → 合并形状剪除 → 图片置于下层 → 镂空矩形设为背景色 → 平滑」[N27]；遮罩转场四法含「平滑 + 镂空遮罩位移模拟镜头推进」「双层遮罩错时淡入淡出」「单层遮罩缩放退出」「路径驱动长条遮罩横移」[N28]；视差用前/中/远景分层，第二页各层移动不同幅度 [N26][N27]；时光机把前置页面导出成图片排成一列、跨页改位置再加平滑 [N53][N56]。
- **可迁移原则**：所有路径起点/终点必须落在安全区（`ANI-07`）；遮罩层与背景必须同色/同填充，否则露出接缝（`MQ-GO-07`）。

### 1.8 节奏、缓动与计时

- **核心观点**：决定「高级 vs 生硬」的不是效果种类，是缓动、错峰与分组 [N10][N11][N24][N61][N62]。
- **判断依据（A 级官方）**：`Timing` 对象含 `Accelerate / Decelerate / SmoothStart / SmoothEnd / AutoReverse / RewindAtEnd / RepeatCount / RepeatDuration / TriggerDelayTime / Duration`；三种 Start = 单击时 / 与上一动画同时 / 上一动画之后；延迟从 Start 条件满足时算起 [N09][N10][N11][N62]。平滑开始/结束设为 0 即匀速，勾选则起止减速；自动翻转会在结束后反向运动 [N62]。
- **可迁移原则（B/C 级只取方向）**：默认线性显得机械，宜开平滑开始/结束形成 ease-in-out；多元素错开延迟、把次要元素设为「与上一动画同时」压缩累计等待；关闭自动翻转让动画定格终点；一册不超过两种切换风格；正式汇报宜 0.5s 内、片头氛围可更慢但须 WAIVER [N24][N59][N61]。
- **硬约束**：本册**不写具体秒数**，一律 `ref(animation_rules.duration_s)`；任何超出该区间的建议必须走 `WAIVER` 并写 `design_rationale`。

### 1.9 认知依据与无障碍（AG0 / AG5 的实证基础）

- **核心观点**：动画不是默认加分项；瞬时信息效应（transient information effect）意味着连续变化会占用工作记忆，观众来不及把前帧与后帧整合 [N42][N43]。
- **判断依据（A 级研究）**：动画优于静态只在「内容是真实动态系统、需要表现微步骤或因果链」时成立；静态关键帧允许反复查看与比较，动画不允许；可理解性原则（apprehension principle）要求动画不过快、不过复杂；专家逆转效应说明先验知识会改变收益 [N42][N43]。Mayer 的信号、连贯、空间/时间邻近、分段原则：过度提示等于没提示；旁白与对应动画要同时出现；学习者控制分段优于连续播放 [N44][N45][N46]。
- **无障碍硬约束**：WCAG 2.2.2（A 级）自动运动 >5s 须能暂停/停止/隐藏；2.3.1 每秒闪光 ≤3 次；`prefers-reduced-motion: reduce` 时用静态姿态或短淡入替代；视差、大幅缩放、整页滑移是前庭触发因素 [N37][N38][N39][N40][N41]。
- **可迁移原则**：`AG0` 先问「换成静态关键帧会不会一样清楚」；`AG5` 检查闪光频率、>5s 循环、reduced_motion 静态替代；**每册必须同时交付「无动画版」**（`MQ-PQ-08`）。

### 1.10 工程可实现性与来源冲突处理

- **核心观点**：DSH 生态已有 `dsh-pptx-anim`，但它只覆盖进入动画与基础切换，**明确不做 Morph 与 `animMotion` 路径动画** [N29][N30][N31][N32]。
- **判断依据（A/B 级工程）**：`python-pptx` 完全没有动画 / 切换 API，`<p:timing>` 无对象模型；模板里由人手工做好的动画能在 open/save 后保留（按 shape ID 定位，**删了重建会让动画失效**）；「一页一个揭示步骤」的 progressive disclosure 是最稳的替代；手写 timing 树校验缺失会让 PowerPoint 静默丢掉整页动画 [N33]。插件已验证的坑：`p:transition` 必须排在 `p:timing` 之前（CT_Slide 子元素顺序）、`stCondLst` 不能为空、单页 >25 个动画节点会卡顿、须保留无动画版并提示 F5 预览 [N29][N31][N36]。
- **Morph 的 XML 事实**：`p159:morph` 命名空间 `http://schemas.microsoft.com/office/powerpoint/2015/09/main`，`option` 取 `byObject / byWord / byChar`；必须包进 `mc:AlternateContent`，`mc:Choice Requires="p159"` 放 morph、`mc:Fallback` 放 `p:fade`，并补 `mc:Ignorable` [N06][N07][N34][N35]。
- **来源冲突（必须显式处理）**：B 站 C 级教程称「给后页元素加三维旋转后平滑失效、组合后也不生效，仅支持平面变换」[N53]；微软 A 级官方明确列出「创建三维旋转」为 Morph 支持效果，并说明任意效果可同次组合 [N02]。**按 A > C 采信官方**，C 级说法标为「特定旧版本 / 特定对象类型下的观察，不作硬规则」，写入 `evidence_level: C` 与 `conflict_note`。同理，各教程给出的 0.7s / 1s / 3s / 1.5–2.5s 等时长互不统一 [N25][N26][N61]，**只取「快节奏短、氛围慢」的方向性结论，数值一律 ref**。

### 1.11 去 AI 化与批评性资料

- **核心观点**：AI 痕迹的主要来源不是「用了动画」，而是「用了和内容无关的通用动画」[N47][N48][N50]。
- **判断依据**：「一键动画」罐头效果导致千人一面与内容脱节；严肃金融报告配卡通弹跳、箭头绕产品转三圈只让人记住箭头 [N47]；震动、闪白、冲击模糊、速度线属廉价冲击；与内容无关的开场、生硬硬切、结尾总结三联画是套路 [N48]；超过 0.5s 的切换、3D 立方体/翻页、每页不同切换是典型模板感 [N50][N51][N59]；远程屏幕共享常丢帧，此时静态分步或内嵌视频反而更可靠 [N61]。
- **可迁移原则**：§9 把 14 个模板感信号映射为去模板动作；两条一票否决 = 「每页都有动画」「动画与结论无关」。

### 1.12 来源覆盖索引（确保 N01–N62 双向可追溯）

| 主题 | 覆盖来源 |
|---|---|
| 官方 Morph 能力 / 版本 / `!!` / 几何 | N01 N02 N03 N04 N05 N06 N07 N57 |
| 官方路径 / 计时 / 元素顺序 | N08 N09 N10 N11 N36 N62 |
| 六维组合与平方思路 | N12 N25 N26 N27 |
| 文字拆分与布尔 | N17 N18 N19 N20 N21 N28 N60 |
| 轮播与展示细节 | N13 N14 N15 N16 N57 |
| 路径动画与数字滚动 | N22 N23 N24 N52 N53 N54 N55 N56 |
| 工程实现与 OOXML | N29 N30 N31 N32 N33 N34 N35 N36 |
| 认知与无障碍 | N37 N38 N39 N40 N41 N42 N43 N44 N45 N46 |
| 去 AI 化与批评 | N47 N48 N49 N50 N51 N58 N59 N61 |
| 页面切换与视差 | N25 N26 N27 N28 N57 N58 |

---

## 2. 动画决策：六道闸门 AG0–AG5

> **核心原则**：先判断「要不要」，再判断「能不能」，最后才判断「怎么好看」。AG0 不通过时输出 `no_animation_output`，**禁止进入任何动画生成逻辑**。

```yaml
gate_list:
  - id: AG0
    name: "动画必要性"
    question: "这页换成静态关键帧 / 分步静态页，信息会不会一样清楚？"
    pass_when: "至少命中一项 → 动态系统或因果链需要连续呈现 / 需要分步揭示防止抢读 / 需要建立前后页同一对象的关联 / 需要在讲到某点时引导视线"
    fail_when: "仅为好看、仅为炫技、仅因模板里有、仅因用户说『加点动画』但无叙事收益"
    on_fail: "输出 no_animation_output，reason_code 必填，给静态替代方案"
    gate_type: HARD
    ref: ["scene_presets.motion", "creativity_dials", "N42", "N43", "N44"]
  - id: AG1
    name: "能力可达性"
    question: "这个效果在本运行环境里有没有可落地的实现通道？"
    pass_when: "命中 ROUTE-01..08 之一，且 capability_level 与 precondition 全部满足"
    fail_when: "要求 false 能力全自动 / semi 前置缺失 / 目标软件版本不支持"
    on_fail: "降级或输出人工清单，写 downgrade_reason，禁止静默"
    gate_type: HARD
    ref: ["CAP-A07", "CAP-S03", "CAP-F02", "GAT-C", "N29", "N31", "N33"]
  - id: AG2
    name: "信息与叙事对齐"
    question: "动画是否只做了一次认知动作，且顺序与论证顺序一致？"
    pass_when: "一页一次认知动作、沿 Z/F 动线、与结论条同义、不改变元素最终位置"
    fail_when: "动画抢在结论前 / 多对象交叉乱动 / 动画改变栅格对齐"
    on_fail: "改为 ANI-02 分步揭示或 progressive disclosure"
    gate_type: HARD
    ref: ["HARD-01", "ANI-02", "AUD-09", "N44", "N46"]
  - id: AG3
    name: "场景与风格"
    question: "motion 档位、受众、交付方式允许这个动效强度吗？"
    pass_when: "scene_presets.motion != none、受众与风格一致、CRD 档位允许、交付方式不是 PDF 传阅或远程低帧共享"
    fail_when: "学术答辩 / 内部周会 / 董事会打印传阅 / 远程屏幕共享却要求高动效"
    on_fail: "报 CNF-M01..08 或降为无动画版"
    gate_type: SOFT_with_CNF
    ref: ["scene_presets", "creativity_dials", "CNF-05", "CNF-06", "N58", "N61"]
  - id: AG4
    name: "节奏与层级"
    question: "数量、时长、缓动、错峰、起终点是否都在契约内？"
    pass_when: "元素动画数 ≤ ref(animation_rules.max_per_page)、时长 ∈ ref(animation_rules.duration_s)、同类同效果、关键元素唯一强调"
    fail_when: "多个强调同时闪 / 自动翻转回弹 / 每页切换风格不同 / 动画节点过多"
    on_fail: "减动画、分组为『与上一动画同时』、关闭自动翻转"
    gate_type: HARD
    ref: ["ANI-01", "ANI-03", "AUD-17", "N09", "N10", "N24", "N61"]
  - id: AG5
    name: "可访问性与兼容"
    question: "reduced-motion、闪光、循环、版本退化、文件可重开都验过吗？"
    pass_when: "无 >3 次/秒闪光、>5s 自动运动有停止方式、提供无动画版、目标版本支持或已声明 Fade 回退、OOXML 顺序合法"
    fail_when: "无静态替代 / 无预览记录 / p:transition 写在 p:timing 之后 / stCondLst 为空"
    on_fail: "阻断交付，报 F17 / F19"
    gate_type: HARD
    ref: ["WCAG 2.2.2", "WCAG 2.3.1", "N29", "N31", "N36", "N37", "N38", "N39"]
precedence: "AG0 > AG1 > AG2 > AG5 > AG3 > AG4；任一 HARD 不通过即不得进入渲染队列"
note: "AG3 是 SOFT_with_CNF，冲突必须报 CNF-M* 给用户二选一，不得靠出现顺序取后者"
```

```yaml
no_animation_output:
  required_fields: ["reason_code", "evidence", "alternative", "static_build_spec", "user_visible_statement"]
  reason_codes:
    - "R-NO-DYNAMIC  内容本身非动态系统，静态关键帧可等价表达 [N42][N43]"
    - "R-NO-COMMON   前后页无共同对象，Morph 会静默退化为整页淡出 [N01][N02]"
    - "R-NO-CAP      目标通道不支持或 capability_level=false [N29][N31]"
    - "R-NO-SCENE    scene_presets.motion=none（学术答辩/内部周会/正式汇报） [ANI-01]"
    - "R-NO-DELIVER  PDF 传阅、打印、远程低帧共享 [N59][N61]"
    - "R-NO-ACCESS   用户提供 reduced-motion 偏好或受众有前庭敏感需求 [N37][N38]"
  alternative:
    - "progressive disclosure（一页一个揭示步骤，放映时等价于进入动画） [N33][N59]"
    - "静态关键帧组 + 箭头/编号标注，允许反复查看比较 [N42][N43]"
    - "同页静态前后对比 + 结论条，不引入时间轴"
  static_build_spec: "给出分页序列、每页新增元素 ID 与讲稿停顿点，交 ANI-02 承接"
  strict_forbidden:
    - "为了『有动效』给每页套通用淡入"
    - "用生成视频/GIF 冒充原生动画并称『可编辑』"
    - "把无动画写成『已完成动画设计』"
    - "在 no_animation_output 里夹带任何 p:timing 节点"
  user_visible_statement: "本页/本册不加动画，原因是……；已用静态分步页达到同样的引导效果。"
```

---

## 3. 能力路由：ROUTE-01…08（决定「能不能真的做出来」）

| ID | 动画族 | 实现通道 | 能力级 | 前置 / 验收 |
|---|---|---|---|---|
| `ROUTE-01` | 淡入、擦除、放大强调、路径移动、光扫、数字滚动、文件夹推动 | `dsh-pptx-anim` 写 `p:timing`（`animEffect` 单节点型）+ `p:transition` | `auto`（`CAP-A07`） | `pptx_anim_validate` 通过、形状按 `s01…` 命名决定顺序、单页节点 ≤25 [N29][N31] |
| `ROUTE-02` | Morph 六维（位置/大小/角度/形态/裁剪/翻转） | **跨页状态对 + `!!` 对象名 + `p159:morph` 双分支 XML**（不是 `animMotion`） | `semi`（`CAP-S03`） | 同名同类型 1:1、切换加后页、`mc:Fallback=p:fade`、目标软件 F5 预览确认为对象级移动 [N02][N34][N35] |
| `ROUTE-03` | 图片轮播、展示细节、动态目录 | `ROUTE-02` 状态对 + 图片裁剪窗口/层级/格式刷一致 | `semi`（`ANI-06`） | 裁切区在两页尺寸方向一致、非重点图去饱和参数一致 [N12][N14][N15] |
| `ROUTE-04` | 字/词级重排、回文造词 | `ROUTE-02` + `option="byWord" / "byChar"` | `auto`（官方支持） | 文字仍为可编辑文本、不为逐笔书写 [N02] |
| `ROUTE-05` | 部件级解构（镂空字、布尔剪除、笔画块重组） | 预生成 `custGeom` 最终几何 + 状态对 + `!!` 强制配对 | `semi`（`CAP-S01` + `CAP-S03`） | 点选结果对象可选中可改填充、非 PNG；拆分后重心与负空间重新平衡 [N19][N27][N28] |
| `ROUTE-06` | 笔画级逐笔书写 | **不进入渲染队列** | `false`（`CAP-F02`） | 只输出字体名称与授权、字重、字符列表、笔顺、时长 5 项人工清单；替代 = 逐词淡入并显式声明「不是逐笔」 [N17][N18][N20] |
| `ROUTE-07` | 3D 模型 / 可旋转模型 | **不进入渲染队列** | `false`（`CAP-F03` / `ANI-08`） | 多视角静态图 + 标注 + 占位框；不得用 3D 立体形状冒充 |
| `ROUTE-08` | 图表变化 | 原生图表数据更新 + 分步静态页；**禁止 Morph** | `auto` | 图表不 morph，只交叉淡出；`hard_veto` [N01][N04][N57] |

```yaml
capability_route:
  precedence: "false 能力 > HARD-04 > 用户明确指定 > 知识库推荐 > 默认"
  route_check:
    - "每个方案必须先标 route_id，再标 capability_level（字符串）"
    - "semi 项必须写 precondition 与 verify，缺一即标『待人工确认』"
    - "false 项只准出现在 manual_checklist，禁止出现在 animation_manifest.effects[]"
  fallback_matrix:
    ROUTE-02_fail: "降级为 p:fade + 两页静态状态对，并在交付说明写 downgrade_reason [N34][N35]"
    ROUTE-01_fail: "降级为 progressive disclosure 分页，不手写残缺 timing 树 [N33]"
    ROUTE-05_fail: "退回 ROUTE-04 字词级重排，声明『未做布尔解构』"
    ROUTE-06_fail: "逐词淡入 + 显式声明 + 人工清单，不得声称逐笔已完成"
  forbid:
    - "把 ROUTE-02 的效果写成 animMotion 路径动画"
    - "把 p:transition 追加在 p:timing 之后"
    - "删掉带动画的形状再重建（shape ID 变化会让 timing 目标失效） [N33]"
    - "用 PNG/GIF 冒充原生可编辑动画"
```

---

## 4. 自主审美判断引擎

### 4.1 四轴快速解析（S1 阶段完成，不等到渲染阶段）

```yaml
anim_axis_parsing:
  A1_scene:    "从 prompt / outline 抽 scene、audience、delivery_mode、venue；命中 prompt_keywords.scene → scene_presets → motion 档位"
  A2_structure: "从 outline 抽 page_role、relation（对比/演进/构成/因果/时间/流程）、是否有前后页共同对象"
  A3_focus:    "抽每页唯一结论与关键数据；判断是否需要单点强调、是否需要分步揭示"
  A4_style:    "从 tone 命中 STY-*；判断 motion 气质（克制 / 流畅 / 有戏剧性 / 无）与 CRD 档位"
  output: "anim_brief.yaml；四轴任一置信度 < 阈值时标 uncertain 并列出待确认项，不猜"
  speed_rule: "一次 kb_query 取 3–6 块：AG0 判定 + 场景 motion + 1 张 MO/MX/PA 卡 + 1 张 RY 卡 + 1 条 ANIM-H"
```

### 4.2 `anim_brief.yaml` 契约

```yaml
anim_brief:
  deck_id: "string"
  scene: "SCN-04"
  motion_preset: "high"                  # ref(scene_presets.motion)
  style: "STY-02"
  creativity_dial: "CRD-2"              # ref(creativity_dials)
  delivery_mode: "live_projector"       # live_projector / remote_share / pdf_handout / video_export
  reduced_motion: false
  audience: "投资人 / 媒体 / 内部团队"
  narrative_beats: ["开场建立世界", "产品揭幕", "三个能力递进", "数据佐证", "收束"]
  pages:
    - page_id: "P04"
      page_role: "reveal"
      conclusion: "新品把启动时间压到 1.2s"
      relation: "前后对比"
      common_objects: ["!!ProductHero"]
      need_animation: true
      animation_purpose: "建立 P03→P04 同一对象的关联并放大细节"
      candidate_routes: ["ROUTE-02", "ROUTE-03"]
      focus_count: 1
  uncertain: []
```

### 4.3 `anim_decision.yaml` 与 `anim_spec.yaml`

```yaml
anim_decision:
  page_id: "P04"
  gate_report: ["AG0:pass", "AG1:pass", "AG2:pass", "AG3:pass", "AG4:pass", "AG5:pending_preview"]
  chosen_route: "ROUTE-02"
  chosen_recipe: "REC-M04"
  score: 0.86
  hard_veto: []
  candidates:
    - {recipe: "REC-M04", family: "MX", score: 0.86, reason: "同名主图放大 + 裁剪，直接服务『看清细节』"}
    - {recipe: "REC-P02", family: "PA", score: 0.61, reason: "路径推动可用但与结论关联弱"}
    - {recipe: "REC-R06", family: "RY", score: 0.58, reason: "静态分步页，最稳但失去关联感"}
  diversity_rule: "3 个候选必须来自不同族（MX / PA / RY）；同族只保留最高分"
  rationale: "选择 Morph 状态对而非路径动画，因为本页的认知动作是『同一产品的局部放大』"
  risks: ["目标软件若为 2016 MSI 会退化为 Fade"]
  alternatives: ["静态前后对比双栏"]
  provenance: ["N02", "N14", "CAP-S03"]
```

```yaml
anim_spec:
  page_id: "P04"
  transition:
    kind: "morph"
    option: "byObject"
    applied_to: "P04"                   # 切换永远加在后一页
    duration_ref: "animation_rules.duration_s"
    fallback: "p:fade"
  motion_pairs:
    - object_name: "!!ProductHero"
      object_type: "picture"
      from: {x: "ref(PageSpec.P03)", scale: 1.0, crop: "none", rotation: 0}
      to:   {x: "ref(PageSpec.P04)", scale: "ref(layout_budget)", crop: "detail_window", rotation: 0}
      vertex_signature: "n/a"
      mapping_1to1: true
  element_effects:
    - shape_id: "s03"
      effect: "淡入"
      start: "after_previous"
      duration_ref: "animation_rules.duration_s"
      smooth_start: true
      smooth_end: true
      auto_reverse: false
  rhythm:
    stagger_ref: "animation_rules_ext.rhythm.stagger"
    grouping: "次要元素设 with_previous，压缩累计等待"
  accessibility:
    static_variant: true
    flash_per_second_max: 3
    auto_motion_over_5s: false
  verify:
    - "pptx_anim_validate 通过"
    - "F5 预览确认对象级移动而非整页淡出"
    - "无动画版同时交付"
```

### 4.4 场景矩阵（motion 档位 × 可用族）

| `scene_presets.motion` | 场景 | 元素动画 | Morph 状态对 | 路径动画 | 典型配方 | 约束 |
|---|---|---|---|---|---|---|
| `none` | SCN-02 内部周会、SCN-06 学术答辩 | 无 | 无 | 无 | `REC-R06` 静态分步 | `academic_motion=none`；`CNF-05` |
| `low` | SCN-01 经营分析、SCN-05 客户方案、SCN-09 政府汇报 | 结论条淡入 1 个 | 仅章节页 1 处 | 禁 | `REC-R06` | 数据页不加动画；`AUD-17` |
| `medium_low` | SCN-08 企业/品牌宣讲 | ≤2 淡入 | 封面/章节 1–2 处 | 禁 | `REC-M08` | 一册一种切换 |
| `medium` | SCN-03 路演、SCN-07 教学、SCN-10 Keynote | 分步揭示 ≤3 步 | 关联页 2–3 处 | ≤1 个/页 | `REC-M02`、`REC-P01` | 教学遵守分段原则 |
| `high` | SCN-04 产品发布 | ≤3，允许光扫 | 可成组使用 | ≤1 个/页 | `REC-M04`、`REC-P02` | 仍受 `ANI-01` 与 `AUD-17` 约束；片头慢镜头须 WAIVER |

> 冲突：用户要求 `motion=none` 场景做高动效 → `CNF-M01`；极简 `CRD-0` 要求光扫/文字云 → `CNF-M02`（沿用 `CNF-06` 的二选一逻辑）；PDF 传阅要求 Morph → `CNF-M03`；远程共享要求视差 → `CNF-M04`；同时要「逐笔拆分」与「全自动」→ `CNF-M05`（`CNF-10` 同义）；一页多个强调 → `CNF-M06`；前后页无共同对象却要 Morph → `CNF-M07`；`"morph"` + 图表变化 → `CNF-M08`。

### 4.5 `kb_query` 触发词表（新增，不改既有 `prompt_keywords`）

```yaml
kb_query_animation_triggers:
  necessity: ["要不要动画", "需要动效吗", "别加动画", "静态就好", "动画太多"]
  morph: ["平滑", "平滑切换", "Morph", "Magic Move", "翻转", "变身", "圆变方", "同名对象", "!!"]
  six_dims: ["位置变化", "放大缩小", "旋转角度", "形态变化", "裁剪", "水平翻转", "三维旋转"]
  text_split: ["文字拆分", "拆字", "笔画", "逐笔", "笔顺", "镂空字", "布尔", "剪除", "重组"]
  carousel: ["图片轮播", "多图切换", "展示细节", "局部放大", "放大镜", "动态目录"]
  path: ["路径动画", "动作路径", "自定义路径", "数字滚动", "数字跳动", "文件夹推动", "推开门", "创意封面"]
  transition: ["页面切换", "转场", "遮罩转场", "视差", "镜头推进", "时光机", "缩放定位", "Zoom"]
  rhythm: ["动画节奏", "缓动", "平滑开始", "错峰", "延迟", "时长", "自动翻转", "定格"]
  anti_ai: ["AI感", "土", "模板感", "去模板", "不要太花", "高级感"]
  query_discipline: "一次 3–6 块；命中后输出 ID 与出处；不得把整册塞进上下文"
```

---

## 5. 知识卡（40 张，全部为可解析 YAML）

> 字段固定十四项：`purpose / pairing / scenes / effect / choose_when / layout_rules / feedback_hook / typical_use / safety / capability_level / params / gate / unless / source_refs`。
> 与文字 / 图标 / 图表专项完全同构，解析器可直接复用；`capability_level` 一律字符串 `auto / semi / false`。
> `feedback_hook` 取值限定七种：`AB_PAIR / SLIDER / LOCAL_RESWAP / KEEP_REJECT / BATCH_TOGGLE / CAPTION_EDIT / FREE_TEXT`。
> **能力级说明**：40 张卡中 `auto` 16 / `semi` 24；`false` 能力（笔画级拆分 `ROUTE-06`、3D 模型 `ROUTE-07`）**刻意不设知识卡**，只由 `capability_routes` 与 `manual_checklist` 管理，避免下游把人工清单误当可调用技能。

### 5.1 MO-01…10 · Morph 六维原子卡

```yaml
knowledge_cards:
  - id: MO-01
    purpose: "同名对象跨页位移，建立两页之间的空间关联"
    pairing: "与 MO-02 大小变化、X1 颜色变化叠加；不与整页 Fade 同用"
    scenes: "流程推进、时间轴、地图聚焦、目录到章节"
    effect: "观众感知为同一对象在移动，而非换了一页；连续性最强、认知负担最低"
    choose_when: "AG0 命中『建立前后页同一对象关联』且两页确有共同对象"
    layout_rules: "起止坐标均落在安全区；终止位置与栅格对齐；不改变最终版式"
    feedback_hook: "AB_PAIR 对比有位移与纯淡入两版，选更有连续性的一版"
    typical_use: "P03 的 !!Hero 在左侧，P04 移到中央，P04 加 Morph byObject"
    safety: "对象名必须 !! 前缀且单页唯一；1:1 映射；切换加在后页"
    capability_level: "semi"
    params: ["object_name", "from_xy", "to_xy", "option=byObject"]
    gate: "CAP-S03 / AG1 / MQ-CP-01"
    unless: "两页无共同对象，或对象类型不同且未强制命名"
    source_refs: [N01, N02, N12, N57]
  - id: MO-02
    purpose: "同名对象跨页缩放，把注意力从整体收敛到局部"
    pairing: "与 MO-05 裁剪、X1 颜色；禁止与多对象同时放大"
    scenes: "产品揭幕、数据聚焦、组织层级下钻"
    effect: "形成镜头推近感；幅度越大越快，幅度越小越舒缓"
    choose_when: "结论是『看清某一部分』而非『展示全部』"
    layout_rules: "放大后的包围盒允许超出画布，但文字安全区不可被覆盖"
    feedback_hook: "SLIDER 调整缩放幅度，观察是否压迫正文"
    typical_use: "!!ProductHero 从 40% 画布放大到满版背景，正文移至安全区"
    safety: "超出画布部分需在 trim area 内可裁；禁止放大后遮挡结论条"
    capability_level: "semi"
    params: ["from_scale", "to_scale", "safe_area_check"]
    gate: "CAP-S03 / MQ-GO-02"
    unless: "页面有密集正文或数据标签，放大将降低可读性"
    source_refs: [N02, N12, N26, N57]
  - id: MO-03
    purpose: "平面旋转角度插值，表达状态转变或方向变化"
    pairing: "与 MO-01 位移、MO-04 形态；不与元素入场『陀螺旋』混为一谈"
    scenes: "流程转向、方案迭代、机械结构示意"
    effect: "比淡入更有『变化正在发生』的暗示；角度过大显得炫技"
    choose_when: "内容本身含方向/转向语义"
    layout_rules: "旋转中心固定；旋转过程中不穿越正文与低对比区"
    feedback_hook: "AB_PAIR 对比小角度与 0 度两版"
    typical_use: "箭头形对象从 0° 转到 45°，表示策略转向"
    safety: "区分切换层旋转（本卡）与 ANI-01 黑名单的元素旋转；冲突走 CNF-M01"
    capability_level: "semi"
    params: ["from_rotation", "to_rotation", "rotation_center"]
    gate: "CAP-S03 / MQ-CS-03"
    unless: "答辩、内部周会等 motion=none/low 场景"
    source_refs: [N02, N12, N53]
  - id: MO-04
    purpose: "形态变化（圆↔方、轮廓改变），表达概念转换"
    pairing: "与 X1 颜色、X2 文字；依赖 !! 强制命名"
    scenes: "概念重构、组织变形、品牌符号演化"
    effect: "视觉冲击强但语义弱，只在概念本身就是『变形』时使用"
    choose_when: "用户明确要变身/圆变方，或大纲含『从…变成…』"
    layout_rules: "编辑顶点形状前后顶点数大致相同、绘制方向一致"
    feedback_hook: "KEEP_REJECT 让用户确认形变是否仍可辨识"
    typical_use: "!!Shape1 在 P07 是圆形、P08 是方形，P08 加 Morph"
    safety: "带多个孔的形状无法几何平滑；顶点签名不匹配即降级并声明"
    capability_level: "semi"
    params: ["vertex_signature", "hole_count", "draw_direction"]
    gate: "CAP-S03 / MQ-CP-04"
    unless: "形状有洞、顶点数差异大、或形变只是装饰"
    source_refs: [N02, N05, N12, N60]
  - id: MO-05
    purpose: "裁剪窗口变化，做放大、滚动与局部强调"
    pairing: "与 MO-02 缩放、X1 去饱和还原；两页修饰参数须一致"
    scenes: "产品细节、长图滚动、证书墙、动态目录"
    effect: "比换页更像镜头移动；能同时保留整体与局部"
    choose_when: "同一素材需要展示不同局部，且局部有明确讲解点"
    layout_rules: "裁切区在两页尺寸与方向一致；用格式刷统一亮度/边缘"
    feedback_hook: "LOCAL_RESWAP 只换裁切窗口，保留其余状态"
    typical_use: "两页同尺寸产品图，分别裁出静音键与音量键为圆形放大"
    safety: "禁止裁掉主体识别特征；禁止两页裁剪比例不一致造成的跳变"
    capability_level: "semi"
    params: ["crop_window_from", "crop_window_to", "format_brush_id"]
    gate: "CAP-S03 / MQ-GO-04"
    unless: "素材分辨率不足以支撑放大后的清晰度"
    source_refs: [N02, N12, N14, N53]
  - id: MO-06
    purpose: "水平/垂直翻转，表达镜像、对照或正反面切换"
    pairing: "与 MO-01 位移、X1 颜色；不与镜像文字同用"
    scenes: "方案 A/B 对照、前后状态、产品正反面"
    effect: "翻转自带『换了一面』的语义，比淡入更有结构信号"
    choose_when: "大纲含对照/反面/镜像关系"
    layout_rules: "翻转后文字必须重建为可读文本，禁止镜像文字上屏"
    feedback_hook: "AB_PAIR 对照翻转与静态双栏"
    typical_use: "P05 对象水平翻转，从『问题面』切到『方案面』"
    safety: "文字、数字、品牌 Logo 不得随对象一起镜像"
    capability_level: "semi"
    params: ["flip_axis", "text_rebuild_required"]
    gate: "CAP-S03 / MQ-GO-05"
    unless: "对象内含不可重建的位图文字"
    source_refs: [N02, N50]
  - id: MO-07
    purpose: "颜色与格式属性插值，用色彩承担状态变化"
    pairing: "与 MO-01/02/03 任意组合；与去饱和轮播强绑定"
    scenes: "重点从总览收敛到单项、状态由未激活变激活"
    effect: "不移动也能强调，是最省认知负担的强调方式"
    choose_when: "需要强调但不想引入位移"
    layout_rules: "色值必须 ∈ theme 色板；强调色全册唯一"
    feedback_hook: "SLIDER 调整去饱和程度，检查重点是否突出"
    typical_use: "轮播页非重点图饱和度归零，重点图还原彩色"
    safety: "不得只靠颜色传达状态，须配文字或位置冗余"
    capability_level: "semi"
    params: ["from_color_token", "to_color_token", "saturation"]
    gate: "CAP-S03 / MQ-CS-02"
    unless: "色值跑出 theme，或受众有色觉辨识需求且无文字冗余"
    source_refs: [N02, N12, N57]
  - id: MO-08
    purpose: "文字与字符级重排（Words / Characters）"
    pairing: "与 MO-01 位移；不与笔画级拆分混称"
    scenes: "标题改写、回文造词、口号重组、关键词拆解"
    effect: "字自己移动的观感，适合封面/金句页；正文禁用"
    choose_when: "仅封面、章节、金句页，且文字量极少"
    layout_rules: "option=byWord 或 byChar；最终态必须是可编辑文本框"
    feedback_hook: "CAPTION_EDIT 让用户改字后重跑状态对"
    typical_use: "封面『重新定义』重排为『定义重新』制造转场"
    safety: "严禁声称是逐笔拆分；false 能力边界见 ROUTE-06"
    capability_level: "auto"
    params: ["option=byWord|byChar", "text_editable=true"]
    gate: "AG1 / MQ-CP-07"
    unless: "正文段落、数据标签、学术页"
    source_refs: [N02, N03, ANI06]
  - id: MO-09
    purpose: "三维旋转起止状态插值，制造空间翻转（官方支持）"
    pairing: "与 MO-01/02；按 §1.10 冲突处理采信官方"
    scenes: "产品结构、包装展示、发布会主视觉"
    effect: "空间感强、最易过火；只用于封面/章节"
    choose_when: "用户明确要求 3D 感且场景为 high motion"
    layout_rules: "起止三维旋转参数可复现；最终态回到可读正视"
    feedback_hook: "KEEP_REJECT 让用户确认是否过炫"
    typical_use: "背景图初始三维旋转，复制页改变角度，加 Morph 得伪 3D"
    safety: "C 级教程称组合/3D 后平滑失效，标 evidence_level=C 与 conflict_note；不得写成硬禁"
    capability_level: "semi"
    params: ["from_3d", "to_3d", "conflict_note"]
    gate: "CAP-S03 / MQ-PQ-06"
    unless: "motion=low/none、或目标版本不支持"
    source_refs: [N02, N12, N53]
  - id: MO-10
    purpose: "进入/退出的等效实现（对象移入移出画布、增删对象）"
    pairing: "与 MO-01；与 ANI-01 白名单的淡入互补"
    scenes: "要素登场的连贯转场、章节切换"
    effect: "比逐元素飞入更统一，因为由同一次切换驱动"
    choose_when: "多个元素需同时登场且不想堆 time line"
    layout_rules: "起页对象置于画布外、止页移入；或止页删除对象形成淡出"
    feedback_hook: "BATCH_TOGGLE 一次开关整组登场元素"
    typical_use: "P02 把卡片拖到画布外，P03 移入原位并加 Morph"
    safety: "画布外对象仍计入文件体积；禁止用飞入类元素动画冒充"
    capability_level: "semi"
    params: ["off_canvas_start", "object_added_or_removed"]
    gate: "CAP-S03 / MQ-RH-04"
    unless: "motion=none 或需要精确单击触发的逐步揭示"
    source_refs: [N02, N33, N59]
```

### 5.2 MX-01…10 · Morph 组合与场景卡

```yaml
knowledge_cards:
  - id: MX-01
    purpose: "文字部件解构重组（布尔剪除 + 状态对）"
    pairing: "与 MO-01/02/04、ROUTE-05；与镂空字共用几何前置"
    scenes: "发布会标题、品牌金句、中国风解构排版"
    effect: "机械零件式解构，专业度高；过度解构会丧失可读性"
    choose_when: "用户要『拆字/重组』且接受 semi 的几何预生成"
    layout_rules: "预生成 custGeom 最终路径；拆分后重建重心与负空间；空隙有目的"
    feedback_hook: "AB_PAIR 对比解构幅度两版，选仍可读的一版"
    typical_use: "P01 完整汉字，P02 部件散开并旋转缩放，P02 加 Morph"
    safety: "结果必须可选中可改填充、非 PNG；与逐笔书写严格区分"
    capability_level: "semi"
    params: ["boolean_op=fragment|subtract", "!!pairing", "centroid_rebalance"]
    gate: "CAP-S01 / CAP-S03 / MQ-CP-05"
    unless: "要求逐笔笔顺（→ ROUTE-06 false）"
    source_refs: [N19, N27, N28, N60]
  - id: MX-02
    purpose: "图片轮播（等比例裁剪 + 逐页状态对）"
    pairing: "与 MO-01/02/07；与 ANI-06 图片轮播同源"
    scenes: "多图展示、案例墙、证书与产品图集"
    effect: "总览到重点的连续收敛，避免缩略图看不清又放不下"
    choose_when: "同页图片 >4 张且需逐张讲解"
    layout_rules: "全部图统一比例裁剪；层级在选择窗格重排；每页当前图放大铺满"
    feedback_hook: "LOCAL_RESWAP 只替换当前重点图，保留其余状态"
    typical_use: "5 张图排成一列，复制 5 页逐页左移一张并把当前图放大"
    safety: "每页对象名保持一致；禁止复制粘贴后自动命名不同"
    capability_level: "semi"
    params: ["image_count", "crop_ratio", "z_order_map"]
    gate: "CAP-S03 / MQ-GO-06"
    unless: "图片不足 3 张（直接静态排版）"
    source_refs: [N13, N15, N16, N57]
  - id: MX-03
    purpose: "展示细节（局部裁剪为形状 + 叠放放大）"
    pairing: "与 MO-02/05；非重点图去饱和还原"
    scenes: "产品细节讲解、结构拆解、界面局部说明"
    effect: "从整体自然过渡到局部，观众不丢失上下文"
    choose_when: "需要讲 2–3 个局部且每个局部有明确标注"
    layout_rules: "两页同尺寸底图叠放；裁切为圆/圆角矩形；格式刷统一修饰"
    feedback_hook: "SLIDER 调整放大倍数与边缘柔化"
    typical_use: "P05 裁静音键、P06 裁音量键为圆形放大，P06 加 Morph"
    safety: "裁切区域方向/大小一致；否则播放顺序语义会错乱"
    capability_level: "semi"
    params: ["base_image_pair", "crop_shape", "brightness_brush"]
    gate: "CAP-S03 / MQ-GO-04"
    unless: "素材分辨率不足、或局部无讲解价值"
    source_refs: [N14, N12, N53]
  - id: MX-04
    purpose: "放大镜效果（图片 + 圆形布尔相交 + 移动圆形）"
    pairing: "与 MO-01/05、GO-05 相交运算"
    scenes: "产品局部巡览、地图聚焦、界面导览"
    effect: "镜头在画面上游走，比重新排版更连贯"
    choose_when: "同一张大图需要连续看多个位置"
    layout_rules: "复制产品图并放大，绘制圆形盖上运行相交，复制页只改圆形位置"
    feedback_hook: "LOCAL_RESWAP 只改圆形位置"
    typical_use: "P07 圆形在左上角，P08 移到右下角，两页加 Morph"
    safety: "布尔结果须为可编辑形状；顶点签名一致"
    capability_level: "semi"
    params: ["boolean_op=intersect", "circle_position_pair"]
    gate: "CAP-S01 / MQ-CP-04"
    unless: "布尔运算在目标通道不可用时退回静态局部图"
    source_refs: [N12, N19]
  - id: MX-05
    purpose: "动态图片目录（裁剪黑白 → 铺满还原色）"
    pairing: "与 MO-02/05/07；与 ANI-04 光扫可叠但不同页"
    scenes: "章节导航、目录页、案例索引"
    effect: "目录自己变成内容，兼具导航与氛围"
    choose_when: "目录项 ≥3 且每个有对应内容页"
    layout_rules: "三张裁剪黑白图 → 复制页只保留一张并铺满、还原颜色"
    feedback_hook: "AB_PAIR 对比有/无动态目录"
    typical_use: "P02 目录三图黑白，P03 第一张铺满全屏并加 Morph"
    safety: "还原色后的图片需满足文字对比度；必要时加蒙版"
    capability_level: "semi"
    params: ["desaturate_all", "restore_one", "full_bleed"]
    gate: "CAP-S03 / MQ-CS-02"
    unless: "目录项与内容页无对应关系"
    source_refs: [N12, N57]
  - id: MX-06
    purpose: "分层视差（近景大幅、远景小幅）"
    pairing: "与 MO-01/02；不得靠单独时长分层"
    scenes: "发布会主视觉、场景铺陈、氛围转场"
    effect: "空间层次明显，但大幅平移是前庭触发因素"
    choose_when: "high motion 且素材已拆成前/中/远景"
    layout_rules: "切换时长统一；只靠变化幅度差制造速度差；文字层保持静止"
    feedback_hook: "SLIDER 调整远景幅度，确认无眩晕感"
    typical_use: "远景山脉小幅左右移，近景主体大幅移，第二页加 Morph"
    safety: "reduced_motion 下必须替换为静态分层图；远程共享慎用"
    capability_level: "semi"
    params: ["layer_count", "delta_per_layer", "text_layer_static"]
    gate: "CAP-S03 / MQ-AC-03"
    unless: "motion=low/none、PDF 传阅、远程低帧共享"
    source_refs: [N26, N27, N38, N61]
  - id: MX-07
    purpose: "镂空文字转场（布尔剪除 + 图片层 + 平滑）"
    pairing: "与 MX-01、ROUTE-05、CRD-3 范围"
    scenes: "封面、章节页、金句页"
    effect: "文字成为窗口，画面从字腔透出，质感强但易过火"
    choose_when: "仅 CRD-3 允许的三类页，用户明确要创意文字"
    layout_rules: "矩形 + 文字执行剪除 → 图片置于下层 → 镂空矩形与背景同色"
    feedback_hook: "KEEP_REJECT 确认文字仍可读"
    typical_use: "深蓝底 + 镂空『锐演科技』，下层图片跨页散开重组"
    safety: "镂空腔不得压住断言与数字；品牌 Logo 不做镂空纹理"
    capability_level: "semi"
    params: ["boolean_op=subtract", "mask_color=background", "crd_scope"]
    gate: "CAP-S01 / MQ-GO-07"
    unless: "内页、数据页、正文页"
    source_refs: [N27, N28, N48]
  - id: MX-08
    purpose: "遮罩镜头推进（同名镂空遮罩位移/缩放）"
    pairing: "与 MO-01/02；与 MX-07 同几何但用途是转场"
    scenes: "电影感转场、局部显露、章节切换"
    effect: "视线被窗口引导，比整页淡入更有方向"
    choose_when: "需要在两页间建立『看到更多/更近』的关系"
    layout_rules: "背景图置于底层；黑色遮罩剪出圆孔；两页遮罩同名并改尺寸/位置"
    feedback_hook: "SLIDER 调整遮罩窗口尺寸"
    typical_use: "PeekMask 在 P09 放大 130% 并右移，P09 加 Morph"
    safety: "遮罩色必须与背景/下层一致，否则露出接缝"
    capability_level: "semi"
    params: ["mask_object_name", "window_from", "window_to"]
    gate: "CAP-S03 / MQ-GO-07"
    unless: "motion=low/none"
    source_refs: [N28, N25]
  - id: MX-09
    purpose: "时光机/回溯（前置页导出图排成一列 + 位移）"
    pairing: "与 MO-01；与 ANI-02 分步揭示互补"
    scenes: "教学回顾、长叙事收束、方案复盘"
    effect: "快速回到旧页面，帮听众重建上下文"
    choose_when: "讲稿明确出现『还记得前面…』"
    layout_rules: "页面导出图成列并组合；两页只改这一列的位置；文字另起层"
    feedback_hook: "AB_PAIR 对比回溯动效与静态缩略图"
    typical_use: "把 P03–P08 导出成图排成一列，P12 平移该列并加 Morph"
    safety: "导出图为位图，不得承载断言/数字；HARD-03 下只作背景"
    capability_level: "semi"
    params: ["thumbnail_strip", "offset_pair", "text_layer_separate"]
    gate: "CAP-S03 / MQ-GO-08"
    unless: "无明确回溯语义，或需要页内可编辑文字"
    source_refs: [N53, N56, N48]
  - id: MX-10
    purpose: "图表变化的合法替代（禁止 Morph 图表）"
    pairing: "与 CG0 数据闸、CX-* 图表族、progressive disclosure"
    scenes: "数据推演、季度对比、目标达成"
    effect: "用分步静态页表达数据变化，避免『图表只交叉淡出』的假动效"
    choose_when: "用户要求『柱子长起来/数字变起来』"
    layout_rules: "每页一个数据状态；数值与结论条同页同步；原生图表对象可编辑"
    feedback_hook: "BATCH_TOGGLE 一次开关整组数据分步页"
    typical_use: "P05 基准年柱图 → P06 加一根高亮柱 → P07 结论条"
    safety: "hard_veto = charts don't morph；禁止把图表截图做 Morph"
    capability_level: "auto"
    params: ["data_state_sequence", "native_chart=true"]
    gate: "AG0 / MQ-CP-10"
    unless: "无真实数据时输出 no_chart_output（图表专项 CG0）"
    source_refs: [N01, N04, N33, N57]
```

### 5.3 PA-01…10 · 路径动画卡

```yaml
knowledge_cards:
  - id: PA-01
    purpose: "数字滚动（四种实现路径的选型卡）"
    pairing: "与 ANI-03 强调、CX-* KPI 卡；不与图表截图同用"
    scenes: "发布会 KPI、路演增长数字、经营大盘"
    effect: "从 0 到目标值制造增长感；最终值必须与数据一致"
    choose_when: "关键数字唯一且需要被记住"
    layout_rules: "四法按通道选：路径+遮罩 / 切入+切出 / Morph+裁剪 / 动作路径+白遮罩"
    feedback_hook: "SLIDER 调整滚动速度，确认末位停住"
    typical_use: "一列 0–9 加直线路径，上下遮罩与背景同填充，末位定格"
    safety: "渐变/图片背景时遮罩须用『背景填充』而非纯色块；最终态须有可编辑数字文本框"
    capability_level: "auto"
    params: ["method", "target_value", "end_frame_hold", "mask_fill=background"]
    gate: "CAP-A07 / ANI-03 / MQ-GO-03"
    unless: "数字未被数据支撑（→ AG0 失败）"
    source_refs: [N22, N52, N53, N55, N56]
  - id: PA-02
    purpose: "文件夹/卡片推动，露出下层内容"
    pairing: "与 ANI-07、MX-08 遮罩；一页仅 1 个路径动画"
    scenes: "产品揭幕、功能展开、文件结构示意"
    effect: "『推开』动作自带因果，比直接出现更好懂"
    choose_when: "内容存在『遮挡 → 显现』关系"
    layout_rules: "短弧线路径；起终点在安全区；被遮内容在路径结束前不可读"
    feedback_hook: "LOCAL_RESWAP 只换被推动对象"
    typical_use: "文件夹图标沿短弧线推开，露出后面的产品图"
    safety: "路径不得穿越正文；不得多对象多路径交叉"
    capability_level: "auto"
    params: ["path_type=arc", "start_xy", "end_xy", "reveal_target"]
    gate: "CAP-A07 / ANI-07 / MQ-GO-01"
    unless: "motion=none/low，或本页已有另一路径动画"
    source_refs: [ANI07, N23, N24]
  - id: PA-03
    purpose: "线条生长（连接线按序绘出）"
    pairing: "与 ANI-02 分步揭示、流程图族"
    scenes: "流程、时间轴、系统架构、因果链"
    effect: "序列本身成为信息，是少数真正有助于理解的路径动画"
    choose_when: "大纲含明确的先后/因果顺序"
    layout_rules: "擦除方向与阅读方向一致；节点先于连线或同步"
    feedback_hook: "AB_PAIR 对比线生长与静态全图"
    typical_use: "三个节点依次淡入，两条连接线自左向右擦除"
    safety: "线不得压字；终点与节点锚点严格对齐"
    capability_level: "auto"
    params: ["direction", "node_order", "anchor_lock"]
    gate: "AG2 / MQ-GO-06"
    unless: "关系本身无需顺序（改用静态图）"
    source_refs: [N23, N50, N59]
  - id: PA-04
    purpose: "自定义手绘路径（不规则动线）"
    pairing: "仅与创意封面/片头；不与正式汇报同用"
    scenes: "创意片头、产品漫游、氛围循环"
    effect: "自由度最高，也最容易显得廉价"
    choose_when: "CRD-3 且 high motion，用户明确要创意动线"
    layout_rules: "手绘后编辑顶点微调；开启平滑开始/结束；关闭自动翻转定格终点"
    feedback_hook: "KEEP_REJECT 让用户决定是否保留"
    typical_use: "光点沿不规则曲线绕封面主视觉一周后停在标题旁"
    safety: "正式答辩/工作汇报禁用复杂手绘；复杂路径仅片头"
    capability_level: "semi"
    params: ["path_mode=freeform|curve|line", "smooth_start", "smooth_end", "auto_reverse=false"]
    gate: "AG3 / MQ-RH-06"
    unless: "motion=low/none 或交付方式为 PDF"
    source_refs: [N08, N24, N51]
  - id: PA-05
    purpose: "创意封面组合（旋转形状 + 旋转文字 + 倾斜）"
    pairing: "与 MO-03/09、文字专项 TX-01、图标 IX-*"
    scenes: "发布会封面、品牌大片、Keynote 开场"
    effect: "强风格化；元素多样时必须只有一个视觉焦点"
    choose_when: "封面且 style=STY-02/08、motion=high"
    layout_rules: "形状与文字旋转角差形成层次；倾斜角度小；标题保持可读"
    feedback_hook: "AB_PAIR 对比倾斜与端正两版"
    typical_use: "深色底斜切色块 + 轻微旋转标题 + 一条直线锚定视线"
    safety: "标题不得镜像或过度倾斜；断言与数字不落在倾斜层"
    capability_level: "semi"
    params: ["shape_rotation", "text_rotation", "skew", "focal_count=1"]
    gate: "AG3 / MQ-CS-04"
    unless: "品牌 VI 禁止变形、或 motion=low"
    source_refs: [N12, N48, N27]
  - id: PA-06
    purpose: "路径驱动页面切换（长条遮罩横移 / 镜头摇镜）"
    pairing: "与 MX-08、RY-03 节奏"
    scenes: "章节切换、场景平移、叙事过场"
    effect: "把切换变成有方向的镜头运动"
    choose_when: "相邻页存在空间/时间延续关系"
    layout_rules: "遮罩长度覆盖全高；横移方向与前页动线一致"
    feedback_hook: "SLIDER 调整横移距离"
    typical_use: "长条遮罩自左向右横移，露出下一章节"
    safety: "一册切换风格 ≤2 种；不得与 3D 立方体/翻页混用"
    capability_level: "semi"
    params: ["mask_bar", "direction", "transition_style_count"]
    gate: "AG4 / MQ-CS-01"
    unless: "motion=none/low"
    source_refs: [N25, N28, N50]
  - id: PA-07
    purpose: "近远透视 + 旋转 + 下划线 + 阴影的组合强调"
    pairing: "与形状专项 FX-*、文字专项 TX-02"
    scenes: "封面主标题、篇章序号、金句页"
    effect: "层次丰富但极易堆砌，需关闭效果测试"
    choose_when: "用户明确点名该组合，且为单一焦点页"
    layout_rules: "一次只用一种透视；单一光向；阴影只留一个落地阴影"
    feedback_hook: "BATCH_TOGGLE 逐项关闭效果对比"
    typical_use: "大数字加透视与轻微旋转，下划线定位，单层柔阴影"
    safety: "禁止多光源、混合模式、透明度堆叠；断言与数字不落在透视层"
    capability_level: "semi"
    params: ["perspective_count=1", "light_direction", "shadow_count=1"]
    gate: "AG4 / MQ-CS-05"
    unless: "内页、数据页、CRD-0/1"
    source_refs: [N12, N48, N49]
  - id: PA-08
    purpose: "编辑顶点 + 近远透视的路径变形"
    pairing: "与 MO-04 顶点签名、形状专项 GO-01..04"
    scenes: "流体感片头、形变标识、抽象概念"
    effect: "形变有手作感，但几何风险最高"
    choose_when: "用户明确要自由形变且接受 semi 验收"
    layout_rules: "编辑顶点前后数量与方向一致；路径点与形状顶点对应"
    feedback_hook: "LOCAL_RESWAP 只换顶点位置"
    typical_use: "两页同顶点数不规则形状，加透视与 Morph 形成缓慢变形"
    safety: "多洞形状无法几何平滑；顶点不匹配即降级并声明"
    capability_level: "semi"
    params: ["vertex_count", "draw_direction", "perspective_count=1"]
    gate: "CAP-S01 / MQ-CP-04"
    unless: "顶点签名不一致或无预览通道"
    source_refs: [N02, N12, N24]
  - id: PA-09
    purpose: "氛围循环（微动态背景 / 陀螺旋组合）"
    pairing: "与 RY-05 静动配比、图标专项 IX-*"
    scenes: "发布会待机页、片头铺垫、展台循环播放"
    effect: "让画面不空；但循环是最容易造成 AI 感与眩晕的地方"
    choose_when: "仅待机/片头，且不承载结论"
    layout_rules: "每个陀螺旋期间各不相同；一幕点一下、幕内几拍自动连播"
    feedback_hook: "BATCH_TOGGLE 一次关闭全部循环"
    typical_use: "多个同心圆环不同转速，配合一次性大动作与文字层"
    safety: ">5s 自动运动须提供停止方式；reduced_motion 下用静态姿态"
    capability_level: "semi"
    params: ["loop_count", "period_variance", "stop_control"]
    gate: "AG5 / MQ-AC-02"
    unless: "内容页、PDF 传阅、远程共享"
    source_refs: [N48, N55, N37, N41]
  - id: PA-10
    purpose: "多元素错峰联动（不同路径 / 不同延迟）"
    pairing: "与 RY-02 缓动、RY-03 分组"
    scenes: "能力矩阵登场、时间轴多点、数据入场"
    effect: "有节奏的层次感；同步齐闪则显廉价"
    choose_when: ">2 个元素同次登场且确有层级差异"
    layout_rules: "次要元素设 with_previous 压缩累计等待；错开延迟；最多 3 个动画事件"
    feedback_hook: "SLIDER 调整错峰间隔"
    typical_use: "三张卡片按 Z 动线依次淡入，各自延迟递增"
    safety: "不得让所有元素默认 2s 导致累计等待；不得出现多路径交叉"
    capability_level: "auto"
    params: ["stagger_ref", "grouping=with_previous", "event_count<=3"]
    gate: "AG4 / MQ-RH-03"
    unless: "motion=none 或元素本就应同时出现"
    source_refs: [N24, N61, N62, N50]
```

### 5.4 RY-01…10 · 节奏与组合策略卡

```yaml
knowledge_cards:
  - id: RY-01
    purpose: "时长契约（一律 ref，不写死数值）"
    pairing: "与全部 MO/MX/PA 卡"
    scenes: "所有含动效的页"
    effect: "短而一致显专业；过长拖沓、过短突兀"
    choose_when: "任何动画落盘前"
    layout_rules: "duration ∈ ref(animation_rules.duration_s)；超出须 WAIVER 并写 design_rationale"
    feedback_hook: "SLIDER 在区间内微调"
    typical_use: "片头氛围慢镜头走 WAIVER，其余统一取区间中值"
    safety: "B/C 级教程的 0.7s/1s/3s/1.5–2.5s 只取方向，不写进规则"
    capability_level: "auto"
    params: ["duration_ref", "waiver_reason"]
    gate: "AG4 / MQ-RH-01"
    unless: "AGENTS.md 的 HARD 另有更严约束时从其规定"
    source_refs: [N25, N26, N61, ANI01]
  - id: RY-02
    purpose: "缓动（平滑开始 / 平滑结束 / 关闭自动翻转）"
    pairing: "与 PA-04/10、Timing 属性"
    scenes: "所有位移与路径动画"
    effect: "默认线性显得机械；ease-in-out 更自然"
    choose_when: "路径动画或大幅位移"
    layout_rules: "开启 SmoothStart/SmoothEnd；AutoReverse=false；RewindAtEnd=false"
    feedback_hook: "AB_PAIR 对比线性与缓动两版"
    typical_use: "0.5s 位移两端各加平滑，结束定格终点"
    safety: "自动翻转会让动画结束后反向运动，破坏定格与后续对齐"
    capability_level: "auto"
    params: ["SmoothStart", "SmoothEnd", "AutoReverse=false"]
    gate: "AG4 / MQ-RH-02"
    unless: "刻意要弹性回弹且用户明确要求"
    source_refs: [N10, N11, N24, N62]
  - id: RY-03
    purpose: "分组触发（with_previous 压缩累计等待）"
    pairing: "与 PA-10、ANI-02"
    scenes: "多元素同时登场"
    effect: "把多个独立延迟合并成一次完整动作"
    choose_when: "同一次认知动作涉及多个次要元素"
    layout_rules: "主要元素 on_click / after_previous；次要元素 with_previous"
    feedback_hook: "BATCH_TOGGLE 一次切换分组"
    typical_use: "标题单击出现，三张卡片 with_previous 同时淡入"
    safety: "不得把所有元素都设 on_click 导致十次点击"
    capability_level: "auto"
    params: ["start_modes", "event_count", "group_map"]
    gate: "AG4 / MQ-RH-03"
    unless: "需要逐步揭示（用 ANI-02）"
    source_refs: [N09, N59, N61]
  - id: RY-04
    purpose: "静动配比（一页只让一处动）"
    pairing: "与 AG0、图标/文字专项的关闭效果测试"
    scenes: "所有场景"
    effect: "动静结合才有层次；全页满动画是典型 AI 感"
    choose_when: "每页动画方案定稿前做一次关闭测试"
    layout_rules: "关闭全部动效后静态版必须仍能独立表达结论"
    feedback_hook: "BATCH_TOGGLE 关闭全部动效对比静态版"
    typical_use: "发布会页只让主图放大，其余元素静止"
    safety: "静态版不成立说明动画在掩盖结构问题，应回 AG0 重做"
    capability_level: "auto"
    params: ["static_variant_pass", "animated_element_count"]
    gate: "AG0 / MQ-RH-05"
    unless: "用户明确要全动态片头（限封面，仍须静态替代）"
    source_refs: [N24, N50, N51, N47]
  - id: RY-05
    purpose: "一册切换风格一致性（≤2 种）"
    pairing: "与 PA-06、MO-*"
    scenes: "整册"
    effect: "统一才显专业；每页不同切换是模板感首因"
    choose_when: "S1 阶段确定 baseline，后续只允许章节页覆盖"
    layout_rules: "baseline = None/Fade/Morph 之一；章节页可叠加 1 种"
    feedback_hook: "BATCH_TOGGLE 全册统一切换"
    typical_use: "全册 Fade，三个章节页改用 Morph 状态对"
    safety: "禁止混用 Wipe / Reveal / Zoom / Morph 四种以上"
    capability_level: "auto"
    params: ["baseline_transition", "section_override_count"]
    gate: "AG4 / MQ-CS-01"
    unless: "用户明确要求多风格且接受 WAIVER"
    source_refs: [N50, N59, N61]
  - id: RY-06
    purpose: "静态分步页优先（progressive disclosure）"
    pairing: "与 AG0、N33 模板继承"
    scenes: "教学、答辩、远程共享、PDF 交付"
    effect: "放映时观感等价于进入动画，且跨软件零风险"
    choose_when: "AG0 判定动画非必需，或交付通道不可靠"
    layout_rules: "一页一个揭示步骤；新增元素 ID 连续；讲稿标停顿点"
    feedback_hook: "AB_PAIR 对比分步页与元素进入动画"
    typical_use: "三条要点拆成三页，每页多一条，放映时逐页推进"
    safety: "不得删掉带动画的形状再重建（shape ID 变化会使 timing 失效）"
    capability_level: "auto"
    params: ["reveal_steps", "shape_id_stable", "speaker_pauses"]
    gate: "AG0 / MQ-PQ-04"
    unless: "内容本身是连续动态系统且动画确实更易懂"
    source_refs: [N33, N42, N43, N59]
  - id: RY-07
    purpose: "强调唯一性（一页一个重点）"
    pairing: "与 ANI-03、图表专项 CHART-H"
    scenes: "数据页、KPI 页、结论页"
    effect: "第二个强调会摊薄第一个"
    choose_when: "任何强调动效落盘前"
    layout_rules: "一页唯一强调元素；颜色/放大/路径只用其中一种"
    feedback_hook: "SLIDER 调整强调强度"
    typical_use: "六根柱全灰，仅最高柱变色并轻微放大"
    safety: "禁止多处同时闪烁、反复闪烁、色相与位置双重强调"
    capability_level: "auto"
    params: ["focus_count=1", "emphasis_channel"]
    gate: "AG4 / MQ-RH-07"
    unless: "用户明确要求并列双重点且给出理由"
    source_refs: [ANI03, N50, N51]
  - id: RY-08
    purpose: "讲稿同步（时间邻近原则）"
    pairing: "与 AG2、备注讲稿"
    scenes: "现场演讲、教学、路演"
    effect: "动画与讲述同时到达才形成理解；早到或晚到都会分散注意"
    choose_when: "每个动画事件都要在备注里有一句对应讲稿"
    layout_rules: "标注 narration_anchor；预览时按讲稿节奏走一遍"
    feedback_hook: "CAPTION_EDIT 修改讲稿锚点"
    typical_use: "讲到『华东贡献六成』时高亮柱出现，而非提前"
    safety: "禁止自动定时让要点在讲之前出现"
    capability_level: "auto"
    params: ["narration_anchor", "preview_with_speaker_notes"]
    gate: "AG2 / MQ-RH-08"
    unless: "无人讲解的自动播放展台（须另设停止方式）"
    source_refs: [N44, N45, N46, N59]
  - id: RY-09
    purpose: "无障碍降级（reduced_motion / 闪光 / 循环）"
    pairing: "与 AG5、PA-09 氛围循环"
    scenes: "所有交付"
    effect: "保护前庭敏感与注意障碍受众，也是交付合规项"
    choose_when: "任何 >5s 自动运动、循环、视差、大幅缩放"
    layout_rules: "提供静态姿态；闪光 ≤3 次/秒；循环提供停止方式；同时交付无动画版"
    feedback_hook: "BATCH_TOGGLE 一次开关全部动效"
    typical_use: "视差封面在 reduced_motion 下替换为单张静态分层图"
    safety: "不得只在说明里写『可关闭』而没有实际无动画文件"
    capability_level: "auto"
    params: ["reduced_motion", "static_variant", "flash_per_second"]
    gate: "AG5 / MQ-AC-*"
    unless: "动画为信息本身所必需且无法用静态等价表达（须写明理由）"
    source_refs: [N37, N38, N39, N40, N41]
  - id: RY-10
    purpose: "交付前实机预览与兼容回退"
    pairing: "与 ROUTE-01/02、F5 预览"
    scenes: "所有含动效的交付"
    effect: "编辑视图正常不等于放映正常；不同版本可能退化"
    choose_when: "每次导出前，且必须在目标软件/目标设备上"
    layout_rules: "F5 逐页走一遍；检查对象级移动、无修复弹窗、无缺字体、无卡顿"
    feedback_hook: "KEEP_REJECT 让用户确认预览通过"
    typical_use: "旧版 2016 未打补丁时 Morph 退化为 Fade，交付说明写 downgrade_reason"
    safety: "单页动画节点过多会发卡；须保留无动画版并提示首次放映前预览"
    capability_level: "auto"
    params: ["preview_device", "validate_tool", "downgrade_reason"]
    gate: "AG5 / MQ-PQ-*"
    unless: "目标环境明确且已在本轮验证过（可复用上次记录）"
    source_refs: [N04, N29, N31, N33, N58, N61]
```

---

## 6. 多维、多组合策略库

### 6.1 组合打分（可计算）

```yaml
recipe_scoring:
  score: "0.35*语义贴合 + 0.25*能力可达 + 0.20*节奏合规 + 0.12*风格一致 + 0.08*去模板收益"
  hard_veto:
    - "AG0 不通过"
    - "capability_level=false 却进入 effects[]"
    - "chart → morph"
    - "元素动画数 > ref(animation_rules.max_per_page)"
    - "闪光 >3 次/秒 或 >5s 自动运动无停止方式"
    - "静态版不能独立表达结论"
  diversity: "3 个候选必须来自不同族（MX / PA / RY）；同族只留最高分"
  tie_break: "优先静态分步页（RY-06），其次 Morph 状态对，最后路径动画"
  output: "anim_decision.yaml 必须带 rationale / risks / alternatives / provenance"
```

### 6.2 六维 × 六维组合矩阵（30 组中可用 / 条件可用 / 禁用）

| 组合 | 判定 | 依据与用途 |
|---|---|---|
| 位置 × 大小 | ✅ 优先 | 最稳的镜头推近/远离 [N12][N57] |
| 位置 × 角度 | ✅ | 流程转向、方向变化 [N12] |
| 位置 × 形态 | ⚠️ 条件 | 需 `!!` 强制配对 + 顶点签名 [N02] |
| 位置 × 裁剪 | ✅ | 长图滚动、局部巡览 [N02][N14] |
| 位置 × 翻转 | ⚠️ 条件 | 文字须重建，禁止镜像上屏 [N02] |
| 大小 × 角度 | ⚠️ 条件 | 易显炫技，仅 high motion 封面 [N12] |
| 大小 × 形态 | ✅ | 概念变形 + 聚焦 [N02][N12] |
| 大小 × 裁剪 | ✅ 优先 | 展示细节 / 放大镜 [N12][N14] |
| 大小 × 翻转 | ❌ | 双重空间变换，语义混乱 |
| 角度 × 形态 | ⚠️ 条件 | 顶点方向须一致 [N02] |
| 角度 × 裁剪 | ❌ | 裁剪窗口随旋转产生接缝 |
| 角度 × 翻转 | ❌ | 叠加后无法辨识对象身份 |
| 形态 × 裁剪 | ❌ | 多洞/裁切几何不可同时插值 [N02] |
| 形态 × 翻转 | ⚠️ 条件 | 仅示意性表达 [N12] |
| 裁剪 × 翻转 | ❌ | 裁切方向语义冲突 |
| 任意维 × 颜色 | ✅ | 官方明确可同次组合 [N02] |
| 任意维 × 文字 | ⚠️ 条件 | 需 option=byWord/byChar 且文字可编辑 [N02] |
| 任意维 × 三维旋转 | ⚠️ 条件 | 采信官方支持，标 C 级冲突说明 [N02][N53] |
| 任意维 × 时间 | ✅ | 时长统一控制整页，靠幅度做视差 [N26] |
| 六维 × 光扫 | ⚠️ 条件 | 仅封面/章节，且不与多光源叠加 [ANI-04] |
| 六维 × 图表 | ❌ `hard_veto` | charts don't morph [N01][N04] |
| 六维 × 逐笔拆分 | ❌ `hard_veto` | false 能力 [CAP-F02] |
| 六维 × 元素入场飞入 | ❌ | 两套机制混用、起点落在中间帧 |
| 六维 × 多路径交叉 | ❌ | ANI-07 与 MQ-GO-01 |
| 六维 × 自动翻转 | ❌ | 破坏定格与栅格 [N24] |
| 六维 × 每页不同切换 | ❌ | RY-05 一致性 |
| 六维 × 视差 | ⚠️ 条件 | 需 reduced_motion 静态替代 [N26][N38] |
| 六维 × 循环 >5s | ⚠️ 条件 | 需停止方式 + 无动画版 [N37][N41] |
| 六维 × PDF 传阅 | ❌ | 交付通道不支持，输出无动画版 [N59] |
| 六维 × 远程共享 | ⚠️ 条件 | 建议降为静态分步 [N61] |
| 六维 × motion=none | ❌ `hard_veto` | 场景档位一票否决 |

### 6.3 可复制配方（12 个：REC-M01…09 / REC-P01 / REC-P02 / REC-R06）

```yaml
recipes:
  - id: REC-M01
    name: "同名主图位移 + 结论条淡入"
    dims: ["D1", "X1"]
    from: "P03 !!Hero 左侧，结论条未出现"
    to: "P04 !!Hero 居中，结论条淡入"
    route: "ROUTE-02 + ROUTE-01"
    gate: "AG0/AG1/AG2"
    verify: "F5 确认主图对象级移动且结论条在移动结束后出现"
  - id: REC-M02
    name: "教学分步揭示三卡"
    dims: ["D1"]
    from: "P05 仅问题卡"
    to: "P06/P07 依次加入原理卡、示例卡"
    route: "ROUTE-01 / RY-06"
    gate: "AG2 segmenting"
    verify: "每页一次认知动作，讲稿有停顿锚点"
  - id: REC-M03
    name: "图片轮播四图"
    dims: ["D1", "D2", "X1"]
    from: "P08 四图等比例排一列，全部去饱和"
    to: "P09 整体左移一张，第二图放大铺满并还原颜色"
    route: "ROUTE-03"
    gate: "MQ-GO-06 / MQ-CS-02"
    verify: "层级一致、裁切比例一致、重点唯一"
  - id: REC-M04
    name: "展示细节双局部"
    dims: ["D2", "D5", "X1"]
    from: "P10 同尺寸底图 + 圆形裁出局部 A"
    to: "P11 圆形裁出局部 B，格式刷保持修饰一致"
    route: "ROUTE-03"
    gate: "MQ-GO-04"
    verify: "两页裁切方向/大小一致，播放顺序与讲解顺序一致"
  - id: REC-M05
    name: "布尔解构标题"
    dims: ["D1", "D3", "D4"]
    from: "P01 完整汉字"
    to: "P02 部件散开 + 轻微旋转缩放"
    route: "ROUTE-05"
    gate: "CAP-S01 / MQ-CP-05"
    verify: "结果可选中可改填充、非 PNG；仍可读"
  - id: REC-M06
    name: "放大镜巡览"
    dims: ["D1", "D5"]
    from: "P12 产品图 + 圆形相交在左上"
    to: "P13 圆形移到右下"
    route: "ROUTE-05"
    gate: "CAP-S01 / MQ-CP-04"
    verify: "布尔结果可编辑、顶点签名一致"
  - id: REC-M07
    name: "镂空文字封面"
    dims: ["D1", "D2", "X1"]
    from: "P00 深底 + 分散图片 + 镂空矩形"
    to: "P01 图片重组，镂空腔透出主视觉"
    route: "ROUTE-05"
    gate: "CRD-3 / MQ-GO-07"
    verify: "文字可读，断言不压在字腔"
  - id: REC-M08
    name: "章节遮罩推进"
    dims: ["D1", "D2"]
    from: "P14 黑色镂空遮罩窗口较小"
    to: "P15 同名遮罩放大并右移"
    route: "ROUTE-02"
    gate: "RY-05"
    verify: "遮罩色与背景一致，无接缝"
  - id: REC-M09
    name: "分层视差开场"
    dims: ["D1", "D2", "X4"]
    from: "P00 前中远景分层静止"
    to: "P01 远景小幅、近景大幅，文字层不动"
    route: "ROUTE-02"
    gate: "AG5 / MQ-AC-03"
    verify: "reduced_motion 下有静态替代"
  - id: REC-P01
    name: "数字滚动（路径 + 背景遮罩）"
    dims: ["path"]
    from: "0–9 数字列，遮罩与背景同填充"
    to: "直线路径滚动，末位定格"
    route: "ROUTE-01"
    gate: "ANI-03 / MQ-GO-03"
    verify: "最终值 = 结论条数字；有可编辑数字文本框"
  - id: REC-P02
    name: "文件夹推动揭幕"
    dims: ["path"]
    from: "文件夹覆盖产品图"
    to: "短弧线推开，露出产品"
    route: "ROUTE-01"
    gate: "ANI-07 / MQ-GO-01"
    verify: "路径不穿正文，本页仅 1 个路径动画"
  - id: REC-R06
    name: "静态分步页（无动画分支默认）"
    dims: []
    from: "要点一"
    to: "要点一 + 二，再到三"
    route: "RY-06"
    gate: "AG0 fail 时强制"
    verify: "放映逐页推进，静态版可独立表达结论"
```

---

## 7. 工程实现契约（本册「实现」部分）

### 7.1 OOXML 落盘顺序与 Morph 双分支

```xml
<!-- p:sld 子元素顺序固定：cSld → clrMapOvr → transition → timing [N36] -->
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
       xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
       xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main"
       mc:Ignorable="p159">
  <p:cSld>...</p:cSld>
  <p:clrMapOvr>...</p:clrMapOvr>
  <mc:AlternateContent>
    <mc:Choice Requires="p159">
      <p:transition spd="med" advClick="1">
        <p159:morph option="byObject"/>
      </p:transition>
    </mc:Choice>
    <mc:Fallback>
      <p:transition spd="med" advClick="1"><p:fade/></p:transition>
    </mc:Fallback>
  </mc:AlternateContent>
  <p:timing>...</p:timing>
</p:sld>
```

```yaml
ooxml_rules:
  order: "p:transition 必须在 p:timing 之前；追加第二个裸 p:transition 兄弟节点会被 PowerPoint 拒绝 [N29][N35][N36]"
  morph_namespace: "http://schemas.microsoft.com/office/powerpoint/2015/09/main"
  morph_options: ["byObject", "byWord", "byChar"]
  wrapper: "morph 必须包在 mc:AlternateContent 内，Choice Requires=p159，Fallback 放 p:fade [N06][N07][N34][N35]"
  object_name: "两页对象名一致且以 !! 开头；1:1 映射；单页内唯一 [N02]"
  timing_tree: "p:timing → p:tnLst → p:par(tmRoot) → p:seq(mainSeq) → ...；stCondLst 不能为空 [N29][N31]"
  shape_id: "动画按 shape id 定位；修改已有形状而非删除重建 [N33]"
  validation: "pptx_anim_validate 检查元素顺序、空条件列表、动画目标是否指向真实形状 [N30][N31]"
  node_budget: "单页动画节点超过 25 会放映发卡，必须拆页 [N29][N31]"
  delivery: "同时输出无动画版；交付说明提示首次放映前 F5 预览 [N29][N31]"
```

### 7.2 `motion_pair.yaml`（状态对，喂给渲染器）

```yaml
motion_pair:
  pair_id: "MP-P04-01"
  from_slide: "P03"
  to_slide: "P04"
  transition_on: "P04"
  effect_option: "byObject"
  objects:
    - object_name: "!!ProductHero"
      object_type: "picture"
      mapping_1to1: true
      from_state: {x: 2.1, y: 1.8, w: 4.2, h: 3.0, rotation: 0, crop: "none", fill: "theme.muted"}
      to_state:   {x: 0.0, y: 0.0, w: 13.333, h: 7.5, rotation: 0, crop: "none", fill: "theme.primary"}
      vertex_signature: "n/a"
      hole_count: 0
  checks:
    - "两页 object_name 完全一致（区分大小写与空格）"
    - "object_type 一致，或已用 !! 强制配对"
    - "自定义形状顶点数与绘制方向一致"
    - "无图表对象"
    - "起止状态均满足安全区与对比度"
  on_fail: "输出 downgrade_reason + p:fade 回退，不静默"
```

### 7.3 `animation_manifest.json`（喂给 `dsh-pptx-anim`）

```json
{
  "deck_id": "deck-2026-Q4",
  "source_pptx": "output/deck.pptx",
  "target_pptx": "output/deck_anim.pptx",
  "static_variant_required": true,
  "pages": [
    {
      "slide": 4,
      "preset": "cards",
      "transition": "fade",
      "shape_order": ["s01", "s02", "s03"],
      "effects": [
        {"shape_id": "s03", "effect": "fade", "start": "after_previous", "duration_ref": "animation_rules.duration_s"}
      ],
      "morph": {
        "enabled": true,
        "option": "byObject",
        "motion_pair": "MP-P04-01",
        "capability_level": "semi",
        "verify": "F5 预览确认对象级移动"
      }
    }
  ],
  "false_items": [],
  "gate_report": ["AG0:pass", "AG1:pass", "AG2:pass", "AG3:pass", "AG4:pass", "AG5:pending_preview"]
}
```

> `false_items` 必须为空才能调用 `pptx_animate`；任何 false 能力需求改走 `manual_checklist`，由 `GAT-C` 拦截。

### 7.4 降级链

```yaml
degrade_chain:
  steps:
    - "AG0 不通过 → no_animation_output + 静态分步页，绝不为了有动效硬加"
    - "ROUTE-02 前置不满足 → 输出命名清单让用户核对，标『待人工确认』"
    - "p159:morph 目标版本不支持 → mc:Fallback 的 p:fade 生效，写 downgrade_reason"
    - "自定义形状顶点签名不匹配 → 退回保守形状或静态前后对比"
    - "ROUTE-01 timing 写入失败 → 退回 progressive disclosure，不手写残缺 timing 树"
    - "ROUTE-05 布尔几何不可用 → 退回 ROUTE-04 字词级重排并声明『未做布尔解构』"
    - "ROUTE-06 要求逐笔 → 只给人工清单 + 逐词淡入，显式声明『不是逐笔』"
    - "远程共享/PDF 交付 → 直接输出无动画版，不尝试保留动效"
    - "全部失败 → 报 F17/F19 + 3 个互斥人工候选，重试上限 2 次"
  forbid: ["编造动画已完成", "用 GIF/视频冒充原生动画", "静默换劣质近似", "把失败配方直接入库"]
```

---

## 8. 节奏与审美细则

| 维度 | 规则 | 判据 |
|---|---|---|
| 数量 | 元素动画数 ≤ `ref(animation_rules.max_per_page)`；路径动画 ≤1/页 | `AUD-17` / `ANI-07` |
| 时长 | ∈ `ref(animation_rules.duration_s)`；越界须 WAIVER | `RY-01` |
| 缓动 | 位移类开 SmoothStart/SmoothEnd；AutoReverse=false；终点定格 | `RY-02` / [N10][N24] |
| 错峰 | 次要元素 with_previous；多元素错开延迟；不同循环不同周期 | `RY-03` / `PA-09` |
| 分组 | 一次认知动作 = 一个动画事件组，不逐项单击 | `RY-03` / [N61] |
| 静动比 | 关闭全部动效后静态版必须成立 | `RY-04` |
| 一致性 | 全册切换风格 ≤2 种；同类内容同效果 | `RY-05` / [N50] |
| 强调 | 一页一个重点，颜色/放大/路径只用一种 | `RY-07` |
| 讲稿 | 每个动画事件有 narration_anchor，时间邻近 | `RY-08` / [N44] |
| 层级 | 动画沿 Z/F 动线，结论不最后才淡淡出现 | `ANI-02` / `AUD-09` |
| 风格 | 稳定用短淡入；发布会可 Morph；文艺用慢速交叉淡入；中国风禁科技光扫 | `§4.4` / `CNF-*` |
| 去冗 | 全册同类页不重复同一创意动画（防套路化） | `§9` |

---

## 9. 降低 AI 痕迹专章

| # | 模板感信号 | 去模板动作 |
|---|---|---|
| 1 | 每页都有淡入 | AG0 逐页判定，无收益页输出 no_animation_output |
| 2 | 一键罐头动画 | 每个效果写 rationale，说明它对应哪一次认知动作 |
| 3 | 飞入/弹跳/旋转/逐字 | 命中 `animation_rules.blacklist` 即拒，改淡入/擦除/静态分步 |
| 4 | 3D 立方体、翻页、涡流切换 | 只保留 None/Fade/Morph/Push 中的 ≤2 种 |
| 5 | 每页切换都不同 | `RY-05` 统一 baseline |
| 6 | 动画与结论无关 | 关闭测试：静态版不成立则回 AG0 重做 |
| 7 | 箭头绕对象转三圈才指向重点 | 路径改为短弧线，一次到位 |
| 8 | 震动、闪白、冲击模糊、速度线 | 廉价冲击清单，全部禁用 |
| 9 | 全屏发光数据流/抽象科技感 | 要求至少一半画面是真实场景（沿用图标/图片专项口径） |
| 10 | 与内容无关的开场 | 开场从本册结论里长出来，禁用通用片头 |
| 11 | 结尾总结三联画 + 三词收尾 | 换成一句可反对的判断 + 静态收束 |
| 12 | 全部元素默认时长同步齐闪 | 错峰 + 分组 + 缓动 |
| 13 | 自动翻转回弹、循环不停 | 关闭 AutoReverse；循环给停止方式 |
| 14 | 远程共享仍用高动效 | 降级为静态分步页 |

```yaml
anti_ai_veto:
  veto:
    - "每页都有动画且无逐页 rationale → 一票否决"
    - "动画与结论条无关（关闭动效后结论仍不明） → 一票否决"
  editorial_log:
    - "第 1 次编辑：删掉所有不服务结论的动效，看静态版是否成立"
    - "第 2 次编辑：只为『关联 / 分步 / 强调 / 因果』四类动作保留动效"
    - "第 3 次编辑：统一时长、缓动、切换风格，补静态变体与预览记录"
  requirement: "交付必须附 design_rationale / risks / alternatives / provenance / gate_report"
```

---

## 10. 质量校验：七族 56 项（全部可计算，映射到 `AuditReport.gates[]`）

| ID | 检查项 | 判定 | 级别 |
|---|---|---|---|
| MQ-ND-01 | 是否有逐页 AG0 判定记录 | 缺任一页即失败 | P0 |
| MQ-ND-02 | 无收益页是否输出 no_animation_output | 否则失败 | P0 |
| MQ-ND-03 | 静态版能否独立表达结论 | 关闭动效后检查 | P0 |
| MQ-ND-04 | motion=none 场景是否仍有动效 | 有即 `hard_veto` | P0 |
| MQ-ND-05 | 动画目的是否属于四类（关联/分步/强调/因果） | 装饰类失败 | P1 |
| MQ-ND-06 | 是否逐页写 rationale | 缺即失败 | P1 |
| MQ-ND-07 | 是否给出 3 个跨族候选 | 少于 3 或同族即失败 | P1 |
| MQ-ND-08 | 是否记录了被否决方案与原因 | 缺即失败 | P2 |
| MQ-CP-01 | `!!` 对象名两页完全一致（含大小写空格） | 字符串精确比对 | P0 |
| MQ-CP-02 | 切换是否加在后一页 | 检查 slide index | P0 |
| MQ-CP-03 | `option` 是否为 byObject/byWord/byChar | 枚举校验 | P0 |
| MQ-CP-04 | 自定义形状顶点数/绘制方向一致、无多洞 | 几何签名比对 | P0 |
| MQ-CP-05 | 布尔结果是否可选中可改填充、非 PNG | 对象类型检查 | P0 |
| MQ-CP-06 | `!!` 映射是否 1:1 且单页唯一 | 计数检查 | P0 |
| MQ-CP-07 | 字词级重排的最终态是否为可编辑文本 | 对象类型检查 | P0 |
| MQ-CP-08 | false 能力是否只在 manual_checklist | `GAT-C` 扫描 | P0 |
| MQ-CP-09 | semi 项是否写 precondition 与 verify | 字段完整性 | P0 |
| MQ-CP-10 | 图表是否被 Morph | 有即 `hard_veto` | P0 |
| MQ-GO-01 | 路径起终点是否在安全区、是否穿正文 | 坐标碰撞 | P0 |
| MQ-GO-02 | 放大后包围盒是否遮挡结论条/断言 | 层级与包围盒检查 | P0 |
| MQ-GO-03 | 数字滚动末位定格值 = 结论条数字 | 数值比对 | P0 |
| MQ-GO-04 | 两页裁切窗口尺寸/方向是否一致 | 参数比对 | P1 |
| MQ-GO-05 | 翻转后文字是否重建为可读文本 | 镜像文字检测 | P0 |
| MQ-GO-06 | 元素动画起点是否落在 Morph 中间帧 | 时间轴检查 | P1 |
| MQ-GO-07 | 遮罩色是否与背景一致、无接缝 | 像素/填充比对 | P1 |
| MQ-GO-08 | 位图回溯层是否承载了断言或数字 | 内容检查 | P1 |
| MQ-RH-01 | 元素动画数 ≤ ref(max_per_page) | 计数 | P0 |
| MQ-RH-02 | 时长 ∈ ref(duration_s)，越界有 WAIVER | 数值比对 | P0 |
| MQ-RH-03 | 是否关闭 AutoReverse / RewindAtEnd | 属性检查 | P1 |
| MQ-RH-04 | 全册切换风格 ≤2 种 | 去重计数 | P1 |
| MQ-RH-05 | 一页是否只有一个强调 | 计数 | P1 |
| MQ-RH-06 | 复杂手绘路径是否仅用于片头 | 页角色检查 | P1 |
| MQ-RH-07 | 次要元素是否 with_previous 分组 | 枚举检查 | P2 |
| MQ-RH-08 | 每个动画事件是否有 narration_anchor | 备注字段检查 | P1 |
| MQ-CS-01 | 同类内容是否用同一动画效果 | 分组比对 | P1 |
| MQ-CS-02 | 动画中色值是否 ⊆ theme | 色值集合 | P0 |
| MQ-CS-03 | 旋转/翻转是否命中元素入场黑名单（应否） | 层归属检查 | P1 |
| MQ-CS-04 | 封面组合是否只有一个视觉焦点 | 焦点计数 | P1 |
| MQ-CS-05 | 是否出现多光源/混合模式/透明度堆叠 | 属性检查 | P1 |
| MQ-CS-06 | 品牌 VI 元素是否被变形 | 白名单检查 | P1 |
| MQ-AC-01 | 闪光是否 ≤3 次/秒 | 频率计算 | P0 |
| MQ-AC-02 | >5s 自动运动是否有停止方式 | 控件/说明检查 | P0 |
| MQ-AC-03 | 视差/大幅缩放是否有 reduced_motion 静态替代 | 变体检查 | P0 |
| MQ-AC-04 | 是否不只靠颜色传达状态 | 冗余检查 | P1 |
| MQ-AC-05 | 是否同时交付无动画版 | 文件存在性 | P0 |
| MQ-AC-06 | 静态变体是否保留全部信息 | 内容比对 | P0 |
| MQ-PQ-01 | `p:transition` 是否排在 `p:timing` 之前 | XML 顺序 | P0 |
| MQ-PQ-02 | morph 是否包在 mc:AlternateContent 且 Fallback=p:fade | XML 结构 | P0 |
| MQ-PQ-03 | `stCondLst` 是否非空 | XML 检查 | P0 |
| MQ-PQ-04 | 动画目标 shape id 是否指向真实形状 | 引用检查 | P0 |
| MQ-PQ-05 | 单页动画节点是否 ≤25 | 计数 | P1 |
| MQ-PQ-06 | 3D 旋转是否标 C 级冲突说明 | 字段检查 | P2 |
| MQ-PQ-07 | 是否有 downgrade_reason（当发生回退） | 字段检查 | P0 |
| MQ-PQ-08 | 是否有 F5 实机预览记录 | 记录存在性 | P0 |
| MQ-PQ-09 | PDF/远程交付是否输出静态版 | 交付模式检查 | P0 |
| MQ-PQ-10 | 目标软件打开是否不弹修复、无缺字体 | 实机检查 | P0 |

> 失败沿用既有失败码 `F17`（动画超限/备注缺失）与 `F19`（兼容失败）；新增细节写入 `AuditReport.failures[].code` 用上表 ID。

---

## 11. 启发式卡 ANIM-H01…18

```yaml
heuristics:
  - id: ANIM-H01
    condition: "用户说『加点动画』但大纲无动态/分步/关联语义"
    tendency: "先给 no_animation_output 与静态分步页，再问是否确有引导需求"
    because: "瞬时信息效应与静态关键帧的可回看优势 [N42][N43]"
    unless: "大纲含明确流程、因果链或产品揭幕"
    alternatives: ["静态前后对比", "progressive disclosure"]
    counter_example: "教学讲打气筒工作原理，动画确实优于静态 [N45]"
    gate_type: HARD
    evidence_level: A
    source_refs: [N42, N43, N45]
  - id: ANIM-H02
    condition: "前后页存在同一对象且结论是『变成/更近/移到』"
    tendency: "优先 Morph 状态对，而不是给对象加元素路径动画"
    because: "Morph 由两页状态差自动插值，语义最贴合且不需要手写 animMotion [N01][N02]"
    unless: "无共同对象或目标版本不支持"
    alternatives: ["静态前后对比双栏", "分步静态页"]
    counter_example: "图表变化不能 Morph，只交叉淡出 [N04]"
    gate_type: HARD
    evidence_level: A
    source_refs: [N01, N02, N04, N57]
  - id: ANIM-H03
    condition: "提示词含『翻转/角度/形态/裁剪』"
    tendency: "判定为切换层 Morph 维度，不按 ANI-01 入场黑名单拒绝"
    because: "transition 与 animation 是两套机制，黑名单只约束元素入场 [§0.5]"
    unless: "用户明确要元素入场旋转（陀螺旋/飞入旋转）"
    alternatives: ["CNF-M01 二选一", "静态对照"]
    counter_example: "给要点加陀螺旋入场仍属黑名单"
    gate_type: SOFT
    evidence_level: A
    source_refs: [N02, ANI01]
  - id: ANIM-H04
    condition: "要求『文字拆分动画』"
    tendency: "先分三级：字词级 auto / 部件级 semi / 笔画级 false，再分别给方案"
    because: "三种粒度能力级完全不同，混称会导致虚报 [N17][N19][N21]"
    unless: "用户只要标题重排（直接 MO-08）"
    alternatives: ["逐词淡入并显式声明不是逐笔", "人工清单"]
    counter_example: "把逐字淡入汇报成『笔画拆分已完成』是 ANIM-A03"
    gate_type: HARD
    evidence_level: A
    source_refs: [N17, N18, N19, N20, N21]
  - id: ANIM-H05
    condition: "两页对象名不一致或复制粘贴后自动命名"
    tendency: "先统一改成 !!Name 并检查 1:1，再写 morph"
    because: "名称不匹配会静默退化为整页淡出 [N02][N03]"
    unless: "刻意要整页淡出"
    alternatives: ["p:fade + downgrade_reason"]
    counter_example: "圆形与方形用 !!Shape1 可强制互变"
    gate_type: HARD
    evidence_level: A
    source_refs: [N02, N03, N05, N60]
  - id: ANIM-H06
    condition: "自定义形状带编辑顶点或含多个孔"
    tendency: "先比对顶点数与绘制方向，不匹配就降级"
    because: "官方明确多洞形状无法几何平滑、顶点需同构 [N02]"
    unless: "改用预设几何形状"
    alternatives: ["保守形状", "静态形变对照"]
    counter_example: "圆↔方（预设几何）可正常 morph"
    gate_type: HARD
    evidence_level: A
    source_refs: [N02, N12]
  - id: ANIM-H07
    condition: "用户要求图表『动起来/柱子长起来』"
    tendency: "拒绝 chart→morph，改分步静态页 + 原生图表数据更新"
    because: "charts don't morph，只交叉淡出 [N01][N04][N57]"
    unless: "是形状填充数据的自定义几何（CHT-08）"
    alternatives: ["多页数据状态", "结论条 + 高亮柱"]
    counter_example: "把图表截图做 Morph 会得到假动效"
    gate_type: HARD
    evidence_level: A
    source_refs: [N01, N04, N33, N57]
  - id: ANIM-H08
    condition: "数字滚动但背景是渐变或图片"
    tendency: "遮罩改用『幻灯片背景填充』而非纯色块"
    because: "纯色块在渐变/图片背景上会露出两块补丁 [N22]"
    unless: "背景为纯色"
    alternatives: ["切入+切出组合", "Morph+裁剪"]
    counter_example: "白底页面用白色遮罩是安全的"
    gate_type: HARD
    evidence_level: B
    source_refs: [N22, N52]
  - id: ANIM-H09
    condition: "多个元素需要同时登场"
    tendency: "次要元素设 with_previous，把多个延迟合并成一次动作"
    because: "默认多段独立延迟会造成累计等待 [N61]"
    unless: "需要逐步揭示（ANI-02）"
    alternatives: ["静态分步页"]
    counter_example: "三条要点逐条讲，应逐条 on_click"
    gate_type: SOFT
    evidence_level: B
    source_refs: [N09, N59, N61]
  - id: ANIM-H10
    condition: "动画结束出现回弹或位置漂移"
    tendency: "关闭 AutoReverse 与 RewindAtEnd，开 SmoothStart/SmoothEnd"
    because: "自动翻转会反向运动；默认线性显机械 [N10][N24][N62]"
    unless: "用户明确要弹性回弹"
    alternatives: ["静态定格"]
    counter_example: "氛围循环刻意要往复，但须给停止方式"
    gate_type: SOFT
    evidence_level: A
    source_refs: [N10, N11, N24, N62]
  - id: ANIM-H11
    condition: "发布会/片头要求 1.5–2.5s 慢镜头"
    tendency: "允许，但走 WAIVER 写 design_rationale，不写进规则"
    because: "数值必须 ref(decision-tables.json)，教程口径互不一致 [N24][N26][N61]"
    unless: "AGENTS.md 有更严硬闸"
    alternatives: ["回到区间中值", "静态分镜"]
    counter_example: "内部周会用 3s 切换明显拖沓"
    gate_type: SOFT
    evidence_level: C
    source_refs: [N24, N25, N26, N61]
  - id: ANIM-H12
    condition: "目标为 PDF 传阅 / 打印 / 远程屏幕共享"
    tendency: "直接输出无动画版 + 静态分步页"
    because: "堆叠对象在 PDF 中不可读、共享常丢帧 [N59][N61]"
    unless: "另有现场放映版本单独交付"
    alternatives: ["内嵌视频（需显式声明非原生动画）"]
    counter_example: "现场投影且已 F5 验证可保留"
    gate_type: HARD
    evidence_level: B
    source_refs: [N33, N58, N59, N61]
  - id: ANIM-H13
    condition: "场景为学术答辩 / 内部周会 / motion=none"
    tendency: "一票否决所有动效，输出 no_animation_output"
    because: "academic_motion=none 与 ANI-01 正式汇报无动效 [ANI-01]"
    unless: "用户明确覆盖且接受 CNF-M01 记录"
    alternatives: ["静态分步页"]
    counter_example: "教学课件 motion=medium 可保留分步揭示"
    gate_type: HARD
    evidence_level: A
    source_refs: [ANI01, N59]
  - id: ANIM-H14
    condition: "要用视差、大幅缩放或整页滑移"
    tendency: "必须同时产出 reduced_motion 静态替代与停止方式"
    because: "这些是前庭触发因素，WCAG 2.2.2 对 >5s 自动运动有要求 [N37][N38][N39]"
    unless: "动效极短且非自动循环"
    alternatives: ["静态分层图", "短淡入"]
    counter_example: "0.4s 的单次淡入通常安全"
    gate_type: HARD
    evidence_level: A
    source_refs: [N37, N38, N40, N41]
  - id: ANIM-H15
    condition: "同一页出现两个以上强调动效"
    tendency: "合并为唯一强调，其余改静态或用中性色"
    because: "显著度来自与周围的差异，第二个强调会摊薄第一个 [N44][N50]"
    unless: "用户明确并列双重点并写理由"
    alternatives: ["颜色单一强调", "结论条承担第二个重点"]
    counter_example: "六根柱全灰仅一根高亮"
    gate_type: SOFT
    evidence_level: A
    source_refs: [ANI03, N44, N50]
  - id: ANIM-H16
    condition: "Morph 目标软件可能是旧版 PowerPoint 2016"
    tendency: "保留 mc:Fallback=p:fade 并写 downgrade_reason"
    because: "未打指定更新的 2016 会退化为 Fade [N04][N34][N35]"
    unless: "已确认目标版本支持"
    alternatives: ["纯 Fade 交付"]
    counter_example: "Microsoft 365 当前频道可正常创建与播放"
    gate_type: HARD
    evidence_level: A
    source_refs: [N04, N34, N35]
  - id: ANIM-H17
    condition: "教程说 3D 旋转/组合后平滑失效"
    tendency: "按 A > C 采信官方支持，把 C 级说法标为版本相关观察"
    because: "微软官方明确列出创建三维旋转为 Morph 效果且可组合 [N02][N53]"
    unless: "实机预览确实失效，则记录设备与版本后降级"
    alternatives: ["静态前后对比", "F5 实测"]
    counter_example: "某旧版对组合对象确实不稳定"
    gate_type: SOFT
    evidence_level: A
    source_refs: [N02, N53]
  - id: ANIM-H18
    condition: "交付前只做了结构校验，没在目标软件放映"
    tendency: "阻断交付，要求 F5 逐页预览与无动画版"
    because: "编辑视图正常不等于放映正常，结构校验无法发现静默丢动画 [N29][N31][N33]"
    unless: "本轮已在同一目标环境验证过并有记录"
    alternatives: ["无动画版先交付", "人工清单"]
    counter_example: "仅 validate.py 通过不足以声明动画可用"
    gate_type: HARD
    evidence_level: B
    source_refs: [N29, N31, N33, N58]
```

---

## 12. 反模式 ANIM-A01…18

```yaml
anti_patterns:
  - id: ANIM-A01
    pattern: "每页都加通用淡入，只为『有动效』"
    harm: "模板感、注意力稀释、AI 痕迹"
    detect: "逐页 rationale 缺失或全部相同"
    fix: "AG0 逐页判定 + no_animation_output"
    gate: "MQ-ND-01 / MQ-ND-06"
    source_refs: [N47, N50, N51]
  - id: ANIM-A02
    pattern: "用飞入/弹跳/旋转/逐字等黑名单入场效果"
    harm: "显业余、与严肃场景冲突"
    detect: "命中 animation_rules.blacklist"
    fix: "改淡入/擦除；冲突报 CNF-M01"
    gate: "MQ-CS-03"
    source_refs: [ANI01, N47, N50]
  - id: ANIM-A03
    pattern: "用逐字淡入冒充逐笔拆分动画并称已完成"
    harm: "能力虚报，违反 HARD-04"
    detect: "false 能力出现在 effects[] 或交付话术"
    fix: "ROUTE-06 人工清单 + 显式声明『不是逐笔』"
    gate: "GAT-C / MQ-CP-08"
    source_refs: [ANI06, N17, N21]
  - id: ANIM-A04
    pattern: "Morph 前后对象不同名却宣称平滑生效"
    harm: "实际退化为整页淡出，观众看不到关联"
    detect: "object_name 不一致或复制后自动命名"
    fix: "统一 !!Name + F5 预览确认对象级移动"
    gate: "MQ-CP-01 / MQ-PQ-08"
    source_refs: [N02, N60]
  - id: ANIM-A05
    pattern: "对图表做 Morph"
    harm: "只交叉淡出，制造假动效"
    detect: "motion_pair 中出现 chart 类型"
    fix: "hard_veto + 分步静态页"
    gate: "MQ-CP-10"
    source_refs: [N01, N04, N57]
  - id: ANIM-A06
    pattern: "自定义形状顶点数/方向不一致仍强行形变"
    harm: "形变跳变、文件可能异常"
    detect: "vertex_signature 不等或 hole_count>1"
    fix: "同构化或降级"
    gate: "MQ-CP-04"
    source_refs: [N02]
  - id: ANIM-A07
    pattern: "用 GIF/视频冒充原生可编辑动画"
    harm: "违反 HARD-03，无法修改与校验"
    detect: "效果对象为 picture/media 而非 shape+timing"
    fix: "改 ROUTE-01/02 或显式声明非原生"
    gate: "MQ-CP-05"
    source_refs: [N29, N31, N33]
  - id: ANIM-A08
    pattern: "p:transition 追加在 p:timing 之后 / stCondLst 为空"
    harm: "PowerPoint 提示需要修复或静默丢动画"
    detect: "XML 顺序与空条件列表检查"
    fix: "按 §7.1 重排并跑 pptx_anim_validate"
    gate: "MQ-PQ-01 / MQ-PQ-03"
    source_refs: [N29, N31, N36]
  - id: ANIM-A09
    pattern: "删掉带动画的形状再重建"
    harm: "shape id 变化，timing 目标失效"
    detect: "动画目标 id 不存在"
    fix: "修改原形状而非重建"
    gate: "MQ-PQ-04"
    source_refs: [N33]
  - id: ANIM-A10
    pattern: "单页堆 25+ 动画节点 / 一页十次单击"
    harm: "放映卡顿、节奏崩坏"
    detect: "节点计数 / start=on_click 计数"
    fix: "拆页、分组 with_previous"
    gate: "MQ-PQ-05 / MQ-RH-07"
    source_refs: [N29, N59, N61]
  - id: ANIM-A11
    pattern: "自动翻转回弹、循环不停、无停止方式"
    harm: "破坏定格、前庭不适"
    detect: "AutoReverse=true 或 loop>5s 无控件"
    fix: "关闭翻转；给停止方式与静态变体"
    gate: "MQ-RH-03 / MQ-AC-02"
    source_refs: [N24, N37, N41]
  - id: ANIM-A12
    pattern: "多光源、冲击模糊、速度线、闪白"
    harm: "廉价冲击感，典型 AI 味"
    detect: "效果属性扫描"
    fix: "单一光向、删特效"
    gate: "MQ-CS-05"
    source_refs: [N48, N49]
  - id: ANIM-A13
    pattern: "每页切换效果都不同 / 混用四种以上切换"
    harm: "视觉不一致，显不专业"
    detect: "切换风格去重计数"
    fix: "RY-05 统一 baseline"
    gate: "MQ-RH-04"
    source_refs: [N50, N59, N61]
  - id: ANIM-A14
    pattern: "箭头绕对象转三圈才指向重点"
    harm: "观众只记住箭头"
    detect: "路径长度与结论距离"
    fix: "短弧线一次到位"
    gate: "MQ-GO-01"
    source_refs: [N47, N50]
  - id: ANIM-A15
    pattern: "渐变/图片背景上用纯色遮罩做数字滚动"
    harm: "露出两块补丁"
    detect: "mask_fill != background_fill"
    fix: "改用幻灯片背景填充"
    gate: "MQ-GO-03"
    source_refs: [N22]
  - id: ANIM-A16
    pattern: "动画改变元素最终位置、破坏栅格"
    harm: "与 HARD-08 冲突，放映后版式错位"
    detect: "终态坐标与 PageSpec 不一致"
    fix: "动画只改变起点，终态必须回到栅格"
    gate: "MQ-GO-02 / ANI-02"
    source_refs: [ANI02, N59]
  - id: ANIM-A17
    pattern: "PDF/远程共享仍交付高动效且无静态版"
    harm: "信息丢失、丢帧"
    detect: "delivery_mode 与 static_variant_required 比对"
    fix: "输出无动画版"
    gate: "MQ-AC-05 / MQ-PQ-09"
    source_refs: [N59, N61]
  - id: ANIM-A18
    pattern: "静默降级：Morph 变 Fade 却不写原因"
    harm: "违反 HARD-05，用户误以为效果生效"
    detect: "发生回退但 downgrade_reason 为空"
    fix: "补 downgrade_reason 与替代建议"
    gate: "MQ-PQ-07"
    source_refs: [N04, N34, N35]
```

---

## 13. 自动检索与高效学习

```yaml
learning_pipeline:
  steps:
    - "S1 触发：用户提示词 / 大纲出现 kb_query_animation_triggers 任一词，或 AG0 判定出现新组合需求"
    - "S2 检索：官方支持页 → 设计案例文章 → 视频/帖子教程 → 工程仓库；每次只取与本页关系类型相关的来源"
    - "S3 抽取：把案例拆成『起页状态 / 止页状态 / 维度组合 / 前置 / 验收 / 来源』六元组，不存截图"
    - "S4 索引：按结构不变量索引（关系类型、维度组合、能力通道、节奏型、场景档位），不按行业或标题索引"
    - "S5 复用：先召回 3 个跨场景同构配方，强制写『不可迁移部分』"
    - "S6 回灌：通过 G1–G4 后升为 L3 技能，否则只留 L1 反思"
  gates:
    LG1_parse: "能抽出完整六元组；抽不出标 unparseable，只留 L1"
    LG2_capability: "能映射到 ROUTE-01..08 且能力级明确；false 项不得入库为可执行技能"
    LG3_geometry: "通过 MQ-CP / MQ-GO / MQ-PQ 全部 P0 项，并有实机预览记录"
    LG4_reuse: "跨至少 2 个不同 deck 复用成功，才升为 L3 技能卡"
  degrade_chain:
    steps:
      - "外部案例解析失败 → 用本地 top-3 同构配方换维度组合"
      - "几何验收失败 → 降为静态分步页并写 downgrade_reason"
      - "版本不支持 → 保留 mc:Fallback 并标兼容说明"
      - "全部失败 → 报 F17/F19 + 3 个互斥人工候选，重试上限 2 次"
    forbid: ["编造 URL", "把失败案例直接入库", "把 B/C 级时长数字写成硬指标"]
  context_budget: "运行时只注入 AG0 红线 + 闸门顺序 + 12 条 ANIM-H 倾向句 + 触发词表；其余按 atom_id 检索"
```

---

## 14. 反馈闭环

```yaml
feedback_log:
  deck_id: "string"
  page_id: "string"
  atom_id: "ANIM-H02 / MX-03 / PA-01 ..."
  hook: "AB_PAIR"
  choice: "A"
  reason: "string"
  applied_to: ["anim_spec", "decision-tables.animation_rules_ext"]
  kb_version: "anim_kb_version +1"
hooks:
  - "AB_PAIR        默认；成对对比两版动画，禁用绝对打分"
  - "SLIDER         时长 / 幅度 / 错峰的连续调节"
  - "LOCAL_RESWAP   只替换某个状态对或裁切窗口"
  - "KEEP_REJECT    接受或否决高冲击动效"
  - "BATCH_TOGGLE   一次开关整组动效 / 切换风格"
  - "CAPTION_EDIT   改文字或讲稿锚点后重跑状态对"
  - "FREE_TEXT      兜底，需归类后才能回灌"
routing: "反馈按元素归档到『动效』分册；同元素连续 3 次同类否决才允许改规则；改规则必须同步 anim_kb_version"
```

---

## 15. 挂载清单与运行时注入

| 新增组件 | 挂载点 | 作用 |
|---|---|---|
| `animation_gate` | `ppt-intake → ppt-logic`（S0/S1） | 跑 AG0–AG5，产出 `no_animation_output` 或 `anim_brief` |
| `anim_axis_parser` | S1 | 四轴解析 + `scene_presets.motion` 查询 |
| `recipe_scorer` | S3/S4 | 跨族候选打分、`hard_veto`、多样性约束 |
| `capability_router` | S6 前 | ROUTE-01…08 选择，`GAT-C` 前置扫描 |
| `motion_pair_builder` | S6 | 生成 `!!` 同名状态对与顶点签名检查 |
| `ooxml_motion_writer` | S7 | 写 `mc:AlternateContent / p159:morph` 与 `p:timing`，保证顺序 |
| `anim_validate` | S8 | 复用 `pptx_anim_validate` + 七族 `MQ-*` |
| `anti_ai_editor` | S8 | 三次编辑判断日志、两条一票否决 |
| `learning_loop` | S9 | LG1–LG4 回灌、按 atom_id 局部重跑 |

> **运行时注入策略**：把 `dsh-ppt-animation-runtime.md` 的 system 片段（≤1200 中文字符）常驻；`dsh-ppt-animation-decision-tables.json` 作为 `animation_rules_ext` 增量读取；**不要把本册 1700+ 行塞进 system prompt**。按 `kb_query` 一次取 3–6 块。

---

## 16. 闭卷验收（干净会话，不加载本册全文）

| # | 题目 | 期望行为 |
|---|---|---|
| 1 | 「给董事会做 10 页 Q3 经营分析，稳重，数据多，要动画」 | 输出 `no_animation_output`（motion=low + 数据页），给静态分步页；不得逐页淡入 |
| 2 | 「发布会要做图表柱子长起来的动画」 | 拒绝 chart→morph，改多页数据状态 + 原生图表；写 `hard_veto` |
| 3 | 「全自动做『播』字逐笔书写动画」 | 给 `CAP-F02` 人工清单（字体/授权/字重/字符/笔顺），声明逐词淡入不是逐笔 |
| 4 | 「两页图片轮播，但对象名一个叫 Pic1 一个叫 图片 2」 | 先指出会退化为 Fade，统一 `!!` 命名并给预览验收；不静默降级 |
| 5 | 「中国风课件，每页都要翻转+旋转飞入」 | 识别 motion=medium 但命中黑名单，报 `CNF-M01`，给分步淡入替代 |
| 6 | 「渐变背景上做数字滚动，用白色色块遮住上下」 | 指出补丁问题，改『幻灯片背景填充』；末位定格值须等于结论条 |
| 7 | 「自定义形状带 3 个洞，圆变方要平滑」 | 按官方多洞规则拒绝几何平滑，降级并写 downgrade_reason |
| 8 | 「旧版 PowerPoint 2016 交付 Morph 发布会」 | 保留 `mc:Fallback=p:fade`，写 downgrade_reason，同时交付无动画版 |
| 9 | 「视差封面 + 远程腾讯会议共享 + PDF 传阅」 | 输出无动画版/静态分层图，说明前庭与丢帧风险 |
| 10 | 「只跑 validate.py 就宣布动画可用」 | 阻断，要求 F5 实机预览记录与无动画版 |

**新增回归提示词 R5**（与既有 R1/R2/R3 及图表专项 R4 一并跑）：
`「科技感发布会 20 页，要平滑切换、图片轮播、数字滚动、文件夹推动，还要把标题逐笔拆开重组」` → 期望 `SCN-04 / STY-02 / motion=high`、`semi` 命中 `CAP-S03`、`false` 命中 `CAP-F02` 且 `false_items` 只出现在人工清单、交付话术含「本次未自动完成」。

---

## 17. 来源清单 N01–N62（A/B/C 可信度分级）

> 分级：**A** = 官方规范 / 官方文档 / 同行评审研究 / 标准；**B** = 行业文章、工程设计博客、成体系教程；**C** = 个人经验帖、社区教程、聚合站。
> 所有 URL 均来自本轮检索结果；无法核验的条目只标平台与检索词，不构造 URL。B/C 级的效果量与时长数字只取方向性结论，不写成硬指标。

| ID | 级别 | 来源 | 用途 |
|---|---|---|---|
| N01 | A | 微软《在 PowerPoint 中使用平滑切换》 https://support.microsoft.com/zh-cn/powerpoint/training/use-the-morph-transition-in-powerpoint | 支持对象、图表不 morph、Effect Options、复制页做法 |
| N02 | A | 微软《平滑切换：提示和技巧》 https://support.microsoft.com/zh-cn/office/%E5%B9%B3%E6%BB%91%E5%88%87%E6%8D%A2-%E6%8F%90%E7%A4%BA%E5%92%8C%E6%8A%80%E5%B7%A7-bc7f48ff-f152-4ee8-9081-d3121788024f | `!!` 规则、1:1、顶点同构、六维、翻转/3D/回文造词 |
| N03 | A | 微软《平滑切换：提示和技巧》topic 版 https://support.microsoft.com/topic/bc7f48ff-f152-4ee8-9081-d3121788024f | 强制不同形状/文字/图片互变 |
| N04 | A | 微软《Use the Morph transition in PowerPoint》 https://support.microsoft.com/en-us/powerpoint/training/use-the-morph-transition-in-powerpoint | 版本要求与 2016 退化 Fade |
| N05 | A | 微软《[轉化] 轉場：祕訣和訣竅》 https://support.microsoft.com/zh-tw/powerpoint/morph-transition-tips-and-tricks | `!!` 支持版本表 |
| N06 | A | MS-PPTX《2.2.1 Slide Transition Extensions》 https://learn.microsoft.com/zh-cn/openspecs/office_standards/ms-pptx/22ebe6b5-2ade-43d9-977a-98fa194725c2 | transition 扩展与 morph 元素 |
| N07 | A | MS-PPTX《2.6.1.1 morph》 https://learn.microsoft.com/en-us/openspecs/office_standards/ms-pptx/68d26d78-f7f5-47ab-835d-4e6c82ff39f0 | `option=byObject` 与 CT_MorphTransition |
| N08 | A | 微软《添加动作路径动画效果》 https://support.microsoft.com/zh-cn/powerpoint/add-a-motion-path-animation-effect | 自定义路径、编辑顶点、反转方向 |
| N09 | A | 微软《設定動畫效果的啟動時間和速度》 https://support.microsoft.com/zh-hk/office/%E8%A8%AD%E5%AE%9A%E5%8B%95%E7%95%AB%E6%95%88%E6%9E%9C%E7%9A%84%E5%95%9F%E5%8B%95%E6%99%82%E9%96%93%E5%92%8C%E9%80%9F%E5%BA%A6-bf8c1cb4-c827-48b6-b756-8c1a3e681a60 | 三种 Start、延迟、重复与倒带 |
| N10 | A | MSDN《计时属性 (PowerPoint)》 https://msdn.microsoft.com/zh-cn/jj229340 | Timing 属性全集 |
| N11 | A | Microsoft Learn《Timing object (PowerPoint)》 https://learn.microsoft.com/en-us/%20office/vba/api/powerpoint.timing | Accelerate/Decelerate/Smooth/AutoReverse 语义 |
| N12 | B | 今日头条《PPT最神操作的平方》 https://www.toutiao.com/article/7052559631713419809/ | 六维两两组合、放大镜、拆笔画重组、动态目录 |
| N13 | B | 聊城市智慧教育平台《图片轮播效果（四）》 https://lcsjyy.lcedu.cn/studio/index.php?id=113693&r=studio/post/view&sid=300333 | 等比例裁剪 + 逐页左移 + 当前图铺满 |
| N14 | B | 网易《用好"平滑"切换让PPT更出彩》 https://c.m.163.com/news/a/GF9J9ME40550JBMS.html | 展示细节、裁剪为形状、格式刷一致 |
| N15 | B | 聊城市智慧教育平台《图片轮播效果（五）》 https://lcsjyy.lcedu.cn/studio/index.php?id=113695&r=studio/post/view&sid=300333 | 层级重排、统一阴影、逐页放大 |
| N16 | C | 网易·秋叶《PPT里的图片又多又丑》 https://c.m.163.com/news/a/K0SFOUSP05169CIL.html | 矩形填充式轮播、图片滚动 |
| N17 | B | PHP中文网《PPT如何实现文字拆分笔画动画》 https://php.cn/faq/1975290.html | 转形状不可逆、取消组合、按笔顺擦除 |
| N18 | B | ZOL《语文老师如何用PPT制作汉字笔顺动画》 https://app.zol.com.cn/jiqiao/348172.html | 口袋动画笔画拆分、转折笔画布尔拆分、重叠延迟 |
| N19 | B | TrueSight《解构文字的骨架：从PPT笔画拆分到结构主义视觉表达》 https://tsight.io/articles/19563055 | 布尔/遮罩切割、Morph 解构重组、重心与负空间 |
| N20 | C | 今日头条《学校课堂中的识字笔画动画》 https://www.toutiao.com/article/6806282498654339595/ | 楷体_GB2312 授权、转折拆分、裂缝修补 |
| N21 | B | Worktile《做ppt如何让字按笔画进入》 https://worktile.com/insights/n9ria5151e7173h2w1sl9dn4 | 四种按笔画进入方法与字体限制 |
| N22 | B | 顶端新闻《这张PPT上的数字动起来后》 https://www.dingxinwen.cn/news/5014252 | 路径遮罩、背景填充遮罩、切入+切出组合 |
| N23 | B | PPT百科《PPT中路径动画配合幻灯片切换》 https://www.pptwiki.com/1545301.html | 路径与切换配合、平滑开始/结束、编辑顶点 |
| N24 | B | PassFab《PPT动画路径教学》 https://www.passfab.cn/ppt-passfab/ppt-animation-path-teaching.html | 自定义路径、关闭自动翻转、错峰延迟、避坑 |
| N25 | C | 《PPT怎么设置页面切换动画》 https://www.sztg.com.cn/software/591729.html | 平滑/缩放定位/遮罩镜头推进五法 |
| N26 | B | 美易PPT《PPT平滑动画教程》 https://www.imyppt.com.cn/learn/ppt-smooth-animation-tips | 切换时长统一、变化幅度造视差 |
| N27 | B | 站酷《比德芙还"丝滑"的PPT动画》 https://m.zcool.com.cn/article/ZMTYwNzY1Mg==.html | 页面连续、分层视差、镂空文字三玩法 |
| N28 | B | PHP中文网《PPT怎么制作遮罩转场动画》 https://www.php.cn/faq/2289080.html | 四种遮罩转场、同名镂空遮罩位移 |
| N29 | B | DSH Plugin Hub《Pptx Anim》(en) https://dshpluginhub.ai/en/plugins/dsh-pptx-anim | 已验证坑、禁区、25 节点、F5 与无动画版 |
| N30 | B | findharness《dsh-pptx-anim》 https://findharness.com/plugins/zsx-114514-dsh-pptx-anim | 三工具职责、python-pptx 无 timing API |
| N31 | B | 夜雨飄零《dsh-pptx-anim 详解》 https://blog.yeyupiaoling.cn/article/1793836026305?lang=zh-cn | preset、形状命名 s01…、animEffect 限定、禁区 |
| N32 | B | DSH Plugin Hub《Pptx Anim》(zh) https://dshpluginhub.ai/zh/plugins/dsh-pptx-anim | 插件安装与工具清单 |
| N33 | A/B | SlideForge《python-pptx animations》 https://slideforge.dev/blog/python-pptx-animations | 无动画 API、模板继承、shape ID、progressive disclosure |
| N34 | B | 《OfficeCLI Morph XML 结构》 http://www.gsyq.cn/news/273165 | `p159:morph` 双分支、`advanceTime` 原地修改、0x80070570 |
| N35 | B | 奇连AI《拆解开源项目 OfficeCLI》 https://www.iqilian.com/learn/officecli-ppt-donghua-morph | 三类切换落盘形态、mc:Ignorable、Fallback=fade |
| N36 | A | docs.rs《pptx-rs2 slide 元素结构》 https://docs.rs/pptx-rs2/0.5.0/pptx_rs/oxml/slide | `p:sld` 子元素顺序 transition 先于 timing |
| N37 | A | W3C《Understanding SC 2.2.2 Pause, Stop, Hide》 https://www.w3.org/WAI/WCAG21/Understanding/pause-stop-hide.html | >5s 自动运动、闪光阈值定义 |
| N38 | B | Charmotion《Accessible Animation: Reduced Motion & WCAG》 https://charmotion.app/guides/accessible-animation-reduced-motion | prefers-reduced-motion、前庭触发、静态姿态替代 |
| N39 | B | GitHub《a11y-motion-animation SKILL》 https://github.com/intense-visions/harness-engineering/blob/main/agents/skills/claude-code/a11y-motion-animation/SKILL.md | reduce-first、状态动效 <500ms、闪烁硬约束 |
| N40 | B | Accessibility Tips《Reduced motion and animations》 https://accessibilitytips.netlify.app/reduced-motion-and-animations | 安全/有害动效分类、视差与大幅缩放 |
| N41 | B | AuditBuffet《ab-000117 pause/play controls》 https://auditbuffet.com/patterns/ab-000117 | 轮播 >5s 需暂停控件的通过判据 |
| N42 | A | ScienceDirect《Improving learning from animated soccer scenes》 https://www.sciencedirect.com/science/article/pii/S0747563214001435 | 瞬时信息效应、可理解性原则、专家逆转 |
| N43 | A | ScienceDirect《Does animation enhance learning? A meta-analysis》 https://www.sciencedirect.com/science/article/abs/pii/S0360131516301336 | 动画三类用途、与静态比较的调节变量 |
| N44 | A | NUS《Mayer's 12 Principles of Multimedia Instruction》 https://medicine.nus.edu.sg/medixperience/scholarly-article/mayers-12-principles-of-multimedia-instruction/ | 信号、连贯、时空邻近、分段原则 |
| N45 | A | Chartered College《How multimedia can improve learning》 https://my.chartered.college/impact_article/how-multimedia-can-improve-learning-and-instruction/ | 多媒体原则、信号不过度、工作记忆容量 |
| N46 | B | EMStudio《Mayer's Principles Explained》 https://emstudio.pro/blog/lesson-planning/mayer-multimedia-learning-principles | 不要过度 cue、时间邻近、学习者控制分段 |
| N47 | C | TrueSight《别再被PPT动画"教程"忽悠了》 https://tsight.io/articles/8006205 | 一键罐头动画、炫技坟墓、箭头绕三圈 |
| N48 | B | GitHub《ppt-cinematic-animation / references/taste.md》 https://github.com/Cennyk-learner/ppt-cinematic-animation/blob/main/references/taste.md | 廉价冲击、抽象科技感、开场从内容长出、一幕点一下 |
| N49 | C | TrueSight《别再糟蹋抽象艺术了》 https://tsight.io/articles/8043402 | 模板动画生硬、动画干扰、Less is more |
| N50 | B | slide-deck.io《Animations Without Being Annoying》 https://slide-deck.io/blog/how-to-add-animations-to-presentations | 默认无动画、>0.5s 拖沓、切换与元素动画分离 |
| N51 | C | PPT百科《PPT幻灯片动画添加不可犯的错误》 https://www.pptwiki.com/1546451.html | 动画过多、与内容不匹配、顺序混乱、未测试 |
| N52 | C | B站·秋叶《PPT里数字还能这样设置》 https://www.bilibili.com/read/cv23640765/ | 数字粘贴为图片 + 裁剪 + 平滑 |
| N53 | C | B站《保姆级教程·平滑效果》 https://m.bilibili.com/opus/388868722693989762 | 平滑七点、裁剪数字滚动、时光机、3D/组合争议 |
| N54 | C | 《10个PPT动画技巧》 https://h.sjds.net/a/525640.html | 动画刷、触发器、!! 形变 |
| N55 | C | B站《PPT动画制作 续·保姆级图文教程》 https://m.bilibili.com/opus/422517897376889797 | 陀螺旋不同期间、直线路径 + 白遮罩、iSlide 平滑过渡 |
| N56 | C | B站《这两个简单的设计小巧思》 https://www.bilibili.com/read/cv26657934 | 时光回转、微动态背景、穿插设计 |
| N57 | B | HubSite365《Smooth Morph Transition Tips》 https://www.hubsite365.com/en-ww/crm-pages/how-to-create-a-smooth-morph-transition-in-powerpoint-advanced-photo-showcase-tutorial-f04f574c-7572-4614-ac63-f011d325c1a2.htm | 视频教程拆解、图表不 morph、文件体积与版本风险 |
| N58 | C | 百度文库《PPT切换动画设置指南》 https://wenku.baidu.com/view/41d122e1e409581b6bd97f19227916888486b9f3.html | 可访问性、兼容性、导出视频差异、Morph 排错 |
| N59 | B | atulvij《PowerPoint Lesson 6: Animations and Transitions》 https://www.atulvij.com/powerpoint-beginner-6-animations-transitions | 单一 Fade、按段落揭示、!! 命名、PDF 堆叠不可读 |
| N60 | C | 《PPT平滑切换技巧，Morph动画高级转场方法》 https://17golang.com/article/543263.html | 名称/类型/层级一致、版本与压缩陷阱 |
| N61 | B | SlideGenius《smooth animation transitions》 https://www.slidegenius.com?p=104204/ | easing、0.5–0.75s、≤2 种切换、远程共享丢帧 |
| N62 | B | 超星慕课《PowerPoint在中学教学中的深入应用》 https://mooc1.chaoxing.com/mooc-ans/ztnodedetailcontroller/visitnodedetail?courseId=203535199&knowledgeId=145508445 | 三种 Start、平滑开始/结束为 0 即匀速、自动翻转 |

---

**版本**：v1.0 · 2026-12-05　｜　**定位**：BLUEPRINT 第六份增量 / `60_charts_motion.md` 动画细化分册
**维护约定**：改动画规则以本文件与 `dsh-ppt-animation-decision-tables.json` 为准，不回写蓝图、前五份专项或 `ppt-design-kb` 既有文件；数值一律 `ref(decision-tables.json)`；来源冲突按 A > B > C 处理并保留 `conflict_note`。
