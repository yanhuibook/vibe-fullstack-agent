import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { validateGeneratedFiles, injectTemplates } from '../src/init.js';
import { injectSkeleton, validateGeneratedStructure } from '../src/skeleton.js';

const base = [
  { path: 'README.md', content: '# Demo' },
  { path: '.env.example', content: 'DB_PASSWORD=change-me' },
  { path: 'composer.json', content: '{}' }
];

test('accepts a small safe scaffold', () => {
  assert.equal(validateGeneratedFiles(base).length, 3);
});

test('rejects traversal and absolute paths', () => {
  for (const bad of ['../outside.php', '/tmp/outside.php', 'C:\\temp\\x.php']) {
    assert.throws(() => validateGeneratedFiles([...base, { path: bad, content: 'x' }]));
  }
});

test('rejects real env and lock files', () => {
  for (const bad of ['.env', '.env.local', 'composer.lock', 'src/.env.example']) {
    assert.throws(() => validateGeneratedFiles([...base, { path: bad, content: 'secret' }]));
  }
});

test('rejects duplicate paths and missing env example', () => {
  assert.throws(() => validateGeneratedFiles([...base, { path: 'README.md', content: 'duplicate' }]));
  assert.throws(() => validateGeneratedFiles([{ path: 'README.md', content: 'x' }, { path: 'composer.json', content: '{}' }]));
});

test('accepts favicon.svg produced by the model before skeleton injection', () => {
  const svg = { path: 'public/favicon.svg', content: '<svg xmlns="http://www.w3.org/2000/svg"></svg>' };
  assert.equal(validateGeneratedFiles([...base, svg]).length, 4);
});

test('模板注入覆盖全部参数化文件', async () => {
  const appRoot = fileURLToPath(new URL('..', import.meta.url));
  const { files, injected, overwritten } = await injectTemplates(base, appRoot);
  const paths = files.map((file) => file.path);
  const expected = [
    'resources/admin/src/api/auth.api.js',
    'resources/admin/src/api/category.api.js',
    'resources/admin/src/api/dashboard.api.js',
    'resources/admin/src/api/log.api.js',
    'resources/admin/src/api/product.api.js',
    'resources/admin/src/api/settings.api.js',
    'app/model/Admin.php',
    'app/model/Category.php',
    'app/model/OperationLog.php',
    'app/model/Product.php',
    'app/model/Setting.php',
    'app/model/StockMovement.php',
    'app/validate/ProductValidate.php',
    'app/validate/SettingsValidate.php',
    'app/controller/api/Category.php',
    'app/controller/api/Log.php',
    'app/controller/api/Product.php',
    'app/service/ProductService.php',
    'resources/admin/src/router.js',
    'resources/admin/src/views/logs/index.vue',
    'resources/admin/src/views/products/index.vue',
    'route/app.php'
  ];

  for (const rel of expected) assert.ok(paths.includes(rel), `未注入 ${rel}`);
  assert.equal(injected.length, 22);
  assert.equal(overwritten.length, 0);
});

test('固定 stub 产物自带骨架与模板并通过结构校验', async () => {
  const appRoot = fileURLToPath(new URL('..', import.meta.url));
  const stub = [
    ...base,
    {
      path: 'route/app.php',
      content: `<?php
use app\\controller\\api\\Auth;
use app\\middleware\\AdminAuth;
use think\\facade\\Route;

Route::post('api/admin/login', [Auth::class, 'login']);

Route::group('api/admin', function () {
    Route::get('me', [Auth::class, 'me']);
})->middleware([AdminAuth::class])->completeMatch();
`
    },
    {
      path: 'config/console.php',
      content: `<?php
return [
    'commands' => [
        'low-stock:email' => app\\command\\LowStockEmail::class,
    ],
];
`
    },
    {
      path: 'app/command/LowStockEmail.php',
      content: '<?php\nnamespace app\\command;\nclass LowStockEmail {}\n'
    }
  ];

  const { files } = injectSkeleton((await injectTemplates(stub, appRoot)).files);
  assert.deepEqual(validateGeneratedStructure(files), []);
  const paths = files.map((file) => file.path);
  assert.ok(paths.includes('config/database.php'));
  assert.ok(paths.includes('resources/admin/src/api/auth.api.js'));
});
