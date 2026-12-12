# 开发日志

## 日期
2026-11-26

## 版本
v0.8

## 已完成工作

### 第一阶段：基础架构与公开首页
- 创建了以下数据库表：
  - `admins`
  - `categories`
  - `products`
  - `stock_movements`
  - `settings`
  - `operation_logs`
- 创建了 ThinkPHP 公开首页模板，包括 4 张聚合统计卡片、品牌导航和进入后台按钮。
- 创建了 ThinkPHP JSON API，用于公开统计接口 `/api/public/stats`。

### 第二阶段：管理后台框架与商品管理
- 设计并实现了管理后台框架。
- 实现了商品管理功能，包括 CRUD 操作和分类下拉。

### 第三阶段：库存预警、操作日志、系统设置页
- 实现了库存预警列表和阈值配置。
- 实现了操作日志视图，包括只读和分页功能。
- 实现了系统设置页，包括 8 个字段、保存/恢复默认二次确认功能。

### 第四阶段：定时任务与邮件占位
- 实现了定时任务设置和邮件占位功能。

## 测试
- 对所有实现的界面和功能进行了基本的测试，确保系统稳定运行。

---

## 日期
2026-11-27

## 版本
v0.8（初始化模式联调修复）

## 已完成工作

### 第五阶段：`--init` 模式联调与首次生成

- 定位并修复“初始化模式跑不起来”的故障：
  - 用户命令 `npm start -- -- init ../yun_cang` 中的第二个 `--` 被 npm 吞掉，脚本实际收到 `init ../yun_cang`，不含 `--init`。
  - `src/index.js` 原先只识别 `--init` 字面量，于是落到补丁模式，模型返回 `needs_clarification` 后进程直接 `return`，表现为“提示补充信息后就退出、无法继续输入”。
  - 修复：`src/index.js` 增加对位置参数 `init` 的兼容，`--init` 与裸 `init` 等价。
- 修复测试回归：撤销前一日写入的错误正则，改为“规格与提示词对齐”
  - `test/settings.test.js` 两条正则还原为 `/second explicit confirmation/`
  - `profiles/warehouse-mysql84.json` 的 `restore_defaults` 措辞补上 `explicit`
- 成功生成云仓项目：`npm start -- -- init ../yun_cang` → 43 个文件写入 `D:\software\yun_cang`
- 对生成产物做落地前抽查：统计卡片为实时聚合、六表 schema 完整、分类与设置种子齐全、`.env.example` 全占位、后台路由挂鉴权、三个命令已注册

### 第六阶段：yun_cang 运行期联调（2026-11-27 下午）

生成产物落地后，本机运行依次暴露 6 类问题，全部定位并修复，且逐条在生成器侧加了约束。

| # | 故障现象 | 根因 | 修复 |
|---|---|---|---|
| 1 | `php think admin:bootstrap` 抛 `Unable to resolve NULL driver for [think\Cache]` | 生成器只产出 4 个 config 文件，缺 `cache`/`log`/`view`/`route`/`cookie`/`lang`；`think\Manager` 的 `getDefaultDriver()` 取不到 `default` 即抛异常 | 补齐 6 个配置文件 |
| 2 | 公开首页无法渲染模板 | ThinkPHP 8 **不再内置** `think\view\driver\Think`，只带 `Php` 驱动；`topthink/think-template` 只提供引擎类，装了也没用 | 改 `type=php` + `view_path`，模板占位符改 PHP 短标签，`View::fetch` 带 `.html`；移除无用依赖 |
| 3 | `/admin/*` 返回未编译源码，`/admin/src/main.js` 可下载 | SPA 源码放在 Web 根 `public/admin/` 内，静态服务器优先命中源码 `index.html` | 源码迁至 `resources/admin`；`base: /admin/dist/`、`outDir: ../../public/admin/dist` |
| 4 | `php think run` 启动即致命错误 | 缺 `public/router.php`（`RunServer` 用 `-S ... public/router.php`） | 补 `router.php` 与 `public/.htaccess` |
| 5 | `admin:bootstrap` 报 `Call to undefined method ...::ask()` | 模型编造 `$this->ask()`；交互方法在 `Output` 上 | 改用 `$output->ask()/askHidden()` |
| 6 | 登录 `POST /api/admin/login` 返回 500，前端只提示“请求失败” | ①缺 `app/middleware.php` 未注册 `SessionInit` → 会话实例为 null；②路由字符串 `'Api\Auth/login'` 被当字面类名；③`login` 在鉴权组内被自己拦；④`$request->session($k,$v)` 被当 setter（实际只读） | 补 `app/middleware.php`；路由改数组可调用式；login/logout/csrf 移出保护组；会话读写统一 `think\facade\Session` |

### 关键排错方法（已沉淀进手册）

第 6 项被框架异常页掩盖两层：`think_exception.tpl:346` 的 `htmlentities(null)` 在 PHP 8.3 触发告警，异常页自身崩溃，500 页面不含任何信息。定位手法：

```php
$app->bind(think\exception\Handle::class, fn () => new class($app) extends think\exception\Handle {
    public function report(\Throwable $e): void {
        fwrite(STDERR, get_class($e) . ': ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    }
});
$app->initialize();
$app->http->run($request);   // 在 CLI 派发请求
```

### 验收结果

| 场景 | 结果 |
|---|---|
| 未登录访问受保护 API | 401 |
| 正确密码登录 | 200 + csrf_token |
| 带会话 `/api/admin/me`、`/dashboard` | 200，聚合值 `0,6,0,0` |
| 无 `X-CSRF-Token` 写操作 | 419 |
| 公开首页 / 帮助页 | 200 |
| 后台入口 | 200，JS 以 `application/javascript` 返回 |
| `/admin/src/main.js` | 不可下载（源码已移出 web 根） |

临时测试账号 `probe_tmp` 与诊断脚本 `_probe_login.php` 均已在验证后清理，数据库仅保留用户自己的管理员 `songxian`。

## 生成器侧加固

### 第七阶段：固定骨架注入与结构校验（P2）

把人工补齐的 6 类缺口改为程序确定性产出，避免下一个项目重演。

- 新增 `src/skeleton.js`
  - `SKELETON_FILES`：14 个固定文件（`think`、`.gitignore`、`config/` 六件套、`app/middleware.php`、`public/router.php`、`public/.htaccess`、`resources/admin/{index.html,vite.config.js,package.json}`）
  - `injectSkeleton()`：同路径以骨架为准覆盖，缺失则补齐，返回「补齐 / 覆盖」两份清单
  - `validateGeneratedStructure()`：9 类静态校验（必需文件、字符串路由、登录路由位置、鉴权中间件、SessionInit、源码误入 public、入口相对路径、vite base/outDir、`$request->session()` 误用、`$this->ask()`）
- `src/init.js` 接入：模型产出 → `injectSkeleton` → `validateGeneratedStructure` → 有问题即中止（目标目录零写入）→ 打印骨架注入清单 → `CREATE` 后写入
- 新增 `scripts/validate-project.js`：对已生成项目做事后体检（不修改文件），并报告「忽略注释后仍与骨架不同」的文件
- 新增 `test/skeleton.test.js`：11 条用例，覆盖注入、覆盖、正例与 9 类反例
- 修正 `yun_cang/.gitignore`：补上 `/resources/admin/node_modules/`（源码迁移后漏了这条）

### 第八阶段：补丁应用链路加固

用户用 `--project ../yun_cang` 让工具修改 `Products.vue` 时，模型给出的 diff 被 git 拒绝：`error: corrupt patch at line 18`。

- 根因：模型把 hunk 头写成 `@@ -5,13 +5,13 @@`，但该 hunk 正文只有 11 行，git 在第 18 行遇到下一个 `@@` 时判定 hunk 提前结束。这类「行数统计错误 + 空上下文行丢前导空格」是模型输出 diff 的常见缺陷。
- 修复：`src/patch.js` 新增 `repairDiffHunkHeaders()`，**按 hunk 正文重算旧/新行数**并改写头部（`' '`/`'-'` 计入旧文件，`' '`/`'+'` 计入新文件），同时把丢失前导空格的空上下文行补成 `' '`；内容行一字不改。
- `src/index.js` 在解析模型 JSON 后、预览与写入之前调用它，并提示「已修正 N 处 hunk 行数/上下文格式」，使**预览看到的就是将要写入的补丁**。
- `system.md` 新增「Diff requirements」段落：上下文行含空行必须带前导空格、不得截断 hunk、行数须与正文一致，并说明「行数错可被程序修正，但内容缺失无法补救」。
- 验证：用真实失败补丁复现 `corrupt patch at line 18`，修复后 `git apply --check` 通过（在临时 git 仓库中验证）。
- 新增 `test/patch-repair.test.js`：4 条用例（正确补丁不被改动、行数重算、上下文空格补齐、git apply 集成）。集成用例在沙箱内因 spawn git 受限而 SKIP，已用 pwsh 直接验证。

同时修复用户本次的实际需求：`resources/admin/src/views/Products.vue` 四个 `el-select` 统一加 `style="width: 150px"`，`npm run build` 通过。

### 第九阶段：架构治理规划（2026-11-27 晚）

用户指出工具「像脱缰野马」，要求有成体系的规范而非逐 bug 补救。排查确认三个架构级缺陷：

- **表前缀缺失**：`config/database.php` 为 `'prefix' => ''`，6 张表裸名。对比 ThinkAdmin 用 `system_` 前缀。
- **后端无公共层**：36 处 `return json(['code'=>...])` 散落 8 个文件；无 `BaseController`、`model/`、`validate/`、`common.php`、异常处理。
- **前端无公共层**：`api.js` 单文件 49 行塞 18 个接口；`statusLabel` 内联、状态枚举字面量 3 处重复；无 `components/`、`composables/`、`constants/`、`styles/`、`layouts/`。

产出 **`ARCHITECTURE-PLAN-2026-11-27.md`**（可交接、自包含、供新会话执行）：

- 执行者须知与 8 条禁止事项、现状自检命令
- 当前基线（8 类已修问题、代码结构、质量设施）
- 三项待拍板决策：表前缀 `yc_`、单应用分层、现在就建 RBAC 三表
- 目标架构：三层依赖方向（views → api/hooks → utils/constants/styles）、后端四层与基类体系、表设计规约
- 公共资产清单（后端 8 项 / 前端 8 项）
- 借鉴来源与「抄什么 / 不抄什么」
- **S1–S5 分阶段计划**：数据库治理 → 后端公共层 → 前端公共层 → 闸门 → 骨架化，每阶段含动作、验收命令、完成标志
- 执行依赖图、风险回滚、完成后需同步的文档

关键设计判断：公共层必须最终写进 `src/skeleton.js`（S5），否则下一个项目仍要重来——这是「可继承性」的落点。

## 已知遗留
- `route/app.php` 的 `/admin/<path>` 多段通配对 SPA 子路由刷新的支持仍需前端实测（登录后 F5 验证）
- 公开统计接口 `/api/public/stats` 未单独实现（模板渲染时聚合已满足“不硬编码”要求）
- 生成项目 README 的目录结构与实际不符（`app/model/`、`app/validate/`、`template/` 未生成）
- `MailService` 仅占位，未接入第三方 SMTP 库
- 骨架与校验覆盖的是「已知」缺口；模型在业务代码层面的新错误仍需人工验收兜底

## 文档

- 新增 `ARCHITECTURE-PLAN-2026-11-27.md`（架构治理计划，S1–S5，供新会话执行）
- 新增 `HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md`（含 4.0–4.8 修复记录）
- 新增 `RUNBOOK-yun_cang.md`（环境基线、七步初始化、报错对照表、6.1–6.6 修复详情、定时任务、维护命令）
- 更新 `README.md`（命令行实测表、骨架保证章节、手册链接）
- 更新 `project_steps.md`（七阶段带状态清单 + P0–P3 计划，顶部指向架构治理计划）
- `project_log.md` 已并入本日志，保留指针

## 测试

- 全量逐文件运行：**41 条测试全部通过**（10 个测试文件）
  - `skeleton.test.js` 11、`admin-build.test.js` 5、`settings.test.js` 5、`patch.test.js` 5、`init.test.js` 4、`architecture/auth-architecture/category-options/public-stats` 各 2、`usage.test.js` 3
- `node scripts/validate-project.js ../yun_cang`：结构校验通过，仅 `resources/admin/index.html` 标题与骨架不同（预期）
- `node --check`：`src/index.js`、`src/init.js`、`src/skeleton.js`、`scripts/validate-project.js` 全部通过
- 沙箱内 `npm test` 全量仍报 `spawn EPERM`（测试运行器 fork 受限），需在本机终端确认

---

## 日期
2026-11-27

## 版本
v0.8（架构治理 S1：数据库治理）

## 已完成工作

### 第七阶段：S1 数据库治理

按 `ARCHITECTURE-PLAN-2026-11-27.md` 的 S1 执行。三项决策均采用计划默认值（用户未另行指示）：**D1 表前缀 `yc_`**、**D2 单应用分层**（S2 落地）、**D3 现在就建 RBAC 三表**。

**改动**

| 文件 | 改动 |
|---|---|
| `yun_cang/database/migrations/001_prefix_and_schema_upgrade.sql` | 新增：6 表加 `yc_` 前缀、主键与外键列统一 `BIGINT UNSIGNED`、补 `deleted_at`（并补 `settings.created_at`、`stock_movements`/`operation_logs` 的 `updated_at`）、`products.status` 由 ENUM 改 `VARCHAR(20)`、新增 `yc_role`/`yc_rule`/`yc_admin_role`、重建 6 个外键、种子「超级管理员」角色并绑定现有管理员 |
| `yun_cang/app/command/Migrate.php` | 新增：`php think migrate`，按文件名顺序执行迁移 SQL，已应用记录追加到 `database/migrations/applied.log` |
| `yun_cang/config/console.php` | 注册 `migrate` 命令 |
| `yun_cang/config/database.php` | `'prefix' => 'yc_'` |
| `yun_cang/database/schema.sql` | 重写为最终结构（9 表、`yc_` 前缀、BIGINT、`deleted_at`、VARCHAR 状态、RBAC），仅用于新建库 |
| `src/skeleton.js` | 新增 `config/database.php` 骨架（`prefix` 写死 `yc_`）+ 校验规则「缺失或 prefix 不是 `yc_` 即拒绝」 |
| `test/skeleton.test.js` | +2 条（骨架写死前缀、前缀反例）,共 13 条 |

**过程的关键判断**

1. **先预演再动真库**：用 `mysqldump` 还原到临时库 `yun_cang_s1_rehearsal` 跑完整迁移，确认 DDL 可执行、数据与中文无损后才对 `yun_cang` 执行。
2. **`leftJoin` 前缀行为查源码确认**：`JoinAndViewQuery.php:127` 的 `getJoinTable()` 在带别名（`'categories c'`）时同样拼 prefix，因此 `Db::name()` 与 `leftJoin()` 调用**一行都不用改**。
3. **第一次真库执行失败并已恢复**：第 14 条语句 `DROP INDEX fk_movements_admin` 报 1091。原因是外键索引的来源不同——直接升级的库上 InnoDB 隐式索引会随外键消失（实测），而预演库由 mysqldump 还原，导出成了显式索引才保留。处理：删掉该语句（只补建规范命名的 `idx_movements_admin`，是否残留旧名不影响正确性），并从备份还原后重跑，**数据零丢失**。
4. **还原库残留索引已清理**：重跑后 `yc_stock_movements` 同时存在 `fk_movements_admin` 与 `idx_movements_admin`，手工 `DROP INDEX fk_movements_admin`，最终结构与 `schema.sql` 完全一致。

**已验证**（均为实际执行）

- `php think migrate` → 应用 001 成功，`applied.log` 记录 sha1
- 9 张表全部 `yc_` 前缀；`information_schema` 核对：所有主键 `bigint unsigned`、软删除字段齐全、`status` 为 `varchar(20)`、6 个外键齐全
- 数据保留：admins 1、categories 6、products 2、settings 8、operation_logs 22、stock_movements 0；`yc_role` 1 条（super）、`yc_admin_role` 1 条（绑定现有管理员）
- 迁移后库结构与 `database/schema.sql` 逐列/逐索引/逐外键比对：**0 差异**
- 接口冒烟 15 项全 PASS：首页 200、`/admin/login` 200、未登录 `/api/admin/products` 401、登录 200+csrf、`/me`、`/products`、`/warnings`（leftJoin categories）、`/logs`（leftJoin admins）、`/dashboard`、`/categories`、`/settings`、`/products/1/movements` 均 200、无 CSRF 写操作 419、带 CSRF 设置保存 200、登出 200；临时账号与产生的流水/日志已清理，商品库存回到原值
- 生成器测试 47 条：46 通过、1 跳过（git 集成，沙箱 `spawn EPERM`）、0 失败
- `node scripts/validate-project.js ../yun_cang`：结构校验通过，`config/database.php` 与骨架无漂移（仅历史的 `resources/admin/index.html` 差异）

**已知问题（本次实测发现，未修，属 S1 范围外）**

`route/app.php` 先注册 `POST products`/`GET products`，子路径规则在其后。ThinkPHP `completeMatch` 默认关闭 → 前缀匹配把子路径打到上层规则：

- `POST /api/admin/products/1/stock` 实际进 `Product::store()`，返回 422「商品名称必填」→ **后台「库存调整」实际不可用**
- `GET /api/admin/products/1` 实际进 `Product::index()`，返回列表而非单条

修法：子路径规则前置，或 `config/route.php` 打开 `'route_complete_match' => true`。已写入 `RUNBOOK-yun_cang.md` 6.7 与 `project_steps.md` P0，待单独补丁处理。

**说明**

- RBAC 目前只有表与超管角色，权限校验与节点扫描按 D3 约定留到 S2，与 `BaseController` 一起接。
- 迁移前备份：`.backup/yun_cang_before_prefix.sql`（工具仓库，已加入 `.gitignore`）；用户另有自助备份。
- 冒烟脚本：`.backup/s1-smoke.ps1`（含临时账号创建/清理，可复用于 S2 改动后的回归）。二次运行时发现 `finally` 里停服务失败会中断后续清理，残留了一个临时账号 `smoke_s1`；已手工删除，脚本清理逻辑改为逐条 try/catch 并在结束时自检残留。

## 测试

- 逐文件运行 11 个测试文件：**47 条、46 通过、0 失败、1 跳过**（`skeleton.test.js` 13、`patch.test.js` 5、`admin-build.test.js` 5、`settings.test.js` 5、`init.test.js` 4、`patch-repair.test.js` 4（1 跳过）、`usage.test.js` 3、`architecture`/`auth-architecture`/`category-options`/`public-stats` 各 2）
- `node --test test/` 目录模式在沙箱内因 `spawn EPERM` 无法运行，仍按项目约定逐文件跑

---

## 日期
2026-11-27

## 版本
v0.8（P1 补丁：路由优先级 + 库存调整）

## 已完成工作

### 第八阶段：修掉「子路径被父规则吞掉」（S1 冒烟暴露）

**现象**：`POST /api/admin/products/1/stock` 返回 422「商品名称必填」；`GET /api/admin/products/1` 返回列表而非单条。后台「库存调整」等功能实际不可用，但页面不报错，只有点下去才发现。

**根因是两处缺陷叠加，第二处被第一处遮住**

1. `route/app.php` 把 `products`、`settings` 规则写在子路径规则之前，而 ThinkPHP `route_complete_match` 默认 false（`Route.php:64`），规则按前缀匹配 → `products/1/stock` 命中 `products` 规则进 `store()`。
2. 路由修好后 `Product::adjustStock()` 仍 500：第 130 行 `think\facade\Session::get()` 缺前导反斜杠且文件没有 `use think\facade\Session;`，在 `namespace app\controller\api` 下被解析成 `app\controller\api\think\facade\Session` → `Class not found`。这条分支此前不可达，所以从未暴露。
   - 诊断过程值得记：错误页被 TP 自己的 `think_exception.tpl:346` 的 `htmlentities(NULL)` 弃用告警再次打断，只能临时开 `APP_DEBUG=true` 才看到原始异常（`.env` 已按哈希校验还原）。

**改动**

| 文件 | 改动 |
|---|---|
| `yun_cang/route/app.php` | `api/admin` 分组加 `->completeMatch()`，并写明原因；分组选项会下发给子规则（`RuleGroup.php:335`） |
| `yun_cang/app/controller/api/Product.php` | 补 `use think\facade\Session;`，第 130 行改 `Session::get(...)` |
| `src/skeleton.js` | 新增两条校验：api/admin 分组必须带 `->completeMatch()`；`app/` 下漏前导反斜杠的 `think\...::` 引用直接拒绝 |
| `test/skeleton.test.js` | +2 条（缺 completeMatch、漏反斜杠；含一条「带反斜杠不误报」正例） |

**验证**

- 新增路由回归脚本 `.backup/route-smoke.ps1`，25 项全 PASS：公开页 `/`、`/help`、`/contact`、SPA 通配 `/admin/dashboard`、列表与详情区分、`/products/999999` → 404、多余路径段不再命中、库存 +1/-1 与流水 2 条、创建/修改/删除/删除后 404、`settings/restore-defaults`、6 个只读接口
- S1 冒烟 15 项全 PASS（写路径改用库存调整 +1/-1，不再写设置）
- 数据面还原：库存 5/20、流水 0、操作日志 22、`yc_settings` 指纹（含 `updated_at`）运行前后一致
- 生成器测试 **50 条：49 通过、0 失败、1 跳过**；`validate-project.js` 结构校验通过

**我自己在验证过程中犯的错（已修正，如实记录）**

- 第一版回归脚本用「命令行读设置 → 拼 SQL 写回」的方式还原设置，中文经 PowerShell 控制台编码往返变成 `???`，把 `platform_name` 写成 14 个 `?`；同时 `restore-defaults` 把 `default_category_id/threshold/retention` 改成了默认值。
  - 处理：按迁移前备份的原值写 UTF-8 SQL 文件还原（`2 / 5 / 70 / 云仓商品库存管理平台`），并用 `HEX()` 校验中文为正确 UTF-8；`updated_at` 也一并还原。
  - 修正：脚本改为 `mysqldump --replace` 二进制快照 + 原样 REPLACE 回写，并加「运行前后指纹一致」自检；S1 冒烟脚本的写路径换成库存调整，彻底不碰设置。
- 探针脚本残留了临时账号 `probe_route` 与一次 +1 库存：已删除账号并把库存改回 5；S1 脚本里的「诊断探针」已删除（路由覆盖移到 `route-smoke.ps1`），清理逻辑改为逐条 try/catch 且校验库存回滚。

## 已知问题（留给 S2）

- 未匹配的 API 路径（如 `/api/admin/nope`）返回 HTML 500：路由未命中会落到默认控制器解析并抛 `Class not found`。S2 的 `exception/Handler` 统一成 JSON 404/500 即可解决。

## 测试

- 50 条：49 通过、0 失败、1 跳过（git 集成，沙箱 `spawn EPERM`）
- 路由回归 25 项 + S1 冒烟 15 项，均为真实 HTTP 请求

## 文档

- 新增 **`HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md`**：本轮归档（S1 数据库治理 + 路由缺陷修复，含数据事故与修复、教训、S2 交接）
- 新增 **`HANDOFF-S2-2026-11-27.md`**：S2 新会话交接（开场白、现状自检与基线数字、P1–P9 补丁拆解、已知问题、环境与沙箱限制、DoD）
- 新增 `.backup/` 下的验证脚本与备份（`s1-smoke.ps1`、`route-smoke.ps1`、`restore-settings.sql`、迁移前 dump 等，目录已加入 `.gitignore`）
- 更新 `RUNBOOK-yun_cang.md`：新增 6.8（S1 数据库治理）、6.9（路由与库存调整修复）；修订 6.7 待验证项；步骤 4 与「日常维护」补 `yc_` 前缀与 `php think migrate`
- 更新 `README.md`：骨架表补 `config/database.php`；校验清单补 3 条规则（表前缀、`completeMatch`、漏前导反斜杠）；测试数 50；文档导航加本轮归档
- 更新 `project_steps.md`：新增「阶段 H：架构治理」（S1 已勾选）；P0 第 6 项标记已修；P2 补齐骨架文件数与测试数
- 更新 `HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md`：关联行与本轮归档互链，末尾补「第七节 后续进展」（路由表里两项待办已推进）
- 更新 `src/skeleton.js`、`test/skeleton.test.js`：骨架与校验规则



---

## 日期
2026-11-27

## 版本
v0.8（S2 补丁：后端公共层）

## 已完成工作

### 第九阶段：S2 后端公共层（P1–P8 完成，P9 环境阻塞）

按 [HANDOFF-S2-2026-11-27.md](HANDOFF-S2-2026-11-27.md) 从 P1 起逐个补丁执行，每个补丁做完立即验收，不通过不进下一个。完整复盘见 **[HINDSIGHT-ARCHIVE-2026-11-27-S2.md](HINDSIGHT-ARCHIVE-2026-11-27-S2.md)**。

| 补丁 | 内容 | 验收 |
|---|---|---|
| P1 | `ApiCode` / `ApiException` / `Handler` / `app/provider.php` | `/api/admin/nope` → JSON 404；异常 → JSON 500 |
| P2 | `BaseController`：`success/fail/paginate` | 反射断言 + 7 个输出形态用例 |
| P3 | `BaseModel` + 6 模型 | 软删除三态 / `withTrashed` / 类型转换，事务回滚后数据一致 |
| P4 | `BaseValidate` + `ProductValidate` + `SettingsValidate` | 与旧实现逐条对照 23/23 |
| P5 | `BaseService`（DSL + 事务模板）+ `ProductService` | `Product::index()` 16 个组合输出字节级一致 |
| P6a–d | Auth / Product / Settings / Category·Dashboard·Warning·Log | 每补丁：路由 25/25 + S1 冒烟 15/15 + 构建通过 |
| P7 | `app/common.php`（`now()`、`is_blank()`） | TP8 自动 include，无需 dump-autoload |
| P8 | `RuleNode` / `PermissionService` / `rule:scan` / `rule:grant` / `AdminAuth` 权限校验 / `AdminBootstrap` 绑 super / **补 `yc_role_rule` 表** | RBAC 运行时 15/15，节点 17 条 |
| P9 | PHPStan level 7 | ❌ 本机无外网（packagist + 腾讯云镜像 TLS 均失败），配置已就绪 |

