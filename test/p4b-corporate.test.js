import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPreset, loadSkeletonModule } from '../src/preset-loader.js';
import { injectTemplates } from '../src/init.js';

const appRoot = fileURLToPath(new URL('..', import.meta.url));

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
  const profile = JSON.parse(await fs.readFile(preset.profilePath, 'utf8'));
  assert.deepEqual(profile.modules.admin, ['dashboard', 'news']);
  assert.ok(!profile.data_model.tables.some((t) => /product|stock|categor/i.test(t)));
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
  assert.ok(whProblems.some((p) => /SessionInit|middleware|y c_|yc_|api\/admin\/login/.test(p)), '云仓校验应报缺失项');
  assert.ok(!coProblems.some((p) => /低库存|库存预警|stock/.test(p)), '企业官网校验不应报库存规则');
});

test('企业官网模板目录按 preset 加载 News 模型', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const files = [{ path: 'README.md', content: '# Demo' }];
  const result = await injectTemplates(files, appRoot, preset.templatesDir);
  const news = result.files.find((file) => file.path === 'app/model/News.php');
  assert.ok(news, '应注入 app/model/News.php');
  assert.match(news.content, /class News extends BaseModel/);
  assert.match(news.content, /只查已发布新闻/);
});

test('企业官网提示词不含云仓库存邮件内容', async () => {
  const preset = await loadPreset(appRoot, 'corporate-site');
  const text = await fs.readFile(preset.initPromptPath, 'utf8');
  assert.ok(!/low-stock:email|stock adjustments with a movement history|four real aggregate statistics/i.test(text), '企业官网提示词不应含云仓库存需求');
  assert.match(text, /corporate website/i);
  assert.match(text, /Do not invent stock, inventory/i);
});
