# 项目宪法（开局底座）

**性质**：本项目唯一「开局底座」，也是**唯一必读入口文档**。AI 每次接手（包括新会话、换模型）先读本文件，即可获得目录、技术栈、命名、常用命令与禁区，以及 §七 开源参考摘要、§八 重复模式台账、§九 生成物数据库事实索引，**不需要靠对话上下文重新教一遍**。
**地位**：本文件只陈述稳定事实与硬边界；业务规则与写码约定以 `FRONTEND-CONTRACT.md`（前端）/ `AI-CODE-DISCIPLINE.md`（纪律）为准，代码落点以 `CODEBASE-MAP.md` 为准。冲突时以契约/纪律为准，本宪法不另立第二套权威。
**加载**：CodeBuddy 自动加载 `CODEBUDDY.md` 与 `.codebuddy/rules/`（`alwaysApply: true`）；本文件由二者指向，是 CodeBuddy 会话的权威入口。仓库根目录另有一行指路的薄 `AGENTS.md`，仅供其他 AI 工具跨工具定位，**不另立规则、不作为 CodeBuddy 的约束入口**（查证见 `dev_log.md` §19.33 附近）。
**更新**：2026-12-07（原开源技术摘要与重复模式台账的结论并入 §七 / §八，两份独立文档已撤销，本文件为唯一必读底座）。

---

## 一、目录与仓库边界

| 路径 | 角色 | 写入权限 |
|---|---|---|
| `D:\software\vibe-fullstack-agent` | **工具仓库（生成器）**，本宪法所在 | 正常工作区 |
| `D:\software\corporate-site-full` | **企业官网实例**（当前已验证后台） | 本阶段已授权修改 |
| `D:\software\yun_cang` | 云仓实例 / 公共骨架来源 | **工作区外**，写入需用户额外授权 |

工具仓库内部：

| 目录 | 作用 |
|---|---|
| `src/` | 生成器内核：`index.js`、`init.js`、`preset-loader.js`、`skeleton*.js`、`cross-file-checks.js`、`workspace.js` |
| `src/templates/`、`src/templates-corporate/` | 模板层：各 7 个子目录的 `profile.json` + `.tpl` |
| `presets/`、`profiles/` | preset 包与项目规格（新增项目类型只加包，不改 `src/` 内核） |
| `scripts/` | `validate-contract.js`（C1–C10）、`validate-project.js`、`build-skeleton-public.js` |
| `test/` | `node --test` 全量断言（当前 129 条） |
| 根目录 `*.md` | 契约 / 纪律 / 落点地图 / 技术摘要 / 交接 / 参考 / 流水 |

实例内部：`app/`（ThinkPHP 控制器/服务/模型/验证器/中间件）、`route/app.php`、`database/schema.sql` + `migrations/`、`resources/admin/src/`（Vue 后台）、`public/admin/dist/`（构建产物）、`view/`（公开站模板）。

---

## 二、技术栈（固定，不擅自升级）

| 层 | 技术 |
|---|---|
| 生成器 | Node.js（ESM，`node --test` 原生测试），**零运行时依赖**；模板为 JSON profile + `.tpl` 占位符 |
| 生成物后端 | PHP 8.x + ThinkPHP 8 + MySQL 8，表前缀 `yc_`，Session 认证（非 JWT），迁移用 `php think migrate` |
| 生成物后台前端 | Vue 3 + Vite + Element Plus + `vue-router` + `@element-plus/icons-vue`；`es-plus/vue3` 只经 `main.js` 桥接；富文本 wangeditor |
| 请求层 | 原生 `fetch` 封装 `utils/request.js` 的 `request(method, url, body)`；`credentials: 'same-origin'`，非 GET 自动带 `X-CSRF-Token` |
| 样式 | `styles/tokens.css` 的 CSS 变量令牌；**不引入** SCSS 变量体系、UnoCSS、Tailwind、暗色主题 |
| Shell | **一律 `pwsh`（PowerShell 7+）**，不用 `powershell.exe`（中文脚本乱码） |