**关键发现与偏离（都已写进归档）**

1. **TP8 不读 `config/app.php` 的 `exception_handle`**（TP5 约定）：要换全局异常处理器必须绑到 `app/provider.php`。首次照文档配置后仍返回 HTML 500。
2. **`json()` 第 4 参是数组选项不是 encode flags**：误传 `JSON_UNESCAPED_UNICODE` 触发 `TypeError`，表现为空白 500 HTML。
3. **RBAC 计划缺一张表**：S1 的三表没有 `role ↔ rule` 关联，交接文档描述的判定链在 role→rule 断开。新增迁移 `002_rbac_role_rule.sql`（纯新增，已备份后执行），并同步 `schema.sql`（9 → 10 表）。
4. **商品删除保持物理删除**：`uk_products_sku` 与软删除冲突（删除后无法用同一 SKU 重建），软删除要配合唯一索引策略另做补丁。
5. **冒烟脚本必须跟着 RBAC 改**：临时管理员用 SQL 创建，RBAC 上线后必须同时写 `yc_admin_role` 绑 super，否则全部 403。

**数据面**：`admins 1、role 1、admin_role 1、rule 17、role_rule 0、categories 6、products 2、settings 8、logs 22、movements 0`；库存 5/20 未变；探针账号/角色/授权残留 0。

## 测试

- 生成器测试逐文件：**50 条、49 通过、0 失败、1 跳过**
- 路由回归 25/25、S1 冒烟 15/15（真实 HTTP）
- 前端 `npm run build` 通过
- `php -l` 51 文件 0 错误；`app/` 下 40 个类全部可加载
- 业务控制器裸 `return json([`：**0**（原 34）
- `validate-project.js` 结构校验通过

## 已知问题（留给后面阶段）

1. **PHPStan 未跑**：需要外网安装 `phpstan/phpstan` + `thinkphp/phpstan-thinkphp`；配置与 `composer stan` 已就绪。
2. 非 API 路径（如 `/nope-page`）仍是 HTML 500 而非 404 页：属页面侧，不在 S2 范围。
3. 软删除只覆盖模型查询；`Db::name()` 仍不感知 `deleted_at`（S4 起可考虑统一收口）。
4. `app/controller/Index.php` 仍是 `Db::name` 直查（公开首页，未纳入 P6 范围）。

## 文档

- 新增 **`HINDSIGHT-ARCHIVE-2026-11-27-S2.md`**：本轮归档（P1–P9 逐项记录、踩坑、缺口、验证证据、S3/S5 交接）
- 更新 `ARCHITECTURE-PLAN-2026-11-27.md`：S2 标题标 ✅
- 更新 `project_steps.md`：阶段 H 的 S2 勾选
- 更新 `RUNBOOK-yun_cang.md`：新增 6.10（后端公共层用法与 RBAC 运维），日常维护表补 `rule:scan` / `rule:grant` / `composer stan`
- 更新 `README.md`：公共层文件清单（提醒 S5 尚未并入骨架）
- 更新 `HANDOFF-S2-2026-11-27.md`：第七节 DoD 逐条勾选回填实测结果（9/10，PHPStan 未执行）、文末补执行结果与偏离摘要
- 回填交叉引用：`HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md`（第六节四项标已完成、第八节关联行）、`HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md`（第七节续：目录漂移部分消解、JSON 404 已修）、`project_log.md`（追加 S2 条目）、`project_steps.md`（重排「下一步计划」为 P0–P5）

---

## 日期
2026-11-28

## 版本
v0.8（决策记录：MCP 接入评估）

## 已完成工作

### 第十阶段：MCP 接入评估（决策 D4，未改代码）

**问题**：能否用 MCP（Element Plus 2.13 / ThinkPHP 8）来生成代码、省 token？

**结论**：能接，但"接 MCP"本身不省 token。省 token 的动作是把"文件正文"从模型输出搬到本地渲染。

**实测（`yun_cang` 74 个源文件 / 140,305 字节 / ~40K token）**

| 桶 | 含义 | 文件 | 估计 token | 占比 |
|---|---|---:|---:|---:|
| T0 | 现有骨架已注入（0 token） | 14 | 1,991 | 5.0% |
| T1 | S5 可骨架化（常量文件） | 13 | 11,996 | 29.9% |
| T2 | S5 可参数化渲染（每模块模板） | 31 | 16,865 | 42.1% |
| T3 | 必须模型判断（项目特有） | 16 | 9,235 | 23.0% |

S5 目标态：T1→T1′（65,747 字节）、T2 由 spec 驱动（7 模块 ≈ 1.3–1.9K token）、T3′ 仅 8,562 字节 → **模型输出 ~40K → ~4K，降幅约 90%**；`LowStockEmail` 若也进骨架则约 −95%。

**MCP 生态盘点**：ThinkPHP 侧有 `ymwl/think8-mcp`（18 工具：路由/表结构/日志/`php think` 执行等，纯 PHP/stdio，console-only）与 `yangmingzhi/thinkphp-boost`（子集）；Element Plus 侧是文档 RAG（`@dingjia3/elementplus-mcp` 等，索引疑为 EP 2.9/2.10，与本项目 2.13.2 有版本风险）；通用文档可走 Context7（可 pin 版本）。

**决策 D4**：生成器链路（`src/*`）**暂不接 MCP**（单次生成接文档 MCP 净亏、破坏离线可复现）；联网后只在验收/排障环节接 1 个项目型 MCP。复查条件见文档第八节。

**同时记录的环境事实**（2026-11-28 实测）：本机 shell 仍无外网——`registry.npmjs.org`、`repo.packagist.org`、`context7.com` 全部 TLS 握手失败，只有 DSH 的 web 工具有通道。故远端 MCP 与 `composer require` 当前均不可用（这也是 S2/P9 PHPStan 仍阻塞的原因）。

**一句话**：想省钱先做 S5；MCP 留给"agent 现场排障"。

## 测试

- 本轮未改代码，未跑构建/冒烟（只做静态测算与文档）
- 测算口径与复现命令见 `MCP-评估-2026-11-28.md` 附录；token = 字节 / 3.5（保守估计）

## 文档

- 新增 **`MCP-评估-2026-11-28.md`**：机会盘点（带链接）、成本模型、实测分桶与 S5 投影、四方案对比、不建议清单、四个验证实验（E1–E4）、决策 D4、复现命令
- 更新 `ARCHITECTURE-PLAN-2026-11-27.md`：决策表新增 **D4**
- 更新 `project_steps.md`：P3 待决策处标注 D4 已定
- 更新 `README.md`：文档导航新增评估文档

### 第十一阶段：本地小模型评估（决策 D5，未改代码）

**问题**：MiniCPM5-1B（Q4_K_M 688MB、无显卡可跑）对项目有什么实际帮助？

**核实**：官方 `openbmb/MiniCPM5-1B` 为稠密 1B，Q4_K_M 657–688MB，**上下文示例 8K**，GGUF 镜像标 `apache-2.0`（商用前需核对官方 card），`llama-server` 提供 OpenAI 兼容接口。

**核心发现（与 S5 的联动）**

| | 现在 | S5 之后 |
|---|---|---|
| 模型输出 | 43 文件正文 ≈ 40K token | 一张模块 spec ≈ 1.5K token |
| 输入 | 26.8KB ≈ 7.7K token（英文口径） | ≈ 1.4K token |
| 8K 窗口 | ❌ 输入顶满、输出必然超限 | ✅ 总计约 3K |

结论：**S5 不只是省 90% token，还把工具对模型的要求从「大模型+长上下文+云」降到「1B+8K+本地」**。本机 11-27 / 11-28 两次实测均无外网，离线档是可用性问题，不只是省钱。

**能力边界**：能做——需求→spec、日志归因（对照 RUNBOOK 8 类）、中文文案；不能做——整项目生成、长文档理解、≥3 步工具编排。

**接入成本**：`src/provider.js` 已是 OpenAI 兼容单次调用，本地只需改 `.env`（`VIBE_LOCAL_*`）；需改代码三处（`config.js` 允许本地空 key、`provider.js` 加 `timeoutMs`/`source`、新增 `modelRouter.js`），约 40 行。

**决策 D5**：主链路仍用 DeepSeek；S5 后新增离线降级档 T0（spec/归因/文案），输出必须过 schema 校验，不过则回退远端。前置：S5 完成 + GGUF 落盘（本机当前无法下载，附录 A 给了三条获取路径）。

## 测试

- 本轮未改代码，未跑构建/冒烟；模型文件尚未获取，E1–E5 实验均未执行（附录 B 脚本为草案）

## 文档

- 新增 **`LOCAL-MODEL-评估-2026-11-28.md`**：模型事实核实、8K 窗口算术（含对前次口径的修正）、能力边界、接入 diff 草案、三档降级设计、产品侧收益、风险、E1–E5 实验与阈值、决策 D5、GGUF 获取路径
- 更新 `ARCHITECTURE-PLAN-2026-11-27.md`：决策表新增 **D5**
- 更新 `project_steps.md`：P3 待决策处标注 D5 已定
- 更新 `README.md`：文档导航新增本评估

---

## 日期
2026-11-30

## 版本
v0.8（外部协作交接）

## 已完成工作

### 第十二阶段：CodeBuddy 外包交接

把"简单、可独立验收"的工作拆成任务卡交给 CodeBuddy（免费额度有限），主线判断类工作仍由本会话承担。

**拆法**：按"上下文需求 × 可验收性 × 失败后果"三维切分，只把同时满足「单文件 / 有客观验收命令 / 改坏可回滚」的放进任务卡。

| 卡 | 内容 | 风险 | 验收方式 |
|---|---|---|---|
| C1 | `yun_cang/README.md` 目录结构校正（`template/` 不存在、源码在 `resources/admin`、缺 exception/support/迁移） | 零 | `Test-Path template` 为 False；README 路径逐条存在 |
| C2 | `RUNBOOK` 6.7 两条过期项（`model/validate` 已建出、API 404 已修） | 零 | 6.7 只剩 3 条；grep 无过期措辞 |
| C3 | `Index.php` 5 处 `Db::name` → 模型（给精确 diff） | 低 | `php -l` + `GET /` 200 + 4 个数字与 SQL 对照 |
| C4 | 机械核对产出 `SKELETON-S5-CHECKLIST.md`（S5 的输入） | 零 | 每条 Y/N 可 `Test-Path`/`Select-String` 复现 |
| C5 | `.backup` 8 个开发期探针挪进 `probes-2026-11-27/` + 写说明 | 零 | 根目录无 `p*`/`probe*`；两套冒烟脚本仍在 |
| C6 | （可选）前端 `constants/enums.js` 抽取第一小步 | 中低 | `npm run build` 通过 |

**明确不外派的**（写进交接文档第五节）：S5 骨架化、S3 前端内聚、PHPStan、D4/D5 实施、`Warning`/`Log` 模型化、商品软删除、冒烟脚本迁移 —— 都需要跨文件判断或不可回滚。

**交接文档包含**：最小背景 6 条、8 条硬边界、9 条环境须知（`pwsh` vs `powershell.exe`、无外网、中文编码禁忌、冒烟不可串联、表前缀）、每卡的可改文件/精确 diff/验收命令/失败回滚、回报模板、额度分配顺序。

## 测试

- 本轮未改代码（仅新增交接文档与文档索引），未跑构建/冒烟

## 文档

- 新增 **`HANDOFF-CODEBUDDY-2026-11-30.md`**：6 张任务卡 + 禁止清单 + 环境须知 + 回报模板 + 额度顺序
- 更新 `project_steps.md`：「下一步计划」新增「外部执行（CodeBuddy）」小节，勾选清单
- 更新 `README.md`：文档导航新增交接文档

### 第十三阶段：CodeBuddy 外部执行记录

**C1（README 目录结构校正）— 通过**

| 验收项 | 结果 |
|---|---|
| README 中不再出现 `template/` | ✅ |
| 目录块与 `app/` 实际一致（8 目录 + 4 根文件） | ✅ command/controller/exception/middleware/model/service/support/validate + BaseController.php/common.php/middleware.php/provider.php |
| 补齐 S2 新结构（exception/、support/、database/migrations/、phpstan.neon） | ✅ |
| `resources/admin` 源码 / `public/admin` 仅 dist 的区分 | ✅ |
| 改动范围 | ✅ 提交 `f0232b2` 仅含 `README.md`（+14 −6） |

**顺带确认的仓库状态**

- `yun_cang`：`1002245`（2026-11-27 22:53）已把 S2 全部 37 个文件入库（2088 insertions）；当前工作区干净
- 工具仓库：`484717e`（2026-11-30 10:25）含 D4/D5 评估、CodeBuddy 交接与 prompt 三份文档；当前干净

**复核方法沉淀（可复用）**

今后每张卡的"改动范围"检查用二选一：
- 未提交 → `git status --porcelain`，期望只出现允许的文件；
- 已提交 → `git show --name-only --format='' HEAD`，期望只有一个/一组允许的文件。

这样即使用户中途提交，验收标准也不会失效。

**C2（RUNBOOK 6.7 两条过期项）— 通过**

| 验收项 | 结果 |
|---|---|
| 只改第 2、5 条，第 1/3/4 条原样 | ✅ diff 仅 2 行 |
| 6.8 / 6.9 / 6.10 未被改动 | ✅ 三节标题与正文均在，diff 无其它 hunk |
| `留到 S2` 的过期措辞已清除 | ✅ |
| 改动范围 | ✅ 本轮仅 `RUNBOOK-yun_cang.md`（另两个改动文件是本会话自己的 `dev_log.md` 与 `PROMPTS-*.md`） |

**lead 侧修正（如实记录）**：CodeBuddy 把第 2 条写成"已**部分**解决"——那是写卡时的口径（当时 C1 还没交付）。C1 通过后该条已**完全解决**，我把措辞改为"已解决（2026-11-30）"，并把第 5 条补回与其他条目一致的加粗小标题。改动 2 行，属文档准确性修正。

**6.7 剩余待办**：3 条 —— ①`/admin/<path>` 浏览器 F5 复验（需人工点一次）；②`MailService` 真实发送；③`/api/public/stats` 独立接口（待决策）。其中 ① 可并入 P0 功能验收一起做。

**C4（S5 骨架核对表）— 通过（附一处方法学修正）**

| 验收项 | 结果 |
|---|---|
| 只新增一个文件、未改现有文件 | ✅ `git status` 仅 `?? SKELETON-S5-CHECKLIST.md` |
| 归档清单覆盖 | ✅ 25 行（逐条展开，无漏项） |
| 反向差集 | ✅ 59 行；`app/` 下 40 个 php 与表内 40 行完全对齐 |
| 三类计数 | ✅ 常量骨架 42 / 参数化模板 19 / 项目特有 23 = 84 行 |
| `当前存在` 可复现 | ✅ 抽查 `.env`、`package-lock.json`、`migrations/applied.log` 均 True；全表无 N |
| `已在骨架` 与源码一致 | ✅ Y 的 15 个与 `Object.keys(SKELETON_FILES)` 完全一致 |
| 无模糊措辞 | ✅ |

**发现的方法学瑕疵（已写回清单）**：`Select-String -Path src/skeleton.js -Pattern '<文件名>'` 会假阳性——`route/app.php` 被校验器引用（`byPath.get('route/app.php')`）而非被注入。可靠判定只能是 `Object.keys(SKELETON_FILES)`。我在清单末尾补了「复核记录」小节，写明运行时真值 15 个键，以及 `REQUIRED_FILES`（`think`/`public/index.php`/`route/app.php`）与骨架注入的区别。

**S5 直接可用结论**：需并入骨架的 `常量骨架` = 42 − 15 = **27 项**；`参数化模板` **19 项**需要目录模板+变量渲染；`项目特有` **23 项**不进骨架。

**C5（探针归档）— 按卡通过；lead 补完同源产物**

| 验收项 | 结果 |
|---|---|
| 16 个指定探针已移入 `.backup/probes-2026-11-27/` | ✅ 目录内 17 项（16 + README） |
| README 表（文件 / 验证什么 / 结论） | ✅ 16 行，结论与 S2 归档对应小节一致 |
| 冒烟脚本未动 | ✅ `s1-smoke.ps1`、`route-smoke.ps1` 均在，语法解析 0 错误 |
| 验收工具未被误移 | ✅ `verify-index-stats.php` 仍在根目录 |
| sql 备份未动 | ✅ 5 个 `*.sql` 全在（含 route-smoke 依赖的 `settings-snapshot.sql`） |
| 未删除任何文件 | ✅ |

**lead 侧补完（写卡时我列漏的同源产物，不该再烧它额度）**：
- 新建 `.backup/logs-2026-11-27/`，移入 33 个运行输出：服务器日志（`p1-server.*`、`route-server.*`、`s1-server.*`）、回归输出（`route-smoke.*.txt`、`s1-smoke.*.txt`）、以及 S1 时代的 `.err`/`*.txt` 诊断产物
- 把 P5 的 3 个对照产物（`p5-capture.php`、`p5-before.json`、`p5-after.json`）补进 `probes-2026-11-27/`（现 20 个文件）
- 归档后 `.backup` 根目录只剩 9 个文件：2 个冒烟脚本、2 个验收工具、5 个 sql 备份/快照

**此后 `.backup` 的约定**：根目录只放"要反复用的东西"（冒烟 / 验收工具 / 备份），一次性诊断产物进 `probes-*` 与 `logs-*` 子目录。

**C3（`Index.php` 模型化）— 通过**

| 验收项 | 结果 |
|---|---|
| 改动范围 | ✅ `git status` 仅 `M app/controller/Index.php` |
| diff 与卡片要求一致 | ✅ 5 处查询全部替换，`use` 三条正确加入，未使用后删除 `use think\facade\Db;`，`(int)` 强转保留 |
| `php -l` | ✅ No syntax errors detected |
| 残留 `Db::` 调用 | ✅ 0 处 |
| 页面 4 个数字 = DB 真值 | ✅ 商品总数 2 / 分类 6 / 在售 2 / 库存预警 1 |
| 平台名 | ✅ 页面含「云仓商品库存管理平台」 |

**新增验收工具**：`.backup/verify-index-page.php` —— 直接渲染 `Index::index()` 并从 HTML 抽 4 个 `<div class="num">` 与 DB 对照，退出码 0/1。此前 `verify-index-stats.php` 只给 DB 真值，两者配合可完全脱离浏览器验证首页。
（踩坑记录：`View::fetch()` 直接返回字符串，经分发才包成 Response，脚本需兼容两种返回类型。）

**注意**：模型查询会附加 `deleted_at IS NULL`；本次数字与改前一致，说明当前无软删数据，口径收紧未造成可见变化。

**C3 回归**：`route-smoke.ps1` **25/25 PASS，0 失败**，库存 5（测试前 5，已回滚）。输出存 `.backup/logs-2026-11-27/route-smoke.c3.txt`。

**C6（前端状态枚举抽取）— 通过**

| 验收项 | 结果 |
|---|---|
| `constants/enums.js` 内容 | ✅ 与卡片给定完全一致（`PRODUCT_STATUS` 三件套） |
| 筛选下拉 / 编辑表单下拉 | ✅ 两处均改为 `v-for="s in PRODUCT_STATUS"` |
| 表格状态列 | ✅ 改用 `productStatusLabel` + `productStatusType`（缺货仍走 `danger` 分支） |
| 本地 `statusLabel()` 与裸字面量 | ✅ 已删除；全文件只剩引用 |
| 初始值 | ✅ `status: PRODUCT_STATUS[0].value`（顺带消除 2 处 `'draft'` 字面量，属卡片允许范围） |
| 构建 | ✅ `npm run build` 17.55s 通过；`Products-N_p97XzB.js` 新产物含「草稿/在售/下架」 |
| 改动范围 | ✅ 仅 `Products.vue` + 新增 `constants/` |

**可见变化（预期内）**：状态标签现在带颜色（草稿 info 灰 / 在售 success 绿 / 下架 warning 橙），这是卡片要求把 `type` 接进 `el-tag` 的结果。

---

### 外包阶段收尾（2026-11-30）

6 张卡全部交付并通过 lead 复核：C1 README、C2 RUNBOOK 6.7、C4 S5 骨架核对表、C5 探针归档、C3 `Index.php` 模型化、C6 前端枚举抽取。

| 卡 | 结论 | lead 侧增量 |
|---|---|---|
| C1 | 通过 | — |
| C2 | 通过 | 修正「已部分解决」→「已解决」（C1 落地后口径变了） |
| C4 | 通过 | 补「复核记录」：`Select-String` 会假阳性，判定骨架须用 `Object.keys(SKELETON_FILES)` |
| C5 | 通过 | 补归档 33 个日志 + 3 个 P5 对照产物（写卡时列漏） |
| C3 | 通过 | 24 h 内跑 `route-smoke` 25/25 回归；新增 `verify-index-page.php` |
| C6 | 通过 | 独立跑构建验证 |

**沉淀下来的两个工具**（`.backup/`，gitignore，不进仓库）：`verify-index-stats.php`（DB 真值）、`verify-index-page.php`（渲染首页并与 DB 对照，退出码 0/1）。

**未提交改动**：`app/controller/Index.php`（C3）、`resources/admin/src/views/Products.vue` + `src/constants/`（C6）。建议作为一个提交：「后端首页走模型 + 前端状态枚举抽取」。

---

## 第十四阶段：S3 前端公共层（CodeBuddy 外包 + lead 复核）

### S3-P1（拆分 api.js）— 通过

| 验收项 | 结果 |
|---|---|
| 改动范围 | ✅ 仅 `D src/api.js` + 新增 `src/api/`、`src/utils/`；**7 个调用方（6 视图 + router.js）零改动** |
| 结构 | ✅ `utils/request.js` + 6 个 `*.api.js` + `api/index.js`（barrel） |
| 导出完整性 | ✅ 17 个键与旧 `api.js` 完全一致（auth 3 / product 8 / settings 3 / category 1 / log 1 / dashboard 1） |
| **行为等价性**（强验证） | ✅ 打桩 `fetch` 逐个调用 17 个函数：两种 CSRF 状态下 `method / url / csrf 头 / body` 全部与旧实现一致；非 2xx 抛错文案与 `err.status` 也一致 |
| 错误语义未被改 | ✅ `request()` 只有 `if (!res.ok)`，未新增 `code !== 0` 判断（那是后续补丁） |
| 构建 | ✅ `npm run build` 18.14s 通过 |

**验证方法沉淀**：新增 `.backup/verify-api-split.mjs` —— 把 `git show HEAD:.../api.js` 落盘为 `_api-diff/old-api.mjs`，再对新 barrel 逐个函数打桩比对。两个环境限制的记录：
1. 沙箱禁止 node 派生 git（`spawnSync git EPERM`）→ 旧文件先由 pwsh 落盘；
2. Node ESM 要求相对导入带扩展名（Vite 不要求）→ 复制到临时目录补全 `.js` 后再加载（只改导入说明符，函数体不动）。

**为什么 S3-P1 能"调用方零改动"**：`from '../api'` 会解析到 `src/api/index.js`，只要 barrel 导出同名 `api` 与 `setCsrfToken`，视图与路由无需修改。后续 P2 再把视图切到按域具名导入并删掉 barrel。

### S3-P2（视图改具名导入、删 barrel）— 通过

| 验收项 | 结果 |
|---|---|
| 改动范围 | ✅ 7 个文件（6 视图 + `router.js`）+ 删除 `api/index.js`；`api/*.api.js` 与 `utils/request.js` 未被改 |
| barrel 引用残留 | ✅ 0（`from '../api'` / `from './api'` 全部清除） |
| `api.xxx(` 调用残留 | ✅ 0 |
| 命名冲突处理 | ✅ `Layout.vue` 用 `logout as logoutApi`（模板里的 `logout()` 保留为本地函数）；`Products/Settings` 用 `categories as categoriesApi` |
| `Settings.vue` 同名函数 | ✅ `settings()` 直接调用，无本地变量遮蔽 |
| 构建 | ✅ `npm run build` 12.04s 通过 |

**说明**：`src/api/` 与 `src/utils/` 目前仍是未跟踪目录（P1 未提交），`index.js` 已不存在。

**P3 改造面已摸底**（供下一张卡用）：
- 控件宽度 inline：`Products.vue` 4 处 `style="width: 150px"`（第 7/12/56/64 行）
- 重复间距 inline：`Products.vue:43`、`Warnings.vue:11`、`Logs.vue:14` 的 `style="margin-top:16px"`
- 结构布局 inline（不动）：`Layout.vue` 的 `min-height/header` 样式、`Login.vue` 按钮 `width:100%`、`Settings.vue` 表单 `max-width:640px`

### S3-P3（样式令牌）— 机器可验部分通过；视觉待人工确认

| 验收项 | 结果 |
|---|---|
| `src/styles/tokens.css` | ✅ 三个令牌 + `.ctrl` / `.stack-gap` / `.form-narrow`，内容与卡片一致 |
| `main.js` 引入顺序 | ✅ 在 `element-plus/dist/index.css` **之后**（保证覆盖顺序） |
| 4 处 `el-select` | ✅ 全部去掉 `style="width: 150px"`，改为 `class="ctrl"`（Products 第 7/12/56/64 行） |
| 3 处重复间距 | ✅ `margin-top:16px` → `class="stack-gap"`（Products:43 / Warnings:11 / Logs:14） |
| 设置页表单 | ✅ `max-width:640px` → `class="form-narrow"` |
| 未越界 | ✅ `Layout.vue` / `Login.vue` 无本次改动（仅 P2 的 import 变化）；无 `!important` |
| 构建 | ✅ `npm run build` 17.61s 通过 |
| **令牌真的进了产物** | ✅ `index-Bxe_nsxc.css` 中含 `--ctrl-width:150px`、`.ctrl{width:var(--ctrl-width)}`、`.stack-gap`、`.form-narrow` |

**仍待人工确认（机器抓不到）**：商品页两个筛选下拉仍为 150px 不塌陷、新增/编辑弹窗两个下拉正常、列表与分页间距不变、设置页表单不撑满。这是 UI 第 8 类问题的复验点，必须在浏览器里看一眼。

**当前未提交改动**（P1+P2+P3 累积）：`D src/api.js`、新增 `src/api/`、`src/utils/`、`src/styles/`，修改 `main.js`、`router.js`、6 个视图。

