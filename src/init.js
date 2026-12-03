import fs from 'node:fs/promises';
import path from 'node:path';
import { requestPlan } from './provider.js';
import { formatUsageReport } from './usage.js';
import { injectSkeleton as defaultInjectSkeleton, validateGeneratedStructure as defaultValidateGeneratedStructure } from './skeleton.js';
import { loadSkeletonModule } from './preset-loader.js';
import { loadTemplates, renderTemplates } from './render.js';
import { runCrossFileChecks } from './cross-file-checks.js';

const MAX_FILES = 200;
const MAX_FILE_BYTES = 80_000;
const MAX_TOTAL_BYTES = 200_000_000;
const ALLOWED_EXTS = new Set(['.php', '.json', '.js', '.mjs', '.cjs', '.vue', '.css', '.scss', '.html', '.md', '.sql', '.xml', '.yml', '.yaml', '.txt', '.svg']);
const ALLOWED_BASENAMES = new Set(['.gitignore', '.env.example', '.htaccess', '.gitkeep', 'think']);
const BLOCKED_PARTS = new Set(['.git', 'node_modules', 'vendor', 'dist', 'build', 'coverage']);

function parseJson(raw) {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('模型没有返回可解析的 JSON。');
  const value = JSON.parse(text.slice(start, end + 1));
  if (!value || typeof value !== 'object') throw new Error('模型 JSON 格式不正确。');
  return value;
}

export function validateGeneratedFiles(files) {
  if (!Array.isArray(files) || files.length === 0 || files.length > MAX_FILES) {
    throw new Error(`生成文件数量必须在 1 到 ${MAX_FILES} 之间。`);
  }
  const seen = new Set();
  let totalBytes = 0;
  const normalized = files.map((file) => {
    if (!file || typeof file.path !== 'string' || typeof file.content !== 'string') throw new Error('每个文件必须包含 path 和 content 字符串。');
    const rel = file.path.replaceAll('\\', '/').trim();
    if (!rel || rel.startsWith('/') || /^[A-Za-z]:/.test(rel) || rel.split('/').some((part) => !part || part === '.' || part === '..')) {
      throw new Error(`生成文件路径不安全：${file.path}`);
    }
    const parts = rel.split('/');
    const inAdminDist = rel === 'public/admin/dist' || rel.startsWith('public/admin/dist/');
    if (parts.some((part) => {
      if (part.startsWith('.env') && rel !== '.env.example') return true;
      if (part === 'dist' && inAdminDist) return false;
      return BLOCKED_PARTS.has(part);
    })) {
      throw new Error(`禁止生成该路径：${rel}`);
    }
    const base = parts.at(-1);
    const ext = path.extname(base).toLowerCase();
    if (!ALLOWED_BASENAMES.has(base) && !ALLOWED_EXTS.has(ext)) throw new Error(`不支持的文件类型：${rel}`);
    if (base.endsWith('.lock') || /(^|\/)\.env($|\.)/.test(rel) && rel !== '.env.example') throw new Error(`禁止生成敏感或锁定文件：${rel}`);
    if (seen.has(rel)) throw new Error(`重复文件路径：${rel}`);
    seen.add(rel);
    const size = Buffer.byteLength(file.content, 'utf8');
    if (size > MAX_FILE_BYTES) throw new Error(`单个文件过大：${rel}`);
    totalBytes += size;
    return { path: rel, content: file.content };
  });
  if (totalBytes > MAX_TOTAL_BYTES) throw new Error('生成内容超过安全大小限制。');
  if (!normalized.some((file) => file.path === 'README.md')) throw new Error('生成结果缺少 README.md。');
  if (!normalized.some((file) => file.path === '.env.example')) throw new Error('生成结果缺少仅含占位符的 .env.example。');
  return normalized;
}

const TEMPLATE_MODULES = ['api', 'model', 'validate', 'controller', 'service', 'view', 'route'];

/**
 * 把 <templatesDir>/<module>/ 下的模板渲染成文件，并以模板为准覆盖模型产出。
 * 未传 templatesDir 时回退到 appRoot/src/templates（兼容旧调用与现有测试）。
 * @param {Array<{path: string, content: string}>} files
 * @param {string} appRoot
 * @param {string} [templatesDir]
 */
