/**
 * 企业官网 preset 的骨架模块（最小验证版）。
 *
 * 复用云仓骨架的框架配置与公共层（SKELETON_FILES / injectSkeleton 已导出），
 * 只定义企业官网自己的结构校验——去掉库存、RBAC、低库存邮件等云仓专属规则，
 * 保留框架、会话、路由、后台构建、表前缀等通用约定。
 */
import { SKELETON_FILES, injectSkeleton } from './skeleton.js';

export { SKELETON_FILES, injectSkeleton };

const REQUIRED_FILES = [
  'think',
  'public/index.php',
  'route/app.php',
  'app/middleware.php',
  'resources/admin/index.html',
  'resources/admin/vite.config.js',
  'resources/admin/package.json'
];

/** 企业官网公开页只展示已发布新闻，不暴露草稿/后台数据。 */
function checkPublicNews(files, problems) {
  for (const file of files) {
    if (!file.path.startsWith('view/')) continue;
    if (/\bdraft\b/i.test(file.content) && /news/i.test(file.content)) {
      problems.push(`${file.path} 公开模板出现草稿(draft)关键词；公开页只展示 published 新闻`);
    }
  }
}

export function validateGeneratedStructure(files) {
  const problems = [];
  const byPath = new Map(files.map((file) => [file.path, file.content]));

  for (const required of REQUIRED_FILES) {
    if (!byPath.has(required)) problems.push(`缺少必需文件：${required}`);
  }

  // 后台源码不得进入 Web 根
  for (const file of files) {
    if (file.path.startsWith('public/') && !/^public\/(index\.php|router\.php|\.htaccess|robots\.txt|favicon\.(ico|svg)|admin\/dist\/|static\/)/.test(file.path)) {
      problems.push(`后台源码不应放在 public/ 内：${file.path}`);
    }
  }

  // 路由：数组可调用式 + 登录路由在鉴权组之外
  const routeText = byPath.get('route/app.php');
  if (routeText) {
    if (/Route::\w+\(\s*'[^']*'\s*,\s*'[A-Za-z_\\][^']*\/[^']*'\s*[,)]/.test(routeText)) {
      problems.push('route/app.php 使用了字符串控制器路由；改用 [Controller::class, \'method\']');
    }
    const loginIndex = routeText.indexOf('api/admin/login');
    const groupIndex = routeText.indexOf("Route::group('api/admin'");
    if (loginIndex < 0) problems.push('route/app.php 未注册 api/admin/login 路由');
    else if (groupIndex >= 0 && loginIndex > groupIndex) problems.push('登录路由出现在 api/admin 鉴权组之后');
    if (groupIndex >= 0 && !/->middleware\(/.test(routeText)) problems.push('api/admin 分组缺少鉴权中间件');
    if (groupIndex >= 0 && !/->completeMatch\(/.test(routeText)) problems.push('api/admin 分组缺少 ->completeMatch()');
  }

  // 会话中间件
  const middlewareText = byPath.get('app/middleware.php');
  if (middlewareText && !middlewareText.includes('SessionInit')) {
    problems.push('app/middleware.php 未注册 SessionInit');
  }

  // 表前缀约定（企业官网沿用 yc_）
  const dbConfig = byPath.get('config/database.php');
  if (!dbConfig) problems.push('缺少 config/database.php');
  else if (!/['"]prefix['"]\s*=>\s*['"]yc_['"]/.test(dbConfig)) {
    problems.push("config/database.php 的 prefix 必须为 'yc_'");
  }

  // 后台构建配置
  const adminHtml = byPath.get('resources/admin/index.html');
  if (adminHtml) {
    const entry = [...adminHtml.matchAll(/<script[^>]*\bsrc\s*=\s*"([^"]*)"/g)]
      .map((match) => match[1]).find((src) => src.includes('main.js'));
    if (!entry) problems.push('resources/admin/index.html 缺少入口脚本 src');
    else if (!entry.startsWith('.')) problems.push('后台入口脚本必须是相对路径');
  }

  const viteConfig = byPath.get('resources/admin/vite.config.js');
  if (viteConfig) {
    if (!viteConfig.includes('/admin/dist/')) problems.push("vite base 必须是 '/admin/dist/'");
    if (!viteConfig.includes('public/admin/dist')) problems.push('vite outDir 必须指向 public/admin/dist');
  }

  // 通用代码约定
  for (const file of files) {
    if (/^\s*\$request->session\([^;]*\);\s*$/m.test(file.content)) {
      problems.push(`${file.path} 把 $request->session() 当写入使用`);
    }
    if (/^app\//.test(file.path)) {
      const hits = file.content.match(/(?<![\\\w])think\\[\w\\]+::/g);
      if (hits) problems.push(`${file.path} 的 ${hits[0]} 缺少前导反斜杠`);
    }
    if (/^app\/command\//.test(file.path) && /\$this->ask\(/.test(file.content)) {
      problems.push(`${file.path} 调用了不存在的 $this->ask()`);
    }
    const hit = file.content.match(/\{\{[A-Za-z_$][\w$]*\}\}/);
    if (hit) problems.push(`${file.path} 存在未渲染的模板占位符 ${hit[0]}`);
  }

  checkPublicNews(files, problems);

  return problems;
}