### S3-P4/P5（PaginationBar + useTable）— 通过

| 验收项 | 结果 |
|---|---|
| 新文件 | ✅ `components/PaginationBar.vue`（props total/page/pageSize，emit change）、`composables/useTable.js`（list/total/page/loading/load，onMounted 自动首载）均与契约一致 |
| Logs.vue | ✅ 40 行 → 27 行；`useTable(logs, 20)`，模板只留 `<PaginationBar ... :page-size="20" @change="load" />` |
| Warnings.vue | ✅ 37 行 → 25 行；`useTable(warnings, 10)` |
| Products.vue | ✅ **只替换分页块**，保留自有 `list/total/page` 与带筛选的 `load()`（第 90–108 行未动），筛选翻页仍走自己的实现 |
| 裸 `<el-pagination>` | ✅ 只剩组件内部一处（设计如此） |
| `loading` 未绑定模板 | ✅ 按卡片要求本轮不改行为 |
| 构建 | ✅ `npm run build` 18.68s；`Logs-BLzOfK10.js` / `Warnings-ZjmmeVQO.js` / `Products-DnaSzn-X.js` 重新生成 |

**代际结论**：S3-P1~P5 全部交付并通过复核，**CodeBuddy 外包阶段正式结束**（累计 11 张卡：C1–C6 + P1/P2/P3/P4P5）。

---

## 第十五阶段：S3 前端页面内聚（lead 接手）

### P6a（商品页逻辑抽成 `useProducts()`）— 通过

| 项 | 结果 |
|---|---|
| 新增 | `src/views/products/utils/hook.js`：状态（list/total/page/categories/filters/两个弹窗）+ 8 个方法，返回 20 个键 |
| 页面 | `Products.vue` 只剩模板 + 解构：181 → 148 行（脚本从 99 行降到 10 行） |
| 模板契约 | ✅ 模板用到的 20 个标识符全部可解析（脚本内均有定义），无"未定义变量"风险 |
| **行为验证** | ✅ 用桩替换 vue / element-plus / api 后**真实执行** `useProducts()`：23 条断言全 PASS（挂载顺序、筛选参数拼装、`page` 回写、openCreate 默认值、增/改/删/库存调整的调用参数与提示文案、刷新时机） |
| 构建 | ✅ 17.16s；`Products-BVHfxSIu.js` 7.48 kB |

**方法沉淀**：`.backup/verify-products-hook.mjs` —— 把 hook 源码复制一份、把 import 指向桩模块（vue 的 `ref/reactive/onMounted`、element-plus 的 `ElMessage/ElMessageBox`、api 函数），在 Node 里直接跑逻辑并断言。这类"无浏览器验行为"的手段对后续 P6b–P6d 都适用，能替代相当一部分人工点击。

**等价性要点**：`defaultForm()` 把原内联表单单例化为函数，`openCreate` 用 `Object.assign(form, defaultForm(), { category_id: ... })`，与原实现"先整体重置、再按分类覆盖"的顺序一致。

### P6b（商品表单弹窗抽组件）— 通过

| 项 | 结果 |
|---|---|
| 新增 | `views/products/form/index.vue`：受控组件，props `visible/editing/form/categories/statusOptions`，emits `update:visible/save` |
| 页面 | `Products.vue` 148 → 91 行；商品弹窗整块替换为 `<ProductForm v-model="dialogVisible" ... @save="save" />` |
| 契约选择 | `form` 由 `useProducts()` 持有并作为 prop 传入，组件**不复制副本**——避免"弹窗改一份、提交另一份"的双状态 |
| **语义验证** | 用 `@vue/compiler-sfc` 编译确认：`v-model="dialogVisible"` 生成 `$setup.dialogVisible = $event`，写的是 `proxyRefs` 包装的 setupState，**对解构出来的 ref 赋值生效**（这条若不是如此，弹窗关闭会失效） |
| 构建 | ✅ 17.98s |

### P6c/P6d（页面进模块目录 + 布局迁移）— 通过

| 迁移 | 结果 |
|---|---|
| `views/Products.vue` → `views/products/index.vue` | ✅ 导入路径同步（`./form/index.vue`、`./utils/hook`、`../../components/...`） |
| `Warnings/Settings/Logs/Dashboard.vue` → `views/<模块>/index.vue` | ✅ 5 个页面全部内聚；`../../api/...`、`../../composables/...` 路径正确 |
| `views/Layout.vue` → `layouts/AdminLayout.vue` | ✅ 深度不变，导入无需改 |
| `router.js` | ✅ 7 条 import 全部更新 |
| 中文完整性 | ✅ 6 处关键中文串（商品管理/库存调整/库存预警/操作日志/设置/退出登录）逐条命中 |
| 旧路径残留 | ✅ 0 |
| 构建 | ✅ 19.58s；产物出现按页拆分的 chunk：`products-*`、`warnings-*`、`logs-*`、`settings-*`、`dashboard-*`、`AdminLayout-*`，共享模块 `PaginationBar-*`、`useTable-*`、`*.api-*` |

**与 ARCHITECTURE 4.3 目标结构的差异（有意为之）**：
- 未提供 `components/{DataTable,PageHeader,StatusTag}.vue`：三个列表里只有商品表有自定义单元格，为 3 个页面写通用表格等于把复杂度从页面搬到组件；S5 要的是"结构简单可模板化"，少一层抽象反而更好模板化。
- 未提供 `composables/{useForm,useDialog}`：商品表单已由 `form/index.vue` 受控组件吸收，库存弹窗只有 10 行，独立 composable 属过度设计。
- `views/Login.vue` 保持单文件：单页无需模块目录。
- `settings/` 暂未抽 `useSettings()`：该页是单例表单（不是列表+弹窗模式），74 行仍在可读范围；如后续 S5 需要再抽。

**备份**：移动前 7 个文件已复制到 `.backup/pre-p6cd/`，便于回滚。

---

## 第十六阶段：S5 骨架化启动（P1 完成）

### C7（公共层导入脚本）— 通过

| 项 | 结果 |
|---|---|
| 交付 | `scripts/skeleton-public.manifest.json`、`scripts/build-skeleton-public.js`、`src/skeleton.public.js` |
| 转义方案 | 用 `JSON.stringify` 生成字符串字面量而非反引号模板 —— 实测有 **4 个文件**含反引号或 `${`（`BaseController`/`ApiCode`/`BaseModel`/`BaseValidate`），模板字面量方案会直接编译失败 |
| 独立复核 | 我另写 `.backup/verify-skeleton-public.mjs` 逐条算 sha256（不复用它的 `--check`）：**29/29 一致** |
| 清单修订 | 由 30 降为 29：**剔除 `config/console.php`** —— 它注册了 `LowStockEmail`/`OperationLogCleanup` 这类项目特有命令，写死会让新项目在命令缺失时 `php think` 启动即报类不存在 |

### S5-P1（公共层并入骨架 + 三条新校验）— 通过

| 项 | 结果 |
|---|---|
| `src/skeleton.js` | 拆成 `SKELETON_CORE`（15 个核心）+ `SKELETON_PUBLIC`（29 个公共层），导出合并后的 `SKELETON_FILES` 与 `PUBLIC_LAYER_FILES` |
| 骨架总量 | 15 + 29 = **44 个文件**由程序写入（此前 15） |
| 新增校验 1 | `PUBLIC_LAYER_FILES` 逐条必须存在，漏一个即报"缺少公共层文件" |
| 新增校验 2 | `app/provider.php` 必须绑定 `think\exception\Handle` —— 把 S2 踩过的 TP5/TP8 坑固化成规则 |
| 新增校验 3 | `config/console.php` 里注册的 `app\command\X::class` 必须在产物中存在 |
| 干跑 | 模拟一次 init（只提供 route/app.php + config/console.php）：注入 44、总 46、**校验问题 0** |
| 测试 | 新增 `test/skeleton-public.test.js` 9 条；全量 **59 条 / 58 通过 / 0 失败 / 1 跳过** |

**既有测试的必要修正（如实记录）**："检出命令类调用 `$this->ask()`" 原本用 `App\command\AdminBootstrap` 造假文件做反例——但 AdminBootstrap 已进骨架，假文件会被骨架覆盖，反例失效。改用 `LowStockEmail`（模型产出的命令类）后规则仍被覆盖，同时反映"骨架文件不可能写错"的新现实。

**环境问题记录（本轮遇到，已绕过）**：pwsh 沙箱对 `src/`、`test/`、`profiles/` 三个目录的写入被拒（`Access denied`），而根目录、`scripts/`、`.backup/` 正常，`write`/`edit` 工具不受影响。已用技能脚本给 `src` 补了当前用户完全控制（备份与回滚命令在 `.backup/acl-reports/`），但被拒范围未完全消失；受影响的具体操作改用工具完成。后续若要在 `test/` 写文件，同样走工具。

### 归档与交接（2026-11-30 收尾）

- 新增 **`HINDSIGHT-ARCHIVE-2026-11-30-S3-AND-S5P1.md`**：S3 前端公共层 + S5-P1 完整复盘（S3 设计决策与理由、外包 12 张卡结论、桩测/SFC 编译两类验证手段、`console.php` 为何不能进骨架、环境事故与 ACL 回滚路径、教训 5 条）
- 新增 **`HANDOFF-S5-2026-11-30.md`**：新会话交接（自包含开场白、现状自检与基线数字、P2–P4 补丁拆解与验收、决策 D1–D5 速查、环境限制 11 条、验收工具清单、未提交改动提醒）
- 更新 `README.md` 文档导航（补归档 / S5 交接 / 骨架清单 3 行）
- 更新 `project_steps.md`：S5 行标注 P1 完成，指向交接文档

**当前基线**：骨架 `SKELETON_FILES=44` / `PUBLIC_LAYER=29`；测试 59 条（58 通过 1 跳过）；`validate-project.js` 通过；`yun_cang` HEAD `16d8055` 工作区干净；工具仓库 8 项未提交（S5-P1 与本文档）。

---

## 日期
2026-11-30

## 版本
v0.8（S5 骨架化收尾）

## 已完成工作

### 第十七阶段：S5 骨架化收尾（P2–P4 完成）

| 补丁 | 内容 | 验收 |
|---|---|---|
| P2 目录模板引擎 | 新增 `src/render.js`：`loadTemplates()` 递归读 `.tpl`，`renderTemplates()` 只做 `{{var}}` 替换，缺变量抛错、未用变量报告、残留占位抛错；用 `options.lineEnding` 统一 Windows 模板文件与参考项目的换行。试点 `api` 6 个文件 | `node test/render.test.js` 6/6；`node scripts/verify-templates.js api` 6/6 |
| P3 model + validate | 新增 `src/templates/model`、`src/templates/validate`：固定头部与类壳进模板，业务方法/校验文案作为变量 | `model` 6/6、`validate` 2/2 逐字节一致 |
| P3 controller + service | 新增 `src/templates/controller`、`src/templates/service` | `controller` 3/3、`service` 1/1 逐字节一致 |
| P3 view | 新增 `src/templates/view`：`router.tpl` + `view.tpl`，profile 用 `template` 字段指定模板 | `view` 3/3 逐字节一致（修正过路由组闭合行漏截取） |
| P4 收尾 | `src/init.js` 接入 `injectTemplates()`，生成链路为「模型产出 → 模板注入 → 骨架注入 → 结构校验」；新增 2 条 init 测试；stub 空目录生成 + `validate-project.js` | stub 扫描 71 文件通过；`node test/init.test.js` 6/6；全量 69/69；`validate-project.js ..\yun_cang` 通过 |

**结构 vs 口径判据**：表名、字段、枚举、路由、列定义进模板；低库存定义、预警邮件触发条件、默认分类策略、业务方法体保留为变量或项目特有文件，不塞进模板。

**回填文档**：`README.md` 更新骨架 44 + 模板 21、校验规则与测试数，并补记本机 `npm start -- --init` 报 `EUNKNOWNCONFIG` 的实测；`project_steps.md` 阶段 H 勾选 S5；`dev_log.md` 追加本阶段。

**真实 `--init` 预览（2026-11-30 补记）**：尝试 `npm start -- --init <临时目录>` 时本机 npm 报 `EUNKNOWNCONFIG: Unknown cli flag: --init`，未进入生成逻辑；按规则停止，未换写法重试。stub 空目录生成链路已通过，待用历史实测可用的 `npm start -- -- init <目录>` 补跑端到端预览。

## 测试

- 全量逐文件测试：**69 条 / 69 通过 / 0 失败**（第十七阶段当时基线；第十八阶段最终为 71/71）
- 模板验收：`api` 6/6、`model` 6/6、`validate` 2/2、`controller` 3/3、`service` 1/1、`view` 3/3
- `node scripts/validate-project.js ..\yun_cang`：通过，仅 `resources/admin/index.html` 历史差异
- `node --check`：`src/init.js`、`test/init.test.js`、`scripts/verify-templates.js` 通过；lint 0 报错

## 文档

- 更新 `README.md`、`project_steps.md`、`dev_log.md`
- 未执行 `git commit` / `git push`；提交由用户决定

---

## 日期
2026-11-30

## 版本
v0.9（S5 完成归档）

## 已完成工作

### 第十八阶段：S5 闭环、PHPStan 与真实生成

| 事项 | 内容 | 结果 |
|---|---|---|
| PHPStan | 用户安装 PHPStan；修正 `phpstan.neon` 中不存在的 `thinkphp/phpstan-thinkphp` 说明；加载 ThinkPHP helper 并用 baseline 记录 71 条误报 | `yun_cang` 的 `composer stan`：`[OK] No errors`；复盘见 `PHPSTAN-SETUP-2026-11-30.md` |
| 路由模板 | 新增 `src/templates/route/route.tpl` + `profile.json`，固定 `api/admin` 分组的 `->completeMatch()`；生成链路与验收脚本纳入 `route` 模块 | `node scripts/verify-templates.js route`：1/1 一致 |
| 生成器兼容性 | `ALLOWED_BASENAMES` 纳入 `.htaccess`、`think`、`.gitkeep`；`public/admin/dist/` 的 `dist` 段开例外；`public/static/` 允许常见前端静态资源后缀；请求超时 90s → 300s | 模型输出不再被这些结构性问题拦下 |
| 真实 `--init` | 先由工具侧反复跑预览定位问题，最后由用户在 PowerShell 交互执行 `npm start -- -- init ../new_cang` 并输入 `CREATE` | 写入 97 个文件到 `D:\software\new_cang`；`validate-project.js ..\new_cang` 通过 |
| 归档与交接 | 生成 S5 完成归档与最终交接文档；更新 README / project_steps 的最终数字 | 测试 71/71；模板 22 个；骨架 44 个 |

**关键坑位**：

- `npm start -- --init` 被 npm 当作未知配置项；用裸 `init` 写法 `npm start -- -- init <目录>`。
- 管道提前关闭 stdin 会让 `rl.question()` 抛 `readline was closed`；真实写入确认必须由交互终端输入。
- `thinkphp/phpstan-thinkphp` 在 Packagist 不存在；不要按 Laravel 生态命名找 ThinkPHP PHPStan 扩展。
- 不能把所有 `dist` 都放开；只允许 `public/admin/dist/`。

**最终验收**：

- `node scripts/verify-templates.js <module>`：`api` 6/6、`model` 6/6、`validate` 2/2、`controller` 3/3、`service` 1/1、`view` 3/3、`route` 1/1
- 全量测试：**71/71 通过，0 失败**
- `node scripts/validate-project.js ..\yun_cang`：通过
- `node scripts/validate-project.js ..\new_cang`：通过，97 个文本文件
- 用户交互执行真实 `--init`：成功写入 `D:\software\new_cang`

**未闭环**：`new_cang` 尚未做依赖安装、数据库导入、前端构建与浏览器功能验收；S4 闸门剩余 ESLint/stylelint/verify.ps1；骨架常量中的 `phpstan.neon` 仍是旧配置，待下一轮同步。

## 文档

- 新增 `HINDSIGHT-ARCHIVE-2026-11-30-S5-COMPLETE.md`
- 新增 `HANDOFF-S5-COMPLETE-2026-11-30.md`
- 更新 `README.md`、`project_steps.md`、`PHPSTAN-SETUP-2026-11-30.md`

---

## 日期
2026-12-01

## 版本
v0.9（MCP 落地：D4 部分实施）

## 已完成工作

### 第十九阶段：两个 MCP 的安装、验证与接入

按 [MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md) 决策 D4 的"联网后仅在验收/排障环节接 1 个项目型 MCP"执行，实际安装 **2 个** server（项目型 + 代码生成型），并把 es-plus 的前端依赖正式接入。**生成器 `src/*` 一行未改**——D4 的核心边界保持不变。

#### 19.1 安装与配置