未安装/未启用的能力不臆造：TypeScript 仅规划未执行；`agent-browser` CLI 当前不可用，UI 验收用 IDE 内置浏览器。

---

## 三、命名约定（照抄，不自创）

| 对象 | 约定 |
|---|---|
| 前端 API 模块 | `src/api/<module>.api.js`，导出函数基于 `request()`；页面只 import 函数，**不写 URL** |
| 前端页面 | `src/views/<模块>/index.vue`（列表）、`form.vue`（独立表单页） |
| 路由 | 全部挂在 `/admin` 父路径下；`meta: { title, icon, group? }`；`meta.title` 是菜单/面包屑**唯一数据源** |
| 页面标题 | 由 `PageContainer` 的 `title` prop 渲染，页面内**禁止**自写 `<h2>` |
| 分页参数 | **唯一** `page` / `page_size`；禁止 `pageIndex` / `per_page` / `limit` |
| 列表解包 | 只经 `useTable` 读 `res.data.list`，页面不得自己解包 |
| 后端控制器 | `app/controller/api/<Name>.php`，命名空间 `app\controller\api` |
| 数据表 | `yc_` 前缀；时间字段 `created_at` / `updated_at` / `deleted_at`；软删除靠 `deleted_at`（多数表无 `status`） |
| 密码 | `password_hash(..., PASSWORD_DEFAULT)` + `password_verify()`；**禁止** md5 与自定义哈希 |
| 操作日志 | `OperationLogger::log(request(), '<action>', '<target_type>', $id, [...])`，`detail` 只放短摘要 |
| 中文文案 | 错误提示、按钮、状态映射一律中文；状态禁止直接显示原始枚举 |

---

## 四、常用命令（可直接复制）

```powershell
# 生成器：全量测试 / 语法 / 公共骨架 / 契约校验
cd D:\software\vibe-fullstack-agent
node --test test/*.test.js                                     # 期望 129/129 fail=0
node --check <改过的 .js 文件>
node scripts/build-skeleton-public.js --check                 # 29 条逐字节一致
node scripts/validate-contract.js D:\software\corporate-site-full\resources\admin\src
node scripts/validate-contract.js D:\software\yun_cang\resources\admin\src   # 存量只读核对

# 实例：PHP 语法 / 迁移 / 构建
cd D:\software\corporate-site-full
php -l <改过的 .php 文件>
php think migrate                                             # 期望「没有待执行的迁移」
cd D:\software\corporate-site-full\resources\admin
npm run build                                                 # 产物 public/admin/dist
```

**验收证据链**：命令必须真跑、输出必须真看，失败立刻停，不连试三次、不自行换方案（`AI-CODE-DISCIPLINE.md` §5 / 规则 5）。前端 UI 改动必须浏览器实测（IDE 内置浏览器，`127.0.0.1:8000`），控制台 0 error / 0 warn。判断 URL 存在性用 HTTP 状态码探测（如 `/api/admin/me` 401 vs 不存在 404）或直接读 `route/app.php`，不用 `get_routes` 零结果作判据。

---

## 五、禁区（违反即作废）

**代码禁区**
- 不重新 `node src/index.js --init` 生成 `yun_cang`（会覆盖 8 轮人工修复）；不改 `yun_cang` 的 `app/` 公共层、数据库结构、`route/app.php`、`.env`。
- 新增项目类型只加 preset 包，**不改 `src/` 内核**。
- 不改 `src/skeleton.public.js`（由 `build-skeleton-public.js` 生成）。
- 不写第二套实现：页面不得裸 `fetch`/`axios`、自造分页参数、自写分页组件、第二套 `el-config-provider`。
- 后台五栏目基线不可裁剪：新闻分类 / 新闻管理 / 文件管理 / 日志管理 / 系统设置；仪表盘系统信息只读脱敏，禁止泄露账号/密码/主机/端口/绝对路径或调用 `phpinfo()`。

