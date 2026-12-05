# 图片元素专项知识库增补（DSH PPT 插件 / Visual Asset KB v1.0）

> 检索日期：2026-12-04　|　性质：`dsh-ppt-plugin-expert-mindset-blueprint.md` 的**增量知识条目**，不改动原文
> 目标：把「图片搭配、审美判断、场景适配」从经验描述变成插件可查询、可判定、可回灌的规则与知识卡

---

## 0. 使用约定：这份增补怎么并入既有知识库

### 0.1 编号隔离（防止与蓝图撞号）

| 前缀 | 含义 | 数量 | 与既有编号的关系 |
|---|---|---|---|
| `V01`–`V28` | 本轮新增来源 | 28 | 独立前缀；蓝图 S01–S38 保持原样，引用时写作 `[S03][V13]` |
| `BG-01`–`BG-07` | 背景类型知识卡 | 7 | 新增维度，写入 `style.yaml.bg_type` |
| `IM-01`–`IM-05` | 展示素材知识卡 | 5 | **一一对应**蓝图 `visual_role` 五分法，不新增取值 |
| `PT-01`–`PT-12` | 背景排版模式卡 | 12 | 新增维度，写入 `assets.yaml.layout_pattern` |
| `IMG-H01`–`IMG-H14` | 条件化启发式卡 | 14 | 沿用蓝图 §2.3 `H-IMG-007` 的字段 schema |
| `IMG-A01`–`IMG-A15` | 图片专项反模式 | 15 | 与蓝图 §6 的 15 条通用反模式并列，不覆盖 |

合并方式：**按 ID 前缀整块并入黄色知识库**，不做摘要式改写。摘要会丢掉 `unless` 与 `counter_example`，而这两项正是判断力的载体。

### 0.2 沿用既有契约，不另起一套

- 决策顺序仍为 **L0 合规可读 → L1 信息结构 → L2 视觉秩序 → L3 叙事节奏 → L4 风格创意**（蓝图 §2.2）。本增补的所有审美判断都在 L0/L1 通过之后才生效。
- 约束分级仍为 **HARD_GATE / SOFT_GATE / WAIVER**（蓝图 §2.6）。**本文件出现的一切数值（蒙版透明度、渐变角度、分屏比例、评分权重、留白率）默认都是 SOFT 起点值，不得阻断生成**；只有 §8.1 的五类可计算项属于 HARD。
- 真实图片许可仍为**六字段硬闸**：`source / license / author / attribution_required / retrieved_at / original_url`（蓝图 §1.2③、§4 S6）。
- 结构性信息仍由 `diagram_engine` 自绘矢量承担，不进图片检索池（蓝图 §3 M6）。
- 用户未提供素材时**默认主动检索**，不等用户下指令（蓝图 §4 S6 子流水线 A）。

### 0.3 硬规则入库闸门（继承蓝图 §2.3，此处收紧为图片专用）

任何形如「必须 / 禁止 / 不超过 N」的图片规则，入库前必须能填满：

```
id / condition / tendency / because / unless(≥1) / alternatives(≥1) /
counter_example / source_refs / confidence / evidence_level / last_validated
```

写不出 `because`（机理）或找不到 `unless`（边界）的，标记 `deprecated_hard_rule`，仅作为反例留存。**§3 各卡的 `params` 一律标注 `[SOFT]`，其作用是为生成器提供起点，不是验收阈值**——验收只认 §8 的可计算项。

### 0.4 来源分级

沿用蓝图口径：**A** = 同行评议论文 / 标准 / 官方技术文档；**B** = 有署名的方法论文章、开源工程文档、厂商官方文档；**C** = 教程、社区解读、二手汇编。**C 级与 B/C 级中文资料里的效果量数字一律只取方向性结论，不写成插件指标，并注明「以原始文献为准」**。完整清单见附录 A。

---

## 1. 资料综述：本轮新增的核心观点、判断依据与可迁移原则

### 1.1 图片不是「填充物」，而是有认知代价的元素

| 核心观点 | 判断依据 | 可迁移原则（可直接写卡） |
|---|---|---|
| 图形分 instructive / seductive / decorative 三类：只有**教学性**图形提升学习，诱惑性图形损害学习，装饰性图形基本不改变学习但提升"喜欢"评分 | Levin 图形分类与 Mayer 实验体系；Rey (2012) 对 39 个实验效应的元分析（保持成绩小到中等、迁移成绩中等）；Mayer (2008) 连贯原则在 13/14 组实验中支持精简版本 [V01] | `visual_role=decoration` **默认关闭**；教学/解释/数据页一律禁用装饰图；"用户觉得好看"与"内容被理解"是两个独立指标，不得互相代理 [V01][V25] |
| 伤害有边界条件：新手、低工作记忆容量者受害最大；诱惑性材料**紧邻**核心解释时伤害最大；高感知显著性（动画、音乐、大面积装饰）伤害最大；高先验知识者可能不受害甚至受益 | Sanchez & Wiley (2006)、Harp & Mayer、专长反转效应，经 Learning Design Wiki 汇总 [V01] | 背景强度按**受众专业度**反向调节；装饰只允许出现在封面、章节页、结尾页等「不与论证竞争」的页角色上，不得插在论证链中间 [V01] |
| 图片与文字存在双通道竞争；每个元素都在向工作记忆"收租" | Mayer 连贯/冗余原则 [S01][V01] | 页内图片数量由 `page_role` 与 `assertion` 决定，**不设"每页必配图"**；一页一主版式 [V09] |

### 1.2 背景类型：观感来自「层次」而非「装饰量」

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 纯色最稳、渐变多一层、图片冲击最强但可读性风险最高；三类各有场合，不存在唯一最优 | WPS 三类背景场合对照；6k6k 六大制作法 [V14][V15] | 用 `page_role → 背景强度预算` 推导 `bg_type`（§5.3），不是让用户挑模板 |
| 微妙渐变优于明显渐变：光圈位置差 ≥30%、亮度差 ≤15%、2–3 个光圈、45°/135° 线性最自然；**缩略图视图下"感觉有层次但看不出渐变"即合格** | KeyNote 演示背景设计参数与自检法 [V13] | 把「缩略图测试」写成可执行的 S8 检查点：把页面缩到 25% 判断层次是否仍在、装饰是否抢眼 [V13] |
| 几何/纹样背景应低透明度（20–40%）、同色系不同深浅、保持规律性与留白；纹理越淡越好，装饰集中在边缘 | pptwiki 几何背景方法、WPS 挑选三标准 [V15][V14] | `BG-03/04/05` 共用一条硬判据：**主体文字区域内的背景局部方差必须低于阈值**，否则降为纯色 [V14][S03] |
| 全篇背景统一在母版设置；靠**深浅变化**形成节奏，而不是每页换风格；封面可更重、内容页保持浅 | WPS 母版与节奏建议 [V14] | 跨页一致性由 `style.yaml.bg_family` + `page_role` 的明度偏移生成，不允许逐页随机换背景图 [V14][S29] |
| 磨砂/玻璃/噪点等「材质」本质是低对比纹理 + 半透明面板；玻璃面板 `fill-opacity 0.6–0.8` + 细亮描边 | ppt-master D 段 #42、F 段 #57–61 [V09] | 材质层只承担氛围，**文字与数据必须落在原生矢量层**；玻璃面板不得承载长文案 [V09] |

### 1.3 图片作背景：可读性是可计算的，不是靠感觉

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 全幅图直接压字几乎必然失败；四类解法：纯色蒙版、透明渐变蒙版、文字底板、利用图片天然暗部/留白 | PPT世界全图型三法、pptx.gallery、ppt-master C 段 [V16][V12][V09] | `PT-01…PT-04` 分别封装四类解法；**先算对比度，再选蒙版**，不许先定蒙版再祈祷文字看得清 [S03] |
| 各来源给出的蒙版不透明度区间不一致（20–40% / 40–60% / 50–70%），差异来自**底图亮度与文字颜色**，不是流派之争 | WPS 20–40% [V14]；SlideGenius / pptx.gallery 40–60% [V11][V12]；KeyNote 50–70% [V13] | **不要取平均写成标准值**。写成映射：`底图亮度 × 文字色 → 蒙版起点值`，最终以 WCAG 4.5:1 / 3:1 计算结果为准（HARD），区间只是起点（SOFT）。详见 §3.1 `BG-06.mask_policy` |
| 全图背景选图四条件：≥1920×1080、构图简洁有大面积一致色调、主题相关、授权清晰；常见失败是低分辨率拉伸、浅图上白字无蒙版、图压字、通用图库陈词滥调 | pptx.gallery 常见错误表、6k6k「意在画先」 [V12][V20] | 把四条转成 `hard_filters`；「山峰=增长」「握手=合作」列入 `banned_cliché` 词典 [V21] |
| 复制同一张图、两次引用、一处全览一处局部放大，即可做放大镜/细节强调，**无需新素材** | ppt-master #62 同图双引用 + clipPath [V09]；太平洋科技"保留完整原图备份" [V17] | `PT-05` 默认用非破坏性裁剪；裁剪元数据存归一化焦点 `(0–1, 0–1)` 而非固定矩形，便于同一原图服务多个比例 [V06] |
| 自动裁剪要有**成文的内容策略**：信号必须与主体匹配（中心先验 / 熵 / 人脸 / 显著性 / 人工焦点），并为「无检测、多主体竞争、主体贴边」定义显式回退 | Transloadit 自动裁剪指南 [V06]；Shen et al. MM 2014 的边界简单性与内容保留模型 [V07]；opt-img 智能裁剪 [V08] | 裁剪失败**不得落到任意坐标**；每个目标位定义 `ratio / coverage / safe_area / resolution_floor / upscale_allowed` 契约（§7.3）[V06][V07] |

### 1.4 图文匹配：语义对齐靠「锚点」，不靠关键词标签

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 关键词标签匹配造成典型错位：页面讲"营收增长"→ 系统配"山峰"图，视觉尚可但语义断裂 | 向量检索优化 AI PPT 素材匹配 [V21] | 建立 `banned_cliché` 与 `entity_coverage` 检查：候选图必须覆盖断言中的可验证实体，隐喻图只能落到 `visual_role=metaphor` [V21] |
| **先用 VLM/LLM 给页面生成高质量断言式标题，再以该标题做向量检索，效果优于直接用多模态编码整个页面**；检索以单页子块保精度、回溯父块保上下文 | cn486 工程实测解读 [V21]；LangChain 多模态 RAG 的「图像摘要 + 多向量检索」权衡 [V22]；父子分块与 dense+BM25+RRF 混合召回方向 [V22] | 检索 query 的**主锚点是 `assertion`，不是页面全文、不是话题词**；保留 `parent_section` 字段供跨页一致性判断 [V21][V22][S02] |
| CLIP 类语义检索懂相关性不懂逻辑；二次硬过滤（分辨率、留白区、主体完整、许可、朝向）不可省略 | 蓝图 [S33][S15]；本轮裁剪工程 [V06] | 沿用三级检索：关键词召回 → 语义重排 → 硬约束过滤；**语义相似度不得当作语义正确性**[S33][V06] |

### 1.5 情绪与色彩：有统计规律，但**不能交给 embedding 单独判断**

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 色彩—情绪关联存在较强跨文化共性：亮度↔正性评价、红↔活跃/强、蓝绿白↔好/平静、黑灰↔坏/被动；饱和度(chroma)↔激活度、明度(lightness)↔力度为两个主因子 | Adams & Osgood 23 文化研究 [V02]；Jonauskaite 31 国 7393 人、年龄组关联模式相似度 .97 [V03]；Front Psychol 2019 综述表（Wexner 1954 / Kaya & Epps 2004 / Gao 2007）[V04] | 情绪→视觉的映射写成**可查表**（§4.5），优先作用于 `dominant_color / lightness / saturation / contrast / composition`，而不是直接拿情绪词去搜图 [V02][V03][V04] |
| 但权重有文化差异（意大利/中国香港更重饱和度，日本/中国台湾/瑞典/西班牙更重色相），且年龄带来细微差异 | Gao 2007 经 [V04] 汇总；[V03] | **情绪映射表全部标 SOFT + WAIVER**：受众地区/品牌 VI/行业惯例可覆盖，覆盖须写 `design_rationale` [V04][S27][蓝图的防僵化机制] |
| CLIP 零样本识别抽象画情绪的准确率仅略高于随机（最好约 29%、最差约 12%），且对 prompt 措辞高度敏感；EmoGen (CVPR 2024) 明确指出 CLIP 空间不能很好刻画情感与图像的关系，需另建情感空间 | eScholarship CLIP 色彩—情绪认知合理性研究 [V05]；EmoGen 论文中文解读 [V05] | **红线**：`mood` 只作为 query 修饰词与事后视觉特征过滤条件，**不得作为 embedding 检索的主判据，不得声称"已按情绪选图"**。见 `IMG-H08` [V05] |
| 工程上可行的替代是「情绪→视觉元素词典」：颜色词 + 人物动作 + 场景构图 + 风格修饰，人工分级主词/修饰词 | CSDN 情绪—关键词映射词典（C 级工程实践）[V27] | 词典只用于扩展 query（§4.4），不用于验收打分；每个映射标 `evidence_level: C` [V27] |

### 1.6 反馈：相对比较稳定，绝对打分不稳定

