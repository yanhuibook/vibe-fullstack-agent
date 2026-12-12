# 代码落点地图（调研结论唯一索引）

**性质**：本文件是「一次调研、多次复用」的落盘结论，不是过程日志。凡是花过成本查出来的文件位置、覆盖关系与边界，全部集中在这里。
**用法**：**动手前先读本文件**，命中落点就直接改，禁止再次全仓检索或派 Explore 扫源码；只有本文件明确标注「未覆盖」时才做新的定向调研，查完必须回写本文件。
**权威关系**：业务规则以 `FRONTEND-CONTRACT.md` / `AI-CODE-DISCIPLINE.md` 为准，本文件只回答「改哪里、别再查什么」。开局底座、开源参考摘要（§七）、重复模式台账（§八）、生成物数据库事实索引（§九）统一见 `PROJECT-CONSTITUTION.md`。
**维护**：任何跨模块调研得出的结论必须回写本文件（纪律 §4.16），只留在对话里视为未完成；若属于「重复出现的需求」，同时回写 `PROJECT-CONSTITUTION.md` §八（§4.18）。
**投喂**：参考开源项目只读 `PROJECT-CONSTITUTION.md` §七，按目录→模块→片段分层取用；「整仓参考」指令不照做（§4.17）。
**更新**：2026-12-07

---

## 一、三层同步的精确落点

| 层 | 位置 | 说明 |
|---|---|---|
| 生成器骨架（企业官网） | `src/skeleton.corporate.js` | 企业官网后台**绝大多数**文件由这里无条件覆盖（映射表 `map.set(...)` 循环，约 `:3358` 起）。新增常量后必须登记进映射表，否则不落盘。 |
| 生成器骨架（内容/分类） | `src/skeleton.content.js`、`src/skeleton.product-category.js` | 新闻/文件/系统设置、产品分类树。 |
| 生成器骨架（云仓公共层） | `src/skeleton.public.js` | 29 键，由 `scripts/build-skeleton-public.js` 从 `D:/software/yun_cang` 生成，**不要手改**；改完跑 `--check`。 |
| 生成器模板 | `src/templates/`（云仓）、`src/templates-corporate/`（企业官网） | 各 7 个子目录 `profile.json` + `.tpl`；`src/init.js` 的 `injectTemplates()` 先跑，随后骨架映射表覆盖同名文件。**两边都定义同一文件时必须两边都改**。 |
| preset / profile | `presets/*.json`、`profiles/*.json` | `corporate-site.json` 指向 `skeleton.corporate.js` + `templates-corporate`。新增项目类型只加包，不改 `src/` 内核。 |
| 当前实例 | `D:\software\corporate-site-full` | 本阶段已授权修改；`D:\software\yun_cang` 写入需额外授权。 |
| 契约 / 纪律 | `FRONTEND-CONTRACT.md`、`AI-CODE-DISCIPLINE.md` | 写完代码必须回写。 |
| 机器校验 | `scripts/validate-contract.js`（C1–C10，入参为生成物 `<admin-src-dir>`）、`test/p4b-corporate.test.js`（生成物断言）、`test/skeleton.test.js`（核心骨架 + 入口登记/防复活断言，读仓库根目录文档） | 三层同步的防遗忘层；文档治理校验不进 C 系列、不另建第二套脚本。 |
| 文档 | `PROJECT-CONSTITUTION.md`（§七/§八 唯一投喂入口，两份独立文档已撤销）、本文件、`dev_log.md`（按 §号追加）、`HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md`、`NEW-SESSION-PROMPT.md`、`CODEBUDDY.md` | 基线数字变化要同步；文档合并/撤销时三份入口与 `test/skeleton.test.js` 断言必须同步。 |
| 架构守规子代理（IDE） | `D:\software\.codebuddy\agents\architecture-guard.md`（项目级 `agentic`，`tools: Read/Grep/Glob`，只读） | 大改生成器骨架/preset/契约前或提交前点名调用，只返回违规清单；**只指向本节与宪法/契约/纪律，不复制规则正文、不另立第二套规范**。 |

