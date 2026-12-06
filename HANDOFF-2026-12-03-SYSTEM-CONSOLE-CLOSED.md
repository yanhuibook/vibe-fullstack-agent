# 交接：五栏目、系统设置与仪表盘系统信息闭环（2026-12-03）

**适用**：**历史基线**（2026-12-06 起）。当前主入口已升级为 [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)（产品分类三级树闭环）；本文保留五栏目、系统设置与仪表盘系统信息闭环阶段的原始记录。
**性质**：接续层文档。回答“现在到哪了、不要再做什么、下一步怎么验收”。
**流水**：[dev_log.md](dev_log.md) §19.63–§19.68
**复盘**：[HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md](HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md)
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)
**契约**：[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)

---

## 一、新会话开场白（直接复制）

```text
先读以下五份文档，读完再动手；只按最小必要区段读，不要全文通读：
1. D:\software\vibe-fullstack-agent\HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md（历史基线；最新主入口为 HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md）
2. D:\software\vibe-fullstack-agent\HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md（12-03 后台能力收口复盘）
3. D:\software\vibe-fullstack-agent\AI-CODE-DISCIPLINE.md（重点：契约优先、地基优先、生成结果固化、受边界约束复用、系统信息只读脱敏）
4. D:\software\vibe-fullstack-agent\FRONTEND-CONTRACT.md（写前端代码前必读）
5. dev_log.md 只按 §19.63–§19.68 定位，不要全文读取

确认以下事实，不要重做：
- 企业官网后台已完成：FilePicker 选中态、新闻/产品状态单选、仪表盘统计卡片、文件管理媒体库。
- 所有新建项目强制五栏目：新闻分类 / 新闻管理 / 文件管理 / 日志管理 / 系统设置；内核骨架无条件注入，preset 只能增强覆盖。
- 系统设置已固化：文件格式、大小、开关、hash 去重、日志保留天数统一在 yc_settings 三个 JSON 键维护；前端分类/accept 与后端校验同源。
- 日志管理已固化：yc_operation_logs、OperationLogger::log()、log:cleanup、日志搜索 inline 布局。
- 仪表盘已固化：内容概览 + data.system 系统状态；展示数据库类型/库名、PHP/框架版本、组件白名单和业务能力；不返回密码/主机/端口/绝对路径，不调用 phpinfo()。
- 当前测试基线 127/127，契约 41 文件通过，build 成功，lint 0。

当前环境：
- 生成器：D:\software\vibe-fullstack-agent
- 企业官网实例：D:\software\corporate-site-full（本次已授权修改）
- 云仓项目：D:\software\yun_cang（未改业务代码；如需修改需另行确认）
- Shell：PowerShell Core（pwsh）

下一步只做用户明确指定的任务，一次一件；改完必须同步生成器源头、实例、契约/测试/文档三层。
```

---

## 二、当前基线

| 项目 | 状态 |
|---|---|
| 全量测试 | `node --test test/*.test.js` **127/127 fail=0** |
| 契约校验 | 41 个前端源文件通过 |
| PHP 语法 | 实例与生成骨架 PHP `php -l` 全部通过 |
| 骨架语法 | `node --check` 三个骨架文件通过 |
| 公共骨架 | `build-skeleton-public.js --check` 29 条逐字节一致 |
| 后台构建 | `npm run build` 成功，1536 modules，仅既有 chunk 体积警告 |
| lint | 0 错误 |

最终构建产物包含：`dashboard-DQUiNy3D.css`、`dashboard-CU7v4Zaj.js`。

---

## 三、五栏目与关键能力

### 3.1 强制栏目

所有新建项目后台必须带：

1. 新闻分类
2. 新闻管理
3. 文件管理
4. 日志管理
5. 系统设置

路由/菜单强制包含 `news-categories`、`news`、`files`、`logs`、`system-settings`。核心骨架文件进入 `REQUIRED_FILES`。

### 3.2 系统设置

- 表：`yc_settings`，不新增复杂业务表。
- 键：
  - `system.upload.global`：总开关、全局单文件上限、单次数量、hash 去重。
  - `system.upload.categories`：四类资源启用状态、允许格式、分类大小。
  - `system.maintenance`：日志保留天数、是否记录系统设置变更。
- `FileService` 按配置校验扩展名、精确 MIME、有效大小与去重。
- `FilePicker` 与文件页从 `GET /api/admin/files/categories` 读取分类与 `accept`。

### 3.3 日志管理

- 表：`yc_operation_logs`，带 `deleted_at`。
- 关键新增/编辑/删除/上传操作统一 `OperationLogger::log()`。
- `log:cleanup` 读取 `system.maintenance.log_retention_days`，默认 180 天。
- 日志搜索区为 `el-form inline` + 间距样式。

### 3.4 仪表盘系统信息

- 接口：`GET /api/admin/dashboard` 的 `data.system`。
- 服务：`app/service/SystemInfoService.php`。
- 展示：
  - 数据库类型、库名、版本、字符集、表前缀、连接状态
  - PHP / ThinkPHP / 环境 / 时区
  - 白名单组件支持状态
  - 上传开关、启用分类数、日志保留天数、日志清理命令、富文本编辑器、上传目录可写
  - `notices` 异常提示与刷新按钮
