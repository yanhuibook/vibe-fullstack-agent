# 新模块生成 Prompt 模板

**用途**：以后每生成一个新模块（分类管理、订单管理、角色管理等），从本文复制对应模板，替换 `<模块名>` 等占位符即可。
**来源**：从 2026-12-01「用户管理」端到端实践中提炼（见 [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md) §10）。
**配套**：动手前先读 [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)；环境与验收命令见 [HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md) §3。

---

## 零、四条铁律（写 Prompt 前先记住）

1. **先探查再生成**：永远让 AI 先用 `think8-mcp` 查表结构，不要凭空描述字段——用户管理就是这样发现 `password_hash` 不能进表格、roles 走关联表。
2. **一次一个模块**：不要"帮我生成用户管理和订单管理"，一次只做一个。
3. **明确写"不要重做什么"**：把已完成的事列出来（MCP 已装、生成器不改、不要 commit），避免 AI 重复安装/重构。
4. **把验证写进 Prompt**：要求跑 `npm run build` + PHPStan + `run_php` 数据层验证，贴出完整命令与关键输出。

---

## 一、模板 A：只生成前端页面（最快，约 10 分钟）

适用：后端接口已存在，只缺管理页面；或先做 UI 原型。

````text
用 es-plus MCP 生成一个「<模块名>」管理页面，落到 D:\software\yun_cang\resources\admin\src\views\<模块>\ 下。

第一步：先用 think8-mcp 的 get_database_schema 查清楚相关表的字段，告诉我哪些字段不能展示（密码/密钥类），哪些字段是关联表来的。先回报给我，不要急着生成。

第二步：用 es-plus 的 validate_intent 构造意图，再 generate_scene 生成代码。注意：
- schema 是 query/table/form/dialog 四个 surface，每个是字段数组
- dialog 用 {key, formItems} 结构
- 表格列不要包含密码哈希字段
- intent 构造前先调 get_component_api(EsCrudPage) 拿准确 schema，不要凭直觉

第三步：把生成物落地成纯 JS 项目口径（项目没有 TypeScript）：
- schema.ts 改 schema.js，去掉 lang="ts"
- 复用项目 utils/request.js 的 CSRF 请求
- 在 main.js 配全局 httpRequest 适配器（如果还没有）
- 挂路由 /admin/<模块> 和菜单

第四步：跑 cd resources\admin; npm run build 验证，贴出最后 5 行输出。
不要动其它页面、不要改后端、不要 git commit。
````

---

## 二、模板 B：前后端全功能（用户管理完整版）

适用：需要从零做完整模块（CRUD + 真数据 + 安全 + 审计）。

````text
完整实现一个「<模块名>」管理功能，前端 + 后端都要，落到 D:\software\yun_cang。

【禁止】不要重新安装 MCP（已装好）、不要重新生成项目、不要 git commit/push、不要改 S2 公共层和 route/app.php 里已有的 completeMatch() 分组逻辑。先读 AI-CODE-DISCIPLINE.md 遵守硬边界。

第一步 · 探查（think8-mcp）
用 get_database_schema 列出相关表结构 + execute_sql 看 2-3 行真实数据，回报：
- 哪些字段是敏感的（不能出现在列表/响应）
- 哪些字段来自关联表
- 现有路由命名风格
等我确认后再继续。

第二步 · 前端（es-plus MCP）
按今天 users 模块的方式生成页面：validate_intent → generate_scene → 适配为纯 JS → 接项目 request() → 挂路由和菜单。产出 schema.js + index.vue。

第三步 · 后端（严格按项目分层）
参照 app/controller/api/Product.php 和 app/service/ProductService.php 的模式新增：
- app/model/<Model>.php（如需）
- app/service/<Module>Service.php（baseQuery + paginate + 筛选白名单）
- app/validate/<Module>Validate.php
- app/controller/api/<Module>.php（index/show/store/update/delete）
- route/app.php 在 api/admin 组内加 5 条路由
安全要求：响应不含敏感字段；写操作走事务；错误码用 ApiCode 常量；禁止删除自己/最后一个管理员（如适用）。