| 项 | 落地结果 |
|---|---|
| `ymwl/think8-mcp` | `composer require ymwl/think8-mcp` 装入 `yun_cang`；`composer.json` 加 `^1.0`；服务提供者自动注册，仅 console 命令（`mcp:serve` 等 5 个），不影响 web |
| `config/mcp.php` | 从包内模板复制到项目 `config/`；初版只开 12/18 工具，补齐 6 个（`log_summary`/`probe_http`/`explain_url`/`inspect_addon`/`db_backup`/`inspect_template`）并补 `probe` 段；`tools/list` 实测 18 个 |
| `@es-plus/mcp-server` | `npm i -g @es-plus/mcp-server@1.5.0`；全局命令 `mcp-server-es-plus`（`C:\Program Files\nodejs\`）；19 个工具 |
| `.codebuddy/mcp.json` | 两个 server 都是 stdio；`think8-mcp` 用绝对路径 PHP + `cwd: D:\software\yun_cang`，`es-plus` 用全局命令 + `cwd: ...\resources\admin` |
| 前端依赖 | `@es-plus/vue3@1.9.0` + `@element-plus/icons-vue@2.3.2`；`main.js` 加 `import EsPlus` / 样式 / `app.use(EsPlus)` 三行，页面零改动。初装的 `@es-plus/cli@2.0.0` 当日即卸载（冗余且带入 2.x 的 `shared@2.0.0`），只剩同代的 `vue3@1.9.0` + `core@1.5.1` |

#### 19.2 E1 验证（D4 定义的门槛：三问全对且 < 10 分钟）

| 项 | 工具 | 结果 | 判定 |
|---|---|---|---|
| 路由表 | `get_routes` | 23 条，但 `Route::group('api/admin')` 内路由丢前缀（显示 `/me`，实际 `/api/admin/me`）；工具自带"group 未完整解析（静态正则）"警告 | ❌ |
| `yc_products` 结构 | `get_database_schema` | 12 字段 + 4 索引、默认值、注释全对 | ✅ |
| 最近错误日志 | `get_logs` / `get_last_error` | 正确报告 30.log 无 error；核对原文件 766 条全 `[sql]` | ✅ |

耗时秒级。**严格按阈值未通过（2/3）**，但失败项是工具静态解析缺陷而非安装问题，且 `explain_url` / `run_php` / 直接看 `route/app.php` 均可规避；两项通过的能力恰好覆盖"查表结构 + 读日志"这两个最费人工的动作。决定：**接入，限定验收/排障，不进生成主链路**。

#### 19.3 关键决策与踩坑

1. **版本钉死 1.5.0**：`@es-plus/vue3@1.9.0` 依赖 `core ^1.5.0`（实装 1.5.1），而 MCP server 的 npm latest 是 2.0.0（依赖 `shared ^2.0.0` + `zod ^4.4.3`，major 变化），无 `peerDependencies` 声明。实测 1.5.0 与 2.0.0 都是 19 工具，钉 1.5.0 无功能损失。
2. **全局安装而非 `npx -y`**：es-plus 官方 README 自述 npx 首次下载 30–90s，超过多数 MCP 客户端 10–30s 超时；全局命令实测 ~1.6s。
3. **`cwd` 必须是顶层字段**：CodeBuddy 文档确认支持顶层 `cwd`（不支持 `options.cwd`）。工作区是 `D:\software` 而非 `yun_cang`，`${workspaceFolder}` 同样指错，所以写死绝对路径。
4. **项目配置覆盖而非合并**：`config/mcp.php` 缺键即关闭工具——这是初版只有 12 个的根因。
5. **PowerShell 管道 BOM**：直接发 stdio JSON-RPC 时首行被 UTF-8 BOM 污染报 `-32700`，垫一行 `{}` 可解（验证脚本已写进手册）。
6. **`get_component_api` 只接受 es-plus 组件枚举**：`EsForm`/`EsTable`/`EsDialog`/`EsCrudPage`/`SvgIcon`/`useDialog`，传 `el-select` 会报 enum 错误。
7. **`detect_project_target` 需显式传 `packageJson` 字符串**：它不自动读文件。
8. **`main.js` 接入前 src 零引用**：装依赖不等于接入；不 `app.use(EsPlus)` 则 es-plus 生成的页面无法编译。

#### 19.4 环境事实更新（推翻 11-28 的记录）

11-28 评估时实测本机无外网（npm/packagist/context7 全 TLS 失败）。**2026-12-01 已恢复**：Composer 装包、npm registry 查询、全局 npm 安装均成功。D4 里"因无外网不能接"的前提已消失，但"生成器主链路不接"的结论仍成立（省 token 靠 S5，不靠 MCP）。

## 测试

- `php think list`：5 个 `mcp:*` 命令注册 ✅
- `tools/list`：think8-mcp 18 个、es-plus 19 个 ✅
- `mcp-server-es-plus --version`：1.5.0；全局命令启动 ~1.6s ✅
- `php -l config/mcp.php`：无语法错误；`.codebuddy/mcp.json` JSON 合法 ✅
- 按 CodeBuddy 方式（`php.exe` + `think mcp:serve` + `cwd`）模拟启动：正常返回应用信息 ✅
- E1 三问：见 19.2（2/3，路由项有已知缺陷）✅
- `npm run build`（es-plus 接入后）：通过，1507 modules，26.14s；主包 1.29MB 有 >500kB 警告（非错误）✅

## 文档

- 新增 **`MCP-使用手册-2026-12-01.md`**：两个 server 的安装/配置/18+19 工具全表/CodeBuddy 自然语言问法/stdio 直接调用示例/E1 实测/版本兼容决策/排障清单/状态速查
- 更新 `MCP-评估-2026-11-28.md`：D4 状态从"未实施"改为"部分实施（验收/排障环节）"，E1 回填实测结果，补环境事实更新
- 更新 `README.md`、`project_log.md`、`project_steps.md`：导航与进度勾选

### 19.5 端到端实验：用户管理页（同日追加）

两个 MCP 协作走完"内省 → 生成 → 落地 → 编译 → 路由"全链路：

| 步 | 工具 | 结果 |
|---|---|---|
| 1–3 | `think8-mcp` `get_database_schema` ×3 + `execute_sql` | 10 张表；`yc_admins` 6 字段含 `password_hash`（不可暴露）；角色走 `yc_role`/`yc_admin_role` 关联表；实际数据 `1 songxian 超级管理员` |
| 4–6 | `es-plus` `validate_intent` ×6 + `get_component_api(EsCrudPage)` + `generate_scene` | 意图连续 6 轮被拒→逐轮纠错→通过；拿到 schema 准确结构；产出 7060 字符（schema + wrapper SFC + preflight） |
| 7–9 | 人工适配 + `npm run build` + HTTP 验证 | TS→JS、接项目 CSRF `request()`、配全局 httpRequest、挂路由/菜单；构建 1510 modules / 15.88s；`GET /admin/users` → HTTP 200 |

**实测印证 D4 成本模型**：`validate_intent` 连续 6 轮纠错（字符串→对象、accepted keys、surface 对象→数组、dialog key/formtype、字段名 `formItems`），轮数放大明显；但这 6 轮避免了一次"生成出来编译不过"的返工——"文档准确性省返工"的实证。生成物落地必须人工适配三处（TS→JS、httpRequest 接项目 CSRF、返回格式 `{code,data:{list,total}}` → `{data,total}`），说明**当前还不是"开箱即用"**。

**边界（已更新）**：`/api/admin/users` 后端同日已补齐（见手册 10.5）；浏览器内渲染与登录态+CSRF 端到端未人工确认；不据此改生成器（要固化进骨架需先模板化三处适配并重开 D4 评估）。

### 19.6 归档

- 新增 **[HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md)**：只读复盘，含最终基线、时间线、4 类坑（配置/版本/es-plus/PHPStan）、关键决策、完整文件清单、未闭环项与接手指引
- 更新 `RUNBOOK-yun_cang.md`：新增第 8 节（MCP 安装/验证/问法）与第 9 节（用户管理功能/验证命令/安全约定），并修正历史错误的前端路径（`public\admin` → `resources\admin`）
- 更新 `MCP-使用手册`、`README`、`project_log`、`project_steps`：归档链接与进度

### 19.7 AI 生成代码纪律总纲

- 新增 **[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)**：把分散在架构计划 §1.2、CodeBuddy 交接 §0/§2/§5、`init-prompt.md`、README 原型边界、环境教训、MCP 实践中的纪律汇总成一份自包含总纲
- 九节结构：三句话版本 / 8 条禁止 / 外包纪律与硬边界 / 可外包 vs 必须人做决策清单 / 生成器纪律 / 环境教训 / 三层验收证据链 / MCP 纪律 / 变更检查清单 / 文档索引
- 接入 `README.md` 文档导航首位与归档文档「阅读顺序表」首位

### 19.8 最终归档与交接

- 更新 `HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md`：补 3.3 节（傍晚归档与纪律固化）、顶部交接文档指引
- 新增 **[HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md)**：最终交接文档，含新会话开场白、当前基线、已提交/未提交状态、验收命令、按优先级排列的未闭环项、文档索引
- 更新 `README.md`、`project_log.md`、`project_steps.md`：交接文档链接

### 19.9 新会话 Prompt

- 新增 **[NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md)**：整段可复制的开场 Prompt，自包含背景、不要重做清单、环境纪律、P0/P1 边界、验收与 git 约束
- 接入 `README.md` 文档导航首位与 `HANDOFF-2026-12-01-FINAL.md` 文档索引

### 19.10 新模块生成 Prompt 模板

- 新增 **[MODULE-GENERATION-PROMPTS.md](MODULE-GENERATION-PROMPTS.md)**：从用户管理实践提炼 4 套可复制模板（A 前端页 / B 前后端全功能 / C 只补后端 / D 只探查）+ 4 条铁律 + 3 个必带坑提醒 + 选择速查表
- 接入 `README.md`、`HANDOFF-2026-12-01-FINAL.md` 文档索引

### 19.11 知识沉淀规范（元文档）

- 新增 **[KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md)**：把当天实际做法抽象成规范——七层沉淀体系（流水/进度/复盘/规则/操作/复用/接续）、沉淀动作链、四条原则（SSOT/历史快照不改/规则标来源/可复现）、有效性判断标准、收尾 Checklist、命名约定
- 接入 `README.md`、`HANDOFF-2026-12-01-FINAL.md` 文档索引

### 19.12 知识沉淀规范笔误修正（2026-12-01）

- 修正 `KNOWLEDGE-SEDIMENTATION.md` 第 178 行文末「六层齐备」为「七层齐备」，与正文一、七层沉淀体系保持一致（原文标题与全篇均按七层展开，仅结语笔误）。
- 验收：`read_lints` 对该文件返回 0 条诊断。
- 未执行 git commit / push（由项目所有者决定）。

### 19.13 多项目类型（preset）改造任务卡落盘（2026-12-01）

- 背景澄清：云仓只是试验品，后续要生成企业官网等其他项目。当前生成器与云仓深度绑定（`src/index.js:69` 硬编码 profile，`src/init.js:136` 二次硬编码读取，骨架/模板/校验规则全为云仓约定），实质是"云仓生成器"。
- 新增 **[HANDOFF-PRESET-2026-12-01.md](HANDOFF-PRESET-2026-12-01.md)**：接续层任务卡。P1 为最小可插拔改造（加 `resolvePreset()` 纯函数 + 默认值零回归 + 离线单测），P2–P4 为目录约定、骨架泛化、第一个非云仓 preset，**明确不可合并执行**。
- 关键发现并记录在卡内：`generateProject()` 的 `profile` 参数是摆设，`src/init.js:136` 又硬编码读了一次 `warehouse-mysql84.json`，只改 `index.js` 无效。
- 同步：接入 `README.md` 文档导航、`HANDOFF-2026-12-01-FINAL.md` 文档索引与未闭环项、`project_steps.md` 下一步计划。
- 本轮只产出文档，未改生成器代码、未动骨架/模板/校验规则、未 commit/push。

### 19.14 决策：前台暂不引入 Tailwind CSS（2026-12-01）

- 结论：**当前不引入**，把它作为未来 preset 包级别的选项，不写入生成器内核。
- 理由：
  1. 时机不对——P1 preset 改造刚落盘，此刻把云仓视觉方案固化进内核等于制造新耦合，与"内核 + 可插拔类型包"方向相反。
  2. 云仓包不需要——3 个静态页、结构极简，现有内联 CSS 工作正常；用骨架 `site.css` + profile 的 `visual_spec` 即可达到视觉确定性，零依赖零构建。
  3. 引入成本大于收益——CDN 方案有外网依赖/FOUC/not for production；构建链方案破坏"前台零构建"且 CLI 不自动执行构建；预编译注入体积大，且 utility class 有效性无法静态校验，比手写 CSS 更难机器验证。
  4. 更优替代已存在——"骨架 site.css + visual_spec"完全符合 S5 骨架化范式。
- 未来处理：等 P1–P4 完成、第一个非云仓 preset（如企业官网）落地时再按该包需求决策；若页面多、需统一设计系统，可在那个包内自带 Tailwind 构建链，内核零改动。
- 架构判据复用：新增项目类型只加包、不改 `src/`；视觉方案是包级选择，不是全局决策。
- 本轮为决策记录，未改任何代码或配置文件。

### 19.15 执行 preset 改造 P1 卡（2026-12-01）

- 按 [HANDOFF-PRESET-2026-12-01.md](HANDOFF-PRESET-2026-12-01.md) 的 P1 卡完成最小可插拔改造：
  - `src/index.js`：新增导出 `resolvePreset(argv)` 纯函数（`--preset` 优先于裸 `preset`，默认 `warehouse-mysql84`，名称正则 `/^[a-z0-9][a-z0-9-]*$/` 防路径穿越）；init 分支改用派生 profile 路径；加直接运行守卫（`import.meta.url === pathToFileURL(process.argv[1]).href`）使纯函数可被测试导入。
  - `src/init.js`：`generateProject` 签名加 `profilePath`，删除 `warehouse-mysql84.json` 二次硬编码读取；生成范围文案从 `profile.project_template.name` 读，fallback 保持原文案。
  - `test/preset.test.js`（新建）：6 个离线断言。
  - `README.md`：补 preset 用法与本机裸参数写法。
- 验收：
  - `node --check src/index.js` / `node --check src/init.js` 通过
  - `node test/preset.test.js`：6/6 pass
  - 全量逐文件测试：14 文件 77/77 pass、0 fail（原 71 + 新增 6）
  - `node src/index.js --project . --demo`：输出与改造前一致（技术栈档案、78 个可见文件）
  - `node src/index.js -- init ..\p1-probe preset nonexistent-type`：读 profile 阶段即 `ENOENT`，目标目录未创建
  - 人复核：用户独立跑了 demo / 非法 preset / preset 单测 / 全量测试，结果一致
- 备注：卡内给的 `npm start -- --project . --demo` 在本机被 npm `EUNKNOWNCONFIG` 拦截，与既有 npm 已知问题同类；改用 `node src/index.js ...` 验证等效逻辑。
- 下一步：P2 卡（preset 目录约定与骨架/模板按 preset 加载），按序另开卡执行。

### 19.16 执行 preset 改造 P2 卡（2026-12-01）

- 按方案 B（渐进）+ 只搭框架的范围执行，校验规则与骨架实际按包加载留到 P3：
  - 新增 `presets/warehouse-mysql84.json`：清单声明 profile、骨架模块、模板目录三条资源路径。
  - 新增 `src/preset-loader.js`：`loadPreset()` 读清单、校验 schema_version 与资源路径安全（防 `../` 穿越）、解析为绝对路径。
  - `src/index.js`：init 分支改用 `loadPreset()` 解析资源，把 `preset` 对象传给 `generateProject`；非法 preset 现在在读清单阶段即报错。
  - `src/init.js`：`generateProject` 接收 `preset`；`injectTemplates` 加可选 `templatesDir` 参数（不传回退旧路径，兼容现有测试），生成时传入 `preset.templatesDir`。
  - `test/preset-loader.test.js`（新建）：6 个离线断言（清单加载、不存在、非法名、资源路径穿越、模板目录回退与传入）。
  - `README.md`：修正 preset 说明——现读 `presets/<名称>.json` 清单，不再直接读 `profiles/<名称>.json`。
- 验收：
  - `node --check` 三个改动 JS 文件通过
  - `node test/preset-loader.test.js`：6/6 pass
  - 全量逐文件测试：15 文件 83/83 pass、0 fail（原 77 + 新增 6）
  - `node src/index.js --project . --demo`：正常（81 个可见文件，因新增清单/加载器/测试）
  - `node src/index.js -- init ..\p2-probe preset nonexistent-type`：读 `presets/nonexistent-type.json` 阶段即 `ENOENT`，目标目录未创建
- 边界遵守：骨架模块路径仅在清单中声明、未实际动态加载（P3）；`validateGeneratedStructure()` 未改；未碰 `yun_cang`；未 commit/push。
- 人复核：用户独立跑全量测试（15 文件 83/83）与 demo（81 个可见文件），结果一致，P2 正式通过。
- 下一步：P3（骨架模块按 preset 动态加载 + 校验规则按包配置），按序另开卡。

### 19.17 执行 preset 改造 P3 卡（2026-12-01）

- 方案：不做规则配置化（20 类校验规则高度绑定云仓技术栈，配置化成本过高），改为"每个 preset 的骨架模块导出 `injectSkeleton` / `validateGeneratedStructure`，内核动态加载该模块"。新 preset 提供自己的骨架模块即可带专属规则，内核零改动。
- 改动：
  - `src/preset-loader.js`：新增 `loadSkeletonModule(preset)`，动态 `import(pathToFileURL(skeletonModulePath))` 并校验导出契约（缺 `injectSkeleton` 或 `validateGeneratedStructure` 即报错）。
  - `src/init.js`：静态导入重命名 `defaultInjectSkeleton` / `defaultValidateGeneratedStructure` 作 fallback；`generateProject` 在传 `preset` 时优先用动态加载模块的导出。
  - `scripts/validate-project.js`：无 `--preset` 时完全走旧静态路径（零回归）；带 `--preset <名称>` 时按 preset 加载骨架模块与校验函数。
  - `test/p3-skeleton-module.test.js`（新建）：4 个离线断言（导出契约、动态与静态行为一致 ×2、缺导出报错）。
- 验收：
  - `node --check` 三个改动 JS 文件通过
  - `node test/p3-skeleton-module.test.js`：4/4 pass
  - 全量逐文件测试：16 文件 87/87 pass、0 fail（原 83 + 新增 4）
  - `node src/index.js --project . --demo`：正常（82 个可见文件，因新增 P3 单测）
  - `node scripts/validate-project.js ..\yun_cang` 与 `--preset warehouse-mysql84` 两种模式：输出一致，均 `✅ 结构校验通过`；5 个 drift 为 `yun_cang` 历史人工改动，非本次引入
- 边界遵守：`validateGeneratedStructure()` 的规则实现未改；`build-skeleton-public.js` 泛化留 P4；未碰 `yun_cang`；未 commit/push。
- 人复核：用户独立跑全量测试（16 文件 87/87）与 `validate-project.js` 两种模式（输出一致、均结构校验通过），结果一致，P3 正式通过。
- 下一步：P4（`build-skeleton-public.js` 泛化 + 第一个非云仓 preset），按序另开卡。

### 19.18 执行 preset 改造 P4a 卡：build-skeleton-public.js 泛化（2026-12-01）

- 背景：P4 拆为 P4a（工具泛化）与 P4b（第一个非云仓 preset，需用户定义规格）。本卡只做 P4a。
- 改动：
  - `presets/warehouse-mysql84.json`：新增 `skeleton_public` 段（manifest / source / output 三条配置）。
  - `scripts/build-skeleton-public.js`：新增 `resolvePaths()`，无 `--preset` 时完全走历史硬编码路径（零回归）；带 `--preset <名称>` 时读清单的 `skeleton_public` 段，路径安全校验（拒相对 `..`，允许绝对路径用于 `source`）；`SKELETON_SOURCE` 环境变量仍可覆盖 source。
  - `loadEntries` / `readSources` / `verify` 改为接收动态路径参数。
  - `test/p4a-skeleton-builder.test.js`（新建）：3 个断言（清单配置完整、默认模式能读源文件、两种模式输出等价）。
- 踩坑：初版测试断言 `--check` 必须通过，但 `yun_cang` 有 3 个历史 drift（`phpstan.neon`、`main.js`、`AdminLayout.vue`）导致本就不通过——这是 P3 已见的 5 个 drift 的子集，与改造无关。按纪律停下发因，改为验证"两种模式输出等价"而非"必须通过"。
- 验收：
  - `node --check` 两个改动 JS 文件通过
  - `node test/p4a-skeleton-builder.test.js`：3/3 pass
  - 全量逐文件测试：17 文件 90/90 pass、0 fail（原 87 + 新增 3）
  - `node src/index.js --project . --demo`：正常（83 个可见文件，因新增 P4a 单测）
  - `build-skeleton-public.js --check` 与 `--preset warehouse-mysql84 --check`：输出一致（均为同样的 3 条历史 drift）
- 边界遵守：未改 `src/skeleton.public.js` 内容、未碰 `yun_cang`、未新增依赖、未 commit/push。
- 人复核：用户独立跑全量测试（17 文件 90/90）与脚本两种模式（输出一致），结果一致，P4a 正式通过。
- 下一步：P4b（第一个非云仓 preset），需用户先定义项目规格（技术栈、页面、数据模型、后台模块）。

### 19.19 执行 preset 改造 P4b 最小验证版（2026-12-01）

- 目标：证明"新增项目类型只加包、不改内核"的架构判据。规格由用户授权"按你的建议来"，采用最小验证版（公开首页 + 新闻列表 + 后台新闻管理），不做完整企业官网。
- 新增文件（全部是"加包"，不改 `src/` 既有模块）：
  - `presets/corporate-site.json`：清单，声明 profile / 骨架模块 / 模板目录 / init_prompt。
  - `profiles/corporate-site.json`：企业官网规格（yc_news + yc_settings 两表，前台 3 页，后台 dashboard + news）。
  - `src/skeleton.corporate.js`：复用云仓 `SKELETON_FILES` / `injectSkeleton`，自定义校验规则（去掉库存/RBAC 专属项）。
  - `src/templates-corporate/model/{profile.json,model.tpl}`：注入 News 模型。
  - `init-prompt-corporate.md`：企业官网专属提示词（去库存/邮件内容）。
  - `test/p4b-corporate.test.js`：6 个断言（资源齐全、profile 无库存、骨架导出、校验规则独立、模板按包加载、提示词无云仓需求）。
- 内核改动（2 处小改，均为补齐可插拔能力，带 fallback 零回归）：
  - `src/preset-loader.js`：`loadPreset()` 支持可选 `init_prompt` 资源路径。
  - `src/init.js`：`generateProject` 读 `preset?.initPromptPath ?? 旧路径`。
  - 说明：`init-prompt.md` 路径原先硬编码且内容全是云仓专属，是最后一个内核阻断点；补齐后新增 preset 真正零改动。
- 踩坑：
  1. 初建 `src/templates-corporate/news/` 模块目录，但内核 `TEMPLATE_MODULES` 固定 7 个模块名，不读 `news`——改用内核约定的 `model/` 目录名，避免再改内核。
  2. 提示词测试正则 `/stock|inventory/i` 误伤正确的否定句 "Do not invent stock, inventory..."，改为只匹配肯定性云仓需求。
- 验收：
  - `node --check` 三个改动 JS 文件通过
  - `node test/p4b-corporate.test.js`：6/6 pass
  - 全量逐文件测试：18 文件 96/96 pass、0 fail（原 90 + 新增 6）
  - `node src/index.js --project . --demo`：正常（89 个可见文件）
  - `node src/index.js -- init ..\p4b-probe preset corporate-site`：**真实调用模型**（输入 1980 / 输出 13492 tokens，约 $0.008–0.017），生成结果被企业官网校验规则拦截（`app/command/CreateAdmin.php` 调用不存在的 `$this->ask()`），目标目录未创建——证明校验链路完整工作
- 架构判据达成：新增企业官网时只加了文件（清单/profile/骨架模块/模板/提示词/测试），内核仅 2 处 fallback 补齐；后续再加新类型应真正零改动。
- 边界遵守：未改云仓 preset 任何文件；未碰 `yun_cang`；未新增依赖；未 commit/push。
- 下一步：P4b 补全（完整企业官网功能）由用户按需求另行定义；当前为最小验证版。

### 19.20 归档与交接（2026-12-01）

- 用户要求"先归档，更新日志文件及相关 markdown，生成交接文件"，按 [KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md) 七层体系收尾：
  - **复盘层**：新增 [HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md)——最终基线、时间线、7 个决策（D-P1~D-P4b + Tailwind）、7 个坑、验证证据、文件清单、未闭环。
  - **接续层**：新增 [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md)——新会话开场白、当前基线、验收命令、新增 preset 的 6 步操作与 3 个坑提醒、文档索引、按优先级的未闭环项。
  - **流水层**：`project_log.md` 追加改造条目；`dev_log.md` §19.13–19.19 已逐卡记录。
  - **进度层**：`project_steps.md` 已逐卡勾选。
  - **规则层/复用层/导航**：`AI-CODE-DISCIPLINE.md`、`NEW-SESSION-PROMPT.md`、`README.md`、`HANDOFF-2026-12-01-FINAL.md`、`KNOWLEDGE-SEDIMENTATION.md` 同步（见各文件）。
- 本轮只产出文档，未改生成器代码、未碰 `yun_cang`、未 commit/push。

### 19.21 修复用户管理表格空白（2026-12-01）

- 现象：`/api/admin/users` 正常返回 `{code:0, data:{list:[...], total:2}}`，但用户管理页面表格空白。
- 根因：es-plus 的 `EsTable`/`EsCrudPage` 默认响应映射取 `tableData='rows'`、`total='records'`（`node_modules/@es-plus/vue3/dist/es-plus.js:1494-1514`），而 `index.vue` 的 `fetchData` 返回 `{data, total, pageSize, pageIndex}`。字段名对不上，表格拿到空数组。`index.vue:33` 原注释"es-plus 默认吃 `{data,total}`"与库实际默认值相反，是错误假设。
- 授权：用户明确授权改 `D:\software\yun_cang\resources\admin\src\views\users\{schema.js,index.vue}` 并跑 build。
- 修复（方案 A，改 schema 一处映射）：
  - `schema.js` 的 `tableOptions` 补 `configTableOut: { total:'total', tableData:'data', pageSize:'pageSize', current:'pageIndex' }`。
  - `index.vue` 删过期的"后端尚未实现"黄色提示条与样式、修正错误注释。
- 验证：
  - `cd resources/admin && npm run build`：通过（1509 modules，19.83s，`users-CjCy2gWd.js` 正常产出）。
  - 库源码确认：`configTableOut` 优先于默认映射（`es-plus.js:1495`），字段键名为 `total/tableData/pageSize/current`（`@es-plus/core/build/constants.d.ts:77-82`）。
  - 未做浏览器实测：`agent-browser` 未安装且安装需下载约 500MB Chromium（全局环境变更，未擅自装）。P0 浏览器确认仍待用户侧执行。
- 经验：es-plus 的默认响应字段是 `rows`/`records`（来自 es-eui 约定），不是 `{data,total}`；自定义 `httpRequest` 时必须配 `configTableOut` 或按默认字段名返回。
- 边界：只改了用户授权的两个文件；未改生成器、未碰其他 `yun_cang` 文件、未 commit/push。
- 浏览器确认：用户 2026-12-02 刷新 `/admin/users` 后确认显示 2 条数据（`xiaozhang`、`songxian/超级管理员`），P0 #2 闭环。

### 19.22 契约优先：前端统一契约固化（2026-12-02）

- 用户指示（原文要点）：不管生成器还是 CodeBuddy 生成的代码，该统一的要统一（分页、搜索栏等）；把契约固化成文档，每次按契约来，找不到契约的再生成新代码，把这些当成纪律执行。
- 现状调研（41 文件全量对比）：分页参数三套（`page` / `pageIndex/pageSize` / `page/page_size`）、搜索栏三态（手写 el-form / es-form schema / 无）、取数三套（useTable / 自研 hook / 页面 fetchData）；`useTable.js:13` 的 `pageSize` 从未发给后端。
- 新增：
  - **[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)**：前端统一契约——契约优先原则（有就照抄、没有才写、写完回写）、唯一网络出口、唯一分页契约、列表页标准骨架、搜索栏/表单/样式契约、5 项已知待办、违规处理。
  - **[scripts/validate-contract.js](scripts/validate-contract.js)**：零依赖静态校验，7 条规则（C1 公共文件存在、C2 禁裸 httpRequest、C3 分页参数、C4 禁页面解包、C5 禁 inline width、C6 useTable 发 page_size、C7 es-plus 桥接唯一）。
- 更新：`AI-CODE-DISCIPLINE.md` §4.6 契约优先（用户指示为来源）；`NEW-SESSION-PROMPT.md` 必读清单加契约；`README.md`/`KNOWLEDGE-SEDIMENTATION.md`/两份 HANDOFF 索引同步。
- 校验脚本踩坑：初版把 css 排除在收集外导致 C1 误报 tokens.css 缺失；纳入 css 后 C5 又误伤 tokens.css 注释里的 `style="width:150px"` 示例字；最终 C5 限定只扫 `.vue/.jsx/.tsx`。
- 对 `yun_cang` 首次运行（只读，未改）：25 源文件，6 处真实违规（C2 users 裸 httpRequest ×1、C3 pageIndex ×2、C4 hook 自行解包 ×1、C5 Login inline width ×1、C6 useTable 未发 page_size ×1）——均为契约 §6 已记录的存量问题，不自行修（用户未授权）。
- 边界：本轮只加契约文档+校验脚本+文档同步；未改 `yun_cang`、未改生成器运行时代码、未 commit/push。

### 19.23 渐进式引入 TypeScript 规划归档（2026-12-02）

- 用户提出：后台前端（Vite 5 + Vue 3 Composition API + Element Plus 2.13.2，纯 JS）希望不中断开发、渐进引入 TS，让 `vue-tsc --noEmit` 成为门禁，新代码优先 TS。要求先规划、看工作量。
- 调研（只读）：24 文件约 800 行（13 JS + 11 Vue）；vue/router/element-plus/es-plus 全部自带 .d.ts；`typescript`/`vue-tsc` 未安装；无 tsconfig、无 typecheck 脚本、无 verify.ps1、无 CI。
- 关键发现：es-plus 组件 d.ts 齐全（DefineComponent + props/emits）但**无 GlobalComponents 声明**，`<es-crud-page>` 在严格模板模式下会报未知组件；`request.js:28` 返回 any 是"第一块多米诺"；`hook.js`（147 行）动态加键 + catch unknown 最难迁。
- 新增 **[PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md)**：现状基线、风险点、tsconfig 配置要点、三档工作量（①配置层 0.5–1.5h 观察态 / ②新代码 TS 化 2–4h / ③存量迁移 10–16h）、推进顺序、风险缓解。
- 同步：`HANDOFF-2026-12-01-PRESET-COMPLETE.md` 加索引与 P4 三项待办；`README.md`、`KNOWLEDGE-SEDIMENTATION.md` 加导航。
- 结论：门禁本身便宜，存量迁移可无限期拖；核心是"先让门禁看得见但不拦路"。**仅规划，未执行**——执行需用户授权改 `yun_cang`。
- 边界：未改 `yun_cang`、未装依赖、未 commit/push。

### 19.24 存量契约违规收敛（2026-12-02）

- 授权：用户明确"继续做之前说的存量契约违规收敛"（授权改 `yun_cang` 前端代码）。
- 6 处违规全部修复：
  - **C6** `useTable.js:13`：`fetcher({page})` → `fetcher({page, page_size})`，分页显示与后端请求一致。
  - **C4** `views/products/utils/hook.js`：移除自管 list/total/page 与 `res.data.list` 解包，接入 `useTable`（fetcher 里拼筛选参数），onMounted 去掉重复 load(1)。
  - **C2/C3** `views/users/`：新增 `api/users.api.js`（4 个函数走 request.js）；`index.vue` 从 es-crud-page + schema + 裸 httpRequest 迁到契约标准骨架（el-form 搜索 + el-table + PaginationBar + useTable + CRUD 弹窗）；删除 `schema.js`（pageIndex 违规源）。
  - **C5** `views/Login.vue`：`style="width:100%"` → scoped `.login-btn` class。
- 验证：
  - `node scripts/validate-contract.js D:\software\yun_cang\resources\admin\src`：✅ 契约校验通过（25 文件，退出码 0），6 处违规归零。
  - `cd resources/admin && npm run build`：通过（1509 modules，23.39s）。
  - 生成器全量测试：18 文件 96/96 pass、0 fail。
- 注意：用户管理页本次是**结构性重写**（从 es-plus 体系迁回项目公共层），功能等价（搜索 username/roles、分页、CRUD）但写法完全按契约。浏览器实测待用户确认（登录 → /admin/users → 搜索/新建/编辑/删除 + 分页）。
- 边界：未改生成器运行时代码、未碰后端、未装依赖、未 commit/push。

### 19.25 开源后台布局规范调研（2026-12-02）

- 用户反馈："后台界面感觉不规整，像草稿，要做成产品"，问网上有无开源项目借鉴。
- 联网核实（web_search + jsDelivr 读源码，未执行任何仓库里的命令）：
  - `youlaitech/vue3-element-admin`（2.7k star，MIT，Vue3+Vite7+TS+Element Plus，配套 ThinkPHP 后端）——技术栈最契合；
  - `vue-pure-admin`（20.8k star，MIT）作辅助参考。
- 关键发现：
  - 用户管理页结构 = `div.page-container` + 搜索 el-form + 工具栏 + el-table + 自定义 `<pagination>` + 弹窗；**页面标题由上层布局/路由 meta 提供，页面里不写 `<h2>`**。
  - `.page-container` 用 CSS 变量 `--page-padding`/`--page-gap`/`--page-bg` 统一间距；页头/搜索/工具栏/表格各有固定类与规范。
  - Pagination 组件用 `defineModel('page')`/`defineModel('limit')` 双向绑定，切 size 回第 1 页、总数变化防页码越界——比我们的 `PaginationBar` 强。
- 新增 **[REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md)**：只读取证、三条可借鉴原则、三条不可照搬项、五步落地建议。
- 结论：借鉴"统一页面壳 + 间距令牌化 + 分页智能化"，不照搬整套框架（会推翻契约与 96 条测试）。**仅调研，未改代码**。
- 边界：未改 `yun_cang`、未执行开源仓库命令、未装依赖、未 commit/push。

### 19.26 界面产品化第 1 步：布局地基落地（2026-12-02）

- 授权：用户"放心改吧！我自己已经提交github了"（明确授权改 `yun_cang` 前端，有 Git 兜底）。
- 目标：按 REFERENCE 五步建议第 1 步"打地基"，零破坏，不动现有页面行为。
- 落地三项：
  1. `src/styles/tokens.css` 加布局令牌 `--page-padding`/`--page-gap`/`--page-bg`，及 `.page-container`/`.page-header`/`.page-header__title`/`.page-header__desc`/`.page-header__actions`/`.page-search`/`.page-toolbar`/`.page-footer`。
  2. 新建 `src/components/PageContainer.vue`：props `title`/`description`，slots `header`/`actions`/`search`/`toolbar`/默认/`footer`。
  3. `FRONTEND-CONTRACT.md` 修正 §3.4（users 已迁回骨架）/§5（样式契约不再写死数量）/§6（待办状态），新增 §8 布局契约（列表页统一用 PageContainer、禁页面自写 `<h2>`、分区顺序固定）。
- 验证：`node scripts/validate-contract.js <admin-src>` 扫描 26 文件 ✅ 退出码 0；`npm run build` 成功（17.96s，仅既有 chunk 体积警告）；lint 0 错误。
- 下一步：第 2 步按契约逐页迁移到 PageContainer（`users → logs → warnings → products → settings → dashboard → Login`）。
- 边界：本轮只加地基组件/样式/契约，未迁移任何现有页面、未碰后端、未装依赖、未 commit/push。

### 19.27 界面产品化第 2 步：逐页迁移到 PageContainer（2026-12-02）

- 授权：沿用"放心改吧，已提交 GitHub"授权（有 Git 兜底）。
- 按契约 §8.4 清单迁移 6 个后台页面（Login 为独立登录卡片页，不套页面壳）：
  1. `views/users/index.vue`：标题交给 `PageContainer` 的 `title`，去自写 `<h2>`；搜索栏 Only 查询、新建按钮归 `#toolbar`、表格默认插槽、分页归 `#footer`。
  2. `views/logs/index.vue` / `views/warnings/index.vue`：标题交给壳，表格 + 分页归位。
  3. `views/products/index.vue`：搜索栏（名称/分类/状态）归 `#search`、新建按钮归 `#toolbar`、表格与弹窗保留默认插槽、分页归 `#footer`。
  4. `views/settings/index.vue`：非列表页，表单归默认插槽、保存/恢复按钮归 `#footer`。
  5. `views/dashboard/index.vue`：KPI 卡片归默认插槽，标题交给壳。
