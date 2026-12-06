# 复盘归档：企业官网运行期缺陷闭环与文档收尾（2026-12-03）

**日期**：2026-12-03
**性质**：复盘层归档（只读；回答"为什么这么定、踩了什么坑、证据在哪"）。
**范围**：`vibe-fullstack-agent`（`corporate-site` preset 源头）与 `D:\software\corporate-site-full`（真实生成实例）。
**前置基线**：[HANDOFF-2026-12-03-CORPORATE-COMPLETE.md](HANDOFF-2026-12-03-CORPORATE-COMPLETE.md)（企业官网 preset 补全闭环）。
**流水**：[dev_log.md](dev_log.md) §19.38；**进度**：[project_steps.md](project_steps.md)。

> 一句话结论：这一天把企业官网从"能生成"推进到"能跑通"，所有运行期错位都回到生成器源头、实例、文档/测试三层；并把下一道防线"生成后跨文件自检"列入计划，而不是继续靠人工记忆。

---

## 一、时间线与成果

| 阶段 | 触发 | 交付 |
|---|---|---|
| 建库与授权排障 | 用户按 README 建库后 `SHOW TABLES` 报 `ERROR 1049`；随后遇到 1044/旧认证插件问题 | 明确 `CREATE DATABASE`、导入 `schema.sql`、`GRANT ALL PRIVILEGES`、MySQL 8.4 `caching_sha2_password` 步骤；修 README |
| 软删除字段对齐 | 首页 500：`Unknown column 'yc_settings.deleted_at'` | `database/schema.sql` 6 表统一补 `deleted_at`；`SettingService` 字段改为 `setting_key`/`setting_value`；骨架固化 + 测试断言 |
| 首页空白页与类冲突 | HTTP 200 但响应体为空；随后 `Cannot declare class app\controller\News` | 控制器 `view()` 路径与落盘 `view/*.html` 对齐；传参变量对齐模板；同名模型导入统一加 `as XxxModel`；13 个控制器从模板重渲染 |
| 模板源码直出 | HTTP 200 但页面显示 `{extend}`、`{$var}` 原文 | 确认 `think-template` 是独立 `Template` 类而非 `view.type` 驱动；新增 `PublicView::fetch()` 封装 `think\Template` + `ob_start()`；6 个公开控制器改用 `response(PublicView::fetch())` |
| 三项遗留收口 | 用户授权"一起修掉" | `README.md`、`.env.example`、`composer.json` 全部固化进 `skeleton.corporate.js`；`admin:create` 改 `admin:bootstrap`；`[DATABASE]` 改扁平 `DB_*`；声明 `topthink/think-template` |
| 防复发规划 | 用户问"以后新建项目怎么避免这种错位" | 将"生成后跨文件自检脚本"列入当前主交接 P1 #5，覆盖 env/schema/service/controller/composer/README |
| 归档收尾 | 用户要求"归档、更新日志、更新相关文档、生成交接文件" | 本文 + `dev_log.md` §19.38 + `project_steps.md` + 相关文档导航切换 + 新交接文件 |

---

## 二、关键决策与为什么

1. **软删除契约由 schema 保证，不靠事后 ALTER**
   `BaseModel` 全局 `use SoftDelete` 且 `$deleteTime = 'deleted_at'`。只要模型继承它，表就必须有该列。修法选择固化 `database/schema.sql`（6 表全部含 `deleted_at`），而不是让用户每次建库后手工补列。

2. **数据库配置只认扁平 `DB_*`**
   `config/database.php` 使用 `env('DB_HOST')`、`env('DB_NAME')` 等扁平变量；`.env.example` 写 `[DATABASE]` 段式键在 ThinkPHP 8 里不生效。统一改为 `DB_TYPE/DB_HOST/DB_NAME/DB_USER/DB_PASSWORD/DB_PORT/DB_CHARSET`，避免"看起来配了、实际没读"。

