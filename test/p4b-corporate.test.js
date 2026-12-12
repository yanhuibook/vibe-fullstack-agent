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
  assert.deepEqual(profile.modules.admin, ['dashboard', 'news', 'news_category', 'product_category', 'product', 'case']);
  assert.ok(!profile.data_model.tables.some((t) => /stock|warning|movement/i.test(t)));
});

test('企业官网 profile 含产品/案例/分类表与公开页', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const profile = await profileOf(preset);
  const tables = profile.data_model.tables;
  for (const table of ['yc_news', 'yc_news_categories', 'yc_product_categories', 'yc_products', 'yc_cases', 'yc_settings']) {
    assert.ok(tables.includes(table), `缺少表 ${table}`);
  }
  assert.ok(profile.data_model.product_category_fields.parent_id, '产品分类 profile 缺少 parent_id');
  assert.ok(profile.data_model.product_category_fields.level && profile.data_model.product_category_fields.path, '产品分类 profile 缺少层级字段');
  assert.ok(profile.data_model.product_fields.ancestor_ids, '产品 profile 缺少 ancestor_ids');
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

test('企业官网 site.css 覆盖全部模板类名（防样式裸奔）', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const css = files.find((file) => file.path === 'public/static/site.css').content;
  const defined = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((match) => match[1]));
  const used = [];
  async function walk(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (/\.(tpl|html)$/.test(entry.name)) {
        const text = await fs.readFile(full, 'utf8');
        for (const match of text.matchAll(/class="([^"]*)"/g)) {
          for (const name of match[1].split(/\s+/)) {
            if (/^[a-zA-Z][\w-]*$/.test(name)) used.push(name);
          }
        }
      }
    }
  }
  await walk(path.join(preset.templatesDir, 'view'));
  const missing = [...new Set(used)].filter((name) => !defined.has(name));
  assert.deepEqual(missing, [], `模板类名未在 site.css 定义：${missing.join(', ')}`);
  for (const layout of ['--public-max', '.site-header-inner', '.hero-inner', '.card-cover', '.filter-bar', '.pagination', '@media (max-width: 768px)']) {
    assert.ok(css.includes(layout), `site.css 缺少布局规则 ${layout}`);
  }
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
  assert.match(tokens.content, /--brand-color:\s*#2563eb/);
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

test('企业官网默认 RBAC 四表 + 两个角色 + 存量管理员首次登录自动绑定', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const byPath = new Map(files.map((file) => [file.path, file.content]));
  const auth = byPath.get('app/middleware/AdminAuth.php');
  const bootstrap = byPath.get('app/command/AdminBootstrap.php');
  const service = byPath.get('app/service/AuthService.php');
  const consolePhp = byPath.get('config/console.php');
  const schema = byPath.get('database/schema.sql');
  assert.ok(auth && bootstrap && service && consolePhp && schema, '应有鉴权/引导/登录/命令/表结构文件');

  for (const table of ['yc_role', 'yc_rule', 'yc_admin_role', 'yc_role_rule']) {
    assert.ok(schema.includes('`' + table + '`'), `schema 缺少 ${table}`);
  }
  assert.ok(schema.includes("'普通用户', 'user'"), '缺少默认角色「普通用户」');
  assert.ok(schema.includes("'管理员', 'super'"), '缺少默认角色「管理员」');
  assert.ok(auth.includes('$this->permission->can('), '鉴权应校验节点权限');
  assert.ok(auth.includes('RuleNode::isExempt'));
  assert.ok(bootstrap.includes('roleIdByCode(PermissionService::SUPER_ROLE)'), '引导应绑定管理员角色');
  assert.ok(service.includes('roleIds($adminId) === []'), '首次登录应检测无角色管理员');
  assert.ok(service.includes('function changePassword('), 'AuthService 应有自助改密方法');
  assert.ok(service.includes("Session::get('admin_id'") && service.includes('password_verify($old'), '自助改密必须从 Session 取当前用户并校验旧密码');
  assert.ok(service.includes("user.password.change") && !service.includes("'old_password' =>"), '改密日志不得记录密码');
  assert.ok(service.includes('bindRole($adminId, $roleId)'), '首次登录应自动绑定管理员角色');
  assert.ok(service.includes("'csrf_token' => $csrf"), 'me() 必须返回 csrf_token 供路由守卫同步');
  assert.ok(consolePhp.includes('rule:scan') && consolePhp.includes('rule:grant'));

  const login = byPath.get('resources/admin/src/views/Login.vue');
  assert.ok(login.includes('router.push(firstAllowedAdminPath(router.options.routes))'), '登录后应按角色落到首个可见后台页');
  assert.ok(!login.includes("router.push('/dashboard')"), '不应跳裸 /dashboard');
  assert.ok(login.includes("import { setCsrfToken } from '../utils/request'"), '登录 token 必须设进 request 模块，避免双 token 源');
  assert.ok(login.includes('login-brand__logo') && login.includes('login-card__title'), '登录页必须是左右品牌分栏基线');
  assert.ok(login.includes(':prefix-icon="UserIcon"'), '登录表单必须有图标');

  const adminState = byPath.get('resources/admin/src/utils/admin.js');
  assert.ok(adminState && adminState.includes('currentAdmin') && adminState.includes('setCurrentAdmin'), '必须固化当前管理员状态模块');

  const layout = byPath.get('resources/admin/src/layouts/AdminLayout.vue');
  assert.ok(!layout.includes('/admin/warnings') && !layout.includes('/admin/logs'), '菜单不应含无路由的库存预警/操作日志');
  assert.ok(layout.includes('<component :is="resolveMenuIcon(item)" />'), '侧边栏菜单必须渲染兜底图标');
  assert.ok(layout.includes('!c.meta?.hidden'), '隐藏表单页不得进入菜单');
  assert.ok(layout.includes('--el-menu-bg-color: var(--aside-bg)'), '菜单背景色必须对齐 yun_cang 令牌');
  assert.ok(layout.includes('menuRoutes'), '菜单必须由路由生成');

  const menuIcons = byPath.get('resources/admin/src/utils/menuIcons.js');
  assert.ok(menuIcons && menuIcons.includes('resolveMenuIcon') && menuIcons.includes('settings: Tools'), '图标兜底必须为站点设置提供可见图标');
  assert.ok(menuIcons.includes('files: FolderOpened'), '图标兜底必须为文件管理提供可见图标');
  assert.ok(menuIcons.includes('logs: Tickets'), '图标兜底必须为日志管理提供可见图标');
  assert.ok(menuIcons.includes("'system-settings': Setting"), '图标兜底必须为系统设置提供可见图标');
  assert.ok(menuIcons.includes('profile: User'), '菜单图标应注册 profile（用户中心）');
  assert.ok(layout.includes('.admin-menu .el-menu-item .el-icon svg'), '菜单图标必须有尺寸与显示兜底样式');
  assert.ok(layout.includes('el-sub-menu') && layout.includes('child.meta?.group'), '侧栏必须按 meta.group 渲染内容管理子菜单');
  const corporateRouter = byPath.get('resources/admin/src/router.js');
  assert.ok(corporateRouter.includes("group: '内容管理'"), '企业官网路由必须标记内容管理分组');

  const routerJs = byPath.get('resources/admin/src/router.js');
  assert.ok(routerJs.includes("from '@element-plus/icons-vue'"), '路由必须引入真实图标组件');
  for (const route of ['dashboard', 'news', 'categories', 'products', 'cases', 'files', 'logs', 'settings', 'system-settings', 'users']) {
    assert.ok(routerJs.includes(`path: '${route}'`), `路由缺少 ${route}`);
  }
  for (const route of ['news/create', 'news/edit/:id', 'products/create', 'products/edit/:id']) {
    assert.ok(routerJs.includes(`path: '${route}'`), `缺少独立表单路由 ${route}`);
  }

  // 后台菜单权限（2026-12-09）：路由声明节点，布局按当前角色过滤，me() 提供可访问节点。
  for (const node of ['dashboard/index', 'news/index', 'news_category/index', 'product_category/index', 'product/index', 'case_controller/index', 'file/index', 'settings/index', 'system_settings/index', 'user/index', 'role/index', 'log/index']) {
    assert.ok(routerJs.includes(`node: '${node}'`), `路由缺少权限节点 ${node}`);
  }
  assert.ok(layout.includes('currentAdmin.menus') && layout.includes('allowed.has(c.meta.node)'), '侧栏必须按角色可见节点过滤菜单');
  assert.ok(adminState.includes('menus: []') && adminState.includes('is_super'), '当前管理员状态必须承载菜单与超管标记');
  assert.ok(service.includes("'menus' => $menus") && service.includes("'is_super' => $isSuper"), 'me() 必须返回可访问菜单与超管标记');
  assert.ok(service.includes("->where('type', 'menu')"), '可见菜单只能来自 type=menu 节点');
  const richEditor = byPath.get('resources/admin/src/components/RichTextEditor.vue');
  assert.ok(richEditor && richEditor.includes('@wangeditor/editor/dist/css/style.css'), '富文本编辑器必须引入官方样式，否则布局错乱');
  assert.ok(richEditor.includes('customUpload') && richEditor.includes("uploadFile(file, 'image')"), '编辑器图片必须通过统一文件库上传');
  assert.ok(byPath.has('resources/admin/src/views/news/form.vue') && byPath.has('resources/admin/src/views/products/form.vue'), '新闻/产品必须有独立表单页');
  const requestJs = byPath.get('resources/admin/src/utils/request.js');
  assert.ok(requestJs.includes("verb !== 'GET' && verb !== 'HEAD'"), '方法应统一大写后判断');
  assert.ok(!requestJs.includes('body: body ? JSON.stringify(body) : undefined'), 'GET 不得带 body');
  assert.ok(requestJs.includes('new URLSearchParams(body)'), 'GET 参数应拼 query');
  assert.ok(requestJs.includes('body instanceof FormData') && requestJs.includes('options.body = isFormData ? body'), '上传必须用统一 FormData 请求层保持 CSRF 单一来源');

  const routePhp = byPath.get('route/app.php');
  assert.ok(routePhp.includes("Route::get('users'") && routePhp.includes("Route::get('roles'"), '应注册用户/角色 API');
  assert.ok(byPath.has('app/controller/api/User.php'), '应有用户管理控制器');
  assert.ok(byPath.has('resources/admin/src/api/users.api.js') && byPath.has('resources/admin/src/views/users/index.vue'));
  for (const [page, label] of [['news', '新增新闻'], ['products', '新增产品'], ['cases', '新增案例'], ['categories', '新增分类']]) {
    assert.ok(byPath.get(`resources/admin/src/views/${page}/index.vue`).includes(label), `${page} 页应有新增按钮`);
  }

  const userController = byPath.get('app/controller/api/User.php');
  assert.ok(userController.includes('function update(') && userController.includes('function resetPassword('), '用户管理应有编辑与重置密码');
  assert.ok(userController.includes("row['role_ids']"), '用户列表应带回角色供编辑');
  assert.ok(routePhp.includes("Route::put('users/<id>'") && routePhp.includes("Route::post('users/<id>/password'"), '应注册编辑与重置密码路由');
  const usersApi = byPath.get('resources/admin/src/api/users.api.js');
  assert.ok(usersApi.includes('updateUser') && usersApi.includes('resetPassword'));
  const usersView = byPath.get('resources/admin/src/views/users/index.vue');
  assert.ok(usersView.includes('编辑') && usersView.includes('重置密码') && usersView.includes('删除'));

  // 角色管理（2026-12-09）：角色 CRUD + 启停 + 可见菜单分配，只写 menu 节点。
  assert.ok(byPath.has('app/controller/api/Role.php') && byPath.has('app/service/RoleService.php'), '应有角色管理控制器与服务');
  assert.ok(byPath.has('resources/admin/src/api/roles.api.js') && byPath.has('resources/admin/src/views/roles/index.vue'), '应有角色管理 API 与页面');
  assert.ok(routePhp.includes("Route::get('roles/menus'") && routePhp.includes("Route::put('roles/<id>/menus'"), '应注册菜单节点与分配路由');
  assert.ok(routerJs.includes("path: 'roles'") && routerJs.includes("title: '角色管理'"), '应有角色管理路由与菜单标题');
  const roleController = byPath.get('app/controller/api/Role.php');
  assert.ok(roleController.includes('function assignMenus(') && roleController.includes("$row['code'] === 'super'"), '角色分配菜单必须存在且 super 只读');
  assert.ok(roleController.includes("'role.create'") && roleController.includes("'role.menus'"), '角色写操作必须写操作日志');
  const roleService = byPath.get('app/service/RoleService.php');
  assert.ok(roleService.includes("->where('r.type', 'menu')") && roleService.includes('function replaceMenuIds('), '菜单授权只能写 type=menu 节点');
  const roleView = byPath.get('resources/admin/src/views/roles/index.vue');
  assert.ok(roleView.includes('PageContainer') && roleView.includes('useTable') && roleView.includes('PaginationBar'), '角色页必须走统一列表页骨架');
  assert.ok(roleView.includes('分配菜单') && roleView.includes('class="ctrl menu-search"') && !roleView.includes('el-checkbox-group'), '角色页应有菜单分配搜索且控件走令牌');
  assert.ok(roleView.includes('useRouter') && roleView.includes('menuTree') && roleView.includes('child.meta.node'), '可见菜单必须按路由 meta.title 显示栏目名');
  assert.ok(roleView.includes('el-tree') && roleView.includes('show-checkbox') && roleView.includes('getCheckedKeys(true)'), '可见菜单应是可搜索的勾选树，且只保存叶子节点');
  assert.ok(roleView.includes('meta.group') && roleView.includes('filterMenuNode') && roleView.includes('tree.getNode?.(id)') && roleView.includes('node.expand?.()') && !roleView.includes('default-expand-all') && roleView.includes('全选 / 全不选') && roleView.includes('父子联动'), '菜单授权应提供筛选、展开、全选与父子联动');
  assert.ok(!roleView.includes('{{ item.title }}') && !roleView.includes('{{ item.node }}'), '菜单勾选不得直接显示节点字符串');
  const rolesApi = byPath.get('resources/admin/src/api/roles.api.js');
  assert.ok(rolesApi.includes('assignRoleMenus') && !rolesApi.includes('fetch('), '角色 API 必须走 request 封装');
  const adminUtil = byPath.get('resources/admin/src/utils/admin.js');
  assert.ok(adminUtil.includes('firstAllowedAdminPath') && adminUtil.includes('currentAdmin.menus'), '登录落点应按角色取首个可见后台页');
  const loginView = byPath.get('resources/admin/src/views/Login.vue');
  assert.ok(loginView.includes('firstAllowedAdminPath') && !loginView.includes("router.push('/admin/dashboard')"), '登录不得硬编码跳到无权仪表盘');
  assert.ok(routerJs.includes("to.path === '/admin' || to.path === '/admin/'") && routerJs.includes('firstAllowedAdminPath(routes)'), '根路径应在 me() 后按角色重定向');
  assert.ok(!routerJs.includes("redirect: '/admin/dashboard'") && !routerJs.includes('redirect: () => firstAllowedAdminPath(routes)'), '不得在读取管理员前硬编码或提前重定向');

  // 用户中心自助改密（纪律 §4.15）：与管理员重置他人密码并存，不得互相替代。
  assert.ok(routePhp.includes("Route::post('profile/password'"), '应注册自助改密路由 api/admin/profile/password');
  assert.ok(routerJs.includes("path: 'profile'") && routerJs.includes("title: '用户中心'"), '应有用户中心路由与菜单标题');
  assert.ok(byPath.has('resources/admin/src/views/profile/index.vue'), '应有用户中心页面');
  const profileView = byPath.get('resources/admin/src/views/profile/index.vue');
  assert.ok(profileView.includes('PageContainer') && profileView.includes('el-form') && profileView.includes('form-narrow') && profileView.includes('class="ctrl"'), '用户中心表单必须走契约 §4');
  assert.ok(profileView.includes('changePassword') && !profileView.includes("fetch('"), '用户中心提交必须走 auth.api.js，不得裸 fetch');
  const newsForm = byPath.get('resources/admin/src/views/news/form.vue');
  assert.ok(newsForm.includes('category_id') && newsForm.includes('listCategories'), '新闻独立表单应有真实分类下拉');

  const productForm = byPath.get('resources/admin/src/views/products/form.vue');
  assert.ok(productForm.includes('category_id') && productForm.includes('productCategoryOptions'), '产品表单必须从产品分类读取下拉');
  assert.ok(!productForm.includes('v-model="form.category"'), '产品表单不得再手填分类文本');
  const productCategoryApi = byPath.get('resources/admin/src/api/product-category.api.js');
  assert.ok(productCategoryApi.includes('/api/admin/product-categories/options'), '产品分类选项必须走独立 API');
  const productCategoryController = byPath.get('app/controller/api/ProductCategory.php');
  assert.ok(productCategoryController.includes('product_category.create') && productCategoryController.includes('该分类下还有产品，不能删除'), '产品分类必须有日志与引用保护');
  const productCategoryService = byPath.get('app/service/ProductCategoryService.php');
  assert.ok(productCategoryService.includes('extends ContentService'), '产品分类服务必须继承 ContentService 才有 create/update/softDelete');
  const productCategoryMigration = byPath.get('database/migrations/006_product_categories.sql');
  assert.ok(!/ADD (COLUMN|KEY) IF NOT EXISTS/.test(productCategoryMigration), '迁移禁止使用 MariaDB 专有 IF NOT EXISTS');
  assert.ok(productCategoryMigration.includes('information_schema.COLUMNS') && productCategoryMigration.includes('PREPARE stmt FROM @sql'), '幂等 ALTER 必须先查 information_schema 再动态执行');

  const treeMigration = byPath.get('database/migrations/007_product_category_tree.sql');
  assert.ok(treeMigration, '必须注入 007 产品分类树迁移');
  assert.ok(!/ADD (COLUMN|KEY) IF NOT EXISTS/.test(treeMigration), '007 迁移禁止 MariaDB 专有 IF NOT EXISTS');
  assert.ok(!treeMigration.includes("DEFAULT '' AFTER"), '动态 SQL 的空字符串必须用四个单引号转义');
  assert.ok(treeMigration.includes("DEFAULT '''' AFTER"), '动态 SQL 应生成 DEFAULT \'\' 的 ALTER 语句');
  for (const field of ['parent_id', 'level', 'path', 'ancestor_ids', 'information_schema.COLUMNS', 'PREPARE stmt FROM @sql']) {
    assert.ok(treeMigration.includes(field), `007 迁移必须包含 ${field}`);
  }
  assert.ok(productCategoryService.includes('MAX_LEVEL = 3') && productCategoryService.includes('isSelectable') && productCategoryService.includes('ancestorIds'), '产品分类服务必须固化三级边界、叶子校验与祖先链');
  assert.ok(productCategoryController.includes('childrenCount') && productCategoryController.includes('该分类下还有子分类，不能删除'), '父分类仍有子分类时禁止删除');
  const productCategoryView = byPath.get('resources/admin/src/views/product-categories/index.vue');
  assert.ok(productCategoryView.includes('parent_id'), '产品分类页必须提供父级分类选择');
  assert.ok(productCategoryView.includes('<el-form inline :model="filters"') && productCategoryView.includes('<el-form-item>'), '产品分类搜索栏必须用 el-form inline + el-form-item 保证项间距');
  const productCategorySearch = productCategoryView.split('<template #search>')[1].split('</template>')[0];
  const outsideFormItems = productCategorySearch.replace(/<el-form-item>[\s\S]*?<\/el-form-item>/g, '');
  assert.ok(!/<el-(input|select|button)/.test(outsideFormItems), '搜索栏控件不得裸放在 #search 插槽内');
  assert.ok(productForm.includes('item.path || item.name'), '产品表单分类下拉必须显示完整路径');
  assert.ok(byPath.get('app/controller/api/Product.php').includes('ancestor_ids') && byPath.get('app/controller/api/Product.php').includes('isSelectable'), '产品保存必须校验叶子分类并写祖先链');

  const baseValidate = byPath.get('app/validate/BaseValidate.php');
  assert.ok(baseValidate.includes('public function goCheck('), '验证器基类必须提供 goCheck，否则新增/编辑全 500');
  for (const rule of ["'require'", "'max:'", "'number'", "'in:'"]) {
    assert.ok(baseValidate.includes(rule), `goCheck 应支持 ${rule} 规则`);
  }

  for (const file of ['app/controller/api/News.php', 'app/controller/api/Product.php', 'app/controller/api/CaseController.php']) {
    const ctl = byPath.get(file);
    assert.ok(ctl.includes('$this->paginate('), `${file} 必须用契约分页输出 list`);
    assert.ok(!ctl.includes('->paginate(['), `${file} 不得裸 paginate（前端读不到 list）`);
    assert.ok(ctl.includes('goCheck(') && ctl.includes('deleted_at'), `${file} 应走 goCheck 与软删除`);
  }

  const statusUtil = byPath.get('resources/admin/src/utils/status.js');
  assert.ok(statusUtil.includes("published: { label: '发布'") && statusUtil.includes("on_sale: { label: '上架'"), '状态枚举必须映射为中文');
  assert.ok(byPath.has('resources/admin/src/components/StatusTag.vue'));
  for (const [page, kind] of [['news', 'news'], ['products', 'product'], ['cases', 'case']]) {
    const view = byPath.get(`resources/admin/src/views/${page}/index.vue`);
    assert.ok(view.includes(`<StatusTag kind="${kind}"`), `${page} 页应显示中文状态`);
    assert.ok(view.includes('编辑') && view.includes('删除'), `${page} 页应有编辑/删除`);
  }
  const categoryView = byPath.get('resources/admin/src/views/categories/index.vue');
  assert.ok(categoryView.includes('编辑') && categoryView.includes('删除'), '分类页应有编辑/删除');
});

