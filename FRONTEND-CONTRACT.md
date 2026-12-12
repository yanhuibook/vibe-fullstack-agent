# 前端统一契约（列表页 / 表单 / 请求）

**日期**：2026-12-01
**状态**：生效中（生成器与 CodeBuddy 共同遵守）
**来源**：[dev_log.md](dev_log.md) §19.21（用户管理表格空白）· [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md) · 全量前端对比（41 文件）
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) §4.6（契约优先）
**最新交接**：[HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)（产品分类三级树闭环；五栏目、系统设置与仪表盘系统信息基线为历史基线）

> **一句话原则**：契约里有的，照抄，不许自己造；契约里没有的，才准写新代码，写完要把新模式补回契约。

---

## 0. 怎么用这份契约（契约优先）

任何生成方式——生成器模板、CodeBuddy、es-plus MCP、人工编写——产出前端代码前必须：

1. **先查契约**：本文 §1–§5 有没有覆盖你要写的东西（分页、搜索、表格、请求、表单）。
2. **有契约 → 照抄**：直接用契约指定的公共组件/函数/参数名，不许另写一套。
3. **没契约 → 先问**：这是不是真的新模式？如果是，向用户确认后再写；写完**必须**把新模式补进本文和 `AI-CODE-DISCIPLINE.md`。
4. **禁止并行实现**：同一功能不许存在两套写法。发现已有两套，立刻报告，不要再加第三套。

**违反契约的典型表现**（都是真实发生过的）：
- 页面自带 `fetchData` + 直连 `httpRequest`，绕过 `request.js` 的 CSRF 与统一错误语义
- 自己定义 `pageIndex/pageSize` 而不是用契约的 `page/page_size`
- 自己写分页组件而不用 `PaginationBar`
- 自己解包 `res.data.list` 而不用 `useTable`

---

## 1. 网络契约

### 1.1 唯一出口

所有 HTTP 请求必须走 `src/utils/request.js` 的 `request(method, url, body)`：

```js
import { request } from '@/utils/request';
```

它已经提供：
- `X-CSRF-Token` 头（非 GET 请求自动注入，`request.js:13-15`）
- `credentials: 'same-origin'`
- JSON body 序列化
- 非 2xx 统一抛 `Error(data.message || '请求失败')`

**禁止**：
- 页面里 `fetch()` / `axios()` 直接调用
- `import { httpRequest } from '@es-plus/vue3'` 并直接使用（这是裸 httpRequest，不带 CSRF）
- 自己拼 CSRF 头

### 1.2 es-plus 接入方式（唯一合法形态）

`src/main.js:13-23` 的 `esPlusHttpRequest` 是 es-plus 与项目 `request()` 的**唯一桥接点**：

```js
function esPlusHttpRequest(params) {
  const { url, method = 'GET', formParams = {}, pageIndex, pageSize, data, body } = params || {};
  // es-plus 的 pageIndex/pageSize 在这里一次性转成契约的 page/page_size
  // 然后 return request(method, finalUrl, data ?? body)
}
app.use(EsPlus, { httpRequest: esPlusHttpRequest });
```

**适用范围**：所有生成项目必须引入 `@es-plus/vue3`，并在 `main.js` 注册 EsPlus 与统一 `httpRequest` 桥接；即使当前页面只用 `src/api/*.api.js` + `useTable`/`PaginationBar`，也保留该桥接作为统一能力。`validate-contract.js` 的 C7 对所有项目强制检查。

规则：
- es-plus 组件（`EsTable`/`EsForm`/`EsCrudPage`）只能通过 `app.use` 注入的全局适配器发请求
- **页面禁止** import 裸 `httpRequest`；要调接口就用 `src/api/*.api.js` 里的封装函数（它们都基于 `request()`）
- es-plus 内部的 `pageIndex/pageSize` 只在适配器里转换一次，不扩散到页面代码

### 1.3 API 封装层

每个后端模块一个 `src/api/<module>.api.js`，全部基于 `request()`。新增接口先在对应 `.api.js` 加函数，页面只 import 这些函数，不在页面里写 URL。

---

## 2. 数据契约（请求/响应结构）

### 2.1 后端统一响应

```json
{ "code": 0, "message": "", "data": { "list": [], "total": 0, "page": 1, "page_size": 10 } }
```

- `code: 0` 表示成功，非 0 表示失败（`message` 为错误说明）
- 列表页的 `data` 必须含 `list`（数组）和 `total`（数字）

### 2.2 分页请求参数（唯一命名）

| 参数 | 含义 | 默认值 |
|---|---|---|
| `page` | 页码，从 1 开始 | 1 |
| `page_size` | 每页条数 | 10 |

**禁止**在发给后端的请求里用 `pageIndex`、`pageSize`、`per_page`、`limit` 等别名。es-plus 的 `pageIndex/pageSize` 只在 `main.js` 适配器里转成 `page/page_size`。

