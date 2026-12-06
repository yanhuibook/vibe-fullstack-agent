# 复盘归档：产品分类三级树闭环（2026-12-06）

**性质**：只读复盘归档。记录“为什么这么定、踩过什么坑、最终基线是什么”，不替代交接文件。
**交接入口**：[HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)
**流水**：[dev_log.md](dev_log.md) §19.69–§19.70
**适用仓库**：`D:\software\vibe-fullstack-agent`（生成器）与 `D:\software\corporate-site-full`（企业官网实例）

---

## 一、一句话结论

2026-12-06 把企业官网产品分类从“单层名称列表”升级为**最多三级的分类树**：分类有层级、完整路径和祖先链，产品只能挂启用叶子分类，父级改名会级联刷新后代路径；迁移、服务、前端、契约、纪律、测试、实例与文档同步完成，并通过接口冒烟和浏览器实测。

---

## 二、时间线

| 阶段 | dev_log | 用户诉求 | 落地结果 |
|---|---|---|---|
| 需求边界 | §19.69 | 产品分类要支持三级、产品只能选叶子、路径要完整可见 | 固定“三级 + 叶子 + 路径 + 祖先链”四项边界，先列字段/状态/CRUD/搜索/分页/错误提示清单 |
| 迁移落地 | §19.69 | 不破坏已应用迁移 | 新增 `007_product_category_tree.sql`，只做 additive 变更；`006_product_categories.sql` 未改 |
| 后端固化 | §19.69 | 防止成环、越级、误删 | `ProductCategoryService` / `ProductCategoryValidate` / `ProductCategoryController` 与 `ProductService` 同步约束 |
| 前端固化 | §19.69 | 列表和表单显示完整路径，下拉只给叶子 | 分类页显示层级与路径；产品表单下拉只列启用叶子；产品列表显示完整路径 |
| 三层同步 | §19.69 | 不能只修实例 | 生成器 `skeleton.product-category.js`、`skeleton.corporate.js`、`profiles/corporate-site.json`、测试、契约、纪律与两条规则同步 |
| 接口冒烟 | §19.69 | 接口行为要有证据 | 登录/CSRF/鉴权/options/CRUD/删除保护/产品保存全部实测，拒绝项返回预期业务错误码 |
| 浏览器验收 | §19.69 | 真机界面确认 | 创建三级链、产品保存、列表路径、父级改名级联刷新、清理测试数据全部实测 |
| 归档交接 | §19.70 | 归档、更新日志与文档、生成交接 | 本文 + 新交接文件 + 主入口指针切换 |

---

## 三、最终基线

### 3.1 数据契约

- `yc_product_categories` 增加 `parent_id`、`level`、`path`，沿用 `deleted_at` 与 `status`。
- `yc_products` 增加 `category_id`、`ancestor_ids`；保存产品时同时写入 `category`、`category_id`、`ancestor_ids`。
- 层级固定 1–3 级；`level = parent.level + 1`。
- `path` 用 ` / ` 连接祖先到自身名称；父级改名必须级联刷新全部后代路径。
- `ancestor_ids` 用逗号连接祖先 id（如 `4,5`），产品只存叶子分类 id。

### 3.2 迁移可移植性

- 只新增 `database/migrations/007_product_category_tree.sql`，不修改 `006_product_categories.sql`。
- MySQL 8 不支持 MariaDB 的 `ADD COLUMN IF NOT EXISTS` / `ADD KEY IF NOT EXISTS`；改为 `information_schema` + `PREPARE`/`EXECUTE` 动态 SQL。
- 动态 SQL 字符串里的空字符串默认值必须写成 `''''`，否则拼出的 ALTER 语句在 `DEFAULT '' AFTER` 附近报 1064。
- 本地迁移已应用：`sha1 4128d118a71b94ca0b0e56519805afd9283fe179`，`applied.log` 记录时间 `2026-12-06 14:45:15`。

### 3.3 服务与接口边界

