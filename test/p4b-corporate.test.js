import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPreset, loadSkeletonModule } from '../src/preset-loader.js';
import { injectTemplates } from '../src/init.js';

const appRoot = fileURLToPath(new URL('..', import.meta.url));

async function profileOf(preset) {
  return JSON.parse(await fs.readFile(preset.profilePath, 'utf8'));
}

test('corporate-site 清单可加载且资源齐全', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  assert.equal(preset.id, 'corporate-site');
  assert.equal(preset.name, '企业官网内容管理系统');
  assert.ok(preset.initPromptPath, 'initPromptPath 缺失');
  for (const resource of [preset.profilePath, preset.skeletonModulePath, preset.templatesDir, preset.initPromptPath]) {
    await fs.access(resource);
  }
});

test('企业官网 profile 不含云仓库存模块', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const profile = await profileOf(preset);
  assert.deepEqual(profile.modules.admin, ['dashboard', 'news', 'news_category', 'product', 'case']);
  assert.ok(!profile.data_model.tables.some((t) => /stock|warning|movement/i.test(t)));
});

test('企业官网 profile 含产品/案例/分类表与公开页', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const profile = await profileOf(preset);
  const tables = profile.data_model.tables;
  for (const table of ['yc_news', 'yc_news_categories', 'yc_products', 'yc_cases', 'yc_settings']) {
    assert.ok(tables.includes(table), `缺少表 ${table}`);
  }
  const routes = profile.architecture.public_site.routes;
  for (const route of ['/products', '/products/{id}', '/cases', '/cases/{id}', '/about', '/contact']) {
    assert.ok(routes.includes(route), `缺少公开页 ${route}`);
  }
  assert.ok(profile.architecture.public_site.visual_spec.primary_color, '缺少 visual_spec.primary_color');
});

test('企业官网骨架模块可动态加载且导出契约齐全', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  assert.equal(typeof module.injectSkeleton, 'function');
  assert.equal(typeof module.validateGeneratedStructure, 'function');
  assert.ok(module.SKELETON_FILES && typeof module.SKELETON_FILES === 'object');
});

test('企业官网校验规则与云仓不同：不报库存专属规则', async () => {
  const warehouse = await loadPreset(appRoot, 'warehouse-mysql84');
  const corporate = await loadPreset(appRoot, 'corporate-site');
  const whModule = await loadSkeletonModule(warehouse);
  const coModule = await loadSkeletonModule(corporate);
  const files = [
    { path: 'view/index.html', content: '<h1>News</h1>' }
  ];
  const whProblems = whModule.validateGeneratedStructure(files);
  const coProblems = coModule.validateGeneratedStructure(files);
  assert.ok(whProblems.some((p) => /SessionInit|middleware|yc_|api\/admin\/login/.test(p)), '云仓校验应报缺失项');
  assert.ok(!coProblems.some((p) => /低库存|库存预警|stock/.test(p)), '企业官网校验不应报库存规则');
});

test('企业官网骨架注入 site.css 且替换 visual_spec 占位符', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files, injected } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const css = files.find((file) => file.path === 'public/static/site.css');
  assert.ok(css, '应注入 public/static/site.css');
  assert.match(css.content, /--public-brand:\s*#ffc800/);
  assert.match(css.content, /\.card-grid/);
  assert.ok(!/__[A-Z_]+__/.test(css.content), 'site.css 不应残留占位符');
  assert.ok(injected.includes('public/static/site.css'));
});

test('企业官网校验规则拦截未替换的 site.css 占位符', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const problems = module.validateGeneratedStructure([
    { path: 'public/static/site.css', content: ':root { --public-brand: __PUBLIC_BRAND__; }' }
  ]);
  assert.ok(problems.some((p) => /site\.css.*占位符/.test(p)), '应报 site.css 占位符未替换');
});

test('企业官网模板目录按 preset 加载 News/NewsCategory/Product/CaseStudy 模型', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const files = [{ path: 'README.md', content: '# Demo' }];
  const result = await injectTemplates(files, appRoot, preset.templatesDir);
  for (const model of ['News.php', 'NewsCategory.php', 'Product.php', 'CaseStudy.php']) {
    const injected = result.files.find((file) => file.path === `app/model/${model}`);
    assert.ok(injected, `应注入 app/model/${model}`);
    assert.match(injected.content, /class \w+ extends BaseModel/);
  }
  const news = result.files.find((file) => file.path === 'app/model/News.php');
  assert.match(news.content, /只查已发布新闻/);
  const product = result.files.find((file) => file.path === 'app/model/Product.php');
  assert.match(product.content, /on_sale/);
});