### 2.3 列表数据解包（唯一方式）

统一由 `useTable` 完成（`src/composables/useTable.js`）：

```js
const { list, total, page, loading, load } = useTable(fetcher, pageSize);
```

- `fetcher({ page, page_size })` 返回后端原始响应
- `useTable` 内部读 `res.data.list` / `res.data.total`
- **页面禁止**自己解包 `res.data.list`

> 已知缺陷（待修）：`useTable.js:13` 目前只发 `{ page: p }`，`pageSize` 未进请求；`PaginationBar` 显示的 per-page 可能与后端实际不一致。修法见 §6 待办。

---

## 3. 列表页契约

### 3.1 必备组件（一个都不能少）

| 功能 | 组件 | 路径 |
|---|---|---|
| 取数 + 分页状态 | `useTable` | `src/composables/useTable.js` |
| 分页控件 | `PaginationBar` | `src/components/PaginationBar.vue` |
| 表格 | `el-table` | Element Plus（直接注册） |
| 搜索栏 | `el-form inline` + 契约化的 filters | 见 §3.3 |

### 3.2 标准列表页骨架

```vue
<template>
  <div class="stack-gap">
    <!-- 搜索栏：手写 el-form inline，见 §3.3 -->
    <el-form inline :model="filters" @submit.prevent="load(1)"> ... </el-form>
    <el-table :data="list" v-loading="loading"> ... </el-table>
    <PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" />
  </div>
</template>
<script setup>
import { useTable } from '@/composables/useTable';
import PaginationBar from '@/components/PaginationBar.vue';
import { listXxx } from '@/api/xxx.api';
const filters = reactive({ keyword: '', status: '' });
const { list, total, page, loading, load } = useTable(
  (params) => listXxx({ ...params, ...filters }),
  10
);
</script>
```

### 3.3 搜索栏契约

- 用**手写 `el-form inline`**（不用 es-form schema，避免引入第二套体系）
- **每个控件必须单独包在 `<el-form-item>` 内**（2026-12-06 固化）：`#search` 插槽里禁止直接裸放 `el-input`/`el-select`/`el-button`；项间距由 `tokens.css` 的 `.page-search .el-form-item { margin-right: 20px; }` 与 `.el-form--inline` 的 `row-gap: 12px` 提供，裸放会挤在一起。参照已验收的 `views/news/index.vue`、`views/logs/index.vue`。
- **查询按钮统一蓝色**（2026-12-06 固化，纪律 §4.14）：文案为「查询」或「搜索」的按钮一律 `type="primary"`；「重置」保持默认样式，不加 primary。所有含搜索栏的栏目（新闻 / 日志 / 产品分类 / 产品 / 文件等）间距与按钮配色完全一致，以 `views/logs/index.vue` 为准。
- 查询条件放 `filters` 响应式对象
- 点"查询"触发 `load(1)`
- 筛选参数与分页参数一起传给 `fetcher`
- 控件宽度用 `class="ctrl"`（tokens.css 令牌），禁止散落 `style="width:"`

### 3.4 禁止的写法

- `<es-crud-page>` / `<es-table>` 自包含列表页（用户管理页已于 2026-12-02 迁回标准骨架）
- 页面自带 `fetchData` 函数
- 页面自己读 `res.data.list`
- 自己写分页按钮或引入其他分页组件

---

## 4. 表单契约

- 用 `el-form` + `el-form-item`，`label-width` 统一
- 窄表单用 `class="form-narrow"`（tokens.css）
- 控件宽度用 `class="ctrl"`，禁止 inline `style="width:"`
- 提交走对应 `src/api/*.api.js` 函数，不直接写 URL
- 校验规则写在页面 schema 里，错误信息用中文

---

## 5. 样式契约

**全局默认样式只在 `src/styles/tokens.css` 声明**（`main.js` 全局引入，禁止在页面 `index.html` 或组件里另写 reset）：
- `body`：`margin: 0; padding: 0; background: var(--content-bg)`
- `html, body, #app`：`height: 100%`（撑满视口，配合 `min-height:100vh` 的框架）
- `*, *::before, *::after`：`box-sizing: border-box`
- 排版（字体/字号/文字色）交给 Element Plus，不重复声明

