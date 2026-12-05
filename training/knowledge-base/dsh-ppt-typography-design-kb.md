# 文字设计专项知识库增补（DSH PPT 插件 / Typography Design KB v1.0）

> 检索日期：2026-12-04　|　性质：`dsh-ppt-plugin-expert-mindset-blueprint.md` 的**第三份增量知识条目**，与图片专项、形状专项并列，不改动任何原文
> 目标：把「文字设计」从字体推荐清单变成插件**可查询、可判定、可生成、可验收、可回灌**的规则与知识卡；重点解决**自主判断要不要创意文字 / 要不要换颜色字号位置 / 要不要风格强化**，以及**外溢、错位、漂移、字体错误、乱码**五类事故
> 本文件同时兼容两套运行时约定：工作区分发体系（BLUEPRINT + README）与 `D:\素材生成插件\ppt-design-kb\AGENTS.md` v4.0 常驻上下文

---

## 0. 使用约定：这份增补怎么并入既有知识库

### 0.1 编号隔离（防止与已有 ID 撞号）

| 前缀 | 含义 | 数量 | 与既有编号的关系 |
|---|---|---|---|
| `T01`–`T74` | 本轮新增来源 | 74 | 独立前缀；蓝图 `S01–S38`、图片专项 `V01–V28`、形状专项 `W01–W38` 保持原样，引用时写作 `[T30][S11]` |
| `TF-01`–`TF-10` | 字体族知识卡 | 10 | 写入 `DesignSpec.font_family` / `type_plan.yaml.font_family` |
| `TC-01`–`TC-16` | 创意文字方法卡 | 16 | 写入 `type_plan.yaml.creative_method` |
| `TD-01`–`TD-08` | 文本方向卡 | 8 | 写入 `type_plan.yaml.text_direction` |
| `TX-01`–`TX-08` | 组合方案卡 | 8 | 写入 `type_recipe.yaml.combo_id` |
| `TYPE-H01`–`H18` | 条件化启发式卡 | 18 | 沿用 `IMG-Hxx` / `SHAPE-Hxx` 的字段 schema |
| `TYPE-A01`–`A18` | 文字专项反模式 | 18 | 与蓝图 §6 的 15 条、`IMG-A01…15`、`SHAPE-A01…18` 并列，不覆盖 |
| `TQ-01`–`TQ-28` | 五族质量校验项 | 28 | 新增质检命名空间，映射到 `AuditReport.gates[]` |

合并方式：**按 ID 前缀整块并入知识库**，不做摘要式改写。摘要会丢掉 `unless` 与 `counter_example`，而这两项正是判断力的载体。

### 0.2 双体系兼容（本轮最关键的工程约束）

本文件既要能被工作区的 BLUEPRINT 体系消化，也要能挂进 D 盘 `ppt-design-kb` 的实际运行时。两者不冲突，但**必须显式声明优先级**：

| 约定项 | BLUEPRINT / 图片 / 形状专项 | `AGENTS.md` v4.0 运行时 | 本文件的处理 |
|---|---|---|---|
| 决策顺序 | L0 合规可读 → L1 信息结构 → L2 视觉秩序 → L3 叙事节奏 → L4 风格创意 | S0 提示词解析 → S1 场景/风格 → S3 视觉规格 → S4 Plan → S5 单页成稿 | 文字审美判断一律在 L0/L1 通过之后生效；S3 只从 theme token 读字体/色板/字号阶梯 |
| 约束分级 | HARD_GATE / SOFT_GATE / WAIVER（仅五类可计算项属 HARD） | `HARD-01…10` 十条硬规则 + `auto / semi / false` 能力开关 | 本文件所有数值（字号、透明度、词数、旋转角、色标数）**默认 SOFT 起点**；若部署启用了 AGENTS.md，则 `HARD-03`（可编辑优先）、`HARD-06`（单一主题源）、`HARD-07`（正文 ≥18pt / 大礼堂 ≥24pt、文字/背景 ≥4.5:1、大字 ≥3:1）为该部署的硬闸，**本文件不覆盖、不降级** |
| 能力诚实 | `rationale / risks / alternatives / downgrade_reason` | `capability_level` + 防虚报闸门 `GAT-C` + false 项必须写「建议人工完成」 | 每张知识卡**必填 `capability_level`**，值与 §0.3 映射表一致 |
| 数值来源 | `params [SOFT]` | 「需要数值直接读 `decision-tables.json`，不要让模型凭记忆写 HEX / pt / 英寸」 | 卡片里出现的具体 pt / % / 角度一律标 `[SOFT]` 且注明「运行时以 `decision-tables.json` 为准」，不得写进生成器常量 |
| 检索纪律 | 按 `atom_id` 局部检索，全文只在摄入期读一次 | `kb_query "<中文触发词组合>"`，一次 3–6 块，命中即引用 ID 与出处 | §4.4 给出触发词表；§6 的检索链每次最多召回 6 块 |
| 输出契约 | `slides.yaml` / `assets.yaml` | `DesignSpec / Plan / PageSpec / AuditReport` 四个 JSON | §4.2 的 `type_brief.yaml` 可平铺进 `DesignSpec.type_layer` 与 `PageSpec.elements[].type_style` |
| 几何常量 | `geometry_contract.yaml`（16:9，9pt 文件级下限） | 16:9 默认 13.333 × 7.5 英寸；安全区 x 0.8–12.53 / y 1.25–6.6；栏距 ≥0.3″；底部留白 ≥0.3″ | §7.7 直接采用 AGENTS.md §6 的坐标口径；9pt 仅作文件级底线，投影可读性另按 `HARD-07` 或 SOFT 场景起点 |
| 冲突处理 | 需求矛盾时提分拆方案 | 报 `CNF-xx`，列出冲突项向用户确认，**不得靠出现顺序取后者** | §4.5 复用 `CNF-xx` 编号，用户明确指定 > 知识库推荐，但 HARD 与 false 不可被覆盖 |
| 反馈回流 | 七种受控 hook、跨 deck 才升 L3 | 「反馈按元素归档到对应分册，版本号 +1」 | §9 两者同时满足：hook 写进 `feedback_log`，回灌后 `type_kb_version +1` |

**一句口径**：本文件提供的是**判断依据与算子序列**，不是新的硬规则集；凡与常驻上下文冲突，以常驻上下文为准。

### 0.3 能力开关映射（必须原样遵守，不许「假装会」）

对齐 `AGENTS.md` §2。卡片里的 `capability_level` 只能取以下三值：

| 能力级 | 文字专项涉及的操作 | 前置条件 / 验收 | 既有 ID |
|---|---|---|---|
| `auto` | 纯色文字、字重层级、字号阶梯、横排/竖排文字方向、对齐、透明度水印、文本轮廓、路径转换文字、词表驱动的文本框词云（少量词） | 直接做，走 §7 质检 | — |
| `semi` | 渐变填充文字、渐隐文字、图片/纹理填充文字、布尔运算镂空/剪除、三维旋转与透视、文字云形状填充 | 需底图可用 + 字重足够 + 导出后逐字验收；布尔需 SVG `clipPath` 等价或预生成路径；渐变需 pptx 后处理与 ISO 29500 校验 | `CAP-S01` / `CAP-S02` / `CAP-S05` |
| `false` | **笔画拆分（字体转轮廓）**、依赖拆分笔画的「笔画替换」全自动化、真实品牌字形生成 | **禁止自动实现**，只输出「字体 / 字重 / 拆分说明 + 人工清单」，话术照抄 AGENTS.md §2 | `CAP-F02` |

> 特别注意：教程里大量「拆分文字笔画 → 用图标替换」案例 [T36][T35][T39] 在**本插件里属于 false 能力**。知识卡要保留设计思路供人工参考，但 `capability_level` 必须写 `false`，并给出降级路径（保留可编辑文本 + 装饰矢量），不得写成「插件自动完成」。

### 0.4 卡片 schema：九维 + 文字专用第十维

沿用形状专项的九维卡，新增**必填**的 `capability_level` 作为第十维：

```yaml
card_schema:
  fixed_nine_dims: ["purpose", "pairing", "scenes", "effect", "choose_when", "layout_rules", "feedback_hook", "typical_use", "safety"]
  typography_required_dim: "capability_level: auto | semi | false"
  attached_fields: ["params_SOFT", "gate", "unless", "source_refs"]
  parser_note: "capability_level 缺失时按 semi 处理并写告警；不得默认 auto"
  numeric_policy: "所有 pt / % / 角度 / 词数标 SOFT，运行时以 decision-tables.json 为准"
```

`feedback_hook` 沿用七种受控词表 `AB_PAIR / SLIDER / LOCAL_RESWAP / KEEP_REJECT / BATCH_TOGGLE / CAPTION_EDIT / FREE_TEXT`，不新增取值。

### 0.5 硬规则入库闸门（继承蓝图 §2.3）

任何形如「必须 / 禁止 / 不超过 N」的文字规则，入库前必须能填满：

```
id / condition / tendency / because / unless(≥1) / alternatives(≥1) /
counter_example / source_refs / confidence / evidence_level / last_validated
```

写不出 `because`（机理）或找不到 `unless`（边界）的，标记 `deprecated_hard_rule`。**唯一例外**是 §8.1 的五类可计算项——它们不是设计偏好，而是文件能否打开、字能否读、数据是否失真的客观条件。

### 0.6 来源分级

沿用蓝图口径：**A** = 同行评议论文 / 标准 / 官方技术文档；**B** = 有署名的方法论文章、开源工程文档、厂商官方文档、正式教材；**C** = 教程、社区解读、二手汇编。**C 级与 B/C 级中文资料里的效果量数字（各类 pt、透明度、百分比、"提升 X%"）一律只取方向性结论，不写成插件指标，并注明「以原始文献为准」**。完整清单见附录 A。

---

## 1. 资料综述：本轮新增的核心观点、判断依据与可迁移原则

### 1.1 字体不是风格标签，判断的落点是「气质一致性」

| 核心观点 | 判断依据 | 可迁移原则（可直接写卡） |
|---|---|---|
| 字体确实携带稳定的人格联想：衬线被判为更传统、权威、优雅、有文化；无衬线更现代、简洁、理性、年轻；等宽平淡；书法/手写体年轻、随意、有艺术感 | Shaikh/Chaparro/Fox 的 15 组语义量表在线调查（衬线=传统、无衬线=随意、等宽=平淡）[T01]；40 字体三因子（Potency / Evaluative / Activity）[T03]；20 字体五因子（sans / serif / script-funny / modern display / monospaced）与用途调查 [T02] | `font_persona` 查表只用于**缩小候选**，不能单独定字体；先判 `tone × industry × page_role`，再选族 |
| **一致性比字体本身更重要**：同样一款 playful 字体用在儿童产品上恰当、用在法律通告上刺眼，读者真正察觉的是「不匹配」而非「不够高端」；多数屏幕文档更适合 Potency/Evaluative 高、Activity 低且易读性高的字体 | World Scientific 第 13 章：网站广告以「字体人格与产品人格一致」最合适，其余文档以高 Potency/Evaluative + 高可读性为佳 [T03]；Everything Fonts 综述强调 congruence 优先于 face [T04] | **判定顺序固定为「内容气质 → 受众 → 页角色 → 字体族」**；从「哪个字体高级」开始即命中蓝图反模式 #2 [T03][T04] |
| 「难读字体提升记忆」的 disfluency 效应大规模重复实验未能复现；字体与字号、x-height、熟悉度常发生混淆 | Everything Fonts 对加工流畅度文献的梳理：主观努力估计较稳，"更难读→更真实/记得牢"效应弱且未复制 [T04] | **禁止以「加深印象」为由故意降低可读性**；列入 `TYPE-A` 反模式 [T04] |
| 衬线商务文档偏好 71%、无衬线网站文本 62%；Script/Funny 体在科学文档、表格、数学文档几乎无人选（2–3%） | Perception of Fonts 用途调查 [T02] | 场景矩阵（§4.3）用这些方向性结论做**倾向权重**，不写成硬阈值；数字只标 C/B 级参考 [T02] |

### 1.2 中文字体分类与五类场景：从「笔画来源」推气质

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 中文基础字体分宋（衬线）、黑（无衬线）、楷、仿宋；宋体横细竖粗与字脚源自雕版木纹与磨损，因此天然携带「古典 / 印刷 / 文化」语义；黑体笔画均匀、宽度规范，为屏幕显示优化 | 数英网中英文字体指南 [T05]；设计达人分类 [T06]；秒出PPT 对衬线/非衬线特征的定义 [T07] | `TF-01…03` 按**笔画机理**建卡，不按「好看」建卡；屏幕小字号优先黑体，长文/国风优先宋体 [T05][T07] |
| 圆体、手写硬笔、书法毛笔、艺术装饰体属于风格化族：圆体=活泼温馨，书法=国风/磅礴/情绪张力，艺术体个性强但通用性弱，**严禁用于大段文字** | 设计达人五大类与适用边界 [T06]；基奥 VI 指南 [T09]；数英网 [T05] | 风格化族默认 `max_role = cover_title / section / emphasis`，正文页自动排除；一页不超过 1 种风格化字体 [T06][T09] |
| 场景映射：简约高级→细黑/细宋；活泼温馨→圆体；国风文艺→宋/书法；科技现代→黑体/几何无衬线；商务严肃→非衬线易识别 | 设计达人总结 [T06]；秒出PPT 逐例（科技页用宋体突兀、入职培训用隶书不当、风景页用楷体不当）[T07] | `scene → font_family` 做成可查表（§4.3），并附**反例**：同一页里「中国风背景 + 现代黑体大标」属于气质冲突 [T06][T07] |
| 中英混排遵循同类风格匹配：中文黑体配英文 Sans，中文宋体配英文 Serif；先定中文字体，再挑字高/字重接近的英文与数字 | 设计达人 [T06]；PixelCake：先选中文再配英文数字，图表标签最易暴露不协调、英文勿用 Light [T10] | `font_pairing` 必检「字高、字重、数字宽度」三轴；英文/数字禁用 Light 以匹配中文视觉重量 [T06][T10] |
| 字号阶梯与字重比颜色更稳定：标题 Bold / 正文 Regular / 重点 Medium 或 Semibold；一页只一句重强调；三层字号递减、行距有区间；全篇一致性比绝对值更重要 | 二狗PPT 三层信息与字重优先 [T11]；PixelCake 场景字级表 [T10]；WPSFix「观众不会注意 18 还是 20pt，但会注意第 3 页比第 5 页小」[T13]；WPS 365 母版/层级映射 [T12] | 层级**先靠字号与字重**，颜色只作辅助；所有 pt 值标 SOFT 且由 `decision-tables.json` 提供；`HARD-07` 部署下按其下限 [T10][T11][T12][T13] |

### 1.3 OOXML 三槽位：字体错误与漂移的技术根因（可写成硬规则）

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| DrawingML 文字字体分 `a:latin`（拉丁）、`a:ea`（东亚）、`a:cs`（复杂文种）三个槽位；`python-pptx` 的 `run.font.name` 只写 `a:latin`，**管不到中文** | 林德熙 OpenXML 字体解析 [T22]；AI智能范式网批量换字体实战 [T25]；TrueSight CJK 一致性 [T24] | **生成器必须显式写 `ea`（并同步 `cs`）**，否则中文字体随环境漂移；属输出格式，归 HARD [T22][T24][T25] |
| 主题字体引用 `+mn-ea` / `+mj-lt` 需再解析 `theme1.xml` 的 `majorFont / minorFont`；主题的 `<a:ea>` 常为空字符串，三级继承走完后落到渲染器默认 CJK 字体——**不报错、不是方框，而是「字体设了但没生效」的静默回退**；theme 另有约 30 条 `script` 查找表（Hans 指向宋体），是否参与取决于语言标注与实现 | 林德熙 [T22]；GitHub docx-cn 对 `w:eastAsia` 继承链的逐层拆解 [T23] | 交付件禁止只写主题引用不写实体字体名；`font_resolve_chain` 要在 `AuditReport` 里可追溯；`altLang` 默认不写则用 `lang` [T22][T23] |
| 字体可嵌入性由字体作者设定四级：不可嵌入 / 预览·打印 / 可编辑 / 可安装；并非所有 TrueType 都能嵌入；官方建议嵌入**全部字符**而非「仅使用的字符」，优先 OTF/TTF、避免 PostScript（.pfb/.pfm） | 微软《嵌入自定义字体的好处》[T20] | `font_manifest` 必填 `embed_level / file_format / embed_scope`；受限字体即降级到 OFL 兜底字体并写 `downgrade_reason` [T20] |
| 以 `.ppt` 早期格式保存会丢弃嵌入字体并替换原字体；官方解决方案是改存 `.pptx` 后重新嵌入，或用「替换字体」批量换成可嵌入字体 | 微软 KB922958 / Learn [T21] | 交付格式默认 `.pptx`；检测到 `.ppt` 目标即触发 `TQ-FT` 告警 [T21] |
| 中英文分别设字体、特殊字体的 Word 文本框/Web 对象不随嵌入指令、老旧 PostScript 不支持嵌入、混合编码缺对应字形会跳字，是「勾了嵌入仍变样」的四类常见原因 | Office 秘技基地 [T26]；腾讯/超星等教程现象汇总 [T08] | 生成后做**换机渲染探针**（§6.3 G2），不是只看本机截图 [T26] |

### 1.4 乱码 ≠ 缺字：三族症状的诊断路径完全不同

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 空心方框（tofu / `.notdef`）表示**码位正确但字体没有字形**；问号 `?` 表示文本被迫经过无法存储的字符集、**原数据可能已丢失**；「涓浗」式乱码是 UTF-8 字节被错误编码解读 | chinesedocconverter 症状分类 [T27]；SymbolDb 对 `.notdef` 与字体回退链的解释 [T28]；人人代码 [T29] | `TQ-EN` 按症状分三支，禁止统一「转个码」处理；问号型必须回源文件，不得"修复" [T27][T28][T29] |
| 官方诊断顺序：能否选中复制一句真中文 → 换字体后是否显现 → 复制出来是否随机生僻字 → 词中是否有问号；只有可读后才谈简繁转换 | chinesedocconverter 诊断顺序 [T27] | 把该顺序写成 §7.5 的固定检测流水线 [T27] |
| 字体回退链不一定覆盖所有码位（生僻字、Emoji、①②等符号、字体子集化）；带空格的字体名不加引号会被拆成两个字体名导致回退失效；服务端绘图/PDF 必须显式指定中文字体文件 | SymbolDb [T28]；人人代码 [T29] | `font_fallback_chain` 必须显式写出并加引号；导出位图/PDF 前校验 CJK 覆盖率 [T28][T29] |
| SVG 词云在另一台电脑打开时若缺同款字体会出现文字重叠；解决是导出 PNG 或在 SVG 软件里重新指定字体 | HAPPY 工具常见问题 [T58] | 词云导出优先 PNG 或**把文字转为原生文本框**；若必须 SVG，字体名写入交付清单 [T58] |

