# AI 生成代码纪律总纲

**日期**：2026-12-01（汇总自 2026-11-27 至 12-01 的项目实践）
**性质**：自包含、可执行。任何人（人 / CodeBuddy / 新会话）接手本项目，先读本文，再动手。
**适用范围**：`D:\software\vibe-fullstack-agent`（生成器）与 `D:\software\yun_cang`（生成项目）。

> 这不是"建议"，是从多次返工中固化下来的**硬约束**。违反任一条，成果可能作废或把项目拖回不可用状态。
> 每条纪律后标注了【来源】，需要追根溯源时按链接读原文。

---

## 零、四句话版本

1. **地基优先**：项目要做做好，先把地基打好；修问题先修根因与源头，不累积补丁。详见 §4.7。
2. **不重写、不扩面、不连试**：已有成果先保护，一次只做一件事，验收失败立刻停。
3. **证据优先**：命令真跑了、输出真看了，才能说"通过"；`php -l` 过不等于类型对，编译过不等于能跑。
4. **人做判断，AI 做执行**：核心契约、跨文件重构、决策取舍、已修过的缺陷一律人做；AI 只做边界清晰的机械任务。

---

## 一、最高层级：8 条禁止事项

【来源：[ARCHITECTURE-PLAN-2026-11-27.md](ARCHITECTURE-PLAN-2026-11-27.md) §1.2】

| # | 禁止 | 为什么 |
|---|---|---|
| 1 | **不要重新生成项目** | `yun_cang` 经 8 轮人工修复，`--init` 会全部丢失 |
| 2 | **不要改动已修复的 8 处**（见原文 §2.1） | 有测试与校验保护，改回去等于回退 |
| 3 | **不要引入 monorepo / 多 UI 框架适配层** | 参考 vben 只抄依赖方向，不抄工程复杂度 |
| 4 | **不要引入 ThinkAdmin 插件生态** | 只抄权限模型与目录约定 |
| 5 | **不要物理删除表** | 改表结构走 migration，保留数据 |
| 6 | **不要在无备份时改表前缀** | 原文 §4.4 有备份步骤 |
| 7 | **一个补丁只做一件事** | 便于回滚 |
| 8 | **不要声称测试通过** | 必须实际执行验收命令并看输出 |

---

## 二、外包给 AI 的 4 条开场纪律 + 8 条硬边界

【来源：[HANDOFF-CODEBUDDY-2026-11-30.md](HANDOFF-CODEBUDDY-2026-11-30.md) §0/§2，[PROMPTS-CODEBUDDY-2026-11-30.md](PROMPTS-CODEBUDDY-2026-11-30.md) P0】

### 2.1 每次派活必须遵守的开场纪律

1. **一次只贴一张任务卡**，不要一次贴全文，也不要贴 HANDOFF 全文——省额度，也避免 AI 自己发挥。
2. **只改任务卡「可改文件」里列出的文件**，其它一律不碰。
3. **不做重构、不顺手优化、不新增依赖、不 commit / 不 push**。
4. **任何一步验收不通过就立刻停下**，说清楚卡在哪一步、报错原文是什么，**不要连着试三次**。
5. 完成后严格按回报模板输出（改动文件、验收命令及输出、遇到的问题），不要贴大段代码。
6. Human 复核：AI 回报后，**人必须自己跑一遍该卡的验收命令**确认，再给下一张卡。

### 2.2 硬边界（违反即作废）

