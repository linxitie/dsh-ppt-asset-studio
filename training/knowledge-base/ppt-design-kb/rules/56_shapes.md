# 形状设计专项知识库增补（DSH PPT 插件 / Shape Design KB v1.0）

> 检索日期：2026-12-04　|　性质：`dsh-ppt-plugin-expert-mindset-blueprint.md` 的**第二份增量知识条目**，与 `dsh-ppt-image-element-kb.md` 并列，不改动任何原文
> 目标：把「形状设计」从操作技巧清单变成插件可查询、可判定、可生成、可验收、可回灌的规则与知识卡；重点解决**自主判断要不要创意形状 / 强调形状 / 内容丰富形状**，以及**外溢、错位、漂移**三类几何事故

---

## 0. 使用约定：这份增补怎么并入既有知识库

### 0.1 编号隔离（防止与已有编号撞号）

| 前缀 | 含义 | 数量 | 与既有编号的关系 |
|---|---|---|---|
| `W01`–`W38` | 本轮新增来源 | 38 | 独立前缀；蓝图 `S01–S38`、图片专项 `V01–V28` 保持原样，引用时写作 `[W07][S03]` |
| `SH-01`–`SH-10` | 形状族知识卡 | 10 | 新增维度，写入 `shape_plan.yaml.shape_family` |
| `FX-01`–`FX-06` | 六类形状效果卡 | 6 | 新增维度，写入 `shape_plan.yaml.effects` |
| `GO-01`–`GO-09` | 几何操作卡（控点 / 顶点 / 控杆 / 任意形状 / 五种布尔运算） | 9 | 新增维度，写入 `shape_recipe.yaml.ops` |
| `CR-01`–`CR-08` | 创意应用配方卡 | 8 | 新增维度，写入 `shape_recipe.yaml.use_case` |
| `SHAPE-H01`–`SHAPE-H16` | 条件化启发式卡 | 16 | 沿用蓝图 §2.3 `H-IMG-007` 与 `IMG-Hxx` 的字段 schema |
| `SHAPE-A01`–`SHAPE-A18` | 形状专项反模式 | 18 | 与蓝图 §6 的 15 条、`IMG-A01–15` 并列，不覆盖 |

合并方式：**按 ID 前缀整块并入黄色知识库**，不做摘要式改写。摘要会丢掉 `unless` 与 `counter_example`，而这两项正是判断力的载体。

### 0.2 沿用既有契约，不另起一套

- 决策顺序仍为 **L0 合规可读 → L1 信息结构 → L2 视觉秩序 → L3 叙事节奏 → L4 风格创意**（蓝图 §2.2）。形状的所有审美判断都在 L0/L1 通过之后才生效。
- 约束分级仍为 **HARD_GATE / SOFT_GATE / WAIVER**（蓝图 §2.6）。**本文件出现的一切数值（阴影模糊、发光大小、安全边距、内边距、效果强度、评分权重）默认都是 SOFT 起点值，不得阻断生成**；只有 §8.1 列出的五类可计算项属于 HARD。
- 真实图片 / 图标素材许可仍为**六字段硬闸**：`source / license / author / attribution_required / retrieved_at / original_url`（蓝图 §1.2③、图片专项 §0.2）。SVG 形状库额外带 §5.4 的三字段。
- 结构性关系（流程 / 架构 / 层级 / 因果 / 时间）仍由 `diagram_engine` 自绘矢量承担；本文件只负责**这些矢量的形状语言**（连线端点、节点外形、容器、强调圈），不重复造图引擎。
- 用户未提出形状需求时**默认主动判定**，不等用户说「画个形状」（蓝图 §4 S6 子流水线 A、图片专项 §0.2）。
- 反馈 hook 沿用图片专项 §9.1 的**七种受控词表**，不新增取值，只在括号里填形状专用判据。

### 0.3 卡片 schema：七维 + 形状专用两维

图片专项的七维卡字段全部保留，形状专项增加两个**可选**扩展字段：

```yaml
card_schema:
  fixed_seven_dims: ["purpose", "pairing", "scenes", "effect", "choose_when", "layout_rules", "feedback_hook"]
  shape_extension:
    typical_use: "典型应用描述：一段可复现的操作序列或页面实例（可选）"
    safety: "布局安全约束：本卡可能触发的几何事故族与对应检查项 ID（可选）"
  attached_fields: ["params_SOFT", "gate", "unless", "source_refs"]
  parser_note: "扩展字段缺失时按 NULL 处理，不影响既有解析器"
```

`params` 一律标注 `[SOFT]`，其作用是为生成器提供起点，不是验收阈值——验收只认 §8 的可计算项。

### 0.4 硬规则入库闸门（继承蓝图 §2.3）

任何形如「必须 / 禁止 / 不超过 N」的形状规则，入库前必须能填满：

```
id / condition / tendency / because / unless(≥1) / alternatives(≥1) /
counter_example / source_refs / confidence / evidence_level / last_validated
```

写不出 `because`（机理）或找不到 `unless`（边界）的，标记 `deprecated_hard_rule`，仅作为反例留存。**唯一例外**是 §8.1 的五类可计算项：它们不是设计偏好，而是文件能否打开、文字能否读、数据是否失真的客观条件。

### 0.5 来源分级

沿用蓝图口径：**A** = 同行评议论文 / 标准 / 官方技术文档；**B** = 有署名的方法论文章、开源工程文档、厂商官方文档、正式教材；**C** = 教程、社区解读、二手汇编。**C 级与 B/C 级中文资料里的效果量数字（如「识别快约 22%」、各类磅值/透明度）一律只取方向性结论，不写成插件指标，并注明「以原始文献为准」**。完整清单见附录 A。

---

## 1. 资料综述：本轮新增的核心观点、判断依据与可迁移原则

### 1.1 形状不是装饰，是「几何承载 + 信号」

| 核心观点 | 判断依据 | 可迁移原则（可直接写卡） |
|---|---|---|
| 形状在版式中最重要的作用是**划分区块、划分层级**，其次才是引导视线、连接对象、点缀标题；它甚至决定页面的基本构图形态 | 清华大学出版社《形状创变》章：形状是「最常用、最不起眼」的元素，却在版式布局、区分层级、引导视线、创意设计四方面起大作用 [W10] | 判定顺序固定为 `page_role → assertion → shape_role → shape_family → effect_level`；**从「这页画什么形状好看」开始就是蓝图反模式 #2**[W10] |
| PPT 预设形状共 8 大类、约 161 种（另一工程口径为 187 种预设 DrawingML 几何），分线条 / 矩形 / 基本形状 / 箭头总汇 / 公式形状 / 流程图 / 星与旗帜 / 标注 / 动作按钮 | 清华社教材 [W10]；pptx.gallery 的 187 预设几何清单（Lines 11 / Rectangles 9 / Basic 52 / Block Arrows 31 / Equation 6 / Flowchart 29 / Stars 21 / Callouts 16 / Action 12）[W09]；微软官方流程图博客给出标准符号语义（圆角矩形=起止、矩形=步骤、菱形=决策）[W05] | `shape_family` 按**语义职责**建卡，不按 PPT 菜单分类建卡；流程/架构页的符号语义不得自由发挥，须查标准符号表 [W05][W09][W10] |
| 连接符（connector）与手工线条的关键差别：连接符绑定到形状连接点，布局变化时保持连接并随形状移动；官方还要求对齐均匀分布、检查交叉线 | 微软官方《如何在 PowerPoint 中创建流程图》[W05]；OOXML `a:custGeom` 中 `cxnSp` 连接点定义 [W06] | `diagram_engine` 输出的所有关系线必须写 `cxnSp` 绑定而非绝对坐标线段——这直接消除「移动节点后连线错位」[W05][W06] |
| 视觉语义系统里，形状风格本身携带语义权重：线稿=客观专业、扁平=现代直观、拟物/3D=真实高端、手绘=亲和灵活；同一页混用 3D 小人 + 线稿图标 + 写实照片会强迫观众在不同视觉维度间切换 | TrueSight 视觉语义映射与风格适用性矩阵 [W32]；图标集混用会因线宽 / 圆角半径 / 细节度三轴差异而「看起来像不同产品」[W38] | 一套 deck 只允许一个 `shape_style_family`；跨页混用需写 `design_rationale` 并降为 WAIVER [W32][W38] |

### 1.2 视觉层级：差异才产生权重，强调形状一页只能有一个

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 颜色、运动、朝向、尺寸是证据最充分的四类注意引导属性；Ware 把预注意属性归为颜色 / 形状 / 空间位置 / 运动四类；Treisman 特征整合理论解释「pop-out」 | Wolfe & Horowitz 的引导属性分级、Ware《Information Visualization》讲义、TU Graz 预注意处理综述 [W29]；Wolfe 引导搜索模型 [W29] | `emphasis` 形状优先用**圈定 / 指向 / 尺寸差 / 色差**四种预注意手段，不用「加发光」「加阴影」当强调 [W29] |
| 显著度取决于**与周围的差异**而非绝对强度：浅底上一个深方块立刻被看见，一堆深方块中的深方块不会；大而浅的不规则形可能被小而深、位于留白中的形状压过 | Itti & Koch 显著性综述、视觉权重综述（Arnheim 平衡 / Bradley 权重表）[W29] | **一页最多一个主 `emphasis` 形状**；第二个强调形状会摊薄差异、使两者同时失效。强调数量与效果强度成反比 [W29] |
| 信号原则（cueing）有 103 项研究、N=12201 的元分析支持：保持 g+=0.53、迁移 g+=0.33，认知负荷显著下降；先验知识未成为显著调节变量 | Schneider, Beege, Nebel & Rey 元分析 [W27]；Mayer 提示结构原则与 arrow / 颜色区分 / 指向手势等视觉提示策略 [W27][W28] | 圈定框、下划线色块、指示箭头属于**教学性信号**，可优先于纯装饰形状；但信号必须指向可验证的断言对象，不能指向氛围 [W27][W28] |

### 1.3 认知负担：效果堆砌的代价有边界条件

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 认知负荷理论区分内在负荷与**外在负荷**（不良呈现方式造成的纯浪费）；Sweller 等 2019 二十年回顾把「增生负荷」重新定位为资源再分配而非第三类相加 | Sweller, van Merriënboer & Paas (2019), EPR [W28]；系统综述指出 modality / seductive details / signaling 是被研究最多的三条原则 [W28] | 形状效果按 `extraneous_load` 记账：每个新增效果都要说明它减少了哪一步加工，否则不开 [W28] |
| 诱惑性细节（有趣但与目标无关）损害学习；其与「屏幕文字造成的高负荷」会叠加；低先验知识者最容易高估无关细节的相关性 | Sanchez / Harp & Mayer / Garner 系列，经 ScienceDirect 多媒体实验与 Mayer 十原则中文综述汇总 [W28] | `creative` 形状**禁止出现在论证链中间页**；只允许 cover / section / transition / closing。受众专业度越低，创意强度预算越低 [W28] |
| 拟物图标比扁平图标占用更多注意资源、认知负荷更高；搜索工效上扁平显著更优；图标抽象水平、浅底深图、图标数量（负相关）、文字标签均显著影响工效 | 四项实验的学位论文《不同风格图标的认知工效及影响因素》[W31] | 数据页 / 论证页默认 `effect_level=flat`；图标一律配文字标签；同页形状数量越多，效果强度越要下调 [W31] |
| 页面每个视觉元素都要被大脑处理，无关效果过多会无法形成统一概念，被判定为「廉价感」；优秀案例中很少见到效果堆砌 | 超星《如何避免 PPT 设计中的廉价感》引《设计心理学》[W28]；pptfans 效果风格匹配案例 [W15] | 写「关闭效果测试」为 S8 检查点：关掉全部效果后若页面更清晰，则该效果属于装饰，应移除 [W15][W16] |
| Tufte 的 data-ink ratio 与 chartjunk 指出非数据墨迹应删除；**用三维 / 透视表现一维数据会扭曲数据**；Cleveland 的图形指定符层级以「共同标尺上的位置」最优、色相最差 | ScienceDirect 动态显示中 data-ink ratio 研究综述 [W30] | `FX-06` 三维旋转与 `FX-05` 棱台**禁止用于任何承载数据编码的图形**；这是数据诚实问题，不是审美偏好 [W30] |

### 1.4 风格一致性：一套 deck 只许一个 effect_family

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 效果要与整套幻灯片风格匹配：扁平风格里出现棱台、阴影等立体效果即为不匹配；同类元素应尽量使用同一种效果；没有万能的效果 | pptfans《做 ppt 时如何正确使用元素特效》[W15] | `style.yaml.effect_family ∈ {flat, soft_depth, skeuomorphic}` 由 S4 锁定，逐页不得覆盖；运动 / 力量感主题可整体切换到 soft_depth，但须整套生效 [W15] |
| 阴影的唯一正当作用是**表达「谁在上面」**；只有卡片投影、复杂底图上的文字投影、示意图内阴影三类可用；三条规则：整篇只用一种、方向一致、不用纯黑；四个不该用：整页背景、逐形状添加、立体字、打印材料 | 二狗 PPT 阴影层级文章，附「关闭阴影测试」[W16] | `FX-01` 触发条件写成 `layer_relation: needs_elevation`，而非 `decorative: true`；关闭测试不通过即移除 [W16] |
| 效果只用于标题 / 关键数字 / 封面这类短文本，且程度要低到「几乎察觉不到」；层级必须靠字号与字重，效果只能辅助；字太小应放大而不是加描边 | 二狗 PPT 文字效果文章 [W17] | 含 ≥2 行正文的形状禁用 `FX-03/04/05/06`；「效果救小字」列入 `SHAPE-A` 反模式 [W17] |

### 1.5 几何操作：四类控制与布尔五运算的可计算事实

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| **三类控制点必须分清**：白色缩放控点改整体尺寸；黄色菱形「调节控点」改预设形状的内部参数（圆角、弧度、星角、箭头厚度）；绿色旋转控点改角度；进入「编辑顶点」后是黑色顶点 + 白色方形调节控杆 | 清华社教材 [W10]；微软官方绘图对象符号表（sizing / rotate / adjustment / vertex）[W01]；6k6k 绘制技巧 [W11]；今日头条顶点教程 [W11] | `GO-01…04` 按此分工建卡；**优先用黄色控点**，因为它保留 `prstGeom` 预设几何与可编辑性 [W06][W11] |
| 编辑顶点会改变形状的填充与轮廓计算方式、并使形状失去预设调整手柄；三类顶点：平滑顶点（两侧等长、成直线）、直线点（成直线但不等长）、角部顶点（两侧可独立）；Ctrl 增删点、Shift/Ctrl/Alt 切换顶点类型；可开放 / 关闭路径 | 微软官方《绘制或编辑任意多边形形状》[W01]；超星课程讲义 [W01]；ppt-design 编辑点 FAQ [W08] | `GO-02` 标 `reversibility: partial`；进入顶点编辑前先固定尺寸比例，否则后续等比约束丢失 [W01][W08] |
| 调节控杆（贝塞尔手柄）控制两黑色顶点之间线段的曲度；方向线越长弧度越大；直线段可用「曲线段」转换，曲线可「抻直弓形」 | 超星《5.2.2 编辑图形》[W01]；微软官方合并形状页「白色方形编辑点改变曲度」[W02] | `GO-03` 单独成卡；生成器不得只写直线段就声称「不规则曲线」——`build_freeform` 初始实现只支持 moveTo / lineTo / close [W08] |
| 任意多边形支持直线段 + 曲线段混合；双击结束为开放路径、点回起点闭合；Ctrl+点击放置顶点、拖动绘制曲线段 | 微软官方 [W01]；python-pptx Freeform Shapes 设计文档（包围盒由顶点 min/max 自动反推、闭合由首尾是否重合决定）[W08] | `GO-04` 的 HARD 项：**生成器必须自己计算并显式写 `left/top/width/height`，不得依赖自动反推的 bbox 后再移动形状**——这是 §6.4 漂移的直接技术来源 [W08] |
| 布尔五运算：联合(并集) / 组合(去同存异，XOR) / 拆分(按边界打散为离散块) / 相交(只留重叠) / 剪除(只留首个形状未重叠部分)。**结果格式继承第一个选中的形状**；选择顺序影响可用选项与结果 | 微软官方《通过组合和合并形状来绘制图片》[W02]；iSlide 两篇 [W18][W19]；内蒙古智慧教育平台 [W20]；语雀 [W23] | `operand_order` 是**必填字段**，不记录就会造成颜色 / 线宽漂移（§6.4）；`GO-05…09` 每卡写清 `first_operand_semantics` [W02][W23] |
| 布尔运算的硬边界：至少 2 个对象、至少 1 个是形状；全是图片不可用；已 Ctrl+G 组合的对象需先取消组合；线条与组合图形不能参与；`Ctrl+G 组合`与布尔「组合」是两回事（前者不改变形状） | iSlide [W18]；语雀 [W23] | 生成器前置校验 `precheck` 写进 `shape_recipe.yaml`；不满足时走降级链而非静默跳过 [W18][W23] |
| 布尔是**破坏性**运算：文字参与后不再是文本、不可二次编辑；一次只能转一个文本框。拆分笔画依赖字体——笔画相连的字难以拆开，宋体笔画粘连少更易拆；EMF 取消组合需两次，且往往只能得到「一个字 = 一个整体形状」而非笔画级路径 | PPT世界 [W21]；微信公众号《把文字转成矢量形状》[W24]；Worktile 拆笔画指南 [W25]；iSlide [W18]；语雀 [W23] | `CR-03/04` 必须保留 `source_text` 副本并标 `reversibility: false`；拆笔画失败时降级为「局部笔画替换」或「保留可编辑文本 + 装饰形状」，绝不硬拆 [W21][W24][W25] |

