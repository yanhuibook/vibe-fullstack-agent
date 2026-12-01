# 复盘归档：多项目类型（preset）架构改造（2026-12-01）

**日期**：2026-12-01
**性质**：只读复盘（七层沉淀体系的复盘层）。记录从"云仓专用生成器"到"内核 + 可插拔项目类型包"的完整改造。
**接续文档**：[HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md)（接手先读）
**任务卡**：[HANDOFF-PRESET-2026-12-01.md](HANDOFF-PRESET-2026-12-01.md)（P1–P4b 逐卡记录）
**流水**：[dev_log.md](dev_log.md) §19.13–19.19
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)

> 本文回答"为什么这么设计、踩了什么坑、证据是什么"；怎么接手继续看接续文档，怎么操作看任务卡，逐条流水看 dev_log。

---

## 一、最终基线

### 1.1 改造成果

生成器从"只能生成云仓"演进为"内核 + 可插拔项目类型包"：

| 层 | 内容 | 状态 |
|---|---|---|
| 内核（通用） | CLI 流程、模型调用、补丁校验、模板引擎、骨架注入机制、文件安全、费用估算 | 稳定，P1–P4b 期间仅 3 处 fallback 补齐 |
| preset 包 | `presets/<name>.json` 清单 + profile + 骨架模块 + 模板目录 + 专属提示词 | 已有 2 个：`warehouse-mysql84`、`corporate-site` |
| 实例 | `yun_cang`（云仓）、`new_cang`（云仓样本）、`p4b-probe`（未写盘，被校验拦截） | — |

### 1.2 关键数字

- 测试：从 71 条增至 **96 条**（P1 +6、P2 +6、P3 +4、P4a +3、P4b +6），全量 18 文件 96/96 通过
- 新增 preset 的内核改动：仅 **3 处 fallback**（`initPromptPath` ×2、`templatesDir` ×1、`preset` 透传 ×2 处），全部带默认值零回归
- 新增云仓之外的项目类型：只需 **6 个新文件**（清单 / profile / 骨架模块 / 模板 / 提示词 / 测试）

### 1.3 当前 preset 清单

| preset | profile | 骨架模块 | 模板目录 | 提示词 |
|---|---|---|---|---|
| `warehouse-mysql84` | `profiles/warehouse-mysql84.json` | `src/skeleton.js` | `src/templates/` | `init-prompt.md` |
| `corporate-site`（最小验证版） | `profiles/corporate-site.json` | `src/skeleton.corporate.js` | `src/templates-corporate/` | `init-prompt-corporate.md` |

---

## 二、时间线

| 阶段 | 卡 | 核心产出 | 测试数 |
|---|---|---|---|
| P1 | 最小可插拔 | `resolvePreset()` + `profilePath` 传入 | 77 |
| P2 | 清单 + 加载器 | `presets/*.json` + `preset-loader.js` | 83 |
| P3 | 骨架动态加载 | `loadSkeletonModule()` + 校验函数按包 | 87 |
| P4a | 工具泛化 | `build-skeleton-public.js --preset` | 90 |
| P4b | 第一个非云仓 preset | `corporate-site` 全套包 | 96 |

每卡执行后立即跑全量测试，用户独立复核后才进下一卡。

---

## 三、关键决策（为什么这么定）

### D-P1：preset 用裸参数 + `--preset` 双形态

**背景**：本机 npm 对 `--flag` 报 `EUNKNOWNCONFIG`（README 已有记录），裸 `init` 是历史可用写法。
**决定**：`resolvePreset(argv)` 同时支持 `--preset <name>` 和裸 `preset <name>`，默认 `warehouse-mysql84`，名称正则 `/^[a-z0-9][a-z0-9-]*$/` 防路径穿越。
**理由**：兼容本机环境，不为 npm 怪癖牺牲 CLI 可用性。

### D-P2：方案 B（清单 + 路径映射）而非方案 A（物理目录重组）

**背景**：方案 A 要把 `profiles/warehouse-mysql84.json`、`src/skeleton.js`、`src/templates/` 物理移到 `profiles/<name>/` 子目录。
**决定**：保留现有路径不动，新增 `presets/<name>.json` 清单声明资源路径。
**理由**：现有 71 条测试大多断言这些路径，方案 A 会让大部分测试失效需重写，风险大；方案 B 零回归，新增 preset 时只加清单 + 资源目录。