**流程禁区**
- 不擅自 `npm install` / `composer require`（装依赖需用户明确批准）。
- 不生成真实 `.env`、密码、secret 或默认管理员凭据。
- 不 `git commit` / `push` / `reset` / `checkout .`，是否提交由用户决定。
- 一次只做一件事；一个补丁只改任务卡列明文件，发现存量违规只报告不顺手修。
- **禁止「整仓参考」「把整个仓库看一遍」式投喂**（规则 9 / 纪律 §4.17）：先读摘要与索引，再按层取目标模块。

**其他**
- 写 `D:\software\yun_cang` 需额外授权；MCP 只用于验收/排障，生成器主链路 `src/*` 不接 MCP。
- 日志管理页的 IDE Web Error（`getBoundingClientRect` null）用户已明确「那就不改它」，不要诊断或修复。

---

## 六、开工检查单（按顺序，命中即停）

1. 读 `CODEBASE-MAP.md`：命中改动落点 → 直接动手，**不再全仓扫描**（纪律 §4.16）。
2. 写前端代码前读 `FRONTEND-CONTRACT.md`；契约里有的照抄，没有的写完必须回写契约。
3. 需要开源参考时**只读本文件 §七**，按目录索引 → 目标模块 → 具体片段分层取用（纪律 §4.17）。
4. 查本文件 §八：同一需求第 3 次出现，走模板/脚本/skill，不再重花一遍调研成本（纪律 §4.18）。
5. 改动同步三层：生成器/契约源头 + 当前实例 + 契约/纪律/测试/文档。
6. **按改动范围选跑验收**（2026-12-07 用户确认，已落盘 `CODEBUDDY.md` §四）：改业务代码才跑第四节全套命令并贴完整命令与关键输出；纯文档 / 规则改动按最小动作处理，只跑最小必要命令或只读回核对，不跑全套验收；前端 UI 改动另需 `127.0.0.1:8000` 浏览器实测。命令必须真跑、输出必须真看，失败立刻停，不连试三次、不自行换方案。

---

## 七、开源参考摘要（2026-12-07 并入；原独立摘要已撤销）

**用途**：借鉴后台布局 / 样式 / 登录页 / Element Plus 配置时，本节是唯一投喂入口；本节只陈述「外部项目提供了什么」，**本项目该怎么写**以 `FRONTEND-CONTRACT.md` / `AI-CODE-DISCIPLINE.md` 为准。取证 2026-12-02。

### 7.1 项目身份与本地原文

| 项目 | 许可证 | 与本项目关系 |
|---|---|---|
| `youlaitech/vue3-element-admin` `@master`（Vue3+Vite7+TS+Element Plus+UnoCSS+Pinia+动态路由+RBAC，配套 ThinkPHP `youlai-think`） | MIT | **主参考**，技术栈最接近 |
| `pure-admin/vue-pure-admin` | MIT | 辅助，仅看目录组织 |
| `StartBootstrap/startbootstrap-agency` v7.0.12（Bootstrap 5.2.3 静态模板） | MIT | 企业官网公开站视觉参考 |

三个仓库已 `git clone` 到 `D:\software`（`vue3-element-admin` / `vue-pure-admin` / `startbootstrap-agency`），**不再从 GitHub / CDN 获取**。仅在本节不足时按「目录与函数索引 → 目标模块 → 具体片段」分层翻本地 clone；「整仓对照 / 参考整个仓库」类指令不照做，不整篇读 raw 原文。历史缓存 `REFERENCE-2026-12-02-ADMIN-LAYOUT.md`、`REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md`、`REFERENCE-vue3-element-admin-raw.scss`、`REFERENCE-corporate-site-STYLE-ANALYSIS.md`、`REFERENCE-corporate-site-agency-raw.css` 保留为备份。

### 7.2 关键模块索引（主参考，分层投喂第二层）

