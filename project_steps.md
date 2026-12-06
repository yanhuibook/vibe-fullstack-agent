# 云仓项目落地验收清单

**最后更新**：2026-12-06
**对应归档**：[HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md](HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md)（首次生成与 8 类故障）· [HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md](HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md)（S1 数据库治理 + 路由修复）· [HINDSIGHT-ARCHIVE-2026-11-30-S5-COMPLETE.md](HINDSIGHT-ARCHIVE-2026-11-30-S5-COMPLETE.md)（S5 完成复盘）· [HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md](HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md)（产品分类三级树复盘）
**配套手册**：[RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md)（逐步命令、预期输出、报错对照表；第 8/9 节为 MCP 与用户管理）· [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md)（两个 MCP 的安装/配置/用法/排障）· [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md)（当天归档与接手指引）
**架构治理计划**：[ARCHITECTURE-PLAN-2026-11-27.md](ARCHITECTURE-PLAN-2026-11-27.md)（S1–S5 分阶段执行，**新会话从这里开始**）

> ⚠️ 本文件只记录已完成事项与简单验收项。**架构级改造（表前缀、基类体系、前端公共层、闸门、骨架化）按架构治理计划 S1–S5 执行，进度勾选见文末「阶段 H」**，不在 A–G 阶段重复记录。

本文件只跟踪进度勾选；具体怎么执行请看手册，遇到报错先查手册第 3 节。

本文件记录从「工具侧修复」到「yun_cang 本机验收」的实际状态。勾选状态以当前仓库与 `D:\software\yun_cang` 的真实情况为准。

---

## 阶段 A：工具侧（vibe-fullstack-agent）

- [x] 修复 `--init` 参数被吞导致误入补丁模式的问题（`src/index.js` 兼容裸 `init`）
- [x] 修复测试回归，使规格 / 提示词 / 测试三者对齐（`test/settings.test.js`、`profiles/warehouse-mysql84.json`）
- [x] `node --check src/index.js` 语法校验通过
- [x] `node test/settings.test.js` 5/5 通过
- [ ] 本机终端确认全量 `npm test` 为 25/25（沙箱内因 `spawn EPERM` 无法验证）

## 阶段 B：项目生成

- [x] 使用 DeepSeek 调用生成云仓项目
- [x] 43 个文件写入 `D:\software\yun_cang`
- [x] 抽查统计卡片为实时聚合、schema 六表完整、种子数据齐全、`.env.example` 全占位

## 阶段 C：yun_cang 补齐

- [x] 补根目录 `think` 入口文件（`php -l` 校验通过）
- [x] 补 `.gitignore`（覆盖 `/.env`、`/vendor/`、`/runtime/`、`/public/admin/node_modules/`、`/public/admin/dist/`）
- [x] 补 6 个缺失的框架配置：`cache.php`、`log.php`、`view.php`、`route.php`、`cookie.php`、`lang.php`
- [x] 视图改用 php 驱动：`config/view.php` 设 `type=php` + `view_path`；`view/index.html` 占位符改 PHP 短标签；`Index.php` 的 `fetch` 带 `.html`
- [ ] 修正生成项目 README 的目录结构描述（`app/model/`、`app/validate/`、`template/` 未生成）

## 阶段 D：本机安装与建库

- [x] `composer install`（框架 v8.1.4）
- [x] 复制 `.env.example` 为 `.env`，填写 `DB_PASSWORD`
- [x] 创建数据库 `yun_cang` 与专用账号 `yun_cang_app`
- [x] 导入 `database/schema.sql`（`SHOW TABLES` 返回 6 张表）
- [x] `php think admin:bootstrap` 已修复（原调用未定义的 `$this->ask()`，改用 `$output->ask()/askHidden()`）；非交互自测通过
- [x] 交互式执行 `php think admin:bootstrap` 创建首个管理员（用户已完成，账号 songxian）
- [x] 补 `app/middleware.php` 注册 `SessionInit`，修掉 `$request->session()` 空指针
- [x] 登录/登出/csrf 路由移出鉴权组；路由改为 `[Class::class, 'method']` 数组形式
- [x] 会话读写统一改用 `think\facade\Session`（`Request::session()` 只读）
- [x] 鉴权链路验收：未登录 401、登录 200+csrf、`/me` 200、`/dashboard` 200、无 CSRF 写操作 419