test('企业官网公开控制器 view 路径与传参与落盘模板一致（空白页回归）', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const { files } = await injectTemplates([{ path: 'README.md', content: '# Demo' }], appRoot, preset.templatesDir);
  const byPath = new Map(files.map((file) => [file.path, file.content]));
  const expectations = [
    ['app/controller/Index.php', "PublicView::fetch('home/index'", "'latestNews'", "'featuredProducts'"],
    ['app/controller/News.php', "PublicView::fetch('news/index'", "PublicView::fetch('news/detail'", "'categoryId'"],
    ['app/controller/Product.php', "PublicView::fetch('product/index'", "PublicView::fetch('product/detail'", "'product'"],
    ['app/controller/CaseController.php', "PublicView::fetch('case/index'", "PublicView::fetch('case/detail'", "'case'"],
    ['app/controller/About.php', "PublicView::fetch('page/about'", "'settings'"],
    ['app/controller/Contact.php', "PublicView::fetch('page/contact'", "'settings'"]
  ];
  for (const [rel, ...needles] of expectations) {
    const content = byPath.get(rel);
    assert.ok(content, `缺 ${rel}`);
    for (const needle of needles) assert.ok(content.includes(needle), `${rel} 缺 ${needle}`);
  }

  // 模板实际落盘路径（模型产出，不由模板固化）：控制器引用的路径必须有对应文件
  const templateRoot = path.join(appRoot, '..', 'corporate-site-full', 'view');
  if (await fs.stat(templateRoot).then(() => true, () => false)) {
    for (const rel of ['home/index.html', 'news/index.html', 'news/detail.html', 'product/index.html', 'product/detail.html', 'case/index.html', 'case/detail.html', 'page/about.html', 'page/contact.html']) {
      assert.ok(await fs.stat(path.join(templateRoot, rel)).then(() => true, () => false), `实例缺模板 ${rel}`);
    }
  }
});

