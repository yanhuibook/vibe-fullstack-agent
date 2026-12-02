# 前端统一契约（列表页 / 表单 / 请求）

**日期**：2026-12-01
**状态**：生效中（生成器与 CodeBuddy 共同遵守）
**来源**：[dev_log.md](dev_log.md) §19.21（用户管理表格空白）· [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md) · 全量前端对比（41 文件）
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) §4.6（契约优先）

> **一句话原则**：契约里有的，照抄，不许自己造；契约里没有的，才准写新代码，写完要把新模式补回契约。

---

## 0. 怎么用这份契约（契约优先）

任何生成方式——生成器模板、CodeBuddy、es-plus MCP、人工编写——产出前端代码前必须：

1. **先查契约**：本文 §1–§5 有没有覆盖你要写的东西（分页、搜索、表格、请求、表单）。
2. **有契约 → 照抄**：直接用契约指定的公共组件/函数/参数名，不许另写一套。
3. **没契约 → 先问**：这是不是真的新模式？如果是，向用户确认后再写；写完**必须**把新模式补进本文和 `AI-CODE-DISCIPLINE.md`。
4. **禁止并行实现**：同一功能不许存在两套写法。发现已有两套，立刻报告，不要再加第三套。

**违反契约的典型表现**（都是真实发生过的）：
- 页面自带 `fetchData` + 直连 `httpRequest`，绕过 `request.js` 的 CSRF 与统一错误语义
- 自己定义 `pageIndex/pageSize` 而不是用契约的 `page/page_size`
- 自己写分页组件而不用 `PaginationBar`
- 自己解包 `res.data.list` 而不用 `useTable`

---

## 1. 网络契约

### 1.1 唯一出口

所有 HTTP 请求必须走 `src/utils/request.js` 的 `request(method, url, body)`：

```js
import { request } from '@/utils/request';
```

它已经提供：
- `X-CSRF-Token` 头（非 GET 请求自动注入，`request.js:13-15`）
- `credentials: 'same-origin'`
- JSON body 序列化
- 非 2xx 统一抛 `Error(data.message || '请求失败')`

**禁止**：
- 页面里 `fetch()` / `axios()` 直接调用
- `import { httpRequest } from '@es-plus/vue3'` 并直接使用（这是裸 httpRequest，不带 CSRF）
- 自己拼 CSRF 头

### 1.2 es-plus 接入方式（唯一合法形态）

`src/main.js:13-23` 的 `esPlusHttpRequest` 是 es-plus 与项目 `request()` 的**唯一桥接点**：

```js
function esPlusHttpRequest(params) {
  const { url, method = 'GET', formParams = {}, pageIndex, pageSize, data, body } = params || {};
  // es-plus 的 pageIndex/pageSize 在这里一次性转成契约的 page/page_size
  // 然后 return request(method, finalUrl, data ?? body)
}
app.use(EsPlus, { httpRequest: esPlusHttpRequest });
```

规则：
- es-plus 组件（`EsTable`/`EsForm`/`EsCrudPage`）只能通过 `app.use` 注入的全局适配器发请求
- **页面禁止** import 裸 `httpRequest`；要调接口就用 `src/api/*.api.js` 里的封装函数（它们都基于 `request()`）
- es-plus 内部的 `pageIndex/pageSize` 只在适配器里转换一次，不扩散到页面代码

### 1.3 API 封装层

每个后端模块一个 `src/api/<module>.api.js`，全部基于 `request()`。新增接口先在对应 `.api.js` 加函数，页面只 import 这些函数，不在页面里写 URL。

---

## 2. 数据契约（请求/响应结构）

### 2.1 后端统一响应

```json
{ "code": 0, "message": "", "data": { "list": [], "total": 0, "page": 1, "page_size": 10 } }
```

- `code: 0` 表示成功，非 0 表示失败（`message` 为错误说明）
- 列表页的 `data` 必须含 `list`（数组）和 `total`（数字）

### 2.2 分页请求参数（唯一命名）

| 参数 | 含义 | 默认值 |
|---|---|---|
| `page` | 页码，从 1 开始 | 1 |
| `page_size` | 每页条数 | 10 |

**禁止**在发给后端的请求里用 `pageIndex`、`pageSize`、`per_page`、`limit` 等别名。es-plus 的 `pageIndex/pageSize` 只在 `main.js` 适配器里转成 `page/page_size`。

### 2.3 列表数据解包（唯一方式）

统一由 `useTable` 完成（`src/composables/useTable.js`）：

```js
const { list, total, page, loading, load } = useTable(fetcher, pageSize);
```

- `fetcher({ page, page_size })` 返回后端原始响应
- `useTable` 内部读 `res.data.list` / `res.data.total`
- **页面禁止**自己解包 `res.data.list`

