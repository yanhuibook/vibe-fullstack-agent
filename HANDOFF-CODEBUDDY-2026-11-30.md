# CodeBuddy 交接：可外包的简单任务卡

**日期**：2026-11-30
**给谁**：CodeBuddy（免费额度有限，一次只做一张卡）
**给多少**：C1、C2、C4、C5（零风险，先做）；C3（低风险代码，有价值）；C6（可选，额度够再做）
**怎么发**：可直接复制粘贴的 prompt 见 [PROMPTS-CODEBUDDY-2026-11-30.md](PROMPTS-CODEBUDDY-2026-11-30.md)（每条自包含，含通用开场与异常跟进话术）
**不给**：S5 骨架化、S3 前端内聚、PHPStan、决策 D4/D5 实施、任何 S2 公共层改动 —— 见第五节

---

## 0. 怎么用这份文档

1. **一次只贴一张任务卡**，不要一次贴全文（省额度，也避免它自己发挥）。
2. 开场只发这一段 + 对应任务卡：

```
你在 Windows 上工作，项目有两个目录：
- 工具仓库（工作区）：D:\software\vibe-fullstack-agent
- 生成的项目（工作区外）：D:\software\yun_cang

纪律：
1) 只改任务卡「可改文件」里列出的文件，其它一律不碰。
2) 不做重构、不顺手优化、不新增依赖、不 commit / 不 push。
3) 任何一步验收不通过就立刻停下，按回报模板写清楚，不要连着试三次。
4) 完成后严格按回报模板输出。

任务卡：
<把一节任务卡粘贴到这里>
```

3. 它回报后，**你（或我）跑一遍该卡的验收命令**确认，再给下一张卡。

---

## 1. 最小背景（只需要知道这 6 条）

1. **两个仓库**：`vibe-fullstack-agent` 是"项目生成器"（Node ESM，原型 v0.8）；`yun_cang` 是它生成的"云仓库存管理平台"（PHP 8.3 + ThinkPHP 8.1.4 + Vue 3 + Element Plus 2.13.2 + MySQL 8.4.7）。
2. **已完成**：S1 数据库治理（表前缀 `yc_`、软删除、迁移机制）；S2 后端公共层（异常/响应基类、6 个模型、2 个校验器、`BaseService` 的 DSL、RBAC 接线）。
3. **未完成**：S2 的 PHPStan（本机无外网装不上）；S3 前端公共层；S5 骨架化。
4. **决策已定但未实施**：D4（不接 MCP）、D5（主链路仍用 DeepSeek，S5 后加离线小模型降级档）。CodeBuddy **不要**去实施这两条。
5. **当前分支有未提交改动**（S2 收尾与两份评估文档），**不要 commit / push**。
6. 本项目的历史教训（决定了下面的纪律）：中文数据曾被命令行编码往返写成 `???`；`powershell.exe` 会把 UTF-8 脚本读成乱码；把两个冒烟脚本串在一条命令里会卡死。

---

## 2. 硬边界（违反即作废）

| # | 禁止 |
|---|---|
| 1 | 改动 `yun_cang/app/` 下 S2 建立的公共层：`BaseController.php`、`common.php`、`provider.php`、`exception/`、`support/`、`model/`、`validate/`、`service/BaseService.php`、`service/PermissionService.php`、`middleware/AdminAuth.php` |
| 2 | 动数据库结构、`database/migrations/`、`database/schema.sql`、`yc_*` 表数据 |
| 3 | 动 `route/app.php`（路由分组 `completeMatch()` 是修过的缺陷，别再改） |
| 4 | 动 `.backup/s1-smoke.ps1`、`.backup/route-smoke.ps1` 的断言逻辑（可以跑，不可以改） |
| 5 | 动 `.env`、`.env.example` 的真实值；把 `.backup/` 里的任何内容提交或外传（含 root 密码） |
| 6 | `npm install` / `composer require`（本机无外网，必然失败且会污染 lock 文件） |
| 7 | `git commit` / `git push` / `git checkout .` / `git reset` |
| 8 | 重新生成项目（`node src/index.js --init` 之类），会覆盖 8 轮人工修复 |

