---
description: 地基优先：一处修复同步生成器源头、当前实例、文档/契约/测试三层
alwaysApply: true
enabled: true
---

## 地基优先，一处修复同步三层

发现实例问题先判断根因在哪一层；修复必须同步生成器/契约源头、当前实例、文档/契约/测试三层，少一层视为未完成。

- 正例：修 favicon 同时改骨架/preset、实例、契约断言与测试。
- 反例：只改 `corporate-site-full` 实例，不改生成器源头，下一个项目必然复发。
- 依据：[CODEBUDDY.md:22][AI-CODE-DISCIPLINE.md:157-165][HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md:200]
