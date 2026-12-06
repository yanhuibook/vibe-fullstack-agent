# 交接：企业官网 preset 补全闭环、MCP 平替修订与状态回写（2026-12-03）

**适用**：**历史基线**（2026-12-03 运行期闭环后）。当前主入口已升级为 [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)（产品分类三级树闭环）；本文保留 preset 补全、MCP 平替、状态回写阶段的原始记录。
**性质**：接续层文档。回答"现在到哪了、还能做什么、怎么验收"。
**历史基线**：[HANDOFF-2026-12-02-GATES-CLOSED.md](HANDOFF-2026-12-02-GATES-CLOSED.md)（MCP/P0 闭环、分页中文、S4 全量闸门）
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（§4.6 契约优先、§4.7 地基优先、§4.8 界面先查参考、§7.7 get_routes 平替）
**契约**：[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)（§5.1 中文 locale、§5.2 公开站视觉契约、§8.3 分页文案）
**流水**：[dev_log.md](dev_log.md) §19.37 + 12-03 续 · [project_steps.md](project_steps.md)

---

## 一、新会话开场白（直接复制给 AI）

```text
先读以下四份文档，读完再动手：
1. D:\software\vibe-fullstack-agent\HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md（最新交接，主入口；本文为历史基线）
2. D:\software\vibe-fullstack-agent\AI-CODE-DISCIPLINE.md（纪律总纲，重点 §4.6 契约优先、§4.7 地基优先、§4.8 界面先查参考、§7.7 get_routes 平替）
3. D:\software\vibe-fullstack-agent\FRONTEND-CONTRACT.md（前端统一契约，写前端代码前必读，契约里有的照抄不许自造）
4. D:\software\vibe-fullstack-agent\REFERENCE-corporate-site-STYLE-ANALYSIS.md（企业官网前台视觉参考映射）

确认以下事实，不要重做：
- 2026-12-01：MCP 接入、用户管理、preset 改造 P1–P4b（96/96）已完成；不要重做 P1–P4b、S5 骨架化/PHPStan/真实 --init/用户管理前后端。
- 2026-12-02：契约优先 + 6 处违规归零、界面产品化四步、favicon 三层修复、输入 focus、全局 reset、分页中文、MCP/P0 闭环、verify.ps1 六闸门 6/6 PASS 均已完成。
- 2026-12-03：企业官网 corporate-site preset 补全完成（7 模块模板全固化 + 真实生成写盘 125 文件 + npm install + build 成功）；/api/admin/users HTTP 层登录态 + CSRF 端到端测试用户确认通过；get_routes 平替方案按实测修订（HTTP 状态码探测优先）。
- 新增项目类型只加包不改 src/ 内核（本次两处地基例外均已授权并记录：init.js .svg 白名单、skeleton.js 可选 allowedCommands）；契约优先：契约里有的照抄，没有的才写并回写契约。
- 地基优先：一处修复同步生成器源头 + 实例 + 文档/契约/测试三层。
- 界面/样式先读本地参考（REFERENCE-*.md / REFERENCE-vue3-element-admin-raw.scss / REFERENCE-corporate-site-*）；本地没有才爬，爬完必落盘。
- TypeScript 仅规划未执行，执行档①需我明确授权装依赖。

当前环境：
- 工具仓库：D:\software\vibe-fullstack-agent；生成项目：D:\software\yun_cang（写它需我额外授权）；企业官网实例：D:\software\corporate-site-full
- Shell 一律 pwsh，不用 powershell.exe

下一步只做本文「五、未闭环项」里我指定的任务，一次一件。
每完成一项立即跑本文「三、验收命令」对应命令，贴完整命令与关键输出。
验收失败立刻停，不连试三次，不自己换方案重试。
不要 git commit / push / reset，是否提交由我决定。
```

---

## 二、当前基线

### 2.1 工作区

| 项 | 值 |
|---|---|
| 工具仓库 | `D:\software\vibe-fullstack-agent`（生成器，零依赖 Node ESM） |
| 生成项目（云仓） | `D:\software\yun_cang`（写它需额外授权） |
| 生成项目（企业官网） | `D:\software\corporate-site-full`（12-03 真实生成，125 文件，已装依赖、build 成功；建库跳过，浏览器验收由用户做） |
| Shell | 一律 `pwsh`，不用 `powershell.exe` |
| 测试 | 用 `node --test test/*.test.js`，不要用 `test/` 目录参数 |

