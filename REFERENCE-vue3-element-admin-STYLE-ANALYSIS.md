# vue3-element-admin 样式分析与本地原文（2026-12-02）

**性质**：本地缓存的开源样式原文 + 分析记录。目的：以后界面/样式问题**先读本地**，不每次现爬。
**来源仓库**：`youlaitech/vue3-element-admin` `@master`（MIT，Vue3 + Element Plus，与本项目技术栈最接近）。
**原文落盘**：[REFERENCE-vue3-element-admin-raw.scss](REFERENCE-vue3-element-admin-raw.scss)（合并 8 个样式文件，约 1495 行）。
**取证方式**：`Invoke-WebRequest` 直下 jsDelivr CDN（`cdn.jsdelivr.net/gh/youlaitech/vue3-element-admin@master/src/styles/<file>`）。web_fetch 只能拿到文本节点，拿不到 class/CSS，所以样式类问题必须直下原文。
**取证日期**：2026-12-02。

---

## 一、本地原文包含什么（按落盘顺序）

| 文件 | 用途 |
|---|---|
| `src/styles/reset.scss` | 全局 reset：html/body/#app 全高、box-sizing、字体栈、抗锯齿、滚动条、a/ul/ol 默认样式 |
| `src/styles/theme.scss` | 主题令牌：`--border-color`、`--radius-control: 8px`、卡片/按钮阴影、字阶、品牌渐变 |
| `src/styles/element-plus-overrides.scss` | **Element Plus 组件覆盖，input focus 样式在这里** |
| `src/styles/page.scss` | 页面分区规范（`.page-container` / `.page-search` / `.page-table` 等） |
| `src/styles/layout.scss` | 布局框架（侧栏/顶栏） |
| `src/styles/vendors.scss` | 第三方适配 |
| `src/styles/variables.scss` | SCSS 变量（本项目不照搬，只用 CSS 变量） |
| `src/styles/index.scss` | 样式总入口（@use 顺序） |

---

## 二、关键分析：input / 控件 focus（2026-12-02 落地）

### 2.1 开源源码证据（`element-plus-overrides.scss`）

```scss
.el-input__wrapper, .el-select__wrapper, .el-textarea__inner {
  background-color: var(--el-bg-color);
  border-radius: var(--radius-control);
  box-shadow: 0 0 0 1px var(--border-color) inset;
  transition: box-shadow 0.16s;
  &:hover { box-shadow: 0 0 0 1px var(--el-color-primary-light-5) inset; }
  &.is-focus, &:focus, &:focus-within {
    box-shadow:
      0 0 0 1px var(--el-color-primary) inset,
      0 0 0 3px var(--el-color-primary-light-9);
  }
}
.el-button:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--el-color-primary-light-9); }
```

**要点**：不用浏览器默认 `outline`；用 `inset box-shadow` 做 1px 描边，focus 再叠一层 3px 光环；hover 用 primary-light-5 轻描边；按钮键盘焦点保留可见光环（可访问性）。

### 2.2 本项目落地（`tokens.css`）

| 开源令牌 | 本项目令牌 | 值 |
|---|---|---|
| `--radius-control` | `--ctrl-radius` | `8px` |
| `0 0 0 1px var(--border-color) inset` | `--idle-border` | 1px 边框色内阴影 |
| `0 0 0 1px primary-light-5 inset` | `--hover-border` | 1px 品牌色 40% 内阴影 |
| `1px primary inset + 3px primary-light-9` | `--focus-border` + `--focus-ring` | 1px 品牌描边 + 3px 16% 光环 |

`reset.scss` 的字体栈、抗锯齿、滚动条、a/ul/ol 也已补到 `tokens.css`。**不照搬**：SCSS 变量体系、暗色主题、UnoCSS 类。

---

## 三、使用规则（纪律）

1. **先读本地**：任何界面/样式问题先读本文 + `REFERENCE-2026-12-02-ADMIN-LAYOUT.md` + `REFERENCE-vue3-element-admin-raw.scss`，命中就直接按映射落地，不重新爬取。
2. **本地没有才爬**：确需新内容时，按上面的取证方式直下原文，**追加**到 `REFERENCE-vue3-element-admin-raw.scss`（带 `===== FILE: ... =====` 分隔）并在本文补分析，记录 URL/分支/日期。
3. **借原则不照搬**：只借布局模式/令牌/交互细节，不引入整套框架、SCSS 变量、UnoCSS、Pinia。
4. **回写契约**：落地后同步 `FRONTEND-CONTRACT.md` 对应章节（当前为 §5 样式契约、§8 布局契约）。

---

## 四、Element Plus 中文 locale（2026-12-02 新增）

本地三份参考原先 0 命中；按 §4.8 现爬并落盘到 `REFERENCE-vue3-element-admin-raw.scss`（带 `===== FILE: ... =====` 分隔、URL/分支/日期）。

**源码证据**（不是推断）：

| 来源 | 原文 | 说明 |
|---|---|---|
| vue3-element-admin `src/App.vue` | `<el-config-provider :locale="locale" :size="size">` | 根组件用 ConfigProvider 下发 Element Plus 语言 |
| vue3-element-admin `src/stores/app.ts` | `import zhCn from "element-plus/es/locale/lang/zh-cn"`；`const locale = computed(() => (language?.value === "en" ? en : zhCn))` | 默认语言为 Element Plus 中文包 |
| Element Plus 官方 i18n | `app.use(ElementPlus, { locale: zhCn })` | 全局注册的等价写法 |

**关键结论**：`layout="total, sizes, prev, pager, next"` 里的 `total` 是布局位名，不是显示文案；分页显示 `Total` 的根因是 Element Plus 默认英文，必须由 locale 统一注入。

**本项目落地（不照搬）**：只取“全局注入中文 locale”这一条，按本项目契约用 `main.js` 的 `app.use(ElementPlus, { locale: zhCn })` 作唯一入口；**不引入** vue3-element-admin 的 `el-config-provider` + 多语言 store，避免第二套写法。详见 `FRONTEND-CONTRACT.md` §5.1。

---

## 相关文档

- [REFERENCE-2026-12-02-ADMIN-LAYOUT.md](REFERENCE-2026-12-02-ADMIN-LAYOUT.md) — 布局/登录页分析
- [REFERENCE-vue3-element-admin-raw.scss](REFERENCE-vue3-element-admin-raw.scss) — 本地原文缓存
- [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) §5/§8 — 落地契约
- [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) §4.8 — 界面问题先查参考纪律