---

## 3. 环境须知（照做能省半小时）

| 事项 | 做法 |
|---|---|
| Shell | 用 **`pwsh`**（PowerShell 7）跑 `.ps1`；**不要用 `powershell.exe`**（会把无 BOM 的 UTF-8 中文读成乱码并报语法错） |
| 工作区 | 会话工作区是工具仓库；写 `D:\software\yun_cang` 需要额外授权（逐次弹窗） |
| PHP | `php -l <文件>` 校验语法；`php think ...` 与起服务会写 `yun_cang/runtime/log`，可能触发授权 |
| MySQL | `D:\wamp64\bin\mysql\mysql8.4.7\bin\mysql.exe`，账号 `root/123456`，库 `yun_cang`，**命令行必须手写表前缀**（如 `yc_products`） |
| 外网 | **不可用**（2026-11-28 实测 npm/packagist/context7 全部 TLS 失败）。不要尝试下载 |
| 中文数据 | 禁止用命令行文本往返改中文；要改数据用 UTF-8 `.sql` 文件导入，或 `mysqldump --replace` |
| Node 测试 | `node --test test/` 在沙箱会 `spawn EPERM`；逐文件跑 `node test/xxx.test.js` |
| 冒烟 | 一次只跑一个脚本，**不要**把 `s1-smoke` 和 `route-smoke` 串在一条命令里（会卡住不返回） |
| 起服务器 | `php think run -p <端口>`；另起端口避免与已占用冲突（建议 8130+） |

---

## 4. 任务卡

### C1 · 修正 `yun_cang/README.md` 的目录结构（零风险，约 5 分钟）

**目标**：README 的「目录结构」代码块与真实目录不符，校正它。

**可改文件**：仅 `D:\software\yun_cang\README.md`

**已知事实（以实际目录为准，不要凭想象）**：

| 现状描述 | 实际 |
|---|---|
| 写了 `template/` 公开站点模板 | **不存在**；模板在 `view/`（ThinkPHP 视图目录） |
| `public/admin/ 管理后台 SPA 源码` | 源码在 **`resources/admin/`**；`public/admin/` 只放构建产物 `dist/` |
| 缺 `exception/`、`support/` | 存在 |
| 缺 `app/` 根文件 | 存在 `BaseController.php`、`common.php`、`middleware.php`、`provider.php` |
| 缺 `database/migrations/`、`phpstan.neon` | 存在 |

**步骤**：
1. 先列出真实现状：`Get-ChildItem D:\software\yun_cang\app -Directory | ForEach-Object Name`，再 `Get-ChildItem D:\software\yun_cang\app -File | ForEach-Object Name`。
2. 只改 `## 目录结构` 那个代码块（约 20 行）与紧随其后的一行说明。
3. 每个目录用一句话描述职责，不要复制代码。

**验收**：
```powershell
Test-Path D:\software\yun_cang\template          # 必须 False
Select-String -Path D:\software\yun_cang\README.md -Pattern 'template/'   # 必须无输出
Get-ChildItem D:\software\yun_cang\app -Directory | ForEach-Object Name   # 比对 README 是否全部覆盖
```

**通过标准**：README 列出的每个路径都真实存在（`.env`、`view/` 约定项除外）；不出现 `template/`；`public/admin` 一行明确写"构建产物 dist"。

**不要做**：改其它章节（环境要求、邮件说明等）；改任何代码。

---

### C2 · 更新 `RUNBOOK-yun_cang.md` 第 6.7 节的两条过期项（零风险，约 5 分钟）

**可改文件**：仅 `RUNBOOK-yun_cang.md`（工具仓库根），只改 `### 6.7 仍待验证 / 待决定` 小节

