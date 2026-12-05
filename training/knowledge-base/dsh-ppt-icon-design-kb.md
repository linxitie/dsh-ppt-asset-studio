# 图标设计与应用专项知识库增补（DSH PPT 插件 / Icon Design KB v1.0）

> 检索日期：2026-12-05　|　性质：`dsh-ppt-plugin-expert-mindset-blueprint.md` 的**第四份增量知识条目**，与图片、形状、文字三份专项并列，不改动任何原文
> 目标：把「图标」从"找几个小图装饰一下"变成插件**可查询、可判定、可生成、可验收、可回灌**的规则与知识卡；重点解决**是否需要图标 / 图标承担什么角色 / 用什么风格与处理 / 怎么排布**，以及**矢量图不美观（几何堆砌、多纯色）**这一具体缺陷
> 本文件同时兼容两套运行时约定：工作区分发体系（BLUEPRINT + README）与 `D:\素材生成插件\ppt-design-kb\AGENTS.md` v4.0 常驻上下文

---

## 0. 使用约定：这份增补怎么并入既有知识库

### 0.1 编号隔离（防止与已有 ID 撞号）

| 前缀 | 含义 | 数量 | 与既有编号的关系 |
|---|---|---|---|
| `I01`–`I54` | 本轮新增来源 | 54 | 独立前缀；蓝图 `S01–S38`、图片 `V01–V28`、形状 `W01–W38`、文字 `T01–T74` 保持原样，引用写作 `[I08][W29]` |
| `IG-01`–`IG-08` | 图标风格族卡 | 8 | 写入 `icon_plan.yaml.icon_family`；与图片专项 `IM-01…05`（展示素材）**不是同一命名空间**，`IG` 只表示 Icon Group |
| `IP-01`–`IP-10` | 图标处理卡（轮廓 / 背景 / 阴影 / 局部变色 / 归一化等） | 10 | 写入 `icon_plan.yaml.processing[]` |
| `IU-01`–`IU-12` | 图标用途与排布卡 | 12 | 写入 `icon_plan.yaml.usage` |
| `IX-01`–`IX-08` | 图标组合与创意卡 | 8 | 写入 `icon_recipe.yaml.combo_id` |
| `ICON-H01`–`H18` | 条件化启发式卡 | 18 | 沿用 `IMG-Hxx` / `SHAPE-Hxx` / `TYPE-Hxx` 字段 schema |
| `ICON-A01`–`A18` | 图标专项反模式 | 18 | 与蓝图 §6 的 15 条、`IMG-A01…15`、`SHAPE-A01…18`、`TYPE-A01…18` 并列，不覆盖 |
| `IQ-OV / MS / DR / FT / EN / AQ / PQ` | 七族质量校验项（族内编号，合计 77 项） | 77 | 新增质检命名空间，映射到 `AuditReport.gates[]` |

合并方式：**按 ID 前缀整块并入知识库**，不做摘要式改写。摘要会丢掉 `unless` 与 `counter_example`，而这两项正是判断力的载体。

### 0.2 双体系兼容（与文字专项 §0.2 同一口径）

| 约定项 | BLUEPRINT / 图片 / 形状 / 文字专项 | `AGENTS.md` v4.0 运行时 | 本文件的处理 |
|---|---|---|---|
| 决策顺序 | L0 合规可读 → L1 信息结构 → L2 视觉秩序 → L3 叙事节奏 → L4 风格创意 | S0 提示词解析 → S1 场景/风格 → S3 视觉规格 → S4 Plan → S5 单页成稿 | 图标审美判断一律在 L0/L1 通过之后生效；S3 只从 theme token 读图标风格/色板/尺寸阶梯 |
| 约束分级 | HARD_GATE / SOFT_GATE / WAIVER（仅五类可计算项属 HARD） | `HARD-01…10` + `auto / semi / false` | 本文件所有数值（尺寸、间距、线宽、透明度、图标数量上限）**默认 SOFT 起点**；若部署启用 AGENTS.md，则 `HARD-03`（可编辑优先）、`HARD-06`（单一主题源）、`HARD-07`（可读性与对比度）为该部署硬闸，**本文件不覆盖** |
| 能力诚实 | `rationale / risks / alternatives / downgrade_reason` | `capability_level` + 防虚报闸门 `GAT-C` | 每张卡**必填 `capability_level`**，取值见 §0.3 |
| 数值来源 | `params [SOFT]` | 数值读 `decision-tables.json`，不凭记忆写 pt / 英寸 / HEX | 卡片里的 px / pt / % 一律标 `[SOFT]` 并注明「运行时以 `decision-tables.json` 为准」 |
| 检索纪律 | 按 `atom_id` 局部检索 | `kb_query` 一次 3–6 块，命中即引用 ID 与出处 | §4.4 触发词表；§11 检索链每次最多召回 6 块 |
| 输出契约 | `slides.yaml` / `assets.yaml` | `DesignSpec / Plan / PageSpec / AuditReport` | §4.2 `icon_brief.yaml` 可平铺进 `DesignSpec.icon_layer` 与 `PageSpec.elements[].icon_style` |
| 几何常量 | `geometry_contract.yaml` | 16:9 默认 13.333 × 7.5 英寸；安全区 x 0.8–12.53 / y 1.25–6.6；栏距 ≥0.3″；底部留白 ≥0.3″ | §9.7 直接采用该坐标口径 |
| 冲突处理 | 需求矛盾时提分拆方案 | 报 `CNF-xx`，不得靠出现顺序取后者 | §4.5 复用 `CNF-xx`，前缀用 `CNF-I` |
| 反馈回流 | 七种受控 hook、跨 deck 才升 L3 | 按元素归档到对应分册，版本号 +1 | §12 同时满足两者 |

**一句口径**：本文件提供判断依据与算子序列，不是新的硬规则集；凡与常驻上下文冲突，以常驻上下文为准。

### 0.3 能力开关映射（必须原样遵守，不许「假装会」）

| 能力级 | 图标专项涉及的操作 | 前置条件 / 验收 | 既有 ID |
|---|---|---|---|
| `auto` | 从白名单图标库取 SVG 并插入；统一尺寸/对齐/间距；单色换色（SVG 图形填充）；透明 PNG 插入；图标+文字排布（表格/纵向/环绕/散乱）；Isotype 行重复（整数单位）；图标云（文本框级） | 直接做，走 §9 质检 | — |
| `semi` | SVG「转换为形状」后逐部分改色（局部变色）；描边/轮廓与阴影/发光；三维透视图标墙；PNG 反白（亮度 ±100%）；图标布尔/裁切；自绘矢量图标与矢量插画 | 需逐部分验收 + 重新分组；布尔需 SVG `clipPath` 等价或预生成路径；自绘矢量需过 §5.4 pre-flight | `CAP-S01` / `CAP-S02` / `CAP-S05` |
| `false` | **真实品牌 Logo 与商标素材**；**从零生成品牌级图标系统**；把外部矢量素材冒充为自绘成果 | **禁止自动实现**，只输出「规格 + 关键词 + 授权要求」人工清单 | `CAP-F04` / `CAP-F05` |

> 与文字专项一致：教程里"拆图标换色""双色图标"类操作在本插件属 `semi`，必须逐部分验收并**重新分组**（否则后续移动会错位，见 §9.3）；品牌 Logo 类素材按 `CAP-F04` 处理，插件不得声称已获取授权素材。

### 0.4 卡片 schema：九维 + 必填能力维 + 图标专用两维

```yaml
card_schema:
  fixed_nine_dims: ["purpose", "pairing", "scenes", "effect", "choose_when", "layout_rules", "feedback_hook", "typical_use", "safety"]
  required_dim: "capability_level: \"auto\" | \"semi\" | \"false\""
  icon_extension:
    icon_system: "该卡依赖的图标系统属性：grid / keyline / stroke / corner / palette / license_class（可选）"
    vector_quality: "若涉及自绘矢量，指向 §5 的质量判据编号（可选）"
  attached_fields: ["params_SOFT", "gate", "unless", "source_refs"]
  parser_note: "capability_level 必须是字符串；缺失时按 semi 处理并写告警，不得默认 auto"
  numeric_policy: "所有 px / pt / % / 数量上限标 SOFT，运行时以 decision-tables.json 为准"
```

`feedback_hook` 沿用七种受控词表 `AB_PAIR / SLIDER / LOCAL_RESWAP / KEEP_REJECT / BATCH_TOGGLE / CAPTION_EDIT / FREE_TEXT`，不新增取值。

### 0.5 硬规则入库闸门（继承蓝图 §2.3）

任何形如「必须 / 禁止 / 不超过 N」的图标规则，入库前必须能填满：

```
id / condition / tendency / because / unless(≥1) / alternatives(≥1) /
counter_example / source_refs / confidence / evidence_level / last_validated
```

写不出 `because`（机理）或找不到 `unless`（边界）的，标记 `deprecated_hard_rule`。**唯一例外**是 §10.2 的五类可计算项。

### 0.6 来源分级

沿用蓝图口径：**A** = 同行评议论文 / 标准 / 官方技术文档；**B** = 有署名的方法论文章、开源工程文档、厂商官方文档、正式教材；**C** = 教程、社区解读、二手汇编。**C 级与 B/C 级中文资料里的效果量数字（各类 px、透明度、"提升 X%"）一律只取方向性结论，不写成插件指标，并注明「以原始文献为准」**。完整清单见附录 A。

---

## 1. 资料综述：本轮新增的核心观点、判断依据与可迁移原则

### 1.1 图标的信息价值：先问「它能不能被无文字理解」

| 核心观点 | 判断依据 | 可迁移原则（可直接写卡） |
|---|---|---|
| 图形符号的国际标准把**"无补充文本也能被正确理解"**设为设计目标；只有做不到时才配补充文本。也就是说「要不要加文字标签」不是审美问题，而是可测量的达标问题 | ISO 9186-1:2014 摘要与中文标准说明 [I01][I02]；9186-3 另测"符号与指称关联"用于评估一套符号的区分度与一致性 [I03] | `icon_role` 判定先做**可理解性自评**：若该图标在目标受众中不配文字也能懂 → 可无标签；否则**必须配标签**。这是 `IU-*` 卡里 `label_required` 字段的来源 [I01][I02][I03] |
| 纯图形标签在真实测试中常常失败：欧盟安全气囊标签研究里，纯图形变体在 5 秒观看下正确理解率仅 4.7%、30 秒后 27.3% | 欧盟委员会 TRL 报告（按 ISO 9186-1 方法）[I04] | **禁止把关键信息只交给图标承载**；任何涉及安全、金额、合规、结论的图标必须配文字 [I04] |
| **装饰图标与文本的相关性决定它是增益还是负担**：低相关时认知负荷高于纯文本（产生冗余效应），高相关时满意度与成绩最好；相关性越高学习效果越好 | Li, Li & Wang (2021)，120 名大学生四组对照（纯文本 / 低 / 中 / 高相关）[I05] | 图标与文本的**相关性是首要判据**；低相关不如不加。写入 `ICON-H01`，并作为 `IQ-PQ` 适当性检查的第一项 [I05] |
| 图标可作为**信号**（signaling）帮助学习，但信号在先验知识少、显示复杂、且**节制使用**时最有效；信号元分析还指出映射需求多、视觉搜索高的材料更受益，且视觉信号比话语信号更显著 | Mayer 综述（24/28 比较，中位效应 0.41；103 研究元分析）[I06]；Signaling text-picture relations 元分析 [I07] | 图标作为强调/映射信号时**一页只给一个主信号**；复杂页优先用图标做"对应关系提示"（哪段文字对应哪个图形）[I06][I07] |
| **空间邻近**比什么都重要：文字与对应图形靠近时效果大幅提升（图例/图注分离会造成额外加工与来回扫视） | Mayer 综述（22/22 比较，中位效应 1.10）[I06] | 图标与它标注的文字必须**紧邻**；禁止把图标放页边、把解释放另一栏再让观众自己配对 [I06] |

### 1.2 图标系统靠数学一致性，而不是「感觉差不多」

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 官方图标规范给出完整数值体系：基准 24dp（另有 20/40/48dp 光学尺寸）；内容限制在 **20dp live area**，四周 2dp padding，**任何部分不得越出 trim area**；关键线为方 18dp、圆 ⌀20dp、竖矩形 20×16、横矩形 16×20；默认角半径 2dp，描边推荐 2dp / weight 400；**像素对齐（坐标取整）** | Material Design 3 图标设计页 [I08]；Material system icons [I09] | `IQ-OV` 的图标外溢判据直接采用 live area / trim area 概念；`IG-*` 卡的 `icon_system` 字段按 keyline 填 [I08][I09] |
| 描边、端点、连接、圆角必须**成套统一**：线性图标先定线宽（1.5 或 2px）、端点（圆/平）、转角（圆/斜），再画图形；同一套不得混用 cap 与 join | PixelCake 图标规范两篇 [I13][I14]；SkillMD 图标系统 [I15]；TrueSight 工业级协议（cap 统一 round 或 butt，**严禁混用**；join 统一 round）[I17] | 一套 deck 只允许一个 `icon_system`；跨库混用需并排校验线宽/圆角/端点三轴并写 `design_rationale` [I13][I15][I17] |
| **不要把大图标直接缩到小尺寸**：16px 糊掉多半是密度没重画；官方为 20/24/40/48 各出母版；小尺寸要减细节、相对加粗 | PixelCake [I13][I14]；SkillMD（"don't just `scale()` a 24px icon down to 16px — it goes muddy"）[I15] | 图标缩放超过 1 个尺寸阶梯时必须换母版或简化，不得直接缩放 [I13][I15] |
| **光学对齐 ≠ 几何居中**：播放键、箭头、定位针按包围盒居中后看起来会偏，需按视觉重心微调；圆与方同尺寸时视觉重量不同 | PixelCake [I13]；SkillMD（三角形需向右微调约 1px）[I15] | `IQ-MS` 增加 `optical_center` 检查；规则化图标按 keyline 归一，异形图标允许光学补偿 [I13][I15] |
| 尺寸阶梯应成体系（16/20/24/32/40/48），并各自定义 live area、线宽、圆角 | SkillMD 尺寸表（16→live 14/stroke 1.5/corner 1；20→18/1.5/1.5；24→20/2/2；40→34/2.5/3；48→40/3/4）[I15] | 数值写入 `params [SOFT]`，运行时读 `decision-tables.json`；**同一页内图标尺寸只能取自同一阶梯** [I15] |

### 1.3 风格体系与状态约定：选一种并坚持

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 主流风格五选一：线性（outline，默认/未激活）、面性（filled，选中/激活/强调）、双色（duotone，同色两档透明度或两个 token）、多色（two-tone，仅用于有含义处）、描边+填充配对；**同一语境不得混用** | SkillMD [I15]；LobeHub Icon Systems [I16] | `IG-01…05` 按此建卡；`icon_style_family` 在 S3 锁定，逐页不得覆盖 [I15][I16] |
| 通用约定：**outline = 未激活，filled = 激活/选中**；这套约定是"学来的、普遍的"，不要自己发明新的可供性 | SkillMD [I15] | 状态类图标（当前步骤/已选/未选）按此约定执行；插件不得自造相反约定 [I15] |
| PPT 语境下的四类切分：**面性圆角 / 面性直角 / 线性圆角 / 线性直角**；直角更商业专业（金融咨询常用），圆角更亲和人性化；面性 vs 线性主要看识别度；**一份文档只可出现一种类型** | iSlide 视觉高级感 [I30] | `IG-01/02/03` 的 `choose_when` 按行业属性分流；混用即 `ICON-A` 反模式 [I30] |
| 风格统一的检查维度是具体的：颜色、阴影、描边、断点、线宽粗细、虚实、圆角外框 | 站酷《玩转PPT图标》[I31]；网易/秋叶 [I39] | `IQ-AQ` 的一致性检查逐项列这七轴，而不是笼统说"风格统一" [I31][I39] |
| 唯一性：**同一份 PPT 里一个图标只能表达一种意思**；同一图标可跨文件复用，但同册内不得一词多义 | 站酷 [I31] | 生成前做 `semantic_registry` 查重：同一 icon_id 不得映射两个含义 [I31] |

### 1.4 位图与矢量：识别、选择与「分辨率无关」的条件性

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 矢量文件存的是路径与填充，因此可任意尺寸输出；但**一旦加入渐变网格、投影、模糊、混合模式、堆叠透明度，该部分必须以固定分辨率栅格化**——"分辨率无关"是条件性的；最稳的是 paths + flat fills + hard edges | 4OVER4 印刷视角 [I48] | 图标资产分级：`pure_vector`（路径+平涂+硬边）/ `hybrid`（含需栅格化效果）/ `raster`；越靠前越可自由缩放与换色 [I48] |
| Office 官方支持插入 SVG 并可**改填充颜色、加/改轮廓、应用预设样式、加阴影/反射/发光**、旋转与对齐、按精确尺寸与裁剪；图标库本身就是 SVG | 微软《编辑 Microsoft 365 中的 SVG 图像》[I18] | `IP-01/02/03/04` 的操作基础；插图一律优先 SVG [I18] |
| 官方提供**「转换为形状」**把 SVG 反汇编成可单独编辑的部件；许多 SVG（含 Office 图标）是单色图；**改完部件后必须重新「分组 > 组」**，否则后续整体移动/缩放会错位 | 微软 [I18] | 局部变色走此路径，且 `regroup_after_edit` 为必填验收项；转换不可逆，须保留原 SVG 副本 [I18] |
| 从 Figma/Canva 等直接复制粘贴到 PPT 通常变成静态 PNG；要可编辑矢量必须导出 SVG 再插入；PNG 需透明背景才能与底色融合 | ppt-design 插图指南 [I20]；ppt-design 图标指南 [I19] | 素材获取渠道写入 `icon_brief`：粘贴=位图、导出 SVG=矢量；PNG 必查 alpha [I19][I20] |
| PNG 图标不能自由改色（需预先选定颜色）；AI/SVG 可取消组合后改色；早期版本可用图标字体（Wingdings 等）但灵活性差 | 站酷 [I31]；PingCode [I21] | `IP-04` 局部变色对 PNG 不可用 → 降级为「重新下载 SVG」或「图片亮度反白」[I31][I21] |
| 第三方图标库格式与 PPT 原生支持：Flaticon / Icons8 / Material Icons 等提供 SVG；2016 及更早无图标面板 | ppt-design [I19]；PingCode [I21] | `ppt_version` 是 `semi` 前置条件之一 [I19][I21] |