- 安全边界：不返回数据库账号、密码、主机、端口、绝对路径；不调用 `phpinfo()`；探测失败降级为 `degraded`。

---

## 四、文件索引

### 4.1 实例项目 `corporate-site-full`

- 系统设置：`app/service/SystemSettingsService.php`、`app/validate/SystemSettingsValidate.php`、`app/controller/api/SystemSettings.php`、`database/migrations/005_system_settings.sql`
- 系统信息：`app/service/SystemInfoService.php`、`app/controller/api/Dashboard.php`
- 文件与日志：`app/service/FileService.php`、`app/command/OperationLogCleanup.php`、`database/migrations/004_operation_logs.sql`
- 路由与菜单：`route/app.php`、`resources/admin/src/router.js`、`resources/admin/src/utils/menuIcons.js`
- 前端 API：`system-settings.api.js`、`log.api.js`、`dashboard.api.js`、`file.api.js`
- 前端页面：`views/system-settings/index.vue`、`views/logs/index.vue`、`views/dashboard/index.vue`、`views/files/index.vue`
- 表单与选择器：`views/news/form.vue`、`views/products/form.vue`、`components/FilePicker.vue`

### 4.2 生成器 `vibe-fullstack-agent`

- `src/skeleton.content.js`：五栏目、系统设置、系统信息、通用仪表盘页
- `src/skeleton.corporate.js`：企业官网 preset 覆盖实现
- `src/skeleton.js`：`REQUIRED_FILES` 与路由/菜单校验
- `src/templates/route/route.tpl`、`src/templates/route/profile.json`
- `src/templates/view/profile.json`、`src/templates/api/profile.json`
- `test/skeleton.test.js`、`test/skeleton-public.test.js`、`test/p4b-corporate.test.js`、`test/settings.test.js`

### 4.3 文档

- `FRONTEND-CONTRACT.md`
- `AI-CODE-DISCIPLINE.md`
- `CODEBUDDY.md`
- `NEW-SESSION-PROMPT.md`
- `init-prompt.md`、`init-prompt-corporate.md`
- `profiles/warehouse-mysql84.json`、`profiles/corporate-site.json`
- `dev_log.md` §19.63–§19.68
- `project_log.md`
- `HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md`
- 本文：`HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md`

---

## 五、用户手动步骤

数据库迁移未代执行。若实例还未建日志表与系统设置默认行，执行：

```powershell
cd D:\software\corporate-site-full
php think migrate
```

完成后：

1. 重新登录后台。
2. 强刷浏览器缓存。
3. 检查侧栏五栏目：新闻分类 / 新闻管理 / 文件管理 / 日志管理 / 系统设置。
4. 打开仪表盘确认系统状态区块显示数据库信息、组件支持与业务能力。
5. 在系统设置中调整格式/大小后，到文件管理上传验证规则生效。

---

## 六、验收命令

```powershell
cd D:\software\vibe-fullstack-agent
node --test test/*.test.js
node --check src/skeleton.js
node --check src/skeleton.content.js
node --check src/skeleton.corporate.js
node scripts/build-skeleton-public.js --check
node scripts/validate-contract.js D:\software\corporate-site-full\resources\admin\src

cd D:\software\corporate-site-full
php -l app/service/SystemInfoService.php
php -l app/controller/api/Dashboard.php
php -l app/service/SystemSettingsService.php
php -l app/validate/SystemSettingsValidate.php
php -l app/controller/api/SystemSettings.php
php -l app/service/FileService.php
php -l app/command/OperationLogCleanup.php
php -l route/app.php

cd D:\software\corporate-site-full\resources\admin
npm run build
```

期望：测试 127/127、契约通过、PHP/node 语法通过、公共骨架 29 条一致、build 成功。

---

## 七、未闭环项

| 优先级 | 事项 | 说明 |
|---|---|---|
| P0 | 实例数据库迁移 | 用户执行 `php think migrate`，建 `yc_operation_logs` 与系统设置默认行 |
| P0 | 浏览器真机验收 | 用真实管理员账号登录，逐项验证五栏目、保存、上传限制、仪表盘系统信息 |
| P1 | 清理 dead code | `FileService` 残留 `private const CATEGORIES` 已不参与判定，可单独无行为变化清理 |
| P1 | 生成后自检脚本 | P1 #5 仍在计划层，执行需用户点名 |
| P2 | TypeScript 方案 | 仅规划未执行，执行需明确授权装依赖 |

---

## 八、边界与纪律

- 一处修复必须同步：**生成器源头 + 当前实例 + 契约/测试/文档**，少一层视为未完成。
- 新增项目类型只加 preset 包，不改内核；本次五栏目与系统信息属于已授权的全局基线例外。
- 生成是受边界约束的复用：已验证模块直接复用，不任性发挥。
- 界面/样式先复用骨架/preset 与契约中已验证基线，再读本地参考；仍无命中且方向未知才联网，爬完落盘并固化。
- 系统信息只读脱敏；禁止把运维接口变成环境探测/信息泄露入口。
- 未执行 git commit/push/reset；未改 `yun_cang` 业务代码。
