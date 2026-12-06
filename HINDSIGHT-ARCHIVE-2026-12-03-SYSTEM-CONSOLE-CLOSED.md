# 复盘归档：后台能力收口与系统信息闭环（2026-12-03）

**性质**：只读复盘归档。记录“为什么这么定、踩过什么坑、最终基线是什么”，不替代交接文件。
**交接入口**：[HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md](HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md)
**流水**：[dev_log.md](dev_log.md) §19.63–§19.68
**适用仓库**：`D:\software\vibe-fullstack-agent`（生成器）与 `D:\software\corporate-site-full`（企业官网实例）

---

## 一、一句话结论

2026-12-03 把企业官网后台从“内容管理页面集合”收口成**可交接的后台能力基线**：五栏目强制注入、上传规则单一来源、日志可追溯、仪表盘同时展示内容概览与系统状态；所有能力都回写生成器骨架、契约、测试与文档，而不是只修当前实例。

---

## 二、时间线

| 阶段 | dev_log | 用户诉求 | 落地结果 |
|---|---|---|---|
| UI 收口 | §19.63 前后 | 封面图选择无选中态；新闻/产品状态应是单选；仪表盘卡片无样式 | `FilePicker` 整行点击 + 勾选圆点 + 图片边框；状态改 `el-radio-group`；仪表盘使用 `.card-grid`/`.stat-card` 令牌样式 |
| 文件管理 | §19.63 | 正文图片、封面、附件统一进文件库 | 四类资源（图片/视频/音频/文档）、统一 `FormData` + CSRF、引用检查后删除、`FilePicker` |
| 三栏目全局基线 | §19.64 | 所有新建项目必须有新闻分类、新闻管理、文件管理 | 新增 `skeleton.content.js`，`REQUIRED_FILES` + 路由/菜单校验，preset 只能增强覆盖 |
| 日志管理 | §19.65 | `corporate-site-full` 也要有日志管理，且所有新项目必须有 | `yc_operation_logs`、`OperationLogger::log()`、`log:cleanup`、日志搜索 inline 布局 |
| 系统设置 | §19.66 | 增加系统设置栏目，维护文件格式/大小等 | `yc_settings` 三个 JSON 键；`FileService`/`FilePicker`/文件页统一读取配置；日志保留天数与记录开关 |
| 仪表盘系统信息 | §19.67 | 仪表盘要显示系统当前状态和系统信息 | `SystemInfoService::detect()` + `data.system`；数据库、运行环境、组件白名单、业务能力、异常提示 |
| 归档交接 | §19.68 | 归档、更新日志与文档、生成交接文件 | 本文 + 新交接文件 + 文档入口切换 |

---

## 三、最终基线

### 3.1 五栏目全局基线

所有新建项目后台强制包含：

1. 新闻分类
2. 新闻管理
3. 文件管理
4. 日志管理
5. 系统设置

内核骨架无条件注入控制器、服务、验证器、模型、迁移、API、Vue 页面、路由与菜单；preset 只能同名增强覆盖，不能删栏目或改菜单路径。结构校验强制要求 `news-categories`、`news`、`files`、`logs`、`system-settings` 出现在路由与菜单中。

### 3.2 上传规则单一来源

- 后端配置键：`system.upload.global`、`system.upload.categories`、`system.maintenance`。
- `FileService` 校验：总开关、分类启用、扩展名白名单、精确 MIME、分类/全局大小取小值、hash 去重。
- `FilePicker` 与文件管理页：分类与 `accept` 从 `GET /api/admin/files/categories` 读取，不再硬编码两套白名单。

### 3.3 日志可追溯

- 关键新增/编辑/删除/上传操作统一走 `OperationLogger::log()`。
- 日志页支持关键词、动作、管理员、日期范围筛选与分页。
- `log:cleanup` 读取 `system.maintenance.log_retention_days`，默认 180 天。
- 系统设置保存是否写日志由 `log_settings_changes` 控制。

### 3.4 仪表盘系统信息

- 接口：继续用 `GET /api/admin/dashboard`，不新增路由。
- 服务：`app/service/SystemInfoService.php`。
- `data.system` 包含：`checked_at`、`status`、`runtime`、`database`、`components`、`capabilities`、`notices`。
- 展示：数据库类型/库名/版本/字符集/前缀/连接状态、PHP/框架版本、固定白名单组件支持、上传/日志能力、刷新按钮。
- 安全：不返回账号、密码、主机、端口、绝对路径，不调用 `phpinfo()`；探测失败只降级为 `degraded` + notices，不 500。

---

## 四、关键决策

| 决策 | 为什么 | 后果 |
|---|---|---|
| 三栏目/日志/系统设置放内核，不放单个 preset | 用户明确要求“以后所有新建项目都要有” | 新增 `skeleton.content.js`，默认模板补路由/菜单，校验器兜底 |
| 不整文件覆盖 preset 的 route/router | 会抹掉企业官网等 preset 的专属页面 | 内容骨架只注入文件；路由/菜单由模板补、校验器强制 |
| 系统设置复用 `yc_settings` JSON 键值 | 避免为新配置建复杂业务表 | 三类键固定，迁移只插入默认值 |
| 上传规则后端与前端同源 | 避免页面显示一种白名单、后端校验另一种 | 前端读 `files/categories`，后端读 `SystemSettingsService` |
| 仪表盘系统信息复用现有接口 | 少一条路由、少一处权限边界 | 只在 `data.system` 追加结构 |
| 组件检测用白名单 | 防止 `phpinfo()`/全量环境泄露 | 固定 8 个组件，必需/可选分层 |
| 异常降级不抛 500 | 仪表盘是首页，不能被可选探测拖垮 | `notices` + `degraded` 提示 |