### D-P3：模块导出而非规则配置化

**背景**：`validateGeneratedStructure()` 有 20 类规则，全部绑定云仓技术栈（ThinkPHP 路由、SessionInit、`yc_` 前缀、Vue admin 构建、RBAC 公共层）。
**决定**：不做规则配置语言。每个 preset 的骨架模块导出 `injectSkeleton` / `validateGeneratedStructure`，内核动态加载该模块。
**理由**：规则间逻辑差异大（存在性检查、正则匹配、组合条件），配置化成本高且易出错；模块导出让规则留在各自包里，新 preset 自带专属模块，内核零改动。**架构判据**：新增项目类型只加包、不改 `src/`。

### D-P4b：最小验证版而非完整企业官网

**背景**：用户授权"按你的建议来"，完整企业官网需 5 前台页 + 3 后台模块 + 3 张表 + 视觉细化，是大工程。
**决定**：先做最小验证版（首页 + 新闻列表 + 后台新闻管理），证明"只加包不改内核"的架构判据。
**理由**：P4b 的核心价值是验证架构成功，不是一次性交付完整产品。跑通后再按需求补全。

### D-前台：暂不引入 Tailwind CSS

**背景**：讨论过 CDN / 预编译注入 / Vite 构建 / 骨架 site.css 四种方案。
**决定**：当前不引入，作为未来 preset 包级选项。
**理由**：时机不对（P1 刚落盘，固化视觉等于制造新耦合）；云仓 3 个静态页不需要；CDN 有外网依赖/FOUC，构建链破坏"零构建"，预编译体积大且 utility class 无法静态校验；骨架 `site.css` + `visual_spec` 已够用且符合 S5 范式。

---

## 四、踩坑记录（根因 + 教训）

### 坑 1：`generateProject` 的 `profile` 参数曾是摆设

**现象**：P1 前 `src/init.js:136` 硬编码读 `warehouse-mysql84.json`，尽管函数签名已接收 `profile` 参数。
**根因**：参数传入但从未使用，属于半成品改造。
**教训**：只改 `index.js` 的 `--preset` 无效，必须两处一起改。**验证时要追到真正消费参数的那个函数**，不能只看入口。

### 坑 2：`--demo` 测不到 init 分支

**现象**：验收命令给的 `npm start -- --project . --demo` 无法验证 init 分支逻辑。
**根因**：`--demo` 在 `src/index.js:51` 提前 return，走的是补丁模式上下文构建。
**教训**：验收必须靠离线单测，不要试图联网调模型。

### 坑 3：本机 npm 的 `EUNKNOWNCONFIG`

**现象**：`npm start -- --project . --demo` 报 `Unknown cli flags: --project, --demo`。
**根因**：README `:84-92` 已记录的本机 npm 怪癖。
**教训**：验收改用 `node src/index.js ...` 直接运行，与 npm start 等效。

### 坑 4：测试断言前提错误（P4a）

**现象**：`build-skeleton-public.js --check` 单测失败，报 3 个文件不一致。
**根因**：`yun_cang` 有历史 drift（`phpstan.neon`、`main.js`、`AdminLayout.vue`），`--check` 本就不通过；断言写成"必须通过"前提错了。
**教训**：按纪律停下分析，改为验证"两种模式输出等价"而非"必须通过"。**失败可能是测试设计错误，不一定是代码错误**。

### 坑 5：模板模块名硬编码（P4b）

**现象**：初建 `src/templates-corporate/news/` 目录，`injectTemplates` 不加载它。
**根因**：内核 `TEMPLATE_MODULES` 固定 7 个模块名（`api/model/validate/controller/service/view/route`），不读 `news`。
**教训**：为保持内核零改动，改用内核约定的 `model/` 目录名。**新增 preset 要遵守既有模块名约定**。

### 坑 6：提示词测试正则误伤否定句（P4b）

**现象**：断言"提示词不含库存内容"失败，因为提示词里有正确的否定句 "Do not invent stock, inventory..."。
**根因**：正则 `/stock|inventory/i` 太宽，匹配到否定句。
**教训**：改为只匹配肯定性云仓需求（`low-stock:email`、`stock adjustments with a movement history` 等）。**测"不含某内容"时要考虑否定语境**。

### 坑 7：`init-prompt.md` 是最后一个内核阻断点（P4b）

