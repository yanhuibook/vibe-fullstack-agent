#!/usr/bin/env node
/**
 * 前端契约静态校验：扫描项目源码是否违反 FRONTEND-CONTRACT.md。
 *
 * 用法：
 *   node scripts/validate-contract.js <admin-src-dir>
 *   例：node scripts/validate-contract.js D:/software/yun_cang/resources/admin/src
 *
 * 退出码：0 = 通过；1 = 发现违规；2 = 用法错误/目录不存在。
 * 零依赖，只读，不修改任何文件。
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.argv[2];
if (!root) {
  console.error('用法：node scripts/validate-contract.js <admin-src-dir>');
  process.exit(2);
}

let stat;
try {
  stat = await fs.stat(root);
} catch {
  console.error(`目录不存在：${root}`);
  process.exit(2);
}
if (!stat.isDirectory()) {
  console.error(`不是目录：${root}`);
  process.exit(2);
}

async function walk(dir, out = []) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', 'dist', '.git'].includes(entry.name)) await walk(full, out);
    } else if (/\.(vue|js|ts|jsx|tsx|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const files = await walk(root);
const problems = [];
const rel = (file) => path.relative(root, file).replaceAll('\\', '/');
const read = async (file) => ({ file, text: await fs.readFile(file, 'utf8') });

const sources = await Promise.all(files.map(read));
const has = (name) => sources.find((s) => rel(s.file) === name);

// ── C1 公共文件必须存在 ────────────────────────────────────────
for (const required of [
  'utils/request.js',
  'composables/useTable.js',
  'components/PaginationBar.vue',
  'styles/tokens.css'
]) {
  if (!has(required)) problems.push(`C1 缺少公共层文件：${required}`);
}

// ── C2 禁止裸 httpRequest ──────────────────────────────────────
for (const { file, text } of sources) {
  if (/import\s*\{[^}]*\bhttpRequest\b[^}]*\}\s*from\s*['"]@es-plus\/vue3['"]/.test(text)) {
    problems.push(`C2 ${rel(file)} 直接 import 裸 httpRequest（绕过 request.js 的 CSRF）；只用 main.js 注入的全局适配器`);
  }
  if (/import\s*\{[^}]*\bhttpRequest\b[^}]*\}\s*from\s*['"]@es-plus\/core['"]/.test(text)) {
    problems.push(`C2 ${rel(file)} 直接 import @es-plus/core 的 httpRequest`);
  }
}

// ── C3 分页参数命名统一 ────────────────────────────────────────
for (const { file, text } of sources) {
  const name = rel(file);
  if (!name.startsWith('views/') && !name.startsWith('api/')) continue;
  const hits = text.match(/\bpageIndex\b|\bper_page\b|\blimit\s*:/g);
  if (hits) {
    problems.push(`C3 ${name} 出现非契约分页参数：${[...new Set(hits)].join(', ')}；请求里只能用 page / page_size`);
  }
}

// ── C4 禁止页面自行解包列表 ────────────────────────────────────
for (const { file, text } of sources) {
  const name = rel(file);
  if (!name.startsWith('views/')) continue;
  if (/res\.data\?\.list|res\.data\.list/.test(text)) {
    problems.push(`C4 ${name} 页面自行解包 res.data.list；请用 useTable`);
  }
}

// ── C5 禁止散落 inline width（只扫含 HTML 模板的文件）────────────
for (const { file, text } of sources) {
  if (!/\.(vue|jsx|tsx)$/.test(file)) continue;
  const hits = text.match(/style\s*=\s*["'][^"']*\bwidth\s*:/gi);
  if (hits) {
    problems.push(`C5 ${rel(file)} 出现 inline style width（${hits.length} 处）；请用 class="ctrl" 令牌`);
  }
}

// ── C6 useTable 必须把 pageSize 发给后端 ────────────────────────
const useTable = has('composables/useTable.js');
if (useTable) {
  if (!/page_size\s*:/.test(useTable.text)) {
    problems.push('C6 useTable.js 未把 page_size 发给后端（契约 §2.3）；PaginationBar 显示与后端实际分页可能不一致');
  }
}

// ── C7 es-plus 桥接点唯一（所有项目强制引入）─────────────────────
const main = has('main.js');
if (!main) {
  problems.push('C7 缺少 main.js，无法注册 EsPlus 全局 httpRequest');
} else {
  if (!/import\s+EsPlus\s+from\s+['"]@es-plus\/vue3['"]/.test(main.text)) {
    problems.push('C7 main.js 未 import EsPlus from @es-plus/vue3');
  }
  if (!/app\.use\(\s*EsPlus\s*,/.test(main.text)) {
    problems.push('C7 main.js 未通过 app.use(EsPlus, ...) 注入全局 httpRequest');
  }
  const injected = /app\.use\(\s*EsPlus\s*,\s*\{[^}]*httpRequest\s*:/s.test(main.text);
  if (!injected) problems.push('C7 main.js 的 EsPlus 注入未包含 httpRequest；es-plus 请求会缺 CSRF');
}

// ── C8 Element Plus 中文 locale 唯一入口 ────────────────────────
if (main) {
  if (!/import\s+zhCn\s+from\s+['"]element-plus\/es\/locale\/lang\/zh-cn['"]/.test(main.text)) {
    problems.push('C8 main.js 未导入 Element Plus 中文 locale（契约 §5.1）');
  }
  if (!/app\.use\(\s*ElementPlus\s*,\s*\{[^}]*locale\s*:\s*zhCn\s*\}/s.test(main.text)) {
    problems.push('C8 main.js 未通过 app.use(ElementPlus, { locale: zhCn }) 注入中文 locale（契约 §5.1）');
  }
  for (const { file, text } of sources) {
    if (/<el-config-provider\b/i.test(text)) {
      problems.push(`C8 ${rel(file)} 出现 el-config-provider 第二套 locale；唯一入口是 main.js（契约 §5.1）`);
    }
  }
}

// ── C9 搜索栏统一基线（契约 §3.3 / 纪律 §4.14）────────────────────
for (const { file, text } of sources) {
  const name = rel(file);
  if (!name.startsWith('views/') || !/\.vue$/.test(name)) continue;
  if (!text.includes('<template #search>')) continue;
  const block = text.split('<template #search>')[1].split('</template>')[0];
  if (!/>查询<\/el-button>|>搜索<\/el-button>/.test(block)) continue;
  if (!/<el-form\s+inline\b/.test(block)) {
    problems.push(`C9 ${name} 搜索栏缺少 el-form inline；项间距必须由 tokens.css 的 .page-search .el-form-item 提供`);
  }
  const outside = block.replace(/<el-form-item\b[^>]*>[\s\S]*?<\/el-form-item>/g, '');
  if (/<el-(input|select|button|date-picker)\b/.test(outside)) {
    problems.push(`C9 ${name} 搜索栏控件裸放在 #search 插槽内；每个控件必须单独包在 el-form-item 内`);
  }
  if (!/<el-button\s+type="primary"[^>]*>(查询|搜索)<\/el-button>/.test(block)) {
    problems.push(`C9 ${name} 查询/搜索按钮不是蓝色 primary；所有栏目统一 type="primary"（重置按钮除外）`);
  }
}

// ── C10 用户中心与自助改密（契约 §5.2 / §8.5 / 纪律 §4.15）─────────
// 仅当项目声明了自助改密接口时检查，避免误伤没有该能力的存量 preset。
const authApiSource = sources.find(({ file }) => rel(file) === 'api/auth.api.js');
if (authApiSource && /changePassword/.test(authApiSource.text)) {
  const profileSource = sources.find(({ file }) => rel(file) === 'views/profile/index.vue');
  if (!profileSource) {
    problems.push('C10 已声明 changePassword 但缺少 views/profile/index.vue 用户中心页面');
  } else {
    const text = profileSource.text;
    if (!text.includes('<PageContainer') || !/<el-form\b/.test(text) || !text.includes('form-narrow') || !text.includes('class="ctrl"')) {
      problems.push('C10 用户中心必须走 PageContainer + el-form + form-narrow + ctrl（契约 §4/§8.1）');
    }
    if (!text.includes('changePassword') || /fetch\(/.test(text)) {
      problems.push('C10 用户中心提交必须走 auth.api.js 的 changePassword，禁止裸 fetch');
    }
    if (/<h2\b/.test(text)) {
      problems.push('C10 用户中心标题由路由 meta.title 提供，页面内禁止自写 <h2>');
    }
  }
}

// ── 输出 ────────────────────────────────────────────────────────
console.log(`契约扫描：${files.length} 个源文件（${root}）`);
if (problems.length === 0) {
  console.log('✅ 契约校验通过');
  process.exit(0);
}
console.log(`❌ 发现 ${problems.length} 处契约违规：`);
for (const p of problems) console.log(`- ${p}`);
process.exit(1);
