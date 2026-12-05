# PPT 设计知识库 v4.0 · 面向 DeepSeek Harness（DSH）插件

> 定位：把「PPT 设计思维」从一段感性描述，重构成 **可存档、可检索、可按 ID 调用、可审计、可增量更新** 的规则数据层。
> 源文件：`D:\素材生成插件\现在需要培养你的PPT设计思维.txt`（v3 及更早的口头版清单）。
> 本版升级重点：能力诚实性（auto / semi / false）、阶段契约化、9 页整册流水线、提示词槽位解析、全部规则数值化。
> 版本：v4.0 ｜ 日期：2026-11-27 ｜ 适用运行时：DeepSeek Harness（everything-is-a-plugin / profile / kb_query / 会话日志）。

---

## 0. 这套知识库怎么被插件用

DSH 的知识库类插件（如 `dsh-knowledge-base`、`dsh-kb`）的典型机制是：导入 md/txt/json → **按标题/段落分块** → 存 SQLite FTS5（trigram，中文无需分词）+ BM25 排序 → Agent 用 `kb_query` 按关键词取回片段 → 只依据命中片段作答并给出出处。记忆类插件（如 `dsh-mnemon`）则只注入**少量稳定的高频上下文**，细节按需 Recall。

据此，本知识库遵守 5 条工程约定：

| 约定 | 具体做法 | 为什么 |
|---|---|---|
| 单一职责分块 | 每个「规则卡片」是一个自包含二级/三级标题块，块内写全定义/适用/规则/禁忌/示例/校验，**禁止写「见上文」** | 检索只返回片段，跨块引用会失效 |
| 标题即关键词 | 标题里直接写中文触发词（如「全图式背景 蒙版 对比度」），不写文艺标题 | trigram + BM25 靠字面命中 |
| 稳定 ID | 每条规则有唯一 ID，ID 永不复用、废弃只标 `deprecated` | 日志可回放、配方跨版本不漂移 |
| 短块预算 | 单块 ≤ 800 字，一次 Recall 只取所需 3–6 块 | 记忆插件一次 Recall 上限约 6 条 / 4800 字，超了会被截断 |
| 单一数据源 | 所有数值既写在规则块里，也镜像到 `decision-tables.json` | 人读规则、机器读表，二者用同一版本号校验 |

### 导入方式

```text
# 方式 A：整体导入单文件（省事，检索粒度=章节标题块）
kb_import /abs/path/PPT设计知识库_v4.0.md  category="PPT设计" tags=["v4.0","规范"]

# 方式 B：分册导入（推荐，category=文件夹，可单独更新某一册而不动其他册）
kb_import /abs/path/rules/00_principles.md        category="00_总纲"   tags=["原则","CRAP","反模式"]
kb_import /abs/path/rules/10_workflow.md         category="10_流程"   tags=["阶段","DesignSpec","Plan","9页"]
kb_import /abs/path/rules/20_scene_style.md      category="20_场景"   tags=["提示词","风格","场景"]
kb_import /abs/path/rules/30_layout_hierarchy.md category="30_版式"   tags=["栅格","字号","层级"]
kb_import /abs/path/rules/40_color_background.md category="40_色彩"   tags=["配色","对比度","背景"]
kb_import /abs/path/rules/50_visual_elements.md  category="50_素材"   tags=["图片","图标","形状","布尔运算"]
kb_import /abs/path/rules/60_charts_motion.md    category="60_图表动效" tags=["图表","结论条","平滑切换"]
kb_import /abs/path/rules/70_capability_engineering.md category="70_工程" tags=["能力矩阵","SVG","可编辑性"]
kb_import /abs/path/rules/80_quality_audit.md    category="80_审计"   tags=["检查清单","失败码"]
kb_import /abs/path/rules/90_examples.md         category="90_示例"   tags=["few-shot","话术"]

# 常驻上下文（不走检索，直接注入）
AGENTS.md  →  工作区 AGENTS.md / DSH 上下文注入 / .dsh-mnemon Documents
decision-tables.json  →  渲染器启动时一次性读取，不由模型复述
```

重复导入同名文件执行 upsert 覆盖，不会产生重复条目；新增规则只改对应分册，版本号 +1（语义化：v4.0 → v4.1）。

---

## 1. 文件清单