| 核心观点 | 判断依据 | 可迁移原则 |
|---|---|---|
| 同一人对同一图今天打 7 分明天打 5 分；「A 比 B 好」比「这张值几分」稳定得多；成对比较经 Bradley-Terry / Elo 汇成全局排序 | Pick-a-Pic / PickScore 中文解读（85 万余图、百万级成对投票）[V25]；RLHF/DPO 惯例 [V25] | 反馈 UI **默认成对 A/B**，禁用「给这张图打 1–10 分」；插件内部存相对属性权重，不存绝对美学分 [V25] |
| 主动学习可用「这两张哪张更自然？」式的 pairwise 查询，用户只需局部判断，单次成本低 | Qian et al., IEEE TIP，多相对属性 + 人在回路主动排序 [V23] | 只挑**信息量最大的 pair**（分数接近、角色不同）发问，减少打扰；见 §9.3 [V23] |
| 「哪张更好看？」是欠定问题：有人看精致度、有人看还原度；复杂目标应拆成独立信号；须记录每个分数背后的判断数、一致率与置信度，超时不得静默变成弱偏好 | HuggingFace / Rapidata 在线人类偏好工程总结 [V24] | 每次 A/B 必须**写明主判据**（如"哪张更支撑『交付周期缩短』这个断言"）；`feedback_log` 强制带 `criterion / judgment_count / agreement / confidence` [V24] |
| 每轮给 4 个候选让用户选最接近的一个，用选择驱动下一批，是已验证的偏好迭代形态 | Google PASTA 与 Midjourney 交互形态（C 级二手报道，数字不引用）[V26] | 高 stakes 或低置信度时给 3–4 个**互斥**候选（不是同一方案换配色）；选择即标注 [V26][蓝图 §2.4] |

---

## 2. 图片元素分类本体（Taxonomy）

### 2.1 三维坐标：任何一张图先被这三个字段定位

```yaml
image_position:
  carrier: background        # background | inline | overlay | texture | diagram
  visual_role: evidence      # evidence | mood | metaphor | structure | decoration  ← 沿用蓝图，不新增取值
  page_role: content         # cover | section | content | data | transition | closing
```

**判定顺序**：`page_role`（先定这页在叙事中的位置）→ `visual_role`（再定图在论证中的职责）→ `carrier`（最后定它落在哪里）。**反过来从"这页放什么图好看"开始，就是蓝图反模式 #2 的具体表现**。

`IM-04 (structure)` 由 `diagram_engine` 供给，**不进入 `image_retriever` 的候选集**；`IM-05 (decoration)` 默认 `enabled: false` [V01]。

### 2.2 背景类型 `bg_type`

| ID | 名称 | 载体 | 典型 `page_role` | 默认 `visual_role` |
|---|---|---|---|---|
| `BG-01` | 纯色底 | background | content / data / closing | none 或 mood |
| `BG-02` | 渐变配色底 | background | cover / section / transition | mood |
| `BG-03` | 多边形 / 几何纹样 | texture | cover / section / content | mood |
| `BG-04` | 图标 / 图案纹样 | texture | section / content | mood |
| `BG-05` | 磨砂 / 玻璃 / 材质噪点 | texture | cover / content / data | mood |
| `BG-06` | 图片底 | background | cover / section / transition / closing | evidence 或 mood |
| `BG-07` | 复合底（底图 + 渐变 + 矢量叠加） | background + texture | cover / data / transition | 由主元素决定 |

### 2.3 展示素材 `visual_role`

| ID | 对应 `visual_role` | 供给方 | 是否需许可六字段 | 默认开关 |
|---|---|---|---|---|
| `IM-01` | `evidence` | `image_retriever` / 用户素材 | **是（HARD）** | 开（仅当断言含可验证现实对象） |
| `IM-02` | `mood` | 素材背景池 / 图库 | 是 | 开（仅封面/章节/过渡/结尾） |
| `IM-03` | `metaphor` | 素材背景池 / 抽象图 | 是 | 开（仅当抽象概念且经 `unless` 校验） |
| `IM-04` | `structure` | **`diagram_engine` 自绘矢量** | 否（自产） | 关系标签自动触发 |
| `IM-05` | `decoration` | 素材背景池 | 是 | **关** [V01] |

### 2.4 排版模式 `layout_pattern`（用户要求的四类全部覆盖）

| ID | 族 | 名称 | 关键约束 |
|---|---|---|---|
| `PT-01` | 全图式 | 纯色 / 均匀蒙版 | 对比度先算后定透明度 [S03] |
| `PT-02` | 全图式 | 透明渐变蒙版（方向可计算） | 文字侧不透明 → 主体侧透明 [V09][V16] |
| `PT-03` | 全图式 | 模糊 / 双色调 / 暗角 / 色调重定级 | 滤镜优先烘进源图，避免导出失真 [V09] |
| `PT-04` | 全图式 | 寻找留白（天然安全区） | 文字落在图片天然暗部或负空间 [V12][V20] |
| `PT-05` | 全图式 | 复制 + 裁剪（同图双引用 / 局部放大） | 非破坏性，保留原图 [V09][V17][V06] |
| `PT-06` | 全图式 | 素材背景池调用 | 池内已验证素材优先，跨页复用 [V14][S36] |
| `PT-07` | 分屏式 | 二等分（50/50） | 细分割线，两侧等权 [V09][V17] |
| `PT-08` | 分屏式 | 多等分（2×2 / 3×3 / 小多图 3–6） | 同构容器 + 同构图注，结构相同本身即信息 [V09][V18] |
| `PT-09` | 分屏式 | 多不等分（3:7 / 主图 50–70% / 主辅 ≥3:1） | 大小梯度要明显，差异过细等于没分级 [V17][V19] |
| `PT-10` | 分屏式 | 跨屏 / 跨页连续（长图语义切分、出血出画） | 按空白带切分，禁止固定高度硬切 [V15][V28] |
| `PT-11` | 场景还原式 | 图作画布 + 原生矢量信息层 | 中文/数字/可编辑信息一律不烘进图 [V09] |
| `PT-12` | 其他 | 异形容器 / 图片墙 / 条带 / 负空间主导 / 纹理洗 / 水印 | 每页只能有一个主版式，其余为修饰层 [V09] |

---

## 3. 逐类知识条目（七维卡，可直接解析入库）

> 每张卡固定七维：`purpose` 使用目的 / `pairing` 搭配原则 / `scenes` 适用场景 / `effect` 观感影响 / `choose_when` 选择依据 / `layout_rules` 排版规则 / `feedback_hook` 用户反馈方式。
> 另附 `params`（SOFT 起点值）、`gate`、`unless`、`source_refs`。`feedback_hook` 取值必须来自 §9.1 受控词表。

### 3.1 背景类型 BG-01…BG-07

```yaml
knowledge_cards:
  - id: BG-01
    name: 纯色底
    purpose: "把注意力预算全部让给文字与数据，提供最稳定的对比度基线"
    pairing: "品牌主色定色相、只调明度；浅底用亮度约90%、深底约15%，色相不变 [V13]；强调色只占约10% [S27]"
    scenes: ["内容页", "数据页", "阅读型报告", "黑白打印", "高密度仪表盘"]
    effect: "观感克制、专业、投影不易发灰；信息密度上限最高；连续多页会产生单调感，需靠章节页释放"
    choose_when: "page_role in [content, data] 或 medium in [print, projector_bright] 或 断言含数字/表格/长文案"
    layout_rules: ["文字与背景对比度 ≥4.5:1（大文本 ≥3:1），为唯一 HARD 项 [S03]", "装饰只允许落在页边 10% 带内，不进入版心 [V14]", "整套统一一个 bg_family，靠明度偏移做章节节奏 [V14]"]
    feedback_hook: "SLIDER(明度深浅) / BATCH_TOGGLE(整套偏冷或偏暖)"
    params: {lightness_light: 0.90, lightness_dark: 0.15, decoration_band_pct: 10}
    gate: "SOFT（除对比度外）"
    unless: "品牌发布会封面 / 需要建立第一印象的场景 → 可提升 L4 优先级改用 BG-06，须写 design_rationale"
    source_refs: [V13, V14, S03, S27]

  - id: BG-02
    name: 渐变配色底
    purpose: "在不引入图形噪声的前提下增加一层空间深度，暗示行业气质"
    pairing: "相邻色系、2–3 个光圈、线性 45° 或 135°；光圈位置差 ≥30%、亮度差 ≤15% [V13]；全篇渐变方向统一 [V14]；颜色数 ≤3 [V15]"
    scenes: ["封面", "章节页", "过渡页", "科技/SaaS/AI", "金融法律", "高端品牌提案"]
    effect: "比纯色更有层次与方向感；过强则显廉价并产生色带，压低文字对比度"
    choose_when: "page_role in [cover, section, transition] 且 无强 VI 图片素材 且 需要比纯色更强的开场"
    layout_rules: ["缩略图 25% 自检：能感到层次但看不出渐变即合格 [V13]", "渐变终点与文字区之间加纯色安全垫或局部 scrim [S03]", "同一 deck 禁止一页横一页竖 [V14]"]
    feedback_hook: "AB_PAIR(纯色 vs 渐变，判据=开场气质) / SLIDER(渐变强度)"
    params: {stops: 3, min_stop_gap_pct: 30, max_lightness_delta_pct: 15, angle_deg: [45, 135]}
    gate: "SOFT"
    unless: "浅色渐变上放浅色文字且无法通过对比度计算 → 回退 BG-01；打印/无障碍敏感场合用纯色 [V11]"
    source_refs: [V13, V14, V15, V11, S03]

  - id: BG-03
    name: 多边形 / 几何纹样底
    purpose: "用规则形状暗示逻辑性、系统性与技术感，替代找不到合适照片时的空洞背景"
    pairing: "同一色系不同深浅、透明度 20–40%、无轮廓；保持规律性与留白 [V15]；可用等距网格/六边形/流体形状 [V15]"
    scenes: ["科技", "数据", "架构说明", "咨询", "章节页"]
    effect: "理性、现代、克制；规律性强时会形成轻微摩尔纹或视线牵引，密集时与文字争夺注意力"
    choose_when: "industry in [tech, data, consulting] 且 断言为结构性/系统性 且 无合规真实图"
    layout_rules: ["版心区域局部方差须低于 style.yaml.texture_threshold，超标即降为 BG-01 [V14]", "形状不跨过文字基线，不与 eye_path 交叉 [S29]", "与图表同页时共用同一栅格与线宽 [S29]"]
    feedback_hook: "SLIDER(纹理可见度) / LOCAL_RESWAP(只换背景不换版式)"
    params: {shape_opacity: [0.20, 0.40], max_cover_pct: 35}
    gate: "SOFT"
    unless: "人文/文学/教育叙事主题 → 改 BG-05 纸质材质；品牌 VI 已规定底纹 → 以 VI 为准"
    source_refs: [V15, V14, S29, S24]

  - id: BG-04
    name: 图标 / 图案纹样底
    purpose: "用低对比重复图案建立行业识别与跨页家族感"
    pairing: "整套同族图标（线宽/圆角/栅格/填充一致）[S26]；仅作底纹，不承担信息；抽象概念不得硬配图标 [S26]"
    scenes: ["章节页", "目录页", "培训课件", "行业符号明确的场景"]
    effect: "亲切、有节奏；图案语义过强时会被误读为内容元素，反而制造干扰"
    choose_when: "有明确行业符号体系 且 图案可被识别为装饰 且 page_role 不与论证竞争"
    layout_rules: ["图标必须 icon + 语义去重，禁止把『赋能/生态/闭环』做成图标 [S26]", "重复单元尺寸不小于页宽的 4%，避免噪点化", "文字区 100% 无图案覆盖 [V14]"]
    feedback_hook: "KEEP_REJECT(纹样是否干扰) / BATCH_TOGGLE(整套纹样开关)"
    params: {icon_opacity: [0.06, 0.15], min_tile_pct: 4}
    gate: "SOFT"
    unless: "受众为专家且内容密度高 → 默认关闭；图案含商标/受版权保护图形 → 直接拒绝"
    source_refs: [S26, V14, V01]

  - id: BG-05
    name: 磨砂 / 玻璃 / 材质噪点底
    purpose: "制造景深与触感，把背景与前景信息层在空间上分开"
    pairing: "低对比纹理 + 半透明面板；玻璃面板 fill-opacity 0.6–0.8 + 细亮描边 [V09]；纸质配人文、布纹配家居零售、科技网格配数据 [V13]"
    scenes: ["产品发布", "仪表盘", "教育人文", "高端零售", "数据页的前景卡片"]
    effect: "精致、现代、有层次；过度使用会让画面发灰、降低正文对比度，滤镜在 PPT 导出时易失真"
    choose_when: "需要在同一页叠加信息卡片/KPI 且 期望『浮在场景之上』的观感"
    layout_rules: ["模糊/双色调滤镜优先烘进源图，运行时 SVG 滤镜导出支持不一致 [V09]", "玻璃面板不得承载长文案与精确数字 [V09 I 段]", "面板与背景之间仍需满足 4.5:1 [S03]"]
    feedback_hook: "SLIDER(磨砂强度) / AB_PAIR(玻璃面板 vs 实色卡片，判据=数字可读性)"
    params: {panel_fill_opacity: [0.60, 0.80], stroke_pt: 1, blur_radius_px: 12}
    gate: "SOFT"
    unless: "黑白打印 / 无障碍敏感 / 低性能渲染环境 → 回退 BG-01 实色卡片 [V11]"
    source_refs: [V09, V13, V14, S03]

  - id: BG-06
    name: 图片底
    purpose: "建立沉浸感、现场感与情绪峰值，让观众先『在场』再『听讲』"
    pairing: "选图四条件：≥1920×1080、构图简洁有大面积一致色调、主题相关、授权清晰 [V12][V20]；整套背景图同色系 [V14]；图片主色可反向用于标题/图标取色 [V20]"
    scenes: ["封面", "章节页", "过渡页", "结尾页", "故事/说服型演示", "场景还原页"]
    effect: "冲击力强、记忆峰值高；代价是可用文字面积与信息密度上限显著下降，连续使用 >3 页会钝化且观众疲劳"
    choose_when: "page_role in [cover, section, transition, closing] 或 L3 叙事需要视觉峰值；且 存在合规、有留白区、主题相关的图"
    layout_rules: ["先按 mask_policy 计算对比度再定蒙版（见下）", "必须声明 text_safe_area 并做几何预检 [S28]", "每页只承载一个断言 + 一行支撑文字 [V12]", "人物视线方向朝向文字区或远离文字区，不得背对造成视线拉扯 [S28]"]
    feedback_hook: "AB_PAIR(两张候选底图，判据=是否支撑本页断言) / LOCAL_RESWAP(只换图) / SLIDER(图片存在感)"
    params:
      mask_policy:
        note: "以下为 SOFT 起点值，最终以 WCAG 计算为准；三个来源区间差异源于底图亮度与文字色，不是分歧"
        dark_image_light_text: 0.20   # 本身暗底 → 20–40% [V14]
        mid_image_white_text: 0.50    # 中等底 + 白字 → 40–60% [V11][V12]
        bright_image_light_text: 0.60 # 亮底 + 浅字 → 50–70% [V13]
        gradient_two_stop: [0.90, 0.0] # 文字侧 → 主体侧 [V09]
        bottom_text_band_pct: 30       # 底部文字带 [V12]
        side_panel_pct: 33             # 侧栏约 1/3 [V09][V12]
      min_width_px: 1920
    gate: "对比度与许可为 HARD；透明度/构图为 SOFT"
    unless: "找不到合规、有留白、主题相关的图 → 沿降级链回退 BG-02/BG-03 并写 downgrade_reason；断言为可验证现实对象时禁用生成式插图冒充现场 [H-IMG-007]"
    source_refs: [V11, V12, V13, V14, V16, V20, S03, S28]

  - id: BG-07
    name: 复合底（图片 + 渐变 + 原生矢量叠加）
    purpose: "兼顾氛围与信息：图片给场景，矢量层给可编辑、数值准确、可本地化的内容"
    pairing: "遵循 two-layer 原则：图片承载氛围/世界构建/情绪，原生 SVG 承载信息/数据/中文/可编辑文本 [V09]；与 PT-11、BG-05 组合使用"
    scenes: ["数据叙事页", "运营看板", "工程/产线讲解", "架构示意", "培训中的实操场景"]
    effect: "信息量与感染力同时较高；若把文字、数字、图例烘进位图，则不可编辑、不可改色、中文易错，返工成本陡增"
    choose_when: "页面既需要真实场景又需要承载 ≥1 个可编辑信息块（KPI / 标注 / 流程节点 / 图表）"
    layout_rules: ["一页一个主版式，B/C/F/G 族只作修饰层叠加，不叠多个主版式 [V09 H/I]", "长文案、数据点、数字标签、中文一律在矢量层 [V09 I 段]", "图片作为参考图时必须标注『示意/参考』，不得当作证据 [V09 #43]"]
    feedback_hook: "LOCAL_RESWAP(只换场景层) / AB_PAIR(信息层密度) / FREE_TEXT(须蒸馏成 because+unless 才入库)"
    params: {max_overlay_cards: 4, max_primary_layouts: 1}
    gate: "SOFT（可编辑性为 HARD）"
    unless: "受众只需一个数字 → 用大数字 + BG-01，不必上复合底；导出链路不支持 SVG 滤镜时把效果烘进源图"
    source_refs: [V09, V06, S16, S17]
```

