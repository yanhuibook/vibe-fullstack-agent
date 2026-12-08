# 复盘归档：后台 UI 统一、用户中心与成本控制规则（归档 2026-12-07）

**性质**：只读复盘归档。记录「为什么这么定、踩过什么坑、最终基线是什么」，不替代交接文件。
**交接入口**：[HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)
**流水**：[dev_log.md](dev_log.md) §19.71–§19.74（工作记录于 2026-12-06，本归档补记于 12-07）
**适用仓库**：`D:\software\vibe-fullstack-agent`（生成器）与 `D:\software\corporate-site-full`（实例）
**归档范围**：仅本文件。按用户「先归档 / 最小动作」要求，未改动任何必读入口、未跑验收命令。

---

## 一、一句话结论

四轮工作把「搜索栏统一 → 用户中心自助改密 → 调研结论落盘 → 成本控制四规则」串成一条线：前两轮是业务功能，后两轮是**因用户两次批评 token 成本过高**而补的规则层；最终基线为测试 129/129、契约 44 文件通过、构建成功、浏览器 0 error/0 warn。

---

## 二、时间线

| 阶段 | dev_log | 用户诉求 | 落地结果 |
|---|---|---|---|
| 搜索栏统一 | §19.71 | 各栏目搜索项间距与按钮颜色统一，参考日志管理；查询按钮蓝色；写进纪律 | 5 个栏目统一 `el-form inline` + `el-form-item`，查询按钮 `type="primary"`；纪律 §4.14、契约 §3.3、C9、2 条测试 |
| 用户中心 | §19.72 | 后台加用户中心，特别是修改密码；可参考 GitHub 开源项目 | 新增 `/admin/profile` + `POST /api/admin/profile/password`；纪律 §4.15、契约 §5.2/§8.5、C10、测试断言 |
| 调研结论落盘 | §19.73 | 「花上千万 token，知识却没沉淀，下次还要再花」 | 新建 `CODEBASE-MAP.md`；纪律 §4.16；三个必读入口置顶登记；机器断言 |
| 成本控制四规则 | §19.74 | 摘要落盘 / 分层投喂 / 项目宪法 / 重复两次就沉淀 | 新建 `REFERENCE-OPENSOURCE-DIGEST.md`、`PROJECT-CONSTITUTION.md`、`REPETITION-REGISTRY.md`；纪律 §4.17/§4.18；alwaysApply 规则 9/10/11 |

---

## 三、最终基线与文件清单

**基线**：`node --test test/*.test.js` 129/129 fail=0；`validate-contract.js` 企业官网 44 文件 / 云仓 26 文件均通过；公共骨架 29 条一致；5 个 PHP `php -l` 通过；`php think migrate` 无待执行；`npm run build` 成功。

| 类别 | 文件 |
|---|---|
| 业务代码（生成器） | `src/skeleton.corporate.js`、`src/templates-corporate/{api,controller,service}/profile.json`、`route/route.tpl`、`scripts/validate-contract.js`(C9/C10)、`test/p4b-corporate.test.js`、`test/skeleton.test.js` |
| 业务代码（实例） | `app/service/AuthService.php`、`app/controller/api/Auth.php`、`route/app.php`、`resources/admin/src/{api/auth.api.js,router.js,utils/menuIcons.js,views/profile/index.vue}` |
| 契约/纪律 | `FRONTEND-CONTRACT.md` §3.3/§5.2/§8.5、`AI-CODE-DISCIPLINE.md` §4.14–§4.18 |
| 知识资产 | `CODEBASE-MAP.md`、`REFERENCE-OPENSOURCE-DIGEST.md`、`PROJECT-CONSTITUTION.md`、`REPETITION-REGISTRY.md`、`.codebuddy/rules/vibe-fullstack-agent-core.md` 规则 9/10/11 |
| 入口/流水 | `CODEBUDDY.md`、`NEW-SESSION-PROMPT.md`、`HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md`、`dev_log.md` §19.71–§19.74 |

---

## 四、关键决策

