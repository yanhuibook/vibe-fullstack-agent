# 项目日志（已并入开发日志）

> 本文件内容已合并到 [dev_log.md](dev_log.md)，为保留历史链接而留此指针，不再单独维护。

## 历史条目

- 2026-11-26：运行 `npm start` 尝试生成「文章模块」计划，模型返回 `needs_clarification`，未生成补丁。该次体验暴露了后续两个真实问题：初始化模式参数被吞、以及澄清后无二次提问循环。详见 [HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md](HINDSIGHT-ARCHIVE-2026-11-27-INIT-MODE-FIX.md)。
- 2026-11-27（晚）：按架构治理计划完成 S1 数据库治理（表前缀 `yc_`、BIGINT 主键、软删除、ENUM→VARCHAR、RBAC 三表、`php think migrate`），并修掉验收中发现的登录后子路径被路由前缀匹配吞掉的缺陷。详见 [HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md](HINDSIGHT-ARCHIVE-2026-11-27-S1-AND-ROUTE.md)。
- 2026-11-27（深夜）：完成 S2 后端公共层（异常与错误码、`BaseController`、6 个模型、2 个校验器、`BaseService`、34 处控制器响应收敛、`common.php`、RBAC 接线），并补上 S1 遗漏的「角色-节点」关联表；PHPStan level 7 因本机无外网未执行。详见 [HINDSIGHT-ARCHIVE-2026-11-27-S2.md](HINDSIGHT-ARCHIVE-2026-11-27-S2.md)。
- 2026-11-28：评估「用 MCP（Element Plus / ThinkPHP）生成代码是否省 token」，实测生成产物 ~40K token 里 90% 可由骨架化+模板渲染替代，MCP 对单次生成净亏；定 **决策 D4**：生成器不接 MCP，联网后只在验收/排障接 1 个项目型 MCP。详见 [MCP-评估-2026-11-28.md](MCP-评估-2026-11-28.md)。
- 2026-11-28：评估 MiniCPM5-1B（端侧 1B，Q4 688MB）对本项目的价值：**8K 窗口 + 40K 输出**决定它不能替代生成主链路；但与 S5 模板化联动后，"需求→spec"可降到 1B + 离线可跑，且断网时工具不再完全瘫痪；定 **决策 D5**（主链路仍用 DeepSeek，S5 后加离线降级档 T0）。详见 [LOCAL-MODEL-评估-2026-11-28.md](LOCAL-MODEL-评估-2026-11-28.md)。
- 2026-11-30：把可外包的简单任务拆成 6 张任务卡（README 校正、RUNBOOK 6.7、`Index.php` 模型化、S5 清单核对、探针归档、前端 enums 抽取）交给 CodeBuddy；主线判断类工作（S5 / S3 / PHPStan / D4-D5 实施）仍由本会话承担。详见 [HANDOFF-CODEBUDDY-2026-11-30.md](HANDOFF-CODEBUDDY-2026-11-30.md)。
- 2026-12-01：D4 部分实施——`yun_cang` 装入 `ymwl/think8-mcp`（18 工具，验收/排障）与全局 `@es-plus/mcp-server@1.5.0`（19 工具，CRUD 页面生成），CodeBuddy `.codebuddy/mcp.json` 配好两个 stdio server；前端 `@es-plus/vue3` 正式接入 `main.js`，`npm run build` 通过。E1 实测 2/3（路由项有 group 前缀缺陷，可用 `explain_url` 规避）。生成器 `src/*` 仍未接 MCP，D4 边界不变。当天还用两个 MCP 协作完成"用户管理"前后端全功能（4 个新 PHP 文件 + 2 个前端文件 + 5 条 API 路由），PHPStan level=5 全绿，数据层验证通过。傍晚汇总 AI 生成代码纪律为 [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)，并生成最终交接 [HANDOFF-2026-12-01-FINAL.md](HANDOFF-2026-12-01-FINAL.md)。完整复盘见 [HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md)。

- 2026-12-01（preset 架构改造）：生成器从"云仓专用"演进为"内核 + 可插拔项目类型包"。P1 最小可插拔 → P2 清单+加载器 → P3 骨架动态加载 → P4a 工具泛化 → P4b 第一个非云仓 preset（企业官网最小验证版），全部完成、逐卡人复核，测试从 71 增至 96 条全绿。期间决策"前台暂不引入 Tailwind CSS"（作为 preset 包级选项）。新增复盘 [HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md](HINDSIGHT-ARCHIVE-2026-12-01-PRESET-ARCHITECTURE.md) 与交接 [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md)。详见 `dev_log.md` §19.13–19.20。
- 2026-12-03（后台能力收口）：企业官网后台完成文件管理、五栏目全局基线、日志管理、系统设置与仪表盘系统信息闭环；生成器骨架/契约/测试/提示词/profile/文档同步完成，最终测试 127/127、契约 41 文件、build 成功、lint 0。新增复盘 [HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md](HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md) 与交接 [HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md](HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md)。详见 `dev_log.md` §19.63–§19.68。
- 2026-12-06（产品分类三级树）：企业官网产品分类升级为三级树，产品只挂启用叶子分类；新增 007 迁移并本地应用，父级改名级联刷新后代路径，接口冒烟与浏览器验收通过，冒烟数据已清理。新增复盘 [HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md](HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md) 与当前主交接 [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)。详见 `dev_log.md` §19.69–§19.70。

## 现在请看

- 开发进展与测试状态：[dev_log.md](dev_log.md)
- 落地验收清单：[project_steps.md](project_steps.md)