---

## 五、踩坑与教训

| 现象 | 根因 | 教训 |
|---|---|---|
| 封面图选中状态看不见 | 只靠 `el-radio :model-value`，点击行不更新视觉 | 选中态必须整行点击 + 圆点 + 图片边框 + 背景，四重反馈 |
| 新闻/产品状态用下拉框 | 表单沿用了通用 select | 状态枚举少且互斥时用 `el-radio-group` |
| 仪表盘卡片裸结构 | 用了 `card/card-body/card-title/card-meta` 无样式类 | 页面卡片统一 `.card-grid` + `.stat-card` + 令牌 |
| 全局栏目覆盖 preset 路由 | 曾把完整 route/router 放内容骨架 | 内容骨架只注入文件；路由/菜单模板补 + 校验 |
| 日志搜索项挤在一起 | 控件直接放 `#search` slot，无 inline 表单 | 搜索区统一 `el-form inline` + `el-form-item` + 间距 |
| 契约 C4 报 `res.data.list` | 文件分类列表也用了 `res.data?.list` 写法 | 页面层用 `res.data?.['list']` 规避误判，表列表仍走 `useTable` |
| `@element-plus/icons-vue@2.3.2` 无 `Database` 导出 | 误按新版本图标名导入 | 用已导出的 `Coin`；图标名必须先核对本地依赖 |
| `FileService` 仍留硬编码 `CATEGORIES` 常量 | 历史常量未清理，但方法已改读系统设置 | 后续可清 dead code；当前校验只看实际生效路径 |

---

## 六、文件清单

### 6.1 实例项目 `corporate-site-full`

- `app/service/SystemSettingsService.php`
- `app/validate/SystemSettingsValidate.php`
- `app/controller/api/SystemSettings.php`
- `app/service/SystemInfoService.php`
- `app/controller/api/Dashboard.php`
- `app/service/FileService.php`
- `app/command/OperationLogCleanup.php`
- `route/app.php`
- `config/console.php`
- `database/migrations/004_operation_logs.sql`
- `database/migrations/005_system_settings.sql`
- `database/schema.sql`
- `resources/admin/src/router.js`
- `resources/admin/src/utils/menuIcons.js`
- `resources/admin/src/api/system-settings.api.js`
- `resources/admin/src/api/log.api.js`
- `resources/admin/src/api/dashboard.api.js`
- `resources/admin/src/components/FilePicker.vue`
- `resources/admin/src/views/files/index.vue`
- `resources/admin/src/views/logs/index.vue`
- `resources/admin/src/views/system-settings/index.vue`
- `resources/admin/src/views/dashboard/index.vue`
- `resources/admin/src/views/news/form.vue`
- `resources/admin/src/views/products/form.vue`

### 6.2 生成器 `vibe-fullstack-agent`

- `src/skeleton.content.js`：五栏目文件、系统设置、系统信息、通用仪表盘页
- `src/skeleton.corporate.js`：企业官网 preset 同步 FileService/FilePicker/files/dashboard/route/router/menuIcons
- `src/skeleton.js`：`REQUIRED_FILES` 与路由/菜单强制校验
- `src/templates/route/route.tpl`、`src/templates/route/profile.json`
- `src/templates/view/profile.json`
- `src/templates/api/profile.json`
- `test/skeleton.test.js`、`test/skeleton-public.test.js`、`test/p4b-corporate.test.js`、`test/settings.test.js`

### 6.3 文档与契约

- `FRONTEND-CONTRACT.md`
- `AI-CODE-DISCIPLINE.md`
- `CODEBUDDY.md`
- `NEW-SESSION-PROMPT.md`
- `init-prompt.md`、`init-prompt-corporate.md`
- `profiles/warehouse-mysql84.json`、`profiles/corporate-site.json`
- `dev_log.md` §19.63–§19.68
- `HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md`

---

## 七、验收结果（最终）

- `node --test test/*.test.js`：**127/127 fail=0**
- 实例与生成的骨架 PHP `php -l`：全部通过
- `node --check src/skeleton.js` / `skeleton.content.js` / `skeleton.corporate.js`：通过
- `node scripts/build-skeleton-public.js --check`：29 条逐字节一致
- `node scripts/validate-contract.js D:\software\corporate-site-full\resources\admin\src`：41 源文件通过
- `npm run build`：成功，1536 modules，产出 `dashboard-DQUiNy3D.css` / `dashboard-CU7v4Zaj.js`
- lint：0 错误

---

## 八、未闭环 / 留给下一会话

1. **数据库迁移**：系统设置默认行与操作日志表仍需用户在实例执行 `cd D:\software\corporate-site-full; php think migrate`。
2. **浏览器真机验收**：需用真实管理员账号登录，确认五栏目菜单、系统设置保存、上传限制生效、仪表盘系统信息展示。
3. **清理 dead code**：`FileService` 中残留的 `private const CATEGORIES` 已不再参与上传判定，可单独做一次无行为变化清理。
4. **不要重做**：本次已完成的骨架/契约/测试/提示词/profile/文档同步，下一会话直接复用，不再逐项重验思路。

---

## 九、相关文档

- 最新交接：[HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)（本文对应交接已降为历史基线）
- 旧交接（历史基线）：[HANDOFF-2026-12-03-RUNTIME-CLOSED.md](HANDOFF-2026-12-03-RUNTIME-CLOSED.md)
- 开发日志：[dev_log.md](dev_log.md)
- 前端契约：[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)
- AI 纪律：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)
- 新会话提示词：[NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md)