| 模块 | 路径 | 作用 |
|---|---|---|
| 页面分区样式 | `src/styles/page.scss` | `.page-container` / `.page-header` / `.page-search` / `.page-toolbar` 等 |
| 主题令牌 | `src/styles/theme.scss` | 边框、圆角、阴影、字阶 |
| 组件覆盖 | `src/styles/element-plus-overrides.scss` | input/select/textarea focus 三态、按钮焦点光环 |
| 布局框架 / reset | `src/styles/layout.scss`、`reset.scss` | 侧栏顶栏、全局 reset |
| 用户管理列表页 | `src/views/system/user/index.vue` | 列表页 DOM 分层范本 |
| 登录页 | `src/views/login/index.vue` | 左右分栏 + 大尺寸表单 |
| 分页组件 | `src/components/Pagination/index.vue` | `defineModel` + 统一 `pagination` 事件 |
| 根组件 / 应用状态 | `src/App.vue`、`src/stores/app.ts` | `el-config-provider`、Element Plus 中文 locale |
| 角色-权限分配（vue3-element-admin） | `src/views/system/role/index.vue` | 左右分栏 + 右侧权限表；分组行浅底色区分、关键字过滤保留祖先链、菜单名与权限项分列（2026-12-09 取证） |
| 角色-菜单授权（vue-pure-admin） | `src/views/system/role/index.vue`、`src/views/system/role/utils/hook.tsx` | 搜索框 + 展开/折叠、全选/全不选、父子联动 + `el-tree-v2`；`setCheckedKeys`/`getCheckedKeys` 回显与保存（2026-12-09 取证） |

> `src/styles/variables.scss`、`vendors.scss` 是 SCSS 变量与三方适配，不照搬。

### 7.3 本项目落地映射（写码时看这一节，权威在契约/纪律）

| 想要什么 | 直接用自有实现 | 契约/纪律 |
|---|---|---|
| 列表页页面壳 | `PageContainer.vue`（header/actions/search/toolbar/default/footer） | 契约 §8.1 |
| 分区间距 | `styles/tokens.css` 的 `--page-*`、`.page-*` | 契约 §8.2 |
| 分页 | `PaginationBar.vue` + `useTable`，参数 `page`/`page_size` | 契约 §2.2 / §8.3 |
| 搜索栏 | 手写 `<el-form inline :model="filters">` + 每控件包 `<el-form-item>`，查询按钮 `type="primary"` | 契约 §3.3、纪律 §4.14 |
| 表单 | `el-form` + `el-form-item` + `form-narrow` + `ctrl` + 中文校验 | 契约 §4 |
| 请求 | `utils/request.js` 的 `request(method,url,body)` | 契约 §1.1 |
| 控件焦点 / 中文 locale | `tokens.css` 三态令牌；`main.js` 唯一 `app.use(ElementPlus, { locale: zhCn })` | 契约 §5 / §5.1 |
| 菜单/面包屑 | `router.js` 的 `meta.title/icon` 单一数据源，`AdminLayout.vue` 自动生成 | 契约 §8.5 |
| 角色-菜单授权弹窗 | 只借 §7.2 两个本地 clone 的交互形态（搜索、展开/折叠、全选、父子联动、勾选树）；自有实现用 `el-tree` + `tokens.css`，不引入对方权限表/图标体系 | 契约 §5.2「角色管理」、§8.5 |

固定分区顺序：**header → search → toolbar → table → pagination → dialog**；间距一律走 CSS 变量，页面不硬编码 padding/margin。界面方向不未知时按纪律 §4.8 直接复用自有基线，开源项目只用于「方向未知或自有基线未覆盖」时找方向。

### 7.4 明确不可照搬

TS + UnoCSS + Pinia + 动态路由 + RBAC 整套框架；`page-content` grid（依赖对方 layout 高度体系）；去卡片化表格（本项目保留 border）；SCSS 变量体系 / 暗色主题；`el-config-provider` + 多语言 store（locale 唯一入口在 `main.js`）；主题/语言切换、验证码、扫码登录、演示账号。

### 7.5 踩过的坑（要点）

页面自写 `<h2>` 导致标题重复；分页显示 `Total` 因缺全局 `zhCn`；切每页条数不回第 1 页会查到空数据；总数变化页码越界白屏；强搬 `page-content` grid 出滚动塌陷；只有令牌骨架没有 CSS 选择器导致页面近乎无样式；把约 1500 行 raw 原文整篇喂给模型；开源资料找不到用户中心仍反复全仓搜。

### 7.6 许可证与合规

