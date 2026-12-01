#!/usr/bin/env node
/**
 * 从参考项目导入公共层骨架，生成 src/skeleton.public.js。
 *
 * 用法：
 *   node scripts/build-skeleton-public.js
 *   node scripts/build-skeleton-public.js --check
 *   node scripts/build-skeleton-public.js --preset <名称> [--check]
 *
 * 默认走历史硬编码路径（零回归）。带 --preset 时从 presets/<名称>.json 的
 * skeleton_public 段读取 manifest / source / output；SKELETON_SOURCE 仍可覆盖 source。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadPreset } from '../src/preset-loader.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const presetFlagIndex = process.argv.indexOf('--preset');
const presetName = presetFlagIndex >= 0 ? process.argv[presetFlagIndex + 1] : null;
const checkOnly = process.argv.includes('--check');

async function resolvePaths() {
  if (!presetName) {
    return {
      manifestPath: path.join(scriptDir, 'skeleton-public.manifest.json'),
      outputPath: path.join(repoRoot, 'src', 'skeleton.public.js'),
      sourceRoot: path.resolve(process.env.SKELETON_SOURCE || 'D:/software/yun_cang')
    };
  }
  const preset = await loadPreset(repoRoot, presetName);
  const config = JSON.parse(await fs.readFile(path.join(repoRoot, 'presets', `${presetName}.json`), 'utf8')).skeleton_public;
  if (!config?.manifest || !config?.source || !config?.output) {
    throw new Error(`preset ${presetName} 缺少 skeleton_public.manifest/source/output 配置。`);
  }
  const resolveSafe = (value, field) => {
    const rel = value.replaceAll('\\', '/');
    if (path.isAbsolute(rel) || /^[A-Za-z]:/.test(rel)) return path.resolve(rel);
    if (rel.split('/').some((part) => part === '..')) throw new Error(`skeleton_public.${field} 路径不安全：${value}`);
    return path.join(repoRoot, rel);
  };
  return {
    manifestPath: resolveSafe(config.manifest, 'manifest'),
    outputPath: resolveSafe(config.output, 'output'),
    sourceRoot: path.resolve(process.env.SKELETON_SOURCE || config.source)
  };
}

function firstDiffIndex(a, b) {
  const min = Math.min(a.length, b.length);
  for (let i = 0; i < min; i += 1) {
    if (a[i] !== b[i]) return i;
  }
  return a.length === b.length ? -1 : min;
}

async function loadEntries(manifestPath) {
  const raw = await fs.readFile(manifestPath, 'utf8');
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries) || entries.some((entry) => typeof entry !== 'string')) {
    throw new Error(`清单格式错误：${manifestPath}`);
  }
  return entries;
}

async function readSources(entries, sourceRoot) {
  const items = [];
  for (const rel of entries) {
    const absolute = path.resolve(sourceRoot, ...rel.split('/'));
    let buffer;
    try {
      buffer = await fs.readFile(absolute);
    } catch (error) {
      throw new Error(`缺少源文件：${rel}\n  路径：${absolute}\n  原因：${error.message}`);
    }
    items.push({ rel, content: buffer.toString('utf8') });
  }
  return items;
}

function render(items) {
  const lines = [
    '// 由 scripts/build-skeleton-public.js 生成，请勿手工编辑',
    'export const SKELETON_PUBLIC = {',
  ];
  for (const { rel, content } of items) {
    lines.push(`  '${rel}': ${JSON.stringify(content)},`);
  }
  lines.push('};', '');
  return lines.join('\n');
}

function reportMismatch(rel, reason, index, sourceSize, generatedSize) {
  console.error(`不一致：${rel}`);
  console.error(`  原因：${reason}`);
  console.error(`  首个差异字节位置：${index}`);
  console.error(`  源文件字节数：${sourceSize}，生成值字节数：${generatedSize}`);
}

async function verify(items, outputPath) {
  let generated;
  try {
    generated = (await import(pathToFileURL(outputPath).href)).SKELETON_PUBLIC;
  } catch (error) {
    console.error(`无法读取生成结果：${outputPath}`);
    console.error(`  原因：${error.message}`);
    return false;
  }

  if (!generated || typeof generated !== 'object' || Array.isArray(generated)) {
    console.error(`生成结果格式错误：${outputPath}`);
    return false;
  }

  let ok = true;
  const expected = new Map(items.map((item) => [item.rel, item]));

  for (const rel of Object.keys(generated)) {
    if (!expected.has(rel)) {
      reportMismatch(rel, '生成结果多出该条', 0, 0, Buffer.from(String(generated[rel]), 'utf8').length);
      ok = false;
    }
  }

  for (const item of items) {
    if (!Object.prototype.hasOwnProperty.call(generated, item.rel)) {
      reportMismatch(item.rel, '生成结果缺少该条', 0, Buffer.from(item.content, 'utf8').length, 0);
      ok = false;
      continue;
    }
    const value = generated[item.rel];
    if (typeof value !== 'string') {
      reportMismatch(item.rel, '生成结果不是字符串', 0, Buffer.from(item.content, 'utf8').length, 0);
      ok = false;
      continue;
    }
    const sourceBuffer = Buffer.from(item.content, 'utf8');
    const generatedBuffer = Buffer.from(value, 'utf8');
    const index = firstDiffIndex(sourceBuffer, generatedBuffer);
    if (index !== -1) {
      reportMismatch(item.rel, '生成结果与源文件字节不一致', index, sourceBuffer.length, generatedBuffer.length);
      ok = false;
    }
  }

  return ok;
}

async function main() {
  const { manifestPath, outputPath, sourceRoot } = await resolvePaths();
  const entries = await loadEntries(manifestPath);
  const items = await readSources(entries, sourceRoot);

  if (checkOnly) {
    const ok = await verify(items, outputPath);
    if (!ok) process.exitCode = 1;
    else console.log(`校验通过：${items.length} 条，与源文件逐字节一致`);
    return;
  }

  await fs.writeFile(outputPath, render(items), 'utf8');
  console.log(`生成 ${items.length} 条：${outputPath}`);
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
