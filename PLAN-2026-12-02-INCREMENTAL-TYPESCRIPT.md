# 规划归档：渐进式引入 TypeScript + vue-tsc 门禁（2026-12-02）

**日期**：2026-12-02
**性质**：规划/决策层文档（尚未执行）。回答"要不要做、怎么做、多少工作量、风险在哪"。
**状态**：**仅规划，未动手**。执行需用户授权（涉及 `yun_cang` 装依赖与改配置）。
**触发**：用户提出——"当前后台前端是 Vite 5 + Vue 3（Composition API）+ Element Plus 2.13.2，纯 JavaScript，无 TS 配置。希望不中断现有开发、渐进式引入 TypeScript，让 `vue-tsc --noEmit` 成为类型检查门禁，后续新代码和新模块优先 TS。"
**流水**：[dev_log.md](dev_log.md) §19.23
**纪律**：[AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md)（§4.6 契约优先——TS 化也要守契约）
**最新交接**：[HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md)

> 本文只规划不执行。执行时按 §6 三档顺序推进，每档单独开卡、单独验收。

---

## 一、目标与原则

**目标**：不中断现有开发的前提下渐进引入 TypeScript，最终让 `vue-tsc --noEmit` 成为类型检查门禁。

**原则**（用户明确）：
1. **不中断**：现有 JS 代码照常跑，不强制一次性迁移
2. **渐进**：新代码、新模块优先用 TS；存量按需迁移
3. **门禁**：`vue-tsc --noEmit` 最终成为必跑检查
4. **守契约**：TS 化不改变 `FRONTEND-CONTRACT.md` 的任何约定（单一网络出口、分页契约等）

---

## 二、现状基线（实测，非推测）

| 项 | 状态 | 证据 |
|---|---|---|
| 源码规模 | **24 文件、约 800 行**（13 JS + 11 Vue） | `resources/admin/src` 递归统计 |
| 工具链 | `typescript`、`vue-tsc` **均未安装** | `node_modules` 检查 |
| tsconfig | 不存在 | 目录扫描 |
| typecheck 脚本 | 不存在（`package.json` 只有 `dev`/`build`） | `package.json:6-9` |
| verify.ps1 | **已存在（2026-12-02）**：`D:\software\yun_cang\verify.ps1`，六闸门 6/6 PASS，尚未含 typecheck | 主交接 §五 P1 #4；本规划 §六 |
| CI 配置 | 不存在 | `.github/workflows` 扫描 |
| Vue | 3.5.46，自带类型 | `package.json types=dist/vue.d.ts` |
| vue-router | 4.6.5，自带类型 | `types=dist/vue-router.d.mts` |
| Element Plus | 2.13.2，自带类型 | `types=es/index.d.ts` + `global.d.ts` |
| @es-plus/vue3 | 1.9.0，自带类型 | `types=./dist/index.d.ts` |
| @es-plus/core | 1.5.1，自带类型 | `types=./build/index.d.ts` |
| Vite / plugin-vue | 5.2.4 / 5.2.4 | — |

**结论**：运行时依赖类型齐全，只缺 TS 工具链与配置。规模小（800 行），迁移成本可控。

---

## 三、关键发现（决定方案的风险点）

### 3.1 es-plus 组件类型：齐全但无全局声明

- 组件 `.d.ts` 是标准 Volar `DefineComponent`，props/emits 类型齐全：
  - `node_modules/@es-plus/vue3/dist/src/components/es-crud-page/src/es-crud-page.vue.d.ts:9-36`
  - `.../es-table/src/component.vue.d.ts:4-18`
  - `.../es-form/src/es-form.vue.d.ts:4-29`
- `any` 有限，主要在 expose/ref（`refresh(): any`、`tableRef: Ref<any>`），props 是精确的
- **无 GlobalComponents 声明**（全 dist 搜 `GlobalComponents|declare module 'vue'` 为 0 命中）
- 运行时 `app.use(EsPlus)` 确实全局注册组件，但 `users/index.vue` 模板里 `<es-crud-page>` 没有 import
- **后果**：`strictTemplates:false` 时退化为 any 不报错但无类型检查；开启严格模式会报未知组件
- **修复二选一**：显式 `import { EsCrudPage } from '@es-plus/vue3'`，或新建 `src/types/components.d.ts` 声明 GlobalComponents

