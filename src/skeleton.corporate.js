/**
 * 企业官网 preset 的骨架模块（完整版）。
 *
 * 复用云仓骨架的框架配置与公共层（injectSkeleton / validateGeneratedStructure），
 * 只定义企业官网自己的包级骨架文件与结构校验——去掉库存、RBAC、低库存邮件等云仓专属规则，
 * 保留框架、会话、路由、后台构建、表前缀等通用约定。
 *
 * 纪律 §4.4：新增项目类型只加包不改 src/ 内核。site.css 在包层注入，不写进 skeleton.js。
 */
import { SKELETON_FILES, injectSkeleton as baseInjectSkeleton } from './skeleton.js';

export { SKELETON_FILES };

/**
 * 公开站统一样式（契约 §5.2）。只声明令牌与布局类，色值由 visual_spec 注入到 :root；
 * 模板只引用类名，禁止逐页 <style>/inline style。借鉴来源见 REFERENCE-corporate-site-STYLE-ANALYSIS.md。
 */
const PUBLIC_SITE_CSS = `:root {
  --public-brand: __PUBLIC_BRAND__;
  --public-text: __PUBLIC_TEXT__;
  --public-text-muted: __PUBLIC_TEXT_MUTED__;
  --public-section-y: __PUBLIC_SECTION_Y__;
  --card-grid-min: __CARD_GRID_MIN__;
}

*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif; color: var(--public-text); }
a { color: var(--public-brand); text-decoration: none; }
a:hover { text-decoration: underline; }
img { max-width: 100%; height: auto; }

.site-header { display: flex; align-items: center; justify-content: space-between; padding: 1rem 0; border-bottom: 1px solid #e5e7eb; }
.site-nav a { margin-left: 1.25rem; }
.page-section { padding: var(--public-section-y) 0; }
.section-heading { margin: 0 0 0.5rem; font-size: 2rem; }
.section-subheading { margin: 0 0 2rem; color: var(--public-text-muted); font-size: 1.1rem; }
.hero { padding: calc(var(--public-section-y) * 1.6) 0; text-align: center; background: var(--public-brand); color: #212529; }
.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--card-grid-min), 1fr)); gap: 1.25rem; }
.card { border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background: #fff; }
.card-body { padding: 1rem; }
.card-title { margin: 0 0 0.5rem; font-size: 1.15rem; }
.card-meta { color: var(--public-text-muted); font-size: 0.9rem; }
.detail-content { max-width: 820px; margin: 0 auto; line-height: 1.8; }
.site-footer { padding: 2rem 0; border-top: 1px solid #e5e7eb; color: var(--public-text-muted); font-size: 0.9rem; }

@media (max-width: 768px) {
  .site-header { flex-direction: column; align-items: flex-start; }
  .site-nav a { margin-left: 0; margin-right: 1rem; }
  .card-grid { grid-template-columns: 1fr; }
}
`;

/**
 * 用 profile 的 visual_spec 替换 site.css 中的占位符。
 * 缺失字段回退到契约 §5.2 的默认值，保证骨架始终可渲染。
 */
function renderPublicSiteCss(visualSpec = {}) {
  const values = {
    PUBLIC_BRAND: visualSpec.primary_color ?? '#ffc800',
    PUBLIC_TEXT: visualSpec.text_color ?? '#212529',
    PUBLIC_TEXT_MUTED: visualSpec.text_muted ?? '#6c757d',
    PUBLIC_SECTION_Y: visualSpec.section_padding_y ?? '5rem',
    CARD_GRID_MIN: visualSpec.card_grid_min ?? '280px'
  };
  let css = PUBLIC_SITE_CSS;
  for (const [name, value] of Object.entries(values)) {
    if (typeof value !== 'string' || !value) throw new Error(`visual_spec 字段 ${name} 必须是非空字符串`);
    css = css.split(`__${name}__`).join(value);
  }
  if (/__[A-Z_]+__/.test(css)) throw new Error('site.css 存在未替换的 visual_spec 占位符');
  return css;
}

