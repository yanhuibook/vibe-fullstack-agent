# 新会话 Prompt（直接复制）

**用途**：开新会话/换 AI 接手时，把下面整段复制过去。内容自包含，不需要对方先知道项目背景。
**配套**：复制后对方会先读三份文档，细节都在那里；本文只管"开场说什么"。
**更新**：2026-12-01（与 `HANDOFF-2026-12-01-FINAL.md` 同步）

---

## 复制区（从下一行开始，到本文末尾的 ``` 之前）

````text
先读以下三份文档，读完再动手：
1. D:\software\vibe-fullstack-agent\HANDOFF-2026-12-01-FINAL.md（最终交接，主入口）
2. D:\software\vibe-fullstack-agent\AI-CODE-DISCIPLINE.md（AI 生成代码纪律总纲）
3. D:\software\vibe-fullstack-agent\HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md（当天完整复盘）

确认以下事实，不要重做：
- 2026-12-01 已完成：两个 MCP 接入（think8-mcp 18 工具、es-plus 19 工具）、用户管理前后端全功能、文档归档、纪律总纲、最终交接。
- 生成器 src/* 一行未改——这是 D4 边界的正确执行，不是遗漏。不要接 MCP 进生成主链路。
- 不要重做 S5 骨架化、PHPStan 配置、模板逐字节校验、真实 --init 写入、用户管理前后端。

当前环境：
- 工具仓库（工作区）：D:\software\vibe-fullstack-agent
- 生成项目（工作区外）：D:\software\yun_cang，写它需额外授权
- Shell 一律 pwsh，不用 powershell.exe
- 改动前先看 AI-CODE-DISCIPLINE.md 的硬边界与三层验收要求

下一步只做 HANDOFF 文档「六、未闭环项」里的任务，按优先级：
P0（需用户在 IDE/浏览器侧确认，AI 无法代劳）：
  1. CodeBuddy 重连两个 MCP 并各问一次
  2. 浏览器确认 /admin/users 渲染与真实数据
P1 起由我（用户）指定再做，不要自行开始。

每完成一项立即跑 HANDOFF「三、验收命令」里对应的命令，贴出完整命令与关键输出。
验收不通过就停下报告，不要连试三次，不要自己换方案重试。
不要 git commit / push / reset，是否提交由我决定。
````

---

## 使用说明

1. 开新会话后，把上面"复制区"里的 `text` 代码块**整段**发出去（不含外层 ```` 标记）。
2. 等对方读完三份文档并回报确认后，再指定 HANDOFF 文档里的具体任务；**不要一次给多个任务**。
3. 如果对方回报"已确认"但明显没读文档（比如问"要不要接 MCP"这种已经决策过的问题），直接把对应文档段落贴给它，不要让它重新评估。
4. 本 Prompt 与 `HANDOFF-2026-12-01-FINAL.md` 保持同步；交接内容变化时同时更新两者。

## 相关文档

- [HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md) — 最终交接（本 Prompt 的主入口）
- [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) — 纪律总纲
- [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md) — 当天复盘
