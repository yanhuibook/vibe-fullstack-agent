# CodeBuddy 项目规则（自动加载入口）

**适用**：`D:\software\vibe-fullstack-agent`（生成器）与 `D:\software\yun_cang`（生成项目）。
**性质**：CodeBuddy 项目级入口。本文件只做"指路 + 最高优先级摘要"，权威细节在被引用的文档里，**不复制、不另立一套**（契约优先）。
**官方约定**：CodeBuddy 使用 `CODEBUDDY.md` 与 `.codebuddy/rules/` 约束 AI，不是 `AGENT.md`。

---

## 一、必读文档（按此顺序）

1. [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md) — **当前主入口交接**：产品分类三级树、007 迁移、接口与浏览器验收、验收命令与未闭环项；旧 `HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md` 降为历史基线
2. [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) — 纪律总纲：§4.6 契约优先、§4.7 地基优先、§4.8 自有基线/本地资料优先、开源仅未知方向兜底、§4.9 跨文件自检、§4.10 生成结果固化、§4.11 受边界约束的复用、§4.12 模块完整度规划
3. [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) — 前端统一契约：**写前端代码前必读**
4. [REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md) · [REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md](REFERENCE-vue3-element-admin-STYLE-ANALYSIS.md) · [REFERENCE-vue3-element-admin-raw.scss](REFERENCE-vue3-element-admin-raw.scss) — 界面/样式问题**先复用自有已验证基线，再读本地参考**；两者都没有且方向未知才爬，爬完落盘并固化

人工复制版开场白见 [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md)。

---

## 二、最高优先级纪律（摘要）

1. **地基优先**：修问题先修生成器/契约源头 + 当前实例 + 文档/契约/测试三层，少一层视为未完成。
2. **契约优先**：前端契约里有的照抄，没有的才写新代码，写完回写契约；同一功能禁止并行实现。
3. **自有基线优先，开源仅兜底**：骨架/preset 与契约里已验证的实现直接复用；再读三份本地参考，命中即落地、不现爬；仅方向未知且本地无命中才爬，爬完落盘、补分析、回写契约并固化（纪律 §4.8/§4.10）。
4. **固化优先，边界内复用**：已验证模块优先作为经验参考，边界一致处直接复用；生成不是任性发挥，超出边界须登记并走固化闭环（纪律 §4.10/§4.11）。
5. **模块完整度优先**：每个模块先列清单（字段/时间/状态/CRUD/搜索/分页/错误提示）再写码；时间要可见且空安全，状态要中文映射，禁止缺胳膊少腿（纪律 §4.12）。
6. **五栏目全局基线**：所有新建项目必须带“新闻分类 / 新闻管理 / 文件管理 / 日志管理 / 系统设置”，内核骨架无条件注入，preset 只能增强覆盖；媒体资源闭环走 `FormData` + `utils/request.js`，删除前检查引用；上传格式/大小由系统设置统一维护；关键写操作必须写入 `yc_operation_logs`。
7. **不重写、不扩面、不连试**：已有成果先保护，一次只做一件事，验收失败立刻停。
8. **证据优先**：命令真跑了、输出真看了才能说"通过"；语法过 ≠ 可交付。
9. **人做判断，AI 做执行**：核心契约、跨文件重构、决策取舍一律人做。
10. **交接读取最小必要**：五份文档按区段读（HANDOFF §一/二/三/五/六、纪律 §4.6–§4.12/§7.7、契约 §5.1/§5.2/§8.3/§8.5）；`dev_log.md`/`project_steps.md` 只定位 §号段落，不整篇读，确需全文先获授权。

---

## 三、硬边界（违反即作废）

- **不重新生成 `yun_cang`**（`node src/index.js --init`），会覆盖 8 轮人工修复。
- 不改 `yun_cang/app/` 下 S2 公共层、数据库结构、`route/app.php`、`.env`。
- 不擅自 `npm install` / `composer require`（装依赖需人明确批准）。
- 不 `git commit` / `push` / `reset` / `checkout .`，是否提交由用户决定。
- 写 `yun_cang`（工作区外）需用户额外授权。
- Shell 一律 `pwsh`，不用 `powershell.exe`。

---

## 四、验收命令（改完必跑）

```powershell
cd D:\software\vibe-fullstack-agent
node --test test/*.test.js                                            # 期望 129/129
node scripts/validate-contract.js D:\software\corporate-site-full\resources\admin\src  # 期望退出码 0
cd D:\software\corporate-site-full\resources\admin; npm run build    # 期望成功
```

当前基线（2026-12-06 复核）：全量测试 129/129 通过（含跨文件自检 10 条、样式类名差集 1 条、RBAC 默认角色断言 1 条、文件管理媒体库专项 1 条、仪表盘统计卡片与系统信息专项 1 条、所有项目五栏目与仪表盘系统信息专项 1 条、企业官网日志管理专项 1 条、企业官网系统设置专项 1 条、产品分类树专项、搜索栏统一基线专项 2 条）；契约校验 43 文件通过、公共骨架 29 条一致、build 成功、lint 0。

---

## 五、当前状态速记

- 2026-12-01 preset P1–P4b 完成，96/96；用户管理 P0 #2 浏览器确认闭环。
- 2026-12-02 前端地基完成：契约 + 6 处违规归零 + 界面产品化四步 + favicon 三层修复 + 输入 focus + 开源参考本地缓存。
- TypeScript **仅规划未执行**（`PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md`），执行档①需用户授权装依赖。
- 当前状态：P0 #1/#2 全部闭环，历史 P1 #4 `verify.ps1` 已落地并 6/6 PASS；未闭环见新主交接 §七：P1 TS 档①（需授权装依赖）、P2 工具仓库数据库文档整理（需定义范围）；P1 #5 生成后自检脚本已于 2026-12-03 完成。2026-12-06 产品分类三级树已闭环（007 迁移、契约 43 文件、浏览器验收通过、冒烟数据清理）；历史 P2 #6 `get_routes` 前缀缺陷已本地修复，企业官网建库与浏览器验收已关闭。