/**
 * 企业官网包级骨架注入：先补齐内核骨架，再注入公开站 site.css。
 * 内核 injectSkeleton 固定引用模块级 SKELETON_FILES，故在包层追加自己的文件。
 * @param {Array<{path: string, content: string}>} files
 * @param {{visualSpec?: object}} [options]
 */
const ALLOWED_COMMANDS = [
  'app/command/AdminBootstrap.php',
  'app/command/Migrate.php',
  'app/command/RuleScan.php',
  'app/command/RuleGrant.php'
];

/** 企业官网只注册骨架命令，避免模型产出的多余命令被剔除后 config/console.php 仍引用它。 */
const CONSOLE_CONFIG = `<?php
return [
    'commands' => [
        'admin:bootstrap' => app\\command\\AdminBootstrap::class,
        'migrate' => app\\command\\Migrate::class,
        'rule:scan' => app\\command\\RuleScan::class,
        'rule:grant' => app\\command\\RuleGrant::class,
    ],
];
`;

/** 契约 §8.1 统一页面壳：照抄云仓，后台列表页固化模板依赖它。 */
const PAGE_CONTAINER = `<template>
  <div class="page-container">
    <div v-if="title || $slots.header || $slots.actions" class="page-header">
      <div>
        <slot name="header">
          <div class="page-header__title">{{ title }}</div>
          <div v-if="description" class="page-header__desc">{{ description }}</div>
        </slot>
      </div>
      <div v-if="$slots.actions" class="page-header__actions">
        <slot name="actions" />
      </div>
    </div>

    <div v-if="$slots.search" class="page-search">
      <slot name="search" />
    </div>

    <div v-if="$slots.toolbar" class="page-toolbar">
      <slot name="toolbar" />
    </div>

    <slot />

    <div v-if="$slots.footer" class="page-footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' }
});
</script>
`;

/** 契约 §8.2/§8.5 布局令牌 + 页面壳样式：照抄云仓 tokens.css，品牌色改用 visual_spec。 */
const ADMIN_TOKENS = `:root {
  --ctrl-width: 150px;
  --stack-gap: 16px;
  --form-narrow-max: 640px;
  --page-padding: 20px;
  --page-gap: 16px;
  --page-bg: transparent;
  --brand-color: __PUBLIC_BRAND__;
  --aside-width: 220px;
  --aside-bg: #1e293b;
  --aside-text: #cbd5e1;
  --aside-active: #60a5fa;
  --header-bg: #ffffff;
  --header-height: 60px;
  --content-bg: #f1f5f9;
  --card-bg: #ffffff;
  --card-radius: 10px;
  --card-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
  --border-color: #e5e7eb;
  --ctrl-radius: 8px;
  --focus-ring: 0 0 0 3px color-mix(in srgb, var(--brand-color) 16%, transparent);
  --focus-border: 0 0 0 1px var(--brand-color) inset;
  --hover-border: 0 0 0 1px color-mix(in srgb, var(--brand-color) 40%, transparent) inset;
  --idle-border: 0 0 0 1px var(--border-color) inset;
}

*, *::before, *::after { box-sizing: border-box; }
html, body, #app { height: 100%; }
body { margin: 0; padding: 0; background: var(--content-bg); }
.ctrl { width: var(--ctrl-width); }
.stack-gap { margin-top: var(--stack-gap); }
.form-narrow { max-width: var(--form-narrow-max); }

.page-container {
  display: flex; flex-direction: column; gap: var(--page-gap);
  margin: var(--page-padding); padding: var(--page-padding);
  background: var(--card-bg); border-radius: var(--card-radius); box-shadow: var(--card-shadow);
}
.page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.page-header__title { font-size: 18px; font-weight: 600; line-height: 1.3; }
.page-header__desc { margin-top: 4px; font-size: 13px; color: var(--el-text-color-secondary); }
.page-header__actions { display: flex; align-items: center; gap: 8px; }
.page-search { border-bottom: 1px solid var(--border-color); padding-bottom: var(--page-gap); }
.page-search .el-form--inline { display: flex; flex-wrap: wrap; row-gap: 12px; align-items: center; }
.page-search .el-form-item { margin-right: 20px; margin-bottom: 0; }
.page-search .el-form-item:last-child { margin-right: 0; }
.page-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.page-footer { margin-top: 0; padding-top: var(--stack-gap); border-top: 1px solid var(--border-color); display: flex; justify-content: flex-end; }
`;