## 阶段 E：前端构建与启动

- [x] 补 `public/router.php` 与 `public/.htaccess`（`php think run` 依赖前者）
- [x] SPA 源码移至 `resources/admin`，`public/` 只留 `dist`
- [x] `vite.config.js`：`base: '/admin/dist/'`、`outDir: '../../public/admin/dist'`、入口 `./src/main.js`
- [x] `cd resources/admin && npm install && npm run build`（构建通过，产物落在 `public/admin/dist`）
- [x] `php think run` 启动，首页 HTTP 200、统计卡片来自 MySQL（当前 `0,6,0,0`）
- [x] `/admin/login` 返回构建产物，JS 以 `application/javascript` 返回
- [x] `/admin/src/main.js` 不再可下载（源码已移出 web 根）
- [ ] 后台子页面按 F5 刷新是否 404（若 404，检查 `route/app.php` 的 `/admin/<path>` 通配）

## 阶段 F：功能验收

- [ ] 商品 CRUD：创建时分类下拉从 MySQL 加载、默认分类来自系统设置
- [ ] 库存调整生成 `stock_movements` 记录，库存不允许为负
- [ ] 库存预警列表与阈值配置正常
- [ ] 操作日志只读视图分页正常
- [ ] 系统设置页保存生效；恢复默认需二次确认，且不删除分类/商品/库存/管理员

## 阶段 G：定时任务与邮件占位

- [ ] 手动执行 `php think low-stock:email`，`MAIL_PASSWORD` 为空时记录警告并跳过
- [ ] 手动执行 `php think operation-log:cleanup`，按 `operation_log_retention_days` 清理
- [ ] 按生成项目 README 配置 Windows 计划任务（09:00 与 03:00）
- [ ] 决定是否补 `GET /api/public/stats`（当前由模板渲染时聚合，未单独提供接口）

## 阶段 H：架构治理（ARCHITECTURE-PLAN S1–S5）

- [x] **S1 数据库治理**：表前缀 `yc_`、主键升 BIGINT、补 `deleted_at`、`products.status` 改 VARCHAR(20)、RBAC 三表、`php think migrate` 迁移机制；9 张表 + 15 项接口冒烟全通过（2026-11-27）
- [x] **S2 后端公共层**：`ApiCode`/`ApiException`/`Handler`（JSON 404/500）、`BaseController`、`BaseModel` + 6 模型、`BaseValidate` + 2 校验器、`BaseService`（DSL+事务）、控制器 34 处响应收敛、`common.php`、RBAC 接线（`rule:scan`/`rule:grant` + `yc_role_rule` + `AdminBootstrap` 绑 super）；路由 25/25 + S1 冒烟 15/15 + 构建通过（2026-11-27）。**P9 PHPStan 已于 2026-11-30 通过**（`composer stan` 0 error，配置见 [PHPSTAN-SETUP-2026-11-30.md](PHPSTAN-SETUP-2026-11-30.md)）
- [x] **S3 前端公共层**：`utils/request.js` + `api/*.api.js`（6 域）+ `styles/tokens.css` + `components/PaginationBar` + `composables/useTable` + 页面内聚（`views/<模块>/index.vue`、`layouts/AdminLayout.vue`、商品页 `utils/hook.js` + `form/index.vue`）（2026-11-30）。**偏离**：未做 DataTable/PageHeader/StatusTag 与 useForm/useDialog（理由见 dev_log 第十五阶段）；`build` 全过、行为桩测 23/23
- [ ] S4 闸门（PHPStan 已通过；ESLint 边界规则、stylelint、verify.ps1 仍待做）
- [x] **S5 骨架化**：P1 公共层 29 文件并入骨架（15 → 44）；P2 目录模板引擎；P3 模板化 22 个参数化文件（`api` 6 / `model` 6 / `validate` 2 / `controller` 3 / `service` 1 / `view` 3 / `route` 1）；P4 接入 `src/init.js`。全量测试 71/71；`validate-project.js` 对 `yun_cang` 与 `new_cang` 均通过；用户交互执行真实 `--init` 并输入 `CREATE`，成功写入 `D:\software\new_cang` 97 个文件（2026-11-30）。详见 [HINDSIGHT-ARCHIVE-2026-11-30-S5-COMPLETE.md](HINDSIGHT-ARCHIVE-2026-11-30-S5-COMPLETE.md)

