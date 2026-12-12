import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKELETON_FILES,
  injectSkeleton,
  validateGeneratedStructure
} from '../src/skeleton.js';

/** 构造一套「最小合规」的模型产出，用于正例与各反例的基线。 */
function baseFiles() {
  return [
    {
      path: 'route/app.php',
      content: `<?php
use app\\controller\\api\\Auth;
use app\\middleware\\AdminAuth;
use think\\facade\\Route;

Route::post('api/admin/login', [Auth::class, 'login']);

Route::group('api/admin', function () {
    Route::get('me', [Auth::class, 'me']);
    Route::get('news-categories', [Auth::class, 'me']);
    Route::get('news', [Auth::class, 'me']);
    Route::get('files', [Auth::class, 'me']);
    Route::get('logs', [Auth::class, 'me']);
    Route::get('system-settings', [Auth::class, 'me']);
})->middleware([AdminAuth::class])->completeMatch();
`
    },
    {
      path: 'resources/admin/src/router.js',
      content: `export default { routes: [
  { path: 'news-categories', meta: { group: '内容管理' } },
  { path: 'news', meta: { group: '内容管理' } },
  { path: 'files' },
  { path: 'logs' },
  { path: 'system-settings' }
] };\n`
    },
    {
      path: 'app/middleware.php',
      content: SKELETON_FILES['app/middleware.php']
    },
    { path: 'public/index.php', content: '<?php // entry\n' },
    {
      path: 'app/controller/api/Auth.php',
      content: `<?php
namespace app\\controller\\api;

use think\\facade\\Session;

class Auth
{
    public function login()
    {
        Session::set('admin_id', 1);
        $attempts = Session::get('login_attempts', 0);
        return json(['code' => 0]);
    }
}
`
    }
  ];
}

test('骨架补齐缺失文件并按路径排序', () => {
  const { files, injected } = injectSkeleton([]);

  for (const required of [
    'think',
    '.gitignore',
    'config/cache.php',
    'config/log.php',
    'config/view.php',
    'config/route.php',
    'config/cookie.php',
    'config/lang.php',
    'config/database.php',
    'app/middleware.php',
    'public/router.php',
    'public/.htaccess',
    'resources/admin/index.html',
    'resources/admin/vite.config.js',
    'resources/admin/package.json'
  ]) {
    assert.ok(injected.includes(required), `未注入 ${required}`);
    assert.ok(files.some((file) => file.path === required), `结果中缺少 ${required}`);
  }

  const paths = files.map((file) => file.path);
  assert.deepEqual(paths, [...paths].sort((a, b) => a.localeCompare(b)));
});

test('骨架覆盖模型写错的同路径文件', () => {
  const wrong = [
    { path: 'think', content: '<?php broken\n' },
    { path: 'public/router.php', content: '<?php // wrong\n' }
  ];
  const { files, overwritten } = injectSkeleton(wrong);

  assert.deepEqual(overwritten.sort(), ['public/router.php', 'think']);
  assert.equal(files.find((file) => file.path === 'think').content, SKELETON_FILES.think);
});

test('骨架内容不含会导致构建或启动失败的写法', () => {
  const html = SKELETON_FILES['resources/admin/index.html'];
  const entrySrc = /<script[^>]*\bsrc\s*=\s*"([^"]*)"/.exec(html)[1];
  assert.equal(entrySrc, './src/main.js');
  assert.ok(!entrySrc.startsWith('/'), '入口脚本不能是根绝对路径');

  const vite = SKELETON_FILES['resources/admin/vite.config.js'];
  assert.ok(vite.includes("base: '/admin/dist/'"));
  assert.ok(vite.includes("outDir: '../../public/admin/dist'"));

  assert.ok(SKELETON_FILES['app/middleware.php'].includes('SessionInit'));
  assert.ok(SKELETON_FILES['think'].includes('console->run()'));

  const pkg = JSON.parse(SKELETON_FILES['resources/admin/package.json']);
  assert.equal(pkg.dependencies['@es-plus/vue3'], '^1.9.0');
  assert.equal(pkg.dependencies['@element-plus/icons-vue'], '^2.3.2');
  assert.equal(pkg.dependencies['@wangeditor/editor'], '^5.1.23');
  assert.equal(pkg.dependencies['@wangeditor/editor-for-vue'], '^5.1.12');
});