> 已知缺陷（待修）：`useTable.js:13` 目前只发 `{ page: p }`，`pageSize` 未进请求；`PaginationBar` 显示的 per-page 可能与后端实际不一致。修法见 §6 待办。

---

## 3. 列表页契约

### 3.1 必备组件（一个都不能少）

| 功能 | 组件 | 路径 |
|---|---|---|
| 取数 + 分页状态 | `useTable` | `src/composables/useTable.js` |
| 分页控件 | `PaginationBar` | `src/components/PaginationBar.vue` |
| 表格 | `el-table` | Element Plus（直接注册） |
| 搜索栏 | `el-form inline` + 契约化的 filters | 见 §3.3 |

### 3.2 标准列表页骨架

```vue
<template>
  <div class="stack-gap">
    <!-- 搜索栏：手写 el-form inline，见 §3.3 -->
    <el-form inline :model="filters" @submit.prevent="load(1)"> ... </el-form>
    <el-table :data="list" v-loading="loading"> ... </el-table>
    <PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" />
  </div>
</template>
<script setup>
import { useTable } from '@/composables/useTable';
import PaginationBar from '@/components/PaginationBar.vue';
import { listXxx } from '@/api/xxx.api';
const filters = reactive({ keyword: '', status: '' });
const { list, total, page, loading, load } = useTable(
  (params) => listXxx({ ...params, ...filters }),
  10
);
</script>
```

### 3.3 搜索栏契约

- 用**手写 `el-form inline`**（不用 es-form schema，避免引入第二套体系）
- 查询条件放 `filters` 响应式对象
- 点"查询"触发 `load(1)`
- 筛选参数与分页参数一起传给 `fetcher`
- 控件宽度用 `class="ctrl"`（tokens.css 令牌），禁止散落 `style="width:"`

### 3.4 禁止的写法

- `<es-crud-page>` / `<es-table>` 自包含列表页（用户管理页是历史遗留，待迁移）
- 页面自带 `fetchData` 函数
- 页面自己读 `res.data.list`
- 自己写分页按钮或引入其他分页组件

---

## 4. 表单契约

- 用 `el-form` + `el-form-item`，`label-width` 统一
- 窄表单用 `class="form-narrow"`（tokens.css）
- 控件宽度用 `class="ctrl"`，禁止 inline `style="width:"`
- 提交走对应 `src/api/*.api.js` 函数，不直接写 URL
- 校验规则写在页面 schema 里，错误信息用中文

---

## 5. 样式契约

- 只用 `src/styles/tokens.css` 提供的 3 个变量和 3 个类：`--ctrl-width`、`--stack-gap`、`--form-narrow-max`、`.ctrl`、`.stack-gap`、`.form-narrow`
- 禁止散落 `style="width:...px"`
- 公开站样式用骨架 `site.css` + profile 的 `visual_spec`（preset 包级选择，不进内核；当前决策不引入 Tailwind，见 `dev_log.md` §19.14）

---

## 6. 已知待办（契约尚未覆盖/尚未收敛的部分）

| # | 事项 | 状态 |
|---|---|---|
| 1 | `useTable.js:13` 的 `pageSize` 未发给后端，修为 `fetcher({ page: p, page_size: pageSize })` | 待修 |
| 2 | `users/index.vue` 迁移到标准列表页骨架（去 es-crud-page / fetchData / 裸 httpRequest） | 待修（浏览器已确认当前显示正常，但写法违规） |
| 3 | `router.js` 与 `AdminLayout.vue` 菜单合为单一数据源 | 待设计 |
| 4 | 搜索栏抽成公共组件（当前是每页手写） | 待设计 |
| 5 | 契约校验脚本覆盖以上所有规则 | 本轮落地（`scripts/validate-contract.js`） |

> 这些待办不是"契约空白"，是"契约已定义但代码未收敛"。生成新代码时按契约写，不要照抄这些历史页面的错误写法。

---

## 7. 违反契约的后果与处理

- 生成器侧：`scripts/validate-contract.js <目录>` 静态扫描，命中规则即报错
- CodeBuddy 侧：`AI-CODE-DISCIPLINE.md` §4.6 把它列为硬规则，违反即作废重做
- 发现存量违规：报告，不自行改（除非用户授权），不要"顺手修一下"扩大范围

---

## 相关文档

- [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) — §4.6 契约优先纪律
- [HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md](HINDSIGHT-ARCHIVE-2026-12-01-USERS-TABLE-FIX.md) — 违反契约的真实案例
- [NEW-SESSION-PROMPT.md](NEW-SESSION-PROMPT.md) — 新会话必须先读契约
- [HANDOFF-2026-12-01-PRESET-COMPLETE.md](HANDOFF-2026-12-01-PRESET-COMPLETE.md) — 最新交接