三个项目均 MIT：商用 / 修改 / 分发须保留版权声明与 MIT 许可文本。本地 raw 缓存含第三方源码片段，不得整体复制进生成物或对外分发，引用具体片段须附带版权/许可声明；本项目落地的是「模式 + 自有 `tokens.css` / `PageContainer.vue` 实现」，未做法务审查。取证基于 `@master`（2026-12-02）与 Agency `v7.0.12`，上游可能变更；追加取证记录本地路径 / 分支 / 日期。`youlai-think` 后端许可证未单独核验，引入任一依赖都会改变依赖树，按纪律 §4.8 禁止。

### 7.7 已确认未覆盖（**不要再检索**）

用户中心 / 个人中心 / Profile / UserCenter / 账号设置、修改密码 / 旧密码校验 / 密码策略、搜索栏按钮配色、表单校验规则、后端 RBAC 权限节点与 `@auth false` 实现、自助改密接口、操作日志规范——在三份参考与本节中均 **0 命中**。唯一「用户相关页面」记录是 `src/views/system/user/index.vue`（管理员管理他人账号的列表页）。**例外（2026-12-09 取证）**：两个本地 clone 有「角色-菜单授权界面」（交互形态见 §7.2 新增索引），不等于后端 RBAC 实现已覆盖；只借 UI 形态，不做二次全仓扫描。其余需求方向不未知，直接读 `CODEBASE-MAP.md` 命中自有落点动手。

### 7.8 新增开源项目时的产出模板

只产出一份同结构摘要（身份 / 模块划分 / 关键实现 / 本项目落地映射 / 踩过的坑 / 许可证风险 / 已确认未覆盖），并回写本节索引；禁止「整仓源码逐文件说明」「全量目录树」「raw 原文转述」作为中间产物。

---

## 八、重复模式登记表（2026-12-07 并入；原独立台账已撤销）

**用法**：开工检查单第 4 步查本节；同一需求出现第 2 次时登记，第 3 次起**必须走已登记资产**（模板 / 脚本 / 常量 / 校验 / skill），不得再重新全仓调研（纪律 §4.18）。

| # | 重复出现的需求 | 次数 | 已登记资产（第 3 次起直接取用） | 禁止再做的事 |
|---|---|---|---|---|
| 1 | 新增/修改后台栏目页面与路由 | ≥3 | `CODEBASE-MAP.md` §二 落点清单；`CORPORATE_*_VIEW` 常量 + 映射表 + `CORPORATE_ROUTER` + `CORPORATE_MENU_ICONS` | 不再派 agent 全仓找「页面该放哪、菜单怎么注册」 |
| 2 | 搜索栏间距/按钮配色统一 | 2 | 纪律 §4.14、契约 §3.3、`validate-contract.js` C9、两条遍历测试；基线 `views/logs/index.vue` | 不再逐页人工比对搜索栏 DOM |
| 3 | 认证/密码类能力 | ≥3 | `CODEBASE-MAP.md` §四；`AuthService` + `@auth false` + `OperationLogger` 套路；C10 | 不再重新查 Session/RBAC/CSRF/密码哈希 |
| 4 | 契约校验新增规则 | ≥3 | `scripts/validate-contract.js` 的 C 系列骨架；末尾追加 `problems.push` 并在契约 §7 登记 | 不新建第二个校验脚本 |
| 5 | 三层同步 + 基线数字更新（含文档合并后的入口同步） | ≥4 | `CODEBASE-MAP.md` §一（已登记宪法 §七/§八 落点）；`PROJECT-CONSTITUTION.md` §七/§八；`CODEBUDDY.md` §四、HANDOFF §二/§六、`NEW-SESSION-PROMPT.md`；`test/skeleton.test.js` 入口登记/防复活断言 | 不再逐个 Grep 找哪些文档写了测试数；文档合并或撤销后不得漏改入口登记断言 |
| 6 | 参考开源项目做界面/样式 | ≥3 | **本文件 §七（唯一投喂入口）**；`CODEBASE-MAP.md` §三 | 不再爬 CDN、不读 1500 行 raw 原文、不全仓扫 REFERENCE |
| 7 | 调研结论落盘/防遗忘断言（含入口防复活） | 3 | `CODEBASE-MAP.md` §一 + 本节（§七/§八）+ `test/skeleton.test.js` 入口登记与**防复活断言**（已是可执行资产） | 不再新开一套「索引文档」或第二套校验脚本 |
| 8 | 后台列表页标准骨架 | ≥3 | `PageContainer.vue` + `useTable` + `PaginationBar.vue`；契约 §3.2 / §8.1 | 不再手写表格/分页/解包 |
| 9 | 公开站视觉参考 | 2 | `REFERENCE-corporate-site-STYLE-ANALYSIS.md` + 契约 §5.2 | 不再现爬 Bootstrap |
| 10 | 浏览器实测证据链 | ≥4 | IDE 内置浏览器 `127.0.0.1:8000`；HTTP 状态码探测 + CDP `Runtime.evaluate` + `BrowserConsole` + `BrowserNetwork` | 不再靠 `php -l` 或 build 成功宣称 UI 通过 |