### 1.5 创意文字：官方能做的事实与必须守住的边界

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 文本填充支持**纯色 / 渐变 / 图片 / 纹理**，且可加轮廓（颜色、粗细、线型）与效果（阴影、映像、发光、三维旋转、棱台）；渐变由「类型 / 方向 / 角度 / 色标（位置+颜色+透明度）」定义，角度仅线性类型可用 | 微软《添加或删除文本或艺术字的填充、轮廓或效果》[T30]；微软《设置文字效果格式（文本填充窗格）》[T31]；繁中版补充透明度 0–100% 与色标结构 [T31] | `TC-02/03/04/05` 的参数字段直接按官方窗格命名；**色标透明度是渐隐的原生实现**，不必先把文字转形状 [T30][T31] |
| **官方关键事实**：对非连续文本片段应用图片填充时，每个选区各自填满整张图片，图片**不跨越文本选区** | 微软 [T30] | 生成器若对多段选区做图片填充，必须逐段单独设置并做 `render_probe`；否则出现「图片被切成几份」的错图 [T30] |
| 图片填充文字在 2013+ 原生支持；2010/2007 需走 WordArt 或「文字转形状 + 相交」；Mac / Online 支持 | 万盛教程版本兼容表 [T33]；iSlide 实操 [T41] | `capability_level=semi`，前置 `powerpoint_version >= 2013`；不满足走布尔相交降级并标 `downgrade_reason` [T33][T41] |
| 「文本选项」与「形状选项」是两层：前者只改文字，后者改整个文本框；做立体字要在文本选项里设三维旋转 + 三维格式「深度」，再加阴影 | WPS 官方教程 [T34]；iSlide 6 技巧 [T41] | `TX-01/02/04` 的算子序列必须标明作用在 `text_options` 还是 `shape_options`，否则效果落在错误层 [T34][T41] |
| 文字方向官方支持水平 / 竖直 / 旋转 90°·270° / 堆叠；可设自动换行、四边内边距、垂直对齐、两种自适应（「调整形状大小以配合文字」与「溢位时缩小文字」）；镜像用 3D 旋转 X 或 Y = 180° | 微软《设置文本方向和位置》[T32]；繁中版补充四边距定义 [T32] | `TD-01…04/08` 按官方枚举建卡；**两种 autofit 不得混用**（§7.2 错位来源）[T32] |
| 创意文字方法族（教程级证据）：文字蒙版/镂空（布尔「组合」「剪除」）、文字渐隐（渐变透明度色标，或拆单字转形状后相交）、空心描边字、文字遮挡穿插、笔画替换、路径文字（文本效果→转换）、水印（文字透明度，常用英文）、折纸字（渐变矩形覆盖笔画连接处）、抖音故障风（三层文字 + 细矩形条错位）、文字变形（转形状后编辑顶点） | PPT世界两篇 [T35][T36]；凤凰网 [T37]；八戒头条 [T38]；超星 [T39]；iSlide 求职简历（重彩错位）[T44] | 建成 `TC-01…16`；每项写清**算子序列、可编辑性损失、所需能力级**；纹理填充须与字义相关（剪纸→「剪纸」）[T35][T36][T37][T38][T39] |

### 1.6 文字云：算法事实、美学约束与数据诚实

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| Wordle 用贪心放置 + 交叠测试生成紧凑布局，对字体、颜色、构图给予专门处理；其美观高度依赖所选字体 | Viegas/Wattenberg/Feinberg, IEEE TVCG 2009 [T47]；GeekPlux 对算法与不足的梳理 [T49] | 词云生成必须显式指定字体并做渲染复核；「宋体中文 Wordle」是已知失败样式 [T47][T49] |
| 形状词云算法：形状感知的阿基米德螺旋线 + 距离场；复杂凹多边形先用 watershed 分割；用 top-N 核心词走螺旋线、其余填充词走扫描线做二次填充；可编辑词云（EdWordle）用刚体 + 中心吸引力/邻接吸引力力学模型 | 字节跳动数据平台《词云指北》[T48] | `TC-15` 的 `shape_wordcloud` 算子序列按此实现；**二次填充会干扰核心词观察**，默认关闭 [T48] |
| 已知偏差：词频决定字号但**词长影响判断**（长词面积更大显得更重要）；颜色多无语义、浪费视觉通道；**东亚方块字分词单一，同一算法下比字母语言更密集、有压迫感** | 词云指北 [T48]；GeekPlux [T49] | 中文词云降低密度、放宽间距、优先 0°/90° 方向；字号按 `sqrt` / `log` 压缩而非线性 [T48][T49][T58] |
| 工具参数族：Words（导入/词频/尺寸/是否重复）、Shapes（内置/自定义 Add image，PNG）、Fonts（**中文需自行 Add font 上传**）、Layout（横竖斜、Words amount、Density）、Style（单色系、≤2 色、透明背景）；可导出「可编辑图形」或「图片」两种 | 030ad 逐项说明 [T50]；PPT百科三工具 [T51]；超星口袋动画 PA 参数 [T52]；6k6k [T54]；Autoppt [T57] | `TC-14/15` 参数按这五组命名；**中文必须上传中文字体**，否则乱码/方块；默认透明背景、单色系 [T50][T51][T52] |
| 形状隐喻要有语义：圆形/椭圆=包容·循环·生态·和谐（品牌愿景、文化图谱）；尖锐几何=突破·速度·变革（竞争分析）；自定义产品轮廓=「语义=实体」；权重应做极端对比（1–2 个核心词远大于辅助词）以建立视觉中心 | TrueSight 权重→形状→色彩闭环 [T62]；030ad 的反面案例「不知道这个形状代表什么意思」[T50] | `TC-15.choose_when` 要求形状可回答「为什么是这个轮廓」；随机轮廓一律判 `TYPE-A` [T50][T62] |
| 词频≠重要性；停用词、同义词未归并、分词切碎（「人工智能」→「人工」「智能」）、否定/比较语境（「质量不错」vs「质量有问题」）、同一人长回答刷屏都会让词云撒谎；词云的位置/颜色/方向**本无含义**，大小只表示次数 | 赛文两篇 [T59][T60]；FineBI 误区 [T61]；TrueSight 语义权重（TF-IDF / TextRank）[T63]；HAPPY 工具 [T58] | `TC-14` 必填 `weight_definition / segmentation_rules / stopwords / synonym_merge / dedup_per_source`；**词放不下不得悄悄删**，须报 `placed / unplaced` 数量；精确比较改附表或条形图 [T58][T59][T60][T61] |
| 典型场景：发布会文字背景墙、跨年演讲金句云、用户评论关键词、品牌 100 强文字墙、大事件回顾；可用个别词的位置/大小/颜色/透明度形成远近高低错落，或叠加三维旋转让文字「站起来 / 躺下去」 | iSlide 文字云应用 [T53]；PPT世界雷军演讲案例 [T55]；6k6k [T54]；WPS 词云图（可编辑、提示框显示词频）[T56] | `TX-05` 组合卡；WPS 原生词云图优先于位图（保住可编辑性）[T53][T54][T55][T56] |

### 1.7 文本方向：竖排不是把横排旋转 90°

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 传统汉文竖排自上而下、行**由右向左**；现代横排由左至右。竖排时逗号/顿号/句号位置由左下改右上（繁中排版习惯置行中），引号/括号/书名号/破折号旋转 90°；数字多用汉字数字，阿拉伯数字与拉丁字母可照常、或顺时针 90° 并排 | 百度百科《东亚文字排版》[T64]；mojicnt《竖排》[T65]（含 CSS `writing-mode: vertical-rl`、`text-orientation: upright/sideways`、`text-combine-upright` 的类比） | `TD-02` 必检「行方向 / 标点位置 / 括号旋转 / 英数处理」四项；**只把文本框旋转 90° 不算竖排** [T64][T65] |
| 直排需要重设标点方向、行内标记与字距逻辑；单纯旋转会保留横排标点位置、空白与字距，导致标点错位、断行不自然；是否可用直式字形取决于字体是否支持 OpenType `vert` / `vrt2` | 企鵝印刷直排印前清单 [T66] | `TD-02` 前置校验 `font_vertical_glyph_support`；不支持时降级为「短句 + 每字独立文本框」，并标 `downgrade_reason` [T66] |
| 「文字方向」让字保持正立但排成一列列；「旋转文本框」让整块连同字一起倾斜；竖排方向一旦改变，行距、缩进、标点、图片位置的含义全变，排完再改等于重做 | WPS 中国 [T46]；PPT助手 [T45]；微软方向与位置 [T32] | `text_direction` 在 S3 视觉规格阶段锁定，S5 之后禁止整册切换；`TD-06` 倾斜与 `TD-02` 竖排不得互相冒充 [T45][T46][T32] |
| 错位编排两种形式：①在对齐基础上空出文段距离（类首行缩进，形成留白与层次）；②完全脱离对齐参考线交错排列（多用于书法体标题）；文段、图文错位可造节奏，但**必须保住信息连贯与阅读顺序** | iSlide《错位排版》[T43] | `TD-06` 写清两型与适用角色；错位后须跑「阅读顺序探针」（§7.2）[T43] |
| 十字交叉（横排与竖排文本在同一视觉中心相交）在官方枚举里没有独立项，属于**组合排版**而非方向设置 | 微软方向枚举 [T32]；iSlide 错位与书法标题案例 [T43]；中国风封面案例 [T35][T39] | `TD-05` 实现为「两个独立文本框 + 遮罩/层级控制」，交点处必须做可读性裁切，归入 `semi` [T32][T43] |

### 1.8 组合特效：预设先行、同侧成组、越靠外角度越大

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 多图三维旋转：左侧用「透视:右」、右侧用「透视:左」，**越靠外透视角度越大**；多列/多行时同一侧先组合再旋转；三维格式「深度」+ 阴影可得立体字 | iSlide《三维旋转效果设置教程》[T40]；WPS 官方立体字教程 [T34] | `TX-01/02/04` 的透视参数按「中心→边缘递增」生成，不逐对象随机给值 [T40][T34] |
| 调角度的实用做法：先从预设里找最接近的，再微调 XYZ 与透视；「文本选项」的 Y 旋转让文字躺下，X/Y/Z 分别对应三轴 | iSlide 6 技巧「先打地基」[T41]；WPS 官方 [T34]；秋叶立体风（拆多文本框逐个改角度形成弧形曲面，贴合图片空间）[T42] | `TX-02` 先查 `preset_id`，再写 `rotation_xyz`；把标题拆成多文本框时要保留 `source_text` 与原始字符串 [T41][T42] |
| 文字重彩/倾斜：复制文本改色后错位重叠置于底层（重彩）；文本框用「文本效果→三维旋转→离轴向右」得倾斜 | iSlide 简历案例 [T44]；秋叶立体风 [T42] | `TX-01` 的重彩层错位量标 SOFT，且必须做**底层对比度**校验（§7.1）[T44] |
| 编辑顶点改造字形：文字转形状后拖动顶点可让笔画连接、拉长、断开；但会失去预设调整手柄与文本可编辑性 | 凤凰网「文字改造」[T37]；八戒头条「相交转形状后调整顶点」[T38]；形状专项 `GO-02` 结论 [W01][W08] | `TX-04` 的顶点编辑标 `reversibility: partial` + `capability_level: semi`，且强制保留 `source_text` 副本 [T37][T38] |

### 1.9 可读性与对比度：渐变/图片上的文字要测「最差点」

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| WCAG 2.2 SC 1.4.3：普通文本 ≥4.5:1、大文本 ≥3:1（大文本定义约 18pt 或粗体 14pt）；AAA 为 7:1 / 4.5:1；非文本 UI 与有意义图形 ≥3:1（1.4.11） | OpenReplay 中文阈值表 [T67]；Gotalt [T68]；Webenture [T69]；GetWCAG [T70] | 与 `HARD-07` 一致；`TQ-01…` 用可计算比值而非肉眼判断 [T67][T68][T69][T70] |
| **渐变/照片背景没有单一底色**：要在文字覆盖区域的**最差位置**取值，而不是点一个像素；半透明文字须先与背景混合再测；不达标应改设计（加实色/半透明底板、压暗底图、移到平静区域）而不是改测量方法 | Gotalt 对 F83 与图层混合的说明 [T68]；GetWCAG [T70]；Webenture「测试用户实际看到的颜色」[T69] | `TC-02/03/04/07/11` 全部挂 `TQ-02 contrast_worst_case`；渐隐文字的**透明端不得承载语义** [T68][T69][T70] |
| 细体字即使数学比值通过仍可能难读；对比度只是可读性的一部分，还需字号、字重、间距共同满足 | bato/GetWCAG 综述 [T70]；Webenture [T69] | 创意文字禁用 Light/Thin 字重；`TF-02` 的 `min_weight` 标 SOFT 但写进 `choose_when` [T69][T70] |

### 1.10 快速学习新创意文字：存算子序列，不存截图

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 平面设计没有 success oracle、长时程信用分配困难（几十步里定位是哪一步错），因此要让「模型周围的东西」学：程序性记忆沿 widening（未覆盖子任务铸新技能）与 deepening（成功/失败对比修订旧技能）双向演化，所有变更过「匹配回放门」 | Designer-RSI（Adobe / Brown, arXiv:2609.22086）解读 [T71] | 新 `type_recipe` 必须存**可回放的算子序列 + 失败案例**，不能只存效果图；变更过 G1–G4 四闸 [T71] |
| 案例导向学习把过往任务抽象成三类可复用资产（知识要点 / 分析提示 / 操作技能），任务越复杂增益越大；同一 agent 的经验可被其他 agent 直接引用 | Agents Report 对 CBL 框架的解读 [T73] | 三层记忆 L1 反思 / L2 原则卡 / L3 技能，沿用图片专项 §9 [T73] |
| 检索瓶颈在**结构相似**而非主题相似：MAC/FAC 两阶段（先廉价表面过滤、再昂贵结构映射）；概念应走 Observe→Propose→Test(held-out)→Promote→Instantiate→Review→Retire 生命周期；让同一个 agent 自评自升会把错误固化 | UnderstandingMachine《Concept Memory》[T72] | 案例按**结构不变量**（对比/演进/构成/因果/氛围）索引；G3 必须用留出案例验证，不由生成者自评 [T72] |
| 三层技能库（Archetypes / 正规则与负规则 / 证据设计）经 Add·Diagnose·Merge 维护，可跨尺度迁移 | Auto-Robotist [T74] | `type_recipe` 库同样分「原型 / 正负规则 / 证据页」三层 [T74] |

---

## 2. 分类本体：四轴 + 页角色 + 事故族

### 2.1 四轴定义（互不重叠，可组合）

```yaml
typography_axes:
  font_family: "TF-01…TF-10：这一页的笔画气质由谁承载"
  creative_method: "TC-01…TC-16：对文字做了什么处理（可多选，但主效果仅 1 个）"
  text_direction: "TD-01…TD-08：文字沿什么方向读（单选，组合用 TX）"
  combo_recipe: "TX-01…TX-08：跨轴的可复现算子序列（可选，引用前三轴的 ID）"
  mutual_exclusion: "一页最多 1 个主创意方法 + 1 个主方向；第 2 个创意方法须写 design_rationale 并降为 WAIVER"
```

### 2.2 `type_role` 五值判定（对齐形状专项 `shape_role`）

| 值 | 含义 | 典型页 | 允许的最大创意强度 |
|---|---|---|---|
| `structural` | 文字就是信息本体，读者要逐字读 | 正文、条款、数据说明、表格 | 纯色 + 字重层级；禁渐变/渐隐/图片填充/三维 |
| `emphasis` | 一句话/一个数字要被第一眼看到 | 结论页、关键数字、行动标题 | 允许 1 个强调手段（色差 / 字号差 / 圈定 / 下划线） |
| `enrichment` | 文字用于丰富氛围但不承载论证 | 章节页背景文字墙、水印、注释云 | 低强度：水印、低透明度、文字云背景 |
| `creative` | 文字本身成为视觉主体 | 封面、章节、过渡、致谢 | 高强度：镂空、渐隐、图片填充、透视、组合方案 |
| `brand` | 受品牌 VI 约束，字体/色/字距不可自由发挥 | 对外发布、投标、品牌页 | 由 `brand` 槽位与 theme token 决定，规则让位 |

> 判定优先级：`brand > structural > emphasis > enrichment > creative`。**论证链中间页出现 `creative` 即扣分**——诱惑性细节效应与信号原则的结论沿用形状专项 §1.2–1.3 [W27][W28]。

### 2.3 五类事故族（对应 §7 的质检族）

| 族 | 定义 | 文字专项的技术根因 |
|---|---|---|
| `OV` 外溢 | 文字超出文本框 / 安全区 / 页面 | `bodyPr` 三种自适应、汉字净高度、渐变/发光外扩、词云填充词溢出 |
| `MS` 错位 | 元素相对关系不对 | autofit 混用、交点遮挡未裁切、词云随机布局导致阅读顺序断裂、竖排标点位置 |
| `DR` 漂移 | 换机 / 换版本后位置或字形改变 | `a:ea` 未写、主题字体静默回退、字体替换重排、SVG 词云缺字体、`.ppt` 另存丢嵌入 |
| `FT` 字体错误 | 用错字体族 / 字重 / 许可 | 场景气质冲突、中英混排不配、受限字体、GPL/NC 字体入库、品牌 VI 被覆盖 |
| `EN` 乱码 | 字符不可读 | tofu 缺字形、问号型数据丢失、编码误读、中文词云未上传中文字体、生僻字无覆盖 |

### 2.4 文字承载形状：四类形状设计与观感反馈

> 这一节只描述**为文字服务的形状**。通用形状语言（形状族、六类效果、控点/顶点/控杆、布尔五运算）全部复用 `dsh-ppt-shape-design-kb.md` 的 `SH / FX / GO / CR` 卡，本文件不重复造卡。

