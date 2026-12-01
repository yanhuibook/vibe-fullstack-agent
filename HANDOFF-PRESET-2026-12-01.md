# 交接：多项目类型（preset）可插拔改造 · 第一张任务卡

**日期**：2026-12-01
**性质**：接续层文档（可复制执行的任务卡）。目标是把生成器从"云仓专用"演进为"内核 + 可插拔项目类型包"。
**背景**：云仓只是试验品，后续要生成企业官网等其他项目。当前 `--init` 模式硬编码 `profiles/warehouse-mysql84.json`，骨架、模板、校验规则也全是云仓约定——**生成器本质上是云仓生成器**。本卡是架构改造的第一步，只做最小可插拔改造，默认行为零回归。
**上游**：[HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md)（当前基线）· [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（动手前必读）· [KNOWLEDGE-SEDIMENTATION.md](KNOWLEDGE-SEDIMENTATION.md)（沉淀规范）

---

## 0. 怎么用这份文档

1. **一次只贴一张任务卡**，不要一次贴全文（省额度，也避免 AI 自己发挥）。
2. 开场只发这一段 + 任务卡正文：

```text
你在 Windows 上工作，工作区是 D:\software\vibe-fullstack-agent。
先读 AI-CODE-DISCIPLINE.md，遵守其中的硬边界与三层验收。

纪律：
1) 只改任务卡「可改文件」里列出的文件，其它一律不碰。
2) 不做重构、不顺手优化、不新增依赖、不 commit / 不 push。
3) 任何一步验收不通过就立刻停下，按回报模板写清楚，不要连着试三次。
4) 完成后严格按回报模板输出。

任务卡：
<把下面 P1 任务卡整段粘贴到这里>
```

3. AI 回报后，**人必须自己跑一遍验收命令**确认，再给下一张卡。

---

## 1. 最小背景（只需要知道这 6 条）

1. 工作区是 `D:\software\vibe-fullstack-agent`（生成器，零依赖 Node ESM，原型 v0.8）；`D:\software\yun_cang` 是它生成的云仓项目，**在工作区外，不要碰**。
2. `--init` 模式当前硬编码读 `profiles/warehouse-mysql84.json`（`src/index.js:69`）。
3. **`src/init.js:136` 又硬编码读了一次同一文件**——`generateProject()` 虽然接收 `profile` 参数，但那个参数是摆设。只改 `index.js` 无效，两处必须一起改。
4. 本机 npm 对 `--flag` 报 `EUNKNOWNCONFIG`（README 已有记录），所以 preset 必须**同时支持裸参数** `preset <name>`，与裸 `init` 一致。
5. `--demo` 在 `src/index.js:51` 提前 return，测不到 init 分支——所以验收靠新增的离线单测，不要联网调模型。
6. 现有 71 条测试全绿是回归网，任何一条失败即停。

---

## 2. 硬边界（违反即作废）

| # | 禁止 |
|---|---|
| 1 | 改 `src/skeleton.js`、`src/skeleton.public.js`、`src/templates/**`、`scripts/skeleton-public.manifest.json` |
| 2 | 改 `validateGeneratedStructure()` 的任何规则 |
| 3 | 碰 `D:\software\yun_cang`、重新生成项目（`node src/index.js --init`） |
| 4 | `npm install` / 新增依赖 |
| 5 | `git commit` / `git push` / `git checkout .` / `git reset` |
| 6 | 顺手重构其他函数，一次只做这张卡 |
| 7 | 验收失败后连试三次——立即停，按回报模板报告 |

---

## 3. 任务卡 P1 · 最小可插拔 preset 改造（低风险，约 30 分钟）✅ 已完成（2026-12-01）

**状态**：已执行，验收 77/77 全通过；详见 `dev_log.md` §19.15。人已独立复核。

**目标**：让 `--init` 模式支持指定项目类型（preset），默认 `warehouse-mysql84` 的行为与现在逐字一致。**本卡不改任何骨架内容、模板内容或校验规则。**

**可改文件（仅这 4 个）**：

| 文件 | 改动范围 |
|---|---|
| `D:\software\vibe-fullstack-agent\src\index.js` | 加 preset 解析；默认 `warehouse-mysql84`；把 profile 路径传给 `generateProject` |
| `D:\software\vibe-fullstack-agent\src\init.js` | 删掉 `:136` 的硬编码读取，改用传入的 profile 路径；`:141`/`:156` 的写死文案改为从 profile 读（fallback 保持原文案） |
| `D:\software\vibe-fullstack-agent\test\preset.test.js` | **新建**：纯函数 `resolvePreset()` 的离线单测 |
| `D:\software\vibe-fullstack-agent\README.md` | 补 `--preset` 用法（含本机裸参数写法），只加说明不动其他段落 |

**步骤**：

1. 在 `src/index.js` 导出纯函数 `resolvePreset(argv)`：
   - 优先取 `--preset <name>`，其次取裸 `preset <name>`，都没有则返回 `'warehouse-mysql84'`
   - 名字必须匹配 `/^[a-z0-9][a-z0-9-]*$/`（防路径穿越），非法就抛错并提示
2. `main()` 用 `resolvePreset(process.argv)` 得到名字，拼出 `profiles/<name>.json`，传给 `generateProject({ ..., profilePath })`
3. `src/init.js` 的 `generateProject` 签名加 `profilePath`，`Promise.all` 里读它；`:141`/`:156` 文案改为读 `profile.project_template?.name`，缺字段时回退原文案
4. 新建 `test/preset.test.js`，至少 5 个断言：默认 / `--preset foo` / 裸 `preset foo` / `--preset` 优先于裸参数 / 非法名（如 `../evil`）被拒
5. `README.md` 在命令行注意段落补一段：默认云仓，可用 `npm start -- -- init <目录> preset <name>` 指定其他类型

**验收命令（PowerShell，逐条跑，任何一条失败即停）**：

```powershell
cd D:\software\vibe-fullstack-agent
node --check src/index.js
node --check src/init.js
node test/preset.test.js
Get-ChildItem test -Filter *.test.js | ForEach-Object { node $_.FullName }
# 期望：原有 71 条 + 新增 5 条全通过，0 失败
```

补充回归确认（不联网、不写文件）：

```powershell
npm start -- --project . --demo
# 期望：仍打印"技术栈档案"与原有提示，行为与改造前一致
```

**回报模板**：

```text
改动文件：（逐个列出）
验收命令及输出：（逐条贴关键输出，含测试总数）
遇到的问题：（没有就写"无"）
默认行为回归确认：（demo 输出是否与改造前一致）
```

---

## 4. 后续卡（不要合并到本卡）

- **P2** ✅ 已完成（2026-12-01，83/83 通过）：采用方案 B（渐进）——新增 `presets/warehouse-mysql84.json` 清单 + `src/preset-loader.js` 加载器；`index.js` 用加载器解析资源，`init.js` 的 `injectTemplates` 支持可选 `templatesDir`；校验规则未动。详见 `dev_log.md` §19.16。
- **P3** ✅ 已完成（2026-12-01，87/87 通过）：`loadSkeletonModule()` 动态加载骨架模块并校验导出契约；`init.js` 与 `validate-project.js` 按 preset 取 `injectSkeleton` / `validateGeneratedStructure`，静态实现保留作 fallback。未做规则配置化——规则留在各自骨架模块里，新 preset 自带专属模块即内核零改动。详见 `dev_log.md` §19.17。
- **P4a** ✅ 已完成（2026-12-01，90/90 通过）：`build-skeleton-public.js` 支持 `--preset`，从清单 `skeleton_public` 段读 manifest/source/output；默认模式零回归。详见 `dev_log.md` §19.18。
- **P4b 最小验证版** ✅ 已完成（2026-12-01，96/96 通过）：新增 `corporate-site` preset（清单 + profile + 骨架模块 + News 模板 + 专属提示词 + 6 单测）。内核仅 2 处 fallback 补齐（`init_prompt` 支持）。真实调用模型验证：企业官网校验规则成功拦截 `$this->ask()` 错误、未写盘。详见 `dev_log.md` §19.19。
- **P4b 补全（按需）**：完整企业官网功能（产品/案例/新闻分类/视觉细化），由用户按需求另行定义。

架构成功的判据：新增项目类型时只加包、不改 `src/`。

---

## 5. 自检清单（本卡落盘时已满足）

- [x] 流水：`dev_log.md` 追加 19.13 条目
- [x] 进度：`project_steps.md` 下一步计划新增未闭环项
- [x] 接续：本文为接续层任务卡；`HANDOFF-2026-12-01-FINAL.md` 文档索引与未闭环项已同步
- [x] 导航：`README.md` 文档表已加链接
- [x] 引用：本文被 ≥2 份文档引用（README / HANDOFF-FINAL / dev_log / project_steps）

**一句话**：先加 `--preset` 参数并修掉 `init.js` 的二次硬编码读取，默认行为零回归；骨架、模板、校验规则的泛化留到后续卡，一次只做一件事。