变量与类分三组：
- 控件/表单：`--ctrl-width`、`--stack-gap`、`--form-narrow-max`（类 `.ctrl`/`.stack-gap`/`.form-narrow`）
- 页面布局：`--page-padding`、`--page-gap`、`--page-bg`（§8 页面壳）
- 主题/框架：`--brand-color`、`--aside-*`、`--header-*`、`--content-bg`、`--card-*`、`--border-color`（§8.5）
- 禁止散落 `style="width:...px"`、`style="background:#..."` 等硬编码样式；颜色/间距/圆角一律用令牌
- 图标只用 `@element-plus/icons-vue`（已在依赖），不引入新图标库
- 公开站样式用骨架 `site.css` + profile 的 `visual_spec`（preset 包级选择，不进内核；当前决策不引入 Tailwind，见 `dev_log.md` §19.14）
- **favicon**：统一用 `public/favicon.svg`（骨架产出，品牌 YC）；所有 HTML 入口（后台 `resources/admin/index.html`、访客站 `view/*.html`）声明 `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`。禁止浏览器默认请求 `/favicon.ico` 落到框架产生 500（生成器 `router.php` 已让缺失静态资源返回 404）
- **输入控件 focus**（借鉴 `REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md` §2）：`.el-input__wrapper`/`.el-select__wrapper`/`.el-textarea__inner` 用 `box-shadow` 内阴影描边（idle/hover/focus 三态令牌 `--idle-border`/`--hover-border`/`--focus-border` + `--focus-ring`），禁止浏览器默认 outline；按钮 `:focus-visible` 保留可见光环（可访问性）。字体栈/抗锯齿/滚动条/a/ul/ol 重置统一在 `tokens.css`，来源见本地原文缓存

### 5.1 Element Plus 中文 locale 唯一入口（2026-12-02 新增）

- 唯一入口：`src/main.js` 的 `app.use(ElementPlus, { locale: zhCn })`，`zhCn` 从 `element-plus/es/locale/lang/zh-cn` 导入。
- 禁止在 `App.vue` 或页面里再写 `<el-config-provider>` 或第二套 locale；同一功能只允许一套写法（§4.6.3）。
- `layout="total, sizes, prev, pager, next"` 中的 `total`/`sizes` 是**布局位名**，不是显示文案；分页显示 `Total` 的根因是 Element Plus 默认英文，文案统一由本节 locale 提供。
- 来源：`REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md` §4（vue3-element-admin `App.vue`/`stores/app.ts` + Element Plus 官方 i18n，2026-12-02 已落盘）。

### 5.2 公开站视觉契约（2026-12-02 新增，企业官网 preset）