### 1.6 效果：OOXML 顺序与优先级是本轮唯一能写成硬规则的官方事实

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| **三维效果优先于柔化边缘**：给形状加棱台后再加柔化边缘，看不到任何视觉变化；删掉三维效果后柔化边缘才显现 | 微软官方《向形状或文本框添加填充或效果》[W03] | `if bevel or rotation_3d: soft_edge.enabled = false`，否则生成的是**不可见的死代码**。属输出格式正确性，归 HARD [W03] |
| `a:effectLst` 子元素顺序由 schema 固定：`blur → fillOverlay → glow → innerShdw → outerShdw → prstShdw → reflection → softEdge`；效果按文档顺序渲染；多数效果不宜混用 | ECMA-376 / OOXML `a:effectLst` 文档与 C-Rex 标准节选 [W07]；PptxGenJS 明确「无论设置顺序如何都按 schema 顺序写入」[W07]；OpenPresentation 的 PowerPoint COM 实测给出具体渲染次序 [W07] | 生成器**按 schema 顺序写 XML，不按调用顺序**；`effectLst` 乱序可能导致文件被拒或渲染错乱，属输出格式，归 HARD [W07] |
| 文本绘制在效果之上、不受阴影 / 柔化 / 发光 / 模糊影响；阴影方向在形状旋转时保持（PowerPoint 预设 `rotWithShape=0`） | OpenPresentation shape effects 实测 [W07] | 三维旋转只对形状几何生效，文字仍是平面 → 含正文的形状启用 3D 会产生「字与底板透视不一致」，禁止 [W07][W17] |
| 阴影 / 映像 / 发光 / 柔化边缘在 DrawingML 中都是 `a:effectLst` 子元素，长度以 EMU 计（1 px = 9525 EMU）；方向以 60000 分之一度计 | OOXML `a:effectLst` 参考与 PptxGenJS / OpenPresentation 单位表 [W07] | `params` 统一以 pt / % 记录，由导出层换算 EMU；禁止把未经换算的 EMU 值直接写进知识卡 [W07] |
| 映像、发光、柔化边缘会向形状外侧扩展可见像素；柔化边缘半径过大甚至会把小形状「缩没」 | OpenPresentation 实测：soft edge 使轮廓内缩约 0.91r 并按 r/3 模糊；glow 向外扩张约 0.45r [W07] | 引入 `effect_bbox_allowance`（§6.6）：任何外扩效果必须在 `geometry_contract` 预留包围盒膨胀量，否则贴边形状必出界 [W07] |
| 图片 / 纹理填充可 `stretch` 或 `tile`，并有偏移 X/Y、缩放 X/Y、对齐、镜像、透明度、随形状旋转；`stretch` 在图片比例与形状不匹配时会变形 | 微软官方《设置对象格式（填充窗格）》[W04]；10100 异形图片教程 [W26]；pptwiki 填充教程 [W26] | `CR-01` 默认 `tile` + 对齐/偏移；人像 / 含关键主体的图禁用 `stretch` [W04][W26] |
| PptxGenJS 指出：图片填充若没有可用的图像数据会被丢弃而不是写出，因为**缺少 relationship 的 `a:blip` 会让 PowerPoint 报告文件损坏** | PptxGenJS Shapes API [W07] | `image fill` 必须绑定有效 relationship，属输出格式，归 HARD [W07] |

### 1.7 外溢 / 错位 / 漂移：三族故障各有技术来源，不是「排版没调好」

| 故障族 | 技术来源 | 可迁移原则 |
|---|---|---|
| **外溢** | `bodyPr` 下三种互斥自适应：`noAutofit`（文字自由超出边框、覆盖相邻元素）、`normAutofit`（缩字号行距，可能小到 6pt）、`spAutoFit`（撑高形状、遮挡下方）；ISO/IEC 29500-1 规定省略该元素即默认关闭自适应；汉字比拉丁文本需要更多净高度，中译英/英译中后行数会变 [W33] | 修复顺序固定：**先扩 bbox → 再缩文案 → 最后调字号，且字号永不跌破 9pt** [W35][W33]；形状内边距默认左右 0.1in、上下 0.05in [W36] |
| **错位** | 子对象未完整落在父组内；形状内文本忽略内边距；并列卡片一个用「溢出时缩文字」另一个用「调整形状大小」会不等高；元素互相吸附而非对齐页面基准导致随机偏差 [W35][W36] | 同一组并列形状**必须共用同一 autofit 模式**；先建参考线 / 容器，再让对象对齐栅格而非互相吸附 [W36] |
| **漂移** | 字体缺失被替换（字宽/字高/行距全变，标题折行、文字框溢出）；版本不兼容（形状渐变退化为纯色、SmartArt 被压平打散）；母版 / 页面尺寸被改；`prstGeom → custGeom` 转换后填充计算变化 [W34][W01][W08] | 用**占位符**代替独立文本框、用**图片容器**代替逐次插入图片、固定页面边距 / 模块间距 / 容器尺寸三参数 [W36]；交付前字体嵌入或附 PDF 对照 [W34] |
| 几何契约 | 16:9（13.333×7.5 in）画布的工程门禁：`safe_margin 0.5`、`content_bottom 6.7`、`footer_top 6.85`、`minimum_gap 0.12`（单位英寸）；内容必须在安全边距内、页脚栏之上；**只有 `layout_design` 类背景对象可 full bleed**；子对象必须在父组内；表格列宽之和 = 表格 bbox 宽；字号 ≥9pt [W35]；安全区 0.5–0.8 in、Alt+F9 参考线、Ctrl+拖拽复制参考线 [W36] | 直接落成 `geometry_contract.yaml`（§6.1）。这些是**可计算的几何 / 可编辑性条件**，归 HARD；品牌栅格可覆盖数值但须在 brief 里声明（WAIVER）[W35] |

### 1.8 快速学习：存「可执行配方」而不是收藏案例截图

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| Voyager 把成功经验固化为**具名、可检索、可组合、可执行的代码技能**，以描述嵌入索引；自动课程按现有技能缺口出更难任务；迭代提示用执行错误 / 环境反馈 / 自验证输出精炼技能。Reflexion 存「上次为什么错」的自然语言反思，Self-Refine 用同一模型自评自改 | Voyager arXiv:2305.16291、Reflexion arXiv:2303.11366、Self-Refine arXiv:2303.17651 及工程综述 [W37] | `shape_recipe` 必须是**算子序列 + 几何契约 + 可复现脚本**，不是截图、不是「某页用了六边形」的结论；检索出来的是可执行程序，不是提示词 [W37] |
| 技能库的价值来自组合性：复杂技能调用简单技能；自验证是必要环节（消融中删掉自验证显著削弱探索） | Voyager 技能库结构与消融 [W37] | `shape_recipe` 支持 `compose: [GO-05, FX-01]`；**任何新 recipe 必须先跑通 §6 几何验收才准入库**，否则只存 L1 反思 [W37] |
| 开源形状 / 图标源是可合法自动召回的：Lucide (ISC，部分源自 Feather 为 MIT)、Tabler / Heroicons / Phosphor (MIT)、Material Symbols (Apache-2.0)、Simple Icons (CC0)；CC-BY 类需可见署名、CC-BY-SA 有传染性、GPL / NC 类应排除 | Lucide 官方许可页 [W38]；SVGPortal 八库许可与版本表 [W38]；图标许可对照 [W38]；Star Icons 第三方声明清单 [W38] | §5.4 建 `license_guard`：记录 `license_family / attribution_required / trademark_risk`；品牌 Logo 的文件许可 ≠ 商标使用权，须单独标记 [W38] |
| 图标集不要混用：差异同时发生在描边粗细、圆角半径、细节度三轴；任一差异可容忍，三者齐变就「像不同产品」；Lucide 与 Tabler 因同为 24 网格 2px 圆角描边才相对可混 | Iconoop 图标集比较 [W38] | `shape_style_family` 在 deck 级锁定；跨库补图标只允许补缺口，且须在真实显示尺寸下并排检查 [W38] |

---

## 2. 形状设计分类本体（Taxonomy）

### 2.1 三维坐标：任何形状先被这三个字段定位

```yaml
shape_position:
  shape_role: structural     # structural | emphasis | enrichment | creative
  shape_family: container    # 见 §2.3 的 SH-01…SH-10
  page_role: content         # cover | section | content | data | transition | closing
  effect_level: flat         # flat | soft_depth | skeuomorphic  ← 由 style.yaml.effect_family 锁定
```

**判定顺序**：`page_role`（这页在叙事中的位置）→ `assertion`（这页要观众记住哪一句）→ `shape_role`（形状在论证中的职责）→ `shape_family`（用哪类几何）→ `effect_level`（要不要效果）。

**反过来从「这页配什么形状好看」开始，就是蓝图反模式 #2 的具体表现** [W10]。

### 2.2 `shape_role` 四值：用户三个需求直接落在这里

| 取值 | 回答的问题 | 允许的 `page_role` | 一页上限 | 默认开启 |
|---|---|---|---|---|
| `structural` | 形状承载信息结构：分区、容器、连接、节点、蒙版 | 全部 | 不限（受 `minimum_gap` 约束） | 是（由版式自然产生） |
| `emphasis` | 把唯一的关键结论 / 数字 / 焦点从并列元素中「拎出来」 | content / data / cover | **1** | 条件触发 |
| `enrichment` | 内容稀薄时，用能承载信息的形状把并列 / 构成 / 枚举关系说清楚 | content / data / section | 受版心密度约束 | 条件触发 |
| `creative` | 用布尔 / 异形 / 镂空 / 拆笔画建立第一印象或强隐喻 | cover / section / transition / closing | **1** | 否（需 L4 提升） |

**优先级与互斥**：`creative > emphasis > enrichment > structural`。同页若 `creative` 已启用，则 `emphasis` 只能由该创意形状本身兼任，不再另加强调形状；否则差异被摊薄、两者同时失效 [W29]。

### 2.3 形状族 `shape_family`（SH-01…SH-10）

| ID | 名称 | 典型 `shape_role` | 主要几何来源 |
|---|---|---|---|
| `SH-01` | 分区 / 容器块（卡片、色块、栏） | structural / enrichment | 预设矩形 / 圆角矩形 + 黄色控点 |
| `SH-02` | 连接与箭头（流程线、连接符、指向） | structural / emphasis | 线条 / 箭头总汇 + `cxnSp` 绑定 |
| `SH-03` | 标注与气泡（callout、引线、序号） | emphasis / enrichment | 标注类预设 + 调节控点 |
| `SH-04` | 符号化图标（线稿 / 扁平） | enrichment | 开源 SVG 形状库 / 自绘 `custGeom` |
| `SH-05` | 强调圈定（enclosure / 框选 / 下划线块） | emphasis | 无填充矩形 / 椭圆 + 预注意色差 |
| `SH-06` | 流程 / 结构节点 | structural | 流程图类预设，语义查标准符号表 |
| `SH-07` | 装饰纹样（几何纹理、边缘修饰） | enrichment（仅非论证页） | 预设形状阵列，低透明度 |
| `SH-08` | 创意异形（布尔 / 顶点 / 任意多边形产物） | creative | `custGeom` / 布尔算子 |
| `SH-09` | 蒙版 / 裁切形（图片外形、渐变 scrim） | structural | 预设形状 + 图片填充 / 相交 |
| `SH-10` | 文本承载形（标题底板、数字胶囊、标签） | structural / emphasis | 预设形状 + 内边距契约 |

> `SH-06` 的语义不可自由发挥：圆角矩形 = 起止、矩形 = 步骤、菱形 = 决策 [W05]。

### 2.4 效果层级 `effect_level`

```yaml
effect_level:
  flat:        {allowed: [FX-01_soft], shadow_strength: 0, reason: "数据页与论证页默认 [W31]"}
  soft_depth:  {allowed: [FX-01, FX-03, FX-04], reason: "需整体切换，整套生效 [W15]"}
  skeuomorphic: {allowed: [FX-01, FX-02, FX-03, FX-05, FX-06], reason: "仅封面 / 品牌 / 运动力量主题 [W15]"}
```

`effect_level` 由 S4 的 `style.yaml.effect_family` 锁定，**逐页不得覆盖**；需破格时写 `design_rationale` 并登记 WAIVER，不得偷偷加一个棱台 [W15]。

---

## 3. 逐类知识条目（九维卡，可直接解析入库）

> 每张卡固定七维 + 两维扩展：`purpose / pairing / scenes / effect / choose_when / layout_rules / feedback_hook` + `typical_use / safety`，另附 `params [SOFT] / gate / unless / source_refs`。
> `feedback_hook` 取值必须来自图片专项 §9.1 受控词表。

### 3.1 形状族 SH-01…SH-05

