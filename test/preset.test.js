import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePreset } from '../src/index.js';

test('无 preset 参数时返回默认 warehouse-mysql84', () => {
  assert.equal(resolvePreset(['node', 'src/index.js']), 'warehouse-mysql84');
});

test('识别 --preset <name>', () => {
  assert.equal(resolvePreset(['node', 'src/index.js', '--preset', 'corporate-site']), 'corporate-site');
});

test('识别裸参数 preset <name>', () => {
  assert.equal(resolvePreset(['node', 'src/index.js', 'preset', 'corporate-site']), 'corporate-site');
});

test('--preset 优先于裸 preset', () => {
  const argv = ['node', 'src/index.js', 'preset', 'other-site', '--preset', 'corporate-site'];
  assert.equal(resolvePreset(argv), 'corporate-site');
});

test('拒绝路径穿越等非法名称', () => {
  for (const bad of ['../evil', '../../etc', 'a/b', 'foo bar', '-bad', '.hidden']) {
    assert.throws(() => resolvePreset(['node', 'src/index.js', '--preset', bad]), /非法的项目类型名称/);
  }
});

test('--preset 后缺参数时回退默认值', () => {
  assert.equal(resolvePreset(['node', 'src/index.js', '--preset']), 'warehouse-mysql84');
});