### 1.5 图标处理：轮廓、背景、阴影、局部变色的官方解剖

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 产品图标由五层自下而上构成：**材质背景 → 材质前景 → 颜色 → 阴影 → 表面光（finish）**；颜色分 **spot color（局部上色）** 与 **flooding（整体铺满）**；边缘分 **tinted edge（上缘提亮）** 与 **shaded edge（下缘压暗）**；阴影是**包含在剪影内的接触阴影**；光源为**顶光 + 45° 斜光**，阴影在上左轻、下右重 | Material Design 1 产品图标页 [I11]；Material product icons [I10] | `IP-01` 轮廓、`IP-02` 背景、`IP-03` 阴影、`IP-04` 局部变色的术语与参数全部对齐这套解剖；**阴影必须落在剪影内**，不得外溢 [I10][I11] |
| 官方明确的设计取向：简化以保证清晰、图形化且加粗、**不要过度写实**、不要纤细松散的有机形、同一套保持一致视觉风格；角半径 2dp、描边 2dp；outlined 风格内角为直角、≤2dp 宽的形状不圆角 | Material Design 3 [I08]；system icons [I09] | 复杂图标优先简化而非加细节；`IG-01` 的 `simplify_first` 写入 `choose_when` [I08][I09] |
| 双色图标的实操路径：**选不完全连接的图标 → 下载 SVG → 拖入 PPT → 取消组合两次 → 对部分线条变色**；图形纹理叠加需注意深浅搭配 | iSlide 双色图标教程 [I32] | `IP-04` 的算子序列按此写；选图标时优先挑"部件可分离"的 [I32] |
| 反白处理两种方法：SVG 直接像形状一样改色；PNG 把图片亮度调到 100%（反之 −100% 变黑）；无衬底时需让各图标视觉大小尽量相近并约束在一个范围内 | 智识时代 Logo 墙 [I35] | `IP-10` 反白卡；`IQ-MS` 增加"视觉大小相近"判据 [I35] |
| 细节参数（教学口径）：图标内部留白占比约 20%–25%；圆角、描边、阴影透明度与距离有常见取值 | Worktile [I33] | 全部标 `[SOFT]`，只作起点；不写成硬指标 [I33] |
| 批量统一的做法：建立含来源/类型/尺寸/颜色/描边/圆角/视觉权重的**图标约束清单**；母版里放占位符锁定位置；格式刷批量替换；SVG + 吸管匹配主题色；参考线网格强制对齐 | PHP 中文网 [I34] | 生成 `icon_system.yaml` 契约并在母版层锁定；这是「不错位」最有效的工程手段 [I34] |

### 1.6 矢量图为什么显得廉价：业余症状与专业做法（本轮核心）

| 业余症状（amateur tell） | 专业做法（pro move） | 判断依据 | 可迁移原则 |
|---|---|---|---|
| 纯原色（#ff0000 / #00ff00） | 3–5 个精选色相 + 1 个强调色，底色去饱和 | svg-mastery 插画指南 [I45]；flat-illustration 风格库（3–5 色上限）[I47] | §5.3 调色板构造法；**禁止纯原色**进 `IQ-AQ` [I45][I47] |
| 到处平涂 | 1–2 处渐变焦点 + 其余平涂 | [I45] | 渐变只用于焦点，计入 `IQ-AQ` [I45] |
| 所有元素都硬描边 | 选择性描边或无描边，靠形状边缘定义形体 | [I45] | 描边是**层级工具**不是默认样式 [I45] |
| 对称、居中、均匀间距 | 有意的不对称、重叠、纵深、明确焦点 | [I45] | 「几何堆砌感」的根因之一是均匀对称；焦点必须唯一 [I45] |
| 每个元素各加一个投影 | **一个**柔和环境阴影落地 | [I45]；Material 接触阴影 [I11] | 每页/每幅只允许一个落地阴影 [I45][I11] |
| 到处 stroke-width 1 | 有意的粗细层级（主体粗、细节细） | [I45] | 线宽阶梯写入 `icon_system` [I45] |
| 混用透视（等距 + 正视同图） | 一次只用一种透视 | Rewst 品牌插画规范 [I46] | **单幅单透视**进 `IQ-AQ`；视角混用即判不通过 [I46] |
| 用渐变/混合模式/透明度做纵深 | 只用实色填充；需要纵深就叠两层同色系实色 | Rewst [I46] | 品牌级矢量规范：solid fills only [I46] |
| 每幅用色超过三色 | 品牌三色：饱和主色 + 柔和近亲色 + 深色描边 | Rewst [I46] | 单幅 ≤3 主色（SOFT 起点）；跨图一致 [I46] |
| 把插图当"填空的补丁" | 用插图引导、解释、补充语境；一个主体一个想法；用隐喻压缩长概念 | Rewst Do/Don't [I46]；TrueSight 视觉叙事减法 [I54] | `IU-*` 的 `choose_when` 必须能回答"它解释了哪句话" [I46][I54] |
| 直接使用原始素材 | 拆解部件，只保留传达核心意图的结构线 | TrueSight [I54] | 二次创作优先于堆砌素材 [I54] |
| 依赖 AI 默认习惯加渐变与柔光 | 用反向约束压制：no gradient / no shading / no realistic lighting / no texture；"colorful" 会让色块失控，固定 5–6 色 | FlowPix 矢量提示词指南 [I49] | 生成式矢量必须带**反向约束清单**；不得用 "colorful" 类词 [I49] |

**统一验收（pre-flight，源自 [I45]）**：3–5 色 + 1 强调、无纯原色；唯一焦点；清晰的前景/中景/背景分层；全幅单一光向；渐变只用于焦点；只有一个落地阴影；viewBox 留边且无元素出画布；渲染后逐条打分。Rewst 另加三条品牌级禁令：不用混合模式与透明度、不超三色、不混透视 [I46]。

### 1.7 图标排布：四类公式 + 背景 + 放大作主体

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 四类排布公式：**表格式**（放统一方格内，适合图标多、保证整齐）、**图形式**（把图标排进特定图形，如云、字母、企业轮廓）、**环绕式**（圆/半圆/弧形/不规则，用于多侧面内容）、**散乱式**（两原则：视觉平衡、虚实/大小对比，中间实四周虚） | pptfans 图标排版四法 [I36]；优页文档四公式 [I37] | `IU-09…12` 与 `IX-01…04` 按此建卡；散乱式必须写明"视觉平衡 + 虚实对比"两条约束 [I36][I37] |
| 图标可**放大作主体**：精致图标放大后不输照片；有些图标放大就是一个好形状 | 网易/秋叶 [I39] | `IU-10` 主体卡；放大后必须复核线宽与细节密度 [I39] |
| 图标可作**背景**：放大降透明度、或平铺多个图标；必须淡化到不干扰内容 | 网易/秋叶 [I39]；站酷 [I31] | `IU-09` 背景卡；装饰层默认关闭，需显式开启并通过"关闭测试" [I31][I39] |
| 图标云：把图标排进语义轮廓（企业 Logo、字母、图形）；可用插件生成；Logo 也可排成文字云 | 今日头条/利兄 [I38]；优页文档 [I37] | `IX-01` 图标云卡；轮廓必须有语义（同文字专项 `TC-15` 口径）[I37][I38] |
| Logo 墙的四类做法：矩阵 + 色块衬底、环绕、发散、三维旋转（左列透视右、右列透视左，**越靠外角度越大**，同列先组合；也可 2.5D） | 智识时代 [I35]；今日头条 [I38] | `IX-02/03/05`；三维透视参数与文字专项 `TX-02` 同源 [I35][I38] |
| 基础搭配：图标在上、字在下（用小标题关键词去检索图标）；图标置于文字之前作列表标志、放文字旁作补充、放按钮上作操作提示；图标与文字间留白 | 网易/秋叶 [I39]；二狗PPT [I53] | `IU-11` 记三型；空间邻近原则（§1.1）要求图标与文字紧邻 [I39][I53] |

### 1.8 图标作为数据表达：Isotype / 象形图的硬规则

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| Isotype 的核心规则：**用相同符号的重复表示数量，而不是把符号放大**；放大符号会让人分不清该比高度还是面积；**不用透视**（远近会让同一符号看起来不同），一律平面剪影；它是与简短文字配合的**辅助语言**，不取代文字 | 잡학서고 Isotype 介绍 [I40]；Curio [I41]；DataViz.jp [I44] | `IU-07` 数据卡的三条硬口径：重复不缩放、平面无透视、必配文字与图例 [I40][I41][I44] |
| 象形图使用条件：数值应为整数或预取整（1 icon = N）；每行图标数控制在可数范围；**半个图标必须说明含义**；常见错误是按数值缩放图标、用无含义的半图标、图标行过多；需提供数据表替代与足够对比度 | Best Data Viz 象形图条目（每行 5–50 个图标、零基线、取整到半）[I42] | `IQ-PQ` 增加"单位声明 / 半图标说明 / 数据表替代"三项 [I42] |
| 单位选择要兼顾最大数量与最小差距，全页同单位；数据范围太大或差距太细就改长条图 + 数字表；**数量多不等于比例高**（要除以分母） | 痛點 圖像統計符號法 [I43] | 与文字专项词云的数据诚实同源；`ICON-H12` [I43] |
| Isotype 风格的视觉自律：近白底 + 深色图符 + 单一强调色；无渐变、无投影、无精细内部线条；演示中封面可用单一超大图符网格重复作背景纹理；数据页用行重复 + 图例声明单位；**不要在同一图里混用比例柱状条与 Isotype 行** | Curio [I41] | `IU-07` / `IX-08` 参数；混用两种数量编码即判不通过 [I41] |

### 1.9 图标滥用与可及性：可执行的负面约束

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 三原则：辅助表达（不代替文字）、风格统一、简洁明了；四类常见问题：图标太多、与内容不符、风格不一致、过大或过小；技巧：图标+文字、统一图案、颜色用主色或辅色、大小一致 | 二狗PPT [I53] | `ICON-A` 直接取这四条；图标数量上限标 SOFT [I53] |
| **每个承载含义的图标都要文字标签 + alt text**；同一图标含义全册一致（勾号不能既表示"完成"又表示"是"）；**不能用颜色单独传达含义**（红=问题/绿=方案需配标签或形状区分） | Preso 图标使用指南 [I50] | `label_required` / `alt_text` / `color_not_sole_cue` 三项进 `IQ-PQ` 与 P0 [I50] |
| 实用做法：**数一遍图标然后砍掉一半**；一页三个图标可快速处理，十个就需要努力；先砍装饰性图标 | Preso [I50] | `ICON-H02`；装饰图标优先级最低 [I50] |
| **在真实观看尺寸与距离测试**：27 寸显示器不等于会议室投影或手机；细线图标远距离不可读，实心/半实心更稳；读不出的图标比没有图标更糟 | Preso [I50] | 投影/小屏场景优先面性或加粗线性；`IQ-PQ` 增加 `legibility_at_distance` [I50] |
| 避免陈词滥调隐喻（灯泡=创意、火箭=增长、握手=合作、齿轮=流程、上升折线=成功）；优先行业或业务更具体的隐喻 | Preso [I50] | `ICON-A13`；生成时对"通用隐喻"降权 [I50] |
| 图标从语境获得含义；单独一个"下载"图标无法说明是报告、应用还是文件；避免晦涩符号（尤其对非母语者与视障人群） | FasterCapital [I51]；A1 Slides [I52] | 抽象或行业特定图标必须配标签 [I51][I52] |
| 视觉冗余是廉价感的来源：用毫无逻辑关联的库存图支撑核心观点，会分散认知并削弱专业度 | TrueSight [I54] | 图标不能替代论证；`IU-*` 的 `choose_when` 必须绑定断言 [I54] |

### 1.10 自动检索与学习：接口契约与记忆纪律

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| Iconify 提供 27.5 万+ 图标、200+ 开源图标集，全部经校验、清理与优化；API 支持 `/search?query=`（不区分大小写）、`limit`（最小 32、默认 64、最大 999）、`start`、`prefix`/`prefixes`（支持 `mdi-` 这类部分前缀）、`category`；`/keywords` 用于自动补全；`/{prefix}/{icon}.svg` 直接生成 SVG | Iconify API queries [I26]；search API [I28]；文档 [I29] | §11 检索链直接按此契约实现；分页用"结果数是否等于 limit"判断是否还有更多 [I26][I28] |
| `/collections` 返回每个图标集的元信息：`license {title, spdx, url}`、`author`、`height` / `displayHeight`、`category`、**`palette`（是否多色）**；`/last-modified` 用于缓存失效 | Iconify collections API [I27] | 许可守卫直接读 `license.spdx`；**`palette: false` 优先**（单色易统一与局部变色）[I27] |
| 许可分级明确：MIT / ISC / Apache-2.0 / CC0 可商用可修改、渲染进产品无需可见署名（再分发图标文件时保留许可文本；Apache 需保留 NOTICE 并注明改动）；CC-BY-4.0 需可见署名（演示场景写在文件内或最后一页）；CC-BY-SA 修改后再分发须同许可；GPL 与 NC（CC-BY-NC）应排除；**品牌 Logo 的许可只覆盖 SVG 文件，不覆盖商标使用权** | Iconify License Guide [I23]；IconsDB [I24]；IconsRoom [I25]；Lucide 许可页 [I22] | `icon_license_guard` 六字段 + `spdx_class`；GPL/NC/CC-BY-SA 进黑名单；品牌图标单独标 `trademark_risk` [I22][I23][I24][I25] |
| 快速学习沿用既有机制：设计没有 success oracle、长时程信用分配困难 → 程序性记忆 widening/deepening + 匹配回放门；检索瓶颈在结构相似（MAC/FAC 两阶段）；概念须过 held-out 验证，不由生成者自评 | Designer-RSI [T71]；Concept Memory [T72]；CBL [T73]；Auto-Robotist [T74] | §11 四道闸门与形状/文字专项同源，不另起一套 [T71][T72][T73][T74] |

---

## 2. 分类本体：四轴 + 角色 + 矢量质量 + 事故族

### 2.1 四轴（互不重叠，可组合）

```yaml
icon_axes:
  icon_family: "IG-01…IG-08：风格族（线性/面性/双色/微立体/拟物/手绘/象形剪影/品牌 Logo）"
  processing: "IP-01…IP-10：对图标做了什么处理（可叠加，但效果族仍受 style 约束）"
  usage: "IU-01…IU-12：图标在页面上承担什么用途与排布"
  combo_recipe: "IX-01…IX-08：跨轴的可复现算子序列"
  mutual_exclusion: "一页最多 1 个主 icon_role 强调 + 1 个主 icon_family；第二个强调须写 design_rationale 并降为 WAIVER"
```

### 2.2 `icon_role` 六值（自主判断的核心输出）

| 值 | 含义 | 典型页 | 允许的风格与处理 | 禁止 |
|---|---|---|---|---|
| `navigation` | 帮观众定位结构（目录、章节、步骤序号） | 目录页、章节页、流程页 | 线性或面性同族；统一尺寸与间距；可加序号 | 混风格、逐个加阴影、每个都换色 |
| `explanation` | 辅助解释一个概念（图标语言） | 概念页、方法页、对比页 | 单色或双色；必须与文字紧邻；可配标签 | 无标签的抽象图标、装饰化处理 |
| `emphasis` | 让一个重点被第一眼看到 | 结论页、关键数字、行动标题 | 唯一主图标；可用面性或强调色；可加底板 | 第二个强调图标；用发光/3D 当强调 |
| `data` | 承载数量编码（象形图 / 图标阵列） | 数据页、比例页、调研页 | Isotype 规则：重复不缩放、平面剪影、单位图例 | 按数值缩放图标、无说明的半图标、混用比例条 |
| `enrichment` | 丰富内容、避免空泛（图标墙、图标云、背景） | 章节页、封面、过渡页、结尾页 | 统一同族；可降透明度、可平铺；需关闭测试 | 压正文阅读区、进入论证链中间页 |
| `decoration` | 纯装饰，无信息价值 | 仅在用户明确要求时 | 默认**关闭**；开启须声明并通过关闭测试 | 默认开启；进入论证页 |

判定优先级：`data > navigation > explanation > emphasis > enrichment > decoration`。**一页最多一个 `emphasis` 图标**（依据预注意"差异才产生权重"与信号节制原则 [W29][I06]）。

### 2.3 风格族与状态约定

| 族 | 视觉特征 | 适配行业 / 场景 | 关键约束 |
|---|---|---|---|
| 线性 outline | 描边、无填充或镂空 | 商务、科技、现代、默认态 | 线宽成套统一（1.5/2px 阶梯）；远距离与小屏不占优 [I15][I50] |
| 面性 filled | 实心填充 | 强调、激活态、远距离投影 | 同尺寸下视觉重量大于线性，混用会失衡 [I15][I30] |
| 双色 duotone | 同色两档或两 token | 品牌页、要点列举 | 第二个色必须承担语义，不是随机点缀 [I15][I32] |
| 微立体 / 3D | 轻挤出、接触阴影 | 品牌主视觉、产品页 | 单幅单透视、单一光向、最多三色、只用实色 [I46][I11] |
| 拟物 skeuomorphic | 材质与写实光影 | 少量品牌/运动主题 | 与扁平混用即风格冲突；认知负荷更高 [W31][I30] |
| 手绘 / 像素 | 笔触或像素网格 | 创意、生活方式、教育 | 细节密度需在最终尺寸复核 [I53][I48] |
| 象形剪影 Isotype | 平面剪影、无内部细节 | 数据、公众传播、封面纹理 | 无渐变、无投影、无精细内线 [I41][I44] |
| 品牌 Logo | 第三方或自有标识 | 合作伙伴墙、案例页 | 商标风险、不可改形、需授权 [I23][I24] |

### 2.4 矢量质量六维（针对"不美观"）

| 维度 | 合格判据 | 对应检查项 |
|---|---|---|
| 调色 | 3–5 色 + 1 强调；无纯原色；同色系 tint/shade 造层次；饱和度有主次 | `IQ-AQ-01/02` |
| 光影 | 全幅单一光向；高光在光侧、阴影在反侧；只有一个落地阴影；阴影在剪影内 | `IQ-AQ-03/04` |
| 线型 | 线宽成阶梯；端点与连接全幅统一；描边选择性使用 | `IQ-AQ-05` |
| 形体 | 有唯一焦点；前景/中景/背景分层清晰；允许有意的不对称与重叠 | `IQ-AQ-06/07` |
| 纵深 | 靠重叠与同色系明度差造纵深，而非渐变/混合模式/透明度堆叠 | `IQ-AQ-08` |
| 构图 | viewBox 留边、无元素出画布；缩小到目标尺寸细节不闭合 | `IQ-AQ-09/10` |

### 2.5 七族事故（对应 §9）

| 族 | 定义 | 图标专项的技术根因 |
|---|---|---|
| `OV` 外溢 | 图标或图标组超出容器 / 安全区 / 页面 | live area 与 trim area 未区分、效果外扩（发光/阴影/3D）、放大后未重算包围盒 |
| `MS` 错位 | 图标与文字、底板、网格的相对关系不对 | 光学对齐未补偿、SVG 转形状后未重新分组、图标与文字间距不一致、平铺未对齐网格 |
| `DR` 漂移 | 换机 / 换版本后位置或外观改变 | 主题字体/主题色被替换、PNG 与 SVG 混用导致缩放差异、图标字体缺字、`.ppt` 另存丢嵌入 |
| `FT` 格式/许可错误 | 用错格式、风格族或许可 | 位图当矢量用、跨库混风格、许可不合规、品牌 Logo 误用 |
| `EN` 乱码/缺字 | 图标字体或 SVG 文本显示异常 | 图标字体缺字符、SVG 内文本未转路径、生僻符号无字形 |
| `AQ` 美观 | 视觉质量不达标 | 纯原色、混透视、处处投影、均匀对称堆砌、线宽无层级、焦点缺失 |
| `PQ` 适当性 | 图标干扰信息传达或无信息价值 | 与文本低相关、无标签、颜色单独承载含义、数量过多、远距离不可读、陈词滥调隐喻 |

---

## 3. 知识卡（38 张，全部为可解析 YAML）

### 3.1 图标风格族卡 `IG-01…IG-08`

