# 交接：多项目类型（preset）架构改造完成（2026-12-01）

**适用**：P1–P4b 全部完成后的接手入口。本文自包含，读完即可开工。
**性质**：接续层文档（七层沉淀体系）。回答"现在到哪了、还能做什么、怎么验收"。
**复盘**：[HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md)（为什么这么定、踩了什么坑、验证证据）
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（动手前必读）
**上游交接**：[HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md)（12-01 上午基线；本文是它之后的增量）

---

## 一、新会话开场白（直接复制给 AI）

```text
先读 D:\software\vibe-fullstack-agent\HANDOFF-2026-12-01-PRESET-COMPLETE.md
和 AI-CODE-DISCIPLINE.md，确认 2026-12-01 的 preset 架构改造（P1–P4b）已完成，
全量测试 18 文件 96/96 通过，企业官网最小验证版已跑通且真实调用模型验证了校验链路。

不要重做 P1–P4b，不要重新生成 yun_cang，不要改 src/ 内核除非我明确指定。
下一步只做本文「六、未闭环项」里的任务，每完成一项立即跑对应验收命令。
动手前先读 AI-CODE-DISCIPLINE.md，遵守硬边界与三层验收。
不要 git commit / push，是否提交由我决定。
```

---

## 二、当前基线（核对无误再动手）

### 2.1 两个仓库与工作区

| 项 | 值 |
|---|---|
| 工具仓库（工作区） | `D:\software\vibe-fullstack-agent`（生成器，零依赖 Node ESM） |
| 生成项目（工作区外） | `D:\software\yun_cang`（云仓，写它需额外授权） |
| Shell | 一律 `pwsh`，不用 `powershell.exe` |
| 测试 | 逐文件跑，不用 `node --test test/` 一次性跑 |

### 2.2 改造成果

生成器已从"云仓专用"变为"内核 + 可插拔项目类型包"：

- **内核**（通用稳定）：CLI 流程、模型调用、补丁校验、模板引擎、骨架注入机制、文件安全、费用估算
- **preset 包**（可插拔）：`presets/<name>.json` 清单 + profile + 骨架模块 + 模板目录 + 专属提示词
- **已有 2 个 preset**：`warehouse-mysql84`（云仓，完整）、`corporate-site`（企业官网，最小验证版）

**架构判据已达成**：新增项目类型只加包、不改 `src/`（P4b 验证时仅 3 处 fallback 补齐，之后真正零改动）。

### 2.3 Git 状态

- 本次改造所有文件均未提交（按纪律不自行 commit/push）
- 是否提交由项目所有者决定

---

## 三、验收命令（继续工作时按此复核）

### 3.1 生成器（在工具仓库执行）

```powershell
cd D:\software\vibe-fullstack-agent

# 全量测试（逐文件）
Get-ChildItem test -Filter *.test.js | ForEach-Object { $out = node $_.FullName 2>&1 | Out-String; $pass = [regex]::Match($out, '(?m)^# pass (\d+)').Groups[1].Value; $fail = [regex]::Match($out, '(?m)^# fail (\d+)').Groups[1].Value; "$($_.Name): pass=$pass fail=$fail" }
# 期望：18 文件，合计 96/96，全部 fail=0

# demo 回归
node src/index.js --project . --demo
# 期望：技术栈档案 PHP ThinkPHP + Vue 全栈，89 个可见文本文件

# preset 资源体检
node scripts/validate-project.js ..\yun_cang --preset warehouse-mysql84
# 期望：✅ 结构校验通过（5 个 drift 是 yun_cang 历史人工改动，非错误）

# 骨架构建脚本两种模式等价
node scripts/build-skeleton-public.js --check
node scripts/build-skeleton-public.js --preset warehouse-mysql84 --check
# 期望：两条输出一致（历史 drift 相同）
```

> 不要用 `npm start -- --project . --demo`，本机 npm 报 `EUNKNOWNCONFIG`，直接用 `node src/index.js ...`。

### 3.2 新增 preset 的最小验证（不调用模型）

```powershell
node test/p4b-corporate.test.js
# 期望：6/6 pass —— 验证清单加载、profile 无库存、骨架导出、校验独立、模板按包加载、提示词无云仓需求
```

### 3.3 真实生成（会花钱，谨慎）

```powershell
node src/index.js -- init <新目录> preset corporate-site
# 会真实调用模型（约 $0.008–0.017/次），产出需输入 CREATE 才写盘
# 首次建议用可丢弃目录，并准备好校验拦截
```

---

## 四、如何新增一个项目类型（操作指南）

以新增 `<new-preset>` 为例，**内核零改动**：