### 2.2 已完成（不要重做）

- **2026-12-01**：MCP 接入（think8-mcp 18 工具、es-plus 19 工具）、用户管理前后端、preset 改造 P1–P4b。
- **2026-12-02**：契约优先 + 6 处违规归零；界面产品化四步；favicon 三层修复；输入 focus；全局 reset；分页中文；MCP/P0 闭环；`yun_cang/verify.ps1` 六闸门 6/6 PASS。
- **2026-12-03（本次）**：
  - **企业官网 preset 补全**：参考落盘（Start Bootstrap Agency v7.0.12 → `REFERENCE-corporate-site-agency-raw.css` + `REFERENCE-corporate-site-STYLE-ANALYSIS.md`）、契约 §5.2 与纪律 §4.8 回写；profile（5 表 + 9 公开页 + `visual_spec`）；`templates-corporate` 7 模块全固化（api/model/validate/controller/service/view/route）；`init-prompt-corporate.md`；骨架包层补 `site.css`/`PageContainer.vue`/完整布局令牌/命令白名单/`config/console.php`。
  - **两处内核地基修复**（用户授权）：`src/init.js` 白名单加 `.svg`；`src/skeleton.js` 加可选 `allowedCommands`（不传零回归，云仓 `LowStockEmail` 等保留）。
  - **真实生成验证**：`corporate-site-full` 写盘 125 文件、`npm install` 54 包、`npm run build` 成功。
  - **状态回写**：`/api/admin/users` 端到端测试用户确认通过（五份文档标记完成）；`get_routes` 平替按实测修订（HTTP 状态码探测优先，`explain_url`/`run_php` 限制说明）。

### 2.3 Git 状态

- 代码改动已在 HEAD `fe0c631`（2026-12-02 songx）；状态回写的 7 个 md 未提交。
- 是否 commit/push 由用户决定，AI 不做 git 操作。

---

## 三、验收命令

```powershell
# 1) 生成器全量测试：当前 110/110，fail=0
cd D:\software\vibe-fullstack-agent
node --test test/*.test.js

# 2) 前端契约校验：期望退出码 0，26 文件通过
node scripts/validate-contract.js D:\software\yun_cang\resources\admin\src

# 3) 企业官网后台构建：期望成功（仅 chunk >500kB 既有警告）
cd D:\software\corporate-site-full\resources\admin
npm run build

# 4) S4 全量闸门（云仓，六项）
cd D:\software\yun_cang
pwsh -NoProfile -File .\verify.ps1
```

**2026-12-03 收尾实测（12-03 当日复核测试 110/110 fail=0）**：`node --test test/*.test.js` **110/110 fail=0**；契约 26 文件退出码 0；`corporate-site-full` build 成功（11.58s，仅 chunk >500kB 警告）；企业官网生成 125 文件 + npm install 54 包。

---

## 四、文档索引

