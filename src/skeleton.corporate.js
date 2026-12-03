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

/**
 * 企业官网建表脚本（包层固化，覆盖模型产出）。
 * 关键：骨架 BaseModel 全局启用 SoftDelete，所有表必须有 deleted_at；
 * settings 用 setting_key/setting_value（与 SettingService 一致）。
 * 2026-12-03 修复：模型产出的 schema 曾缺 deleted_at，导致首页 500。
 */
const SCHEMA_SQL = `-- 企业官网内容管理系统 MySQL 8.4 表结构（骨架固化，2026-12-03）
-- 使用前请确保数据库 corporate_site 已创建，应用用户为 corporate_app

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS \`yc_news_categories\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(100) NOT NULL,
  \`sort\` INT NOT NULL DEFAULT 0,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_news\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`title\` VARCHAR(200) NOT NULL,
  \`category_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`summary\` VARCHAR(500) DEFAULT NULL,
  \`content\` TEXT,
  \`cover_image\` VARCHAR(255) DEFAULT NULL,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'published',
  \`published_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_news_category\` (\`category_id\`),
  KEY \`idx_news_status_published\` (\`status\`, \`published_at\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_products\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(200) NOT NULL,
  \`category\` VARCHAR(50) DEFAULT NULL,
  \`summary\` VARCHAR(500) DEFAULT NULL,
  \`content\` TEXT,
  \`cover_image\` VARCHAR(255) DEFAULT NULL,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'on_sale',
  \`featured\` TINYINT NOT NULL DEFAULT 0,
  \`published_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_products_status\` (\`status\`),
  KEY \`idx_products_featured\` (\`featured\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_cases\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`title\` VARCHAR(200) NOT NULL,
  \`client\` VARCHAR(100) DEFAULT NULL,
  \`summary\` VARCHAR(500) DEFAULT NULL,
  \`content\` TEXT,
  \`cover_image\` VARCHAR(255) DEFAULT NULL,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'published',
  \`featured\` TINYINT NOT NULL DEFAULT 0,
  \`published_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_cases_status\` (\`status\`),
  KEY \`idx_cases_featured\` (\`featured\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_settings\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`setting_key\` VARCHAR(100) NOT NULL,
  \`setting_value\` TEXT,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_settings_key\` (\`setting_key\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_admins\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`username\` VARCHAR(100) NOT NULL,
  \`password_hash\` VARCHAR(255) NOT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_admins_username\` (\`username\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

/** 包层固化 composer.json：公开站模板由 app\service\PublicView 用 think\Template 渲染，必须声明该依赖。 */
const COMPOSER_JSON = `{
  "name": "corporate-site/full",
  "description": "企业官网内容管理系统",
  "type": "project",
  "require": {
    "php": ">=8.0",
    "topthink/framework": "^8.0",
    "topthink/think-orm": "^3.0",
    "topthink/think-template": "^3.0"
  },
  "autoload": {
    "psr-4": {
      "app\\\\": "app"
    }
  },
  "config": {
    "optimize-autoloader": true
  },
  "minimum-stability": "stable",
  "prefer-stable": true
}
`;

/**
 * 包层固化 .env.example：config/database.php 用 env('DB_HOST') 等扁平变量（ThinkPHP 8），
 * 模型产出的 [DATABASE] 段式变量名读不到，会导致连错库。
 */
const ENV_EXAMPLE = `# 复制为 .env 并填写本地值；不要提交真实密码
APP_DEBUG = true
DEFAULT_TIMEZONE = Asia/Shanghai

DB_TYPE = mysql
DB_HOST = 127.0.0.1
DB_NAME = corporate_site
DB_USER = corporate_app
DB_PASSWORD = your_local_password_here
DB_PORT = 3306
DB_CHARSET = utf8mb4

[SESSION]
NAME = corporate_session
`;

/** 包层固化 README：命令名与环境变量写法与实际骨架一致。 */
const README = `# 企业官网内容管理系统（corporate-site-full）

基于 ThinkPHP 8 + MySQL 8.4 的企业官网，公开站服务端渲染（用 topthink/think-template 的 {extend}/{block}/{volist} 模板语法，由 app\\service\\PublicView 渲染），后台为 Vue 3 + Vite 5 + Element Plus 2.13.2 单页应用。

## 目录结构