3. **`think-template` 不是 `view.type` 驱动**
   实测把 `config/view.php` 改成 `type=Think` 报 `Driver [Think] not supported`。`think\Template` 是独立引擎类。最终方案：新增 `app/service/PublicView::fetch()`，用 `new \think\Template([...])` + `ob_start()` 捕获输出，控制器返回 `response(PublicView::fetch(...))`；`view.php` 保持 `php` 驱动供其他 `view()` 使用。

4. **模板路径/变量与落盘文件一一对应**
   空白页不是模板引擎问题，而是 `view('index')`、`view('news_list')` 与落盘 `home/index`、`news/index` 不一致。控制器模板统一改为 `home/index`、`news/index`、`news/detail`、`product/index`、`product/detail`、`case/index`、`case/detail`、`page/about`、`page/contact`，传参名同步为 `latestNews`、`featuredProducts`、`featuredCases`、`list`、`categories`、`categoryId`、`news`、`category`、`product`、`case`。

5. **同名模型导入统一加别名**
   `use app\model\News;` 与 `class News` 同文件会触发 `Cannot declare class`。控制器/API 控制器中所有同名模型导入改为 `as NewsModel`、`as ProductModel`、`as NewsCategoryModel`，调用点同步替换。

6. **README 命令必须与骨架命令一致**
   README 原写 `admin:create`，实际骨架只注册 `admin:bootstrap`。命令名写错会让用户以为初始化失败。固化 README 时同步补建库、授权、PublicView/think-template 说明。

7. **下一道防线写进计划，不立即实现**
   本次错误都是跨文件契约错位：schema ↔ model、env ↔ config、controller ↔ view、composer ↔ runtime、README ↔ command。用户明确要求写入计划后，没有擅自开工；列为 P1 #5，执行需用户点名。

---

## 三、踩过的坑与根因

| 坑 | 根因 | 教训 |
|---|---|---|
| `ERROR 1049 (42000): Unknown database 'corporate_site'` | 库未创建；README 没有完整建库步骤 | 项目 README 必须写清建库、导入、授权三步，不能假设用户会补 |
| `Plugin 'mysql_native_password' is not loaded` | MySQL 8.4 默认不加载旧插件；授权语句与认证插件不匹配 | README 改用 `caching_sha2_password` 路径，不照抄 MySQL 5.7 经验 |
| `SQLSTATE[42S22]: Unknown column 'yc_settings.deleted_at'` | `BaseModel` 全局 SoftDelete，schema 缺列 | 先读模型基类契约，再定 schema；新增表一律带 `deleted_at` |
| 首页 HTTP 200 但响应体长度 0 | 控制器 `view()` 名与落盘模板路径不一致 | 控制器模板与 view 文件清单必须同一来源校验 |
| `Cannot declare class app\controller\News` | `use app\model\News;` 与 `class News` 同名 | 同名导入一律加业务别名，禁止裸导入 |
| 首页显示 `{extend}`、`{$var}` 原文 | PHP view 驱动不解析 Think 标签 | 模板引擎能力按类而非配置名判断；`think-template` 用 `PublicView` 独立实例化 |
| `Driver [Think] not supported` | 误以为 `think-template` 是 `view.type` 驱动 | 先做最小验证再改配置；错了要回退，不连续试错 |
| `skeleton.corporate.js` 语法错误 `Unexpected identifier '$'` | README 模板字符串结尾误写成转义反引号 | 大段模板字符串写入后必须 `node --check` |
| `.env.example` 段式变量无效 | 代码读 `env('DB_*')`，模板写 `[DATABASE]` | 配置读取方式与示例变量必须来自同一处代码 |
| `composer.json` 缺 `topthink/think-template` | 实例手动装了，骨架没声明 | "实例能跑"不等于"新项目能跑"，依赖必须回写骨架 |
| PowerShell 反引号命令解析失败 | 直接在命令里拼 MySQL 表名反引号 | PowerShell 查询用 `Select-String` 简化，不裸拼反引号 |
| 全量测试偶发 `[safe-delete] ETIMEDOUT` | IDE trash 工具超时，非代码断言失败 | 与改动无关；专属测试通过即继续，后续全量恢复通过 |

