# 10 · 设计流程：阶段、输入、判断标准、输出物、检查项

> 本章把「扮演决策师 → 思维导图 → 组织框架」这三句口头流程，展开成 S0–S8 九个**可判定、可落盘、可回放**的阶段，并给出一句话出整册的 9 页流水线契约（对应 v3 停在「骨架 + 审计 + 单页成稿」的缺口）。

---

## 1. 总览

```text
用户提示词
  │
  ├─ S0 解析 ── G0 ──→ DesignSpec.json
  ├─ S1 决策 ── G1 ──→ theme_ref + rule_refs（kb_query 命中）
  ├─ S2 结构 ── G2 ──→ Outline.md（页序 + 主张句 + 证据类型）
  ├─ S3 规格 ── G3 ──→ theme.json（色/字/栅格/效果白名单）
  ├─ S4 排版计划 ─ G4/GAT-C ─→ Plan.json（9 页，逐元素 capability_level）
  ├─ S5 单页成稿 ─ G5 ──→ PageSpec_01..N.json + 渲染图
  ├─ S6 整册组装 ─ G6 ──→ <主题>_<场景>_vN.pptx
  ├─ S7 四层审计 ─ G7 ──→ AuditReport.json（失败码 + 待人工项）
  └─ S8 交付回流 ─────→ 三行交付说明 + CHANGELOG + 规则更新
```

**闸门通则 `GAT-0`**：任一 Gate 不通过 → 回到本阶段重试（≤2 次）→ 仍失败则输出失败码 + 待人工项并停止，**禁止跨阶段硬闯、禁止静默降级**（`HARD-05`）。每个 Gate 的结果写入 `AuditReport.gates[]`。

---

## 2. 阶段契约表（逐阶段可执行）

| 阶段 | 输入 | 动作 | 判断标准（通过条件） | 输出物 | 检查项 | 失败处理 |
|---|---|---|---|---|---|---|
| `FLW-00` S0 提示词解析 | 用户原始提示词、历史偏好、附件素材 | 抽 14 个槽位（`SPC-*`）；关键词→检索词；冲突检测；缺项按场景默认值补全并**显式声明** | 必填 4 槽（scene/audience/goal/output）齐全或已声明默认值；冲突已报 `CNF-*` | `DesignSpec.json` | `GAT-0`：无未声明缺项；`rule_refs` 3–6 条；`pending_manual` 已初始化 | 缺 4 槽且无法推断 → 一次性问用户 3 个问题（场合/受众/目标），不反复追问 |
| `FLW-01` S1 场景与风格决策 | DesignSpec、decision-tables.json、规则块 | 查表定 `scene_preset` / `style_preset` / 深浅基调 / 页数 / 色板 / 字体阶梯；`kb_query` 取 3–6 块规则 | 场景×风格不在 `CNF-*` 禁配表；基调与「演示/传阅/打印」一致 | `decision.json`（theme_ref + rule_refs + 冲突记录） | `GAT-1`：色板对比度预检通过；`false` 需求已列入 pending_manual | 禁配 → 报 `CNF-02` 给替代方案；用户坚持 → 记录覆盖，但 `HARD-*` 不可覆盖 |
| `FLW-02` S2 内容结构化 | 主张、素材、数据、页数预算 | 选叙事模型（SCQA/金字塔/总分/递进/并列/时间线）→ 排页序 → 每页写主张句、证据类型、来源 | 只读页标题能复述整套论证；每页 1 个主张；论据 MECE；数据有来源 | `Outline.md`（N 行表：id/role/claim/evidence/source/时间） | `GAT-2`：标题 100% 判断句；无编造数据（缺失写「待补充」）；页数≤预算 | 标题为话题名 → `F01` 自动改写；数据无来源 → 列入待人工，不生成假数 |
| `FLW-03` S3 视觉规格 | 决策结果、品牌 VI/参考 deck | 生成 theme.json；锁定色板/字体/栅格/图标风格/效果白名单；估算文本容量 | 所有数值来自 decision-tables 或参考 deck；对比度全部通过；字体为系统自带或开源可商用 | `theme.json` | `GAT-3`：色值集合 ⊆ 色板∪中性色；字号阶梯唯一；字体授权已标注 | 参考 deck 存在 → 完全对齐其规格，不自创模板（`PRN-11`、`ANT-11`） |
| `FLW-04` S4 排版计划 | Outline + theme | 为每页分配 `layout_id`、元素清单、坐标预算、能力等级、检查项、来源行 | 相邻两页版式不同；每页元素带 `capability_level`；`false` 项不在渲染队列；`semi` 项有 precondition+verify | `Plan.json`（9 页基准） | `GAT-4`：版式不重复；`GAT-C` 防虚报闸门通过；每页有 checks[] | 出现 `false` 标 done → 拒绝并修正（`CAP-00`）；semi 前置不满足 → 标「待人工确认」 |
| `FLW-05` S5 单页成稿 | Plan 单页 + 素材池 | 生成 PageSpec（元素级坐标/样式/内容）→ 渲染 → 出缩略图 | 元素全部落在安全区；无溢出/重叠；文本可编辑；对比度达标 | `PageSpec_NN.json`、`render/slide-NN.png` | `GAT-5`：10% 溢出余量已应用；随机点选 3 类对象确认为原生 | 溢出 → 按 `FIX-01`：删信息→拆页→最后缩字号；字体替换 → 换系统字体 |
| `FLW-06` S6 整册组装 | 全部 PageSpec + 素材 | 套母版、页码、导航条、备注、来源行、素材归档；生成 pptx；后处理修复 | 页码连续；备注含讲稿；素材路径相对且存在；ISO 29500 校验通过、打开不弹「需要修复」 | `<主题>_<场景>_vN.pptx` + `assets/` | `GAT-6`：`validate_strict` 通过；zip 结构合法；id 无冲突（`ENG-03`） | 校验失败 → 按 `ENG-03` 逐项修复后重跑，最多 2 次 |
| `FLW-07` S7 四层审计 | pptx + 渲染图 + Plan | 结构/事实/视觉/交付四层检查（自动项跑代码，人工项列清单） | `AUD-*` 自动项全通过；人工项已明确列出且用户可见 | `AuditReport.json` | `GAT-7`：无 P0 失败码；渲染图逐页看过（含 50% 缩放） | P0 失败 → 回对应阶段（不整册重来）；P1 → 记录并列入交付说明 |
| `FLW-08` S8 交付与回流 | 审计通过产物 | 三行交付说明；反馈按元素归档；反模式表追加；版本号 +1；upsert | 交付说明含「已完成/需确认/下一步」；false 项单独列明；CHANGELOG 已追加 | `DELIVERY.md`、`CHANGELOG`、更新后的分册 | `GAT-8`：用户能一句话续跑（如「素材放好了，继续」从 S5 接） | 反馈是新否决项 → 追加 `ANT-26+` 并跑回归集 `AUD-21` |