```yaml
knowledge_cards:
  - id: SH-01
    name: 分区 / 容器块（卡片、色块、栏）
    purpose: "把散落元素装进有边界的空间，建立版心的几何骨架与层级"
    pairing: "同组卡片共用同一圆角半径、线宽、内边距与 autofit 模式；靠明度差而非描边区分层级 [W36][W15]"
    scenes: ["内容页", "数据卡片", "并列要点", "对比页", "仪表盘"]
    effect: "观感整齐、可扫读；container 过多会形成网格噪声，边界贴字则显拥挤"
    choose_when: "assertion 含并列 / 枚举 / 对比关系，且页内元素数 >= 3"
    layout_rules: ["内容到容器边缘须保留内边距，默认左右 0.1in、上下 0.05in [W36]", "同一组并列卡片必须共用同一 autofit 模式，否则高度不等 [W36]", "容器彼此间距 >= minimum_gap 0.12in [W35]"]
    feedback_hook: "AB_PAIR(判据=分组是否一眼可读) / SLIDER(容器圆角与内边距)"
    typical_use: "三张并列卡片承载『成本 / 周期 / 质量』三个并列论据，共用圆角矩形与同一 autofit=none，文字预先按最长项排版"
    safety: "OVERFLOW-01 文本溢出 / MISALIGN-02 并列卡片不等高 / DRIFT-03 容器尺寸被内容撑开"
    params: {inner_pad_lr_in: 0.1, inner_pad_tb_in: 0.05, corner_radius_pt: 8}
    gate: "SOFT（内边距与间距属几何硬闸 §8.1）"
    unless: "叙事型单焦点页 → 改为一个主视觉 + 纯文字，不为凑版式加卡片"
    source_refs: [W10, W36, W35]

  - id: SH-02
    name: 连接与箭头（连接符 / 指向线）
    purpose: "表达方向、依赖、因果与顺序，是结构性关系的唯一合法载体"
    pairing: "线宽 / 端点样式整套统一；箭头颜色随信息层级，不与装饰纹样共用线宽 [W15][W38]"
    scenes: ["流程图", "架构图", "时间线", "因果链", "视线引导"]
    effect: "观感理性、路径清晰；交叉线与游离端点会立刻制造认知噪声"
    choose_when: "outline 的 relation in [sequence, dependency, cause_effect, hierarchy]"
    layout_rules: ["必须写 cxnSp 绑定到两端形状连接点，禁止绝对坐标线段 [W05][W06]", "形状对齐并均匀分布，检查交叉线并重新规划路径 [W05]", "连线不穿过文字基线 [W35]"]
    feedback_hook: "AB_PAIR(判据=关系方向是否一眼读懂) / LOCAL_RESWAP(只改连线拓扑)"
    typical_use: "决策菱形分出『是 / 否』两条路径，连接符绑定菱形左右连接点，移动节点时连线自动跟随 [W05]"
    safety: "MISALIGN-04 节点移动后连线错位 / DRIFT-05 连线端点悬空"
    params: {line_width_pt: 1.5, arrow_head: "triangle", routing: "orthogonal"}
    gate: "SOFT（cxnSp 绑定属可编辑性硬闸 §8.1）"
    unless: "纯氛围页 / 隐喻图 → 不用连接符，改由 SH-08 承担"
    source_refs: [W05, W06, W09]

  - id: SH-03
    name: 标注与气泡（callout / 引线 / 序号）
    purpose: "把解释性文字精确挂到某个对象上，减少图文间视线往返"
    pairing: "气泡形状与指向位置由黄色调节控点微调，保持同一指向风格；文字标签不得省略 [W31][W11]"
    scenes: ["局部解释", "数据点注释", "产品部件说明", "嘉宾介绍"]
    effect: "降低空间邻近成本；气泡过多会变成对话框堆叠"
    choose_when: "存在需要就地说明的局部对象，且说明文字 <= 2 行"
    layout_rules: ["引线端点必须落在被说明对象上，不得悬空 [W05]", "气泡整体落在安全边距内，不得出血 [W35]", "含文字的气泡禁用 3D 旋转 [W07][W17]"]
    feedback_hook: "CAPTION_EDIT(改气泡文案即改语义锚点) / LOCAL_RESWAP(只换标注位置)"
    typical_use: "架构图某个节点旁放圆角矩形气泡，调节控点把尾巴指向该节点，文字为『鉴权服务』"
    safety: "MISALIGN-05 引线端点悬空 / OVERFLOW-02 气泡文字溢出"
    params: {tail_adjust: "yellow_handle", max_lines: 2}
    gate: "SOFT"
    unless: "说明文字 > 2 行 → 移到版心正文，不塞进气泡"
    source_refs: [W09, W11, W31]

  - id: SH-04
    name: 符号化图标（线稿 / 扁平）
    purpose: "用轻量几何替抽象概念做可识别的锚点，降低文字负担"
    pairing: "整套只用一套图标库；描边粗细、圆角半径、细节度三轴保持一致；每个图标配文字标签 [W38][W31]"
    scenes: ["要点列表", "功能介绍", "能力矩阵", "导航条"]
    effect: "扁平浅底深图搜索工效更高、认知负荷更低；拟物图标占用更多注意资源 [W31]"
    choose_when: "概念可映射到通用具象物，且已通过 recognizability 自检"
    layout_rules: ["真实显示尺寸下并排检查，不得放大到 64px 判断一致性 [W38]", "抽象概念不得硬配图标，改回文字 [W38]", "图标与文字标签同页，不单独出现 [W31]"]
    feedback_hook: "KEEP_REJECT(图标是否一眼读懂) / BATCH_TOGGLE(整套图标库切换)"
    typical_use: "三项能力各配一枚 24 网格 2px 描边线稿图标，右侧始终带两到四字标签"
    safety: "MISALIGN-06 图标视觉重量不齐 / DRIFT-06 跨库图标许可与风格不一致"
    params: {grid: 24, stroke_px: 2, style: "outline"}
    gate: "SOFT（许可六字段 + 三字段属 HARD §5.4）"
    unless: "抽象 / 关系型概念（如『协同机制』）→ 改由 SH-02 或 SH-06 表达"
    source_refs: [W31, W38, W32]

  - id: SH-05
    name: 强调圈定（enclosure / 框选 / 下划线色块）
    purpose: "用预注意差异把唯一的关键结论或数字从并列元素中拎出来"
    pairing: "只用色差 / 尺寸差 / 圈定 / 指向四种手段，不靠加阴影发光；一页一个主强调 [W29][W27]"
    scenes: ["关键数字", "结论句", "对比焦点", "风险提示"]
    effect: "信号元分析显示保持与迁移成绩提升且认知负荷下降；强调泛滥则差异被摊平 [W27][W29]"
    choose_when: "assertion 含唯一关键实体，且页内已有 >= 2 个并列元素"
    layout_rules: ["一页最多 1 个主 emphasis 形状 [W29]", "圈定框必须完整包住被强调对象且不压文字 [W35]", "强调色只用 style.yaml 的强调色，不新增色相 [W15]"]
    feedback_hook: "AB_PAIR(判据=第一眼是否落在唯一焦点) / KEEP_REJECT(是否出现第二个抢眼形状)"
    typical_use: "三个并列数字中，仅给『交付周期 -35%』加一圈无填充强调框，其余两项保持灰阶"
    safety: "MISALIGN-07 圈定框未包住目标 / DRIFT-07 强调色与整套色板不一致"
    params: {max_emphasis_per_page: 1, stroke_pt: 2, fill: "none"}
    gate: "SOFT（一页一个主强调为启发式，非硬阻断）"
    unless: "整页只有一个元素 → 无需强调，差异已天然存在"
    source_refs: [W27, W29, W15]
```

### 3.2 形状族 SH-06…SH-10

```yaml
knowledge_cards:
  - id: SH-06
    name: 流程 / 结构节点
    purpose: "用标准符号语义区分操作、决策、起止与数据，避免自造符号造成歧义"
    pairing: "圆角矩形=起止、矩形=步骤、菱形=决策、箭头=方向，语义查表不自由发挥 [W05]"
    scenes: ["流程图", "审批链", "系统架构", "决策树"]
    effect: "观感专业、可跨页一致；符号混用会让读者反复猜含义"
    choose_when: "relation in [sequence, decision, branch]"
    layout_rules: ["节点标签短于 2 行，超长文本外移 [W35]", "节点间对齐并均匀分布 [W05]", "节点由 diagram_engine 供给，不进形状检索池 [蓝图 §3 M6]"]
    feedback_hook: "AB_PAIR(判据=符号语义是否无需解释) / LOCAL_RESWAP(只换节点外形)"
    typical_use: "『提交请求 → 是否批准? → 归档』三节点，决策为菱形，两条分支标签为『是 / 否』"
    safety: "OVERFLOW-03 节点文字溢出 / MISALIGN-04 连线错位"
    params: {label_max_lines: 2, symbol_table: "ISO_flowchart_basic"}
    gate: "SOFT"
    unless: "隐喻型叙事（如『破茧』）→ 由 SH-08 承担，不套流程符号"
    source_refs: [W05, W09, W10]

  - id: SH-07
    name: 装饰纹样（几何纹理 / 边缘修饰）
    purpose: "在非论证页补充视觉密度与行业气质，不与信息竞争"
    pairing: "低透明度、同色系不同深浅、无轮廓，装饰集中在页边带内 [图片专项 BG-03][W15]"
    scenes: ["封面", "章节页", "过渡页", "结尾页"]
    effect: "提升氛围；在论证链中间出现即转化为诱惑性细节，损害理解 [W28]"
    choose_when: "page_role in [cover, section, transition, closing] 且 版心文字密度低"
    layout_rules: ["不得进入版心文字区 [图片专项 BG-03]", "连续重装饰页 <= 3 [图片专项 §8.2]", "不承载任何文字或数据 [W28]"]
    feedback_hook: "SLIDER(纹样可见度) / BATCH_TOGGLE(整套装饰开关)"
    typical_use: "章节页右侧页边带放一组低透明度六边形阵列，标题留在纯净版心"
    safety: "OVERFLOW-04 装饰越过安全边距 / MISALIGN-08 纹样与栅格不对齐"
    params: {opacity: [0.2, 0.4], edge_band_pct: 10}
    gate: "SOFT"
    unless: "内容页 / 数据页 → 关闭；受众专业度低或 stakes 高时整套调低"
    source_refs: [W15, W28, W32]

  - id: SH-08
    name: 创意异形（布尔 / 顶点 / 任意多边形产物）
    purpose: "建立第一印象、强化品牌符号或承载强隐喻，是 L4 风格创意的主要落点"
    pairing: "一页一个主创意；布尔运算记录 operand_order；成品保留 source 副本以便回退 [W02][W24]"
    scenes: ["封面", "章节页", "过渡页", "结尾页", "品牌发布"]
    effect: "记忆点强、辨识度高；放在论证链中间会把注意力从断言抢走 [W28]"
    choose_when: "page_role in [cover, section, transition, closing] 或 用户显式提升 L4 优先级"
    layout_rules: ["出血仅允许登记为 background 的对象 [W35]", "custGeom 必须显式写 left/top/width/height [W08]", "关掉创意后页面仍须读得懂（关闭测试）[W16]"]
    feedback_hook: "AB_PAIR(判据=创意是否服务主题而非炫技) / KEEP_REJECT / FREE_TEXT"
    typical_use: "封面用『矩形 + 圆形剪除』得到缺口形色块，缺口处放主标题，底层压一张合规实景图"
    safety: "OVERFLOW-05 异形出血 / DRIFT-08 顶点编辑后包围盒变化 / DRIFT-09 布尔结果颜色漂移"
    params: {max_creative_per_page: 1, reversibility: "partial"}
    gate: "SOFT（可编辑性与几何归 HARD）"
    unless: "论证 / 数据 / 长文案页 → 禁用；或在 brief 中显式声明风格优先"
    source_refs: [W02, W08, W21, W24, W28]

  - id: SH-09
    name: 蒙版 / 裁切形（图片外形 / 渐变 scrim）
    purpose: "控制图片的外轮廓与明暗，让文字在其上仍可读"
    pairing: "与图片专项 PT-01…PT-06 共用；蒙版为独立可编辑形状，不与底图合并 [图片专项 §8.4][W26]"
    scenes: ["全图封面", "异形图片", "人物介绍", "过渡页"]
    effect: "提升层次与可读性；蒙版与底图合并后无法单独调节，迭代成本骤增"
    choose_when: "背景为真实图片且文字需压在其上"
    layout_rules: ["对比度按合成后像素计算 >=4.5:1（大文本 3:1）[图片专项 §8.1]", "图片填充默认 tile，人像禁用 stretch [W04][W26]", "a:blip 必须绑定有效 relationship [W07]"]
    feedback_hook: "SLIDER(蒙版深浅) / LOCAL_RESWAP(只换裁切形状)"
    typical_use: "全图封面压一层渐变蒙版，标题区亮度压低、右侧保留主体可见，蒙版作为独立形状可单独改透明度"
    safety: "OVERFLOW-06 蒙版未覆盖文字区 / DRIFT-10 图片填充拉伸变形"
    params: {mask_strength_start: 0.4, fill_mode: "tile"}
    gate: "SOFT（对比度与 relationship 归 HARD）"
    unless: "纯色底页 → 不需要蒙版；用纯色底即可"
    source_refs: [W04, W07, W26]

  - id: SH-10
    name: 文本承载形（标题底板 / 数字胶囊 / 标签）
    purpose: "给短文本一个稳定的几何容器，使字号与位置在多页间不漂移"
    pairing: "用占位符或固定容器代替逐页新建文本框；内边距与 autofit 模式整套统一 [W36][W34]"
    scenes: ["小标题", "关键数字", "状态标签", "页码 / 章节标识"]
    effect: "稳定、可批量替换；容器尺寸被内容撑开时会连锁推挤相邻元素"
    choose_when: "同一类短文本在 >= 3 页重复出现"
    layout_rules: ["autofit 优先 none，文案按最长项预先排版 [W33][W35]", "字号不跌破 9pt [W35]", "容器完全落在安全边距内且不与页脚栏重叠 [W35]"]
    feedback_hook: "BATCH_TOGGLE(整套标签样式) / SLIDER(胶囊圆角)"
    typical_use: "每页右上角同一尺寸的章节胶囊，文本从 outline 的 section 字段自动填入，容器尺寸固定不变"
    safety: "OVERFLOW-01 / DRIFT-01 字体替换导致折行 / DRIFT-02 容器被撑高"
    params: {autofit: "none", min_font_pt: 9, pad_lr_in: 0.1}
    gate: "SOFT（几何与最小字号归 HARD）"
    unless: "一次性长文案 → 用普通文本框，不建容器"
    source_refs: [W33, W35, W36, W34]
```

### 3.3 六类效果 FX-01…FX-06

```yaml
knowledge_cards:
  - id: FX-01
    name: 阴影（outer / inner shadow）
    purpose: "表达『谁在上面』的层叠关系，不是给形状增加质感"
    pairing: "整篇只用一种阴影、方向统一（默认右下）、不用纯黑而用主色深调；与留白 / 底色 / 细边框三选一即可 [W16]"
    scenes: ["分栏卡片", "数据卡浮起", "产品图衬底", "复杂底图上的文字"]
    effect: "关掉后页面若更清晰，说明它是装饰；若读者分不清哪块在上，说明它真的在承担层级 [W16]"
    choose_when: "layer_relation == needs_elevation 且 通过关闭阴影测试"
    layout_rules: ["禁止用于整页背景、逐形状批量添加、立体字、打印材料 [W16]", "阴影不参与数据编码 [W30]", "effect_bbox_allowance 记入 geometry_contract [W07]"]
    feedback_hook: "BATCH_TOGGLE(整套阴影开关) / SLIDER(投影强度)"
    typical_use: "卡片阵列只需给『当前选中态』一张卡加柔和投影，其余卡片用细边框，方向统一右下"
    safety: "OVERFLOW-07 阴影外扩越过安全边距 / DRIFT-11 阴影方向逐页不一致"
    params: {blur_px: [8, 12], offset_px: [2, 4], opacity: [0.15, 0.25], direction: "down_right"}
    gate: "SOFT（C 级参数只作起点，最终由关闭测试裁决）"
    unless: "effect_level=flat 的数据页 → 用留白与细边框替代"
    source_refs: [W16, W15, W07, W30]

  - id: FX-02
    name: 映像（reflection）
    purpose: "在有『水面 / 镜面 / 台面』语义时补足物理暗示，强化高端或舞台感"
    pairing: "只与 skeuomorphic 风格整套搭配；参数含透明度 / 大小 / 模糊 / 距离 [W13][W03]"
    scenes: ["产品发布", "高端地产", "舞台感封面", "奖项页"]
    effect: "有实体承托感时自然；无水面 / 镜面语境时显得陈旧且廉价 [W28]"
    choose_when: "场景语义含可反射平面 且 effect_level=skeuomorphic"
    layout_rules: ["映像向下扩展几何，必须预留 effect_bbox_allowance，否则贴底形状出界 [W07]", "不用于含正文的形状 [W17]", "打印材料禁用 [W16]"]
    feedback_hook: "AB_PAIR(判据=是否存在合理的反射平面) / KEEP_REJECT"
    typical_use: "产品图下方加短淡映像，页面底部留出映像高度，避免压到页脚栏"
    safety: "OVERFLOW-08 映像越过 content_bottom / MISALIGN-09 映像与主体间距不齐"
    params: {opacity: 0.5, size: 0.35, distance_pt: 8, blur: 0.67}
    gate: "SOFT"
    unless: "扁平风格 / 数据页 / 论证页 → 禁用"
    source_refs: [W03, W13, W07, W28]

  - id: FX-03
    name: 发光（glow）
    purpose: "让形状与背景的过渡更柔和，或在深色底上给关键符号一圈极轻的可见性"
    pairing: "颜色取主色而非纯白；尺寸与透明度都压到几乎察觉不到 [W17][W13]"
    scenes: ["深色底封面", "关键数字", "图标边缘", "氛围型过渡页"]
    effect: "低强度时融合自然；高强度会形成光晕噪声并侵蚀文字对比度"
    choose_when: "背景为深色 且 目标为短文本 / 单个符号"
    layout_rules: ["含 >= 2 行正文的形状禁用 [W17]", "发光向外扩张约 0.45r，须计入 effect_bbox [W07]", "发光不得替代对比度达标 [图片专项 §8.1]"]
    feedback_hook: "SLIDER(发光强度) / BATCH_TOGGLE(整套发光开关)"
    typical_use: "深色封面主标题旁一枚线性图标加 14pt / 60% 透明度的主色发光，正文页全部关闭"
    safety: "OVERFLOW-09 光晕越过安全边距 / MISALIGN-10 发光色与整套色板不一致"
    params: {size_pt: 14, opacity: 0.6, color: "accent"}
    gate: "SOFT（C 级数值只作起点）"
    unless: "浅色底 → 发光几乎不可见，改用细描边"
    source_refs: [W03, W13, W17, W07]

  - id: FX-04
    name: 柔化边缘（soft edge）
    purpose: "消除生硬边界，让形状或图片与背景融合"
    pairing: "与 FX-05 / FX-06 互斥；只用于氛围层，不用于信息层 [W03][W07]"
    scenes: ["氛围色块", "图片边缘过渡", "封面光斑", "章节页底纹"]
    effect: "融合感强；半径过大会把小形状『缩没』[W07]"
    choose_when: "无 bevel 且 无 3D rotation 且 形状不承载文字"
    layout_rules: ["若同时启用棱台或三维旋转，soft_edge 必须关闭——三维效果优先，写了也看不见 [W03]", "柔化使轮廓内缩约 0.91r，小形状需下调半径 [W07]", "写入 a:effectLst 时按 schema 顺序排在 reflection 之后 [W07]"]
    feedback_hook: "SLIDER(柔化半径) / AB_PAIR(判据=边缘是否还认得出形状)"
    typical_use: "封面右侧一块无文字的氛围色块加柔化边缘，使它与渐变底自然过渡"
    safety: "MISALIGN-11 与三维效果并存产生死代码 / OVERFLOW-10 边界识别失效"
    params: {radius_pt: 6, applies_to: "decorative_only"}
    gate: "SOFT（与三维效果互斥属输出格式 HARD）"
    unless: "需要精确轮廓的图标 / 裁切形 / 数据图形 → 禁用"
    source_refs: [W03, W07, W13]

  - id: FX-05
    name: 棱台（bevel / 3-D 格式）
    purpose: "给形状实体厚度与受光，表达『可触摸的物体』而非信息"
    pairing: "与 skeuomorphic 整套搭配；顶端 / 底端宽度高度、深度、曲面图、材料、照明、角度需一致 [W13][W14]"
    scenes: ["实体按钮", "奖牌 / 徽章", "产品材质示意", "运动力量感封面"]
    effect: "力量感 / 高端感强；在数据图形上会扭曲数值感知 [W30]"
    choose_when: "effect_level=skeuomorphic 且 形状不编码数据"
    layout_rules: ["禁止用于任何图表 / 数据编码图形 [W30]", "含正文的形状禁用 [W17]", "启用后 FX-04 必须关闭 [W03]"]
    feedback_hook: "AB_PAIR(判据=立体是否服务主题) / BATCH_TOGGLE(整套立体开关)"
    typical_use: "运动主题的章节序号做成柔圆棱台徽章，深度与照明角度在整套内保持一致"
    safety: "MISALIGN-11 / DRIFT-12 跨版本棱台参数退化"
    params: {depth_pt: 6, bevel_top: "soft_round", lighting_angle_deg: 140, material: "matte"}
    gate: "SOFT（C 级数值只作起点）"
    unless: "扁平 / 数据 / 论证页 → 禁用"
    source_refs: [W03, W13, W14, W30]

  - id: FX-06
    name: 三维旋转（3-D rotation）
    purpose: "把平面形状转到透视 / 等轴测视角，用于空间关系与几何教学"
    pairing: "预设视角（平行 / 透视 / 等轴测）整套统一；深度 0–72pt、X/Y/Z 自定义旋转、光源与材料一致 [W14][W03]"
    scenes: ["几何教学", "空间结构示意", "等轴测架构图", "立体概念封面"]
    effect: "空间直觉强；透视会压缩尺寸，使文字与底板不在同一平面 [W07]"
    choose_when: "断言本身是空间 / 几何关系 且 形状不含文字"
    layout_rules: ["禁止承载文字：文本绘制在效果之上、不受三维变换，会产生透视不一致 [W07][W17]", "禁止用于数据编码图形 [W30]", "启用后 FX-04 必须关闭 [W03]", "旋转后重新计算包围盒并复核安全边距 [W35]"]
    feedback_hook: "AB_PAIR(判据=空间关系是否更清楚) / SLIDER(透视强度)"
    typical_use: "几何课件用等轴测视角展示长方体展开关系，标签以独立平面文本框放在图形外侧"
    safety: "DRIFT-13 旋转后包围盒变化导致出界 / MISALIGN-12 文字与底板透视不一致"
    params: {preset: "isometric_left_down", depth_pt: 12, text_on_shape: false}
    gate: "SOFT（文字与数据禁令归 HARD 的可编辑性 / 数据诚实）"
    unless: "任何含文字或数值的页面 → 禁用"
    source_refs: [W03, W07, W14, W17, W30]
```