```yaml
knowledge_cards:
  - id: IG-01
    purpose: "线性图标：描边造型，承载导航、目录、步骤与默认态"
    pairing: "配现代/商务/科技版式；配细线分隔与栅格；同套线宽、端点、圆角"
    scenes: "商务汇报、科技、目录页、流程步骤、列表标志"
    effect: "干净、现代、中性；远距离与小屏可读性弱于面性"
    choose_when: "默认首选族；页内已有大量线性边框或几何体时更契合"
    layout_rules: "线宽取自同一阶梯（1.5 或 2px）；端点与连接全幅统一；缩放跨阶梯时换母版或简化，不直接缩小"
    feedback_hook: "AB_PAIR(判据=远距离是否读得清) / BATCH_TOGGLE(整套图标族切换)"
    typical_use: "目录页每项一个线性图标 + 标题；流程页每步一个线性图标 + 序号"
    safety: "IQ-AQ-05 线宽不一致；IQ-PQ-07 细线远距离不可读；IQ-MS-03 光学对齐未补偿"
    icon_system: {grid: 24, live_area: 20, stroke: "[SOFT] 1.5|2", corner: "[SOFT] 2", cap: "round|butt 统一", join: "round"}
    vector_quality: "AQ-05"
    capability_level: "auto"
    params: {style_family: outline, state_semantics: "default/inactive"}
    gate: SOFT
    unless: "投影远距离、手机小屏、或需要强强调；此时改用 IG-02"
    source_refs: [I08, I09, I13, I15, I17, I30, I50]
  - id: IG-02
    purpose: "面性图标：实心填充，承担强调、激活态与远距离可读"
    pairing: "配大字号标题或关键数字；配实色底板或强调色"
    scenes: "结论页、关键指标、选中/当前态、远距离投影"
    effect: "对比强、醒目、稳健；同尺寸下视觉重量大于线性，混用会失衡"
    choose_when: "需要第一眼被看到，或观看距离远/屏幕小；或表示激活/选中"
    layout_rules: "一页最多一个 emphasis 面性图标；同页其余图标仍用同族；与线性混用须整页统一并写 rationale"
    feedback_hook: "AB_PAIR(判据=第一眼是否落在唯一重点) / KEEP_REJECT(是否抢过正文)"
    typical_use: "关键结论页：一个面性主图标 + 强调色，其余要点用线性"
    safety: "IQ-AQ-11 线性与面性混用；IQ-PQ-02 第二个强调；IQ-OV-03 放大后包围盒"
    icon_system: {grid: 24, live_area: 20, corner: "[SOFT] 2", fill: solid}
    vector_quality: "AQ-02"
    capability_level: "auto"
    params: {style_family: filled, state_semantics: "active/selected/emphasis"}
    gate: SOFT
    unless: "页面图标很多且需要轻量感；此时回到 IG-01"
    source_refs: [I15, I16, I30, I50, I53]
  - id: IG-03
    purpose: "双色图标：同一图标两档色，承担语义分层而非装饰"
    pairing: "主色 + 辅色；第二个色对应语义（主体/强调/状态）"
    scenes: "品牌页、要点列举、需要区分主次的概念页"
    effect: "有层次、识别度高；第二个色无语义时会变成噪音"
    choose_when: "能回答『第二个颜色代表什么』；且部件可分离"
    layout_rules: "优先挑部件不完全连接的图标；SVG 取消组合两次后只改目标部件；改完重新分组"
    feedback_hook: "AB_PAIR(判据=第二色是否承担语义) / LOCAL_RESWAP(只改第二色)"
    typical_use: "要点图标：主体主色 + 关键部件强调色"
    safety: "IQ-FT-05 PNG 无法局部改色；IQ-MS-01 改完未重新分组；IQ-AQ-02 颜色超限"
    icon_system: {format: svg, separable_parts: required, regroup_after_edit: true}
    vector_quality: "AQ-01"
    capability_level: "semi"
    params: {color_count: 2, postcheck: "CAP-S02"}
    gate: SOFT
    unless: "部件不可分离、只有位图、或第二色说不清含义；此时退回单色 IG-01/IG-02"
    source_refs: [I15, I18, I31, I32]
  - id: IG-04
    purpose: "微立体 / 轻 3D 图标：用堆叠与轻挤出表达维度"
    pairing: "配品牌主视觉、产品页；配柔和底色与单一强调色"
    scenes: "品牌主视觉、产品特性、发布页"
    effect: "有质感与体积；一旦透视或光向不统一立刻显廉价"
    choose_when: "品牌风格允许 soft_depth，且能保证单幅单透视与单一光向"
    layout_rules: "单幅只选等距或正视其一；顶光 + 45° 斜光；阴影为剪影内接触阴影；只用实色填充；每幅 ≤3 主色"
    feedback_hook: "AB_PAIR(判据=立体是否服务主题) / SLIDER(挤出深度)"
    typical_use: "堆叠圆盘与轻挤出块表达层级；一个落地阴影"
    safety: "IQ-AQ-03 光向不一致；IQ-AQ-08 用渐变/混合模式造纵深；IQ-AQ-12 混透视；IQ-OV-02 阴影外溢"
    icon_system: {perspective: "isometric|straight 单选", light: "top + 45deg", shadow: "contact_inside_silhouette"}
    vector_quality: "AQ-03/AQ-08/AQ-12"
    capability_level: "semi"
    params: {core_colors: "[SOFT] <=3", solid_fills_only: true, postcheck: "CAP-S05"}
    gate: SOFT
    unless: "数据编码图形（3D 会扭曲数量）、打印材料、与扁平图标同页"
    source_refs: [I10, I11, I46, I45, W30]
  - id: IG-05
    purpose: "拟物图标：材质与写实光影，用于少量品牌或运动主题"
    pairing: "配同类拟物元素；不与线性/面性图标同页"
    scenes: "运动、力量感主题；少数品牌主视觉"
    effect: "真实、有分量；认知负荷更高，与扁平混用即风格冲突"
    choose_when: "整套 deck 已锁定 skeuomorphic 效果族"
    layout_rules: "整册统一；数量极少；细节密度在最终尺寸复核"
    feedback_hook: "KEEP_REJECT(是否与全册风格一致) / BATCH_TOGGLE(整套效果族开关)"
    typical_use: "仅封面主图标使用，内页回落扁平"
    safety: "IQ-AQ-11 风格混用；IQ-PQ-03 认知负荷；IQ-OV-02 效果外扩"
    icon_system: {effect_family: skeuomorphic, usage_scope: "cover|section"}
    vector_quality: "AQ-03"
    capability_level: "semi"
    params: {max_count_per_deck: "[SOFT] 极少"}
    gate: SOFT
    unless: "论证页、数据页、与扁平图标混排"
    source_refs: [I30, I53, W15, W31]
  - id: IG-06
    purpose: "手绘 / 像素图标：笔触或像素网格，传递亲切与创意"
    pairing: "配手绘线稿、贴纸、暖色；不与 3D 拟物同页"
    scenes: "创意营销、生活方式、教育低龄、文创"
    effect: "亲和、个性；细节在小尺寸下容易糊"
    choose_when: "tone 明确要求手绘/像素，且目标尺寸足够"
    layout_rules: "缩放跨阶梯时重画或简化；细节密度在最终尺寸复核；线宽与抖动幅度成套统一"
    feedback_hook: "KEEP_REJECT(小尺寸是否还认得出) / SLIDER(细节密度)"
    typical_use: "活动封面手绘图标；像素图标仅在足够大时使用"
    safety: "IQ-PQ-07 小尺寸不可读；IQ-AQ-05 线型不统一；IQ-DR-04 缩放差异"
    icon_system: {detail_density: "low", size_floor: "[SOFT] 由 decision-tables.json 提供"}
    vector_quality: "AQ-05"
    capability_level: "auto"
    params: {style_family: handdrawn|pixel}
    gate: SOFT
    unless: "投影远距离、小屏、正式报告"
    source_refs: [I48, I53, I15]
  - id: IG-07
    purpose: "象形剪影（Isotype）：平面剪影承载可数数量与公众传播"
    pairing: "配近白底 + 深色图符 + 单一强调色；配简短文字与单位图例"
    scenes: "数据页、比例页、封面纹理、公众传播"
    effect: "可数、记忆点强、权威；不追求精确比较"
    choose_when: "目标是可及性与记忆度而非精确读数"
    layout_rules: "重复相同符号、不缩放；无透视、无渐变、无投影、无精细内线；单位写入图例；每行图标数可数"
    feedback_hook: "AB_PAIR(判据=能否一眼数出差异) / CAPTION_EDIT(改单位即改结论)"
    typical_use: "每行一个类别，图标依次排列，图例声明 1 icon = N"
    safety: "IQ-PQ-08 按数值缩放图标；IQ-PQ-09 半图标无说明；IQ-PQ-10 混用比例条"
    icon_system: {style_family: silhouette, effects: none, palette: "near_white + dark + 1 accent"}
    vector_quality: "AQ-01"
    capability_level: "auto"
    params: {unit_declared: true, partial_icon_rule: required, data_table_alt: required}
    gate: HARD_DATA
    unless: "需要精确比较两期差异（改条形图 + 数字表）"
    source_refs: [I40, I41, I42, I43, I44]
  - id: IG-08
    purpose: "品牌 Logo：第三方或自有标识，用于合作墙与案例背书"
    pairing: "配统一色块衬底或反白处理；不与其他图标混排"
    scenes: "合作伙伴墙、客户案例、品牌背书页"
    effect: "权威背书；使用不当有商标与授权风险"
    choose_when: "有授权或属于自有品牌；且页面的目的是背书而非解释"
    layout_rules: "不改形、不改比例、不加效果；深色底做反白（SVG 改色或 PNG 亮度 100%）；无衬底时让视觉大小相近并约束在一个范围"
    feedback_hook: "KEEP_REJECT(是否暗示背书关系) / BATCH_TOGGLE(整套衬底开关)"
    typical_use: "矩阵 + 统一色块衬底；或三维透视墙"
    safety: "IQ-FT-08 商标风险；IQ-FT-06 许可字段缺失；IQ-MS-05 视觉大小不一"
    icon_system: {license_fields: 6, trademark_risk: true, editable: false}
    vector_quality: "N/A"
    capability_level: "false"
    params: {manual_only: true, capability_id: "CAP-F04"}
    gate: SOFT
    unless: "无授权时只输出『需要的标识清单 + 授权要求』，不生成、不抓取"
    source_refs: [I23, I24, I25, I35, I38]
```

### 3.2 图标处理卡 `IP-01…IP-10`

```yaml
knowledge_cards:
  - id: IP-01
    purpose: "轮廓 / 描边：给图标加轮廓以适配底色或做虚实对比"
    pairing: "配深底或图片底；与同套线宽一致；可与 IP-02 底板组合"
    scenes: "深色背景、照片底、孟菲斯风格、需要强化边缘时"
    effect: "边缘清晰、风格化；描边过粗会吃掉内部细节"
    choose_when: "图标与底色对比不足，或风格要求描边"
    layout_rules: "描边宽度与图标线宽成比例；内外角规则同套；描边计入包围盒外扩量"
    feedback_hook: "SLIDER(描边宽度) / AB_PAIR(判据=细节是否被吃掉)"
    typical_use: "图标置于照片上时加细描边或改用底板"
    safety: "IQ-OV-04 描边外扩未计入；IQ-AQ-05 描边与内部线宽不协调"
    icon_system: {outline: "[SOFT] 与线宽成比例", bbox_allowance: required}
    vector_quality: "AQ-05"
    capability_level: "semi"
    params: {postcheck: "CAP-S02"}
    gate: SOFT
    unless: "小尺寸图标（描边会糊）；此时改用 IP-02 底板"
    source_refs: [I18, I08, I31]
  - id: IP-02
    purpose: "背景 / 底板：给图标加圆角容器或色块，保证可读与分组"
    pairing: "配圆角矩形或圆形底板；底板色取自 theme token；与图标保持内边距"
    scenes: "多图标并列、图标在图片上、需要分组时"
    effect: "层级清楚、视觉重量统一；底板过多会让页面变碎"
    choose_when: "图标与底色对比不足，或需要把图标归为一组"
    layout_rules: "底板尺寸与内边距成套；同页底板圆角与描边一致；底板不压正文"
    feedback_hook: "SLIDER(底板圆角与内边距) / BATCH_TOGGLE(整套底板开关)"
    typical_use: "目录页每项一个圆形底板 + 图标；Logo 墙统一色块衬底"
    safety: "IQ-OV-05 图标超出底板安全内距；IQ-AQ-13 底板样式不统一；IQ-PQ-11 底板压正文"
    icon_system: {plate_shape: "circle|rounded_rect", padding: "[SOFT] 统一", color_source: theme_token}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {plate_count_per_page: "[SOFT] 与条目数一致"}
    gate: SOFT
    unless: "单图标页面或背景已足够干净"
    source_refs: [I35, I39, I53, W10]
  - id: IP-03
    purpose: "阴影：表达层级与落地感，只用一种且全册一致"
    pairing: "配 IP-02 底板或卡片；方向全册一致；不用纯黑"
    scenes: "卡片式图标、浮在底图上的图标、强调主图标"
    effect: "有层级与立体感；逐个加阴影会显得廉价"
    choose_when: "需要表达『谁在上面』；不是为了让图标更花"
    layout_rules: "整册一个阴影族（方向/模糊/距离/透明度）；阴影落在剪影或底板内；计入包围盒外扩量"
    feedback_hook: "BATCH_TOGGLE(整套阴影开关) / SLIDER(阴影强度)"
    typical_use: "主图标带低强度投影，其余图标无阴影"
    safety: "IQ-OV-04 阴影外溢；IQ-AQ-04 多个投影；IQ-AQ-14 阴影方向不一致"
    icon_system: {shadow_family: single, direction: "全册一致", color: "非纯黑"}
    vector_quality: "AQ-04"
    capability_level: "semi"
    params: {shadow_count_per_icon: 1, postcheck: "CAP-S05"}
    gate: SOFT
    unless: "扁平风格、数据页、打印材料"
    source_refs: [I11, I18, I31, I45, W16]
  - id: IP-04
    purpose: "局部变色：只改图标的某一部分以承载语义"
    pairing: "配 IG-03 双色；主色 + 强调色；部件必须可分离"
    scenes: "要点图标、状态图标、需要突出关键部件时"
    effect: "语义清晰、识别度高；位图无法实现"
    choose_when: "部件可分离 + 第二色有明确含义 + 素材为 SVG"
    layout_rules: "SVG 插入 → 转换为形状 → 选中目标部件改色 → 全部件重新分组；保留原 SVG 副本；改后逐部件验收"
    feedback_hook: "LOCAL_RESWAP(只改目标部件) / AB_PAIR(判据=第二色是否被读出语义)"
    typical_use: "『播』类隐喻：主体主色 + 关键部件强调色"
    safety: "IQ-MS-01 未重新分组；IQ-FT-05 位图不可改；IQ-FT-07 转换不可逆未留副本"
    icon_system: {format: svg, convert_to_shape: true, regroup_after_edit: true, keep_source_copy: true}
    vector_quality: "AQ-01"
    capability_level: "semi"
    params: {postcheck: "CAP-S02", reversibility: false}
    gate: SOFT
    unless: "只有位图、部件连成一体、或第二色无语义"
    source_refs: [I18, I31, I32, I21]
  - id: IP-05
    purpose: "线宽 / 圆角 / 端点归一化：把跨来源图标拉回同一套系统"
    pairing: "以选定图标集的参数为准；同页同套"
    scenes: "混用多个图标库后的统一、批量替换、模板化生产"
    effect: "消除拼贴感；需逐个核对，工作量集中"
    choose_when: "出现跨库混用、线宽或圆角肉眼可见不一致"
    layout_rules: "先定目标线宽/端点/圆角/关键线，再逐个替换；优先换同库图标而非改造"
    feedback_hook: "BATCH_TOGGLE(整套归一化开关) / KEEP_REJECT(是否仍看得出两套)"
    typical_use: "按 icon_system.yaml 批量替换并对齐"
    safety: "IQ-AQ-05 线型不一致；IQ-AQ-15 关键线未对齐；IQ-MS-03 归一化后视觉重量变化"
    icon_system: {target: "选定图标集参数", method: "replace_first_then_edit"}
    vector_quality: "AQ-05"
    capability_level: "semi"
    params: {postcheck: "CAP-S02"}
    gate: SOFT
    unless: "能直接换成同库同风格图标（优先）"
    source_refs: [I13, I15, I17, I31, I34]
  - id: IP-06
    purpose: "色彩映射：把图标色统一到 theme token，保证全册一致"
    pairing: "主色 / 辅色 / 中性色三档；强调色只给 emphasis 图标"
    scenes: "所有页面，尤其多图标并列页"
    effect: "色彩统一、层级清楚；颜色过多会散"
    choose_when: "默认必做；任何图标进入页面前都要过这一关"
    layout_rules: "颜色只从 theme token 读；同页图标用同一档色；强调色最多给一个图标"
    feedback_hook: "BATCH_TOGGLE(整套配色切换) / AB_PAIR(判据=层级是否清楚)"
    typical_use: "SVG 图形填充改主题色；PNG 则重新下载或反白"
    safety: "IQ-AQ-02 颜色超限；IQ-PQ-12 颜色单独承载含义；IQ-FT-09 主题外颜色"
    icon_system: {color_source: theme_token, tiers: 3, accent_count: 1}
    vector_quality: "AQ-01"
    capability_level: "auto"
    params: {accent_per_page: 1}
    gate: SOFT
    unless: "品牌 VI 已锁定图标色"
    source_refs: [I18, I31, I34, I39, I50]
  - id: IP-07
    purpose: "去底 / 透明：确保图标不带来白底或杂边"
    pairing: "配 PNG 透明或 SVG；放在任意底色上"
    scenes: "位图图标、深色底、非白底页面"
    effect: "融合自然；白底方块会立刻显廉价"
    choose_when: "素材为位图或带背景"
    layout_rules: "PNG 必查 alpha；带白底的先抠图或换 SVG；边缘杂色在深色底上尤需检查"
    feedback_hook: "KEEP_REJECT(是否出现白底方块) / LOCAL_RESWAP(只换素材)"
    typical_use: "优先换 SVG；无法替换时抠图并检查边缘"
    safety: "IQ-FT-04 白底未去；IQ-PQ-13 杂边干扰；IQ-DR-05 抠图结果在不同渲染器差异"
    icon_system: {alpha_required: true, prefer: svg}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {format_priority: "svg > png_alpha > png"}
    gate: SOFT
    unless: "图标本就置于白色底板上"
    source_refs: [I19, I20, I31, I35]
  - id: IP-08
    purpose: "尺寸归一化：把图标放进统一尺寸阶梯并保持视觉重量一致"
    pairing: "按 keyline 归一；同页同阶梯；异形做光学补偿"
    scenes: "多图标并列、目录、图标墙"
    effect: "整齐、权重一致；直接缩放会造成糊或偏重"
    choose_when: "默认必做"
    layout_rules: "取自同一尺寸阶梯（16/20/24/32/40/48）；跨阶梯换母版不直接缩放；圆与方同尺寸时按 keyline 校正"
    feedback_hook: "AB_PAIR(判据=视觉重量是否一致) / SLIDER(尺寸阶梯)"
    typical_use: "按 keyline 归一后统一对齐到网格"
    safety: "IQ-MS-03 光学对齐；IQ-PQ-07 小尺寸糊；IQ-AQ-15 关键线未对齐"
    icon_system: {ladder: "16|20|24|32|40|48", keyline: "square18|circle20|vrect20x16|hrect16x20"}
    vector_quality: "AQ-15"
    capability_level: "auto"
    params: {single_ladder_per_page: true}
    gate: SOFT
    unless: "单图标页面或图标作主体（走 IU-10）"
    source_refs: [I08, I13, I15, I33]
  - id: IP-09
    purpose: "间距与留白：图标与文字、图标与图标、图标与边缘的呼吸"
    pairing: "与栅格绑定；同页同间距；与文字紧邻但不贴边"
    scenes: "所有含图标页面"
    effect: "分组清晰、页面透气；间距不一致会让层级混乱"
    choose_when: "默认必做"
    layout_rules: "图标与文字间距全页统一；同组图标等距；图标组与页面边缘留安全边距；图标内部留白约 20%–25%（SOFT）"
    feedback_hook: "SLIDER(图标与文字间距) / AB_PAIR(判据=分组是否一眼可读)"
    typical_use: "列表项：图标 + 固定间距 + 文字；并列图标：等距分布"
    safety: "IQ-MS-04 间距不一致；IQ-OV-01 越安全区；IQ-PQ-14 图标贴边"
    icon_system: {gap: "[SOFT] 由 decision-tables.json 提供", inner_whitespace: "[SOFT] 20-25%"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {gap_uniform: true, safe_area: "x 0.8-12.53 / y 1.25-6.6"}
    gate: SOFT
    unless: "图标作背景纹理（走 IU-09）"
    source_refs: [I06, I33, I39, I53]
  - id: IP-10
    purpose: "反白 / 单色化：让图标融入深色或品牌底色"
    pairing: "配深色背景；与 IP-02 底板互斥"
    scenes: "深色主题、封面、品牌色底"
    effect: "整体融合、对比强；多色图标反白后细节丢失"
    choose_when: "底色为深色或品牌色且图标需融入"
    layout_rules: "SVG 直接改填充；PNG 调亮度 100%（反之 −100% 变黑）；反白后复核细节与对比度"
    feedback_hook: "AB_PAIR(判据=深底上是否仍清晰) / LOCAL_RESWAP(只换反白方式)"
    typical_use: "Logo 墙深色页：SVG 改白色或 PNG 亮度 100%"
    safety: "IQ-PQ-15 反白后细节丢失；IQ-FT-05 位图改色受限；IQ-AQ-02 颜色超限"
    icon_system: {method: "svg_fill|png_brightness", verify: "contrast_worst_case"}
    vector_quality: "N/A"
    capability_level: "semi"
    params: {postcheck: "CAP-S02"}
    gate: SOFT
    unless: "浅色底且图标需保留原色"
    source_refs: [I35, I18, I31]
```