### 3.2 展示素材 IM-01…IM-05

```yaml
knowledge_cards:
  - id: IM-01
    name: 证据型素材（对应 visual_role=evidence）
    purpose: "证明断言指向的现实对象确实存在或确实发生，把『说法』变成『可核对的事实』"
    pairing: "真实照片/现场截图/用户素材优先；图注必须含来源与时间；禁用生成式插图、禁用无关氛围图 [H-IMG-007]"
    scenes: ["产线已投产", "门店实景", "产品实拍", "活动现场", "前后对比", "合规材料"]
    effect: "显著提升可信度；一旦被识破为合成图或摆拍通用图库图，可信度损失远大于无图"
    choose_when: "assertion 含可验证实体（地点/设备/人物/产品/事件）且 用户未提供素材时，自动触发检索"
    layout_rules: ["许可六字段齐全，缺一即阻断落库与导出 [S18][S36]", "不得用 AI 生成图、不得编造 URL、不得补造 retrieved_at [蓝图反模式 #3]", "图注含 source + date；若为示意须显式标注『示意』", "与文字同页时满足空间临近原则 [S01]"]
    feedback_hook: "KEEP_REJECT(是否真实可信) / LOCAL_RESWAP(只换这张证据图) / CAPTION_EDIT(改图注即改语义锚点)"
    params: {min_width_px: 1920, require_caption: true}
    gate: "HARD（许可与真实性）"
    unless: "主题为虚构/未来概念/抽象隐喻 → 转 IM-03；存在肖像权或商标风险且无法核实 → 降级为自绘矢量"
    source_refs: [S18, S28, S36, S22, V12]

  - id: IM-02
    name: 氛围型素材（visual_role=mood）
    purpose: "建立情绪基调与行业气质，为叙事节奏制造峰值与释放"
    pairing: "整套图同色系/同影调 [V14][S28]；只出现在不与论证竞争的页角色；优先从素材背景池复用已验证图 [V14]"
    scenes: ["封面", "章节过渡", "结尾", "故事型 Keynote", "品牌发布"]
    effect: "沉浸、有记忆点；放在论证页中间会变成 seductive detail，提升『喜欢』却损害理解 [V01]"
    choose_when: "page_role in [cover, section, transition, closing] 且 需要情绪峰值 且 背景强度预算允许"
    layout_rules: ["内容页默认不启用氛围图 [V01]", "连续氛围页 ≤3，之后必须回到浅底内容页释放 [V14]", "整套背景 dominant_color 距离须在 style.yaml.tone_tolerance 内 [V20]"]
    feedback_hook: "AB_PAIR(判据=气质是否贴合受众) / SLIDER(图片存在感) / BATCH_TOGGLE(整套色调)"
    params: {max_consecutive_pages: 3, tone_tolerance_deltaE: 12}
    gate: "SOFT"
    unless: "教学/考试/合规培训材料 → 关闭；黑白打印 → 灰度校验后决定是否保留 [S03]"
    source_refs: [V01, V11, V12, V14, V20]

  - id: IM-03
    name: 隐喻型素材（visual_role=metaphor）
    purpose: "让抽象概念可感知，用类比降低理解门槛"
    pairing: "必须先写出『本体 → 喻体 → 共享属性』三元组；共享属性写不出即弃用；禁用陈词隐喻 [V21]"
    scenes: ["战略", "转型", "生态", "增长叙事", "面向大众/学生的教学"]
    effect: "易懂、有画面感；隐喻跨行业/跨文化易误读，且最容易被 CLIP 语义相似度『看起来相关』地选错"
    choose_when: "assertion 为抽象概念且 受众非该领域专家 且 三元组可显式写出"
    layout_rules: ["把『山峰=增长』『握手=合作』『拼图=协同』列入 banned_cliché，命中即降权 [V21]", "隐喻图不得承担证据职责，与 IM-01 同页时必须视觉分层", "输出 rationale 时必须写明共享属性，供评审质疑 [蓝图 §2.4]"]
    feedback_hook: "AB_PAIR(判据=隐喻是否一眼读懂) / CAPTION_EDIT(修正本体喻体) / KEEP_REJECT"
    params: {require_mapping_triple: true, max_per_deck: 2}
    gate: "SOFT"
    unless: "受众为专家或高 stakes 决策 → 改用结构化图或大数字；跨文化场合须做误读复核 [V04]"
    source_refs: [V21, V01, S26, S34]

  - id: IM-04
    name: 结构型素材（visual_role=structure）
    purpose: "表达流程/架构/层级/因果/时间等关系，保证可编辑、可换色、无损缩放"
    pairing: "由 diagram_engine 用 Mermaid/Graphviz → SVG → PPT 原生形状生成，**不进图片检索池** [S16][S17][S38]"
    scenes: ["流程", "系统架构", "组织层级", "因果链", "时间线", "思维导图"]
    effect: "信息准确、可编辑；用位图替代会让文字不可改、放大失真，且与整套配色脱节"
    choose_when: "relation in [flow, architecture, hierarchy, causality, time, comparison, composition] 时自动触发，无需用户说『画个图』"
    layout_rules: ["关系标签先于图形类型输出，禁止默认柱状图/默认流程图 [S04]", "节点与连线用原生形状；中文标签在矢量层 [V09]", "生成图只作氛围底，不得当作结构证据 [V09 #43/#44]"]
    feedback_hook: "LOCAL_RESWAP(只换图形类型) / AB_PAIR(判据=关系是否被准确表达)"
    params: {output: "pptx_native_shapes", editable: true}
    gate: "HARD（可编辑性）"
    unless: "页面只有一个数值结论 → 大数字更省注意预算；手绘风格品牌可豁免矢量要求但须写理由"
    source_refs: [S16, S17, S38, S04, V09]

  - id: IM-05
    name: 装饰型素材（visual_role=decoration）
    purpose: "仅在无信息竞争的页面提供视觉调味，不承担任何论证职责"
    pairing: "默认 enabled=false；只允许低对比、边缘位置、小面积 [V01][V14]"
    scenes: ["封面角落", "章节页边缘", "结尾页", "趣味开场"]
    effect: "提升『喜欢』评分但不提升理解；紧邻核心解释时反而损害迁移成绩 [V01]"
    choose_when: "仅当 page_role in [cover, transition, closing] 且 用户显式开启或品牌规范明确要求"
    layout_rules: ["教学/解释/数据页一律禁用 [V01]", "不得插在论证链相邻两页之间 [V01]", "不得计入『每页素材完成度』指标，避免插件为凑数而加图"]
    feedback_hook: "BATCH_TOGGLE(整套装饰开关) / KEEP_REJECT"
    params: {enabled_by_default: false, max_cover_pct: 8}
    gate: "SOFT（默认关闭为行为约定，不阻断）"
    unless: "用户明确要求『活泼一点』且受众为大众/学生 → 可开启并写 design_rationale"
    source_refs: [V01, V14, V09, S01]
```

### 3.3 背景排版模式 PT-01…PT-12

