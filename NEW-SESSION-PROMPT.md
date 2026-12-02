# 新会话 Prompt（直接复制）

**用途**：开新会话/换 AI 接手时，把下面整段复制过去。内容自包含，不需要对方先知道项目背景。
**配套**：CodeBuddy 项目会自动加载 [CODEBUDDY.md](CODEBUDDY.md)（指路 + 纪律摘要）；本文是人工复制版开场白，两者职责不同、不互相复制内容。
**更新**：2026-12-02（与 `HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md` 同步——前端地基与界面产品化完成后的新入口）

---

## 复制区（从下一行开始，到本文末尾的 ``` 之前）

````text
先读以下四份文档，读完再动手：
1. D:\software\vibe-fullstack-agent\HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md（前端地基与界面产品化完成后的最新交接，主入口）
2. D:\software\vibe-fullstack-agent\AI-CODE-DISCIPLINE.md（纪律总纲，重点 §4.6 契约优先、§4.7 地基优先、§4.8 界面先查参考）
3. D:\software\vibe-fullstack-agent\FRONTEND-CONTRACT.md（前端统一契约——写前端代码前必读，契约里有的照抄不许自造）
4. D:\software\vibe-fullstack-agent\HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md（本阶段完整复盘：决策/坑/证据）

确认以下事实，不要重做：
- 2026-12-01 已完成：两个 MCP 接入（think8-mcp 18 工具、es-plus 19 工具）、用户管理前后端全功能、文档归档、纪律总纲、最终交接。
- 2026-12-01 还完成：多项目类型（preset）架构改造 P1–P4b，生成器从"云仓专用"变为"内核 + 可插拔项目类型包"；新增 `corporate-site` 最小验证版；全量 18 文件 96/96 通过。
- 不要重做 P1–P4b、不要重做 S5 骨架化/PHPStan/模板逐字节校验/真实 --init 写入/用户管理前后端。
- 新增项目类型的架构判据：只加包（presets/ + profiles/ + 骨架模块 + 模板目录 + 提示词 + 测试），不改 src/ 内核。若发现必须改内核，先停下报告。
- **契约优先（用户明确指示）**：写前端代码前先读 FRONTEND-CONTRACT.md，契约里有的照抄、不许自造第二套；契约里没有的才写新代码，写完必须回写契约。单一网络出口 request.js，分页只有 page/page_size + useTable + PaginationBar。
- 用户管理表格空白已修复（es-plus 字段映射 configTableOut），用户已浏览器确认显示 2 条数据，P0 #2 闭环。
- 前台暂不引入 Tailwind CSS（作为 preset 包级选项，见 dev_log §19.14）。
- 2026-12-02 前端地基已完成：契约优先 + 6 处存量违规归零；界面产品化四步（页面壳/分页增强/框架令牌化/登录页）；favicon 500 三层修复；输入 focus 三态光环；全局 reset。
- **地基优先**：一处修复同步生成器源头 + 当前实例 + 文档/契约/测试三层，少一层视为未完成。
- **界面/样式先读本地参考**：REFERENCE-2026-12-02-ADMIN-LAYOUT.md、REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md、REFERENCE-vue3-element-admin-raw.scss；本地没有才爬，爬完必落盘并回写分析与契约。
- TypeScript 仅规划未执行（PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md），执行档①需我明确授权装依赖。

当前环境：
- 工具仓库（工作区）：D:\software\vibe-fullstack-agent
- 生成项目（工作区外）：D:\software\yun_cang，写它需额外授权
- Shell 一律 pwsh，不用 powershell.exe
- 改动前先看 AI-CODE-DISCIPLINE.md 的硬边界与三层验收要求

下一步只做新 HANDOFF（FRONTEND-FOUNDATION）文档「五、未闭环项」里的任务，按优先级：
P0（需用户在 IDE/浏览器侧确认，AI 无法代劳）：
  1. CodeBuddy 重连两个 MCP 并各问一次
  2. 浏览器逐页验收界面与交互（登录、菜单/面包屑、分页 sizes、搜索、增删改、input focus）
P1 起由我（用户）指定再做，不要自行开始（含 TS 档①装依赖、verify.ps1、企业官网 preset 补全）。

每完成一项立即跑新 HANDOFF「三、验收命令」里对应的命令，贴出完整命令与关键输出。
验收不通过就停下报告，不要连试三次，不要自己换方案重试。
不要 git commit / push / reset，是否提交由我决定。
````

---

## 使用说明

1. 开新会话后，把上面"复制区"里的 `text` 代码块**整段**发出去（不含外层 ```` 标记）。
2. 等对方读完三份文档并回报确认后，再指定 HANDOFF 文档里的具体任务；**不要一次给多个任务**。
3. 如果对方回报"已确认"但明显没读文档（比如问"要不要接 MCP"这种已经决策过的问题），直接把对应文档段落贴给它，不要让它重新评估。
4. 本 Prompt 与 `HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md` 保持同步；交接内容变化时同时更新两者。

## 相关文档

- [HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md](HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md) — 当前主入口（本 Prompt 同步对象）
- [HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md](HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md) — 本阶段复盘
- [CODEBUDDY.md](CODEBUDDY.md) — CodeBuddy 自动加载入口（指路 + 纪律摘要）
- [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md) — 历史基线（preset 改造完成）
