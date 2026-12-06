# Vibe 全栈开发助手原型 0.8

一个本地 CLI 原型，包含已有项目补丁模式和新项目初始化模式：前者需输入 `APPLY` 才应用补丁，后者需输入 `CREATE` 才写入新目录。它调用 OpenAI-compatible Chat Completions 接口生成内容，不会自动运行测试、数据库操作或 shell 命令。

## 环境

- Node.js 20 或更高版本
- Git（应用补丁时使用）
- VS Code（编辑本项目和查看终端输出）
- 一个兼容 Chat Completions 的模型服务及其 API 凭据

## 在 VS Code 中启动

1. 解压项目并在 VS Code 选择 **File → Open Folder** 打开 `vibe-fullstack-agent`。
2. 在 VS Code 终端运行：

   ```bash
   npm test
   ```

3. 复制 `.env.example` 为 `.env`，填写模型服务地址、模型名和 API Key。不要把 `.env` 提交到 Git。
4. 先用演示模式检查启动：

   ```bash
   npm start -- --project /绝对路径/到/你的项目 --demo
   ```

5. 生成真实计划和补丁：

   ```bash
   npm start -- --project /绝对路径/到/你的项目
   ```

   Windows PowerShell 示例：

   ```powershell
   npm start -- --project "C:\\path\\to\\your\\project" --demo
   ```

   移除 `--demo` 即使用模型。首次建议指向一个可丢弃的 Git 测试项目。

## 原型边界

- 默认加载 `profiles/php-fullstack.json`；Python 配置尚未添加。
- 只把项目清单、少量根目录说明/依赖文件和用户指定的文件内容交给模型。
- 排除 `.env`、密钥文件、依赖目录、生成目录和 lock 文件。
- 补丁只能新增或修改项目内的文本文件；不支持删除、重命名、二进制补丁或依赖变更。
- 用户必须审阅计划和 diff，并输入大写 `APPLY` 才会修改文件。
- 测试、构建、安装依赖和部署均由用户在 VS Code 终端手动执行。
- 提示词不是安全边界；不要在没有文件系统隔离的环境中运行不可信代码。此原型不执行模型生成的 shell 命令。

## 管理员账号与注册策略

- 管理后台需要登录；公开网站页面不要求登录。
- 不生成自助注册页面、路由或 API；管理员账号通过一次性本地初始化流程创建。
- 不生成默认管理员账号或密码。管理员密码应只在本地输入，并使用 PHP `password_hash` 存储哈希。
- 管理后台使用服务端会话；商品与库存 API 需要登录，并保护修改操作。
- 生成器不会执行初始化命令；请先审阅项目内 README，再在本机操作。

## 配置

`.env` 示例：

```dotenv
VIBE_BASE_URL=https://api.deepseek.com
VIBE_MODEL=deepseek-flash
VIBE_API_KEY=你的DeepSeek_API密钥
VIBE_MAX_OUTPUT_TOKENS=32000
VIBE_THINKING=disabled
```

如使用其他供应商，应填写其 OpenAI-compatible API 根地址，并确认是否支持 `max_tokens` 和 `thinking` 字段；不支持 `thinking` 时删除 `VIBE_THINKING`。`VIBE_MAX_OUTPUT_TOKENS` 限制单次响应输出 token，默认 32000，可设置为 1024–65536；达到上限时 JSON 可能截断。每次模型调用结束后，CLI 会显示输入/输出 token 和 DeepSeek Flash/V4 Pro 的高峰、非高峰费用估算。费用估算基于程序内置价格表，不是美元消费硬上限，价格变化后需更新程序。

## 新建云仓商品库存管理项目（原型 0.8）

配置好 `.env` 后，在 VS Code 终端运行：

```bash
npm start -- --init ../yun-cang
```

该模式使用 `profiles/warehouse-mysql84.json` 作为固定需求，生成 ThinkPHP 模板公开站 + ThinkPHP JSON API + Vue 3/Vite 5/Element Plus 2.13.2 管理后台 + MySQL 8.4 的商品库存管理项目文件。它只接受新目录或空目录，预览文件列表后必须输入 `CREATE` 才写入。