export async function injectTemplates(files, appRoot, templatesDir) {
  const templatesRoot = templatesDir ?? path.join(appRoot, 'src/templates');
  const byPath = new Map(files.map((file) => [file.path, file]));
  const injected = [];
  const overwritten = [];

  for (const module of TEMPLATE_MODULES) {
    const dir = path.join(templatesRoot, module);
    let profileText;
    try {
      profileText = await fs.readFile(path.join(dir, 'profile.json'), 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
    const profile = JSON.parse(profileText);
    const templates = await loadTemplates(dir);
    const templateMap = new Map(templates.map((template) => [template.path, template]));

    for (const [fileName, config] of Object.entries(profile.files)) {
      const templateName = config.template ?? templates[0]?.path;
      const template = templateMap.get(templateName);
      if (!template) throw new Error(`模板 ${module}/${templateName} 不存在（目标 ${fileName}）`);

      let vars = config.vars;
      if (!vars && config.endpoints) {
        vars = { endpoints: config.endpoints.join('\r\n\r\n') + '\r\n' };
      }
      if (!vars) throw new Error(`模板条目 ${module}/${fileName} 缺少 vars 或 endpoints`);

      const { files: rendered, unused } = renderTemplates([template], vars, {
        lineEnding: profile.lineEnding
      });
      if (unused.length > 0) throw new Error(`模板 ${module}/${fileName} 存在未使用变量：${unused.join(', ')}`);

      const rel = `${profile.targetDir.replace(/\/$/, '')}/${fileName}`.replace(/^\//, '');
      const existing = byPath.get(rel);
      if (!existing) injected.push(rel);
      else if (existing.content !== rendered[0].content) overwritten.push(rel);
      byPath.set(rel, { path: rel, content: rendered[0].content });
    }
  }

  const merged = [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
  return { files: merged, injected, overwritten };
}

export async function inspectTarget(targetInput) {
  if (!targetInput) throw new Error('请在 --init 后提供新项目目录。');
  const target = path.resolve(targetInput);
  const parent = path.dirname(target);
  const parentReal = await fs.realpath(parent).catch(() => null);
  if (!parentReal) throw new Error('目标目录的父目录必须已存在。');
  let stat;
  try { stat = await fs.lstat(target); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (stat) {
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('目标必须是普通目录，不能是符号链接或文件。');
    const existing = await fs.readdir(target);
    if (existing.length) throw new Error('目标目录非空；为避免覆盖，原型只接受新目录或空目录。');
  }
  return { target, exists: Boolean(stat) };
}

export async function generateProject({ targetInput, profile, profilePath, preset, modelConfig, rl, appRoot }) {
  const { target, exists } = await inspectTarget(targetInput);
  const [systemPrompt, profileText] = await Promise.all([
    fs.readFile(preset?.initPromptPath ?? path.join(appRoot, 'init-prompt.md'), 'utf8'),
    fs.readFile(profilePath, 'utf8')
  ]);
  const projectName = path.basename(target);
  const userPrompt = `Create a new project named ${projectName}.\n\nConfirmed project specification:\n${profileText}\n\nDo not add credentials from chat. Return JSON only.`;
  const projectNameLabel = profile?.project_template?.name ?? preset?.name ?? '含真实聚合统计的 ThinkPHP 公开首页 + 带登录的 Vue 管理后台 + 商品分类下拉 + MySQL 8.4 商品库存平台';
  console.log(`\n新项目目录：${target}`);
  console.log(`生成范围：${projectNameLabel}`);
  console.log('数据库凭据不会传给模型；不会连接数据库或运行命令。');
  console.log('\n正在生成文件清单和项目文件……');

  const completion = await requestPlan({ ...modelConfig, systemPrompt, userPrompt });
  console.log('\n=== 本次模型用量与费用估算 ===\n' + formatUsageReport({ ...completion, maxOutputTokens: modelConfig.maxOutputTokens }));
  const parsed = parseJson(completion.content);
  const modelFiles = validateGeneratedFiles(parsed.files);

  // 模板渲染产物与固定骨架都无条件覆盖模型产出：结构部分不能交给模型自由发挥。
  const skeletonModule = preset ? await loadSkeletonModule(preset) : null;
  const injectSkeleton = skeletonModule?.injectSkeleton ?? defaultInjectSkeleton;
  const validateGeneratedStructure = skeletonModule?.validateGeneratedStructure ?? defaultValidateGeneratedStructure;
  const templated = await injectTemplates(modelFiles, appRoot, preset?.templatesDir);
  const { files, injected, overwritten, removed } = injectSkeleton(templated.files);
  const problems = [
    ...validateGeneratedStructure(files),
    ...runCrossFileChecks(files, skeletonModule?.crossFileChecks)
  ];

  const manualSteps = Array.isArray(parsed.manual_steps) ? parsed.manual_steps.map(String) : [];
  console.log(`\n=== 方案 ===\n${String(parsed.summary ?? '商品与库存管理平台')}`);

  if (templated.injected.length || templated.overwritten.length) {
    console.log('\n=== 模板渲染注入 ===');
    if (templated.injected.length) console.log(`补齐：${templated.injected.join('、')}`);
    if (templated.overwritten.length) console.log(`以模板为准覆盖：${templated.overwritten.join('、')}`);
  }

  if (injected.length || overwritten.length) {
    console.log('\n=== 固定骨架注入 ===');
    if (injected.length) console.log(`补齐：${injected.join('、')}`);
    if (overwritten.length) console.log(`以骨架为准覆盖：${overwritten.join('、')}`);
  }
  if (removed.length) console.log(`\n=== 剔除模型多余产出 ===\n- ${removed.join('、')}`);

  if (problems.length) {
    console.log('\n=== 生成结果未通过结构校验 / 跨文件自检 ===');
    for (const problem of problems) console.log(`- ${problem}`);
    console.log('\n已中止，目标目录未写入任何文件。请调整规格或更换模型后重试。');
    return;
  }
  console.log('\n结构校验与跨文件自检通过（骨架完整、路由与会话接线、env/schema/service/view/composer/README 同族文件对齐）。');

  console.log('\n=== 将创建的文件 ===');
  for (const file of files) console.log(`- ${file.path}`);
  if (manualSteps.length) {
    console.log('\n=== 模型建议的后续步骤（不会执行）===');
    for (const step of manualSteps) console.log(`- ${step}`);
  }
  console.log('\n检查文件清单后，输入大写 CREATE 才会在目标目录写入新文件；其他输入均取消。');
  if ((await rl.question('> ')).trim() !== 'CREATE') {
    console.log('已取消；没有写入项目文件。');
    return;
  }

  if (!exists) await fs.mkdir(target, { recursive: false });
  for (const file of files) {
    const fullPath = path.resolve(target, file.path);
    const relative = path.relative(target, fullPath);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error(`写入路径超出项目目录：${file.path}`);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, file.content, { encoding: 'utf8', flag: 'wx' });
  }
  console.log(`\n已创建 ${files.length} 个文件：${target}`);
  console.log('下一步请在 VS Code 检查 README 和 diff；按 README 指引手动安装依赖、设置本地 .env，再连接数据库。');
}