test('合规产出通过校验', () => {
  const { files } = injectSkeleton(baseFiles());
  assert.deepEqual(validateGeneratedStructure(files), []);
});

test('骨架为数据库配置写死表前缀 yc_', () => {
  assert.match(SKELETON_FILES['config/database.php'], /['"]prefix['"]\s*=>\s*['"]yc_['"]/);
  const { files } = injectSkeleton(baseFiles());
  assert.ok(files.some((file) => file.path === 'config/database.php'));
});

test('检出表前缀不是 yc_ 的数据库配置', () => {
  const cases = {
    空前缀: SKELETON_FILES['config/database.php'].replace("'prefix' => 'yc_'", "'prefix' => ''"),
    缺配置文件: null
  };

  for (const [name, content] of Object.entries(cases)) {
    const files = baseFiles();
    if (content) files.push({ path: 'config/database.php', content });
    const problems = validateGeneratedStructure(files);
    const hit = content
      ? problems.some((p) => p.includes("prefix 必须为 'yc_'"))
      : problems.some((p) => p.includes('缺少 config/database.php'));
    assert.ok(hit, `${name} 未被检出：${problems.join('\n')}`);
  }
});

test('检出字符串控制器路由', () => {
  const files = baseFiles();
  files[0].content = files[0].content.replace(
    "Route::post('api/admin/login', [Auth::class, 'login']);",
    "Route::post('api/admin/login', 'Api\\Auth/login');"
  );
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('字符串控制器路由')), problems.join('\n'));
});

test('检出登录路由出现在鉴权组之后', () => {
  const files = baseFiles();
  files[0].content = `<?php
use app\\controller\\api\\Auth;
use app\\middleware\\AdminAuth;
use think\\facade\\Route;

Route::group('api/admin', function () {
    Route::post('api/admin/login', [Auth::class, 'login']);
})->middleware([AdminAuth::class]);
`;
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('登录路由出现在')), problems.join('\n'));
});

test('检出后台源码放在 public 内', () => {
  const files = baseFiles();
  files.push({ path: 'public/admin/src/main.js', content: 'console.log(1)\n' });
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('不应放在 public/ 内')), problems.join('\n'));
});

test('允许 public 下的入口脚本与构建产物', () => {
  const files = baseFiles();
  files.push({ path: 'public/admin/dist/index.html', content: '<div></div>\n' });
  files.push({ path: 'public/admin/dist/assets/app.js', content: 'var a=1\n' });
  assert.deepEqual(validateGeneratedStructure(injectSkeleton(files).files), []);
});

test('允许 public/static 下的前端静态资源', () => {
  const files = baseFiles();
  files.push({ path: 'public/static/site.css', content: 'body { margin: 0; }\n' });
  assert.deepEqual(validateGeneratedStructure(injectSkeleton(files).files), []);
});

test('拒绝 public/static 下的非静态文件', () => {
  const files = baseFiles();
  files.push({ path: 'public/static/config.php', content: '<?php // bad\n' });
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('不应放在 public/ 内')), problems.join('\n'));
});

test('检出 api/admin 分组缺少完整匹配', () => {
  const files = baseFiles();
  files[0].content = files[0].content.replace('->completeMatch()', '');
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('->completeMatch()')), problems.join('\n'));
});

test('检出漏前导反斜杠的 ThinkPHP 类引用', () => {
  const files = baseFiles();
  files.push({
    path: 'app/controller/api/Product.php',
    content: `<?php
namespace app\\controller\\api;

class Product
{
    public function adjustStock(int $id)
    {
        $adminId = (int) think\\facade\\Session::get('admin_id', 0);
        return json(['code' => 0, 'data' => ['admin_id' => $adminId]]);
    }
}
`
  });
  const problems = validateGeneratedStructure(files);
  assert.ok(problems.some((p) => p.includes('缺少前导反斜杠')), problems.join('\n'));
});