| 用途 | 文档 |
|---|---|
| **当前主入口** | [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)（本文降为历史基线） |
| **历史基线（preset 闭环）** | 本文 `HANDOFF-2026-12-03-CORPORATE-COMPLETE.md` |
| **历史基线（闸门闭环）** | [HANDOFF-2026-12-02-GATES-CLOSED.md](HANDOFF-2026-12-02-GATES-CLOSED.md) |
| **历史基线（前端地基）** | [HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md](HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md) |
| **历史基线（preset 改造）** | [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md) |
| **动手前纪律** | [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（§4.6/§4.7/§4.8/§7.7） |
| **前端统一契约** | [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)（§5.1/§5.2/§8.3） |
| **企业官网视觉参考** | [REFERENCE-corporate-site-STYLE-ANALYSIS.md](REFERENCE-corporate-site-STYLE-ANALYSIS.md) · [REFERENCE-corporate-site-agency-raw.css](REFERENCE-corporate-site-agency-raw.css) |
| **后台布局参考** | [REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md) · [REFERENCE-vue3-element-admin-raw.scss](REFERENCE-vue3-element-admin-raw.scss) |
| **操作手册** | [RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md) · [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md)（§6.2 get_routes 平替） |
| **TS 规划（未执行）** | [PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md) |
| **契约校验脚本** | `scripts/validate-contract.js <admin-src-dir>` |
| **知识沉淀规范** | [KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md) |
| **新会话开场** | [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) |
| **逐条流水 / 进度** | [dev_log.md](dev_log.md) / [project_steps.md](project_steps.md) |

---

## 五、未闭环项（从这里继续）

### P1 · 工程闸门（需授权）

| # | 事项 | 说明 |
|---|---|---|
| 3 | TypeScript 档①（观察态） | 装 `typescript`/`vue-tsc` + `tsconfig.json`（allowJs/checkJs:false）+ `typecheck` 脚本，接进**已存在的** `verify.ps1`；0.5–1.5h，独立于 build 不阻断。**需用户授权装依赖** |
| 5 | 生成后自检脚本（跨文件契约体检） | 做一套 preset-aware 规则，覆盖 `.env.example` ↔ `config/database.php`（`DB_*` 扁平变量）、`database/schema.sql` ↔ `BaseModel`/`SoftDelete`（`deleted_at`）、Service 字段名 ↔ schema 列、控制器 `view()`/`PublicView::fetch()` 路径 ↔ `view/*.html`、同名 `use app\model\X` ↔ `class X`、`composer.json` ↔ 运行时依赖（`topthink/think-template`）、README 命令 ↔ 注册命令。抽成纯函数供 `src/init.js` 写盘前拦截与 `scripts/validate-project.js <dir> --preset <name>` 事后体检共用；不装依赖、不写 `yun_cang`，预计 2–4h。执行仍需用户点名。编号 #5 避开历史 P1 #4 `verify.ps1`。 |

### P2 · 其他（需定义需求）

| # | 事项 | 说明 |
|---|---|---|
| ~~6~~ | ~~`get_routes` group 前缀缺陷~~ ✅ **已本地修复（2026-12-03）** | 补丁打在 `yun_cang/vendor/ymwl/think8-mcp/.../RoutesTool.php`（展开 group 前缀，`explain_url` 自动受益）；28 条路由验证全带 `api/admin` 前缀。**升级 vendor 或重启 MCP 前需注意**：composer install/update 会覆盖补丁需重打；CodeBuddy 需重启 think8-mcp 进程才加载新代码。详见 dev_log 与手册 §6.2 |

### P3 · 用户侧确认（AI 无法代劳）

| # | 事项 | 说明 |
|---|---|---|
| 7 | 企业官网建库与浏览器验收 | `corporate-site-full` 已生成 125 文件 + npm install + build 成功；建库按用户选择跳过（真实凭据由用户按 README 自行执行），浏览器逐页验收由用户做 |

**已完成（本阶段关闭）**：`/api/admin/users` HTTP 层登录态 + CSRF 端到端测试（2026-12-03 用户确认通过，未硬编码凭据）。

---

## 六、交接确认清单（接手人逐项打勾）

- [ ] 已读本文、纪律 §4.6/§4.7/§4.8/§7.7 与契约 §5.1/§5.2/§8.3
- [ ] 已确认 12-01/12-02/12-03 完成项不重做（含企业官网 preset 闭环、`/api/admin/users` 端到端）
- [ ] 已跑 §三 验收命令：110/110、契约 26 文件退出码 0、企业官网 build 成功
- [ ] 明白"地基优先"：一处修复同步生成器源头 + 实例 + 文档/契约/测试三层
- [ ] 明白界面/样式问题先读本地参考，本地没有才爬且爬完必落盘
- [ ] 明白 TypeScript 仅规划未执行，档①执行需用户授权装依赖
- [ ] 明白生成后自检脚本（P1 #5）尚未实现，当前靠骨架固化 + 测试断言兜底
- [ ] 明白 `get_routes` 平替用 HTTP 状态码探测优先，不信 `explain_url`/`run_php` 对组内路由的输出
- [ ] 不 git commit / push / reset，是否提交由用户决定
