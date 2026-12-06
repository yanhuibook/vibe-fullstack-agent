---
description: 迁移 SQL 必须兼容 MySQL 8：禁止 MariaDB 专有 IF NOT EXISTS，幂等 ALTER 用 information_schema + PREPARE 动态执行
alwaysApply: true
enabled: true
---

## 迁移 SQL 必须兼容 MySQL 8

项目目标是 MySQL 8。迁移文件禁止使用 MariaDB 专有语法；需要重复执行安全时，用 `information_schema` 判断列/索引是否存在，再动态执行 `ALTER TABLE`。

- 正例：`CREATE TABLE IF NOT EXISTS ...`；对列/索引先查 `information_schema.COLUMNS` / `information_schema.STATISTICS`，再 `PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;`。
- 正例：迁移执行器按分号切分，SQL 字符串字面量里不写分号。
- 正例：动态 SQL 里需要生成 `DEFAULT ''` 时，外层字符串必须写成 `DEFAULT ''''`；四个单引号才会在拼出的 ALTER 语句里得到两个单引号。
- 反例：`ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...`、`ADD KEY IF NOT EXISTS ...`；这类写法在 MySQL 8 报 1064，导致迁移中断。
- 反例：动态 SQL 里写 `DEFAULT '' AFTER ...`，只生成一个引号，MySQL 8 报 1064（`near '' AFTER ...`）。
- 反例：迁移失败后不验证前序语句状态就要求全库还原；应先判断 `CREATE TABLE IF NOT EXISTS` 是否已生效、`applied.log` 是否未写入，再决定是否可直接修正重跑。
- 依据：[AI-CODE-DISCIPLINE.md §五][database/migrations/006_product_categories.sql]
