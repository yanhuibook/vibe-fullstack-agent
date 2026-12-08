# 新会话 Prompt（直接复制）

**用途**：开新会话/换 AI 接手时，把下面整段复制过去。内容自包含，不需要对方先知道项目背景。
**配套**：CodeBuddy 项目会自动加载 [CODEBUDDY.md](CODEBUDDY.md)（指路 + 纪律摘要）；本文是人工复制版开场白，两者职责不同、不互相复制内容。
**更新**：2026-12-06（与 `HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md` 同步——产品分类三级树闭环、搜索栏统一基线、用户中心自助改密、调研结论落盘地图）

---

## 复制区（从下一行开始，到本文末尾的 ``` 之前）

````text
先读以下六份文档，读完再动手；只按最小必要区段读，不要全文通读：
范围纪律：①开局先读 `PROJECT-CONSTITUTION.md`（目录/技术栈/命名/命令/禁区，并含 §七 开源参考摘要、§八 重复模式台账）与 `CODEBASE-MAP.md`（落点），命中落点直接改，禁止再派 Explore 全仓扫描骨架/模板/参考/实例（纪律 §4.16）；②参考开源项目**只读** `PROJECT-CONSTITUTION.md` §七，按目录索引→目标模块→具体片段分层取用，**「参考整个仓库/整仓对照」这类指令不照做**，不爬 CDN、不从 GitHub 拉取（三个仓库已在 `D:\software` 本地 clone）、不整篇读 raw 原文（纪律 §4.17）；③查宪法 §八，同一需求第 3 次起走已登记资产（纪律 §4.18）；④调研得出新结论必须当次回写地图/宪法 §七/§八。其余按 HANDOFF §一/§二/§三/§五/§六，纪律 §4.6–§4.18/§7.7，契约 §3.3/§5.1/§5.2/§8.3/§8.5；dev_log.md / project_steps.md 只按 §号定位对应段落，不要全文读取；确需全文先说明并获授权。
1. D:\software\vibe-fullstack-agent\PROJECT-CONSTITUTION.md（项目宪法——开局底座，含 §七 开源摘要 / §八 重复台账）
2. D:\software\vibe-fullstack-agent\CODEBASE-MAP.md（代码落点地图——三层同步位置、开源参考已核查结论、认证/密码/日志事实、既有分叉、验收命令）
3. D:\software\vibe-fullstack-agent\HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md（最新交接，主入口）
4. D:\software\vibe-fullstack-agent\HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md（12-06 产品分类三级树复盘）
5. D:\software\vibe-fullstack-agent\AI-CODE-DISCIPLINE.md（纪律总纲，重点 §4.6–§4.18、§7.7）
6. D:\software\vibe-fullstack-agent\FRONTEND-CONTRACT.md（前端统一契约——写前端代码前必读，契约里有的照抄不许自造）

确认以下事实，不要重做：
- 2026-12-01：MCP 接入、用户管理、preset 改造 P1–P4b（96/96）已完成；不要重做 P1–P4b、S5 骨架化/PHPStan/真实 --init/用户管理前后端。
- 2026-12-02：契约优先 + 6 处违规归零、界面产品化四步、favicon 三层修复、输入 focus、全局 reset、分页中文、MCP/P0 闭环、`yun_cang/verify.ps1` 六闸门 6/6 PASS 已完成。
- 2026-12-03：企业官网 `corporate-site` preset 补全闭环（7 模块模板全固化 + 真实生成 125 文件 + build 成功）；`/api/admin/users` 端到端用户确认通过；`get_routes` 平替按实测修订（HTTP 状态码探测优先）。
- 2026-12-03 下午：企业官网运行期 6 类缺陷已全部闭环（`deleted_at`、`PublicView`、控制器路径/别名、`.env`/README/`composer` 等），测试 110/110 fail=0，6 个公开页冒烟通过；不要重做。
- 新增项目类型只加包不改 src/ 内核（本次两处地基例外已授权：init.js `.svg` 白名单、skeleton.js 可选 `allowedCommands`）；契约优先：契约里有的照抄，没有的才写并回写契约。
- 地基优先：一处修复同步生成器源头 + 实例 + 文档/契约/测试三层。
- 生成是受边界约束的复用：已生成模块优先作为经验参考，边界一致处直接复用；不在已验证边界外任性发挥。
- 模块完整度：先列字段/时间/状态/CRUD/搜索/分页/错误提示清单再写码；时间可见且空安全、状态中文映射，禁止缺胳膊少腿。
- 五栏目全局基线：所有新建项目后台固定带“新闻分类 / 新闻管理 / 文件管理 / 日志管理 / 系统设置”；文件分类只有图片、视频、音频、文档，格式/大小/启用状态在系统设置统一维护；编辑器图片、文章封面、视频/音频/文档上传全部走 `yc_files` 与统一 `FormData` 请求层；关键写操作必须写入 `yc_operation_logs`。
- 仪表盘系统信息：后台首页必须同时展示内容概览和系统状态，服务端 `SystemInfoService::detect()` 通过 `data.system` 返回数据库类型/库名/版本、PHP/框架版本、组件白名单状态和业务能力；禁止泄露数据库账号、密码、主机、端口、绝对路径或调用 `phpinfo()`。
- 产品分类三级树：分类最多三级，产品只挂启用叶子分类；列表/表单显示完整路径，产品保存写入 `category_id` / `category` / `ancestor_ids`；父级选择排除自身和后代，父级改名级联刷新后代路径；迁移只新增 `007_product_category_tree.sql`，不要改 `006_product_categories.sql`。
- 后台 UI 基线：新项目按已验收的左右品牌登录页 + 路由生成带图标侧栏 + `--el-menu-*` 配色令牌生成，不用简单卡片登录或无图标手写菜单。
- 搜索栏统一基线：所有带搜索的栏目照抄 `views/logs/index.vue`——`#search` 内手写 `<el-form inline :model="filters">`，每个控件（含查询/重置按钮）单独包 `<el-form-item>`；「查询」/「搜索」按钮一律 `type="primary"` 蓝色，「重置」保持默认。纪律 §4.14、契约 §3.3、契约校验 C9 与测试均已固化，不要重做，也不要再写第二套搜索栏。
- 界面/样式先复用骨架/preset 与契约中已验证的自有基线；再读本地参考（REFERENCE-*.md / REFERENCE-vue3-element-admin-raw.scss / REFERENCE-corporate-site-*）；两者都没有且方向未知才爬，爬完落盘并固化。
- TypeScript 仅规划未执行，执行档①需我明确授权装依赖。