test('企业官网骨架固化 README/.env.example/composer.json 与实际运行一致', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([
    { path: 'README.md', content: 'old' },
    { path: '.env.example', content: 'old' },
    { path: 'composer.json', content: '{}' }
  ]);
  const byPath = new Map(files.map((file) => [file.path, file.content]));

  const readme = byPath.get('README.md');
  assert.match(readme, /php think admin:bootstrap/);
  assert.ok(!readme.includes('admin:create'), 'README 不得残留 admin:create');
  assert.match(readme, /DB_HOST/);

  const envExample = byPath.get('.env.example');
  for (const key of ['DB_TYPE', 'DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_PORT', 'DB_CHARSET']) {
    assert.match(envExample, new RegExp(`^${key} = `, 'm'), `.env.example 缺 ${key}`);
  }
  assert.ok(!envExample.includes('[DATABASE]'), '.env.example 不得用段式变量');

  const composer = JSON.parse(byPath.get('composer.json'));
  assert.equal(composer.require['topthink/think-template'], '^3.0');
});

test('企业官网 schema 含 deleted_at 且 SettingService 用 setting_key（骨架 BaseModel 软删除契约）', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files: skeletonFiles } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const schema = skeletonFiles.find((file) => file.path === 'database/schema.sql');
  assert.ok(schema, '骨架应固化 database/schema.sql');
  assert.equal((schema.content.match(/deleted_at/g) || []).length, 14, '13 张表都必须有 deleted_at（产品分类唯一键再占 1 处）');
  assert.match(schema.content, /yc_files/, 'schema 必须包含文件资源表 yc_files');
  assert.match(schema.content, /yc_operation_logs/, 'schema 必须包含操作日志表 yc_operation_logs');
  assert.ok(!/\$row\['key'\]/.test(schema.content), 'schema 不应出现 key 字段');

  const { files: rendered } = await injectTemplates([{ path: 'README.md', content: '# Demo' }], appRoot, preset.templatesDir);
  const setting = rendered.find((file) => file.path === 'app/service/SettingService.php');
  assert.match(setting.content, /\$row\['setting_key'\]/, 'SettingService 必须用 setting_key');
  assert.match(setting.content, /\$row\['setting_value'\]/, 'SettingService 必须用 setting_value');
  assert.ok(!/\['key' =>/.test(setting.content), 'SettingService 不应使用 key 字段');

  const common = skeletonFiles.find((file) => file.path === 'app/common.php');
  assert.ok(common && /function format_date/.test(common.content), '骨架必须固化 format_date 防 strtotime(null)');
  const prompt = await fs.readFile(path.join(appRoot, 'init-prompt-corporate.md'), 'utf8');
  assert.match(prompt, /format_date/, '生成提示必须禁止裸 |date 渲染可空日期');
  assert.match(prompt, /Admin module completeness/i, '生成提示必须包含后台模块完整度清单');

  const datetime = skeletonFiles.find((file) => file.path === 'resources/admin/src/utils/datetime.js');
  assert.ok(datetime && /formatDateTime/.test(datetime.content), '骨架必须固化后台 formatDateTime');
  for (const name of ['news', 'products', 'cases', 'categories', 'users']) {
    const view = skeletonFiles.find((file) => file.path === `resources/admin/src/views/${name}/index.vue`);
    assert.ok(view && /formatDateTime\(row\./.test(view.content), `${name} 列表必须有可见时间列`);
  }
});

