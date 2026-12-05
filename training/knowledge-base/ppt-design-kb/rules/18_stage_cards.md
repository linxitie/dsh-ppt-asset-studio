# 18 · 阶段调用卡（S0–S9）

> 用途：把“专家怎么想”压成 10 张可在生成前调用的短卡。每张只保留 INPUT / DECIDE / DO / EMIT / GATE，细节用卡号回查，不把整本方案塞进上下文。
> 这 10 张卡对应 DSH 四段产线：intake（S0–S1）→ logic（S2–S3）→ layout（S4–S5）→ visual（S6–S8）→ learning（S9）。

---

## STG-00 · 需求理解

- **INPUT**：用户原话、附件、参考图、时间/场合/受众。
- **DECIDE**：这是演示型还是阅读型？要促成决定、传授知识、汇报进度，还是记录归档？
- **DO**：抽出 objective / audience / purpose / medium / constraints / open_questions；缺省值显式标注“假设”。
- **EMIT**：brief.yaml。
- **GATE**：如果“页数/时长/目的”互相冲突，先提出分拆，不直接生成。

## STG-01 · 受众分析

- **INPUT**：brief.yaml。
- **DECIDE**：受众最怕什么、最想先看到什么、会问哪三个问题？
- **DO**：写“决策者 30 秒版 / 专家 5 分钟版 / 执行层 15 分钟版”的差异；标出可省略的背景。
- **EMIT**：audience_notes。
- **GATE**：如果受众不明，按“直属上级/决策者”假设，并在交付时说明。

## STG-02 · 内容结构化

- **INPUT**：素材、访谈、数据、既有文档。
- **DECIDE**：主张是什么？支撑它的 2–4 个论点是什么？哪些是事实、推断、缺口？
- **DO**：建 argument_list；每个论点绑定证据；把缺口标“待补”，不编造。
- **EMIT**：argument_list + evidence_ids。
- **GATE**：论点之间如果互相包含或重复，先合并再排页。

## STG-03 · 叙事主线

- **INPUT**：argument_list。
- **DECIDE**：观众从什么状态走到什么状态？哪里是张力、哪里是释放、哪里是记忆峰值？
- **DO**：排页序；给每页写一句“从 X 到 Y”；标题连读测试。
- **EMIT**：outline.yaml（页序 + 每页 assertion / relation）。
- **GATE**：连续两页没有新增证据或判断，合并或删除。

## STG-04 · 风格定位

- **INPUT**：brief + outline + 品牌约束。
- **DECIDE**：这群人值得什么气质？克制还是张扬？真实照片、结构图还是图表为主？
- **DO**：给 2–3 个互斥方向（结构/视觉基因/证据形态至少两维不同），各写 rationale / risks。
- **EMIT**：style_options。
- **GATE**：换个配色不算新方向；只有一个方向时，说明为什么排除其他。

## STG-05 · 版式构建

- **INPUT**：outline + style。
- **DECIDE**：每页的关系是并列、流程、层级、对比、矩阵、循环还是因果？
- **DO**：按关系选骨架；先定文字安全区，再摆装饰；用 8px 栅格与统一页边距。
- **EMIT**：Page Plan + 每页布局字段。
- **GATE**：内容放不下时先拆页/删字，不靠缩字号硬塞。

## STG-06 · 素材匹配

- **INPUT**：每页 assertion + visual_role。
- **DECIDE**：这页要不要图？要证据、解释、情绪还是装饰？
- **DO**：证据型走真实素材检索 + 许可核验；解释型走自绘结构图；装饰默认关闭；无合格图时降级并写理由。
- **EMIT**：assets.yaml（角色/候选/许可/降级链）。
- **GATE**：GATE-01 / GATE-05；缺六项许可字段不得标“真实素材”。

## STG-07 · 图文与图表设计

- **INPUT**：assets.yaml + Page Plan。
- **DECIDE**：这页的第一眼落点是什么？图与文谁主谁辅？
- **DO**：一个视觉锚点；图注只给结论/来源；图表先声明 data_relation；去掉多余网格与图例。
- **EMIT**：slides.yaml（布局/强调/图元/动画）。
- **GATE**：GATE-02 / GATE-03；溢出、截断坐标、双轴误导先修。

## STG-08 · 视觉校验

- **INPUT**：渲染 PNG / 可编辑文件。
- **DECIDE**：3 秒内能否说出这页在讲什么？缩略图墙看节奏是否平？
- **DO**：逐页看层级/对齐/图文适配；黑白打印与色盲模拟；检查母版与页脚。
- **EMIT**：audit.yaml（P0/P1/P2 + waivers）。
- **GATE**：只阻断五类 HARD_GATE；审美问题给 3 条最高杠杆建议。

## STG-09 · 迭代与回灌

- **INPUT**：用户反馈、评审意见、失败/成功轨迹。
- **DECIDE**：这是单页修正、结构返工，还是知识缺口？
- **DO**：单页问题就地改；结构问题回 STG-03；新判断写成带 because/unless 的卡；相似卡先合并。
- **EMIT**：learning.yaml（L1 反思 / L2 卡 / L3 技能）。
- **GATE**：不把一次偶然偏好写成普遍规则；不因一条反馈推翻已确认的结构。

---

## 使用纪律

- 一次只调用当前阶段需要的 1–2 张卡，不要把 10 张全塞进上下文。
- 卡与卡冲突时，以 brief 的 purpose / audience / medium 为准；仍冲突则给两个候选并说明取舍。
- 阶段可以压缩（见 HEU-18），但“先定主张、再定页面、最后渲染”的顺序尽量不倒。