| 文件 | 职责 | 主要 ID 前缀 |
|---|---|---|
| `README.md` | 入口、导入、检索路由、版本回流 | — |
| `AGENTS.md` | **常驻上下文**：10 条硬规则 + 能力开关 + 调用协议 | `HARD-` |
| `rules/00_principles.md` | 设计原则、设计思维、数值基线、反模式库 | `PRN-` `BAS-` `ANT-` |
| `rules/10_workflow.md` | S0–S8 阶段契约、Gate、DesignSpec / Plan / PageSpec、9 页流水线 | `FLW-` `GAT-` `OUT-` |
| `rules/20_scene_style.md` | 提示词槽位解析、10 类场景、8 类风格、创意度旋钮、冲突矩阵 | `SPC-` `SCN-` `STY-` `CRD-` `CNF-` |
| `rules/30_layout_hierarchy.md` | 母版栅格、页面类型、版式库、信息层级、文字字体、行动标题 | `GRD-` `PGT-` `LAY-` `HIR-` `TXT-` |
| `rules/40_color_background.md` | 色彩系统、60-30-10、WCAG、8 套色板、背景类型、深浅混用 | `COL-` `PAL-` `BGD-` |
| `rules/50_visual_elements.md` | 图片素材、图标、形状/布尔运算、创意文字、素材池 | `IMG-` `ICO-` `SHP-` `CRT-` `AST-` |
| `rules/60_charts_motion.md` | 图表选择决策树、结论条、高级图形、动画与平滑切换 | `CHT-` `ANI-` |
| `rules/70_capability_engineering.md` | **能力矩阵与防虚报闸门**、SVG/PPTX 约束、可编辑性、不静默降级 | `CAP-` `ENG-` |
| `rules/80_quality_audit.md` | 四层审计、自动/人工清单、失败码、修复顺序、回归测试集 | `AUD-` `FIX-` |
| `rules/90_examples.md` | 4 个端到端 few-shot、能力边界话术、v3 问题复盘 | `EX-` |
| `decision-tables.json` | 机器可读决策表（场景/风格/色板/字号/图表/能力/阈值/关键词） | — |
| `PPT设计知识库_v4.0.md` | 以上全部 md 的合并版，供一次性存档或整体导入 | — |

---

## 2. 统一「规则卡片」schema（写作与解析契约）

每条规则必须按以下字段书写；字段顺序固定，缺字段视为无效规则，检索命中后不得直接套用，应先报 `AUD-R01 规则块不完整`。

```text
### <ID> · <中文触发词1> / <中文触发词2>
- 定义：一句话，说明这个对象是什么（不加形容词堆砌）
- 适用场景：<场景 ID 或自然语言条件>
- 选择规则：可判定的 if→then；含具体数值/枚举/优先级
- 参数：数值、HEX、枚举、坐标；没有则写「无」
- 搭配禁忌：明确列出「不得与 X 同用」，至少 1 条
- 示例：一个可直接照抄的正例；必要时附一个反例
- 校验：可自动判定的通过条件，引用 `AUD-xx` 或 `GAT-xx`
- 能力等级：auto | semi | false（false 必须写明人工替代方案）
- 标签：逗号分隔的检索词
```

`能力等级` 是本知识库最重要的字段：

- `auto` = 可由代码稳定生成且结果不劣于手工，允许进入自动渲染队列。
- `semi` = 能生成，但**必须**满足前置条件并逐项验收；前置条件不满足时输出「待人工确认」，不得用劣质近似冒充完成。
- `false` = 硬做「全自动」只会比手工更差；禁止进入渲染队列，只输出人工清单与素材规格，并明确告知用户「这部分我建议人工做」。

---

## 3. 检索词 → 规则 ID 路由表（给 `kb_query` 用）

模型解析完提示词后，按下表拼检索词，一次只取 3–6 个块；**不要整库灌入上下文**。

