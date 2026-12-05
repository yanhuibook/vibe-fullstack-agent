---
description: MCP 仅用于验收/排障，URL 判断以 HTTP 状态码或 route/app.php 为准
alwaysApply: true
enabled: true
---

## MCP 只用于验收/排障，URL 判断以实测为准

生成器主链路 `src/*` 不接 MCP；MCP 按需启用，生成物必须人工适配。判断 URL 优先 HTTP 状态码探测或直接读 `route/app.php`，不得用 `get_routes` 零结果作判据；改 MCP 配置后必须重连。

- 正例：`/api/admin/me` 返回 401、`/api/admin/not-exist` 返回 404 来判定路由存在性。
- 反例：把 MCP 当常驻背景服务；把凭据硬编码进验收脚本；用 `Route::getRules()` 在 CLI 上下文的返回值下结论。
- 依据：[AI-CODE-DISCIPLINE.md:241,280-287][MCP-使用手册-2026-12-01.md:308-328]