- **来源**：[REFERENCE-corporate-site-STYLE-ANALYSIS.md](REFERENCE-corporate-site-STYLE-ANALYSIS.md)（Start Bootstrap Agency v7.0.12，原文落盘 `REFERENCE-corporate-site-agency-raw.css`，2026-12-02）。只借布局/令牌/断点模式，禁止照抄 Bootstrap class、CDN、JS。
- **唯一样式出口**：公开站样式只在 preset 骨架 `public/static/site.css`（非内核 `src/`），由 profile 的 `visual_spec` 注入品牌变量；页面模板只引用类名，禁止逐页写 `<style>` 或 inline `style`。
- **令牌**：`--public-brand`（来自 `visual_spec.primary_color`）、`--public-text`、`--public-text-muted`、`--public-section-y`、`--card-grid-min`。值由 `visual_spec` 提供，模板不硬编码色值。
- **分区**：公开页统一 `.page-section`（纵向留白 `--public-section-y`） + `.section-heading`/`.section-subheading` 两段标题；首页 hero 单独放大。
- **卡片网格**：产品/案例列表用 `.card-grid`（`grid-template-columns: repeat(auto-fill, minmax(var(--card-grid-min), 1fr))`）；详情为独立 server-rendered 页，不用 JS 弹窗。
- **响应式**：`@media (max-width: 768px)` 网格单列、导航折叠；不引入额外断点层。
- **favicon**：公开页模板同样声明 `<link rel="icon" href="/favicon.svg">`（沿用 §5 favicon 契约）。
- **模板类名 ↔ CSS 必须对齐**：骨架 `site.css` 必须覆盖包层 view 模板实际使用的全部类名（至少 `.site-header-inner`/`.site-brand`/`.hero-inner`/`.card-cover`/`.contact-list`/`.detail-*`/`.filter-bar`/`.pagination`），并提供容器宽度与居中、粘性导航、分区交替底色、卡片交互、页脚分栏与 `@media (max-width: 768px)` 响应式；测试对模板类名与 CSS 选择器做差集断言，缺一类即失败（2026-12-03 实测：只有令牌骨架导致页面近乎无样式）。
- **可空日期渲染（2026-12-03）**：公开模板中的 `published_at` 等可空 DATETIME 必须用 `{$field|format_date='Y-m-d'}`（或所需格式）渲染；禁止裸 `|date`，因为 ThinkPHP 会生成 `strtotime(null)`，PHP 8.2 报 deprecated/ErrorException。`format_date()` 由企业官网骨架固定在 `app/common.php`，写操作同时保证发布态有发布时间。
- **默认 RBAC 约定（2026-12-03 用户确认，覆盖此前"无 RBAC"方案）**：企业官网 schema 现有 **13 表**（2026-12-07 按 `corporate-site-full/database/schema.sql` 只读核对，表清单见 `PROJECT-CONSTITUTION.md` §九 9.2；原「10 表」为 2026-12-03 历史口径），含 `yc_role`/`yc_rule`/`yc_admin_role`/`yc_role_rule`，全部带 `deleted_at`（全表软删除契约）；默认角色「普通用户」(code=`user`) 与「管理员」(code=`super`)，`super` 全放行、普通用户未授权节点不可访问。`AdminAuth` 顺序为 401 → CSRF 419 → 节点权限 403；`admin:bootstrap` 绑定管理员角色；存量管理员首次登录若无任何角色则自动绑定管理员角色。`rule:scan`/`rule:grant` 已注册，后续可从后台新增角色与授权。用户执行 `php think migrate`（增量文件 `database/migrations/001_rbac.sql`）导入后登录链即可工作。
- **后台 SPA 路由前缀与登录落点（2026-12-03 定义，2026-12-12 修订）**：企业官网后台所有前端路由都在 `/admin` 下（`router.js` 父路径 `/admin` + 子路径）；禁止裸 `/dashboard`（后端只有 `/admin/<path>` SPA 入口，裸路径 404 白屏）。登录成功与 `/admin/` 根路径不得硬编码 `/admin/dashboard`：统一调用 `utils/admin.js` 的 `firstAllowedAdminPath(routes)`，按 `currentAdmin.menus` / `isSuper` 取首个可见子页（超管仍落仪表盘，普通角色无仪表盘权限时落用户中心）。包层固定 `resources/admin/src/views/Login.vue`、`router.js`、`utils/admin.js`，改落点时同步包层 + 实例 + 重新 `npm run build` + 测试断言。
- **后台菜单 ↔ 路由一致（2026-12-03）**：`AdminLayout.vue` 菜单项只能是 `router.js` 已注册路径（dashboard/news/categories/products/cases/settings）；云仓遗留的库存预警 `/admin/warnings`、操作日志 `/admin/logs` 必须移除，禁止菜单指向无路由路径造成白屏。
- **GET/HEAD 不得带 body（2026-12-03）**：`utils/request.js` 先把 method 转大写再判断 CSRF（api 层多用小写 `get`/`post`）；GET/HEAD 参数用 `URLSearchParams` 拼到 URL，不写 `options.body`；其余方法才 `JSON.stringify(body)`。包层固定该文件，云仓公共层不改。
- **用户管理与新增入口（2026-12-03）**：后台必须有用户管理页（`/admin/users`），对应 `api/admin/users` 列表/新增/编辑/重置密码/删除与 `api/admin/roles` 角色列表；列表带回 `role_ids` 供编辑回填，角色写入 `yc_admin_role`。新闻表单必须提供真实分类下拉（`category_id` 来自 `/api/admin/news-categories`），默认选中首个分类；新闻/分类/产品/案例列表页必须有“新增”按钮并调已有 `create*` API。只暴露路由+API 而没有页面入口视为未完成；基本操作（编辑/删除/重置密码/分类选择）默认具备，不另行询问。包层固定控制器、路由、前端页面与 API 文件，改一处必须同步实例并重建 SPA。
- **验证器基本能力固化（2026-12-03）**：控制器调用的校验入口必须在包层可用——`app/validate/BaseValidate.php` 固化 `goCheck(array $data)`，按子类 `$rule`/`$message` 支持 `require`/`max:n`/`number`/`in:a,b`，失败统一抛 `ApiException(422)`。生成项目的基本新增/编辑必须真实可用，不能以“方法未定义”500 交付。
- **分页契约（2026-12-03）**：后台列表 API 必须用 `BaseController::paginate()` 输出 `{list,total,page,page_size}`；禁止裸 `->paginate()`（序列化成 `{data:[...]}`，前端 `useTable` 读 `res.data.list` 会得到空列表白屏）。新闻/产品/案例控制器已在包层固化。
- **企业官网 preset 固化基线（2026-12-03，生成结果可预期）**：包层 `skeleton.corporate.js` 固定以下文件与行为，新项目直接沿用，不允许再靠模板猜测：后端 `BaseValidate`(goCheck)、`User`/`News`/`Product`/`CaseController`、`AuthService`(登录/自动绑角色/me 返回 csrf)、`AdminAuth`(RBAC)、`AdminBootstrap`、13 表 schema（表清单见 `PROJECT-CONSTITUTION.md` §九 9.2）+ `migrations/001_rbac.sql`、`route/app.php`；前端 `router.js`、`AdminLayout.vue`、`Login.vue`、`utils/request.js`、`utils/status.js`、`components/StatusTag.vue`、`users`/`news`/`products`/`cases`/`categories` 页面与 `users.api.js`；公开站 `site.css`。
- **列表页基本操作 + 状态映射（2026-12-03 固化）**：所有后台列表页默认具备「新增/编辑/删除」完整操作；状态字段禁止直接显示原始枚举，统一走 `utils/status.js` 映射（`published`→发布、`draft`→草稿、`on_sale`→上架、`off_sale`→下架）与 `StatusTag.vue`。新增页面模式必须同时带操作列与中文状态，测试逐页断言。任何新增模式先固化到包层并同步实例/测试/契约，再交付。
- **CSRF token 全链路（2026-12-03）**：登录响应、`me()` 响应都必须返回 `csrf_token`；路由守卫每次用 `me().data.csrf_token` 调 `setCsrfToken()`，`me()` 缺该字段会把 token 清空，导致后续 POST/PUT/DELETE 全部 419。`me()` 在 session 无 token 时生成并写回。**单一 token 源**：`Login.vue` 必须 `import { setCsrfToken } from '../utils/request'`，不能从遗留 `api.js` 导入——两个模块各有私有 `csrfToken` 变量，登录页设到 `api.js` 时写操作用的 `utils/request` 仍为空，必 419。
- **用户中心与自助改密（2026-12-06）**：企业官网后台必须有「用户中心」栏目（`/admin/profile`），当前登录用户可查看自己的账号信息并修改自己的密码；对应 `POST /api/admin/profile/password`（请求 `old_password`/`new_password`/`confirm_password`）。后端只从 Session 取当前 admin id，禁止接收前端传入的目标用户 id；必须 `password_verify` 校验旧密码、新密码至少 10 位、两次输入一致、不得与旧密码相同，再用 `password_hash` 写回并通过 `OperationLogger::log()` 记 `user.password.change`，日志 detail 只允许出现账号 id，禁止记录任何密码明文或哈希。该控制器方法标 `@auth false`（已登录即可改自己的密码，不要求 RBAC 节点），但仍受 AdminAuth 的登录与 CSRF 校验。前端页面用 `PageContainer` + `el-card` + `el-form`/`el-form-item` + `form-narrow`/`ctrl` + 中文校验规则，提交走 `auth.api.js` 的 `changePassword()`，不得在页面里写 URL 或直接用 `fetch`。标题由路由 `meta.title` 提供，页面内不写 `<h2>`；菜单图标在 `menuIcons.js` 注册 `profile`。这条是用户中心唯一基线，新项目生成后必须自带，禁止只加路由/API 而没有页面入口。
- **角色管理（2026-12-09）**：后台固定带「角色管理」栏目 `/admin/roles`，用 `PageContainer` + `useTable` + `PaginationBar` + 搜索栏基线（§3.3）；角色字段沿用 `yc_role` 的 `name/code/remark/sort/status`，时间可见且空安全，状态中文映射，禁止显示原始枚举。`super` 角色只读（禁止编辑/删除/改授权），删除已分配用户的角色须先解除。菜单授权弹窗只列 `yc_rule` 中 `type='menu'` 的已启用节点，写 `yc_role_rule`，不触碰 `rule:grant` 登记的操作节点；**勾选框文案必须取路由 `meta.title` 的栏目名（菜单标题唯一数据源），禁止把 `node` 字符串或 `yc_rule.title` 直接当用户标签**，并按路由 `meta.group` 生成可勾选树（父级如「内容管理」为分组节点，提供搜索过滤、展开/折叠、全选/全不选、父子联动；保存时只取叶子节点 id，不把分组写进权限），未注册路由的历史节点不展示；布局用自有 `tokens.css` 令牌，不引入外部项目的权限表/图标体系；写操作统一 `OperationLogger::log()`，detail 只放短摘要，禁止记录凭据。所有请求走 `roles.api.js` → `request()`，页面禁止裸 `fetch`。
- **新增模式回写**：以后公开站出现新的样式模式（表单、页脚多栏等），先补本节与参考文档再写代码（§4.6.2）。

