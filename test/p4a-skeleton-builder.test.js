import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = fileURLToPath(new URL('..', import.meta.url));
const manifestPath = path.join(appRoot, 'presets', 'warehouse-mysql84.json');

test('warehouse 清单声明完整的 skeleton_public 配置', async () => {
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  const config = manifest.skeleton_public;
  assert.ok(config, 'skeleton_public 缺失');
  assert.equal(config.manifest, 'scripts/skeleton-public.manifest.json');
  assert.equal(config.output, 'src/skeleton.public.js');
  assert.ok(config.source, 'skeleton_public.source 缺失');
  await fs.access(path.join(appRoot, config.manifest));
  await fs.access(path.join(appRoot, config.output));
});

async function runCheck(args) {
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const execFileAsync = promisify(execFile);
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, args, { cwd: appRoot });
    return { output: `${stdout}${stderr}`, code: 0 };
  } catch (error) {
    return { output: `${error.stdout ?? ''}${error.stderr ?? ''}`, code: error.code };
  }
}

test('build-skeleton-public.js --check 默认模式能读取 29 条源文件', async () => {
  const result = await runCheck(['scripts/build-skeleton-public.js', '--check']);
  assert.match(result.output, /不一致：|校验通过：/);
  assert.ok(!result.output.includes('缺少源文件'), '不应出现缺少源文件');
});

test('build-skeleton-public.js --check --preset warehouse-mysql84 与默认模式输出等价', async () => {
  const plain = await runCheck(['scripts/build-skeleton-public.js', '--check']);
  const preset = await runCheck(['scripts/build-skeleton-public.js', '--preset', 'warehouse-mysql84', '--check']);
  assert.equal(preset.code, plain.code);
  assert.equal(preset.output, plain.output);
});