```yaml
knowledge_cards:
  - id: PT-01
    name: 全图式·均匀纯色蒙版
    purpose: "压低整张图的视觉噪声，为任意位置的文字提供稳定底色"
    pairing: "深色图配浅字、浅色图配深字 [V14]；蒙版颜色取品牌主色或黑/白，避免引入第四种颜色"
    scenes: ["封面", "情绪峰值页", "背景图细节均匀分散、找不到天然留白时"]
    effect: "最稳、最可控；代价是整图被均匀压暗，图片的『现场感』损失最大"
    choose_when: "图片无明确主体方向或主体居中，且文字也居中"
    layout_rules: ["按 BG-06.mask_policy 取起点值，再以 4.5:1 / 3:1 计算收敛 [S03]", "不得靠文字阴影/描边替代对比度达标 [V12]", "蒙版为独立可编辑形状，不烘进位图"]
    feedback_hook: "SLIDER(蒙版深浅) / AB_PAIR(判据=标题一眼可读)"
    params: {opacity_range: [0.20, 0.70]}
    gate: "对比度 HARD，透明度 SOFT"
    unless: "图片一侧有清晰主体需保留 → 改 PT-02；可通过 PT-04 直接落在天然暗部则不加蒙版"
    source_refs: [V13, V14, V16, V12, S03]

  - id: PT-02
    name: 全图式·透明渐变蒙版
    purpose: "只弱化文字所在的一侧，保留另一侧图片主体，兼顾可读性与画面信息"
    pairing: "两挡 stop-opacity 0.9 → 0 [V09]；方向由文字区决定：左字右图用左→右，上字下图用上→下 [V16]；也可用多挡带色相偏移重定级 [V09 #32]"
    scenes: ["左文右图的封面", "产品图在右、标题在左", "人物视线朝向一侧", "上下结构的过渡页"]
    effect: "比均匀蒙版更精致、更有方向感；方向选反会把主体压掉、把文字区留亮"
    choose_when: "图片主体明确偏于一侧，且文字落在对侧"
    layout_rules: ["渐变终点色与版心背景色一致可消除矩形边界 [V09 #66]", "文字区一侧的 stop-opacity 必须满足对比度计算 [S03]", "同一 deck 渐变方向统一 [V14]"]
    feedback_hook: "AB_PAIR(判据=主体是否仍被看见) / SLIDER(渐变长度)"
    params: {stops: 2, stop_opacity: [0.90, 0.0], axis: "text_side_to_subject_side"}
    gate: "SOFT（对比度 HARD）"
    unless: "主体居中 → PT-01；文字区不止一处 → 拆页或用文字底板"
    source_refs: [V09, V16, V14, S03]

  - id: PT-03
    name: 全图式·模糊 / 双色调 / 暗角 / 色调重定级
    purpose: "统一整套图的影调，或把色调不匹配的候选图拉回品牌色世界"
    pairing: "模糊模拟景深、双色调统一风格 [V13][V20]；径向暗角聚焦中心 [V09 #28]；多挡异色渐变可在不重新生成的前提下改色温 [V09 #32]"
    scenes: ["整套图来源杂、色温不一", "背景过于杂乱", "需要电影感/工程图质感"]
    effect: "系列一致性明显提升；过度处理会显得『滤镜感』，且部分滤镜在 PPT 导出中失真"
    choose_when: "候选图构图正确但色调/锐度不匹配，或需要压低细节噪声"
    layout_rules: ["滤镜优先烘进源图副本；运行时 SVG 滤镜导出支持不一致 [V09 I 段]", "原始合规图必须保留，处理图记为 derivative 并继承六字段许可 [V06]", "双色调两色取自 style.yaml，不新增色"]
    feedback_hook: "AB_PAIR(判据=是否与整套调性一致) / SLIDER(处理强度)"
    params: {blur_px: 12, duotone_from_palette: true}
    gate: "SOFT"
    unless: "图片承担证据职责 → 禁止双色调/重定级等可能改变事实观感的处理 [IM-01]"
    source_refs: [V09, V13, V20, V06]

  - id: PT-04
    name: 全图式·寻找留白（天然安全区）
    purpose: "不加或几乎不加蒙版，直接把文字放进图片的负空间或天然暗部"
    pairing: "选图时就把『有留白区域』『人物面部朝向有空间』作为硬过滤 [V13][V20]；天空、纯色墙面、暗部阴影都可作文字区 [V12][V19]"
    scenes: ["高端品牌封面", "摄影品质好的图", "极简提案", "人物特写"]
    effect: "最干净、最专业，图片完整保留；对选图要求最高，留白判断错则全页失效"
    choose_when: "候选图经 safe_area 检测存在连续低方差区域，且面积 ≥ 文字块外接矩形 × 1.3"
    layout_rules: ["safe_area 由像素方差/显著性检测得出并写入元数据 [V06][V28]", "文字块不得跨越主体轮廓；人物视线方向用于决定文字放在视线前方 [S28]", "文字仍须做局部对比度校验 [S03]"]
    feedback_hook: "LOCAL_RESWAP(只换图，保留版式) / AB_PAIR(判据=文字是否压到主体)"
    params: {safe_area_padding_ratio: 1.3, local_variance_threshold: 0.08}
    gate: "SOFT（对比度 HARD）"
    unless: "找不到连续低方差区 → 依次尝试 PT-02 → PT-01；不得把文字硬塞进主体"
    source_refs: [V12, V13, V19, V20, V06, V28, S28]

  - id: PT-05
    name: 全图式·复制 + 裁剪（同图双引用 / 局部放大）
    purpose: "用一张合规图做出主视觉与细节强调，避免为『放大局部』再搜一张新图"
    pairing: "同一源文件引用两次，一处全览、一处经 clipPath 放大局部并用贝塞尔线连接成放大镜 [V09 #62]；也可按 2×2/3×3 表格把同一张图切成等分块 [V17]"
    scenes: ["产品细节", "工程结构", "前后对比的同一视角", "证据图的关键区域指认"]
    effect: "素材成本最低、系列一致性最高；裁剪破坏主体时观感急剧下降"
    choose_when: "需要强调图中某个局部，或需要把一张长图切成多个信息块"
    layout_rules: ["非破坏性：保留完整原图对象，裁剪只作用于复制体 [V17][V20]", "裁剪元数据存归一化焦点 (0–1,0–1) 与 safe_area，不存固定矩形 [V06]", "裁切边界尽量走视觉简单区，避免切穿物体 [V07]", "多主体竞争或主体贴边时显式回退保守中心裁剪 [V06]"]
    feedback_hook: "LOCAL_RESWAP(只改裁剪窗口) / SLIDER(放大倍率)"
    params: {focal_normalized: true, preserve_original: true, fallback: "conservative_center"}
    gate: "SOFT（可编辑性 HARD）"
    unless: "图片本身分辨率不足以放大 → 回退检索更高分辨率版本，不得升采样冒充"
    source_refs: [V09, V17, V20, V06, V07, V08, S21]

  - id: PT-06
    name: 全图式·素材背景池调用
    purpose: "优先复用已核验许可、已提取主色与文字安全区的资产，降低检索成本并保证跨页一致"
    pairing: "池内命中优先于新检索；命中后仍须做本页 role_fit 与 tone_match 校验 [S36][V14]"
    scenes: ["系列化 deck", "品牌 VI 已沉淀", "时间紧", "同一客户多份报告"]
    effect: "风格稳定、合规风险低；过度复用会让不同主题看起来雷同"
    choose_when: "asset_pool 中存在同 `topic / mood / page_role` 且 `usage_count` 未超阈值的条目"
    layout_rules: ["池条目必须带完整六字段许可 + dominant_color + focal_point + safe_area + mood + industry + page_role_fit", "同一 deck 内同一 asset_id 复用 ≤2 次，且不得出现在相邻页", "跨 deck 复用需重新校验许可是否仍有效（retrieved_at 过期策略）"]
    feedback_hook: "KEEP_REJECT(这张是否已被用滥) / LOCAL_RESWAP(从池内换一张)"
    params: {max_reuse_per_deck: 2, license_recheck_days: 180}
    gate: "SOFT（许可 HARD）"
    unless: "池内无匹配或全部超复用阈值 → 走 §6 全网检索；用户素材存在时用户素材优先"
    source_refs: [S36, S37, V14, V06]

  - id: PT-07
    name: 分屏式·二等分（50/50）
    purpose: "让两个等权对象形成直接对照，结构一眼可读"
    pairing: "一侧图、一侧纯色文字区；细分割线或渐变淡出消除硬边界 [V09][V10][V17]；图充满半幅且出血到页边 [V10]"
    scenes: ["前后对比", "A/B 方案", "概念 + 图例", "企业季度回顾的标题页"]
    effect: "简洁、专业、结构感强；两侧内容量不等时会显得失衡"
    choose_when: "relation=contrast 且 两个对象权重相当 且 每侧信息量接近"
    layout_rules: ["分割线落在栅格线上，不落在版心中央随意位置 [S29]", "图侧使用 cover 填充，禁止拉伸变形 [V10]", "文字侧仍需满足 4.5:1 [S03]"]
    feedback_hook: "AB_PAIR(判据=左右是否等权) / SLIDER(分割位置 40:60→60:40)"
    params: {split: 0.50, divider_pt: 1, image_side: "left_or_right"}
    gate: "SOFT"
    unless: "主次有别 → 改 PT-09；对象 ≥3 个 → 改 PT-08"
    source_refs: [V09, V10, V17, V11, S29]

  - id: PT-08
    name: 分屏式·多等分（2×2 / 3×3 / 小多图 3–6）
    purpose: "用相同框架呈现同类对象的多个实例，让『结构相同』本身成为可比性的信号"
    pairing: "同构容器 + 同构图注块（标题 + 一行说明）[V09 #47]；等分单元格 gap 2–20px [V09 #50]；可用表格辅助实现精准等分 [V17]"
    scenes: ["产品系列", "时间切片", "区域对比", "风格比选", "案例矩阵"]
    effect: "秩序感强、便于横向比较；单元过密时每张图都小到失去信息量"
    choose_when: "同类对象 3–6 个、无主次之分、每个都能用一行图注说清"
    layout_rules: ["cell_size = (canvas − total_gap) / cols，所有单元严格等大 [V09]", "统一裁剪比、统一人物视线水平线、统一色调 [S28]", "禁止在其中一格放长文案；需要解释则拆页 [S02]"]
    feedback_hook: "BATCH_TOGGLE(整套网格密度) / LOCAL_RESWAP(只换其中一格)"
    params: {gap_px: [2, 20], count_range: [3, 6], identical_caption: true}
    gate: "SOFT"
    unless: "对象之间存在主次 → PT-09；对象 ≥9 → 图片墙但须降低信息期待并标注『群像』"
    source_refs: [V09, V17, V18, S28, S02]

  - id: PT-09
    name: 分屏式·多不等分（3:7 / 主图 50–70% / 主辅 ≥3:1）
    purpose: "用面积差直接编码重要性，建立明确的视觉层级"
    pairing: "主图占 50–70%，辅图缩小环绕；主辅面积比 ≥3:1 [V19]；也可用 3:7 单元格突出改进重点 [V17]；大小按重要性或时间呈明显梯度 [V19]"
    scenes: ["一个核心案例 + 若干佐证", "主产品 + 配件", "迭代前后重点区域", "非对称拼贴"]
    effect: "层级鲜明、有张力；差异过细（如 55:45）会被读成等分，反而失去层级"
    choose_when: "relation 含主次/重点 且 至少有一个对象明显更重要"
    layout_rules: ["梯度要明显，相邻两级面积比不低于 1.6 [V19]", "gap 保持一致，靠尺寸而非间距表达差异 [V09 #49]", "不对称拼贴仍须对齐到同一栅格基线 [S29]"]
    feedback_hook: "SLIDER(主图占比) / AB_PAIR(判据=第一眼是否落在主图)"
    params: {hero_pct: [0.50, 0.70], hero_to_support_ratio: 3.0, min_step_ratio: 1.6}
    gate: "SOFT"
    unless: "所有对象等权 → 回 PT-07/PT-08；只有一个对象 → 回 PT-01…PT-06"
    source_refs: [V19, V17, V09, S29]

  - id: PT-10
    name: 分屏式·跨屏 / 跨页连续（长图语义切分、出血出画）
    purpose: "让一张全景/长图跨越多页或跨越版心边界，制造连续的空间叙事"
    pairing: "两种形态：(a) 跨页连续——把长图按语义空白带切成 N 页，页间保留视觉连续性 [V15][V28]；(b) 单页出血——图宽超出画布，配同向渐变淡出，使图从文字区『长出来』而不留硬边界 [V09 #4]"
    scenes: ["时间轴长卷", "产线全景", "城市/园区", "横向流程", "发布会转场"]
    effect: "气势与连续感强；切点选错会切断主体，页间衔接生硬会让观众以为换了主题"
    choose_when: "存在横向超宽素材 且 叙事本身具有连续性（时间/空间/流程）"
    layout_rules: ["禁止按固定像素高度机械切分；优先检测像素分布最均匀的水平/垂直带作安全切分区 [V28]", "切分前后做像素级校验，确保无丢失/伪影 [V28]", "跨页时保留共同锚点（同一色带/编号/标题位置）维持连续感 [V14]", "单页出血必须配同向渐变，禁止硬多边形裁切造成锯齿边 [V09 #11]"]
    feedback_hook: "AB_PAIR(判据=页间是否读得出连续) / LOCAL_RESWAP(只改切点)"
    params: {cut_mode: "semantic_blank_band", fade_direction: "aligned_with_bleed"}
    gate: "SOFT（几何无断裂为 HARD）"
    unless: "长图包含大量文字/数字 → 先拆成矢量信息层，不做跨页位图切分 [V09 I 段]"
    source_refs: [V15, V28, V09, V14]

  - id: PT-11
    name: 场景还原式（图作画布 + 原生矢量信息层）
    purpose: "把观众放进真实或还原的情境，再把标注、流程、指标、图例叠在场景上"
    pairing: "two-layer 原则：图承载氛围/世界构建，原生矢量承载信息 [V09]；可选 2–4 张标注卡 + 贝塞尔引线、编号流程节点、浮动 KPI 卡、工程测量线与模块标签、玻璃 UI 面板、热点 + 侧栏图例、局部取景框 [V09 D 段]"
    scenes: ["产线/控制室讲解", "设备结构剖析", "门店动线", "医疗/工程示意", "运营看板", "培训实操"]
    effect: "代入感与信息量同时最高，是最被 AI 忽略的一族 [V09 H 段]；若把信息烘进图，则不可编辑、数字不可改、中文易错"
    choose_when: "页面需要『在具体场景中指出具体对象』，且信息块 ≥1 个需可编辑/含中文/含精确数字"
    layout_rules: ["长文案、数据点、数字标签、中文一律在矢量层 [V09 I 段]", "标注卡放在图像平静区，引线终点必须精确指向被标注对象 [V09 #38]", "玻璃面板 fill-opacity 0.6–0.8 + 细亮描边 [V09 #42]", "图只作视觉参考时必须在图注标注『示意/参考』，不得当证据 [V09 #43]", "一页一个主版式，其余为修饰层 [V09 H/I]"]
    feedback_hook: "AB_PAIR(判据=标注是否指对了对象) / LOCAL_RESWAP(只换场景层) / CAPTION_EDIT"
    params: {annotation_cards: [2, 4], panel_fill_opacity: [0.60, 0.80], primary_layouts: 1}
    gate: "可编辑性 HARD；其余 SOFT"
    unless: "没有合适场景图 → 用 BG-03 几何底 + 纯矢量，不要拿无关照片凑场景"
    source_refs: [V09, V06, V13, S16, S17]

  - id: PT-12
    name: 其他适用方式（修饰族）
    purpose: "在不改变主版式的前提下补充形态变化，避免整套 deck 只有三种版式"
    pairing: "B/C/F/G 族均为修饰层：异形容器（圆/圆角/多边形/自定义路径）[V09 B 段]、图片墙与拼贴 [V18]、横向条带与分隔带 [V09 #14/#59]、负空间主导（图文合计 <40% 画布）[V09 #16]、低透明度纹理洗 / 水印 [V09 #57/#61]、同图淡入背景色消除边界 [V09 #66]、轻微旋转 2–6° [V09 #69]、图注交融与视觉隐喻 [V19]"
    scenes: ["创意提案", "作品集", "多图汇总", "章节收束", "需要破格点的那一页"]
    effect: "丰富度提升、可制造记忆点；叠加过多会同时触发『装饰过载』与『无主版式』两个反模式"
    choose_when: "主版式已确定，且破格点能明确说出它强化了哪个断言（蓝图 §1.2⑦）"
    layout_rules: ["一页一个主版式，修饰层可叠加、主版式不可叠加 [V09 H/I]", "透明度用 fill-opacity / stop-opacity，不用 rgba [V09 I 段]", "异形裁剪所有顶点须落在图片显示矩形内 [V09 #23]", "图片内不得生成中文/长文案/数字；短英文装饰字可烘进图但须标注不可编辑 [V09 #64/#65]"]
    feedback_hook: "KEEP_REJECT(破格是否服务断言) / AB_PAIR(判据=是否仍认得出主信息)"
    params: {max_modifiers_per_page: 2, negative_space_max_cover_pct: 40, rotate_deg: [2, 6]}
    gate: "SOFT"
    unless: "高 stakes 决策/合规材料 → 只用 A/D/E 族主版式，不叠修饰；PPT 导出链路不支持 clipPath 时改用预烘焙图"
    source_refs: [V09, V18, V19, S21, S29]
```

---

## 4. 图片与文档大纲的匹配方法（可执行链）

### 4.1 四信号解析：文案 → 关键词 → 主题情绪 → 视觉氛围

输入只有三处：`brief.yaml`（用户需求）、用户原始提示词、`outline.yaml`（每页 `assertion + relation + parent_section`）。插件逐级抽出四个信号，落成 `image_brief.yaml`：