| 用户提示词里出现 | 检索词（kb_query 参数） | 命中规则 |
|---|---|---|
| 汇报 / 周报 / 董事会 / 经营分析 | `工作汇报 结论先行 行动标题 页数` | `SCN-01` `HIR-02` `TXT-07` |
| 路演 / BP / 融资 / 投资人 | `融资路演 数据 说服力 页数` | `SCN-03` `CHT-01` |
| 发布会 / 科技感 / 深色 / 光效 | `科技暗色 深色背景 光扫 渐变` | `STY-02` `BGD-02` `ANI-04` `CAP-A07` |
| 答辩 / 组会 / 论文 / 学术 | `学术答辩 字号下限 来源行 图表` | `SCN-06` `TXT-02` `CHT-09` |
| 教学 / 课件 / 培训 / 学生 | `教学课件 知识点 动画 浅色` | `SCN-07` `ANI-02` |
| 中国风 / 古风 / 国潮 | `中国风 配色 字体 背景 禁忌` | `STY-04` `PAL-04` `TXT-05` |
| 可爱 / 活泼 / 年轻 / 校园 | `活泼 撞色 圆体 图标` | `STY-06` `PAL-06` |
| 极简 / 高级感 / 克制 / 留白 | `商务极简 留白 栅格 字号阶梯` | `STY-01` `GRD-02` `PRN-08` |
| 数据多 / 图表 / 仪表盘 / KPI | `图表选择 结论条 仪表盘 色序` | `CHT-01` `CHT-06` `CHT-10` |
| 配色 / 品牌色 / VI / 色号 | `配色 60-30-10 对比度 色板` | `COL-01` `COL-03` `PAL-01` |
| 背景 / 全图 / 蒙版 / 纹理 | `背景 全图式 蒙版 深浅混用` | `BGD-01` `BGD-05` `COL-08` |
| 图片 / 配图 / 实拍 / 素材 | `图片选择 相关性 版权 七项验收` | `IMG-01` `IMG-03` `AST-01` |
| 图标 / 线性 / 面性 / 图标云 | `图标 描边 风格统一` | `ICO-01` `ICO-03` |
| 布尔运算 / 镂空字 / 拆分笔画 | `布尔运算 clipPath 笔画拆分 能力` | `SHP-04` `CAP-S01` `CAP-F02` |
| 图片填充字 / 文字云 / 艺术字 | `图片填充字 创意文字 能力等级` | `CRT-02` `CRT-04` `CAP-S02` |
| 平滑 / 切换 / Morph / 动画 | `平滑切换 同名形状 动画白名单` | `ANI-05` `CAP-S03` `ANI-01` |
| 3D / 立体模型 / 场景还原 | `3D模型 场景还原 仍需手动` | `CAP-F03` `CAP-F01` |
| 可编辑 / pptx / 导出 / WPS | `可编辑性 SVG黑名单 pptxgenjs 修复` | `ENG-01` `ENG-02` `ENG-03` |
| 检查 / 验收 / 溢出 / 对齐 | `审计清单 溢出 对比度 失败码` | `AUD-01` `AUD-02` `FIX-01` |
| 字号 / 字体 / 换行 / 拥挤 | `字号阶梯 字体搭配 溢出余量` | `TXT-01` `TXT-04` `BAS-02` |
| 对齐 / 栅格 / 版式 / 分屏 | `栅格 分屏式 版式库 相邻不重复` | `GRD-01` `LAY-02` `LAY-09` |
| 页数 / 9 页 / 整册 / 一句话出稿 | `9页流水线 Plan 阶段契约` | `FLW-05` `OUT-02` |

---

## 4. 调用协议（三档上下文预算）

```text
常驻（每次会话都在，约 1.5k 字）：AGENTS.md
  → 硬规则、能力开关、S0–S8 一句话流程、禁止话术、冲突处理
按需（每次任务 3–6 块，约 3–5k 字）：kb_query 命中规则卡片
  → 由「提示词槽位 → 检索词表」决定，命中后写入 DesignSpec.rule_refs
机器读取（不进模型上下文）：decision-tables.json
  → 渲染器直接查表拿到字号/色值/坐标/图表类型/能力开关
全量（仅在重建知识库或做回归测试时）：PPT设计知识库_v4.0.md
```

标准一次调用链：

```text
用户一句提示词
  → S0 解析槽位（SPC-*）+ 冲突检测（CNF-*）
  → kb_query 取 3–6 条规则卡片 → 写入 DesignSpec.rule_refs
  → S1 场景/风格决策（查 decision-tables.json，不靠模型记忆数值）
  → S2 叙事与页序 → S3 theme token → S4 Plan（含每元素 capability_level）
  → G-CAP 防虚报闸门（false 项不得标 done）
  → S5 单页 PageSpec → S6 整册组装 → S7 审计 → S8 交付 + 回流
```

---

## 5. 版本、增量与回流（DSH 思路）