**背景**：6.7 有 5 条，其中两条已被后续工作解决：

| 条目 | 现在应改成 |
|---|---|
| 第 2 条「生成项目 README 与目录实际不符」 | 已部分解决：S2 已建出 `app/model/`、`app/validate/`（以及 `exception/`、`support/`）；`template/` 仍未使用，模板在 `view/`。README 校正见任务卡 C1 |
| 第 5 条「未匹配的 API 路径返回 500 而非 404」 | 已修复（S2）：API 未匹配路径现在返回 **JSON 404**（`{"code":404,"message":"接口不存在"}`），实现见 6.10 的 `app/exception/Handler.php` |

**步骤**：
1. 读 `RUNBOOK-yun_cang.md` 的 6.7 小节（约 10 行）。
2. 只改上述两条的状态描述；**保留第 1、3、4 条原样**。
3. 不要改 6.8 / 6.9 / 6.10 的内容。

**验收**：
```powershell
Select-String -Path RUNBOOK-yun_cang.md -Pattern '留到 S2 的 \`exception/Handler\`'   # 应无输出
Select-String -Path RUNBOOK-yun_cang.md -Pattern '^### 6\.7' -Context 0,8
```

**通过标准**：6.7 只剩 3 条待办（1/3/4）；两条已解决的措辞与上表一致；6.8–6.10 未被改动。

---

### C3 · `Index.php` 的 5 处 `Db::name` 换成模型（低风险，约 15 分钟）

**目标**：公开首页控制器还在用 `Db::name` 直查，改成通过模型（模型会自动过滤软删除），与 S2 的口径统一。

**可改文件**：仅 `D:\software\yun_cang\app\controller\Index.php`

**精确替换（照抄，不要自由发挥）**：

```php
// 文件顶部 use 区：新增以下三行
use app\model\Category;
use app\model\Product;
use app\model\Setting;

// 如果替换后文件里不再出现 Db::name / Db::，把 use think\facade\Db; 删掉

// 第 11 行
- $totalProducts = (int) Db::name('products')->count();
+ $totalProducts = (int) Product::count();

// 第 12 行
- $categoryCount = (int) Db::name('categories')->count();
+ $categoryCount = (int) Category::count();

// 第 13 行
- $onSaleProducts = (int) Db::name('products')->where('status', 'on_sale')->count();
+ $onSaleProducts = (int) Product::where('status', Product::STATUS_ON_SALE)->count();

// 第 14–16 行（whereRaw 那段）
- $lowStockCount = (int) Db::name('products')
-     ->whereRaw('stock_quantity <= warning_threshold')
-     ->count();
+ $lowStockCount = (int) Product::whereRaw('stock_quantity <= warning_threshold')->count();

// 第 18–20 行（平台名）
- $platformName = (string) Db::name('settings')
-     ->where('setting_key', 'platform_name')
-     ->value('setting_value');
+ $platformName = (string) Setting::value('platform_name');
```

**注意**：模型查询会自动附加 `deleted_at IS NULL`。当前库里没有软删行，所以数字与改前**完全一致** —— 这正是验收要确认的点。

**验收**：
```powershell
cd D:\software\yun_cang
php -l app\controller\Index.php
# 期望：No syntax errors detected

# 数据库真值（凭据由 .env 自加载，命令行不出现密码）
php D:\software\vibe-fullstack-agent\.backup\verify-index-stats.php

# 起服务验证首页（另起端口，确认后关掉）
php think run -p 8130
# 浏览器/curl：GET http://127.0.0.1:8130/ → HTTP 200，页面含「云仓商品库存管理平台」，4 个数字与上一步一致
```

> 前置：`Get-Service wampmysqld64` 必须是 Running（本机 2026-11-30 实测为 Stopped，需先起 WAMP）。MySQL 未起时 `/` 会 500，不要尝试自行启动服务。

