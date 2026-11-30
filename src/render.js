import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * P2 目录模板引擎：只做 {{var}} 变量替换，不做条件/循环。
 * 占位符采用无空格写法，避免误伤 Vue 模板中的 {{ error }} 插值。
 */
function placeholders(content) {
  return [...content.matchAll(/\{\{([A-Za-z_$][\w$]*)\}\}/g)].map((match) => match[1]);
}

/** 返回渲染后仍残留的 {{var}} 占位符原文。 */
export function findUnresolvedPlaceholders(content) {
  return [...content.matchAll(/\{\{[A-Za-z_$][\w$]*\}\}/g)].map((match) => match[0]);
}

async function walk(root, current) {
  const entries = await readdir(current, { withFileTypes: true });
  const templates = [];

  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const full = path.join(current, entry.name);
    if (entry.isDirectory()) {
      templates.push(...(await walk(root, full)));
    } else if (entry.isFile() && entry.name.endsWith('.tpl')) {
      templates.push({
        path: path.relative(root, full).split(path.sep).join('/'),
        content: await readFile(full, 'utf8')
      });
    }
  }
  return templates;
}

/**
 * 读取目录下的 .tpl 文件（递归），path 为相对 dir 的 POSIX 风格路径。
 * @param {string} dir
 * @returns {Promise<Array<{path: string, content: string}>>}
 */
export async function loadTemplates(dir) {
  return walk(dir, dir);
}

/**
 * 渲染模板。缺变量或变量值再次带入占位符都会抛错；未使用的变量通过 unused 报告。
 * options.lineEnding 可统一产物换行（模板文件在 Windows 上可能被写成 CRLF）。
 * @param {Array<{path: string, content: string}>} templates
 * @param {Record<string, string>} vars
 * @param {{lineEnding?: string}} [options]
 * @returns {{files: Array<{path: string, content: string}>, unused: string[]}}
 */
export function renderTemplates(templates, vars, options = {}) {
  const files = [];
  const unused = new Set(Object.keys(vars));

  for (const template of templates) {
    let content = template.content;
    for (const name of placeholders(template.content)) {
      if (!Object.prototype.hasOwnProperty.call(vars, name)) {
        throw new Error(`模板 ${template.path} 缺少变量 {{${name}}}`);
      }
      const value = vars[name];
      if (typeof value !== 'string') {
        throw new Error(`模板 ${template.path} 的变量 {{${name}}} 必须是字符串，实际为 ${typeof value}`);
      }
      content = content.replace(new RegExp(`\\{\\{${name}\\}\\}`, 'g'), () => value);
      unused.delete(name);
    }

    if (options.lineEnding) {
      content = content.replace(/\r\n|\r|\n/g, options.lineEnding);
    }

    const residue = findUnresolvedPlaceholders(content);
    if (residue.length > 0) {
      throw new Error(`模板 ${template.path} 渲染后仍有未解析占位符：${residue.join(', ')}`);
    }
    files.push({ path: template.path, content });
  }

  return { files, unused: [...unused] };
}
