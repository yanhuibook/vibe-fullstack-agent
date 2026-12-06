---
description: 内容管理归类：新闻、产品、案例等内容型模块统一归入“内容管理”一级栏目，作为其子项；路由路径保持不变，侧栏按 meta.group 分组
alwaysApply: true
enabled: true
---

## 内容管理归类

新闻、产品、案例、文章等内容型模块统一归入“内容管理”一级栏目，不得作为孤立顶层栏目散落。后台菜单基线升级为：内容管理（含新闻分类/新闻管理/产品/案例等子项）、文件管理、日志管理、系统设置；仪表盘为首页。

- 正例：路由仍用 `news`、`news-categories`、`product-categories`、`products`、`cases`，在 `meta` 上标记 `group: '内容管理'`，侧栏用 `el-sub-menu` 渲染“内容管理”分组，子项指向原路由。
- 正例：产品分类是内容管理域的独立模块，产品新增/编辑的分类下拉只读取 `yc_product_categories` 的启用项，不手填文本、不复用新闻分类。
- 正例：产品分类固定最多三级，产品只挂启用叶子分类；分类表有 `parent_id` / `level` / `path`，产品表有 `category_id` / `ancestor_ids`，新增迁移只追加 `007`，不修改已应用的 `006`。
- 正例：新增内容型模块时先判断是否属于内容管理域，复用统一的内容字段、状态、时间、封面、正文、分类与日志能力。
- 反例：把新闻、产品、案例分别做成互不相关的顶层菜单；为分组改动已验证的路由路径和 API 路径；只改菜单文案不改侧栏渲染结构导致子项不可见。
- 依据：[AI-CODE-DISCIPLINE.md §4.13][FRONTEND-CONTRACT.md §8.5][HANDOFF-2026-12-03-SYSTEM-CONSOLE-CLOSED.md §二]