---

## 6. 已知待办（契约尚未覆盖/尚未收敛的部分）

| # | 事项 | 状态 |
|---|---|---|
| 1 | `useTable.js` 的 `pageSize` 未发给后端 | ✅ 已完成（2026-12-02，`fetcher({page, page_size})`） |
| 2 | `users/index.vue` 迁移到标准列表页骨架 | ✅ 已完成（2026-12-02，去 es-crud-page / fetchData / 裸 httpRequest） |
| 3 | `router.js` 与 `AdminLayout.vue` 菜单合为单一数据源 | ✅ 已完成（2026-12-02，子路由 `meta.title/icon` 驱动菜单与面包屑，见 §8.5） |
| 4 | 搜索栏抽成公共组件 | 部分完成——`PageContainer` 提供 `search` 插槽（§8），但各页仍是手写 el-form，待逐页迁移 |
| 5 | 契约校验脚本覆盖以上所有规则 | ✅ 已落地（`scripts/validate-contract.js`），6 处存量违规已清零 |
| 6 | 所有页面迁移到 `PageContainer` 统一页面壳 | ✅ 已完成（2026-12-02，6 个后台页已迁移；Login 为独立登录卡片页不套壳） |
| 7 | Element Plus 中文 locale 唯一入口（§5.1） | ✅ 已完成（2026-12-02，`main.js` + 生成器模板 + C8 校验） |