| # | 禁止 |
|---|---|
| 1 | 动 `yun_cang/app/` 下 S2 公共层：`BaseController.php`、`common.php`、`provider.php`、`exception/`、`support/`、`model/`、`validate/`、`service/BaseService.php`、`service/PermissionService.php`、`middleware/AdminAuth.php` |
| 2 | 动数据库结构、`database/migrations/`、`database/schema.sql`、`yc_*` 表数据 |
| 3 | 动 `route/app.php`（路由分组 `completeMatch()` 是修过的缺陷） |
| 4 | 动 `.backup/s1-smoke.ps1`、`.backup/route-smoke.ps1` 的断言逻辑（可跑不可改） |
| 5 | 动 `.env` / `.env.example` 真实值；把 `.backup/` 内容提交或外传（含 root 密码） |
| 6 | 擅自 `npm install` / `composer require`（11-27 时无外网；**2026-12-01 外网已恢复，但装依赖仍需人明确批准**） |
| 7 | `git commit` / `git push` / `git checkout .` / `git reset` |
| 8 | 重新生成项目（`node src/index.js --init` 之类），会覆盖 8 轮人工修复 |

---

## 三、什么能交给 AI，什么必须人做

【来源：[HANDOFF-CODEBUDDY-2026-11-30.md](HANDOFF-CODEBUDDY-2026-11-30.md) §5，结合 2026-12-01 实践更新】

### 3.1 可外包（边界清晰、机械、有验收命令）

- 文档校正、目录结构核对、清单产出
- 单个文件的机械替换（如 5 处 `Db::name` 换模型）
- 探针归档、枚举抽取第一步
- 按已给 schema 生成页面片段/CRUD 代码（**产出是文本，落地要人适配**）

### 3.2 必须人做（8 类）

| 任务 | 为什么风险高 |
|---|---|
| S5 骨架化（改 `src/skeleton.js` + 扩校验） | 生成器核心契约，改错让**下一个项目**整体崩，且无测试兜住 |
| S3 前端页面内聚（拆 api.js、useTable/useForm、views 重构） | 跨十几文件，需理解前端三层依赖与 UI 约定 |
| PHPStan 闸门（level 7） | 暴露一批类型问题，需判断哪些是框架误报 |
| D4/D5 决策实施（modelRouter、MCP 接入） | 需结合评估文档与约束做取舍 |
| `Warning`/`Log` 改模型查询 | 别名下 `__TABLE__.deleted_at` 拼法要实测，改错静默漏数据 |
| 商品软删除方案 | 涉及唯一索引设计决策 |
| `.backup/*.ps1` 迁到 `scripts/` 并改从 `.env` 读凭据 | 改坏等于失去回归网 |
| 任何 S2 公共层、迁移、RBAC、路由改动 | 已有完整验收证据，重开只会引入漂移 |

**决策口诀**：涉及**核心契约、跨文件理解、判断取舍、已修过的缺陷** → 人做；其余机械任务 → 可外包但必须人复核。

---

## 四、生成器（`vibe-fullstack-agent`）的纪律

【来源：[README.md](README.md) 原型边界、[init-prompt.md](init-prompt.md)、[ARCHITECTURE-PLAN](ARCHITECTURE-PLAN-2026-11-27.md) §7】

### 4.1 生成流程不可跳过

1. 模型产出文件 → `validateGeneratedFiles()`
2. `injectTemplates()` 渲染参数化文件（覆盖同路径）
3. `injectSkeleton()` 注入固定骨架（覆盖同路径）
4. `validateGeneratedStructure()` 通过后**才打印文件清单**
5. 用户审阅计划与 diff，输入大写 `CREATE` 才写入（`APPLY` 用于普通 plan）

### 4.2 安全红线

- **凭据**：不把数据库 root 密码放进提示词、生成文件或版本库；用应用专用账号；`.env` 不提交，只生成 `.env.example` 占位
- **不生成**真实 `.env`、数据库密码、API key、secret
- **不生成**默认管理员凭据；首个管理员只能走一次性本地 CLI bootstrap（隐藏输入、`password_hash`、不打印不记录）
- **不生成**自助注册页面/路由/API
- **不生成**锁文件、`node_modules`、`vendor`、构建产物、二进制、自动执行的迁移、破坏性 SQL、shell 脚本、部署配置
- **CLI 不执行命令、不连数据库**；`manual_steps` 只展示给用户，绝不自动执行
- **公开页面只暴露聚合统计**，不显示用户姓名/头像/账户、不暴露商品行/SKU/精确库存；不提供返回商品记录或接受任意筛选的公开接口