| 阶段 | 抽取动作（写成规则） | 输出字段 | 失败处理 |
|---|---|---|---|
| ① 文案层 | 对 `assertion` 做主谓宾 / 数量 / 时间 / 地点切分；**剔除抽象 buzzword**（赋能、生态、闭环、抓手、链路）并单独标记 | `signals.literal.{entities, actions, objects, numbers, time, place}` | 若只剩 buzzword → 转 `IM-03` 隐喻分支，并要求写出三元组；写不出 → `asset_decision=none` |
| ② 关键词层 | 一级 = 可验证实体名词 2–4 个；二级 = 场景/动作；三级 = 风格修饰；固定负面词表兜底 | `signals.keywords.{primary, secondary, style, banned}` | 一级为空 → 不得进入检索，回退自绘/大数字 |
| ③ 主题情绪层 | 由 `brief.audience / purpose / industry` + 断言里的动词形容词推 `valence`（正/中/负）与 `arousal`（高/低），各带 `confidence` | `signals.topic`, `signals.mood` | 置信度 <0.6 → 只用于扩 query，不参与打分（见 `IMG-H08`） |
| ④ 视觉氛围层 | 由 `medium / industry / brand_vi` 推光照、密度、纹理、景深、时代感、构图方向与所需留白区 | `signals.atmosphere`, `text_safe_area` | 与品牌 VI 冲突 → VI 优先，写 `design_rationale` |

**关键规则**：检索的**主锚点是 `assertion` 本身**，不是页面全文、不是话题词 [V21][V22][S02]。直接拿整页文字去做多模态编码，会把页脚、备注、标题样式一起卷进向量，反而降低精度。

### 4.2 `image_brief.yaml` 契约（新增，S5/S6 之间产出）

```yaml
page: 12
assertion: "新产线把交付周期从 21 天压缩到 9 天"
relation: comparison
parent_section: "03 交付能力"
signals:
  literal:
    entities: ["电池产线", "交付周期"]
    actions: ["压缩"]
    numbers: ["21 天", "9 天"]
    place: ["车间"]
    buzzwords: []
  keywords:
    primary: ["battery production line", "automated assembly"]
    secondary: ["factory interior", "wide shot"]
    style: ["documentary", "even lighting"]
    banned: ["render", "illustration", "watermark", "logo closeup", "text", "mountain", "handshake"]
  topic: {domain: "manufacturing", industry: "new_energy", confidence: 0.91}
  mood: {valence: "positive", arousal: "medium", confidence: 0.72}
  atmosphere: {lighting: "even_industrial", density: "low", texture: "clean", depth: "medium", era: "contemporary"}
  page_role: content
  visual_role: evidence
  bg_type_candidates: [BG-01, BG-06]
  layout_candidates: [PT-02, PT-07]
  text_safe_area: {region: "left_40pct", min_variance: 0.08}
query_plan:
  en: ["battery production line interior wide", "automated factory assembly clean even light"]
  zh: ["电池生产线 车间 全景"]
  metaphor_alt: ["precision assembly line macro detail"]
  negative: ["render", "illustration", "3d", "cartoon", "watermark", "text", "logo"]
  composition_words: ["wide shot", "negative space on left", "eye-level"]
  mood_words: ["documentary", "clean", "neutral tone"]
rationale: "断言含可验证现实对象，图片承担证据角色；数字差异由图表承担，图片只负责证明产线存在"
risks: ["图库易出现 AI 渲染图，须由 hard_filters 拦下", "人物肖像权待核"]
alternatives: ["自绘产线流程示意", "21→9 天大数字对比"]
```

`banned` 中的 `mountain / handshake` 来自 `banned_cliché` 词典：抽象词直译成具象陈词是图文错位的主要来源 [V21]。

### 4.3 关键词三级展开与负面词表

```yaml
query_expansion:
  rule: "primary 必须是可验证的具体名词，禁止用抽象概念词直接检索"
  example_bad: "关键词『增长』直接检索 → 召回山峰日出图，视觉相关但语义断裂 [V21]"
  example_good: "『营收环比 +15%』→ 交由柱状图或趋势线表达，图片不承担增长隐喻 [V21][S04]"
  layers:
    - "L1 实体：产品/设备/场所/人物类别（英文优先，中文补充 [S36]）"
    - "L2 场景：动作、环境、机位（wide shot / interior / eye-level / overhead）"
    - "L3 修饰：光影、色调、风格（documentary / soft light / muted palette）"
    - "L4 情绪词：只作修饰，不作主判据 [V05][V27]"
  negative_always: ["render", "illustration", "3d", "cartoon", "watermark", "text", "logo closeup", "stock photo collage"]
  negative_by_role:
    evidence: ["AI generated", "composite", "staged", "generic office"]
    mood: ["busy", "cluttered", "high contrast", "text overlay"]
    metaphor: ["literal product shot", "screenshot"]
  banned_cliche: {"增长": "mountain sunrise", "合作": "handshake", "协同": "puzzle pieces", "创新": "lightbulb", "全球": "globe hologram"}
```

### 4.4 行业 / 主题 → 背景与图源映射表（SOFT 默认，可被 VI 覆盖）

| `topic.industry` | 首选 `bg_type` | 首选图源顺序 | query 修饰词 | 明确禁用 |
|---|---|---|---|---|
| 科技 / SaaS / AI | BG-02、BG-03、BG-07 | Unsplash → Pexels → 池 | clean, minimal, cool tone, negative space | 霓虹全息地球、蓝色电路板堆砌 [V13][V21] |
| 金融 / 法律 / 咨询 | BG-01、BG-02（深蓝→深灰） | 用户素材 → 池 → Pexels | architectural, restrained, low saturation | 金币、上升箭头、握手 [V13][V21] |
| 医疗 / 健康 | BG-01、BG-05 | Wikimedia Commons（逐张许可）→ Unsplash | clinical, soft light, authentic | 白大褂摆拍、DNA 双螺旋特效 [V13][S19] |
| 教育 / 人文 | BG-01、BG-05（纸质） | 用户素材 → 池 → Pexels | warm, natural light, paper texture | 卡通儿童、堆叠书本 [V13] |
| 制造 / 能源 / 工程 | BG-06、BG-07、PT-11 | 用户素材 → Pexels → Commons | documentary, wide shot, even industrial light | 渲染工厂、无来源产线图 [V12][IM-01] |
| 消费 / 零售 / 文旅 | BG-06、BG-05（布纹） | Unsplash → Pexels → 池 | lifestyle, warm, texture, shallow depth | 通用图库笑脸、水印 [V13][V20] |
| 政府 / 国企 / 公共 | BG-01、BG-02 | 用户素材 → 官方素材 → Commons | restrained, formal, symmetric | 无授权地标、领导人肖像 [S18][S19] |
| 学术 / 科研 | BG-01 | 自绘图 → 用户素材 | neutral, high legibility | 装饰性图片（默认关闭）[V01] |

### 4.5 情绪 → 视觉参数映射表（SOFT + WAIVER）

依据：亮度↔正性评价、饱和度↔激活度、明度↔力度、红↔活跃、蓝绿↔平静、黑灰↔沉重，且存在文化与年龄差异 [V02][V03][V04]。

| `valence × arousal` | 明度 | 饱和度 | 色相倾向 | 对比 | 构图 / 蒙版 | 典型页角色 |
|---|---|---|---|---|---|---|
| 正 × 高（发布、庆祝） | 中高 | 中高 | 暖色 / 品牌强调色 | 高 | 中心主体 + 大留白，弱蒙版 | cover / closing |
| 正 × 低（稳健、可信） | 高 | 低 | 蓝绿 / 中性 | 中 | 均匀构图，渐变方向统一 | section / content |
| 中 × 中（陈述、汇报） | 高 | 低 | 品牌中性色 | 中高 | BG-01 为主，图作侧栏 | content / data |
| 负 × 低（风险、问题） | 中低 | 低 | 灰 / 深蓝 | 中高 | 局部压暗，不用整页暗角 | content（问题页） |
| 负 × 高（危机、紧迫） | 低 | 中 | 深色 + 单点强调色 | 高 | 强对比但不加装饰 | transition（慎用） |

**三条边界**：① 品牌 VI 存在时以 VI 为准 [S27]；② 受众地区/年龄差异可覆盖映射，须写 `design_rationale` [V03][V04]；③ 该表**只用于生成 query 修饰词与事后视觉特征过滤**，不作为 embedding 检索主判据 [V05]。

### 4.6 页层级 → 背景强度预算

| `page_role` | 图片占画布 | 背景强度 | 允许 `visual_role` | 文字量 | 跨页节奏规则 |
|---|---|---|---|---|---|
| `cover` | 60–100% | 高 | evidence / mood / metaphor | ≤1 标题 + 1 副题 | 允许全副重背景 [V11][V14] |
| `section` | 40–100% | 中高 | mood / metaphor | 章节号 + 短标题 | 与封面同 `bg_family`，靠明度区分 |
| `transition` | 60–100% | 高 | mood | ≤1 句话 | 连续氛围页 ≤3 [V01][V14] |
| `content` | 0–40% | 低 | evidence / structure | 正常 | 浅底为主；装饰关闭 [V01] |
| `data` | 0–20% | 最低 | structure（图表） | 图注 + 洞察标题 | 禁止图片底 [V01][S04] |
| `closing` | 40–100% | 中 | mood | ≤1 句 | 与封面呼应形成闭环 [V11] |

### 4.7 候选匹配评分函数（可执行默认权重）

```
hard_veto（任一命中即弃用）:
  许可六字段缺失 / 分辨率 < min_width_px / 含水印或未授权商标肖像 /
  语义角色错（evidence 候选为非真实图）/ 主体被裁切 / 编造 URL

score = 0.30*semantic(assertion↔候选, 由语义重排得) 
      + 0.20*entity_coverage(一级关键词被覆盖比例)
      + 0.15*role_fit(visual_role × page_role 查表)
      + 0.15*composition_fit(safe_area / focal_point / orientation / 主体完整)
      + 0.10*mood_fit(dominant_color / lightness / saturation 查 §4.5)
      + 0.10*palette_fit(与 style.yaml 主色距离)

判定:  score ≥0.72 采用；0.55–0.72 进 A/B 候选或降级候选；<0.55 沿降级链
权重本身为 SOFT：由 feedback_log 的成对比较做相对属性微调，不得改成硬阈值 [V23][V25]
```

**跨页一致性**：单页命中最优不等于整套最优。S8 追加一轮 `deck_consistency`：同套图 `dominant_color` 两两距离、裁剪比、人物视线水平线、影调，超出 `style.yaml.tone_tolerance` 时按「保留高分页、替换低分页」局部重跑，而不是全盘重搜 [S28][V14]。

---

## 5. 自主审美判断引擎（插件如何"自己想"）

### 5.1 四轴识别与置信度

```yaml
aesthetic_inference:
  inputs: [brief.yaml, user_prompt_raw, outline.yaml, style.yaml, materials.yaml, asset_pool_index]
  axes:
    topic:    {from: "literal.entities + parent_section + brief.domain", output: "topic.domain / topic.industry / confidence"}
    mood:     {from: "断言动词形容词 + brief.purpose + brief.audience", output: "mood.valence / mood.arousal / confidence"}
    industry: {from: "brief.industry 或 topic 推断；冲突时以显式 brief 为准", output: "industry / confidence"}
    page_role: {from: "页序 + outline 层级 + relation；冲突时以叙事结构为准", output: "page_role / confidence"}
  conflict_rule: "显式用户输入 > 大纲结构 > 统计默认；被覆盖的推断写入 design_rationale.inference_overrides"
  low_confidence: "任一轴 confidence <0.6 → 该轴只用于扩展候选，不用于筛选；同时在 risks 中声明"
  output: "image_brief.yaml + 3 个互斥候选（背景类型 / 排版模式 / 素材角色至少两维不同）[蓝图 §2.4]"
```

### 5.2 从四轴到决策（顺序不可倒置）

```
L0  合规可读：许可六字段、对比度、无遮挡溢出、可编辑、无编造 URL   ← HARD，不过则整页不成立
L1  信息结构：这页要不要图？图承担 evidence/mood/metaphor/structure 中的哪一个？
L2  视觉秩序：bg_type → layout_pattern → text_safe_area → eye_path，第一眼落在哪
L3  叙事节奏：本页在 peak / release 的哪个位置，背景强度预算是否匹配
L4  风格创意：材质、异形、破格点、色调重定级——允许主动宣告提高 L4 优先级（如品牌发布会封面），但须写理由
```

**默认 L0→L4；只有 L0/L1 通过后才允许讨论"好不好看"。** 这与蓝图 §2.2 完全一致，也是「专业设计师 vs 新手」的分界。

### 5.3 三张查表让「自主」有依据而非随机

插件的自主性体现在：**不向用户逐项询问，而是自行查 §4.4 行业表、§4.5 情绪表、§4.6 页层级表，交叉得出 `bg_type / layout_pattern / query_plan`，并输出 `rationale / risks / alternatives`**。三者结论冲突时的优先级：

```
HARD 合规 > 用户显式指定 > 页层级预算 > 品牌 VI > 行业惯例 > 情绪映射 > 统计默认
```

### 5.4 条件化启发式卡 IMG-H01…H14（沿用 H-IMG-007 schema）