1. **规则来自被否决的案例，不来自审美直觉**：每次用户反馈（「太花」「太满」「像模板」「字看不清」）按元素归入对应分册；新的否决项追加到 `00_principles.md` 的反模式库，并注明原判词。
2. **组合契约冲突必须报错**：两条规则若互相排斥（如「极简」+「3D 模型」），不得靠加载顺序或"取后出现者"决定，必须显式报 `CNF-xx` 并向用户确认。
3. **不静默降级**：解析/渲染失败时先按 `GAT-*` 重试（上限 2 次），重试仍失败则输出失败码与待人工项，**不得悄悄换成更差的实现**（这正是 v3 最被诟病的地方）。
4. **一切可重建**：每个阶段产物落盘（DesignSpec / Plan / PageSpec / Audit / 渲染图 / 交付 pptx），会话日志可回放，返工从失败阶段继续而不是整册重来。
5. **换风格只改数据**：主题色、字体、栅格、字号统一放在 theme token（JSON），换风格不改渲染代码。
6. **upsert 语义**：同名分册重新导入覆盖；ID 不复用；`CHANGELOG` 只追加不改写。

### 变更记录

| 版本 | 变更 |
|---|---|
| v3.*（原状） | 骨架 + 审计 + 单页成稿；能力边界靠口头描述；规则多为抽象概念；提示词响应靠临场发挥 |
| v4.0 | 规则卡片化 + ID 化；阶段/输入/判断标准/输出物/检查项全量补齐；auto/semi/false 能力矩阵与防虚报闸门；9 页整册流水线；提示词槽位解析与决策表；反模式库与四层审计；机器可读 `decision-tables.json` |

---

## 6. 参考来源（本知识库的数值与规则出处）

一手规范类：
- ppt-style-guide（13 章可执行规格 + 100% 可编辑 pptx + QA 清单）：https://github.com/q3430468220-tech/ppt-style-guide
- Geek-skills-deck-studio `layout-rules.md`（CRAP、字号、配色、版式、常见问题）：https://github.com/staruhub/ClaudeSkills/blob/main/skills/Geek-skills-deck-studio/references/layout-rules.md
- ppt-master `svg_constraints.md`（SVG 导出黑名单）：https://github.com/lubancafe/agent-skills/blob/main/ppt-master/reference/svg_constraints.md
- DSH Knowledge Base 插件（分块 / FTS5 trigram / kb_query / upsert）：https://dshpluginhub.ai/plugins/dsh-knowledge-base
- DeepSeek Harness 架构解析（一切皆插件、前缀稳定、会话日志、记忆预算）：https://mp.weixin.qq.com/s?__biz=Mzg3NDIyMzI0Mw==&mid=2247492300&idx=1&sn=0600fd36c70265cdfda68178c951ea30
- dsh-mnemon 记忆插件拆解（组合契约冲突报错、Recall 预算）：https://www.jxxy.net/ai/articles/deepseek-harness-memory-plugin-2096685447850398113

方法论类：
- 《写给大家看的设计书》CRAP 四原则；金字塔原理 / SCQA / MECE / 行动标题（公开方法论梳理）：https://www.sgpjbg.com.cn/searchtag/27133981.html 、 https://docs.pingcode.com/insights/mkuljkeh0dseu079b9qldbb3
- WCAG 2.2 对比度阈值在演示文稿中的应用与实测色板：https://slidesmate.com/zh/blog/color-theory-for-presentations 、 https://xtechtools.com/learn/color-theory-101
- 图表选择决策树（按数据类型选图 + 常见误用）：https://www.data-to-viz.com/ 、 http://chartgen.ai/zh-CN/resources/blog/what-chart-should-i-use-for-my-data
- 字体、字号、授权与搭配：https://www.islide.cc/blog/762 、 https://wpsfix.com/blog/wps-slide-design
- 深浅基调与场景决策：https://www.islide.cc/blog/777
- 场景差异与页数：https://www.seo-sh.cn/post/279.html 、 https://ppt-mo-ban.cn/
- AI 生成 PPT 的失败模式与验收：https://aitest123.com/guides/ai-ppt-pitfalls-guide 、 https://pptgo.cn/article/ai-auto-layout-review 、 https://pptgo.cn/article/ai-ppt-wps-powerpoint-compatibility
- PowerPoint 平滑（Morph）同名形状匹配规则：https://wisechecker.com/powerpoint-morph-transition-match-objects-same-name

> 合规提醒：所有参考 deck / 模板 / 图片素材只提取「规格数值」，不入库成品；字体仅使用系统自带或开源可商用字体；图片须记录来源与商用授权边界。