test('企业官网骨架注入 PageContainer 与完整布局令牌（build 依赖）', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const component = files.find((file) => file.path === 'resources/admin/src/components/PageContainer.vue');
  assert.ok(component, '应注入契约 §8.1 页面壳');
  assert.match(component.content, /class="page-container"/);
  const tokens = files.find((file) => file.path === 'resources/admin/src/styles/tokens.css');
  assert.ok(tokens, '应注入后台令牌');
  for (const token of ['--page-padding', '--page-gap', '--card-bg', '--card-radius', '--card-shadow', '--border-color', '--brand-color']) {
    assert.ok(tokens.content.includes(token), `tokens.css 缺 ${token}`);
  }
  assert.match(tokens.content, /\.page-container/);
  assert.match(tokens.content, /--brand-color:\s*#ffc800/);
});

test('企业官网剔除模型多余命令并只注册骨架命令', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const files = [
    { path: 'README.md', content: '# Demo' },
    { path: 'app/command/CreateAdmin.php', content: '<?php $this->ask();\n' }
  ];
  const templated = await injectTemplates(files, appRoot, preset.templatesDir);
  const { files: merged, removed } = module.injectSkeleton(templated.files);
  assert.deepEqual(removed, ['app/command/CreateAdmin.php']);
  assert.ok(!merged.some((file) => file.path === 'app/command/CreateAdmin.php'));

  const consolePhp = merged.find((file) => file.path === 'config/console.php');
  assert.ok(consolePhp, '应注入 config/console.php');
  assert.match(consolePhp.content, /AdminBootstrap::class/);
  assert.ok(!/CreateAdmin/.test(consolePhp.content));
  const problems = module.validateGeneratedStructure(merged);
  assert.deepEqual(problems, []);
});

test('企业官网 7 模块模板全部固化且无占位符残留', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const result = await injectTemplates(
    [{ path: 'README.md', content: '# Demo' }],
    appRoot,
    preset.templatesDir
  );
  const paths = new Set(result.files.map((file) => file.path));
  const expected = [
    'route/app.php',
    'app/controller/Index.php',
    'app/controller/api/Auth.php',
    'app/service/AuthService.php',
    'app/service/SettingService.php',
    'app/validate/NewsValidate.php',
    'app/validate/ProductValidate.php',
    'app/validate/CaseValidate.php',
    'app/model/Admin.php',
    'app/model/Setting.php',
    'resources/admin/src/api/auth.api.js',
    'resources/admin/src/api/news.api.js',
    'resources/admin/src/api/case.api.js',
    'resources/admin/src/router.js',
    'resources/admin/src/views/dashboard/index.vue',
    'resources/admin/src/views/news/index.vue',
    'resources/admin/src/views/products/index.vue',
    'resources/admin/src/views/cases/index.vue',
    'resources/admin/src/views/categories/index.vue',
    'resources/admin/src/views/settings/index.vue'
  ];
  for (const rel of expected) assert.ok(paths.has(rel), `未注入 ${rel}`);

  for (const file of result.files) {
    assert.ok(!/\{\{[A-Za-z_$][\w$]*\}\}/.test(file.content), `${file.path} 残留模板占位符`);
  }

  const route = result.files.find((file) => file.path === 'route/app.php');
  assert.match(route.content, /->completeMatch\(\)/, 'route 模板必须含 completeMatch');
  assert.match(route.content, /api\/admin\/login/, 'route 模板必须含登录路由');
  const loginIndex = route.content.indexOf('api/admin/login');
  const groupIndex = route.content.indexOf("Route::group('api/admin'");
  assert.ok(loginIndex >= 0 && loginIndex < groupIndex, '登录路由必须在鉴权组之前');
});

test('企业官网提示词不含云仓库存邮件内容', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const text = await fs.readFile(preset.initPromptPath, 'utf8');
  assert.ok(!/low-stock:email|stock adjustments with a movement history|four real aggregate statistics/i.test(text), '企业官网提示词不应含云仓库存需求');
  assert.match(text, /corporate website/i);
  assert.match(text, /Do not invent stock, inventory, low-stock email/i);
});

test('企业官网提示词覆盖公开站视觉契约与全部新页面', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const text = await fs.readFile(preset.initPromptPath, 'utf8');
  for (const route of ['/products', '/cases', '/about', '/contact']) {
    assert.ok(text.includes(route), `提示词缺少页面 ${route}`);
  }
  assert.match(text, /site\.css/);
  assert.match(text, /--public-brand/);
});