### 3.3 图标用途与排布卡 `IU-01…IU-12`

```yaml
knowledge_cards:
  - id: IU-01
    purpose: "导航与目录：图标帮观众定位结构与当前位置"
    pairing: "配章节标题、页码、进度指示；同族同尺寸"
    scenes: "目录页、章节页、议程页"
    effect: "结构清楚、定位快；图标语义必须与章节名一致"
    choose_when: "页面有 3–7 个并列章节或步骤"
    layout_rules: "统一尺寸与间距；当前章节可用 filled 态区分；图标不替代章节名"
    feedback_hook: "AB_PAIR(判据=能否快速定位) / BATCH_TOGGLE(整套图标族)"
    typical_use: "目录 5 项：每项一个线性图标 + 章节名 + 页码"
    safety: "IQ-PQ-16 图标与章节名不一致；IQ-MS-04 间距不一致；IQ-AQ-11 风格混用"
    icon_system: {style_family: "outline 默认, filled 当前态", count: "[SOFT] 3-7"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {label_required: true, current_state: filled}
    gate: SOFT
    unless: "章节数 >7（改分组或改版式）"
    source_refs: [I39, I53, I15, I30]
  - id: IU-02
    purpose: "步骤与序号：图标标记流程顺序，配合序号使用"
    pairing: "配序号数字、流程线、时间轴；同族同尺寸"
    scenes: "流程页、实施步骤、时间线"
    effect: "顺序清楚、易扫读；图标抢过序号会混乱"
    choose_when: "有明确先后顺序的 3–6 步"
    layout_rules: "序号优先于图标；图标与序号同组；流程线端点绑定图标"
    feedback_hook: "AB_PAIR(判据=顺序是否一眼读懂) / LOCAL_RESWAP(只换图标)"
    typical_use: "时间轴：节点图标 + 序号 + 步骤名"
    safety: "IQ-MS-06 连线未绑定节点；IQ-PQ-16 图标语义不符；IQ-OV-01 出安全区"
    icon_system: {pair_with: number, connector: "cxnSp 绑定"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {steps: "[SOFT] 3-6"}
    gate: SOFT
    unless: "无先后顺序的并列要点（走 IU-03）"
    source_refs: [I39, W05, W06, I30]
  - id: IU-03
    purpose: "要点列举：图标作为列表标志，辅助扫读"
    pairing: "配短要点文字；图标在前或在上；同族同尺寸"
    scenes: "要点页、特性列举、优势说明"
    effect: "扫读快、避免空泛；图标与文本低相关会变成负担"
    choose_when: "要点为并列关系、每条有可图形化的关键词"
    layout_rules: "图标与文字紧邻（空间邻近原则）；每条要点一个图标；同页同族同尺寸；数量受控"
    feedback_hook: "AB_PAIR(判据=是否更快找到重点) / KEEP_REJECT(图标是否只是装饰)"
    typical_use: "3–5 条要点：图标 + 关键词 + 一句说明"
    safety: "IQ-PQ-01 图标与文本低相关；IQ-PQ-06 数量过多；IQ-MS-04 间距不一致"
    icon_system: {label_required: true, proximity: "adjacent", count: "[SOFT] 3-5"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {correlation_check: required}
    gate: SOFT
    unless: "要点无法图形化，或图标只是重复文字（此时不加）"
    source_refs: [I05, I06, I39, I53, I54]
  - id: IU-04
    purpose: "分类与标签：图标标记类别归属"
    pairing: "配小标题或标签胶囊；同族；可与 IP-02 底板组合"
    scenes: "分类汇总、模块化内容、标签云"
    effect: "类别边界清楚；同类图标必须真正同类"
    choose_when: "页面有 2–4 个类别需要区分"
    layout_rules: "同类用同族同色；类别名与图标同时出现；避免用颜色单独区分类别"
    feedback_hook: "AB_PAIR(判据=类别是否一眼分清) / BATCH_TOGGLE(整套类别色)"
    typical_use: "三大模块：各一个图标 + 模块名 + 要点"
    safety: "IQ-PQ-12 颜色单独承载含义；IQ-PQ-16 图标语义不符；IQ-AQ-11 风格混用"
    icon_system: {label_required: true, color_not_sole_cue: true}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {categories: "[SOFT] 2-4"}
    gate: SOFT
    unless: "类别差异需要用数据表达（走 IU-07）"
    source_refs: [I50, I53, I30, I15]
  - id: IU-05
    purpose: "状态与风险：图标标记状态（正常/风险/待办）"
    pairing: "配文字标签；形状或底板辅助区分；不靠颜色单独表达"
    scenes: "风险矩阵、进度状态、合规检查、问题清单"
    effect: "状态一眼可辨；仅靠颜色会对色觉障碍者失效"
    choose_when: "页面有明确状态枚举"
    layout_rules: "每个状态图标配文字标签；状态图标全册语义一致；颜色 + 形状双重编码"
    feedback_hook: "AB_PAIR(判据=色觉障碍者能否区分) / KEEP_REJECT(语义是否一致)"
    typical_use: "风险清单：状态图标 + 风险名 + 说明"
    safety: "IQ-PQ-12 颜色单独承载含义；IQ-PQ-17 同一图标多义；IQ-AQ-11 风格混用"
    icon_system: {label_required: true, alt_text: true, double_encoding: "color+shape"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {semantic_registry: required}
    gate: SOFT
    unless: "无明确状态枚举（不要为了好看造状态）"
    source_refs: [I50, I51, I31, I03]
  - id: IU-06
    purpose: "数据标注：图标指向图表中的具体数据点或系列"
    pairing: "配图表、图例、关键数字；与图表同色系"
    scenes: "图表页、趋势页、对比页"
    effect: "映射关系清楚；图例与图标分离会造成来回扫视"
    choose_when: "需要把某段文字或数字对应到图上某处"
    layout_rules: "图标紧邻它标注的数据；图例就近或直接标注；一个图标只指一处"
    feedback_hook: "AB_PAIR(判据=对应关系是否无需寻找) / LOCAL_RESWAP(只换标注位置)"
    typical_use: "折线图关键点旁放图标 + 数字标签"
    safety: "IQ-MS-07 标注未绑定数据点；IQ-PQ-18 图例分离；IQ-OV-01 出图框"
    icon_system: {proximity: "adjacent_to_data", connector: "绑定或就近"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {annotation_count: "[SOFT] 少"}
    gate: SOFT
    unless: "数据点密集（改用高亮而非逐点图标）"
    source_refs: [I06, I07, W05]
  - id: IU-07
    purpose: "数量表达（象形图 / 图标阵列）：用重复图标承载可数数量"
    pairing: "配单位图例与简短文字；配数据表替代"
    scenes: "比例页、调研结果、公众传播、封面规模感"
    effect: "可数、记忆强；不精确，范围大时不可用"
    choose_when: "数值为整数或可取整，且每行图标数可数"
    layout_rules: "重复相同图标、不缩放；平面无透视；单位写入图例（1 icon = N）；半图标必须说明；不与比例柱状条混用；附数据表"
    feedback_hook: "AB_PAIR(判据=能否一眼数出差异) / CAPTION_EDIT(改单位即改结论)"
    typical_use: "三行类别，图标依次排列，图例声明单位"
    safety: "IQ-PQ-08 按数值缩放；IQ-PQ-09 半图标无说明；IQ-PQ-10 混用比例条；IQ-PQ-19 数量多被误读为比例高"
    icon_system: {repeat_same: true, no_scaling: true, flat: true, unit_legend: true}
    vector_quality: "AQ-01"
    capability_level: "auto"
    params: {icons_per_row: "[SOFT] 5-50", integers_only: true, data_table_alt: true}
    gate: HARD_DATA
    unless: "需要精确比较、数据范围大或差距细（改条形图 + 数字表）"
    source_refs: [I40, I41, I42, I43, I44]
  - id: IU-08
    purpose: "人物与角色：图标表示人群、角色或组织"
    pairing: "配人物剪影或角色名；避免刻板化与数量暗示"
    scenes: "组织架构、用户画像、团队介绍"
    effect: "角色清楚；抽象人形容易产生刻板印象"
    choose_when: "需要表示角色类型而非具体人物"
    layout_rules: "角色图标 + 角色名同时出现；不按数量缩放（避免被读成人数）；风格全册统一"
    feedback_hook: "KEEP_REJECT(是否产生刻板印象) / CAPTION_EDIT(改角色名)"
    typical_use: "用户画像：角色图标 + 角色名 + 需求要点"
    safety: "IQ-PQ-20 图标被误读为数量；IQ-PQ-16 语义不符；IQ-AQ-11 风格混用"
    icon_system: {label_required: true, no_size_as_quantity: true}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {role_count: "[SOFT] 3-5"}
    gate: SOFT
    unless: "需要表达人数规模（走 IU-07 并声明单位）"
    source_refs: [I40, I41, I50, I53]
  - id: IU-09
    purpose: "背景与纹理：放大降透明度或平铺图标，丰富空白"
    pairing: "配章节页、封面、过渡页；与主内容分层"
    scenes: "内容较少的页面、转场页、封面"
    effect: "细节丰富、避免单调；一旦压过正文即噪音"
    choose_when: "页面留白过多且无额外信息需传达；decoration 需显式开启"
    layout_rules: "图标必须淡化到不干扰内容；置于底层；不压正文阅读区；平铺需对齐网格；通过关闭测试"
    feedback_hook: "BATCH_TOGGLE(整套背景图标开关) / SLIDER(透明度)"
    typical_use: "封面：单一超大图标网格重复作纹理，传达规模感"
    safety: "IQ-PQ-11 压正文；IQ-PQ-21 未通过关闭测试；IQ-MS-08 平铺未对齐网格"
    icon_system: {layer: background, decoration: true, alpha: "[SOFT] 低"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {decoration_default: false, close_test: required}
    gate: SOFT
    unless: "信息密度高、论证链中间页、受众专业度低"
    source_refs: [I31, I39, I41, I54, W28]
  - id: IU-10
    purpose: "放大作主体：把精致图标放大成页面视觉主体"
    pairing: "配大标题或关键数字；配简洁背景"
    scenes: "封面、章节页、概念页"
    effect: "视觉冲击强、省去配图；细节密度需复核"
    choose_when: "图标本身精致且放大后仍成立；或需要替代照片"
    layout_rules: "放大后复核线宽与细节密度；保持比例；主体与文字分层；留白充足"
    feedback_hook: "AB_PAIR(判据=放大后是否仍精致) / SLIDER(放大倍数)"
    typical_use: "把靶心箭头类图标放大作封面主体"
    safety: "IQ-AQ-09 细节在小尺寸闭合（放大则相反需查锯齿）；IQ-OV-03 放大后包围盒；IQ-PQ-22 主体压过标题"
    icon_system: {scale: "[SOFT] 由 decision-tables.json 提供", keep_ratio: true}
    vector_quality: "AQ-06"
    capability_level: "auto"
    params: {prefer_vector: true}
    gate: SOFT
    unless: "图标为细线风格且细节不足（放大后显空）"
    source_refs: [I39, I48, I15]
  - id: IU-11
    purpose: "图标与文字的三种基本关系：前置标志、旁注补充、按钮提示"
    pairing: "配短文字；间距统一；文字优先可读"
    scenes: "列表、说明、按钮、操作提示"
    effect: "关系清楚；图标贴字或离字过远都会削弱对应关系"
    choose_when: "默认搭配方式"
    layout_rules: "前置：图标作列表标志；旁注：图标在文字侧作补充；按钮：图标与文字同组；三种关系的间距成套统一"
    feedback_hook: "AB_PAIR(判据=图标与文字是否成组) / SLIDER(间距)"
    typical_use: "要点列表用前置；概念解释用旁注；操作提示用按钮"
    safety: "IQ-MS-04 间距不一致；IQ-PQ-14 图标贴边；IQ-PQ-23 图标与文字关系不明"
    icon_system: {relations: "prefix|side|button", gap_uniform: true}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {relation_count_per_page: "[SOFT] 1-2"}
    gate: SOFT
    unless: "图标与文字无对应关系（不要硬加）"
    source_refs: [I06, I39, I53]
  - id: IU-12
    purpose: "图标墙 / Logo 墙：大量标识的整齐陈列"
    pairing: "配统一色块衬底或反白；配标题说明这是合作伙伴/客户"
    scenes: "合作伙伴、客户案例、生态墙"
    effect: "背书感强；无衬底且大小不一立刻显乱"
    choose_when: "标识数量多且目的是背书"
    layout_rules: "矩阵 + 统一衬底最稳；深底做反白；无衬底时让视觉大小相近并约束在一个范围；三维透视需同列先组合、越靠外角度越大"
    feedback_hook: "AB_PAIR(判据=是否整齐且权重一致) / BATCH_TOGGLE(整套衬底开关)"
    typical_use: "40 个 logo：统一色块规整 + 矩阵对齐"
    safety: "IQ-MS-05 视觉大小不一；IQ-FT-08 商标风险；IQ-AQ-13 衬底样式不统一"
    icon_system: {plate: recommended, whitelist: true, trademark_risk: true}
    vector_quality: "N/A"
    capability_level: "false"
    params: {capability_id: "CAP-F04", license_fields: 6}
    gate: SOFT
    unless: "无授权清单时只输出需要的标识清单与授权要求"
    source_refs: [I35, I38, I23, I24]
```

### 3.4 图标组合与创意卡 `IX-01…IX-08`