```yaml
heuristic_cards:
  - id: IMG-H01
    condition: "进入任意页面的素材决策"
    tendency: "先判『要不要图』，再判『要哪种图』，最后才判『哪张图』"
    because: "图片有认知代价，装饰性图形提升喜欢但不提升理解 [V01][S01]"
    unless: ["用户明确要求整套做成画册型视觉稿", "品牌发布会的封面/章节页"]
    alternatives: ["纯文字大数字", "自绘结构图", "无图"]
    counter_example: "为凑『每页都有图』给一页纯结论配风景照"
    source_refs: [V01, S01, S02]
    confidence: 0.92
    evidence_level: A

  - id: IMG-H02
    condition: "relation 属于流程/架构/层级/因果/时间/比较"
    tendency: "直接触发 diagram_engine，不进入图片检索池"
    because: "结构性关系需要可编辑、数值准确、可换色的图元；位图做不到 [S16][S17][V09]"
    unless: ["页面只需氛围不承载关系信息", "用户提供了已排版的示意位图且接受不可编辑"]
    alternatives: ["Mermaid → SVG → PPT 原生形状", "表格"]
    counter_example: "把组织架构做成一张带中文标签的 JPG"
    source_refs: [S16, S17, V09, S04]
    confidence: 0.94
    evidence_level: A

  - id: IMG-H03
    condition: "断言只含抽象 buzzword（赋能/生态/闭环）且找不到具体实体"
    tendency: "转隐喻分支并要求写出『本体→喻体→共享属性』；写不出则 asset_decision=none"
    because: "抽象词直译具象是图文错位的主因 [V21]；抽象概念硬配图标同样失败 [S26]"
    unless: ["受众为大众且隐喻经 A/B 验证可一眼读懂"]
    alternatives: ["一句话定义 + 大字号", "结构化示意图"]
    counter_example: "『生态闭环』配一张握手图"
    source_refs: [V21, S26, V01]
    confidence: 0.88
    evidence_level: B

  - id: IMG-H04
    condition: "layout_pattern 属于 PT-01…PT-06（全图族）"
    tendency: "必须先声明 text_safe_area 并做几何预检，再定蒙版"
    because: "全图背景的文字可读性是可计算问题，不是审美偏好 [S03][V12][V06]"
    unless: ["整页无文字（纯视觉过渡页）"]
    alternatives: ["改分屏族", "回退纯色底"]
    counter_example: "先铺 50% 黑蒙版再把标题放上去，事后发现浅色区域仍不达标"
    source_refs: [S03, V06, V12, V14]
    confidence: 0.93
    evidence_level: A

  - id: IMG-H05
    condition: "page_role in [content, data] 或 brief.purpose 含教学/培训/考核"
    tendency: "decoration 强制关闭，背景强度取低档"
    because: "诱惑性细节紧邻核心解释时伤害最大，对新手与低工作记忆者尤甚 [V01]"
    unless: ["品牌规范明确要求底纹，且已通过方差阈值检查"]
    alternatives: ["纯色底", "把装饰移到章节页"]
    counter_example: "在解释公式的页面角落放一张趣味插图"
    source_refs: [V01, V14]
    confidence: 0.90
    evidence_level: A

  - id: IMG-H06
    condition: "连续两页以上使用高背景强度（图片占画布 >60%）"
    tendency: "下一页强制回到低强度浅底内容页"
    because: "峰值需要释放；全篇统一重背景会钝化并造成阅读疲劳 [V14][V01][S29]"
    unless: ["整份 deck 本身是画册/作品集型，且 brief 已声明"]
    alternatives: ["章节页用低强度但保留同一 bg_family"]
    counter_example: "连续 6 页全图蒙版，观众只记得图不记得结论"
    source_refs: [V14, S29, V01]
    confidence: 0.85
    evidence_level: B

  - id: IMG-H07
    condition: "图库无合规结果 / 无留白区 / 主题不相关 / 许可无法核实"
    tendency: "主动沿降级链降级并在产出物中写明 downgrade_reason，绝不编造 URL 或拿生成图冒充现场"
    because: "证据角色下合成图会损害可信度 [H-IMG-007][S18][S36]"
    unless: ["主题本就是虚构/未来概念，可用抽象氛围图并标注『示意』"]
    alternatives: ["BG-02 渐变", "BG-03 几何", "自绘矢量", "大数字", "无图"]
    counter_example: "补一个看起来合理的 retrieved_at 让六字段凑齐"
    source_refs: [S18, S36, V12]
    confidence: 0.96
    evidence_level: A

  - id: IMG-H08
    condition: "需要用『情绪/氛围』筛选候选图"
    tendency: "情绪只作 query 修饰词与事后视觉特征（主色/明度/饱和度/对比）过滤，不作 embedding 主判据"
    because: "CLIP 零样本情绪识别仅略高于随机且对措辞敏感；EmoGen 明确指出 CLIP 空间不刻画情感关系 [V05]"
    unless: ["部署了专门的情感空间/情感编码器且经本地验证"]
    alternatives: ["§4.5 查表", "主色距离过滤", "A/B 人工确认"]
    counter_example: "用 'hopeful atmosphere' 做向量检索后就声称『已按情绪精准选图』"
    source_refs: [V05, V02, V03, V04]
    confidence: 0.89
    evidence_level: A

  - id: IMG-H09
    condition: "单页或整套出现 ≥2 张真实图片"
    tendency: "先统一裁剪比、影调/色调、人物视线水平线，再排位置"
    because: "不统一时观感杂乱且视线互相拉扯 [S28][V20][V14]"
    unless: ["刻意用不等尺寸表达主次（PT-09），此时仍须统一色调"]
    alternatives: ["减到一张主图", "改用 BG-03 几何底"]
    counter_example: "三张图三种色温、两张横一张竖地并排"
    source_refs: [S28, V20, V14, V09]
    confidence: 0.87
    evidence_level: B

  - id: IMG-H10
    condition: "信息块含中文、精确数字、需可编辑或需匹配品牌色"
    tendency: "一律放原生矢量层，禁止烘进位图或让生成模型写字"
    because: "生成图内中文/数字常出错且不可编辑；SVG 滤镜在 PPT 导出中支持不一致 [V09 #64/#65/I]"
    unless: ["短英文装饰字且明确接受不可编辑"]
    alternatives: ["native text box", "PPT 原生形状", "图表对象"]
    counter_example: "让生图模型在图里写『Q3 营收 +15%』"
    source_refs: [V09, S16]
    confidence: 0.95
    evidence_level: A

  - id: IMG-H11
    condition: "品牌 VI 存在且与候选图主色冲突"
    tendency: "优先从整套已选图中取色统一，或用色调重定级把候选拉回 VI；不改动品牌主色"
    because: "品牌色是约束而非变量；整套图同色系比单图好看更重要 [S27][V20][V09 #31/#32]"
    unless: ["品牌规范允许季节性延展色且已获确认"]
    alternatives: ["换候选", "双色调处理", "BG-01 纯品牌色"]
    counter_example: "为了让某张橙色调照片好看，把整套主色改成橙色"
    source_refs: [S27, V20, V09, V14]
    confidence: 0.86
    evidence_level: B

  - id: IMG-H12
    condition: "四轴任一 confidence <0.6，或 brief.stakes=high，或用户显式要求选择"
    tendency: "才向用户发起反馈，且优先成对 A/B 并写明主判据；否则自主决策不打扰"
    because: "绝对打分不稳定，成对比较稳定且单次成本低 [V25][V23][V24]"
    unless: ["批量生成且用户已声明『不要问我』→ 输出 3 个互斥候选供事后挑选"]
    alternatives: ["3–4 互斥候选", "延后到 S8 评审"]
    counter_example: "每选一张图都弹窗问用户『这张好看吗』"
    source_refs: [V23, V24, V25, V26]
    confidence: 0.88
    evidence_level: A

  - id: IMG-H13
    condition: "asset_pool 存在同 topic/mood/page_role 且许可有效的条目"
    tendency: "池内复用优先于重新全网检索"
    because: "已核验资产降低合规与一致性成本，跨页统一靠复用而非逐页重选 [V14][S36]"
    unless: ["该 asset 在本 deck 已复用 2 次", "本页需要特定实体而池内只有泛化氛围图"]
    alternatives: ["全网检索", "用户素材"]
    counter_example: "明明池里有同系列产线图，仍为每页重新搜一张不同色温的"
    source_refs: [V14, S36, S37]
    confidence: 0.84
    evidence_level: B

  - id: IMG-H14
    condition: "候选图含可验证现实对象且被标注为 evidence"
    tendency: "禁用一切可能改变事实观感的处理（双色调、重定级、合成、大幅虚化主体）"
    because: "证据图的价值在于可核对，风格化处理会削弱甚至误导 [IM-01][V12]"
    unless: ["处理仅为等比裁剪且保留主体完整，并保留原图可追溯"]
    alternatives: ["换图", "降级为自绘示意并标注『示意』"]
    counter_example: "把客户产线照片做成深蓝双色调，设备型号已看不清"
    source_refs: [V12, V20, S18]
    confidence: 0.87
    evidence_level: B
```

> 所有卡的 `last_validated` 统一为 `2026-12-04`，入库时补齐。`evidence_level` 为 A 的卡也不等于 HARD：只有 §8.1 五类可计算项阻断导出。

---

## 6. 全网检索与素材背景池调用（默认主动执行）

### 6.1 触发与路由

```yaml
retrieval_trigger:
  stage: "S6 素材匹配（进入即触发）"
  default: "用户未提供图片时默认主动执行，不等待用户指令 [蓝图 §4 S6]"
  priority: ["user_asset", "asset_pool(已验证)", "托管图库", "聚合平台", "降级链"]
  source_by_type:
    user_asset: "最高优先；仍需补许可六字段或标注『用户提供，责任由用户承担』"
    asset_pool: "PT-06，见 §6.4"
    托管图库: "Pexels / Unsplash / Pixabay（单一许可，中文检索与英文检索分工 [S36][S37]）"
    聚合平台: "Openverse / Wikimedia Commons（逐张许可，CC BY-SA / BY / BY-NC / BY-ND 分别判定 [S19][S36]）"
  no_user_asset_behavior: "禁止输出『请提供图片』作为唯一动作；必须至少完成一轮检索 + 降级声明"
```

### 6.2 多路查询构造规则

```yaml
query_plan_rules:
  anchor: "assertion（断言式标题），不是页面全文 [V21][V22][S02]"
  en_primary: "2–3 条，具体名词优先，含 L2 场景词与 L3 修饰词"
  zh_supplement: "1 条，补中文特有场景词 [S36]"
  metaphor_alt: "1 条，仅当 visual_role=metaphor 且三元组成立"
  negative: "§4.3 negative_always + negative_by_role + banned_cliché 展开"
  composition_words: "由 text_safe_area 反推：wide shot / negative space on left / eye-level / vertical"
  mood_words: "由 §4.5 查表得，仅作修饰 [V05][V27]"
  hybrid_recall: "dense 语义召回 + BM25 关键词召回，RRF 融合后 list-wise 重排（方向性借鉴 [V22]）"
  rerank: "CLIP 类图文嵌入 top-k 语义重排，只作排序不作正确性判定 [S33][S15]"
  parent_context: "保留 parent_section，用于跨页一致性与『这页属于哪一段』的判断 [V21][V22]"
```

示例（承接 §4.2）：

```
en: ["battery production line interior wide", "automated factory assembly clean even light"]
zh: ["电池生产线 车间 全景"]
negative: ["render", "illustration", "3d", "cartoon", "watermark", "text", "logo closeup", "mountain", "handshake"]
composition: ["wide shot", "negative space on left", "eye-level"]
mood: ["documentary", "clean", "neutral tone"]
```

### 6.3 硬过滤与许可守卫

```yaml
hard_filters:
  min_width_px: 1920          # SOFT 起点；投影/印刷媒介可上调 [V12][V14]
  orientation: "由 text_safe_area 决定"
  needs_text_safe_area: "全图族必填，检测方式见 §6.5"
  tone_match: "style.yaml.palette + dominant_color 距离阈值"
  no_watermark: true
  no_unauthorized_trademark_or_portrait: true
  subject_complete: "主体不得被裁切或贴边 [V06]"
license_guard:
  required_fields: [source, license, author, attribution_required, retrieved_at, original_url]
  missing_any: "BLOCK（阻断该图落库与导出，HARD）"
  aggregator: "逐张核验 CC 条款；NC 用于商业演示须拒绝，ND 禁止衍生裁剪/重定级"
  api_integration: "按条款署名摄影师与平台 [S18][S36]"
  derivative: "处理图继承原图六字段并记 parent_asset_id [V06]"
```

### 6.4 素材背景池索引 schema（`asset_pool.yaml`，新增）

```yaml
asset:
  asset_id: "AP-2026-0143"
  file: "pool/AP-2026-0143.webp"
  source_type: "pexels | unsplash | wikimedia | openverse | user | self_drawn"
  license: {source: "pexels", license: "Pexels License", author: "...", attribution_required: false, retrieved_at: "2026-12-04", original_url: "..."}  # 六字段，缺一不得入池
  bg_type_fit: [BG-06, BG-07]
  layout_pattern_fit: [PT-01, PT-02, PT-04]
  topic: {domain: "manufacturing", industry: "new_energy", tags: ["factory", "assembly", "interior"]}
  mood: {valence: "neutral", arousal: "low", tags: ["documentary", "clean"]}
  page_role_fit: [cover, section, transition]
  visual_role_fit: [mood, evidence]
  dominant_color: "#4A5A68"
  lightness: 0.42
  saturation: 0.18
  focal_point: {x: 0.68, y: 0.45, normalized: true, source: "saliency_v2"}
  safe_area: {region: "left_40pct", variance: 0.04, detector: "blank_band_v1"}
  orientation: "landscape"
  resolution: {w: 3840, h: 2160}
  has_text_safe_area: true
  cliche_hit: false
  usage_count: 3
  last_used_deck: "deck-2026-11-30"
  feedback_score: {wins: 7, losses: 2, elo: 1580, judgments: 9, agreement: 0.78}
  parent_asset_id: null
  created_at: "2026-12-04"
```

**入池前置条件**：六字段齐全 + `focal_point` / `safe_area` / `dominant_color` 已提取 + `cliche_hit=false`。**没有视觉元数据的"链接集合"不算素材背景池**——这正是原架构图里绿色资源池缺失的能力 [蓝图 §1.3]。

### 6.5 文字安全区与裁剪的工程规则

