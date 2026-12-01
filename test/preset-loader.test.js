import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPreset } from '../src/preset-loader.js';
import { injectTemplates } from '../src/init.js';

const appRoot = fileURLToPath(new URL('..', import.meta.url));

test('加载 warehouse-mysql84 清单并解析资源路径', async () => {
  const preset = await loadPreset(appRoot, 'warehouse-mysql84');
  assert.equal(preset.id, 'warehouse-mysql84');
  assert.equal(preset.name, '云仓商品与库存管理平台');
  assert.equal(preset.profilePath, path.join(appRoot, 'profiles/warehouse-mysql84.json'));
  assert.equal(preset.skeletonModulePath, path.join(appRoot, 'src/skeleton.js'));
  assert.equal(preset.templatesDir, path.join(appRoot, 'src/templates'));
  for (const resource of [preset.profilePath, preset.skeletonModulePath, preset.templatesDir]) {
    await fs.access(resource);
  }
});

test('不存在的 preset 直接报错', async () => {
  await assert.rejects(() => loadPreset(appRoot, 'no-such-preset'), /ENOENT/);
});

test('非法 preset 名称被拒绝', async () => {
  await assert.rejects(() => loadPreset(appRoot, '../evil'), /非法的项目类型名称/);
});

test('清单资源路径穿越被拒绝', async () => {
  const manifestPath = path.join(appRoot, 'presets', 'bad-resource.json');
  await fs.writeFile(manifestPath, JSON.stringify({
    schema_version: 1,
    id: 'bad-resource',
    name: 'Bad Resource',
    resources: { profile: '../../.env', skeleton_module: 'src/skeleton.js', templates_dir: 'src/templates' }
  }), 'utf8');
  try {
    await assert.rejects(() => loadPreset(appRoot, 'bad-resource'), /preset 资源路径不安全/);
  } finally {
    await fs.rm(manifestPath, { force: true });
  }
});

test('injectTemplates 不传 templatesDir 时回退旧路径', async () => {
  const files = [{ path: 'README.md', content: '# Demo' }];
  const result = await injectTemplates(files, appRoot);
  assert.ok(result.files.some((file) => file.path === 'app/controller/api/Category.php'));
});

test('injectTemplates 传入 preset.templatesDir 时从该目录加载', async () => {
  const preset = await loadPreset(appRoot, 'warehouse-mysql84');
  const files = [{ path: 'README.md', content: '# Demo' }];
  const result = await injectTemplates(files, appRoot, preset.templatesDir);
  assert.ok(result.files.some((file) => file.path === 'app/controller/api/Category.php'));
});