### 4.3 分层与约定

- `views/` 只写模板与交互，**禁止直接 fetch**，必须经 `api.js`
- 表单控件必须带 `class` 或 `width`，禁止散落 `style="width:"`
- 表前缀配置必须为 `yc_`
- 阶段依赖 **S1 → S2 → S3 → S4 → S5 严格按顺序**，每阶段结束跑验收，不通过不进下一阶段
- 提示词不是安全边界；不要在没有文件系统隔离的环境运行不可信代码；原型不执行模型生成的 shell 命令

### 4.4 多项目类型（preset）纪律（2026-12-01 新增）

【来源：[HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md)，[HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md) §4】

1. **架构判据**：新增项目类型只加包（`presets/` + `profiles/` + 骨架模块 + 模板目录 + 提示词 + 测试），不改 `src/` 内核。若发现必须改内核，先停下来报告，不得顺手改。
2. **模板模块名固定 7 个**：`api/model/validate/controller/service/view/route`。新增 preset 的模板目录必须沿用这些名字，不自创模块名（曾建 `news/` 不被加载）。
3. **骨架模块导出契约**：必须导出 `injectSkeleton`、`validateGeneratedStructure`、`SKELETON_FILES`；可复用云仓骨架注入，但校验规则自己写。
4. **规则留在包里**：不做规则配置语言。每个 preset 自带校验函数，内核只负责动态加载。
5. **验收三件套**：资源齐全（清单路径都能 `fs.access`）、校验独立（新 preset 的规则与云仓不同）、模板按包加载（专属文件被注入）。
6. **模板别固化单一项目视觉**：公开站样式用骨架 `site.css` + `visual_spec`，属于 preset 包级选择，不写进内核。当前决策：不引入 Tailwind（`dev_log.md` §19.14）。

### 4.5 es-plus 表格数据映射（2026-12-01 新增）

【来源：[dev_log.md](dev_log.md) §19.21】

1. es-plus `EsTable`/`EsCrudPage` 的默认响应映射是 `tableData='rows'`、`total='records'`（来自 es-eui 约定），**不是** `{data, total}`。
2. 自定义 `httpRequest` 返回 `{data, total}` 时，必须在 `tableOptions` 配 `configTableOut: { total:'total', tableData:'data', pageSize:'pageSize', current:'pageIndex' }`，或按默认字段名返回。二者只做其一，不要同时改两处。
3. 后端接口正常返回 ≠ 表格会显示。验收必须到浏览器实测，不能只验 API + build。

### 4.6 契约优先（2026-12-02 新增，最高优先级）

【来源：**用户明确指示**——"不管生成器生成的代码还是 CodeBuddy 要生成的代码，有些是该统一的……不要重复造轮子，最好把契约固化成文档，每次按契约来，找不到契约的再生成新代码，把写的这些当成纪律来执行"。落地：[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)，历史教训见 [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md)】