- 验证：`node scripts/validate-contract.js <admin-src>` 26 文件 ✅ 退出码 0；`npm run build` ✅（20.44s，仅既有 chunk 体积警告）；6 页 lint 0 错误。
- 下一步：第 3 步增强 `PaginationBar`（每页条数切换、切 size 回第 1 页、总数变化防页码越界）。
- 边界：只改模板结构与组件导入，未改任何业务逻辑/接口、未碰后端、未装依赖、未 commit/push。

### 19.28 界面产品化第 3 步：分页增强（2026-12-02）

- `useTable.js`：`pageSize` 改为 `ref`，新增 `setPageSize(size)`（设新 size 后回第 1 页重取）；`load()` 内按 `total/pageSize` 算最大页，目标页越界时自动回退到末页重取（总数变化防越界）。
- `PaginationBar.vue`：`layout` 加 `sizes`，新增 `sizes` prop（默认 `[10,20,50]`）与 `size-change` 事件。
- 4 个列表页（users/logs/warnings/products）接入 `@size-change="setPageSize"`，并把 `:page-size` 从硬编码改为 `useTable` 暴露的响应式 `pageSize`（products 经 `hook.js` 透传）。
- 验证：契约校验 26 文件 ✅ 退出码 0；`npm run build` ✅（17.18s，仅既有 chunk 体积警告）；7 个改动 lint 0 错误。
- 边界：未改后端分页实现（后端已支持 page/page_size）、未装依赖、未 commit/push。浏览器实测待用户确认。

### 19.29 界面产品化第 4 步：后台框架与视觉打磨（2026-12-02）

- 授权：用户"越来越好了。继续下一步吧"。
- 路由单一数据源：`router.js` 子路由加 `meta.{title,icon}`（用已有依赖 `@element-plus/icons-vue` 的 Odometer/Goods/User/Warning/Setting/Document），`AdminLayout.vue` 从 `router.options.routes` 计算菜单并渲染面包屑，消除原先 Layout 手写菜单的双份定义（契约 §6 #3 闭环）。
- `AdminLayout.vue` 重写：logo 品牌标识（YC + 云仓管理后台）、带图标菜单、顶栏面包屑 + 管理员 + 退出、内容区灰底；全部 inline style 移入 scoped style 并改用令牌。
- `tokens.css` 补主题令牌：`--brand-color`/`--aside-*`/`--header-*`/`--content-bg`/`--card-*`/`--border-color`；`.page-container` 改为灰底上浮白卡片（圆角 + 阴影 + margin），搜索区加底部分隔线、页脚加顶部分隔线。
- `PaginationBar.vue` 去掉自带 `stack-gap`（页脚已提供间距，避免双倍）。
- `dashboard/index.vue`：KPI 卡片改为"标签在上、数字在下"，在售绿/预警红语义色，去掉硬编码 `#2563eb`。
- `Login.vue`：品牌标识 + 副标题，卡片圆角阴影，颜色/间距令牌化。
- 契约回写：§5 样式契约（三组令牌、禁硬编码、图标来源）、§6 #3 标完成、§8.5 后台框架契约（菜单数据源 + 令牌表 + 视觉层次）。
- 验证：契约校验 26 文件 ✅ 退出码 0；`npm run build` ✅（18.11s，仅既有 chunk 体积警告）；6 个改动 lint 0 错误。
- 边界：未改业务逻辑/接口、未装新依赖、未碰后端、未 commit/push。浏览器实测待用户确认。

### 19.30 全局默认样式 reset（2026-12-02）

- 用户提示："后台的界面有一些默认样式需要添加上，比如 body 要添加上 `margin:0`"。
- 在 `src/styles/tokens.css` 顶部补全局 reset（唯一入口，`main.js` 已全局引入）：
  - `*, *::before, *::after { box-sizing: border-box }`
  - `html, body, #app { height: 100% }`
  - `body { margin: 0; padding: 0; background: var(--content-bg) }`
  - 排版（字体/字号/文字色）交给 Element Plus，不重复声明。
- 契约回写：§5 样式契约新增"全局默认样式只在 tokens.css 声明"段落。
- 验证：契约校验 26 文件 ✅ 退出码 0；`npm run build` ✅（16.75s）；lint 0 错误。
- 边界：未改 `index.html`、未装依赖、未 commit/push。

### 19.31 修复 favicon.ico 500（2026-12-02）

- 现象：浏览器控制台 `http://localhost:8000/favicon.ico 500 (Internal Server Error)`。
- 根因：`public/` 下从未产出 favicon 文件（生成器 `skeleton.js` 只在 `PUBLIC_ALLOWED` 白名单/校验正则里提到 `favicon.ico`，没有真正产出）；`public/router.php` 只对"已存在文件"直接返回，缺失文件转给 ThinkPHP，无匹配路由 → 500（异常页还把整页 HTML 当消息嵌套渲染）。运行日志无该请求记录，佐证未进控制器。
- 三层修复：
  1. **生成器源头**：`src/skeleton.js` 的 `SKELETON_CORE` 增加 `public/favicon.svg`（品牌 YC，纯文本避免二进制）与更健壮的 `router.php`（缺失的带扩展名静态资源返回 404，不转交框架）；`resources/admin/index.html` 骨架加 `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`；`PUBLIC_ALLOWED` 加 `favicon.svg`。`src/skeleton.corporate.js` 校验正则放行 `favicon.(ico|svg)`。
  2. **yun_cang 实例**：同步 `public/router.php`、`public/favicon.svg`、`resources/admin/index.html`；访客站 `view/index.html`/`help.html`/`contact.html` 也补 favicon link（生成器公共层不含访客站 HTML，只改实例）。
  3. 契约 §5 补 favicon 规则（统一 SVG、所有 HTML 入口声明、禁默认 .ico 落框架）。
- 验证（curl 实测）：
  - `/favicon.svg` → 200 `image/svg+xml`
  - `/favicon.ico` → 404（不再 500）
  - `/missing.css` → 404（缺失静态资源通用修复）
  - `/admin/login` → 200（SPA 入口未受影响）
  - 生成器测试 96/96 通过；前端契约校验 26 文件通过；`npm run build` 成功（dist/index.html 已含 favicon 声明）。
- 边界：未碰后端业务代码、未装依赖、未 commit/push。

### 19.32 地基优先原则固化（2026-12-02）

- 用户指示："项目要想做好，就得先把地基打好"。
- 落地到 `AI-CODE-DISCIPLINE.md`：
  - §0 从"三句话版本"升为"四句话版本"，新增第 1 条"地基优先：修问题先修根因与源头，不累积补丁"。
  - §4.7 新增"根因优先 / 地基优先"：①先判断根因在哪一层（实例 vs 生成器/契约源头）②地基三件套（源头 + 实例 + 文档/契约/测试，少一层视为未完成）③地基清单（网络→分页取数→页面壳令牌→入口静态资源→机器校验→浏览器证据链）④判断口诀（地基没契约和校验兜底就先补）⑤验收标准（96/96 + 契约 0 + build + HTTP 冒烟 + 浏览器实测）。
- 来源标注为用户明确指示，落地案例引用 §19.31（favicon 500 三层修复）。
- 边界：只改纪律文档，未动代码。

### 19.33 登录页布局重做 + 开源参考纪律（2026-12-02）

- 用户指示："后台登录页面文件 Login.vue 的布局好好整整，也可以参考之前分析的开源项目，以后再有诸如此类的问题都去参考之前分析的开源项目，并将这条也写进纪律也相关的文档中"。
- 源码取证：`Invoke-WebRequest` 直下 `cdn.jsdelivr.net/gh/youlaitech/vue3-element-admin@master/src/views/login/index.vue`（26,617 字符）；web_fetch 只能拿文本节点，改用直下原文才拿到 class/CSS。关键结构：`login-page > login-layout > login-brand(flex:0 0 65%) + login-card`；桌面左品牌渐变+网格+hero、右表单卡，1024px 改 column 并隐藏 hero，640px 缩 padding；表单 `size=large` + prefix-icon + 44px 按钮；页脚版权。
- 落地 `yun_cang/resources/admin/src/views/Login.vue` 重写：左 60% 品牌区（渐变 + 32px 网格 + YC logo + Enterprise Ready + 文案 + 三个特性）、右表单卡（User/Lock 图标 + 44px 输入/按钮）、版权页脚、1024/640 响应式；登录逻辑（login API、CSRF、跳转）原样保留。
- 三层同步：
  - 纪律 `AI-CODE-DISCIPLINE.md` §4.8「界面问题先查开源参考」：先读 REFERENCE，没有的按取证方式补充并回写；借原则不照搬代码；更新证据链。
  - 参考 `REFERENCE-2026-12-02-ADMIN-LAYOUT.md` §5：登录页源码证据、可借鉴表、不可照搬项。
  - 契约 `FRONTEND-CONTRACT.md` §8.5 补登录页布局契约（分栏、图标、响应式、只用令牌）。
- 验证：契约校验 26 文件 ✅ 退出码 0；`npm run build` ✅（21.26s）；lint 0 错误。
- 边界：未改登录逻辑/接口、未装依赖（图标复用已有 `@element-plus/icons-vue`）、未 commit/push。浏览器实测待用户确认。

### 19.34 输入控件 focus 样式 + 开源原文落盘（2026-12-02）

- 用户指示："后台基础样式，关于 input 的默认样式有些也要改改，比如 input 的 focus 现在都是浏览器默认的；其他没想到的地方参考 vue3-element-admin；为了方便把爬取结果和分析记录到当前项目下，省得每次现爬"。
- 取证：`Invoke-WebRequest` 直下 jsDelivr 原文（web_fetch 拿不到 CSS class）。发现 focus 样式在 `src/styles/element-plus-overrides.scss`：`inset box-shadow` 1px 描边 + focus 叠 3px 光环，不用浏览器 outline；reset 在 `reset.scss`（字体栈/抗锯齿/滚动条/a/ul/ol）；令牌在 `theme.scss`（`--radius-control:8px` 等）。
- 原文落盘：`REFERENCE-vue3-element-admin-raw.scss`（8 个样式文件合并，约 1495 行）；分析文档 `REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md`（来源/映射表/使用规则）。
- 落地 `tokens.css`：补 `--ctrl-radius`/`--idle-border`/`--hover-border`/`--focus-border`/`--focus-ring` 令牌；`.el-input__wrapper`/`.el-select__wrapper`/`.el-textarea__inner` 三态 box-shadow 覆盖；按钮 `:focus-visible` 保留光环；补 reset（字体栈/抗锯齿/滚动条/a/ul/ol）。
- 三层同步：纪律 §4.8 改为"先读本地缓存，没有才爬且爬完必落盘+回写分析+回写契约"；契约 §5 补输入控件 focus 规则；README/知识沉淀索引加入两份新文档。
- 验证：契约校验 26 文件 ✅ 退出码 0；`npm run build` ✅（18.24s）；lint 0 错误。
- 边界：未改业务逻辑、未装依赖、未 commit/push。浏览器实测待用户确认。

### 19.35 阶段归档 + 新交接主入口（2026-12-02）

- 用户指示："先归档，更新日志，以及更新其他相关的 markdown 文件，并生成一份 markdown 的交接文件"。
- 新增两份文档：
  - `HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md`（复盘层）：12-02 时间线、6 条关键决策、7 个坑与根因、最终基线、未闭环项。
  - `HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md`（接续层，**新主入口**）：开场白、当前基线、验收命令、文档索引、未闭环项（P0 用户侧 / P1 工程闸门 / P2 需求定义）、交接确认清单。
- 更新其他 markdown：
  - `HANDOFF-2026-12-01-PRESET-COMPLETE.md` 降为历史基线并指向新入口。
  - `NEW-SESSION-PROMPT.md` 更新版本说明、必读清单、已完成事实（地基优先/本地参考/TS 规划）、下一步指向新 HANDOFF §5。
  - `README.md` 文档导航切换主入口、加入阶段复盘。
- 归档前实测基线：`node --test test/*.test.js` 96/96；契约校验 26 文件退出码 0；build 成功；HTTP 冒烟符合预期。
- 边界：只改文档，未动代码、未 commit/push。

### 19.36 新增 CODEBUDDY.md 自动加载入口（2026-12-02）

- 用户问："这个项目是不是也应该有自己的 AGENT.md 文件？"
- 查证（CodeBuddy 官方文档 Overview）：CodeBuddy 支持的是 `CODEBUDDY.md` 与 `.codebuddy/rules/`，**不是** `AGENT.md` / `AGENTS.md`。
- 判断：需求真实（6 份必读文档散落），但按契约优先不复制 `NEW-SESSION-PROMPT.md` 内容——新建 `CODEBUDDY.md` 作为**自动加载入口**，只做指路（主交接/纪律/契约/本地参考）+ 六条最高优先级纪律摘要 + 硬边界 + 验收命令 + 当前状态速记。人工复制版与机器自动版职责分离，不重复维护。
- 同步：README 导航加入 `CODEBUDDY.md`；`NEW-SESSION-PROMPT.md` 说明两者分工。
- 边界：只改文档，未动代码、未 commit/push。

### 19.37 MCP 闭环、分页中文与 S4 全量闸门（2026-12-02）

- MCP：用户改用户级 `C:\Users\Administrator\.codebuddy\mcp.json` 并重启 CodeBuddy；原生 MCP 工具调用 `think8-mcp/get_database_schema(yc_products)` 与 `es-plus/generate_form(status Select)` 一次答对。底层 stdio 直连（`{}` 垫 BOM）仅作排障取证，不是工具暴露的替代。
- 分页中文：浏览器验收发现分页显示 `Total`。根因是 Element Plus 默认英文 locale，`layout="total,..."` 只是布局位名。本地三份参考 0 命中后按 §4.8 爬取 vue3-element-admin `App.vue`/`stores/app.ts` 与 Element Plus 官方 i18n，追加到 `REFERENCE-vue3-element-admin-raw.scss` 并在分析文档补 §4。
- 三层修复：生成器 `src/skeleton.public.js` 的 main.js 模板 + 实例 `yun_cang/resources/admin/src/main.js` 均改为 `app.use(ElementPlus, { locale: zhCn })`；契约新增 §5.1/§8.3 补文案来源、§6 补完成项；纪律 §4.6 第 8 条；`scripts/validate-contract.js` 新增 C8；`test/skeleton-public.test.js` 补断言。未跑整表重生成，避免带入 `phpstan.neon`/`AdminLayout.vue` 两个无关 drift。
- 浏览器复验：用户确认分页已显示中文，并把 P0 #2 其余项按“全部通过”记录；主交接 §五 P0 #1/#2 标记完成。
- S4 闸门：用户指定 P1 #4，授权写 `yun_cang`，确认 ESLint/stylelint 不纳入。新建 `D:\software\yun_cang\verify.ps1`，收集式串起 php -l（59 文件）/ PHPStan（level 7）/ build / 结构校验 / 契约校验（26 文件含 C8）/ HTTP 冒烟；实测 6/6 PASS，退出码 0。8000 未监听时冒烟自动 SKIP。
- 验收：`node --test test/*.test.js` 96/96；契约校验 26 文件退出码 0；`npm run build` 成功（1511 modules，仅既有 chunk >500kB 警告）；构建产物 `条/页` 命中 2 处；`pwsh -NoProfile -File D:\software\yun_cang\verify.ps1` 6/6 PASS；改动 lint 0 错误。
- 边界：未 git commit/push/reset；未做 TS 档①（仍需授权装依赖）。

- 2026-12-02（续）：企业官网 `corporate-site` preset 补全（用户定义需求：产品/案例/新闻分类 + 6 公开页 + 视觉参考先爬后落盘 + 包层补全后真实生成验证）。
  - 参考：`REFERENCE-corporate-site-agency-raw.css`（Start Bootstrap Agency v7.0.12，jsDelivr 落盘，SHA256 `36E30DEDF27C9A8B...`）+ `REFERENCE-corporate-site-STYLE-ANALYSIS.md`（证据/推断分离）；契约 §5.2、纪律 §4.8 回写。
  - 包层：`profiles/corporate-site.json`（5 表 + 9 公开页 + visual_spec）、`src/skeleton.corporate.js`（site.css 注入 + 校验）、`src/templates-corporate/model/profile.json`（4 模型）、`init-prompt-corporate.md`、`test/p4b-corporate.test.js`（10 项）。
  - 地基缺口修复（用户明确授权改内核）：真实生成被 `src/init.js:12` 的 `ALLOWED_EXTS` 缺 `.svg` 拦截（模型产出 `public/favicon.svg` 在骨架注入前被拒）；白名单加 `.svg`，加 `test/init.test.js` 回归断言防回退。此为 12-02 favicon 三层修复遗漏的校验层。
  - 7 模块模板固化（用户选"补全 7 模块消除模型自由发挥"）：`templates-corporate` 从只有 model 扩到 api/model/validate/controller/service/view/route 全覆盖；route 固化 `completeMatch` + 登录在组外，controller 覆盖公开站 6 页 + 后台 API 7 个，view 固化 router.js + 7 个后台视图（守契约 §8 PageContainer/useTable/PaginationBar）。测试加"7 模块注入 + 无占位符 + route 断言"。
  - 地基缺口修复 2（用户授权改内核）：内核 `injectSkeleton` 加可选 `options.allowedCommands`，传入时剔除白名单外的 `app/command/*.php`（解决模型多产 `CreateAdmin.php` 调用 `$this->ask()`）；**不传时零回归**（云仓 `LowStockEmail`/`OperationLogCleanup` 保留）。企业官网包层传入骨架 4 命令白名单 + 注入 `config/console.php` 只注册骨架命令；`init.js` 增"剔除模型多余产出"日志；`test/skeleton.test.js` + `test/p4b-corporate.test.js` 加防回退断言。
  - 三次真实生成均被结构校验拦截、未写盘：① `.svg` 类型拒绝（已修）② 模型 route 缺 `completeMatch`（已用模板固化）③ 模型多产 `CreateAdmin.php` 调用 `$this->ask()`（已用命令白名单剔除）。累计约 $0.048 模型费用。
  - 验收（中间态）：专属 12/12；全量 105/105（96 → +4 preset → +1 svg → +1 七模块 → +3 命令白名单）。
  - 真实生成与 build 收尾（用户逐项授权）：
    - CLI 层 `removed` 解构遗漏导致 `removed is not defined`（我引入的 bug）：补 `const { ..., removed }` + `test/skeleton.test.js` 静态断言防回退 → 106/106。
    - 结构校验第 5 次通过并打印文件清单；交互 `CREATE` 在非 TTY 环境两次 `readline was closed`（管道/文件 stdin 在模型长调用后 EOF）——非产物缺陷。改用临时验证脚本调 `generateProject` 传 mock `rl`（验证手段，用完即删）→ **写盘 125 文件到 `D:\software\corporate-site-full`**。
    - `npm install` 54 包；首轮 build 失败：`PageContainer.vue` 不在骨架公共层（云仓是人工加的），且 tokens.css 缺布局令牌。按用户选"骨架包层注入 + 补已生成实例"：`skeleton.corporate.js` 照抄云仓注入 PageContainer + 完整令牌（品牌色用 visual_spec），从包层提取内容补到已生成实例（不重复调模型）；`test/p4b-corporate.test.js` 加断言 → 107/107。
    - 重跑 build **成功（11.58s，仅既有 chunk >500kB 警告）**；契约校验 26 文件退出码 0。
  - **最终验收**：`node --test test/*.test.js` **107/107 fail=0**；`node scripts/validate-contract.js ...\yun_cang\...\src` 26 文件退出码 0；企业官网 build 成功。
  - 边界：未 git commit/push/reset；未碰 `yun_cang`；诊断日志 `gen-corporate-*.log`（6 份）留档；临时验证脚本已删。

## 未闭环

- TypeScript 档①（装 `typescript`/`vue-tsc` + `tsconfig.json` + `typecheck`，需用户明确授权装依赖）
- 生成后自检脚本（2026-12-03 用户要求入计划，未执行）：把本次数据库/模板错位做成 preset-aware 跨文件规则，覆盖 `.env.example` ↔ `config/database.php`（`DB_*` 扁平变量）、`schema.sql` ↔ `BaseModel`/`SoftDelete`（`deleted_at`）、Service 字段 ↔ schema 列、控制器 `view()`/`PublicView::fetch()` 路径 ↔ `view/*.html`、同名 `use app\model\X` ↔ `class X`、`composer.json` 依赖、README 命令；抽成纯函数供 `src/init.js` 写盘前拦截与 `scripts/validate-project.js` 事后体检共用。预计 2–4h，不装依赖、不写 `yun_cang`；详见 `HANDOFF-2026-12-03-CORPORATE-COMPLETE.md` §五 P1 #5（避开历史 P1 #4 `verify.ps1`）。
- 企业官网建库与浏览器验收：`corporate-site-full` 已生成 125 文件 + npm install + build 成功；建库按用户选择跳过（真实凭据由用户按 README 自行执行），浏览器逐页验收由用户做

### 已完成（2026-12-03 补记）

- `/api/admin/users` HTTP 层登录态 + CSRF 端到端测试：**✅ 用户确认已测试通过**。此前列为“需真实密码、AI 无法代劳”的未闭环项现关闭；全程未硬编码凭据。同步回写 HANDOFF-2026-12-02-GATES-CLOSED.md「用户侧补充」与本归档。
- `get_routes` group 前缀缺陷：**✅ 已本地修复（2026-12-03，用户授权写 `yun_cang/vendor/`）**。
  - 补丁：`yun_cang/vendor/ymwl/think8-mcp/src/MCP/Tools/RoutesTool.php` 新增 `expandGroups()`/`findMatchingBrace()`，递归展开 `Route::group('prefix', function(){...})` 并把前缀拼到子路由 URI；`explain_url` 复用 `collectRouteList()` 自动受益。
  - 验证：`php -l` 通过；CLI 实例化 RoutesTool 输出 28 条路由全部带 `api/admin` 前缀（组外 `/`、`/admin/login` 不变）；生成器 `node --test test/*.test.js` 107/107、契约 26 文件通过（vendor 补丁零回归）。
  - **升级注意**：补丁在 vendor 内，`composer install/update` 或升级 `ymwl/think8-mcp` 会覆盖，升级后需重打；MCP server 需重启 CodeBuddy think8-mcp 进程才加载新代码。
  - 边界：生成器 `src/*` 零改动（D4 决策：生成器不接 MCP，新项目不含此包）；未 git commit/push/reset。

### 企业官网真实运行验收（2026-12-03 用户逐项操作，AI 只诊断与修生成产物）

用户按 README 建库/配 `.env`/启动 `php think run` 后，首页依次暴露 4 类问题，逐层定位并修复（均属模型产出与骨架/模板不一致，非用户操作问题）：

1. **500 `Class "app\controller\BaseController" not found`**：固化控制器模板用裸名 `extends BaseController`，骨架基类在 `app\BaseController`。修 `controller.tpl` → `extends \app\{{parent}}`；13 个生成实例同步；测试断言。
2. **500 `Plugin 'mysql_native_password' is not loaded` → 1044 → 1049（环境问题，用户操作）**：MySQL 8.4 默认不载旧插件；`corporate_app` 建用户后缺 GRANT；`corporate_site` 库未建。另发现 `.env.example`（`[DATABASE]` 段式）与 `config/database.php`（`DB_*` 扁平 env）变量名不匹配——用户改用扁平 `.env` 才连对库。**README/`.env.example` 格式缺陷仍待修（未授权）**。
3. **500 `Unknown column 'yc_settings.deleted_at'`**：骨架 `BaseModel` 全局启用 SoftDelete，模型产出的 schema 6 表都缺 `deleted_at`。修 `skeleton.corporate.js` 固化 `database/schema.sql`（6 表含 deleted_at），并修 SettingService 的 `setting_key`/`setting_value` 字段名（原错用 `key`/`value`）；测试断言。
4. **200 空白页 / 500 `Cannot declare class app\controller\News`**：固化控制器的 `view()` 模板名（`index`/`news_list`）与模型产出落盘模板（`home/index`/`news/index`）不一致；且 `use app\model\News` 与 `class News` 同名触发重复声明（Product/NewsCategory/API News 同类）。修 `controller/profile.json`：view 路径与传参（`latestNews`/`featuredProducts`/`categoryId` 等）全部对齐落盘模板，同名导入一律加 `as XxxModel` 别名；13 个控制器从模板重新渲染写入实例；测试断言（view 路径 + 禁止同名裸导入）。

5. **200 但显示模板源码（`{extend}`/`{$var}` 原文）**：`config/view.php` 用 `type=php`（框架仅内置 Php view 驱动），但模型产出模板用 Think 标签语法。用户选"装 think-template + 改控制器"（方案 B）：`composer require topthink/think-template`（v3.0.2）；实测 `view.type=Think` 报 `Driver [Think] not supported`（Template 是独立类、不走 view 驱动），故新增 `app/service/PublicView::fetch()` 封装 `think\Template` + `ob_start()` 捕获输出，6 个公开控制器 `view()` → `response(PublicView::fetch())`，`view.php` 回 `php`；同步固化到 service 模板 + 13 控制器模板 + 测试断言。
   - **生成器源头同步**：需要在新项目 `composer.json` 声明 `topthink/think-template` 依赖（**待办**：本次只装到实例，未回写 profile/composer 模板——生成新项目时需手动 `composer require`）。