> 这些待办不是"契约空白"，是"契约已定义但代码未收敛"。生成新代码时按契约写，不要照抄这些历史页面的错误写法。

---

## 7. 违反契约的后果与处理

- 生成器侧：`scripts/validate-contract.js <目录>` 静态扫描，命中规则即报错
- CodeBuddy 侧：`AI-CODE-DISCIPLINE.md` §4.6 把它列为硬规则，违反即作废重做
- 发现存量违规：报告，不自行改（除非用户授权），不要"顺手修一下"扩大范围

---

## 8. 布局契约（2026-12-02 新增，界面从草稿到产品）

**借鉴来源**：[REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md)（vue3-element-admin 页面壳/令牌化规范）。

### 8.1 统一页面壳

所有**列表页**必须用 `src/components/PageContainer.vue` 包裹，分区固定顺序：

```
PageContainer(title="页面标题" description="可选描述")
  ├─ #header    （可选：自定义标题区；不传则用 title prop）
  ├─ #actions   （可选：页头右侧操作区）
  ├─ #search    （可选：搜索栏，手写 el-form inline）
  ├─ #toolbar   （可选：工具栏，如"新增"按钮）
  ├─ 默认插槽   （表格，必须是 el-table）
  └─ #footer    （分页，必须是 PaginationBar）
```

**禁止**：
- 页面自己写 `<h2>` / `<div class="header">` 等标题结构——标题统一由 `PageContainer` 的 `title` prop 渲染
- 不用 `PageContainer` 就自己拼 `div + padding`
- 分区顺序打乱（如分页在表格上面）

### 8.2 布局令牌

只用 `tokens.css` 里的布局令牌，页面不写死 padding/gap：

| 令牌 | 用途 |
|---|---|
| `--page-padding` | 页面容器内边距 |
| `--page-gap` | 页面分区间距 |
| `--page-bg` | 页面容器背景 |
| `--stack-gap` | 页脚与表格的间距 |

对应类：`.page-container` / `.page-header` / `.page-search` / `.page-toolbar` / `.page-footer`

### 8.3 分页契约（2026-12-02 已增强）

`PaginationBar` 是唯一分页控件，契约：
- `layout` 固定 `total, sizes, prev, pager, next`；`sizes` 默认 `[10,20,50]`
- 每页条数用 `page-size` + `size-change`，切换后由 `useTable.setPageSize` 回第 1 页重取
- 页码用 `page` + `change`，总数变化导致越界时 `useTable` 自动回退到末页
- 列表页不得自己拼分页参数，统一从 `useTable` 暴露 `pageSize`/`setPageSize` 透传
- 分页文案（`Total`/`条/页`）由 §5.1 的中文 locale 统一提供，禁止在 `PaginationBar` 内写死文案或另配 locale

### 8.4 迁移清单（按此顺序，每页独立验收）

| 顺序 | 页面 | 复杂度 | 状态 |
|---|---|---|---|
| 1 | `views/users/index.vue` | 低（刚重写过，结构最干净） | ✅ |
| 2 | `views/logs/index.vue` | 低（无搜索栏） | ✅ |
| 3 | `views/warnings/index.vue` | 低（无搜索栏） | ✅ |
| 4 | `views/products/index.vue` | 中（有搜索栏 + 工具栏 + 弹窗） | ✅ |
| 5 | `views/settings/index.vue` | 中（纯表单，非列表页，只套壳不套表格） | ✅ |
| 6 | `views/dashboard/index.vue` | 中（KPI 卡片布局） | ✅ |
| 7 | `views/Login.vue` | 低（独立登录卡片页，不套 PageContainer，仅视觉对齐） | 保持独立 |

### 8.5 后台框架契约（2026-12-02 新增）

**菜单/面包屑单一数据源**：子路由 `meta: { title, icon }` 是唯一来源，`AdminLayout.vue` 从 `router.options.routes` 读取生成菜单与面包屑，禁止在 Layout 里再手写菜单项或标题。图标只用 `@element-plus/icons-vue`。

**框架令牌**（`tokens.css`，不得在组件里硬编码颜色/尺寸）：

| 令牌 | 用途 |
|---|---|
| `--brand-color` | 品牌色（logo 标识、KPI 数字、登录标识） |
| `--aside-width` / `--aside-bg` / `--aside-text` / `--aside-active` | 侧栏宽度与配色 |
| `--header-bg` / `--header-height` | 顶栏背景与高度 |
| `--content-bg` | 内容区底色（灰） |
| `--card-bg` / `--card-radius` / `--card-shadow` | 页面壳卡片（白） |
| `--border-color` | 分隔线 |