1. **先查契约，再写代码**：任何前端代码（生成器模板 / CodeBuddy / MCP / 人工）动手前先读 `FRONTEND-CONTRACT.md`。契约里有的，**照抄，不许自造第二套**；契约里没有的，才准写新代码。
2. **新代码必须回写契约**：写了契约没覆盖的新模式，完成后必须把该模式补进 `FRONTEND-CONTRACT.md` 和本节，否则视为未完成。
3. **禁止并行实现**：同一功能（分页、搜索栏、请求封装、表格取数、样式令牌）不许存在两套写法。发现已有两套立即报告，不要再加第三套。
4. **唯一网络出口**：所有请求走 `src/utils/request.js`；es-plus 只能经 `main.js` 的 `esPlusHttpRequest` 桥接；禁止页面 import 裸 `httpRequest` 或直连 `fetch`/`axios`。
5. **唯一分页契约**：请求参数只有 `page` / `page_size`，响应解包只用 `useTable`，分页控件只用 `PaginationBar`。
6. **机器校验**：每次前端改动后跑 `node scripts/validate-contract.js <admin-src-dir>`，退出码必须为 0（存量违规除外，须逐条说明理由）。
7. **存量违规不自行修**：发现历史代码违反契约，报告给用户，不"顺手修一下"扩大范围（除非用户明确授权）。
8. **唯一中文 locale 入口**：Element Plus 组件文案统一由 `src/main.js` 的 `app.use(ElementPlus, { locale: zhCn })` 注入；禁止在 `App.vue`/页面里再写 `<el-config-provider>` 第二套。详见 `FRONTEND-CONTRACT.md` §5.1。

### 4.7 根因优先 / 地基优先（2026-12-02 新增）

【来源：**用户明确指示**——"项目要想做好，就得先把地基打好"。落地案例：[dev_log.md](dev_log.md) §19.31（favicon 500 同时修生成器源头 + 实例 + 契约）】

1. **先问"根因在哪一层"，再动手**：实例报错一律先判断是"项目实例问题"还是"生成器/契约/骨架源头问题"。只修实例不修源头 = 下一个项目必然复发。
2. **地基三件套**：一处修复必须同步三层——①生成器/契约源头（防复发）②当前实例（解决眼前）③文档/契约/测试（防遗忘）。少一层视为未完成。
3. **地基清单**（按此顺序，未打牢不追新功能）：唯一网络出口与请求契约 → 分页/取数/列表契约 → 统一页面壳与样式令牌 → 入口静态资源（favicon/robots）→ 机器校验（契约脚本 + 测试 + typecheck 门禁）→ 浏览器验收证据链。
4. **判断口诀**：新功能做之前先问"它依赖的地基都有契约和校验兜底吗"；没有就先补地基，不在流沙上盖楼。
5. **验收标准**：地基修复后必须同时通过——生成器全量测试（以当前主交接「三、验收命令」数字为准，现为 110/110）、契约校验退出码 0、构建成功、HTTP 冒烟（curl 实测状态码）、浏览器实测（人确认）。

### 4.8 界面问题先查自有基线与本地资料，开源参考仅作未知方向兜底（2026-12-02 新增，2026-12-03 修订）

【来源：**用户明确指示**——"以后再有诸如此类的问题都去参考之前分析的开源项目，并将这条写进纪律和相关文档"。参考：[REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md)，登录页案例：[dev_log.md](dev_log.md) §19.33。2026-12-03 用户补充：此前借鉴 GitHub 开源项目，只适用于"遇到不知道方向的时候"；现在已有验证通过的模块/代码，应直接成为智能体自身的一部分，优先级高于外部参考。】