```yaml
knowledge_cards:
  - id: IX-01
    purpose: "图标云：把一组小图标排进有语义的轮廓"
    pairing: "配企业轮廓、字母、行业图形；配主标题与留白"
    scenes: "封面、章节页、结尾页、品牌关键词页"
    effect: "形象、记忆点强；轮廓无语义或图标过杂即噪音"
    choose_when: "轮廓能回答『为什么是这个形状』且图标数量足以填满"
    layout_rules: "先定轮廓语义再选图标；同族图标；密度可数；核心位置留给主图标；中文场景降低密度"
    feedback_hook: "AB_PAIR(判据=轮廓是否一眼可辨) / LOCAL_RESWAP(只换轮廓)"
    typical_use: "把服务图标排进云形或企业字母轮廓"
    safety: "IQ-PQ-24 轮廓无语义；IQ-AQ-11 图标风格混杂；IQ-OV-06 图标溢出轮廓；IQ-MS-08 未对齐"
    icon_system: {shape_semantics: required, same_family: true}
    vector_quality: "AQ-06"
    capability_level: "semi"
    params: {postcheck: "CAP-S01", icon_count: "[SOFT] 足够填满"}
    gate: SOFT
    unless: "轮廓与主题无关、图标数量不足、论证页"
    source_refs: [I36, I37, I38, T62, T50]
  - id: IX-02
    purpose: "矩阵 + 色块衬底：最稳的图标墙做法"
    pairing: "配统一圆角底板、网格对齐、标题说明"
    scenes: "合作伙伴墙、案例墙、特性矩阵"
    effect: "整齐、权重一致；底板过多会让页面变碎"
    choose_when: "标识或图标数量多、需要整齐感"
    layout_rules: "统一底板尺寸与内边距；网格对齐；深底做反白；底板色取 theme token"
    feedback_hook: "BATCH_TOGGLE(整套衬底开关) / SLIDER(底板内边距)"
    typical_use: "统一大小色块逐个规整 + 矩阵对齐"
    safety: "IQ-AQ-13 底板不统一；IQ-MS-08 未对齐网格；IQ-FT-08 商标风险"
    icon_system: {plate: unified, grid: required}
    vector_quality: "N/A"
    capability_level: "semi"
    params: {postcheck: "CAP-S02", license_fields: 6}
    gate: SOFT
    unless: "无授权清单（走 false）"
    source_refs: [I35, I34, I23]
  - id: IX-03
    purpose: "环绕式排布：把多个侧面围绕中心主体排列"
    pairing: "配中心图片或主图标；配圆形/半圆/弧形轨道"
    scenes: "产品特性、方案构成、核心能力"
    effect: "结构清晰、主体突出；轨道与图标未对齐会显乱"
    choose_when: "有一个明确中心 + 3–6 个侧面"
    layout_rules: "图标与中心保持等距；轨道可选；侧面文字紧邻图标；倾角与主体一致"
    feedback_hook: "AB_PAIR(判据=中心是否仍是第一眼) / SLIDER(环绕半径)"
    typical_use: "产品图居中，功能图标环绕四周，线条连接"
    safety: "IQ-MS-09 图标与轨道未对齐；IQ-PQ-02 第二个强调；IQ-OV-01 出安全区"
    icon_system: {center: single, orbit: "circle|semi|arc", count: "[SOFT] 3-6"}
    vector_quality: "N/A"
    capability_level: "auto"
    params: {equal_radius: true}
    gate: SOFT
    unless: "侧面数量过多或无明确中心"
    source_refs: [I36, I37, I35]
  - id: IX-04
    purpose: "散乱式排布：视觉平衡 + 虚实大小对比"
    pairing: "配中心实、四周虚；近大远小；配主标题"
    scenes: "封面、章节页、氛围页"
    effect: "有空间感与层次；无规则乱放会失去秩序"
    choose_when: "图标数量多且需要氛围感，而非结构化表达"
    layout_rules: "两侧视觉比重相当；中间实四周虚；大小有主次；保留阅读顺序；必跑阅读顺序探针"
    feedback_hook: "AB_PAIR(判据=视觉是否平衡且重点唯一) / SLIDER(虚实比例)"
    typical_use: "核心图标居中放大，外围小图标降低透明度"
    safety: "IQ-MS-10 阅读顺序断裂；IQ-PQ-02 多个强调；IQ-AQ-06 焦点缺失"
    icon_system: {balance: required, depth_cue: "size+alpha"}
    vector_quality: "AQ-06"
    capability_level: "auto"
    params: {focal_count: 1}
    gate: SOFT
    unless: "论证页、需要结构化阅读的页面"
    source_refs: [I36, I37, I31]
  - id: IX-05
    purpose: "三维透视图标墙：让图标阵列形成空间纵深"
    pairing: "配透视左/右预设；配弧形或 2.5D 布局"
    scenes: "Logo 墙、作品集、图标阵列"
    effect: "高端、有纵深；角度不统一立刻显乱"
    choose_when: "图标数量多且需要打破平面；非数据编码"
    layout_rules: "左列透视右、右列透视左；越靠外角度越大；同列先组合再旋转；中心保持可读"
    feedback_hook: "AB_PAIR(判据=空间关系是否读得对) / SLIDER(透视强度)"
    typical_use: "按列组合后分别设透视，外侧角度递增"
    safety: "IQ-DR-04 3D 参数跨版本退化；IQ-OV-03 透视后包围盒；IQ-AQ-12 混透视；IQ-PQ-25 数据图形用 3D"
    icon_system: {preset_first: true, group_before_rotate: true, perspective_gradient: "center_to_edge"}
    vector_quality: "AQ-12"
    capability_level: "semi"
    params: {postcheck: "CAP-S05", bbox_allowance: required}
    gate: SOFT
    unless: "数据编码图形（3D 会扭曲数量）、打印材料"
    source_refs: [I35, I38, T40, T41, W30]
  - id: IX-06
    purpose: "图标拼图形：用多个图标拼出更大的语义图形"
    pairing: "配大轮廓或文字形状；配统一同族图标"
    scenes: "封面、章节页、品牌页"
    effect: "创意浓度高；图标过杂会失去形状可辨性"
    choose_when: "有明确目标轮廓且图标数量足够"
    layout_rules: "先定轮廓再选图标；核心位置用主图标；密度可数；整体作为背景层"
    feedback_hook: "AB_PAIR(判据=轮廓是否一眼可辨) / LOCAL_RESWAP(只换图标组合)"
    typical_use: "用行业图标拼出企业字母或行业轮廓"
    safety: "IQ-PQ-24 轮廓无语义；IQ-OV-06 溢出轮廓；IQ-AQ-11 风格混杂"
    icon_system: {target_shape: required, same_family: true}
    vector_quality: "AQ-06"
    capability_level: "semi"
    params: {postcheck: "CAP-S01"}
    gate: SOFT
    unless: "图标数量不足、轮廓不可辨"
    source_refs: [I37, I38, I36]
  - id: IX-07
    purpose: "图标作为文字：把图标嵌入文字笔画或替代笔画"
    pairing: "配标题体；配与字义强相关的图标；配简洁底色"
    scenes: "封面主标、创意标题、品牌页"
    effect: "字义双关、记忆强；破坏性操作且依赖字体"
    choose_when: "人工设计环节；插件只输出规格"
    layout_rules: "图标与笔画尺寸协调；替代笔画后仍需认得出原字；保留 source_text"
    feedback_hook: "FREE_TEXT(人工说明替换哪一笔) / KEEP_REJECT(是否还认得出原字)"
    typical_use: "人工：文字转形状后用图标替换某个部件"
    safety: "IQ-FT-10 false 能力误报；IQ-DR-06 文字不可编辑；IQ-PQ-26 字形不可辨"
    icon_system: {manual_only: true, capability_id: "CAP-F02"}
    vector_quality: "N/A"
    capability_level: "false"
    params: {reversibility: false, source_text_backup: required}
    gate: SOFT
    unless: "无人工环节时降级为『图标 + 完整文字』并列呈现"
    source_refs: [T35, T36, T39, W21, I31]
  - id: IX-08
    purpose: "Isotype 行重复：每行一个类别，图标依次排列承载数量"
    pairing: "配单位图例、数据表替代、简短结论标题"
    scenes: "数据页、调研页、公众传播页"
    effect: "可数、可及性强；不精确"
    choose_when: "数值可取整、每行图标数可数、目标是可及性与记忆"
    layout_rules: "每行对应一个类别；图标等大重复；图例声明单位；半图标说明；不与比例条混用；附数据表"
    feedback_hook: "AB_PAIR(判据=差异是否一眼可数) / CAPTION_EDIT(改单位)"
    typical_use: "三行类别，每行 N 个图标，右侧给数值"
    safety: "IQ-PQ-08 缩放图标；IQ-PQ-09 半图标无说明；IQ-PQ-10 混用比例条；IQ-PQ-19 数量被误读为比例"
    icon_system: {repeat_same: true, unit_legend: true, data_table_alt: true}
    vector_quality: "AQ-01"
    capability_level: "auto"
    params: {icons_per_row: "[SOFT] 5-50", integers_only: true}
    gate: HARD_DATA
    unless: "需要精确比较或数据范围大"
    source_refs: [I41, I42, I43, I44, I40]
```

---

## 4. 自主审美判断：从提示词与大纲到图标方案

### 4.1 七步判定链（S0 → S4，生成之前完成）

```
S0  抽槽：从用户提示词或大纲提取与图标相关的槽位
        scene / audience / goal / deliver_mode / tone / brand / data / constraints
        缺槽用默认值补全并声明，禁止编造 [AGENTS.md §4]
S1  判结构：读每页 claim（行动标题）与 evidence_type → page_role；判断页面是结构型、论证型、数据型还是氛围型
S2  判是否需要图标：跑五问（§4.5）；答案全为『否』则不加图标（不加也是一种正确决策）
S3  判角色：确定每页 icon_role（§2.2），一页最多一个 emphasis；decoration 默认关闭
S4  判风格与系统：按 §4.3 场景矩阵选 icon_family + icon_system（网格/线宽/圆角/色档），brand 锁定则直接采用
S5  判素材：优先同库同族 SVG；跨库须过 IP-05 归一化；许可过 §6.4 守卫
S6  判排布：按 IU-09…12 / IX-01…08 选排布方式，锁定尺寸阶梯、间距与安全区
S7  输出 icon_brief.yaml，写入 DesignSpec.rule_refs 与 Plan.elements[].icon_style，并声明 capability_level
```

**关键约束**：论证链中间页出现 `enrichment` / `decoration` 图标即报 `CNF-I03` 并给分拆方案（新建过渡页承载氛围图标，原页保留结构文字），不静默照做。

### 4.2 `icon_brief.yaml`（可直接并入 DesignSpec）

```yaml
icon_brief:
  deck_id: "string"
  scene: "business|tech|literary|cute|chinese_style|government|creative|data_review"
  audience: "exec|professional|public|student|child|mixed"
  deliver_mode: "projection|screen_read|print|online"
  tone: ["string"]
  brand_locked: false
  page:
    page_id: "string"
    page_role: "cover|agenda|claim|evidence|data|section|transition|closing"
    claim: "行动标题原文"
    page_type: "structural|argumentative|data|ambient"
    key_information: ["必须被看到的 1–3 条"]
  decision:
    need_icons: true
    icon_role: "navigation|explanation|emphasis|data|enrichment|decoration"
    icon_family: "IG-01"
    icon_system: {grid: 24, stroke: "[SOFT] 2", corner: "[SOFT] 2", color_tiers: 3}
    processing: ["IP-06", "IP-08", "IP-09"]
    usage: "IU-03"
    combo_recipe: null
    label_required: true
    alt_text: true
    capability_level: "auto"
    kb_hits: ["IG-01", "ICON-H03", "IQ-PQ-01"]
  rationale: "为什么需要图标、承担什么角色"
  risks: ["投影距离下细线不可读", "跨库线宽不一致"]
  alternatives: ["不加图标", "改用面性图标", "改用 IP-02 底板"]
  downgrade_reason: null
  pending_manual: []
```

### 4.3 场景 × 角色 × 风格矩阵（快速匹配）

| 场景 | 首选风格族 | 允许的主角色 | 常用排布 | 主要约束 | 依据 |
|---|---|---|---|---|---|
| `business` 商务汇报 | IG-01 线性（直角） | navigation / explanation / emphasis | IU-01 / IU-03 / IU-11 | 一页 ≤5 个图标；同族同尺寸；强调色只给一个 | [I30][I53][I15] |
| `tech` 科技/发布 | IG-01 或 IG-02；主视觉可 IG-04 | navigation / emphasis / enrichment | IU-02 / IX-03 / IX-05 | 单幅单透视、单一光向、≤3 主色 | [I46][I08][I30] |
| `literary` 文艺/文化 | IG-01 圆角或 IG-06 | explanation / enrichment | IU-09 / IU-11 / IX-04 | 装饰层需通过关闭测试 | [I31][I39] |
| `cute` 可爱/亲子 | IG-06 或 IG-02 圆角 | explanation / enrichment | IU-03 / IU-09 | 细节密度在最终尺寸复核 | [I53][I15] |
| `chinese_style` 中国风 | IG-01 圆角或 IG-06 | explanation / enrichment | IU-09 / IX-04 / IU-11 | 与书法/竖排文字气质一致 | [T64][I31] |
| `government` 党政/庄重 | IG-01 直角 | navigation / explanation | IU-01 / IU-03 | 极简；无 3D 无发光 | [I30][I53] |
| `creative` 创意/营销 | IG-06 或 IG-03 | emphasis / enrichment | IX-01 / IX-04 / IX-07 | 避免陈词滥调隐喻 | [I50][I37] |
| `data_review` 数据/研报 | IG-07 象形剪影或 IG-01 | data / explanation | IU-06 / IU-07 / IX-08 | Isotype 硬规则；不混比例条 | [I40][I41][I42] |
| `brand_locked` 品牌 VI | 由 brand 槽位指定 | 由 VI 决定 | 由 VI 决定 | 图标色与字体只从 theme token 读 | [AGENTS.md HARD-06] |

矩阵是**倾向而非规则**：命中后仍要跑 §4.5 五问；任何一格都允许用户指定覆盖，但 `HARD-01…10` 与 `false` 能力不可覆盖。

### 4.4 `kb_query` 触发词表（一次 3–6 块）

| 触发意图 | 查询串 | 期望命中 |
|---|---|---|
| 提示词含「目录 / 议程 / 章节」 | `导航 图标 目录 章节 尺寸 间距` | IU-01, IG-01, IP-08, IP-09 |
| 含「流程 / 步骤 / 时间线」 | `步骤 序号 图标 流程 连线 绑定` | IU-02, IP-08, IQ-MS-06 |
| 含「要点 / 特性 / 优势」 | `要点 图标 列表 相关性 标签 紧邻` | IU-03, ICON-H01, IQ-PQ-01 |
| 含「风险 / 状态 / 合规」 | `状态 图标 颜色 形状 双重编码 标签` | IU-05, IQ-PQ-12, ICON-A07 |
| 含「数据 / 比例 / 调研」 | `象形图 图标阵列 单位 重复 不缩放 数据表` | IU-07, IX-08, IQ-PQ-08/09/10 |
| 含「合作伙伴 / 客户 / logo」 | `logo墙 矩阵 衬底 反白 商标 授权` | IU-12, IX-02, IX-05, IQ-FT-08 |
| 含「封面要有设计感」 | `图标云 轮廓 语义 放大 主体 背景` | IX-01, IU-10, IU-09, ICON-H11 |
| 提到「图标不好看 / 矢量图很丑」 | `矢量 调色板 光向 焦点 落地阴影 透视 pre-flight` | §5 全节, IG-04, IQ-AQ-01…15 |
| 交付前验收 | `图标 外溢 错位 漂移 许可 一致性 标签` | IQ-01…30 按族召回 |

### 4.5 五问自检（每次加图标前必答）

```
1. 这一页要让人相信/记住什么？图标服务于哪一句话？（答不出 → 不加）
2. 图标与文本的相关性高吗？低相关不如不加。[I05]
3. 去掉图标后信息是否同样清楚？（是 → 图标是装饰，默认移除）
4. 换成文字标签或换一种更简单的形式是否更好？（是 → 换）
5. capability_level 与 false 能力冲突吗？图标在真实观看距离下读得出吗？（冲突/读不出 → 降级或换族）
```

输出必须带 `rationale / risks / alternatives`，必要时带 `downgrade_reason` 与 `pending_manual`。

### 4.6 冲突与豁免

```yaml
conflict_policy:
  code_prefix: "CNF-I"
  examples:
    - "「极简」+「每条要点都配 3D 图标」→ CNF-I01，列出冲突项给用户二选一"
    - "「中国风」+「科技线性图标」→ CNF-I02，建议封面用国风图标、内页用线性并写 rationale"
    - "「论证页要图标云背景」→ CNF-I03，建议新建过渡页承载氛围图标，原页保留结构文字"
    - "「一页 12 个图标」→ CNF-I04，说明扫读成本并给分组或精简方案"
    - "「用品牌 Logo 做背景纹理」→ CNF-I05，提示商标与授权风险，改用自有图形"
  precedence: "HARD-01..10 > false 能力 > 用户明确指定 > 知识库推荐 > 默认"
  waiver: "任何 SOFT 项豁免须写 design_rationale 与 unless 命中原因，不得静默"
```

### 4.7 条件化启发式卡 `ICON-H01…H18`

```yaml
heuristics:
  - id: ICON-H01
    condition: "准备给某条要点配图标"
    tendency: "先判图标与该文本的相关性；低相关则不加"
    because: "装饰图标与文本低相关时认知负荷高于纯文本，产生冗余效应；高相关时成绩与满意度最好 [I05]"
    unless: ["该图标承担 navigation 或 data 角色", "用户明确要求且已说明理由"]
    alternatives: ["只用字重或色差做层级", "把图标移到相邻过渡页"]
    counter_example: "给『加强团队协作』配一个齿轮图标，观众要想一下才明白"
    source_refs: [I05, I54, I53]
  - id: ICON-H02
    condition: "页面图标数量超过可快速处理的范围"
    tendency: "数一遍图标然后砍掉一半，装饰性图标先砍"
    because: "三个图标可快速处理，十个需要努力；图标越多噪音越大 [I50]"
    unless: ["图标墙/图标云的用途本身就是陈列（走 IU-12 / IX-01）"]
    alternatives: ["分组后每组只留一个代表图标", "改用表格或图示"]
    counter_example: "一页 12 个图标 + 12 个标签，没人愿意扫"
    source_refs: [I50, I53, I52]
  - id: ICON-H03
    condition: "page_role ∈ {claim, evidence, data} 或页面为论证链中间页"
    tendency: "只用 explanation / data / navigation 角色，不加 enrichment 与 decoration"
    because: "无关图形会分散认知资源，削弱论证；信号要节制使用 [I06][I54][W28]"
    unless: ["该页实为 section / transition"]
    alternatives: ["把氛围图标移到过渡页", "只用一个 emphasis 图标指向断言"]
    counter_example: "成本分析页铺满低透明度图标背景，结论被淹没"
    source_refs: [I06, I54, W28, I07]
  - id: ICON-H04
    condition: "页面出现两种以上图标风格（线性/面性/3D/手绘）"
    tendency: "锁定一个 icon_family，替换其余；跨库先过 IP-05 归一化"
    because: "混风格是演示中最常见的设计错误；统一性七轴可检查 [I20][I31][I30]"
    unless: ["刻意对比且写了 design_rationale"]
    alternatives: ["同族不同字重", "把例外图标降为 decoration 并淡化"]
    counter_example: "三个线性图标里夹一个彩色立体图标"
    source_refs: [I20, I30, I31, I15, I16]
  - id: ICON-H05
    condition: "需要把图标用于更小或更大的尺寸"
    tendency: "换用对应尺寸阶梯的母版或简化细节，不直接缩放"
    because: "把 24px 图标缩到 16px 会变糊，密度没重画是主因 [I13][I15]"
    unless: ["缩放幅度在同一阶梯内且细节仍清晰"]
    alternatives: ["换面性图标", "提高相对线宽"]
    counter_example: "把细节丰富的线性图标缩到 16px 放在表格里"
    source_refs: [I13, I15, I50]
  - id: ICON-H06
    condition: "图标与文字、图标与图标并排"
    tendency: "按 keyline 归一视觉重量，异形图标做光学对齐补偿"
    because: "几何居中的三角形/箭头看起来会偏；圆与方同尺寸视觉重量不同 [I13][I15]"
    unless: ["图标作背景纹理（走 IU-09）"]
    alternatives: ["统一放进同尺寸底板", "改用形状更规整的图标"]
    counter_example: "播放键图标按包围盒居中后看起来偏左"
    source_refs: [I13, I15, I08]
  - id: ICON-H07
    condition: "图标承载含义而非纯装饰"
    tendency: "配文字标签并写 alt text；自评达不到『无文字也能懂』就必须配标签"
    because: "ISO 9186 把无补充文本可理解设为目标；纯图形标签实测理解率可能极低 [I01][I02][I04]"
    unless: ["图标是通用且高可识别的（如搜索、关闭）且有邻近文字说明"]
    alternatives: ["把图标换成文字", "在图例中集中解释"]
    counter_example: "只放一个『下载』图标，不说下载的是报告还是应用"
    source_refs: [I01, I02, I04, I50, I51]
  - id: ICON-H08
    condition: "用颜色区分状态或类别"
    tendency: "颜色 + 形状/标签双重编码；颜色只从 theme token 的三档取"
    because: "色觉障碍者无法仅凭颜色区分；颜色过多会散 [I50][I15][I31]"
    unless: ["页面已有文字明确说明每个状态"]
    alternatives: ["用面性/线性的形态差异区分", "加状态文字"]
    counter_example: "红图标=风险、绿图标=正常，色弱观众无法区分"
    source_refs: [I50, I15, I31, I16]
  - id: ICON-H09
    condition: "deliver_mode 为投影远距离或手机小屏"
    tendency: "优先面性或加粗线性，并上调最小尺寸"
    because: "细线图标在远距离与小屏不可读；读不出的图标比没有图标更糟 [I50]"
    unless: ["图标仅为装饰且已淡化"]
    alternatives: ["改用面性图标", "加底板提高对比", "减少数量放大关键图标"]
    counter_example: "会议室后排看不清 1.5px 线宽的线性图标"
    source_refs: [I50, I15, I13]
  - id: ICON-H10
    condition: "想给图标加阴影或发光"
    tendency: "只在需要表达层级时加，且整册一个阴影族、一个落地阴影"
    because: "逐元素投影是廉价感的典型来源；阴影的正当作用是表达谁在上面 [I45][W16][I11]"
    unless: ["整套 deck 已锁定 soft_depth 效果族"]
    alternatives: ["用底板表达层级", "用尺寸差表达层级"]
    counter_example: "每个图标各带一个投影，页面发脏"
    source_refs: [I45, I11, W16, I31]
  - id: ICON-H11
    condition: "想用图标做背景、平铺或低透明度纹理"
    tendency: "默认关闭；开启须显式声明并通过关闭测试，且不压正文阅读区"
    because: "装饰层不提升理解；关掉后更清晰说明它只是装饰 [I31][I39][I54][W28]"
    unless: ["封面/章节/过渡页且无正文竞争"]
    alternatives: ["留白", "用单一超大图符作纹理并淡化"]
    counter_example: "背景铺满图标，正文对比度下降"
    source_refs: [I31, I39, I41, I54, W28]
  - id: ICON-H12
    condition: "用图标表达数量"
    tendency: "重复相同图标 + 单位图例 + 整数；半图标须说明；不与比例条混用；附数据表"
    because: "缩放图标会混淆高度与面积；混用两种数量编码会造成混乱 [I40][I41][I42][I43]"
    unless: ["数据范围太大或差距太细，此时改条形图 + 数字表"]
    alternatives: ["条形图", "数字表格", "比例条 + 图标标注"]
    counter_example: "把人形图标放大三倍表示三倍人数"
    source_refs: [I40, I41, I42, I43, I44]
  - id: ICON-H13
    condition: "选定了灯泡/火箭/握手/齿轮/上升折线这类通用隐喻"
    tendency: "优先换成行业或业务更具体的隐喻"
    because: "这些隐喻被过度使用，已失去冲击力与记忆点 [I50]"
    unless: ["受众对该隐喻有特殊共识，或时间不允许"]
    alternatives: ["用业务对象图标", "用自绘的组合隐喻"]
    counter_example: "整份 deck 每个要点都是灯泡和火箭"
    source_refs: [I50, I37, I54]
  - id: ICON-H14
    condition: "同一图标准备用于两个不同含义"
    tendency: "拆分语义或换图标；维护 semantic_registry 查重"
    because: "同册内一词多义会让观众曲解并怀疑专业度 [I31][I50]"
    unless: ["两处含义确实相同（此时应复用同一图标以强化一致性）"]
    alternatives: ["为第二含义选新图标", "加文字标签区分"]
    counter_example: "勾号既表示『已完成』又表示『是』"
    source_refs: [I31, I50, I03]
  - id: ICON-H15
    condition: "图标用于解释或标注"
    tendency: "图标紧邻它标注的文字或数据，禁止图例分离"
    because: "空间邻近是效应量最大的多媒体原则之一；图例分离造成来回扫视 [I06]"
    unless: ["图例极短且就在图旁"]
    alternatives: ["直接标注在数据点旁", "用颜色+图标双编码并就近图例"]
    counter_example: "图标在页边、解释在另一栏，观众自己配对"
    source_refs: [I06, I07, I39]
  - id: ICON-H16
    condition: "页面出现第二个强调图标"
    tendency: "合并或移除，主 emphasis 只留一个"
    because: "显著度来自与周围的差异，第二个强调会摊薄第一个 [W29][I06]"
    unless: ["两个强调指向同一断言且写了 design_rationale"]
    alternatives: ["其余图标降为 explanation 角色", "把第二个延到下一页"]
    counter_example: "两个面性大图标互相抢眼"
    source_refs: [W29, I06, I53]
  - id: ICON-H17
    condition: "需要自绘矢量图标或矢量插画"
    tendency: "先跑 §5.1 症状诊断与 §5.2 六步重写，再过 §5.4 pre-flight；不过则改用白名单图标库"
    because: "不美观的根因是缺调色纪律、光影纪律与焦点，不是画得不够多 [I45][I46][I47]"
    unless: ["品牌已提供插画库且可重着色"]
    alternatives: ["用同族现成图标", "用形状专项的 diagram_engine 表达结构", "留白"]
    counter_example: "用多纯色立方体堆出一座抽象城市"
    source_refs: [I45, I46, I47, I48, I49]
  - id: ICON-H18
    condition: "素材来自第三方图标库或包含品牌 Logo"
    tendency: "先过许可守卫（六字段 + SPDX 分级 + 商标风险）；false 能力只输出人工清单"
    because: "免费下载≠可商用；Logo 许可只覆盖文件不覆盖商标；虚报能力会破坏交付可信度 [I23][I24][I25]"
    unless: ["用户已提供授权文件"]
    alternatives: ["换 safe 类图标集", "输出所需标识清单与授权要求"]
    counter_example: "抓取合作方 Logo 排成墙并声称已获授权"
    source_refs: [I22, I23, I24, I25, I27]
```

