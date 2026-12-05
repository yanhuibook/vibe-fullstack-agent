---
description: 后台五栏目与公开页基线不可裁剪，系统信息只读脱敏
alwaysApply: true
enabled: true
---

## 后台与公开页基线不可裁剪

所有新项目后台固定五栏目：新闻分类 / 新闻管理 / 文件管理 / 日志管理 / 系统设置；上传格式/大小/开关在 `yc_settings` 统一维护，媒体统一进 `yc_files`，关键写操作写 `yc_operation_logs`。仪表盘系统信息只读脱敏。

- 正例：`data.system` 只返回数据库类型/库名/版本、PHP/框架版本、白名单组件状态和业务能力；菜单只指向已注册路由。
- 反例：删掉五栏目任一入口；公开页泄露账号、密码、主机、端口、绝对路径，或调用 `phpinfo()`。
- 依据：[AI-CODE-DISCIPLINE.md:210-224][FRONTEND-CONTRACT.md:211-219,324-346][HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md:59-98]