test('企业官网 7 模块模板全部固化且无占位符残留', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const result = await injectTemplates(
    [{ path: 'README.md', content: '# Demo' }],
    appRoot,
    preset.templatesDir
  );
  const paths = new Set(result.files.map((file) => file.path));
  const byPath = new Map(result.files.map((file) => [file.path, file.content]));
  const expected = [
    'route/app.php',
    'app/controller/Index.php',
    'app/controller/api/Auth.php',
    'app/service/PublicView.php',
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

  // 控制器与导入模型同名会触发 "Cannot declare class"（如 use app\model\News + class News）
  for (const [rel, content] of byPath) {
    if (!rel.startsWith('app/controller/') || !content.includes('class ')) continue;
    const cls = content.match(/^class (\w+) extends/m)?.[1];
    if (!cls) continue;
    assert.ok(!content.includes(`use app\\model\\${cls};`), `${rel} 不得原样导入同名模型 ${cls}`);
  }
  for (const rel of ['app/controller/News.php', 'app/controller/api/News.php']) {
    const content = byPath.get(rel);
    assert.match(content, /use app\\model\\News as NewsModel;/, `${rel} 必须用 NewsModel 别名`);
    assert.ok(!/\bNews::/.test(content), `${rel} 残留 News:: 调用`);
  }

  // 骨架基类在 app\BaseController，控制器模板必须用全限定名，否则运行时报 Class not found
  for (const file of result.files) {
    if (!file.path.startsWith('app/controller/')) continue;
    assert.match(file.content, /extends \\app\\BaseController\b/, `${file.path} 未用全限定基类`);
    assert.ok(!/extends BaseController\b/.test(file.content), `${file.path} 仍有裸名 extends BaseController`);
  }

  for (const file of result.files) {
    assert.ok(!/\{\{[A-Za-z_$][\w$]*\}\}/.test(file.content), `${file.path} 残留模板占位符`);
  }

  const route = result.files.find((file) => file.path === 'route/app.php');
  assert.match(route.content, /->completeMatch\(\)/, 'route 模板必须含 completeMatch');
  assert.match(route.content, /api\/admin\/login/, 'route 模板必须含登录路由');
  const loginIndex = route.content.indexOf('api/admin/login');
  const groupIndex = route.content.indexOf("Route::group('api/admin'");
  assert.ok(loginIndex >= 0 && loginIndex < groupIndex, '登录路由必须在鉴权组之前');

  // 用户中心自助改密（纪律 §4.15）：模板层必须自带，新项目不能只生成路由/API 而没有能力。
  assert.match(route.content, /profile\/password/, '模板路由必须含自助改密路由');
  const templateAuthService = result.files.find((file) => file.path === 'app/service/AuthService.php');
  assert.ok(templateAuthService && templateAuthService.content.includes('function changePassword('), '模板 AuthService 必须含自助改密方法');
  const templateAuthApi = result.files.find((file) => file.path === 'resources/admin/src/api/auth.api.js');
  assert.ok(templateAuthApi && templateAuthApi.content.includes('changePassword'), '模板 auth.api.js 必须含 changePassword');
  const templateAuthController = result.files.find((file) => file.path === 'app/controller/api/Auth.php');
  assert.ok(templateAuthController && templateAuthController.content.includes('@auth false') && templateAuthController.content.includes('function changePassword('), '模板 Auth 控制器必须含 @auth false 的改密方法');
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

test('企业官网文件管理必须覆盖四类资源、统一上传和引用删除检查', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const byPath = new Map(files.map((file) => [file.path, file.content]));

  for (const rel of [
    'app/service/FileService.php',
    'app/controller/api/File.php',
    'app/model/File.php',
    'database/migrations/002_files.sql',
    'resources/admin/src/api/file.api.js',
    'resources/admin/src/utils/files.js',
    'resources/admin/src/components/FilePicker.vue',
    'resources/admin/src/views/files/index.vue'
  ]) {
    assert.ok(byPath.has(rel), `缺少文件管理文件：${rel}`);
  }

  const service = byPath.get('app/service/FileService.php');
  assert.ok(!service.includes('private const CATEGORIES'), 'FileService 不得残留失效的 CATEGORIES 常量');
  const settingsService = byPath.get('app/service/SystemSettingsService.php');
  for (const category of ["'image'", "'video'", "'audio'", "'document'"]) {
    assert.ok(settingsService.includes(category), `系统设置服务缺少分类 ${category}`);
  }
  for (const needle of ['SystemSettingsService::categoryOptions()', 'SystemSettingsService::categoryConfig(', 'SystemSettingsService::mimeForExt(', 'KEY_UPLOAD_GLOBAL', 'hash_dedupe']) {
    assert.ok(service.includes(needle), `FileService 必须按系统设置校验上传：${needle}`);
  }
  assert.ok(!service.includes('return $existing->toArray();'), 'Db::find() 返回数组，hash 去重不得调用 toArray()');
  assert.ok(service.includes('return $existing;'), 'hash 去重应直接返回数组');
  assert.ok(service.includes('isReferenced') && service.includes('cover_image') && service.includes('content'), '删除文件必须检查正文与封面引用');

  const uploadUtils = byPath.get('resources/admin/src/utils/files.js');
  assert.ok(uploadUtils.includes('validateUploadFile'), '文件工具必须提供共享上传校验函数');
  const uploadPicker = byPath.get('resources/admin/src/components/FilePicker.vue');
  assert.ok(uploadPicker.includes('upload-pending') && uploadPicker.includes('validateUploadFile') && uploadPicker.includes('<el-button v-if="pending" type="primary"') && uploadPicker.includes(':disabled="!pending || !!pendingError"'), 'FilePicker 必须显示待上传项、选中后才显示上传按钮并即时校验');
  const uploadFileView = byPath.get('resources/admin/src/views/files/index.vue');
  assert.ok(uploadFileView.includes('upload-pending') && uploadFileView.includes('validateUploadFile') && uploadFileView.includes('currentMaxSizeMb'), '文件管理页必须显示待上传项并读取分类上限');
  assert.ok(service.includes('random_bytes(16)') && service.includes("md5_file"), '上传必须随机文件名并支持 hash 去重');

  const routePhp = byPath.get('route/app.php');
  for (const needle of ["Route::get('files'", "Route::get('files/categories'", "Route::post('files/upload'", "Route::delete('files/<id>'"]) {
    assert.ok(routePhp.includes(needle), `路由缺少文件管理接口：${needle}`);
  }

  const fileApi = byPath.get('resources/admin/src/api/file.api.js');
  assert.ok(fileApi.includes('new FormData()') && fileApi.includes('formData.append(\'file\', file)'), '文件 API 必须使用 FormData 上传');
  const fileUtils = byPath.get('resources/admin/src/utils/files.js');
  assert.ok(fileUtils.includes("value: 'image'") && fileUtils.includes("value: 'video'") && fileUtils.includes("value: 'audio'") && fileUtils.includes("value: 'document'"), '前端必须固定四类资源');
  const fileView = byPath.get('resources/admin/src/views/files/index.vue');
  assert.ok(fileView.includes('文件管理') && fileView.includes('预览') && fileView.includes('复制 URL'), '文件管理页必须可管理资源 URL');
  const filePicker = byPath.get('resources/admin/src/components/FilePicker.vue');
  assert.ok(filePicker.includes('isSelected') && filePicker.includes('rowClassName') && filePicker.includes('@row-click'), '文件选择器必须可以通过点击行明确选中');
  assert.ok(filePicker.includes('picker-check') && filePicker.includes('picker-selected-row'), '文件选择器必须有可见选中状态');

  for (const rel of ['resources/admin/src/views/news/form.vue', 'resources/admin/src/views/products/form.vue']) {
    const form = byPath.get(rel);
    const statusKind = rel.includes('/news/') ? 'news' : 'product';
    assert.ok(form.includes('FilePicker') && form.includes('从文件管理选择') && form.includes('本地上传'), `${rel} 必须通过文件库选择封面`);
    assert.ok(form.includes('cover-buttons') && form.includes('cover-url'), `${rel} 封面按钮与 URL 输入必须分区规整显示`);
    assert.ok(form.includes('<el-radio-group v-model="form.status"') && form.includes(`statusOptions('${statusKind}')`), `${rel} 状态字段应为单选框`);
    assert.ok(!form.includes('<el-select v-model="form.status"'), `${rel} 状态字段不得再用下拉框`);
    assert.ok(!form.includes('placeholder="/static/uploads/xxx.jpg"'), `${rel} 不应再手填封面路径`);
  }
});

test('企业官网仪表盘必须使用带令牌样式的统计卡片', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const byPath = new Map(files.map((file) => [file.path, file.content]));
  const dashboard = byPath.get('resources/admin/src/views/dashboard/index.vue');

  assert.ok(dashboard, '骨架必须固化仪表盘页面');
  assert.ok(dashboard.includes('class="card-grid"') && dashboard.includes('class="stat-card'), '仪表盘必须使用统计卡片布局');
  assert.ok(dashboard.includes("from '@element-plus/icons-vue'"), '统计卡片必须使用真实图标');
  for (const icon of ['Document', 'Goods', 'Picture', 'Coin', 'Monitor', 'Cpu']) {
    assert.ok(dashboard.includes(icon), `仪表盘缺少图标 ${icon}`);
  }
  assert.ok(dashboard.includes('--stat-color') && dashboard.includes('--stat-soft'), '统计卡片必须使用统一配色变量');
  assert.ok(dashboard.includes('var(--card-radius)') && dashboard.includes('var(--card-shadow)'), '统计卡片必须复用后台卡片令牌');
  assert.ok(!dashboard.includes('<div class="card"><div class="card-body">'), '仪表盘不得保留无样式的旧卡片结构');

  for (const needle of ['系统状态', '数据库类型', '当前数据库', '组件支持', 'system.components', 'system.capabilities']) {
    assert.ok(dashboard.includes(needle), `仪表盘缺少系统信息字段：${needle}`);
  }
  const controller = byPath.get('app/controller/api/Dashboard.php');
  assert.ok(controller.includes('SystemInfoService::detect()'), '仪表盘控制器必须返回系统状态');
  assert.ok(controller.includes("'news'") && controller.includes("'products'") && controller.includes("'cases'"), '仪表盘控制器必须保留内容计数');
});