- 分类列表返回层级、完整路径与中文/结构化状态，不显示原始枚举。
- `GET /api/admin/product-categories/options` 只返回启用项，并带 `level`、`path`、`leaf`。
- 产品表单分类下拉只列启用叶子分类，禁止手填文本或复用新闻分类。
- 新增时父级选择排除自身和后代，后端阻止父级成环。
- 删除父分类时若仍有子分类，拒绝；删除叶子分类时若仍被产品引用，拒绝。
- 父级改名触发后代 `path` 级联刷新，列表接口与 options 接口返回一致。

### 3.4 前端契约

- 分类管理页显示“级别”和“完整路径”列；编辑弹窗父级下拉排除自身和后代。
- 产品新增/编辑页分类下拉显示完整路径，只含叶子分类。
- 产品列表分类列显示完整路径，不再只显示末级名称。
- 所有请求继续走 `src/utils/request.js`，分页继续用 `page` / `page_size`、`useTable`、`PaginationBar`；没有第二套实现。

### 3.5 固化范围

- 生成器：`src/skeleton.product-category.js`、`src/skeleton.corporate.js`、`profiles/corporate-site.json`、`test/p4b-corporate.test.js`。
- 契约：`FRONTEND-CONTRACT.md` 的“产品分类树（2026-12-05 新增）”条款。
- 纪律：`AI-CODE-DISCIPLINE.md` §4.13 的产品分类树边界。
- 规则：`.codebuddy/rules/09-content-management.md`、`.codebuddy/rules/10-migration-portability.md`。
- 实例：`corporate-site-full` 的迁移、schema、控制器、服务、验证器、前端页面与 API 文件。

---

## 四、关键决策

| 决策 | 为什么 | 后果 |
|---|---|---|
| 新增 007 迁移，不改 006 | 已应用迁移代表历史事实，改动会破坏迁移指纹与既有环境 | 旧环境按序补 007；新环境全量迁移即含树字段 |
| 分类树最多三级 | 用户明确边界，避免无限递归与下拉层级过深 | 第四级新增直接业务错误拒绝 |
| 产品只挂启用叶子分类 | 防止产品挂到有子节点的“目录型”分类造成归类歧义 | options 接口给 `leaf` 标记，前端过滤 |
| 父级选择排除自身和后代 | 防止把父节点挂到子节点下形成环 | 前端过滤 + 后端校验双保险 |
| 改名级联刷新后代路径 | `path` 是展示与检索用的冗余字段，不刷新会与新名称不一致 | 列表和 options 接口同步更新 |
| 复用契约里的请求/分页/页面壳 | 避免页面内再写一套网络层和分页 | 契约扫描 43 个源文件通过 |

---

## 五、踩坑与根因

1. **007 迁移 1064 语法错误**  
   动态 SQL 里写 `DEFAULT '' AFTER`，拼出的 ALTER 变成 `DEFAULT ' AFTER ...`，在空字符串处断裂。改为 `DEFAULT '''' AFTER` 后通过。

2. **MariaDB 条件列语法不可用**  
   `ADD COLUMN IF NOT EXISTS` / `ADD KEY IF NOT EXISTS` 在 MySQL 8 不合法，且违反工具仓库规则 10。最终用 `information_schema` 检测 + `PREPARE`/`EXECUTE`。

3. **`agent-browser` CLI 不可用**  
   命令未识别，且未获授权安装依赖；改用 IDE 内置浏览器完成全部界面验收，控制台无错误/警告。

4. **产品删除需要独立复核**  
   冒烟产品的删除确认点击后未立即重开列表确认；后续通过产品列表接口复核 `total: 1`、仅剩原产品，确认删除生效。

---

## 六、验证证据链

### 6.1 迁移与测试

- 迁移输出：
  - `执行迁移 007_product_category_tree.sql（sha1 4128d118a71b94ca0b0e56519805afd9283fe179）`
  - `完成：007_product_category_tree.sql`
  - `全部迁移已应用`
- 生成器测试：`127 tests / 127 pass / 0 fail`。
- `node --check src/skeleton.product-category.js` 与 `node --check test/p4b-corporate.test.js` 通过。
- 契约扫描：`43 个源文件`，`✅ 契约校验通过`。
- 公共骨架校验：`校验通过：29 条，与源文件逐字节一致`。
- 前端构建：`✓ built in 30.54s`。
- 相关 PHP 文件 `php -l` 全部通过。