**禁止**：`AdminLayout.vue` 用 inline style 写背景/宽高；页面自己写 `<h2>`（已由 §8.1 禁止）；卡片内再手写硬编码颜色。

**视觉层次**：灰底 `--content-bg` 上浮白卡片 `.page-container`（§8.2），搜索区底部分隔线、页脚顶部分隔线由 tokens.css 统一提供，页面不再自己加间距。

**仪表盘统计卡片（2026-12-03）**：后台首页必须使用 `.card-grid` + `.stat-card` 统计卡片展示新闻/产品/案例数量；每个卡片包含真实 Element Plus 图标、标题、数值和单位说明，颜色只用 `--el-color-{primary,success,warning}` 及其 light-9 变量，圆角/阴影复用 `--card-radius` / `--card-shadow`。禁止保留无样式的裸 `card / card-body / card-title / card-meta` 结构。

**仪表盘系统状态（2026-12-03 用户决策）**：后台首页除内容统计外，必须展示系统状态与系统信息。后端统一由 `SystemInfoService::detect()` 采集，并通过现有 `GET /api/admin/dashboard` 的 `data.system` 返回；前端必须展示数据库类型/库名/版本/字符集/连接状态、PHP 与框架版本、组件白名单支持状态、上传与日志等业务能力，并提供刷新入口。`status` 为 `healthy/degraded`，异常通过 `notices` 提示但不得让页面 500。严禁返回数据库账号、密码、主机、端口、绝对路径或 `phpinfo()`；组件检测只用固定白名单 `extension_loaded()`。

**登录页契约**（借鉴 `REFERENCE-2026-12-02-ADMIN-LAYOUT.md` §5，独立页面不套 PageContainer）：
- 桌面左右分栏：左 `.login-brand`（品牌渐变 + 网格纹理 + 主文案/特性，`flex: 0 0 60%`），右 `.login-card` 居中承载表单；底部版权页脚。
- 表单 `size="large"`，用户名/密码用 `User`/`Lock` prefix-icon，登录按钮 44px 满宽。
- 响应式：`@media (max-width: 1024px)` 改上下堆叠并隐藏 hero；`640px` 缩内边距。
- 颜色/圆角/阴影只用令牌；不引入主题切换、验证码、扫码登录等未定义功能。

**固化基线（2026-12-03 用户验收通过）**：`corporate-site-full` 的登录页与后台框架已确认可用，后续新项目按此生成。侧栏必须由路由 `meta.icon` 渲染真实 Element Plus 图标组件，菜单背景/文字/激活/悬停必须用 `--el-menu-bg-color` / `--el-menu-text-color` / `--el-menu-active-color` / `--el-menu-hover-bg-color` 绑定到框架令牌；禁止回到简单 `<el-card>` 登录页或手写无图标菜单。企业官网 preset 的后台品牌色固定 `#2563eb`，与 `yun_cang` 对齐；通用项目仍只认令牌，不在组件里硬编码颜色。

**图标兜底（2026-12-03）**：菜单图标解析必须有兜底链：`meta.icon` → 路由路径映射 → 统一默认图标（如 `Document`）。任何路由（包括后补的隐藏表单页）都不得出现无图标菜单项；`hidden: true` 的路由不进入菜单。

**复杂表单/编辑器（2026-12-03）**：字段较多的模块（新闻、产品）新增/编辑必须使用独立页面路由，不在列表页弹窗里完成；正文使用开源 wangeditor（`@wangeditor/editor` + `@wangeditor/editor-for-vue@^5.1.12`），封装为统一 `RichTextEditor.vue`，且必须显式引入 `@wangeditor/editor/dist/css/style.css`，否则工具栏/正文区严重错乱。表单至少覆盖标题/名称、分类、摘要、封面图、状态、正文；产品另有推荐开关。写操作必须同步保存 `cover_image`、`featured`、`summary` 等完整字段。

**文件管理/媒体资源库（2026-12-03）**：凡涉及正文图片、封面图、附件上传，必须提供后台“文件管理”栏目，分为图片、视频、音频、文档四类；图片支持 `jpg/jpeg/png/gif/webp`，视频支持 `mp4`，音频支持 `mp3`，文档支持 `txt/docx/xlsx/pdf`。所有上传统一走 `POST /api/admin/files/upload`，前端必须通过 `utils/request.js` 发送 `FormData`，以保持 CSRF token 单一来源；禁止 wangeditor 默认裸上传绕过统一请求层。上传即写入 `yc_files`，编辑器图片和文章封面必须引用文件库 URL，不得手填外站路径。文件删除必须检查正文与封面引用，禁止把被引用文件物理删除。文件管理页必须具备搜索、分类筛选、分页、预览、复制 URL、删除确认与空状态。