test('企业官网必须自带日志管理并写入关键操作', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const byPath = new Map(files.map((file) => [file.path, file.content]));

  for (const rel of [
    'app/controller/api/Log.php',
    'app/model/OperationLog.php',
    'app/command/OperationLogCleanup.php',
    'database/migrations/004_operation_logs.sql',
    'resources/admin/src/api/log.api.js',
    'resources/admin/src/views/logs/index.vue'
  ]) {
    assert.ok(byPath.has(rel), `企业官网缺少日志管理文件：${rel}`);
  }

  assert.ok(byPath.get('route/app.php').includes("Route::get('logs', [ApiLog::class, 'index'])"), '企业官网缺少日志管理 API 路由');
  assert.match(byPath.get('database/schema.sql').content || byPath.get('database/schema.sql'), /yc_operation_logs/, '企业官网 schema 必须包含操作日志表');
  assert.ok(byPath.get('config/console.php').includes('log:cleanup'), '企业官网必须注册日志清理命令');

  const logView = byPath.get('resources/admin/src/views/logs/index.vue');
  assert.ok(logView.includes('日志管理') && logView.includes('操作人') && logView.includes('操作时间'), '日志页面必须展示完整字段');
  assert.ok(logView.includes('keyword') && logView.includes('start_date') && logView.includes('PaginationBar'), '日志页面必须支持搜索、日期筛选与分页');
  assert.ok(logView.includes('<el-form inline') && logView.includes('log-search') && logView.includes('log-date'), '日志搜索项必须使用 inline 表单并有间距/宽度样式');

  for (const rel of [
    'app/controller/api/News.php',
    'app/controller/api/Product.php',
    'app/controller/api/CaseController.php',
    'app/controller/api/File.php',
    'app/controller/api/User.php'
  ]) {
    assert.ok(byPath.get(rel).includes('OperationLogger::log'), `${rel} 必须写入操作日志`);
  }
});