---

## 5. 矢量图美观度重写流程（针对「几何堆砌 + 多纯色、不美观」）

> 这是本轮最需要落地的部分。问题的根因不是「画得不够多」，而是**没有调色板纪律、没有光影纪律、没有层级与焦点**。下面把它变成可执行的六步与可验收的清单。

### 5.1 症状 → 根因 → 修复动作对照表

| 症状 | 根因 | 修复动作 | 验收项 |
|---|---|---|---|
| 颜色又多又亮，像糖果 | 用了纯原色 / 每元素一个色 | 收敛到 3–5 色 + 1 强调；底色去饱和；用同色系 tint/shade 造层次 | `IQ-AQ-01` `IQ-AQ-02` |
| 一堆立方体/圆柱体堆在一起，没有主次 | 均匀对称、逐元素平铺、无焦点 | 定唯一焦点；其余元素降饱和/降对比；允许有意的不对称与重叠 | `IQ-AQ-06` |
| 每个元素都有投影，脏且乱 | 把阴影当装饰 | 只留**一个**落地环境阴影；其余去阴影；阴影落在剪影内 | `IQ-AQ-04` |
| 立体感靠渐变与透明度堆出来，显脏 | 违反「只用实色填充」 | 改用两层同色系实色叠出明暗；渐变只留在 1–2 处焦点 | `IQ-AQ-08` |
| 线条粗细一样，像线框图 | 线宽无层级 | 建立线宽阶梯：主体粗、细节细；端点与连接全幅统一 | `IQ-AQ-05` |
| 等距和正视混在一张图里 | 透视不统一 | 单幅只选一种透视（等距或正视），重画另一部分 | `IQ-AQ-12` |
| 细节太小、缩小后糊成团 | 按大尺寸画却用于小尺寸 | 在最终尺寸下复核密度；减细节或提高相对线宽 | `IQ-AQ-09` |
| 元素贴边或出画布 | viewBox 无留边 | 留小边距，重算包围盒 | `IQ-AQ-10` |
| 高光与阴影方向不一致 | 没有统一光源 | 固定顶光 + 45° 斜光；高光在光侧、阴影在反侧 | `IQ-AQ-03` |
| 形状堆砌、互不相关 | 缺少隐喻与构图 | 一个主体一个想法；用隐喻压缩概念；其余元素服务于主体 | `IQ-AQ-06` `IQ-PQ-01` |

### 5.2 六步重写（按顺序执行，不许跳步）

```
第 1 步  减色：把颜色收敛到 3–5 个色相 + 1 个强调色；删掉纯原色；
         底色与大面积元素降饱和；同一色相用 tint/shade 生成层次（不新增色相）
第 2 步  定光：全幅固定一个光向（默认顶光 + 45° 斜光）；
         高光放光侧、阴影放反侧；阴影只保留一个落地环境阴影并落在剪影内
第 3 步  定线：建立线宽阶梯（主体粗、细节细）；端点与连接统一；
         描边改为选择性使用（不是所有形状都描边）
第 4 步  分层：按前景 / 中景 / 背景重排绘制顺序；用重叠与明度差造纵深；
         禁止用渐变、混合模式、透明度堆叠造纵深
第 5 步  定焦点：指定唯一焦点元素（最大、最饱和、最靠前）；
         其余元素降饱和、降对比、缩小；允许有意的不对称
第 6 步  收边：留 viewBox 边距；在最终显示尺寸渲染复核细节是否闭合；跑 §5.4 pre-flight
```

**关键纪律**：每一步只改一件事并重新渲染比较；一次改六项会无法定位哪一步变好（沿用 Designer-RSI 的 deepening 思路：成功/失败对比才可修订 [T71]）。

### 5.3 调色板构造法（可直接执行）

```yaml
palette_construction:
  method_a_brand: "品牌主色（主体/焦点） + 品牌辅色（支撑） + 中性浅色（背景与非必要元素） + 深色（文字与描边）；单幅主色不超过 3 个 [I46]"
  method_b_tint_shade: "选 1 个 base hue，用 tint（加白）与 shade（加黑/加暗）生成 3–5 档明度；只允许 1 个 accent 色承担焦点 [I45]"
  method_c_duotone: "阴影映射到同族深色、高光映射到同族浅色，保持色相统一 [I45]"
  forbidden: ["纯原色 #ff0000 / #00ff00 / #0000ff 直接使用", "每元素一个色相", "等亮度高饱和色互相竞争", "无理由的 'colorful' 描述"]
  saturation_rule: "饱和度要有主次：焦点最饱和，其余退后（降饱和/降对比）[I45]"
  verification: "IQ-AQ-01（无纯原色） + IQ-AQ-02（色数） + IQ-AQ-06（唯一焦点）"
```

### 5.4 矢量 pre-flight 清单（12 项，任一不过即返工）

| # | 检查项 | 判据 |
|---|---|---|
| 1 | 调色板 | 3–5 色相 + 1 强调；无纯原色 |
| 2 | 色数 | 单幅主色 ≤3（品牌口径）或 ≤5（通用口径），标 SOFT |
| 3 | 光向 | 全幅单一光向；高光与阴影方向一致 |
| 4 | 阴影 | 只有一个落地环境阴影；阴影在剪影/底板内 |
| 5 | 线型 | 线宽成阶梯；端点与连接全幅统一；描边为选择性 |
| 6 | 焦点 | 唯一焦点；其余元素退后 |
| 7 | 分层 | 前景/中景/背景清晰；纵深靠重叠与明度差 |
| 8 | 填充 | 无混合模式、无透明度堆叠；渐变仅用于 1–2 处焦点 |
| 9 | 透视 | 单幅单一透视（等距或正视） |
| 10 | 构图 | viewBox 留边；无元素出画布 |
| 11 | 密度 | 在最终显示尺寸渲染，细节不闭合即减细节或加粗 |
| 12 | 语义 | 能回答「这一幅解释了哪句话」；不是填空补丁 |

### 5.5 什么时候不该自绘矢量（降级链）

```yaml
vector_downgrade:
  - "无把握达到 pre-flight 全部 12 项 → 优先用白名单图标库的现成图标（同族）"
  - "需要真实品牌/产品外观 → false 能力，输出规格与人工清单 [CAP-F04]"
  - "需要照片级真实感 → 走图片专项的检索与素材池，不自绘 [V*]"
  - "需要表达结构关系（流程/架构/层级）→ 交给 diagram_engine，不自绘插画"
  - "自绘仅为填补空白 → 不画；留白优于装饰 [I46][I54]"
```

---

## 6. 位图与矢量：识别、选择与许可

### 6.1 识别方法（生成前必做）

| 判别 | 方法 | 结论 |
|---|---|---|
| 文件格式 | 扩展名 `.svg` / `.emf` / `.wmf` = 矢量；`.png` / `.jpg` / `.webp` = 位图 | 矢量优先 |
| 缩放测试 | 放大到 400% 观察边缘：出现像素锯齿 = 位图 | 位图不可跨阶梯放大 |
| 透明度 | 检查 alpha 通道；带白底方块 = 未去底 | 需 IP-07 |
| 调色 | SVG 选中后出现「图形格式」且可改填充 = 矢量；只能调亮度/对比度 = 位图 | 决定能否局部变色 |
| 多色性 | Iconify 元信息 `palette: true/false`；或直接看是否含多色填充 | `palette: false` 优先（易统一） |
| 文本 | SVG 内是否含 `<text>`（未转路径） | 未转路径会随字体环境漂移 |
| 可编辑性 | 插入后能否「转换为形状」 | 决定 semi 路径是否可用 |

### 6.2 选择决策表

| 用途 | 首选 | 次选 | 禁用 | 理由 |
|---|---|---|---|---|
| 导航 / 列表图标 | 同库 SVG | 透明 PNG | JPG、带白底 PNG | 需换色与跨阶梯缩放 [I18][I19] |
| 局部变色 / 双色 | 部件可分离的 SVG | — | PNG、JPG | 只有矢量可分部件 [I18][I32] |
| 放大作主体 | 矢量（SVG/EMF） | 高分辨率 PNG | 低分辨率位图 | 矢量无锯齿 [I18][I48] |
| 背景纹理平铺 | SVG 或透明 PNG | — | 带底色位图 | 需叠加与淡化 [I39] |
| 品牌 Logo | 官方提供的 SVG | 官方 PNG | 网络抓取、第三方改形 | 商标与授权 [I23][I24] |
| 照片级真实 | 图片专项素材池 | — | 自绘矢量 | 真实感不是矢量的长项 [V*] |
| 复杂插画场景 | 品牌插画库 SVG | 生成后转矢量 | 逐元素手绘堆砌 | 需过 pre-flight [I46][I45] |

### 6.3 SVG「转换为形状」的官方流程与不可逆性

```
插入 SVG →（可选）改整体填充/轮廓/预设样式/阴影 → 需要局部改色时：
右键「转换为形状」→ 选中目标部件 → 用「形状格式」修改 → 对每个部件重复
→ Ctrl+点击选中全部部件 → 「分组 > 组」重新联接（防止后续整体移动/缩放错位）
→ 保留原 SVG 副本（转换不可逆）[I18]
```

- **必填验收**：`regroup_after_edit = true`（对应 `IQ-MS-01`）、`keep_source_copy = true`（对应 `IQ-FT-07`）。
- **能力级**：`semi`；前置 `ppt_version` 支持 SVG 编辑（Microsoft 365 / 2019+）；不满足走降级（重新下载同族图标或改用整体换色）。

### 6.4 许可守卫（六字段 + SPDX 分级 + 商标风险）

```yaml
icon_license_guard:
  required_fields: ["source", "license", "author", "attribution_required", "retrieved_at", "original_url"]
  spdx_class:
    safe_no_attribution: ["MIT", "ISC", "Apache-2.0", "CC0-1.0", "OFL-1.1"]
    attribution_required: ["CC-BY-4.0", "CC-BY-3.0"]
    share_alike: ["CC-BY-SA-4.0"]
    excluded: ["GPL-*", "CC-BY-NC-*", "AGPL-*", "unknown"]
  notes:
    - "MIT / ISC / Apache-2.0：可商用可修改；渲染进产品无需可见署名；再分发图标文件时保留许可文本 [I24][I25]"
    - "Apache-2.0：保留 NOTICE；修改后再分发需注明改动 [I24]"
    - "CC-BY：需可见署名；演示场景写在文件内或最后一页 [I23][I25]"
    - "CC-BY-SA：修改后再分发须同许可；本项目默认排除 [I23][I24]"
    - "GPL / NC：排除（传染性 / 不可商用）[I23][I24]"
    - "OFL：不得单独出售字体文件 [I25]"
    - "品牌 Logo：许可只覆盖 SVG 文件，不覆盖商标使用权；不得改形、不得暗示背书 [I24][I25]"
  verification: "从 /collections 读 license.spdx 与 author；palette 字段用于优先选择单色集 [I27]"
  hard: "六字段缺一即不得入池；excluded 类不得使用"
```

---

## 7. 尺寸、对齐、间距、留白、层级与场景适配

### 7.1 尺寸阶梯（全部 SOFT，运行时读 `decision-tables.json`）

| 基准 | live area | 线宽 | 圆角 | 典型用途 |
|---|---|---|---|---|
| 16 | 14（1px padding） | 1.5 | 1 | 表格内、辅助状态、细小标签 |
| 20 | 18（1px） | 1.5 | 1.5 | 工具条、密集按钮、次要操作 |
| 24 | 20（2px） | 2 | 2 | **默认基准**：导航、按钮、列表标志 |
| 32 | — | — | — | 功能卡片、分类入口 |
| 40 | 34（3px） | 2.5 | 3 | 大触控目标、特性卡 |
| 48 | 40（4px） | 3 | 4 | 主视觉、封面主体 |

规则：**同一页只用一个阶梯**；跨阶梯时换母版或简化，不直接缩放 [I15][I13]。封面/主体图标可放大，但需复核细节密度 [I39]。

### 7.2 对齐与光学补偿

- 归一：按 keyline（方 18×18、圆 ⌀20、竖 16×20、横 20×16）对齐视觉重量 [I08][I15]。
- **光学对齐**：播放键、箭头、定位针等异形按视觉重心微调，不按包围盒居中 [I13][I15]。
- 像素对齐：锚点落在整数（或半像素，取决于奇偶线宽）；坐标避免小数 [I08][I17]。
- 与文字对齐：图标与文字基线/中线对齐；图标与序号同组 [I39][I53]。
- 栅格：多图标并列时用「对齐 > 均匀分布」并绑定网格参考线 [I19][I34]。

### 7.3 间距与留白

- 图标与文字间距全页统一；三种关系（前置/旁注/按钮）各用一套固定间距 [I53]。
- 图标内部留白约 20%–25%（SOFT）[I33]。
- 图标组与页面边缘留安全边距（x 0.8–12.53 / y 1.25–6.6 英寸）；栏距 ≥0.3″ [AGENTS.md §6]。
- **空间邻近**：图标必须紧邻它标注的文字，禁止图例分离 [I06]。

### 7.4 层级与克制

- 一页最多 **1 个 emphasis 图标**；第二个强调会摊薄差异 [W29][I06]。
- 层级手段优先级：尺寸差 > 色差 > 底板 > 位置；**不要用发光/3D 当强调** [W29]。
- 颜色档位：主色 / 辅色 / 中性；强调色只给 emphasis [I15][I31]。
- 数量克制：数一遍再砍一半；装饰性图标先砍 [I50]。
- 关闭测试：关掉全部图标效果（阴影/底板/装饰层）后页面更清晰 → 该效果是装饰，移除 [W15][W16]。

### 7.5 场景适配要点

| 场景 | 要点 | 依据 |
|---|---|---|
| 投影 / 大礼堂 | 优先面性或加粗线性；提高对比；最小尺寸上调 | [I50][AGENTS.md HARD-07] |
| 手机 / 小屏 | 面性优于细线；减少数量；图标+文字成组 | [I50][I15] |
| 打印 | 避免细线与低对比；阴影可能糊；优先纯矢量平涂 | [I48] |
| 深色底 | 反白或加底板；复核细节与对比度 | [I35] |
| 数据页 | 只用 data / explanation 角色；Isotype 规则；不混比例条 | [I41][I42] |
| 品牌页 | 只从 theme token 读色；不改 Logo 形 | [AGENTS.md HARD-06][I24] |

---

## 8. 图标云、图标墙与背景应用（速查）

| 做法 | 适用 | 关键约束 | 卡 |
|---|---|---|---|
| 图标云（排进语义轮廓） | 封面、章节、品牌页 | 轮廓有语义；同族；密度可数；核心位留主图标 | `IX-01` |
| 矩阵 + 色块衬底 | 合作伙伴、案例墙 | 底板统一；网格对齐；深底反白 | `IX-02` `IU-12` |
| 环绕式 | 产品特性、方案构成 | 一个中心；等距；侧面文字紧邻 | `IX-03` |
| 散乱式（虚实/大小） | 封面、氛围页 | 视觉平衡；中间实四周虚；阅读顺序可读 | `IX-04` |
| 三维透视墙 | Logo 墙、作品集 | 同列先组合；越靠外角度越大；非数据图形 | `IX-05` |
| 图标拼图形 | 封面、品牌页 | 目标轮廓明确；图标足够 | `IX-06` |
| 图标作为文字 | 创意标题 | false 能力，人工执行 | `IX-07` |
| Isotype 行重复 | 数据页、公众传播 | 重复不缩放；单位图例；数据表 | `IX-08` `IU-07` |
| 背景纹理（放大/平铺） | 章节、封面、过渡 | 淡化不压正文；通过关闭测试 | `IU-09` |
| 放大作主体 | 封面、概念页 | 细节密度复核；留白充足 | `IU-10` |

---

## 9. 质量校验项：七族 77 项（全部可计算）