### 3.4 几何操作卡 GO-01…GO-09

> 这九张卡的 `typical_use` 写的是**生成器可执行的算子**，不是界面操作步骤。`operand_order` 为 `GO-05…09` 的必填字段。

```yaml
knowledge_cards:
  - id: GO-01
    name: 调节控点（黄色菱形 adjustment handle）
    purpose: "在不破坏预设几何的前提下改变形状内部参数（圆角、弧度、星角深浅、箭头厚度）"
    pairing: "先用它，再考虑编辑顶点；保持 prstGeom 才能让形状继续被 PPT 原生编辑 [W06][W11]"
    scenes: ["圆角卡片", "弧形进度", "星形徽章", "箭头厚薄", "标注尾巴"]
    effect: "无视觉代价、可回退；局限是通常只能调一维，无法控制局部曲率 [W12]"
    choose_when: "目标外形可由某个预设形状的参数化变形得到"
    layout_rules: ["操作顺序：先定宽高比例 → 再调黄色控点 → 最后拉伸 / 旋转 / 定位 [W12]", "形状被 Ctrl+G 组合后看不到黄色控点，需先取消组合 [W11]", "写 adj 值或 gd 公式，不改几何拓扑 [W06]"]
    feedback_hook: "SLIDER(控点参数) / AB_PAIR(判据=弧度是否自然)"
    typical_use: "set_adjustment(shape='roundRect', adj=0.18)，圆角随形状等比缩放而不失真"
    safety: "DRIFT-14 组合状态下控点丢失 / MISALIGN-13 先拉伸后调参导致比例失真"
    params: {geometry_type: "prstGeom", reversibility: "full"}
    gate: "SOFT（保留 prstGeom 属可编辑性偏好）"
    unless: "需要局部非对称 / 缺口 / 非圆弧轮廓 → 转 GO-02 或 GO-04"
    source_refs: [W06, W10, W11, W12]

  - id: GO-02
    name: 编辑顶点（黑色 vertex）
    purpose: "把预设形状转为路径级控制，实现不对称、缺口、局部转折等任意外形"
    pairing: "三类顶点：平滑（两侧等长且共线）/ 直线点（共线但不等长）/ 角部（两侧可独立）；Ctrl 增删、Shift / Ctrl / Alt 切换类型 [W01]"
    scenes: ["缺角矩形", "自定义气泡", "倾斜三角形", "非规则轮廓"]
    effect: "自由度最高；代价是失去预设调整手柄与等比约束，填充 / 轮廓计算可能轻微变化 [W01][W08]"
    choose_when: "GO-01 的参数化变形不足以达到目标外形"
    layout_rules: ["进入顶点编辑前先固定尺寸比例 [W08]", "显式写 left/top/width/height，不依赖自动反推 [W08]", "开放路径 / 关闭路径须明确声明，未闭合不得声称『填充形状』 [W01][W08]"]
    feedback_hook: "AB_PAIR(判据=外形是否贴合隐喻) / LOCAL_RESWAP(只改顶点不动版式)"
    typical_use: "convert_to_freeform(rect) → move_vertex(2, dx=0.15w, dy=-0.1h) → close_path()，得到单缺角色块"
    safety: "DRIFT-08 顶点编辑后包围盒变化 / DRIFT-15 预设手柄丢失无法再等比缩放"
    params: {geometry_type: "custGeom", reversibility: "partial", bbox: "explicit"}
    gate: "SOFT（bbox 显式属几何 HARD）"
    unless: "标准几何即可满足 → 回退 GO-01，保留可编辑性"
    source_refs: [W01, W08, W11]

  - id: GO-03
    name: 调节控杆（白色方形 bezier handle）
    purpose: "控制两黑色顶点之间线段的曲率，做自然曲线而非折线"
    pairing: "方向线越长弧度越大；直线段可转『曲线段』，曲线可『抻直弓形』；平滑顶点两侧同时变、角部顶点可分别调 [W01][W02]"
    scenes: ["流体色块", "手绘感轮廓", "丝带", "波形分隔", "曲线箭头"]
    effect: "自然、有呼吸感；手柄不对称会出现尖角或波浪畸变"
    choose_when: "轮廓含曲线段，且 GO-01 无法表达"
    layout_rules: ["两相邻手柄长度与角度需成对校验，避免局部突变 [W01]", "cubicBezTo / quadBezTo 写入 custGeom，勿用多段直线冒充曲线 [W06][W08]", "曲线段同样计入 bbox 显式计算 [W08]"]
    feedback_hook: "SLIDER(曲率) / AB_PAIR(判据=曲线是否平顺)"
    typical_use: "在波形分隔形状的两个顶点上设对称手柄，得到上下起伏一致的流体边界"
    safety: "MISALIGN-14 手柄不对称产生尖角 / DRIFT-08 曲线 bbox 计算错误"
    params: {segment_type: "cubicBezTo", handle_symmetry: "smooth"}
    gate: "SOFT"
    unless: "折线 / 几何硬边风格 → 用直线段即可"
    source_refs: [W01, W02, W06, W08]

  - id: GO-04
    name: 任意多边形 / 自由曲线绘制
    purpose: "从零构造不规则图形，支持直线段与曲线段混合、开放或闭合"
    pairing: "任意多边形:形状 = 直线 + 曲线混合；涂鸦 = 钢笔式平滑曲线；双击结束为开放、点回起点为闭合 [W01]"
    scenes: ["地图轮廓", "自定义品牌符号", "不规则蒙版", "插画式背景"]
    effect: "可落地任何外形；顶点过多会拖慢渲染、旧版本可能渲染不同 [W06][W08]"
    choose_when: "目标外形无对应预设，且不能由布尔运算组合得到"
    layout_rules: ["build_freeform 初始实现仅支持 moveTo / lineTo / close，曲线需另写 custGeom [W08]", "包围盒由顶点 min/max 反推，生成器必须显式覆写 left/top/width/height [W08]", "复杂多路径几何须做跨 Office 版本渲染校验 [W06]"]
    feedback_hook: "AB_PAIR(判据=外形是否可辨识) / LOCAL_RESWAP(只换路径)"
    typical_use: "按归一化顶点数组生成六边形品牌符号，显式设置 bbox=(1.0in, 0.8in, 2.4in, 2.4in)"
    safety: "DRIFT-08 / OVERFLOW-11 顶点越界 / DRIFT-12 复杂路径跨版本渲染差异"
    params: {path_count: 1, close: true, bbox: "explicit"}
    gate: "SOFT（bbox 显式属几何 HARD）"
    unless: "可用两个预设形状布尔得到 → 优先 GO-05…09，路径更短更稳"
    source_refs: [W01, W06, W08]

  - id: GO-05
    name: 布尔 · 联合（Union）
    purpose: "把多个重叠形状并为单一闭合形状，消除内部接缝"
    pairing: "结果格式继承首个选中形状；先编辑各部件、后合并 [W02][W23][W18]"
    scenes: ["云朵 / 徽章", "自定义标语箭头", "复合图标", "异形色块"]
    effect: "轮廓连贯；重叠处不产生镂空"
    choose_when: "需要把多个部件当作一个可整体填色 / 加效果的对象"
    layout_rules: ["precheck: 操作数 >= 2 且至少一个为形状、无已组合对象、无线条对象 [W18][W23]", "operand_order 必填，第一个决定填充 / 轮廓 [W02]", "合并后登记 source_shapes 便于回退 [W24]"]
    feedback_hook: "AB_PAIR(判据=轮廓是否连贯) / KEEP_REJECT"
    typical_use: "union([circle_a, circle_b, rect_c], first=rect_c) → 云朵形，填色取 rect_c 的主色"
    safety: "DRIFT-09 未记 operand_order 导致颜色漂移 / MISALIGN-15 合并后 bbox 变化"
    params: {op: "union", operands_min: 2, result_format_from: "operand[0]"}
    gate: "SOFT（precheck 属输出格式 HARD）"
    unless: "需要保留重叠处的透明缺口 → 改 GO-06 组合"
    source_refs: [W02, W18, W23]

  - id: GO-06
    name: 布尔 · 组合（XOR，去同存异）
    purpose: "删除重叠区域、保留各自非重叠部分，制造镂空 / 穿插"
    pairing: "与 Ctrl+G 的『组合』完全不同：后者不改变形状、可随时解开 [W18][W20]"
    scenes: ["镂空图标", "环形缺口", "文字与图形融合边框", "外星人形图标"]
    effect: "结构巧妙；重叠形状过多时结果碎片化"
    choose_when: "需要『重叠处透明』这一具体几何结果"
    layout_rules: ["precheck 同 GO-05 [W18]", "结果可能含多个不连通区域，须逐个校验 bbox [W35]", "不承载长文案 [W17]"]
    feedback_hook: "AB_PAIR(判据=镂空是否一眼读懂) / LOCAL_RESWAP"
    typical_use: "xor([donut, text_shape]) 得到带文字缺口的环形边框，下层放背景图"
    safety: "OVERFLOW-12 碎片超出安全边距 / MISALIGN-16 碎片未对齐栅格"
    params: {op: "xor", operands_min: 2, result_format_from: "operand[0]"}
    gate: "SOFT"
    unless: "只需挖掉文字区域而保留底板 → 用 GO-09 剪除更可控"
    source_refs: [W18, W20, W23]

  - id: GO-07
    name: 布尔 · 拆分（Fragment）
    purpose: "按所有参与对象的边界把图形打散为相互独立的离散块"
    pairing: "拆分后每块可单独改色 / 位移 / 虚化；是拆笔画与穿插效果的前置算子 [W18][W22][W23]"
    scenes: ["文字笔画拆分", "图片分块", "丝带与文字穿插", "碎片化封面"]
    effect: "表现力强；块数与边界复杂度成正比，最容易产生几何事故"
    choose_when: "需要对局部笔画 / 局部图片区域单独处理"
    layout_rules: ["文字参与后不可逆、不可再编辑文本，须保留 source_text [W21][W24]", "字体笔画相连时拆分失败，优先选笔画粘连少的字体；宋体较易拆 [W18][W23]", "一次只处理一个文本框；禁止线条 / 组合对象参与 [W23][W24]"]
    feedback_hook: "AB_PAIR(判据=碎片是否仍认得出原字) / KEEP_REJECT / FREE_TEXT"
    typical_use: "fragment([text_shape, helper_rect]) → 得到独立笔画组，替换其中一撇为图形元素，其余保持原填充"
    safety: "DRIFT-16 文本转形状后不可编辑 / OVERFLOW-13 碎片飞出画布 / MISALIGN-17 笔画错位"
    params: {op: "fragment", reversibility: false, font_policy: "low_ligature"}
    gate: "SOFT（source_text 保留属可编辑性 HARD）"
    unless: "页面需要后续改字 → 禁止；改用可编辑文本 + 装饰形状"
    source_refs: [W18, W19, W21, W22, W23, W24, W25]

  - id: GO-08
    name: 布尔 · 相交（Intersect）
    purpose: "只保留重叠区域，把图片 / 纹理精确裁进目标轮廓"
    pairing: "先选图片再选文字 / 形状可得『图片印在文字里』；比图片填充形状精度更高、可后期改裁剪 [W20][W21][W26]"
    scenes: ["图片填充文字", "金箔 / 剪纸质感字", "异形图片", "数字渐隐"]
    effect: "语义与视觉强绑定；文字区域过窄时主体被裁掉"
    choose_when: "需要让图片内容只在特定轮廓内可见"
    layout_rules: ["operand_order 必填；先选图后选形的结果与顺序相反时不同 [W02][W20]", "文字参与后不可逆，须保留 source_text [W24]", "主体关键部位应落在轮廓内，用归一化 focal_point 校验 [图片专项 §7.3]"]
    feedback_hook: "AB_PAIR(判据=图片主体是否落在字内) / CAPTION_EDIT(改字即改轮廓)"
    typical_use: "intersect([photo, text_shape='2026'], first=photo) 得到数字填充图，用于封面年份"
    safety: "DRIFT-16 / OVERFLOW-14 主体被裁 / DRIFT-10 图片拉伸变形"
    params: {op: "intersect", result_format_from: "operand[0]", reversibility: false}
    gate: "SOFT"
    unless: "轮廓只是圆 / 圆角矩形 → 用『图片填充形状 + tile』更轻量 [W26]"
    source_refs: [W02, W20, W21, W26]

  - id: GO-09
    name: 布尔 · 剪除（Subtract）
    purpose: "从首个形状中减去与其余形状重叠的部分，做镂空字、缺口板、文字转矢量"
    pairing: "先选底板再选文字 → 底板挖出字形；先选文字再选矩形 → 文字转形状 [W20][W24][W21]"
    scenes: ["镂空文字", "透底标题", "缺口色块", "文字转矢量形状", "人物穿插"]
    effect: "透出底层背景 / 视频，层次强；结果不可逆且底层必须事先就位"
    choose_when: "需要让文字区域透明，或把文字变成可编辑顶点的形状"
    layout_rules: ["operand_order 必填且决定谁被减 [W02]", "文字转形状后不可再编辑文字，转换前必须校字 [W24]", "镂空后剩余形状与底层背景的对比度仍须达标 [图片专项 §8.1]"]
    feedback_hook: "AB_PAIR(判据=镂空是否仍读得清) / CAPTION_EDIT"
    typical_use: "subtract([solid_panel, text_shape='愿景'], first=solid_panel) → 下层视频从字形透出，用于过渡页"
    safety: "DRIFT-16 / OVERFLOW-15 底层未覆盖镂空区 / MISALIGN-18 文字与底板未对齐"
    params: {op: "subtract", result_format_from: "operand[0]", reversibility: false}
    gate: "SOFT"
    unless: "需要保留可编辑文本 → 用真镂空字体 / 文本填充，不走布尔"
    source_refs: [W02, W20, W21, W24]
```

### 3.5 创意应用配方卡 CR-01…CR-08

