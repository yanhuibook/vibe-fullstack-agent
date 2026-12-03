import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runCrossFileChecks, DEFAULT_CROSS_FILE_CHECKS, CROSS_FILE_RULE_NAMES } from '../src/cross-file-checks.js';

const appRoot = fileURLToPath(new URL('..', import.meta.url));
const corporateOptions = { requireDeletedAt: true, serviceTables: { 'app/service/SettingService.php': 'yc_settings' } };

function baseFiles() {
  return [
    { path: 'config/database.php', content: "<?php return ['h' => env('DB_HOST'), 'd' => env('APP_DEBUG')];" },
    { path: '.env.example', content: 'DB_HOST=127.0.0.1\nAPP_DEBUG=true\n' },
    {
      path: 'app/model/BaseModel.php',
      content: "<?php use think\\model\\concern\\SoftDelete; class BaseModel { use SoftDelete; protected $deleteTime = 'deleted_at'; }"
    },
    {
      path: 'database/schema.sql',
      content: "CREATE TABLE IF NOT EXISTS `yc_settings` (\n  `id` BIGINT UNSIGNED NOT NULL,\n  `setting_key` VARCHAR(100) NOT NULL,\n  `setting_value` TEXT,\n  `deleted_at` DATETIME DEFAULT NULL\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;"
    },
    {
      path: 'app/service/SettingService.php',
      content: "<?php class SettingService { public function all() { $map[$row['setting_key']] = $row['setting_value']; Setting::updateOrCreate(['setting_key' => $key], ['setting_value' => $value]); } }"
    },
    {
      path: 'app/controller/Index.php',
      content: "<?php\nuse app\\model\\News;\nclass Index { public function index() { return response(PublicView::fetch('home/index')); } }"
    },
    { path: 'view/home/index.html', content: '<h1>ok</h1>' },
    { path: 'app/service/PublicView.php', content: '<?php $tpl = new \\think\\Template([]);' },
    { path: 'composer.json', content: JSON.stringify({ require: { 'topthink/think-template': '^3.0' } }) },
    {
      path: 'config/console.php',
      content: "<?php return ['commands' => ['admin:bootstrap' => app\\command\\AdminBootstrap::class]];"
    },
    {
      path: 'app/command/AdminBootstrap.php',
      content: "<?php class AdminBootstrap { protected function configure() { $this->setName('admin:bootstrap'); } }"
    },
    { path: 'README.md', content: 'php think admin:bootstrap\nphp think run\n' }
  ];
}

function replace(files, path, transform) {
  const file = files.find((item) => item.path === path);
  file.content = transform(file.content);
  return files;
}

test('纯函数入口：空输入与非数组安全返回', () => {
  assert.deepEqual(runCrossFileChecks([]), []);
  assert.deepEqual(runCrossFileChecks(null), []);
  assert.deepEqual(runCrossFileChecks([{ path: 1, content: 2 }]), []);
});

test('正例：企业官网选项下 7 类同族文件全部对齐', () => {
  assert.deepEqual(runCrossFileChecks(baseFiles(), corporateOptions), []);
  assert.equal(CROSS_FILE_RULE_NAMES.length, 7);
});

test('env ↔ config：段内 DB_* 不生效与变量缺失都能拦住', () => {
  const sectioned = replace(baseFiles(), '.env.example', () => '[DATABASE]\nDB_HOST=127.0.0.1\nAPP_DEBUG=true\n');
  assert.ok(runCrossFileChecks(sectioned, corporateOptions).some((p) => /段内.*DB_HOST/.test(p)));

  const missing = replace(baseFiles(), '.env.example', () => 'APP_DEBUG=true\n');
  assert.ok(runCrossFileChecks(missing, corporateOptions).some((p) => /缺少.*DB_HOST/.test(p)));
});

test('schema ↔ SoftDelete：preset 打开规则后缺列被拦，默认选项零回归', () => {
  const noColumn = replace(baseFiles(), 'database/schema.sql', (text) => text.replace(/,\n  `deleted_at` DATETIME DEFAULT NULL/, ''));
  const problems = runCrossFileChecks(noColumn, corporateOptions);
  assert.ok(problems.some((p) => /yc_settings 缺少 deleted_at/.test(p)));
  assert.deepEqual(runCrossFileChecks(noColumn, DEFAULT_CROSS_FILE_CHECKS), []);
});

test('Service 字段 ↔ schema 列：错字段被拦', () => {
  const wrong = replace(baseFiles(), 'app/service/SettingService.php', (text) => text.replaceAll('setting_key', 'key'));
  assert.ok(runCrossFileChecks(wrong, corporateOptions).some((p) => /SettingService\.php 使用字段 key/.test(p)));
});

test('控制器模板路径 ↔ view 文件：缺失模板被拦', () => {
  const files = baseFiles().filter((file) => file.path !== 'view/home/index.html');
  assert.ok(runCrossFileChecks(files, corporateOptions).some((p) => /缺少 view\/home\/index\.html/.test(p)));
});

test('同名模型导入：裸导入被拦，as 别名通过', () => {
  const bare = replace(baseFiles(), 'app/controller/Index.php', (text) => text.replace('use app\\model\\News;', 'use app\\model\\Index;'));
  assert.ok(runCrossFileChecks(bare, corporateOptions).some((p) => /Cannot declare class.*as IndexModel/.test(p)));

  const aliased = replace(baseFiles(), 'app/controller/Index.php', (text) => text.replace('use app\\model\\News;', 'use app\\model\\Index as IndexModel;'));
  assert.deepEqual(runCrossFileChecks(aliased, corporateOptions), []);
});

test('composer.json 依赖：用了 think\\Template 却没声明包被拦', () => {
  const noDep = replace(baseFiles(), 'composer.json', () => JSON.stringify({ require: {} }));
  assert.ok(runCrossFileChecks(noDep, corporateOptions).some((p) => /未声明 topthink\/think-template/.test(p)));
});

test('README 命令 ↔ 注册命令：拼错命令被拦', () => {
  const wrong = replace(baseFiles(), 'README.md', () => 'php think admin:create\n');
  assert.ok(runCrossFileChecks(wrong, corporateOptions).some((p) => /php think admin:create.*未在.*注册/.test(p)));
});

test('两个入口共用同一纯函数，选项由 preset 骨架包导出', async () => {
  const initSource = await fs.readFile(`${appRoot}/src/init.js`, 'utf8');
  const cliSource = await fs.readFile(`${appRoot}/scripts/validate-project.js`, 'utf8');
  const baseModule = await import(new URL('../src/skeleton.js', import.meta.url).href);
  const corporateModule = await import(new URL('../src/skeleton.corporate.js', import.meta.url).href);
  assert.match(initSource, /runCrossFileChecks\(files, skeletonModule\?\.crossFileChecks\)/);
  assert.match(cliSource, /runCrossFileChecks\(files, crossFileChecks\)/);
  assert.equal(baseModule.crossFileChecks.requireDeletedAt, false);
  assert.equal(corporateModule.crossFileChecks.requireDeletedAt, true);
  assert.equal(corporateModule.crossFileChecks.serviceTables['app/service/SettingService.php'], 'yc_settings');
});