---

## 下一步计划（按优先级）

> 版本：2026-11-30（S5 完成归档）。**可外包给 CodeBuddy 的 6 张任务卡见 [HANDOFF-CODEBUDDY-2026-11-30.md](HANDOFF-CODEBUDDY-2026-11-30.md)**；S5/PHPStan 已完成，主线上剩余的是 P0/P1 功能验收、S4 闸门剩余项与人工浏览器复验。
> 版本：2026-12-01（新增）。**多项目类型改造任务卡见 [HANDOFF-PRESET-2026-12-01.md](HANDOFF-PRESET-2026-12-01.md)**（P1 最小可插拔改造 → P4 第一个非云仓 preset，按序执行、不合并）。
> P1 ✅ 已完成（2026-12-01）：`resolvePreset()` + `profilePath` 传入 + 离线单测；全量 77/77 通过，人复核通过。
> P2 ✅ 已完成（2026-12-01）：方案 B 清单 + 加载器（`presets/*.json` + `src/preset-loader.js`）+ `injectTemplates` 支持 `templatesDir`；全量 83/83 通过，人复核通过。
> P3 ✅ 已完成（2026-12-01）：`loadSkeletonModule()` 动态加载骨架模块 + `init.js`/`validate-project.js` 按 preset 取校验函数；全量 87/87 通过，人复核通过。
> P4a ✅ 已完成（2026-12-01）：`build-skeleton-public.js` 支持 `--preset`（清单 `skeleton_public` 段），默认模式零回归；全量 90/90 通过，人复核通过。
> P4b 最小验证版 ✅ 已完成（2026-12-01）：新增 `corporate-site` preset 全套包（清单/profile/骨架模块/News 模板/提示词），内核仅 2 处 fallback 补齐；全量 96/96 通过；真实调用模型验证校验链路生效、未写盘。完整企业官网功能待用户按需定义。
> 归档交接 ✅ 已完成（2026-12-01）：新增 [HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md) 与 [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md)；七层文档同步。下一步见新 HANDOFF §6。
> 用户管理表格修复 ✅ 已闭环（2026-12-02）：用户浏览器确认 `/admin/users` 显示 2 条数据；HANDOFF P0 #2 标完成。
> 契约优先 ✅ 已完成（2026-12-02）：新增 [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)（前端统一契约）+ `scripts/validate-contract.js`（7 条规则），纪律 §4.6 落地；`yun_cang` 扫描出 6 处存量违规（未授权不自行修）。下一步按契约写新代码，存量收敛另开卡。
> TS 规划 ✅ 已归档、未执行（2026-12-02）：新增 [PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md)（三档：0.5–1.5h / 2–4h / 10–16h）。执行档①需用户授权改 `yun_cang`。
> 存量契约违规收敛 ✅ 已完成（2026-12-02）：6 处违规归零，契约校验退出码 0、build 通过、96/96 全绿；users 页迁回契约骨架。浏览器实测待用户确认（见 dev_log §19.24）。
> 界面布局调研 ✅ 已完成（2026-12-02）：新增 [REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md)；借鉴 vue3-element-admin 的页面壳 + 令牌化 + 智能分页。
> 界面布局第 1 步 ✅ 已完成（2026-12-02）：布局令牌 + 新建 `PageContainer.vue`（6 插槽）+ `FRONTEND-CONTRACT.md` §8 布局契约；契约校验 26 文件通过、build 成功、lint 0 错。
> 界面布局第 2 步 ✅ 已完成（2026-12-02）：6 个后台页（users/logs/warnings/products/settings/dashboard）迁移到 PageContainer，去自写 `<h2>`、分区归位；Login 为独立登录卡片页不套壳。契约校验 26 文件通过、build 成功、lint 0 错。
> 界面布局第 3 步 ✅ 已完成（2026-12-02）：PaginationBar 支持 sizes 切换（回第 1 页），useTable 响应式 pageSize + 总数变化防越界，4 个列表页接入。契约校验 26 文件通过、build 成功、lint 0 错。浏览器实测待确认。
> 界面布局第 4 步 ✅ 已完成（2026-12-02）：路由 meta 驱动菜单/面包屑（单一数据源闭环），AdminLayout 去 inline style + 图标菜单 + 顶栏，tokens.css 主题令牌 + 页面卡片化，dashboard/Login 令牌化。契约校验 26 文件通过、build 成功、lint 0 错。契约 §5/§6#3/§8.5 已回写。
> favicon 500 修复 ✅ 已完成（2026-12-02）：生成器骨架补 `public/favicon.svg` + HTML 入口声明 + router.php 缺失静态资源返 404；yun_cang 实例同步（含访客站）。curl 实测 favicon.svg 200 / favicon.ico 404 / SPA 200，测试 96/96。详见 `dev_log.md` §19.31。
> 地基优先原则 ✅ 已固化（2026-12-02）：`AI-CODE-DISCIPLINE.md` §0 四句话版本（地基优先为第一条）+ §4.7 根因优先/地基优先（三层修复、地基清单、验收标准）。`dev_log.md` §19.32。
> 登录页重做 ✅ 已完成（2026-12-02）：按 vue3-element-admin 登录页源码证据重做 Login.vue（左品牌 60% + 右表单卡 + 图标输入 + 响应式 + 页脚），逻辑不变；纪律 §4.8、参考文档 §5、契约 §8.5 同步。契约校验/build/lint 全绿。浏览器实测待确认。详见 `dev_log.md` §19.33。
> 输入 focus + 原文落盘 ✅ 已完成（2026-12-02）：按 vue3-element-admin 源码改 tokens.css 输入控件三态 box-shadow（去浏览器默认 outline）+ 基础 reset；爬取 8 个样式原文与分析落盘到项目（REFERENCE-vue3-element-admin-raw.scss / STYLE-ANALYSIS.md），纪律 §4.8 改为先读本地缓存。契约校验/build/lint 全绿。详见 `dev_log.md` §19.34。
> 阶段归档 + 新交接 ✅ 已完成（2026-12-02）：新增 `HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md`（复盘）与 `HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md`（新主入口）；旧交接降历史基线，NEW-SESSION-PROMPT/README 切换指向。归档前实测 96/96 + 契约 0 + build 成功。`dev_log.md` §19.35。
> CODEBUDDY.md ✅ 已完成（2026-12-02）：查证官方用 `CODEBUDDY.md`/`.codebuddy/rules/` 非 AGENT.md；新增自动加载入口（指路+纪律摘要+边界+验收），与 NEW-SESSION-PROMPT 人工复制版职责分离。`dev_log.md` §19.36。
> 生成后自检脚本 ✅ 已完成（2026-12-03，用户点名 P1 #5）：新增 `src/cross-file-checks.js` 纯函数（7 类 preset-aware 规则），`src/init.js` 写盘前拦截 + `scripts/validate-project.js` 事后体检共用；选项由 preset 骨架包导出 `crossFileChecks`。`test/cross-file-checks.test.js` 10/10；只读体检 `corporate-site-full` 跨文件问题 0。未装依赖、未写 `yun_cang`；详见 `dev_log.md` §19.39 与主交接 §五。
> 企业官网运行期闭环 + 归档 ✅ 已完成（2026-12-03）：6 类缺陷（BaseController、MySQL/`.env`、`deleted_at`、空白页/类名冲突、模板源码、三项遗留）全部回写生成器源头 + 实例 + 测试；新增 `HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md` 与当前主交接 `HANDOFF-2026-12-03-RUNTIME-CLOSED.md`；旧主交接降历史基线。实测 110/110 fail=0，6 个公开页冒烟通过。详见 `dev_log.md` §19.38。
> 产品分类三级树 + 归档交接 ✅ 已完成（2026-12-06）：新增 `007_product_category_tree.sql`（未改 006），分类最多三级、产品只挂启用叶子、父级改名级联刷新后代路径；生成器/实例/契约/纪律/规则/测试/文档同步。新增 `HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md` 与当前主交接 `HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md`。实测 127/127、契约 43 文件、公共骨架 29 条、build 成功，接口与浏览器验收通过、冒烟数据清理。详见 `dev_log.md` §19.69–§19.70。