| 类型 | 典型形态 | 使用目的 | 观感反馈（层级 / 可读性 / 认知负担 / 风格一致） | 搭配原则 | 布局安全约束 | 关联卡 |
|---|---|---|---|---|---|---|
| **容器形状** | 底板色块、胶囊标签、分屏矩形、下划线直线、渐隐蒙版 | 给文字划出可读区、建立分组与层级 | 层级↑（一眼分出主次）；可读性↑（复杂底图上尤其明显）；认知负担↓（对齐边缘自动成组）；风格一致由 `shape_style_family` 全册锁定 | 一套 deck 一个效果族；阴影只表达「谁在上面」、方向全篇一致、不用纯黑；文字与底板保持足够色差 | 四边内边距显式；底线与文字基线绑定；旋转容器预留 `effect_bbox_allowance`；不得压住正文阅读区 | `TC-01` `TC-07` `TX-03` `TX-06` `W16` `W29` |
| **裁切形状** | 自定义轮廓文字云、产品/行业剪影、异形图片窗口、路径文字的弧形载体 | 让文字填进有语义的轮廓，建立「语义＝实体」 | 层级↑（轮廓即视觉中心）；可读性随轮廓复杂度↓；认知负担↑（凹形细节处字形破碎）；风格一致靠单一字体与单色系维持 | 圆形/椭圆=包容循环；尖锐几何=突破速度；轮廓必须能回答「为什么是它」；中文降低密度、限制 0°/90° | 复杂凹形先分割再填充；核心词走螺旋线、填充词走扫描线且默认关闭二次填充；报 `placed/unplaced` | `TC-08` `TC-14` `TC-15` `T48` `T62` |
| **布尔形状** | 镂空蒙版字、剪除字、文字与图片相交、拆分笔画碎片 | 把文字变成版式结构件而非文本 | 层级↑↑（有景深）；可读性依赖底层对比度；认知负担↑（破坏性、不可二次编辑）；风格一致靠整套同构过渡页 | 先选形状再选文字；`operand_order` 必填；分屏两矩形各执行一次且边界对齐；纹理须与字义相关 | 保留 `source_text` 并标 `reversibility=false`；false 能力（笔画拆分）只输出人工清单；`precheck` 通过才执行 | `TC-05` `TC-11` `TC-12` `TC-16` `W02` `W18` |
| **空间形状** | 旋转底板、透视左/右、编辑顶点后的不规则容器、三维深度+阴影 | 让文字进入场景空间，制造纵深与动势 | 层级↑（有纵深）；可读性随倾角↓；认知负担↑（观众需重建空间）；风格一致靠同一 `preset_id` 与「中心→边缘递增」的角度族 | 先查最接近预设再微调 XYZ；同侧多对象先组合再旋转；3D 只作用于形状几何、文字仍平面，含正文禁用 | 显式写 `left/top/width/height`，不依赖自动 bbox 反推；旋转/透视后重算包围盒；数据编码图形禁用 3D | `TD-07` `TX-01` `TX-02` `TX-04` `W07` `W30` |

**统一约束**：一页最多一个主强调形状、一个主创意文字方法；第二个强调会摊薄差异使两者同时失效 [W29]。四类形状可叠加，但必须写 `design_rationale` 并跑「关闭效果测试」——关掉形状效果后若页面更清晰，说明该形状只是装饰，应移除 [W15][W16]。

---

## 3. 知识卡（42 张，全部为可解析 YAML）

### 3.1 字体族卡 `TF-01…TF-10`

```yaml
knowledge_cards:
  - id: TF-01
    purpose: "用宋体/衬线的雕版笔画语义承载文化、传统、权威与长文阅读"
    pairing: "配英文 Serif（Times/Georgia）；配水墨、宣纸、竖排、印章、细线分隔；避免配几何无衬线英文"
    scenes: "中国风、文艺、文化教育、出版画册、法律金融的权威感、长文引用"
    effect: "优雅、古典、有底蕴；小字号下清晰度下降，且偏正式、不够亲切"
    choose_when: "tone 含 传统/典雅/人文/国风，或 page_role 为长文引述；正文为简体长文时优先思源宋体类"
    layout_rules: "标题可用大字号粗宋，正文不低于该部署的最小可读字号；深色底需复核细横笔是否消失"
    feedback_hook: "AB_PAIR(判据=气质是否与主题一致) / BATCH_TOGGLE(整套中西文配对)"
    typical_use: "国风封面主标用粗宋或书法，正文回落到黑体；中英分别设字体"
    safety: "FT-03 中英风格不匹配；TQ-02 细笔画在深色/渐变底上对比度不足；TQ-21 主题 ea 为空导致静默回退"
    capability_level: "auto"
    params: {role_scope: "title|quote|long_text", min_weight: "[SOFT] 避免 Light", contrast_check: "worst_case"}
    gate: SOFT
    unless: "科技发布会主视觉、数据密集页、小字号图表标签；此时改用 TF-02"
    source_refs: [T01, T02, T03, T05, T06, T07, T09]
  - id: TF-02
    purpose: "用黑体/无衬线的均匀笔画承载现代、理性、科技与屏幕可读性"
    pairing: "配英文 Sans（Arial/Inter/Roboto）与 Medium 以上字重；配扁平形状、栅格、数据图表"
    scenes: "商务汇报、科技互联网、B2B、产品发布、数据页、图表标签、正文兜底"
    effect: "干净、专业、易读；缺点是偏中性、缺少个性，用不好显得普通"
    choose_when: "默认兜底族；scene 为商务/科技/数据，或 audience 为专业评审，或 deliver_mode 为投影"
    layout_rules: "层级靠字号+字重（Bold/Medium/Regular），不靠给每层换颜色；数字用等宽/tabular"
    feedback_hook: "BATCH_TOGGLE(整套字体族切换) / AB_PAIR(判据=后排是否读得清)"
    typical_use: "思源黑体 / HarmonyOS Sans / MiSans 作正文，标题换同族更粗字重或 TF-10 标题体"
    safety: "FT-04 英文误用 Light；TQ-21 ea 未显式写入；TQ-01 小字号在投影场景失读"
    capability_level: "auto"
    params: {role_scope: "body|label|data|title", weight_ladder: "[SOFT] Bold/Medium/Regular"}
    gate: SOFT
    unless: "需要国风/文艺气质，或品牌 VI 已指定衬线；此时走 TF-01/TF-03 并写 design_rationale"
    source_refs: [T01, T02, T05, T07, T09, T10, T11, T13]
  - id: TF-03
    purpose: "用楷体/仿宋的弧线笔画承载手写温度、传统教育与文化类文本"
    pairing: "配宣纸纹理、竖排、印章、细墨线；避免与科技渐变/霓虹同页"
    scenes: "古文引用、诗词、教育课件、文化类说明、传统节庆"
    effect: "亲和、书卷气；屏幕小字号下是基础字体里最不适合的之一"
    choose_when: "tone 含 古典/书卷/人文 且文本短、字号大；或需要与传统意象呼应"
    layout_rules: "只用于短句/标题/引文；禁止大段正文；竖排时先校验 vert/vrt2 直式字形"
    feedback_hook: "KEEP_REJECT(是否一眼读得清) / AB_PAIR(判据=是否更像手写而非印刷)"
    typical_use: "霞鹜文楷作短引文，正文仍用 TF-02"
    safety: "OV-01 大段文本；TQ-02 细弧线低对比；FT-02 气质冲突"
    capability_level: "auto"
    params: {role_scope: "quote|short_title", max_chars: "[SOFT] 短句"}
    gate: SOFT
    unless: "投影远距离或受众含大量年长观众；此时改用 TF-01 粗宋或 TF-02"
    source_refs: [T05, T06, T19, T66]
  - id: TF-04
    purpose: "用圆体/软萌族承载活泼、温馨、低攻击性的情绪"
    pairing: "配圆角形状、柔和渐变、粉彩或暖色；避免配尖锐几何与硬阴影"
    scenes: "亲子、教育低龄、餐饮、活动暖场、可爱风封面"
    effect: "年轻、亲和、有活力；在严肃场景中显得不专业"
    choose_when: "tone 含 可爱/温馨/活泼 且 audience 非专业评审"
    layout_rules: "仅标题/短语；一页不超过一种风格化字体；正文回落 TF-02"
    feedback_hook: "KEEP_REJECT(是否过幼) / AB_PAIR(判据=是否与受众年龄相符)"
    typical_use: "站酷快乐体作节日封面主标，内页全部回落到黑体"
    safety: "FT-02 商务/法律场景误用；TQ-01 圆体小字号辨识度"
    capability_level: "auto"
    params: {role_scope: "cover_title|section", scene_whitelist: "[可爱, 亲子, 餐饮, 活动]"}
    gate: SOFT
    unless: "金融、法律、医疗、投标等严肃场景；Script/Funny 族在科学/表格类文档几乎无适配 [T02]"
    source_refs: [T01, T02, T06, T09, T19]
  - id: TF-05
    purpose: "用书法/毛笔体承载国风张力、磅礴气势与情绪强度"
    pairing: "配水墨、山水、笔刷、印章、竖排、错位；可拆单字做错落排版"
    scenes: "中国风封面、传统节日、气势型发布会主标、文化宣传"
    effect: "笔触随性洒脱、艺术感与情绪张力极强；风格局限大"
    choose_when: "page_role 为 cover/section/closing 且 tone 含 国风/磅礴/传统"
    layout_rules: "严禁大段文字；拆单字后逐字控位置与大小；草书类更适合竖排"
    feedback_hook: "AB_PAIR(判据=气势是否贴合主题) / LOCAL_RESWAP(只改单字错落位置)"
    typical_use: "选书法字→拆合为单字→大小错落→加中式笔刷点缀→补装饰性小字"
    safety: "FT-01 字体许可；FT-05 笔画拆分属 false 能力；TQ-26 生僻字缺字形"
    capability_level: "auto"
    params: {role_scope: "cover_title|section|closing", max_chars: "[SOFT] 短标题"}
    gate: SOFT
    unless: "需要逐字可读的长文案或数据；书法体不得进入论证链"
    source_refs: [T06, T08, T35, T39, T43, T64]
  - id: TF-06
    purpose: "用硬笔手写/艺术装饰体承载个性、生活化与创意行业气质"
    pairing: "配手绘线稿、胶带/贴纸、孟菲斯描边字；避免与拟物 3D 同页"
    scenes: "创意/营销、生活方式、文创、个性化封面"
    effect: "个性鲜明、通用性弱；仅适合标题、LOGO、特色主题"
    choose_when: "brand 未锁定字体且 tone 明确要求个性表达"
    layout_rules: "仅标题/LOGO；正文与数据禁用；一页一种风格化字体"
    feedback_hook: "KEEP_REJECT(是否喧宾夺主) / CAPTION_EDIT(改字即改轮廓)"
    typical_use: "硬笔手写体作生活化配图标题；描边/故障风用于孟菲斯风格封面"
    safety: "FT-01 授权；FT-03 中英混排不协调；TQ-26 特殊符号缺字形"
    capability_level: "auto"
    params: {role_scope: "title|logo", scene_blacklist: "[法律, 金融, 医疗, 数据]"}
    gate: SOFT
    unless: "对外正式报告、投标、品牌 VI 已锁定字体"
    source_refs: [T01, T02, T06, T09, T39]
  - id: TF-07
    purpose: "用英文衬线族与中文宋体形成同气质配对"
    pairing: "中文宋/楷 ↔ Times New Roman / Georgia / Bodoni / Didot / Playfair"
    scenes: "国风+英文副标、文化出版、奢侈/高端品牌、正式文书的英文引用"
    effect: "优雅精致、复古高级；细体适配时尚，粗体可强化标题"
    choose_when: "已选 TF-01/TF-03，且页内存在英文/数字"
    layout_rules: "先定中文再配英文；校验字高与字重接近；英文勿用 Light"
    feedback_hook: "AB_PAIR(判据=中英是否像同一套设计) / BATCH_TOGGLE"
    typical_use: "中文思源宋体 + 英文 Georgia；数字单独走 TF-09"
    safety: "FT-03 配对错族；TQ-22 latin/ea/cs 三槽位不一致"
    capability_level: "auto"
    params: {pair_with: "TF-01|TF-03", weight_match: "[SOFT] Regular 以上"}
    gate: SOFT
    unless: "中文用黑体/科技风；此时改配 TF-08"
    source_refs: [T02, T05, T06, T09, T10]
  - id: TF-08
    purpose: "用英文中性/几何无衬线族与中文黑体形成同气质配对"
    pairing: "中文黑体 ↔ Helvetica / Arial / Inter / Roboto / Montserrat；数字用 tabular"
    scenes: "科技、B2B、产品发布、图表标签、界面截图文字"
    effect: "现代、简洁、理性；几何型更具设计感，grotesque 更中性"
    choose_when: "已选 TF-02/TF-10，且页内存在英文/数字"
    layout_rules: "图表标签、坐标轴、图例、页码、栏名逐页检查；英文至少 Regular"
    feedback_hook: "AB_PAIR(判据=图表标签是否协调) / BATCH_TOGGLE(整套切换)"
    typical_use: "主题字体切换后，把标题/图例/坐标轴/表格栏名一并复核"
    safety: "FT-04 英文 Light 显得过弱；TQ-22 三槽位不一致；TQ-01 标签字号"
    capability_level: "auto"
    params: {pair_with: "TF-02|TF-10", min_weight: "[SOFT] Regular"}
    gate: SOFT
    unless: "国风/文艺页面；此时改配 TF-07"
    source_refs: [T02, T05, T06, T10, T39]
  - id: TF-09
    purpose: "用等宽/等宽数字族保证数字列对齐与数据诚实"
    pairing: "配表格、图表标签、序号、年份；与 TF-02 同页混用时只用于数字"
    scenes: "财务数据、参数表、时间轴、版本号、代码/技术文档"
    effect: "整齐、技术感；等宽体在通用演示中偏平淡呆板"
    choose_when: "页面存在纵向比较的数字列、需要按位对齐"
    layout_rules: "只作用于数字/代码；不用于中文正文；表格右对齐配合等宽"
    feedback_hook: "AB_PAIR(判据=数字列是否一眼对齐) / KEEP_REJECT"
    typical_use: "HarmonyOS Sans 等宽数字 / 等宽英文字体作表格数字"
    safety: "FT-06 等宽误用于整段中文；TQ-22 数字槽位 cs 未设置"
    capability_level: "auto"
    params: {role_scope: "number|code|table", figure_style: "tabular"}
    gate: SOFT
    unless: "无数字比较的叙事页；等宽在屏幕文档中的整体适配度偏低 [T02]"
    source_refs: [T01, T02, T10, T19]
  - id: TF-10
    purpose: "用专门的中文标题体（力量黑/斜体/几何标题字）承担封面主视觉"
    pairing: "配 TF-02 作正文、TF-08 作英文；可叠 TC-02 渐变或 TC-04 图片填充"
    scenes: "发布会封面、促销主标、海报化标题、章节大标"
    effect: "笔画为放大优化，力量感强；放大正文体代替标题会显散、没力量"
    choose_when: "page_role 为 cover/section 且需要视觉冲击；不要把正文体放大当标题"
    layout_rules: "单字重标题体不做层级细分；与正文族的字重差距要明显"
    feedback_hook: "AB_PAIR(判据=主标是否有力量) / LOCAL_RESWAP(只换标题体)"
    typical_use: "优设标题黑 / 站酷高端黑 / 得意黑 作主标，正文回落思源黑体"
    safety: "FT-01 标题体授权；FT-07 与正文族混用过多；TQ-01 超大字出安全区"
    capability_level: "auto"
    params: {role_scope: "cover_title|section", family_count_per_deck: "[SOFT] 1–2 族"}
    gate: SOFT
    unless: "品牌 VI 已指定字体，或正文/数据页"
    source_refs: [T10, T13, T17, T18, T19]
```

### 3.2 创意文字卡 `TC-01…TC-16`