### 3.2 存量报错热点（迁移顺序的依据）

| 位置 | 问题 | 影响 |
|---|---|---|
| `src/utils/request.js:28` | `request()` 返回 `any` | **第一块多米诺**：6 个 API 文件全 any，页面到处 `res.data.list` 无类型 |
| `src/utils/request.js:12-14` | headers 无索引签名，动态加键报 TS7053 | — |
| `src/utils/request.js:22-26` | `res.json()` any；给 `Error` 加 `.status` 报 TS2339 | 需自定义 `ApiError` |
| `src/composables/useTable.js:3,13` | `fetcher` 隐式 any | 需泛型参数 |
| `src/composables/useTable.js:4,14` | `ref([])` 在 strict 下变 `Ref<never[]>` | 必须 `ref<T[]>([])` |
| `src/main.js:13-22` | `esPlusHttpRequest(params)` 隐式 any；`url` 可能 undefined | — |
| `src/main.js:27` | `app.use(EsPlus, {...})` 不报错但无约束（install 签名是 `options?: Record<string, unknown>`） | 配置对象靠自己定义类型 |
| `src/router.js:28` | `to.meta.public` 报 TS2339（RouteMeta 空接口） | 需声明合并 |
| `src/views/products/utils/hook.js`（147 行，最大） | `ref([])`/`reactive({category_id:null})` 类型钉死；:49-51 动态加键；:87/98/116 `catch(e)` unknown | **存量最难的一个** |
| `src/views/settings/index.vue:45-47` | `form[key]` 动态索引 TS7053 | 需 `keyof typeof form` |
| `src/components/PaginationBar.vue:19` | `onChange(p)` 隐式 any | — |
| `schema.js` 的 `formtype` | 字面量被推断为 `string`，与联合类型不匹配 | 需 `as const` 或显式注解 |

### 3.3 渐进策略可行性

**`allowJs:true + checkJs:false + strict:true` 可行，无需 exclude 存量 JS**：
- `checkJs:false` 关闭 `.js` 诊断；无 lang 的 `<script setup>` 按 JS 处理，同样不报错
- 但 JS 仍参与类型推断（JS 里 `ref([])` 的 `any[]` 会被 TS 调用方沿用）——"不报错 ≠ 有类型"
- `strictTemplates` 保持默认 false，等补完 GlobalComponents 再开

---

## 四、tsconfig 配置要点（社区通行）

```jsonc
{
  "compilerOptions": {
    "target": "ES2020", "module": "ESNext", "moduleResolution": "Bundler",
    "strict": true, "noEmit": true,
    "allowJs": true, "checkJs": false,   // 关键：渐进开关
    "jsx": "preserve", "resolveJsonModule": true,
    "isolatedModules": true, "esModuleInterop": true,
    "skipLibCheck": true,                // 必开：es-plus Volar 辅助类型 + element-plus 巨型声明
    "types": ["vite/client"]
  },
  "include": ["src/**/*.ts", "src/**/*.d.ts", "src/**/*.vue", "env.d.ts"],
  "exclude": ["node_modules", "dist", "../../public/admin/dist"]
}
```

- `vueCompilerOptions` 保持默认（`strictTemplates:false`）
- `env.d.ts` 需 `/// <reference types="element-plus/global" />` 才能让 `el-*` 模板有类型
- 版本匹配：vue-tsc 3.x 配 TypeScript 5.x
- 未用 `path`/`__dirname`，暂不需要 `@types/node`

---

## 五、vite.config.js 要不要转 TS