---

## 二、「改一个后台功能」落点清单（照单执行，不用再搜）

| 要改的东西 | 生成器源头 | 实例 | 契约/校验 |
|---|---|---|---|
| 后台 API 路由 | `CORPORATE_ROUTE` (`skeleton.corporate.js`) + `templates-corporate/route/route.tpl` | `route/app.php` | `test/p4b-corporate.test.js` 断路由字符串 |
| 前端路由 / 菜单标题 | `CORPORATE_ROUTER` | `resources/admin/src/router.js` | 菜单由 `AdminLayout.vue` 从 `router.options.routes` 单一数据源生成，**不要手改菜单** |
| 菜单图标兜底 | `CORPORATE_MENU_ICONS`（`ICONS` 对象） | `resources/admin/src/utils/menuIcons.js` | 断言 `profile: User` 之类 |
| 页面 | 新增 `CORPORATE_*_VIEW` 常量 + 映射表登记 | `resources/admin/src/views/<模块>/index.vue` | C10 / 契约 §4、§8.1 |
| API 封装 | `templates-corporate/api/profile.json` 的 `endpoints`（`auth.api.js` 等由模板产出，骨架映射表里**没有**） | `resources/admin/src/api/*.api.js` | C1/C2/C3 |
| 控制器 / 服务 | `templates-corporate/controller/profile.json`、`service/profile.json`；被骨架覆盖的（`AuthService.php`）还要改 `CORPORATE_AUTH_SERVICE` | `app/controller/api/*`、`app/service/*` | 相关专项断言 |
| 搜索栏 | 各 `*_VIEW` / `CORPORATE_*_INDEX` 的 `#search` | 对应 `index.vue` | 纪律 §4.14、契约 §3.3、C9、两条遍历测试；**唯一基线 `views/logs/index.vue`** |
| 用户中心 / 自助改密 | `CORPORATE_AUTH_SERVICE` + `CORPORATE_PROFILE_VIEW` + 路由/路由表/图标 + 模板 api/controller/service/route | `AuthService.php`、`Auth.php`、`route/app.php`、`auth.api.js`、`router.js`、`menuIcons.js`、`views/profile/index.vue` | 纪律 §4.15、契约 §5.2/§8.5、C10、两条测试 |
| 角色管理 / 菜单授权 | `CORPORATE_ROLE_CONTROLLER` + `CORPORATE_ROLE_SERVICE` + `CORPORATE_ROLE_VIEW` + `CORPORATE_ROLES_API` + `CORPORATE_ROUTE` / `CORPORATE_ROUTER` / `CORPORATE_MENU_ICONS` 映射表登记 | `app/controller/api/Role.php`、`app/service/RoleService.php`、`route/app.php`、`resources/admin/src/api/roles.api.js`、`resources/admin/src/views/roles/index.vue`、`router.js`、`menuIcons.js` | 契约 §5.2「角色管理」、`test/p4b-corporate.test.js` 角色专项；只写 `yc_rule` 的 menu 节点，不动 `rule:grant` 操作节点 |
| 后台菜单权限 | `CORPORATE_AUTH_SERVICE`（`me()` 返回 `admin.menus` / `is_super`）+ `CORPORATE_ROUTER`（`meta.node`）+ `CORPORATE_ADMIN_LAYOUT`（按节点过滤）+ `CORPORATE_ADMIN_STATE`；`templates-corporate/view/profile.json` 同步 `node` | `app/service/AuthService.php`、`router.js`、`layouts/AdminLayout.vue`、`utils/admin.js` | 契约 §8.5「后台菜单权限」、`test/p4b-corporate.test.js` 节点/过滤断言；前端只隐藏，403 仍由 `AdminAuth` 兜底 |
| 强制栏目（五栏目） | `src/skeleton.js` 的 `REQUIRED_FILES` / `validateGeneratedStructure` | — | `test/skeleton.test.js` 遍历 30 个必需文件 |

