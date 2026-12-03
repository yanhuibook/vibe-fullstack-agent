/**
 * 跨文件契约自检（纯函数，零 fs / 零依赖）。
 *
 * 来源：2026-12-03 企业官网运行期 6 类缺陷复盘。所有缺陷都是「同族文件只改了一侧」：
 * schema ↔ BaseModel/SoftDelete、env ↔ config、controller ↔ view、composer ↔ runtime、README ↔ command。
 *
 * 纪律 §4.9：同一组规则同时供两个入口使用——
 *   1) src/init.js 写盘前拦截（内存文件列表）
 *   2) scripts/validate-project.js 事后体检（磁盘文件列表）
 * 规则选项由 preset 骨架模块导出 crossFileChecks，内核只提供默认值与执行器。
 */

/** 内核默认：不强制软删除列、不声明 Service ↔ 表映射（由 preset 包打开）。 */
export const DEFAULT_CROSS_FILE_CHECKS = Object.freeze({
  requireDeletedAt: false,
  serviceTables: Object.freeze({})
});

export const CROSS_FILE_RULE_NAMES = Object.freeze([
  'env-database-config',
  'schema-softdelete',
  'service-schema-fields',
  'controller-view-path',
  'model-import-alias',
  'composer-dependency',
  'readme-command'
]);

const BUILTIN_COMMANDS = new Set(['run', 'version', 'list', 'help', 'clear', 'cache', 'route:list']);
const NON_COLUMN_KEYS = new Set(['code', 'message', 'data', 'error', 'success', 'result', 'rows', 'total']);