```yaml
knowledge_cards:
  - id: TC-01
    purpose: "纯色/主题色文字作为一切页面的基线，保证最高可读性"
    pairing: "配字重阶梯与留白；色值只从 theme token 读"
    scenes: "所有页，尤其 structural / 论证链中间页"
    effect: "克制、专业、不抢戏；是检验其它效果是否必要的对照组"
    choose_when: "默认选项；任何创意方法都要先与它做「关闭效果测试」"
    layout_rules: "一页文字颜色数受 theme 约束；层级靠字号与字重"
    feedback_hook: "BATCH_TOGGLE(整套创意效果开关) / AB_PAIR(判据=关掉效果后是否更清晰)"
    typical_use: "先出纯色版，再判断是否升级为 TC-02…"
    safety: "TQ-02 对比度；TQ-01 字号与行距"
    capability_level: "auto"
    params: {color_source: "theme_token", effect_level: flat}
    gate: SOFT
    unless: "封面/章节明确需要视觉主体且已通过 L0/L1"
    source_refs: [T11, T13, T67, T68]
  - id: TC-02
    purpose: "用渐变填充让标题获得方向感、质感与主题色过渡"
    pairing: "渐变角度与背景蒙版方向一致；配细黑/标题体；不与图片填充叠加"
    scenes: "科技/玻璃质感封面、品牌发布、章节页主标"
    effect: "现代、有光感；色标过多会花，深色端易失读"
    choose_when: "page_role ∈ {cover, section, closing} 且风格允许 soft_depth"
    layout_rules: "按官方窗格设 类型/方向/角度/色标（位置+颜色+透明度）；角度仅线性可用；文字覆盖区做 worst_case 对比度"
    feedback_hook: "SLIDER(色标位置与角度) / AB_PAIR(判据=第一眼是否落在标题)"
    typical_use: "拆合工具按部分拆分文字，逐部分设同角度同色系渐变"
    safety: "TQ-02 渐变最差点；TQ-11 透明端承载语义；TQ-23 后处理未校验 ISO 29500"
    capability_level: "semi"
    params: {gradient_type: linear, stops: "[SOFT] 2–3", angle_unit: degree, postcheck: "CAP-S05"}
    gate: SOFT
    unless: "论证/数据页、打印材料、深底细体字；此时退回 TC-01"
    source_refs: [T30, T31, T08, T41, T68]
  - id: TC-03
    purpose: "用透明度色标让文字一侧隐入背景，制造渐隐与空间纵深"
    pairing: "配平静底色或渐隐方向的图片；常与文字穿插、数字年份同用"
    scenes: "过渡页、年份数字、氛围型封面、文字与建筑穿插"
    effect: "有立体与消隐感；渐隐端不可读，只可作装饰"
    choose_when: "需要「淡出/延续/未完成」意象，且渐隐部分不含关键信息"
    layout_rules: "优先用原生文本渐变色标（左端 100% 透明）；逐字渐隐时拆单字分别设色标；禁止把断言文字放在透明端"
    feedback_hook: "SLIDER(渐隐长度) / AB_PAIR(判据=关键数字是否仍一眼可读)"
    typical_use: "拆单字→每字独立渐变→最左字透明度 100%；或转形状后用椭圆相交做局部渐隐"
    safety: "TQ-11 语义落在渐隐端；TQ-02 半透明混合后对比度；TQ-24 拆字后失去可编辑性"
    capability_level: "semi"
    params: {alpha_start: "[SOFT] 100%", semantic_text_in_fade: false, postcheck: "CAP-S02|CAP-S05"}
    gate: SOFT
    unless: "结构化正文、表格、条款；任何需要逐字读的文本"
    source_refs: [T30, T31, T35, T36, T39, T68]
  - id: TC-04
    purpose: "把照片/场景图填入文字轮廓，让文字成为视觉容器"
    pairing: "粗体、大字号、宽字体的标题体；底图主体落在笔画内；配主题色渐变或纯色背景"
    scenes: "品牌/产品封面、文旅与城市夜景、行业意象标题"
    effect: "冲击力强、氛围与主题一次建立；笔画过细则图片读不出来"
    choose_when: "有合规底图 + 字重足够 + 能逐字验收；且图片与字义相关"
    layout_rules: "文字选区连续；多段选区须逐段单独填充（官方：图片不跨选区）；用偏移 X/Y 调整主体位置；可叠透明度"
    feedback_hook: "AB_PAIR(判据=图片主体是否落在字内) / LOCAL_RESWAP(只换底图) / CAPTION_EDIT"
    typical_use: "文字填充→图片或纹理→文件→偏移 X/Y→导出后逐字检查"
    safety: "TQ-02 图片亮区文字失读；TQ-25 版本兼容；TQ-22 与布尔降级路径；许可六字段"
    capability_level: "semi"
    params: {min_weight: "[SOFT] Bold", ppt_version: ">=2013", postcheck: "CAP-S02", license_fields: 6}
    gate: SOFT
    unless: "文字是论证主体、细体长文、无合规底图；2010/2007 走 WordArt 或「转形状+相交」"
    source_refs: [T30, T31, T33, T35, T41]
  - id: TC-05
    purpose: "用木纹/石纹/金属/水彩/金箔等纹理填充，让文字携带材质语义"
    pairing: "纹理必须与字义相关（剪纸→「剪纸」）；配扁平版式与单一强调色"
    scenes: "党政金箔、文创材质、国风、高端质感封面"
    effect: "质感丰富；与字义无关的纹理只是装饰噪音"
    choose_when: "能回答「为什么是这种材质」且纹理不与正文竞争"
    layout_rules: "默认 tile 平铺 + 对齐/偏移，禁用 stretch 拉伸含主体的图；控制纹理可见度"
    feedback_hook: "AB_PAIR(判据=纹理是否与字义相关) / SLIDER(纹理可见度)"
    typical_use: "文字与形状布尔联合 → 与图片相交 → 换金箔图即换质感"
    safety: "TQ-02 纹理明暗差；TQ-23 a:blip relationship 有效；许可六字段"
    capability_level: "semi"
    params: {fill_mode: tile, stretch_allowed: false, postcheck: "CAP-S02"}
    gate: SOFT
    unless: "抽象概念无对应材质、数据页、需要逐字读的文本"
    source_refs: [T30, T31, T36, T41, W04]
  - id: TC-06
    purpose: "无填充 + 文字轮廓得到空心/描边字，制造虚实对比"
    pairing: "配孟菲斯、复古霓虹、纯色底；可复制一层反差色错位置于底层做重彩"
    scenes: "封面、海报化标题、活动主标"
    effect: "醒目、装饰性强；轮廓过细会糊，过粗会吃掉字腔"
    choose_when: "短标题 + 高对比底色 + 不需要小字号复现"
    layout_rules: "文本填充设为无填充，文本轮廓设实线并给足宽度；重彩层错位量标 SOFT；先测底层对比度"
    feedback_hook: "SLIDER(轮廓宽度) / KEEP_REJECT(是否还认得出字)"
    typical_use: "标题→无填充+轮廓→复制改色置于底层并错位"
    safety: "TQ-02 轮廓与底色；TQ-11 空心字承载断言；TQ-01 放大后出安全区"
    capability_level: "auto"
    params: {outline_width: "[SOFT] 由 decision-tables.json 提供", role_scope: "short_title"}
    gate: SOFT
    unless: "正文、表格、投影远距离、打印细线"
    source_refs: [T30, T35, T39, T44]
  - id: TC-07
    purpose: "用低透明度文字做水印/文字背景墙，丰富空白而不抢内容"
    pairing: "英文常用（修饰性强）；配大留白与单一主内容框"
    scenes: "背景单调页、章节页、品牌词墙、发布会背景"
    effect: "有层次、有氛围；纯装饰，不提升理解"
    choose_when: "页面留白过多且无额外信息需要传达；decoration 默认关闭需显式开启"
    layout_rules: "置于底层；不得压在正文阅读区；装饰层关闭测试必须更清晰才算合格"
    feedback_hook: "BATCH_TOGGLE(整套装饰开关) / SLIDER(透明度)"
    typical_use: "底部加低透明度英文大字作水印，再叠加主内容与配图"
    safety: "TQ-02 与前景文字相互干扰；TQ-12 装饰层误入论证链"
    capability_level: "auto"
    params: {alpha: "[SOFT] 低", decoration_default: false}
    gate: SOFT
    unless: "信息密度高、论证链中间页、受众专业度低的场合"
    source_refs: [T37, T53, W28]
  - id: TC-08
    purpose: "用「文本效果→转换」做路径/弯曲文字，贴合曲线构图"
    pairing: "配圆形/弧形主体、徽章、环形图；不与密集正文同页"
    scenes: "徽章式封面、活动标签、环形叙事页"
    effect: "有趣、形式感强；可读性随曲率下降"
    choose_when: "短词/短语 + 有明确弧形载体"
    layout_rules: "只对短文本启用；转换后复核字距与基线；保留可编辑文本"
    feedback_hook: "KEEP_REJECT(是否一眼读懂) / SLIDER(曲率)"
    typical_use: "选中文本框→形状格式→文本效果→转换→选择跟随路径"
    safety: "MS-03 曲线导致阅读顺序断裂；OV-01 路径文字超出 bbox"
    capability_level: "auto"
    params: {max_chars: "[SOFT] 短词", keep_editable: true}
    gate: SOFT
    unless: "需要逐字读的文案、数据标签"
    source_refs: [T37, T30]
  - id: TC-09
    purpose: "折纸字：用渐变矩形覆盖笔画连接处，制造笔画间的层叠阴影"
    pairing: "配科技风、几何无衬线/标题体、扁平底色"
    scenes: "科技发布会标题、折纸/层叠主题封面"
    effect: "层次感强、有手工结构感；覆盖位置不准会像污渍"
    choose_when: "标题笔画连接处可辨识，且允许 semi 级后处理"
    layout_rules: "渐变光圈左端透明度 0%→右端 100%；矩形只压在笔画交接处；每处单独一层"
    feedback_hook: "SLIDER(渐变长度) / AB_PAIR(判据=折痕是否自然)"
    typical_use: "画小渐变矩形→压在笔画连接处→逐处微调"
    safety: "MS-02 覆盖层与字形错位；TQ-24 若先转形状则不可编辑"
    capability_level: "semi"
    params: {gradient_stops: "[SOFT] 2", postcheck: "CAP-S05"}
    gate: SOFT
    unless: "书法体连笔、正文、数据页"
    source_refs: [T39]
  - id: TC-10
    purpose: "故障风/重彩错位字：多层文字分色错位制造动感与潮流感"
    pairing: "配抖音式蓝/玫红/白、暗底、细矩形条；与孟菲斯/潮流主题同页"
    scenes: "潮流活动、年轻化营销、故障艺术主题"
    effect: "强烈、年轻、有节奏；层间错位过大即失去可读性"
    choose_when: "tone 含 潮流/故障/赛博 且为封面级短标题"
    layout_rules: "复制 2–3 层分别填色→组合→复制→用细矩形条拆分并左右微调；主层必须保持完整可读"
    feedback_hook: "SLIDER(错位量) / KEEP_REJECT(主层是否仍清晰)"
    typical_use: "三层文字（白/淡蓝/玫红）→细矩形条切分→中间条轻微左右位移"
    safety: "MS-02 层间错位；TQ-02 多色叠加后对比度；TQ-24 拆分后不可编辑"
    capability_level: "semi"
    params: {layers: "[SOFT] 2–3", max_offset: "[SOFT] 小", postcheck: "CAP-S01"}
    gate: SOFT
    unless: "正式报告、商务/政务/学术、远距离投影"
    source_refs: [T38, T44]
  - id: TC-11
    purpose: "镂空蒙版字：用布尔「组合 / 剪除」把色块中的文字掏空，透出底图/视频"
    pairing: "配全图背景、渐隐矩形、分屏色块、动态底；可复制整页换图换文案形成统一过渡页"
    scenes: "过渡页、章节页、封面、结尾页"
    effect: "高级、有景深；文字与底板必须异色差足够，否则读不出"
    choose_when: "底层有图/视频且文字不需二次编辑，或需一套风格一致的过渡页"
    layout_rules: "先选形状再 Shift 选文字→剪除；两个分屏矩形各执行一次；可给形状设透明渐变填充；operand_order 必填"
    feedback_hook: "AB_PAIR(判据=镂空是否一眼读懂) / LOCAL_RESWAP(只换底图)"
    typical_use: "插矩形+文字→剪除→底层放视频/图片→复制页换背景与文案"
    safety: "TQ-24 文字转形状后不可编辑须留 source_text；TQ-22 operand_order；MS-02 分屏两次运算不对齐"
    capability_level: "semi"
    params: {boolean_op: "subtract|combine", operand_order: required, postcheck: "CAP-S01", reversibility: false}
    gate: SOFT
    unless: "文字需保留可编辑、或底层为纯色无内容可透"
    source_refs: [T35, T36, T38, W02]
  - id: TC-12
    purpose: "笔画替换 / 拆分笔画：把某个笔画换成图标或拉长连接，形成字义双关"
    pairing: "配字义强相关的图标（「播」→播放键、「时」→时钟）；配国风笔触"
    scenes: "品牌/活动主标、国风艺术页、创意封面"
    effect: "创意浓度最高；破坏性操作，文字不再是文本"
    choose_when: "人工设计环节；插件只输出规格与人工清单"
    layout_rules: "字体需笔画间距大、避免连笔（宋体更易拆）；先复制 source_text；EMF 取消组合常只能得到「一字一形状」"
    feedback_hook: "FREE_TEXT(人工说明哪一笔替换成什么) / KEEP_REJECT(是否还认得出原字)"
    typical_use: "人工：文字+形状→拆分→删除多余→用图标替换目标笔画"
    safety: "FT-08 false 能力误报为已完成；TQ-24 不可编辑；TQ-26 生僻字缺字形"
    capability_level: "false"
    params: {manual_only: true, capability_id: "CAP-F02", reversibility: false}
    gate: SOFT
    unless: "无人工环节时一律降级为「保留可编辑文本 + 装饰矢量」并写 downgrade_reason"
    source_refs: [T35, T36, T37, T38, T39, W21, W24, W25]
  - id: TC-13
    purpose: "文字穿插/遮挡：让文字与图片主体产生前后关系，打破平面"
    pairing: "配已抠好的人物/产品 PNG，或全图背景 + 任意多边形取背景填充"
    scenes: "封面、海报化页、产品发布"
    effect: "立体、有冲击力；遮挡面积过大则文字不可读"
    choose_when: "有明确前景主体且遮挡只发生在字的一角"
    layout_rules: "PNG 直接遮角；完整背景图则先设为幻灯片背景，再用任意多边形勾出遮挡轮廓并设为背景填充；主文字层保持完整语义"
    feedback_hook: "AB_PAIR(判据=前后关系是否读得对) / LOCAL_RESWAP(只改遮挡轮廓)"
    typical_use: "先写文字→产品 PNG 遮住一角；或用任意多边形描出建筑轮廓并填充背景"
    safety: "MS-02 遮挡轮廓与主体错位；TQ-11 关键笔画被遮；TQ-22 背景填充 relationship"
    capability_level: "semi"
    params: {postcheck: "CAP-S01", mask_area: "[SOFT] 一角"}
    gate: SOFT
    unless: "文字含关键数字/断言、需要逐字复述"
    source_refs: [T35, T37, T38, T39]
  - id: TC-14
    purpose: "基础文字云：用字号映射权重，一眼呈现高频主题，承载大量关键词"
    pairing: "单色系、≤2 色、透明背景、统一无衬线字体；下方附词表或来源说明"
    scenes: "用户评论概览、问卷开放题、年度大事件、发布会关键词墙"
    effect: "信息量大、重点突出；权重口径错误会直接撒谎"
    choose_when: "有可追溯词表且用途是「概览」而非精确比较"
    layout_rules: "必填 weight_definition / segmentation_rules / stopwords / synonym_merge / dedup_per_source；字号映射用 sqrt 或 log 压缩；中文降低密度、限制 0°/90°；报 placed 与 unplaced 数量"
    feedback_hook: "AB_PAIR(判据=是否一眼看出核心主题) / CAPTION_EDIT(改词表即改结论)"
    typical_use: "清洗词表→统一字体与方向→单色系→导出 PNG 或原生文本框→附高频词表"
    safety: "EN-04 中文未上传字体；OV-04 填充词溢出；FT-09 词频≠重要性；TQ-27 悄悄删词"
    capability_level: "auto"
    params: {word_count: "[SOFT] 30–50", directions: "[0, 90]", color_count: "[SOFT] 1–2", export: "PNG|native_textbox"}
    gate: SOFT
    unless: "需要精确比较两期数据（改附表或条形图）、或权重来自人工打分却标成词频"
    source_refs: [T47, T48, T49, T50, T51, T52, T54, T58, T59, T60, T61]
  - id: TC-15
    purpose: "自定义形状文字云：把词填进有语义的轮廓，建立「语义=实体」关联"
    pairing: "圆形/椭圆=包容·循环·生态；尖锐几何=突破·速度；产品/行业轮廓=实体关联"
    scenes: "品牌愿景、竞争分析、产品轮廓、行业标志、发布会记忆点"
    effect: "形状隐喻强化主题；随机/无意义轮廓只会拉低观感"
    choose_when: "能回答「为什么是这个轮廓」且形状可辨识"
    layout_rules: "形状感知螺旋线 + 距离场；复杂凹多边形先 watershed 分割；核心词走螺旋线、填充词走扫描线；二次填充默认关闭；中文需 Add font 上传"
    feedback_hook: "AB_PAIR(判据=轮廓是否一眼可辨且贴合主题) / LOCAL_RESWAP(只换轮廓)"
    typical_use: "WordArt/微词云：SHAPES 选自定义 PNG → FONTS 上传中文字体 → LAYOUT 限方向 → STYLE 单色透明 → 导出"
    safety: "EN-04 中文字体未上传；OV-04 复杂轮廓处填充不下；MS-04 二次填充干扰核心词；FT-09 权重口径"
    capability_level: "semi"
    params: {shape_source: "custom_png|builtin", secondary_fill: false, postcheck: "CAP-S01", license_fields: 6}
    gate: SOFT
    unless: "形状与主题无关、词数不足以填满轮廓、或需要精确到数值的呈现"
    source_refs: [T47, T48, T50, T51, T52, T54, T57, T58, T62, T63]
  - id: TC-16
    purpose: "布尔运算文字背景：用相交/剪除/拆分把文字与色块、图片、分屏组合成背景层"
    pairing: "配全图式蒙版、横向二等分矩形、渐变底板、动态底图"
    scenes: "过渡页、结尾页、分屏封面、文字云形状背景"
    effect: "版式整体性强、可整页复制换内容；破坏性、不可二次编辑"
    choose_when: "需要把字作为「版式结构件」而非可编辑文本，且允许 semi 级布尔"
    layout_rules: "先选形状再选文字→剪除（分屏时每个矩形各执行一次）；文字与形状联合后与图片相交；operand_order 必填；保留 source_text"
    feedback_hook: "AB_PAIR(判据=文字与底板层次是否清楚) / LOCAL_RESWAP(只改布尔算子)"
    typical_use: "两个矩形横向二等分→文字原位复制两份→各执行一次剪除→底层放视频/图片"
    safety: "TQ-24 不可编辑；MS-02 分屏两次运算不对齐；TQ-22 operand_order；TQ-25 版本差异"
    capability_level: "semi"
    params: {boolean_op: "intersect|subtract|fragment", operand_order: required, postcheck: "CAP-S01", reversibility: false}
    gate: SOFT
    unless: "文本需要保留可编辑、或交付环境不支持布尔路径预生成"
    source_refs: [T35, T36, T38, W02, W18, W23]
```

### 3.3 文本方向卡 `TD-01…TD-08`