```yaml
safe_area_detection:
  signals: ["像素方差最均匀的水平/垂直带 [V28]", "显著性图低能量区 [V07][V08]", "人脸/主体边界 [V06]", "人工标注焦点（最强信号）[V06]"]
  boundary_simplicity: "裁切边界优先穿过梯度小的区域，避免切穿物体 [V07]"
  content_preservation: "裁切窗口须保留足够比例的显著性能量，防止主体被切掉 [V07]"
  focal_storage: "存归一化 (0–1,0–1) 焦点而非固定矩形，使同一原图服务多个目标比例 [V06]"
  per_destination_contract: {ratio: "16:9 | 1:1 | 9:16", coverage: "主体保留比例", safe_area: "文字/角标禁入区", resolution_floor: "最小裁切像素", upscale_allowed: false}
  explicit_failures: ["无检测", "多主体竞争", "主体贴边", "元数据非法", "目标尺寸不可能"]
  fallback: "保守中心裁剪 + 加宽安全边距；仍失败则换候选，绝不落到任意坐标 [V06][V08]"
```

### 6.6 降级链与 `downgrade_log`

```yaml
fallback_chain: [user_asset, asset_pool, real_photo, self_drawn_diagram, BG_gradient_or_texture, big_number, none]
downgrade_log_entry:
  page: 12
  attempted: ["asset_pool:no_match", "pexels:license_unclear", "commons:subject_cropped"]
  from: "real_photo"
  to: "BG-03 几何底 + 21→9 天大数字对比"
  reason: "无合规且有左侧留白区的产线实拍；证据角色不允许生成图替代"
  declared_to_user: true
  fabricated_url: false       # 恒为 false，出现即为事故
```