**现象**：`src/init.js:139` 硬编码读 `init-prompt.md`，其内容全文写死云仓。
**根因**：P1–P4a 都没覆盖提示词路径。
**教训**：加 `init_prompt` 清单字段 + `preset?.initPromptPath ?? 旧路径` fallback。**架构改造要逐层排查所有硬编码点**，不能只看骨架和模板。

---

## 五、验证证据

### 5.1 全量测试（逐文件，不用 `node --test` 一次性跑）

```
admin-build.test.js: pass=5 fail=0
architecture.test.js: pass=2 fail=0
auth-architecture.test.js: pass=2 fail=0
category-options.test.js: pass=2 fail=0
init.test.js: pass=6 fail=0
p3-skeleton-module.test.js: pass=4 fail=0
p4a-skeleton-builder.test.js: pass=3 fail=0
p4b-corporate.test.js: pass=6 fail=0
patch-repair.test.js: pass=4 fail=0
patch.test.js: pass=5 fail=0
preset-loader.test.js: pass=6 fail=0
preset.test.js: pass=6 fail=0
public-stats.test.js: pass=2 fail=0
render.test.js: pass=6 fail=0
settings.test.js: pass=5 fail=0
skeleton-public.test.js: pass=9 fail=0
skeleton.test.js: pass=20 fail=0
usage.test.js: pass=3 fail=0
合计 96/96，0 失败
```

### 5.2 demo 回归

`node src/index.js --project . --demo` → 输出与改造前一致（技术栈档案、可见文件数随新增文件从 78 增至 89）。

### 5.3 真实模型调用验证（P4b）

`node src/index.js -- init ..\p4b-probe preset corporate-site`：
- 真实调用 DeepSeek（输入 1,980 / 输出 13,492 tokens，约 $0.008–0.017）
- 模型产出被企业官网校验规则拦截：`app/command/CreateAdmin.php` 调用不存在的 `$this->ask()`
- 目标目录未创建
- **证明**：清单加载 → 专属提示词 → 专属骨架模块 → 专属校验 → 拒绝写盘，全链路工作

### 5.4 工具两种模式等价（P4a）

`build-skeleton-public.js --check` 与 `--preset warehouse-mysql84 --check` 输出完全一致（均为同样的 3 条历史 drift）。

---

## 六、文件清单（本次改造新增/修改）

### 新增（15 个）
- `presets/warehouse-mysql84.json`、`presets/corporate-site.json`
- `src/preset-loader.js`、`src/skeleton.corporate.js`
- `src/templates-corporate/model/profile.json`、`src/templates-corporate/model/model.tpl`
- `init-prompt-corporate.md`
- `test/preset.test.js`、`test/preset-loader.test.js`、`test/p3-skeleton-module.test.js`、`test/p4a-skeleton-builder.test.js`、`test/p4b-corporate.test.js`
- `HANDOFF-PRESET-2026-12-01.md`、本文

### 修改（内核 3 处 + 文档若干）
- `src/index.js`：`resolvePreset()` + 直接运行守卫 + init 分支用加载器
- `src/init.js`：`profilePath` / `preset` / `templatesDir` / `initPromptPath` 四个 fallback 接入
- `scripts/validate-project.js`：`--preset` 参数
- `scripts/build-skeleton-public.js`：`--preset` 参数 + `resolvePaths()`
- `README.md`、`dev_log.md`、`project_steps.md`、`HANDOFF-2026-12-01-FINAL.md`

---

## 七、未闭环与接手人继续项

1. **P4b 补全**：完整企业官网功能（产品/案例/新闻分类/视觉细化/`site.css`），需用户定义需求
2. **Tailwind 决策复核**：等第一个完整非云仓 preset 落地时再评估（当前结论：不引入）
3. **S4 闸门剩余**：ESLint 边界规则、stylelint（禁 inline `style="width:"`）、`verify.ps1` —— 与 preset 改造独立，仍挂 HANDOFF-FINAL P2
4. **云仓侧 P0/P1**：MCP 重连、浏览器确认 `/admin/users`、功能验收 —— 未变

---

## 八、教训一句话

**架构改造要追到"真正消费参数的那个函数"**，入口改了不算改完；新增 preset 时遵守既有模块名约定，规则留在各自骨架模块里而不是抽象成配置语言——后者看起来灵活，实际上把复杂度从"每个包独立"搬到了"内核解释器"。