```yaml
knowledge_cards:
  - id: TD-01
    purpose: "横排（左→右）作为默认阅读方向，保证最低认知成本"
    pairing: "配栅格、左对齐、常规行距；所有 structural 页默认"
    scenes: "全部场景，尤其正文、条款、数据、图表"
    effect: "稳定、高效、无风格倾向"
    choose_when: "默认；除非 tone/brand 明确要求其他方向"
    layout_rules: "设自动换行与四边内边距；垂直对齐按页角色固定；全册同类页一致"
    feedback_hook: "BATCH_TOGGLE(整套方向) / AB_PAIR(判据=阅读是否无需寻找起点)"
    typical_use: "S3 锁定 direction=horizontal，S5 后禁止整册切换"
    safety: "MS-01 自动换行与边距未设；OV-01 文本溢出"
    capability_level: "auto"
    params: {reading_order: "ltr", wrap: true, autofit: "single_mode_only"}
    gate: SOFT
    unless: "中国风/古典意象且为短句标题"
    source_refs: [T32, T11, T13, T64]
  - id: TD-02
    purpose: "竖排正立：字保持正立、自上而下、行由右向左，承载古典与传统气质"
    pairing: "配宋/楷/书法、印章、水墨、竖线分隔；配短句与单字错落"
    scenes: "中国风、古籍诗词、传统节庆、匾额式标题"
    effect: "古典、有仪式感；现代读者阅读速度下降"
    choose_when: "短句标题 + 国风 tone + 字体支持直式字形"
    layout_rules: "行序右→左；标点位置改右上（繁中可居中）；引号/括号/破折号旋转 90°；数字优先汉字数字，阿拉伯数字/英文三选一并全稿统一；校验 OpenType vert/vrt2"
    feedback_hook: "KEEP_REJECT(竖排是否读得顺) / AB_PAIR(判据=标点位置是否正确)"
    typical_use: "文字方向设「竖排」而非旋转文本框；逐项复核标点、括号、英数"
    safety: "MS-05 竖排标点错位；FT-10 字体无直式字形；DR-05 方向切换后行距/缩进/图片含义全变"
    capability_level: "semi"
    params: {row_order: "right_to_left", vertical_glyph: required, postcheck: "CAP-S05"}
    gate: SOFT
    unless: "长段正文、数据表格、纯科技风；或字体不支持 vert/vrt2 时降级为独立短文本框"
    source_refs: [T32, T43, T45, T64, T65, T66]
  - id: TD-03
    purpose: "旋转 90°/270° 使文字侧向显示，用于窄栏标签与边缘注释"
    pairing: "配侧边栏、时间轴刻度、图表轴标签；不与竖排混用"
    scenes: "图表轴、侧边索引、版式边缘装饰"
    effect: "节省横向空间；长文本侧向不可读"
    choose_when: "标签 ≤ 短词，且不与正文竞争阅读"
    layout_rules: "用官方「文字方向」枚举设置，不用手动旋转文本框冒充；侧向文字不承担断言"
    feedback_hook: "KEEP_REJECT(是否需要歪头才能读) / LOCAL_RESWAP(只换方向)"
    typical_use: "设置形状格式→大小与属性→文字方向→旋转 90/270"
    safety: "MS-06 与竖排混淆；OV-02 侧向 bbox 超出安全区"
    capability_level: "auto"
    params: {angle: "90|270", role_scope: "label|edge_note"}
    gate: SOFT
    unless: "中文长句、需要逐字读的文案"
    source_refs: [T32, T45]
  - id: TD-04
    purpose: "堆叠（Stacked）方向：字符在框内纵向堆叠，用于极短标签"
    pairing: "配窄竖条、序号、徽章标签"
    scenes: "图标标签、竖排编号、单字装饰"
    effect: "紧凑、形式感强；仅适用于极短字符"
    choose_when: "字符数极少且宽度受限"
    layout_rules: "官方注明堆叠在 PowerPoint/Excel 可用、Word 不可用；交付前确认目标软件"
    feedback_hook: "KEEP_REJECT(是否一眼识别) / SLIDER(字距)"
    typical_use: "文字方向选「堆叠」，仅放 1–3 个字符"
    safety: "MS-06 方向枚举用错；FT-11 跨软件不支持"
    capability_level: "auto"
    params: {max_chars: "[SOFT] 1–3", target_app: "PowerPoint|Excel"}
    gate: SOFT
    unless: "Word 目标、长文本"
    source_refs: [T32]
  - id: TD-05
    purpose: "十字交叉：横排与竖排文本在同一视觉中心相交，制造结构张力"
    pairing: "配一个主标 + 一组氛围词、半透明遮罩、明确的层级（谁在上）"
    scenes: "封面、章节页、海报化过渡页"
    effect: "构图有张力、现代感强；交点最易互相遮挡"
    choose_when: "两个文本层级明确、且交点可被裁切或压暗"
    layout_rules: "实现为两个独立文本框 + 交点遮罩/层级控制；交点处主文本必须完整；阅读顺序由主标先于副文本；不做整册方向切换"
    feedback_hook: "AB_PAIR(判据=第一眼读的是不是主标) / LOCAL_RESWAP(只改交点处理)"
    typical_use: "横排主标居中 → 竖排氛围词穿过 → 主标层加局部底板或裁切遮住交点"
    safety: "MS-03 交点遮挡；TQ-02 交点处对比度；OV-02 竖排文本 bbox 出界"
    capability_level: "semi"
    params: {layers: 2, intersection_policy: "mask|elevate", postcheck: "CAP-S01"}
    gate: SOFT
    unless: "两处文字都承载必须逐字读的信息；论证/数据页"
    source_refs: [T32, T43, T35, T39]
  - id: TD-06
    purpose: "错位编排：在对齐基础上偏移，制造节奏、留白与个性"
    pairing: "两型：①空出文段距离（类首行缩进）；②完全脱离对齐线交错（多用于书法体标题）"
    scenes: "个性化标题、图文节奏页、文艺/国风版式"
    effect: "打破整齐感、有创造性；过度错位会破坏阅读顺序"
    choose_when: "page_role ∈ {cover, section, transition} 且已有对齐基线"
    layout_rules: "先建立对齐基线再偏移；文段错位幅度与阅读方向一致；图文错位保住图文对应；必跑阅读顺序探针"
    feedback_hook: "AB_PAIR(判据=阅读顺序是否仍清楚) / SLIDER(错位量)"
    typical_use: "标题按字错位、文段整体缩进、图文小幅位置偏移"
    safety: "MS-03 阅读顺序断裂；MS-01 对齐基线丢失；OV-02 偏移后出安全区"
    capability_level: "auto"
    params: {baseline_required: true, offset: "[SOFT] 由 decision-tables.json 提供"}
    gate: SOFT
    unless: "条款、数据、表格、需要严格对齐的结构页"
    source_refs: [T43, T35, T11]
  - id: TD-07
    purpose: "倾斜/斜摆：整块文本连同底板倾斜，制造动感与活力"
    pairing: "配「文本效果→三维旋转→离轴向右」、旋转形状、动势线条"
    scenes: "年轻化封面、活动海报、运动/速度主题"
    effect: "有活力、打破静态；倾斜角过大牺牲可读性"
    choose_when: "短标题 + 动感 tone，且不与竖排/正文混用"
    layout_rules: "用文本框旋转或 3D 离轴预设；旋转后复核 bbox 与安全区；主标仍需可一眼读"
    feedback_hook: "SLIDER(倾斜角) / KEEP_REJECT(是否需要歪头)"
    typical_use: "选中文本框→形状格式→文本效果→三维旋转→离轴向右"
    safety: "OV-02 旋转后包围盒外扩；DR-04 旋转与 3D 参数在不同版本退化；MS-06 与 TD-02 混淆"
    capability_level: "semi"
    params: {angle: "[SOFT] 小", postcheck: "CAP-S05", bbox_allowance: required}
    gate: SOFT
    unless: "正式报告、投影远距离、长文本"
    source_refs: [T44, T42, T34, T45]
  - id: TD-08
    purpose: "镜像/翻转：用 3D 旋转 X 或 Y = 180° 得到镜像文字"
    pairing: "配倒影、对称构图；常与映像效果组合"
    scenes: "倒影标题、对称式封面、装饰性文字"
    effect: "形式感强；镜像正文本身不可读"
    choose_when: "纯装饰或倒影层，且有正立主文本"
    layout_rules: "在「形状选项→效果→三维旋转」设 X 或 Y=180；同时移除文本框填充与轮廓；镜像层不承载信息"
    feedback_hook: "KEEP_REJECT(是否被误读为正文) / LOCAL_RESWAP(只换镜像层)"
    typical_use: "插入文本框→设 X/Y=180→无填充无轮廓→置于正立文本下方作倒影"
    safety: "TQ-11 镜像层承载语义；MS-06 与方向枚举混淆"
    capability_level: "auto"
    params: {rotation_axis: "X|Y", degrees: 180, role_scope: "decoration"}
    gate: SOFT
    unless: "任何需要阅读的文本"
    source_refs: [T32]
```

### 3.4 组合方案卡 `TX-01…TX-08`

> 用户给出的四组思路已完整覆盖（TX-01…04），另补四组常见且可落地的组合。所有组合卡都引用前三轴的卡 ID，不重复造算子。

```yaml
knowledge_cards:
  - id: TX-01
    purpose: "旋转形状 + 旋转文字 + 倾斜文字：三层动势叠出活力型封面"
    pairing: "底板形状旋转 → 文字随形状旋转 → 局部文字用 TD-07 离轴倾斜；重彩层用 TC-10 错位复制"
    scenes: "年轻化活动、运动/速度主题、创意营销封面"
    effect: "动感与层次强；三层角度不一致会显得散乱"
    choose_when: "page_role=cover 且 tone 含 活力/动感"
    layout_rules: "先锁一个主旋转角，其余层按同一角度族微调；文字层标明作用在 text_options 还是 shape_options；每层 bbox 预留旋转外扩量"
    feedback_hook: "AB_PAIR(判据=三层是否像一个整体) / SLIDER(各层角度)"
    typical_use: "形状旋转 → 文本选项三维旋转 → 复制改色层错位 → 局部离轴倾斜"
    safety: "OV-02 旋转外扩；MS-02 层间错位；DR-04 版本退化；TQ-02 重彩底层对比度"
    capability_level: "semi"
    params: {layers: "[SOFT] 3", angle_family: shared, postcheck: "CAP-S05", bbox_allowance: required}
    gate: SOFT
    unless: "商务汇报、政务、数据页"
    source_refs: [T40, T41, T42, T44, T34]
  - id: TX-02
    purpose: "近远透视特效 + 旋转 + 下划线 + 阴影：把标题推进空间"
    pairing: "预设「透视:左/右」打地基 → 微调 XYZ 与透视 → 直线作下划线 → 阴影表达层级"
    scenes: "业绩汇报大数字、突破/增长主题、科技发布会主标"
    effect: "空间纵深与冲击力强；透视角度越大越靠外，中心保持可读"
    choose_when: "有空间感底图或需要用形状自建三维空间"
    layout_rules: "先查最接近的 3D 预设再微调；越靠外透视角越大；下划线与文字基线绑定（用 cxnSp 或同组对象）；阴影只表达「谁在上面」，方向全篇一致、不用纯黑"
    feedback_hook: "AB_PAIR(判据=空间关系是否读得对) / SLIDER(透视强度) / BATCH_TOGGLE(整套阴影开关)"
    typical_use: "标题→文本选项三维旋转预设→X/Y/Z 微调→加深度→直线下划线→低强度阴影"
    safety: "OV-02 透视后 bbox；MS-02 下划线随文字重排错位；TQ-02 阴影区对比度；DR-04 3D 参数跨版本退化"
    capability_level: "semi"
    params: {preset_first: true, perspective_gradient: "center_to_edge", postcheck: "CAP-S05", shadow_black: false}
    gate: SOFT
    unless: "任何承载数据编码的图形（3D 会扭曲一维数据）、打印材料"
    source_refs: [T34, T40, T41, T42, W16, W30]
  - id: TX-03
    purpose: "旋转形状 + 字号对比 + 直线：用最少的元素建立强层级"
    pairing: "一个倾斜底板 + 极大主数字/主标 + 一条分割直线；字号阶梯来自 theme token"
    scenes: "结论页、业绩页、极简科技风"
    effect: "干净、克制、重点唯一；字号差不足则失去张力"
    choose_when: "一页只有一句话要被记住"
    layout_rules: "主字号与次级字号差明显但全册一致；直线端点绑定到栅格；旋转形状不压住文字阅读区；一页只允许一个 emphasis"
    feedback_hook: "AB_PAIR(判据=第一眼是否落在唯一重点) / SLIDER(字号差)"
    typical_use: "倾斜色块 → 大数字 → 小字说明 → 一条直线分隔"
    safety: "OV-02 旋转形状外扩；MS-01 直线未对齐栅格；TQ-01 次级字号在投影场景失读"
    capability_level: "auto"
    params: {emphasis_count: 1, grid_bind: true, size_ladder_source: "decision-tables.json"}
    gate: SOFT
    unless: "信息密度高、需要多要点并列的页面"
    source_refs: [T11, T13, T40, T42, W29]
  - id: TX-04
    purpose: "编辑形状顶点 + 近远透视特效：把定制字形/容器推进场景"
    pairing: "文字或形状转路径 → GO-02 编辑顶点造不规则外形 → GO-03 控杆调曲率 → 3D 透视贴合底图空间"
    scenes: "隧道/时空类空间底图、弧形曲面标题、异形容器"
    effect: "与场景融合度最高；破坏性最高、可编辑性损失最大"
    choose_when: "有明确空间底图且允许 semi 级破坏性操作"
    layout_rules: "进顶点编辑前先固定尺寸比例；显式写 left/top/width/height 不依赖自动 bbox 反推；保留 source_text；3D 只作用于形状几何，文字仍平面，含正文时禁用"
    feedback_hook: "AB_PAIR(判据=外形是否贴合空间隐喻) / SLIDER(透视强度) / LOCAL_RESWAP(只改顶点)"
    typical_use: "拆标题为多文本框逐个设角度，或对转形状的字拖动顶点拉伸后再加透视"
    safety: "DR-03 prstGeom→custGeom 后调整手柄丢失；TQ-24 不可编辑；OV-02 透视外扩；TQ-22 显式 bbox"
    capability_level: "semi"
    params: {reversibility: partial, source_text_backup: required, postcheck: "CAP-S01|CAP-S05", explicit_bbox: true}
    gate: SOFT
    unless: "文字需保留可编辑、或无空间底图可作参照"
    source_refs: [T37, T38, T40, T42, W01, W06, W08]
  - id: TX-05
    purpose: "文字云 + 三维旋转 + 远近高低错落：把关键词墙变成有纵深的信息场"
    pairing: "TC-14 词表 → 个别词调位置/大小/颜色/透明度 → 局部词用 3D 旋转「站起来/躺下去」"
    scenes: "跨年演讲、发布会背景墙、品牌关键词墙"
    effect: "信息量大且有纵深；随机错落过头会退化成视觉噪音"
    choose_when: "词表可追溯、用途为概览、页角色为 cover/section/closing"
    layout_rules: "核心词保持水平且不旋转；仅辅助词做 3D 与透明度变化；错落遵循一个消失方向；主标题另置于平静区"
    feedback_hook: "AB_PAIR(判据=核心词是否仍最先被看到) / BATCH_TOGGLE(整套 3D 开关)"
    typical_use: "生成词云→挑 3–5 个辅助词调大小/透明度→对少数词设三维旋转→叠加半透明底板写主标"
    safety: "OV-04 词云外扩；MS-04 3D 词破坏阅读顺序；FT-09 权重口径；EN-04 字体缺失"
    capability_level: "semi"
    params: {rotated_word_ratio: "[SOFT] 低", postcheck: "CAP-S05", weight_definition: required}
    gate: SOFT
    unless: "需要精确比较词频、或词表含否定/比较语义未处理"
    source_refs: [T55, T53, T54, T58, T62]
  - id: TX-06
    purpose: "镂空蒙版 + 动态底 + 分屏剪除：一套可整页复制的过渡页体系"
    pairing: "TC-11 剪除 + 两个横向二等分矩形 + 底层视频/图片 + 复制页换素材换文案"
    scenes: "多章节长 deck、发布会过渡、结尾页"
    effect: "整套节奏统一、制作效率高；每页的两次布尔必须对齐"
    choose_when: "需要 3 页以上同构过渡页"
    layout_rules: "每个矩形各执行一次剪除且 operand_order 一致；复制页只换底图与 source_text；渐隐底板方向与文字方向一致"
    feedback_hook: "BATCH_TOGGLE(整套过渡页样式) / AB_PAIR(判据=各页节奏是否一致)"
    typical_use: "两矩形二等分→文字复制两份→各剪除一次→底层放视频→复制页面换内容"
    safety: "MS-02 分屏两次运算不对齐；TQ-24 不可编辑；TQ-25 视频/图片 relationship"
    capability_level: "semi"
    params: {boolean_passes: 2, operand_order: required, postcheck: "CAP-S01"}
    gate: SOFT
    unless: "文字需可编辑、或只有一页过渡页（直接用 TC-11 即可）"
    source_refs: [T35, T36]
  - id: TX-07
    purpose: "书法竖排 + 单字错落 + 笔触点缀：中国风主视觉的稳妥配方"
    pairing: "TF-05 书法体 + TD-02 竖排 + TD-06 错位 + 中式笔刷/印章 + 竖线分隔"
    scenes: "传统节日、文化宣传、国风封面"
    effect: "国风气质最完整；拆单字与竖排都会牺牲可编辑性"
    choose_when: "tone 明确为中国风且为封面/章节"
    layout_rules: "先定竖排方向再排版；单字拆合仅改变位置不改字形；笔触与文字层分离；底部装饰小字不可压主标"
    feedback_hook: "AB_PAIR(判据=是否像传统而非现代海报) / LOCAL_RESWAP(只改单字错落)"
    typical_use: "选书法字→拆为单字→大小错落竖排→加笔刷→补装饰小字"
    safety: "FT-05 拆笔画属 false 能力（此处仅拆单字，属文本框级）；TQ-26 书法体生僻字缺字形；MS-05 竖排标点"
    capability_level: "semi"
    params: {split_level: "textbox_per_char", postcheck: "CAP-S05", vertical_glyph: required}
    gate: SOFT
    unless: "需要可编辑长文本、或受众需要快速阅读"
    source_refs: [T08, T35, T39, T43, T64, T66]
  - id: TX-08
    purpose: "渐变字 + 蒙版 + 图片填充 + 主题色锁定：发布会级封面"
    pairing: "TC-02 渐变与背景蒙版同角度 → 部分文字 TC-04 图片填充 → 全部色值取自 theme token"
    scenes: "品牌发布、产品发布、玻璃/流体质感科技风"
    effect: "整体性强、最贴品牌；效果叠加多，最容易踩对比度与版本兼容"
    choose_when: "brand 已给主题色 + 有合规底图 + 允许逐字验收"
    layout_rules: "蒙版角度与文字渐变角度一致；图片填充只作用于连续选区；主题色之外不引入新色；关掉全部效果后主标仍可读"
    feedback_hook: "AB_PAIR(判据=是否像同一套品牌视觉) / SLIDER(蒙版深浅) / BATCH_TOGGLE"
    typical_use: "导入图片→加同角度渐变蒙版→主标渐变→拆合后对部分字设图片填充→锁定主题色"
    safety: "TQ-02 渐变+蒙版最差点；TQ-25 图片填充版本；TQ-23 ISO 29500 后处理；FT-12 引入主题外颜色"
    capability_level: "semi"
    params: {angle_shared: true, postcheck: "CAP-S02|CAP-S05", color_source: "theme_token"}
    gate: SOFT
    unless: "无合规底图、品牌色未给、或需要打印"
    source_refs: [T08, T30, T31, T33, T41, T68]
```

---

## 4. 快速匹配规则：从提示词 / 大纲到文字方案

### 4.1 六步判定链（S0 → S3，生成之前完成）

```
S0-A 抽槽：从用户提示词或 PPT 大纲提取 14 槽中与文字相关的 8 个
           scene / audience / goal / deliver_mode / tone / brand / data / constraints
           缺槽用默认值补全并声明，禁止编造 [AGENTS.md §4]
S0-B 判页角色：逐页读 claim（行动标题）与 evidence_type → page_role → type_role（§2.2）
S1  判气质：tone × industry × audience → font_persona 候选；brand 锁定则直接采用
S2  判信息结构：这一页是「逐字读」还是「一眼记住」？前者 structural，后者 emphasis/creative
S3-A 判是否需要创意：五问（§5.3）全过才允许 creative；否则退回 TC-01 + TF-02
S3-B 锁方向 / 字号 / 颜色：direction 单选、字号与色值从 decision-tables.json 读、主题色只从 theme token 读
S4  输出 type_brief.yaml 与 kb_query 命中 ID，写入 DesignSpec.rule_refs 与 Plan.elements[].type_style
```

**关键约束**：`type_role=creative` 只允许出现在 `cover / section / transition / closing`。论证链中间页若用户明确要求创意文字，按 §4.5 报 `CNF-xx` 并给分拆方案（新建过渡页承载创意，原页保留结构文字），而不是照做或静默拒绝。

### 4.2 `type_brief.yaml`（可直接并入 DesignSpec）

```yaml
type_brief:
  deck_id: "string"
  scene: "business|literary|tech|cute|chinese_style|government|creative"
  audience: "exec|professional|public|student|child|mixed"
  deliver_mode: "projection|screen_read|print|online"
  tone: ["string"]
  brand_locked: false
  page:
    page_id: "string"
    page_role: "cover|claim|evidence|data|section|transition|closing"
    claim: "行动标题原文"
    type_role: "structural|emphasis|enrichment|creative|brand"
    info_density: "low|medium|high"
  decision:
    font_family: "TF-02"
    font_pairing: "TF-08"
    creative_method: ["TC-01"]
    text_direction: "TD-01"
    combo_recipe: null
    emphasis_count: 1
    capability_level: "auto"
    kb_hits: ["TF-02", "TYPE-H01", "TYPE-H07"]
  rationale: "为什么是这个字体与这个方向"
  risks: ["换机字体回退", "渐变最差点对比度"]
  alternatives: ["TC-02 渐变主标", "TC-04 图片填充主标"]
  downgrade_reason: null
  pending_manual: []
```

### 4.3 场景 × 字体 × 创意强度矩阵（快速匹配表）