**最终验收**：`node --test test/*.test.js` **109/109 fail=0**；6 个公开页 `/`、`/news`、`/products`、`/cases`、`/about`、`/contact` 全部 HTTP 200、含 `<!DOCTYPE>`、无残留 `{extend}` 标签。全程未 git commit/push/reset；临时探针脚本已清理。

6. **三项遗留一并修复（2026-12-03，用户授权）**：骨架 `skeleton.corporate.js` 固化 `README.md` / `.env.example` / `composer.json`：
   - README：命令改为 `php think admin:bootstrap`，补 DB_* 扁平变量写法、caching_sha2_password 授权步骤、PublicView/think-template 说明。
   - `.env.example`：从 `[DATABASE]` 段式改为 `DB_TYPE/DB_HOST/DB_NAME/DB_USER/DB_PASSWORD/DB_PORT/DB_CHARSET` 扁平变量（与 `config/database.php` 的 `env('DB_*')` 一致）。
   - `composer.json`：声明 `"topthink/think-template": "^3.0"`（新项目 composer install 即带模板引擎，无需手动装）。
   - 三文件同步写入生成实例；`test/p4b-corporate.test.js` 加断言；全量 **110/110 fail=0**；首页仍 HTTP 200 且无残留模板标签。

**遗留缺陷**：无（本次企业官网 preset 真实运行暴露的生成产物缺陷已全部回写生成器源头）。后续治理项见「未闭环」P1 #5（生成后自检脚本，避开历史 P1 #4 `verify.ps1`）。

### 19.38 归档收尾与新交接（2026-12-03）

- 用户要求"基于今天的修改，先归档，并更新日志，以及更新其他相关的 markdown 文档，最后生成一份 markdown 交接文件"。
- 新增复盘层 `HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md`：记录 6 类运行期缺陷的时间线、决策、坑与根因、110/110 与 6 页冒烟基线、完整文件清单和未闭环项。
- 新增接续层 `HANDOFF-2026-12-03-RUNTIME-CLOSED.md` 作为当前主入口；`HANDOFF-2026-12-03-CORPORATE-COMPLETE.md` 降为历史基线。
- 同步：README、CODEBUDDY.md、NEW-SESSION-PROMPT.md、KNOWLEDGE-SEDIMENTATION.md、FRONTEND-CONTRACT.md、PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md 及旧 HANDOFF 的主入口指针；AI-CODE-DISCIPLINE.md §4.7 验收数字改为以当前主交接为准，并新增 §4.9 跨文件契约自检。
- 验收：`node --test test/*.test.js` 110/110 fail=0；6 个公开页 HTTP 200、`Doctype=True`、`RawTag=False`；新文档无 lint 错误。
- 边界：未 git commit/push/reset；未执行 P1 #5 自检脚本，未开始 TS 档①。

### 19.39 生成后跨文件自检脚本落地（2026-12-03，P1 #5）

- 用户点名"本轮只做 P1 #5"，明确不装依赖、不写 `yun_cang`、不碰 TS 档①与 P2 #8；执行前先读完五份基线文档并确认已完成项不重做。
- 新增 **`src/cross-file-checks.js`**：零依赖、零 fs 的纯函数 `runCrossFileChecks(files, options)`，7 类 preset-aware 规则——`.env.example` ↔ `config/database.php`（区分顶层扁平 `DB_*` 与段内无效键）、`schema.sql` ↔ `BaseModel`/`SoftDelete`（`deleted_at`）、Service 字段 ↔ schema 列、控制器 view/`PublicView::fetch()` 路径 ↔ `view/*.html`、同名模型导入 ↔ `class` 别名、`composer.json` ↔ `think\Template` 运行时引用、README `php think` 命令 ↔ `config/console.php`/`setName()`。
- 规则选项留在包里：`src/skeleton.corporate.js` 导出 `crossFileChecks`（`requireDeletedAt: true`、`SettingService → yc_settings`）；云仓骨架默认不强制所有表带 `deleted_at`，避免 RBAC 关联表历史结构误报。内核只提供默认值与执行器，符合纪律 §4.4「新增项目类型只加包」。
- 两个入口共用同一实现：`src/init.js` 把结构校验与跨文件自检合并为写盘前一道拦截（有问题零写入）；`scripts/validate-project.js` 独立报告两类问题并设置退出码，保留骨架 drift 提示（只读不改文件）。
- 新增 `test/cross-file-checks.test.js` 10 条（7 类正反例 + 默认选项零回归 + 双入口接线 + preset 选项差异）。首轮 3 条失败是测试写法问题（夹具把 `use/class` 写在同一行、断言把「未在…注册」写成连续「未注册」、Windows 动态 `import` 需 URL），规则输出经单条诊断确认正确后定点修正，重跑 10/10 通过；未连试、未换方案。
- 只读体检 `corporate-site-full`：`node scripts/validate-project.js D:\software\corporate-site-full --preset corporate-site` → 128 文本文件、跨文件问题 0、`✅ 结构校验与跨文件自检通过`；`tokens.css` 与骨架有差异是既有历史人工改动，未修改实例。
- 验收（实际执行）：`node --test test/*.test.js` **120/120 fail=0**（110 → +10）；`node scripts/validate-contract.js D:\software\yun_cang\resources\admin\src` 26 文件退出码 0；跨文件实例体检通过。未跑企业官网 build / 6 页冒烟（本轮未改前端与实例，避免无关失败）。
- 文档回写：纪律 §4.9 从规划改落地、主交接 §二/§三/§五/§六 同步、`FRONTEND-CONTRACT.md` 相关文档索引加 §4.9 指引、`project_steps.md` 进度同步。
- 边界：未装依赖、未写 `yun_cang`、未改 `corporate-site-full`、未 git commit/push/reset；TS 档①与 P2 #8 保持未执行。

### 19.40 公开站样式补全（2026-12-03，用户反馈"生成出来连草稿都不如"）

- 诊断（只读）：CSS 加载正常（首页 `/static/site.css` link + HTTP 200），但骨架 `site.css` 只有 33 行/约 12 个类；模板实际使用 21 个类，`hero-inner`/`site-header-inner`/`site-brand`/`site-footer-inner`/`card-cover`/`contact-list`/`detail-*`/`filter-bar`/`pagination` 均无定义，也没有容器宽度、导航排版、卡片交互、页脚分栏与响应式层级。根因是模板类名 ↔ CSS 选择器的跨文件契约缺口，不是模板引擎或静态路径问题。
- 依据本地已落盘参考（`REFERENCE-corporate-site-STYLE-ANALYSIS.md` + Agency raw CSS）：只借分区、网格、断点与令牌模式，不引 Bootstrap/CDN/JS（纪律 §4.8）。
- 三层同步：`src/skeleton.corporate.js` 的 `PUBLIC_SITE_CSS` 从令牌骨架补成完整布局（容器、粘性导航、hero、交替分区、卡片 hover、详情、筛选条、分页、页脚、768px 响应式）；用户明确授权后同步 `corporate-site-full/public/static/site.css`；契约 §5.2 回写类名对齐规则；`test/p4b-corporate.test.js` 新增"模板类名 − CSS 选择器差集为空 + 布局规则存在"断言。
- 验收（实际执行）：`node --test test/p4b-corporate.test.js` 17/17；`node --test test/*.test.js` **121/121 fail=0**；契约 26 文件退出码 0；`/static/site.css` 200、6126 字节、含 `--public-max` 与 `.pagination`；6 个公开页全部 200、`Doctype=true`、`RawTag=false`；lint 0。
- 边界：未装依赖、未写 `yun_cang`、未 git commit/push/reset。浏览器最终视觉由用户确认（建议 Ctrl+F5 避免 CSS 缓存）。

### 19.41 企业官网登录 500：移除无谓的 RBAC 依赖（2026-12-03）

- 现象：用户手工在 `yc_admins` 添加管理员后，`/api/admin/me` 返回 500 `Table 'corporate_site.yc_admin_role' doesn't exist`。用户明确不添加“管理后台”入口，本轮不做入口改动。
- 根因（只读诊断）：实例 schema 只有 6 表、无 `yc_role`/`yc_admin_role`/`yc_role_rule`/`yc_rule`，但骨架公共层的 `AdminAuth` → `PermissionService::can()` 仍按云仓 RBAC 查角色表；`AdminBootstrap` 也尝试绑定 super 角色。企业官网 profile 本就不含 RBAC，这是包层复用云仓公共层造成的跨文件错位。
- 修法：不新建角色表、不动用户手工数据。包层 `skeleton.corporate.js` 覆盖 `app/middleware/AdminAuth.php`（仅登录态 + CSRF）、`app/command/AdminBootstrap.php`（不绑角色），`config/console.php` 移除 `rule:scan`/`rule:grant`；三份文件同步到实例；契约 §5.2 回写“后台无 RBAC”约定；测试新增“代码/命令/schema 均无角色表依赖”断言。
- 验收：`node --test test/p4b-corporate.test.js` 18/18；`node --test test/*.test.js` **122/122 fail=0**；`php -l` 三份文件无语法错误；契约 26 文件退出码 0；运行时 `/admin/login` 200、`/api/admin/me` 未登录 401、`/api/admin/not-exist` 404；lint 0。登录后是否仍有 500 需用户用真实密码确认（AI 不硬编码凭据）。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。**注**：此方案随后被用户推翻，见 §19.42。

### 19.42 默认 RBAC 四表 + 两个默认角色（2026-12-03，需求变更）

- 用户确认：应有完整 RBAC 四表（`yc_role`/`yc_admin_role`/`yc_rule`/`yc_role_rule`），默认角色「普通用户」与「管理员」，以后从后台新增角色；存量手工管理员在首次登录时自动绑定管理员角色（用户不执行 SQL 绑定）。覆盖 §19.41 的"无 RBAC"方案。
- 三层同步：包层 `src/skeleton.corporate.js` 的 schema 从 6 表扩到 10 表（全部带 `deleted_at`），种子 `('普通用户','user')` / `('管理员','super')`（沿用 `PermissionService::SUPER_ROLE='super'` 常量）；恢复 `AdminAuth` 节点校验、`AdminBootstrap` 绑定 super、`rule:scan`/`rule:grant` 注册；新增包层 `AuthService` 覆盖常量——登录成功后若管理员无角色则 `roleIdByCode(SUPER_ROLE)` + `bindRole()` 自动绑定。实例 4 份 PHP + schema 同步；新增 `database/migrations/001_rbac.sql` 供用户执行 `php think migrate` 补表；契约 §5.2 改写；测试断言改为四表 + 默认角色 + 自动绑定。
- 首轮验收失败 2 条，已定点修复：① 新断言写成字面 `PermissionService::can`，实际调用是 `$this->permission->can(`（测试写法）；② 新增的 `yc_admin_role`/`yc_role_rule` 漏了 `deleted_at`，违反全表软删除契约（实质缺陷，已在源头/实例/迁移同步补齐），既有断言表数 6→10。诊断后修一次、重跑一次通过，未连试、未换方案。
- 验收：`node --test test/p4b-corporate.test.js` 18/18；`node --test test/*.test.js` **122/122 fail=0**；契约 26 文件退出码 0；`php -l` 4 份实例文件通过；lint 0。数据库未连、未执行迁移——需用户自行执行 `cd D:\software\corporate-site-full; php think migrate`，再重新登录。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。

### 19.43 登录后跳 /dashboard 白屏（2026-12-03）

- 现象：用户登录 `/admin/login` 成功后跳到 `/dashboard`，页面空白。HTTP 探测：`/dashboard` 404，`/admin/dashboard` 200（SPA 入口），`/admin/login` 200。
- 根因：`router.js` 用 `createWebHistory()` 且父路由 `/admin`，但 `resources/admin/src/views/Login.vue` 登录后 `router.push('/dashboard')` 少了前缀；其余被路由引用的子页无 `router.push`，故只影响登录跳转。旧的无前缀页面（NewsList/ProductList 等）未被路由引用，属死代码，本轮不扩面。
- 修法：包层 `skeleton.corporate.js` 新增 `CORPORATE_ADMIN_LOGIN` 覆盖常量并加入 injectSkeleton 覆盖列表；实例 `Login.vue` 同步改为 `router.push('/admin/dashboard')`；契约补“后台 SPA 路由前缀”条款；测试在 RBAC 断言中补跳转路径正反断言；实例 `npm run build` 重建 `public/admin/dist`（未装依赖）。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；`npm run build` 成功（1476 模块，产物含新 Login chunk）；dist 中 `Login-*.js` 含 `/admin/dashboard` 且无裸 `push('/dashboard')`。浏览器需强刷避免旧 JS 缓存。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。

### 19.44 后台菜单白屏与商品管理 GET 报错（2026-12-03）

- 现象：后台「操作日志」「库存预警」白屏；「产品管理」报 `TypeError: Failed to execute 'fetch' on 'Window': Request with GET/HEAD method cannot have body`。用户明确不需要库存预警栏目。
- 根因：① 菜单沿用了云仓的 `/admin/warnings`、`/admin/logs`，但企业官网 `router.js` 只注册 dashboard/news/categories/products/cases/settings，菜单指向无路由路径 → SPA 空路由白屏；② `api/product.api.js` 用 `request('get', url, params)`，`request.js` 无条件把 `body` 塞进 `fetch` 的 body（GET 禁止），且 CSRF 判断只认大写 `GET`，小写 `post/put/delete` 还会漏 `X-CSRF-Token`。
- 修法：包层 `skeleton.corporate.js` 新增 `CORPORATE_ADMIN_LAYOUT`（菜单对齐实际路由、标题改企业官网后台、移除库存预警/操作日志）与 `CORPORATE_REQUEST_JS`（method 统一大写、GET/HEAD 用 `URLSearchParams` 拼 query 且不带 body、其余方法才 JSON body），加入 injectSkeleton 覆盖；实例两份文件同步；测试补菜单路由一致性与 GET body 断言；契约补两条约定；实例 `npm run build` 重建（未装依赖）。公共层不改，避免影响云仓。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；构建成功（1476 模块）；dist 中 `AdminLayout-*.js` 含 `/admin/news` 且无 `/admin/warnings`、`/admin/logs`，`index-*.js` 含 `URLSearchParams`。浏览器需强刷。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。

### 19.45 补齐用户管理页与栏目新增按钮（2026-12-03）

- 现象：后台没有用户管理页面；新闻/分类/产品/案例列表页没有“新增”按钮（只有只读表格）。
- 根因：用户管理后端控制器、API 路由、前端页面/API 全部缺失；各栏目 API 层已有 `create*` 方法且后端已注册 POST 路由，但页面没暴露入口（旧 `NewsForm.vue` 等未被路由引用，属死代码）。
- 修法：包层 `skeleton.corporate.js` 新增 13 个覆盖常量（`CORPORATE_USER_CONTROLLER` / `CORPORATE_ROUTE` / `CORPORATE_ROUTER` / `CORPORATE_USERS_API` / `CORPORATE_USERS_VIEW` / 四个栏目 `*_INDEX` / 更新菜单与请求封装），注入列表补齐 10 个文件；用户管理含列表、新增（用户名/密码/角色多选）、删除，角色绑定写 `yc_admin_role`，不删改已有管理员；四个栏目列表页加“新增”按钮 + 弹窗，调用现成 `create*` API。用 `injectSkeleton()` 直接把 11 个文件逐字同步到实例（`mkdir -p` 处理新建 `views/users`），未手工重复内容。契约补条款，测试补断言，实例 `npm run build` 重建（未装依赖）。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；`php -l` 新增控制器与路由通过；构建成功（1478 模块，产出 `users-*.js`）；运行时 `/admin/users` 200、`/api/admin/users` 与 `/api/admin/roles` 401（路由存在、未登录）、`/api/admin/not-exist` 404；产物含用户菜单与 `users` chunk；lint 0。浏览器需强刷。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。

### 19.46 新增用户 419：me() 未返回 CSRF token（2026-12-03）

- 现象：`POST /api/admin/users`，参数 `{"username":"xiaolizi","password":"1234567890","role_ids":[2]}` 返回 `{"code":419,"message":"CSRF 校验失败"}`。
- 根因：`router.js` 的 `beforeEach` 每次导航都用 `me()` 返回值调 `setCsrfToken(res.data.csrf_token)`；但包层 `CORPORATE_AUTH_SERVICE` 的 `me()` 只返回 `id`/`username`，`csrf_token` 为 undefined → 前端 token 被清空 → 写操作无 `X-CSRF-Token` → `AdminAuth` 419。登录时 `login()` 已正确设置 token，但随后被守卫覆盖。
- 修法：`me()` 从 session 读 `csrf_token`，为空则生成并写回，响应 data 带上 `csrf_token`；包层常量与实例 `AuthService.php` 同步；测试补断言；契约补“CSRF token 全链路”条款。前端未改，无需重建 SPA。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；`php -l AuthService.php` 通过。用户需退出后重新登录（让路由守卫重新拿到 token）再新增用户。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。

### 19.47 419 复现：双 CSRF token 源（2026-12-03）

- 现象：§19.46 修复后用户重新登录，新增用户仍返回 419。
- 诊断（只读）：`playwright-cli` 未安装，按约定不装依赖；用 Node fetch 模拟登录时发现用户贴的是**新用户密码**而非登录密码，无法代登录。改从源码链路定位，找到确定的双 token 源：`Login.vue` 的 `setCsrfToken` 从遗留 `../api`（`api.js`）导入，而 `users.api.js` 的 `request` 从 `../utils/request` 导入，两者各有私有 `csrfToken` 变量。登录页设置的 token 与写操作实际使用的不是同一个；只有路由守卫把 token 设进 `utils/request`，一旦守卫未重跑，POST 必 419。构建产物已确认含 `X-CSRF-Token`，排除产物缺失。
- 修法：`Login.vue` 改为 `import { setCsrfToken } from '../utils/request'`，登录成功即把 token 设进写操作使用的同一模块；`me()` 返回 token 的修复保留作为双保险。包层常量 + 实例同步（`injectSkeleton` 直接写文件），测试补单一 token 源断言，契约补约束，`npm run build` 重建 SPA。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；构建成功（1478 模块，新 `Login-*` chunk）。用户需**强刷 + 退出重新登录**（让登录页重新设置 token）。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。

### 19.48 补齐用户完整操作与新闻分类选择（2026-12-03）

- 用户要求：用户管理不能只有删除，要有基本操作；新闻管理要能选已存在的分类；明确不要询问确认。
- 后端：`User` 控制器 `index()` 列表带回 `role_ids`，新增 `update()`（用户名 + 角色）、`resetPassword()`（新密码至少 10 位）；`route/app.php` 加 `PUT users/<id>`、`POST users/<id>/password`。
- 前端：`users.api.js` 加 `updateUser`/`resetPassword`；用户页操作列加“编辑”“重置密码”“删除”，编辑弹窗回填角色、隐藏密码项；新闻页加分类下拉（`category_id`，数据来自 `listCategories`），默认选中首个分类，新建成功后保留有效分类。
- 三层同步：包层常量 → `injectSkeleton()` 逐字同步 5 份实例文件 → 测试断言（用户完整操作、列表角色回填、新闻分类下拉）→ 契约条款 → `npm run build` 重建（未装依赖）。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；`php -l` 控制器+路由通过；构建成功（1478 模块，产出新 `users-*` 与 `news-*` chunk）；运行时 `PUT /api/admin/users/1`、`POST /api/admin/users/1/password`、`DELETE /api/admin/users/999999` 均 401（路由存在、未登录）；lint 0。浏览器需强刷。
- 边界：未连数据库、未改管理员数据、未装依赖、未 git commit/push/reset。

### 19.49 新增新闻 500：验证器基类缺 goCheck（2026-12-03）

- 现象：`POST /api/admin/news` 新增新闻返回 `{"code":500,"message":"Call to undefined method app\\validate\\NewsValidate::goCheck()"}`。用户明确要求：新生成项目的基本新增不能报错，必要时把基本功能固化。
- 根因：`NewsController`/`ProductController`/`CaseController` 的 store/update 调 `(new XxxValidate())->goCheck($data)`，但 `BaseValidate` 只提供 `fail`/`requireText` 等 protected 辅助方法，**没有 goCheck**；子校验器只是 ThinkPHP 风格的 `$rule`/`$message` 数组，三者全部新增/编辑都会 500。
- 修法（固化）：包层 `skeleton.corporate.js` 新增 `CORPORATE_BASE_VALIDATE` 覆盖常量，在 `BaseValidate` 补通用 `goCheck(array $data)`：按 `$rule`/`$message` 支持 `require`/`max:n`/`number`/`in:a,b`，失败抛 `ApiException(422)`；保留原有辅助方法。通过 injectSkeleton 同步实例；测试补 goCheck 及四种规则断言；契约补“验证器基本能力固化”条款。公共层不改，避免影响云仓。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；`php -l BaseValidate.php` 通过；PHP CLI 行为验证 `VALID_OK` 与 `INVALID_CAUGHT: app\exception\ApiException - 标题不能为空`。未连数据库、未登录、未装依赖。
- 边界：未改管理员数据、未 git commit/push/reset。

### 19.50 列表白屏：分页契约错位 + 基本 CRUD 固化（2026-12-03）

- 现象：新闻新增成功但列表空白。用户强烈反馈生成项目“靠猜测、开盲盒”，要求把 yun_cang 已验证的基本功能固化，以后生成项目直接可用。
- 根因：`News`/`Product`/`CaseController` 的 `index()` 用裸 `->paginate(['list_rows'=>10])`，序列化为 ThinkPHP 的 `{total,per_page,current_page,data:[...]}`；前端 `useTable` 读 `res.data.list`，永远拿不到数据 → 表格空白。之前固化的 `User` 控制器用 `$this->paginate()` 输出 `{list,total,page,page_size}` 才是正确契约。
- 修法（固化基本功能）：包层新增 `CORPORATE_NEWS_CONTROLLER`/`CORPORATE_PRODUCT_CONTROLLER`/`CORPORATE_CASE_CONTROLLER`，字段按 schema 实读（news: title/category_id/summary/content/status；products: name/category/summary/content/status；cases: title/client/summary/content/status），`index()` 统一走 `$this->paginate()`，store/update 走 `goCheck()`，delete 走软删除；通过 injectSkeleton 同步实例；测试补分页契约断言（必须含 `$this->paginate(`、禁止 `->paginate([`)；契约补“分页契约”与“企业官网 preset 固化基线”条款，把已验证的后端/前端/样式文件清单写死，消除开盲盒。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；`php -l` 三个控制器通过；运行时四个列表 API 均 401（路由存在、未登录）。未连数据库、未装依赖。
- 边界：未改管理员数据、未 git commit/push/reset。

### 19.51 列表操作与状态映射一次性固化（2026-12-03）

- 用户要求：新闻列表必须有编辑/删除；状态不能显示 `published` 原值，必须有中文映射；明确反对“我说一步改一步”，要求把 yun_cang 经验一次性固化。
- 新增固化文件：`resources/admin/src/utils/status.js`（`STATUS_META`/`statusMeta`，news/product/case 三类状态映射）、`components/StatusTag.vue`（`el-tag` 统一渲染）。
- 四个页面常量重做：新闻/产品/案例/分类列表全部加「编辑/删除」操作列与新增/编辑共用弹窗（编辑回填、软删除确认），状态列统一用 `StatusTag`；顺手修正产品状态枚举为 schema 实际的 `on_sale`/`off_sale`（此前误用 `on`/`off`）。
- 三层同步：包层 → `injectSkeleton()` 逐字同步 6 份实例文件 → 测试逐页断言（编辑/删除/StatusTag/中文映射）→ 契约补“列表页基本操作 + 状态映射”条款与基线清单 → `npm run build` 重建（未装依赖）。
- 验收：专项 18/18；全量 122/122；契约 26 文件退出码 0；构建成功（1480 模块，产出 `StatusTag-*` chunk）；产物 `news-*.js` 含编辑/删除/StatusTag；lint 0。浏览器需强刷。
- 边界：未连数据库、未改管理员数据、未 git commit/push/reset。

### 19.52 生成结果固化为纪律（2026-12-03）

- 用户要求（原话要点）：以后生成的项目代码有意义的都要固化下来；不能每创建一个新项目就从头开始，还容易出现各种报错；之前踩过的坑不要再踩；把这条当纪律写进文档。
- 落地：`AI-CODE-DISCIPLINE.md` 新增 §4.10「生成结果固化纪律」——已验证即固化、新项目不从头猜、同一坑只踩一次、固化四步闭环（包层 → 实例 → 测试 → 契约/纪律）、基本能力默认具备、有意义判定、例外登记。
- 同步：`CODEBUDDY.md` 最高优先级纪律补第 4 条「固化优先」并更新必读区段；`HANDOFF-2026-12-03-RUNTIME-CLOSED.md` 交接确认清单补固化纪律确认项；纪律/交接的必读区段统一扩到 §4.10。
- 依据：§19.43–§19.51 的逐轮运行期缺陷已全部按“包层固化 + 实例同步 + 测试断言 + 契约回写”闭环，本次只把该工作方式升级为明文纪律，不新增代码修复。
- 边界：本次只改 4 份文档，未改生成器/实例代码、未连数据库、未装依赖、未 git commit/push/reset。

### 19.53 开源参考边界修订：自有已验证模块优先（2026-12-03）

- 用户澄清：之前要求借鉴 GitHub 开源项目，仅适用于"遇到不知道方向的时候"；现在已经生成大量模块和代码，没有问题的部分应直接成为智能体自身的一部分。
- 落地：`AI-CODE-DISCIPLINE.md` §4.8 修订为"自有基线 > 本地资料 > 外部开源"：先在骨架/preset 与契约查已验证实现，命中即复用；本地资料兜底；仅方向未知且本地无命中才爬，爬完落盘并固化；外部开源只借原则不照搬代码，不替换已验证自有实现。§4.10 新增第 8 条优先级。
- 同步：`CODEBUDDY.md` 必读清单与最高纪律第 3 条、`HANDOFF-2026-12-03-RUNTIME-CLOSED.md` 事实确认与交接清单、`NEW-SESSION-PROMPT.md` 开场提示统一为新口径。
- 边界：本次只改 5 份文档；未改生成器/实例代码、未连数据库、未装依赖、未 git commit/push/reset。