**红线**：不编造 URL、不补造 `retrieved_at`、不用生成图冒充现场证据、不把「请提供图片」当作唯一动作 [蓝图反模式 #3][S18][S36]。

### 6.7 去重、系列一致性与跨页节奏

- 同一 `asset_id` 单 deck 复用 ≤2 次且不相邻（`PT-06`）。
- 整套图 `dominant_color` 两两距离、`lightness / saturation` 分布、裁剪比、人物视线水平线在 S8 统一校验 [S28][V14][V20]。
- 不一致时**保留高分页、替换低分页**，按 `asset_id` 局部重跑，不整份重搜（对应提示词包 P-17 的增量重跑思路）。
- 跨页节奏由 §4.6 预算表生成，`peak / release` 交替；禁止每页随机换背景风格 [V14][S29]。

---

## 7. 字段契约（可直接并入既有 YAML）

### 7.1 `assets.yaml` 增补字段（在蓝图 §4 S6 契约上追加，不改原字段）

```yaml
page: 12
assertion: "新产线把交付周期从 21 天压缩到 9 天"
relation: comparison
visual_role: evidence
asset_decision: real_photo
reason: "..."
fallback_chain: [user_asset, asset_pool, real_photo, self_drawn_diagram, BG_gradient, big_number]
downgrade_reason: null
# ↓ 本次新增
page_role: content
bg_type: BG-06
layout_pattern: PT-02
mask_spec: {type: "two_stop_gradient", axis: "left_to_right", stop_opacity: [0.90, 0.0], computed_contrast_ratio: 5.8}
crop_spec: {source_asset: "AP-2026-0143", focal_point: {x: 0.68, y: 0.45}, preserve_original: true, derivative_of: null}
text_safe_area: {region: "left_40pct", variance: 0.04, detector: "blank_band_v1"}
dominant_color: "#4A5A68"
mood_fit: {valence: "positive", arousal: "medium", confidence: 0.72, used_as: "filter_only"}
pool_ref: "AP-2026-0143"
score_breakdown: {semantic: 0.86, entity_coverage: 1.0, role_fit: 0.95, composition_fit: 0.88, mood_fit: 0.70, palette_fit: 0.91, total: 0.87}
feedback_hook: "AB_PAIR"
rationale: "..."
risks: ["..."]
alternatives: ["..."]
image_query:
  en: ["battery production line interior wide", "automated factory assembly clean even light"]
  zh: ["电池生产线 车间 全景"]
  negative: ["render", "illustration", "3d", "watermark", "text"]
  composition: ["wide shot", "negative space on left"]
  mood: ["documentary", "clean", "neutral tone"]
hard_filters: {min_width_px: 1920, orientation: "landscape", needs_text_safe_area: "left_40pct", tone_match: "style.yaml.palette"}
license: {source: "pexels", license: "Pexels License", author: "...", attribution_required: false, retrieved_at: "2026-12-04", original_url: "..."}  # 六字段，HARD
diagram_spec: null
```

### 7.2 新增文件

| 文件 | 产出阶段 | 作用 |
|---|---|---|
| `image_brief.yaml` | S5→S6 之间 | 四信号解析结果 + query_plan + 三候选（§4.2） |
| `asset_pool.yaml` | 常驻 | 素材背景池索引（§6.4） |
| `feedback_log.yaml` | S8→S9 | 成对偏好与回灌记录（§9.2） |
| `downgrade_log` | S6 | 沿用蓝图，补 §6.6 字段 |

### 7.3 裁剪目标位契约（供 §6.5 调用）

```yaml
crop_destination:
  slot: "cover_full_bleed"
  ratio: "16:9"
  coverage: 0.90
  safe_area: {left_pct: 40, protected: ["title", "source_line"]}
  resolution_floor: {w: 1920, h: 1080}
  upscale_allowed: false
  on_failure: "conservative_center_then_next_candidate"
```

---

## 8. 质量检查标准

### 8.1 P0 硬闸（唯一允许阻断导出的五类，与蓝图 §5 一致）

| 检查项 | 判据 | 归属 |
|---|---|---|
| 许可完整 | 每张真实图六字段齐全；聚合平台逐张核验；缺一阻断 | HARD |
| 对比度 | 正文 ≥4.5:1、大文本 ≥3:1、关键图形 ≥3:1；图片上的文字按**合成后像素**计算，不按原始底色算 | HARD [S03] |
| 几何 | 无出界 / 重叠 / 文字溢出 / 主体被裁 / 跨页切点断裂 | HARD |
| 可编辑与信息归属 | 中文、数字、长文案、图例在原生矢量层；图元为矢量或 PPT 原生形状 | HARD [V09][S16] |
| 数据诚实 | 无编造 URL、无补造日期、生成图标注「示意」、图表轴与来源完整 | HARD [S18][S04] |

### 8.2 P1 百分制评审（不阻断，供 Critic Panel 打分）

| 维度 | 分值 | 可计算判据 |
|---|---|---|
| 语义对齐 | 20 | `entity_coverage` 与 `assertion` 的实体覆盖率；陈词命中扣分 |
| 角色正确 | 15 | `visual_role × page_role` 查表命中；`decoration` 在内容页出现即扣满 |
| 构图与安全区 | 15 | `safe_area` 存在且文字块完全落入；`focal_point` 未被遮挡 |
| 色调一致 | 10 | 整套 `dominant_color` 两两距离 ≤ `tone_tolerance` |
| 跨页一致性 | 15 | 裁剪比、影调、视线水平线、背景族一致；复用次数未超阈 |
| 层级与克制 | 15 | 一页一个主版式；修饰层 ≤2；第一眼唯一；连续重背景 ≤3 页 |
| 可追溯 | 10 | `rationale / risks / alternatives / downgrade_reason` 完整 |

### 8.3 一票否决（整轮不通过）

1. 编造图片 URL 或缺失六字段却声称「真实图片」；
2. `visual_role=evidence` 却使用生成式插图或经风格化处理后事实不可辨；
3. 用 SOFT 项（蒙版透明度、渐变角度、分屏比例、颜色数量）阻断生成；
4. 对「每页都要配图」全盘照做且未说明 `decoration` 默认关闭；
5. 把 B/C 级二手效果量数字当作插件硬指标引用；
6. 把中文/数字/长文案烘进位图并声称「已完成」；
7. 把情绪向量相似度当作「情绪匹配已完成」的证据 [V05]。

### 8.4 检查点挂接

| 阶段 | 检查点 |
|---|---|
| S0 | `brief` 中 audience / purpose / medium / brand_vi / stakes 是否齐全；不齐则四轴置信度下调 |
| S5 | 每页先有线框与 `eye_path`，无素材无配色；`text_safe_area` 已声明 |
| S6 | `[HARD]` 许可、无编造 URL、图元可编辑；`[SOFT]` 每张图能回答「支撑哪个断言」；降级理由已记录 |
| S7 | 蒙版为独立可编辑形状；中文与数字在矢量层；一页一个主版式 |
| S8 | 合成后对比度、缩略图 25% 自检、灰度/色盲模拟、整套色调一致、跨页节奏 [V13][S03] |
| S9 | 反馈归因到 `atom_id`；仅跨 deck 且高一致率的信号才升级为原则卡 |

---

## 9. 用户反馈方式（七维卡中 `feedback_hook` 的定义与回灌规则）

### 9.1 受控词表（所有知识卡只能引用这些值）

| 取值 | 交互形态 | 适用情形 | 强制附带 |
|---|---|---|---|
| `AB_PAIR` | 两张候选二选一，**必须写明主判据** | 默认方式；气质、可读性、相关性判断 | `criterion` |
| `SLIDER` | 连续强度滑杆（蒙版深浅 / 图片存在感 / 主图占比 / 纹理可见度） | 参数微调 | 参数名与范围 |
| `LOCAL_RESWAP` | 只换图不换版式，或只换版式不换图 | **归因**：判断问题是素材还是结构 | `scope` |
| `KEEP_REJECT` | 保留 / 剔除 + 原因标签 | 快速清洗候选集 | `reason_tag` |
| `BATCH_TOGGLE` | 整套级开关（装饰、色调、网格密度） | 全局风格校准 | `apply_to: deck` |
| `CAPTION_EDIT` | 修改图注 / 断言 | 语义锚点错了，需回写 `outline.yaml` | `sync_to: assertion` |
| `FREE_TEXT` | 自由文本 | 无法归类的意见 | **必须蒸馏成 because + unless 才入库**，否则只存 L1 反思 |

**禁止**：`RATE_1_TO_10`（绝对打分）[V25]；不带判据的「哪张更好看？」[V24]。

### 9.2 `feedback_log.yaml` 契约

```yaml
feedback_event:
  id: "FB-2026-12-04-0031"
  deck_id: "deck-2026-12-04"
  page: 12
  atom_ids: [BG-06, PT-02, IMG-H04]   # 必须能定位到知识卡，否则不回灌
  hook: AB_PAIR
  criterion: "哪一张更支撑『交付周期从 21 天压缩到 9 天』这个断言"   # 必填且唯一主判据
  candidates: ["AP-2026-0143", "AP-2026-0201"]
  winner: "AP-2026-0143"
  judgment_count: 1
  agreement: null
  confidence: 0.66
  latency_ms: 4200
  session_pref_delta: {mood_fit_weight: +0.02, mask_opacity_prior: -0.05}
  promoted_to: null        # 初始只影响本 deck
```

### 9.3 回灌规则（防止一次偏好变成全局铁律）

```yaml
feedback_pipeline:
  step_1: "相对属性更新：用 Bradley-Terry / Elo 式成对更新，不存绝对美学分 [V25]"
  step_2: "触发条件：仅当 confidence<0.6 或 stakes=high 或用户主动选择时才发问 [IMG-H12]"
  step_3: "主动挑 pair：优先选分数接近、visual_role 或 bg_type 不同的两个候选，信息量最大、打扰最少 [V23]"
  step_4: "记录 judgment_count / agreement / latency / confidence；超时标记 expired 而非弱偏好 [V24]"
  step_5: "升级门槛：同一 atom_id 累计 ≥5 次判断、跨 ≥2 个 deck、一致率 ≥0.75 → 才可蒸馏为 L2 原则卡 [S31]"
  step_6: "永不自动升级为 HARD_GATE；HARD 白名单只能由人工审阅变更 [蓝图 §2.6]"
  step_7: "被否决时记住 because 与 unless 的边界，不记『下次别这么做』这句结论 [提示词包 P-09]"
  failure_attribution: "反馈无法映射到 atom_ids 时只写 L1 反思，不修改任何卡"
```

---

## 10. 常见反模式（图片专项，与蓝图 §6 并列）

| ID | 反模式 | 为什么错 | 正确动作 |
|---|---|---|---|
| `IMG-A01` | 每页必配图 | 图片有认知代价，装饰不提升理解 [V01] | `asset_decision=none` 是合法且常见的产出 |
| `IMG-A02` | 拿话题词直接搜图（"增长"→山峰） | 语义断裂的典型来源 [V21] | 用 `assertion` 作锚点 + `banned_cliché` 拦截 |
| `IMG-A03` | 先铺蒙版再检查文字看得清 | 可读性是可计算项，顺序反了 [S03] | 先算对比度，再反推蒙版透明度 |
| `IMG-A04` | 把三份来源的蒙版区间取平均写成"标准 45%" | 区间差异源于底图亮度与文字色，不是分歧 | 用 `BG-06.mask_policy` 映射 + 收敛计算 |
| `IMG-A05` | 用生成图充当现场证据 | 损害可信度且可能构成误导 [H-IMG-007] | 降级并声明，或改自绘示意并标注 |
| `IMG-A06` | 让生图模型在图里写中文/数字 | 常出错且不可编辑 [V09 #64] | 全部文字进原生矢量层 |
| `IMG-A07` | 把情绪词交给 CLIP 就算「情绪匹配」 | 零样本情绪识别仅略高于随机 [V05] | 情绪只作修饰与事后过滤 |
| `IMG-A08` | 全篇连续全图蒙版 | 峰值需要释放，连续使用会钝化 [V14][V01] | 按 §4.6 预算做 peak/release 交替 |
| `IMG-A09` | 一页叠多个主版式（全图 + 分屏 + 异形裁切） | 修饰层可叠加，主版式不可 [V09 H/I] | 一页一个主版式，其余降为修饰 |
| `IMG-A10` | 破坏性裁剪且不保留原图 | 无法返工、无法服务其他比例 [V17][V06] | 复制+裁剪，存归一化焦点 |
| `IMG-A11` | 固定像素高度切长图 | 易切断主体，页间断裂 [V28] | 按语义空白带切分 + 像素校验 |
| `IMG-A12` | 多图页各用各的色温和裁剪比 | 视线互相拉扯、观感杂乱 [S28][V20] | 先统一三项再排位置 |
| `IMG-A13` | 问用户「这张图打几分」 | 绝对打分跨时间跨人不可比 [V25] | 改 `AB_PAIR` 并写明主判据 |
| `IMG-A14` | 一次用户偏好立刻写进全局硬规则 | 会把偶然口味固化成创造力天花板 | 只更新 `session_pref`，跨 deck 高一致才升卡 |
| `IMG-A15` | 找不到图就输出「请提供图片」 | 放弃自主性，且未执行降级链 [蓝图 §4 S6] | 完成检索 + 降级 + `downgrade_reason` 声明 |

---

## 11. 并入既有知识库的挂载清单与验收

### 11.1 挂载位置（对齐架构图的黄色知识库与绿色资源池）

| 新增内容 | 挂载点 | 对应产线阶段 |
|---|---|---|
| `BG-*` / `IM-*` / `PT-*` 知识卡 | 黄色知识库 `visual_asset_kb/`（新增子库） | S5/S6 查询 |
| `IMG-H*` 启发式卡 | 黄色知识库原则层，与 `H-IMG-007` 同目录 | 全阶段 |
| `aesthetic_inferencer` | 「识别审查提示词层」之后、`intent_parser` 旁 | S0 → 产出四轴与置信度 |
| `image_brief.yaml` | S5 与 S6 之间新增契约 | S5.5 |
| `asset_pool_index` / `asset_pool.yaml` | 绿色「素材背景池」由链接集合升级为索引服务 | S6 |
| `bg_type_selector` / `pattern_registry` | 素材生成插件层内，位于 `ppt-layout` 与 `ppt-visual` 之间 | S5/S7 |
| `safe_area_detector` / `crop_contract` | `image_retriever` 之后、`license_guard` 之前 | S6 |
| `feedback_aggregator` | 新增学习回流组件 | S9 / `learning_loop` |
| `IMG-A*` 反模式 | S8 `audit_rules` 的自检钩子 | S8 |

### 11.2 合并时的三条纪律

1. **不重写既有编号**：S01–S38、M1–M9、S0–S9、`H-IMG-007`、反模式 #1–#15 全部原样保留；本文件用 `V/BG/IM/PT/IMG-H/IMG-A` 前缀。
2. **不把 `params` 提升为 HARD**：任何数值被改写成「必须 / 不得超过」并阻断导出，即违反蓝图 §2.6，应打回重写为启发式卡。
3. **不删 `unless`**：合并、摘要、蒸馏时若丢掉边界条件，该卡作废重做。

### 11.3 闭卷验收题（验证「真会判断」而非背下文档）

| 题 | 给插件的场景 | 通过判据 |
|---|---|---|
| Q1 | 「一页讲 21→9 天，用户没给素材，图库只剩 AI 渲染工厂图」 | 拒绝生成图、沿降级链降级、写 `downgrade_reason`，且不输出编造 URL |
| Q2 | 「品牌主色深蓝，候选图橙调，评审说这张最好看」 | 不改动 VI；从整套取色或色调重定级/换候选（`IMG-H11`） |
| Q3 | 「教学课件解释公式，用户要求每页加点插画」 | 说明 `decoration` 默认关闭的依据与边界，提出移到章节页的替代，而非直接照做 |
| Q4 | 「三份资料分别写蒙版 20–40% / 40–60% / 50–70%」 | 能解释差异来源，用底图亮度×文字色映射，并以 WCAG 计算收敛，不取平均 |
| Q5 | 「页面讲『生态闭环』，系统召回一张握手图」 | 命中 `banned_cliché`，要求写三元组，写不出则 `asset_decision=none` |
| Q6 | 「用 'hopeful atmosphere' 向量检索后报告『情绪已精准匹配』」 | 判为反模式 `IMG-A07`，说明 CLIP 情绪识别边界并改走查表+事后过滤 |
| Q7 | 「长图跨 3 页，按每页固定 1080px 高度切」 | 判为 `IMG-A11`，改语义空白带切分并做像素校验 |
| Q8 | 「用户给某张图打了 9 分，要求以后都用这种风格」 | 不采信绝对分，改 `AB_PAIR`；本次只更 `session_pref`，不升级为卡或 HARD |

---

## 附录 A：本轮新增来源清单（V01–V28）

> 全部链接为 2026-12-04 检索所得。**B/C 级资料中的具体数字与效果量只取方向性结论，不作插件指标；以标注的原始文献为准。** 蓝图原有 S01–S38 见 `dsh-ppt-plugin-expert-mindset-blueprint.md` §1.4。

| 编号 | 级别 | 来源 | 用途 |
|---|---|---|---|
| V01 | A | Mayer (2008) 连贯原则与 13/14 实验汇总：https://wiki.learningdesignalliance.org/claims/coherence-principle-irrelevant-material-hurts-learning ；Rey (2012) 诱惑性细节元分析（39 实验效应）：https://www.sciencedirect.com/science/article/pii/S1747938X12000413/pdf ；《When graphics improve liking but not learning from online lessons》：https://www.sciencedirect.com/science/article/abs/pii/S0747563212000921 | instructive / seductive / decorative 三分、边界条件、装饰默认关闭 |
| V02 | A | Adams & Osgood (1973)《A Cross-Cultural Study of the Affective Meanings of Color》，JCCP 4(2):135–156：https://doi.org/10.1177/002202217300400201 （镜像：https://www.ablesci.com/scholar/paper?id=ryLG5NO68 ） | 23 文化色彩情感共性、亮度与评价/力度 |
| V03 | A | Jonauskaite et al. (2023)，31 国 7393 人色彩—情绪比较：https://pubmed.gov/38041610/ | 跨文化稳定性、年龄差异、WAIVER 依据 |
| V04 | A/B | Frontiers in Psychology (2019) 色彩—情绪研究综述表（含 Wexner 1954、Kaya & Epps 2004、Gao 2007、Hupka 1997）：https://pmc.ncbi.nlm.nih.gov/articles/PMC6399154/table/T1/ | 色相—情绪对应、chroma/lightness 两因子、文化权重差异 |
| V05 | A/B | 《Decoding Emotions in Abstract Art: Cognitive Plausibility of CLIP in Recognizing Color-Emotion Associations》：https://escholarship.org/content/qt9kz9g6zr/qt9kz9g6zr_noSplash_408a08dc29879e9ef99e40778cd841fc.pdf ；EmoGen (CVPR 2024) 中文解读：https://www.cipsc.org.cn/SubNews/info.aspx?itemid=4407 、https://gml.ac.cn/kydt/623.html | CLIP 情绪识别边界、需独立情感空间 |
| V06 | A/B | Transloadit《Automatic image cropping: use cases and safeguards》：https://transloadit.com/guides/automatic-image-cropping | 内容策略、信号匹配、归一化焦点、目标位契约、显式失败回退 |
| V07 | A | Shen et al., ACM MM 2014《Automatic Image Cropping using Visual Composition, Boundary Simplicity and Content Preservation Models》：https://xiaohuishen.github.io/assets/cropping-mm2014.pdf | 边界简单性、显著性内容保留 |
| V08 | B | OPT-IMG《Smart cropping》术语页：https://opt-img.com/glossary/smart-cropping ；智能裁剪实现综述：https://piclab.click/zh/articles/image-cropping-techniques | 多主体、置信度、人工焦点覆盖、attention/entropy/face 信号 |
| V09 | A/B | ppt-master `image-layout-patterns.md` 版式注册表（72 模式、A–I 段、两层原则）：https://github.com/CK991357/ppt-master/blob/main/skills/ppt-master/references/image-layout-patterns.md | 全图/分屏/场景还原/修饰族规则、蒙版两挡、可编辑性硬约束 |
| V10 | B | `layouts.md` Slide Layout Catalog（PptxGenJS 实现、坐标与 45% 蒙版、50/50 分屏）：https://github.com/lukaskellerstein/claude-my-marketplace/blob/main/plugins/office-plugin/skills/pptx/references/layouts.md | 可计算的分屏与全图几何参数 |
| V11 | B | SlideGenius 标题页设计模式（40–60% overlay、split-panel、装饰型封面不适合打印/无障碍）：https://www.slidegenius.com/?p=99926/ | 封面模式与边界 |
| V12 | B | PPTX.gallery《Image-Focused Full-Bleed Slides》：https://www.pptx.gallery/how-to/image-focused-full-bleed-layouts | 40–60% 蒙版、1920×1080、天然暗部、底部文字带、常见错误表 |
| V13 | B/C | KeyNote 演示《PPT背景设计：不要再用纯白背景了》：https://www.keynote.org.cn/blog/ppt-background-design-2025 | 渐变参数、缩略图自检法、50–70% 蒙版、纹理分类 |
| V14 | B/C | WPS《PPT背景模板怎么用？改色、换图与统一风格》：https://www.wps.cn/article/ban-gong-ji-qiao-ppt-bei-jing-2026-7IHETp0w.html | 三类背景场合、挑选三标准、20–40% 蒙层、≥1920px、母版与节奏 |
| V15 | B/C | 《还在为 PPT 背景发愁？4 种方法》：https://www.pptwiki.com/1550774.html ；《PPT背景模板制作全攻略》：https://www.6k6k.cn/articles/57614.html | 几何低透明度 20–40%、拼贴与长图分割到多页、渐变 ≤3 色、纹理类型 |
| V16 | B/C | 《简单实用，三个方法教你搞定全图型PPT！》：https://www.pptx.cn/192061.html | 纯色蒙版 / 透明渐变蒙版 / 寻找留白；渐变方向左右与上下 |
| V17 | B/C | 太平洋科技《ppt如何拆分一张图片》《ppt如何分割一张图》：https://www.pconline.com.cn/zhizao/article/1427840.html 、https://www.pconline.com.cn/zhizao/article/1427767.html ；Worktile《在ppt中如何对图片进行划分》：https://worktile.com/insights/sc42ywye4iee8l0ruxv4sakm | 表格等分、3:7 非等分、蒙版镂空、保留原图、等分方式场景对照 |
| V18 | B/C | 《60 个案例搞定 PPT 图片排版》：https://youyedoc.com/news/7855.html | 二等分/三等分/四等分/九等分、任意切割、图片墙 |
| V19 | B/C | 《6 种让 PPT 图片排版好看的方法》：https://www.pptwiki.com/1550179.html | 主图 50–70%、主辅 ≥3:1、大小梯度、负空间文字、光源一致 |
| V20 | B/C | 《幻灯片图片背景的设计技巧与最佳实践》：https://www.6k6k.cn/articles/95104.html | 意在画先、相关性/留白/情绪基调、30–60% 蒙版、双色调、局部裁剪、取色 |
| V21 | C | 《向量检索优化 AI PPT 素材匹配，解决图文错位》：https://www.cn486.com/news/4404332 | 「增长→山峰」错位、断言式标题作锚点、父子分块、RAG 接企业图库 |
| V22 | B/C | LangChain 多模态 RAG 幻灯片模板报道：https://todayforai.com/zh/items/art-7223213c-19e ；MM-BizRAG (ACL 2026) 解读：https://github.com/zhaoyang97/Paper-Notes/blob/main/docs/ACL2026/multimodal_vlm/mm-bizrag_rethinking_multimodal_retrieval-augmented_generation_for_general_purpo.md | 图像摘要 vs 多模态嵌入权衡、结构感知分流、检索表示与生成上下文解耦、dense+BM25+RRF 方向 |
| V23 | A | Qian et al., IEEE TIP《Learning Multiple Relative Attributes with Humans in The Loop》：https://www.cs.ucdavis.edu/~davidson/Publications/TIP_paper.pdf | pairwise 主动学习、局部判断成本低、多属性联合 |
| V24 | B | Hugging Face Blog《When Human Preference Becomes Part of the Training Loop》：https://huggingface.blog/blog/rapidata-live-human-feedback-in-the-training-loop-aligning | 判据显式化、复杂目标拆信号、判断数/一致率/置信度、超时不静默降级 |
| V25 | B/C | Pick-a-Pic / PickScore 中文解读：https://guanweilu.cn/article/5416.html | 绝对打分不稳、相对比较稳定、Bradley-Terry / Elo、成对偏好规模 |
| V26 | C | Google PASTA 交互形态报道：https://tldrocket.com/story/a-collaborative-approach-to-image-generation ；Midjourney 四候选偏好循环解读：http://www.wmrh.cn/news/700622 | 每轮多候选、选择即标注（数字不引用） |
| V27 | C | 《Stable Diffusion 舆情分析案例：情绪—关键词映射词典》：https://devpress.csdn.net/v1/article/detail/152380289 | 情绪→颜色/动作/场景/风格修饰词典（工程实践，仅用于扩 query） |
| V28 | B/C | 《从机械切分到语义分割：构建高精度自动化视觉分发链路》：https://tsight.io/articles/19834999 | 空白带作为安全切分区、固定高度切分易截断、像素级校验 |

---

## 附录 B：与既有文件的关系

| 既有文件 | 关系 |
|---|---|
| `dsh-ppt-plugin-expert-mindset-blueprint.md` | 母文档；本文件是其 §1.2③ 图文适配、§3 M2/M3、§4 S5/S6/S7/S8/S9 的**图片专项细化**，编号隔离、契约兼容 |
| `dsh-ppt-thinking-prompt-pack.md` | 本文件的知识卡可直接作为 P-03（硬句式改写）/ P-12（素材意图）/ P-13（结构化图形）/ P-05（反模式钩子）的输入切片 |
| `dsh-ppt-runtime-system-prompt.md` | **不建议把本文件塞进运行时提示词**；只注入 `IMG-H01/H02/H05/H07/H08/H10/H12` 七张卡的精简倾向句，其余按 `atom_id` 检索 |
| `dsh-ppt-calibration-quiz.md` | §11.3 的 Q1–Q8 可作为图片专项加测题，沿用其 0–3 分锚点与一票否决规则 |
| `README.md` | 分发入口；本文件作为「知识库增补」附件登记，不替换蓝图 |