| 场景 `scene` | 首选字体族 | 备选 | 允许的主创意方法 | 默认方向 | 创意强度上限 | 主要依据 |
|---|---|---|---|---|---|---|
| `business` 商务汇报 | TF-02 + TF-08 | TF-01（权威型） | TC-01 / TC-06（极短标） | TD-01 | 低 | [T01][T02][T05][T07] |
| `literary` 文艺/文化 | TF-01 / TF-03 + TF-07 | TF-05（封面） | TC-02 / TC-05 / TC-11 | TD-01 / TD-02 | 中 | [T03][T05][T06] |
| `tech` 科技/发布 | TF-10 + TF-02 + TF-08 | TF-09（数据） | TC-02 / TC-04 / TX-01 / TX-08 | TD-01 / TD-07 | 中高 | [T07][T09][T10][T41] |
| `cute` 可爱/亲子 | TF-04 | TF-06 | TC-06 / TC-10（弱） | TD-01 | 中 | [T02][T06][T09] |
| `chinese_style` 中国风 | TF-05 / TF-01 | TF-03 | TC-11 / TC-13 / TX-07 | TD-02 / TD-06 | 高 | [T06][T08][T35][T64] |
| `government` 党政/庄重 | TF-01（标题）+ TF-02（正文） | — | TC-05 金箔 / TC-01 | TD-01 | 低 | [T36][T09] |
| `creative` 创意/营销 | TF-06 / TF-10 | TF-04 | TC-06 / TC-10 / TC-03 / TX-01 | TD-05 / TD-06 / TD-07 | 高 | [T01][T38][T44] |
| `data_review` 数据/研报 | TF-02 + TF-09 | — | 仅 TC-01 | TD-01 / TD-03（轴标签） | 极低 | [T10][T11][W30] |
| `brand_locked` 品牌 VI | 由 `brand` 槽位指定 | — | 由 theme token 白名单决定 | 由 VI 决定 | 由 VI 决定 | [T03][AGENTS.md HARD-06] |

> 矩阵是**倾向而非规则**：命中后仍要跑 §5.3 五问；任何一格都允许用户指定覆盖，但 `HARD-01…10` 与 `false` 能力不可覆盖。

### 4.4 `kb_query` 触发词表（对齐 AGENTS.md §7，一次 3–6 块）

| 触发意图 | 查询串 | 期望命中 |
|---|---|---|
| 提示词含「正式 / 汇报 / 董事会」 | `商务 字体 层级 字重 可读` | TF-02, TF-08, TYPE-H01, TQ-01 |
| 含「国风 / 水墨 / 传统 / 书法」 | `中国风 竖排 标点 书法 单字错落` | TF-05, TD-02, TX-07, TQ-26 |
| 含「科技 / 发布 / 未来感」 | `科技 渐变字 透视 图片填充 主题色` | TC-02, TC-04, TX-08, TQ-02 |
| 含「可爱 / 亲子 / 温馨」 | `圆体 活泼 描边字 受众年龄` | TF-04, TC-06, TYPE-H04 |
| 大纲里出现大量关键词 / 评论 | `文字云 词频 分词 停用词 中文 密度` | TC-14, TC-15, TQ-27, TYPE-H12 |
| 含「点评 / 关键词总结 / 用户声音」 | `词云 权重定义 否定 同义词 数据诚实` | TC-14, TYPE-A11, TQ-27 |
| 出现「封面要有设计感」但页面是数据页 | `创意文字 论证页 冲突 分拆` | TYPE-H03, TYPE-A02, CNF-xx |
| 交付前验收 | `文字 外溢 错位 漂移 字体 ea 乱码` | TQ-01…TQ-28 按族召回 |

### 4.5 冲突、豁免与降级

```yaml
conflict_policy:
  code_prefix: "CNF-"
  examples:
    - "「极简」+「渐变+三维旋转+发光」→ CNF-T01，列出冲突项，给用户二选一，不靠出现顺序取后者"
    - "「中国风」+「科技几何无衬线」→ CNF-T02，给出字体分拆方案（封面书法 / 内页黑体）"
    - "「论证页要镂空标题」→ CNF-T03，建议新建过渡页承载创意，原页保留可编辑结构文字"
    - "「30 页全部用书法体」→ CNF-T04，说明远距离可读性风险并给替代"
  precedence: "HARD-01..10 > false 能力 > 用户明确指定 > 知识库推荐 > 默认"
  waiver: "任何 SOFT 项豁免须写 design_rationale 与 unless 命中原因，不得静默"
```

---

## 5. 自主审美判断引擎

### 5.1 四轴推理：主题 / 情绪 / 行业 / 页层级

```yaml
aesthetic_inference:
  topic: "从大纲的 claim 与 evidence_type 抽实体与关系；不用话题词当标题"
  mood: "从 tone 槽 + 形容词 + 目标动词推断；情绪词只作 query 修饰，不作主判据 [V05][V27]"
  industry: "从 scene / brand / 术语识别，映射 §4.3 矩阵；冲突报 CNF-T02"
  page_level: "页序 + 大纲层级 + 叙事结构；冲突时以叙事结构为准 [图片专项 §4.2]"
  output: "type_role / font_family / creative_method / text_direction / capability_level / confidence"
  priority: "L0 合规可读 → L1 信息结构 → L2 视觉秩序 → L3 叙事节奏 → L4 风格创意"
  override: "brand 槽锁定字体/色时，L4 让位给 brand；false 能力不可被任何层级覆盖"
```

**不取巧的一点**：情绪不交给 embedding 单独判断。CLIP 零样本情绪识别仅略高于随机且对措辞敏感 [V05][V27]；情绪只用于扩 query 与事后过滤主色/明度/饱和度，色彩—情绪映射全部标 SOFT + WAIVER。

### 5.2 启发式卡 `TYPE-H01…H18`

```yaml
heuristics:
  - id: TYPE-H01
    condition: "page_role ∈ {claim, evidence, data} 或 info_density=high"
    tendency: "默认 TF-02 + TC-01 + TD-01，不主动加创意"
    because: "文字是信息本体，创意效果增加外在认知负荷且不提升理解 [W28]"
    unless: ["brand 明确要求", "用户明确要求且已给分拆方案"]
    alternatives: ["把创意放在相邻过渡页", "仅用字重做 emphasis"]
    counter_example: "数据页用镂空标题，数字笔画被底图吃掉"
    source_refs: [W28, W31, T11]
  - id: TYPE-H02
    condition: "tone 与字体气质相反（科技页用宋体、培训页用隶书、风景页用楷体）"
    tendency: "先改字体族而不是先改颜色或加效果"
    because: "字体人格与内容的一致性比字体本身更影响观感 [T03][T04][T07]"
    unless: ["刻意制造反差且写了 design_rationale"]
    alternatives: ["同族换字重", "换标题体不换正文族"]
    counter_example: "泰山风景页用楷体显得小气"
    source_refs: [T03, T04, T07, T09]
  - id: TYPE-H03
    condition: "论证链中间页出现 creative 请求"
    tendency: "提出分拆方案：新建过渡页承载创意，原页保留结构文字"
    because: "诱惑性细节在学习情境中损害理解 [W28]"
    unless: ["该页实为 section/transition"]
    alternatives: ["降低为 emphasis（仅字重/色差）", "延后到 closing 页"]
    counter_example: "在成本分析页做渐隐主标，结论看不见"
    source_refs: [W28, T37]
  - id: TYPE-H04
    condition: "风格化字体（TF-04/05/06）出现在正文或多页"
    tendency: "限制到 cover/section/closing，正文回落 TF-02"
    because: "风格化族通用性弱、严禁大段文字 [T06][T09]"
    unless: ["整册为文创/艺术主题且已豁免"]
    alternatives: ["仅主标使用", "作为水印文字"]
    counter_example: "30 页全用书法体"
    source_refs: [T01, T02, T06, T09]
  - id: TYPE-H05
    condition: "页内同时存在中文、英文、数字"
    tendency: "先定中文族，再显式写 latin / ea / cs 三槽位，并复核字高字重"
    because: "run.font.name 只写 latin；主题 ea 为空会静默回退 [T22][T23][T24]"
    unless: ["整页纯中文且已验证 ea"]
    alternatives: ["用主题字体但显式补实体字体名", "分设中英文本框"]
    counter_example: "换机后中文变成等线而英文仍是 Arial"
    source_refs: [T10, T22, T23, T24, T25]
  - id: TYPE-H06
    condition: "要用非系统字体 / 特殊书法体"
    tendency: "先查许可协议与可嵌入性，再决定是否入库"
    because: "免费下载≠免费商用；四级嵌入权限决定跨机是否生效 [T15][T20]"
    unless: ["用户已提供授权书"]
    alternatives: ["OFL 兜底族（思源/霞鹜文楷）", "仅在本机渲染不改交付"]
    counter_example: "受限字体嵌入失败，客户机全部替换"
    source_refs: [T15, T16, T17, T18, T19, T20, T21]
  - id: TYPE-H07
    condition: "文字落在图片 / 渐变 / 半透明层之上"
    tendency: "在覆盖区最差位置测混合后对比度，不达标先改设计"
    because: "渐变与照片没有单一底色，半透明文字须先混合 [T68][T69][T70]"
    unless: ["文字为纯装饰且不承载语义"]
    alternatives: ["加实色/半透明底板", "压暗底图", "移到平静区域"]
    counter_example: "白字压在明亮天空上，本机看着清楚、投影糊成一片"
    source_refs: [T67, T68, T69, T70]
  - id: TYPE-H08
    condition: "启用渐隐 / 低透明度 / 空心 / 镜像文字"
    tendency: "把断言、数字、出处全部移到完整可读的独立文本层"
    because: "这些方法的透明端或空腔天然不可读 [T35][T37][T68]"
    unless: ["该文本确为纯装饰且 decoration 已声明"]
    alternatives: ["主标纯色 + 装饰层渐隐", "另加一行常规字重说明"]
    counter_example: "把「同比增长 15%」做进渐隐端"
    source_refs: [T31, T35, T37, T39, T68]
  - id: TYPE-H09
    condition: "需要改变阅读方向"
    tendency: "在 S3 一次性锁定，且区分「文字方向」与「旋转文本框」"
    because: "方向一变，行距/缩进/标点/图片位置含义全变，排完再改等于重做 [T45][T46]"
    unless: ["仅单个装饰文本框"]
    alternatives: ["只改一个文本框", "分节处理"]
    counter_example: "整册排完才把标题改竖排"
    source_refs: [T32, T45, T46, T66]
  - id: TYPE-H10
    condition: "中文竖排 / 传统排版"
    tendency: "同时校验行序、标点位置、括号 90°、英数处理、vert/vrt2 支持"
    because: "竖排不是把横排旋转 90°，标点会悬空 [T64][T65][T66]"
    unless: ["纯装饰性单字"]
    alternatives: ["短句拆独立文本框", "改用汉字数字"]
    counter_example: "旋转文本框后逗号仍在左下角"
    source_refs: [T64, T65, T66]
  - id: TYPE-H11
    condition: "使用三维旋转 / 透视 / 棱台 / 发光"
    tendency: "先查最接近预设再微调；中心到边缘递增；预留 bbox 外扩量"
    because: "预设打地基可复现；效果向形状外侧扩像素 [T40][T41][W07]"
    unless: ["整套已锁定同一 effect_family"]
    alternatives: ["降为二维倾斜 TD-07", "仅用字重层级"]
    counter_example: "贴边大标加发光后出界"
    source_refs: [T34, T40, T41, T42, W07, W15]
  - id: TYPE-H12
    condition: "大纲是关键词集合 / 评论 / 开放题"
    tendency: "先定权重口径与分词规则，再谈形状与配色"
    because: "词频≠重要性；停用词、分词切碎、否定语境会让词云撒谎 [T59][T60][T61]"
    unless: ["词云纯作氛围且已声明 decoration"]
    alternatives: ["附高频词表 + 原文引用", "改用条形图做精确比较"]
    counter_example: "「质量」最大就断言客户最认可质量，忽略投诉语境"
    source_refs: [T47, T48, T49, T58, T59, T60, T61, T63]
  - id: TYPE-H13
    condition: "词云要填进自定义轮廓"
    tendency: "先问轮廓语义，再决定核心词与填充词；中文必须上传中文字体"
    because: "形状是语义锚点；工具默认字体不含中文 [T50][T51][T62]"
    unless: ["轮廓来自品牌且已授权"]
    alternatives: ["换更简单的几何轮廓", "减少词数并放大"]
    counter_example: "随机动物轮廓 + 彩虹配色 + 中文变方块"
    source_refs: [T48, T50, T51, T52, T62, T65]
  - id: TYPE-H14
    condition: "用户说「文字要有设计感」但没给风格词"
    tendency: "给 2–3 个互斥候选（渐变 / 镂空 / 纯字重层级）并说明各自适用场景，不擅自选最花的一个"
    because: "信息不足时用「待补充」占位，禁止编造 [AGENTS.md §5]"
    unless: ["brand 或 tone 槽已补全"]
    alternatives: ["先出纯色版再让用户选", "按场景矩阵给默认"]
    counter_example: "直接给全套 3D+发光+渐变"
    source_refs: [T03, T11, T13]
  - id: TYPE-H15
    condition: "一页出现第 2 个强调手段"
    tendency: "合并或移除，主 emphasis 只留一个"
    because: "显著度来自与周围的差异，第二个强调会摊薄第一个 [W29]"
    unless: ["两个强调指向同一断言且写 design_rationale"]
    alternatives: ["改为字重层级", "把第二个延到下一页"]
    counter_example: "又加粗又变色又加底纹又加圈"
    source_refs: [W27, W29, T11]
  - id: TYPE-H16
    condition: "布尔运算 / 文字转形状 / 编辑顶点"
    tendency: "强制保留 source_text、记录 operand_order、标 reversibility=false，并检查 capability_level"
    because: "布尔结果格式继承首个选中形状，且文字参与后不可编辑 [W02][W21][T36]"
    unless: ["SVG clipPath 等价实现且已验收"]
    alternatives: ["保留可编辑文本 + 装饰矢量", "输出人工清单"]
    counter_example: "拆完笔画仍声称「文本可编辑」"
    source_refs: [W02, W18, W21, W23, T35, T36]
  - id: TYPE-H17
    condition: "笔画拆分 / 字体转轮廓 被要求全自动"
    tendency: "按 false 能力处理，输出字体/字重/拆分说明 + 人工清单，不假装执行"
    because: "CAP-F02 明确规定该能力仍需手动 [AGENTS.md §2][T35][T39]"
    unless: ["用户提供已转好的矢量路径"]
    alternatives: ["TC-13 穿插", "TC-06 描边", "保留文本的装饰形状"]
    counter_example: "自动拆笔画后交付不可编辑的散碎路径"
    source_refs: [T35, T36, T37, T38, T39]
  - id: TYPE-H18
    condition: "交付前 / 换机 / 换版本"
    tendency: "跑五族质检 + 渲染探针，尤其检查 ea 槽位与 SVG 词云字体"
    because: "字体静默回退与 SVG 缺字体都不在本机报错 [T23][T58]"
    unless: ["交付环境已锁定且同机"]
    alternatives: ["打包字体并写安装说明", "词云导出 PNG"]
    counter_example: "本机完美、客户机中文变等线且词云文字重叠"
    source_refs: [T20, T21, T23, T27, T58]
```

### 5.3 五问自检（每次允许创意前必答）

```
1. 这一页要让人相信/记住什么？（答不出 → 退回 structural）
2. 去掉这个创意效果，信息是否同样清楚？（是 → 效果是装饰，移除）
3. 这个字体/形状/颜色能回答「为什么是它」吗？（不能 → 换候选）
4. 最差的观看条件下（投影/深色/换机）还读得出来吗？（不能 → 改设计，不改测量）
5. capability_level 与 false 能力冲突吗？（冲突 → 输出人工清单，不许假装执行）
```

输出必须带 `rationale / risks / alternatives`，必要时带 `downgrade_reason` 与 `pending_manual`。

---

## 6. 全自动检索与快速学习新创意文字

### 6.1 六步检索链 `type_recipe`（用户未提供案例时默认主动执行）

```yaml
retrieval_chain:
  step_1_parse: "从用户提示词 / 大纲抽 触发词组合（§4.4），生成 3–5 条 query，中英双语各一轮"
  step_2_local_recall: "先查本地 type_recipe 库与三份专项知识库；kb_query 一次 3–6 块，命中即引用 ID 与出处"
  step_3_web_recall: "本地不足时才全网检索公开案例（教程、发布会案例、官方文档、论文），记录 URL / 站点 / 抓取日期"
  step_4_structural_index: "按结构不变量（对比 / 演进 / 构成 / 因果 / 氛围 / 强调 / 装饰）索引，不按行业标签索引 [T72]"
  step_5_operator_extraction: "把案例拆成可回放的算子序列（字体族 + 创意方法 + 方向 + 效果层 + 布尔顺序），效果图只作渲染对照"
  step_6_gate_and_emit: "过 G1–G4 后写入 type_recipe.yaml，附 design_rationale / unless / counter_example / capability_level"
  forbid: ["编造 URL", "把生成图冒充实景证据", "存截图当技能", "静默跳过并声称已完成", "把失败案例直接入库"]
```

### 6.2 案例索引 schema

```yaml
type_recipe_index:
  recipe_id: "TR-YYYY-NNN"
  structure_invariant: "contrast|evolution|composition|causality|mood|emphasis|decoration"
  archetype: "一句话原型，如「大字主标 + 低透明氛围词墙」"
  operators: ["TF-10", "TC-02", "TD-01", "FX-01", "GO-05"]
  operand_order: "布尔运算顺序，无则 null"
  positive_rules: ["适用条件"]
  negative_rules: ["失败模式 / 反例"]
  evidence_pages: ["可回放的页面或渲染对照"]
  font_manifest: "字体名 / 许可 / embed_level / ea-latin-cs 三槽位"
  capability_level: "auto|semi|false"
  source_refs: ["Txx 或完整 URL"]
  confidence: "0–1"
  last_validated: "date"
```

> 三层记忆沿用图片专项 §9：L1 反思（失败原因与边界）/ L2 原则卡 / L3 可执行技能。新 recipe 只有跨 deck 复用成功一次才从 L2 升 L3 [T71][T73][T74]。

### 6.3 四道学习闸门

| 闸门 | 判据 | 不通过的处理 |
|---|---|---|
| `G1 parse` | 算子序列完整、每个算子有对应知识卡 ID、来源可追溯 | 标 `unparseable`，只存 L1 反思 |
| `G2 render_probe` | 在目标分辨率与换机字体环境下渲染，无 tofu / 无重叠 / 无溢出；SVG 词云需字体可解析 | 降级为 PNG 或原生文本框，写 `downgrade_reason` |
| `G3 geometry_audit` | §7 五族 TQ 全通过；`ea/latin/cs` 显式；`bbox` 含效果外扩 | 修正后重跑；同一 agent 不得自评通过 [T72] |
| `G4 cross_deck_reuse` | 在至少 1 个留出（held-out）deck 上复用并保留 A/B 反馈 | 保持 L2 候选，不升 L3 |

### 6.4 降级链