第四步 · 验证（必须全做，贴出完整命令和输出）
1. php -l 五个新文件
2. phpstan analyse --level=5 新文件（期望 [OK] No errors）
3. 用 run_php 调 Service::paginate() 验证返回 {list,total}，且不含敏感字段
4. cd resources\admin; npm run build
5. 临时起 php think run 验证 GET /admin/<模块> 返回 200

验收不通过就停下报告，不要连试三次。完成后按 HANDOFF-2026-12-01-FINAL.md 的回报格式输出。
````

---

## 三、模板 C：只补后端接口（前端已有页面）

适用：页面已手写或有现成前端，只缺 API。

````text
给「<模块名>」补后端 CRUD 接口，不改任何前端文件。

先读 AI-CODE-DISCIPLINE.md。禁止：重新生成项目、改 S2 公共层、改 route/app.php 已有分组逻辑、git commit/push。

第一步：用 think8-mcp 的 get_database_schema + execute_sql 确认表结构和真实数据，回报敏感字段与关联字段，等我确认。

第二步：按项目分层新增（参照 Product 模块）：
- app/model/<Model>.php（如需）
- app/service/<Module>Service.php（baseQuery/paginate/筛选白名单，不 select 敏感列）
- app/validate/<Module>Validate.php（必填/唯一/格式）
- app/controller/api/<Module>.php（index/show/store/update/delete）
- route/app.php 的 api/admin 组内加 5 条路由

安全：响应不含敏感字段；写操作走事务；ApiCode 常量；审计日志；禁止删除自己/最后一个管理员（如适用）。

第三步验证（贴完整命令与输出）：
1. php -l 新文件
2. phpstan analyse --level=5（[OK] No errors）
3. run_php 调 Service::paginate() 看 {list,total}，确认无敏感字段
4. 事务内测一次 create 并 rollback（不污染真实数据）

验收不过就停，不连试三次。
````

---

## 四、模板 D：只做数据探查（零改动，最安全）

适用：想先了解某模块的数据现实，再决定要不要做。

````text
只做只读探查，不写任何文件、不改任何配置。

用 think8-mcp 查「<模块名>」相关表：
1. get_database_schema 列出表结构
2. execute_sql 看 2-3 行真实数据（只读 SELECT）
3. get_routes 看现有路由（注意它可能丢 api/admin 前缀；判断组内 URL 是否存在首选 HTTP 状态码探测：/api/admin/me 返回 401=存在、/api/admin/not-exist 返回 404=不存在，或直接看 route/app.php；explain_url 同为静态正则会误报组内路由）

回报：字段清单、敏感字段、关联关系、现有接口路径，以及做这个模块的建议。
不要生成代码、不要安装依赖、不要 git 操作。
````

---

## 五、三个必带的坑提醒（复制到任何模板里）

| 坑 | 写法 |
|---|---|
| es-plus `validate_intent` 连续 6 轮才通过 | "intent 构造前先调 `get_component_api(EsCrudPage)` 拿准确 schema，不要凭直觉" |
| 生成物是 TS + 全局 httpRequest 假设 | "适配为纯 JS，接项目 `utils/request.js`，返回格式 `{data,total}` 映射到 `{code,data:{list,total}}`" |
| `get_routes` 丢 `api/admin` 前缀 | "判断组内路由首选 HTTP 状态码探测（401=存在/404=不存在）或直接看 `route/app.php`；`explain_url` 同为静态正则会误报，`run_php` 的 `Route::getRules()` 在 MCP CLI 返回 0，别只信这些工具输出" |

---

## 六、模板选择速查

| 需求 | 用哪个 |
|---|---|
| 后端已有接口，只缺页面 | 模板 A |
| 从零做完整模块（CRUD + 真数据） | 模板 B |
| 前端已有页面，只缺 API | 模板 C |
| 先看看数据长什么样 | 模板 D |

---

## 七、相关文档

- [HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md) — 最终交接（验收命令、未闭环项）
- [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) — 纪律总纲（动手前必读）
- [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md) — 工具全表与排障
- [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) — 新会话开场白
- [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md) — 用户管理完整复盘