\`\`\`
app/                      ThinkPHP 应用
  controller/             公开站控制器（调 PublicView::fetch 渲染模板）
  controller/api/         后台 API 控制器
  service/PublicView.php  公开站模板渲染封装
  middleware/             中间件（AdminAuth、Csrf）
  model/                  模型（BaseModel 全局启用 SoftDelete）
  middleware.php          全局中间件注册
config/                   配置
  view.php                type=php（公开站不走 view()，由 PublicView 独立渲染）
database/schema.sql       MySQL 建表脚本（6 表均含 deleted_at）
public/                   公开站入口与静态资源
  static/site.css         公开站样式（骨架注入）
  favicon.svg             站点图标
resources/admin/          后台 SPA 源码（不在 web 根下）
  index.html
  src/
  package.json
  vite.config.js
view/                     公开站 Think 模板（{extend}/{block}/{volist}）
\`\`\`

## 环境要求

- PHP 8.0+（含 pdo_mysql）
- MySQL 8.4（建议 caching_sha2_password 认证）
- Node.js 18+（仅构建后台）
- Composer（安装 ThinkPHP 8 / think-template / think-orm 依赖）

## 安装步骤

1. 安装 PHP 依赖（含 think-template）：

   \`\`\`bash
   composer install
   \`\`\`

2. 创建数据库并导入表结构：

   \`\`\`bash
   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS corporate_site DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   mysql -u root -p corporate_site < database/schema.sql
   \`\`\`

3. 创建应用用户并授权（认证插件用 caching_sha2_password，适配 MySQL 8.4）：

   \`\`\`sql
   CREATE USER IF NOT EXISTS 'corporate_app'@'127.0.0.1' IDENTIFIED WITH caching_sha2_password BY '换成你自己的密码';
   GRANT ALL PRIVILEGES ON corporate_site.* TO 'corporate_app'@'127.0.0.1';
   FLUSH PRIVILEGES;
   \`\`\`

4. 复制环境文件并填写本地数据库密码（**必须是 DB_* 扁平变量，不要用 [DATABASE] 段式**）：

   \`\`\`bash
   cp .env.example .env
   \`\`\`

   编辑 \`.env\`：

   \`\`\`ini
   APP_DEBUG = true
   DB_TYPE = mysql
   DB_HOST = 127.0.0.1
   DB_NAME = corporate_site
   DB_USER = corporate_app
   DB_PASSWORD = 你上面设置的密码
   DB_PORT = 3306
   DB_CHARSET = utf8mb4
   \`\`\`

   \`prefix\` 不用写，config/database.php 固定为 \`yc_\`。不要提交 \`.env\`。

5. 构建后台 SPA：

   \`\`\`bash
   cd resources/admin
   npm install
   npm run build
   \`\`\`

   构建输出到 \`public/admin/dist\`。构建后 \`public/admin\` 下应只有 \`dist\`。

6. 创建首个管理员（一次性本地 CLI，隐藏密码输入）：

   \`\`\`bash
   php think admin:bootstrap
   \`\`\`

   按提示输入用户名和密码。密码使用 PHP \`password_hash\` 存储，不会打印或记录。

7. 启动开发服务器：

   \`\`\`bash
   php think run
   \`\`\`

   公开站：\`http://127.0.0.1:8000/\`
   后台：\`http://127.0.0.1:8000/admin/\`

## 说明

- 公开站只展示已发布新闻、在售产品、已发布案例。
- 后台 API 位于 \`/api/admin\`，除登录/登出/CSRF 外均需认证。
- 状态变更请求需携带 CSRF token（请求头 \`X-CSRF-Token\`）。
- 未提供自助注册。
- 未包含锁文件、node_modules、vendor、构建产物或部署配置。
- 未执行任何命令或连接数据库；以上步骤需在本地手动完成。
- 若 ThinkPHP 8 的某些目录/API 约定与本文不一致，请以官方文档为准。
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

  // 建表脚本由骨架固化：模型产出的 schema 缺 deleted_at 会导致所有走模型的查询 500
  const schemaPath = 'database/schema.sql';
  if (!map.has(schemaPath)) injected.push(schemaPath);
  else if (map.get(schemaPath).content !== SCHEMA_SQL) overwritten.push(schemaPath);
  map.set(schemaPath, { path: schemaPath, content: SCHEMA_SQL });

  // 三份模型产出易错文件由骨架固化：命令名、DB_* 变量、think-template 依赖
  const fixedFiles = [
    ['composer.json', COMPOSER_JSON],
    ['.env.example', ENV_EXAMPLE],
    ['README.md', README]
  ];
  for (const [filePath, content] of fixedFiles) {
    if (!map.has(filePath)) injected.push(filePath);
    else if (map.get(filePath).content !== content) overwritten.push(filePath);
    map.set(filePath, { path: filePath, content });
  }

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