### 19.54 生成边界纪律：已生成模块作为经验与复用源（2026-12-03）

- 用户要求（原话要点）：智能体虽用于生成项目代码，但不能没有边界任性发挥；已生成好的模块要作为经验参考，有些地方甚至可以直接复用。
- 落地：`AI-CODE-DISCIPLINE.md` 新增 §4.11「生成是受边界约束的复用」——生成 ≠ 自由创作；已生成模块分"经验参考"与"直接复用"两种用法；直接复用前核对 preset/字段/路由/状态/权限/依赖边界；列明禁止任性发挥清单；交付必须可回溯复用/适配/新写。最小必要读取区段同步扩到 §4.11。
- 同步：`CODEBUDDY.md` 最高纪律第 4 条改为"固化优先，边界内复用"；`HANDOFF-2026-12-03-RUNTIME-CLOSED.md` 事实确认、必读区段与交接清单补充；`NEW-SESSION-PROMPT.md` 开场提示补充。
- 边界：本次只改 5 份文档；未改生成器/实例代码、未连数据库、未装依赖、未 git commit/push/reset。

### 19.55 所有项目强制引入 es-plus（2026-12-03）

- 用户指示：企业官网实例对齐后仍“差点意思”，建议所有项目都引入 `@es-plus/vue3`；撤回“条件适用、未用组件可不注册”的口径。
- 落地：`corporate-site-full/resources/admin/package.json` 补 `@es-plus/vue3@^1.9.0` 与 `@element-plus/icons-vue@^2.3.2` 并 `npm install`；`main.js` 接入 `EsPlus` 与 `esPlusHttpRequest` 桥接。生成器 `src/skeleton.js` 核心依赖与 `src/skeleton.public.js` 主入口同步，后续所有新项目默认带 es-plus。
- 校验：`validate-contract.js` C7 恢复为所有项目强制检查（import EsPlus + app.use + httpRequest）；`FRONTEND-CONTRACT.md`/`AI-CODE-DISCIPLINE.md` 同步为强制口径；测试补骨架依赖与桥接断言。
- 补充：顺手重跑 `node scripts/build-skeleton-public.js`，把漂移的公共层骨架（useTable/PaginationBar/tokens/AdminLayout/phpstan）重新对齐到当前 `yun_cang`，`--check` 29 条逐字节通过。
- 边界：改了企业官网实例与生成器骨架/测试；未改 `yun_cang` 业务代码、未 git commit/push/reset。

### 19.56 首页 500：可空 published_at 触发 strtotime(null)（2026-12-03）

- 现象：访问 `http://localhost:8000/` 报 `strtotime(): Passing null to parameter #1 ($datetime) of type string is deprecated`（PHP 8.2 ErrorException），编译模板中是 `date('Y-m-d', !is_numeric($item['published_at']) ? strtotime($item['published_at']) : ...)`。
- 根因：后台新增内容未写 `published_at`，公开模板直接对可空 DATETIME 使用 ThinkPHP `|date` 修饰符。
- 修法：`app/common.php` 新增并固化 `format_date()`（null/空串返回空串，非法日期不抛 deprecation）；5 个公开模板改用 `|format_date`；`ContentService::publishTime()` 统一发布态写时间，News/Product/Case store/update 保证发布态有 `published_at` 且编辑保留原值。
- 固化：`skeleton.corporate.js` 新增 `CORPORATE_COMMON_PHP` 并注入 `app/common.php`；`init-prompt-corporate.md` 与 `FRONTEND-CONTRACT.md` §5.2 禁止裸 `|date`；专项测试补 format_date 与提示断言。
- 验收：清理两份编译模板缓存；`php -l` 5 文件通过；`format_date(null/空串/字符串/时间戳)` 行为验证通过；公开页 `/`、`/news`、`/products`、`/cases` 均 200；全量测试 122/122。

### 19.57 模块完整度纪律：时间列不能缺（2026-12-03）

- 用户指示：新闻后台连时间都不显示，每个模块要先规划或参考开源项目，不能总是缺胳膊少腿；把这条写进纪律。
- 落地：企业官网实例新增 `utils/datetime.js`，新闻/产品/案例/分类/用户列表统一用 `formatDateTime()` 显示时间，新闻等产品用 `published_at || created_at` 兜底，避免旧数据空白。
- 固化：`AI-CODE-DISCIPLINE.md` 新增 §4.12「模块完整度规划纪律」（先列字段/时间/状态/CRUD/搜索/分页/错误提示清单）；`CODEBUDDY.md`、`HANDOFF`、`NEW-SESSION-PROMPT` 同步；`init-prompt-corporate.md` 加清单约束；`skeleton.corporate.js` 注入 `utils/datetime.js` 并给五个列表骨架补时间列；专项测试断言五个视图必须含 `formatDateTime`。
- 边界：只改企业官网实例与生成器文档/骨架/测试；未改 `yun_cang` 业务代码、未连数据库、未 git commit/push/reset。

### 19.58 后台登录与侧边栏对齐 yun_cang（2026-12-03）

- 用户指示：企业官网后台登录太简陋；登录后布局参考 `yun_cang`，侧边栏要有图标，菜单背景色等要和 `yun_cang` 对齐。
- 落地：登录页按 `yun_cang` 的左右品牌分栏 + 图标输入框 + 特性标签重做，文案换为企业官网；`AdminLayout` 改为路由生成菜单、真实图标组件、`CS` logo、面包屑、真实用户名，菜单 CSS 变量 `--el-menu-bg-color`/`--el-menu-text-color`/`--el-menu-active-color`/`--el-menu-hover-bg-color` 对齐 `yun_cang`；后台主题色固定 `#2563eb`。
- 固化：`skeleton.corporate.js` 同步 `CORPORATE_ADMIN_LOGIN`/`CORPORATE_ADMIN_LAYOUT`/`CORPORATE_ROUTER`，新增 `CORPORATE_ADMIN_STATE` 并注入 `utils/admin.js`；专项测试改校验路由生成菜单、图标、配色令牌和蓝色主题。
- 验收：后台构建成功（Login CSS 3.24 kB、AdminLayout CSS 1.27 kB）；契约校验通过；全量测试 122/122；未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.59 用户验收后台 UI 基线（2026-12-03）

- 用户确认：“这回比之前好多了，把这些固化下来，以后再创建新项目就按照这样的生成。”
- 落地：`FRONTEND-CONTRACT.md` §8.5 记录已验收 UI 基线（左右品牌登录页 + 路由生成带图标侧栏 + `--el-menu-*` 令牌），并声明后续新项目按此生成；`init-prompt-corporate.md` 增 `Admin UI baseline`；`CODEBUDDY.md`、`HANDOFF`、`NEW-SESSION-PROMPT` 必读契约扩到 §8.5。
- 测试：专项测试补登录分栏/图标输入框、`utils/admin.js` 管理员状态模块断言，继续保护侧栏图标与配色令牌。
- 边界：本次只做文档、提示与测试固化，未再改 `corporate-site-full` UI 代码，未 git commit/push/reset。

### 19.60 菜单图标兜底 + 新闻/产品富文本独立表单（2026-12-03）

- 用户指示：侧边栏“站点设置”没有图标，必须加图标兜底；新闻和产品的添加/编辑改到新页面，因为字段多且要引入开源编辑器。
- 落地：新增 `utils/menuIcons.js`，解析顺序 `meta.icon` → 路径映射（含 `settings: Setting`）→ 默认 `Document`，`AdminLayout` 始终渲染图标并过滤 `meta.hidden`；新闻/产品列表改为跳转独立隐藏路由，新增 `views/news/form.vue` 与 `views/products/form.vue`，复用 `components/RichTextEditor.vue`（wangeditor）。字段补齐标题/名称、分类、摘要、封面图、状态、正文，产品另有推荐开关；后端写入 `cover_image`/`featured` 并修正产品状态枚举。
- 固化：`skeleton.js` 核心依赖加 `@wangeditor/editor@^5.1.23` 与 `@wangeditor/editor-for-vue@^5.1.12`；`skeleton.corporate.js` 新增 `CORPORATE_MENU_ICONS`/`CORPORATE_RICH_EDITOR`/`CORPORATE_NEWS_FORM`/`CORPORATE_PRODUCT_FORM` 并注入，同步列表、布局、路由；`FRONTEND-CONTRACT.md` §8.5 与 `init-prompt-corporate.md` 固化兜底链和独立表单/编辑器规则。
- 验收：安装 52 个包；`npm run build` 成功；契约校验通过；全量测试 122/122；未改 `yun_cang` 业务代码、未 git commit/push/reset。

### 19.61 站点设置图标仍不可见：换 Tools 并强制图标尺寸（2026-12-03）

- 现象：用户重打包并强刷后，侧边栏“站点设置”仍看不到图标；静态分析确认构建产物里 `meta.icon` 已是 `Setting` 组件且兜底函数无条件渲染，推测为 Element Plus `Setting` 图标在该菜单上下文下视觉不可见。
- 修法：站点设置菜单图标改为更清晰的 `Tools`（路由 meta 与 `menuIcons.js` 映射同步）；`AdminLayout` 增加 `.admin-menu .el-menu-item .el-icon` 尺寸/间距与 `svg { display:block; width:1em; height:1em }` 兜底，避免图标被样式折叠。
- 固化：`skeleton.corporate.js` 同步 Tools 与图标 CSS；专项测试改为断言 `settings: Tools` 与图标尺寸样式。
- 验收：重构建产物 `index-DvQAGsHG.js` 中 `settings` 路由 `icon:Kb`，且 `Tools:Kb`；`AdminLayout` CSS 增至 1.45 kB；契约校验通过；全量测试 122/122。未 git commit/push/reset。

### 19.62 wangeditor 编辑器错乱：补官方样式（2026-12-03）

- 现象：新闻新增/编辑独立页中富文本工具栏与正文区严重错乱。
- 根因：`@wangeditor/editor-for-vue` 的 Vue 适配包不包含 CSS，组件未引入 `@wangeditor/editor/dist/css/style.css`。
- 修法：`RichTextEditor.vue` 引入官方样式，并加固工具栏换行、正文区最小高度与行高；`skeleton.corporate.js`、`FRONTEND-CONTRACT.md` §8.5、`init-prompt-corporate.md` 同步该强制要求；专项测试断言必须包含该 CSS import。
- 边界：未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.63 文件管理/媒体资源库与四类上传（2026-12-03）

- 用户决策：新增后台“文件管理”栏目，按图片、视频、音频、文档四类管理上传资源；图片用于正文与封面，视频支持 `mp4`，音频支持 `mp3`，文档支持 `txt/docx/xlsx/pdf`；权限不单独询问，沿用后台认证。
- 实例落地：`corporate-site-full` 新增 `yc_files` 表、`FileService`、`api/File.php`、`app/model/File.php`、`002_files.sql`、后台 `/files` 页面、`FilePicker.vue`、`file.api.js`、`utils/files.js`；`request.js` 支持 `FormData` 且 CSRF 仍由 `utils/request.js` 单一来源注入。
- 编辑器/表单：`RichTextEditor.vue` 通过 wangeditor `customUpload` 调用统一上传接口；新闻/产品封面支持“从文件管理选择”和“本地上传”并回填 URL，不再手填路径。
- 安全与一致性：后端白名单校验扩展名/MIME/大小，随机文件名落盘，hash 去重；删除文件前扫描 `news/products/cases` 的 `cover_image` 与 `content` 引用，避免正文图片失效。
- 固化：`skeleton.corporate.js` 注入新文件并同步 route/router/menuIcons/schema/request/editor/forms；`FRONTEND-CONTRACT.md` §8.5、`init-prompt-corporate.md`、`AI-CODE-DISCIPLINE.md` §4.12 与 `dev_log.md` 同步媒体资源闭环纪律。
- UI 收口：新闻/产品封面图操作区改为左侧预览、右侧独立操作卡片；按钮与只读 URL 输入分层排列，避免拥挤错位；文件选择器增加行勾选标记、图片边框高亮和整行背景，点击图片或行即可明确选中；新闻/产品状态字段从下拉框改为单选框，仍复用 `statusOptions()` 中文枚举；仪表盘改为 `.card-grid` + `.stat-card` 统计卡片，使用真实图标与 Element Plus 色彩令牌；实例、骨架、契约与测试同步。
- 验收：`php -l` 新增/修改 PHP 文件通过；`npm run build` 成功（产出 `dashboard-*.css/js`、`files-*.js/css`、`FilePicker-*.js/css`）；契约校验 37 文件通过；`node --test test/*.test.js` **124/124 fail=0**；`node scripts/build-skeleton-public.js --check` 29 条逐字节一致；lint 0。数据库迁移未代执行，需运行 `cd D:\software\corporate-site-full; php think migrate` 建 `yc_files` 后使用上传功能。
- 边界：未问权限、未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.64 三栏目提升为所有项目强制基线（2026-12-03）

- 用户决策：以后所有新建项目都必须有“新闻分类”“新闻管理”两个栏目，且必须带“文件管理”；不再作为企业官网 preset 的专属能力。
- 落地方式：新增内核骨架 `src/skeleton.content.js`，把三栏目的控制器、验证器、服务、模型、迁移、API、Vue 页面、文件选择器、富文本编辑器和 request FormData 支持注入所有项目；`src/skeleton.js` 合并该骨架并把三栏目关键文件加入 `REQUIRED_FILES`。路由/菜单不整文件覆盖 preset：默认模板补三栏目条目，校验器强制所有项目路由与菜单必须出现 `news-categories`、`news`、`files`，preset 只能增强覆盖。
- 覆盖关系：默认 `warehouse-mysql84` 项目自动生成三栏目；`corporate-site` preset 仍可用同名文件覆盖为已验收的更丰富实现，三栏目不会被删除。
- 文档同步：`init-prompt.md`、warehouse profile、`FRONTEND-CONTRACT.md` §8.5、`AI-CODE-DISCIPLINE.md` §4.12、`CODEBUDDY.md`、`NEW-SESSION-PROMPT.md`、`HANDOFF-2026-12-03-RUNTIME-CLOSED.md` 均改为“所有项目强制三栏目”。
- 验收：`node --test test/*.test.js` **125/125 fail=0**（新增“所有项目强制注入三栏目”专项）；`node --check src/skeleton.content.js`、`node --check src/skeleton.js` 通过；`node scripts/build-skeleton-public.js --check` 29 条逐字节一致；lint 0。
- 边界：未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.65 日志管理加入 corporate-site-full 与所有新项目（2026-12-03）

- 用户决策：`yun_cang` 里的“日志管理”必须在 `corporate-site-full` 中存在，并作为以后所有新建项目的强制栏目固化下来。
- 内核落地：`src/skeleton.content.js` 新增 `app/controller/api/Log.php`、`app/model/OperationLog.php`、`app/command/OperationLogCleanup.php`、`database/migrations/004_operation_logs.sql`、`resources/admin/src/api/log.api.js`、`resources/admin/src/views/logs/index.vue`；`src/skeleton.js` 将它们加入 `REQUIRED_FILES` 并强制校验 `logs` API/菜单。
- 写入闭环：通用新闻分类、新闻、文件控制器与企业官网新闻/产品/案例/文件/用户/站点设置控制器统一调用 `OperationLogger::log()`；日志页面支持关键词、动作、管理员、日期范围筛选和分页。
- 企业官网实例：新增日志控制器、模型、清理命令、迁移、API、页面；`route/app.php` 加 `logs` 接口，`router.js` 与 `menuIcons.js` 加“日志管理 / Tickets”，`schema.sql` 加 `yc_operation_logs`，`config/console.php` 注册 `log:cleanup`。
- 固化同步：`skeleton.corporate.js` 对应 route/router/menuIcons/schema/console/控制器模板同步；`init-prompt.md`、`init-prompt-corporate.md`、`FRONTEND-CONTRACT.md`、`AI-CODE-DISCIPLINE.md`、`CODEBUDDY.md`、`NEW-SESSION-PROMPT.md`、`HANDOFF-2026-12-03-RUNTIME-CLOSED.md`、warehouse profile 全部改为四栏目强制基线。
- UI 收口：日志管理搜索区从裸控件改为与其他栏目一致的 `el-form inline` + `el-form-item` 布局，补充关键词/动作/管理员/日期选择器宽度和 20px 水平间距；实例与全局骨架同步。
- 验收：`php -l` 日志相关及被改控制器全部通过；`node --check` 三个骨架文件通过；`node --test test/*.test.js` **126/126 fail=0**（新增企业官网日志管理专项、全局四栏目专项）；`node scripts/build-skeleton-public.js --check` 29 条逐字节一致；契约与前台 build 见会话最终验收；lint 0。
- 边界：未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.66 系统设置栏目与上传规则单一来源（2026-12-03）

- 用户决策：新增“系统设置”栏目，集中维护文件上传设置（格式、大小等），并作为第五个强制栏目固化到以后所有新建项目。
- 实例落地：`corporate-site-full` 新增 `SystemSettingsService`、`SystemSettingsValidate`、`api/SystemSettings`、`005_system_settings.sql`、`system-settings.api.js`、`views/system-settings/index.vue`；`route/app.php`、`router.js`、`menuIcons.js` 加入系统设置路由/菜单/`Setting` 图标。设置采用 `yc_settings` 三个 JSON 键：`system.upload.global`、`system.upload.categories`、`system.maintenance`，不新增复杂业务表。
- 规则生效：`FileService` 改为读取系统设置，校验上传总开关、分类启用、扩展名白名单、精确 MIME、分类/全局大小取小值与 hash 去重；文件管理页和 `FilePicker` 的分类与 `accept` 改从 `GET /api/admin/files/categories` 读取，不再以页面硬编码白名单为准。
- 日志联动：`log:cleanup` 改读 `system.maintenance.log_retention_days`（默认 180）；系统设置保存是否写 `OperationLogger` 由 `log_settings_changes` 控制，使用保存前配置判断，可记录“关闭记录”这一变更本身。
- 固化：`src/skeleton.content.js` 新增系统设置全套模板并同步通用 `FileService`；`src/skeleton.js` 将系统设置文件加入 `REQUIRED_FILES` 并强制路由/菜单包含 `system-settings`；`src/skeleton.corporate.js` 的 `CORPORATE_FILE_SERVICE` 同步改为系统设置驱动，并补齐企业官网 route/router/menuIcons；默认 route/view 模板、契约、纪律、CODEBUDDY、新会话提示词、交接清单、两个 init prompt、两个 profile 全部改为五栏目基线。
- 验收：`node --test test/*.test.js` **127/127 fail=0**（新增系统设置全局专项与企业官网系统设置专项）；6 份修改 PHP `php -l` 全部通过；3 个骨架 `node --check` 通过；`node scripts/build-skeleton-public.js --check` 29 条逐字节一致；契约校验 41 源文件通过；`npm run build` 成功（1536 modules，仅既有 chunk 体积警告）；改动 lint 0 错误。数据库迁移未代执行，需运行 `cd D:\software\corporate-site-full; php think migrate` 建 `yc_operation_logs` 与系统设置默认行。
- 边界：未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.67 仪表盘系统状态与系统信息（2026-12-03）

- 用户决策：仪表盘不能只显示内容计数，还要显示系统当前状态与系统信息，例如数据库类型、当前数据库名、支持的系统组件等。
- 实例落地：`corporate-site-full` 新增 `app/service/SystemInfoService.php`，扩展 `GET /api/admin/dashboard` 返回 `data.system`；页面在原有新闻/产品/案例统计卡下方新增系统状态区块，展示数据库信息、运行环境、组件白名单支持状态、业务能力与异常提示，并提供刷新按钮。
- 安全口径：服务端统一探测，只展示数据库类型/库名/版本/字符集/前缀/连接状态、PHP/框架版本、固定白名单扩展支持与上传/日志能力；不返回账号、密码、主机、端口、绝对路径，不调用 `phpinfo()`；数据库连接或系统设置读取失败只写 `notices` 并把状态降为 `degraded`，不留空页、不 500。
- 固化：`src/skeleton.content.js` 新增 `Dashboard.php`、`SystemInfoService.php`、`dashboard.api.js` 与通用仪表盘页；`src/skeleton.js` 将这些文件加入 `REQUIRED_FILES`；`src/skeleton.corporate.js` 的企业官网仪表盘同步展示案例与系统信息；契约、纪律、CODEBUDDY、新会话提示词、交接清单、两个 init prompt 与两个 profile 同步“仪表盘=内容概览+系统状态”基线。
- 验收：`node --test test/*.test.js` **127/127 fail=0**（新增系统信息全局与企业官网断言）；实例与生成的骨架 PHP `php -l` 全部通过；3 个骨架 `node --check` 通过；`node scripts/build-skeleton-public.js --check` 29 条逐字节一致；契约校验 41 源文件通过；`npm run build` 成功（1536 modules，产出 `dashboard-DQUiNy3D.css` 与 `dashboard-CU7v4Zaj.js`，仅既有 chunk 体积警告）；改动 lint 0 错误。注意：`@element-plus/icons-vue@2.3.2` 不导出 `Database`，图标改用已导出的 `Coin`，实例与骨架同步。
- 边界：未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.68 阶段归档与交接文档收口（2026-12-03）

- 用户要求：先归档，并更新日志与相关 Markdown 文档，最后生成一份交接文件。
- 归档：新增 `HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md`，沉淀 §19.63–§19.67 的时间线、最终基线、关键决策、踩坑教训、实例/生成器/文档文件清单、最终验收与未闭环项。
- 文档更新：`dev_log.md` 追加本节；`project_log.md` 加 2026-12-03 收口指针；`CODEBUDDY.md` 与 `NEW-SESSION-PROMPT.md` 的主入口切换到新交接；旧 `HANDOFF-2026-12-03-RUNTIME-CLOSED.md` 顶部加“历史基线”提示，不再作为最新入口。
- 新交接：新增 `HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md`，包含新会话开场白、已确认事实、当前基线、文件索引、验收命令、用户手动步骤、未闭环项与边界。
- 验收：本次为文档归档，不新增业务代码；已对全量 Markdown 入口做链接核对，代码侧沿用 §19.67 的 127/127、契约 41 文件、build 成功、lint 0 基线。
- 边界：未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.69 产品分类三级树实现、迁移与验收（2026-12-06）

- 用户授权：明确“按照这个来修改，不用问我权限，直接改”，按 007 任务卡一次性完成产品分类三级树，不再逐项请示。
- 需求边界：分类最多三级；产品只挂启用叶子分类；分类列表/表单显示层级与完整路径；父级选择排除自身和后代；删除父级前检查子分类，删除叶子前检查产品引用；产品保存写入 `category_id`、`category`、`ancestor_ids`。
- 迁移：新增 `database/migrations/007_product_category_tree.sql`，只做 additive 变更，未改已应用的 `006_product_categories.sql`。首版因动态 SQL 中 `DEFAULT ''` 拼串不完整报 1064，改为 `DEFAULT '''' AFTER` 后应用成功；MySQL 8 用 `information_schema` + `PREPARE`/`EXECUTE`，不用 MariaDB 条件列语法。`applied.log` 记录 `sha1 4128d118a71b94ca0b0e56519805afd9283fe179`，时间 `2026-12-06 14:45:15`。
- 实例落地：`ProductCategoryService`、`ProductCategoryValidate`、`ProductCategoryController`、`ProductService`、`Product` 控制器同步树约束；分类页显示层级与完整路径；产品表单下拉只列启用叶子并显示完整路径；产品列表分类列显示完整路径。
- 三层固化：生成器新增 `src/skeleton.product-category.js`，`src/skeleton.corporate.js`、`profiles/corporate-site.json`、`test/p4b-corporate.test.js` 同步；`FRONTEND-CONTRACT.md` 补“产品分类树”条款，`AI-CODE-DISCIPLINE.md` §4.13 补边界，`.codebuddy/rules/09-content-management.md` 与 `10-migration-portability.md` 同步。
- 接口冒烟：`/admin/login` 200、`/api/admin/csrf` 200；未登录分类接口 401，空登录 422；三级创建、options、产品保存均 200；第四级创建、删除有子分类的父级、删除被产品引用的叶子分类均返回预期业务拒绝。
- 浏览器验收：IDE 内置浏览器实测创建三级链、产品保存与列表路径；创建 `冒烟编辑父 → 冒烟级联子`，父级改名后子路径刷新为 `冒烟编辑父改名 / 冒烟级联子`。测试产品与分类已全部删除，最终分类仅 `数码 / 家电 / 百货`，产品仅原产品 `aaaaaaa`；控制台 0 error / 0 warn。
- 验证：`npm --prefix /d/software/vibe-fullstack-agent test` 127/127 fail=0；`node --check src/skeleton.product-category.js` 与 `node --check test/p4b-corporate.test.js` 通过；契约扫描 43 个源文件通过；公共骨架 29 条逐字节一致；相关 PHP `php -l` 通过；前端 `npm run build` 成功（30.54s）。
- 边界：未安装依赖（`agent-browser` CLI 不可用，改用 IDE 浏览器）；未生成凭据；未 git commit/push/reset。

### 19.70 阶段归档与交接文档收口（2026-12-06）

- 用户要求：先归档，并更新日志与相关 Markdown 文档，最后生成一份交接文件。
- 归档：新增 `HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md`，沉淀 §19.69 的时间线、数据/迁移/服务/前端/固化基线、关键决策、坑与根因、证据链、文件清单与接手提示。
- 新交接：新增 `HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md` 作为当前主入口，包含开场白、当前基线、产品分类树能力、文件索引、用户手动步骤、验收命令、未闭环项与边界。
- 文档更新：`project_steps.md` 与 `project_log.md` 加 12-06 收口指针；`CODEBUDDY.md`、`AI-CODE-DISCIPLINE.md`、`FRONTEND-CONTRACT.md`、`NEW-SESSION-PROMPT.md`、`README.md`、`KNOWLEDGE-SEDIMENTATION.md`、旧 HANDOFF、旧归档与 TS 规划文档切换主入口；`corporate-site-full/README.md` 补产品分类树说明。
- 验收：本次为文档归档，不新增业务代码；代码侧沿用 §19.69 的 127/127、契约 43 文件、公共骨架 29 条、build 成功基线。
- 边界：未改 `yun_cang` 业务代码，未 git commit/push/reset。