**第三次执行模板**：① 读 `CODEBASE-MAP.md` 命中落点列文件清单 → ② 读本节「资产」列既有实现照抄结构 → ③ 改生成器源头 + 实例 + 契约/纪律/测试/文档 → ④ 跑验收 + 浏览器实测贴真实输出 → ⑤ 产生新结论则回写 `CODEBASE-MAP.md` / 本节。

**判定口径**：按需求意图而非字面判断（如「加改密页面」与「加用户中心」同属认证能力）；登记写清次数与证据，避免把一次性偏好误记成长期规则。
**升级路径**：第 3 次出现且资产仍是「文档 + 手工照抄」时升级为可执行资产——能校验的进 `validate-contract.js` C 项 + 测试断言，能生成的进 `src/` 骨架常量 / `templates*/profile.json`，能一键跑的进 `scripts/`，需跨会话固定流程的做成 skill（需用户明确要求才创建）。
**边界判据（2026-12-07 回写）**：文档治理类防遗忘断言落 `test/skeleton.test.js`（读仓库根目录文档）；`scripts/validate-contract.js` 的 C 系列入参是 `<admin-src-dir>`、只扫生成物前端源码，不得把仓库文档校验塞进 C 项或另建第二套校验脚本（纪律 §4.6 / 登记表 #4）。三文档合并后测试层仍读已撤销文件导致用例 125 `ENOENT`，说明「文档合并或撤销」必须同步入口登记断言；该断言已固化为可执行资产，本项无需再升级。

---

## 九、生成物数据库事实（唯一索引，2026-12-07 新增）

**性质**：本节只做索引。**表结构的唯一事实源是实例 `corporate-site-full/database/schema.sql` 与 `database/migrations/*.sql`**；业务规则仍以 `FRONTEND-CONTRACT.md` / `AI-CODE-DISCIPLINE.md` 为准。历史 HANDOFF / HINDSIGHT / `dev_log.md` / RUNBOOK 里的旧口径（表数、测试数、迁移序号）是当时的记录，保留不改，不用本节批量同步。

### 9.1 表与字段约定

- 前缀 `yc_`；时间字段 `created_at` / `updated_at` / `deleted_at`；软删除靠 `deleted_at`（`yc_admins` 无 `status`）。
- 密码列 `password_hash` + `password_hash(..., PASSWORD_DEFAULT)` / `password_verify()`，模型 `$hidden` 隐藏；禁止明文 / md5 / 自定义哈希，长度下限 10 位。
- 状态字段禁止显示原始枚举，走 `utils/status.js` + `StatusTag.vue` 中文映射；公开页可空日期用 `format_date`，禁止裸 `|date`（PHP 8.2 `strtotime(null)` 报错）。

### 9.2 表清单（2026-12-07 只读核对 `schema.sql`）

现有 **13 张** `CREATE TABLE`：

| 分组 | 表 |
|---|---|
| 内容 | `yc_news_categories`、`yc_news`、`yc_product_categories`、`yc_products`、`yc_cases` |
| 文件 / 日志 | `yc_files`、`yc_operation_logs` |
| 配置 / 账号 | `yc_settings`、`yc_admins` |
| RBAC 四表 | `yc_role`、`yc_rule`、`yc_admin_role`、`yc_role_rule` |

