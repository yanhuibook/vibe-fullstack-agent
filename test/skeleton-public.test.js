import test from 'node:test';
import assert from 'node:assert/strict';
import { SKELETON_FILES, PUBLIC_LAYER_FILES, injectSkeleton, validateGeneratedStructure } from '../src/skeleton.js';
import { SKELETON_PUBLIC } from '../src/skeleton.public.js';

/** 最小合规产出：只提供必须由模型产出的 route/app.php，其余由骨架补。 */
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
      path: 'config/console.php',
      content: `<?php
return [
    'commands' => [
        'admin:bootstrap' => app\\command\\AdminBootstrap::class,
    ],
];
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
    }
  ];
}

test('公共层文件全部注入骨架', () => {
  const { files, injected } = injectSkeleton([]);
  const paths = files.map((f) => f.path);

  for (const rel of PUBLIC_LAYER_FILES) {
    assert.ok(paths.includes(rel), `未注入公共层文件 ${rel}`);
    assert.ok(injected.includes(rel), `injected 清单缺少 ${rel}`);
  }
  assert.ok(PUBLIC_LAYER_FILES.length >= 25, `公共层文件数量异常：${PUBLIC_LAYER_FILES.length}`);
});

test('公共层内容与参考项目一致（防手工改动）', () => {
  // 抽查关键文件的关键内容：这些是 S2/S3 实测修过的点，不能被悄悄改掉
  assert.match(SKELETON_PUBLIC['app/provider.php'], /think\\exception\\Handle/);
  assert.match(SKELETON_PUBLIC['app/exception/Handler.php'], /class Handler extends Handle/);
  assert.match(SKELETON_PUBLIC['app/BaseController.php'], /protected function success/);
  assert.match(SKELETON_PUBLIC['app/middleware/AdminAuth.php'], /RuleNode::isExempt/);
  assert.match(SKELETON_PUBLIC['resources/admin/src/utils/request.js'], /X-CSRF-Token/);
  assert.match(SKELETON_PUBLIC['resources/admin/src/styles/tokens.css'], /--ctrl-width/);
  assert.match(SKELETON_PUBLIC['resources/admin/src/main.js'], /locale\s*:\s*zhCn/);
  assert.match(SKELETON_PUBLIC['resources/admin/src/main.js'], /import EsPlus from '@es-plus\/vue3'/);
  assert.match(SKELETON_PUBLIC['resources/admin/src/main.js'], /app\.use\(\s*EsPlus\s*,\s*\{\s*httpRequest\s*:/);
});

test('骨架不含 config/console.php（引用了项目特有命令）', () => {
  assert.ok(!('config/console.php' in SKELETON_PUBLIC), 'console.php 不应进入公共层骨架');
  assert.ok(injectSkeleton([]).files.every((f) => f.path !== 'config/console.php'));
});

test('公共层文件缺失会被校验拦下', () => {
  const { files } = injectSkeleton(baseFiles());
  const target = 'app/BaseController.php';
  const without = files.filter((f) => f.path !== target);

  const problems = validateGeneratedStructure(without);
  assert.ok(
    problems.some((p) => p.includes('缺少公共层文件') && p.includes(target)),
    problems.join('\n')
  );
});

test('provider.php 缺异常处理器绑定时被拦下', () => {
  const { files } = injectSkeleton(baseFiles());
  const provider = files.find((f) => f.path === 'app/provider.php');
  provider.content = `<?php
return [];
`;

  const problems = validateGeneratedStructure(files);
  assert.ok(problems.some((p) => p.includes('exception_handle')), problems.join('\n'));
});

test('config/console.php 注册了不存在的命令类会被拦下', () => {
  const files = baseFiles();
  files[1].content = `<?php
return [
    'commands' => [
        'low-stock:email' => app\\command\\LowStockEmail::class,
    ],
];
`;
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(
    problems.some((p) => p.includes('LowStockEmail')),
    problems.join('\n')
  );
});

test('命令类齐备时不误报', () => {
  const files = baseFiles();
  files.push({ path: 'app/command/LowStockEmail.php', content: '<?php\nnamespace app\\command;\nclass LowStockEmail {}\n' });
  const problems = validateGeneratedStructure(injectSkeleton(files).files);
  assert.ok(!problems.some((p) => p.includes('LowStockEmail')), problems.join('\n'));
});

test('合规产出通过全部校验', () => {
  const { files } = injectSkeleton(baseFiles());
  assert.deepEqual(validateGeneratedStructure(files), []);
});

test('核心骨架仍然注入（公共层不会覆盖掉配置与入口）', () => {
  for (const required of ['think', '.gitignore', 'config/database.php', 'public/router.php', 'resources/admin/vite.config.js']) {
    assert.ok(required in SKELETON_FILES, `骨架缺 ${required}`);
  }
});