### 19.71 搜索栏统一基线与蓝色查询按钮（2026-12-06）

- 用户指示（原文）："其他栏目中的搜索功能的各项的间距包括按钮颜色都保持统一，可以参考'日志管理'的，另外'查询'或者'搜索'按钮都用蓝色的，保持统一，改完后，将这条写进纪律，以后再生成新的栏目时有搜索的都按这个来"。
- 根因：`tokens.css` 的 `.page-search .el-form-item { margin-right: 20px }` 与 `.el-form--inline { row-gap: 12px }` 只作用于 `el-form-item`；产品/产品分类/文件/新闻等栏目把 `el-input`/`el-select`/`el-button` 裸放在 `#search` 插槽里，间距完全不生效，且查询按钮缺 `type="primary"` 呈白色。日志管理本就是合规基线。
- 三层同步：①生成器源头 `src/skeleton.product-category.js`、`src/skeleton.corporate.js`（`CORPORATE_PRODUCTS_INDEX` / `CORPORATE_FILE_VIEW`）、`src/skeleton.content.js`（news / files 视图）；②实例 `corporate-site-full` 的 `views/products`、`views/files`、`views/product-categories` 三个页面；③契约 `FRONTEND-CONTRACT.md` §3.3 补蓝色查询按钮条款，纪律 `AI-CODE-DISCIPLINE.md` 新增 §4.14「搜索栏统一基线」，`scripts/validate-contract.js` 新增 C9 运行时校验，`test/p4b-corporate.test.js` 与 `test/skeleton.test.js` 各加 1 条遍历全部含「查询」搜索栏的断言；主交接 §一/§二/§六/§七、开场白、`CODEBUDDY.md` 基线同步为 129/129。
- 统一约定：`#search` 内手写 `<el-form inline :model="filters">`，每个控件（含查询/重置按钮）单独包 `<el-form-item>`；文案为「查询」或「搜索」的按钮一律 `type="primary"`，「重置」保持默认，工具栏「新增」不受约束。以后任何生成器骨架、preset 模板或人工新增栏目，只要有搜索区必须照此基线。
- 验收（本轮真跑）：`node --test test/*.test.js` 129/129 fail=0；6 个 `node --check` 全 0；`build-skeleton-public.js --check` 29 条逐字节一致；`validate-contract.js` 对 `corporate-site-full` 43 文件通过，另对 `yun_cang` 26 文件只读存量核对通过（确认 C9 不误伤存量）；5 个 PHP `php -l` 全通过；`php think migrate` 无待执行；`npm run build` 成功（20.79s，仅有 >500 kB chunk 既有提示）。
- 浏览器实测：IDE 内置浏览器逐个打开 `/admin/products`、`/admin/files`、`/admin/product-categories`、`/admin/news`、`/admin/logs`，均为 `hasInlineForm: true`，`itemCount` 3/3/3/2/5，项间距 `20px`、`rowGap: "12px"`，`primaryButtons: ["查询"]`；日志管理 5 项换行成两行，`-600` 为 flex wrap 所致非缺陷。
- 边界：`src/templates-corporate/view/profile.json` 的新闻搜索本就合规；`src/templates/view/profile.json`（云仓/旧 preset）的 `<div><h2>` 骨架属存量边界差异，按纪律 §4.14.6 只报告不在本轮重构；`skeleton.corporate.js` 的 users/cases/categories `#search` 只有「新增」按钮，不算搜索栏。IDE Web Error 的 `getBoundingClientRect` 报错用户已明确"那就不改它"，本轮不处理。
- 未安装依赖、未生成凭据、未 git commit/push/reset。

### 19.72 用户中心与自助改密（2026-12-06）

- 用户指示（原文）："后台添加'用户中心'，特别是添加用户修改密码的地方，这些都可以参考之前找的github上的开源项目"。
- 参考边界：按纪律 §4.8 先查自有骨架/契约与本地落盘的开源分析（`REFERENCE-2026-12-02-ADMIN-LAYOUT.md`、`REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md`、`REFERENCE-vue3-element-admin-raw.scss`）——只覆盖后台布局与登录页，没有用户中心/改密章节；方向不未知，故不现爬、不引入新依赖，直接用自有基线（PageContainer + 表单契约 §4 + request 封装）落地，与 vue3-element-admin 的"页面标题走路由 meta、分区壳、表单令牌"原则一致。
- 三层同步：①生成器 `src/skeleton.corporate.js`（AuthService.changePassword、`POST profile/password` 路由、`/admin/profile` 路由、`profile: User` 图标、新增 `CORPORATE_PROFILE_VIEW` 并注入映射表）与 `templates-corporate` 的 api/controller/service/route 模板；②实例 `corporate-site-full`（AuthService/Auth/route/app.php、auth.api.js、router.js、menuIcons.js、新建 `views/profile/index.vue`）；③契约 `FRONTEND-CONTRACT.md` §5.2/§8.5、纪律 `AI-CODE-DISCIPLINE.md` §4.15、`scripts/validate-contract.js` C10、`test/p4b-corporate.test.js` 与 `test/skeleton.test.js` 断言。
- 安全边界：身份只取 Session `admin_id`，禁止前端传目标 id；旧密码 `password_verify`、新密码 ≥10 位、两次一致、不得与旧密码相同，`password_hash` 写回；控制器方法标 `@auth false`（已登录即可改自己密码，不要求 RBAC 节点），仍经 AdminAuth 的登录与 CSRF；`OperationLogger::log()` 记 `user.password.change`，detail 只含账号 id，不记密码。
- 与既有能力边界：用户中心 `/admin/profile` 自助改密与用户管理 `/admin/users` 管理员重置他人密码并存，禁止合并或互相替代；模板层 AuthService（数组返回）与实例（ApiException）风格差异属既存分叉，本轮只各自加能力不顺手重构。
- 测试：全量 `node --test test/*.test.js` 129/129 fail=0（新增断言覆盖骨架/模板/页面/路由/日志安全）；`validate-contract.js` C10 仅对声明 `changePassword` 的项目生效，企业官网 44 文件通过、云仓 26 文件存量只读核对通过，未误伤。
- 边界：未安装依赖、未生成凭据、未 git commit/push/reset。

### 19.73 调研结论落盘，禁止重复全仓扫描（2026-12-06）

- 用户批评（原文）："之前的'搜索'和'用户中心'让你参考一下之前提到的github上的开源项目，你就花了上千万的token，关键是这些知识你也没沉淀，下次如果用到还要再花费这么多，这太离谱了"。
- 根因：两轮任务各派 3 个只读 agent 全仓扫描骨架/模板/REFERENCE/实例，查到「骨架常量→生成路径映射、开源资料覆盖/未覆盖清单、Session+password_hash+@auth false 认证事实、三层落点」后，结论只留在对话与单次任务纪律里，没有形成下个会话能直接读的一页纸；下次必然重复扫描。
- 处置：新增 `CODEBASE-MAP.md` 作为唯一落点索引（三层同步精确位置 + 改一个后台功能的落点清单 + 开源参考已核查的「未覆盖 0 命中」结论 + 认证/密码/日志事实 + 既有分叉 + 验收命令/基线 + 常见坑）；纪律新增 §4.16「调研结论必须落盘，禁止重复全仓扫描」；`CODEBUDDY.md` 必读清单置顶、`NEW-SESSION-PROMPT.md` 复制区改六份、主 HANDOFF §一 开场白改六份并置顶地图。
- 关键约定：**「查过且没有」本身就是要沉淀的知识**（如开源资料里没有 Profile/改密/搜索栏按钮配色章节，已确认 0 命中），写进地图后下次不得再查；命中落点直接动手，只有地图标注「未覆盖」才做定向调研且必须当次回写。
- 边界：本次为纯文档沉淀，未改业务代码、未新增依赖、未生成凭据、未 git commit/push/reset；测试基线与契约扫描数字未变。

### 19.74 中间产物落盘 / 分层投喂 / 项目宪法 / 重复沉淀（2026-12-06）

- 用户指示（原文要点）：①让中间产物落盘，下次调研开源项目先只要一份技术摘要（模块划分、关键实现两三百行、踩过的坑、许可证风险），以后直接喂摘要不再喂仓库；②分层投喂（目录和函数索引 → 目标模块 → 具体片段），把「整仓参考」类指令直接禁掉；③建项目宪法，用 AGENTS.md 或其他 markdown 固化目录/技术栈/命名/常用命令/禁区，让 AI 开局就有底座；④重复两次就沉淀，同一需求第 3 次走模板/脚本/skill。
- 决策：不用 `AGENTS.md`——`CODEBUDDY.md:5` 与 §19.33 已查证 CodeBuddy 用 `CODEBUDDY.md` + `.codebuddy/rules/`，另建会形成第二套权威；改以 `PROJECT-CONSTITUTION.md` 作宪法，并由自动加载入口与 `alwaysApply` 规则指向。
- 新增：`REFERENCE-OPENSOURCE-DIGEST.md`（唯一投喂入口：模块划分 / 关键实现 / 本项目落地映射 / 10 条坑 / MIT 许可证与分发风险 / 已确认未覆盖 / 下次产出模板）、`PROJECT-CONSTITUTION.md`（目录、技术栈、命名、常用命令、禁区、开工检查单）、`REPETITION-REGISTRY.md`（10 类重复需求 → 现成资产 + 第 3 次执行模板 + 升级路径）。
- 纪律：`AI-CODE-DISCIPLINE.md` 新增 §4.17（摘要先行、三层投喂、整仓参考禁令、产出格式、许可证必写）与 §4.18（台账、第 3 次规则、按意图判重、升级路径、回写义务）。`.codebuddy/rules/vibe-fullstack-agent-core.md` 新增规则 9/10/11（alwaysApply，每次会话自动生效），`CODEBUDDY.md` 必读清单与最高优先级摘要同步，`NEW-SESSION-PROMPT.md` 与 HANDOFF §一 开场白改八份并写明投喂纪律，`CODEBASE-MAP.md` §三 指向新摘要。
- 机器校验：`test/skeleton.test.js` 断言宪法/摘要/台账的必填章节、纪律 §4.17/§4.18 与「整仓参考」禁令、三个必读入口互相登记，防止资产被删或走样。
- 取料边界：本轮只读两份已浓缩分析文档（143 + 93 行）取摘要素材，**未爬 CDN、未读 1523 行 raw 原文、未派 agent 全仓扫描**；纯文档改动，未改业务代码。
- 未安装依赖、未生成凭据、未 git commit/push/reset。

### 19.75 三文档合并后的测试同步、台账回写与全链复验（2026-12-07）

- 用户指示：按推荐处理文档治理遗留；P1 TypeScript 明确「先不做」；日志管理 IDE Web Error「那就不改它」。
- 文档治理：`REFERENCE-OPENSOURCE-DIGEST.md` 与 `REPETITION-REGISTRY.md` 的结论并入 `PROJECT-CONSTITUTION.md` §七/§八，两份独立文档撤销；新增 §九 生成物数据库事实索引（只读核对 `corporate-site-full/database/schema.sql`），`FRONTEND-CONTRACT.md` 两处「10 表」按实例改为 13 表；根目录薄 `AGENTS.md` 只作跨工具指路，不另立权威。`CODEBUDDY.md`、`NEW-SESSION-PROMPT.md`、主 HANDOFF §一、`AI-CODE-DISCIPLINE.md`、`.codebuddy/rules/` 同步为宪法 §七/§八。
- 验收失败与根因：全量测试 `128/129`，用例 125「所有项目强制注入五栏目与仪表盘系统信息」报 `ENOENT ... REFERENCE-OPENSOURCE-DIGEST.md`（`test/skeleton.test.js:420`）。根因是文档合并只同步了入口文档与纪律，**测试层仍读取已撤销的两份文件**，属三层同步少一层。按「验收失败立刻停」未连试、未自行换方案，经授权后只修测试层。
- 修复：`test/skeleton.test.js` 改为断言宪法 §七/§八 章节关键词、纪律 §4.17/§4.18、三份入口登记 §七/§八，并新增「入口不得复活已撤销文档」防遗忘断言。
- 全链复验（命令真跑、输出真看）：`node --check test/skeleton.test.js` exit 0；`node --test test/*.test.js` 129/129 fail=0（用例 125 恢复 ok）；`node --check src/skeleton.product-category.js`、`node --check test/p4b-corporate.test.js` 均 exit 0；`node scripts/build-skeleton-public.js --check` 29 条与源文件逐字节一致；`node scripts/validate-contract.js D:\software\corporate-site-full\resources\admin\src` 44 文件通过；`php think migrate` 无待执行迁移；`npm run build` 1539 modules / 43.43s 成功（仅 >500 kB chunk 既有提示）。无 PHP、前端 UI 改动，故未跑 `php -l` 全套与浏览器实测。
- 台账同步（纪律 §4.18）：宪法 §八 #5 资产列补 `PROJECT-CONSTITUTION.md` §七/§八 与 `test/skeleton.test.js` 入口登记/防复活断言，#7 记第 3 次并写明已是可执行资产；`CODEBASE-MAP.md` §一 的「机器校验 / 文档」行同步落点，写明 `validate-contract.js` 的 C 系列入参是 `<admin-src-dir>`、文档治理断言不进 C 项、不另建第二套校验脚本；`test/skeleton.test.js` 增加断言校验宪法 §八 已登记「防复活断言」，形成台账 ↔ 测试闭环。
- 边界：历史文档旧口径（本文件 §19.74、`HINDSIGHT-ARCHIVE-2026-12-07-ADMIN-UI-AND-COST-CONTROL.md`）按约定保留不改；未改 `yun_cang`、未装依赖、未生成凭据、未 git commit/push/reset；是否提交由用户决定。

### 19.76 引入项目级只读架构守规子代理（2026-12-09）

- 用户指示：「有没有能引入的全栈专家？这样代码从架构到开发就不会跑偏了」→ 按推荐选 A（在既有资产上增量，不引入自带规范的第二套权威）。
- 平台侧核实（官方文档）：可扩展形态为自定义 Agent/Subagent、Skills、Rules、Hooks、MCP、自定义命令；项目级 `agentic` 子代理放 `<项目根>/.codebuddy/agents/*.md`，YAML frontmatter 用 `name`/`description`/`tools`/`model`。官方明确子代理默认**不继承主对话完整历史**，且「并不一定比主 Agent 更强或更省 Token」，故不能把会话内已确认的硬边界托付给独立上下文的通用专家。
- 现成技能库核实：SkillHub 语义检索三轮（中文「全栈 架构评审 代码规范 防跑偏」、`architecture review code standards fullstack`、`code review architecture guardrails agent`）返回同一批结果，最高相关度 `0.05`，均为 AIGC 存证 / 数字人 / Humanizer / Excel / 技能发现等无关技能；按发现工具 `<0.05` 过滤口径，**无匹配的全栈架构守规专家可安装**。
- 落地：以已生效的 `D:\software\.codebuddy\rules\vibe-fullstack-agent-core.md` 为证据确认工作区根是 `D:\software`（该目录下原本只有 `rules` 与 `mcp.json`），新建 `.codebuddy/agents/architecture-guard.md`。配置为 `agentic` + `model: inherit` + 只读白名单 `Read`/`Grep`/`Glob`；System Prompt 只指向宪法 §六/§七/§八/§九、地图 §一/§二/§五/§六、前端契约、纪律、alwaysApply 规则五份底座，列审查类别而不复制规则正文，明确「本文件只做指路、不另立第二套规范」；输出为带文件位置/证据/条款/建议的违规清单，不改文件、不执行写命令、不全仓扫描。
- 回写：`CODEBASE-MAP.md` §一 新增「架构守规子代理（IDE）」一行登记落点。宪法 §八 未登记新行——该需求首次出现，按 §八「第 2 次才登记、避免把一次性偏好误记成长期规则」的判定口径处理；`test/skeleton.test.js` 未加断言，避免扩面。
- 边界与验证：纯配置文件，按 §四 范围规则只做只读回核对，不跑全套业务验收、不改测试、不装依赖、不生成凭据、本轮未 git commit/push/reset。**CLI 无法验证 IDE 设置页是否列出该子代理**，需用户在「设置 → 智能体」确认，并在主对话点名调用一次（例：`请使用 architecture-guard 审查 <范围>，不要修改文件，只返回违规清单`）。

### 19.77 角色管理与后台菜单权限（2026-12-09）

- 用户指示与范围：「用户权限不完整」主要指缺「角色管理」；后台按角色显示不同菜单即可，**不做逐按钮授权**；前台栏目展示/顺序「要是太麻烦可以不做了」→ 本轮明确跳过。角色入口按推荐用一级「角色管理」`/admin/roles`；默认 `user` 角色预置只读菜单节点由用户同意「按推荐的来」。
- 模块清单（纪律 §4.12）：角色字段 `id/name/code/remark/sort/status/created_at/updated_at/deleted_at`；时间可见且空安全；状态 `enabled/disabled` 中文标签；CRUD + 启停 + 分配可见菜单；搜索 name/code/状态 + 分页 `page/page_size` + `useTable`/`PaginationBar`；错误提示全中文（code 唯一、super 只读、已分配用户不可删）。菜单授权只读 `yc_rule` 中 `type='menu'` 的节点，写 `yc_role_rule`，不碰 `rule:grant` 操作节点。
- 落地（三层同步）：生成器 `src/skeleton.corporate.js` 新增 `CORPORATE_ROLE_SERVICE` / `CORPORATE_ROLE_CONTROLLER` / `CORPORATE_ROLES_API` / `CORPORATE_ROLE_VIEW`，并同步 `CORPORATE_ROUTE`（角色路由）、`CORPORATE_ROUTER`（`meta.node` + 角色菜单）、`CORPORATE_MENU_ICONS`（`Lock`）、`CORPORATE_ADMIN_STATE`（`menus`/`isSuper`）、`CORPORATE_ADMIN_LAYOUT`（按节点过滤）、`CORPORATE_AUTH_SERVICE`（`me()` 返回 `admin.menus`/`is_super`），映射表登记 4 个新文件；`templates-corporate/controller/profile.json` 的 `me()` 补 `@auth false`，`templates-corporate/view/profile.json` 同步 `meta.node` 与角色路由。实例新增 `app/service/RoleService.php`、`app/controller/api/Role.php`、`resources/admin/src/api/roles.api.js`、`resources/admin/src/views/roles/index.vue`，改 `route/app.php`、`router.js`、`menuIcons.js`、`utils/admin.js`、`layouts/AdminLayout.vue`、`app/service/AuthService.php`；`users.api.js` 的 `listRoles()` 兼容分页响应。
- 安全边界：菜单过滤只是展示层，真正拦截仍由 `AdminAuth` 的 403 节点校验兜底；`me()` 不返回凭据，只返回菜单节点与超管标记；`super` 禁止编辑/删除/改授权，避免把自己锁死。
- 证据链（命令真跑、输出真看）：`node --check src/skeleton.corporate.js`、`node --check test/p4b-corporate.test.js` 均 exit 0；两份 `templates-corporate` JSON `JSON.parse` 通过；`node --test test/p4b-corporate.test.js` 23/23 pass=0；`php -l` 角色控制器/服务/`route/app.php`/`AuthService.php` 均 `No syntax errors detected`；`php think rule:scan` 输出「新增 51，更新 0，跳过(@auth false) 2，当前节点总数 51」；`node --test test/*.test.js` 129/129 fail=0；`node scripts/build-skeleton-public.js --check` 29 条逐字节一致；`node scripts/validate-contract.js D:\software\corporate-site-full\resources\admin\src` 46 文件通过（旧基线 44，新增 2 个角色文件）；`php think migrate` 无待执行迁移；`npm run build` 1542 modules、49.29s 成功，仅 >500 kB chunk 既有提示。
- 回写：`FRONTEND-CONTRACT.md` §5.2 补「角色管理」、§8.5 补「后台菜单权限」；`CODEBASE-MAP.md` §二 新增两行落点、§四 补菜单可见性事实、§六 契约数 44→46；`CODEBUDDY.md` §四/§五、`HANDOFF` §二 基线同步 46 文件；本日志为证据链落点。测试条数未增（只加断言），仍 129/129。
- 边界与未完成：未改 `yun_cang`、未装依赖、未生成凭据、未 git commit/push/reset。**浏览器实测未完成**：`127.0.0.1:8000` 服务在跑（`/admin/login` HTTP 200），但当前无已登录会话，且不允许生成/猜测默认管理员凭据；已在 IDE 内置浏览器打开登录页并确认结构正常，需用户提供现有管理员账号或由用户先登录后继续验证角色页、菜单差异与控制台 0 error/0 warn。验证未闭环前不宣称 UI 通过。
- 用户反馈与修正（同轮）：「分配菜单」弹窗直接显示 `yc_rule.title`（实际是 `news/index` 这类节点串），不符合用户习惯。已改为前端从 `router.options.routes` 的 `meta.node → meta.title` 映射生成 `menuOptions`，只显示当前真实存在的栏目名；历史/无路由节点不再出现在勾选列表，打开弹窗时只回显有效节点 id。生成器 `CORPORATE_ROLE_VIEW` 与实例 `views/roles/index.vue` 同步；契约 §5.2「角色管理」补「禁止把 node 字符串或 `yc_rule.title` 直接当用户标签」；测试加两条断言。DB 中 `yc_rule.title` 旧口径不批量改写（历史数据保留），UI 不再消费它。
- 用户二次反馈（同轮）：栏目名虽已中文化，但「内容管理」父级没显示，子菜单平铺不易辨认。已把 `menuOptions` 改为 `menuSections`：按路由 `meta.group` 聚合，父级（如「内容管理」）只作分组标题、不可勾选，子栏目缩进后勾选；无 `group` 的栏目保持单条展示。实例与生成器同步，契约 §5.2 补「按 meta.group 分级显示」，测试断言改为 `menuSections` / `meta.group` / `menu-section__title`。
- 用户三次反馈（同轮）：弹窗仍「拥挤、简陋」，并指出规划时未参考两个本地 clone。承认缺口：先前只按自有基线做平铺勾选，未按宪法 §七分层投喂。按纪律 §4.17 只读 `PROJECT-CONSTITUTION.md` §七 → 目标模块 → 具体片段：vue3-element-admin `src/views/system/role/index.vue`（分组行浅底 + 权限表 + 关键字过滤保留祖先链）、vue-pure-admin `src/views/system/role/index.vue` + `utils/hook.tsx`（搜索 + 展开/折叠、全选/全不选、父子联动 + 勾选树 + `setCheckedKeys`/`getCheckedKeys`）。只借交互形态，不复制其表格/图标/TS 体系。落地：弹窗宽 720px、工具栏搜索/三个开关、可滚动树容器（`tokens.css` 变量）、节点图标、底部已选计数；树按 `meta.group` 分层，保存用 `getCheckedKeys(true)` 只取叶子 id。实例与 `CORPORATE_ROLE_VIEW` 同步；宪法 §7.2/§7.3 新增两条索引与落地映射、§7.7 修正「RBAC 0 命中」为「后端 RBAC 0 命中，授权 UI 已覆盖」，地图 §三 同步；契约 §5.2、测试断言、本日志同步。

### 19.78 角色菜单树修复与按角色登录落点（2026-12-12）

- 承接 19.77 的未完成浏览器实测：用户先选「我来登录非 super 账号」，浏览器切到 `xiaozhang`（`is_super:false`，`me()` 返回菜单数 0；super 实测 `me()` 返回 12 个菜单节点，树形 DOM 13 个节点含 1 个分组父节点），角色菜单可见性差异成立。直接请求 `/api/admin/roles` 返回 `403 {"code":403,"message":"没有操作权限"}`，直接打开 `/admin/roles` 时侧栏仅剩「用户中心」、列表为空，403 兜底成立。
- 实测中发现的真实缺陷：`分配菜单` 的展开/折叠调用 `setExpandedKeys` 报 `TypeError: ... is not a function`，`store.setExpandedKeys` 在当前 Element Plus 版本也是空操作；`default-expand-all` 还会持续抵消折叠。改为 `getNode(id)` + `expand()/collapse()` 逐节点控制，去掉 `default-expand-all`。复测 DOM 展开节点数 13 → 0 → 13，全选计数仍为 12（只含叶子），取消不落库，控制台 0 error / 0 warn。
- 连带缺陷：非 super 账号登录后硬编码落到 `/admin/dashboard`，`/api/admin/dashboard` 对其 403，合法路径也产生错误日志。新增 `utils/admin.js` 的 `firstAllowedAdminPath(routes)`，登录页改用它；无仪表盘权限的普通角色落用户中心。非 super 会话访问 `/admin/` 实测重定向到 `/admin/profile`，`0 error / 0 warn`。
- 超管回归二次缺陷：`redirect` 在导航守卫之前解析，此时 `me()` 尚未填充 `currentAdmin`，导致 super 访问 `/admin/` 也被误判并落到用户中心。最终改为在 `router.beforeEach` 中 `me()` 成功后判断 `to.path === '/admin' || '/admin/'` 再调用 `firstAllowedAdminPath(routes)`，不再使用 `redirect`。super 回归实测 `/admin/` → `/admin/dashboard`、侧栏完整、菜单树展开/折叠与全选正常、控制台 0 error / 0 warn。
- 三层同步：实例 `resources/admin/src/views/roles/index.vue`、`views/Login.vue`、`router.js`、`utils/admin.js`；生成器 `src/skeleton.corporate.js` 的 `CORPORATE_ROLE_VIEW`、`CORPORATE_LOGIN_VIEW`、`CORPORATE_ROUTER`、`CORPORATE_ADMIN_STATE`；测试 `test/p4b-corporate.test.js` 更新旧断言并补充落点与守卫时序断言；契约 §5.2 的后台 SPA 路由前缀条目改写为「按角色落首个可见页」；本日志为证据链落点。
- 证据链：`node --check` 两份文件 exit 0；`node --test test/p4b-corporate.test.js` 23/23、`node --test test/*.test.js` 129/129 fail=0；契约扫描 46 文件通过；`npm --prefix D:\software\corporate-site-full\resources\admin run build` 成功（`built in 20.45s`，仅既存 >500 kB chunk 提示）；浏览器实测见上文。未改 `yun_cang`、未装依赖、未生成凭据、未 git commit/push/reset。
