# S5 骨架化完成归档（2026-11-30）

## 一、用途

本文是 S5 完成后的只读复盘，供后续排障、升级和新会话参考。最终交接以同目录 `HANDOFF-S5-COMPLETE-2026-11-30.md` 为准；动手前先看本文的「不要重做」和「未闭环项」。

涉及目录：

- 工具仓库：`D:\software\vibe-fullstack-agent`
- 参考项目：`D:\software\yun_cang`
- 真实生成项目：`D:\software\new_cang`（97 个文件，已通过结构校验）

## 二、最终基线

| 项目 | 最终状态 |
|---|---|
| 固定骨架 | 44 个文件（核心 15 + 公共层 29） |
| 参数化模板 | 22 个文件：`api` 6 / `model` 6 / `validate` 2 / `controller` 3 / `service` 1 / `view` 3 / `route` 1 |
| 全量测试 | 71/71 通过，0 失败 |
| 模板验收 | 七个模块全部逐字节一致 |
| `validate-project.js ..\yun_cang` | 通过，仅 `resources/admin/index.html` 历史差异 |
| `validate-project.js ..\new_cang` | 通过，扫描 97 个文本文件 |
| 真实 `--init` | 已在 PowerShell 交互执行 `CREATE`，写入 `D:\software\new_cang`，97 个文件 |
| PHPStan | `yun_cang` 的 `composer stan` 为 `[OK] No errors` |

## 三、S5 P2–P4 实现脉络

### P2 目录模板引擎

新增 `src/render.js`：

- `loadTemplates(dir)`：递归读取 `.tpl`。
- `renderTemplates(templates, vars, options)`：只做 `{{var}}` 替换，不做条件/循环。
- 缺变量抛错；未使用变量通过 `unused` 报告；变量值再次带入占位符视为残留并抛错。
- `options.lineEnding` 统一产物换行：Windows 工具写入的 `.tpl` 多为 CRLF，而部分参考文件是 LF。

`validateGeneratedStructure()` 增加模板残留检查：严格匹配无空格的 `{{var}}`，避免误伤 Vue 的 `{{ error }}` 插值。

### P3 模块模板化

模板目录：

- `src/templates/api`：6 个 API 文件，差异用 `endpoints` 变量表达。
- `src/templates/model` / `validate`：固定 PHP 头部与类壳进模板，业务方法、校验文案作为变量。
- `src/templates/controller` / `service`：固定头部、`use`、类声明进模板，方法体作为变量。
- `src/templates/view`：`router.tpl` + `view.tpl`，profile 用 `template` 字段指定具体模板。
- `src/templates/route`：`route.tpl` 固定 `Route::group('api/admin', ...)->middleware(...)->completeMatch()`，路由表作为变量。

判据：**结构**（路由、字段、枚举、类壳、列定义）进模板；**口径**（低库存定义、默认分类策略、邮件触发条件、业务方法体）保留为变量或项目特有文件，不塞进模板。

### P4 收尾

`src/init.js` 生成链路变为：

1. 模型产出文件并通过 `validateGeneratedFiles()`。
2. `injectTemplates()` 渲染 22 个参数化文件，覆盖模型同路径产物。
3. `injectSkeleton()` 注入 44 个固定骨架文件，覆盖同路径产物。
4. `validateGeneratedStructure()` 校验通过后才打印文件清单。
5. 用户交互输入大写 `CREATE` 才写入。

`scripts/verify-templates.js` 支持七个模块：`api|model|validate|controller|service|view|route`。

## 四、真实 `--init` 问题与修复记录

按出现顺序：

1. `npm start -- --init <目录>` → `EUNKNOWNCONFIG: Unknown cli flag: --init`。
   - 解决：使用裸 `init` 写法 `npm start -- -- init <目录>`。
2. 模型请求 90 秒超时 → `The operation was aborted due to timeout`。
   - 解决：`src/provider.js` 的 `AbortSignal.timeout(90_000)` 改为 `300_000`。