**通过标准**：`php -l` 通过；`GET /` 返回 200；4 个数字与 SQL 一致；平台名正确；**只改了这一个文件**（`git status` 里 `yun_cang` 只多这一处改动）。

**失败处理**：立刻停。回滚该文件：`cd D:\software\yun_cang; git checkout -- app/controller/Index.php`，然后在回报里写清哪一步不符。

**不要做**：改视图 `view/index.html`、改路由、改 `Dashboard.php`（那是另一个接口）、顺手把 `Index.php` 重构成服务层。

---

### C4 · 机械核对：产出 S5 骨架清单（零风险，约 20 分钟，省我的时间最多）

**目标**：把"哪些文件该并入生成器骨架"从长文档里摘成一张可勾选的表，并逐条核对实际状态。

**可改文件**：仅新建 `D:\software\vibe-fullstack-agent\SKELETON-S5-CHECKLIST.md`；**不要改**任何现有文件。

**输入（只读）**：
1. `HINDSIGHT-ARCHIVE-2026-11-27-S2.md` 第十二节末尾列出的"S5 需要并入骨架的 S2 成果（提示）"清单；
2. `D:\software\yun_cang` 的实际文件（排除 `vendor`、`runtime`、`node_modules`、`public/admin/dist`）；
3. `src/skeleton.js`（当前骨架已注入的文件名单，约 15 个）。

**步骤**：
1. 从归档里抄出清单条目（一条不许漏）。
2. 对每条给出：`路径 | 分类（常量骨架/参数化模板/项目特有）| 归档提及(Y/N) | 当前存在(Y/N) | 已在骨架(Y/N) | 缺口说明`。
3. 再补一轮"实际有但归档没提"的文件（反向差集），JSON/YAML/neon 配置也算。
4. 最后给出汇总：常量骨架 N 个、参数化模板 M 个、项目特有 K 个。

**验收**：
```powershell
# 每个 Y/N 都必须可复现
Test-Path D:\software\yun_cang\app\BaseController.php        # True
Select-String -Path src\skeleton.js -Pattern 'BaseController' # 无输出 = 尚未并入骨架
```
- 表里每一条都能用 `Test-Path` 或 `Select-String` 复现；
- 归档清单条目全部出现（数量对得上）；
- 文件里不含"我觉得""大概"这类措辞，只写可核对的 Y/N。

**不要做**：改 `src/skeleton.js`、改 `validate-project.js`、写实现代码。这张卡只产出表。

---

### C5 · 归档开发期探针（零风险，约 10 分钟）

**目标**：`.backup/` 根目录混着 8 个开发期探针，挪进子目录并写说明，避免以后误用/误提交。

