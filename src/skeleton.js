/**
 * 固定骨架注入 + 生成产物静态校验。
 *
 * 背景：把 --init 生成的云仓项目落地时，运行期暴露了 6 类「模型该产出却没产出 / 产出错」的
 * 骨架文件问题（缺 think、缺 config 六件套、缺 SessionInit 全局中间件、缺 router.php、
 * 视图驱动不匹配、后台构建路径错位）。这些文件的内容是确定的，不该交给模型自由发挥，
 * 因此在这里以常量的形式固化，写入前无条件覆盖，并在写入前做结构校验。
 */

import { SKELETON_PUBLIC } from './skeleton.public.js';
import { CONTENT_MODULE_FILES } from './skeleton.content.js';

/** 核心骨架（框架必需配置与入口）：内容确定，不依赖模型输出。 */
const SKELETON_CORE = {
  think: `#!/usr/bin/env php
<?php
namespace think;

// ThinkPHP 8 控制台入口。vendor/ 由 composer install 生成。
require __DIR__ . '/vendor/autoload.php';

(new App())->console->run();
`,

  '.gitignore': `# 依赖与构建产物
/vendor/
/node_modules/
/public/admin/dist/
/resources/admin/node_modules/

# 运行时与日志
/runtime/
*.log

# 本地环境变量（只提交 .env.example）
/.env
.env.local

# 编辑器与系统
.DS_Store
Thumbs.db
.idea/
.vscode/
`,

  'config/cache.php': `<?php
// 缓存配置。缺失时 think\\Cache 抛 "Unable to resolve NULL driver"。
// File 驱动 path 留空时默认写入 runtime/cache。
return [
    'default' => 'file',
    'stores'  => [
        'file' => [
            'type'   => 'File',
            'prefix' => '',
            'expire' => 0,
        ],
    ],
];
`,

  'config/log.php': `<?php
// 日志配置。缺失时 think\\Log 抛 "Channel [file] not found"。
// File 驱动 path 留空时默认写入 runtime/log。
return [
    'default'  => 'file',
    'channels' => [
        'file' => [
            'type'  => 'File',
            'path'  => '',
            'level' => [],
        ],
    ],
];
`,

  'config/view.php': `<?php
// 视图配置。ThinkPHP 8 只内置 Php 驱动，模板请使用 PHP 原生语法。
return [
    'type'          => 'php',
    'view_dir_name' => 'view',
    'view_path'     => app()->getRootPath() . 'view' . DIRECTORY_SEPARATOR,
    'view_suffix'   => 'html',
    'view_depr'     => DIRECTORY_SEPARATOR,
];
`,

  'config/route.php': `<?php
// 路由配置。必须返回数组：think\\Route 构造时对它做 array_merge，收到 null 会抛 TypeError。
// 其余默认值来自 think\\Route 的内部默认配置。
return [
    'url_html_suffix'  => 'html',
    'url_common_param' => true,
    'url_lazy_route'   => false,
    'url_route_must'   => false,
];
`,

  'config/cookie.php': `<?php
// Cookie 配置。缺失时 Cookie::__make 收到 null 触发 TypeError。
return [
    'expire'   => 0,
    'path'     => '/',
    'domain'   => '',
    'secure'   => false,
    'httponly' => true,
    'samesite' => 'lax',
];
`,

  'config/lang.php': `<?php
// 多语言配置。缺失时 Lang 构造函数收到 null 触发 TypeError。
return [
    'default_lang' => 'zh-cn',
    'allow_group'  => false,
];
`,

  'config/database.php': `<?php
// 数据库配置。prefix 固定为 yc_（表结构规约见 ARCHITECTURE-PLAN 4.4）：
// 查询侧不要手写前缀，Db::name('products') 与 leftJoin('categories c') 都会自动补。
return [
    'default' => 'mysql',
    'connections' => [
        'mysql' => [
            'type' => env('DB_TYPE', 'mysql'),
            'hostname' => env('DB_HOST', '127.0.0.1'),
            'database' => env('DB_NAME', 'yun_cang'),
            'username' => env('DB_USER', 'yun_cang_app'),
            'password' => env('DB_PASSWORD', ''),
            'hostport' => env('DB_PORT', '3306'),
            'charset' => env('DB_CHARSET', 'utf8mb4'),
            'prefix' => 'yc_',
            'debug' => env('APP_DEBUG', false),
        ],
    ],
];
`,

  'app/middleware.php': `<?php
// 全局中间件。think\\Http 从本文件加载全局中间件；
// 缺少 SessionInit 时请求上没有会话实例，$request->session() 会抛
// "Call to a member function get() on null"。
return [
    \\think\\middleware\\SessionInit::class,
];
`,

  'public/router.php': `<?php
// PHP 内置服务器（php think run）路由脚本：
// 已存在的静态文件直接返回；缺失的静态资源返回 404（不交给框架产生 500）；
// 其余请求交给 ThinkPHP 入口 index.php。
$path = $_SERVER['DOCUMENT_ROOT'] . $_SERVER['SCRIPT_NAME'];
if (is_file($path)) {
    return false;
}
// 带扩展名的请求视为静态资源，文件不存在就 404，避免落到路由层被当控制器解析。
if (preg_match('/\\.[a-zA-Z0-9]+$/', $_SERVER['SCRIPT_NAME'])) {
    http_response_code(404);
    return true;
}

require __DIR__ . '/index.php';
`,

  'public/favicon.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#2563eb"/>
  <text x="32" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#fff">YC</text>
</svg>
`,

  'public/.htaccess': `<IfModule mod_rewrite.c>
  Options +FollowSymlinks -Multiviews
  RewriteEngine On

  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^(.*)$ index.php [L,E=PATH_INFO:$1]
</IfModule>
`,

  'resources/admin/index.html': `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="shortcut icon" href="/favicon.svg">
  <title>管理后台</title>
</head>
<body>
  <div id="app"></div>
  <!-- 入口必须是相对路径；写成以 / 开头的绝对路径会让 vite build 解析失败 -->
  <script type="module" src="./src/main.js"></script>
</body>
</html>
`,

  'resources/admin/vite.config.js': `import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// 源码在 resources/admin（Web 根之外），产物输出到 public/admin/dist，
// 由 ThinkPHP 的 /admin/* 路由返回该 dist 的 index.html。
// base 必须指向产物实际 URL，否则静态资源 404 或被入口控制器当 HTML 返回。
export default defineConfig({
  plugins: [vue()],
  base: '/admin/dist/',
  build: {
    outDir: '../../public/admin/dist',
    emptyOutDir: true
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8000'
    }
  }
});
`,

  'resources/admin/package.json': `{
  "name": "yun-cang-admin",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "@element-plus/icons-vue": "^2.3.2",
    "@es-plus/vue3": "^1.9.0",
    "@wangeditor/editor": "^5.1.23",
    "@wangeditor/editor-for-vue": "^5.1.12",
    "element-plus": "2.13.2",
    "vue": "^3.4.0",
    "vue-router": "^4.3.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "vite": "^5.0.0"
  }
}
`
};

/**
 * 公共层骨架（S2/S3 沉淀）：由 scripts/build-skeleton-public.js 从参考项目生成，
 * 与 yun_cang 源码逐字节一致，可用 `node scripts/build-skeleton-public.js --check` 复核。
 *
 * 不含 config/console.php —— 它引用了 LowStockEmail / OperationLogCleanup 这类项目特有命令，
 * 若写死会让新项目在命令类缺失时 `php think` 直接启动失败。
 */
export const PUBLIC_LAYER_FILES = Object.keys(SKELETON_PUBLIC);

/** 由程序直接写入的骨架文件 = 核心骨架 + 公共层（公共层同名时覆盖核心）。 */
export const SKELETON_FILES = {
  ...SKELETON_CORE,
  ...SKELETON_PUBLIC,
  ...CONTENT_MODULE_FILES
};

/** 云仓 preset 的跨文件自检选项：RBAC 关联表历史上不带 deleted_at，不强制全表软删除列。 */
export const crossFileChecks = {
  requireDeletedAt: false,
  serviceTables: {}
};

/** 必须存在的文件（骨架已覆盖一部分，其余由模型产出）。 */
const REQUIRED_FILES = [
  'think',
  'public/index.php',
  'route/app.php',
  'app/middleware.php',
  'resources/admin/index.html',
  'resources/admin/vite.config.js',
  'resources/admin/package.json',
  'app/controller/api/NewsCategory.php',
  'app/controller/api/News.php',
  'app/controller/api/File.php',
  'app/service/FileService.php',
  'database/migrations/003_content_modules.sql',
  'resources/admin/src/router.js',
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
];

/** public/ 下允许出现的路径（其余视为源码误入 Web 根）。 */
const PUBLIC_ALLOWED = [
  'public/index.php',
  'public/router.php',
  'public/.htaccess',
  'public/robots.txt',
  'public/favicon.ico',
  'public/favicon.svg'
];

/** public/static/ 下允许出现的前端静态资源后缀。 */
const PUBLIC_STATIC_EXTS = new Set([
  '.css', '.js', '.mjs', '.map',
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.ico',
  '.woff', '.woff2', '.ttf'
]);

/**
 * 把骨架文件合并进模型产出的文件列表。同路径以骨架为准（覆盖），缺失则补齐。
 *
 * @param {Array<{path: string, content: string}>} files
 * @param {{allowedCommands?: string[]}} [options] 传入 allowedCommands 时，剔除模型多产的、
 *   不在白名单内的 app/command/*.php（企业官网等 preset 用；云仓不传以保持 LowStockEmail 等合法命令）
 * @returns {{files: Array<{path: string, content: string}>, injected: string[], overwritten: string[], removed: string[]}}
 */
export function injectSkeleton(files, options = {}) {
  let source = files;
  const removed = [];

  if (Array.isArray(options.allowedCommands)) {
    const allowed = new Set(options.allowedCommands);
    source = files.filter((file) => {
      if (/^app\/command\/[^/]+\.php$/.test(file.path) && !allowed.has(file.path)) {
        removed.push(file.path);
        return false;
      }
      return true;
    });
  }

  const map = new Map(source.map((file) => [file.path, file]));
  const injected = [];
  const overwritten = [];

  for (const [filePath, content] of Object.entries(SKELETON_FILES)) {
    const existing = map.get(filePath);
    if (!existing) {
      injected.push(filePath);
    } else if (existing.content !== content) {
      overwritten.push(filePath);
    }
    map.set(filePath, { path: filePath, content });
  }

  const merged = [...map.values()].sort((a, b) => a.path.localeCompare(b.path));
  return { files: merged, injected, overwritten, removed };
}

function isUnderPublicAllowed(filePath) {
  if (PUBLIC_ALLOWED.includes(filePath)) return true;
  if (filePath === 'public/admin/dist') return true;
  if (filePath.startsWith('public/admin/dist/')) return true;
  if (filePath.startsWith('public/static/')) {
    const match = filePath.match(/\.[a-z0-9]+$/i);
    return Boolean(match && PUBLIC_STATIC_EXTS.has(match[0].toLowerCase()));
  }
  return false;
}

/**
 * 静态校验生成产物。返回问题列表，空数组表示通过。
 * @param {Array<{path: string, content: string}>} files
 * @returns {string[]}
 */
export function validateGeneratedStructure(files) {
  const problems = [];
  const byPath = new Map(files.map((file) => [file.path, file.content]));

  for (const required of REQUIRED_FILES) {
    if (!byPath.has(required)) {
      problems.push(`缺少必需文件：${required}`);
    }
  }

  // 所有项目强制能力：内容管理分组（新闻/产品/案例等子项）、文件管理、日志管理、系统设置。
  const routerText = byPath.get('resources/admin/src/router.js');
  if (routerText) {
    for (const path of ['news-categories', 'news', 'files', 'logs', 'system-settings']) {
      if (!routerText.includes(`path: '${path}'`)) {
        problems.push(`后台路由缺少强制栏目 ${path}`);
      }
    }
    if (!routerText.includes("group: '内容管理'")) {
      problems.push('后台路由缺少内容管理分组标记 group: 内容管理');
    }
  }

  // 后台源码不得出现在 Web 根内
  for (const file of files) {
    if (file.path.startsWith('public/') && !isUnderPublicAllowed(file.path)) {
      problems.push(`后台源码不应放在 public/ 内：${file.path}（应放到 resources/admin）`);
    }
  }

  // 路由：数组可调用式 + 登录路由在鉴权组之外
  const routeText = byPath.get('route/app.php');
  if (routeText) {
    const stringRule = routeText.match(
      /Route::\w+\(\s*'[^']*'\s*,\s*'[A-Za-z_\\][^']*\/[^']*'\s*[,)]/
    );
    if (stringRule) {
      problems.push(
        `route/app.php 使用了字符串控制器路由（${stringRule[0].trim()}），会被解析为字面类名；改用 [Controller::class, 'method']`
      );
    }

    const loginIndex = routeText.indexOf('api/admin/login');
    const groupIndex = routeText.indexOf("Route::group('api/admin'");
    if (loginIndex < 0) {
      problems.push('route/app.php 未注册 api/admin/login 路由');
    } else if (groupIndex >= 0 && loginIndex > groupIndex) {
      problems.push('登录路由出现在 api/admin 鉴权组之后，登录请求会被鉴权中间件拦截');
    }
    if (groupIndex >= 0 && !/->middleware\(/.test(routeText)) {
      problems.push('api/admin 分组缺少鉴权中间件');
    }

    // 前缀匹配会把子路径吞掉：products/<id>/stock 会命中 products 规则
    if (groupIndex >= 0 && !/->completeMatch\(/.test(routeText)) {
      problems.push(
        'api/admin 分组缺少 ->completeMatch()：ThinkPHP 默认按前缀匹配，products/<id>、products/<id>/stock 等子路径会被 products、settings 规则吞掉'
      );
    }

    for (const path of ['news-categories', 'news', 'files', 'logs', 'system-settings']) {
      if (!routeText.includes(`Route::get('${path}'`)) {
        problems.push(`API 路由缺少强制栏目 ${path}`);
      }
    }
  }

  // 会话中间件
  const middlewareText = byPath.get('app/middleware.php');
  if (middlewareText && !middlewareText.includes('SessionInit')) {
    problems.push('app/middleware.php 未注册 SessionInit，请求上将没有会话实例');
  }

  // 表前缀约定：Db::name()/join() 依赖它，写错会让所有查询打空
  const dbConfig = byPath.get('config/database.php');
  if (!dbConfig) {
    problems.push('缺少 config/database.php（连接配置与表前缀 yc_ 由骨架保证）');
  } else if (!/['"]prefix['"]\s*=>\s*['"]yc_['"]/.test(dbConfig)) {
    problems.push("config/database.php 的 prefix 必须为 'yc_'（表名前缀约定）");
  }

  // 后台入口与构建配置
  const adminHtml = byPath.get('resources/admin/index.html');
  if (adminHtml) {
    const entry = [...adminHtml.matchAll(/<script[^>]*\bsrc\s*=\s*"([^"]*)"/g)]
      .map((match) => match[1])
      .find((src) => src.includes('main.js'));
    if (!entry) {
      problems.push('resources/admin/index.html 缺少入口脚本 src');
    } else if (!entry.startsWith('.')) {
      problems.push(`resources/admin/index.html 的入口脚本必须是相对路径（当前为 ${entry}）`);
    }
  }

  const viteConfig = byPath.get('resources/admin/vite.config.js');
  if (viteConfig) {
    if (!viteConfig.includes('/admin/dist/')) {
      problems.push("resources/admin/vite.config.js 的 base 必须是 '/admin/dist/'");
    }
    if (!viteConfig.includes('public/admin/dist')) {
      problems.push('resources/admin/vite.config.js 的 build.outDir 必须指向 public/admin/dist');
    }
  }

  // 会话写入误用：$request->session(...) 是只读读取，作为独立语句时是无效写入
  for (const file of files) {
    if (!/^app\//.test(file.path)) continue;
    if (/^\s*\$request->session\([^;]*\);\s*$/m.test(file.content)) {
      problems.push(`${file.path} 把 $request->session() 当写入使用；应改用 think\\facade\\Session::set()`);
    }
  }

  // 命名空间内联引用 ThinkPHP 类却漏了前导反斜杠（如 think\facade\Session::get）：
  // 会被解析成「当前命名空间 + think\...」→ 运行时 Class not found，
  // 而且只有走到该分支才炸（库存调整就因此一直没暴露）。
  for (const file of files) {
    if (!/^app\//.test(file.path)) continue;
    const hits = file.content.match(/(?<![\\\w])think\\[\w\\]+::/g);
    if (hits) {
      const sample = [...new Set(hits)][0];
      problems.push(
        `${file.path} 的 ${sample} 缺少前导反斜杠（或 use 导入），运行时会解析成当前命名空间下的类并抛 Class not found`
      );
    }
  }

  // 命令类不得调用 Command 上不存在的 ask()
  for (const file of files) {
    if (!/^app\/command\//.test(file.path)) continue;
    if (/\$this->ask\(/.test(file.content)) {
      problems.push(`${file.path} 调用了 \$this->ask()，该方法在 think\\console\\Command 上不存在`);
    }
  }

  // 公共层文件必须齐全（S5 起由骨架保证；漏注入会让项目缺基类/异常/模型壳子）
  for (const rel of PUBLIC_LAYER_FILES) {
    if (!byPath.has(rel)) {
      problems.push(`缺少公共层文件：${rel}（应由骨架注入，见 src/skeleton.public.js）`);
    }
  }

  // 模板渲染产物不得残留 {{var}}（采用无空格写法，避免误伤 Vue 的 {{ error }} 插值）
  for (const file of files) {
    const hit = file.content.match(/\{\{[A-Za-z_$][\w$]*\}\}/);
    if (hit) {
      problems.push(`${file.path} 存在未渲染的模板占位符 ${hit[0]}`);
    }
  }

  // 异常处理器绑定：TP8 不读 config/app.php 的 exception_handle（那是 TP5 约定），
  // 必须绑在 app/provider.php，否则 API 异常会渲染成 HTML 500。
  const providerText = byPath.get('app/provider.php');
  if (providerText && !/think\\exception\\Handle/.test(providerText)) {
    problems.push(
      'app/provider.php 未绑定 think\\exception\\Handle：TP8 不读 config/app.php 的 exception_handle，API 异常会返回 HTML 500'
    );
  }

  // config/console.php 里注册的命令类必须都产出，否则任何 php think 命令启动即报类不存在
  const consoleText = byPath.get('config/console.php');
  if (consoleText) {
    for (const match of consoleText.matchAll(/app\\command\\(\w+)::class/g)) {
      const className = match[1];
      if (!byPath.has(`app/command/${className}.php`)) {
        problems.push(
          `config/console.php 注册了 ${className}，但缺少 app/command/${className}.php（php think 启动会报类不存在）`
        );
      }
    }
  }

  return problems;
}