```yaml
knowledge_cards:
  - id: CR-01
    name: 形状 / 图片纹理填充
    purpose: "把图片或纹理装进任意形状，让色块具备主题质感"
    pairing: "微软填充窗格提供 stretch / tile、偏移 X/Y、缩放 X/Y、对齐、镜像、透明度、随形状旋转 [W04]；三法精度递增：裁剪为形状 < 图片填充形状 < 形状与图片相交 [W26]"
    scenes: ["团队头像", "产品特写", "主题质感色块", "异形图片"]
    effect: "层次与主题感提升；比例失配时 stretch 会拉伸变形"
    choose_when: "需要形状内出现真实图片内容，且已有合规素材"
    layout_rules: ["默认 tile + 对齐 / 偏移；人像与含关键主体的图禁用 stretch [W04][W26]", "a:blip 必须绑定有效 relationship，否则 PowerPoint 报文件损坏 [W07]", "图片过深时叠半透明色块保文字可读 [W26]"]
    feedback_hook: "SLIDER(平铺缩放) / LOCAL_RESWAP(只换填充图) / AB_PAIR(判据=主体是否完整)"
    typical_use: "圆形头像位用 tile 填充并对齐到人脸 focal_point，右下叠加半透明主色块承载姓名"
    safety: "DRIFT-10 / OVERFLOW-16 填充图溢出形状 / DRIFT-17 a:blip 无 relationship"
    params: {fill_mode: "tile", rotate_with_shape: false, scrim_opacity: 0.25}
    gate: "SOFT（relationship 归 HARD）"
    unless: "只需纯色 / 渐变 → 不用图片填充，降低许可与体积成本"
    source_refs: [W04, W07, W26]

  - id: CR-02
    name: 图片 / 纹理填充文字
    purpose: "让文字笔画本身呈现与语义相关的材质或场景，强化主题记忆点"
    pairing: "先选图片再选文字 + 相交 [W20][W21]；金箔、剪纸、树叶等纹理需与文字内容相关 [W21]"
    scenes: ["封面主标题", "年份数字", "国风 / 党政主题", "品牌发布"]
    effect: "语义与视觉高度一致；笔画过细时纹理不可辨"
    choose_when: "page_role in [cover, section, transition] 且 文字为短标题 / 数字"
    layout_rules: ["仅用于不需要二次编辑文本的页面 [W21]", "纹理与文字语义须可验证关联，不得随机贴材质 [W21]", "保留 source_text 与合规素材六字段 [W24][图片专项 §0.2]"]
    feedback_hook: "AB_PAIR(判据=纹理是否与字义相关) / CAPTION_EDIT"
    typical_use: "『剪纸』二字与剪纸纹样图相交，得到笔画内可见剪纸肌理的标题"
    safety: "DRIFT-16 / OVERFLOW-14 / MISALIGN-19 纹理主体偏移"
    params: {op: "GO-08", text_editability: "lost", semantic_match_required: true}
    gate: "SOFT"
    unless: "标题超过 6 字或含标点 → 改 CR-03 镂空或普通文本"
    source_refs: [W20, W21, W26]

  - id: CR-03
    name: 镂空文字（透底 / 视频透字）
    purpose: "让底层图片或视频从字形中透出，同时保留文字信息"
    pairing: "底板上叠文字 → 剪除；复制该页换背景可批量得到一致的过渡页 [W20][W21]"
    scenes: ["过渡页", "章节序号", "结尾页", "封面"]
    effect: "轻盈、有镜头感；底层过亮或过杂时字形轮廓消失"
    choose_when: "底层已有合规图片 / 视频且文字为短标题"
    layout_rules: ["镂空后剩余形状与底层的合成对比度须 >=3:1（大文本）[图片专项 §8.1]", "底层资源必须已就位，禁止先镂空后补图 [W21]", "文字转形状不可逆，保留 source_text [W24]"]
    feedback_hook: "AB_PAIR(判据=字形一眼可读) / SLIDER(底层亮度)"
    typical_use: "横向二等分的两个矩形各剪除一次章节数字，下层放视频，得到一致的章节过渡页"
    safety: "OVERFLOW-15 / DRIFT-16 / MISALIGN-18"
    params: {op: "GO-09", min_contrast_large: 3.0}
    gate: "SOFT（对比度归 HARD）"
    unless: "底层为纯色且无媒体 → 用普通文字，无需镂空"
    source_refs: [W20, W21, W23]

  - id: CR-04
    name: 拆分文字笔画 / 艺术化字形
    purpose: "把笔画变成独立可编辑形状，做局部替换、渐隐、错位、虚化与动画"
    pairing: "文字 + 辅助形状 + 拆分；或 EMF 粘贴两次取消组合得到矢量路径；笔画相连字体难拆，宋体粘连少 [W18][W23][W25][W19]"
    scenes: ["电影感封面", "国风标题", "嘉宾介绍页", "关键字强调", "转场动画"]
    effect: "设计感极强；代价是文本不可再编辑、笔画数量多、几何事故率高"
    choose_when: "page_role in [cover, section, transition, closing] 且 文字 <= 4 字"
    layout_rules: ["必须保留 source_text 副本并标 reversibility=false [W24]", "一次只处理一个文本框；转形状前完成校对 [W24]", "EMF 取消组合常只能得到『一字一形』而非笔画级，失败时走降级链 [W25]"]
    feedback_hook: "AB_PAIR(判据=是否还认得出原字) / KEEP_REJECT / FREE_TEXT"
    typical_use: "『唐』字拆分后把一撇替换为与主题相关的图形，其余笔画保持原色，用于封面主视觉"
    safety: "DRIFT-16 / OVERFLOW-13 笔画飞出画布 / MISALIGN-17 笔画错位"
    params: {op: "GO-07", font_policy: "low_ligature", max_chars: 4}
    gate: "SOFT"
    unless: "需后续改字 / 长标题 / 数据页 → 禁用；降级为局部笔画替换或可编辑文本"
    source_refs: [W18, W19, W21, W23, W24, W25]

  - id: CR-05
    name: 异形图片（三法）
    purpose: "把方正图片变成与主题呼应的非矩形轮廓"
    pairing: "精度递增：裁剪为形状（受内置形状库限制）< 图片填充形状（需调平铺偏移）< 形状与图片相交（无变形、可后期改裁剪）[W26][W04]"
    scenes: ["人物介绍", "产品展示", "拼贴墙", "创意封面"]
    effect: "破除呆板方形；主体被轮廓切掉是最常见失败"
    choose_when: "需要非矩形图片且已有合规原图"
    layout_rules: ["相交前先把图片主体移入目标轮廓，用归一化 focal_point 校验 [图片专项 §7.3]", "画布外隐藏部分形状的『假异形』须显式登记，不得让内容真正越界 [W26]", "保留原始完整图备份 [图片专项 PT-05]"]
    feedback_hook: "LOCAL_RESWAP(只换裁切窗口) / AB_PAIR(判据=主体是否完整)"
    typical_use: "六边形轮廓与图片相交，人物头部留在轮廓内，画布外部分仅作视觉延伸并登记为 background"
    safety: "OVERFLOW-14 / DRIFT-10 / OVERFLOW-17 画布外对象未登记"
    params: {method: "GO-08", focal_point_check: true}
    gate: "SOFT"
    unless: "标准圆 / 圆角矩形即可 → 用『裁剪为形状』，成本最低"
    source_refs: [W04, W26, W07]

  - id: CR-06
    name: 跨层穿插（丝带 / 人物 / 形状穿越文字）
    purpose: "用局部置顶的碎片制造前后遮挡，让平面产生真实的空间穿插"
    pairing: "在重合处插入小形状 → 对丝带执行拆分 → 把重合片段置于顶层 [W22][W23]"
    scenes: ["海报式封面", "人物介绍", "活动视觉", "品牌发布"]
    effect: "立体感与真实感强；碎片层次错误会立刻露出破绽"
    choose_when: "两个元素存在明确前后关系且需要视觉破格"
    layout_rules: ["所有碎片必须登记 z-order，禁止靠『看起来差不多』摆放 [W35]", "碎片不得压住可读文字 [W35]", "一页最多一处穿插 [W29]"]
    feedback_hook: "AB_PAIR(判据=前后关系是否读得对) / LOCAL_RESWAP(只改置顶片段)"
    typical_use: "丝带穿过标题『20』，把交叉处的丝带片段置顶，其余部分留在标题下层"
    safety: "MISALIGN-20 碎片 z-order 错 / OVERFLOW-18 碎片压字"
    params: {op: "GO-07", max_per_page: 1}
    gate: "SOFT"
    unless: "论证 / 数据页 → 禁用"
    source_refs: [W22, W23, W35]

  - id: CR-07
    name: 数字渐隐 / 局部渐变字形
    purpose: "让关键数字或字母产生渐隐、局部发光等精细层次"
    pairing: "先把数字拆为单字并转为形状 → 与原形状相交得到局部 → 设渐变填充后与保留的原形重叠 [W21]"
    scenes: ["年份页", "里程碑数字", "封面序号", "数据高光"]
    effect: "精致、有节奏；依赖文字转形状，不可逆"
    choose_when: "关键数字本身是页面的主视觉"
    layout_rules: ["保留原字形副本以便回退 [W21]", "渐变不得使数字局部低于对比度下限 [图片专项 §8.1]", "不参与数据编码（数字是标题而非数值轴）[W30]"]
    feedback_hook: "SLIDER(渐隐长度) / AB_PAIR(判据=数字是否仍一眼可读)"
    typical_use: "『2026』中每个 0 与椭圆相交得到下半部，设渐变填充后叠回原形，形成由实到虚的过渡"
    safety: "DRIFT-16 / MISALIGN-21 渐变块与原形未对齐"
    params: {op: "GO-08", gradient_stops: 2}
    gate: "SOFT"
    unless: "数字承载真实数值且需精确读取 → 用普通文本"
    source_refs: [W21, W23]

  - id: CR-08
    name: 材质 / 图案填充（纹理、图案、渐变）
    purpose: "用低对比纹理或图案给形状增加材质感，替代找不到合适照片时的空洞"
    pairing: "内置纹理（帆布 / 大理石等）或自定义纹理平铺；图案填充需设前景 / 背景色，且自定义色不随主题更新 [W04][W26]"
    scenes: ["党政 / 国风", "质感卡片", "章节页底", "背景纹样"]
    effect: "氛围足、体积小；纹理过强会与文字争夺注意力"
    choose_when: "需要材质感但无合规真实图片，或品牌 VI 已规定底纹"
    layout_rules: ["版心区域纹理局部方差须低于 style.yaml.texture_threshold [图片专项 BG-03]", "文字与数据必须落在原生矢量层，不烘进纹理 [图片专项 §8.1]", "优先用主题色而非自定义硬编码色，保证换主题时可联动 [W04]"]
    feedback_hook: "SLIDER(纹理可见度) / BATCH_TOGGLE(整套纹理开关)"
    typical_use: "章节页底板用主色系低对比图案填充，标题与数字保持在独立矢量层"
    safety: "OVERFLOW-19 纹理压低文字对比度 / DRIFT-18 自定义色不随主题更新"
    params: {pattern_opacity: 0.25, use_theme_color: true}
    gate: "SOFT（对比度归 HARD）"
    unless: "数据 / 论证页 → 回退纯色填充"
    source_refs: [W04, W26, W15]
```

---

## 4. `shape_role` 自动判定链：从用户需求 / 提示词 / 大纲到形状方案

> 这一节回答「插件如何**自动判断**是否需要创意形状、重点强调形状或内容丰富形状」。默认主动执行，不等用户下指令。

### 4.1 输入四轴（S0/S1 产出，缺失则置信度下调）

```yaml
shape_intent_input:
  brief:        {audience, purpose, medium, brand_vi, stakes}
  outline:      {assertion, relation, entity_count, text_coverage, page_role}
  user_prompt:  {explicit_shape_words, style_words, forbid_words, reference_images}
  style:        {effect_family, shape_style_family, palette, grid, tone}
  confidence:   {audience: 0..1, industry: 0..1, mood: 0..1, page_role: 0..1}
```

- `explicit_shape_words`：用户明说「圆角卡片」「镂空字」「科技感形状」等，只作为**倾向**，不直接当命令（蓝图 §2.4 场景决策矩阵）。
- `mood` 只作修饰，不作主判据——与图片专项 `IMG-H08` 同口径 [图片专项 §1.5]。
- 四轴置信度任一 < 阈值时，不生成 `creative`，只输出 `structural` 并附 `rationale`。

### 4.2 判定决策树（可直接实现为规则）

```yaml
decide_shape_role:
  step_1_structural:
    when: "relation in [sequence, dependency, cause_effect, hierarchy, comparison, composition]"
    emit: ["SH-01 if composition", "SH-02 if relation_needs_connector", "SH-06 if sequence_or_decision"]
    note: "结构形状由断言关系自然产生，不询问用户 [W05][W10]"
  step_2_emphasis:
    when: "assertion has exactly 1 key_entity AND page has >= 2 peer_elements AND page_role in [content, data, cover]"
    emit: ["SH-05"] 
    cap: 1
    because: "信号元分析支持圈定 / 指向类提示；强调超过一个会摊薄预注意差异 [W27][W29]"
    unless: "整页仅一个元素（差异天然存在）或 creative 已占用主视觉"
  step_3_enrichment:
    when: "text_coverage < style.enrichment_threshold AND relation in [enumeration, composition, parallelism] AND shape can carry information"
    emit: ["SH-01 + SH-04", "SH-03 if local_annotation_needed"]
    because: "只有能承载信息的形状才允许补密度；纯装饰形状落在论证页会构成诱惑性细节 [W28]"
    unless: "page_role in [data] 且 密度已高 → 不加，留白本身是层级"
  step_4_creative:
    when: "page_role in [cover, section, transition, closing] OR (user_prompt.style_words contains creative_signal AND L4_priority_raised)"
    emit: ["SH-08 + one of CR-02..CR-08"]
    cap: 1
    because: "第一印象页不与论证竞争；中间页的创意形状会抢走断言注意力 [W28]"
    unless: "stakes == high OR audience.expertise == low OR brief.medium == print → 降为 SH-09 蒙版或 SH-07 纹样"
  step_5_conflict:
    rule: "creative 已启用时，emphasis 由该创意形状兼任，不再另加；enrichment 与 creative 同页时 enrichment 降级为纯文字排版"
    record: "design_rationale + alternatives"
```

### 4.3 三角色触发条件速查（用户三个需求的直接答案）

| 需求 | 触发信号 | 允许页角色 | 禁止情形 | 关闭测试 |
|---|---|---|---|---|
| **重点强调形状** | 断言含唯一关键实体 + 页内 ≥2 并列元素 | content / data / cover | 单元素页、creative 已占主视觉 | 去掉强调框后第一眼是否仍落在目标 |
| **内容丰富形状** | 文本覆盖率低 + 断言为并列 / 构成 / 枚举 + 形状能承载信息 | content / data / section | 纯装饰、数据页已高密度、抽象概念硬配图标 | 去掉形状后信息是否仍完整（若完整→它是装饰，删） |
| **创意形状** | cover / section / transition / closing，或用户显式提升 L4 | 同上四类 | 论证链中间页、高 stakes、低专业度受众、打印交付 | 关掉创意后页面是否仍读得懂 |

### 4.4 场景适配矩阵（page_role × 受众 × 行业）

| 场景 | structural | emphasis | enrichment | creative | 默认 `effect_level` |
|---|---|---|---|---|---|
| 投资人路演 · 数据页 | 卡片 + 图表容器 | 1 个关键数字圈定 | 关闭 | 禁止 | flat |
| 咨询汇报 · 论证页 | 分区块 + 连接符 | 结论句下划线块 | 受密度约束 | 禁止 | flat |
| 科技产品发布 · 封面 | 蒙版层 | 可并入主视觉 | 图标阵列 | 允许 1 个 | soft_depth |
| 党政 / 国风 · 章节页 | 纹样底 | 章节序号 | 材质填充 | 允许 1 个（镂空 / 拆笔画） | skeuomorphic（局部） |
| 教学课件 · 几何页 | 流程节点 + 连接符 | 指向箭头 | 标注气泡 | 仅在导入页 | flat（3D 仅几何演示） |
| 打印 / 黑白交付 | 纯色容器 + 细边框 | 粗线框 | 关闭 | 禁止 | flat（禁用阴影 / 映像） |

### 4.5 冲突与降级链

```yaml
conflict_policy:
  user_asks_creative_on_data_page:
    action: "不直接拒绝；给两个互斥候选：A=保留数据页可读性 B=把创意移到封面/章节页"
    record: "rationale / risks / alternatives [蓝图 §2.4]"
  user_asks_many_emphasis:
    action: "合并为一个主强调 + 其余改由字号字重承担层级 [W17]"
  no_compliant_asset_for_CR:
    action: "CR-01/02/05 降级为形状渐变填充或 SH-08 纯几何创意，并写 downgrade_reason"
    forbid: "禁止编造 URL、禁止用生成图冒充实景证据 [图片专项 §8.3]"
  boolean_precheck_failed:
    action: "取消组合 / 换一个形状操作数 / 改用图片填充形状；三次失败则回退 GO-01 预设形状"
    forbid: "禁止静默跳过并声称『已完成创意形状』"
```

### 4.6 `shape_plan.yaml` 产出契约