1. **自助改密与管理员重置并存**：`/api/admin/profile/password`（当前用户改自己，`@auth false`）与 `/api/admin/users/<id>/password`（管理员改他人）不合并；身份只从 Session `admin_id` 取，禁止前端传目标 id；日志 detail 只含 id，不记密码。
2. **不现爬开源**：本地已落盘的 `youlaitech/vue3-element-admin` 分析只覆盖布局/登录页/样式/locale，**没有** Profile/改密/搜索栏配色章节；方向不未知，按纪律 §4.8 复用自有基线。
3. **不用 `AGENTS.md`**：`CODEBUDDY.md:5` 与 §19.33 已查证 CodeBuddy 用 `CODEBUDDY.md` + `.codebuddy/rules/`；另建会形成第二套权威，改用 `PROJECT-CONSTITUTION.md` 并由自动加载入口指向。
4. **C9/C10 条件触发**：C9 只扫含「查询」的 `#search`，C10 只在项目声明 `changePassword` 时要求页面，避免误伤云仓库量。
5. **「查过且没有」也是知识**：开源资料 0 命中的主题清单写进摘要与落点地图，防止下次重复全仓检索。

---

## 五、坑与根因

| 坑 | 根因 | 处置 |
|---|---|---|
| 搜索栏控件挤在一起 | 裸放 `el-input`/`el-button` 时 `tokens.css` 的 `.page-search .el-form-item { margin-right:20px }` 与 `row-gap:12px` 不生效 | 统一以 `views/logs/index.vue` 为基线，控件逐个包 `el-form-item` |
| 查询按钮是白色 | 缺 `type="primary"` | 文案为「查询」/「搜索」一律 primary，「重置」保持默认 |
| 自助改密被 RBAC 挡 403 | 未登记节点对非 super 一律拒绝 | 控制器方法加 `@auth false`（仍要求登录 + CSRF） |
| 手动 fetch 改密全返回 419 | 未带 `X-CSRF-Token`；页面自身 `request.js` 才自动注入 | 浏览器实测走页面表单，得到 422「当前密码不正确」 |
| 测试总数从 129 骤降到 107 | 同作用域重复声明 `menuIcons` 导致整文件加载失败 | 复用已有变量 |
| 骨架测试取不到 `auth.api.js` | 该文件由 `injectTemplates` 产出，`injectSkeleton` 的 byPath 里没有 | 断言移到模板测试结果 |
| **两轮各派 3 个 agent 全仓扫描，结论只留在对话** | 缺「防遗忘」层：没有单一落点索引 | `CODEBASE-MAP.md` + §4.16 + 入口登记 + 机器断言 |
| **纯规则建议却新建 3 文件、改 6 入口、跑全套验收** | 把「三层同步 + 证据链」机械套用到不产出代码的任务 | 用户明确要求最小动作；后续默认：纯文档只改 1 个文件、不扩入口、不跑验收 |

---

## 六、证据链（已真跑，见 §19.71–§19.74）

- `129/129 fail=0`、6 个 `node --check` 全 0、公共骨架 29 条一致、两处契约校验通过、5 个 `php -l` 通过、`php think migrate` 无待执行、`npm run build` 成功（20.48s）。
- HTTP：`POST /api/admin/profile/password` 401（路由存在）、`/api/admin/not-exist` 404、`GET /admin/profile` 200。
- 浏览器：用户中心侧栏入口、账号信息 + 修改密码两块、3 个密码框、`form-narrow`/3 个 `ctrl`、`h2: 0`；控制台 0 error/0 warn；页面表单提交得到 `422 {"code":422,"message":"当前密码不正确"}`（带 64 字符 CSRF token），真实密码未改动、表单已重置。

---

## 七、未决项与接手提示

1. **已决定（2026-12-07）**：三份文档「合并为一份」——开源参考摘要与重复模式台账并入 `PROJECT-CONSTITUTION.md` §七 / §八，两份独立原文撤销；必读入口由 8 项精简为 6 项。
2. **已决定（2026-12-07）**：项目纪律改为「改业务代码才跑 §六 全套验收；纯文档改动只跑最小命令」，已落盘 `CODEBUDDY.md` §四。
3. **已决定（2026-12-07）**：补一个只含一行指路的薄 `AGENTS.md`（跨工具通用），已创建；它只指路到 `PROJECT-CONSTITUTION.md` / `CODEBUDDY.md`，不另立规则。
4. 剩余历史未闭环：仅 P1 TypeScript 方案（用户 2026-12-07 明确「先不做」；执行档①需授权装依赖）。P2 工具仓库数据库文档整理已闭环（同日，宪法 §九 + 契约 13 表口径统一）。
5. 日志管理页 IDE Web Error（`getBoundingClientRect` null）用户已明确「那就不改它」，不要诊断或修复。
6. 全程未安装依赖、未生成凭据、未 `git commit` / `push` / `reset`；是否提交由用户决定。

**接手第一步**：读 `PROJECT-CONSTITUTION.md` → `CODEBASE-MAP.md` 命中落点，不要重新全仓扫描；参考开源只读宪法 §七；动手前查宪法 §八。