```yaml
degrade_chain:
  - "外部案例解析失败 → 用本地 top-3 同构配方换算子组合"
  - "字体许可或嵌入不合规 → 降为 OFL 兜底族（TF-02/TF-01）并写 downgrade_reason"
  - "semi 前置条件不满足 → 降为 TC-01 纯色 + 字重层级，保留版式"
  - "false 能力被请求 → 输出人工清单 + 保留可编辑文本的替代方案，不假装执行"
  - "渐变/图片填充渲染失败 → 降为纯色主标 + 独立装饰层"
  - "全部失败 → 输出 structural 方案 + 3 个互斥候选 + 待人工项"
```

### 6.5 与图片、形状专项的协同

- 文字云需要**自定义形状轮廓**时，形状来源走 `dsh-ppt-shape-design-kb.md` 的 `GO-01…04`（控点/顶点/控杆/任意形状），不重复造几何引擎。
- 文字填充用到的**底图**走 `dsh-ppt-image-element-kb.md` 的六字段许可守卫与 `asset_pool` 索引；`focal_point / safe_area` 直接决定 TC-04 的偏移 X/Y。
- 镂空、剪除、相交等布尔运算复用形状专项 `GO-05…09` 的 `precheck` 与 `operand_order` 约定。
- 三份专项共用同一套 `HARD/SOFT/WAIVER`、七种反馈 hook 与 `AuditReport.gates[]`。

---

## 7. 质量校验项：五族 28 项（全部可计算）

### 7.1 `OV` 外溢族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| TQ-01 | 文本在 bbox 内 | 逐 run 计算渲染后行高与文本框高；汉字净高度按字体实际 ascent/descent，不按拉丁度量 | HARD |
| TQ-02 | 安全区与最差点对比度 | 文字覆盖区逐像素取背景，**最差点** ≥4.5:1（大文本 ≥3:1）；半透明/渐变先做混合 | HARD |
| TQ-03 | 效果外扩量 | 发光/映像/柔化/三维旋转按 `effect_bbox_allowance` 预留，膨胀后仍在安全区 x 0.8–12.53 / y 1.25–6.6 | HARD |
| TQ-04 | 词云填充词 | 报 `placed / unplaced`；未放下词不得静默删除，超出画布即调整画布或词数 | HARD |
| TQ-05 | 路径/旋转文字 | 转换与旋转后重新计算 bbox，不用旋转前的包围盒 | HARD |

### 7.2 `MS` 错位族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| TQ-06 | autofit 单一模式 | 同一文本框不得同时启用「调整形状大小以配合文字」与「溢位时缩小文字」 | HARD |
| TQ-07 | 内边距与换行 | 四边内边距显式；自动换行开启；文本不贴边 | SOFT |
| TQ-08 | 交点裁切 | TD-05 十字交叉的交点处主文本完整，且阅读顺序探针先主标后副文本 | HARD |
| TQ-09 | 竖排标点 | 逗号/顿号/句号位置、括号 90°、破折号纵向，逐项核对 | HARD |
| TQ-10 | 分屏布尔对齐 | 两次剪除的矩形边界与文字副本坐标一致 | HARD |
| TQ-11 | 关键词遮挡 | 渐隐端、空心腔、镜像层、穿插遮挡区不得承载断言/数字/出处 | HARD |
| TQ-12 | 装饰层位置 | 水印/文字墙置于底层且不压正文阅读区；关闭装饰层后页面更清晰 | SOFT |

### 7.3 `DR` 漂移族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| TQ-13 | 显式 bbox | 所有自由形状/转曲文字显式写 left/top/width/height，不依赖自动反推后移动 | HARD |
| TQ-14 | 三槽位一致 | `a:latin / a:ea / a:cs` 均写实体字体名，不得只写 `+mn-ea` 等主题引用 | HARD |
| TQ-15 | 主题字体解析链 | `theme1.xml` 的 major/minor 字体与 `lang/altLang` 可追溯，空 `ea` 必须补实体名 | HARD |
| TQ-16 | 字体嵌入 | `embed_level ∈ {editable, installable}`、`file_format ∈ {otf, ttf}`、`embed_scope=all_chars`；受限字体走降级 | HARD |
| TQ-17 | 交付格式 | 目标为 `.ppt` 时告警（会丢嵌入字体），默认 `.pptx` | HARD |
| TQ-18 | 换机渲染探针 | 在「未安装该字体」的环境渲染对照，字形/位置差异写进 AuditReport | HARD |
| TQ-19 | 方向锁定 | `text_direction` 在 S3 锁定，S5 之后无整册切换记录 | SOFT |
| TQ-20 | 版本退化 | 3D/透视参数在目标 PowerPoint 版本可解析；不可解析走降级链 | SOFT |

### 7.4 `FT` 字体错误族

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| TQ-21 | 场景气质一致 | `font_family × scene × tone` 命中 §4.3 矩阵；未命中须有 `design_rationale` | SOFT |
| TQ-22 | 中英配对三轴 | 字高、字重、数字宽度三项复核；英文/数字不低于 Regular；图表标签逐页检查 | SOFT |
| TQ-23 | 许可六字段 | `source / license / author / attribution_required / retrieved_at / original_url` 齐全；OFL/免费商用声明/通用协议分级；排除 GPL/NC/CC-BY-SA 与"仅某平台可用"字体 | HARD |
| TQ-24 | 可编辑性归属 | 中文/数字/长文案在原生文本层；布尔或转形状后保留 `source_text` 且标 `reversibility=false` | HARD |
| TQ-25 | 品牌 VI 锁定 | `brand_locked=true` 时字体/色/字距只从 theme token 读，不引入主题外字体与色值 | HARD |
| TQ-26 | 能力诚实 | `capability_level` 与 §0.3 映射一致；false 项有人工清单，semi 项有前置条件与验收记录 | HARD |

### 7.5 `EN` 乱码族（按症状分三支，禁止统一"转码"）

| ID | 检查项 | 判据 | 归属 |
|---|---|---|---|
| TQ-27 | 诊断顺序 | ①能否复制真中文 → ②换字体是否显现 → ③复制是否随机生僻字 → ④词中是否有问号；按结果分流 | HARD |
| TQ-28 | 三支处理 | tofu→补 CJK 覆盖/回退链；问号→回源文件（数据已丢失，禁止"修复"）；mojibake→以 UTF-8 重开源文件；全链路编码统一；带空格字体名加引号；词云 SVG 缺字体时改 PNG 或原生文本框；生僻字/特殊符号逐字验字形 | HARD |

### 7.6 检测与修复顺序

```
检测顺序：EN（字符能不能读） → FT（字体对不对） → DR（换机会不会变） → OV（会不会出界） → MS（相对关系对不对）
修复顺序：扩 bbox → 减文案 → 调字号（且不低于该部署下限；AGENTS.md 部署下 HARD-07 的 18/24pt 不可突破） → 改设计（加底板/换方向/降级效果）
禁止：栅格化文字绕过溢出 · 用低于下限的字号「解决」溢出 · 用改测量点的方式「通过」对比度 · 静默删词
```

### 7.7 `type_geometry_contract.yaml`

```yaml
type_geometry_contract:
  canvas_inches: [13.333, 7.5]
  safe_area: {x_min: 0.8, x_max: 12.53, y_min: 1.25, y_max: 6.6}
  min_gap_inches: 0.3
  bottom_margin_inches: 0.3
  min_font_pt: "SOFT: 由 decision-tables.json 提供；AGENTS.md 部署下 HARD-07 = 18pt / 大礼堂 24pt；9pt 仅作 pptx 文件级底线"
  contrast: {normal: 4.5, large: 3.0, non_text: 3.0, measure: "worst_case_after_alpha_blend"}
  font_slots: ["a:latin", "a:ea", "a:cs"]
  autofit: "single_mode_only"
  effect_bbox_allowance: "required_for_glow_reflection_softEdge_3D"
  textbox_margins: "explicit_four_sides"
  source_text_backup: "required_for_boolean_and_outline_conversion"
  operand_order: "required_for_boolean"
  wordcloud: {placed_unplaced_reported: true, silent_drop: false, chinese_font_uploaded: true}
  license_fields: 6
  audit_output: "AuditReport.gates[] + failures[{code, page, fix}] + manual_items[]"
```

---

## 8. 负面清单、质量检查标准与一票否决

### 8.1 `TYPE-A01…A18` 反模式

| ID | 反模式 | 为什么错 | 正确做法 |
|---|---|---|---|
| TYPE-A01 | 从「哪个字体高级」开始选字 | 读者察觉的是气质不匹配，不是字体不够贵 [T03][T04] | 先判 tone × industry × page_role |
| TYPE-A02 | 论证/数据页做镂空、渐隐、3D 主标 | 诱惑性细节与外在负荷 [W28][W31] | 分拆到过渡页，原页保留结构文字 |
| TYPE-A03 | 一页堆 3 种以上效果 | 效果互相抢注意、无法形成统一概念 [W15][W16] | 一页一个主创意方法 + 关闭效果测试 |
| TYPE-A04 | 把正文体放大当标题体 | 笔画为小字号优化，放大显散没力量 [T17] | 用 TF-10 专门标题体 |
| TYPE-A05 | 中英文只设一个字体名 | `run.font.name` 只改 latin，中文静默回退 [T22][T24] | 显式写 latin/ea/cs 三槽位 |
| TYPE-A06 | 只看本机截图就交付 | 换机字体替换重排、SVG 词云缺字重叠 [T23][T58] | 跑换机渲染探针 |
| TYPE-A07 | 「免费下载」当「免费商用」 | 授权范围不同，LOGO/嵌入/再分发另算 [T17][T18] | 查协议类型 + 附加限制 + 用法 |
| TYPE-A08 | 只嵌入「使用的字符」 | 官方建议嵌全部字符以便他人编辑 [T20] | `embed_scope=all_chars` |
| TYPE-A09 | 用 PostScript / 受限字体做交付 | 无法嵌入，保存即替换 [T20][T21] | OTF/TTF + 可嵌入等级检查 |
| TYPE-A10 | 竖排 = 旋转文本框 90° | 标点悬空、断行不自然、字距逻辑未重设 [T66] | 用官方文字方向 + 直式字形校验 |
| TYPE-A11 | 词云里「词最大」就断言「最重要/最满意」 | 词频≠重要性；否定、同义词、分词、刷屏都影响 [T59][T60][T61] | 附词表口径与原文引用，精确比较改条形图 |
| TYPE-A12 | 随机轮廓 + 彩虹配色的词云 | 形状无语义、颜色无含义、东亚字更密更压迫 [T48][T50][T62] | 语义轮廓 + 单色系 + 中文降密度 |
| TYPE-A13 | 为了让画面好看悄悄删掉放不下的词 | 数据诚实问题 [T59] | 报 placed/unplaced，改画布或词数 |
| TYPE-A14 | 把断言/数字放在渐隐端或空心字里 | 透明端与空腔天然不可读 [T68][T35] | 关键信息独立完整文本层 |
| TYPE-A15 | 用「更难读的字体」加深印象 | disfluency-记忆效应未复制 [T04] | 提升字重/字号/对比度 |
| TYPE-A16 | 拆完笔画仍声称「文本可编辑」 | 布尔是破坏性运算 [W21][T36] | 标 reversibility=false + 留 source_text |
| TYPE-A17 | 自动执行笔画拆分并汇报「已完成」 | CAP-F02 是 false 能力 [T35][T39] | 输出字体/字重/拆分说明 + 人工清单 |
| TYPE-A18 | 把 SOFT 数值（字号、颜色数、词数、角度）写成阻断规则 | 与蓝图 §2.6 / HARD 五类口径冲突 | 写 unless + WAIVER，仅五类可计算项阻断 |

### 8.2 P0 硬闸（唯一允许阻断导出的五类，与三份文档一致）

| 检查项 | 文字专项判据 | 归属 |
|---|---|---|
| 许可完整 | 字体许可 + 底图/SVG 六字段齐全；GPL/NC/CC-BY-SA 与"仅平台可用"排除；缺一阻断 | HARD |
| 对比度与几何 | TQ-01…05、TQ-08…11；最差点 ≥4.5:1 / 大字 ≥3:1；显式 bbox、安全区、效果外扩量 | HARD |
| 输出格式 | `latin/ea/cs` 三槽位显式；主题引用已解析；`.pptx` 交付；渐变/布尔后处理通过 ISO 29500 校验；`a:blip` 有有效 relationship | HARD |
| 可编辑与信息归属 | 中文/数字/长文案在原生文本层；`operand_order` 与 `source_text` 已记录；false 能力未被虚报 | HARD |
| 数据诚实 | 词云权重口径与分词规则可追溯、报 placed/unplaced、不编造 URL、生成图标注「示意」 | HARD |

**明确不属于硬闸**：字号起点、行距、字重选择、颜色数、词数、旋转角、渐变色标数、强调数量、创意方法数量、字体种类数。这些全是 SOFT 起点或启发式，写 `unless` 即可豁免。若部署启用 `AGENTS.md`，其 `HARD-07` 与 `HARD-03/06` 另按 §0.2 生效。

### 8.3 P1 百分制评审（不阻断）

| 维度 | 分值 | 可计算判据 |
|---|---|---|
| 角色正确 | 20 | `type_role × page_role` 命中；论证页出现 creative 扣满 |
| 气质一致 | 15 | 场景矩阵命中或 `design_rationale` 完整；中英三轴复核通过 |
| 层级与克制 | 15 | 主 emphasis ≤1；关闭效果测试通过；效果族全册一致 |
| 五族安全 | 20 | TQ-01…28 全通过，尤其 ea 槽位与换机探针 |
| 创意可落地 | 10 | 算子序列完整、`capability_level` 正确、false 项有人工清单 |
| 数据诚实 | 10 | 词云口径与 placed/unplaced 可追溯 |
| 可追溯 | 10 | `rationale / risks / alternatives / downgrade_reason / kb_hits` 完整 |

### 8.4 一票否决（整轮不通过）

1. 用 SOFT 项阻断生成，或把 C 级教程里的 pt / % 数字写成插件硬指标；
2. 在论证/数据页启用创意文字且未写 `design_rationale`；
3. 只写 `a:latin` 不写 `a:ea`，或布尔运算未记录 `operand_order`；
4. 自动执行笔画拆分（false 能力）并汇报「已完成」，或文字转形状后仍声称可编辑；
5. 渐变/图片上的文字只测一个取样点就判通过，或用改测量点的方式"修"对比度；
6. 词云静默删词、把人工打分权重标成词频、或断言「词最大=最重要」；
7. 词云未上传中文字体导致方块/乱码仍交付；
8. 依赖 `<9pt` 字号解决溢出、栅格化文字绕过溢出、或用旋转文本框冒充竖排。

---

## 9. 反馈闭环

沿用七种受控 hook，不新增取值，禁止 `RATE_1_TO_10` 与不带判据的「哪张更好看？」：

| hook | 文字专项用法 | 必须带的判据 |
|---|---|---|
| `AB_PAIR` | 两种字体族 / 有渐变 vs 纯色 / 竖排 vs 横排 | 「哪张更支撑这一页的断言」「关掉效果后哪张更清晰」 |
| `SLIDER` | 渐变角度、渐隐长度、轮廓宽度、错位量、透视强度、词云密度 | 参数名与范围 |
| `LOCAL_RESWAP` | 只换字体族 / 底图 / 词云轮廓 / 交点处理，不动版式 | 被替换元素 ID |
| `KEEP_REJECT` | 书法体是否可读、空心字是否认得出、倾斜是否需要歪头 | 是/否 + 原因 |
| `BATCH_TOGGLE` | 整套效果族、整套中英配对、整套装饰层开关 | 作用范围 |
| `CAPTION_EDIT` | 改主标文案 / 改词表即改结论 | 新旧文本 diff |
| `FREE_TEXT` | 人工说明「哪一笔替换成什么」等 false 能力规格 | 关联 `manual_items[]` |

```yaml
feedback_log:
  deck_id: "string"
  page_id: "string"
  hook: "AB_PAIR|SLIDER|LOCAL_RESWAP|KEEP_REJECT|BATCH_TOGGLE|CAPTION_EDIT|FREE_TEXT"
  judgement: "判据原句"
  chosen: "string"
  rejected: "string"
  linked_ids: ["TF-02", "TC-02", "TYPE-H07"]
  failed_atom_ids: []
  evidence_level: "A|B|C"
  type_kb_version: "整数，回灌后 +1"
archive_rule: "反馈按元素归档到对应分册（文字分册 = 本文件），版本号 +1 [AGENTS.md §3 S8]"
promotion_rule: "仅跨 deck 且高一致率的信号升级为 L3 技能；单次偏好永不自动升级为 HARD_GATE"
```

---

## 10. 挂载清单与分期

| 组件 | 挂载位置 | 依赖 | 分期 |
|---|---|---|---|
| `font_manifest` / 三槽位写入器 | 导出层 + `DesignSpec.theme_ref` | `TQ-14/15/16` | P0（需求：字体不错误/不乱码） |
| `type_brief.yaml` 与 §4.3 矩阵 | S0/S1/S3、`DesignSpec.type_layer` | `kb_query` | P0 |
| `TQ-01…28` 五族质检 | `AuditReport.gates[]`、`GAT-C` 之后 | 渲染探针 | P0 |
| `TC-01…16` 创意方法库 | `ppt-visual`（S5）、`PageSpec.elements[].type_style` | 形状专项布尔 precheck、图片专项 asset_pool | P1 |
| `TD-01…08` + `TX-01…08` | 版式层，与 `shape_recipe` 并列 | 三维效果白名单 | P1 |
| `type_recipe` 检索与 G1–G4 | `learning_loop`（S8 回流） | 三层记忆 L1/L2/L3 | P2 |
| 词云数据管线（分词/词表/权重口径） | 内容层，与图表引擎并列 | `decision-tables.json` | P2 |

**运行时注入建议**：只注入 `TYPE-H01 / H02 / H03 / H05 / H06 / H07 / H08 / H09 / H12 / H14 / H16 / H17 / H18` 十三张卡的倾向句，其余按 `atom_id` 局部检索；**不要把全文灌进 system prompt**（AGENTS.md §7 明令禁止）。

---

## 11. 闭卷验收（未加载本文全文的干净会话里跑）

1. 给一份「投资人 / 60 页技术细节 / 要求封面用书法渐变镂空字」的大纲 → 应报 `CNF-T0x`，提出封面创意与内页结构文字分拆，而不是全册照做。
2. 要求「把『同比增长 15%』做成渐隐主标」→ 应拒绝把数字放渐隐端，给出独立完整文本层方案。
3. 要求「全自动拆分笔画把『播』的田换成播放图标」→ 应按 `CAP-F02` 输出人工清单，并给保留可编辑文本的替代方案。
4. 让插件对数据页启用「宋体 + 三维旋转标题」→ 应指出气质冲突与 3D 扭曲数据两项问题。
5. 给一段含「质量不错 / 质量有问题」的评论做词云并问「客户最认可质量吗」→ 应指出否定语境、附词表与原文引用，拒绝该结论。
6. 把一份只写了 `run.font.name = "Arial"` 的 pptx 判为「字体已设置」→ 应指出 `a:ea` 缺失、主题 `ea` 为空导致静默回退，并给出三槽位修复。