1. **自有基线优先，再读本地，再动手**：任何界面/布局/样式类问题（登录页、列表页、表单、分页、菜单、输入控件 focus、响应式等），先在骨架/preset 与 `FRONTEND-CONTRACT.md` 查是否已有验证通过的实现；命中即直接复用，禁止用外部参考重写。随后读本地三份资料——`REFERENCE-2026-12-02-ADMIN-LAYOUT.md`（布局/登录页分析）、`REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md`（样式分析映射）、`REFERENCE-vue3-element-admin-raw.scss`（爬取的原文缓存，约 1495 行）。**能命中就直接按映射落地，禁止每次现爬。** 2026-12-02 新增的 Element Plus 中文 locale 证据见 `REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md` §4。
2. **自有基线和本地资料都没有才爬，爬完必落盘并固化**：确需新内容时，按 `REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md` 的取证方式（`Invoke-WebRequest` 直下 jsDelivr 原文，web_fetch 拿不到 CSS class）补充，**追加**到 `REFERENCE-vue3-element-admin-raw.scss` 并带 `===== FILE: ... =====` 分隔，同时在分析文档补证据，记录 URL/分支/日期。不许凭感觉自创；验证通过后按 §4.10 固化到骨架/preset，不长期停在"外部参考"状态。
3. **外部开源借原则不照搬代码**：只借鉴布局模式与样式模式（分区、令牌、响应式断点、focus 光环等交互细节），不引入整套框架/依赖/SCSS 变量体系/UnoCSS/Pinia，不推翻契约与测试；已验证的自有代码不因"参考里有别的写法"而被替换。
4. **更新证据链 + 回写契约**：新参考必须区分"源码证据"与"推断"；落地后同步 `FRONTEND-CONTRACT.md` 对应章节（§5 样式、§8 布局）才算完成。
5. **公开站参考（2026-12-02 新增）**：企业官网这类公开站前台的界面/样式问题，先读 `REFERENCE-corporate-site-STYLE-ANALYSIS.md` + `REFERENCE-corporate-site-agency-raw.css`（Start Bootstrap Agency v7.0.12，已落盘）；命中即按映射落地到骨架 `site.css` + `visual_spec`（契约 §5.2），不现爬、不引 Bootstrap。
6. **验证过的自有模块即智能体资产**：已通过测试/构建/浏览器或 HTTP 验收的组件、页面、请求封装、控制器、契约和测试断言，按 §4.10 固化为后续默认实现；开源项目只用于方向未知或自有基线未覆盖时找方向，不替代已验证实现。

### 4.9 跨文件契约自检（2026-12-03 落地）

【来源：企业官网运行期 6 类缺陷复盘 [HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md](HINDSIGHT-ARCHIVE-2026-12-03-CORPORATE-RUNTIME.md)；执行：[HANDOFF-2026-12-03-RUNTIME-CLOSED.md](HANDOFF-2026-12-03-RUNTIME-CLOSED.md) §五 P1 #5】

1. **同族文件必须成对校验**：`schema.sql` ↔ `BaseModel`/`SoftDelete`、Service 字段 ↔ schema 列、`.env.example` ↔ `config/database.php`、控制器 view/`PublicView::fetch()` 路径 ↔ `view/*.html`、同名模型 `use` ↔ `class` 别名、`composer.json` ↔ 运行时 `use`、README 命令 ↔ 注册命令；只改一侧视为未完成。
2. **写盘前先自检**：规则已抽成纯函数 `src/cross-file-checks.js`（零依赖、零 fs），`src/init.js` 写盘前拦截与 `scripts/validate-project.js` 事后体检共用同一份实现；规则选项由 preset 骨架模块导出 `crossFileChecks`（`requireDeletedAt` / `serviceTables`），内核只给默认值，新增项目类型仍只加包。
3. **模板引擎按类判断**：`think-template` 提供独立 `think\Template`，不是 `view.type` 驱动；公开站经 `PublicView::fetch()` 渲染，禁止再试 `type=Think`。
4. **验收**：`node --test test/*.test.js`（含 `test/cross-file-checks.test.js`）全绿；`node scripts/validate-project.js <项目目录> --preset <名称>` 报「结构校验与跨文件自检通过」。只读体检不算修改实例。

### 4.10 生成结果固化纪律（2026-12-03 新增）

【来源：**用户明确指示**——"咱们现在做的这个智能体，以后生成的项目代码有意义的都要固化下来，不能每创建一个新项目就从头开始，而且还容易出现各种报错，之前已经踩过的坑就不要再踩了，把这个当成纪律写进文档"。落地案例：[dev_log.md](dev_log.md) §19.43–§19.51（企业官网运行期缺陷逐轮闭环与包层固化）】