**关键覆盖关系**：`app/service/AuthService.php`、`app/controller/api/User.php`、`route/app.php`、`router.js`、`AdminLayout.vue`、`users.api.js`、`views/users/index.vue` 等**骨架映射表会无条件覆盖模板**，只改模板等于没改；`api/auth.api.js`、`app/controller/api/Auth.php` 只由模板生成。

---

## 三、开源参考：已核查结论（**不要再扫一遍**）

> **唯一投喂入口为 `PROJECT-CONSTITUTION.md` §七**（模块划分 / 关键实现 / 落地映射 / 坑 / 许可证风险 / 已确认未覆盖 / 产出模板）。下面只留索引结论；需要细节读 §七，**不读 raw 原文、不爬仓库**（纪律 §4.17）。

- 调研对象：`youlaitech/vue3-element-admin`（MIT，Vue3+Vite+TS+Element Plus，配套 ThinkPHP `youlai-think`），辅助 `vue-pure-admin`；公开站是 `StartBootstrap/startbootstrap-agency`。
- 本地原文（仅在摘要明确不足时按目标模块翻；**不再从 GitHub / CDN 获取**）：三个仓库已 `git clone` 到 `D:\software` —— `vue3-element-admin`、`vue-pure-admin`、`startbootstrap-agency`；历史缓存 `REFERENCE-2026-12-02-ADMIN-LAYOUT.md`、`REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md`、`REFERENCE-vue3-element-admin-raw.scss`（约 1523 行，8 个样式文件）、`REFERENCE-corporate-site-STYLE-ANALYSIS.md`、`REFERENCE-corporate-site-agency-raw.css` 保留为备份。
- **覆盖**：`div.page-container` 分区顺序（header→search→toolbar→table→pagination→dialog）；**页面标题由路由 `meta.title` 提供、页面内不写 `<h2>`**；登录页 `el-form size="large"` + User/Lock `prefix-icon` + 44px 按钮；input focus 三态；Element Plus 中文 locale `zhCn`；表格单元格头像。
- **覆盖补充（2026-12-09 取证）**：两个本地 clone 均有「角色-菜单授权界面」——`vue3-element-admin` 的权限表（分组行 + 过滤），`vue-pure-admin` 的勾选树（搜索/展开折叠/全选/父子联动）；索引与落地映射已写入宪法 §7.2/§7.3，只借交互形态，不改自有组件与令牌。
- **未覆盖（已确认 0 命中，别再找）**：用户中心 / 个人中心 / Profile / 修改密码 / Change Password / 账号设置 / UserCenter / 搜索栏按钮配色 / 表单校验规则 / 密码策略 / 后端 RBAC 节点与 `@auth false` 实现。唯一「用户相关页面」记录是 `src/views/system/user/index.vue`（管理员管理他人账号的列表页）。
- 结论：这些需求的方向**不未知**，按纪律 §4.8 直接复用自有基线，不现爬、不引入 TS/UnoCSS/Pinia/动态路由/新依赖。

---

## 四、认证、密码与日志（已核实，不用再查源码）