test('企业官网必须自带系统设置并让上传规则真正生效', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);
  const byPath = new Map(files.map((file) => [file.path, file.content]));

  for (const rel of [
    'app/controller/api/SystemSettings.php',
    'app/service/SystemSettingsService.php',
    'app/validate/SystemSettingsValidate.php',
    'database/migrations/005_system_settings.sql',
    'resources/admin/src/api/system-settings.api.js',
    'resources/admin/src/views/system-settings/index.vue'
  ]) {
    assert.ok(byPath.has(rel), `企业官网缺少系统设置文件：${rel}`);
  }

  const routePhp = byPath.get('route/app.php');
  for (const needle of [
    "Route::get('system-settings', [SystemSettings::class, 'index'])",
    "Route::get('system-settings/upload', [SystemSettings::class, 'upload'])",
    "Route::post('system-settings', [SystemSettings::class, 'save'])"
  ]) {
    assert.ok(routePhp.includes(needle), `路由缺少系统设置接口：${needle}`);
  }
  assert.ok(byPath.get('resources/admin/src/router.js').includes("path: 'system-settings'"), '后台缺少系统设置菜单路由');

  const settingsMigration = byPath.get('database/migrations/005_system_settings.sql');
  for (const key of ['system.upload.global', 'system.upload.categories', 'system.maintenance']) {
    assert.ok(settingsMigration.includes(key), `系统设置迁移缺少 ${key}`);
  }

  const service = byPath.get('app/service/SystemSettingsService.php');
  assert.ok(service.includes('KEY_UPLOAD_GLOBAL') && service.includes('KEY_UPLOAD_CATEGORIES') && service.includes('KEY_MAINTENANCE'), '系统设置服务必须提供三类配置键');
  assert.ok(service.includes('categoryOptions') && service.includes('mimeForExt'), '系统设置服务必须提供上传配置读取方法');

  const uploadService = byPath.get('app/service/FileService.php');
  for (const needle of ['SystemSettingsService::categoryOptions()', 'SystemSettingsService::categoryConfig(', 'SystemSettingsService::mimeForExt(', 'KEY_UPLOAD_GLOBAL', 'hash_dedupe']) {
    assert.ok(uploadService.includes(needle), `上传服务必须读取系统设置：${needle}`);
  }

  const settingsView = byPath.get('resources/admin/src/views/system-settings/index.vue');
  assert.ok(settingsView.includes('文件上传') && settingsView.includes('允许格式') && settingsView.includes('单文件上限'), '系统设置页必须可配置上传格式与大小');
  assert.ok(settingsView.includes('log_retention_days') && settingsView.includes('log_settings_changes'), '系统设置页必须可配置日志保留与记录开关');

  const cleanup = byPath.get('app/command/OperationLogCleanup.php');
  assert.ok(cleanup.includes('SystemSettingsService::KEY_MAINTENANCE') && cleanup.includes('log_retention_days'), '日志清理必须读取系统设置中的保留天数');
  const controller = byPath.get('app/controller/api/SystemSettings.php');
  assert.ok(controller.includes("['log_settings_changes']"), '系统设置保存必须受记录开关控制');
});

