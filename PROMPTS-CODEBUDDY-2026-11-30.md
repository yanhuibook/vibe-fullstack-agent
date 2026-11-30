# 发给 CodeBuddy 的 Prompt（可直接复制）

**日期**：2026-11-30 · 配合 [HANDOFF-CODEBUDDY-2026-11-30.md](HANDOFF-CODEBUDDY-2026-11-30.md) 使用
**用法**：新开一个 CodeBuddy 会话 → 先贴 **P0 通用开场** → 再贴 **一张任务卡** → 做完贴回报 → 换下一张。

> ⚠️ 不要一次贴全部 6 张，也不要把 HANDOFF 全文（12KB）贴进去——纯烧额度。

> 复核提示：每张卡都要确认"只改了允许的文件"。若做完后被提交了，用 `git show --name-only --format='' HEAD` 检查；未提交则用 `git status --porcelain`。两者选一即可。

---

## 发送顺序（重要）

| 序 | 卡 | 需要 MySQL | 风险 |
|---|---|---|---|
| 1 | C1 README 校正 | ❌ | 零 |
| 2 | C2 RUNBOOK 6.7 | ❌ | 零 |
| 3 | C4 S5 清单核对 | ❌ | 零 |
| 4 | C5 探针归档 | ❌ | 零 |
| 5 | C3 `Index.php` 模型化 | ✅（当前 `wampmysqld64` 是 Stopped，先自己启动 WAMP） | 低 |
| 6 | C6 enums 抽取（可选） | ❌ | 中低 |

---

## P0 · 通用开场（每张卡前面都贴这段）

```
你是 Windows 上的编码助手，处理一个已有项目的小任务。任务边界很窄，严格照做。

两个目录：
- 工具仓库（工作区）：D:\software\vibe-fullstack-agent
- 生成的项目：D:\software\yun_cang

硬规则（违反即作废）：
1. 只改我指定的文件，其它一律不碰，包括"顺手优化"和注释美化。
2. 不做重构，不新增依赖，不执行 npm install / composer require（本机无外网，必然失败）。
3. 不执行 git commit / push / checkout / reset。
4. 不改 .env；不改 .backup\s1-smoke.ps1 与 .backup\route-smoke.ps1；不把 .backup 内容外传。
5. 任何一步验收不通过就立刻停下，说清楚卡在哪一步、报错原文是什么；不要连试三次。
6. PowerShell 一律用 pwsh（不要用 powershell.exe，它会把中文脚本读成乱码并报语法错）。
7. 完成后只按"回报格式"输出，不要贴大段代码。

现在做下面这个任务：
<粘贴 P1–P6 中的一节>
```

---

## P1 · 对应 C1：`yun_cang/README.md` 目录结构校正

```
任务 C1：校正 D:\software\yun_cang\README.md 的「目录结构」

只改这一个文件的「## 目录结构」代码块（约 20 行）及其下方那一行说明，其它章节一律不动。

该文档目前有 4 处与事实不符：
1. 写了 template/（公开站点模板）——该目录不存在，模板在 view/；
2. 写了 "public/admin/ 管理后台 SPA 源码"——源码实际在 resources/admin/，public/admin/ 下只有构建产物 dist/；
3. 缺 app/exception/ 与 app/support/ 两个目录；
4. 缺 app/ 下的 BaseController.php、common.php、middleware.php、provider.php，以及 database/migrations/、phpstan.neon。

做法：
1. 先跑 Get-ChildItem D:\software\yun_cang\app -Directory | ForEach-Object Name 和 Get-ChildItem D:\software\yun_cang\app -File | ForEach-Object Name，拿到真实清单；
2. 按真实清单重写该代码块，每个目录/文件一句话职责；
3. 保留原有"说明：ThinkPHP 8 的目录约定以官方文档为准…"那一行。

验收（自己跑并把结果贴出来）：
- Test-Path D:\software\yun_cang\template              → 必须是 False
- Select-String -Path D:\software\yun_cang\README.md -Pattern 'template/' → 必须无输出
- 自查：README 里出现的每个路径都能在 D:\software\yun_cang 下找到（.env 除外）

回报格式：
1) 改后的代码块全文
2) 上面两条命令的结果
3) 是否只动了这一个文件
```

---

## P2 · 对应 C2：`RUNBOOK-yun_cang.md` 6.7 两条过期项

