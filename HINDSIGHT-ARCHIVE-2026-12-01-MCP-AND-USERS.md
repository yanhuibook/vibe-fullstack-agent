# MCP 接入与用户管理功能归档（2026-12-01）

## 一、用途与阅读顺序

本文是 2026-12-01 全天工作的**只读复盘归档**，供后续排障、升级、新会话、交接给任何人参考。它不是操作手册——动手前按下面顺序读：

> **交接文档**：[HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md) 是当天收尾的最终交接，新会话/新接手人**先读它**，再按本文追细节。

| 你想做什么 | 先读 |
|---|---|
| **接手任何任务前** | [HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md) → [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（交接 + 纪律总纲：什么能做、什么不能做、怎么验收） |
| 在 CodeBuddy 里用这两个 MCP | [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md)（安装/配置/工具全表/问法/排障） |
| 在本机跑项目、建库、构建、排错 | [RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md)（命令、预期输出、报错对照） |
| 了解为什么接 MCP、D4 决策边界 | [MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md) + [ARCHITECTURE-PLAN-2026-11-27.md](ARCHITECTURE-PLAN-2026-11-27.md) |
| 看当天逐条流水 | [dev_log.md](dev_log.md) 第十九阶段 |
| 了解整体进度与待办 | [project_steps.md](project_steps.md) + [project_log.md](project_log.md) |
| **看"做了什么、踩了什么坑、为什么这么定"** | **本文** |

涉及目录：

- 工具仓库：`D:\software\vibe-fullstack-agent`（生成器，本次**源码一行未改**）
- 参考/开发项目：`D:\software\yun_cang`（本次所有改动落在这里）

## 二、当天最终基线（任何人接手先核对这张表）

| 项 | 状态 |
|---|---|
| `think8-mcp` | `ymwl/think8-mcp` Composer 安装，`config/mcp.php` 18 工具全开，stdio 启动 |
| `es-plus` MCP | `@es-plus/mcp-server@1.5.0` **全局安装**，命令 `mcp-server-es-plus`，19 工具 |
| CodeBuddy 配置 | `yun_cang\.codebuddy\mcp.json`，两个 stdio server 均配绝对路径 `cwd` |
| 前端 es-plus 接入 | `@es-plus/vue3@1.9.0` + `@element-plus/icons-vue@2.3.2`，`main.js` 三行接入 + 全局 httpRequest 适配器 |
| 前端构建 | `npm run build` 通过（~16s，1507→1510 modules） |
| 用户管理前端 | `src/views/users/index.vue` + `schema.js`（es-plus MCP 生成后人工适配），挂路由 `/admin/users` + 菜单 |
| 用户管理后端 | `/api/admin/users` 5 条 CRUD，`UserService`/`UserValidate`/`User`/`Role` 四个新 PHP 文件 + 路由 |
| 静态分析 | PHPStan level=5 `[OK] No errors`（对新增 4 个后端文件） |
| 数据服务 | `run_php` 实测 `UserService::paginate()` → `total=1`，`songxian / 超级管理员`，无 `password_hash` |
| E1 验证 | 2/3（路由项有已知缺陷），按 D4 边界仍接入 |
| 端到端 | MCP 生成 → 落地 → 编译 → 路由 HTTP 200 → 后端真实数据，全链路闭环 |
| 生成器 `src/*` | **未改动**——D4 边界保持：验收/排障才接 MCP，生成主链路不接 |

## 三、当天做了什么（时间线）

### 3.1 上午：接两个 MCP

1. `composer require ymwl/think8-mcp` 装入 `yun_cang`。
2. 发现 `config/mcp.php` 初版只开 12/18 工具（项目配置覆盖包内默认，不是合并），补齐 6 个开关 + `probe` 段。
3. `npm i -g @es-plus/mcp-server@1.5.0`（先钉 1.5.0 再全局安装，理由见第五节）。
4. `.codebuddy/mcp.json` 配两个 stdio server，都写死 `cwd`（工作区在 `D:\software`，不写会找不到 `think` 入口）。
5. 前端装 `@es-plus/vue3@1.9.0` + icons，`main.js` 加 `app.use(EsPlus)` + 样式。
6. 执行 E1 三问：路由表 ❌（丢 group 前缀）、表结构 ✅、错误日志 ✅ → 2/3，决定接入但限定验收/排障。

### 3.2 下午：端到端实验——用户管理

1. `think8-mcp` 探查：`get_database_schema` ×3 + `execute_sql` → 10 张表、`yc_admins` 6 字段含 `password_hash`（不能暴露）、角色走 `yc_role`/`yc_admin_role` 关联表。
2. `es-plus` 生成：`validate_intent` **连续 6 轮纠错** → `get_component_api(EsCrudPage)` 拿到准确 schema → `generate_scene` 产出 7060 字符（schema + SFC + preflight）。
3. 人工适配落地：TS→JS、接项目 CSRF `request()`、返回格式映射、配全局 `httpRequest`、挂路由/菜单。
4. `npm run build` 通过，`GET /admin/users` HTTP 200。
5. 补齐后端：`UserService`/`UserValidate`/`User`/`Role` + 5 条路由，PHPStan 抓出并修复 5 个问题，最终全绿。

### 3.3 傍晚：归档与纪律固化

1. 创建本文（Hindsight Archive），更新 `RUNBOOK` 第 8/9 节、`dev_log` 19.6、`MCP-使用手册` 10.5、`README`/`project_log`/`project_steps` 的归档链接。
2. 修正 RUNBOOK 历史错误路径（前端源码是 `resources/admin`，不是 `public/admin`）。
3. 汇总分散在 5+ 份文档里的 AI 生成代码纪律，创建 **[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)** 总纲（9 节），接入 README 与归档的阅读顺序首位。
4. 生成最终交接文档 **[HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md)**，供新会话/任何人直接开工。

## 四、踩过的坑与规避（按出现顺序）

> 这些坑都已在 [MCP-使用手册](MCP-使用手册-2026-12-01.md) 第八节「排障清单」和第十节「端到端实验」里写进操作步骤。这里只记"为什么"。

### 4.1 配置类

| 坑 | 根因 | 教训 |
|---|---|---|
| `tools/list` 只有 12 个工具 | 项目 `config/mcp.php` 覆盖（不是合并）包内默认，缺键即关闭 | 复制配置要逐项对照包内默认，别只看"能启动" |
| `mcp:serve` 找不到入口 | CodeBuddy 工作区在 `D:\software`，不写 `cwd` 会以工作区根启动；`${workspaceFolder}` 同样指错 | stdio server 一律写死绝对路径 cwd |
| `npx -y @es-plus/mcp-server` 冷启动 30–90s | npx 首次下载；多数 MCP 客户端 10–30s 超时 | 全局安装 + 直接命令，启动降到 ~1.6s |
| PowerShell 管道首行 `-32700 Parse error` | 管道写 UTF-8 BOM 污染首行 JSON | 在 JSON 数组最前垫 `'{}'` 吃掉 BOM |
| 前端装了 es-plus 依赖但生成的页面跑不起来 | 装依赖 ≠ 接入；`main.js` 没 `app.use(EsPlus)` | 依赖、注册、请求适配器三件事缺一不可 |

### 4.2 版本类

| 坑 | 数据 | 决定 |
|---|---|---|
| `@es-plus/vue3@1.9.0` → `core@1.5.1`（1.x），但 npm latest MCP server 2.0.0 → `shared@2.0.0`（2.x） | 无 `peerDependencies` 声明；两版 MCP server 都是 19 工具 | 钉 `@es-plus/mcp-server@1.5.0`，与渲染器同代，无功能损失 |
| 初装 `@es-plus/cli@2.0.0` 带入 2.x `shared` | CLI 在 scripts 和 `src/` 零引用，纯冗余 | `npm uninstall -D @es-plus/cli`，项目里只剩同代 1.x |

### 4.3 es-plus 使用类

| 坑 | 教训 |
|---|---|
| `validate_intent` 连续 6 轮被拒（字符串→对象、accepted keys、surface 对象→数组、dialog `key`/`formtype`、字段名 `formItems`） | **印证 D4 成本模型**：MCP 是多轮的，schema 不匹配时轮数放大；但这 6 轮避免了一次"生成出来编译不过"的返工——"文档准确性省返工"的实证 |
| `get_component_api` 只接受 `EsForm`/`EsTable`/`EsDialog`/`EsCrudPage`/`SvgIcon`/`useDialog`，传 `el-select` 报 enum 错 | 那是 es-plus 自己的组件枚举，不是 Element Plus 组件名 |
| `detect_project_target` 报 `packageJson` undefined | 它不自动读文件，必须显式把 `package.json` 内容作为字符串传 |
| es-plus 产出的是 TS + 全局 `httpRequest` 假设 | 落地任何具体项目都要适配：TS→JS、接项目请求层、映射返回格式 |

### 4.4 后端实现类（PHPStan 抓出并修复）

| # | 问题 | 修复 |
|---|---|---|
| 1 | `Role::existsById(int)` 参数不与基类 `BaseModel::existsById(int\|string)` 协变 | 删掉，直接复用基类 |
| 2 | `baseQuery()` 返回 `BaseQuery`，与基类 `applyFilters(Query)` 冲突 | `@var Query` 标注链式结果 |
| 3 | `having('roles LIKE ?', $bind)` 参数过多（ThinkPHP `having()` 仅 1 参） | 改两步 `whereIn`：先查角色 id，再查关联表 admin_id |
| 4 | `forUpdate` PHPDoc 把可选 `role_ids` 声明为必填 | 改 `role_ids?:` |
| 5 | `Db::query()` / `Db::connect()->query()` 在 PHPStan stub 中不存在 | 全改 Query 链式 |

### 4.5 think8-mcp 工具缺陷（未修）

`get_routes` 用静态正则扫描 `route/*.php`，`Route::group('api/admin', ...)` 内路由丢前缀（显示 `/me`，实际 `/api/admin/me`）。规避：用 `explain_url` / `run_php` / 直接看 `route/app.php`。属 vendor 包，可选提 issue 或本地改用 `Route::getRules()`。

## 五、关键决策（为什么这么定）

| 决策 | 理由 |
|---|---|
| 生成器 `src/*` 不接 MCP | D4 边界：省 token 靠 S5 骨架化（−90%），MCP 不产出文件；本次改动全在 `yun_cang` 和文档层， generator 零改动 |
| 接两个 MCP 而非一个 | D4 说"接 1 个本地项目型"，实际接了项目型（think8-mcp）+ 代码生成型（es-plus）；性质不同，后者属于"方案 B：自建 codegen MCP"的第三方现成版，只对"大段页面生成"划算 |
| E1 2/3 仍接入 | 失败项是工具静态解析缺陷，有明确规避；通过的两项覆盖最费人工的"查表结构+读日志"；耗时秒级远低于阈值 |
| 用户管理只做前后端闭环，不做浏览器点击测试 | HTTP 层与数据层已验证；登录态+CSRF 端到端需真实密码，不硬编码凭据 |
| 不改生成器模板 | 本次是"人工适配后可用"不是"开箱即用"；固化进骨架需先模板化三处适配并重开 D4 评估（复查条件①） |
| 11-28 的"无外网"记录被更新 | 12-01 Composer/npm 均成功；但"离线档 T0"定位不变——MCP 不解决生成器主链路的可用性 |

## 六、完整文件清单（本次改动）

### 6.1 `yun_cang`（生成项目）— 全部实际改动

**配置层**：
- `composer.json` / `composer.lock`（加 `ymwl/think8-mcp`）
- `config/mcp.php`（新增，18 工具 + probe 段）
- `.codebuddy/mcp.json`（新增，两个 stdio server）

**前端**：
- `resources/admin/package.json` / `package-lock.json`（加 `@es-plus/vue3`、`@element-plus/icons-vue`；已卸载冗余 `@es-plus/cli`）
- `resources/admin/src/main.js`（三行 es-plus 接入 + 全局 httpRequest 适配器）
- `resources/admin/src/router.js`（挂 `/admin/users`）
- `resources/admin/src/layouts/AdminLayout.vue`（菜单加"用户管理"）
- `resources/admin/src/views/users/index.vue`（新增，es-plus 生成后适配）
- `resources/admin/src/views/users/schema.js`（新增，CrudPageSchema 纯 JS 版）

**后端**：
- `route/app.php`（加 5 条 users 路由 + `use User`）
- `app/model/Role.php`（新增）
- `app/service/UserService.php`（新增）
- `app/validate/UserValidate.php`（新增）
- `app/controller/api/User.php`（新增）

### 6.2 `vibe-fullstack-agent`（工具仓库）— 只有文档

- `MCP-使用手册-2026-12-01.md`（新增，核心手册）
- `dev_log.md`、`project_log.md`、`project_steps.md`、`README.md`
- `MCP-评估-2026-11-28.md`、`ARCHITECTURE-PLAN-2026-11-27.md`
- `HANDOFF-S5-2026-11-30.md`、`LOCAL-MODEL-评估-2026-11-28.md`
- 本文 `HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md`
- **`src/*`、`test/*`、`scripts/*`、`profiles/*` 零改动**

## 七、未闭环项（接手人从这里继续）

| 项 | 谁做 | 怎么做 |
|---|---|---|
| CodeBuddy IDE 内重连两个 MCP 并各问一次 | 用户 | MCP 面板重连；按使用手册第四节问法提问；连不上按第八节排障 |
| 浏览器内确认 `/admin/users` 页面渲染与真实数据 | 用户 | 登录后访问 `/admin/users`，看表格是否显示 `songxian / 超级管理员`；F12 看 console 有无 httpRequest 报错 |
| HTTP 层登录态 + CSRF 端到端测试 | 用户/接手人 | 提供真实管理员密码，走登录→拿 session→`GET /api/admin/users`；不要硬编码凭据 |
| `get_routes` group 前缀缺陷 | 可选 | 给 `ymwl/think8-mcp` 提 issue，或本地改 `vendor/ymwl/think8-mcp` 的 `get_routes` 用 `Route::getRules()` |
| 用户管理提示条移除 | 可选 | 页面里 `es-demo-note` 提示条是"后端未实现时"加的，现已实现，可删 |
| 是否把 es-plus 固化进生成器 | 需决策 | 先模板化三处适配（TS/JS、httpRequest、返回格式），重开 D4 评估（复查条件①） |
| P0 功能验收（浏览器里点） | 用户 | 商品 CRUD、库存调整、系统设置、RBAC 非超管账号 |
| S4 闸门剩余 | 开发 | ESLint 边界规则、stylelint、`verify.ps1` 串起 php -l / PHPStan / build / 结构校验 / 冒烟 |
| D5 本地小模型降级档 | 需资源 | 拿到 MiniCPM5-1B 的 GGUF 后再谈 |

## 八、一句话总结

2026-12-01 完成了 D4 的部分实施（两个 MCP 接入验收/排障环节，生成器主链路仍不接），并用两个 MCP 协作生成+补齐了"用户管理"前后端全功能（4 个新 PHP 文件 + 2 个前端文件 + 5 条 API 路由），全链路验证通过；所有操作、坑、决策、复现步骤已写进 [MCP-使用手册](MCP-使用手册-2026-12-01.md)、[RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md) 和本文，任何人接手都能按图索骥。