1. **已验证即固化**：凡在真实项目里验证通过、用户确认可用、或修复过运行期错误的代码/配置/契约/测试，不得只留在实例里；必须提升到生成器骨架/preset 对应常量或模板，成为下一次生成的默认输入。
2. **新项目不从头猜**：生成时先复用已验证基线（企业官网 preset 已固化的登录跳转、后台路由/菜单、请求封装与 CSRF、分页、验证器、基本 CRUD、用户管理、状态映射等），只有基线未覆盖的部分才写新代码；禁止"开盲盒"式逐项试错。
3. **同一个坑只踩一次**：每次运行期缺陷闭环后，必须把根因、修法、禁写模式写成机器可检的断言（测试/契约校验）+ 人可读的条款（契约/纪律）；下一次生成再出现同类缺陷，视为违反纪律。
4. **固化四步闭环**：①包层/契约源头落定 → ②同步到当前实例（如适用）→ ③补专项测试与全量验收 → ④回写契约/纪律/交接清单。少一步不算完成；只修实例不固化源头，禁止交付。
5. **基本能力默认具备**：企业官网后台的新增/编辑/删除/重置密码、真实分类下拉、分页列表、中文状态映射、CSRF 全链路、GET/HEAD 无 body 属于基本能力，直接生成，不再逐项询问用户是否要；用户只需确认业务字段和差异化需求。
6. **有意义的判定**：能消除一类错误、减少重复配置、形成统一契约、被测试证明、被浏览器/HTTP 实测确认的代码或经验，均属"有意义"；临时绕过、单次业务数据、未验证猜测不属于，不得固化。
7. **例外须登记**：若因项目差异暂不固化，必须在交接文档写明原因、适用边界和后续固化条件；禁止沉默跳过。
8. **优先级：自有基线 > 本地参考 > 外部开源**：已验证的自有模块就是智能体自身能力，直接复用并持续固化；本地参考是已落盘的证据缓存；GitHub 等开源项目只在方向未知或自有基线未覆盖时用于找方向，不替代、不推翻已验证实现（与 §4.8 配套）。

### 4.11 生成是受边界约束的复用（2026-12-03 新增）

【来源：**用户明确指示**——"虽然咱们这个智能体是用来生成项目代码的，但是不代表可以没有边界任性发挥，要把已经生成好的模块做为经验去参考，有些地方甚至可以直接复用"。与 §4.7 地基优先、§4.10 固化纪律配套】

1. **生成 ≠ 自由创作**：智能体的职责是在已验证边界内组装、适配、复用，不是在空地上按印象重写；凡契约、骨架/preset、测试已覆盖的部分，按既有实现生成，不得因"我能写"而另起一套。
2. **已生成模块的两种用法**：①**经验参考**——读其目录结构、字段映射、路由/状态枚举、错误修复记录和契约，按新项目需求显式映射后实现；②**直接复用**——骨架常量/模板逐字复用，只允许替换配置、业务字段和数据，不改通信协议与组件边界。
3. **直接复用前先核边界**：逐项核对 preset/项目类型、数据库字段、路由前缀、状态枚举、权限模型、依赖版本；命中才逐字复用，不命中走"经验参考 + 显式适配"，禁止硬套或把旧项目业务数据带进新项目。
4. **禁止任性发挥清单**：不因外部参考写法替换已验证实现；不绕过契约与单一网络出口/分页/CSRF 约定；不引入新框架/新依赖/新样式体系；不把单次业务数据或未验证猜测固化为基线。确需突破，先登记理由、影响面和回退点，补 §4.10 四步闭环后再执行。
5. **可回溯交付**：每次生成必须在交接或日志里说明复用了哪些已验证模块、哪些做了显式适配、哪些是新写；新写部分未经验收不得称为"可复用基线"。

---

## 五、环境操作纪律（历史教训固化）

【来源：[HANDOFF-CODEBUDDY](HANDOFF-CODEBUDDY-2026-11-30.md) §1/§3，[MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md) §8】

