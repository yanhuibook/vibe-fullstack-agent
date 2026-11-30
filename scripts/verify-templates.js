import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTemplates, renderTemplates } from '../src/render.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUPPORTED = new Set(['api', 'model', 'validate', 'controller', 'service', 'view', 'route']);
const moduleName = process.argv[2];

if (!SUPPORTED.has(moduleName)) {
  console.error(`用法：node scripts/verify-templates.js <${[...SUPPORTED].join('|')}>`);
  process.exit(2);
}

const templateDir = path.join(ROOT, 'src/templates', moduleName);
const profile = JSON.parse(await fs.readFile(path.join(templateDir, 'profile.json'), 'utf8'));
const templates = await loadTemplates(templateDir);

if (templates.length === 0) {
  throw new Error(`${moduleName} 模块没有 .tpl 文件`);
}
const templateMap = new Map(templates.map((template) => [template.path, template]));

function varsFor(config) {
  if (config.vars) return config.vars;
  if (config.endpoints) {
    return { endpoints: config.endpoints.join('\r\n\r\n') + '\r\n' };
  }
  throw new Error('profile 条目缺少 vars 或 endpoints');
}

let ok = 0;
const failures = [];
const entries = Object.entries(profile.files);

for (const [fileName, config] of entries) {
  const templateName = config.template ?? templates[0].path;
  const template = templateMap.get(templateName);
  if (!template) {
    failures.push(`${fileName}: 未找到模板 ${templateName}`);
    continue;
  }
  const { files, unused } = renderTemplates([template], varsFor(config), {
    lineEnding: profile.lineEnding
  });
  if (unused.length > 0) {
    failures.push(`${fileName}: 未使用变量 ${unused.join(', ')}`);
    continue;
  }

  const actual = path.resolve(ROOT, '..', 'yun_cang', profile.targetDir, fileName);
  const expected = await fs.readFile(actual);
  const rendered = Buffer.from(files[0].content, 'utf8');
  if (rendered.equals(expected)) {
    ok += 1;
  } else {
    failures.push(`${fileName}: 渲染产物与参考文件不一致`);
  }
}

console.log(`模板 ${moduleName}：${ok}/${entries.length} 一致`);
if (failures.length > 0) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