function parseSchemaTables(schemaText) {
  const tables = new Map();
  const createTable = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?([A-Za-z0-9_]+)`?\s*\(([\s\S]*?)\)\s*(?:ENGINE|;)/gi;
  const column = /^\s*`?([A-Za-z_][A-Za-z0-9_]*)`?\s+(?:BIGINT|INT|TINYINT|SMALLINT|VARCHAR|CHAR|TEXT|DATETIME|TIMESTAMP|DECIMAL|DATE|TIME|ENUM|BOOLEAN|JSON)\b/i;
  for (const match of schemaText.matchAll(createTable)) {
    const columns = new Set();
    for (const line of match[2].split(/\r?\n/)) {
      const found = line.match(column);
      if (found) columns.add(found[1]);
    }
    tables.set(match[1], columns);
  }
  return tables;
}

function checkEnvAgainstDatabaseConfig(byPath, problems) {
  const dbConfig = byPath.get('config/database.php');
  const envExample = byPath.get('.env.example');
  if (!dbConfig || !envExample) return;

  const referenced = [...dbConfig.matchAll(/\benv\(\s*['"]([A-Z][A-Z0-9_]*)['"]/g)].map((match) => match[1]);
  if (!referenced.length) return;

  const topLevel = new Set();
  const inSection = new Set();
  let section = false;
  for (const line of envExample.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (/^\[[^\]]+\]$/.test(trimmed)) {
      section = true;
      continue;
    }
    const found = trimmed.match(/^([A-Z][A-Z0-9_]*)\s*=/);
    if (found) (section ? inSection : topLevel).add(found[1]);
  }

  for (const key of new Set(referenced)) {
    if (topLevel.has(key)) continue;
    if (inSection.has(key)) {
      problems.push(`.env.example 把 ${key} 写在段内；config/database.php 用扁平 env('${key}') 读取，段内键不会生效，请移到段头之前`);
    } else {
      problems.push(`.env.example 缺少 config/database.php 引用的变量 ${key}`);
    }
  }
}

function checkSoftDeleteSchema(byPath, options, problems) {
  if (!options.requireDeletedAt) return;
  const baseModel = byPath.get('app/model/BaseModel.php');
  const schema = byPath.get('database/schema.sql');
  if (!baseModel || !schema) return;

  const deleteTime = baseModel.match(/\$deleteTime\s*=\s*'([^']+)'/)?.[1];
  if (!deleteTime || !/\buse\s+SoftDelete\s*;/.test(baseModel)) return;

  const tables = parseSchemaTables(schema);
  for (const [name, columns] of tables) {
    if (!columns.has(deleteTime)) {
      problems.push(`database/schema.sql 表 ${name} 缺少 ${deleteTime} 列，但 app/model/BaseModel.php 全局启用 SoftDelete（$deleteTime='${deleteTime}'）`);
    }
  }
}

function checkServiceFields(byPath, options, problems) {
  const schema = byPath.get('database/schema.sql');
  if (!schema) return;
  const tables = parseSchemaTables(schema);
  const mappings = options.serviceTables && typeof options.serviceTables === 'object' ? options.serviceTables : {};

  for (const [file, table] of Object.entries(mappings)) {
    const text = byPath.get(file);
    if (!text) continue;
    const columns = tables.get(table);
    if (!columns) {
      problems.push(`${file} 声明对应表 ${table}，但 database/schema.sql 中没有该表`);
      continue;
    }
    const used = new Set();
    for (const match of text.matchAll(/\$\w+\s*\[\s*'([a-z][a-z0-9_]*)'\s*\]/g)) used.add(match[1]);
    for (const match of text.matchAll(/\[\s*'([a-z][a-z0-9_]*)'\s*=>/g)) used.add(match[1]);
    for (const key of used) {
      if (NON_COLUMN_KEYS.has(key) || columns.has(key)) continue;
      problems.push(`${file} 使用字段 ${key}，但 database/schema.sql 表 ${table} 没有该列`);
    }
  }
}

function checkControllerViews(byPath, options, problems) {
  const suffix = options.viewSuffix ?? 'html';
  for (const [file, text] of byPath) {
    if (!/^app\/controller\//.test(file) || !/\.php$/.test(file)) continue;
    const templates = new Set();
    for (const match of text.matchAll(/(?:\bview|\bPublicView::fetch)\s*\(\s*'([^']+)'/g)) templates.add(match[1]);
    for (const name of templates) {
      if (!name || name.includes('..') || /^[/\\]/.test(name)) {
        problems.push(`${file} 的模板路径 ${name} 不安全`);
        continue;
      }
      const rel = `view/${name}${name.endsWith(`.${suffix}`) ? '' : `.${suffix}`}`;
      if (!byPath.has(rel)) problems.push(`${file} 引用模板 ${name}，但缺少 ${rel}`);
    }
  }
}

function checkModelImportAlias(byPath, problems) {
  for (const [file, text] of byPath) {
    if (!/^app\/controller\//.test(file) || !/\.php$/.test(file)) continue;
    const className = text.match(/^\s*(?:final\s+)?class\s+([A-Za-z_]\w*)/m)?.[1];
    if (!className) continue;
    for (const match of text.matchAll(/^\s*use\s+app\\model\\([A-Za-z_]\w*)\s*;/gm)) {
      const model = match[1];
      if (model.toLowerCase() === className.toLowerCase()) {
        problems.push(`${file} 的 use app\\model\\${model}; 与 class ${className} 同名，PHP 会抛 Cannot declare class；请改为 as ${model}Model`);
      }
    }
  }
}

function checkComposerDependencies(byPath, problems) {
  const composerText = byPath.get('composer.json');
  if (!composerText) return;
  let composer;
  try {
    composer = JSON.parse(composerText);
  } catch {
    problems.push('composer.json 不是合法 JSON');
    return;
  }
  const requires = composer?.require && typeof composer.require === 'object' ? composer.require : {};
  const users = [];
  for (const [file, text] of byPath) {
    if (!/\.php$/.test(file)) continue;
    if (/\\think\\Template\b/.test(text) || /\buse\s+think\\Template\s*;/.test(text)) users.push(file);
  }
  if (users.length && !requires['topthink/think-template']) {
    problems.push(`${users.join('、')} 使用 think\\Template，但 composer.json 未声明 topthink/think-template`);
  }
}

function checkReadmeCommands(byPath, problems) {
  const readme = byPath.get('README.md');
  if (!readme) return;

  const registered = new Set(BUILTIN_COMMANDS);
  const consoleText = byPath.get('config/console.php');
  if (consoleText) {
    for (const match of consoleText.matchAll(/['"]([a-z][a-z0-9]*(?::[a-z0-9-]+)+)['"]\s*=>/g)) registered.add(match[1]);
  }
  for (const [file, text] of byPath) {
    if (!/^app\/command\//.test(file)) continue;
    for (const match of text.matchAll(/setName\(\s*'([^']+)'/g)) registered.add(match[1]);
  }
  for (const match of readme.matchAll(/php\s+think\s+([a-zA-Z][a-zA-Z0-9:_-]*)/g)) {
    const command = match[1];
    if (!registered.has(command)) {
      problems.push(`README.md 提到 php think ${command}，但该命令未在 config/console.php 或 app/command/ 注册`);
    }
  }
}

/**
 * 执行全部跨文件规则。
 * @param {Array<{path: string, content: string}>} files
 * @param {{requireDeletedAt?: boolean, serviceTables?: Record<string,string>, viewSuffix?: string}} [options]
 * @returns {string[]} 问题列表；空数组表示通过
 */
export function runCrossFileChecks(files, options = {}) {
  if (!Array.isArray(files)) return [];
  const byPath = new Map(
    files
      .filter((file) => file && typeof file.path === 'string' && typeof file.content === 'string')
      .map((file) => [file.path.replaceAll('\\', '/'), file.content])
  );
  const opts = { ...DEFAULT_CROSS_FILE_CHECKS, ...(options && typeof options === 'object' ? options : {}) };
  const problems = [];

  checkEnvAgainstDatabaseConfig(byPath, problems);
  checkSoftDeleteSchema(byPath, opts, problems);
  checkServiceFields(byPath, opts, problems);
  checkControllerViews(byPath, opts, problems);
  checkModelImportAlias(byPath, problems);
  checkComposerDependencies(byPath, problems);
  checkReadmeCommands(byPath, problems);

  return problems;
}
