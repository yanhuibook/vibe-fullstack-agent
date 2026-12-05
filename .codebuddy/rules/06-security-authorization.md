---
description: 安全与授权边界：写外部项目、装依赖、提交、凭据、Shell 的硬约束
alwaysApply: true
enabled: true
---

## 安全与授权边界不可越

写 `yun_cang` 等工作区外项目需额外授权；不擅自安装依赖；不生成真实 `.env`、密码、secret 或默认管理员凭据；不 `git commit` / `push` / `reset`；Shell 一律 `pwsh`。

- 正例：需要装 TypeScript 依赖时先停下申请授权；数据库账号只用应用专用账号且写进 `.env.example`。
- 反例：擅自 `npm install`，把 root 密码写进提示词或文档，用 `powershell.exe` 跑中文脚本。
- 依据：[CODEBUDDY.md:37-42][AI-CODE-DISCIPLINE.md:61-63,107-114,234][NEW-SESSION-PROMPT.md:48]