| 场景 | 纪律 |
|---|---|
| Shell | 一律 `pwsh`，**不用 `powershell.exe`**（会把 UTF-8 脚本读成乱码并报语法错） |
| 交接读取 | 新会话按最小必要区段读交接文档：HANDOFF 读 §一/§二/§三/§五/§六，纪律读 §4.6/§4.7/§4.8/§4.9/§4.10/§4.11/§7.7，契约读 §5.1/§5.2/§8.3，参考读 §1–§3；`dev_log.md`/`project_steps.md` 只按 §号定位对应段落，**禁止整篇读取**。确需全文先说明并获授权。原因：上下文累计口径会重复计入早期内容，全文读取可放大到百万级 token |
| 中文数据 | 禁止命令行文本往返改中文（会被写成 `???`）；用 UTF-8 `.sql` 文件导入 |
| 冒烟脚本 | 不要把两个冒烟脚本串在一条命令里（会卡死） |
| MySQL | 命令行**必须手写表前缀**（如 `yc_products`）；凭据由 `.env` 自加载，命令行不出现密码 |
| MySQL 服务 | 验收前 `Get-Service wampmysqld64` 必须 Running；未起时先停并报告，**不要擅自启动服务** |
| PowerShell 发 MCP JSON-RPC | 首行会被写 UTF-8 BOM 导致 `-32700`；在 JSON 数组最前垫 `'{}'` 吃掉 |
| 改 MCP 配置后 | CodeBuddy 不会热加载，**必须重连**两个 server |
| 前端路径 | 源码在 `resources/admin`，产物在 `public/admin/dist`；别在 `public/admin` 改源码 |

---

## 六、验收纪律（"证据链"要求）

【来源：[ARCHITECTURE-PLAN](ARCHITECTURE-PLAN-2026-11-27.md) §1.3/§7，2026-12-01 实践】

### 6.1 三层验证，缺一不可

| 层 | 命令示例 | 能证明什么 | 不能证明什么 |
|---|---|---|---|
| 语法 | `php -l <files>` / `node --check` | 文件能被解析 | 类型正确、能跑 |
| 静态分析 | `composer stan` / `phpstan analyse --level=5` | 类型与契约正确 | 运行时行为 |
| 运行时 | `run_php` 调服务层 / `php think` 命令 / HTTP 冒烟 / `npm run build` | 真能跑、返回符合预期 | 浏览器渲染正确 |

**2026-12-01 实证**：`php -l` 全过，PHPStan 仍抓出 5 个真实类型问题（基类协变、返回类型、参数个数、PHPDoc 可选键、stub 不存在的方法）。所以**语法通过 ≠ 可交付**。

### 6.2 验收前自检（执行前必跑）

```powershell
cd D:\software\vibe-fullstack-agent
node scripts/validate-project.js ..\yun_cang      # 结构校验
cd D:\software\yun_cang; php think version        # v8.1.4
```

### 6.3 说"通过"的三要素

1. 命令**实际执行**了（贴得出完整命令）
2. 输出**实际看过**（贴得出关键输出行）
3. 失败时**立刻停**（不连试三次、不自己换方案重试）

---

## 七、MCP 使用纪律（2026-12-01 新增）

【来源：[MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md) D4，[MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md) §4/§10，[HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md) §5】