test('所有含搜索栏的栏目统一间距与蓝色查询按钮（纪律 §4.14）', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const module = await loadSkeletonModule(preset);
  const { files } = module.injectSkeleton([{ path: 'README.md', content: '# Demo' }]);

  const checked = [];
  for (const file of files) {
    if (!file.path.startsWith('resources/admin/src/views/') || !file.path.endsWith('.vue')) continue;
    if (!file.content.includes('<template #search>')) continue;
    const block = file.content.split('<template #search>')[1].split('</template>')[0];
    if (!/>查询<\/el-button>|>搜索<\/el-button>/.test(block)) continue;
    checked.push(file.path);
    assert.ok(block.includes('<el-form inline') && block.includes('<el-form-item'), `${file.path} 搜索栏必须用 el-form inline + el-form-item 保证项间距`);
    const outside = block.replace(/<el-form-item>[\s\S]*?<\/el-form-item>/g, '');
    assert.ok(!/<el-(input|select|button|date-picker)/.test(outside), `${file.path} 搜索栏控件不得裸放在 #search 插槽内`);
    assert.ok(/<el-button type="primary"[^>]*>(查询|搜索)<\/el-button>/.test(block), `${file.path} 查询/搜索按钮必须统一为蓝色 primary`);
  }
  assert.ok(checked.length >= 5, `企业官网应覆盖全部 5 个搜索栏栏目，实际 ${checked.length} 个：${checked.join(', ')}`);
});