1. **`presets/<new-preset>.json`**：清单，声明 `resources`（profile / skeleton_module / templates_dir / init_prompt 可选）
2. **`profiles/<new-preset>.json`**：项目规格（技术栈、数据模型、模块、安全边界）
3. **`src/skeleton.<name>.js`**：骨架模块，必须导出 `injectSkeleton`、`validateGeneratedStructure`、`SKELETON_FILES`
   - 可复用云仓骨架：`import { SKELETON_FILES, injectSkeleton } from './skeleton.js'`
   - 校验规则自己写，去掉不属于该项目类型的专属项
4. **`src/templates-<name>/`**：模板目录，**沿用内核约定的 7 个模块名**（`api/model/validate/controller/service/view/route`），每个模块一个 `profile.json` + `.tpl`
5. **`init-prompt-<name>.md`**：专属生成提示词
6. **`test/<name>.test.js`**：离线单测，验证资源齐全、校验独立、模板按包加载

**坑提醒**：
- 模板模块名不能自创（曾建 `news/` 目录不被加载，改用 `model/`）
- 提示词测试正则别误伤否定句
- `init-prompt.md` 路径已支持清单声明，不用再改内核

---

## 五、文档索引（按用途）

| 用途 | 文档 |
|---|---|
| **preset 改造接手入口** | 本文 `HANDOFF-2026-12-01-PRESET-COMPLETE.md` |
| **12-01 上午基线** | [HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md)（MCP/用户管理/P0-P3） |
| **preset 改造复盘** | [HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md)（决策/坑/证据） |
| **preset 任务卡** | [HANDOFF-PRESET-2026-12-01.md](HANDOFF-PRESET-2026-12-01.md)（P1–P4b 逐卡） |
| **动手前纪律** | [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) |
| **知识怎么沉淀** | [KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md) |
| **新会话开场** | [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) |
| **逐条流水** | [dev_log.md](dev_log.md) §19.13–19.19 |
| **进度勾选** | [project_steps.md](project_steps.md) |
| **生成器用法** | [README.md](README.md) |
| **前台 Tailwind 决策** | `dev_log.md` §19.14（暂不引入，作为 preset 包级选项） |

---

## 六、未闭环项（按优先级，从这里继续）

### P0 · 云仓侧用户确认（AI 无法代劳，未变）

| # | 事项 | 怎么做 |
|---|---|---|
| 1 | CodeBuddy 重连两个 MCP 并各问一次 | MCP 面板重连；问「看一下 `yc_products` 表结构」和「生成一个状态下拉的 es-form 配置」 |
| 2 | 浏览器确认 `/admin/users` 渲染与真实数据 | 登录 → `/admin/users` → 看是否显示 `songxian/超级管理员`；F12 看 console |

### P1 · 企业官网补全（需用户定义需求）

| # | 事项 | 说明 |
|---|---|---|
| 3 | 补全 `corporate-site` preset | 当前是最小验证版（首页+新闻+后台新闻）。完整版需定义：产品/案例模块、新闻分类、视觉细化（`site.css` + `visual_spec`）、更多页面 |
| 4 | 前台视觉方案落地 | 按 §19.14 决策，用骨架 `site.css` + `visual_spec`，不引入 Tailwind |
| 5 | 用新 preset 真实生成一次并写盘 | 当前只验证了"校验拦截未写盘"；需完整生成 → 装依赖 → 建库 → 构建 → 浏览器验 |

### P2 · 工程闸门（未变）

| # | 事项 | 说明 |
|---|---|---|
| 6 | S4 闸门剩余 | ESLint 边界规则（views 不得直接 import request）、stylelint（禁 inline `style="width:"`）、`verify.ps1` |
| 7 | `get_routes` group 前缀缺陷 | think8-mcp 静态正则丢 `api/admin` 前缀；可选提 issue 或本地改 vendor |

### P3 · 其他（未变）

| # | 事项 | 说明 |
|---|---|---|
| 8 | es-plus 是否固化进生成器 | 重开 D4 评估（当前结论：不进主链路） |
| 9 | D5 离线降级档 | 需拿到 MiniCPM5-1B 的 GGUF 后再谈 |

---

## 七、交接确认清单（接手人逐项打勾）

- [ ] 已读本文与 `AI-CODE-DISCIPLINE.md`
- [ ] 已确认 P1–P4b 已完成，不要重做
- [ ] 已跑 §3 验收命令，18 文件 96/96 通过
- [ ] 明白"新增项目类型只加包、不改 `src/`"是架构判据，不是偷懒
- [ ] 知道 §4 新增 preset 的 6 步操作与 3 个坑提醒
- [ ] 明白 P0 两项需用户确认，AI 无法代劳
- [ ] 知道不自行 commit/push，是否提交由项目所有者决定

---

**一句话**：生成器已从"云仓专用"变成"内核 + 可插拔项目类型包"，P1–P4b 全部完成、96/96 测试通过、企业官网最小验证版已跑通；下一步从本文 §6 的 P0 开始，每完成一项立即跑 §3 验收命令。