test('带前导反斜杠的写法不误报', () => {
  const files = baseFiles();
  files.push({
    path: 'app/controller/api/Log.php',
    content: `<?php
namespace app\\controller\\api;

class Log
{
    public function index()
    {
        $adminId = (int) \\think\\facade\\Session::get('admin_id', 0);
        return json(['code' => 0, 'data' => ['admin_id' => $adminId]]);
    }
}
`
  });
  const problems = validateGeneratedStructure(files);
  assert.ok(!problems.some((p) => p.includes('缺少前导反斜杠')), problems.join('\n'));
});

test('检出把 $request->session() 当写入使用', () => {
  const files = baseFiles();
  files.find((file) => file.path === 'app/controller/api/Auth.php').content = `<?php
namespace app\\controller\\api;

use think\\Request;

class Auth
{
    public function login(Request $request)
    {
        $request->session('admin_id', 1);
        return json(['code' => 0]);
    }
}
`;
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('Session::set')), problems.join('\n'));
});

test('检出命令类调用 $this->ask()', () => {
  // 注意：AdminBootstrap 已由骨架保证（内容正确），所以这里用模型产出的命令类做反例
  const files = baseFiles();
  files.push({
    path: 'app/command/LowStockEmail.php',
    content: `<?php
namespace app\\command;

class LowStockEmail
{
    public function run()
    {
        $user = $this->ask($input, $output, '用户名');
    }
}
`
  });
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('$this->ask()')), problems.join('\n'));
});

test('不传 allowedCommands 时保留模型产出的合法命令（云仓零回归）', () => {
  const files = baseFiles();
  files.push({ path: 'app/command/LowStockEmail.php', content: '<?php // ok\n' });
  const { files: merged, removed } = injectSkeleton(files);
  assert.deepEqual(removed, []);
  assert.ok(merged.some((file) => file.path === 'app/command/LowStockEmail.php'));
});

test('传入 allowedCommands 时剔除白名单外的模型多余命令', () => {
  const files = baseFiles();
  files.push({ path: 'app/command/CreateAdmin.php', content: '<?php $this->ask();\n' });
  files.push({ path: 'app/command/Migrate.php', content: '<?php // model version\n' });
  const allowed = ['app/command/AdminBootstrap.php', 'app/command/Migrate.php', 'app/command/RuleScan.php', 'app/command/RuleGrant.php'];
  const { files: merged, removed } = injectSkeleton(files, { allowedCommands: allowed });
  assert.deepEqual(removed, ['app/command/CreateAdmin.php']);
  assert.ok(!merged.some((file) => file.path === 'app/command/CreateAdmin.php'));
  assert.ok(merged.some((file) => file.path === 'app/command/Migrate.php'));
});

test('CLI 解构 injectSkeleton 返回值时包含 removed（防 removed is not defined 回退）', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const src = await fs.readFile(path.join(root, 'src/init.js'), 'utf8');
  assert.match(src, /const \{ files, injected, overwritten, removed \} = injectSkeleton\(/);
  assert.match(src, /if \(removed\.length\)/);
});

test('检出错误的 vite base 与入口路径', () => {
  const files = baseFiles();
  const vite = files.find((file) => file.path === 'resources/admin/vite.config.js');
  if (!vite) files.push({ path: 'resources/admin/vite.config.js', content: '' });
  const target = files.find((file) => file.path === 'resources/admin/vite.config.js');
  target.content = `export default { base: '/admin/', build: { outDir: 'dist' } };\n`;

  files.push({ path: 'resources/admin/index.html', content: '<script src="/admin/src/main.js"></script>\n' });

  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  // 骨架会覆盖这两个文件，因此覆盖后应当通过；这里验证的是骨架生效
  assert.deepEqual(problems, []);
});

test('检出未渲染的模板占位符', () => {
  const files = baseFiles();
  files.push({ path: 'resources/admin/src/api/auth.api.js', content: '{{endpoints}}\n' });

  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(problems.some((p) => p.includes('未渲染的模板占位符') && p.includes('{{endpoints}}')), problems.join('\n'));
});

