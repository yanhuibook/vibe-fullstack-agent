import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PRESET_NAME = /^[a-z0-9][a-z0-9-]*$/;

function resolveResource(appRoot, value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`preset 资源 ${field} 必须是非空字符串。`);
  const rel = value.replaceAll('\\', '/').trim();
  if (rel.startsWith('/') || /^[A-Za-z]:/.test(rel) || rel.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new Error(`preset 资源路径不安全：${field} = ${value}`);
  }
  return path.join(appRoot, rel);
}

/**
 * 按 preset 动态加载骨架模块，并校验其导出契约。
 * @param {{skeletonModulePath: string}} preset
 * @returns {Promise<{injectSkeleton: Function, validateGeneratedStructure: Function, SKELETON_FILES: object}>}
 */
export async function loadSkeletonModule(preset) {
  const moduleUrl = pathToFileURL(preset.skeletonModulePath).href;
  const module = await import(moduleUrl);
  if (typeof module.injectSkeleton !== 'function' || typeof module.validateGeneratedStructure !== 'function') {
    throw new Error(`骨架模块 ${preset.skeletonModulePath} 缺少 injectSkeleton 或 validateGeneratedStructure 导出。`);
  }
  return module;
}

/**
 * 按 preset 名称读取清单并解析资源路径。
 * @param {string} appRoot
 * @param {string} name
 * @returns {Promise<{id: string, name: string, profilePath: string, skeletonModulePath: string, templatesDir: string}>}
 */
export async function loadPreset(appRoot, name) {
  if (!PRESET_NAME.test(name ?? '')) throw new Error(`非法的项目类型名称：${name}`);
  const manifestPath = path.join(appRoot, 'presets', `${name}.json`);
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  if (manifest.schema_version !== 1) throw new Error(`preset ${name} 的 schema_version 不受支持：${manifest.schema_version}`);
  if (!manifest.id || !manifest.name) throw new Error(`preset ${name} 缺少 id 或 name。`);
  const resources = manifest.resources ?? {};
  return {
    id: manifest.id,
    name: manifest.name,
    profilePath: resolveResource(appRoot, resources.profile, 'profile'),
    skeletonModulePath: resolveResource(appRoot, resources.skeleton_module, 'skeleton_module'),
    templatesDir: resolveResource(appRoot, resources.templates_dir, 'templates_dir'),
    initPromptPath: resources.init_prompt ? resolveResource(appRoot, resources.init_prompt, 'init_prompt') : null
  };
}