- 身份：服务端 PHP Session（`Session::get('admin_id')` / `admin_username`），无 JWT / Authorization 头；前端 `request.js` 用 `credentials: 'same-origin'`，非 GET 自动带 `X-CSRF-Token`，`request()` 抛 `Error(data.message)`。
- 密码：`password_hash($pwd, PASSWORD_DEFAULT)` + `password_verify()`，无 md5；`app/model/Admin.php` 的 `$hidden = ['password_hash']`；长度下限 10 位。
- 表：`yc_admins(id, username, password_hash, created_at, updated_at, deleted_at)`，**无 status 字段**，软删除靠 `deleted_at`；日志表 `yc_operation_logs(admin_id, action, target_type, target_id, detail, ip, created_at, ...)`。
- `app/middleware/AdminAuth.php` 顺序：401 未登录 → 419 CSRF（POST/PUT/DELETE/PATCH）→ 403 RBAC 节点。`@auth false` 写进方法 docblock 可跳过节点校验（`app/support/RuleNode.php::isExempt`），仍要求登录与 CSRF；`me()` 即如此。非 super 角色对未登记节点一律 403。
- 菜单可见性（2026-12-09）：`me()` 返回 `admin.menus`（`yc_rule` 中 type=menu 且 enabled 的节点，super 返回全量）与 `admin.is_super`；`router.js` 的 `meta.node` 与节点名一一对应，`AdminLayout.vue` 据此过滤，前端隐藏不等于授权，403 仍由 `AdminAuth` 兜底。节点名由 `RuleNode::node()` 决定（`CaseController` → `case_controller/index`，`NewsCategory` → `news_category/index`），新增控制器后必须跑 `php think rule:scan` 补节点。
- 日志统一 `OperationLogger::log(request(), '<动作>', '<类型>', $id, [...])`，`detail` 只放短摘要，**禁止记录密码、token、整包请求体**。
- 两个密码接口**并存不可合并**：`POST /api/admin/profile/password`（当前用户自助改自己的密码，`@auth false`）与 `POST /api/admin/users/<id>/password`（管理员重置他人密码）。

---

## 五、既有分叉与边界（只报告，不顺手修）

- 模板层 `AuthService` 是数组返回 `['code'=>...]`，实例 `AuthService` 是 `ApiException` + `BaseController::success()`；两处各自加能力，不重构。
- `skeleton.corporate.js` 的 `CORPORATE_AUTH_SERVICE` 覆盖模板同名文件；`CORPORATE_ROUTER` 覆盖 `router.js`；`CORPORATE_ADMIN_LAYOUT` 覆盖 `AdminLayout.vue`。
- 云仓 `src/templates/view/profile.json` 是旧 `<div><h2>` 骨架，与 `PageContainer` 基线不同（纪律 §4.14.6）。
- `users/cases/categories` 的 `#search` 只有「新增」按钮，不算搜索栏，C9 不触发。
- 日志管理页的 IDE Web Error（`getBoundingClientRect` null）用户已明确「那就不改它」，不要诊断或修复。
- `GET /admin/<path>` 是 SPA 入口，只有 GET；用 POST 探测 `/admin/profile` 得到 404 是正常的，不能据此判断页面不存在。

---

## 六、验收命令与基线（HANDOFF §六）

```powershell
cd D:\software\vibe-fullstack-agent
node --test test/*.test.js                       # 期望 129/129 fail=0
node scripts/build-skeleton-public.js --check   # 29 条逐字节一致
node scripts/validate-contract.js D:\software\corporate-site-full\resources\admin\src   # 46 文件通过（2026-12-09）
node scripts/validate-contract.js D:\software\yun_cang\resources\admin\src             # 26 文件存量核对
cd D:\software\corporate-site-full
php -l <改过的 PHP 文件>; php think migrate
cd D:\software\corporate-site-full\resources\admin
npm run build
```

浏览器实测用 `127.0.0.1:8000`；路由存在性判定用 HTTP 状态码（`/api/admin/me` 401 vs 不存在 404），不用 `get_routes`。

数据库表结构、迁移序号与脱敏边界的**唯一索引**是 `PROJECT-CONSTITUTION.md` §九（尤其 9.4 迁移规则、9.5 脱敏）；跑 `php think migrate` 前先核对 §九，不要从历史 HANDOFF 里找表数。

**常见坑**：测试里同一个作用域别重复声明变量（会让整个测试文件加载失败、总数骤降）；`auth.api.js` 由模板产出，骨架 `injectSkeleton()` 的 `byPath` 里取不到，只能在 `injectTemplates` 结果里断言；改完测试条数要同步 `CODEBUDDY.md` / HANDOFF §二/§六 / 开场白的基线数字。