### 外部执行（CodeBuddy，2026-11-30 起）— 全部完成

- [x] **C1** `yun_cang/README.md` 目录结构校正（零风险）— 通过
- [x] **C2** `RUNBOOK-yun_cang.md` 6.7 两条过期项更新（零风险）— 通过
- [x] **C4** 机械核对产出 `SKELETON-S5-CHECKLIST.md`（零风险，S5 的输入）— 通过（84 行；常量 42 / 参数化 19 / 项目特有 23）
- [x] **C3** `app/controller/Index.php` 的 5 处 `Db::name` 换模型（低风险）— 通过（页面数字与 DB 一致，路由回归 25/25）
- [x] **C5** `.backup` 开发期探针归档（零风险）— 通过（探针 20 项 + 日志 33 项）
- [x] **C6** 前端 `constants/enums.js` 抽取第一小步 — 通过（构建 17.55s）

> 版本：2026-11-27 深夜（S2 完成后重排）。上一轮排期里的「P3 待决策」保持不变，新增 P4/P5。

### P0 功能验收（浏览器里点，需登录后操作）

1. 后台子页面按 F5 是否 404 → 验证 `route/app.php` 的 `/admin/<path>` 通配；失败则改 `Route::get('/admin/<path?>')` 或改用 `miss` 路由
2. 商品 CRUD：新增时分类下拉来自 `categories` 表、默认选中「数码配件」
3. 库存调整：负数应被拒；成功后 `stock_movements` 增行
4. 系统设置：保存生效；恢复默认需二次确认，且不删除分类/商品/库存/管理员
5. 操作日志：分页可读，`detail` 为 JSON 摘要且不含密码
6. ~~路由优先级缺陷（S1 新发现）~~ ✅ 已修（2026-11-27）：`api/admin` 分组加 `->completeMatch()`，并把被遮住的 `Product::adjustStock()` 类名解析缺陷（`think\facade\Session` 缺前导反斜杠）一并修掉；路由回归 25 项、S1 冒烟 15 项全通过。详见手册 6.9
7. **（S2 新增）RBAC 权限链在浏览器里点一遍**：用非超管账号登录，确认左侧菜单可用项与 `rule:grant` 授权一致；`/api/admin/me` 不被拦

