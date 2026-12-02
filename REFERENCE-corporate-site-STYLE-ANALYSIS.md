# 参考分析：企业官网公开站视觉（Start Bootstrap Agency）

**日期**：2026-12-02
**性质**：界面参考证据链（纪律 §4.8：先读本地 → 本地没有才爬 → 爬完必落盘 → 区分源码证据与推断）
**原文缓存**：[REFERENCE-corporate-site-agency-raw.css](REFERENCE-corporate-site-agency-raw.css)（250501 bytes，SHA256 前 16 位 `36E30DEDF27C9A8B`）
**用途**：`corporate-site` preset 的骨架 `site.css` + profile `visual_spec` 落地依据；不引入整套框架/依赖。

---

## 0. 取证信息（可复核）

| 项 | 值 |
|---|---|
| 来源项目 | Start Bootstrap — Agency v7.0.12（MIT） |
| 项目主页 | https://startbootstrap.com/theme/agency |
| 仓库 | https://github.com/StartBootstrap/startbootstrap-agency |
| 分支 / 文件 | `master` / `dist/css/styles.css` |
| 原文 URL | https://cdn.jsdelivr.net/gh/StartBootstrap/startbootstrap-agency@master/dist/css/styles.css |
| 取证方式 | `Invoke-WebRequest`（纪律 §4.8：web_fetch 拿不到 CSS class，直下原文） |
| 取证日期 | 2026-12-02 |
| 落盘 | `REFERENCE-corporate-site-agency-raw.css`（含 `Agency v7.0.12` / `Bootstrap v5.2.3` 双头部注释） |

> HTML（`dist/index.html`）单次抓取连接被重置，按纪律未连试；页面分区由 CSS 选择器 + 模板公开能力反推，标注为「推断」。CSS 原文已完整落盘，证据充分。

---

## 1. 源码证据（原文可直接命中）

| 证据 | 原文位置 / 片段 | 可借鉴点 |
|---|---|---|
| 品牌主色 | `:root { --bs-primary: #ffc800; --bs-primary-rgb: 255, 200, 0; }` | 金黄主色；本项目改用 `--brand-color`，值由 `visual_spec` 指定，不照抄色值 |
| 深色文本 | `--bs-dark: #212529` | 正文深灰而非纯黑 |
| 次级灰 | `--bs-secondary: #6c757d` | 副标题/说明文字色 |
| 分区容器 | `.page-section { padding: 10rem 0; }` | 公开页统一纵向留白，转成 token `--public-section-y` |
| 分区标题 | `.page-section h2.section-heading` / `.page-section h3.section-subheading` | 标题层级：大标题 + 副标题两段式 |
| 案例网格 | `.portfolio-*` / `.portfolio-modal .modal-content` | 产品/案例卡片网格 + 点开详情模式 |
| 时间线 | `.timeline` / `.timeline > li .timeline-panel` / `.timeline-inverted` | 公司历程/关于页左右交错的可用模式 |
| 团队卡片 | `.team-member` / `.social-icons` | 关于页成员展示（本项目不引入社交链接，仅结构） |
| 响应式断点 | `@media (min-width: 576/768/992/1200/1400px)` 与 `(max-width: 575.98/767.98/991.98px)` | 移动优先断点，落地到 `site.css` 的 `@media` |

---

## 2. 推断（非原文，结合本项目契约）

1. 公开站三类页面（列表/详情/关于联系）共用一套 `site.css`，通过 `visual_spec` 注入品牌色与站点名，不逐页写样式。
2. Agency 的 `.page-section` 大留白适合首页分区，但在列表/详情页过疏；本项目 `--public-section-y` 取更小值（列表紧凑），首页 hero 单独放大。
3. `.portfolio-modal` 的弹窗详情在 server-rendered 模板里改为独立详情页 `/products/{id}` / `/cases/{id}`（无 JS 弹窗，符合零构建前台）。
4. 不引入 Bootstrap 类体系；只取布局模式（分区、网格、断点、交错）与配色令牌思路，用原生 CSS + 令牌落地。

---

## 3. 落地映射（供 `site.css` / `visual_spec` 参考）

| 开源模式（证据） | 本项目令牌 / 类（推断落地） |
|---|---|
| `--bs-primary` 金黄 | `--public-brand`（由 `visual_spec.primary_color` 注入） |
| `--bs-dark` / `--bs-secondary` | `--public-text` / `--public-text-muted` |
| `.page-section` 纵向留白 | `--public-section-y` |
| `.portfolio-*` 网格 | `.card-grid`（产品/案例卡片，自适应列） |
| `.timeline` 交错 | `.timeline`（关于页历程，可选用） |
| 断点 576/768/992/1200 | `@media (max-width: 768px)` 单列堆叠（简化为本项目一档） |

**禁止**：照抄 Bootstrap class、引入 CDN、把 Agency 的字体/图标/JS 带进项目（纪律 §4.8.3 借原则不照搬代码）。

---

## 4. 契约回写

见 [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) §5.2「公开站视觉契约」与 `AI-CODE-DISCIPLINE.md` §4.8 引用。