**所有新项目强制栏目（2026-12-03 用户决策，2026-12-05 升级）**：新闻分类、新闻管理、文件管理、日志管理、系统设置都是所有生成项目的后台基线；其中新闻分类、新闻管理、产品分类、产品管理、案例管理等内容型模块在侧栏统一归入“内容管理”一级栏目（子项），路由路径与 API 路径保持不变，通过 `meta.group = '内容管理'` 聚合。产品分类必须有独立 CRUD，产品新增/编辑的分类下拉只读取 `yc_product_categories` 启用项，禁止手填文本或复用新闻分类。内核骨架必须无条件注入对应控制器、服务、迁移、API、页面、路由与菜单，侧栏必须支持 `el-sub-menu` 分组渲染。任何 preset 不得移除这些能力，只允许在包层做增强覆盖。生成结构校验必须把这些栏目关键文件列为必需文件，并校验分组标记存在。

**产品分类树（2026-12-05 新增）**：产品分类固定最多三级，只允许产品挂启用叶子分类；`yc_product_categories` 必须提供 `parent_id` / `level` / `path`，`yc_products` 必须提供 `category_id` 与 `ancestor_ids`。分类列表展示层级与完整路径，父级选择必须排除自身和后代，后端必须阻止父级成环、三级以上新增、删除仍有子分类的分类。迁移必须新增 `007_product_category_tree.sql`，禁止修改已应用的 `006_product_categories.sql`。

**日志管理契约（2026-12-03）**：后台必须提供 `/logs` 菜单与 `GET /api/admin/logs` 接口，读取 `yc_operation_logs`；页面至少支持关键词、动作、管理员、日期范围筛选和分页，展示操作人、动作、对象、摘要、IP、时间。摘要由 `detail` JSON 安全序列化，必须兼容嵌套数组，禁止把数组当字符串导致 500。关键新增/编辑/删除/上传操作必须通过统一 `OperationLogger::log()` 写入日志；日志表必须有 `deleted_at`，并提供 `log:cleanup` 清理命令。

**系统设置契约（2026-12-03 用户决策）**：后台必须提供 `/system-settings` 菜单与 `/api/admin/system-settings` 接口，使用 `yc_settings` 的三个 JSON 键：`system.upload.global`（总开关、全局单文件上限、单次数量、hash 去重）、`system.upload.categories`（四类资源的启用状态、允许格式、分类大小）、`system.maintenance`（日志保留天数、是否记录系统设置变更）。前端文件管理页和 `FilePicker` 必须从 `GET /api/admin/files/categories` 读取启用分类与 `accept`，不得硬编码；选中文件后必须在界面显示待上传项（文件名/大小/分类上限）并按分类配置即时校验格式与大小，校验失败不得发起上传请求；后端 `FileService` 必须按同一配置校验上传总开关、分类启用、扩展名白名单、精确 MIME、分类/全局大小取小值和 hash 去重。`log:cleanup` 必须读取 `system.maintenance.log_retention_days`，系统设置保存是否写操作日志由 `log_settings_changes` 控制。

**用户中心契约（2026-12-06）**：后台固定带「用户中心」栏目 `/admin/profile`，与「用户管理」并存——前者是当前登录用户自助改自己的密码，后者是管理员重置他人密码，禁止合并或互相替代。自助改密的接口、校验、日志与页面基线见 §5.2「用户中心与自助改密」条款；生成器骨架 `skeleton.corporate.js`、`templates-corporate` 的 api/controller/service/route 模板、`scripts/validate-contract.js` 与两条测试必须同步覆盖，少一层视为未完成。

**后台菜单权限（2026-12-09）**：后台菜单由 `router.js` 的已注册子路由单一数据源生成，每个可见菜单项必须声明 `meta.node`（与 `RuleNode::node()` 一致，如 `news/index`、`role/index`）；无 `node` 的页面（如用户中心）对所有登录用户可见。`me()` 返回当前管理员的 `admin.menus`（可访问 menu 节点数组）与 `admin.is_super`；`AdminLayout.vue` 只渲染 `is_super` 或命中 `menus` 的菜单，分组无可见子项则整组隐藏。前端过滤只解决「看不见」，不得替代后端 `AdminAuth` 的 403 节点校验。角色管理页负责给角色勾选 `yc_rule` 中 `type='menu'` 的节点，禁止逐按钮授权；super 角色始终可见全部菜单且不可编辑。

---

## 相关文档

- [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) — §4.6 契约优先纪律、§4.9 跨文件契约自检（后端/工具链 7 类规则）
- [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md) — 违反契约的真实案例
- [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) — 新会话必须先读契约
- [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md) — 当前主交接（产品分类树与后续基线来源；公开站视觉契约来源见历史基线 `HANDOFF-2026-12-03-RUNTIME-CLOSED.md` §5.2）