export function injectSkeleton(files, options = {}) {
  const base = baseInjectSkeleton(files, { allowedCommands: ALLOWED_COMMANDS });
  const map = new Map(base.files.map((file) => [file.path, file]));
  const cssPath = 'public/static/site.css';
  const css = renderPublicSiteCss(options.visualSpec);
  const injected = [...base.injected];
  const overwritten = [...base.overwritten];

  const existing = map.get(cssPath);
  if (!existing) injected.push(cssPath);
  else if (existing.content !== css) overwritten.push(cssPath);
  map.set(cssPath, { path: cssPath, content: css });

  const consolePath = 'config/console.php';
  const existingConsole = map.get(consolePath);
  if (!existingConsole) injected.push(consolePath);
  else if (existingConsole.content !== CONSOLE_CONFIG) overwritten.push(consolePath);
  map.set(consolePath, { path: consolePath, content: CONSOLE_CONFIG });

  // 后台页面壳与令牌：固化 view 模板依赖 PageContainer，且需完整布局令牌（骨架版仅有 3 个）。
  const componentPath = 'resources/admin/src/components/PageContainer.vue';
  if (!map.has(componentPath)) injected.push(componentPath);
  else if (map.get(componentPath).content !== PAGE_CONTAINER) overwritten.push(componentPath);
  map.set(componentPath, { path: componentPath, content: PAGE_CONTAINER });

  const tokensPath = 'resources/admin/src/styles/tokens.css';
  const adminTokens = ADMIN_TOKENS.replace('__PUBLIC_BRAND__', options.visualSpec?.primary_color ?? '#ffc800');
  if (!map.has(tokensPath)) injected.push(tokensPath);
  else if (map.get(tokensPath).content !== adminTokens) overwritten.push(tokensPath);
  map.set(tokensPath, { path: tokensPath, content: adminTokens });

  const merged = [...map.values()].sort((a, b) => a.path.localeCompare(b.path));
  return { files: merged, injected, overwritten, removed: [...base.removed] };
}

const REQUIRED_FILES = [
  'think',
  'public/index.php',
  'route/app.php',
  'app/middleware.php',
  'public/static/site.css',
  'resources/admin/index.html',
  'resources/admin/vite.config.js',
  'resources/admin/package.json'
];

/** 企业官网公开页只展示已发布内容，不暴露草稿/后台数据。 */
function checkPublicContent(files, problems) {
  for (const file of files) {
    if (!file.path.startsWith('view/')) continue;
    if (/\bdraft\b/i.test(file.content) && /news|product|case/i.test(file.content)) {
      problems.push(`${file.path} 公开模板出现草稿(draft)关键词；公开页只展示 published/on_sale 内容`);
    }
  }
}