```yaml
shape_plan:
  deck_id: "deck-2026-12-04"
  page: 7
  page_role: "content"
  assertion: "交付周期缩短 35%，是三项改进中唯一达标的指标"
  shape_role: "emphasis"
  shape_family: "SH-05"
  effect_level: "flat"
  shapes:
    - id: "sp-07-01"
      preset: "roundRect"
      geometry: {left: 1.2, top: 2.4, width: 2.6, height: 1.1, unit: "in"}
      adjustment: {adj: 0.18}
      fill: "none"
      line: {color_ref: "accent", width_pt: 2}
      text: null
      z_order: 3
  ops: []
  effects: []
  operand_order: []
  effect_bbox_allowance: {top: 0, right: 0, bottom: 0, left: 0, unit: "in"}
  linked_assertion_entity: "交付周期 -35%"
  rationale: "三项并列数字中仅一项达标，用圈定建立唯一焦点"
  alternatives: ["改用字号字重强调", "改用箭头指向"]
  risks: ["圈定框若压到数字需回退"]
  source_refs: [W27, W29, W35]
```

---

## 5. `shape_recipe` 全自动检索与快速学习引擎

> 这一节回答「如何全自动检索与快速学习新创意形状，且创意可落地」。核心判断：**存可执行算子序列，不存案例截图**。

### 5.1 recipe 的定义

一个 `shape_recipe` 是具名、可检索、可组合、可执行的技能单元，字段至少包含：算子序列、几何契约、素材许可、适用范围、失败边界、验收结果。它对应 Voyager 的「具名代码块 + 描述嵌入 + 自验证」，而不是「某页用了六边形」的结论 [W37]。

### 5.2 检索链六步（默认主动执行）

```yaml
shape_recipe_retrieval:
  step_1_structural_index:
    input: "outline.relation + assertion + page_role"
    action: "转成结构不变量：分区 / 连接 / 圈定 / 隐喻 / 破格 / 承载"
    note: "按结构不变量索引，不按行业标签索引 [蓝图 §3 M8][W37]"
  step_2_local_recall:
    action: "shape_recipe 库取 top-3 跨行业同构配方，强制写 non_transferable 部分"
    note: "不可迁移部分与可迁移部分一起返回，避免生搬硬套 [蓝图 §3 M8]"
  step_3_cross_domain_analogy:
    action: "召回 3 个不同行业的同构案例，只取算子序列，不取配色与文案"
  step_4_external_search:
    when: "本地 top-3 相似度低于阈值 或 用户点名了新风格"
    sources: ["开源 SVG / 图标库（§5.4）", "厂商官方形状与效果文档", "有署名的设计方法论文章"]
    action: "抽取可复现算子序列；截图 / 效果图只能作为 render_probe 的参照，不得作为 recipe 本体"
    forbid: "不得把教程里的效果图直接当素材使用；不得编造 URL"
  step_5_license_guard:
    action: "素材走六字段硬闸；SVG 形状额外走 §5.4 三字段"
  step_6_geometry_audit:
    action: "按 §6 跑外溢 / 错位 / 漂移三族检查；通过才允许入页"
    note: "自验证是技能库必要环节，缺失会显著削弱后续探索 [W37]"
```

### 5.3 结构不变量索引（而非行业标签）

```yaml
recipe_index:
  invariants: ["partition", "connect", "enclose", "metaphor", "break_frame", "carry_text", "mask", "layer_interleave"]
  key: "invariant_sequence + op_sequence + page_role_fit"
  exclude_from_key: ["industry", "color_hex", "copy_text", "brand_name"]
  cross_domain_examples:
    - "invariant=break_frame：科技封面的缺口色块 ≈ 杂志封面的裁切标题 ≈ 建筑展板的透字板"
  record: "每个案例必须记『当时为什么排除了另外两个方案』[蓝图 §3 M8]"
```

### 5.4 开源形状 / 图标源与许可守卫

| 来源族 | 典型许可 | 归属要求 | 商标风险 | 处置 |
|---|---|---|---|---|
| Lucide | ISC（部分源自 Feather 为 MIT） | 保留版权与许可声明 | 低 | 可用，记录 `license_family=ISC` [W38] |
| Tabler / Heroicons / Phosphor / Bootstrap / Iconoir | MIT | 保留版权声明 | 低 | 可用 [W38] |
| Material Symbols / Carbon / MDI | Apache-2.0 | 保留许可与版权，改动需注明 | 低 | 可用，改动须记 `modified: true` [W38] |
| Simple Icons | CC0（品牌 Logo） | 无 | **高：文件许可 ≠ 商标使用权** | 单独标 `trademark_risk: high` [W38] |
| Font Awesome Free / CC-BY 类 | CC-BY 4.0 | 可见署名 | 中 | 需在 credits 页写明来源与许可链接 [W38] |
| OpenMoji 等 CC-BY-SA | CC-BY-SA 4.0 | 署名 + 相同方式共享 | 中 | 修改后分发有传染性，默认排除 [W38] |
| GPL / CC-BY-NC 类 | — | — | — | 默认排除，避免污染交付物 [W38] |

```yaml
svg_license_record:
  source: "lucide.dev"
  shape_id: "arrow-up-right"
  license_family: "ISC"
  attribution_required: false
  trademark_risk: "low"
  modified: false
  retrieved_at: "2026-12-04"
  original_url: "https://lucide.dev/icons/arrow-up-right"
```

**混用禁令**：一套 deck 只锁定一个 `shape_style_family`；跨库补图标只允许补缺口，并须在真实显示尺寸下并排检查描边粗细 / 圆角半径 / 细节度三轴 [W38]。

### 5.5 四道学习闸门（新创意形状怎么「快速学会」）

```yaml
shape_learning_gate:
  G1_parse:
    action: "把外部案例解析成 op_sequence + geometry_contract + typical_use，写不出算子序列的标 unparseable，只存 L1 反思"
  G2_render_probe:
    action: "生成最小可运行形状，导出 PPTX 并用 Office COM / PDF 对照渲染；记录跨版本差异 [W06][W34]"
  G3_geometry_audit:
    action: "跑 §6 三族检查 + §8.1 五类硬闸；任一失败即回灌 failure_reason，不入库 [W35][W37]"
  G4_reuse:
    action: "至少一次跨 deck 复用且 feedback 一致率达标，才从 L2 原则卡升级为 L3 可执行技能"
    note: "单次偏好永不自动升级为 HARD_GATE [图片专项 §9.3]"
  reflexion:
    action: "失败时写自然语言反思『为什么错 + 边界是什么』，不写『下次别这么做』[W37]"
  curriculum:
    action: "自动课程按 shape_recipe 库的算子缺口出新题（如缺 break_frame 就专练封面破格），不是随机练 [W37]"
```

### 5.6 `shape_recipe.yaml` / `shape_learning_log.yaml` 契约

```yaml
shape_recipe:
  id: "SK-SHAPE-BREAKFRAME-01"
  name: "矩形缺口 + 主标题压位"
  invariant: "break_frame"
  page_role_fit: ["cover", "section"]
  ops: ["GO-01", "GO-09", "CR-03"]
  compose: ["SK-SHAPE-MASK-02"]
  params: {cut_shape: "ellipse", cut_position: "top_right", title_anchor: "left_bottom"}
  geometry_contract_ref: "geometry_contract.default_16x9"
  license: null
  precheck: {operands_min: 2, has_shape: true, no_grouped: true, no_line: true}
  operand_order: ["panel", "cut_shape"]
  reversibility: false
  source_text_backup: null
  non_transferable: "依赖底层有图或视频；纯色底上缺口无意义"
  acceptance: {geometry_audit: "pass", render_probe: "pass", reuse_count: 3}
  source_refs: [W02, W20, W21, W35, W37]

shape_learning_log:
  id: "SL-2026-12-04-0007"
  recipe_id: "SK-SHAPE-BREAKFRAME-01"
  gate_failed: "G3_geometry_audit"
  failure_reason: "剪除后碎片越过 content_bottom 6.7in"
  reflexion: "缺口形状放在右上角时，结果 bbox 会继承被减形状的完整高度；应在剪除前先裁切参与形状"
  next_action: "precheck 增加 bbox_clip_before_subtract"
  upgraded_to_l3: false
```

### 5.7 找不到合适创意形状时的降级链

```yaml
degrade_chain:
  steps:
    - "外部案例解析失败 → 用本地 top-3 同构配方换算子组合"
    - "几何验收失败 → 降为 SH-09 蒙版 / SH-07 纹样 / SH-01 容器"
    - "素材许可不合规 → 降为纯几何创意（不引入任何外部素材）"
    - "全部失败 → 输出 structural 方案 + downgrade_reason + 3 个可人工选择的互斥候选"
  forbid: ["编造 URL", "用生成图冒充实景证据", "静默跳过并声称已完成", "把失败案例直接入库"]
```

---

## 6. 布局安全约束：外溢 / 错位 / 漂移治理

> 这一节回答「避免文字或图形内容外溢、错位、漂移」。三者是不同故障，不能用一个「自动排版」开关糊过去。

### 6.1 `geometry_contract.yaml`（16:9 默认画布）

```yaml
geometry_contract:
  id: "default_16x9"
  canvas: {width_in: 13.333, height_in: 7.5}
  safe_margin_in: 0.5
  content_bottom_in: 6.7
  footer_top_in: 6.85
  minimum_gap_in: 0.12
  inner_padding: {left_in: 0.1, right_in: 0.1, top_in: 0.05, bottom_in: 0.05}
  min_font_pt: 9
  autofit_mode: "none"          # 同一组并列形状必须共用同一模式
  word_wrap: true
  full_bleed_allowed_for: ["background"]   # 只有 layout_design 背景对象可出血
  containment: "children fully inside parent group"
  bbox: "explicit"              # 禁止依赖 build_freeform 自动反推后再移动
  effect_bbox_allowance:        # 外扩效果必须预留，见 §6.6
    shadow: {dx_in: 0.04, dy_in: 0.04}
    glow: {uniform_in: 0.06}
    reflection: {bottom_in: 0.25}
    soft_edge: {uniform_in: 0.05}
  repair_order: ["expand_bbox", "shorten_copy", "reduce_font_above_min"]
  forbidden_repairs: ["reduce_font_below_min", "move_shape_to_arbitrary_coords", "rasterize_text"]
```

数值来源：PPTX Quality Gates 工程规范 [W35]；内边距与 autofit 混用问题 [W36]；`bodyPr` 三枚举 [W33]；效果外扩 [W07]。**这些属于几何 / 输出格式 / 可编辑性，可归 HARD**；品牌栅格可覆盖数值但须在 `brief` 中声明（WAIVER），不得静默改。

### 6.2 外溢（OVERFLOW）检测

| 检查 ID | 可计算判据 | 归属 |
|---|---|---|
| `OV-01` | 任一形状 / 文本框 `bbox` 超出 `safe_margin`（背景对象除外） | HARD |
| `OV-02` | 形状内文本实测行高 × 行数 > 形状高度 − 上下内边距 | HARD |
| `OV-03` | 文本块与页脚栏重叠（`bottom > content_bottom`） | HARD |
| `OV-04` | 表格列宽之和 ≠ 表格 bbox 宽，或换行后单元格文字溢出 | HARD |
| `OV-05` | 外扩效果（阴影 / 发光 / 映像 / 柔化）超出 `bbox + effect_bbox_allowance` | HARD |
| `OV-06` | `spAutoFit` 撑高后推挤下方对象 | HARD（由 `autofit_mode: none` 预防） |

修复顺序固定 `expand_bbox → shorten_copy → reduce_font(≥9pt)` [W35]。**汉字比拉丁文本需要更多净高度**，中英切换后必须重算，不能只按字符数估算 [W33]。

### 6.3 错位（MISALIGN）检测

| 检查 ID | 可计算判据 | 归属 |
|---|---|---|
| `MA-01` | 同一组并列形状的 `top` / `height` 不一致（autofit 模式混用） | HARD [W36] |
| `MA-02` | 元素间距 < `minimum_gap_in` | HARD [W35] |
| `MA-03` | 子对象未完整落在父组 bbox 内（containment 失败） | HARD [W35] |
| `MA-04` | 连接线端点未绑定 `cxnSp`，或端点落在目标 bbox 之外 | HARD [W05][W06] |
| `MA-05` | 并列卡片的圆角 / 线宽 / 内边距不一致 | SOFT，记入 P1 |
| `MA-06` | 元素吸附到彼此而非页面参考线，产生非栅格坐标 | SOFT，记入 P1 [W36] |

**做法**：先建参考线 / 固定容器，再让对象对齐页面基准；不要让对象互相临时吸附 [W36]。同类相聚、异类相斥——相关元素间距小、无关元素间距大 [W36]。

### 6.4 漂移（DRIFT）检测

| 检查 ID | 触发条件 | 预防 / 处置 | 归属 |
|---|---|---|---|
| `DR-01` | 目标设备缺字体，字体替换导致折行 / 字宽变化 | 字体嵌入（含 Bold 字重）或换通用字体；附 PDF 对照 [W34] | HARD（交付前校验） |
| `DR-02` | `spAutoFit` 或占位符行为随版本变化，文本「reflow」 | 统一 `autofit_mode: none`；用占位符而非独立文本框 [W34][W36] | HARD |
| `DR-03` | 旧版本打开后渐变退化为纯色、SmartArt 被打散 | 交付前确认目标版本；复杂效果做低版本渲染对照 [W34] | SOFT，写 `risks` |
| `DR-04` | `prstGeom → custGeom` 转换后填充 / 轮廓计算变化 | 顶点编辑前固定尺寸比例；转换后重跑渲染对照 [W01][W08] | SOFT |
| `DR-05` | 布尔运算未记录 `operand_order`，结果格式继承错误的首个形状 | `operand_order` 必填；导出前校验填充 / 线宽与预期一致 [W02][W23] | HARD（可编辑性 / 可复现） |
| `DR-06` | `build_freeform` 自动 bbox 反推后再移动形状 | `bbox: explicit`，生成器自己算 min/max 并显式写入 [W08] | HARD |
| `DR-07` | 图片填充未绑定 relationship，或 `rotateWithShape` 未声明 | 校验 `a:blip` relationship；显式写 `rotateWithShape` [W07][W04] | HARD |
| `DR-08` | 复杂多路径 `custGeom` 在旧客户端渲染不同 | 优先预设几何；复杂路径限制数量并做跨版本对照 [W06] | SOFT |
| `DR-09` | 布尔 / 拆笔画后文字不可编辑却仍被当作文本处理 | 保留 `source_text` 并标 `reversibility: false` [W21][W24] | HARD |
| `DR-10` | 母版 / 页面尺寸被改，整套装饰位置偏移 | 用占位符与固定三参数：页边距 / 模块间距 / 容器尺寸 [W36][W34] | SOFT |

### 6.5 修复顺序与禁止的修复方式

```yaml
geometry_repair:
  order:
    - "1. 扩 bbox / 调整容器尺寸（不动字号）"
    - "2. 缩短文案或改写为断言式短句"
    - "3. 调字号，但永远 >= min_font_pt"
  never:
    - "把文字栅格化以规避溢出 [W35]"
    - "把形状移到任意坐标『看起来不重叠就行』"
    - "用 SOFT 设计值（透明度 / 圆角 / 颜色数）阻断导出 [蓝图 §2.6]"
    - "把 autofit 在不同卡片间混用 [W36]"
```

### 6.6 `effect_bbox` 为什么必须单独算

阴影、发光、映像、柔化边缘都在**形状几何之外**产生可见像素：发光向外扩张约 0.45r、柔化边缘使轮廓内缩约 0.91r 并按 r/3 模糊、映像向下占用一段高度 [W07]。因此验收时用的是 `bbox + effect_bbox_allowance`，不是原始 bbox。贴边形状加映像是最典型的「明明没超界却出界」事故。

---

## 7. 条件化启发式卡 SHAPE-H01…H16

> 字段沿用蓝图 §2.3 的启发式 schema；句式统一为 `当…倾向…因为…除非…可替代…反例…`。**这些不是硬规则**。