**可改**：仅在 `D:\software\vibe-fullstack-agent\.backup\` 内新建 `probes-2026-11-27/`，移动下列文件进去：

```
p1-probe.php  p2-probe.php  p3-probe.php  p4-probe.php
p5-transaction-probe.php  p8-bootstrap-probe.php  p8-rbac-probe.ps1
probe-route.ps1  probe-route-debug.ps1  probe-route-debug2.ps1
probe-server.err.log  probe-server.out.log  probe2-server.err.log
probe2-server.out.log  probe3-server.err.log  probe3-server.out.log
```

**不要动**：`s1-smoke.ps1`、`route-smoke.ps1`、`*.sql`（含 `yun_cang_before_prefix.sql`、`settings-snapshot.sql`）、`*.run.txt`。

**新建** `probes-2026-11-27/README.md`：一张表，每个探针一行 —— `文件 | 验证什么 | 结论 | 对应归档章节`。结论从 `HINDSIGHT-ARCHIVE-2026-11-27-S2.md` 对应小节抄一句（如"P1：Handler 绑定后 5 类异常全 PASS"）。

**验收**：
```powershell
cd D:\software\vibe-fullstack-agent
Get-ChildItem .backup -File | Where-Object { $_.Name -match '^p\d|^probe' }   # 应为空
Test-Path .backup\s1-smoke.ps1; Test-Path .backup\route-smoke.ps1            # 都 True
```

**不要做**：删除任何文件（只移动）；把探针改写成正式脚本。

---

### C6 ·（可选，额度够再做）前端状态枚举抽取第一小步

**目标**：新建 `constants/enums.js`，把商品状态的三件套集中，替换 `Products.vue` 里的 3 处字面量。**不做页面重构**。

**可改**：新建 `D:\software\yun_cang\resources\admin\src\constants\enums.js`；`resources\admin\src\views\Products.vue` 仅替换状态相关的字面量与 `statusLabel()`。

**要求**：
```js
// constants/enums.js（内容照抄）
export const PRODUCT_STATUS = [
  { value: 'draft',    label: '草稿',   type: 'info' },
  { value: 'on_sale',  label: '在售',   type: 'success' },
  { value: 'off_sale', label: '下架',   type: 'warning' }
];
export const productStatusLabel = (v) => PRODUCT_STATUS.find((s) => s.value === v)?.label || v;
export const productStatusType  = (v) => PRODUCT_STATUS.find((s) => s.value === v)?.type || 'info';
```
- `Products.vue` 里：下拉选项改为遍历 `PRODUCT_STATUS`；表格状态列改用 `productStatusLabel` + `productStatusType`；删除本地 `statusLabel()` 与重复字面量。
- **不要**改请求层、不要改 `api.js`、不要动其它 `.vue`。

**验收**：
```powershell
cd D:\software\yun_cang\resources\admin
npm run build            # 必须通过
```
人工看一眼：商品列表状态标签显示「在售/草稿/下架」，筛选下拉三项齐全。

**失败处理**：`git checkout -- resources/admin/src/views/Products.vue` 回滚，保留 `enums.js`（新文件不影响构建）。

---

## 5. 不要交给 CodeBuddy 的任务（我这边做）

| 任务 | 为什么给它风险高 |
|---|---|
| **S5 骨架化**（改 `src/skeleton.js` + 扩 `validateGeneratedStructure`） | 涉及生成器核心契约，改错会让**下一个项目**整体崩掉，且没有测试兜住 |
| **S3 前端页面内聚**（拆 `api.js`、`useTable/useForm`、views 目录重构） | 跨十几个文件，需要理解前端三层依赖与 UI 约定 |
| **PHPStan 闸门（S2/P9）** | 需要外网装包；且 level 7 会暴露一批类型问题，需要判断哪些是框架误报 |
| **决策 D4/D5 的实施**（`modelRouter.js`、MCP 接入） | 需要结合两份评估文档与断网约束做取舍 |
| **`Warning`/`Log` 改模型查询** | 别名下 `__TABLE__.deleted_at` 的拼法要实测，改错会静默漏数据 |
| **商品软删除方案**（唯一索引冲突） | 涉及索引设计决策，需先定方案再动 |
| **`.backup/*.ps1` 迁到 `scripts/` 并改从 `.env` 读凭据** | 要同时改 15/25 项断言脚本，改坏等于失去回归网 |
| **任何 S2 公共层、迁移、RBAC、路由改动** | 已有完整验收证据，重开只会引入漂移 |

---

## 6. 回报模板（每张卡都按这个贴回来）

```
## 任务：C3
- 改动文件：app/controller/Index.php（替换 5 处查询 + 调整 use）
- 执行的命令与关键输出：
  php -l => No syntax errors detected
  GET / => 200，页面数字 2 / 6 / 2 / 1
  SQL 对照 => 2 / 6 / 2 / 1
- 验收结论：通过
- 阻塞/未完成：无
- 额外改动：无（如果没有，写"无"；如果有，列出来并说明原因）
```

> 注意：如果中途发现文档与实际不符（比如某文件不存在），**以实际为准**并在回报里单独说明，不要顺手改别的文件。

---

## 7. 额度分配建议（按此顺序，随时可停）

| 顺序 | 卡 | 风险 | 预估耗时 | 停在这里的损失 |
|---|---|---|---|---|
| 1 | **C1** README 目录校正 | 零 | 5 分钟 | 无（纯文档） |
| 2 | **C2** RUNBOOK 6.7 两条 | 零 | 5 分钟 | 无 |
| 3 | **C4** S5 骨架清单核对 | 零 | 20 分钟 | 无（纯新增文件） |
| 4 | **C3** `Index.php` 模型化 | 低 | 15 分钟 | 可回滚单文件 |
| 5 | **C5** 探针归档 | 零 | 10 分钟 | 无 |
| 6 | **C6** enums 抽取（可选） | 中低 | 20 分钟 | 可回滚单文件 |

**建议**：先把 1–2–3 做完（纯文档/纯新增，零风险，且能立刻减少我后续的上下文开销），再做 C3。C6 视额度决定。

---

## 8. 交接后我（lead）怎么接

CodeBuddy 做完后，我会：

1. 逐卡跑验收命令复核（尤其 C3 的数字对照与 C4 的 Y/N 可复现性）；
2. 把 C1/C2/C5 记入 `dev_log.md` 与 `project_log.md`；
3. 把 C4 的表作为 **S5 的输入**（这是它最有价值的产出：把"骨架清单"从叙述变成可勾选的表）；
4. 继续按 [project_steps.md](project_steps.md) 的 P1→P2 顺序推进（其中 C3 完成后，P1 收尾项剩 4 条）；
5. 若 CodeBuddy 中途卡住，直接把回报里的"阻塞"贴给我，不要自己绕。

---

## 9. 相关文档

| 文档 | 用途 |
|---|---|
| [ARCHITECTURE-PLAN-2026-11-27.md](ARCHITECTURE-PLAN-2026-11-27.md) | S1–S5 计划与决策 D1–D5 |
| [HINDSIGHT-ARCHIVE-2026-11-27-S2.md](HINDSIGHT-ARCHIVE-2026-11-27-S2.md) | S2 执行记录（C4 的输入） |
| [RUNBOOK-yun_cang.md](RUNBOOK-yun_cang.md) | 落地手册（C2 的目标）· 6.10 是公共层用法 |
| [project_steps.md](project_steps.md) | 进度清单（下一步 P1–P5） |
| [MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md) · [LOCAL-MODEL-评估-2026-11-28.md](LOCAL-MODEL-评估-2026-11-28.md) | 决策 D4/D5（CodeBuddy 不要实施） |

---

## 十、执行结果（2026-11-30 收尾）

| 卡 | 内容 | 结论 | 复核方式 |
|---|---|---|---|
| C1 | README 目录结构校正 | ✅ 通过 | 无 `template/`；目录块与实际一致；提交只含 `README.md` |
| C2 | RUNBOOK 6.7 两条过期项 | ✅ 通过 | diff 仅 2 行；6.8–6.10 未动（lead 修正了一处已过时口径） |
| C4 | S5 骨架核对表 | ✅ 通过 | 84 行；三类 42/19/23；`app/` 40 个 php 无漏列（lead 补了判定方法学备注） |
| C5 | 探针归档 | ✅ 通过 | 16 位移入 + README；冒烟脚本语法 0 错误（lead 补归档 33 个日志） |
| C3 | `Index.php` 模型化 | ✅ 通过 | 仅 1 文件；页面数字 2/6/2/1 = DB；路由回归 25/25 |
| C6 | 前端枚举抽取 | ✅ 通过 | 两处下拉 + 状态列；`npm run build` 17.55s |

**结论：外包批次按预期完成**，且没有一张卡越界改动——6/6 都在"允许文件"范围内。

**留给 lead 的输入**：`SKELETON-S5-CHECKLIST.md`（27 项常量拷贝 + 19 项参数化模板 + 23 项项目特有）。