---

## 四、最终基线（收尾实测）

| 验证 | 结果 |
|---|---|
| `node --test test/*.test.js` | **110/110 通过，fail=0**（2026-12-03 复核） |
| `corporate-site-full` 公开页 | `/`、`/news`、`/products`、`/cases`、`/about`、`/contact` 全部 HTTP 200、含 `<!DOCTYPE>`、无残留 `{extend}` 标签 |
| `database/schema.sql` | 6 表全部含 `deleted_at`；骨架固化，测试断言覆盖 |
| `SettingService` | 使用 `setting_key` / `setting_value`，测试断言覆盖 |
| 控制器 | 13 个控制器从模板重渲染；公开站使用 `PublicView::fetch()`；测试断言覆盖 view 路径、变量、模型别名 |
| `.env.example` | 扁平 `DB_*` 变量，测试断言覆盖 |
| `README.md` | `php think admin:bootstrap`；建库/授权/PublicView 说明齐全，测试断言覆盖 |
| `composer.json` | 含 `"topthink/think-template": "^3.0"`，测试断言覆盖 |
| Git | 所有改动未 commit/push；是否提交由用户决定 |

---

## 五、文件清单

**工具仓库 `vibe-fullstack-agent`**
- `src/skeleton.corporate.js`：固化 `database/schema.sql`、`.env.example`、`README.md`、`composer.json`；修复模板字符串语法错误。
- `src/templates-corporate/controller/controller.tpl`：控制器基类改为绝对路径 `\app\{{parent}}`。
- `src/templates-corporate/controller/profile.json`：公开控制器路径/传参/模型别名/PublicView 全部固化。
- `src/templates-corporate/service/profile.json`：`SettingService` 字段对齐 schema；新增 `PublicView` 服务模板。
- `test/p4b-corporate.test.js`：新增 schema、service、controller、env、README、composer 等断言，测试从 107 增至 110。
- `dev_log.md` §19.38、`project_steps.md`：流水与进度同步。
- 本文 + 新主交接 `HANDOFF-2026-12-03-RUNTIME-CLOSED.md`：复盘与接续层。

**生成实例 `corporate-site-full`**
- `database/schema.sql`：6 表补 `deleted_at`。
- `.env.example`：扁平 `DB_*`。
- `README.md`：命令、建库、授权、模板引擎说明。
- `composer.json`：声明 `topthink/think-template`。
- `app/service/PublicView.php`：新增；封装 `think\Template`。
- `app/controller/*.php`、`app/controller/api/*.php`：13 个控制器重渲染，修路径/变量/别名。
- `config/view.php`：保持 `php` 驱动并说明 PublicView 独立渲染。

---

## 六、未闭环

| # | 事项 | 归属 |
|---|---|---|
| 1 | TypeScript 档①（装 `typescript`/`vue-tsc` + `tsconfig.json` + `typecheck`，接进 `verify.ps1`） | 需用户授权装依赖 |
| 2 | 生成后跨文件自检脚本（P1 #5） | 已入计划、未执行；需用户点名 |
| 3 | 工具仓库全局数据库文档合并整理 | 本次只完成生成项目内整理；仓库内 24 个 md 仍有散落说明，非阻塞 |

---

## 相关文档

- [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md) — 当前主交接；`HANDOFF-2026-12-03-RUNTIME-CLOSED.md` 为本文对应的历史接续层。
- [HANDOFF-2026-12-03-CORPORATE-COMPLETE.md](HANDOFF-2026-12-03-CORPORATE-COMPLETE.md) — 本阶段前置基线（现降为历史基线）。
- [HANDOFF-2026-12-02-GATES-CLOSED.md](HANDOFF-2026-12-02-GATES-CLOSED.md) — 闸门闭环历史基线。
- [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) §4.7 — 根因优先/地基优先；一处修复同步源头、实例、文档/测试三层。
- [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) §5.2 — 企业官网公开站视觉契约来源。
- [KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md) — 七层沉淀体系与收尾 Checklist。