---

## 3. 四个输出物的字段契约

### OUT-01 · DesignSpec.json（S0 产物）

```json
{
  "version": "4.0",
  "request_id": "20261127-001",
  "raw_prompt": "<用户原话，原样保留>",
  "scene": "工作汇报",
  "audience": "董事会/高管",
  "goal_claim": "Q3 收入超预算 8%，建议把 Q4 投放向华东追加 20%",
  "deliver_mode": "现场演示+会后传阅",
  "duration_min": 12,
  "pages": 9,
  "aspect": "16:9",
  "brand": { "has_vi": false, "primary_hex": null },
  "tone": "稳重、克制、数据导向",
  "data": [ { "name": "Q3 收入", "value": null, "source": "待补充", "unit": "万元" } ],
  "assets": [],
  "motion": "低",
  "output": "pptx 可编辑",
  "constraints": ["不使用外购字体", "每页必须有结论条"],
  "defaults_applied": ["duration_min", "motion"],
  "conflicts": [],
  "rule_refs": ["SCN-01", "HIR-02", "CHT-06", "TXT-07", "AUD-02"],
  "pending_manual": [],
  "capability_summary": { "auto": 0, "semi": 0, "false": 0 }
}
```

### OUT-02 · Plan.json（S4 产物，9 页基准）

```json
{
  "theme_ref": "PAL-01_business_navy",
  "narrative": "结论-差距-原因-证据-方案-计划-请求",
  "pages": [
    {
      "id": "P01",
      "role": "封面",
      "claim": "Q3 经营分析：收入超预算 8%，建议追加华东投放",
      "evidence_type": "主张",
      "layout_id": "LAY-01",
      "elements": [
        { "type": "text", "role": "主标题", "capability_level": "auto", "style_token": "type.cover_title" },
        { "type": "shape", "role": "底色块", "capability_level": "auto", "style_token": "color.surface" }
      ],
      "checks": ["AUD-02", "AUD-07", "AUD-04"],
      "sources": []
    },
    {
      "id": "P02",
      "role": "高层摘要",
      "claim": "Q3 收入超预算 8%，超预期主要来自华东区六成新增",
      "evidence_type": "三个并列结论",
      "layout_id": "LAY-06",
      "elements": [ { "type": "text", "role": "KPI 三连", "capability_level": "auto" } ],
      "checks": ["AUD-01", "AUD-06"],
      "sources": ["财务部 Q3 经营快报（待补充页码）"]
    }
  ],
  "capability_gate": { "false_items": [], "semi_items": [], "blocked": false }
}
```