### P1 定时任务与邮件占位

6. `php think low-stock:email`：`MAIL_PASSWORD` 为空时记警告并跳过
7. `php think operation-log:cleanup`：按 `operation_log_retention_days` 清理
8. 配置 Windows 计划任务（09:00 与 03:00），见手册第 5 节

### P2 生成器根治（已完成）

9. ~~`src/init.js` 增加固定骨架注入~~ ✅ 新增 `src/skeleton.js`，15 个骨架文件由程序写入（不依赖模型）；S1 追加 `config/database.php`（表前缀 `yc_`）
10. ~~生成结果静态校验并拒绝不合规产物~~ ✅ 12 类校验，命中即中止且零写入
11. ~~骨架清单并入完整性检查~~ ✅ 流程为 `validateGeneratedFiles → injectSkeleton → validateGeneratedStructure → CREATE 后写入`
12. ~~扩充测试~~ ✅ `test/skeleton.test.js` 15 条；全量 50 条（49 通过 1 沙箱跳过）
13. ~~事后体检工具~~ ✅ `scripts/validate-project.js <dir>`，已对 `yun_cang` 跑通并发现 `.gitignore` 缺 `/resources/admin/node_modules/`（已补）

### P3 待决策（沿用）

> **D4 已定（2026-11-28）· 2026-12-01 部分实施**：生成器链路 `src/*` **仍不接 MCP**；省 token 靠 S5 模板化（实测可 −90%）。验收/排障环节已接 2 个：`ymwl/think8-mcp`（18 工具）与代码生成型 `@es-plus/mcp-server@1.5.0`（19 工具，前端已接入 `@es-plus/vue3`）。E1 实测 2/3（路由项有已知缺陷与规避手段）。完整评估见 [MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md)，安装/配置/用法/排障见 [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md)。

