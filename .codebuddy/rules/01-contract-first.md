---
description: 前端代码统一契约：先读 FRONTEND-CONTRACT.md，契约已有写法照抄，禁止第二套实现
alwaysApply: true
enabled: true
---

## 契约优先，禁止第二套实现

写前端代码前必须先读 `FRONTEND-CONTRACT.md`。契约里已有的写法照抄，不得自造第二套；契约没有的模式，写完必须回写契约。

- 正例：分页统一用 `page` / `page_size`、`useTable`、`PaginationBar`；请求统一走 `src/utils/request.js`。
- 反例：页面直接 `fetch` / `axios`，自己拼分页参数，或在页面里再写一套 `<el-config-provider>`。
- 依据：[CODEBUDDY.md:23][AI-CODE-DISCIPLINE.md:144-155][FRONTEND-CONTRACT.md:13-20,32-68,88-111,192-197]