3. `public/.htaccess` 被 `validateGeneratedFiles()` 拒绝。
   - 解决：`ALLOWED_BASENAMES` 纳入 `.htaccess`。
4. 生成结果缺 `->completeMatch()`，结构校验拦截。
   - 解决：新增 `route` 模板，固定 `completeMatch()` 结构，不让模型自由发挥。
5. `think` 无扩展名被拒绝。
   - 解决：`ALLOWED_BASENAMES` 纳入 `think`。
6. `public/static/site.css` 被误判为后台源码。
   - 解决：`skeleton.js` 允许 `public/static/` 下常见前端静态资源后缀，仍拒绝 `.php` 等文件。
7. `public/admin/dist/.gitkeep` 被 `dist` 目录段拦截。
   - 解决：`validateGeneratedFiles()` 只允许 `public/admin/dist/` 路径段中的 `dist`；`ALLOWED_BASENAMES` 纳入 `.gitkeep`。
8. 管道输入 `CANCEL` 过早关闭 stdin → `readline was closed`。
   - 原因：工具环境非交互，stdin 在模型生成完成前已关闭。
   - 解决：由用户在 PowerShell 交互终端手动输入 `CREATE`，真实写入成功。

## 五、PHPStan 处理

- `thinkphp/phpstan-thinkphp` 在 Packagist 不存在；不要按 Laravel 生态命名去找 ThinkPHP PHPStan 扩展。
- `topthink/think-ide-helper` 只是 IDE 辅助，不是 PHPStan 扩展。
- `phpstan/extension-installer` 非必需，当前保留无害。
- `yun_cang/phpstan.neon` 最终配置：
  - `bootstrapFiles: vendor/topthink/framework/src/helper.php`
  - `includes: phpstan-baseline.neon`
  - `level: 7`、`phpVersion: 80100`
- baseline 记录 71 条 ThinkPHP 动态方法 / 类型误报，未改业务代码。
- 详见 `PHPSTAN-SETUP-2026-11-30.md`。

## 六、最终验收证据

```powershell
cd D:\software\vibe-fullstack-agent
node scripts/verify-templates.js api
node scripts/verify-templates.js model
node scripts/verify-templates.js validate
node scripts/verify-templates.js controller
node scripts/verify-templates.js service
node scripts/verify-templates.js view
node scripts/verify-templates.js route
node scripts/validate-project.js ..\yun_cang
node scripts/validate-project.js ..\new_cang
```

用户手动执行：

```powershell
cd D:\software\vibe-fullstack-agent
npm start -- -- init ../new_cang
# 文件清单预览后输入 CREATE
```

最终结果：`已创建 97 个文件：D:\software\new_cang`。

## 七、不要重做

- 不要再改模板让它们逐字节一致；七个模块已经通过。
- 不要再装 `thinkphp/phpstan-thinkphp`；该包不存在。
- 不要再把 `route/app.php` 交还给模型自由生成；它已由 `route` 模板固定 `completeMatch()`。
- 不要再次放宽所有 `dist` 路径；只允许 `public/admin/dist/`。
- 不要为了自动化预览把 `CANCEL` 直接管道给 `npm start`；stdin 会提前关闭。
- 不要修复 `yun_cang/resources/admin/index.html` 的历史结构差异；`validate-project.js` 已知并接受。

## 八、未闭环项

1. `D:\software\new_cang` 只完成了生成与结构校验，未执行 `composer install`、`npm install`、`npm run build`、建库和浏览器验收。
2. S4 闸门仅 PHPStan 完成；ESLint 边界规则、stylelint、`verify.ps1` 仍未做。
3. 骨架常量 `src/skeleton.public.js` 中的 `phpstan.neon` 仍是旧注释/旧配置；新生成项目的 PHPStan 配置应在下一轮同步为已验证版本（本次只改了 `yun_cang` 的实际配置，未改生成器骨架常量）。
4. P0/P1 功能验收和浏览器人工复验仍未做。