- 产品分类树：`yc_product_categories` 带 `parent_id` / `level` / `path`，`yc_products` 带 `category_id` / `ancestor_ids`；最多三级，产品只挂启用叶子分类。
- RBAC：`schema.sql` 的 `INSERT IGNORE` 写入默认角色「普通用户」`code=user`（未授权节点不可访问）与「管理员」`code=super`（全放行）；`super` 是权限判断常量，存量管理员首次登录无角色时自动绑定管理员角色；`yc_admin_role` / `yc_role_rule` 外键级联删除，四表全带 `deleted_at`。
- **口径已统一（2026-12-07 用户确认）**：`FRONTEND-CONTRACT.md` §5.2 原写「schema 固化为 10 表」（2026-12-03 历史口径），现已按实例 schema 更正为 13 表并指向本节 9.2；历史 HANDOFF / HINDSIGHT / `dev_log.md` / RUNBOOK 里的旧表数仍保留不改。

### 9.3 三块业务表

| 表 | 约定 |
|---|---|
| `yc_settings` | 三个 JSON 键 `system.upload.global`（总开关 / 单文件上限 / 单次数量 / hash 去重）、`system.upload.categories`（四类启用状态 / 允许格式 / 分类大小）、`system.maintenance`（日志保留天数 / 是否记录设置变更）；`setting_key` 唯一 |
| `yc_files` | 媒体统一入库，`category` = image/video/audio/document；上传走 `FormData` + `utils/request.js` 保 CSRF 单一来源，禁止编辑器裸上传；删除前检查正文与封面引用；格式/大小/开关只从 `GET /api/admin/files/categories` 读，禁止硬编码 |
| `yc_operation_logs` | `OperationLogger::log(request(), '<action>', '<target_type>', $id, [...])`；`detail` 只放短摘要 JSON 且兼容嵌套数组，**禁止记录密码 / token / 整包请求体**；`log:cleanup` 读 `system.maintenance.log_retention_days` |

### 9.4 迁移与命令

- 实例 `database/migrations/` 现存 6 个增量文件：`001_rbac.sql`、`002_files.sql`、`004_operation_logs.sql`、`005_system_settings.sql`、`006_product_categories.sql`、`007_product_category_tree.sql`。**`003` 编号归属（2026-12-07 只读取证）**：公共骨架 `src/skeleton.content.js:737` 定义 `003_content_modules.sql`（新闻分类 / 新闻 / 文件资源），`src/skeleton.js:280` 将其列为通用项目必需文件；企业官网 preset 的 `src/skeleton.corporate.js` 映射表不含该文件，其基础 `schema.sql` 已含 `yc_news_categories` / `yc_news` / `yc_files`。因此实例编号 001→002→004 是**既有 preset 分叉导致的编号跳过，非文件丢失**；实例中未找到 `applied.log`，不作推断。
- 新能力只追加新序号迁移，**禁止修改已应用迁移**（产品分类树因此另开 `007`，不改 `006`）；`php think migrate` 要求复跑幂等、无待执行迁移。
- 新环境验证已闭环（HANDOFF §五）：空库全量迁移、007 sha1 一致、`applied.log` 含 007、复跑幂等、字段/索引齐备。
- 命令：`cd D:\software\corporate-site-full; php think migrate`。建库与应用专用账号由使用者准备，**不生成真实 `.env` / 密码 / secret / 默认管理员凭据**。

### 9.5 脱敏与禁区

- 仪表盘 `data.system` 只返回数据库类型 / 库名 / 版本 / 字符集 / 连接状态、PHP 与框架版本、组件白名单状态与业务能力；**禁止返回账号、密码、主机、端口、绝对路径，禁止 `phpinfo()`**；组件检测只用固定白名单 `extension_loaded()`。
- 本节只读核对实例文件，不改 `schema.sql` / `migrations/` / `config/database.php`；`yun_cang` 在工作区外，本节不涉及写入。
