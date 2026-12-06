# 知识沉淀规范（元文档）

**日期**：2026-12-01
**性质**：项目元文档——规定"怎么把一次性经验变成可复用资产"。本文本身也按本文的规则沉淀。
**适用**：`D:\software\vibe-fullstack-agent` 与 `D:\software\yun_cang` 的所有开发、实验、交接活动。
**来源**：从 2026-11-27 至 12-01 的实际沉淀实践中提炼（S1–S5、D4/D5、MCP 接入、用户管理）。

> 大多数人只写流水账，经验随会话蒸发。本规范的目标是：**新会话的 AI 只拿到这些文档，就能做出和原会话一样的事，且不重蹈覆辙。**

---

## 一、七层沉淀体系（每层解决一个问题）

| 层 | 解决什么问题 | 项目对应文档 | 更新时机 |
|---|---|---|---|
| **1. 流水层** | 发生了什么 | `dev_log.md`（逐条流水）、`project_log.md`（决策事件） | 每次改动 |
| **2. 进度层** | 现在到哪了、还差什么 | `project_steps.md`（勾选清单） | 每次完成事项 |
| **3. 复盘层** | 为什么这么定、踩了什么坑 | `HINDSIGHT-ARCHIVE-*.md`（只读复盘） | 阶段结束 |
| **4. 规则层** | 以后不能/必须怎么做 | `AI-CODE-DISCIPLINE.md` | 发现可抽象的新教训时 |
| **5. 操作层** | 具体怎么操作 | `RUNBOOK-yun_cang.md`、`MCP-使用手册-*.md` | 工具/环境变化时 |
| **6. 复用层** | 下次直接复制 / 先读不现爬 | `MODULE-GENERATION-PROMPTS.md`、`NEW-SESSION-PROMPT.md`、`REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md`、`REFERENCE-vue3-element-admin-raw.scss`（原文本地缓存） | 同一模式出现两次以上；界面/样式类问题先读参考缓存 |
| **7. 接续层** | 换人/换会话怎么办 | `HANDOFF-*.md` | 阶段收尾 |

**关键洞察**：只做第 1 层 = 流水账，等于没沉淀。达到第 7 层才叫"可交接"。

### 各层的写作要点

| 层 | 必须写清 | 不要写 |
|---|---|---|
| 流水 | 日期、版本、做了什么、测试命令与结果、文档改动 | 长篇背景复述 |
| 进度 | 可勾选的 checkbox、优先级分组、责任人 | 实现细节 |
| 复盘 | 最终基线、时间线、坑（根因+教训）、决策（为什么）、文件清单、未闭环项 | 操作步骤（那是手册的事） |
| 规则 | 一句话规则 + 来源链接 + 违反后果 | 具体命令（那是手册的事） |
| 操作 | 命令、预期输出、报错对照、前置条件 | 决策论证 |
| 复用 | 可直接复制的完整 Prompt、占位符说明、选择速查 | 本次执行记录 |
| 接续 | 开场白、当前基线、验收命令、文档索引、未闭环项（按优先级） | 过程细节 |

---

## 二、沉淀动作链（每次做完一件事走一遍）

以 2026-12-01「用户管理」为例，这是标准范例：

```
做完一件事
   ↓
写流水（dev_log 19.5：做了什么、测试、文档）
   ↓
发现坑？
   ├─ 是 → 写复盘（HINDSIGHT-ARCHIVE §4：根因 + 教训）
   │         ↓
   │      能抽象成通用规则？
   │         ├─ 是 → 更新规则层（AI-CODE-DISCIPLINE §7 MCP 纪律）
   │         └─ 否 → 留在复盘层即可
   ↓
操作步骤别人也要用？
   ├─ 是 → 写操作层（MCP-使用手册 §10 端到端实验）
   ↓
同类事做了两次以上？
   ├─ 是 → 提炼复用层（MODULE-GENERATION-PROMPTS 四套模板）
   ↓
阶段收尾
   ↓
更新进度（project_steps 勾选）+ 写接续（HANDOFF）+ 更新导航（README）
```

### 触发规则（快速判断该写哪层）

| 触发事件 | 沉淀到哪 |
|---|---|
| 改了任何文件 | 流水层 |
| 完成一个 checkbox | 进度层 |
| 踩了坑 / 做了取舍 | 复盘层 |
| 坑能抽象成"以后都别这么做" | 规则层 |
| 有人要按步骤操作 | 操作层 |
| 同类事做了两次 | 复用层 |
| 阶段结束 / 要换人 | 接续层 |

---

## 三、四条原则（保证沉淀不变质）

### 3.1 单一事实来源（SSOT）

同一件事**只在一个地方详写**，其它地方放链接。

- 例：MCP 的 18/19 个工具表只在 `MCP-使用手册`，HANDOFF 与归档都指过去。
- 反面：三个文档各写一份工具表，改一个忘两个，很快互相矛盾。

### 3.2 历史快照不改

过期的历史交接**保留原样**，不回头修改。

- 例：`HANDOFF-CODEBUDDY-2026-11-30.md` 写"不要实施 D4"，12-01 已实施，但原文不改——它记录的是**当时的真实状态**，改了就失去审计价值。
- 做法：在**新文档**里标注"该条已过期，现状见 X"，而不是改旧文档。

### 3.3 每条规则标来源

规则层的每一条都带【来源】，冲突时回溯原文。

- 例：`AI-CODE-DISCIPLINE.md` 每条纪律后都有来源文档与章节号。
- 否则规则会变成"谁说的都对"，失去可追溯性。