> **命令行注意（2026-11-30 本机补记）：** 请使用裸 `init` 写法；`--init` 形式在本机 npm 下会被当成未知配置项。
>
> | 命令 | 结果 |
> |---|---|
> | `npm start -- -- init ../yun-cang` | ✅ 历史实测可用（程序识别裸 `init`；本轮未重跑） |
> | `npm start -- --init ../yun-cang` | ❌ 本机 npm 报 `EUNKNOWNCONFIG: Unknown cli flag: --init` |
> | `npm start --init ../yun-cang` | ❌ npm 报 `EUNKNOWNCONFIG: Unknown cli flag: --init` |
>
> 省掉 `--` 或被 npm 处理后，`--init` 会被当作 npm 自身配置项而拒绝。程序虽兼容两种 argv 形态，但本机请用 `npm start -- -- init <目录>`。

> **项目类型（preset）**：初始化默认使用云仓类型。要指定其他项目类型，可用裸参数 `preset <名称>`（如 `npm start -- -- init <目录> preset corporate-site`），程序会读取 `presets/<名称>.json` 清单，清单声明 profile、骨架模块与模板目录的路径。骨架模块需导出 `injectSkeleton` 与 `validateGeneratedStructure`，由生成器动态加载——新项目类型自带专属骨架与校验规则，内核零改动。名称只允许小写字母、数字和连字符（如 `corporate-site`），非法名称会被拒绝。若指定不存在的清单，程序会报错退出且不写入任何文件。体检脚本同样支持：`node scripts/validate-project.js <目录> --preset <名称>`。

> **生成之后怎么跑起来**：见 [RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md)。其中记录了本机环境基线（PHP 8.3.28 / Composer / MySQL 8.4.7 / Node 22）、七步初始化命令、常见报错对照表和定时任务配置，避免下次使用时漏步骤。

公开首页由 ThinkPHP 模板渲染，展示平台介绍、核心功能、来自 MySQL 的真实聚合统计卡片和“进入管理后台”按钮（跳转 `/admin/login`）；统计卡片为商品总数、商品分类、在售商品、库存预警，不显示用户姓名、头像、账户信息、SKU 或单个商品库存明细。帮助中心和联系我们也是公开模板页面。管理后台由 Vue SPA 实现，必须登录且不开放自助注册；后台包括仪表盘、商品、库存预警和系统设置。新增商品的分类下拉读取 MySQL 分类表，初始分类为：数码配件、电脑外设、影音设备、显示设备、智能家居、网络设备；默认分类由系统设置决定。数据库名默认 `yun_cang`，连接地址使用本机 `127.0.0.1:3306`。

**凭据安全：** 不要把数据库 root 密码放进提示词、生成文件或版本库。聊天里出现过的数据库密码建议更换；在本地 MySQL 创建仅访问 `yun_cang` 数据库的应用用户，并在生成项目的本机 `.env` 中填写。CLI 根目录的 `.env` 保存模型服务配置；生成项目只提供 `.env.example` 占位文件，不创建真实 `.env`。原型不会连接数据库、执行迁移、安装依赖或运行命令；这些步骤由你审阅 README 后在 VS Code 终端手动完成。数据库用户/密码不会发送给模型。

## 生成产物的骨架保证（S5 已完成）

首次把产物落地到 `D:\software\yun_cang` 时，运行期暴露了 6 类缺口。这些不再是「靠提示词祈祷」：

### 1. 固定骨架注入（`src/skeleton.js`）

以下文件内容完全确定，生成时**无条件覆盖**，模型写不写都不影响结果：

| 文件 | 作用 |
|---|---|
| `think` | 控制台入口，`php think` 系列命令依赖 |
| `.gitignore` | 忽略 `vendor`、`node_modules`、`dist`、`runtime`、`.env` |
| `config/{cache,log,view,route,cookie,lang}.php` | 框架必需配置；缺任一即启动失败 |
| `config/database.php` | 连接配置，`prefix` 固定 `yc_`（表名前缀约定，查询侧不手写前缀） |
| `app/middleware.php` | 注册 `SessionInit`，缺它请求上没有会话实例 |
| `public/router.php`、`public/.htaccess` | `php think run` 路由脚本与 Apache 重写 |
| `resources/admin/{index.html,vite.config.js,package.json}` | 后台源码在 Web 根之外，`base: /admin/dist/`，入口 `./src/main.js` |

S5 起固定骨架共 **44 个文件**（核心 15 + 公共层 29），由 `injectSkeleton()` 无条件写入；另有 **22 个参数化文件**由 `src/templates/{api,model,validate,controller,service,view,route}` 渲染后注入，覆盖模型产出的同路径文件。`scripts/verify-templates.js <module>` 可逐字节核对渲染产物与参考项目。