```
任务 C2：更新 D:\software\vibe-fullstack-agent\RUNBOOK-yun_cang.md 的第 6.7 节

只改「### 6.7 仍待验证 / 待决定」里的第 2、5 条；第 1、3、4 条保持原样；不要动 6.8、6.9、6.10。

这两条已被后续工作解决，改成下面的表述：

第 2 条（原「生成项目 README 与目录实际不符」）→ 
已部分解决（2026-11-30）。S2 已建出 app/model/、app/validate/（另有 app/exception/、app/support/）；template/ 始终未使用，公开站点模板在 view/。README 正文的目录结构已按实际校正。

第 5 条（原「未匹配的 API 路径返回 500 而非 404」）→ 
已修复（S2）。API 未匹配路径现在返回 JSON 404：{"code":404,"message":"接口不存在"}；实现见 6.10 记录的 app/exception/Handler.php。

验收（自己跑并贴结果）：
- Select-String -Path RUNBOOK-yun_cang.md -Pattern '留到 S2'  → 必须无输出
- Select-String -Path RUNBOOK-yun_cang.md -Pattern '^### 6\.7' -Context 0,8 → 贴出来，应只剩 3 条待办
- 确认 6.8 / 6.9 / 6.10 三节内容未被改动

回报格式：改后的 6.7 小节全文、两条命令结果、一句确认"6.8–6.10 未改"。
```

---

## P3 · 对应 C4：产出 S5 骨架清单（零风险，省 lead 时间最多）

```
任务 C4：新建 D:\software\vibe-fullstack-agent\SKELETON-S5-CHECKLIST.md

这是一张"哪些文件应该由生成器骨架自带"的核对表。只新建这一个文件，不改任何现有文件。

输入（只读）：
1) HINDSIGHT-ARCHIVE-2026-11-27-S2.md 第十二节，末尾有一段「S5 需要并入骨架的 S2 成果（提示）」；
2) src/skeleton.js —— 当前骨架已注入的文件名单；
3) D:\software\yun_cang 的实际文件（排除 vendor、runtime、node_modules、public/admin/dist、database/yun_cang.sql）。

步骤：
1. 从归档里逐条抄出清单，一条不许漏；
2. 每条填一行表格：| 路径 | 分类 | 归档提及 | 当前存在 | 已在骨架 | 缺口说明 |
   - 分类只能是：常量骨架 / 参数化模板 / 项目特有
   - 「当前存在」「已在骨架」只能填 Y 或 N，且必须能用命令复现
3. 再补一轮反向差集：实际存在但归档没提的文件（app/ 下所有 .php、config/、database/migrations/、phpstan.neon 等）；
4. 结尾给汇总：常量骨架 N 个、参数化模板 M 个、项目特有 K 个。

验收（自己跑并贴结果）：
- 抽查 3 条：Test-Path 对应文件；Select-String -Path src\skeleton.js -Pattern '<文件名>' 判断是否已在骨架
- 全文不允许出现"大概/应该/可能"这类模糊措辞

回报格式：文件路径、总行数、三类各多少个、抽查 3 条的命令与结果。
```

---

## P4 · 对应 C5：`.backup` 探针归档

```
任务 C5：把 D:\software\vibe-fullstack-agent\.backup 下的开发期探针归档

只做两件事：建子目录 + 移动文件 + 写一个说明。不删除任何文件；不动 *.sql；
不动 s1-smoke.ps1 与 route-smoke.ps1。

新建目录：.backup\probes-2026-11-27\
把下列 16 个文件**移动**进去（只移动，不改内容）：
p1-probe.php  p2-probe.php  p3-probe.php  p4-probe.php
p5-transaction-probe.php  p8-bootstrap-probe.php  p8-rbac-probe.ps1
probe-route.ps1  probe-route-debug.ps1  probe-route-debug2.ps1
probe-server.err.log  probe-server.out.log  probe2-server.err.log
probe2-server.out.log  probe3-server.err.log  probe3-server.out.log

再新建 .backup\probes-2026-11-27\README.md，一张表：| 文件 | 验证什么 | 结论 |
结论从 HINDSIGHT-ARCHIVE-2026-11-27-S2.md 对应小节各抄一句（例如 P1 是"Handler 绑定后 5 类异常全 PASS"）。

验收（自己跑并贴结果）：
- Get-ChildItem .backup -File | Where-Object { $_.Name -match '^p\d|^probe' } → 必须为空
- Test-Path .backup\s1-smoke.ps1 → True；Test-Path .backup\route-smoke.ps1 → True
- Get-ChildItem .backup\probes-2026-11-27 | Measure-Object → 17 项（16 个文件 + README）

回报格式：移动了几个文件、三条验收结果、README 表有几行。
```

---

## P5 · 对应 C3：`Index.php` 模型化（需 MySQL 先启动）

> 发这张卡之前，先确认 WAMP 的 MySQL 已启动（否则 `/` 会 500，验收无从谈起）。