### OUT-03 · theme.json（S3 产物，单一主题源）

```json
{
  "frame": { "w": 13.333, "h": 7.5, "unit": "in" },
  "safe_area": { "x0": 0.8, "x1": 12.53, "y0": 1.25, "y1": 6.6 },
  "grid": { "columns": 12, "gutter": 0.3, "margin": 0.8 },
  "color": {
    "bg": "#FFFFFF", "surface": "#F5F7FA", "primary": "#0A2E5C",
    "secondary": "#4A6FA5", "accent": "#E8752C", "text": "#333333",
    "muted": "#767676", "positive": "#C0392B", "negative": "#1E7A46"
  },
  "type": {
    "family_cn": "微软雅黑", "family_en": "Arial",
    "cover_title_pt": 48, "page_title_pt": 36, "subtitle_pt": 26,
    "body_pt": 20, "footnote_pt": 14, "chart_label_pt": 12,
    "line_spacing": 1.3, "title_weight": "Bold", "body_weight": "Regular"
  },
  "shape": { "corner_radius_px": 8, "stroke_pt": 1.5, "shadow": "blur3/1.6pt/32%" },
  "icon": { "library": "linear-unified", "stroke_pt": 1.5, "size_px": 32 },
  "effects_whitelist": ["vertical-two-stop-gradient", "soft-shadow", "solid-fill"],
  "effects_blacklist": ["3d", "glow", "big-shadow", "rainbow", "chevron"]
}
```

> 注：`positive/negative` 在**金融/股市**场景按中国习惯「红涨绿跌」；其他场景避免红绿承载语义（`COL-07`）。

### OUT-04 · PageSpec / AuditReport

```json
{
  "page_id": "P05",
  "elements": [
    { "type": "textbox", "x": 0.8, "y": 1.25, "w": 11.73, "h": 0.7,
      "style_token": "type.page_title", "content": "华东贡献六成新增收入",
      "capability_level": "auto", "constraint": "baseline-10%-slack" },
    { "type": "chart.bar", "x": 0.8, "y": 2.1, "w": 7.4, "h": 4.0,
      "style_token": "chart.primary_gray", "capability_level": "auto",
      "constraint": "native-shape; takeaway-required" },
    { "type": "textbox", "x": 8.5, "y": 2.1, "w": 4.03, "h": 0.9,
      "style_token": "chart.takeaway", "content": "华东新增占比 61%，环比 +9pct",
      "capability_level": "auto" }
  ],
  "source_line": { "text": "数据来源：财务部 Q3 经营快报（待补充）", "pt": 12, "color": "#A6A6A6" }
}
```

```json
{
  "gates": [ { "id": "GAT-C", "result": "pass" }, { "id": "GAT-5", "result": "pass" } ],
  "checks": [ { "id": "AUD-04", "result": "pass", "detail": "min contrast 5.8:1" } ],
  "failures": [ { "code": "F09", "page": "P07", "severity": "P1", "fix": "拆页" } ],
  "manual_items": [ { "cap_id": "CAP-F01", "spec": "场景还原式封面图：16:9、主体右侧留白、低饱和" } ],
  "deliverable": "Q3经营分析_董事会_v1.pptx"
}
```

---

## 4. FLW-05 · 9 页整册流水线（一句话出整册）

v3 只做到「骨架 + 审计 + 单页成稿」，v4 把 Plan 直接接成完整册。默认 9 页，可按 `BAS-12` 增减；**页序可变，但 `P01/P02/P09` 的角色不可省**。