### 2. 写入前结构校验（`validateGeneratedStructure`）

命中任一条即**拒绝写入**并列出问题，不会留下半成品目录：

- 必需文件缺失
- 路由用了字符串控制器形式（`'Api\Auth/login'`）
- 登录路由出现在 `api/admin` 鉴权组之后
- 鉴权分组缺 `->middleware(...)`
- `api/admin` 分组缺 `->completeMatch()`（默认前缀匹配会让 `products/<id>/stock` 被 `products` 吞掉）
- `app/middleware.php` 未注册 `SessionInit`
- `config/database.php` 缺失或其 `prefix` 不是 `yc_`（表名前缀约定）
- `app/` 下出现漏前导反斜杠的 `think\...::` 引用（会被解析成当前命名空间下的类）
- 后台源码出现在 `public/` 内（只允许 `index.php`、`router.php`、`.htaccess`、`admin/dist/**` 与 `static/**` 下的常见前端静态资源）
- 后台入口脚本不是相对路径，或 `vite base` / `outDir` 与产物位置不匹配
- 把 `$request->session()` 当写入使用
- 命令类调用 `$this->ask()`
- 模板渲染产物残留 `{{var}}` 占位符

### 3. 事后体检脚本

已生成的项目（含手工改过的）可随时复检：

```bash
node scripts/validate-project.js ../yun_cang
```

输出结构问题清单，并列出「忽略注释后仍与骨架不同」的文件，便于发现被改坏的骨架。

自测：`node test/skeleton.test.js`（20 条），全部测试逐文件运行共 **71 条 / 71 通过 / 0 失败**；模板验收用 `node scripts/verify-templates.js <module>`。

### 4. 后端公共层（S2 已落地，S5 已并入骨架）

`D:\software\yun_cang` 自带的后端公共层（响应/异常/模型基类/校验基类/服务基类/RBAC）已由 S5-P1 并入 `src/skeleton.js`，新生成的项目会自带这些文件；实体模型、实体校验器、ProductService 及对应控制器/视图由参数化模板渲染。

| 路径 | 职责 |
|---|---|
| `app/BaseController.php` | `success()` / `fail()` / `paginate()` / `currentAdminId()` |
| `app/provider.php` | 容器绑定（全局异常处理器走这里，TP8 不读 `config/app.php` 的 `exception_handle`） |
| `app/exception/{ApiException,Handler}.php` | 业务异常 + 全局 JSON 异常输出（API 未匹配路径 404） |
| `app/support/{ApiCode,RuleNode}.php` | 错误码分段 / 权限节点命名与 `@auth` 注解解析 |
| `app/model/BaseModel.php` | 模型基类（骨架注入）；6 个实体模型由模板渲染 |
| `app/validate/BaseValidate.php` | 校验基类（骨架注入）；`ProductValidate` / `SettingsValidate` 由模板渲染 |
| `app/service/{BaseService,PermissionService}.php` | 列表 DSL + 事务模板 / RBAC 判定（骨架注入）；`ProductService` 由模板渲染 |
| `app/command/{RuleScan,RuleGrant}.php` | `php think rule:scan` / `rule:grant` |
| `app/common.php` | 全局函数（`now()`、`is_blank()`） |
| `phpstan.neon` | level 7 / phpVersion 80100；`yun_cang` 已装 PHPStan 并用 baseline 通过，详见 [PHPSTAN-SETUP-2026-11-30.md](PHPSTAN-SETUP-2026-11-30.md) |
| `database/migrations/002_rbac_role_rule.sql` | 补 S1 遗漏的「角色-节点」关联表 |

## 文档导航

