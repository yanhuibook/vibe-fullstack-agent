# 参考调研：开源后台模板的布局规范（2026-12-02）

**性质**：只读调研笔记（借鉴来源，不是要照搬的代码）。
**目的**：为"后台界面从草稿变产品"提供可落地的布局模式。
**调研对象**：[youlaitech/vue3-element-admin](https://github.com/youlaitech/vue3-element-admin)（2.7k star，MIT，Vue3 + Vite7 + TS + Element Plus，**配套 ThinkPHP 后端 `youlai-think`**，与本项目技术栈最接近）；辅助参考 [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin)（20.8k star，MIT）。
**获取方式**：jsDelivr CDN 读取源码（`cdn.jsdelivr.net/gh/youlaitech/vue3-element-admin@master/...`）。
**落地文档**：[FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) §8 布局契约（待补充）
**流水**：[dev_log.md](dev_log.md) §19.25

> 结论先行：值得借鉴的是**统一页面壳 + 固定分区 + CSS 变量驱动间距**，不是整套框架。照搬框架会推翻刚固化的契约和 96 条测试。

---

## 一、核心发现：统一的页面结构

### 1.1 用户管理页的 template 分层（源码证据）

`src/views/system/user/index.vue` 的结构：

```
div.page-container
  ├─ 搜索表单（el-form + el-form-item + 搜索/重置按钮）
  ├─ 工具栏（el-row/el-col：新增、批量删除）
  ├─ 表格（el-table + el-table-column + 作用域插槽）
  ├─ 分页（自定义 <pagination> 组件）
  └─ 弹窗（el-dialog）
```

**关键**：页面标题**不在页面里写**——由上层布局 + 路由 `meta.title` 提供（自动面包屑）。这是"规整"的第一个原因。

### 1.2 页面容器 `.page-container`（`src/styles/page.scss`）

```scss
.page-container {
  display: flex;
  flex-direction: column;
  gap: var(--page-gap);
  height: 100%;
  min-height: 0;
  padding: var(--page-padding);
  background: var(--page-bg);
}
```

所有间距走 CSS 变量，不散落硬编码。

### 1.3 分区规范（同一文件）

| 分区 | 类 | 规范 |
|---|---|---|
| 页头 | `.page-header` | flex，`gap:16px`，标题 `font-weight:600`，描述 `margin-top:4px`，右侧操作区 `gap:8px` |
| 搜索区 | `.page-search` | 独立时**去卡片化**（transparent / border:0 / shadow:none / body padding:0）；内联表单 `flex-wrap:wrap` + `row-gap:12px`，表单项 `margin-right:20px` |
| 筛选区（卡片内） | `.page-filter` | `padding-bottom:16px; margin-bottom:16px; border-bottom:1px` |
| 工具栏 | `.page-toolbar` | 左右两组，`gap:12px/8px`，按钮 `margin:0`，`margin-bottom:var(--page-gap)` |
| 表格 | `.page-table` | 透明、无边框、无圆角，隐藏 Element Plus 多余边线 |
| 卡片内容 | `.page-content` | body padding `16px 20px 20px`，grid `auto minmax(0,1fr) auto` |

### 1.4 Pagination 组件（`src/components/Pagination/index.vue`）

值得抄的设计：
- `defineModel('page')` / `defineModel('limit')` 双向绑定查询参数
- 统一抛一个 `pagination` 事件（`{page, limit}`）
- **切换每页条数时重置到第 1 页**（避免从大页码查到空数据）
- **总数变化时防止页码越界**（`currentPage > lastPage` 自动回退）
- 组件不请求接口，只管状态与事件

对比我们现在的 `PaginationBar.vue`：只有 `total/page/pageSize` + `change` 事件，缺少 sizes 切换、页码越界保护、loading/空态。

---

## 二、可借鉴的三条原则

1. **页面壳统一**：所有列表页包在同一个 `.page-container` 里，分区固定（header → search → toolbar → table → pagination → dialog）
2. **间距令牌化**：`--page-padding`、`--page-gap`、`--page-bg` 等变量，页面里不写死 padding/margin
3. **分页智能化**：切 size 回第 1 页、总数变化防越界、双向绑定查询参数

---

## 三、不可照搬的部分

- **整套框架**：vue3-element-admin 用 TS + UnoCSS + Pinia + 动态路由 + RBAC，引入会推翻现有契约与 96 条测试
- **`page-content` 的 grid 布局**：依赖它的整体 layout 高度体系，我们 `AdminLayout` 是简单 flex，强搬会出滚动/塌陷问题
- **去卡片化的表格**：本项目当前表格有 `border`，视觉上"有框"反而更规整，先保留

---

## 四、落地建议（分步）

| 步 | 动作 | 影响 |
|---|---|---|
| 1 | 在 `tokens.css` 加 `--page-padding`、`--page-gap`、`--page-bg` 三个变量 + `.page-container` / `.page-header` / `.page-search` 三个类 | 只加不删，零破坏 |
| 2 | 新建 `PageContainer.vue`（slots: `header` / `search` / `toolbar` / `default` / `footer`） | 新增文件 |
| 3 | 把 `FRONTEND-CONTRACT.md` §8 写入布局契约（所有列表页必须用 PageContainer） | 文档 |
| 4 | 逐页迁移：users → products → logs → warnings → settings → dashboard → Login | 每页独立验收 |
| 5 | 增强 `PaginationBar`：sizes 切换、页码越界保护（参照 1.4） | 单独一张卡 |

**核心判据**：迁移后每个列表页的 DOM 结构一样，视觉上"像一个产品"而不是各自为政。

---

## 相关文档

- [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) — 布局契约将写在这里
- [PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md](PLAN-2026-12-02-INCREMENTAL-TYPESCRIPT.md) — 后续 TS 化，布局组件用 `lang="ts"` 起步
- [dev_log.md](dev_log.md) §19.25 — 本调研流水
