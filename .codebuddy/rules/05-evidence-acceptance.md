---
description: 验收证据链：命令真跑、输出真看、失败即停
alwaysApply: true
enabled: true
---

## 验收必须有证据链

命令必须真跑、输出必须真看；说“通过”需要命令实际执行、输出实际看过、失败立刻停。语法通过不等于可交付，前端 UI 必须浏览器实测。

- 正例：按 HANDOFF §六贴完整命令与关键输出，失败即停并报告。
- 反例：`php -l` 过了就宣称完成；失败后连试三次或自行换方案重试。
- 依据：[CODEBUDDY.md:29,46-55][AI-CODE-DISCIPLINE.md:246-272][FRONTEND-CONTRACT.md:242-244]