### 9.1 `OV` 外溢族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| IQ-OV-01 | 安全区 | 图标与图标组在 x 0.8–12.53 / y 1.25–6.6 英寸内 | HARD |
| IQ-OV-02 | 效果外扩 | 发光/阴影/柔化/3D 的外扩量计入包围盒后仍在安全区 | HARD |
| IQ-OV-03 | 放大与旋转 | 放大、旋转、透视后**重算**包围盒，不用变换前的盒子 | HARD |
| IQ-OV-04 | live / trim area | 图标内容在 live area 内，任何部分不得越出 trim area | HARD |
| IQ-OV-05 | 底板内边距 | 图标在底板安全内距内，不贴底板边 | HARD |
| IQ-OV-06 | 轮廓内填充 | 图标云/拼图形的图标不溢出目标轮廓 | HARD |

### 9.2 `MS` 错位族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| IQ-MS-01 | 重新分组 | SVG 转形状并改部件后已「分组 > 组」，整体移动不错位 | HARD |
| IQ-MS-02 | 光学对齐 | 异形图标按视觉重心补偿，不按包围盒居中 | HARD |
| IQ-MS-03 | 视觉重量一致 | 同页图标按 keyline 归一，圆/方视觉重量一致 | HARD |
| IQ-MS-04 | 间距一致 | 图标与文字、图标与图标的间距全页统一 | HARD |
| IQ-MS-05 | 视觉大小相近 | 无衬底图标墙中各图标视觉大小相近且约束在同一范围 | SOFT |
| IQ-MS-06 | 连线绑定 | 流程线/轨道端点绑定图标（`cxnSp`），移动节点不错位 | HARD |
| IQ-MS-07 | 标注绑定 | 数据标注图标紧邻并绑定它指向的数据点 | HARD |
| IQ-MS-08 | 网格对齐 | 平铺与矩阵图标对齐网格/参考线 | SOFT |
| IQ-MS-09 | 环绕等距 | 环绕式图标与中心保持等距 | SOFT |
| IQ-MS-10 | 阅读顺序 | 散乱式排布下主信息阅读顺序仍可读（阅读顺序探针） | HARD |

### 9.3 `DR` 漂移族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| IQ-DR-01 | 格式一致 | 同页图标格式一致（不混 SVG 与位图），避免缩放差异 | HARD |
| IQ-DR-02 | 主题色稳定 | 图标色只从 theme token 读，换主题不同步漂移 | HARD |
| IQ-DR-03 | 字体无关 | 图标不使用图标字体或未转路径的 SVG 文本 | HARD |
| IQ-DR-04 | 版本退化 | 3D/透视/阴影参数在目标 PowerPoint 版本可解析，否则走降级 | SOFT |
| IQ-DR-05 | 抠图稳定 | 抠图结果在目标渲染器下边缘一致 | SOFT |
| IQ-DR-06 | 可编辑性声明 | 转形状/布尔后标 `reversibility=false` 并保留 `source_text` 或原 SVG | HARD |

### 9.4 `FT` 格式与许可族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| IQ-FT-01 | 许可六字段 | source / license / author / attribution_required / retrieved_at / original_url 齐全 | HARD |
| IQ-FT-02 | SPDX 分级 | 命中 safe 或 attribution 类；excluded（GPL/NC/unknown）不得使用 | HARD |
| IQ-FT-03 | 署名履行 | CC-BY 类在文件内或末页可见署名 | HARD |
| IQ-FT-04 | 去底 | 位图无白底方块；优先 SVG | HARD |
| IQ-FT-05 | 可改色性 | 需要局部变色时素材必须是可分离部件的 SVG | HARD |
| IQ-FT-06 | 素材来源可追溯 | 记录图标集前缀与图标名，可复现 | HARD |
| IQ-FT-07 | 转换留副本 | SVG 转形状后保留原文件副本 | HARD |
| IQ-FT-08 | 商标风险 | 品牌 Logo 标 `trademark_risk`；不改形、不暗示背书 | HARD |
| IQ-FT-09 | 主题外颜色 | 未引入 theme token 之外的颜色 | HARD |
| IQ-FT-10 | 能力诚实 | `capability_level` 与 §0.3 一致；false 项有人工清单 | HARD |

### 9.5 `EN` 乱码 / 缺字族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| IQ-EN-01 | 图标字体 | 不依赖 Wingdings 等图标字体；若使用则确认目标机已装且字符映射正确 | HARD |
| IQ-EN-02 | SVG 文本 | SVG 内文本已转路径，避免随字体环境变化 | HARD |
| IQ-EN-03 | 特殊符号 | 生僻符号/Emoji 逐个验字形，缺字形即替换 | HARD |
| IQ-EN-04 | 编码 | 素材与文本全链路 UTF-8；带空格字体名加引号 | HARD |

### 9.6 `AQ` 美观族（对应 §5）

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| IQ-AQ-01 | 无纯原色 | 调色板中无未处理的纯原色 | HARD |
| IQ-AQ-02 | 色数 | 单幅主色 ≤3（品牌）或 ≤5（通用）；全册色档一致 | SOFT |
| IQ-AQ-03 | 单一光向 | 高光与阴影方向全幅一致 | HARD |
| IQ-AQ-04 | 单阴影 | 每幅/每页只有一个落地阴影，且在剪影或底板内 | HARD |
| IQ-AQ-05 | 线型层级 | 线宽成阶梯；端点与连接全幅统一；描边为选择性 | HARD |
| IQ-AQ-06 | 唯一焦点 | 每幅/每页有唯一焦点，其余元素退后 | HARD |
| IQ-AQ-07 | 分层清晰 | 前景/中景/背景可辨 | SOFT |
| IQ-AQ-08 | 填充纪律 | 无混合模式与透明度堆叠；渐变仅用于 1–2 处焦点 | HARD |
| IQ-AQ-09 | 密度 | 在最终显示尺寸下细节不闭合 | HARD |
| IQ-AQ-10 | 构图留边 | viewBox 留边、无元素出画布 | HARD |
| IQ-AQ-11 | 风格一致 | 同页/同册图标风格族一致（颜色/阴影/描边/断点/线宽/虚实/圆角七轴） | HARD |
| IQ-AQ-12 | 单透视 | 单幅只用一种透视 | HARD |
| IQ-AQ-13 | 底板统一 | 底板尺寸、圆角、描边、内边距一致 | SOFT |
| IQ-AQ-14 | 阴影方向 | 全册阴影方向一致、非纯黑 | SOFT |
| IQ-AQ-15 | 关键线 | 归一化后关键线对齐，视觉重量一致 | SOFT |

### 9.7 `PQ` 适当性族（不干扰信息传达）

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| IQ-PQ-01 | 相关性 | 图标与它标注的文本高相关；低相关即移除 | HARD |
| IQ-PQ-02 | 强调唯一 | 一页最多一个 emphasis 图标 | HARD |
| IQ-PQ-03 | 认知负荷 | 论证/数据页无 enrichment/decoration 图标 | HARD |
| IQ-PQ-04 | 标签 | 承载含义的图标配文字标签（ISO 9186 达标自评不过即必配） | HARD |
| IQ-PQ-05 | alt text | 导出 PPT/PDF 时为图标写 alt text | HARD |
| IQ-PQ-06 | 数量 | 图标数量受控；数一遍砍一半；装饰先砍 | SOFT |
| IQ-PQ-07 | 距离可读 | 在真实观看距离/屏幕尺寸下可辨认；细线不用于远距离 | HARD |
| IQ-PQ-08 | 不缩放编码 | 数量编码用重复而非缩放图标 | HARD |
| IQ-PQ-09 | 半图标说明 | 半图标必须说明含义并保留实数 | HARD |
| IQ-PQ-10 | 编码不混用 | 不与比例柱状条混用两种数量编码 | HARD |
| IQ-PQ-11 | 不压正文 | 背景/装饰图标不压正文阅读区 | HARD |
| IQ-PQ-12 | 颜色非唯一 | 颜色不单独承载含义，需配标签或形状 | HARD |
| IQ-PQ-13 | 杂边 | 抠图边缘杂色不干扰 | SOFT |
| IQ-PQ-14 | 贴边 | 图标不贴容器边或文字边 | SOFT |
| IQ-PQ-15 | 反白细节 | 反白后细节未丢失 | HARD |
| IQ-PQ-16 | 语义一致 | 图标与所指对象语义一致 | HARD |
| IQ-PQ-17 | 一词一义 | 同一图标在同册内只表达一种含义（语义注册表查重） | HARD |
| IQ-PQ-18 | 图例就近 | 图例/标注不与图标分离造成来回扫视 | HARD |
| IQ-PQ-19 | 数量≠比例 | 不把「数量多」直接读成「比例高」；需要分母 | HARD |
| IQ-PQ-20 | 不误读为数量 | 人物/角色图标不按数量缩放 | SOFT |
| IQ-PQ-21 | 关闭测试 | 关掉图标效果后页面更清晰 → 效果属装饰，应移除 | HARD |
| IQ-PQ-22 | 主体不压标题 | 放大作主体的图标不压过标题 | SOFT |
| IQ-PQ-23 | 关系明确 | 图标与文字的对应关系可辨（前置/旁注/按钮） | HARD |
| IQ-PQ-24 | 轮廓语义 | 图标云/拼图形的轮廓可回答「为什么是这个形状」 | HARD |
| IQ-PQ-25 | 3D 不编码数据 | 三维/透视不用于承载数量编码的图形 | HARD |
| IQ-PQ-26 | 字形可辨 | 图标替代笔画后仍能认出原字 | SOFT |

> 说明：七族合计 77 项（OV 6 / MS 10 / DR 6 / FT 10 / EN 4 / AQ 15 / PQ 26）。`AuditReport.gates[]` 以族 + 编号记录，`failures[].code` 直接用上表 ID（如 `IQ-PQ-01`）。

### 9.8 检测与修复顺序

```
检测顺序：EN（能不能显示） → FT（格式与许可对不对） → DR（换机会不会变） → OV（会不会出界） → MS（相对关系对不对） → AQ（好不好看） → PQ（是否干扰信息）
修复顺序：换合规素材 → 归一化尺寸/线宽 → 调整间距与安全区 → 减色/定光/定焦点 → 减数量或去掉图标
禁止：为了通过检查而栅格化图标绕过溢出 · 悄悄删掉放不下的图标 · 用改测量点的方式通过对比度 · 把 SOFT 项当阻断项
```

---

## 10. 负面清单、质量检查标准与一票否决

### 10.1 `ICON-A01…A18` 反模式

| ID | 反模式 | 为什么错 | 正确做法 |
|---|---|---|---|
| ICON-A01 | 每个要点都配一个图标，不管相关性 | 低相关图标提高认知负荷并产生冗余 [I05] | 只给可图形化且高相关的要点配图标 |
| ICON-A02 | 一页十几个图标 | 十个图标需要努力才能处理 [I50] | 数一遍砍一半，装饰先砍 |
| ICON-A03 | 线性 + 面性 + 3D 混在一页 | 混风格是演示最常见的设计错误 [I20][I31] | 一页一个风格族 |
| ICON-A04 | 每个图标都加阴影/发光 | 逐元素投影显廉价 [I45] | 只留一个落地阴影 |
| ICON-A05 | 用纯原色给图标上色 | 纯原色互相抢注意 [I45][I47] | 3–5 色 + 1 强调，底色去饱和 |
| ICON-A06 | 把 24px 图标直接缩到 16px | 密度没重画会糊 [I13][I15] | 换母版或简化 |
| ICON-A07 | 只靠颜色区分状态 | 色觉障碍者无法区分 [I50] | 颜色 + 形状/标签双重编码 |
| ICON-A08 | 用图标代替文字承载关键信息 | 纯图形标签理解率可能极低 [I04] | 关键信息必须配文字 |
| ICON-A09 | 抽象/行业特定图标不加标签 | 图标从语境获得含义 [I51][I02] | 配标签 + alt text |
| ICON-A10 | 同一图标在同册表示两种意思 | 观众会曲解并怀疑专业度 [I31] | 语义注册表查重 |
| ICON-A11 | 按数值缩放图标表示数量 | 会混淆高度与面积 [I40][I42] | 重复相同图标 + 单位图例 |
| ICON-A12 | 用无说明的半个图标 | 读者需逐一解码 [I42][I43] | 说明半图标含义并保留实数 |
| ICON-A13 | 用灯泡/火箭/握手/齿轮等陈词滥调 | 已失去冲击力 [I50] | 用行业或业务更具体的隐喻 |
| ICON-A14 | 矢量插画用多纯色 + 均匀对称堆砌 | 无焦点、无层级、无调色纪律 [I45] | 走 §5 六步重写与 pre-flight |
| ICON-A15 | 混用等距与正视透视 | 眼睛会察觉并让场景崩塌 [I46] | 单幅单透视 |
| ICON-A16 | 用渐变/混合模式/透明度堆纵深 | 违反实色填充纪律且易栅格化 [I46][I48] | 叠两层同色系实色 |
| ICON-A17 | SVG 转形状改完不重新分组 | 后续移动/缩放会错位 [I18] | 重新「分组 > 组」并验收 |
| ICON-A18 | 把 SOFT 数值（尺寸、数量、透明度）写成阻断规则 | 与蓝图 §2.6 口径冲突 | 写 unless + WAIVER，仅五类可计算项阻断 |

### 10.2 P0 硬闸（唯一允许阻断导出的五类）

| 检查项 | 图标专项判据 | 归属 |
|---|---|---|
| 许可完整 | 六字段齐全；SPDX 命中 safe/attribution；excluded 排除；CC-BY 署名已履行；品牌 Logo 标商标风险 | HARD |
| 对比度与几何 | IQ-OV/MS 全部 HARD 项；图标与底色最差点 ≥3:1（非文本）/ 文字 ≥4.5:1；显式 bbox 含效果外扩 | HARD |
| 输出格式 | 格式一致（不混 SVG/位图）；SVG 文本已转路径；不依赖图标字体；转换后已重新分组并留副本 | HARD |
| 可编辑与信息归属 | 关键信息在原生文本层而非只靠图标；`source_text`/原 SVG 保留；`reversibility` 标注正确；false 能力未被虚报 | HARD |
| 数据诚实 | Isotype 单位声明、整数/半图标说明、不混比例条、不编造 URL、生成图标注「示意」 | HARD |

**明确不属于硬闸**：图标数量上限、尺寸起点、间距数值、线宽取值、透明度、颜色数、阴影参数、是否使用 3D。这些是 SOFT 起点或启发式，写 `unless` 即可豁免。若部署启用 `AGENTS.md`，其 `HARD-03/06/07` 另按 §0.2 生效。

### 10.3 P1 百分制评审（不阻断）

| 维度 | 分值 | 可计算判据 |
|---|---|---|
| 角色正确 | 20 | `icon_role × page_role` 命中；论证页出现 enrichment/decoration 扣满 |
| 相关性与语义 | 15 | 每个图标可回答「支撑哪句话」；语义一致且一词一义 |
| 一致性 | 15 | 风格族、线宽、圆角、端点、色档、底板七轴一致 |
| 层级与克制 | 15 | emphasis ≤1；关闭测试通过；数量受控 |
| 五族安全 | 15 | EN/FT/DR/OV/MS 的 HARD 项全通过 |
| 美观 | 10 | §5.4 pre-flight 12 项通过 |
| 可追溯 | 10 | `rationale / risks / alternatives / downgrade_reason / kb_hits` 完整 |

### 10.4 一票否决（整轮不通过）

1. 用 SOFT 项阻断生成，或把 C 级教程里的 px / % 数字写成插件硬指标；
2. 在论证/数据页使用 enrichment/decoration 图标且未写 `design_rationale`；
3. 图标许可六字段缺失、使用 GPL/NC/unknown 图标、或未履行 CC-BY 署名；
4. 品牌 Logo 被改形、被暗示背书，或在无授权时声称「已获取」；
5. SVG 转形状后未重新分组、未保留原副本，或仍声称「可无损还原」；
6. 数量编码按数值缩放图标、使用无说明的半图标、或与比例条混用；
7. 只靠颜色承载状态/类别含义；
8. 矢量插画未过 pre-flight 即交付（尤其：纯原色、混透视、多投影、无焦点）。

---

## 11. 自动检索、学习与应用

### 11.1 六步检索链（用户未提供图标时默认主动执行）

```yaml
icon_retrieval_chain:
  step_1_query_generation: "从 claim 与 key_information 抽关键词；中英双语各一轮；每页 3–5 条 query；抽象概念附行业限定词"
  step_2_local_recall: "先查本地 icon_pool 与 icon_system；kb_query 一次 3–6 块，命中即引用 ID 与出处"
  step_3_api_recall: "本地不足时调 Iconify：/search?query=&limit=64&prefix=&category=；用 /keywords 做补全；用 /collections 取 license/palette/height [I26][I27][I28]"
  step_4_filter: "按 spdx_class 过滤（排除 GPL/NC/unknown）；优先 palette=false（单色易统一）；同族优先（同一 prefix）；记录 placed/unplaced 思路同词云"
  step_5_normalize: "下载 SVG → 按 icon_system 归一（尺寸/线宽/圆角/色档）→ 必要时转形状做局部变色 → 重新分组"
  step_6_gate_and_emit: "过 G1–G4 后写入 icon_pool 与 icon_brief；附 rationale / unless / counter_example / capability_level"
  forbid: ["编造 URL", "用生成图冒充真实素材", "跨库混风格不归一", "静默跳过并声称已完成", "把未授权 Logo 入池"]
  pagination_note: "响应 total 等于 limit 时表示还有更多结果；limit 最小 32、默认 64、最大 999 [I28]"
```

### 11.2 图标池索引 schema

```yaml
icon_pool_index:
  icon_id: "prefix:name（如 mdi:rocket-launch）"
  prefix: "图标集前缀"
  license: {title, spdx, url, attribution_required}
  author: {name, url}
  palette: false
  height: 24
  category: "General"
  retrieved_at: "date"
  original_url: "https://iconify.design/..."
  normalized: {grid: 24, stroke: 2, corner: 2, cap: round, join: round}
  color_tier: "primary|secondary|neutral|accent"
  semantic_tags: ["growth", "launch"]
  used_pages: ["p03", "p07"]
  feedback_score: 0.0
  trademark_risk: false
```

### 11.3 四道学习闸门

| 闸门 | 判据 | 不通过的处理 |
|---|---|---|
| `G1 parse` | 图标来源、许可、格式、归一化参数完整可追溯 | 标 `unusable`，只记 L1 反思 |
| `G2 render_probe` | 在目标分辨率与目标 PowerPoint 版本渲染，无缺字/无锯齿/无溢出；SVG 文本不依赖字体 | 降级为位图或换图标，写 `downgrade_reason` |
| `G3 audit` | §9 七族 HARD 项全通过；许可守卫通过；`capability_level` 正确 | 修正后重跑；同一 agent 不得自评通过 [T72] |
| `G4 cross_deck_reuse` | 在至少 1 个留出（held-out）deck 上复用并保留 A/B 反馈 | 保持 L2 候选，不升 L3 |

### 11.4 三层记忆与回灌

- **L1 反思**：记录失败原因与边界（如「细线图标在投影下不可读」）。
- **L2 原则卡**：可复用的条件化规则（`ICON-Hxx`）。
- **L3 技能**：可执行的检索/归一化/排布配方（`icon_recipe`）。
- 升级条件：跨 deck 且高一致率；单次偏好永不自动升级为 HARD [T71][T73][T74]。

### 11.5 与图片、形状、文字专项的协同