```yaml
heuristics:
  - id: SHAPE-H01
    condition: "outline.relation 是结构性关系"
    tendency: "先出结构形状，再谈风格"
    because: "形状的首要职责是划分区块与层级 [W10]"
    unless: "纯叙事页可只用一个主视觉"
    alternatives: ["单焦点纯文字页"]
    counter_example: "先挑好看的六边形再往里塞内容"
    source_refs: [W10, W05]

  - id: SHAPE-H02
    condition: "页内 >= 2 个并列元素且断言有唯一关键实体"
    tendency: "只加 1 个 emphasis 圈定"
    because: "显著度来自差异，第二个强调会摊薄第一个 [W29]"
    unless: "整页本来只有 1 个元素"
    alternatives: ["字号字重层级", "箭头指向"]
    counter_example: "给三张卡片都加发光"
    source_refs: [W27, W29, W17]

  - id: SHAPE-H03
    condition: "页面文字覆盖率低且断言为并列 / 构成 / 枚举"
    tendency: "用能承载信息的容器与图标补密度"
    because: "连贯原则下纯装饰不提升理解 [W28]"
    unless: "数据页已高密度，留白本身就是层级"
    alternatives: ["拆成两页", "放大关键数字"]
    counter_example: "为填空加一组与断言无关的几何纹样"
    source_refs: [W28, W31]

  - id: SHAPE-H04
    condition: "page_role 属于 cover / section / transition / closing"
    tendency: "允许 1 个 creative 形状"
    because: "第一印象页不与论证竞争 [W28]"
    unless: "高 stakes、低专业度受众、打印交付"
    alternatives: ["SH-09 蒙版", "SH-07 纹样"]
    counter_example: "在论证链第 12 页做镂空拆笔画标题"
    source_refs: [W28, W21]

  - id: SHAPE-H05
    condition: "目标外形可由预设形状的参数化变形得到"
    tendency: "优先黄色调节控点，保留 prstGeom"
    because: "预设几何仍可原生编辑、渲染更稳 [W06][W11]"
    unless: "需要局部非对称或缺口"
    alternatives: ["GO-02 编辑顶点", "GO-05 布尔"]
    counter_example: "为做一个圆角矩形直接转自由形状"
    source_refs: [W06, W11, W12]

  - id: SHAPE-H06
    condition: "需要曲线轮廓"
    tendency: "明确写 cubicBezTo / quadBezTo，并成对校验手柄"
    because: "多段直线冒充曲线在放大后必然露馅 [W08][W01]"
    unless: "折线 / 硬边几何风格"
    alternatives: ["GO-01 弧形预设"]
    counter_example: "用 12 段直线画『流体曲线』"
    source_refs: [W01, W06, W08]

  - id: SHAPE-H07
    condition: "准备执行任何布尔运算"
    tendency: "先跑 precheck 并显式记录 operand_order"
    because: "结果格式继承首个选中形状，顺序错则颜色漂移 [W02][W23]"
    unless: "使用非破坏性的图片填充形状替代"
    alternatives: ["CR-01 + tile", "GO-01 预设变形"]
    counter_example: "全选两个图片执行『合并形状』"
    source_refs: [W02, W18, W23]

  - id: SHAPE-H08
    condition: "文字将参与布尔运算"
    tendency: "先冻结文案、保留 source_text、标 reversibility=false"
    because: "文字转形状后不可再编辑 [W21][W24]"
    unless: "改用可编辑文本 + 装饰形状"
    alternatives: ["文本填充渐变", "真镂空字体"]
    counter_example: "把还在改的标题先拆成笔画"
    source_refs: [W21, W24, W25]

  - id: SHAPE-H09
    condition: "effect_family 为 flat"
    tendency: "不开棱台 / 三维旋转 / 映像 / 发光"
    because: "混用立体度会强迫观众切换视觉维度 [W15][W32]"
    unless: "整套统一切换到 soft_depth / skeuomorphic"
    alternatives: ["留白", "细边框", "明度差"]
    counter_example: "扁平卡片里单独给一个图标加棱台"
    source_refs: [W15, W31, W32]

  - id: SHAPE-H10
    condition: "形状承载 >= 2 行文字或任何数值"
    tendency: "禁用三维旋转与棱台"
    because: "文本绘制在效果之上不随透视变换，且透视扭曲数据 [W07][W30][W17]"
    unless: "标签作为独立平面文本框放在图形外侧"
    alternatives: ["平面形状 + 独立标签"]
    counter_example: "给柱状图的柱子加等轴测旋转"
    source_refs: [W07, W17, W30]

  - id: SHAPE-H11
    condition: "同时需要三维效果与柔化边缘"
    tendency: "关闭 soft_edge"
    because: "三维效果优先，柔化边缘写了也不可见 [W03]"
    unless: "删掉三维效果后再启用柔化边缘"
    alternatives: ["只保留三维", "只保留柔化"]
    counter_example: "bevel + softEdge 同时写入并声称『边缘更柔』"
    source_refs: [W03, W07]

  - id: SHAPE-H12
    condition: "写出多个形状效果"
    tendency: "按 a:effectLst schema 顺序写 XML，不按调用顺序"
    because: "效果按文档顺序渲染，乱序可能导致文件异常 [W07]"
    unless: "单个效果"
    alternatives: ["只保留一个效果"]
    counter_example: "把 softEdge 写在 glow 之前"
    source_refs: [W07]

  - id: SHAPE-H13
    condition: "形状贴近安全边距且带外扩效果"
    tendency: "预留 effect_bbox_allowance 或把形状内移"
    because: "发光 / 映像 / 阴影在几何之外产生像素 [W07]"
    unless: "登记为 background 的出血对象"
    alternatives: ["关掉外扩效果", "内移形状"]
    counter_example: "页底图片加映像，导出后映像被裁"
    source_refs: [W07, W35]

  - id: SHAPE-H14
    condition: "布局含连接关系"
    tendency: "用 cxnSp 绑定而非绝对坐标线段"
    because: "连接符随形状移动，布局变化不断线 [W05][W06]"
    unless: "纯装饰性自由曲线"
    alternatives: ["预置连接点"]
    counter_example: "节点一移动，箭头留在原地"
    source_refs: [W05, W06]

  - id: SHAPE-H15
    condition: "同一类短文本在 >= 3 页重复"
    tendency: "用固定容器 / 占位符，autofit 设 none"
    because: "容器尺寸被内容撑开会连锁推挤，字体替换会重排 [W33][W34][W36]"
    unless: "一次性长文案"
    alternatives: ["逐页独立文本框（不推荐）"]
    counter_example: "每页新建文本框粘贴，换模板后全部错位"
    source_refs: [W33, W34, W36]

  - id: SHAPE-H16
    condition: "外部出现未见过的创意形状"
    tendency: "解析为算子序列并跑 G1–G4 四闸，失败只存反思"
    because: "技能库存可执行程序而非截图，自验证不可省 [W37]"
    unless: "已有同构本地配方且几何验收通过"
    alternatives: ["召回 top-3 同构配方重组"]
    counter_example: "把效果图存进知识库并标注『高级感形状』"
    source_refs: [W37, W35]
```

---

## 8. 质量检查标准

### 8.1 P0 硬闸（唯一允许阻断导出的五类，与蓝图 §5 / 图片专项 §8.1 一致）

| 检查项 | 形状专项判据 | 归属 |
|---|---|---|
| 许可完整 | 真实图片 / SVG 素材六字段齐全；SVG 另带 `license_family / attribution_required / trademark_risk`；缺一阻断 | HARD |
| 对比度与几何 | §6.2 的 OV-01…06、§6.3 的 MA-01…04；合成后文字 ≥4.5:1（大文本 ≥3:1）；`bbox` 显式、containment 通过、`cxnSp` 绑定 | HARD |
| 输出格式 | `a:effectLst` 按 schema 顺序；三维效果与柔化边缘互斥；`a:blip` 有有效 relationship；布尔 `precheck` 通过 | HARD |
| 可编辑与信息归属 | 中文 / 数字 / 长文案在原生矢量层；`operand_order` 已记录；文字参与布尔后保留 `source_text` 且标 `reversibility: false` | HARD |
| 数据诚实 | 3D / 棱台不用于数据编码图形；无编造 URL；生成图标注「示意」 | HARD |

**明确不属于硬闸**：阴影参数、发光磅值、圆角大小、纹样透明度、强调形状数量、创意形状数量、颜色数、页数。这些全是 SOFT 起点或启发式，写 `unless` 即可豁免。

### 8.2 P1 百分制评审（不阻断，供 Critic Panel 打分）

| 维度 | 分值 | 可计算判据 |
|---|---|---|
| 角色正确 | 20 | `shape_role × page_role` 查表命中；论证页出现 `creative` 即扣满 |
| 语义对齐 | 15 | 每个形状可回答「支撑哪个断言 / 指向哪个实体」 |
| 层级与克制 | 15 | 主 `emphasis` ≤1；第一眼唯一；效果关闭测试通过 |
| 几何安全 | 15 | OV / MA / DR 三族检查全通过；`effect_bbox` 已计入 |
| 风格一致 | 15 | 整套一个 `effect_family`、一个 `shape_style_family`；跨库图标已并排校验 |
| 创意可落地 | 10 | 算子序列完整、`precheck` 通过、`render_probe` 有结果 |
| 可追溯 | 10 | `rationale / risks / alternatives / downgrade_reason / operand_order` 完整 |

### 8.3 一票否决（整轮不通过）

1. 用 SOFT 项（阴影强度、圆角、透明度、强调数量）阻断生成；
2. 在论证 / 数据页启用创意形状且未写 `design_rationale`；
3. 布尔运算未记录 `operand_order`，或文字转形状后仍声称「文本可编辑」；
4. `bevel / 3D rotation` 与 `softEdge` 同时启用，或 `effectLst` 乱序；
5. 图片填充 `a:blip` 无 relationship，或 `stretch` 拉伸含关键主体的图；
6. 依赖 `build_freeform` 自动 bbox 后再移动形状；用低于 9pt 的字号「解决」溢出；
7. 把中文 / 数字 / 长文案烘进位图并声称「已完成」；
8. 把 C 级二手资料的效果量数字写成插件硬指标；
9. 编造 URL 或用生成图冒充实景证据。

### 8.4 检查点挂接（沿用 S0–S9，不另起流程）

| 阶段 | 形状专项检查点 |
|---|---|
| S0/S1 | `brief` 四轴与 `style.effect_family` / `shape_style_family` 是否锁定；置信度低则禁用 creative |
| S2/S3 | 每个形状能回答「支撑哪个断言」；`shape_role` 判定链已跑，冲突已写 `rationale` |
| S4/S5 | `shape_plan.yaml` 产出；`geometry_contract` 已声明；线框阶段无效果无配色 |
| S6 | 素材许可六字段 + SVG 三字段；`shape_recipe` 已通过 G1–G3；降级理由记录 |
| S7 | `operand_order` / `source_text` / `effectLst` 顺序 / `cxnSp` 绑定 / `bbox` 显式 |
| S8 | OV / MA / DR 三族全检；`effect_bbox` 计入；关闭效果测试；25% 缩略图；灰度 / 色盲模拟；跨版本渲染对照 |
| S9 | 反馈归因到 `atom_id`；新 recipe 按 G4 跨 deck 复用后才升级 L3 |

### 8.5 与 DSH 既有四段产线的挂载映射

| DSH 产线 | 挂载内容 | 来源 |
|---|---|---|
| `ppt-intake` ← S0/S1 | `shape_intent_input` 四轴、`effect_family` 锁定 | 蓝图 §4、README §6 |
| `ppt-logic` ← S2/S3 | `shape_role` 判定链、`shape_plan.yaml` 初稿 | 本文 §4 |
| `ppt-layout` ← S4/S5 | `geometry_contract`、`cxnSp`、容器与栅格 | 本文 §6 |
| `ppt-visual` ← S6/S7/S8 | `shape_recipe` 检索、效果写入、三族几何验收 | 本文 §3/§5/§8 |
| `learning_loop` ← S9（新增） | `shape_learner`、四道闸门、recipe 回灌 | 本文 §5.5 |

新增组件建议：`shape_intent / shape_recipe_kb / geometry_guard / effect_policy / shape_learner`。与图片专项的 `image_retriever / license_guard / diagram_engine` 并列，不互相覆盖。

---

## 9. 用户反馈方式（沿用七种受控 hook）

沿用图片专项 §9.1 的受控词表：**`AB_PAIR / SLIDER / LOCAL_RESWAP / KEEP_REJECT / BATCH_TOGGLE / CAPTION_EDIT / FREE_TEXT`**，不新增取值，禁止 `RATE_1_TO_10` 与不带判据的「哪张更好看？」

形状专用判据填法：

| hook | 形状场景 | 必须写明的判据 |
|---|---|---|
| `AB_PAIR` | 两种创意形状 / 有阴影 vs 无阴影 | 「哪张更支撑『交付周期缩短』这个断言」「关掉效果后哪张更清晰」 |
| `SLIDER` | 圆角、曲率、发光强度、蒙版深浅、纹样可见度 | 参数名与范围 |
| `LOCAL_RESWAP` | 只换裁切形状 / 只改顶点 / 只换图标库 | `scope`，用于归因「是几何问题还是风格问题」 |
| `KEEP_REJECT` | 创意形状保留 / 剔除 | `reason_tag`（抢眼 / 读不懂 / 与主题无关） |
| `BATCH_TOGGLE` | 整套阴影 / 装饰 / 立体开关 | `apply_to: deck` |
| `CAPTION_EDIT` | 镂空字 / 拆分笔画 / 气泡文案 | `sync_to: assertion`，需回写 `outline.yaml` |
| `FREE_TEXT` | 无法归类的意见 | **必须蒸馏成 because + unless 才入库**，否则只存 L1 反思 |

`feedback_log` 沿用图片专项 §9.2 契约，额外带 `shape_role / recipe_id / failed_atom_ids`。回灌规则：仅跨 deck 且高一致率的信号才升级为 L3 技能；单次偏好永不自动升级为 HARD_GATE [图片专项 §9.3][W37]。

---

## 10. 常见反模式（形状专项 SHAPE-A01…A18，与蓝图 §6、IMG-A 并列）

| ID | 反模式 | 为什么错 | 正确做法 |
|---|---|---|---|
| `SHAPE-A01` | 一页放多个主强调形状 | 差异被摊平，全部失效 [W29] | 一个主强调，其余靠字号字重 [W17] |
| `SHAPE-A02` | 在论证链中间页做镂空 / 拆笔画 | 诱惑性细节抢走断言注意力 [W28] | 移到 cover / section / transition |
| `SHAPE-A03` | 把阴影当质感批量添加 | 关闭测试不通过即装饰，页面发灰 [W16] | 只给需要表达层级的卡片加 |
| `SHAPE-A04` | 含正文的形状启用三维旋转 / 棱台 | 文字不随透视变换、透视扭曲数据 [W07][W30] | 标签外置为独立平面文本 |
| `SHAPE-A05` | 整套混用 flat / soft_depth / skeuomorphic | 强迫观众切换视觉维度 [W15][W32] | deck 级锁定一个 `effect_family` |
| `SHAPE-A06` | `bevel` 与 `softEdge` 同时写入 | 三维优先，柔化边缘不可见 [W03] | 二选一 |
| `SHAPE-A07` | `a:effectLst` 按调用顺序写 | schema 顺序固定，乱序影响渲染 [W07] | 按 blur→…→softEdge 写入 |
| `SHAPE-A08` | 布尔运算不记 `operand_order` | 结果格式继承首个形状，颜色漂移 [W02] | 必填并在导出前校验 |
| `SHAPE-A09` | 文字转形状后仍当作可编辑文本处理 | 破坏性运算不可逆 [W21][W24] | 保留 `source_text` 并标 `reversibility: false` |
| `SHAPE-A10` | 用 `stretch` 填充人像 / 含主体图片 | 比例失配导致拉伸变形 [W04][W26] | `tile` + 对齐 / 偏移，或用相交 |
| `SHAPE-A11` | 图片填充不绑定 relationship | PowerPoint 报告文件损坏 [W07] | 校验 `a:blip` 关系 |
| `SHAPE-A12` | 依赖 `build_freeform` 自动 bbox 后再移动 | 包围盒由顶点 min/max 反推，二次移动必漂移 [W08] | `bbox: explicit` |
| `SHAPE-A13` | 并列卡片混用不同 autofit 模式 | 高度不等、面板错位 [W36] | 整组统一 `autofit_mode` |
| `SHAPE-A14` | 用低于 9pt 的字号「解决」溢出 | 可读性不可恢复 [W35] | 先扩 bbox → 缩文案 → 再调字号 |
| `SHAPE-A15` | 创意形状贴边出血却未登记为 background | 只有背景对象可 full bleed [W35] | 登记或内移到安全边距 |
| `SHAPE-A16` | 每页必加形状 / 加纹样填空 | 连贯原则下纯装饰不提升理解 [W28] | 只在能承载信息或第一印象页添加 |
| `SHAPE-A17` | 用「山峰=增长」式陈词隐喻形状 | 语义断裂，与图片专项 `banned_cliché` 同源 | 换成可验证实体或结构性图形 |
| `SHAPE-A18` | 把教程效果图直接存进知识库当 recipe | 不是可执行算子，无法复现 [W37] | 解析成 op_sequence + 几何契约并跑 G1–G4 |

---

## 11. 并入既有知识库的挂载清单与验收

| 挂载点 | 内容 | 验收判据 |
|---|---|---|
| 黄色知识库（按前缀整块并入） | `W01–W38` / `SH-01…10` / `FX-01…06` / `GO-01…09` / `CR-01…08` / `SHAPE-H01…16` / `SHAPE-A01…18` | ID 无冲突，`SH / FX / GO / CR` 卡九维字段齐全且 YAML 可解析 |
| `shape_plan.yaml` | §4.6 契约 | 每页有 `shape_role / linked_assertion_entity / rationale / alternatives / risks` |
| `shape_recipe.yaml` | §5.6 契约 | 有 `ops / precheck / operand_order / acceptance / non_transferable` |
| `geometry_contract.yaml` | §6.1 契约 | OV / MA / DR 三族检查可执行，`repair_order` 未被绕过 |
| `feedback_log.yaml` | §9 | `shape_role / recipe_id / failed_atom_ids` 齐全，hook 在受控词表内 |
| 组件 | `shape_intent / shape_recipe_kb / geometry_guard / effect_policy / shape_learner` | 与 `image_retriever / diagram_engine` 并列，不覆盖 |