export function validateGeneratedStructure(files) {
  const problems = [];
  const byPath = new Map(files.map((file) => [file.path, file.content]));

  for (const required of REQUIRED_FILES) {
    if (!byPath.has(required)) problems.push(`缺少必需文件：${required}`);
  }

  // 后台源码不得进入 Web 根
  for (const file of files) {
    if (file.path.startsWith('public/') && !/^public\/(index\.php|router\.php|\.htaccess|robots\.txt|favicon\.(ico|svg)|admin\/dist\/|static\/)/.test(file.path)) {
      problems.push(`后台源码不应放在 public/ 内：${file.path}`);
    }
  }

  // 路由：数组可调用式 + 登录路由在鉴权组之外
  const routeText = byPath.get('route/app.php');
  if (routeText) {
    if (/Route::\w+\(\s*'[^']*'\s*,\s*'[A-Za-z_\\][^']*\/[^']*'\s*[,)]/.test(routeText)) {
      problems.push('route/app.php 使用了字符串控制器路由；改用 [Controller::class, \'method\']');
    }
    const loginIndex = routeText.indexOf('api/admin/login');
    const groupIndex = routeText.indexOf("Route::group('api/admin'");
    if (loginIndex < 0) problems.push('route/app.php 未注册 api/admin/login 路由');
    else if (groupIndex >= 0 && loginIndex > groupIndex) problems.push('登录路由出现在 api/admin 鉴权组之后');
    if (groupIndex >= 0 && !/->middleware\(/.test(routeText)) problems.push('api/admin 分组缺少鉴权中间件');
    if (groupIndex >= 0 && !/->completeMatch\(/.test(routeText)) problems.push('api/admin 分组缺少 ->completeMatch()');
  }

  // 会话中间件
  const middlewareText = byPath.get('app/middleware.php');
  if (middlewareText && !middlewareText.includes('SessionInit')) {
    problems.push('app/middleware.php 未注册 SessionInit');
  }

  // 表前缀约定（企业官网沿用 yc_）
  const dbConfig = byPath.get('config/database.php');
  if (!dbConfig) problems.push('缺少 config/database.php');
  else if (!/['"]prefix['"]\s*=>\s*['"]yc_['"]/.test(dbConfig)) {
    problems.push("config/database.php 的 prefix 必须为 'yc_'");
  }

  // 后台构建配置
  const adminHtml = byPath.get('resources/admin/index.html');
  if (adminHtml) {
    const entry = [...adminHtml.matchAll(/<script[^>]*\bsrc\s*=\s*"([^"]*)"/g)]
      .map((match) => match[1]).find((src) => src.includes('main.js'));
    if (!entry) problems.push('resources/admin/index.html 缺少入口脚本 src');
    else if (!entry.startsWith('.')) problems.push('后台入口脚本必须是相对路径');
  }

  const viteConfig = byPath.get('resources/admin/vite.config.js');
  if (viteConfig) {
    if (!viteConfig.includes('/admin/dist/')) problems.push("vite base 必须是 '/admin/dist/'");
    if (!viteConfig.includes('public/admin/dist')) problems.push('vite outDir 必须指向 public/admin/dist');
  }

  // site.css 必须由骨架注入，不得残留 visual_spec 占位符
  const siteCss = byPath.get('public/static/site.css');
  if (siteCss && /__[A-Z_]+__/.test(siteCss)) {
    problems.push('public/static/site.css 存在未替换的 visual_spec 占位符');
  }

  // 通用代码约定
  for (const file of files) {
    if (/^\s*\$request->session\([^;]*\);\s*$/m.test(file.content)) {
      problems.push(`${file.path} 把 $request->session() 当写入使用`);
    }
    if (/^app\//.test(file.path)) {
      const hits = file.content.match(/(?<![\\\w])think\\[\w\\]+::/g);
      if (hits) problems.push(`${file.path} 的 ${hits[0]} 缺少前导反斜杠`);
    }
    if (/^app\/command\//.test(file.path) && /\$this->ask\(/.test(file.content)) {
      problems.push(`${file.path} 调用了不存在的 $this->ask()`);
    }
    const hit = file.content.match(/\{\{[A-Za-z_$][\w$]*\}\}/);
    if (hit) problems.push(`${file.path} 存在未渲染的模板占位符 ${hit[0]}`);
  }

  checkPublicContent(files, problems);

  return problems;
}