test('Vue 插值不被误判为模板占位符', () => {
  const files = baseFiles();
  files.push({
    path: 'resources/admin/src/views/Login.vue',
    content: '<p v-if="error" class="error">{{ error }}</p>\n'
  });

  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(!problems.some((p) => p.includes('未渲染的模板占位符')), problems.join('\n'));
});

test('所有项目强制注入五栏目与仪表盘系统信息', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('..', import.meta.url));

  for (const rel of [
    'app/controller/api/NewsCategory.php',
    'app/controller/api/News.php',
    'app/controller/api/File.php',
    'app/service/FileService.php',
    'database/migrations/003_content_modules.sql',
    'resources/admin/src/api/news-category.api.js',
    'resources/admin/src/api/news.api.js',
    'resources/admin/src/api/file.api.js',
    'resources/admin/src/components/FilePicker.vue',
    'resources/admin/src/views/news-categories/index.vue',
    'resources/admin/src/views/news/index.vue',
    'resources/admin/src/views/news/form.vue',
    'resources/admin/src/views/files/index.vue',
    'app/controller/api/Log.php',
    'app/model/OperationLog.php',
    'app/command/OperationLogCleanup.php',
    'database/migrations/004_operation_logs.sql',
    'resources/admin/src/api/log.api.js',
    'resources/admin/src/views/logs/index.vue',
    'app/controller/api/SystemSettings.php',
    'app/service/SystemSettingsService.php',
    'app/validate/SystemSettingsValidate.php',
    'database/migrations/005_system_settings.sql',
    'resources/admin/src/api/system-settings.api.js',
    'resources/admin/src/views/system-settings/index.vue',
    'app/controller/api/Dashboard.php',
    'app/service/SystemInfoService.php',
    'resources/admin/src/api/dashboard.api.js',
    'resources/admin/src/views/dashboard/index.vue'
  ]) {
    assert.ok(rel in SKELETON_FILES, `核心骨架缺少强制栏目文件 ${rel}`);
  }

  const coreRouter = await fs.readFile(new URL('../src/templates/view/profile.json', import.meta.url), 'utf8');
  assert.ok(coreRouter.includes("group: '内容管理'"), '核心模板路由必须标记内容管理分组');
  const corporateRouter = await fs.readFile(new URL('../src/templates-corporate/view/profile.json', import.meta.url), 'utf8');
  assert.ok(corporateRouter.includes("group: '内容管理'"), '企业官网模板路由必须标记内容管理分组');
  const adminLayout = SKELETON_FILES['resources/admin/src/layouts/AdminLayout.vue'];
  assert.ok(adminLayout.includes('el-sub-menu') && adminLayout.includes('child.meta?.group'), '侧栏必须按 meta.group 渲染内容管理子菜单');

  // 调研结论必须落盘（纪律 §4.16）：地图存在且三个必读入口都指向它，防止下次重复全仓扫描。
  const landingMap = await fs.readFile(new URL('../CODEBASE-MAP.md', import.meta.url), 'utf8');
  for (const needle of ['skeleton.corporate.js', 'templates-corporate', 'vue3-element-admin', 'password_hash', 'profile/password', 'validate-contract.js']) {
    assert.ok(landingMap.includes(needle), `CODEBASE-MAP.md 缺少关键落点 ${needle}`);
  }
  for (const entry of ['CODEBUDDY.md', 'NEW-SESSION-PROMPT.md', 'HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md']) {
    const text = await fs.readFile(new URL('../' + entry, import.meta.url), 'utf8');
    assert.ok(text.includes('CODEBASE-MAP.md'), `${entry} 必读清单必须指向 CODEBASE-MAP.md`);
  }

  // 开局底座 / 开源摘要 / 重复台账（纪律 §4.16–§4.18）已合并进宪法 §七 / §八：
  // 入口必须指向合并后的落点，且不得复活两份已撤销的独立文档（防遗忘断言）。
  const constitution = await fs.readFile(new URL('../PROJECT-CONSTITUTION.md', import.meta.url), 'utf8');
  for (const needle of ['pwsh', 'page_size', 'password_hash', 'PageContainer', 'npm run build', '禁区']) {
    assert.ok(constitution.includes(needle), `项目宪法缺少开局底座要素 ${needle}`);
  }
  assert.ok(constitution.includes('## 七、开源参考摘要'), '宪法缺少 §七 开源参考摘要');
  for (const needle of ['模块划分', '关键实现', '踩过的坑', '许可证', '已确认未覆盖']) {
    assert.ok(constitution.includes(needle), `宪法 §七 缺少必填章节 ${needle}`);
  }
  assert.ok(constitution.includes('## 八、重复模式登记表') && constitution.includes('第 3 次'), '宪法 §八 必须写明第 3 次规则与已登记资产');
  assert.ok(constitution.includes('防复活断言'), '宪法 §八 必须把入口防复活断言登记为可执行资产（防文档合并后漏改测试层）');
  const discipline = await fs.readFile(new URL('../AI-CODE-DISCIPLINE.md', import.meta.url), 'utf8');
  assert.ok(discipline.includes('### 4.17') && discipline.includes('### 4.18'), '纪律必须含分层投喂与重复沉淀条款');
  assert.ok(discipline.includes('整仓参考') || discipline.includes('整仓对照'), '纪律必须明确禁掉整仓参考');
  for (const entry of ['CODEBUDDY.md', 'NEW-SESSION-PROMPT.md', 'HANDOFF-2026-12-06-PRODUCT-CATEGORY-TREE.md']) {
    const text = await fs.readFile(new URL('../' + entry, import.meta.url), 'utf8');
    assert.ok(text.includes('PROJECT-CONSTITUTION.md') && text.includes('§七') && text.includes('§八'), `${entry} 必读清单必须登记宪法 §七/§八 合并后的落点`);
    assert.ok(!text.includes('REPETITION-REGISTRY.md') && !text.includes('REFERENCE-OPENSOURCE-DIGEST.md'), `${entry} 不得再指向已撤销的两份独立文档`);
  }

  const migration = SKELETON_FILES['database/migrations/003_content_modules.sql'];
  for (const table of ['yc_news_categories', 'yc_news', 'yc_files']) {
    assert.ok(migration.includes(table), `迁移缺少表 ${table}`);
  }

  const logMigration = SKELETON_FILES['database/migrations/004_operation_logs.sql'];
  assert.ok(logMigration.includes('yc_operation_logs'), '迁移缺少表 yc_operation_logs');

  const logController = SKELETON_FILES['app/controller/api/Log.php'];
  assert.ok(logController.includes("json_encode($detail, JSON_UNESCAPED_UNICODE)"), '日志摘要必须安全序列化嵌套 detail JSON');
  assert.ok(!logController.includes("array_map('strval'"), '日志摘要不得把数组当字符串');

  const settingsMigration = SKELETON_FILES['database/migrations/005_system_settings.sql'];
  for (const key of ['system.upload.global', 'system.upload.categories', 'system.maintenance']) {
    assert.ok(settingsMigration.includes(key), `迁移缺少设置 ${key}`);
  }

  const systemSettingsController = SKELETON_FILES['app/controller/api/SystemSettings.php'];
  assert.ok(systemSettingsController.includes('use think\\Request;'), 'SystemSettings 应引入 Request 短名');
  assert.ok(systemSettingsController.includes('@var Request $request'), 'SystemSettings 应为 request() 声明 Request 类型注解，消除静态分析误报');

  const systemInfo = SKELETON_FILES['app/service/SystemInfoService.php'];
  for (const needle of ['PHP_VERSION', 'SELECT VERSION() AS version', 'extension_loaded', 'SystemSettingsService::categoryOptions()', 'DB_PASSWORD']) {
    if (needle === 'DB_PASSWORD') {
      assert.ok(!systemInfo.includes(needle), '系统信息不得暴露数据库密码环境变量');
    } else {
      assert.ok(systemInfo.includes(needle), `系统信息服务缺少能力：${needle}`);
    }
  }
  const dashboardController = SKELETON_FILES['app/controller/api/Dashboard.php'];
  assert.ok(dashboardController.includes('SystemInfoService::detect()'), '仪表盘控制器必须返回系统状态');
  const dashboardView = SKELETON_FILES['resources/admin/src/views/dashboard/index.vue'];
  for (const needle of ['数据库类型', '当前数据库', '组件支持', 'system.capabilities']) {
    assert.ok(dashboardView.includes(needle), `仪表盘缺少系统信息字段：${needle}`);
  }

  const service = SKELETON_FILES['app/service/FileService.php'];
  assert.ok(!service.includes('private const CATEGORIES'), 'FileService 不得残留失效的 CATEGORIES 常量');
  const settingsService = SKELETON_FILES['app/service/SystemSettingsService.php'];
  for (const category of ["'image'", "'video'", "'audio'", "'document'"]) {
    assert.ok(settingsService.includes(category), `系统设置服务缺少分类 ${category}`);
  }
  for (const needle of ['SystemSettingsService::categoryOptions()', 'KEY_UPLOAD_GLOBAL', 'mimeForExt', 'hash_dedupe']) {
    assert.ok(service.includes(needle), `FileService 必须接入系统设置：${needle}`);
  }
  assert.ok(!service.includes('return $existing->toArray();'), 'Db::find() 返回数组，hash 去重不得调用 toArray()');
  assert.ok(service.includes('return $existing;'), 'hash 去重应直接返回数组');

  const fileUtils = SKELETON_FILES['resources/admin/src/utils/files.js'];
  assert.ok(fileUtils.includes('validateUploadFile'), '文件工具必须提供共享上传校验函数');
  const picker = SKELETON_FILES['resources/admin/src/components/FilePicker.vue'];
  assert.ok(picker.includes('upload-pending') && picker.includes('validateUploadFile') && picker.includes('<el-button v-if="pending" type="primary"') && picker.includes(':disabled="!pending || !!pendingError"'), 'FilePicker 必须显示待上传项、选中后才显示上传按钮并即时校验');
  const fileView = SKELETON_FILES['resources/admin/src/views/files/index.vue'];
  assert.ok(fileView.includes('upload-pending') && fileView.includes('validateUploadFile') && fileView.includes('currentMaxSizeMb'), '文件管理页必须显示待上传项并读取分类上限');

  for (const rel of ['app/controller/api/News.php', 'app/controller/api/NewsCategory.php', 'app/controller/api/File.php']) {
    assert.ok(SKELETON_FILES[rel].includes('OperationLogger::log'), `${rel} 必须写入操作日志`);
  }

  const routeProfile = await fs.readFile(path.join(root, 'src/templates/route/profile.json'), 'utf8');
  const viewProfile = await fs.readFile(path.join(root, 'src/templates/view/profile.json'), 'utf8');
  for (const needle of ['news-categories', "'news'", 'files', 'logs', 'system-settings']) {
    assert.ok(routeProfile.includes(needle), `默认路由模板缺少 ${needle}`);
    assert.ok(viewProfile.includes(needle), `默认菜单模板缺少 ${needle}`);
  }
});

