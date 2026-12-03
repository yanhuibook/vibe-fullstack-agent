# 交接：preset 架构改造完成 + 前端契约固化（2026-12-01/02）

**适用**：**历史基线**（2026-12-02 起）。当前主入口已升级为 [HANDOFF-2026-12-03-CORPORATE-COMPLETE.md](HANDOFF-2026-12-03-CORPORATE-COMPLETE.md)（企业官网 preset 闭环、MCP 平替、状态回写）。本文保留 P1–P4b 改造与 12-02 上午契约固化的原始记录。
**性质**：接续层文档（七层沉淀体系）。回答"现在到哪了、还能做什么、怎么验收"。
**复盘**：[HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md)（preset 改造）· [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md)（表格空白修复）
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（动手前必读，含 §4.6 契约优先）
**契约**：[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)（**写前端代码前必读**）
**上游交接**：[HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md)（12-01 上午基线；本文是它之后的增量）

---

## 一、新会话开场白（直接复制给 AI）

```text
先读 D:\software\vibe-fullstack-agent\HANDOFF-2026-12-01-PRESET-COMPLETE.md、
AI-CODE-DISCIPLINE.md、FRONTEND-CONTRACT.md，确认：
- 2026-12-01 的 preset 架构改造（P1–P4b）已完成，全量测试 18 文件 96/96 通过；
- 用户管理表格空白已修复，我已浏览器确认显示 2 条数据（P0 #2 闭环）；
- 2026-12-02 前端统一契约已固化（FRONTEND-CONTRACT.md + scripts/validate-contract.js），
  契约优先是最高纪律：契约里有的照抄，没有的才写新代码，写完回写契约。

不要重做 P1–P4b，不要重新生成 yun_cang，不要改 src/ 内核除非我明确指定。
写任何前端代码前先查 FRONTEND-CONTRACT.md；发现存量违规报告给我，不自行"顺手修"。
下一步只做本文「六、未闭环项」里的任务，每完成一项立即跑对应验收命令。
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

# 前端契约校验（改前端代码后必跑）
node scripts/validate-contract.js D:\software\yun_cang\resources\admin\src
# 期望：退出码 0（存量 6 处违规已于 2026-12-02 全部收敛，见 dev_log §19.24）。
# 任何新增违规都不允许，必须用契约写法修复。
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
| **动手前纪律** | [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（§4.6 契约优先） |
| **前端统一契约** | [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)（写前端代码前必读，契约里有的照抄） |
| **契约校验脚本** | `scripts/validate-contract.js <admin-src-dir>`（退出码 0 才通过） |
| **TS 渐进引入规划** | [PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md)（仅规划未执行；三档工作量 0.5–1.5h / 2–4h / 10–16h） |
| **界面布局参考** | [REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md)（vue3-element-admin 页面壳/令牌化规范；界面从草稿到产品的借鉴依据） |
| **界面布局第 1 步** | `dev_log.md` §19.26（布局令牌 + `PageContainer.vue` + 契约 §8 已落地，验证通过） |
| **界面布局第 2 步** | `dev_log.md` §19.27（6 个后台页迁移到 PageContainer，验证通过） |
| **界面布局第 3 步** | `dev_log.md` §19.28（分页 sizes 切换 + 防越界，验证通过） |
| **界面布局第 4 步** | `dev_log.md` §19.29（框架令牌化 + 菜单数据源 + 卡片化，验证通过） |
| **favicon 500 修复** | `dev_log.md` §19.31（SVG favicon + router.php 缺失静态资源 404，生成器源头同步，96/96） |
| **登录页重做 + 参考纪律** | `dev_log.md` §19.33（按 vue3-element-admin 源码重做 Login.vue；纪律 §4.8 + 参考 §5 + 契约 §8.5 同步） |
| **输入 focus + 开源原文落盘** | `dev_log.md` §19.34（tokens.css 三态 box-shadow；`REFERENCE-vue3-element-admin-raw.scss` / `STYLE-ANALYSIS.md` 本地缓存；纪律 §4.8 先读本地） |
| **知识怎么沉淀** | [KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md) |
| **新会话开场** | [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) |
| **逐条流水** | [dev_log.md](dev_log.md) §19.13–19.26 |
| **进度勾选** | [project_steps.md](project_steps.md) |
| **生成器用法** | [README.md](README.md) |
| **前台 Tailwind 决策** | `dev_log.md` §19.14（暂不引入，作为 preset 包级选项） |
| **用户管理表格空白修复** | [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md)（es-plus 字段映射根因与修复；待浏览器确认） |

---

## 六、未闭环项（按优先级，从这里继续）

### P0 · 云仓侧用户确认（AI 无法代劳，未变）

| # | 事项 | 怎么做 |
|---|---|---|
| 1 | CodeBuddy 重连两个 MCP 并各问一次 | MCP 面板重连；问「看一下 `yc_products` 表结构」和「生成一个状态下拉的 es-form 配置」 |
| ~~2~~ | ~~浏览器确认 `/admin/users` 渲染与真实数据~~ ✅ **已完成（2026-12-02）** | 用户刷新后确认显示 2 条数据（`xiaozhang`、`songxian/超级管理员`）。修复归档见 [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md)。 |

### P1 · 企业官网补全（需用户定义需求）

| # | 事项 | 说明 |
|---|---|---|
| 3 | 补全 `corporate-site` preset | 当前是最小验证版（首页+新闻+后台新闻）。完整版需定义：产品/案例模块、新闻分类、视觉细化（`site.css` + `visual_spec`）、更多页面 |
| 4 | 前台视觉方案落地 | 按 §19.14 决策，用骨架 `site.css` + `visual_spec`，不引入 Tailwind |
| 5 | 用新 preset 真实生成一次并写盘 | 当前只验证了"校验拦截未写盘"；需完整生成 → 装依赖 → 建库 → 构建 → 浏览器验 |

### P2 · 工程闸门（12-02 收窄）

| # | 事项 | 说明 |
|---|---|---|
| 6 | S4 闸门剩余（**范围收窄**） | `scripts/validate-contract.js` 已覆盖原 S4 的部分能力：C5=禁 inline width（原 stylelint 职责）、C2/C3/C4=请求与分页边界（原 ESLint 职责）。剩余：把这些规则接进 `verify.ps1` 串起 php -l / PHPStan / build / 结构校验 / 契约校验 / 冒烟；是否还需独立 ESLint/stylelint 由用户定 |
| ~~7~~ | ~~存量契约违规收敛~~ ✅ **已完成（2026-12-02）** | 6 处违规全部修复：users 页迁回契约骨架（新增 `api/users.api.js`、删 `schema.js`）、`hook.js` 接入 useTable、`useTable` 发 page_size、Login 去 inline width。契约校验退出码 0、build 通过、96/96 全绿。详见 `dev_log.md` §19.24。**浏览器实测待用户确认** |
| 8 | `get_routes` group 前缀缺陷 | think8-mcp 静态正则丢 `api/admin` 前缀；可选提 issue 或本地改 vendor |

### P3 · 其他（未变）

| # | 事项 | 说明 |
|---|---|---|
| 9 | es-plus 是否固化进生成器 | 重开 D4 评估（当前结论：不进主链路）。注意：契约优先已规定 es-plus 只能经 `main.js` 桥接，固化评估须以此为前提 |
| 10 | D5 离线降级档 | 需拿到 MiniCPM5-1B 的 GGUF 后再谈 |

### P4 · 前端 TypeScript 化（2026-12-02 新增规划，未执行）

| # | 事项 | 说明 |
|---|---|---|
| 11 | 档① 最小门禁（观察态） | 见 [PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md) §6：装 `typescript`/`vue-tsc` + `tsconfig.json`（allowJs/checkJs:false）+ `typecheck` 脚本 + `verify.ps1`；**0.5–1.5h**，typecheck 独立于 build 不阻断开发。需用户授权改 `yun_cang` |
| 12 | 档② 新代码强制 TS | 新模块用 `lang="ts"`，写进契约与纪律；补 `components.d.ts`/`env.d.ts`；2–4h |
| 13 | 档③ 存量迁移 | 24 文件约 800 行，10–16h；先迁 `request.js`/`useTable.js` 解锁全链路 any；清零后 typecheck 升硬门禁 |

### P5 · 界面产品化（2026-12-02 新增，第 1 步已完成）

| # | 事项 | 说明 |
|---|---|---|
| ~~14~~ | ~~第 2 步：逐页迁移到 PageContainer~~ ✅ **已完成（2026-12-02）** | 6 个后台页按契约 §8 迁移（users/logs/warnings/products/settings/dashboard），去自写 `<h2>`、分区归位；Login 为独立登录卡片页不套壳。契约校验 26 文件通过、build 成功、lint 0 错。详见 `dev_log.md` §19.27 |
| ~~15~~ | ~~第 3 步：增强 PaginationBar~~ ✅ **已完成（2026-12-02）** | sizes 切换（10/20/50）回第 1 页、`useTable` 响应式 pageSize + 总数变化防越界，4 个列表页接入。契约校验/build/lint 全绿；浏览器实测待用户确认。详见 `dev_log.md` §19.28 |
| ~~16~~ | ~~第 4 步：视觉打磨~~ ✅ **已完成（2026-12-02）** | 路由 meta 驱动菜单/面包屑、AdminLayout 去 inline style + 图标、主题令牌 + 页面卡片化、dashboard/Login 令牌化；契约 §5/§6#3/§8.5 回写。契约校验/build/lint 全绿。详见 `dev_log.md` §19.29 |
| 17 | 第 5 步：浏览器逐页验收 | 用户侧确认 7 个页面视觉 + 交互（分页 sizes、搜索、增删改），AI 无法代劳 |

---

## 七、交接确认清单（接手人逐项打勾）

- [ ] 已读本文、`AI-CODE-DISCIPLINE.md` 与 `FRONTEND-CONTRACT.md`
- [ ] 已确认 P1–P4b 已完成，不要重做；用户管理 P0 #2 已浏览器确认闭环
- [ ] 已跑 §3 验收命令，18 文件 96/96 通过，并跑过契约校验（存量违规已清零，退出码 0）
- [ ] 明白"新增项目类型只加包、不改 `src/`"是架构判据，不是偷懒
- [ ] 知道界面产品化第 1 步已落地（`PageContainer.vue` + 契约 §8），第 2 步逐页迁移见 P5
- [ ] 明白**契约优先**：契约里有的照抄、没有的才写、写完回写契约；发现存量违规只报告不顺手修
- [ ] 知道 §4 新增 preset 的 6 步操作与 3 个坑提醒
- [ ] 明白 P0 仅剩 MCP 重连 1 项需用户确认，AI 无法代劳
- [ ] 知道不自行 commit/push，是否提交由项目所有者决定

---

**一句话**：生成器已从"云仓专用"变成"内核 + 可插拔项目类型包"，P1–P4b 全部完成、96/96 测试通过、企业官网最小验证版已跑通；下一步从本文 §6 的 P0 开始，每完成一项立即跑 §3 验收命令。
