import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPreset, loadSkeletonModule } from '../src/preset-loader.js';

const appRoot = fileURLToPath(new URL('..', import.meta.url));

test('loadSkeletonModule 加载 warehouse 骨架模块并暴露两个核心导出', async () => {
  const preset = await loadPreset(appRoot, 'warehouse-mysql84');
  const module = await loadSkeletonModule(preset);
  assert.equal(typeof module.injectSkeleton, 'function');
  assert.equal(typeof module.validateGeneratedStructure, 'function');
  assert.ok(module.SKELETON_FILES && typeof module.SKELETON_FILES === 'object');
});

test('动态加载的 injectSkeleton 与静态导入行为一致', async () => {
  const preset = await loadPreset(appRoot, 'warehouse-mysql84');
  const dynamic = await loadSkeletonModule(preset);
  const { injectSkeleton } = await import('../src/skeleton.js');
  const files = [{ path: 'README.md', content: '# Demo' }];
  const a = dynamic.injectSkeleton(files);
  const b = injectSkeleton(files);
  assert.deepEqual(a, b);
});

test('动态加载的 validateGeneratedStructure 与静态导入行为一致', async () => {
  const preset = await loadPreset(appRoot, 'warehouse-mysql84');
  const dynamic = await loadSkeletonModule(preset);
  const { validateGeneratedStructure } = await import('../src/skeleton.js');
  const files = [
    { path: 'README.md', content: '# Demo' },
    { path: '.env.example', content: 'DB_PASSWORD=change-me' }
  ];
  assert.deepEqual(dynamic.validateGeneratedStructure(files), validateGeneratedStructure(files));
});

test('骨架模块缺少导出契约时报错', async () => {
  const tempDir = path.join(appRoot, 'presets', '__p3_tmp__');
  const modulePath = path.join(tempDir, 'bad-skeleton.mjs');
  await fs.mkdir(tempDir, { recursive: true });
  await fs.writeFile(modulePath, 'export const somethingElse = 1;\n', 'utf8');
  try {
    await assert.rejects(
      () => loadSkeletonModule({ skeletonModulePath: modulePath }),
      /缺少 injectSkeleton 或 validateGeneratedStructure 导出/
    );
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