test('核心骨架搜索栏统一间距与蓝色查询按钮（纪律 §4.14）', () => {
  let checked = 0;
  for (const [rel, content] of Object.entries(SKELETON_FILES)) {
    if (!rel.startsWith('resources/admin/src/views/') || !rel.endsWith('.vue')) continue;
    if (!content.includes('<template #search>')) continue;
    const block = content.split('<template #search>')[1].split('</template>')[0];
    if (!/>查询<\/el-button>|>搜索<\/el-button>/.test(block)) continue;
    checked += 1;
    assert.ok(block.includes('<el-form inline') && block.includes('<el-form-item'), `${rel} 搜索栏必须用 el-form inline + el-form-item 保证项间距`);
    const outside = block.replace(/<el-form-item>[\s\S]*?<\/el-form-item>/g, '');
    assert.ok(!/<el-(input|select|button|date-picker)/.test(outside), `${rel} 搜索栏控件不得裸放在 #search 插槽内`);
    assert.ok(/<el-button type="primary"[^>]*>(查询|搜索)<\/el-button>/.test(block), `${rel} 查询/搜索按钮必须统一为蓝色 primary`);
  }
  assert.ok(checked >= 3, `核心骨架应覆盖 news/files/logs 等搜索栏，实际 ${checked} 个`);
});