**可以先不转，最后再转；转了基本零风险**：
- Vite 5.2.4 用 esbuild 原生加载 `.ts` 配置，无需 loader
- `base: '/admin/dist/'`、`outDir: '../../public/admin/dist'`、`server.proxy` 字符串简写都符合 Vite 配置类型
- `@vitejs/plugin-vue@5.2.4` 的 `defineConfig`/`vue()` 类型齐全
- 建议放到存量迁移后期做，不占档①的关键路径

---

## 六、三档工作量与推进顺序

| 档位 | 文件改动 | 工时 | 内容 |
|---|---|---|---|
| **① 配置层（最小门禁·观察态）** | 新增 `tsconfig.json` + `env.d.ts` + 改 `package.json`（加 `typecheck`）+ `npm i -D typescript vue-tsc` + 把 `typecheck` 接进**已存在的** `verify.ps1` = 3–4 文件 | **0.5–1.5h**（不含离线取包） | typecheck **独立于 build**，先观察不阻断；`verify.ps1` 六闸门已于 12-02 落地 |
| **② 新代码 TS 化** | 存量 0 改动；新文件用 `lang="ts"`；补 1–2 个类型文件（`src/types/api.ts`、`components.d.ts`） | **2–4h** | 约定 + 首批踩坑（GlobalComponents、element-plus global 引用） |
| **③ 存量迁移** | 24 文件全转，分三批：热点 5 个（`request`/`useTable`/`main`/`router`/`hook`）→ API 8 个 + `enums`/`schema` → 11 个 Vue | **10–16h** | 见 §3.2 热点表 |

### 推进顺序

1. **档①**：装门禁但**观察态**——typecheck 独立、不进 build；把 typecheck 加进**已存在**的 `verify.ps1`（收集式不遇错即停）
2. **档②**：立规矩——新代码/新模块强制 TS，写进 `FRONTEND-CONTRACT.md` 和 `AI-CODE-DISCIPLINE.md`
3. **档③**：按收益迁移存量——先 `request.js` + `useTable.js`（解锁全链路 any）→ `hook.js` → 路由与 Vue → 清零后把 typecheck 升级为硬门禁并进 build/CI

### 门禁接入点

- `package.json` scripts：加 `"typecheck": "vue-tsc --noEmit"`（过渡期**不塞进 build**）
- 项目根 `verify.ps1`：**已存在**（六闸门 6/6 PASS）；档①只把 typecheck 加入串联列表（php -l / PHPStan / build / `validate-project.js` / `validate-contract.js` / 冒烟）
- CI（可选）：新建 `.github/workflows/verify.yml`，先 `continue-on-error:true`，清零后转硬门禁
- 过渡方案：verify.ps1 收集式（跑完所有检查再按 `$LASTEXITCODE` 退出），不遇错即停

---

## 七、风险与缓解

| 风险 | 缓解 |
|---|---|
| 无外网装包（S5 曾记录全阻塞） | 12-01 记录外网已恢复；若仍失败，用离线包/内网 registry，或先只写配置不装包 |
| TS/vue-tsc 版本不匹配 | vue-tsc 3.x 配 TS 5.x；`skipLibCheck:true` 必开 |
| `strictTemplates` 误开导致爆红 | 保持默认 false，补完 GlobalComponents 再开 |
| 新 TS 引用旧 JS 退化为 any | 档③优先迁 `request.js`/`useTable.js` 解锁全链路；过渡期接受局部 any |
| TS 化破坏契约 | TS 化只改类型注解，不改 `FRONTEND-CONTRACT.md` 的任何运行时约定 |

---

## 八、一句话结论

**门禁本身只要 0.5–1.5 小时；真正的工作量在存量迁移（10–16h），但那部分可以无限期拖着不影响开发——渐进的核心就是先让门禁"看得见但不拦路"。**

---

## 相关文档

- [FRONTEND-CONTRACT.md](FRONTEND-CONTRACT.md) — TS 化必须继续遵守的前端契约
- [AI-CODE-DISCIPLINE.md](AI-CODE-DISCIPLINE.md) — §4.6 契约优先
- [HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md](HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md) — 当前主交接（本规划档①仍在「七、未闭环项」）
- [dev_log.md](dev_log.md) §19.23 — 本规划的流水记录