| 页 | role | 主张句模板 | 证据类型 | 默认版式 | 关键检查 |
|---|---|---|---|---|---|
| P01 | 封面 | 主题 + 一句核心主张 | 主张 | `LAY-01` 全图/分屏封面 | `AUD-02` `AUD-04` |
| P02 | 高层摘要 | 结论 + 关键数字 + 请求 | 3 条并列结论 | `LAY-06` KPI 三连 | `AUD-01` |
| P03 | 目录/导航 | 3–4 个章节（用结论句，非名词） | 结构 | `LAY-03` 章节列表 | `AUD-11` |
| P04 | 现状/背景 | 与目标的差距（含数字） | 基准数据 | `LAY-04` 左图右文 | `AUD-12` |
| P05 | 证据一 | 主驱动因素是什么 | 图表（比较/趋势） | `LAY-07` 图表为主 | `CHT-06` |
| P06 | 证据二 | 第二驱动因素/根因 | 图表或对比表 | `LAY-08` 对比双栏 | 相邻版式不重复 |
| P07 | 方案 | 建议做什么、预期收益 | 3 条措施 + 数字 | `LAY-05` 三栏 | `AUD-06` |
| P08 | 计划/风险 | 里程碑、Owner、风险缓释 | 时间轴/表格 | `LAY-10` 时间轴 | 来源行 |
| P09 | 封底/行动 | 一句话行动号召 + 联系方式 | CTA | `LAY-02` 极简收尾 | `AUD-17` |

场景化替换规则：
- 路演 → 插入「市场、产品、团队、财务、融资」5 页，压缩背景页（`SCN-03`）。
- 答辩 → 插入「方法、结果、创新点、参考文献」，禁用花哨动效（`SCN-06`）。
- 教学 → 每 8–10 分钟插入「示例/练习/复盘」页，页数 20–30（`SCN-07`）。
- 发布会 → 超宽屏、大图少字、产品页占 40%，章节页可深色（`SCN-04`）。
- 邻页版式重复时，按 `LAY-09` 从版式库换一个同信息容量的版式，不改内容。

---

## 5. 闸门 `GAT-*` 与防虚报闸门 `GAT-C`

| ID | 名称 | 自动判定 | 不通过动作 |
|---|---|---|---|
| `GAT-0` | 槽位完整 | 4 必填槽齐全或已声明默认值 | 一次性补问 3 个问题 |
| `GAT-1` | 场景风格兼容 | 查 `CNF-*` 禁配表 + 对比度预检 | 报冲突 + 替代方案 |
| `GAT-2` | 结构成立 | 页标题 100% 判断句、每页 1 主张、无编造数据 | 自动改写标题 / 列待人工 |
| `GAT-3` | 主题合法 | 色值 ⊆ 色板、字号阶梯唯一、字体授权 OK | 回到 theme 生成 |
| `GAT-4` | Plan 完整 | 邻页版式不同、每页 checks[]、来源行存在 | 重排版式 |
| `GAT-C` | **能力诚实** | 扫描全部元素：`false` 未标 done、不在渲染队列；`semi` 有 precondition+verify；`pending_manual` 与 `false` 数量一致 | 拒绝交付并修正 Plan；这是 v4 新增的硬闸门 |
| `GAT-5` | 单页几何 | 安全区内、无溢出/重叠、10% 余量、原生对象 | 按 `FIX-01` 修复 |
| `GAT-6` | 文件合法 | pptx 通过 ISO 29500 校验、打开不弹修复、id 无冲突 | 按 `ENG-03` 修复 |
| `GAT-7` | 审计通过 | 无 P0 失败码、人工项已列明、渲染图逐页看过 | 回对应阶段，不整册重来 |
| `GAT-8` | 可续跑 | 交付说明含三行、可从 S5 续跑 | 补齐产物路径 |

---

## 6. 产物命名与落盘

```text
output/<request_id>/
  S0/DesignSpec.json  S1/decision.json  S2/Outline.md  S3/theme.json
  S4/Plan.json        S5/PageSpec_01..09.json  S5/render/slide-NN.png
  S6/<主题>_<场景>_vN.pptx  S6/assets/
  S7/AuditReport.json  S8/DELIVERY.md
CHANGELOG.md（只追加）
```

命名规范：`<主题>_<场景>_vN.pptx`；保留历史版本不覆盖；素材使用相对路径；有版权的参考 deck 只入库提取的规格数值，不入库原件。

---

## 7. 返工与回流细则

1. 用户反馈按**元素**归档，不按页码：字体问题 → `30_layout_hierarchy.md`；颜色 → `40_color_background.md`；图片 → `50_visual_elements.md`；图表 → `60_charts_motion.md`；能力虚报 → `70_capability_engineering.md`。
2. 若是新否决项 → 追加 `ANT-26+` 并写原判词 → 同步 `decision-tables.json` → README 检索表补词 → 版本号 +1 → 跑 `AUD-21` 回归集（3 条固定提示词）。
3. 返工从**失败阶段**继续：如 P07 数据错误，只重跑 S2（该页）→ S5 → S6 → S7，不重做整册。
4. 每次交付说明只写三行：改了什么 / 需用户确认什么 / 下一步怎么续跑；有 `false` 项再追加一行人工清单。