当前环境：
- 工具仓库：D:\software\vibe-fullstack-agent；生成项目：D:\software\yun_cang（写它需我额外授权）；企业官网实例：D:\software\corporate-site-full
- Shell 一律 pwsh，不用 powershell.exe

下一步只做新 HANDOFF「七、未闭环项」里我指定的任务，一次一件；目前剩余未闭环项只有下列两项 P1/P2：
- P1 新环境迁移验证 —— 已闭环（2026-12-06）：全新空库全量迁移、007 sha1 一致、`applied.log` 含 007、复跑幂等；空库必须先导入 `database/schema.sql` 再 `php think migrate`，见主交接 §五
- P1 清理 `FileService` 中已失效的 `private const CATEGORIES` dead code —— 已闭环：生成器骨架与实例均已删除常量，测试断言同步改查 `SystemSettingsService` 并加防复活断言
- P1 搜索栏统一基线 —— 已闭环（2026-12-06）：全部含搜索栏目照 `views/logs/index.vue` 基线统一间距与蓝色查询按钮，纪律 §4.14 / 契约 §3.3 / C9 校验 / 2 条测试已固化，不要重做
- P1 用户中心与自助改密 —— 已闭环（2026-12-06）：`/admin/profile` + `POST /api/admin/profile/password`，当前用户改自己密码；与 `/admin/users` 管理员重置他人密码并存；纪律 §4.15 / 契约 §5.2+§8.5 / C10 已固化，不要重做
- P1 生成后自检脚本 —— 已闭环（2026-12-03）：`scripts/validate-project.js` + `src/cross-file-checks.js` + `src/init.js` 写盘前拦截，纪律 §4.9 与测试覆盖，不要重做
- P1 TypeScript 方案（仅规划，用户 2026-12-07 明确「先不做」；执行需明确授权装依赖）
- P2 工具仓库数据库文档整理 —— 已闭环（2026-12-07）：`PROJECT-CONSTITUTION.md` §九 为唯一索引，契约 §5.2 表数统一为 13 表，历史文档旧口径保留，不要重做

改业务代码才跑新 HANDOFF「六、验收命令」全套命令并贴完整命令与关键输出；纯文档 / 规则改动按最小动作处理，只跑最小必要命令或只读回核对，不跑全套验收（2026-12-07 用户确认，已落盘 `CODEBUDDY.md` §四）。
验收失败立刻停，不连试三次，不自己换方案重试。
不要 git commit / push / reset，是否提交由我决定。
````

---

## 使用说明

1. 开新会话后，把上面"复制区"里的 `text` 代码块**整段**发出去（不含外层 ```` 标记）。
2. 等对方读完五份文档并回报确认后，再指定 HANDOFF 文档里的具体任务；**不要一次给多个任务**。
3. 如果对方回报"已确认"但明显没读文档（比如问"要不要接 MCP"这种已经决策过的问题），直接把对应文档段落贴给它，不要让它重新评估。
4. 本 Prompt 与 `HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md` 保持同步；交接内容变化时同时更新两者。

## 相关文档

- [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md) — 当前主入口（本 Prompt 同步对象）
- [HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md](HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md) — 本阶段复盘
- [HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md](HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md) — 本阶段复盘
- [HANDOFF-2026-12-02-GATES-CLOSED.md](HANDOFF-2026-12-02-GATES-CLOSED.md) — 历史基线（闸门闭环）
- [HINDSIGHT-ARCHIVE-2026-12-02-MCP-LOCALE-VERIFY.md](HINDSIGHT-ARCHIVE-2026-12-02-MCP-LOCALE-VERIFY.md) — 上阶段复盘
- [HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md](HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md) — 历史基线（前端地基与界面产品化）
- [CODEBUDDY.md](CODEBUDDY.md) — CodeBuddy 自动加载入口（指路 + 纪律摘要）
- [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md) — 历史基线（preset 改造完成）