### 6.2 接口冒烟

- `GET /admin/login` → 200；`GET /api/admin/csrf` → 200。
- 未登录访问分类列表/options/新增接口 → 401；空登录请求 → 422。
- 第三级分类创建成功；第四级创建返回 `产品分类最多支持三级`。
- 删除仍有子分类的父级返回 `该分类下还有子分类，不能删除`。
- 删除仍被产品引用的叶子分类返回 `该分类下还有产品，不能删除`。
- 产品保存后详情接口返回：
  - `category_id: 6`
  - `category: "冒烟三级"`
  - `ancestor_ids: "4,5"`
  - `status: "on_sale"`

### 6.3 浏览器验收

- 创建 `冒烟一级 → 冒烟二级 → 冒烟三级`，列表路径分别为：
  - `冒烟一级`
  - `冒烟一级 / 冒烟二级`
  - `冒烟一级 / 冒烟二级 / 冒烟三级`
- options 接口确认三级节点 `id 6`、`parent_id 5`、`level 3`、`leaf true`。
- 产品表单下拉只出现叶子项：`数码`、`家电`、`百货`、`冒烟一级 / 冒烟二级 / 冒烟三级`。
- 产品保存后列表分类列显示完整路径。
- 创建 `冒烟编辑父 → 冒烟级联子`，父级改名为 `冒烟编辑父改名` 后，子分类路径刷新为 `冒烟编辑父改名 / 冒烟级联子`。
- 清理后分类列表 `total: 3`，仅 `数码 / 家电 / 百货`；产品列表 `total: 1`，仅原产品 `aaaaaaa`。
- 控制台无 `error`、无 `warn`，仅 3 条 CodeBuddy 注入的普通 `log`。

---

## 七、文件清单

### 7.1 实例项目 `corporate-site-full`

- 迁移与结构：`database/migrations/007_product_category_tree.sql`、`database/schema.sql`
- 后端：`app/service/ProductCategoryService.php`、`app/validate/ProductCategoryValidate.php`、`app/controller/api/ProductCategory.php`、`app/controller/api/Product.php`、`app/service/ProductService.php`
- 前端：`resources/admin/src/views/product-categories/index.vue`、`resources/admin/src/views/products/form.vue`、`resources/admin/src/views/products/index.vue`、`resources/admin/src/api/product-category.api.js`

### 7.2 生成器 `vibe-fullstack-agent`

- 骨架与包层：`src/skeleton.product-category.js`、`src/skeleton.corporate.js`、`profiles/corporate-site.json`
- 测试：`test/p4b-corporate.test.js`
- 规则与契约：`FRONTEND-CONTRACT.md`、`AI-CODE-DISCIPLINE.md`、`.codebuddy/rules/09-content-management.md`、`.codebuddy/rules/10-migration-portability.md`
- 本轮归档：`HINDSIGHT-ARCHIVE-2026-12-06-PRODUCT-CATEGORY-TREE.md`、`HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md`

---

## 八、未闭环与接手提示

- 本阶段产品分类树相关 P0 项已闭环；历史 P1（TypeScript 档①）、P2（工具仓库数据库文档整理）保持原优先级，不因本阶段自动消失。
- 007 迁移已在本地实例应用；新环境仍需执行 `php think migrate`，不得手工跳过。
- `agent-browser` CLI 未安装，后续浏览器验收继续使用 IDE 内置浏览器，除非用户明确授权安装。
- 不要把冒烟数据固化成基线；本轮所有 `冒烟*` 分类与产品均已删除。

---

## 九、关联文档

- 最新交接：[HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)
- 上一阶段归档：[HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md](HINDSIGHT-ARCHIVE-2026-12-03-SYSTEM-CONSOLE-CLOSED.md)
- 开发日志：[dev_log.md](dev_log.md) §19.69–§19.70
- 前端契约：[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md)
- AI 纪律：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)