1. **生成器主链路 `src/*` 不接 MCP**。省 token 靠 S5 骨架化（实测 −90%），MCP 不产出文件。D4 边界保持，除非触发复查条件（交互式生成 / 直接操作运行项目）并重开评估。
2. **MCP 只在验收/排障环节用**，且按需启用；两个 server 的 schema 常驻约 3–5K token/Turn，别当常驻背景服务。
3. **多轮收敛是常态**：`validate_intent` 实测连续 6 轮纠错才通过。不要指望一次成功，也不要因此放弃——它换来的是"生成出来能编译"。
4. **生成物必须人工适配**：es-plus 产出是通用模板（TS + 全局 httpRequest 假设）。落地具体项目要处理三件事：TS→JS、接项目请求层（带 CSRF）、映射返回格式。
5. **装依赖 ≠ 接入**：`main.js` 没 `app.use(EsPlus)` 则生成的页面跑不起来。
6. **版本钉同代**：`@es-plus/vue3@1.9.0`（core 1.5.x）配 `@es-plus/mcp-server@1.5.0`；不要跟 npm latest 2.x 混用。冗余依赖（如 `@es-plus/cli`）及时卸载。
7. **`get_routes` 前缀缺陷 2026-12-03 已本地修复**（`yun_cang/vendor/ymwl/think8-mcp/.../RoutesTool.php` 展开 group 前缀，`explain_url` 自动受益）；**composer install/update 会覆盖补丁需重打，CodeBuddy 需重启 think8-mcp 进程才加载新代码**。在未重启或升级后回退期间，判断 URL 首选 **HTTP 状态码探测**（如 `/api/admin/me` 返回 401=路由存在、`/api/admin/not-exist` 返回 404=不存在，须服务在跑）；或**直接看 `route/app.php`**。`run_php` 里 `Route::getRules()` 在 MCP CLI 上下文实测返回 0，不可作为判据。详见 `MCP-使用手册` §6.2。
8. **不硬编码凭据**：HTTP 层登录态 + CSRF 端到端测试需真实密码，由用户提供，不写进脚本或文档。

---

## 八、变更前后检查清单（贴到每次任务卡末尾）

### 动手前

- [ ] 读完本文；确认任务在"可外包"范围
- [ ] 确认工作目录：`vibe-fullstack-agent` vs `yun_cang` 不混
- [ ] 确认 MySQL 服务状态（涉及数据库时）
- [ ] 确认不触碰硬边界（§2.2）与 8 条禁止（§1）

### 动手中

- [ ] 一次只改一个文件/一件事
- [ ] 不新增依赖（除非人明确批准）
- [ ] 不 commit / push / reset
- [ ] 中文数据不经过命令行文本往返

### 交付前

- [ ] 至少跑语法 + 静态分析 + 运行时三层验证
- [ ] 贴出完整命令与关键输出
- [ ] 失败就停，按模板报告，不连试三次
- [ ] 写明"改了哪些文件""没改哪些文件""未闭环项"

---

## 九、相关文档索引

| 文档 | 内容 |
|---|---|
| [ARCHITECTURE-PLAN-2026-11-27.md](ARCHITECTURE-PLAN-2026-11-27.md) | §1.2 禁止事项、§2.1 已修复 8 处、§7 分阶段验收 |
| [HANDOFF-CODEBUDDY-2026-11-30.md](HANDOFF-CODEBUDDY-2026-11-30.md) | §0 开场纪律、§2 硬边界、§5 不可外包清单、§6 回报模板 |
| [PROMPTS-CODEBUDDY-2026-11-30.md](PROMPTS-CODEBUDDY-2026-11-30.md) | 可直接复制的 P0–P6 任务卡与异常话术 |
| [README.md](README.md) | 原型边界、安全红线、CLI 交互约定 |
| [init-prompt.md](init-prompt.md) | 生成模式的完整需求与不变量 |
| [RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md) | 本机命令、预期输出、报错对照；§8 MCP、§9 用户管理 |
| [MCP-使用手册-2026-12-01.md](MCP-使用手册-2026-12-01.md) | MCP 安装/配置/用法/排障/端到端实验 |
| [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md) | 12-01 归档：坑、决策、文件清单、接手项 |
| [dev_log.md](dev_log.md) / [project_steps.md](project_steps.md) | 流水与进度 |

---

**一句话**：这份文件是"总纲"，细节追根溯源到上面的来源文档；冲突时以**来源文档原文**为准，并回头更新本总纲。
