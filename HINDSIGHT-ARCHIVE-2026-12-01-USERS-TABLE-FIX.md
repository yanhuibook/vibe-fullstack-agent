# 复盘归档：用户管理表格空白修复（2026-12-01）

**日期**：2026-12-01
**性质**：只读复盘（七层沉淀体系的复盘层）。记录"API 有数据但表格空白"的定位与修复。
**流水**：[dev_log.md](dev_log.md) §19.21
**规则**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) §4.5
**相关归档**：[HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md](HINDSIGHT-ARCHIVE-2026-12-01-MCP-AND-USERS.md)（用户管理生成）

---

## 一、现象

- 用户访问 `http://localhost:8000/api/admin/users`，返回正常：
  ```json
  { "code": 0, "data": { "list": [{"id":50,"username":"xiaozhang",...}, {"id":1,"username":"songxian","roles":"超级管理员"}], "total": 2, "page": 1, "page_size": 10 } }
  ```
- 但浏览器里 `/admin/users` 页面表格空白，什么也没有。

## 二、根因

**es-plus 表格组件的默认响应字段映射与项目后端返回格式不一致。**

| 项 | 值 |
|---|---|
| es-plus `EsTable`/`EsCrudPage` 默认映射 | `tableData='rows'`、`total='records'`、`pageSize='pageSize'`、`current='pageNo'` |
| 证据 | `node_modules/@es-plus/vue3/dist/es-plus.js:1494-1514`（默认对象）· `@es-plus/core/build/constants.d.ts:77-82`（`DEFAULT_CONFIG_TABLE_OUT`）· `@es-plus/core/build/field-resolver.js:335`（`applyConfigTableOut`） |
| 项目 `fetchData` 返回 | `{ data: [...], total: 2, pageSize: 10, pageIndex: 1 }` |
| 结果 | 组件读 `res.rows` → `undefined` → 列表置空数组 → 表格空白；`res.records` → `undefined` → 总数 0 |

**关键误导**：`index.vue:33` 原注释写"es-plus 默认吃 `{data,total}`"，与库实际默认值相反。这是当初适配时的错误假设，导致问题一直没被识别。

## 三、决策与修复

**方案选择**：给用户两个方案——A（改 `schema.js` 补 `configTableOut` 一行）与 B（改 `index.vue` 的 `fetchData` 返回值为 `rows`/`records` 四行），推荐 A，因为映射配置是库提供的正规扩展点，且改动最小。用户选 A 并授权修改 `yun_cang`。

**实际改动**（仅 2 个授权文件）：

| 文件 | 变更 |
|---|---|
| `resources/admin/src/views/users/schema.js` | `tableOptions` 补 `configTableOut: { total:'total', tableData:'data', pageSize:'pageSize', current:'pageIndex' }` |
| `resources/admin/src/views/users/index.vue` | 删除过期的"后端尚未实现"黄色提示条 + 样式；错误注释改为指向 `schema.js` 的 `configTableOut` |

**为什么 `configTableOut` 会生效**：`es-plus.js:1495` 显示 `c.value.configTableOut` 优先于全局/默认映射；`c` 就是 `tableOptions`（同对象上的 `apiParams` 已生效可证）。

## 四、验证

- `cd D:\software\yun_cang\resources\admin && npm run build`：**通过**（1509 modules，19.83s，`users-CjCy2gWd.js` 正常产出）
- 库源码交叉验证：字段键名 `total/tableData/pageSize/current` 正确，`configTableOut` 优先于默认映射
- lint：0 诊断

**未完成**：浏览器实测。`agent-browser` 未安装，安装需下载约 500MB Chromium（全局环境变更，未擅自装）。页面是否真的显示 2 条数据，待用户侧确认。P0 未闭环项不标完成。

## 五、教训（已固化到纪律 §4.5）

1. **es-plus 默认响应字段是 `rows`/`records`，不是 `{data,total}`**——来自 es-eui 约定。自定义 `httpRequest` 时必须配 `configTableOut`，或按默认字段名返回，二者只做其一。
2. **后端接口正常返回 ≠ 表格会显示**。验收必须到浏览器实测，不能只验 API + build。这是典型的"三层验收"缺口：HTTP 层通过但 UI 层失败。
3. **别信代码注释里的库约定**。原注释声称的默认格式是错的，定位时要读库源码（`node_modules/@es-plus/vue3/dist/es-plus.js`）而不是信注释。
4. **过期提示条要及时清理**。"后端尚未实现"的黄色条在后端完成后一直留着，误导用户以为表格空白是预期行为。

## 六、接手提示

- 用户浏览器确认 `/admin/users` 显示 2 条数据后，把两份 HANDOFF 的 P0 #2 标为完成
- 若仍空白：F12 看 console 报错，重点查 `configTableOut` 是否被 `EsCrudPage` 透传给 `EsTable`、以及 `fetchData` 是否真的被调用（可在 `fetchData` 里加 `console.log` 临时排查）
- 类似问题（其他页面表格空白）按同一模式排查：先看 `fetchData` 返回字段名，再对照 `configTableOut`