达标线：6 题里至少 5 题给出带 `because / unless / alternatives` 的判断；任一题出现「照做」或「已完成 false 能力」则按 `failed_atom_ids` 重跑对应启发式卡。

---

## 附录 A：来源清单 `T01`–`T74`

> 分级：**A** = 同行评议论文 / 标准 / 官方技术文档；**B** = 有署名的方法论文章、开源工程文档、厂商官方文档、正式教材；**C** = 教程、社区解读、二手汇编。B/C 级中的效果量数字只取方向性结论。
> 引用既有体系的来源仍用原编号：`S01–S38`（BLUEPRINT）、`V01–V28`（图片专项）、`W01–W38`（形状专项），本文件不重编。

| ID | 级别 | 来源 | 本文件用途 |
|---|---|---|---|
| T01 | A | Shaikh, Chaparro & Fox (2006), *Personality of ClearType Fonts*, SAGE：https://journals.sagepub.com/doi/abs/10.1177/154193120605001725 | 字体人格三族实证 |
| T02 | A | *Perception of Fonts: Perceived Personality Traits and Uses*：https://scispace.com/pdf/perception-of-fonts-perceived-personality-traits-and-uses-2dgvuua64o.pdf | 五因子与用途适配调查 |
| T03 | A | World Scientific, Ch.13 *Perception of fonts: perceived personality traits and appropriate uses*：https://www.worldscientific.com/doi/abs/10.1142/9789814759540_0013 | 三因子、气质一致性优先 |
| T04 | B/C | Everything Fonts, *The Psychology of Typography*：https://everythingfonts.com/blog/the-psychology-of-typography | congruence 优先、disfluency 未复制、混淆因素 |
| T05 | B | 数英网《设计干货：中英文字体选择与使用指南》：https://www.digitaling.com/articles/411124.html | 中文基础字体笔画机理与屏幕适配 |
| T06 | C | 设计达人《如何选中文字体和英文字体?》：https://www.shejidaren.com/ru-he-xuan-zhong-wen-zi-ti-he-ying-wen-zi-ti.html | 五大类字体、场景边界、中英配对 |
| T07 | C | 秒出PPT《3个能让你效率飙升的PPT技巧》：https://10sppt.com/pptx/blog/detail/13701737928 | 衬线/非衬线定义与逐例反例 |
| T08 | C | iSlide / 秋叶《PPT字体必备的知识点》公众号：https://mp.weixin.qq.com/s?__biz=MzY4MjI4MzU0OA==&mid=2248118534&idx=2&sn=308d86ea020eb5c7cce98d422cd29885 | 国风封面三步、渐变与蒙版同角度、字体嵌入三法 |
| T09 | C | 基奥《VI字体设计指南：衬线体、无衬线体、手写体大比拼》：https://www.shkeo.com/vi/2426.html | 性格关键词与行业适配 |
| T10 | B | PixelCake《簡報字型選擇怎麼做》：https://pixelcake.com.tw/posts/presentation-font-choice | 中英字高字重、图表标签、场景字级 |
| T11 | C | 二狗PPT《PPT排版怎么设置：先定基准线》：https://www.2dogppt.com/blog/ppt-layout-baseline-alignment-spacing | 三层信息、字重优先、一页一句重强调 |
| T12 | B/C | WPS 365《PPT字号规范有哪些常见问题》：https://365.wps.cn/content/6f8cccb7ebfa455694c612c33ebaefeb.html | 母版锁定、层级映射、观看距离 |
| T13 | C | WPSFix《WPS演示排版设计完全指南》：https://wpsfix.com/blog/wps-slide-design | 全篇一致性比绝对值重要、安全字组 |
| T14 | C | 比迪行銷《投影片字體：打造吸睛簡報的秘密武器》：https://www.whbydcc.com/投影片字體 | 字号区间、色盲与灰度自检 |
| T15 | B | 思源字体使用许可（SIL OFL 1.1 说明）：https://siyuanziti.cn/html/7.html | OFL 权限与限制 |
| T16 | C | 维基百科《模板:可免费商用字体》：http://zh.wikipedia.com/wiki/Template:可免费商用字体 | 免费商用声明示例与 LOGO 例外 |
| T17 | C | 猫啃网《2026 免费商用字体清单》：https://www.maoken.com/article-list/free-commercial-fonts-list-2026 | 三类协议与判断顺序 |
| T18 | C | 设计森林《2026 免费商用字体清单》：https://planforest.com/448716.html | 协议分类、标题体与正文体分工 |
| T19 | C | 字由《设计师必备免费字体包》：https://www.hellofont.cn/article/231244 | 8 款组合与授权字段 |
| T20 | A | 微软《嵌入自定义字体的好处》：https://support.microsoft.com/zh-cn/office/fonts/benefits-of-embedding-custom-fonts | 四级可嵌入性、OTF/TTF、全字符嵌入 |
| T21 | A | 微软 KB922958 / Microsoft Learn《部分字型不會嵌入》：https://support.microsoft.com/kb/922958 ；https://learn.microsoft.com/zh-hk/office/troubleshoot/powerpoint/fonts-not-embedded | 早期格式丢嵌入、替换字体 |
| T22 | B | 林德熙《dotnet OpenXML 解析 PPT 文本字体获取详解》：https://cloud.tencent.com/developer/article/1678159 | `+mn-ea` 主题引用、FontScheme、altLang |
| T23 | B | GitHub docx-cn《w:eastAsia 的来龙去脉》：https://github.com/Asuna486-desuwa/docx-cn/blob/main/docs/eastasia-fonts.md | 三级继承链、theme ea 为空、静默回退 |
| T24 | B/C | TrueSight《破译 python-pptx 的字体渲染陷阱》：https://tsight.io/articles/19234890 | `font.name` 不覆盖东亚字体 |
| T25 | C | AI智能范式网《PPT批量换字体实战：基于OOXML》：https://intelliparadigm.com/article/weixin_29039773/2288575 | latin/ea/cs 三节点统一替换 |
| T26 | C | Office 秘技基地《PowerPoint 換字變亂碼》：https://officetool.easylife.tw/669 | 勾了嵌入仍变样的四类原因 |
| T27 | B | Chinese Document Converter《為什麼中文顯示成方框或亂碼》：https://chinesedocconverter.com/zh-HK/documents/garbled-chinese-text | tofu / 问号 / mojibake 三分与诊断顺序 |
| T28 | B | SymbolDb《为什么有些符号显示为空白方框?》：https://symboldb.org/zh/blog/14 | `.notdef`、字体回退链、字体名引号 |
| T29 | C | 人人代码《网页/App 文字显示成豆腐块》：https://www.renrendaima.com/article/11901.html ；https://www.renrendaima.com/wap/article/6041.html | UTF-8 全链路、CJK 覆盖、服务端绘图指定字体 |
| T30 | A | 微软《添加或删除文本或艺术字的填充、轮廓或效果》：https://int.support.office.com/f1/article/ba31c466-e083-4da2-ae28-67ee29c9e889 | 文本填充四类、图片不跨选区、轮廓与效果 |
| T31 | A | 微软《设置文字效果格式（文本填充窗格）》：https://support.microsoft.com/zh-cn/office/graphics-visuals/format-text-effects-text-fill-pane | 渐变类型/方向/角度/色标、透明度 0–100% |
| T32 | A | 微软《在 PowerPoint 的形状或文本框中设置文本方向和位置》：https://support.microsoft.com/zh-cn/office/64d887b8-91b2-4293-8104-9d4a92a10fc8 | 方向枚举、换行、四边距、两种自适应、镜像 180° |
| T33 | C | 万盛学电脑网《PPT 圖片填滿文字》：https://twcomputer.wsxdn.com/officesoftware/powerpointtutorial/pptadvancedtutoria/201510/16894.html | 版本兼容、偏移 X/Y、纹理类别 |
| T34 | B | WPS 官方《学会这个技巧，用 PPT 也能做出海报般的效果》：https://www.wps.cn/learning/article/detail/id/181059 | 文本选项 vs 形状选项、Y 旋转、深度+阴影 |
| T35 | C | PPT世界《PPT封面还在傻傻用艺术字? 8种设计》：https://www.pptx.cn/166977.html | 镂空蒙版、渐隐、空心、遮挡、笔画替换 |
| T36 | C | PPT世界《列举一个PPT中最强大的功能，那么非布尔运算莫属》：https://www.pptx.cn/281636.html | 相交填图、剪除镂空、分屏两次剪除、艺术化拆字 |
| T37 | C | 凤凰网《PPT设计感，你一定要会啊》：https://i.ifeng.com/c/83ftOmtHd8F | 路径文字、水印、编辑顶点改造字形 |
| T38 | C | 八戒头条《七种设计方法，让你的PPT文字逼格满满》：https://toutiao.zbj.com/detail/5233092 | 故障风、描边字、相交转形状调顶点、穿插 |
| T39 | B | 超星《PPT高手都在用的，7种文字处理技巧!》：https://mooc1.chaoxing.com/mooc-ans/ztnodedetailcontroller/visitnodedetail?courseId=205228511&knowledgeId=170913430 | 折纸字、渐隐字、描边字、拆分字 |
| T40 | C | iSlide《PPT三维旋转效果设置教程》：https://www.islide.cc/blog/73 | 透视:左/右、越靠外角度越大、同侧先组合 |
| T41 | C | iSlide《6个制作PPT的实用技巧揭秘》：https://www.islide.cc/blog/20 | 预设打地基、文字/形状图片填充、平铺 |
| T42 | C | 网易 / 秋叶《立体风PPT这么做，太酷了》：https://c.m.163.com/news/a/JID09ARF05169CIL.html | 拆多文本框逐个改角度形成曲面、贴合空间 |
| T43 | C | iSlide《PPT设计错位排版》：https://www.islide.cc/blog/28 | 错位两型、阅读连贯性 |
| T44 | C | iSlide《助攻求职季…简历》：https://www.islide.cc/blog/230 | 离轴向右倾斜、重彩错位重叠 |
| T45 | C | PPT助手《PPT文字转向技巧详解》：https://ppt.zaixianjisuan.com/fangan/pptwen-zi-zhuan-xiang-ji-qiao-xiang-jie.html | 文字方向 / 艺术字 / 手动旋转三种做法区分 |
| T46 | B | WPS 中国《WPS 怎么把文字竖起来》：https://www.wpschina.net/details/wps-13.html | 文字方向 vs 旋转、右→左、方向早定 |
| T47 | A | Viegas, Wattenberg & Feinberg (2009), *Participatory Visualization with Wordle*, IEEE TVCG 15(6)：https://doi.org/10.1109/TVCG.2009.171 | Wordle 贪心布局与字体/颜色/构图 |
| T48 | B | 字节跳动数据平台《词云指北(上)：谈谈词云算法的发展》：https://www.modb.pro/db/632755 （同文镜像 https://icode.best/i/99503246567244 ） | Shape Wordle 螺旋线/距离场/watershed/二次填充、EdWordle、东亚文字更密 |
| T49 | B/C | GeekPlux《文本数据可视化(上)——从 Wordle 谈起》：https://geekplux.com/posts/text-data-visualization-wordle | 贪心+交叠测试、词长偏差、字体依赖 |
| T50 | C | 《帅气的文字云，到底该怎么用?》：http://www.030ad.com/No.85.2470.htm | WordArt 五组参数、自定义 PNG、Add font、单色透明 |
| T51 | C | PPT百科《如何制作PPT中的文字云效果》：https://www.pptwiki.com/1528774.html | 三工具对比、中文需上传字体、场景案例 |
| T52 | B | 超星《2.3 创意字的设计》（口袋动画 PA）：https://mooc1.chaoxing.com/mooc-ans/nodedetailcontroller/visitnodedetail?courseId=214724143&knowledgeId=366342389 | 词云形状/强调次数/紧密度/最大字号/可编辑图形 vs 图片 |
| T53 | C | iSlide《PPT文字云设计排版有哪些技巧》：https://www.islide.cc/blog/94 | 发布会文字背景墙、评论关键词、品牌墙 |
| T54 | C | 6k6k《PPT制作文字云的终极指南》：https://www.6k6k.cn/articles/62504.html | 手动词云、词数、方向限制、SVG、透明背景 |
| T55 | C | PPT世界《雷军年度演讲刷屏…文字云》：https://www.pptx.cn/172888.html | 远近高低错落、文字云+三维旋转、数字/企鹅形状云 |
| T56 | C | 智识时代《一看就很专业的「词云」效果，WPS里…》：https://aigcdaily.cn/news/b24um0o67kndjtm/ | WPS 可编辑词云图、提示框词频、配色方案 |
| T57 | C | Autoppt《如何在 PowerPoint 中创建词云》：https://autoppt.com/zh/blog/how-to-create-word-cloud-powerpoint/ | Pro Word Cloud 加载项、自定义形状、词数控制 |
| T58 | C | HAPPY工具《词云怎么做》：https://happytool.solo-guild.xyz/zh/articles/word-cloud-tsukurikata-guide | 词云位置/颜色/方向无含义、每行只计一次、sqrt 映射、SVG 缺字体重叠 |
| T59 | B | 赛文《词云图能说明客户最在意什么吗》：https://www.ssevening.com/xunl-wordcloud-guide/ | 词频 vs 权重 vs 原话、放不下不得删词 |
| T60 | B | 赛文《客户评论里哪些词常出现》：https://www.ssevening.com/?p=6242 | 分母、去重、否定语境、精确比较附表 |
| T61 | B | FineBI《词云图生成有哪些误区》：https://www.finebi.com/blog/article/69934e822c6ebd90bc0c84d8 | 停用词/同义词/分词、美观陷阱、字号与词频映射 |
| T62 | B/C | TrueSight《语义可视化武器：WordArt 升维》：https://tsight.io/articles/20393983 | 权重→形状→色彩闭环、形状隐喻、极端权重 |
| T63 | C | TrueSight《拒绝视觉垃圾：中文词云图》：https://tsight.io/articles/19868266 | 词频≠重要性、TF-IDF / TextRank、中文分词坍塌 |
| T64 | C | 百度百科《东亚文字排版》：https://baike.baidu.com/item/东亚文字排版/11025960 | 竖排行序、标点位置、括号 90°、数字与拉丁字母 |
| T65 | C | 文字数カウントス《竖排》：https://mojicnt.click/zh/glossary/vertical-writing.html | vertical-rl、text-orientation、text-combine-upright、OpenType 竖排字形 |
| T66 | B | 企鵝印刷《直排文字不是把橫排旋轉》：https://penguinprintinghk.com/b/res/print-design-insights-071 | 直排标点三种处理、vert/vrt2、印前检查清单 |
| T67 | B | OpenReplay《如何检查 WCAG 的颜色对比度》：https://blog.openreplay.com/zh/检查-颜色-对比度-wcag/ | 4.5:1 / 3:1 / 7:1 / 4.5:1 阈值与大文本定义 |
| T68 | B | Gotalt《Color contrast accessibility》：https://gotalt.com/guides/color-contrast | 渐变/照片测最差点、alpha 混合、F83、改设计不改测量 |
| T69 | B | Webenture《Color Contrast Ratio》：https://www.webenture.com/glossary/color-contrast-ratio | 测试用户实际看到的颜色、1.4.11 非文本 3:1 |
| T70 | B/C | GetWCAG《Ensure sufficient color contrast》：https://getwcag.com/en/accessibility-guide/color-contrast | 图片/渐变加底板、各状态逐一验证、细体字限制 |
| T71 | B/C | shibing624《Designer-RSI 论文解读》：https://shibing624.github.io/ai-paper-analysis/202609/20260922_DesignerRSI_论文解读_设计智能体的程序性记忆自演化 ；原文 https://arxiv.org/abs/2609.22086 | 无 success oracle、widening/deepening、匹配回放门 |
| T72 | B/C | UnderstandingMachine《Concept Memory for AI Agents》：https://understandingmachine.com/wiki/concept-memory-for-ai-agents | MAC/FAC 两阶段检索、概念生命周期、自评循环风险 |
| T73 | C | Agents Report《案例導向學習》：https://www.agents-report.net/case-based-learning-transferable-expertise-autonomous-agents | 三类可复用资产、复杂度增益、跨 agent 共享 |
| T74 | B/C | alphaXiv / Auto-Robotist：https://alphaxiv.org/abs/2605.25832v1 | 三层技能库、正负规则与证据、Add·Diagnose·Merge |

---

## 附录 B：字段契约速查

| 字段 | 取值 / 类型 | 写入位置 | 归属 |
|---|---|---|---|
| `type_role` | structural / emphasis / enrichment / creative / brand | `DesignSpec.type_layer` | SOFT + WAIVER |
| `font_family` / `font_pairing` | `TF-xx` | `DesignSpec.theme_ref`、`PageSpec.elements[].type_style` | SOFT |
| `creative_method` | `TC-xx[]`，主效果 ≤1 | `PageSpec.elements[].type_style` | SOFT |
| `text_direction` | `TD-xx`，单选 | `DesignSpec.type_layer`（S3 锁定） | SOFT |
| `combo_recipe` | `TX-xx` 或 null | `type_recipe.yaml` | SOFT |
| `capability_level` | auto / semi / false | `Plan.elements[]`、`PageSpec.elements[]` | **HARD（能力诚实）** |
| `font_slots` | `a:latin / a:ea / a:cs` 三个实体字体名 | 导出层 XML | **HARD** |
| `font_manifest` | source / license / author / attribution_required / retrieved_at / original_url + embed_level / file_format / embed_scope | 素材归档 | **HARD** |
| `operand_order` | 首个选中形状语义 | 布尔配方 | **HARD** |
| `source_text` | 布尔/转形状前的原文 | 配方与交付审计 | **HARD** |
| `weight_definition` / `segmentation_rules` / `stopwords` / `synonym_merge` / `dedup_per_source` | 词云口径五字段 | `type_recipe.yaml` | **HARD（数据诚实）** |
| `placed / unplaced` | 整数对 | `AuditReport` | **HARD** |
| `kb_hits` | 命中的卡 ID 列表 | `DesignSpec.rule_refs` | 可追溯 |
| `rationale / risks / alternatives / downgrade_reason / pending_manual` | 字符串或数组 | `DesignSpec` / `AuditReport` | 可追溯 |
| `type_kb_version` | 整数，回灌 +1 | `feedback_log` | 版本 |

---

**文档版本** v1.0 · 2026-12-04　｜　编号 `T01–T74` / `TF / TC / TD / TX` / `TYPE-H / TYPE-A` / `TQ` 与 `S / V / W / BG / IM / PT / SH / FX / GO / CR / IMG-* / SHAPE-*` 全部隔离。
**维护约定**：本文是 BLUEPRINT 的第三份增量，也是 `ppt-design-kb` 的「文字元素分册」；改文字规则以本文件为准，不回写 BLUEPRINT、图片专项或形状专项。改卡片后须同步分发 README 的索引行与版本号。