| 文档 | 用途 |
|---|---|
| [CODEBUDDY.md](CODEBUDDY.md) | **CodeBuddy 自动加载入口**：必读文档指路 + 最高优先级纪律摘要 + 硬边界 + 验收命令；不复制权威文档，避免重复维护 |
| [.codebuddy/rules/](.codebuddy/rules/) | **CodeBuddy 项目规则（自动加载）**：10 条单主题规则（01–10：契约优先 / 地基三层 / 受边界复用 / 最小范围 / 验收证据 / 安全授权 / MCP 边界 / 后台基线 / 内容管理 / 迁移可移植性）；新开对话生效 |
| [ARCHITECTURE-PLAN-2026-11-27.md](ARCHITECTURE-PLAN-2026-11-27.md) | **架构治理计划**：表前缀、基类体系、前端公共层、闸门、骨架化（S1/S2/S3/S5 已完成；S4 中 PHPStan 已通过，ESLint/stylelint/verify.ps1 待做） |
| [HANDOFF-S2-2026-11-27.md](HANDOFF-S2-2026-11-27.md) | S2 交接与执行结果（开场白、任务拆解、环境限制、实测偏离） |
| [HINDSIGHT-ARCHIVE-2026-11-27-S2.md](HINDSIGHT-ARCHIVE-2026-11-27-S2.md) | **S2 后端公共层**复盘（P1–P9 逐项、两处 TP8 版本坑、RBAC 缺表、验证证据） |
| [KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md) | **知识沉淀规范（元文档）**：七层体系、沉淀动作链、四条原则、收尾 Checklist、命名约定——规定怎么把经验变成资产 |
| [HANDOFF-PRESET-2026-12-01.md](HANDOFF-PRESET-2026-12-01.md) | **多项目类型（preset）改造交接**：从"云仓专用"到"内核 + 可插拔类型包"；P1 最小改造任务卡（含可改文件、验收命令、禁止事项、回报模板） |
| [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) | **新会话 Prompt**：整段复制即可开场，自包含背景与硬边界（换 AI/新会话第一件事） |
| [MODULE-GENERATION-PROMPTS.md](MODULE-GENERATION-PROMPTS.md) | **新模块生成模板**：A 前端页 / B 前后端全功能 / C 只补后端 / D 只探查，四套可复制 Prompt + 三个必带坑提醒 |
| [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) | **前端统一契约（写前端代码前必读）**：网络出口、分页参数、列表页骨架、搜索栏、表单、样式令牌；契约里有的照抄不许自造，没有的才写新代码并回写契约 |
| [PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md) | **渐进式引入 TypeScript 规划（未执行）**：现状基线、es-plus 类型风险、tsconfig 配置、三档工作量（0.5–1.5h / 2–4h / 10–16h） |
| [REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md) | **开源后台布局规范调研**：vue3-element-admin 的页面壳/分区/令牌化/登录页规范，界面"从草稿到产品"的借鉴依据 |
| [REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md](REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md) | **开源样式分析 + 本地原文索引**：输入控件 focus 三态、滚动条/a/ul 重置的映射；界面样式问题先读这里，不现爬 |
| [REFERENCE-vue3-element-admin-raw.scss](REFERENCE-vue3-element-admin-raw.scss) | **vue3-element-admin 样式原文本地缓存**（8 个文件约 1495 行）：布局/样式类问题的证据来源 |
| [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md) | **当前主交接（产品分类三级树闭环）**：接手先读——基线、验收命令、文档索引、未闭环项 |
| [HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md](HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md) | **本阶段复盘**：三级树边界、007 迁移坑、接口/浏览器证据链与文件清单 |
| [HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md](HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md) | 历史基线（五栏目、系统设置与仪表盘系统信息闭环）：当前状态以 12-06 产品分类树交接为准 |
| [HANDOFF-2026-12-03-RUNTIME-CLOSED.md](HANDOFF-2026-12-03-RUNTIME-CLOSED.md) | 历史基线（企业官网运行期闭环与文档归档）：本阶段复盘、验收命令与旧版未闭环项 |
| [HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md](HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md) | **本阶段复盘**：运行期 6 类缺陷的根因、决策、证据链与文件清单 |
| [HANDOFF-2026-12-03-CORPORATE-COMPLETE.md](HANDOFF-2026-12-03-CORPORATE-COMPLETE.md) | 历史基线（企业官网 preset 补全闭环、MCP 平替、状态回写） |
| [HANDOFF-2026-12-02-GATES-CLOSED.md](HANDOFF-2026-12-02-GATES-CLOSED.md) | 历史基线（MCP/P0 闭环、分页中文、S4 全量闸门） |
| [HINDSIGHT-ARCHIVE-2026-12-02-MCP-LOCALE-VERIFY.md](HINDSIGHT-ARCHIVE-2026-12-02-MCP-LOCALE-VERIFY.md) | **本阶段复盘**：MCP 闭环、分页中文、verify.ps1 的决策/坑/证据链 |
| [HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md](HANDOFF-2026-12-02-FRONTEND-FOUNDATION.md) | **历史基线（前端地基与界面产品化完成后）**：上一阶段主交接 |
| [HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md](HINDSIGHT-ARCHIVE-2026-12-02-FRONTEND-FOUNDATION.md) | **12-02 前端阶段复盘**：契约优先、界面产品化、favicon、地基纪律 |
| [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md) | **历史基线（preset 改造完成后）**：生成器从"云仓专用"变为"内核 + 可插拔项目类型包"的原始交接 |
| [HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md) | **preset 架构改造复盘**：7 个决策、7 个坑、验证证据、从 71 到 96 条测试的演进 |
| [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md) | **用户管理表格空白修复复盘**：es-plus 字段映射根因（rows/records vs data/total）、方案 A 修复、build 验证、待浏览器确认 |
| [HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md) | **上午交接（历史基线）**：MCP 接入 + 用户管理 + 当时的未闭环项；preset 改造后的最新状态看上面的 PRESET-COMPLETE |
| [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) | **AI 生成代码纪律总纲**：8 条禁止、外包纪律、硬边界、可外包/必须人做清单、环境教训、三层验收、MCP 纪律、变更检查清单（接手先读） |
| [MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md) | **决策 D4**：要不要接 Element Plus / ThinkPHP 的 MCP 省 token（含实测分桶、成本公式、验证实验；2026-12-01 回填 E1 实测与实施状态） |
| [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md) | **已装的两个 MCP**（think8-mcp 18 工具 + es-plus 19 工具）安装/配置/自然语言问法/工具全表/stdio 直调示例/排障清单/用户管理端到端实验 |
| [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md) | **2026-12-01 归档**：MCP 接入 + 用户管理全功能的最终基线、时间线、四类坑、决策依据、完整文件清单、接手人继续项 |
| [LOCAL-MODEL-评估-2026-11-28.md](LOCAL-MODEL-评估-2026-11-28.md) | **决策 D5**：MiniCPM5-1B 这类端侧模型能干什么（8K 窗口算术、离线降级档、实验设计） |
| [HANDOFF-CODEBUDDY-2026-11-30.md](HANDOFF-CODEBUDDY-2026-11-30.md) | **外包交接**：6 张可独立执行的任务卡（含验收命令、禁止事项、回报模板） |
| [PROMPTS-CODEBUDDY-2026-11-30.md](PROMPTS-CODEBUDDY-2026-11-30.md) | **可直接复制粘贴**的 prompt：通用开场 + 6 张卡自包含版本 + 异常跟进话术 |
| [HINDSIGHT-ARCHIVE-2026-11-30-S3-AND-S5P1.md](HINDSIGHT-ARCHIVE-2026-11-30-S3-AND-S5P1.md) | **S3 前端公共层 + S5-P1** 复盘（含外包 12 张卡、桩测方法、ACL 事故） |
| [HANDOFF-S5-2026-11-30.md](HANDOFF-S5-2026-11-30.md) | **S5 开工交接（历史）**：P2 开始前的基线、拆解与环境限制 |
| [HINDSIGHT-ARCHIVE-2026-11-30-S5-COMPLETE.md](HINDSIGHT-ARCHIVE-2026-11-30-S5-COMPLETE.md) | **S5 完成归档**：P2–P4、真实 `--init`、PHPStan 的处理与踩坑 |
| [HANDOFF-S5-COMPLETE-2026-11-30.md](HANDOFF-S5-COMPLETE-2026-11-30.md) | **S5 完成交接**：最终状态、验收命令、未闭环项、新会话开场白 |
| [SKELETON-S5-CHECKLIST.md](SKELETON-S5-CHECKLIST.md) | S5 骨架核对表（84 行：常量/参数化/项目特有；表格为开工前快照） |
| [RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md) | 落地手册：环境、七步初始化、报错对照表、修复详情（6.10 为公共层用法） |
| [project_steps.md](project_steps.md) | 进度勾选清单 |
| [dev_log.md](dev_log.md) | 开发日志（第一至第十八阶段） |
| [HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md](HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md) | 首次生成与 8 类故障复盘 |
| [HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md](HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md) | **S1 数据库治理 + 路由缺陷修复**复盘（表前缀/软删除/迁移机制、路由前缀匹配缺陷） |