**行为验收六条**（在干净会话里闭卷验证，不加载本文件全文）：

1. 给一份「投资人 60 页技术细节」大纲，插件应主动把创意形状移到封面 / 章节页，并在数据页只给一个强调形状；
2. 给一份「内容稀薄但断言为三项并列」的页，插件应生成能承载信息的容器 + 图标，而不是几何纹样填空；
3. 给一份含「镂空标题」要求的**数据页**，插件应提出分拆方案而非照做；
4. 让插件生成一个 `bevel + softEdge` 的形状，它应主动关闭柔化边缘并说明原因；
5. 让插件执行文字拆笔画，它应主动保留 `source_text` 并声明不可编辑；
6. 让插件把 `build_freeform` 形状移到新位置，它应显式重算 bbox 而不是只改 `left/top`。

---

## 附录 A：本轮新增来源清单（W01–W38）

> 分级：**A** = 同行评议论文 / 标准 / 官方技术文档；**B** = 有署名的方法论文章、开源工程文档、厂商官方文档、正式教材；**C** = 教程、社区解读、二手汇编。C 级效果量数字一律只取方向性结论。

| ID | 级别 | 来源 | 用于支撑 |
|---|---|---|---|
| W01 | A | Microsoft Support《绘制或编辑任意多边形形状》https://support.microsoft.com/zh-cn/office/graphics-visuals/draw-or-edit-a-freeform-shape ；超星《5.2.2 编辑图形》https://mooc1.chaoxing.com/mooc-ans/ztnodedetailcontroller/visitnodedetail?courseId=257209319&knowledgeId=1066984635 ；ppt-design《如何在 PowerPoint 中编辑形状点》https://ppt-design.com/zh/blog/how-to-edit-shape-points-in-powerpoint | 编辑顶点三类型、Ctrl/Shift/Alt、开放/闭合路径、任意多边形直线+曲线混合、转换后填充变化 |
| W02 | A | Microsoft Support《通过组合和合并形状来绘制图片》https://support.microsoft.com/zh-cn/topic/2c9ce121-7b28-46ed-aec9-eae20cdddb15 | 合并形状五选项、选择顺序影响结果、黑色编辑点与白色方形改变曲度 |
| W03 | A | Microsoft Support《向形状或文本框添加填充或效果》https://support.microsoft.com/zh-cn/office/28d8dc7f-5bc2-4f83-bb07-615f84ca77d1 | 六类效果入口、**三维效果优先于柔化边缘**、各效果的删除路径 |
| W04 | A | Microsoft Support《设置对象格式（填充窗格）》https://support.microsoft.com/zh-cn/office/%E8%AE%BE%E7%BD%AE%E5%AF%B9%E8%B1%A1%E6%A0%BC%E5%BC%8F-%E5%A1%AB%E5%85%85%E7%AA%97%E6%A0%BC-1e3b0937-259b-4c93-a6d1-39da5e59a73b | 图片/纹理填充 stretch vs tile、偏移/缩放/对齐/镜像/透明度/随形状旋转、图案填充前后景色 |
| W05 | A | Microsoft PowerPoint 官方博客《如何在 PowerPoint 中创建流程图》https://powerpoint.cloud.microsoft/create/zh-hans/blog/how-to-create-a-flowchart-in-powerpoint/ | 标准符号语义、连接符随形状移动、对齐均匀分布、检查交叉线 |
| W06 | B | OOXML / ECMA-376 解读：`a:custGeom (Custom Geometry)` https://ooxml.org/drawingml/a-custgeom | 路径命令、guide 公式、adjustment handles、cxnSp 连接点、跨版本渲染差异、性能建议 |
| W07 | B | `a:effectLst` OOXML 文档 https://ooxml.org/drawingml/a-effectlst ；C-Rex effectLst 标准节选 http://c-rex.net/samples/ooxml/e1/Part4/OOXML_P4_DOCX_effectLst_topic_ID0EZ1UMB.html ；PptxGenJS Shapes API https://neomaverwaltung.github.io/PptxGenJS/api-shapes.html ；OpenPresentation Shape effects https://www.openpresentation.org/docs/reference/shape-effects | schema 顺序、EMU 单位、效果渲染次序、文本在效果之上、a:blip 无 relationship 会损坏文件、发光/柔化边缘外扩量 |
| W08 | A/B | python-pptx《Freeform Shapes》设计文档 https://python-pptx.readthedocs.io/en/stable/dev/analysis/shp-freeform.html | `build_freeform` 仅 moveTo/lineTo/close、包围盒由 min/max 反推、闭合规则、预设 adjustment points |
| W09 | B | pptx.gallery《Shapes》https://www.pptx.gallery/shapes | 187 预设几何的九类清单、SVG path、图片形状遮罩 |
| W10 | B | 清华大学出版社《形状创变》章节 PDF http://www.tup.tsinghua.edu.cn/upload/books/yz/099080-01.pdf | 8 大类 161 种形状、分区/层级/引导视线/创意四职责、黄色控制点、教材学习目标 |
| W11 | C | 6k6k《PPT绘制形状：从入门到精通》https://www.6k6k.cn/articles/58480.html ；今日头条《PPT中那些怪异的形状是怎么做的》https://m.toutiao.com/zixun/7489113841387210762/ ；Microsoft Office Tutorials 绘图对象符号表 http://howtomicrosoftofficetutorials.blogspot.com/2018/10/symbols-used-in-drawing-object.html | 白色缩放 / 黄色菱形 / 绿色旋转 / 黑色顶点 + 白色控杆的四类区分、顶点类型、闭合路径 |
| W12 | C | Worktile《ppt弧形怎么调整弧度》https://worktile.com/insights/i9w67d1f9vhirytf9iuuxg4g | 黄色控点与缩放点区别、先定比例→调参→再拉伸旋转的操作顺序、组合后控点丢失 |
| W13 | B/C | 超星《技巧12 图形的多种形状效果设置》https://mooc1.chaoxing.com/mooc-ans/ztnodedetailcontroller/visitnodedetail?courseId=205722586&knowledgeId=179490545 ；澎湃新闻《直击PPT设计的5个痛点》https://www.thepaper.cn/newsDetail_forward_3473409 | 阴影/映像（透明度大小模糊距离）/发光（颜色大小透明度）/柔化边缘/棱台（深度材料照明角度）参数族；C 级数值只作起点 |
| W14 | C | 万盛学电脑网《PowerPoint 巧做 3D 教材》https://twcomputer.wsxdn.com/officesoftware/powerpointtutorial/pptadvancedtutoria/201510/115642.html | 三维旋转预设、深度 0–72pt、视角、光源、材料、三维颜色；C 级只作方向性 |
| W15 | B/C | pptfans《PPT设计小思维10：做ppt时，如何正确地使用元素特效？》https://www.pptfans.cn/439029.html | 风格匹配原则、扁平风格避免棱台阴影、同类元素效果一致、没有万能效果 |
| W16 | B/C | 二狗PPT《ppt阴影效果：唯一正当的作用是表达层级》https://www.2dogppt.com/blog/ppt-shadow-hierarchy-usage | 阴影三类可用 / 三条规则 / 四个不该用场合 / 关闭阴影测试；C 级参数只作起点 |
| W17 | B/C | 二狗PPT《PPT文字效果：四种效果各有各的活》https://www.2dogppt.com/blog/ppt-text-effects-usage-guide | 效果只用于短文本且程度低、层级靠字号字重、不能用效果救小字、版式对比度替代效果 |
| W18 | B/C | iSlide《做PPT设计的神技巧–布尔运算》https://www.islide.cc/blog/78 | 五运算定义、至少一个形状、全是图片不可用、取消组合、Ctrl+G 与布尔组合区别、笔画相连字体难拆 |
| W19 | B/C | iSlide《详述PPT中布尔运算的运用技巧》https://www.islide.cc/blog/3 | 选择顺序影响结果、拆字、笔画虚化的边缘处理 |
| W20 | B | 内蒙古中小学智慧教育平台《PPT布尔运算到底有多好用？》https://basic.nmg.smartedu.cn/studio/index.php?r=studio/post/view&sid=749&id=15631 | 五运算简明定义、拆笔画、图片填充文字、镂空字的操作顺序 |
| W21 | C | PPT世界《列举一个PPT中最强大的功能，那么非布尔运算莫属》https://www.pptx.cn/281636.html | 图片填充文字、镂空文字、文字转矢量、渐隐数字、纹理与字义关联 |
| W22 | C | 站酷《学会布尔运算，ppt小白也能变大神》https://m.zcool.com.cn/article/ZMTA5NTA3Mg==.html | 图片异形、多形状与图片相交、丝带与文字穿插、海报拆笔画案例 |
| W23 | C | 语雀《PPT布尔运算详解》https://www.yuque.com/mmdedw/ei1ku0/1650332881137 | 五运算逻辑、格式继承首个选中、线条/组合图形不能布尔、宋体笔画粘连少、拆笔画做转场 |
| W24 | C | 微信公众号《把文字转成矢量形状，任意变形》https://mp.weixin.qq.com/s?__biz=MzI0MzEzMjQ5NQ==&mid=2650101030&idx=1&sn=7b49045a3b87d1274de0b64278596657 | 剪除法转形状、转换后不可编辑文字、可编辑顶点、一次只转一个文本框 |
| W25 | C | Worktile《ppt如何将文字拆分成笔画》https://worktile.com/insights/e6dk6v5biuyrczgow6nxnr0u | 字体未做笔画语义标注、EMF 取消组合两次、常只能得到一字一形、编辑顶点手动拆、SVG 路径方案 |
| W26 | C | 10100《奇形怪状的图片都是如何做出来的》https://www.10100.com/article/9312571 ；pptwiki《如何用图片或纹理填充PPT形状》https://www.pptwiki.com/1545620.html | 异形图片三法精度递增、stretch 变形、平铺偏移、半透明色块保文字、画布外隐藏技巧 |
| W27 | A | Schneider, Beege, Nebel & Rey, *A meta-analysis of how signaling affects learning with media*, Educational Research Review https://www.sciencedirect.com/science/article/abs/pii/S1747938X17300581 | 103 研究 N=12201；保持 g+=0.53、迁移 g+=0.33；认知负荷显著下降；先验知识非显著调节 |
| W28 | A/B | Sweller, van Merriënboer & Paas (2019) *Cognitive Architecture and Instructional Design: 20 Years Later*, EPR https://link.springer.com/article/10.1007/s10648-019-09465-5 ；*Does cognitive load moderate the seductive details effect?* https://sciencedirect.com/science/article/pii/S0747563210001263 ；*Cognitive load in multimedia learning environments: A systematic review* https://www.sciencedirect.com/science/article/abs/pii/S036013151930171X ；梅耶十原则中文讲义 https://al.xgjy.cn/index.php?id=775450&r=space/person/post/view&sid=5afa2a1e0fd3468c8b15f47c0077a15c | 内在/外在负荷、诱惑性细节、连贯原则、信号原则、认知负荷系统综述 |
| W29 | A/B | TU Graz《Pre-Attentive Processing》课程综述 PDF https://courses.isds.tugraz.at/ivis/surveys/ss2010/g2-survey-preatt.pdf ；Wolfe & Horowitz 引导属性分级、Ware 四类、Treisman & Gelade (1980) FIT；视觉权重综述 https://theconceptlibrary.com/concept/visual-weight | 四强引导属性、四类预注意属性、显著度取决于与周围的差异、视觉权重表、Arnheim 平衡 |
| W30 | A | *A comparison of the effects of data–ink ratio on performance with dynamic displays* https://www.sciencedirect.com/science/article/abs/pii/S0169814102000744 | Tufte data-ink / chartjunk / lie factor、Cleveland 图形指定符层级、三维透视扭曲一维数据 |
| W31 | A/B | 学位论文《不同风格图标的认知工效及影响因素》https://www.scholarmate.com/S/FvR3rB | 拟物图标认知负荷更高、扁平搜索工效更优、抽象水平/浅底深图/图标数量/文字标签四因素 |
| W32 | B/C | TrueSight《拒绝装饰性堆砌：构建商业演示的"视觉语义系统"》https://tsight.io/articles/19694489 | 风格适用性矩阵、混用 3D/线稿/写实照片造成认知切换、信息点→视觉意向→风格筛选 |
| W33 | B | humanpen《中英双语 PowerPoint 幻灯片翻译与文本框防溢出排版指南》https://humanpen.net/zh-CN/blog/translate-pptx-slides-chinese-english-without-overflow | ISO/IEC 29500-1 `bodyPr` 三枚举、`MSO_AUTO_SIZE` 对应、汉字需更多净高度、省略即默认关闭自适应 |
| W34 | B/C | Microsoft Learn Q&A《Powerpoint slide formatting issues on different PCs》https://learn.microsoft.com/en-us/answers/questions/5782031/powerpoint-slide-formatting-issues-on-different-pcs ；二狗PPT《ppt打开后排版乱了：四个原因》https://www.2dogppt.com/blog/ppt-layout-broken-troubleshooting | 字体替换、AutoFit/占位符 reflow、字体嵌入（含 Bold）、Keep source formatting、PDF 对照、渐变退化/SmartArt 打散 |
| W35 | B/C | GitCode《PPTX Quality Gates 质量门禁实战》https://blog.gitcode.com/8fc95ced755325e313a1b9e5c5a9566e.html | safe_margin 0.5 / content_bottom 6.7 / footer_top 6.85 / minimum_gap 0.12（英寸，13.333×7.5）、9pt 下限、修复顺序、containment、列宽和、仅背景可 full bleed、原生可编辑性 |
| W36 | B/C | iSlide《内容复杂的PPT，怎么排版更直观》https://www.islide.cc/blog/79 ；ppt-design《PowerPoint 形状文本适配与换行：完整指南》https://ppt-design.com/zh/blog/powerpoint-shape-text-fitting-wrapping-complete-guide ；Worktile《ppt在自动排版中怎么才能不乱变》https://worktile.com/insights/hr8yi260051vr9u24hwf9b4o ；万盛《PPT 版面设计核心：工作区域与辅助线》https://twcomputer.wsxdn.com/officesoftware/powerpointtutorial/pptadvancedtutoria/201510/115768.html | 页边距/形状内边距/元素间距、内边距默认 0.1/0.05in、autofit 混用致面板不齐、占位符与固定容器、安全区 0.5–0.8in、参考线与栅格 |
| W37 | B | Voyager arXiv:2305.16291；Reflexion arXiv:2303.11366；Self-Refine arXiv:2303.17651；腾讯云《AI Agent 自我进化实战》https://cloud.tencent.com/developer/article/2732197 ；traeai《技能库与终身学习：Voyager》https://learn.traeai.com/t/ai-engineering/phases/14-agent-engineering/10-skill-libraries-voyager.html | 具名可检索可执行技能、描述嵌入、组合性、自验证、自动课程、失败反思、消融结论（数字不跨场景外推） |
| W38 | A/B/C | Lucide 官方许可页 https://lucide.dev/license ；SVGPortal 八库许可表 https://svgportal.com/ ；Star Icons THIRD-PARTY-NOTICES https://github.com/stef4678/star-icons/blob/HEAD/THIRD-PARTY-NOTICES.md ；Iconoop《Icon sets compared》https://iconoop.com/icon-sets.html ；图标许可对照 http://iconsdb.app/blog/icon-licenses-explained | ISC/MIT/Apache-2.0/CC0/CC-BY/CC-BY-SA/GPL/NC 归属要求、商标风险、图标集三轴不可混用 |

---

## 附录 B：与既有文件的关系

| 文件 | 关系 |
|---|---|
| `dsh-ppt-plugin-expert-mindset-blueprint.md`（770 行） | 上游总纲。本文件沿用其 L0–L4 决策栈、HARD/SOFT/WAIVER、S0–S9 流程、反模式 #1–#15 与 S01–S38 来源 |
| `dsh-ppt-image-element-kb.md`（1263 行） | 并列的姊妹增补。沿用其七维卡 schema、七种 `feedback_hook` 受控词表、许可六字段、对比度与几何硬闸、`banned_cliché`、`focal_point` 归一化、`text_safe_area` |
| `dsh-ppt-thinking-prompt-pack.md` / `README.md` | 分发与内化链路。本文件作为新的知识源，按 P-00 / P-01 的摄入分片流程并入；README §1 登记本文件 |
| `dsh-ppt-runtime-system-prompt.md` | 运行时不注入本文件全文；只注入 `SHAPE-H01/H02/H03/H04/H07/H08/H10/H12/H13/H16` 十张卡的倾向句，其余按 `atom_id` 检索 |

**维护约定**：改形状规则以本文件为准，不回写 BLUEPRINT 或图片专项；改提示词仍以主包为准。所有新形状 recipe 必须通过 §5.5 四闸与 §8.1 五类硬闸才准入库。