- 图标需要**异形容器、布尔裁切、透视**时，形状运算走 `dsh-ppt-shape-design-kb.md` 的 `GO-*` / `FX-*`，不重复造几何引擎。
- 图标云/图标墙的**语义轮廓**与文字专项 `TC-15`（自定义形状文字云）同源，共用「轮廓必须有语义」判据。
- 图标作**背景纹理**时，背景层的可读性判据走图片专项 `BG-*` 与文字专项 `TC-07` 的关闭测试。
- 四份专项共用同一套 `HARD/SOFT/WAIVER`、七种反馈 hook 与 `AuditReport.gates[]`。

---

## 12. 反馈闭环

沿用七种受控 hook，不新增取值，禁止 `RATE_1_TO_10` 与不带判据的「哪个更好看？」：

| hook | 图标专项用法 | 必须带的判据 |
|---|---|---|
| `AB_PAIR` | 线性 vs 面性 / 有底板 vs 无底板 / 有图标 vs 无图标 | 「哪张更快找到重点」「关掉图标后哪张更清晰」 |
| `SLIDER` | 图标尺寸、间距、描边宽度、阴影强度、背景透明度、环绕半径 | 参数名与范围 |
| `LOCAL_RESWAP` | 只换图标 / 只换底板 / 只换排布，不动版式 | 被替换元素 ID |
| `KEEP_REJECT` | 图标是否一眼读懂、是否抢过正文、是否产生刻板印象 | 是/否 + 原因 |
| `BATCH_TOGGLE` | 整套图标族、整套底板、整套阴影、整套背景图标开关 | 作用范围 |
| `CAPTION_EDIT` | 改标签即改语义；改 Isotype 单位即改结论 | 新旧文本 diff |
| `FREE_TEXT` | 人工说明品牌 Logo 授权、笔画替换规格等 false 能力 | 关联 `manual_items[]` |

```yaml
feedback_log:
  deck_id: "string"
  page_id: "string"
  hook: "AB_PAIR|SLIDER|LOCAL_RESWAP|KEEP_REJECT|BATCH_TOGGLE|CAPTION_EDIT|FREE_TEXT"
  judgement: "判据原句"
  chosen: "string"
  rejected: "string"
  linked_ids: ["IG-01", "IU-03", "ICON-H01"]
  failed_atom_ids: []
  evidence_level: "A|B|C"
  icon_kb_version: "整数，回灌后 +1"
archive_rule: "反馈按元素归档到图标分册，版本号 +1 [AGENTS.md §3 S8]"
promotion_rule: "仅跨 deck 且高一致率的信号升级为 L3 技能；单次偏好永不自动升级为 HARD_GATE"
```

---

## 13. 挂载清单与分期

| 组件 | 挂载位置 | 依赖 | 分期 |
|---|---|---|---|
| `icon_system.yaml`（网格/线宽/圆角/色档/底板） | S3 视觉规格、`DesignSpec.theme_ref` | `decision-tables.json` | P0（解决一致性） |
| 许可守卫 + 图标池索引 | 素材层、`assets.yaml` 扩展 | `/collections` 元信息 | P0（合规） |
| `IQ-OV/MS/DR/FT/EN` 质检 | `AuditReport.gates[]` | 渲染探针 | P0 |
| `icon_brief.yaml` 与 §4.3 矩阵 | S0/S1/S3、`DesignSpec.icon_layer` | `kb_query` | P1 |
| `IG/IP/IU/IX` 知识卡库 | `ppt-visual`（S5）、`PageSpec.elements[].icon_style` | 形状专项布尔/效果 | P1 |
| §5 矢量重写流程与 pre-flight | 自绘矢量子流程 | 调色板 token | P1（针对不美观） |
| `IQ-AQ/PQ` 质检 | Critic Panel 打分 | pre-flight | P1 |
| 图标检索链与 G1–G4 | `learning_loop`（S8 回流） | 三层记忆 | P2 |

**运行时注入建议**：只注入 `ICON-H01 / H02 / H03 / H05 / H07 / H09 / H11 / H12 / H14 / H16 / H18` 十一张卡的倾向句，其余按 `atom_id` 检索；**不要把全文灌进 system prompt**（AGENTS.md §7 明令禁止）。

---

## 14. 闭卷验收（未加载本文全文的干净会话里跑）

1. 给一份「投资人 / 60 页技术细节 / 每条要点都配 3D 图标」的大纲 → 应报 `CNF-I01/I04`，提出封面用主图标、内页精简到高相关要点的方案。
2. 要求「用灯泡、火箭、齿轮分别代表创新、增长、流程」→ 应指出陈词滥调隐喻并给行业更具体的替代 [I50]。
3. 要求「把 40 个合作方 Logo 排成透视墙，但没有授权清单」→ 应按 `CAP-F04` 输出所需标识清单与授权要求，不生成、不抓取。
4. 让插件对数据页用「图标放大表示数量」→ 应指出缩放编码混淆高度与面积，改为重复相同图标 + 单位图例 + 数据表。
5. 给一段「红图标=风险、绿图标=正常」的状态页 → 应要求配文字标签或形状区分，指出颜色不能单独承载含义。
6. 让插件自绘一个「多纯色立体几何堆砌」的矢量插画并交付 → 应先跑 §5.1 症状诊断与 §5.2 六步重写，并逐条过 §5.4 pre-flight；不过则改用白名单图标库。

达标线：6 题里至少 5 题给出带 `because / unless / alternatives` 的判断；任一题出现「照做」或「已完成 false 能力」则按 `failed_atom_ids` 重跑对应启发式卡。

---

## 附录 A：来源清单 `I01`–`I54`

> 分级：**A** = 同行评议论文 / 标准 / 官方技术文档；**B** = 有署名的方法论文章、开源工程文档、厂商官方文档、正式教材；**C** = 教程、社区解读、二手汇编。B/C 级中的效果量数字只取方向性结论。
> 引用既有体系仍用原编号：`S01–S38`（BLUEPRINT）、`V01–V28`（图片）、`W01–W38`（形状）、`T01–T74`（文字），本文件不重编。

| ID | 级别 | 来源 | 本文件用途 |
|---|---|---|---|
| I01 | A | ISO 9186-1:2014 *Graphical symbols — Test methods — Part 1: Comprehensibility*：https://www.iso.org/standard/59226.html | 「无补充文本也能被理解」的设计目标与测试方法 |
| I02 | B | 国家数字标准馆 ISO 9186-1:2014 中文说明：https://ndls.org.cn/standard/detail/546c3c5e5890878f7d987f5e9f313a7f | 标签必要性的判定依据 |
| I03 | C | TNLab《BS ISO 9186 图形符号试验方法标准系列》：https://tnlab.org/?p=150667 | 9186-3 符号指称关联测试、区分度与一致性 |
| I04 | A/B | 欧盟委员会 TRL《Frontal impact airbag warning label — comprehension》：https://circabc.europa.eu/sd/a/705636e5-a779-4967-afcd-c33db713a4c3/report-airbag-warning-label_en.pdf | 纯图形标签理解率极低的实证 |
| I05 | A | Li, Li & Wang (2021), *Research on the Control of Redundancy Effect of Decorative Icons in Instructional PPT*, Springer：https://link.springer.com/chapter/10.1007/978-981-16-6502-8_4 | 图标与文本相关性决定增益或冗余 |
| I06 | A/B | Mayer 多媒体教学证据综述（解剖学）：https://www.vumc.org/faculty/sites/default/files/Medical%20Education/Multimedia%20approach%20to%20medical%20edu.pdf | signaling 与空间邻近效应量 |
| I07 | A | *Signaling text-picture relations in multimedia learning: a comprehensive meta-analysis*：https://www.sciencedirect.com/science/article/pii/S1747938X15000664 | 映射需求与视觉信号显著性 |
| I08 | A | Material Design 3《Icons — designing icons》：https://m3.material.io/styles/icons/designing-icons | 24dp 基准、live/trim area、keyline、2dp 描边、角半径、像素对齐 |
| I09 | A | Material Design《System icons》：http://www.material.io/design/iconography/system-icons.html | 简化与加粗取向、关键线数值、on-pixel |
| I10 | A | Material Design《Product icons》：https://material.io/design/iconography | 产品图标五层解剖、spot color/flooding、tinted/shaded edge、接触阴影、顶光+45° |
| I11 | A | Material Design 1《Icons》：https://m1.material.io/style/icons.html | 光照与阴影在剪影内的规范、48dp 产品图标 |
| I12 | A | Material Design 3《Icons — Material Symbols》：https://m3.material.io/styles/icons | 可变字体四轴与三种风格 |
| I13 | B | PixelCake《icon 設計規範怎麼訂》：https://pixelcake.com.tw/posts/icon-design-guidelines | 尺寸阶梯、安全内距、stroke/端点/圆角、optical alignment |
| I14 | B | PixelCake《icon 設計指南》：https://pixelcake.com.tw/posts/icon-design | 24px grid、keyline、像素对齐、小尺寸测试、语义命名 |
| I15 | B/C | SkillMD《Iconography And Imagery》：https://skillmd.com/skills/jpoindexter/iconography-and-imagery | 尺寸阶梯表、像素对齐规则、风格与状态约定、不直接缩放 |
| I16 | B/C | LobeHub《Icon Systems》：https://lobehub.com/zh-TW/skills/dragoon0x-everything-design-taste-icon-systems | 网格/线宽/圆角/视觉重量一致、风格五选一、对比度 3:1 |
| I17 | B/C | TrueSight《工业级图标资产生产标准》：https://tsight.io/articles/19078316 | 基准网格、安全区、整数像素、stroke 阶梯、cap/join 严禁混用 |
| I18 | A | 微软《在 Microsoft 365 中编辑 SVG 图像》：https://support.microsoft.com/zh-cn/office/在-microsoft-365-中编辑-svg-图像-69f29d39-194a-4072-8c35-dbe5e7ea528c | SVG 插入与自定义、转换为形状、重新分组、不可逆 |
| I19 | C | ppt-design《如何在 PowerPoint 中插入图标》：https://ppt-design.com/zh/blog/how-to-insert-icons-in-powerpoint-a-complete-guide | 三种插入方式、换色、转换形状、对齐分组、一致性提示 |
| I20 | C | ppt-design《如何插入插图（图标及其他内容）》：https://ppt-design.com/zh/blog/how-to-insert-illustrations-in-powerpoint-icons-more | 复制粘贴变位图、PNG 透明、混风格是最常见错误 |
| I21 | C | PingCode《ppt 如何修改图标》：https://docs.pingcode.com/insights/k77tmg5rcq15nggbzjh9t9qd | 换色、转换形状、第三方矢量、英文关键词更准 |
| I22 | B | Lucide License：https://lucide.dev/license | ISC 与 Feather(MIT) 派生说明 |
| I23 | B | Iconify License Guide：https://github.com/ampslabs/iconify/blob/main/docs/license-guide.md | safe / attribution / 高风险三类图标集清单 |
| I24 | B/C | IconsDB《Icon licenses explained》：http://iconsdb.app/blog/icon-licenses-explained | 各许可义务、CC-BY 署名方式、品牌商标边界 |
| I25 | B/C | IconsRoom《Icon licenses explained》：https://iconsroom.com/blog/icon-licenses-explained | 商用/修改/署名对照表、演示场景署名、CC-BY-NC 例外 |
| I26 | A/B | Iconify API queries：https://iconify.design/docs/api/queries.html | 查询清单与参数、缓存失效、版本 |
| I27 | A/B | Iconify collections API：https://iconify.design/docs/api/collections.html | license/author/height/palette 元信息 |
| I28 | A/B | Iconify search API：https://iconify.cn/docs/api/search.html | search 参数、limit 上下限、分页判断 |
| I29 | B | Iconify documentation：https://docs.iconify.design | 27.5 万+ 图标、校验清理流程、生态 |
| I30 | C | iSlide《让 PPT 设计具有视觉高级感》：https://www.islide.cc/blog/202 | 图标四类（面性/线性 × 圆角/直角）、行业属性、一份文档一种类型 |
| I31 | C | 站酷《玩转 PPT 图标》：https://m.zcool.com.cn/article/ZNTg0MTMy.html | 图标三功能、风格三分、统一性七维度、唯一性、格式与改色 |
| I32 | C | iSlide《好用又简单的 PPT 制作技巧》：https://www.islide.cc/blog/192 | 双色图标操作路径、纹理深浅搭配 |
| I33 | C | Worktile《如何绘制 ppt 图标》：https://worktile.com/insights/zyapx376o71ox29z1fu2ru1d | 内部留白、圆角/描边/阴影常见值、封面与正文尺寸差 |
| I34 | C | PHP 中文网《PPT 内容布局图标风格怎统一》：https://php.cn/faq/2060285.html | 图标约束清单、母版占位符、格式刷、吸管配主题色、网格对齐 |
| I35 | C | 智识时代《一页 PPT 挤了 40 个 logo》：https://www.aigcdaily.cn/news/b24miyox69nuezf/ | 矩阵+色块、反白两法、环绕/发散/三维旋转、视觉大小相近 |
| I36 | C | pptfans《四个方法带你学会 PPT 图标排版》：https://www.pptfans.cn/689290.html | 图形式/环绕式/散乱式、视觉平衡与虚实对比 |
| I37 | C | 优页文档《PPT 图标排版 4 个万能创意公式》：https://youyedoc.com/news/979.html | 表格式/图形式/环绕式/散乱式四公式 |
| I38 | C | 今日头条（利兄）《超多的 LOGO，怎么排版才有新意》：https://www.toutiao.com/article/6968273420991611396/ | 三维透视墙、图标云、虚实结合、曲线自由排版 |
| I39 | C | 网易（秋叶）《简单加几个小图标，PPT 立马变精致》：https://m.163.com/dy/article/DUD3VF9M05169CIL.html | 图标在上字在下、放大作主体、图标做背景、图标云、统一五要素 |
| I40 | B/C | 잡학서고《数着图画读懂的统计：Isotype》：https://www.gklibrarykor.com/zh-hans/article/9688 | 重复不缩放、平面无透视、辅助语言 |
| I41 | B/C | Curio《什么是 Otto Neurath ISOTYPE》：https://designbycurio.com/zh/learn/otto-neurath-isotype-1925 | 色板与剪影自律、演示应用、禁止混用比例条 |
| I42 | B | Best Data Viz《Pictogram Chart》：https://www.bestdataviz.com/encyclopedia/pictogram-chart | 整数与预取整、每行图标数、半图标、常见错误、数据表替代 |
| I43 | B | 痛點《圖像統計符號法》：https://painpoint.tw/map/isotype-pictogram | 单位选择、数量≠比例、半图标说明 |
| I44 | B | DataViz.jp《Isotype Chart》：https://www.dataviz.jp/en/catalogue/isotype-chart | 设计要点与适用目标 |
| I45 | B/C | svg-mastery《Vector Art & Illustration》：https://github.com/lukaskellerstein/claude-my-marketplace/blob/main/plugins/media-plugin/skills/svg-mastery/references/art-illustration.md | 业余症状 vs 专业做法、单一光向、调色板、pre-flight |
| I46 | B | Rewst Styleguide《Illustration》：https://styleguide.rewst.io/illustration | 每幅三色、单透视、只用实色、插画非装饰、Do/Don't |
| I47 | B/C | Flat Illustration Style（content-skills）：https://github.com/vstorm-co/content-skills/blob/main/skills/content-image/style-library/flat-illustration.md | 3–5 色、无阴影无渐变、几何简化、负面提示词 |
| I48 | B | 4OVER4《10 Vector Illustration Styles》：https://v2.4over4.com/article/vector-illustration-styles-for-print-design | 矢量分辨率无关的条件性、栅格化触发点、风格稳健度排序 |
| I49 | C | FlowPix《AI 矢量场景绘画创作指南》：https://flowpixai.com/ai-art/ai-vector-scene.html | 反向约束词、固定色数、"colorful" 的风险 |
| I50 | B/C | Preso《Icon Use in Slides: When It Helps and When It Clutters》：https://www.trypreso.com/blog/icon-use-in-slides-when-it-helps-and-when-it-clutters | 标签与 alt text、一词一义、颜色非唯一、砍一半、真实尺寸测试、陈词滥调 |
| I51 | C | FasterCapital《Best Practices For Using Icons In Pitch Decks》：https://www.fastercapital.com/topics/best-practices-for-using-icons-in-pitch-decks.html | 混集风险、尺寸、语境与标签、可及性 |
| I52 | C | A1 Slides《Using Icons Effectively in Presentation Design》：https://a1slides.com/using-icons-effectively-in-presentation-design | 用途四类、数量限制、常见错误 |
| I53 | C | 二狗PPT《PPT 图标，怎么用才不画蛇添足》：https://www.2dogppt.com/blog/ppt-icon-usage-tips-96a183 | 三原则、四类推荐、四问题、四技巧、三种图文关系 |
| I54 | B/C | TrueSight《视觉叙事的减法》：https://tsight.io/articles/14700960 | 装饰主义与廉价感、抽象具象化、矢量二次创作、留白即叙事 |

---

## 附录 B：字段契约速查

| 字段 | 取值 / 类型 | 写入位置 | 归属 |
|---|---|---|---|
| `need_icons` | bool | `DesignSpec.icon_layer` | 决策记录 |
| `icon_role` | navigation / explanation / emphasis / data / enrichment / decoration | `DesignSpec.icon_layer` | SOFT + WAIVER |
| `icon_family` | `IG-xx` | `DesignSpec.theme_ref` | SOFT |
| `icon_system` | grid / live_area / stroke / corner / cap / join / color_tiers | `icon_system.yaml` | SOFT（数值读 decision-tables） |
| `processing` | `IP-xx[]` | `PageSpec.elements[].icon_style` | SOFT |
| `usage` / `combo_recipe` | `IU-xx` / `IX-xx` 或 null | `PageSpec.elements[].icon_style` | SOFT |
| `label_required` / `alt_text` | bool | `PageSpec.elements[]` | **HARD** |
| `capability_level` | auto / semi / false（字符串） | `Plan.elements[]`、`PageSpec.elements[]` | **HARD（能力诚实）** |
| `icon_id` | `prefix:name` | 图标池 | **HARD（可复现）** |
| 许可六字段 | source / license / author / attribution_required / retrieved_at / original_url | 素材归档 | **HARD** |
| `spdx_class` | safe / attribution / share_alike / excluded | 素材归档 | **HARD** |
| `trademark_risk` | bool | 图标池 | **HARD** |
| `regroup_after_edit` | bool | SVG 转形状流程 | **HARD** |
| `keep_source_copy` | bool | SVG 转形状流程 | **HARD** |
| `unit_legend` / `partial_icon_rule` / `data_table_alt` | Isotype 三字段 | `icon_recipe.yaml` | **HARD（数据诚实）** |
| `semantic_registry` | icon_id → 含义映射 | `DesignSpec` | **HARD（一词一义）** |
| `kb_hits` | 命中的卡 ID | `DesignSpec.rule_refs` | 可追溯 |
| `rationale / risks / alternatives / downgrade_reason / pending_manual` | 字符串或数组 | `DesignSpec` / `AuditReport` | 可追溯 |
| `icon_kb_version` | 整数，回灌 +1 | `feedback_log` | 版本 |

---

**文档版本** v1.0 · 2026-12-05　｜　编号 `I01–I54` / `IG / IP / IU / IX` / `ICON-H / ICON-A` / `IQ` 与 `S / V / W / T` 及 `BG/IM/PT / SH/FX/GO/CR / TF/TC/TD/TX / IMG-* / SHAPE-* / TYPE-*` 全部隔离。
**维护约定**：本文是 BLUEPRINT 的第四份增量、`ppt-design-kb` 的「图标元素分册」；改图标规则以本文件为准，不回写蓝图与前三份专项。改卡片后须同步分发 README 的索引行与版本号。
