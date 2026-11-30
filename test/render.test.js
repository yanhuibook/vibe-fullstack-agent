import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { findUnresolvedPlaceholders, loadTemplates, renderTemplates } from '../src/render.js';

test('正常渲染：变量被替换且保留原始换行', () => {
  const templates = [{ path: 'api.tpl', content: "import { request } from '../utils/request';\r\n\r\n{{endpoints}}" }];
  const { files, unused } = renderTemplates(templates, { endpoints: 'export function me() {}\r\n' });

  assert.equal(files[0].content, "import { request } from '../utils/request';\r\n\r\nexport function me() {}\r\n");
  assert.deepEqual(unused, []);
});

test('多变量模板与统一换行', () => {
  const templates = [{ path: 'model.tpl', content: 'A {{x}}\nB {{y}}\r\n' }];
  const { files, unused } = renderTemplates(templates, { x: '1', y: '2' }, { lineEnding: '\n' });

  assert.equal(files[0].content, 'A 1\nB 2\n');
  assert.deepEqual(unused, []);
});

test('缺少变量必须抛错', () => {
  assert.throws(
    () => renderTemplates([{ path: 'api.tpl', content: '{{endpoints}}' }], {}),
    /api\.tpl 缺少变量 \{\{endpoints\}\}/
  );
});

test('变量值再次带入占位符被视为残留并抛错', () => {
  assert.throws(
    () => renderTemplates([{ path: 'api.tpl', content: '{{endpoints}}' }], { endpoints: '{{leak}}' }),
    /仍有未解析占位符：\{\{leak\}\}/
  );
  assert.deepEqual(findUnresolvedPlaceholders('{{leak}}'), ['{{leak}}']);
});

test('未使用的变量被报告', () => {
  const { unused } = renderTemplates([{ path: 'api.tpl', content: '{{endpoints}}' }], {
    endpoints: '',
    stale: 'profile drift'
  });
  assert.deepEqual(unused, ['stale']);
});

test('loadTemplates 递归读取 .tpl 并保留相对路径', async () => {
  const dir = fileURLToPath(new URL('../src/templates/api', import.meta.url));
  const templates = await loadTemplates(path.dirname(dir));
  const api = templates.find((template) => template.path === 'api/api.tpl');

  assert.ok(api, '未读到 api/api.tpl');
  assert.match(api.content, /\{\{endpoints\}\}/);
});
