# S5 生成器骨架核对表

## 判定口径

- 归档来源：`HINDSIGHT-ARCHIVE-2026-11-27-S2.md` 第十二节末段「S5 需要并入骨架的 S2 成果（提示）」。
- 骨架来源：`src/skeleton.js` 的 `SKELETON_FILES` 键，即由程序直接写入的文件。
- 当前存在：`Test-Path D:\software\yun_cang\<路径>`。
- 已在骨架：`Select-String -Path D:\software\vibe-fullstack-agent\src\skeleton.js -Pattern '<文件名>'`。
- 统计范围：排除 `vendor/`、`runtime/`、`node_modules/`、`public/admin/dist/`、`database/yun_cang.sql` 与 `.git/` 元数据。
- 分类口径：常量骨架＝内容与具体项目无关；参数化模板＝按模块、表、字段渲染；项目特有＝由业务判断决定。

## 归档清单（逐条展开）

| 路径 | 分类 | 归档提及 | 当前存在 | 已在骨架 | 缺口说明 |
|---|---|---|---|---|---|
| app/BaseController.php | 常量骨架 | app/BaseController.php | Y | N | S2 已建出；骨架未注入，S5 并入固定内容 |
| app/common.php | 常量骨架 | app/common.php | Y | N | S2 已建出；骨架未注入，S5 并入固定内容 |
| app/provider.php | 常量骨架 | app/provider.php | Y | N | S2 已建出；骨架未注入，S5 并入固定内容 |
| app/exception/ApiException.php | 常量骨架 | app/exception/{ApiException,Handler}.php | Y | N | S2 已建出；骨架未注入，S5 并入固定内容 |
| app/exception/Handler.php | 常量骨架 | app/exception/{ApiException,Handler}.php | Y | N | S2 已建出；骨架未注入，S5 并入固定内容 |
| app/support/ApiCode.php | 常量骨架 | app/support/{ApiCode,RuleNode}.php | Y | N | S2 已建出；骨架未注入，S5 并入固定内容 |
| app/support/RuleNode.php | 常量骨架 | app/support/{ApiCode,RuleNode}.php | Y | N | S2 已建出；骨架未注入，S5 并入固定内容 |
| app/model/Admin.php | 参数化模板 | app/model/* | Y | N | 按实体渲染；骨架未注入 |
| app/model/BaseModel.php | 常量骨架 | app/model/* | Y | N | 通用模型基类；骨架未注入，S5 并入固定内容 |
| app/model/Category.php | 参数化模板 | app/model/* | Y | N | 按实体渲染；骨架未注入 |
| app/model/OperationLog.php | 参数化模板 | app/model/* | Y | N | 按实体渲染；骨架未注入 |
| app/model/Product.php | 参数化模板 | app/model/* | Y | N | 按实体渲染；骨架未注入 |
| app/model/Setting.php | 参数化模板 | app/model/* | Y | N | 按实体渲染；骨架未注入 |
| app/model/StockMovement.php | 参数化模板 | app/model/* | Y | N | 按实体渲染；骨架未注入 |
| app/validate/BaseValidate.php | 常量骨架 | app/validate/* | Y | N | 通用校验基类；骨架未注入，S5 并入固定内容 |
| app/validate/ProductValidate.php | 参数化模板 | app/validate/* | Y | N | 按模块渲染；骨架未注入 |
| app/validate/SettingsValidate.php | 参数化模板 | app/validate/* | Y | N | 按模块渲染；骨架未注入 |
| app/service/BaseService.php | 常量骨架 | app/service/{BaseService,ProductService,PermissionService}.php | Y | N | 通用服务基类；骨架未注入，S5 并入固定内容 |
| app/service/ProductService.php | 参数化模板 | app/service/{BaseService,ProductService,PermissionService}.php | Y | N | 按模块渲染；骨架未注入 |
| app/service/PermissionService.php | 项目特有 | app/service/{BaseService,ProductService,PermissionService}.php | Y | N | 判定链属于业务规则；骨架未注入 |
| app/command/RuleScan.php | 常量骨架 | app/command/{RuleScan,RuleGrant}.php | Y | N | 通用权限节点扫描；骨架未注入，S5 并入固定内容 |
| app/command/RuleGrant.php | 常量骨架 | app/command/{RuleScan,RuleGrant}.php | Y | N | 通用角色授权；骨架未注入，S5 并入固定内容 |
| database/migrations/002_rbac_role_rule.sql | 常量骨架 | database/migrations/002_rbac_role_rule.sql | Y | N | 固定 SQL；骨架未注入，S5 并入固定内容 |
| phpstan.neon | 常量骨架 | phpstan.neon | Y | N | 静态分析配置固定；骨架未注入，S5 并入固定内容 |
| composer.json（stan 脚本） | 常量骨架 | composer.json 的 stan 脚本 | Y | N | 脚本已存在；骨架不写 composer.json，S5 并入脚本注入逻辑 |

## 反向差集（归档未提及的实际文件）

归档已在本文件上半部分列出的 `phpstan.neon`、`composer.json` 与全部 `app/model/`、`app/validate/` 文件不在此处重复。

| 路径 | 分类 | 归档提及 | 当前存在 | 已在骨架 | 缺口说明 |
|---|---|---|---|---|---|
| .env | 项目特有 | N | Y | N | 本地凭据；模型产出，骨架未注入 |
| .env.example | 参数化模板 | N | Y | N | 连接参数按项目渲染；骨架未注入 |
| .gitignore | 常量骨架 | N | Y | Y | 骨架已注入 |
| app/command/AdminBootstrap.php | 项目特有 | N | Y | N | 首个管理员引导属于业务命令；骨架未注入 |
| app/command/LowStockEmail.php | 项目特有 | N | Y | N | 低库存口径属于业务规则；骨架未注入 |
| app/command/Migrate.php | 常量骨架 | N | Y | N | 通用迁移执行器；骨架未注入，S5 并入固定内容 |
| app/command/OperationLogCleanup.php | 项目特有 | N | Y | N | 日志保留天数属于业务规则；骨架未注入 |
| app/controller/AdminEntry.php | 常量骨架 | N | Y | N | SPA 入口回退；骨架未注入，S5 并入固定内容 |
| app/controller/api/Auth.php | 项目特有 | N | Y | N | 登录与会话流程属于业务规则；骨架未注入 |
| app/controller/api/Category.php | 参数化模板 | N | Y | N | 按模块渲染；骨架未注入 |
| app/controller/api/Dashboard.php | 项目特有 | N | Y | N | 聚合指标属于业务规则；骨架未注入 |
| app/controller/api/Log.php | 参数化模板 | N | Y | N | 按模块渲染；骨架未注入 |
| app/controller/api/Product.php | 参数化模板 | N | Y | N | 按模块渲染；骨架未注入 |
| app/controller/api/Settings.php | 项目特有 | N | Y | N | 设置项与默认值属于业务规则；骨架未注入 |
| app/controller/api/Warning.php | 项目特有 | N | Y | N | 库存预警口径属于业务规则；骨架未注入 |
| app/controller/Index.php | 项目特有 | N | Y | N | 公开页聚合数据属于业务规则；骨架未注入 |
| app/middleware.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| app/middleware/AdminAuth.php | 常量骨架 | N | Y | N | 通用鉴权中间件；骨架未注入，S5 并入固定内容 |
| app/service/MailService.php | 项目特有 | N | Y | N | SMTP 库选择与发送口径属于业务判断；骨架未注入 |
| app/service/OperationLogger.php | 常量骨架 | N | Y | N | 通用操作日志服务；骨架未注入，S5 并入固定内容 |
| app/service/SettingsService.php | 项目特有 | N | Y | N | 设置默认值属于业务规则；骨架未注入 |
| composer.lock | 项目特有 | N | Y | N | 依赖锁定结果；模型产出，骨架未注入 |
| config/app.php | 常量骨架 | N | Y | N | 通用应用配置；骨架未注入，S5 并入固定内容 |
| config/cache.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| config/console.php | 常量骨架 | N | Y | N | 通用控制台配置；骨架未注入，S5 并入固定内容 |
| config/cookie.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| config/database.php | 参数化模板 | N | Y | Y | 连接参数按项目渲染；骨架已注入固定前缀与默认值 |
| config/lang.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| config/log.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| config/route.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| config/session.php | 常量骨架 | N | Y | N | 通用会话配置；骨架未注入，S5 并入固定内容 |
| config/view.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| database/migrations/001_prefix_and_schema_upgrade.sql | 常量骨架 | N | Y | N | 固定 SQL；骨架未注入，S5 并入固定内容 |
| database/migrations/applied.log | 项目特有 | N | Y | N | 迁移执行记录；模型产出，骨架未注入 |
| database/schema.sql | 参数化模板 | N | Y | N | 按表结构渲染；骨架未注入 |
| public/.htaccess | 常量骨架 | N | Y | Y | 骨架已注入 |
| public/index.php | 常量骨架 | N | Y | N | 通用入口；骨架未注入，S5 并入固定内容 |
| public/router.php | 常量骨架 | N | Y | Y | 骨架已注入 |
| README.md | 项目特有 | N | Y | N | 项目说明文档；模型产出，骨架未注入 |
| resources/admin/index.html | 常量骨架 | N | Y | Y | 骨架已注入 |
| resources/admin/package-lock.json | 项目特有 | N | Y | N | 依赖锁定结果；模型产出，骨架未注入 |
| resources/admin/package.json | 常量骨架 | N | Y | Y | 骨架已注入 |
| resources/admin/src/api.js | 常量骨架 | N | Y | N | 通用请求封装；骨架未注入，S5 并入固定内容 |
| resources/admin/src/App.vue | 常量骨架 | N | Y | N | 通用应用外壳；骨架未注入，S5 并入固定内容 |
| resources/admin/src/main.js | 常量骨架 | N | Y | N | 通用入口脚本；骨架未注入，S5 并入固定内容 |
| resources/admin/src/router.js | 参数化模板 | N | Y | N | 按模块路由渲染；骨架未注入 |
| resources/admin/src/views/Dashboard.vue | 项目特有 | N | Y | N | 首页指标属于业务规则；骨架未注入 |
| resources/admin/src/views/Layout.vue | 常量骨架 | N | Y | N | 通用布局；骨架未注入，S5 并入固定内容 |
| resources/admin/src/views/Login.vue | 项目特有 | N | Y | N | 登录交互属于业务规则；骨架未注入 |
| resources/admin/src/views/Logs.vue | 参数化模板 | N | Y | N | 按模块渲染；骨架未注入 |
| resources/admin/src/views/Products.vue | 参数化模板 | N | Y | N | 按模块渲染；骨架未注入 |
| resources/admin/src/views/Settings.vue | 项目特有 | N | Y | N | 设置表单属于业务规则；骨架未注入 |
| resources/admin/src/views/Warnings.vue | 项目特有 | N | Y | N | 预警展示口径属于业务规则；骨架未注入 |
| resources/admin/vite.config.js | 常量骨架 | N | Y | Y | 骨架已注入 |
| route/app.php | 参数化模板 | N | Y | N | 按模块路由渲染；骨架未注入 |
| think | 常量骨架 | N | Y | Y | 骨架已注入 |
| view/contact.html | 项目特有 | N | Y | N | 公开页文案；模型产出，骨架未注入 |
| view/help.html | 项目特有 | N | Y | N | 公开页文案；模型产出，骨架未注入 |
| view/index.html | 项目特有 | N | Y | N | 公开页文案；模型产出，骨架未注入 |

## 汇总

- 常量骨架 42 个
- 参数化模板 19 个
- 项目特有 23 个

## 复核记录（lead，2026-11-30）

**结论：通过。** 84 行数据、三类计数 42 / 19 / 23 与汇总一致；`当前存在` 全部为 Y 且抽查可复现；`已在骨架` 的 Y 集合与运行时 `SKELETON_FILES` 的 15 个键完全一致；`app/` 下 40 个 php 无漏列。

**方法学修正（重要，S5 前必读）**：本文件"判定口径"里写的 `Select-String -Path src/skeleton.js -Pattern '<文件名>'` **会假阳性**——`route/app.php` 出现在骨架文件里是因为**校验器**引用了它（`validateGeneratedStructure` 里的 `byPath.get('route/app.php')`），并不是骨架注入它。可靠判定只有一种：

```powershell
node --input-type=module -e "import { SKELETON_FILES } from './src/skeleton.js'; console.log(Object.keys(SKELETON_FILES).join('\n'))"
```

当前运行时真值：**15 个键** —— `think`、`.gitignore`、`config/{cache,log,view,route,cookie,lang,database}.php`、`app/middleware.php`、`public/{router.php,.htaccess}`、`resources/admin/{index.html,vite.config.js,package.json}`。

**与 `REQUIRED_FILES` 的区别**：`think`、`public/index.php`、`route/app.php` 属于"必须有、但由模型产出、只做校验"的清单（`REQUIRED_FILES`）。其中 `think` 同时在 `SKELETON_FILES` 里（所以 Y），另两个只在 `REQUIRED_FILES`（所以 N）——本表的判定是对的。

**对 S5 的直接结论**：S5 要并入骨架的是本表中 `已在骨架=N 且 分类=常量骨架` 的 **27 项**（42 − 15）；`参数化模板` 的 19 项需要"目录模板 + 变量渲染"支持，不是简单拷贝；`项目特有` 的 23 项不进骨架，只进提示词约束。