```
任务 C3：把 D:\software\yun_cang\app\controller\Index.php 的 5 处 Db::name 换成模型查询

只改这一个文件。

前置检查（不通过就停）：
- Get-Service wampmysqld64 → 必须是 Running。不是的话直接停止并回报"MySQL 未启动，无法验收"，不要尝试启动服务。
- php D:\software\vibe-fullstack-agent\.backup\verify-index-stats.php
  → 记下输出的 4 个数字（商品总数 / 分类数 / 在售 / 低库存），这是数据库真值。

改法（照抄，别自由发挥）：
1) 顶部 use 区新增三行：
   use app\model\Category;
   use app\model\Product;
   use app\model\Setting;
2) 五处替换：
   Db::name('products')->count()
     → Product::count()
   Db::name('categories')->count()
     → Category::count()
   Db::name('products')->where('status', 'on_sale')->count()
     → Product::where('status', Product::STATUS_ON_SALE)->count()
   Db::name('products')->whereRaw('stock_quantity <= warning_threshold')->count()
     → Product::whereRaw('stock_quantity <= warning_threshold')->count()
   Db::name('settings')->where('setting_key', 'platform_name')->value('setting_value')
     → Setting::value('platform_name')      （外层原有的 (string) 保留）
3) 替换后若文件已不再使用 Db，删除 use think\facade\Db;

注意：模型查询会自动附加 deleted_at IS NULL；当前库里没有软删行，所以 4 个数字应与改前完全一致——这正是要验收的点。

验收（自己跑并贴结果）：
- php -l app\controller\Index.php → 期望 "No syntax errors detected"
- 另开一个终端：cd D:\software\yun_cang; php think run -p 8130
- 访问 http://127.0.0.1:8130/ → 期望 HTTP 200，页面含"云仓商品库存管理平台"，4 个数字与前置检查记下的一致
- 关掉服务
- git -C D:\software\yun_cang status --porcelain → 期望只有 app/controller/Index.php 一处改动

失败就回滚并如实回报：
git -C D:\software\yun_cang checkout -- app/controller/Index.php

回报格式：替换了哪几行、每条命令的结果（4 个数字写出来）、是否只有这一个文件被改。
```

---

## P6 · 对应 C6（可选）：前端状态枚举抽取

```
任务 C6（可选）：前端抽取商品状态枚举的第一小步

只做两件事，不做页面重构。

1) 新建 D:\software\yun_cang\resources\admin\src\constants\enums.js：
export const PRODUCT_STATUS = [
  { value: 'draft',    label: '草稿', type: 'info' },
  { value: 'on_sale',  label: '在售', type: 'success' },
  { value: 'off_sale', label: '下架', type: 'warning' }
];
export const productStatusLabel = (v) => PRODUCT_STATUS.find((s) => s.value === v)?.label || v;
export const productStatusType  = (v) => PRODUCT_STATUS.find((s) => s.value === v)?.type || 'info';

2) 只改 resources\admin\src\views\Products.vue 里与状态有关的三处：
   - 状态筛选下拉：改为遍历 PRODUCT_STATUS 生成选项
   - 表格状态列：标签用 productStatusLabel(row.status)，tag type 用 productStatusType(row.status)
   - 删除本文件内的 statusLabel() 与重复的 draft/on_sale/off_sale 字面量
不要改请求层，不要改 api.js，不要动其它 .vue。

验收（自己跑并贴结果）：
- cd D:\software\yun_cang\resources\admin; npm run build → 必须成功（贴最后 3 行）
- git -C D:\software\yun_cang status --porcelain → 只有 enums.js（新增）+ Products.vue（修改）

失败回滚：git -C D:\software\yun_cang checkout -- resources/admin/src/views/Products.vue
（enums.js 是新文件，留着不影响构建）

回报格式：改动点、build 结果、git 状态。
```

---

## 异常跟进话术（复制用）

**A. 它卡住 / 报错了**
```
停下，不要继续改。只回答三件事：1) 卡在哪一步；2) 报错原文（完整贴出）；3) 你怀疑的原因。
不要自己换方案重试。
```

**B. 它改了范围外的文件**
```
你改动了范围外的文件。请：1) 列出所有被改动的文件（git status）；2) 把范围外的文件恢复原样
（git checkout -- <路径>）；3) 说明为什么会动到它们。之后停下等我确认。
```

**C. 验收不通过但它想再试**
```
不要连试。把当前文件内容、失败的验收命令与完整输出贴给我，停下等指示。
```

**D. 额度快用完、任务做了一半**
```
现在停止改动。输出当前进度：已完成的步骤、未完成的步骤、当前文件状态（git status），
以及下一个人接手需要注意的一点。不要再做任何修改。
```

---

## 回报转给我时（我这边复核）

它交回来之后，你直接把回报原文贴给我即可。我会跑：C1 的路径比对、C2 的小节 diff、C4 的抽样 `Test-Path`、C3 的 `php -l` + `verify-index-stats.php` 数字对照 + `git status` 范围检查，然后把结果记进 `dev_log.md`。