- [x] 装 `ymwl/think8-mcp` 并补齐 18 工具开关（2026-12-01）
- [x] 装 `@es-plus/mcp-server@1.5.0`、前端接入 `@es-plus/vue3`、`npm run build` 通过（2026-12-01）
- [x] es-plus 端到端生成"用户管理"页面并落地构建（2026-12-01，见归档）
- [x] 补齐 `/api/admin/users` 后端 5 条 CRUD，PHPStan level=5 全绿（2026-12-01）
- [x] 归档：Hindsight Archive + RUNBOOK 第 8/9 节 + 使用手册 10.5（2026-12-01）
- [x] 纪律总纲 `AI-CODE-DISCIPLINE.md` + 最终交接 `HANDOFF-2026-12-01-FINAL.md`（2026-12-01）
- [ ] 在 CodeBuddy IDE 内重连两个 server 并各问一次（用户确认）
- [ ] 浏览器内确认 `/admin/users` 页面渲染与真实数据（用户确认）

14. 是否补 `GET /api/public/stats` 独立公开统计接口
15. `MailService` 选型（如 PHPMailer）并实现真实发送
16. ~~修正生成项目 README 的目录结构漂移~~ ✅ 部分自动消解：S2 已真正建出 `app/model/`、`app/validate/`、`app/support/`、`app/exception/`；`template/` 仍未使用，README 描述待 S5 一并校正

### P4 收尾 S2 遗留（无外网也能做）

17. **PHPStan level 7 闸门**（S2/P9 未完成）：需要外网安装 `phpstan/phpstan` + `phpstan/extension-installer` + `thinkphp/phpstan-thinkphp`；配置与 `composer stan` 已就绪，联网后先看是否要出 baseline
18. `Warning` / `Log` 列表改模型查询并验证软删除过滤（当前仍 `Db::name` + 别名，`__TABLE__.deleted_at` 在别名下的行为需实测）
19. `app/controller/Index.php`（公开首页）的 4 处 `Db::name` 收敛到模型，统一软删除口径
20. 商品软删除方案：`uk_products_sku` 与软删除冲突，需定「唯一键含 `deleted_at`」或「删除后 SKU 加后缀」后再开软删除
21. 非 API 路径（如 `/nope-page`）的 404 页：仍是 HTML 500，属页面侧渲染链问题（TP 错误模板在 PHP 8.3 下的 `htmlentities(NULL)` 告警）
22. `.backup/*.ps1` 迁移到 `scripts/` 并改为从 `.env` 读凭据（当前脚本内含本机 root 密码，目录已 gitignore）

### P5 架构治理主线（按计划顺序）

23. **S3 前端公共层**：`utils/request.js`、`api/*.api.js`、`constants/enums.js`、`styles/tokens.css`、`components/`、`composables/`、`layouts/`、`views/<模块>/` 内聚（顺带根治 UI 第 8 类问题）
24. **S4 闸门**：✅ 2026-12-02 完成 `verify.ps1`（php -l / PHPStan / build / 结构校验 / 契约校验 / HTTP 冒烟，6/6 PASS）；用户确认 ESLint/stylelint/php-cs-fixer 不纳入
25. **S5 骨架化**：把 S1–S4 成果写进 `src/skeleton.js`（S2 新增的 20+ 文件见 [HINDSIGHT-ARCHIVE-2026-11-27-S2.md](HINDSIGHT-ARCHIVE-2026-11-27-S2.md) 第十二节的清单），并扩展 `validateGeneratedStructure()` —— 2026-11-30 已完成，见阶段 H
26. **MCP/P0 与分页中文（2026-12-02）**：P0 #1 两问原生 MCP 工具通过；P0 #2 用户确认浏览器全部通过；分页英文→中文按三层修复落地（契约 §5.1 + C8 + 生成器/实例 + 参考落盘），用户复验通过