### 3.4 可复现（命令 + 输出）

任何结论都配**完整命令 + 关键输出**，不写空话。

- 例：归档里"PHPStan 抓出 5 个问题"不是形容词，5 条错误原文与行号都在。
- 例："构建通过"贴 `npm run build` 最后 5 行，不是"应该没问题"。

---

## 四、有效性判断标准

沉淀是否有效，只看一个问题：

> **新会话的 AI 只拿到这些文档，能不能做出和原会话一样的事？**

| 文档状态 | 能否复现 | 缺什么 |
|---|---|---|
| 只有流水层 | ❌ | 知道做了什么，不知道怎么做、不能做什么 |
| 加了操作层 | ⚠️ | 能操作，但不知道边界，可能乱改已修复的东西 |
| 加了规则层 | ✅ 基本能 | 知道边界，但每次要重新组织 Prompt |
| 加了复用层 + 接续层 | ✅ 完整 | 开箱即用，换人零摩擦 |

今天这套体系已达到最后一档（见 `NEW-SESSION-PROMPT.md` + `HANDOFF-2026-12-03-RUNTIME-CLOSED.md`）。

---

## 五、收尾 Checklist（每次阶段结束逐项打勾）

```markdown
- [x] 流水：dev_log 追加本阶段条目（含测试命令与结果）
- [x] 进度：project_steps 勾选已完成项，补新的未闭环项
- [x] 复盘：有坑/取舍则写 HINDSIGHT-ARCHIVE（基线、时间线、坑、决策、文件清单、未闭环）
- [x] 规则：坑能抽象则更新 AI-CODE-DISCIPLINE，并标【来源】
- [x] 操作：别人要用的步骤已写进 RUNBOOK / 使用手册
- [x] 复用：同类事两次以上已提炼成 Prompt 模板
- [x] 接续：HANDOFF 更新（开场白、基线、验收命令、未闭环按优先级）
- [x] 导航：README 文档表已加新文档链接
- [x] 自检：新文档被至少 2 份文档引用；所有本地链接有效；不与其他文档重复详写同一件事
```

---

## 六、命名与组织约定

| 类型 | 命名 | 示例 |
|---|---|---|
| 流水 | `dev_log.md` / `project_log.md` | 固定名，持续追加 |
| 进度 | `project_steps.md` | 固定名 |
| 复盘 | `HINDSIGHT-ARCHIVE-<日期>-<主题>.md` | `HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md` |
| 交接 | `HANDOFF-<日期>-<状态>.md` | `HANDOFF-2026-12-01-FINAL.md` |
| 操作手册 | `RUNBOOK-*.md` / `<主题>-使用手册-<日期>.md` | `MCP-使用手册-2026-12-01.md` |
| 规则 | `AI-CODE-DISCIPLINE.md` | 固定名 |
| 复用 Prompt | `*-PROMPTS.md` / `NEW-SESSION-PROMPT.md` | `MODULE-GENERATION-PROMPTS.md` |
| 元文档 | 本文 `KNOWLEDGE-SEDIMENTATION.md` | 固定名 |

**原则**：日期 + 主题让文档可按时间回溯；固定名让常用入口稳定不变。

---

## 七、相关文档索引

| 文档 | 层级 |
|---|---|
| [dev_log.md](dev_log.md) / [project_log.md](project_log.md) | 流水层（dev_log §19.13–19.37，含本阶段 MCP/P0/分页中文/S4 闸门） |
| [project_steps.md](project_steps.md) | 进度层 |
| [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md) / [HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md) / [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md) / [HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md](HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md) / [HINDSIGHT-ARCHIVE-2026-12-02-MCP-LOCALE-VERIFY.md](HINDSIGHT-ARCHIVE-2026-12-02-MCP-LOCALE-VERIFY.md) / [HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md](HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md) / [HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md](HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md) | 复盘层（12-01 三份 + 12-02 两份 + 12-03 一份 + 12-06 一份：产品分类三级树） |
| [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) | 规则层（含 §4.4 preset 纪律、§4.6 契约优先、§4.7 地基优先、§4.8 界面先查参考） |
| [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) | 规则层（前端统一契约——单一网络出口、分页参数、列表页骨架、§5.1 中文 locale） |
| [PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md) | 规划层（渐进式 TS 引入；仅规划未执行，`verify.ps1` 已先落地但不含 typecheck） |
| [RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md) / [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md) | 操作层（含 `yun_cang/verify.ps1` 六闸门、MCP 用户级配置） |
| [MODULE-GENERATION-PROMPTS.md](MODULE-GENERATION-PROMPTS.md) / [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) | 复用层 |
| [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md) / [HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md](HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md) / [HANDOFF-2026-12-03-RUNTIME-CLOSED.md](HANDOFF-2026-12-03-RUNTIME-CLOSED.md) / [HANDOFF-2026-12-03-CORPORATE-COMPLETE.md](HANDOFF-2026-12-03-CORPORATE-COMPLETE.md) / [HANDOFF-2026-12-02-GATES-CLOSED.md](HANDOFF-2026-12-02-GATES-CLOSED.md) / [HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md](HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md) / [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md) | 接续层（当前主交接 / 12-03 后台能力收口历史基线 / 12-03 preset 闭环历史基线 / 闸门闭环历史基线 / 前端地基历史基线 / preset 改造历史基线） |
| [README.md](README.md) | 总导航 |

---

**一句话**：流水记事实、复盘记原因、规则记边界、手册记操作、模板记复用、交接记接续——七层齐备，经验才不会随会话蒸发。
