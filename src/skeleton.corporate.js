/**
 * 企业官网 preset 的骨架模块（完整版）。
 *
 * 复用云仓骨架的框架配置与公共层（injectSkeleton / validateGeneratedStructure），
 * 只定义企业官网自己的包级骨架文件与结构校验——去掉库存、RBAC、低库存邮件等云仓专属规则，
 * 保留框架、会话、路由、后台构建、表前缀等通用约定。
 *
 * 纪律 §4.4：新增项目类型只加包不改 src/ 内核。site.css 在包层注入，不写进 skeleton.js。
 */
import { SKELETON_FILES, injectSkeleton as baseInjectSkeleton } from './skeleton.js';
import {
  CORPORATE_PRODUCT_CATEGORY_SERVICE,
  CORPORATE_PRODUCT_CATEGORY_VALIDATE,
  CORPORATE_PRODUCT_CATEGORY_CONTROLLER,
  CORPORATE_PRODUCT_CATEGORY_MIGRATION,
  CORPORATE_PRODUCT_CATEGORY_TREE_MIGRATION,
  CORPORATE_PRODUCT_CATEGORY_API,
  CORPORATE_PRODUCT_CATEGORY_VIEW
} from './skeleton.product-category.js';

export { SKELETON_FILES };

/** 企业官网 preset 的跨文件自检选项（纪律 §4.9）：软删除列全表必备，SettingService 字段对齐 yc_settings。 */
export const crossFileChecks = {
  requireDeletedAt: true,
  serviceTables: { 'app/service/SettingService.php': 'yc_settings' }
};

/**
 * 公开站统一样式（契约 §5.2）。只声明令牌与布局类，色值由 visual_spec 注入到 :root；
 * 模板只引用类名，禁止逐页 <style>/inline style。借鉴来源见 REFERENCE-corporate-site-STYLE-ANALYSIS.md。
 */
const PUBLIC_SITE_CSS = `:root {
  --public-brand: __PUBLIC_BRAND__;
  --public-text: __PUBLIC_TEXT__;
  --public-text-muted: __PUBLIC_TEXT_MUTED__;
  --public-section-y: __PUBLIC_SECTION_Y__;
  --card-grid-min: __CARD_GRID_MIN__;
  --public-max: 1140px;
  --public-gutter: 1.5rem;
  --public-surface: #fff;
  --public-bg-alt: #f8f9fa;
  --public-border: #e5e7eb;
  --public-radius: 12px;
  --public-shadow: 0 8px 24px rgba(17, 24, 39, 0.08);
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--public-surface); color: var(--public-text); font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif; line-height: 1.65; -webkit-font-smoothing: antialiased; }
a { color: var(--public-brand); text-decoration: none; }
a:hover { text-decoration: none; filter: brightness(0.95); }
img { display: block; max-width: 100%; height: auto; }

.site-header-inner, .site-footer-inner, .hero-inner, .detail-content, .filter-bar, .pagination {
  max-width: var(--public-max);
  margin-inline: auto;
  padding-inline: var(--public-gutter);
}
.page-section > .section-heading,
.page-section > .section-subheading,
.page-section > .card-grid,
.page-section > .contact-list,
.page-section > p { max-width: var(--public-max); margin-inline: auto; padding-inline: var(--public-gutter); }

.site-header { position: sticky; top: 0; z-index: 10; background: rgba(255, 255, 255, 0.96); border-bottom: 1px solid var(--public-border); }
.site-header-inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 72px; }
.site-brand { color: var(--public-text); font-size: 1.25rem; font-weight: 800; letter-spacing: 0.02em; }
.site-brand:hover { color: var(--public-brand); filter: none; }
.site-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
.site-nav a { color: var(--public-text); font-size: 0.95rem; font-weight: 600; padding: 0.35rem 0; border-bottom: 2px solid transparent; }
.site-nav a:hover { color: var(--public-brand); border-bottom-color: var(--public-brand); filter: none; }

.hero { padding: calc(var(--public-section-y) * 1.5) 0; text-align: center; background: linear-gradient(180deg, var(--public-surface), var(--public-bg-alt)); border-bottom: 1px solid var(--public-border); }
.hero-inner { max-width: 860px; }
.hero h1 { margin: 0 0 1rem; font-size: clamp(2.25rem, 5vw, 3.75rem); line-height: 1.15; letter-spacing: -0.02em; }
.hero p { max-width: 680px; margin: 0 auto; color: var(--public-text-muted); font-size: clamp(1.05rem, 2vw, 1.35rem); }

.page-section { padding: var(--public-section-y) 0; }
.page-section:nth-of-type(even) { background: var(--public-bg-alt); }
.section-heading { margin: 0 0 0.5rem; font-size: clamp(1.75rem, 3vw, 2.5rem); line-height: 1.2; text-align: center; }
.section-subheading { margin: 0 0 2.5rem; color: var(--public-text-muted); font-size: 1.05rem; text-align: center; }

.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--card-grid-min), 1fr)); gap: 1.5rem; }
.card { display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--public-border); border-radius: var(--public-radius); background: var(--public-surface); box-shadow: var(--public-shadow); transition: transform 0.2s, box-shadow 0.2s; }
.card:hover { transform: translateY(-4px); box-shadow: 0 16px 40px rgba(17, 24, 39, 0.12); }
.card-cover { width: 100%; height: 180px; object-fit: cover; background: var(--public-bg-alt); }
.card-body { display: flex; flex: 1; flex-direction: column; gap: 0.5rem; padding: 1.25rem; }
.card-title { margin: 0; font-size: 1.15rem; line-height: 1.35; }
.card-title a { color: var(--public-text); }
.card-title a:hover { color: var(--public-brand); filter: none; }
.card-meta { margin: 0; color: var(--public-text-muted); font-size: 0.9rem; }

.contact-list { display: grid; gap: 0.75rem; max-width: 760px; margin-top: 0; padding-left: 0; list-style: none; }
.contact-list li { padding: 1rem 1.25rem; border: 1px solid var(--public-border); border-radius: 8px; background: var(--public-surface); }
.contact-list strong { display: inline-block; min-width: 4rem; color: var(--public-text); }

.detail-content { padding-block: var(--public-section-y); line-height: 1.8; }
.detail-body { font-size: 1.05rem; line-height: 1.85; }
.detail-body img { margin: 1rem 0; border-radius: 8px; }
.detail-meta { margin-bottom: 1.5rem; color: var(--public-text-muted); font-size: 0.9rem; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 2rem; }
.filter-bar a { padding: 0.45rem 1rem; border: 1px solid var(--public-border); border-radius: 999px; background: var(--public-surface); color: var(--public-text); font-size: 0.9rem; }
.filter-bar a.active, .filter-bar a:hover { border-color: var(--public-brand); background: var(--public-brand); color: #212529; font-weight: 700; filter: none; }
.pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.5rem; margin-top: 2.5rem; }
.pagination a, .pagination span { display: inline-flex; align-items: center; justify-content: center; min-width: 2.25rem; height: 2.25rem; padding: 0 0.6rem; border: 1px solid var(--public-border); border-radius: 8px; background: var(--public-surface); color: var(--public-text); }
.pagination a:hover { border-color: var(--public-brand); color: var(--public-brand); filter: none; }
.pagination .active { border-color: var(--public-brand); background: var(--public-brand); color: #212529; font-weight: 700; }

.site-footer { margin-top: var(--public-section-y); padding: 2.5rem 0; background: #212529; color: #adb5bd; font-size: 0.9rem; }
.site-footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; }
.site-footer a { color: #dee2e6; }

@media (max-width: 768px) {
  :root { --public-section-y: 3rem; --card-grid-min: 240px; }
  .site-header-inner { flex-direction: column; align-items: flex-start; padding-block: 0.75rem; }
  .site-nav { gap: 1rem; }
  .site-nav a { font-size: 0.9rem; }
  .hero { padding: 3rem 0; }
  .card-grid { grid-template-columns: 1fr; }
  .site-footer-inner { flex-direction: column; }
}
`;

/**
 * 用 profile 的 visual_spec 替换 site.css 中的占位符。
 * 缺失字段回退到契约 §5.2 的默认值，保证骨架始终可渲染。
 */
function renderPublicSiteCss(visualSpec = {}) {
  const values = {
    PUBLIC_BRAND: visualSpec.primary_color ?? '#ffc800',
    PUBLIC_TEXT: visualSpec.text_color ?? '#212529',
    PUBLIC_TEXT_MUTED: visualSpec.text_muted ?? '#6c757d',
    PUBLIC_SECTION_Y: visualSpec.section_padding_y ?? '5rem',
    CARD_GRID_MIN: visualSpec.card_grid_min ?? '280px'
  };
  let css = PUBLIC_SITE_CSS;
  for (const [name, value] of Object.entries(values)) {
    if (typeof value !== 'string' || !value) throw new Error(`visual_spec 字段 ${name} 必须是非空字符串`);
    css = css.split(`__${name}__`).join(value);
  }
  if (/__[A-Z_]+__/.test(css)) throw new Error('site.css 存在未替换的 visual_spec 占位符');
  return css;
}

/**
 * 企业官网包级骨架注入：先补齐内核骨架，再注入公开站 site.css。
 * 内核 injectSkeleton 固定引用模块级 SKELETON_FILES，故在包层追加自己的文件。
 * @param {Array<{path: string, content: string}>} files
 * @param {{visualSpec?: object}} [options]
 */
const ALLOWED_COMMANDS = [
  'app/command/AdminBootstrap.php',
  'app/command/Migrate.php',
  'app/command/RuleScan.php',
  'app/command/RuleGrant.php'
];

/** 企业官网只注册骨架命令；RBAC 四表已固化，恢复 rule:scan/rule:grant 供后续节点授权。 */
const CONSOLE_CONFIG = `<?php
return [
    'commands' => [
        'admin:bootstrap' => app\\command\\AdminBootstrap::class,
        'migrate' => app\\command\\Migrate::class,
        'rule:scan' => app\\command\\RuleScan::class,
        'rule:grant' => app\\command\\RuleGrant::class,
        'log:cleanup' => app\\command\\OperationLogCleanup::class,
    ],
];
`;

/**
 * 企业官网后台鉴权（完整 RBAC，2026-12-03 用户确认）：
 * 顺序 = 未登录(401) → 写操作 CSRF(419) → 节点权限(403)。
 * 默认角色「管理员」(code=super) 全放行；「普通用户」(code=user) 未授权节点不可访问。
 */
const CORPORATE_ADMIN_AUTH = `<?php
declare(strict_types=1);

namespace app\\middleware;

use app\\service\\PermissionService;
use app\\support\\RuleNode;
use Closure;
use think\\facade\\Session;
use think\\Request;
use think\\Response;

class AdminAuth
{
    public function __construct(private PermissionService $permission)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $adminId = (int) Session::get('admin_id', 0);
        if ($adminId <= 0) {
            return json(['code' => 401, 'message' => '未登录或会话已过期'], 401);
        }

        if (in_array($request->method(), ['POST', 'PUT', 'DELETE', 'PATCH'], true)) {
            $token = (string) $request->header('X-CSRF-Token', '');
            $sessionToken = (string) Session::get('csrf_token', '');
            if ($token === '' || $sessionToken === '' || !hash_equals($sessionToken, $token)) {
                return json(['code' => 419, 'message' => 'CSRF 校验失败'], 419);
            }
        }

        $controller = (string) $request->controller();
        $action     = (string) $request->action();
        if ($controller !== '' && $action !== '' && !RuleNode::isExempt($controller, $action)) {
            $node = RuleNode::node($controller, $action);
            if (!$this->permission->can($adminId, $node)) {
                return json(['code' => 403, 'message' => '没有操作权限'], 403);
            }
        }

        return $next($request);
    }
}
`;

/** 企业官网首个管理员引导：创建后绑定默认「管理员」角色（code=super）。 */
const CORPORATE_ADMIN_BOOTSTRAP = `<?php
namespace app\\command;

use app\\service\\PermissionService;
use think\\console\\Command;
use think\\console\\Input;
use think\\console\\Output;
use think\\facade\\Db;

class AdminBootstrap extends Command
{
    protected function configure(): void
    {
        $this->setName('admin:bootstrap')->setDescription('一次性创建首个管理员（仅当无管理员时）');
    }

    protected function execute(Input $input, Output $output): int
    {
        try {
            if ((int) Db::name('admins')->count() > 0) {
                $output->writeln('<error>已存在管理员，禁止再次引导。</error>');
                return 1;
            }
        } catch (\\Throwable $e) {
            $output->writeln('<error>无法读取 admins 表：' . $e->getMessage() . '</error>');
            return 1;
        }

        // 交互输入统一走 Output 实例（$output->ask / askHidden），Command 本身没有 ask 方法。
        $username = trim((string) $output->ask($input, '管理员用户名'));
        if ($username === '' || mb_strlen($username) > 64) {
            $output->writeln('<error>用户名无效（1-64 字符）。</error>');
            return 1;
        }

        $password = (string) $output->askHidden($input, '管理员密码（输入不回显，至少 10 位）');
        if (strlen($password) < 10) {
            $output->writeln('<error>密码至少 10 位。</error>');
            return 1;
        }

        $confirm = (string) $output->askHidden($input, '再次输入密码');
        if ($password !== $confirm) {
            $output->writeln('<error>两次密码不一致。</error>');
            return 1;
        }

        try {
            $adminId = (int) Db::name('admins')->insertGetId([
                'username'      => $username,
                'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                'created_at'    => date('Y-m-d H:i:s'),
            ]);
        } catch (\\Throwable $e) {
            $output->writeln('<error>写入管理员失败：' . $e->getMessage() . '</error>');
            return 1;
        }

        $permission = new PermissionService();
        $roleId     = $permission->roleIdByCode(PermissionService::SUPER_ROLE);
        if ($roleId <= 0) {
            $output->writeln('<error>未找到「管理员」角色（code=super），管理员已创建但无角色；请先执行 php think migrate 导入角色种子。</error>');
            return 1;
        }
        $permission->bindRole($adminId, $roleId);

        $output->writeln('<info>管理员已创建并绑定「管理员」角色。请妥善保管密码，系统不会再次显示。</info>');
        return 0;
    }
}
`;

/**
 * 企业官网登录服务：密码校验后，若管理员尚无任何角色则自动绑定默认「管理员」角色。
 * 解决手工添加的管理员无角色导致 403/500；表不存在时由用户先执行 php think migrate。
 */
const CORPORATE_AUTH_SERVICE = `<?php
declare(strict_types=1);

namespace app\\service;

use app\\model\\Admin;

class AuthService extends BaseService
{
    public static function login($data)
    {
        $admin = Admin::where('username', $data['username'] ?? '')->find();
        if (!$admin || !password_verify((string) ($data['password'] ?? ''), $admin['password_hash'])) {
            return ['code' => 1, 'message' => '用户名或密码错误'];
        }

        // 存量管理员（手工添加）没有角色时，首次登录自动绑定默认「管理员」角色。
        $permission = new PermissionService();
        $adminId = (int) $admin['id'];
        if ($permission->roleIds($adminId) === []) {
            $roleId = $permission->roleIdByCode(PermissionService::SUPER_ROLE);
            if ($roleId > 0) {
                $permission->bindRole($adminId, $roleId);
            }
        }

        \\think\\facade\\Session::set('admin_id', $admin['id']);
        \\think\\facade\\Session::set('csrf_token', bin2hex(random_bytes(16)));
        return ['code' => 0, 'data' => ['csrf_token' => \\think\\facade\\Session::get('csrf_token')]];
    }

    public static function logout()
    {
        \\think\\facade\\Session::delete('admin_id');
        return ['code' => 0, 'message' => 'ok'];
    }

    public static function me()
    {
        $id = (int) \\think\\facade\\Session::get('admin_id', 0);
        $admin = $id ? Admin::find($id) : null;
        if (!$admin) {
            return ['code' => 1, 'message' => '未登录'];
        }
        $csrf = (string) \\think\\facade\\Session::get('csrf_token', '');
        if ($csrf === '') {
            $csrf = bin2hex(random_bytes(16));
            \\think\\facade\\Session::set('csrf_token', $csrf);
        }
        $permission = new PermissionService();
        $roleIds    = $permission->roleIds($id);
        $isSuper    = $permission->hasSuper($roleIds);
        $query      = \\think\\facade\\Db::name('rule')->where('type', 'menu')->where('status', 'enabled')->whereNull('deleted_at');
        if ($isSuper) {
            $menus = array_values($query->column('node'));
        } else {
            $ruleIds = $roleIds ? \\think\\facade\\Db::name('role_rule')->where('role_id', 'in', $roleIds)->column('rule_id') : [];
            $menus   = $ruleIds ? array_values($query->where('id', 'in', $ruleIds)->column('node')) : [];
        }
        return ['code' => 0, 'data' => [
            'admin' => ['id' => $admin['id'], 'username' => $admin['username'], 'menus' => $menus, 'is_super' => $isSuper],
            'csrf_token' => $csrf,
        ]];
    }

    public static function changePassword($data)
    {
        $id = (int) \\think\\facade\\Session::get('admin_id', 0);
        $admin = $id ? Admin::find($id) : null;
        if (!$admin) {
            return ['code' => 1, 'message' => '未登录'];
        }
        $old = (string) ($data['old_password'] ?? '');
        $new = (string) ($data['new_password'] ?? '');
        $confirm = (string) ($data['confirm_password'] ?? '');
        if (!password_verify($old, (string) $admin['password_hash'])) {
            return ['code' => 1, 'message' => '当前密码不正确'];
        }
        if (strlen($new) < 10) {
            return ['code' => 1, 'message' => '新密码至少 10 位'];
        }
        if ($new !== $confirm) {
            return ['code' => 1, 'message' => '两次输入的新密码不一致'];
        }
        if (password_verify($new, (string) $admin['password_hash'])) {
            return ['code' => 1, 'message' => '新密码不能与当前密码相同'];
        }
        $admin->save(['password_hash' => password_hash($new, PASSWORD_DEFAULT), 'updated_at' => date('Y-m-d H:i:s')]);
        OperationLogger::log(request(), 'user.password.change', 'admin', $id, ['id' => $id]);
        return ['code' => 0, 'message' => '密码已修改'];
    }
}
`;

/** 企业官网后台 SPA 全部路由在 /admin 下：登录成功后必须跳 /admin/dashboard（裸 /dashboard 后端 404）。 */
const CORPORATE_ADMIN_LOGIN = `<template>
  <div class="login-page">
    <div class="login-layout">
      <section class="login-brand">
        <div class="login-brand__header">
          <span class="login-brand__logo">CS</span>
          <div class="login-brand__identity">
            <span class="login-brand__name">企业官网内容管理平台</span>
            <span class="login-brand__version">Enterprise Ready</span>
          </div>
        </div>
        <div class="login-brand__hero">
          <h1 class="login-brand__title">简单可靠的<br />企业官网内容管理方案</h1>
          <p class="login-brand__desc">新闻、产品、案例、分类与权限，一处掌控</p>
          <div class="login-brand__features">
            <span class="login-brand__feature">内容可控</span>
            <span class="login-brand__feature">发布高效</span>
            <span class="login-brand__feature">权限清晰</span>
          </div>
        </div>
      </section>

      <section class="login-card">
        <div class="login-card__inner">
          <h2 class="login-card__title">欢迎回来</h2>
          <p class="login-card__desc">请完成身份验证后进入系统</p>
          <el-form size="large" @submit.prevent="submit">
            <el-form-item>
              <el-input v-model="form.username" placeholder="用户名" autocomplete="username" :prefix-icon="UserIcon" />
            </el-form-item>
            <el-form-item>
              <el-input v-model="form.password" placeholder="密码" type="password" autocomplete="current-password" show-password :prefix-icon="LockIcon" @keyup.enter="submit" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" native-type="submit" :loading="loading" class="login-btn">登录</el-button>
            </el-form-item>
          </el-form>
          <p v-if="error" class="error">{{ error }}</p>
        </div>
      </section>
    </div>
    <footer class="login-footer">Copyright © 2026 企业官网内容管理平台</footer>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { User, Lock } from '@element-plus/icons-vue';
import { login } from '../api/auth.api';
import { setCsrfToken } from '../utils/request';
import { firstAllowedAdminPath, setCurrentAdmin } from '../utils/admin';

const UserIcon = User;
const LockIcon = Lock;
const router = useRouter();
const loading = ref(false);
const error = ref('');
const form = reactive({ username: '', password: '' });

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    const res = await login(form);
    setCsrfToken(res.data?.csrf_token);
    setCurrentAdmin(res.data?.admin);
    ElMessage.success('登录成功');
    router.push(firstAllowedAdminPath(router.options.routes));
  } catch (e) {
    error.value = e.message || '登录失败';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page { position: relative; display: flex; flex-direction: column; min-height: 100vh; overflow-x: hidden; background: linear-gradient(180deg, #ffffff 0%, var(--content-bg) 100%); }
.login-layout { display: flex; flex: 1; min-height: 0; }
.login-brand { position: relative; display: flex; flex: 0 0 60%; flex-direction: column; justify-content: space-between; min-height: calc(100vh - 40px); padding: 48px 64px; overflow: hidden; background: linear-gradient(160deg, color-mix(in srgb, var(--brand-color) 8%, #fff) 0%, color-mix(in srgb, var(--brand-color) 22%, #fff) 100%); }
.login-brand::before { position: absolute; inset: 0; pointer-events: none; content: ""; background-image: linear-gradient(to right, color-mix(in srgb, var(--brand-color) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--brand-color) 6%, transparent) 1px, transparent 1px); background-size: 32px 32px; }
.login-brand > * { position: relative; z-index: 1; }
.login-brand__header { display: flex; align-items: center; gap: 14px; }
.login-brand__logo { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 12px; background: var(--brand-color); color: #fff; font-weight: 700; font-size: 18px; }
.login-brand__identity { display: flex; flex-direction: column; gap: 4px; }
.login-brand__name { font-size: 20px; font-weight: 600; color: #1e293b; }
.login-brand__version { font-size: 12px; letter-spacing: 1px; color: var(--brand-color); }
.login-brand__hero { max-width: 520px; }
.login-brand__title { margin: 0 0 16px; font-size: 40px; line-height: 1.25; font-weight: 700; color: #1e293b; }
.login-brand__desc { margin: 0 0 32px; font-size: 16px; color: #475569; }
.login-brand__features { display: flex; flex-wrap: wrap; gap: 12px; }
.login-brand__feature { padding: 6px 14px; border-radius: 999px; font-size: 13px; color: var(--brand-color); background: color-mix(in srgb, var(--brand-color) 10%, #fff); border: 1px solid color-mix(in srgb, var(--brand-color) 20%, transparent); }
.login-card { display: flex; flex: 1; align-items: center; justify-content: center; padding: 48px; }
.login-card__inner { width: 100%; max-width: 380px; }
.login-card__title { margin: 0; font-size: 26px; font-weight: 600; color: #1e293b; }
.login-card__desc { margin: 8px 0 32px; font-size: 14px; color: var(--el-text-color-secondary); }
.login-btn { width: 100%; height: 44px; font-size: 15px; font-weight: 600; border-radius: 8px; }
.error { margin: 12px 0 0; font-size: 13px; color: #dc2626; }
.login-footer { padding: 12px; text-align: center; font-size: 12px; color: var(--el-text-color-placeholder); }
@media (max-width: 1024px) { .login-layout { flex-direction: column; } .login-brand { flex: none; min-height: auto; padding: 28px 32px; } .login-brand__hero { display: none; } .login-card { flex: 1; padding: 48px 32px 32px; } }
@media (max-width: 640px) { .login-brand { padding: 24px; } .login-brand__name { font-size: 18px; } .login-card { padding: 32px 24px 24px; } .login-card__inner { max-width: none; } }
</style>
`;

/** 企业官网后台布局：菜单由路由生成并带图标，配色/结构对齐 yun_cang。 */
const CORPORATE_ADMIN_LAYOUT = `<template>
  <el-container class="admin-layout">
    <el-aside class="admin-aside">
      <div class="admin-logo">
        <span class="admin-logo__mark">CS</span>
        <span class="admin-logo__text">企业官网后台</span>
      </div>
      <el-menu class="admin-menu" :default-active="route.path" router>
        <template v-for="item in menuRoutes" :key="item.path">
          <el-sub-menu v-if="item.children && item.children.length" :index="item.fullPath">
            <template #title>
              <el-icon><component :is="resolveMenuIcon(item)" /></el-icon>
              <span>{{ item.meta.title }}</span>
            </template>
            <el-menu-item v-for="child in item.children" :key="child.path" :index="child.fullPath">
              <span>{{ child.meta.title }}</span>
            </el-menu-item>
          </el-sub-menu>
          <el-menu-item v-else :index="item.fullPath">
            <el-icon><component :is="resolveMenuIcon(item)" /></el-icon>
            <span>{{ item.meta.title }}</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>

    <el-container class="admin-main">
      <el-header class="admin-header">
        <el-breadcrumb separator="/">
          <el-breadcrumb-item>企业官网后台</el-breadcrumb-item>
          <el-breadcrumb-item>{{ route.meta.title || '页面' }}</el-breadcrumb-item>
        </el-breadcrumb>
        <div class="admin-header__right">
          <span class="admin-header__user">{{ currentAdmin.username || '管理员' }}</span>
          <el-button text @click="logout">退出登录</el-button>
        </div>
      </el-header>
      <el-main class="admin-content"><router-view /></el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Files } from '@element-plus/icons-vue';
import { logout as logoutApi } from '../api/auth.api';
import { clearCurrentAdmin, currentAdmin } from '../utils/admin';
import { resolveMenuIcon } from '../utils/menuIcons';

const route = useRoute();
const router = useRouter();

const menuRoutes = computed(() => {
  // 菜单可见性由角色决定：无 node 的页面（如用户中心）对所有登录用户可见；
  // 后端 AdminAuth 仍按节点做 403 兜底，前端只负责不显示无权菜单。
  const allowed = new Set(currentAdmin.menus || []);
  const children = router.options.routes.find((r) => r.path === '/admin').children.filter(
    (c) => c.meta?.title && !c.meta?.hidden && (!c.meta?.node || currentAdmin.isSuper || allowed.has(c.meta.node))
  );
  const groups = new Map();
  const result = [];
  for (const child of children) {
    const fullPath = '/admin/' + child.path;
    const group = child.meta?.group;
    if (!group) {
      result.push({ ...child, fullPath });
      continue;
    }
    if (!groups.has(group)) {
      const path = group === '内容管理' ? 'content' : group;
      const groupRoute = { path, meta: { title: group, icon: Files }, fullPath: '/admin/' + path, children: [] };
      groups.set(group, groupRoute);
      result.push(groupRoute);
    }
    groups.get(group).children.push({ ...child, fullPath });
  }
  return result;
});

async function logout() {
  try { await logoutApi(); } catch (e) { /* ignore */ }
  clearCurrentAdmin();
  router.push('/admin/login');
}
</script>

<style scoped>
.admin-layout { min-height: 100vh; }
.admin-aside { width: var(--aside-width); background: var(--aside-bg); }
.admin-logo { height: var(--header-height); display: flex; align-items: center; gap: 10px; padding: 0 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.admin-logo__mark { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 8px; background: var(--brand-color); color: #fff; font-weight: 700; font-size: 13px; }
.admin-logo__text { color: #fff; font-weight: 600; font-size: 16px; }
.admin-menu { border-right: none; --el-menu-bg-color: var(--aside-bg); --el-menu-text-color: var(--aside-text); --el-menu-active-color: var(--aside-active); --el-menu-hover-bg-color: rgba(255, 255, 255, 0.06); }
.admin-main { min-width: 0; }
.admin-header { height: var(--header-height); display: flex; align-items: center; justify-content: space-between; background: var(--header-bg); border-bottom: 1px solid var(--border-color); }
.admin-header__right { display: flex; align-items: center; gap: 12px; }
.admin-header__user { font-size: 13px; color: var(--el-text-color-regular); }
.admin-content { background: var(--content-bg); padding: 0; }
.admin-menu .el-menu-item .el-icon { width: 16px; height: 16px; margin-right: 8px; }
.admin-menu .el-menu-item .el-icon svg { display: block; width: 1em; height: 1em; }
</style>
`;

/** GET/HEAD 绝不能带 body：参数拼 query；方法统一大写后再判断 CSRF（api 层用小写 get/post）。 */
const CORPORATE_REQUEST_JS = `let csrfToken = '';

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export function getCsrfToken() {
  return csrfToken;
}

export async function request(method, url, body) {
  const verb = String(method || 'get').toUpperCase();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = isFormData ? {} : { 'Content-Type': 'application/json' };
  if (csrfToken && verb !== 'GET' && verb !== 'HEAD') {
    headers['X-CSRF-Token'] = csrfToken;
  }

  let target = url;
  const options = { method: verb, credentials: 'same-origin', headers };
  if (body && !isFormData && (verb === 'GET' || verb === 'HEAD')) {
    const query = new URLSearchParams(body).toString();
    if (query) target += (url.includes('?') ? '&' : '?') + query;
  } else if (body !== undefined && body !== null) {
    options.body = isFormData ? body : JSON.stringify(body);
  }

  const res = await fetch(target, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || '请求失败');
    err.status = res.status;
    throw err;
  }
  return data;
}
`;

/**
 * 固化基本 CRUD 控制器（2026-12-03）：index 统一走 BaseController::paginate()，
 * 输出 {list,total,page,page_size} 与前端 useTable 契约一致；不再用裸 ->paginate()（序列化成 data:[...] 导致列表空白）。
 */
const CORPORATE_NEWS_CONTROLLER = `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\service\\OperationLogger;
use app\\validate\\NewsValidate;
use think\\facade\\Db;

class News extends \\app\\BaseController
{
    public function index()
    {
        return json(['code' => 0, 'data' => $this->paginate(Db::name('news')->whereNull('deleted_at')->order('id', 'desc'), 10)]);
    }

    public function show($id)
    {
        return json(['code' => 0, 'data' => Db::name('news')->whereNull('deleted_at')->find((int) $id)]);
    }

    public function store()
    {
        $data = request()->param();
        (new NewsValidate())->goCheck($data);
        $id = Db::name('news')->insertGetId([
            'title'       => (string) ($data['title'] ?? ''),
            'category_id' => (int) ($data['category_id'] ?? 0),
            'summary'     => (string) ($data['summary'] ?? ''),
            'content'     => (string) ($data['content'] ?? ''),
            'status'      => (string) ($data['status'] ?? 'draft'),
            'created_at'  => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'news.create', 'news', (int) $id, ['title' => (string) ($data['title'] ?? '')]);
        return json(['code' => 0, 'data' => ['id' => $id]]);
    }

    public function update($id)
    {
        $data = request()->param();
        (new NewsValidate())->goCheck($data);
        Db::name('news')->where('id', (int) $id)->update([
            'title'       => (string) ($data['title'] ?? ''),
            'category_id' => (int) ($data['category_id'] ?? 0),
            'summary'     => (string) ($data['summary'] ?? ''),
            'content'     => (string) ($data['content'] ?? ''),
            'status'      => (string) ($data['status'] ?? 'draft'),
            'updated_at'  => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'news.update', 'news', (int) $id, ['title' => (string) ($data['title'] ?? '')]);
        return json(['code' => 0, 'message' => 'ok']);
    }

    public function delete($id)
    {
        Db::name('news')->where('id', (int) $id)->update(['deleted_at' => date('Y-m-d H:i:s')]);
        OperationLogger::log(request(), 'news.delete', 'news', (int) $id, ['id' => (int) $id]);
        return json(['code' => 0, 'message' => 'ok']);
    }
}
`;

const CORPORATE_PRODUCT_CONTROLLER = `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\exception\\ApiException;
use app\\service\\OperationLogger;
use app\\service\\ProductCategoryService;
use app\\validate\\ProductValidate;
use think\\facade\\Db;

class Product extends \\app\\BaseController
{
    private ProductCategoryService $categories;

    public function __construct()
    {
        $this->categories = new ProductCategoryService();
    }

    public function index()
    {
        \$data = \$this->paginate(Db::name('products')->whereNull('deleted_at')->order('id', 'desc'), 10);
        \$ids = array_values(array_unique(array_filter(array_column(\$data['list'], 'category_id'))));
        \$names = [];
        if (\$ids) {
            \$categories = Db::name('product_categories')->whereIn('id', \$ids)->field('id, name, path')->select()->toArray();
            foreach (\$categories as \$category) {
                \$path = trim((string) (\$category['path'] ?? ''));
                \$names[(int) \$category['id']] = \$path !== '' ? \$path : (string) (\$category['name'] ?? '');
            }
        }
        foreach (\$data['list'] as &\$row) {
            \$row['category_name'] = \$names[\$row['category_id']] ?? (\$row['category'] ?? '');
        }
        unset(\$row);
        return json(['code' => 0, 'data' => \$data]);
    }

    public function show($id)
    {
        return json(['code' => 0, 'data' => Db::name('products')->whereNull('deleted_at')->find((int) $id)]);
    }

    public function store()
    {
        $data = request()->param();
        (new ProductValidate())->goCheck($data);
        $categoryId = (int) ($data['category_id'] ?? 0);
        if (!$this->categories->isSelectable($categoryId)) {
            throw ApiException::param('请选择有效的叶子产品分类');
        }
        $category = $this->categories->find($categoryId);
        $categoryName = (string) ($category['name'] ?? '');
        if ($categoryName === '') {
            throw ApiException::param('请选择有效的叶子产品分类');
        }
        $ancestorIds = $this->categories->ancestorIds($categoryId);
        $status = (string) ($data['status'] ?? 'on_sale');
        $id = Db::name('products')->insertGetId([
            'name'         => (string) ($data['name'] ?? ''),
            'category_id'  => $categoryId,
            'ancestor_ids' => $ancestorIds,
            'category'     => $categoryName,
            'summary'      => (string) ($data['summary'] ?? ''),
            'content'      => (string) ($data['content'] ?? ''),
            'cover_image'  => (string) ($data['cover_image'] ?? ''),
            'featured'     => (int) ($data['featured'] ?? 0),
            'status'       => $status,
            'published_at' => $status === 'on_sale' ? date('Y-m-d H:i:s') : null,
            'created_at'   => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'product.create', 'product', (int) $id, ['name' => (string) ($data['name'] ?? '')]);
        return json(['code' => 0, 'data' => ['id' => $id]]);
    }

    public function update($id)
    {
        $data = request()->param();
        (new ProductValidate())->goCheck($data);
        $categoryId = (int) ($data['category_id'] ?? 0);
        if (!$this->categories->isSelectable($categoryId)) {
            throw ApiException::param('请选择有效的叶子产品分类');
        }
        $category = $this->categories->find($categoryId);
        $categoryName = (string) ($category['name'] ?? '');
        if ($categoryName === '') {
            throw ApiException::param('请选择有效的叶子产品分类');
        }
        $existing = Db::name('products')->whereNull('deleted_at')->find((int) $id);
        $status = (string) ($data['status'] ?? 'on_sale');
        $publishedAt = $status === 'on_sale'
            ? (($existing['published_at'] ?? null) ?: date('Y-m-d H:i:s'))
            : null;
        Db::name('products')->where('id', (int) $id)->update([
            'name'         => (string) ($data['name'] ?? ''),
            'category_id'  => $categoryId,
            'ancestor_ids' => $this->categories->ancestorIds($categoryId),
            'category'     => $categoryName,
            'summary'      => (string) ($data['summary'] ?? ''),
            'content'      => (string) ($data['content'] ?? ''),
            'cover_image'  => (string) ($data['cover_image'] ?? ''),
            'featured'     => (int) ($data['featured'] ?? 0),
            'status'       => $status,
            'published_at' => $publishedAt,
            'updated_at'   => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'product.update', 'product', (int) $id, ['name' => (string) ($data['name'] ?? '')]);
        return json(['code' => 0, 'message' => 'ok']);
    }

    public function delete($id)
    {
        Db::name('products')->where('id', (int) $id)->update(['deleted_at' => date('Y-m-d H:i:s')]);
        OperationLogger::log(request(), 'product.delete', 'product', (int) $id, ['id' => (int) $id]);
        return json(['code' => 0, 'message' => 'ok']);
    }
}
`;

const CORPORATE_CASE_CONTROLLER = `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\service\\OperationLogger;
use app\\validate\\CaseValidate;
use think\\facade\\Db;

class CaseController extends \\app\\BaseController
{
    public function index()
    {
        return json(['code' => 0, 'data' => $this->paginate(Db::name('cases')->whereNull('deleted_at')->order('id', 'desc'), 10)]);
    }

    public function show($id)
    {
        return json(['code' => 0, 'data' => Db::name('cases')->whereNull('deleted_at')->find((int) $id)]);
    }

    public function store()
    {
        $data = request()->param();
        (new CaseValidate())->goCheck($data);
        $id = Db::name('cases')->insertGetId([
            'title'      => (string) ($data['title'] ?? ''),
            'client'     => (string) ($data['client'] ?? ''),
            'summary'    => (string) ($data['summary'] ?? ''),
            'content'    => (string) ($data['content'] ?? ''),
            'status'     => (string) ($data['status'] ?? 'published'),
            'created_at' => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'case.create', 'case', (int) $id, ['title' => (string) ($data['title'] ?? '')]);
        return json(['code' => 0, 'data' => ['id' => $id]]);
    }

    public function update($id)
    {
        $data = request()->param();
        (new CaseValidate())->goCheck($data);
        Db::name('cases')->where('id', (int) $id)->update([
            'title'      => (string) ($data['title'] ?? ''),
            'client'     => (string) ($data['client'] ?? ''),
            'summary'    => (string) ($data['summary'] ?? ''),
            'content'    => (string) ($data['content'] ?? ''),
            'status'     => (string) ($data['status'] ?? 'published'),
            'updated_at' => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'case.update', 'case', (int) $id, ['title' => (string) ($data['title'] ?? '')]);
        return json(['code' => 0, 'message' => 'ok']);
    }

    public function delete($id)
    {
        Db::name('cases')->where('id', (int) $id)->update(['deleted_at' => date('Y-m-d H:i:s')]);
        OperationLogger::log(request(), 'case.delete', 'case', (int) $id, ['id' => (int) $id]);
        return json(['code' => 0, 'message' => 'ok']);
    }
}
`;

/**
 * 企业官网验证器基类：固化 goCheck()，修复控制器调用未定义方法导致所有新增/编辑 500。
 * 按子类 $rule/$message 执行 require / max:n / number / in:a,b，失败统一抛 ApiException(422)。
 * 只放包层，不改云仓公共层。
 */
const CORPORATE_BASE_VALIDATE = `<?php
declare(strict_types=1);

namespace app\\validate;

use app\\exception\\ApiException;

abstract class BaseValidate
{
    protected function fail(string $message): void
    {
        throw new ApiException(422, $message, 422);
    }

    protected function text($value): string
    {
        if (is_array($value) || is_object($value)) {
            return '';
        }
        return trim((string) $value);
    }

    protected function intValue($value): int
    {
        if (is_array($value) || is_object($value)) {
            return 0;
        }
        return (int) $value;
    }

    protected function floatValue($value): float
    {
        if (is_array($value) || is_object($value)) {
            return 0.0;
        }
        return (float) $value;
    }

    protected function requireText($value, string $message): string
    {
        $text = $this->text($value);
        if ($text === '') {
            $this->fail($message);
        }
        return $text;
    }

    protected function requireInList(string $value, array $allowed, string $message): string
    {
        if (!in_array($value, $allowed, true)) {
            $this->fail($message);
        }
        return $value;
    }

    protected function requireNonNegativeInt($value, string $message): int
    {
        $int = $this->intValue($value);
        if ($int < 0) {
            $this->fail($message);
        }
        return $int;
    }

    protected function requireNonNegativeFloat($value, string $message): float
    {
        $float = $this->floatValue($value);
        if ($float < 0) {
            $this->fail($message);
        }
        return $float;
    }

    /** 通用校验入口：控制器统一调用 (new XxxValidate())->goCheck($data)。 */
    public function goCheck(array $data): void
    {
        $rules = property_exists($this, 'rule') && is_array($this->rule) ? $this->rule : [];
        $messages = property_exists($this, 'message') && is_array($this->message) ? $this->message : [];

        foreach ($rules as $field => $definition) {
            $value = $data[$field] ?? null;
            foreach (explode('|', (string) $definition) as $rule) {
                $key = $field . '.' . $rule;
                $message = $messages[$key] ?? $messages[$field] ?? $field . ' 校验失败';
                if ($rule === 'require') {
                    if (is_array($value) || is_object($value) || trim((string) $value) === '') {
                        $this->fail($message);
                    }
                } elseif (str_starts_with($rule, 'max:')) {
                    if (mb_strlen((string) $value) > (int) substr($rule, 4)) {
                        $this->fail($message);
                    }
                } elseif ($rule === 'number') {
                    if ($value !== null && $value !== '' && !is_numeric($value)) {
                        $this->fail($message);
                    }
                } elseif (str_starts_with($rule, 'in:')) {
                    if (!in_array((string) $value, explode(',', substr($rule, 3)), true)) {
                        $this->fail($message);
                    }
                }
            }
        }
    }
}
`;

/** 用户管理 API 控制器：管理员列表 / 角色列表 / 新增 / 删除（角色绑定走 yc_admin_role）。 */
const CORPORATE_USER_CONTROLLER = `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\service\\OperationLogger;
use think\\facade\\Db;

class User extends \\app\\BaseController
{
    public function index()
    {
        $query = Db::name('admins')->whereNull('deleted_at')->field('id, username, created_at')->order('id', 'desc');
        $data = $this->paginate($query, 10);
        foreach ($data['list'] as &$row) {
            $row['role_ids'] = Db::name('admin_role')->where('admin_id', $row['id'])->column('role_id');
        }
        unset($row);
        return json(['code' => 0, 'data' => $data]);
    }

    public function roles()
    {
        $rows = Db::name('role')->whereNull('deleted_at')->where('status', 'enabled')->field('id, name, code')->order('sort', 'asc')->select()->toArray();
        return json(['code' => 0, 'data' => $rows]);
    }

    public function store()
    {
        $username = trim((string) request()->param('username', ''));
        $password = (string) request()->param('password', '');
        $roleIds  = request()->param('role_ids', []);
        if ($username === '' || strlen($password) < 10) {
            return $this->fail(422, '用户名必填且密码至少 10 位');
        }
        if (Db::name('admins')->where('username', $username)->whereNull('deleted_at')->count() > 0) {
            return $this->fail(422, '用户名已存在');
        }
        $id = (int) Db::name('admins')->insertGetId([
            'username'      => $username,
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            'created_at'    => date('Y-m-d H:i:s'),
        ]);
        $this->syncRoles($id, is_array($roleIds) ? $roleIds : []);
        OperationLogger::log(request(), 'user.create', 'admin', $id, ['username' => $username]);
        return json(['code' => 0, 'data' => ['id' => $id]]);
    }

    public function update($id)
    {
        $id = (int) $id;
        $username = trim((string) request()->param('username', ''));
        $roleIds  = request()->param('role_ids', []);
        if ($username === '') {
            return $this->fail(422, '用户名必填');
        }
        if (Db::name('admins')->where('username', $username)->where('id', '<>', $id)->whereNull('deleted_at')->count() > 0) {
            return $this->fail(422, '用户名已存在');
        }
        Db::name('admins')->where('id', $id)->update([
            'username'   => $username,
            'updated_at' => date('Y-m-d H:i:s'),
        ]);
        $this->syncRoles($id, is_array($roleIds) ? $roleIds : []);
        OperationLogger::log(request(), 'user.update', 'admin', $id, ['username' => $username]);
        return json(['code' => 0, 'message' => 'ok']);
    }

    public function resetPassword($id)
    {
        $password = (string) request()->param('password', '');
        if (strlen($password) < 10) {
            return $this->fail(422, '密码至少 10 位');
        }
        Db::name('admins')->where('id', (int) $id)->update([
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            'updated_at'    => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'user.password.reset', 'admin', (int) $id, ['id' => (int) $id]);
        return json(['code' => 0, 'message' => 'ok']);
    }

    public function delete($id)
    {
        $id = (int) $id;
        Db::name('admins')->where('id', $id)->update(['deleted_at' => date('Y-m-d H:i:s')]);
        Db::name('admin_role')->where('admin_id', $id)->delete();
        OperationLogger::log(request(), 'user.delete', 'admin', $id, ['id' => $id]);
        return json(['code' => 0, 'message' => 'ok']);
    }

    private function syncRoles(int $adminId, array $roleIds): void
    {
        Db::name('admin_role')->where('admin_id', $adminId)->delete();
        foreach (array_unique($roleIds) as $rid) {
            $rid = (int) $rid;
            if ($rid > 0 && Db::name('role')->where('id', $rid)->whereNull('deleted_at')->count() > 0) {
                Db::name('admin_role')->insert([
                    'admin_id' => $adminId,
                    'role_id'  => $rid,
                    'created_at' => date('Y-m-d H:i:s'),
                ]);
            }
        }
    }
}
`;

/** 企业官网 route/app.php：在云仓模板基础上补 users/roles 后台 API。 */
const CORPORATE_ROUTE = `<?php
declare(strict_types=1);

use app\\controller\\About;
use app\\controller\\AdminEntry;
use app\\controller\\CaseController;
use app\\controller\\Contact;
use app\\controller\\Index;
use app\\controller\\News as PublicNews;
use app\\controller\\Product as PublicProduct;
use app\\controller\\api\\Auth;
use app\\controller\\api\\CaseController as ApiCase;
use app\\controller\\api\\Dashboard;
use app\\controller\\api\\File as ApiFile;
use app\\controller\\api\\Log as ApiLog;
use app\\controller\\api\\News as ApiNews;
use app\\controller\\api\\NewsCategory;
use app\\controller\\api\\Product as ApiProduct;
use app\\controller\\api\\ProductCategory as ApiProductCategory;
use app\\controller\\api\\Role as ApiRole;
use app\\controller\\api\\Settings;
use app\\controller\\api\\SystemSettings;
use app\\controller\\api\\User as ApiUser;
use app\\middleware\\AdminAuth;
use think\\facade\\Route;

Route::get('/', [Index::class, 'index']);
Route::get('/news', [PublicNews::class, 'index']);
Route::get('/news/<id>', [PublicNews::class, 'read']);
Route::get('/products', [PublicProduct::class, 'index']);
Route::get('/products/<id>', [PublicProduct::class, 'read']);
Route::get('/cases', [CaseController::class, 'index']);
Route::get('/cases/<id>', [CaseController::class, 'read']);
Route::get('/about', [About::class, 'index']);
Route::get('/contact', [Contact::class, 'index']);

Route::get('/admin/login', [AdminEntry::class, 'index']);
Route::get('/admin/<path>', [AdminEntry::class, 'index'])->pattern(['path' => '.*']);

Route::post('api/admin/login', [Auth::class, 'login']);
Route::post('api/admin/logout', [Auth::class, 'logout']);
Route::get('api/admin/csrf', [Auth::class, 'csrf']);

Route::group('api/admin', function () {
    Route::get('me', [Auth::class, 'me']);
    Route::post('profile/password', [Auth::class, 'changePassword']);
    Route::get('dashboard', [Dashboard::class, 'index']);

    Route::get('news', [ApiNews::class, 'index']);
    Route::post('news', [ApiNews::class, 'store']);
    Route::get('news/<id>', [ApiNews::class, 'show']);
    Route::put('news/<id>', [ApiNews::class, 'update']);
    Route::delete('news/<id>', [ApiNews::class, 'delete']);

    Route::get('news-categories', [NewsCategory::class, 'index']);
    Route::post('news-categories', [NewsCategory::class, 'store']);
    Route::put('news-categories/<id>', [NewsCategory::class, 'update']);
    Route::delete('news-categories/<id>', [NewsCategory::class, 'delete']);

    Route::get('product-categories', [ApiProductCategory::class, 'index']);
    Route::get('product-categories/options', [ApiProductCategory::class, 'options']);
    Route::post('product-categories', [ApiProductCategory::class, 'store']);
    Route::put('product-categories/<id>', [ApiProductCategory::class, 'update']);
    Route::delete('product-categories/<id>', [ApiProductCategory::class, 'delete']);

    Route::get('products', [ApiProduct::class, 'index']);
    Route::post('products', [ApiProduct::class, 'store']);
    Route::get('products/<id>', [ApiProduct::class, 'show']);
    Route::put('products/<id>', [ApiProduct::class, 'update']);
    Route::delete('products/<id>', [ApiProduct::class, 'delete']);

    Route::get('cases', [ApiCase::class, 'index']);
    Route::post('cases', [ApiCase::class, 'store']);
    Route::get('cases/<id>', [ApiCase::class, 'show']);
    Route::put('cases/<id>', [ApiCase::class, 'update']);
    Route::delete('cases/<id>', [ApiCase::class, 'delete']);

    Route::get('files', [ApiFile::class, 'index']);
    Route::get('files/categories', [ApiFile::class, 'categories']);
    Route::post('files/upload', [ApiFile::class, 'upload']);
    Route::get('files/<id>', [ApiFile::class, 'show']);
    Route::delete('files/<id>', [ApiFile::class, 'delete']);

    Route::get('settings', [Settings::class, 'index']);
    Route::post('settings', [Settings::class, 'save']);

    Route::get('system-settings', [SystemSettings::class, 'index']);
    Route::get('system-settings/upload', [SystemSettings::class, 'upload']);
    Route::post('system-settings', [SystemSettings::class, 'save']);

    Route::get('users', [ApiUser::class, 'index']);
    Route::get('roles', [ApiRole::class, 'index']);
    Route::get('roles/menus', [ApiRole::class, 'menus']);
    Route::post('roles', [ApiRole::class, 'store']);
    Route::put('roles/<id>', [ApiRole::class, 'update']);
    Route::delete('roles/<id>', [ApiRole::class, 'delete']);
    Route::put('roles/<id>/menus', [ApiRole::class, 'assignMenus']);
    Route::post('users', [ApiUser::class, 'store']);
    Route::put('users/<id>', [ApiUser::class, 'update']);
    Route::post('users/<id>/password', [ApiUser::class, 'resetPassword']);
    Route::delete('users/<id>', [ApiUser::class, 'delete']);

    Route::get('logs', [ApiLog::class, 'index']);
})->middleware([AdminAuth::class])->completeMatch();
`;

/** 企业官网后台路由：在六项基础上加用户管理。 */
const CORPORATE_ROUTER = `import { createRouter, createWebHistory } from 'vue-router';
import { Odometer, Document, Files, FolderOpened, Goods, Lock, Picture, Setting, Tickets, Tools, User } from '@element-plus/icons-vue';
import { me } from './api/auth.api';
import { setCsrfToken } from './utils/request';
import { firstAllowedAdminPath, setCurrentAdmin } from './utils/admin';

const routes = [
  { path: '/admin/login', component: () => import('./views/Login.vue'), meta: { public: true } },
  {
    path: '/admin',
    component: () => import('./layouts/AdminLayout.vue'),
    children: [
      { path: '', meta: { hidden: true } },
      { path: 'dashboard', component: () => import('./views/dashboard/index.vue'), meta: { title: '仪表盘', icon: Odometer, node: 'dashboard/index' } },
      { path: 'news', component: () => import('./views/news/index.vue'), meta: { title: '新闻管理', icon: Document, group: '内容管理', node: 'news/index' } },
      { path: 'news/create', component: () => import('./views/news/form.vue'), meta: { title: '新增新闻', hidden: true } },
      { path: 'news/edit/:id', component: () => import('./views/news/form.vue'), meta: { title: '编辑新闻', hidden: true } },
      { path: 'categories', component: () => import('./views/categories/index.vue'), meta: { title: '新闻分类', icon: Files, group: '内容管理', node: 'news_category/index' } },
      { path: 'product-categories', component: () => import('./views/product-categories/index.vue'), meta: { title: '产品分类', icon: Files, group: '内容管理', node: 'product_category/index' } },
      { path: 'products', component: () => import('./views/products/index.vue'), meta: { title: '产品管理', icon: Goods, group: '内容管理', node: 'product/index' } },
      { path: 'products/create', component: () => import('./views/products/form.vue'), meta: { title: '新增产品', hidden: true } },
      { path: 'products/edit/:id', component: () => import('./views/products/form.vue'), meta: { title: '编辑产品', hidden: true } },
      { path: 'cases', component: () => import('./views/cases/index.vue'), meta: { title: '案例管理', icon: Picture, group: '内容管理', node: 'case_controller/index' } },
      { path: 'files', component: () => import('./views/files/index.vue'), meta: { title: '文件管理', icon: FolderOpened, node: 'file/index' } },
      { path: 'settings', component: () => import('./views/settings/index.vue'), meta: { title: '站点设置', icon: Tools, node: 'settings/index' } },
      { path: 'system-settings', component: () => import('./views/system-settings/index.vue'), meta: { title: '系统设置', icon: Setting, node: 'system_settings/index' } },
      { path: 'users', component: () => import('./views/users/index.vue'), meta: { title: '用户管理', icon: User, node: 'user/index' } },
      { path: 'roles', component: () => import('./views/roles/index.vue'), meta: { title: '角色管理', icon: Lock, node: 'role/index' } },
      { path: 'profile', component: () => import('./views/profile/index.vue'), meta: { title: '用户中心', icon: User } },
      { path: 'logs', component: () => import('./views/logs/index.vue'), meta: { title: '日志管理', icon: Tickets, node: 'log/index' } }
    ]
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach(async (to) => {
  if (to.meta.public) return true;
  try {
    const res = await me();
    setCsrfToken(res.data?.csrf_token);
    setCurrentAdmin(res.data?.admin);
    if (to.path === '/admin' || to.path === '/admin/') {
      return firstAllowedAdminPath(routes);
    }
    return true;
  } catch (e) {
    return '/admin/login';
  }
});

export default router;
`;

const CORPORATE_USERS_API = `import { request } from '../utils/request';

export function listUsers(params) { return request('get', '/api/admin/users', params); }
export function listRoles() { return request('get', '/api/admin/roles').then((res) => ({ ...res, data: Array.isArray(res.data) ? res.data : (res.data?.list || []) })); }
export function createUser(data) { return request('post', '/api/admin/users', data); }
export function updateUser(id, data) { return request('put', '/api/admin/users/' + id, data); }
export function resetPassword(id, password) { return request('post', '/api/admin/users/' + id + '/password', { password }); }
export function deleteUser(id) { return request('delete', '/api/admin/users/' + id); }
`;

/**
 * 企业官网用户中心：当前登录用户查看自己的账号信息并自助修改密码。
 * 页面标题由路由 meta.title 提供；表单走契约 §4（el-form + form-narrow + ctrl + 中文校验），提交走 auth.api.js。
 */
const CORPORATE_PROFILE_VIEW = `<template>
  <PageContainer title="用户中心" description="查看当前账号并修改登录密码">
    <div class="stack-gap">
      <el-card shadow="never">
        <template #header>账号信息</template>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="用户 ID">{{ currentAdmin.id }}</el-descriptions-item>
          <el-descriptions-item label="用户名">{{ currentAdmin.username }}</el-descriptions-item>
        </el-descriptions>
      </el-card>
      <el-card shadow="never">
        <template #header>修改密码</template>
        <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" class="form-narrow" @submit.prevent="submit">
          <el-form-item label="当前密码" prop="old_password">
            <el-input v-model="form.old_password" type="password" show-password class="ctrl" autocomplete="current-password" />
          </el-form-item>
          <el-form-item label="新密码" prop="new_password">
            <el-input v-model="form.new_password" type="password" show-password class="ctrl" autocomplete="new-password" />
          </el-form-item>
          <el-form-item label="确认新密码" prop="confirm_password">
            <el-input v-model="form.confirm_password" type="password" show-password class="ctrl" autocomplete="new-password" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="saving" @click="submit">保存修改</el-button>
            <el-button @click="reset">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>
  </PageContainer>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import { changePassword } from '../../api/auth.api';
import { currentAdmin } from '../../utils/admin';

const formRef = ref(null);
const saving = ref(false);
const form = reactive({ old_password: '', new_password: '', confirm_password: '' });

const rules = {
  old_password: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  new_password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 10, message: '新密码至少 10 位', trigger: 'blur' }
  ],
  confirm_password: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== form.new_password) {
          callback(new Error('两次输入的新密码不一致'));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ]
};

async function submit() {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    await changePassword({ ...form });
    ElMessage.success('密码已修改');
    reset();
  } catch (e) {
    ElMessage.error(e?.message || '修改密码失败');
  } finally {
    saving.value = false;
  }
}

function reset() {
  form.old_password = '';
  form.new_password = '';
  form.confirm_password = '';
  formRef.value?.clearValidate();
}
</script>
`;

const CORPORATE_USERS_VIEW = `<template>
  <PageContainer title="用户管理" description="管理后台账号与角色">
    <template #search>
      <el-button type="primary" @click="openCreate">新增用户</el-button>
    </template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" />
      <el-table-column label="创建时间" width="180"><template #default="{ row }">{{ formatDateTime(row.created_at) }}</template></el-table-column>
      <el-table-column label="操作" width="240">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" @click="resetPwd(row)">重置密码</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer>
      <PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" />
    </template>
  </PageContainer>
  <el-dialog v-model="dialog" :title="editing ? '编辑用户' : '新增用户'" width="480px">
    <el-form :model="form" label-width="80px">
      <el-form-item label="用户名"><el-input v-model="form.username" /></el-form-item>
      <el-form-item v-if="!editing" label="密码"><el-input v-model="form.password" type="password" show-password /></el-form-item>
      <el-form-item label="角色">
        <el-select v-model="form.role_ids" multiple style="width:100%">
          <el-option v-for="r in roles" :key="r.id" :label="r.name" :value="r.id" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialog = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { formatDateTime } from '../../utils/datetime';
import { useTable } from '../../composables/useTable';
import { listUsers, listRoles, createUser, updateUser, resetPassword, deleteUser } from '../../api/users.api';

const { list, total, page, pageSize, loading, load } = useTable((params) => listUsers(params), 10);
const dialog = ref(false);
const saving = ref(false);
const editing = ref(null);
const roles = ref([]);
const form = reactive({ username: '', password: '', role_ids: [] });

onMounted(async () => {
  const res = await listRoles();
  roles.value = res.data || [];
});
function openCreate() {
  editing.value = null;
  form.username = '';
  form.password = '';
  form.role_ids = [];
  dialog.value = true;
}
function openEdit(row) {
  editing.value = row.id;
  form.username = row.username;
  form.role_ids = Array.isArray(row.role_ids) ? [...row.role_ids] : [];
  dialog.value = true;
}
async function save() {
  if (!form.username || (!editing.value && form.password.length < 10)) {
    ElMessage.warning('用户名必填；新增时密码至少 10 位');
    return;
  }
  saving.value = true;
  try {
    if (editing.value) {
      await updateUser(editing.value, { username: form.username, role_ids: form.role_ids });
      ElMessage.success('已更新');
    } else {
      await createUser({ username: form.username, password: form.password, role_ids: form.role_ids });
      ElMessage.success('已创建');
    }
    dialog.value = false;
    load(1);
  } catch (e) {
    ElMessage.error(e.message);
  } finally {
    saving.value = false;
  }
}
async function resetPwd(row) {
  try {
    const { value } = await ElMessageBox.prompt('新密码（至少 10 位）', '重置密码：' + row.username, {
      inputType: 'password',
      inputValidator: (v) => (v && v.length >= 10) || '密码至少 10 位'
    });
    await resetPassword(row.id, value);
    ElMessage.success('已重置密码');
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败');
  }
}
async function remove(row) {
  await ElMessageBox.confirm('确认删除用户 ' + row.username + '？', '提示', { type: 'warning' });
  await deleteUser(row.id);
  ElMessage.success('已删除');
  load(1);
}
</script>
`;

/** 角色服务：角色 CRUD / 启停 / 只写 menu 类型节点，不碰 rule:grant 登记的操作授权。 */
const CORPORATE_ROLE_SERVICE = `<?php
declare(strict_types=1);

namespace app\\service;

use think\\db\\Query;
use think\\facade\\Db;

class RoleService extends BaseService
{
    protected array \$filterRules = [
        'keyword' => ['field' => 'r.name', 'type' => 'like'],
        'code'    => ['field' => 'r.code', 'type' => 'like'],
        'status'  => ['field' => 'r.status', 'type' => 'enum', 'values' => ['enabled', 'disabled']],
    ];

    protected array \$sortRules = [
        'id'         => 'r.id',
        'sort'       => 'r.sort',
        'created_at' => 'r.created_at',
    ];

    protected string \$defaultSort = 'r.sort asc, r.id asc';

    public function baseQuery(): Query
    {
        return Db::name('role')->alias('r')
            ->field('r.id, r.name, r.code, r.remark, r.sort, r.status, r.created_at, r.updated_at')
            ->whereNull('r.deleted_at');
    }

    public function paginate(array \$input): array
    {
        \$data = \$this->list(\$this->baseQuery(), \$input);
        foreach (\$data['list'] as &\$row) {
            \$row['menu_ids'] = \$this->menuIdsOf((int) \$row['id']);
        }
        unset(\$row);

        return \$data;
    }

    /** @return array<int, int> */
    public function menuIdsOf(int \$roleId): array
    {
        \$ids = Db::name('role_rule')->alias('rr')
            ->join('rule r', 'r.id = rr.rule_id')
            ->where('rr.role_id', \$roleId)
            ->where('r.type', 'menu')
            ->whereNull('r.deleted_at')
            ->column('r.id');

        return array_values(array_map('intval', \$ids ?: []));
    }

    /** @return array<int, array<string, mixed>> */
    public function menuRules(): array
    {
        return Db::name('rule')->where('type', 'menu')->where('status', 'enabled')->whereNull('deleted_at')
            ->field('id, parent_id, title, node, type, sort')->order('sort', 'asc')->select()->toArray();
    }

    /** @param array<int, int> \$menuIds */
    public function replaceMenuIds(int \$roleId, array \$menuIds): void
    {
        \$menuRuleIds = array_values(array_map('intval', Db::name('rule')
            ->where('type', 'menu')->whereNull('deleted_at')->column('id') ?: []));
        if (\$menuRuleIds !== []) {
            Db::name('role_rule')->where('role_id', \$roleId)->where('rule_id', 'in', \$menuRuleIds)->delete();
        }
        foreach (array_values(array_unique(\$menuIds)) as \$ruleId) {
            \$ruleId = (int) \$ruleId;
            if (\$ruleId > 0 && in_array(\$ruleId, \$menuRuleIds, true)) {
                Db::name('role_rule')->insert([
                    'role_id'    => \$roleId,
                    'rule_id'    => \$ruleId,
                    'created_at' => date('Y-m-d H:i:s'),
                ]);
            }
        }
    }
}
`;

/** 角色控制器：分页列表 / 菜单分配 / CRUD；super 只读，避免把自己锁死。 */
const CORPORATE_ROLE_CONTROLLER = `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\service\\OperationLogger;
use app\\service\\RoleService;
use think\\facade\\Db;

class Role extends \\app\\BaseController
{
    private RoleService \$service;

    public function __construct()
    {
        \$this->service = new RoleService();
    }

    /**
     * 角色列表（分页）
     * @title 角色列表
     */
    public function index()
    {
        return \$this->success(\$this->service->paginate(request()->param()));
    }

    /**
     * 可分配的菜单节点
     * @title 菜单节点列表
     */
    public function menus()
    {
        return \$this->success(\$this->service->menuRules());
    }

    /**
     * 新增角色
     * @title 新增角色
     */
    public function store()
    {
        \$name   = trim((string) request()->param('name', ''));
        \$code   = trim((string) request()->param('code', ''));
        \$remark = trim((string) request()->param('remark', ''));
        \$sort   = (int) request()->param('sort', 0);
        \$status = (string) request()->param('status', 'enabled');
        if (\$name === '' || \$code === '') {
            return \$this->fail(422, '角色名称和标识必填');
        }
        if (preg_match('/^[a-z][a-z0-9_]*$/', \$code) !== 1) {
            return \$this->fail(422, '角色标识只能使用小写字母、数字与下划线');
        }
        if (!in_array(\$status, ['enabled', 'disabled'], true)) {
            return \$this->fail(422, '角色状态无效');
        }
        if (Db::name('role')->where('code', \$code)->whereNull('deleted_at')->count() > 0) {
            return \$this->fail(422, '角色标识已存在');
        }

        \$id = \$this->service->transaction(function () use (\$name, \$code, \$remark, \$sort, \$status) {
            return (int) Db::name('role')->insertGetId([
                'name'       => \$name,
                'code'       => \$code,
                'remark'     => \$remark,
                'sort'       => \$sort,
                'status'     => \$status,
                'created_at' => date('Y-m-d H:i:s'),
            ]);
        });
        OperationLogger::log(request(), 'role.create', 'role', \$id, ['code' => \$code]);

        return \$this->success(['id' => \$id]);
    }

    /**
     * 编辑角色（标识不可修改，super 只读）
     * @title 编辑角色
     */
    public function update(\$id)
    {
        \$id  = (int) \$id;
        \$row = Db::name('role')->where('id', \$id)->whereNull('deleted_at')->find();
        if (!\$row) {
            return \$this->fail(404, '角色不存在');
        }
        if (\$row['code'] === 'super') {
            return \$this->fail(422, '超级管理员角色不可修改');
        }

        \$name   = trim((string) request()->param('name', ''));
        \$remark = trim((string) request()->param('remark', ''));
        \$sort   = (int) request()->param('sort', 0);
        \$status = (string) request()->param('status', 'enabled');
        if (\$name === '') {
            return \$this->fail(422, '角色名称必填');
        }
        if (!in_array(\$status, ['enabled', 'disabled'], true)) {
            return \$this->fail(422, '角色状态无效');
        }

        Db::name('role')->where('id', \$id)->update([
            'name'       => \$name,
            'remark'     => \$remark,
            'sort'       => \$sort,
            'status'     => \$status,
            'updated_at' => date('Y-m-d H:i:s'),
        ]);
        OperationLogger::log(request(), 'role.update', 'role', \$id, ['code' => \$row['code']]);

        return \$this->success(null, 'ok');
    }

    /**
     * 删除角色（super 与已分配给用户的角色不可删）
     * @title 删除角色
     */
    public function delete(\$id)
    {
        \$id  = (int) \$id;
        \$row = Db::name('role')->where('id', \$id)->whereNull('deleted_at')->find();
        if (!\$row) {
            return \$this->fail(404, '角色不存在');
        }
        if (\$row['code'] === 'super') {
            return \$this->fail(422, '超级管理员角色不可删除');
        }
        if (Db::name('admin_role')->where('role_id', \$id)->count() > 0) {
            return \$this->fail(422, '该角色已分配给用户，请先解除分配');
        }

        \$this->service->transaction(function () use (\$id) {
            Db::name('role')->where('id', \$id)->update(['deleted_at' => date('Y-m-d H:i:s')]);
            Db::name('role_rule')->where('role_id', \$id)->delete();
        });
        OperationLogger::log(request(), 'role.delete', 'role', \$id, ['code' => \$row['code']]);

        return \$this->success(null, 'ok');
    }

    /**
     * 给角色分配可见菜单（只写 type=menu 节点）
     * @title 分配角色菜单
     */
    public function assignMenus(\$id)
    {
        \$id  = (int) \$id;
        \$row = Db::name('role')->where('id', \$id)->whereNull('deleted_at')->find();
        if (!\$row) {
            return \$this->fail(404, '角色不存在');
        }
        if (\$row['code'] === 'super') {
            return \$this->fail(422, '超级管理员角色始终可见全部菜单');
        }
        \$menuIds = request()->param('menu_ids', []);
        \$menuIds = is_array(\$menuIds) ? \$menuIds : [];

        \$this->service->transaction(function () use (\$id, \$menuIds) {
            \$this->service->replaceMenuIds(\$id, \$menuIds);
        });
        OperationLogger::log(request(), 'role.menus', 'role', \$id, ['code' => \$row['code']]);

        return \$this->success(null, 'ok');
    }
}
`;

/** 角色管理 API 封装：页面只 import 函数，不写 URL。 */
const CORPORATE_ROLES_API = `import { request } from '../utils/request';

export function listRoles(params) { return request('get', '/api/admin/roles', params); }
export function listMenuRules() { return request('get', '/api/admin/roles/menus'); }
export function createRole(data) { return request('post', '/api/admin/roles', data); }
export function updateRole(id, data) { return request('put', '/api/admin/roles/' + id, data); }
export function deleteRole(id) { return request('delete', '/api/admin/roles/' + id); }
export function assignRoleMenus(id, menuIds) { return request('put', '/api/admin/roles/' + id + '/menus', { menu_ids: menuIds }); }
`;

/** 角色管理页：PageContainer + useTable + PaginationBar + 中文校验；菜单分配只列 menu 节点。 */
const CORPORATE_ROLE_VIEW = `<template>
  <PageContainer title="角色管理" description="管理后台角色与其可见菜单">
    <template #search>
      <el-form inline :model="filters" @submit.prevent="load(1)">
        <el-form-item>
          <el-input v-model="filters.keyword" placeholder="角色名称" clearable class="ctrl" @keyup.enter="load(1)" />
        </el-form-item>
        <el-form-item>
          <el-select v-model="filters.status" placeholder="状态" clearable class="ctrl">
            <el-option label="启用" value="enabled" />
            <el-option label="停用" value="disabled" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="load(1)">查询</el-button></el-form-item>
        <el-form-item><el-button @click="resetFilters">重置</el-button></el-form-item>
      </el-form>
    </template>
    <template #toolbar>
      <el-button type="primary" @click="openCreate">新增角色</el-button>
    </template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="角色名称" />
      <el-table-column prop="code" label="角色标识" />
      <el-table-column prop="sort" label="排序" width="90" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'enabled' ? 'success' : 'info'">{{ row.status === 'enabled' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="300">
        <template #default="{ row }">
          <el-button link type="primary" :disabled="row.code === 'super'" @click="openEdit(row)">编辑</el-button>
          <el-button link type="primary" :disabled="row.code === 'super'" @click="openMenus(row)">分配菜单</el-button>
          <el-button link type="warning" :disabled="row.code === 'super'" @click="toggleStatus(row)">{{ row.status === 'enabled' ? '停用' : '启用' }}</el-button>
          <el-button link type="danger" :disabled="row.code === 'super'" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer>
      <PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" />
    </template>
  </PageContainer>

  <el-dialog v-model="dialog" :title="editing ? '编辑角色' : '新增角色'" width="480px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="角色名称"><el-input v-model="form.name" class="ctrl" /></el-form-item>
      <el-form-item label="角色标识">
        <el-input v-model="form.code" class="ctrl" :disabled="!!editing" placeholder="小写字母、数字、下划线" />
      </el-form-item>
      <el-form-item label="排序"><el-input v-model.number="form.sort" class="ctrl" /></el-form-item>
      <el-form-item label="状态">
        <el-select v-model="form.status" class="ctrl">
          <el-option label="启用" value="enabled" />
          <el-option label="停用" value="disabled" />
        </el-select>
      </el-form-item>
      <el-form-item label="备注"><el-input v-model="form.remark" class="ctrl" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialog = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="menuDialog" :title="'分配菜单：' + menuRoleName" width="720px" class="menu-dialog">
    <div class="menu-toolbar">
      <el-input v-model="menuKeyword" placeholder="筛选栏目" clearable class="ctrl menu-search" @input="filterMenu" />
      <el-checkbox v-model="expandAll" @change="applyExpandAll">展开 / 折叠</el-checkbox>
      <el-checkbox v-model="selectAll" @change="applySelectAll">全选 / 全不选</el-checkbox>
      <el-checkbox v-model="linkage">父子联动</el-checkbox>
    </div>
    <div class="menu-tree-wrap">
      <el-tree
        v-if="menuTree.length"
        ref="menuTreeRef"
        :data="menuTree"
        :props="{ label: 'label', children: 'children' }"
        node-key="id"
        show-checkbox
        :check-strictly="!linkage"
        :filter-node-method="filterMenuNode"
        @check-change="syncMenuIds"
      >
        <template #default="{ data }">
          <span class="menu-tree__node">
            <el-icon class="menu-tree__icon"><component :is="data.children ? FolderOpened : Document" /></el-icon>
            <span>{{ data.label }}</span>
          </span>
        </template>
      </el-tree>
      <div v-else class="menu-empty">暂无可分配栏目，请先执行 php think rule:scan。</div>
    </div>
    <template #footer>
      <span class="menu-count">已选 {{ menuIds.length }} 个栏目</span>
      <el-button @click="menuDialog = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="saveMenus">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Document, FolderOpened } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { formatDateTime } from '../../utils/datetime';
import { useTable } from '../../composables/useTable';
import {
  listRoles, listMenuRules, createRole, updateRole, deleteRole, assignRoleMenus
} from '../../api/roles.api';

const filters = reactive({ keyword: '', status: '' });
const { list, total, page, pageSize, loading, load } = useTable(
  (params) => listRoles({ ...params, ...filters }),
  10
);
const dialog = ref(false);
const menuDialog = ref(false);
const saving = ref(false);
const editing = ref(null);
const menuRoleId = ref(0);
const menuRoleName = ref('');
const menuIds = ref([]);
const menuRules = ref([]);
const form = reactive({ name: '', code: '', remark: '', sort: 0, status: 'enabled' });
const router = useRouter();

// 按路由 meta.group 生成可勾选树；栏目名取自 meta.title（菜单标题唯一数据源）。
// 父级是分组节点，保存时只取叶子 id（getCheckedKeys(true)），不会把分组写进权限。
const menuTree = computed(() => {
  const byNode = new Map(menuRules.value.map((item) => [item.node, item]));
  const roots = [];
  const groups = new Map();
  for (const child of router.options.routes.find((r) => r.path === '/admin')?.children || []) {
    if (!child.meta?.node) continue;
    const rule = byNode.get(child.meta.node);
    if (!rule) continue;
    const leaf = { id: rule.id, label: child.meta.title, node: child.meta.node };
    const group = child.meta?.group;
    if (group) {
      if (!groups.has(group)) {
        const parent = { id: 'group:' + group, label: group, children: [] };
        groups.set(group, parent);
        roots.push(parent);
      }
      groups.get(group).children.push(leaf);
    } else {
      roots.push(leaf);
    }
  }
  return roots;
});
const allLeafIds = computed(() => {
  const ids = [];
  const walk = (nodes) => nodes.forEach((node) => {
    if (node.children) walk(node.children);
    else ids.push(node.id);
  });
  walk(menuTree.value);
  return ids;
});
const allNodeIds = computed(() => {
  const ids = [];
  const walk = (nodes) => nodes.forEach((node) => {
    ids.push(node.id);
    if (node.children) walk(node.children);
  });
  walk(menuTree.value);
  return ids;
});

const menuTreeRef = ref(null);
const menuKeyword = ref('');
const expandAll = ref(true);
const selectAll = ref(false);
const linkage = ref(true);

function filterMenuNode(value, data) {
  if (!value) return true;
  if (String(data.label || '').includes(value)) return true;
  return (data.children || []).some((child) => filterMenuNode(value, child));
}
function filterMenu(value) {
  menuTreeRef.value?.filter(value);
}
function syncMenuIds() {
  menuIds.value = menuTreeRef.value?.getCheckedKeys(true) || [];
}
function setTreeExpandedKeys(keys) {
  const tree = menuTreeRef.value;
  if (!tree) return;
  const expanded = new Set(keys);
  allNodeIds.value.forEach((id) => {
    const node = tree.getNode?.(id);
    if (!node) return;
    if (expanded.has(id)) node.expand?.();
    else node.collapse?.();
  });
}
async function applyExpandAll(checked) {
  await nextTick();
  setTreeExpandedKeys(checked ? allNodeIds.value : []);
}
async function applySelectAll(checked) {
  await nextTick();
  menuTreeRef.value?.setCheckedKeys(checked ? allLeafIds.value : []);
  syncMenuIds();
}

onMounted(async () => {
  try {
    const res = await listMenuRules();
    menuRules.value = res.data || [];
  } catch (e) {
    ElMessage.error(e.message || '菜单节点加载失败');
  }
});

function resetFilters() {
  filters.keyword = '';
  filters.status = '';
  load(1);
}
function openCreate() {
  editing.value = null;
  form.name = '';
  form.code = '';
  form.remark = '';
  form.sort = 0;
  form.status = 'enabled';
  dialog.value = true;
}
function openEdit(row) {
  editing.value = row.id;
  form.name = row.name;
  form.code = row.code;
  form.remark = row.remark || '';
  form.sort = Number(row.sort || 0);
  form.status = row.status;
  dialog.value = true;
}
async function save() {
  if (!form.name || (!editing.value && !form.code)) {
    ElMessage.warning('角色名称与标识必填');
    return;
  }
  saving.value = true;
  try {
    const payload = { name: form.name, remark: form.remark, sort: form.sort, status: form.status };
    if (editing.value) {
      await updateRole(editing.value, payload);
      ElMessage.success('已更新');
    } else {
      await createRole({ ...payload, code: form.code });
      ElMessage.success('已创建');
    }
    dialog.value = false;
    load(1);
  } catch (e) {
    ElMessage.error(e.message || '保存失败');
  } finally {
    saving.value = false;
  }
}
async function openMenus(row) {
  menuRoleId.value = row.id;
  menuRoleName.value = row.name;
  const validIds = new Set(allLeafIds.value);
  menuIds.value = (Array.isArray(row.menu_ids) ? row.menu_ids : []).filter((id) => validIds.has(id));
  menuKeyword.value = '';
  selectAll.value = menuIds.value.length === allLeafIds.value.length;
  menuDialog.value = true;
  await nextTick();
  menuTreeRef.value?.setCheckedKeys(menuIds.value);
  setTreeExpandedKeys(expandAll.value ? allNodeIds.value : []);
}
async function saveMenus() {
  syncMenuIds();
  saving.value = true;
  try {
    await assignRoleMenus(menuRoleId.value, menuIds.value);
    ElMessage.success('菜单已保存');
    menuDialog.value = false;
    load(1);
  } catch (e) {
    ElMessage.error(e.message || '保存失败');
  } finally {
    saving.value = false;
  }
}
async function toggleStatus(row) {
  try {
    await updateRole(row.id, {
      name: row.name,
      remark: row.remark || '',
      sort: row.sort,
      status: row.status === 'enabled' ? 'disabled' : 'enabled'
    });
    ElMessage.success('状态已更新');
    load(1);
  } catch (e) {
    ElMessage.error(e.message || '操作失败');
  }
}
async function remove(row) {
  await ElMessageBox.confirm('确认删除角色 ' + row.name + '？', '提示', { type: 'warning' });
  try {
    await deleteRole(row.id);
    ElMessage.success('已删除');
    load(1);
  } catch (e) {
    ElMessage.error(e.message || '删除失败');
  }
}
</script>

<style scoped>
.menu-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--border-color); }
.menu-search { width: 220px; }
.menu-tree-wrap { min-height: 320px; max-height: 420px; overflow-y: auto; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--card-bg); }
.menu-tree__node { display: inline-flex; align-items: center; gap: 8px; min-height: 28px; }
.menu-tree__icon { color: var(--el-text-color-secondary); }
.menu-count { float: left; color: var(--el-text-color-secondary); font-size: 0.85rem; }
.menu-empty { color: var(--el-text-color-secondary); font-size: 0.85rem; padding: 24px 0; text-align: center; }
</style>
`;

/** 仪表盘统计卡片：路由生成菜单后的后台首页基线，统一令牌配色与统计展示。 */
const CORPORATE_DASHBOARD_VIEW = `<template>
  <PageContainer title="仪表盘" description="内容概览与系统运行状态">
    <div class="dashboard">
      <section class="section">
        <h2 class="section-title">内容概览</h2>
        <div class="card-grid">
          <article class="stat-card stat-card--news">
            <div class="stat-card__icon"><el-icon><Document /></el-icon></div>
            <div class="stat-card__body">
              <div class="stat-card__title">新闻</div>
              <div class="stat-card__value">{{ stats?.news ?? 0 }}</div>
              <div class="stat-card__hint">篇内容</div>
            </div>
          </article>
          <article class="stat-card stat-card--products">
            <div class="stat-card__icon"><el-icon><Goods /></el-icon></div>
            <div class="stat-card__body">
              <div class="stat-card__title">产品</div>
              <div class="stat-card__value">{{ stats?.products ?? 0 }}</div>
              <div class="stat-card__hint">个产品</div>
            </div>
          </article>
          <article class="stat-card stat-card--cases">
            <div class="stat-card__icon"><el-icon><Picture /></el-icon></div>
            <div class="stat-card__body">
              <div class="stat-card__title">案例</div>
              <div class="stat-card__value">{{ stats?.cases ?? 0 }}</div>
              <div class="stat-card__hint">个案例</div>
            </div>
          </article>
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <h2 class="section-title">系统状态</h2>
          <div class="section-actions">
            <el-tag :type="statusMeta.type" effect="dark" size="small">{{ statusMeta.text }}</el-tag>
            <span v-if="system" class="checked-at">检测于 {{ system.checked_at }}</span>
            <el-button size="small" :loading="loading" @click="load">
              <el-icon><Refresh /></el-icon>
              <span>刷新</span>
            </el-button>
          </div>
        </div>

        <el-alert v-if="error" class="system-alert" type="error" :closable="false" :title="error" />

        <template v-if="system">
          <el-alert
            v-for="(notice, index) in system.notices"
            :key="index"
            class="system-alert"
            type="warning"
            :closable="false"
            :title="notice"
          />

          <div class="info-grid">
            <article class="info-card">
              <div class="info-card__title"><el-icon><Coin /></el-icon><span>数据库信息</span></div>
              <el-descriptions :column="2" border size="small">
                <el-descriptions-item label="数据库类型">{{ system.database.type }}</el-descriptions-item>
                <el-descriptions-item label="当前数据库">{{ system.database.name }}</el-descriptions-item>
                <el-descriptions-item label="数据库版本">{{ system.database.version || '-' }}</el-descriptions-item>
                <el-descriptions-item label="字符集">{{ system.database.charset || '-' }}</el-descriptions-item>
                <el-descriptions-item label="表前缀">{{ system.database.prefix || '-' }}</el-descriptions-item>
                <el-descriptions-item label="连接状态">
                  <el-tag :type="system.database.connection === 'ok' ? 'success' : 'danger'" size="small">
                    {{ system.database.connection === 'ok' ? '正常' : '异常' }}
                  </el-tag>
                </el-descriptions-item>
              </el-descriptions>
            </article>

            <article class="info-card">
              <div class="info-card__title"><el-icon><Monitor /></el-icon><span>运行环境</span></div>
              <el-descriptions :column="2" border size="small">
                <el-descriptions-item label="PHP 版本">{{ system.runtime.php_version }}</el-descriptions-item>
                <el-descriptions-item label="框架版本">{{ system.runtime.framework }}</el-descriptions-item>
                <el-descriptions-item label="运行环境">{{ system.runtime.app_env === 'dev' ? '开发' : '生产' }}</el-descriptions-item>
                <el-descriptions-item label="时区">{{ system.runtime.timezone }}</el-descriptions-item>
              </el-descriptions>
            </article>
          </div>

          <article class="info-card info-card--full">
            <div class="info-card__title"><el-icon><Cpu /></el-icon><span>组件支持</span></div>
            <el-table :data="system.components" border size="small" class="component-table">
              <el-table-column prop="name" label="组件" min-width="180" />
              <el-table-column label="类型" width="90">
                <template #default="{ row }">
                  <el-tag :type="row.required ? 'warning' : 'info'" size="small">
                    {{ row.required ? '必需' : '可选' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="支持状态" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.supported ? 'success' : 'danger'" size="small">
                    {{ row.supported ? '已支持' : '未支持' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="note" label="说明" min-width="220" />
            </el-table>
          </article>

          <article class="info-card info-card--full">
            <div class="info-card__title"><el-icon><Tools /></el-icon><span>业务能力</span></div>
            <div class="capability-grid">
              <div class="capability-item">
                <span class="capability-label">文件上传</span>
                <el-tag :type="system.capabilities.upload_enabled ? 'success' : 'warning'" size="small">
                  {{ system.capabilities.upload_enabled ? '已开启' : '已关闭' }}
                </el-tag>
              </div>
              <div class="capability-item">
                <span class="capability-label">启用文件分类</span>
                <strong>{{ system.capabilities.enabled_file_categories }}</strong>
              </div>
              <div class="capability-item">
                <span class="capability-label">日志保留天数</span>
                <strong>{{ system.capabilities.log_retention_days }}</strong>
              </div>
              <div class="capability-item">
                <span class="capability-label">日志清理命令</span>
                <el-tag :type="system.capabilities.log_cleanup_registered ? 'success' : 'warning'" size="small">
                  {{ yesNo(system.capabilities.log_cleanup_registered) }}
                </el-tag>
              </div>
              <div class="capability-item">
                <span class="capability-label">富文本编辑器</span>
                <el-tag :type="system.capabilities.richeditor_enabled ? 'success' : 'warning'" size="small">
                  {{ yesNo(system.capabilities.richeditor_enabled) }}
                </el-tag>
              </div>
              <div class="capability-item">
                <span class="capability-label">上传目录可写</span>
                <el-tag :type="system.capabilities.upload_directory_writable ? 'success' : 'danger'" size="small">
                  {{ yesNo(system.capabilities.upload_directory_writable) }}
                </el-tag>
              </div>
            </div>
          </article>
        </template>
      </section>
    </div>
  </PageContainer>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { Cpu, Coin, Document, Goods, Monitor, Picture, Refresh, Tools } from '@element-plus/icons-vue';
import PageContainer from '../../components/PageContainer.vue';
import { dashboard } from '../../api/dashboard.api';

const stats = ref(null);
const loading = ref(false);
const error = ref('');

const system = computed(() => stats.value?.system ?? null);
const statusMeta = computed(() => {
  if (!system.value) return { text: '未检测', type: 'info' };
  return system.value.status === 'healthy'
    ? { text: '运行正常', type: 'success' }
    : { text: '需要关注', type: 'warning' };
});

function yesNo(value) {
  return value ? '是' : '否';
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const res = await dashboard();
    stats.value = res.data;
  } catch (e) {
    error.value = e.message || '系统信息加载失败';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.dashboard { display: flex; flex-direction: column; gap: 24px; }
.section { display: flex; flex-direction: column; gap: 14px; }
.section-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.section-title { margin: 0; font-size: 15px; font-weight: 600; color: var(--el-text-color-primary); }
.section-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.checked-at { font-size: 12px; color: var(--el-text-color-secondary); }
.card-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.stat-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 112px;
  padding: 18px;
  border: 1px solid var(--border-color);
  border-radius: var(--card-radius);
  background: var(--card-bg);
  box-shadow: var(--card-shadow);
  overflow: hidden;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.stat-card::after {
  content: '';
  position: absolute;
  right: -28px;
  bottom: -52px;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: var(--stat-soft);
  pointer-events: none;
}
.stat-card:hover {
  transform: translateY(-2px);
  border-color: var(--stat-color);
  box-shadow: 0 10px 24px color-mix(in srgb, var(--stat-color) 18%, transparent);
}
.stat-card__icon {
  position: relative;
  z-index: 1;
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: var(--stat-soft);
  color: var(--stat-color);
  font-size: 22px;
}
.stat-card__body { position: relative; z-index: 1; min-width: 0; }
.stat-card__title { font-size: 13px; color: var(--el-text-color-secondary); }
.stat-card__value { margin-top: 6px; font-size: 28px; font-weight: 700; line-height: 1.1; color: var(--el-text-color-primary); }
.stat-card__hint { margin-top: 4px; font-size: 12px; color: var(--el-text-color-secondary); }
.stat-card--news { --stat-color: var(--el-color-primary); --stat-soft: var(--el-color-primary-light-9); }
.stat-card--products { --stat-color: var(--el-color-success); --stat-soft: var(--el-color-success-light-9); }
.stat-card--cases { --stat-color: var(--el-color-warning); --stat-soft: var(--el-color-warning-light-9); }
.info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 16px; }
.info-card {
  min-width: 0;
  padding: 18px;
  border: 1px solid var(--border-color);
  border-radius: var(--card-radius);
  background: var(--card-bg);
  box-shadow: var(--card-shadow);
}
.info-card--full { grid-column: 1 / -1; }
.info-card__title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.system-alert { margin-bottom: 12px; }
.component-table { width: 100%; }
.capability-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
.capability-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}
.capability-label { font-size: 13px; color: var(--el-text-color-regular); }
.capability-item strong { font-size: 16px; color: var(--el-text-color-primary); }
@media (max-width: 768px) {
  .info-grid { grid-template-columns: 1fr; }
}
</style>
`;

/** 开源富文本编辑器：全局唯一配置与销毁，供新闻/产品表单复用。 */
const CORPORATE_RICH_EDITOR = `<template>
  <div class="rich-editor">
    <Toolbar :editor="editorRef" :defaultConfig="toolbarConfig" mode="default" />
    <Editor v-model="innerValue" :defaultConfig="editorConfig" mode="default" @onCreated="handleCreated" />
  </div>
</template>
<script setup>
import { computed, onBeforeUnmount, shallowRef } from 'vue';
import { ElMessage } from 'element-plus';
import '@wangeditor/editor/dist/css/style.css';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import { uploadFile } from '../api/file.api';
const props = defineProps({ modelValue: { type: String, default: '' } });
const emit = defineEmits(['update:modelValue']);
const innerValue = computed({ get: () => props.modelValue, set: (value) => emit('update:modelValue', value) });
const editorRef = shallowRef(null);
const toolbarConfig = { excludeMenuKeys: ['uploadVideo'] };
const editorConfig = { placeholder: '请输入详细内容…', MENU_CONF: { uploadImage: { customUpload(file, insertFn) { uploadEditorImage(file, insertFn); } } } };
async function uploadEditorImage(file, insertFn) {
  try {
    const res = await uploadFile(file, 'image');
    const data = res.data || {};
    insertFn(data.url, data.original_name || '', data.url);
  } catch (e) { ElMessage.error(e.message || '图片上传失败'); }
}
function handleCreated(editor) { editorRef.value = editor; }
onBeforeUnmount(() => { if (editorRef.value) editorRef.value.destroy(); editorRef.value = null; });
</script>
<style scoped>
.rich-editor { border: 1px solid var(--border-color); border-radius: var(--ctrl-radius); overflow: hidden; background: #fff; }
.rich-editor :deep(.w-e-toolbar) { border-bottom: 1px solid var(--border-color); flex-wrap: wrap; }
.rich-editor :deep(.w-e-text-container),
.rich-editor :deep(.w-e-scroll),
.rich-editor :deep([data-slate-editor]) { min-height: 320px; }
.rich-editor :deep(.w-e-text-container [data-slate-editor]) { padding: 12px 16px; line-height: 1.7; }
</style>
`;

/** 新闻独立表单页：完整字段 + 富文本编辑器。 */
const CORPORATE_NEWS_FORM = `<template>
  <PageContainer :title="isEdit ? '编辑新闻' : '新增新闻'" description="完整字段与富文本内容">
    <template #actions>
      <el-button @click="router.push('/admin/news')">返回列表</el-button>
      <el-button type="primary" :loading="saving" @click="save">保存新闻</el-button>
    </template>
    <el-form :model="form" label-width="100px">
      <el-form-item label="标题"><el-input v-model="form.title" maxlength="200" show-word-limit /></el-form-item>
      <el-form-item label="分类"><el-select v-model="form.category_id" class="ctrl wide"><el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
      <el-form-item label="摘要"><el-input v-model="form.summary" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
      <el-form-item label="封面图">
        <div class="cover-field">
          <img v-if="form.cover_image" class="cover-preview" :src="form.cover_image" alt="封面预览" />
          <div v-else class="cover-placeholder">未选择封面</div>
          <div class="cover-actions">
            <div class="cover-buttons">
              <el-button @click="coverPicker.open('image')">从文件管理选择</el-button>
              <el-button @click="triggerCoverUpload">本地上传</el-button>
              <input ref="coverInput" type="file" accept="image/*" hidden @change="uploadCover" />
            </div>
            <el-input class="cover-url" v-model="form.cover_image" readonly placeholder="请先选择或上传封面图" />
          </div>
        </div>
      </el-form-item>
      <el-form-item label="状态"><el-radio-group v-model="form.status" class="status-radios"><el-radio v-for="opt in statusOptions('news')" :key="opt.value" :value="opt.value">{{ opt.label }}</el-radio></el-radio-group></el-form-item>
      <el-form-item label="内容"><RichTextEditor v-model="form.content" /></el-form-item>
    </el-form>
    <FilePicker ref="coverPicker" title="选择封面图片" :categories="['image']" @select="onCoverSelected" />
  </PageContainer>
</template>
<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import RichTextEditor from '../../components/RichTextEditor.vue';
import FilePicker from '../../components/FilePicker.vue';
import { statusOptions } from '../../utils/status';
import { getNews, createNews, updateNews } from '../../api/news.api';
import { listCategories } from '../../api/category.api';
import { uploadFile } from '../../api/file.api';
const route = useRoute();
const router = useRouter();
const id = computed(() => Number(route.params.id || 0));
const isEdit = computed(() => id.value > 0);
const saving = ref(false);
const categories = ref([]);
const form = reactive({ title: '', category_id: 0, summary: '', cover_image: '', status: 'draft', content: '' });
const coverPicker = ref(null);
const coverInput = ref(null);
onMounted(async () => {
  const catRes = await listCategories();
  categories.value = catRes.data || [];
  if (!isEdit.value && categories.value.length) form.category_id = categories.value[0].id;
  if (isEdit.value) {
    const res = await getNews(id.value);
    Object.assign(form, {
      title: res.data?.title || '', category_id: Number(res.data?.category_id) || 0,
      summary: res.data?.summary || '', cover_image: res.data?.cover_image || '',
      status: res.data?.status || 'draft', content: res.data?.content || ''
    });
  }
});
function onCoverSelected(url) { form.cover_image = url || ''; }
function triggerCoverUpload() { if (coverInput.value) coverInput.value.click(); }
async function uploadCover(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const res = await uploadFile(file, 'image');
    form.cover_image = res.data?.url || '';
    ElMessage.success('封面已上传');
  } catch (e) { ElMessage.error(e.message || '封面上传失败'); }
  finally { event.target.value = ''; }
}
async function save() {
  if (!form.title) { ElMessage.warning('请填写标题'); return; }
  saving.value = true;
  try {
    if (isEdit.value) await updateNews(id.value, Object.assign({}, form));
    else await createNews(Object.assign({}, form));
    ElMessage.success(isEdit.value ? '已更新' : '已新增');
    router.push('/admin/news');
  } catch (e) { ElMessage.error(e.message || '保存失败'); }
  finally { saving.value = false; }
}
</script>
<style scoped>
.editor-item :deep(.el-form-item__content) { min-width: 0; }
.cover-field { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 12px; width: 100%; align-items: start; }
.cover-preview { width: 120px; height: 80px; object-fit: cover; border: 1px solid var(--border-color); border-radius: 6px; }
.cover-placeholder { width: 120px; height: 80px; display: flex; align-items: center; justify-content: center; border: 1px dashed var(--border-color); border-radius: 6px; color: var(--el-text-color-secondary); font-size: 12px; }
.cover-actions { min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--ctrl-radius); background: var(--el-fill-color-lighter); }
.cover-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
.cover-buttons .el-button { margin-left: 0; }
.cover-url :deep(.el-input__wrapper) { background: var(--el-fill-color-blank); }
.status-radios { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.status-radios :deep(.el-radio) { margin-right: 0; }
</style>
`;

/** 产品独立表单页：完整字段 + 富文本编辑器。 */
const CORPORATE_PRODUCT_FORM = `<template>
  <PageContainer :title="isEdit ? '编辑产品' : '新增产品'" description="完整字段与富文本内容">
    <template #actions>
      <el-button @click="router.push('/admin/products')">返回列表</el-button>
      <el-button type="primary" :loading="saving" @click="save">保存产品</el-button>
    </template>
    <el-form :model="form" label-width="100px">
      <el-form-item label="名称"><el-input v-model="form.name" maxlength="200" show-word-limit /></el-form-item>
      <el-form-item label="分类">
        <el-select v-model="form.category_id" class="ctrl" placeholder="请选择产品分类" filterable>
          <el-option v-for="item in categoryOptions" :key="item.id" :label="item.path || item.name" :value="Number(item.id)" />
        </el-select>
      </el-form-item>
      <el-form-item label="摘要"><el-input v-model="form.summary" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
      <el-form-item label="封面图">
        <div class="cover-field">
          <img v-if="form.cover_image" class="cover-preview" :src="form.cover_image" alt="封面预览" />
          <div v-else class="cover-placeholder">未选择封面</div>
          <div class="cover-actions">
            <div class="cover-buttons">
              <el-button @click="coverPicker.open('image')">从文件管理选择</el-button>
              <el-button @click="triggerCoverUpload">本地上传</el-button>
              <input ref="coverInput" type="file" accept="image/*" hidden @change="uploadCover" />
            </div>
            <el-input class="cover-url" v-model="form.cover_image" readonly placeholder="请先选择或上传封面图" />
          </div>
        </div>
      </el-form-item>
      <el-form-item label="状态"><el-radio-group v-model="form.status" class="status-radios"><el-radio v-for="opt in statusOptions('product')" :key="opt.value" :value="opt.value">{{ opt.label }}</el-radio></el-radio-group></el-form-item>
      <el-form-item label="推荐"><el-switch v-model="form.featured" :active-value="1" :inactive-value="0" /></el-form-item>
      <el-form-item label="内容"><RichTextEditor v-model="form.content" /></el-form-item>
    </el-form>
    <FilePicker ref="coverPicker" title="选择封面图片" :categories="['image']" @select="onCoverSelected" />
  </PageContainer>
</template>
<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import RichTextEditor from '../../components/RichTextEditor.vue';
import FilePicker from '../../components/FilePicker.vue';
import { statusOptions } from '../../utils/status';
import { getProduct, createProduct, updateProduct } from '../../api/product.api';
import { productCategoryOptions } from '../../api/product-category.api';
import { uploadFile } from '../../api/file.api';
const route = useRoute();
const router = useRouter();
const id = computed(() => Number(route.params.id || 0));
const isEdit = computed(() => id.value > 0);
const saving = ref(false);
const categoryOptions = ref([]);
const form = reactive({ name: '', category_id: 0, category: '', summary: '', cover_image: '', status: 'on_sale', featured: 0, content: '' });
const coverPicker = ref(null);
const coverInput = ref(null);
onMounted(async () => {
  categoryOptions.value = await productCategoryOptions();
  if (!isEdit.value) return;
  const res = await getProduct(id.value);
  Object.assign(form, {
    name: res.data?.name || '', category_id: Number(res.data?.category_id) || 0, category: res.data?.category || '',
    summary: res.data?.summary || '', cover_image: res.data?.cover_image || '',
    status: res.data?.status || 'on_sale', featured: Number(res.data?.featured) || 0,
    content: res.data?.content || ''
  });
});
function onCoverSelected(url) { form.cover_image = url || ''; }
function triggerCoverUpload() { if (coverInput.value) coverInput.value.click(); }
async function uploadCover(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const res = await uploadFile(file, 'image');
    form.cover_image = res.data?.url || '';
    ElMessage.success('封面已上传');
  } catch (e) { ElMessage.error(e.message || '封面上传失败'); }
  finally { event.target.value = ''; }
}
async function save() {
  if (!form.name) { ElMessage.warning('请填写名称'); return; }
  if (!form.category_id) { ElMessage.warning('请选择产品分类'); return; }
  saving.value = true;
  try {
    if (isEdit.value) await updateProduct(id.value, Object.assign({}, form));
    else await createProduct(Object.assign({}, form));
    ElMessage.success(isEdit.value ? '已更新' : '已新增');
    router.push('/admin/products');
  } catch (e) { ElMessage.error(e.message || '保存失败'); }
  finally { saving.value = false; }
}
</script>
<style scoped>
.editor-item :deep(.el-form-item__content) { min-width: 0; }
.cover-field { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 12px; width: 100%; align-items: start; }
.cover-preview { width: 120px; height: 80px; object-fit: cover; border: 1px solid var(--border-color); border-radius: 6px; }
.cover-placeholder { width: 120px; height: 80px; display: flex; align-items: center; justify-content: center; border: 1px dashed var(--border-color); border-radius: 6px; color: var(--el-text-color-secondary); font-size: 12px; }
.cover-actions { min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--ctrl-radius); background: var(--el-fill-color-lighter); }
.cover-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
.cover-buttons .el-button { margin-left: 0; }
.cover-url :deep(.el-input__wrapper) { background: var(--el-fill-color-blank); }
.status-radios { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.status-radios :deep(.el-radio) { margin-right: 0; }
</style>
`;

/** 菜单图标兜底：meta.icon 优先，路径映射其次，最后统一 Document。 */
const CORPORATE_MENU_ICONS = `import { Odometer, Document, Files, FolderOpened, Goods, Lock, Picture, Setting, Tickets, Tools, User } from '@element-plus/icons-vue';

const ICONS = { dashboard: Odometer, news: Document, categories: Files, 'product-categories': Files, products: Goods, cases: Picture, files: FolderOpened, settings: Tools, 'system-settings': Setting, users: User, roles: Lock, profile: User, logs: Tickets };

export function resolveMenuIcon(item) {
  const icon = item?.meta?.icon;
  if (icon) return icon;
  return ICONS[item?.path] || Document;
}
`;

/** 当前管理员状态：路由守卫写入，布局读取，替代固定“管理员”。 */
const CORPORATE_ADMIN_STATE = `import { reactive } from 'vue';

export const currentAdmin = reactive({ id: 0, username: '', menus: [], isSuper: false });

export function setCurrentAdmin(admin) {
  currentAdmin.id = Number(admin?.id || 0);
  currentAdmin.username = String(admin?.username || '');
  currentAdmin.menus = Array.isArray(admin?.menus) ? [...admin.menus] : [];
  currentAdmin.isSuper = Boolean(admin?.is_super);
}

export function clearCurrentAdmin() {
  setCurrentAdmin(null);
}

// 登录落点：按当前角色落到首个可见后台页；无 node 的用户中心对所有登录用户可见。
export function firstAllowedAdminPath(routes, fallback = '/admin/profile') {
  const allowed = new Set(currentAdmin.menus || []);
  const admin = (routes || []).find((r) => r.path === '/admin');
  const visible = (admin?.children || []).filter((c) => c.meta?.title && !c.meta?.hidden
    && (!c.meta?.node || currentAdmin.isSuper || allowed.has(c.meta.node)));
  const first = visible[0];
  return first ? '/admin/' + String(first.path || '').replace(/^\//, '') : fallback;
}
`;

/** 后台统一时间格式化（2026-12-03 固化）：可空 DATETIME 必须可见且空安全。 */
const CORPORATE_DATETIME_UTIL = `export function formatDateTime(value) {
  if (value === null || value === undefined || value === '') return '-';
  const source = typeof value === 'number' ? value : String(value).replace(/-/g, '/');
  const date = value instanceof Date ? value : new Date(source);
  if (Number.isNaN(date.getTime())) return '-';
  const pad = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}
`;

/** 统一状态映射（2026-12-03 固化）：禁止列表直接显示 published/on_sale 等原始枚举。 */
const CORPORATE_STATUS_UTIL = `export const STATUS_META = {
  news: { draft: { label: '草稿', type: 'info' }, published: { label: '发布', type: 'success' } },
  product: { on_sale: { label: '上架', type: 'success' }, off_sale: { label: '下架', type: 'info' } },
  case: { draft: { label: '草稿', type: 'info' }, published: { label: '发布', type: 'success' } }
};

export function statusMeta(kind, value) {
  const map = STATUS_META[kind] || {};
  return map[value] || { label: value || '-', type: 'info' };
}
`;

const CORPORATE_STATUS_TAG = `<template>
  <el-tag :type="meta.type" size="small">{{ meta.label }}</el-tag>
</template>

<script setup>
import { computed } from 'vue';
import { statusMeta } from '../utils/status';
const props = defineProps({ kind: { type: String, required: true }, value: { type: [String, Number], default: '' } });
const meta = computed(() => statusMeta(props.kind, props.value));
</script>
`;

/** 新闻列表：写操作跳转独立表单页，列表只负责查询/删除。 */
const CORPORATE_NEWS_INDEX = `<template>
  <PageContainer title="新闻管理" description="管理已发布与草稿新闻">
    <template #search>
      <el-form inline :model="filters" @submit.prevent="load(1)">
        <el-form-item><el-input v-model="filters.keyword" placeholder="按标题搜索" clearable class="ctrl" @keyup.enter="load(1)" /></el-form-item>
        <el-form-item><el-button type="primary" @click="load(1)">查询</el-button></el-form-item>
      </el-form>
    </template>
    <template #toolbar><el-button type="primary" @click="openCreate">新增新闻</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="标题" />
      <el-table-column label="状态" width="100"><template #default="{ row }"><StatusTag kind="news" :value="row.status" /></template></el-table-column>
      <el-table-column label="时间" width="180"><template #default="{ row }">{{ formatDateTime(row.published_at || row.created_at) }}</template></el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" /></template>
  </PageContainer>
</template>
<script setup>
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import StatusTag from '../../components/StatusTag.vue';
import { useTable } from '../../composables/useTable';
import { formatDateTime } from '../../utils/datetime';
import { listNews, deleteNews } from '../../api/news.api';
const router = useRouter();
const filters = reactive({ keyword: '' });
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listNews({ ...params, ...filters }), 10);
function openCreate() { router.push('/admin/news/create'); }
function openEdit(row) { router.push('/admin/news/edit/' + row.id); }
async function remove(row) {
  try {
    await ElMessageBox.confirm('确认删除新闻「' + row.title + '」？', '提示', { type: 'warning' });
    await deleteNews(row.id);
    ElMessage.success('已删除');
    load(page.value);
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败');
  }
}
</script>
`;

/** 产品列表：写操作跳转独立表单页，列表只负责查询/删除。 */
const CORPORATE_PRODUCTS_INDEX = `<template>
  <PageContainer title="产品管理" description="管理上架产品">
    <template #search>
      <el-form inline :model="filters" @submit.prevent="search">
        <el-form-item>
          <el-select v-model="filters.category_id" class="ctrl" placeholder="全部分类" clearable @change="search">
            <el-option v-for="item in categoryOptions" :key="item.id" :label="item.path || item.name" :value="Number(item.id)" />
          </el-select>
        </el-form-item>
        <el-form-item><el-input v-model="filters.keyword" class="ctrl" placeholder="搜索产品名称" clearable @keyup.enter="search" /></el-form-item>
        <el-form-item><el-button type="primary" @click="search">查询</el-button></el-form-item>
      </el-form>
    </template>
    <template #toolbar><el-button type="primary" @click="openCreate">新增产品</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="产品名称" />
      <el-table-column prop="category_name" label="分类" />
      <el-table-column label="状态" width="100"><template #default="{ row }"><StatusTag kind="product" :value="row.status" /></template></el-table-column>
      <el-table-column label="时间" width="180"><template #default="{ row }">{{ formatDateTime(row.published_at || row.created_at) }}</template></el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" /></template>
  </PageContainer>
</template>
<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import StatusTag from '../../components/StatusTag.vue';
import { useTable } from '../../composables/useTable';
import { formatDateTime } from '../../utils/datetime';
import { listProducts, deleteProduct } from '../../api/product.api';
import { productCategoryOptions } from '../../api/product-category.api';
const router = useRouter();
const filters = reactive({ category_id: '', keyword: '' });
const categoryOptions = ref([]);
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listProducts({ ...params, ...filters }), 10);
function search() { load(1); }
onMounted(async () => {
  categoryOptions.value = await productCategoryOptions();
});
function openCreate() { router.push('/admin/products/create'); }
function openEdit(row) { router.push('/admin/products/edit/' + row.id); }
async function remove(row) {
  try {
    await ElMessageBox.confirm('确认删除产品「' + row.name + '」？', '提示', { type: 'warning' });
    await deleteProduct(row.id);
    ElMessage.success('已删除');
    load(page.value);
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败');
  }
}
</script>
`;

const CORPORATE_CASES_INDEX = `<template>
  <PageContainer title="案例管理" description="管理客户案例">
    <template #search><el-button type="primary" @click="openCreate">新增案例</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="案例标题" />
      <el-table-column prop="client" label="客户" />
      <el-table-column label="状态" width="100"><template #default="{ row }"><StatusTag kind="case" :value="row.status" /></template></el-table-column>
      <el-table-column label="时间" width="180"><template #default="{ row }">{{ formatDateTime(row.published_at || row.created_at) }}</template></el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" /></template>
  </PageContainer>
  <el-dialog v-model="dialog" :title="editing ? '编辑案例' : '新增案例'" width="520px">
    <el-form :model="form" label-width="80px">
      <el-form-item label="标题"><el-input v-model="form.title" /></el-form-item>
      <el-form-item label="客户"><el-input v-model="form.client" /></el-form-item>
      <el-form-item label="状态"><el-select v-model="form.status" style="width:100%"><el-option label="发布" value="published" /><el-option label="草稿" value="draft" /></el-select></el-form-item>
    </el-form>
    <template #footer><el-button @click="dialog = false">取消</el-button><el-button type="primary" :loading="saving" @click="save">确定</el-button></template>
  </el-dialog>
</template>
<script setup>
import { reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import StatusTag from '../../components/StatusTag.vue';
import { formatDateTime } from '../../utils/datetime';
import { useTable } from '../../composables/useTable';
import { listCases, createCase, updateCase, deleteCase } from '../../api/case.api';
const { list, total, page, pageSize, loading, load } = useTable((params) => listCases(params), 10);
const dialog = ref(false);
const saving = ref(false);
const editing = ref(null);
const form = reactive({ title: '', client: '', status: 'published' });
function openCreate() {
  editing.value = null;
  form.title = ''; form.client = ''; form.status = 'published';
  dialog.value = true;
}
function openEdit(row) {
  editing.value = row.id;
  form.title = row.title || ''; form.client = row.client || ''; form.status = row.status || 'published';
  dialog.value = true;
}
async function save() {
  if (!form.title) { ElMessage.warning('请填写标题'); return; }
  saving.value = true;
  try {
    if (editing.value) await updateCase(editing.value, { ...form });
    else await createCase({ ...form });
    ElMessage.success(editing.value ? '已更新' : '已新增');
    dialog.value = false; load(1);
  } catch (e) { ElMessage.error(e.message); }
  finally { saving.value = false; }
}
async function remove(row) {
  await ElMessageBox.confirm('确认删除案例「' + row.title + '」？', '提示', { type: 'warning' });
  await deleteCase(row.id);
  ElMessage.success('已删除'); load(1);
}
</script>
`;

const CORPORATE_CATEGORIES_INDEX = `<template>
  <PageContainer title="新闻分类" description="管理新闻分类">
    <template #search><el-button type="primary" @click="openCreate">新增分类</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="分类名称" />
      <el-table-column prop="sort" label="排序" width="100" />
      <el-table-column label="创建时间" width="180"><template #default="{ row }">{{ formatDateTime(row.created_at) }}</template></el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </PageContainer>
  <el-dialog v-model="dialog" :title="editing ? '编辑分类' : '新增分类'" width="420px">
    <el-form :model="form" label-width="80px">
      <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
      <el-form-item label="排序"><el-input-number v-model="form.sort" /></el-form-item>
    </el-form>
    <template #footer><el-button @click="dialog = false">取消</el-button><el-button type="primary" :loading="saving" @click="save">确定</el-button></template>
  </el-dialog>
</template>
<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import { formatDateTime } from '../../utils/datetime';
import { listCategories, createCategory, updateCategory, deleteCategory } from '../../api/category.api';
const list = ref([]);
const loading = ref(false);
const dialog = ref(false);
const saving = ref(false);
const editing = ref(null);
const form = reactive({ name: '', sort: 0 });
async function load() {
  loading.value = true;
  try { const res = await listCategories(); list.value = res.data; }
  finally { loading.value = false; }
}
function openCreate() {
  editing.value = null; form.name = ''; form.sort = 0; dialog.value = true;
}
function openEdit(row) {
  editing.value = row.id; form.name = row.name || ''; form.sort = Number(row.sort) || 0; dialog.value = true;
}
async function save() {
  if (!form.name) { ElMessage.warning('请填写名称'); return; }
  saving.value = true;
  try {
    if (editing.value) await updateCategory(editing.value, { ...form });
    else await createCategory({ ...form });
    ElMessage.success(editing.value ? '已更新' : '已新增');
    dialog.value = false; await load();
  } catch (e) { ElMessage.error(e.message); }
  finally { saving.value = false; }
}
async function remove(row) {
  await ElMessageBox.confirm('确认删除分类「' + row.name + '」？', '提示', { type: 'warning' });
  await deleteCategory(row.id);
  ElMessage.success('已删除'); await load();
}
onMounted(load);
</script>
`;

/** 契约 §8.1 统一页面壳：照抄云仓，后台列表页固化模板依赖它。 */
const PAGE_CONTAINER = `<template>
  <div class="page-container">
    <div v-if="title || $slots.header || $slots.actions" class="page-header">
      <div>
        <slot name="header">
          <div class="page-header__title">{{ title }}</div>
          <div v-if="description" class="page-header__desc">{{ description }}</div>
        </slot>
      </div>
      <div v-if="$slots.actions" class="page-header__actions">
        <slot name="actions" />
      </div>
    </div>

    <div v-if="$slots.search" class="page-search">
      <slot name="search" />
    </div>

    <div v-if="$slots.toolbar" class="page-toolbar">
      <slot name="toolbar" />
    </div>

    <slot />

    <div v-if="$slots.footer" class="page-footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' }
});
</script>
`;

/** 契约 §8.2/§8.5 布局令牌 + 页面壳样式：照抄云仓 tokens.css，品牌色改用 visual_spec。 */
const ADMIN_TOKENS = `:root {
  --ctrl-width: 150px;
  --stack-gap: 16px;
  --form-narrow-max: 640px;
  --page-padding: 20px;
  --page-gap: 16px;
  --page-bg: transparent;
  --brand-color: __PUBLIC_BRAND__;
  --aside-width: 220px;
  --aside-bg: #1e293b;
  --aside-text: #cbd5e1;
  --aside-active: #60a5fa;
  --header-bg: #ffffff;
  --header-height: 60px;
  --content-bg: #f1f5f9;
  --card-bg: #ffffff;
  --card-radius: 10px;
  --card-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
  --border-color: #e5e7eb;
  --ctrl-radius: 8px;
  --focus-ring: 0 0 0 3px color-mix(in srgb, var(--brand-color) 16%, transparent);
  --focus-border: 0 0 0 1px var(--brand-color) inset;
  --hover-border: 0 0 0 1px color-mix(in srgb, var(--brand-color) 40%, transparent) inset;
  --idle-border: 0 0 0 1px var(--border-color) inset;
}

*, *::before, *::after { box-sizing: border-box; }
html, body, #app { height: 100%; }
body { margin: 0; padding: 0; background: var(--content-bg); }
.ctrl { width: var(--ctrl-width); }
.stack-gap { margin-top: var(--stack-gap); }
.form-narrow { max-width: var(--form-narrow-max); }

.page-container {
  display: flex; flex-direction: column; gap: var(--page-gap);
  margin: var(--page-padding); padding: var(--page-padding);
  background: var(--card-bg); border-radius: var(--card-radius); box-shadow: var(--card-shadow);
}
.page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.page-header__title { font-size: 18px; font-weight: 600; line-height: 1.3; }
.page-header__desc { margin-top: 4px; font-size: 13px; color: var(--el-text-color-secondary); }
.page-header__actions { display: flex; align-items: center; gap: 8px; }
.page-search { border-bottom: 1px solid var(--border-color); padding-bottom: var(--page-gap); }
.page-search .el-form--inline { display: flex; flex-wrap: wrap; row-gap: 12px; align-items: center; }
.page-search .el-form-item { margin-right: 20px; margin-bottom: 0; }
.page-search .el-form-item:last-child { margin-right: 0; }
.page-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.page-footer { margin-top: 0; padding-top: var(--stack-gap); border-top: 1px solid var(--border-color); display: flex; justify-content: flex-end; }
`;

const CORPORATE_COMMON_PHP = `<?php
declare(strict_types=1);

if (!function_exists('now')) {
    function now(?int $timestamp = null): string
    {
        return date('Y-m-d H:i:s', $timestamp ?? time());
    }
}

if (!function_exists('is_blank')) {
    function is_blank($value): bool
    {
        return $value === null || (is_string($value) && trim($value) === '');
    }
}

if (!function_exists('format_date')) {
    /** 安全格式化可空日期；模板禁止直接对 published_at 使用 |date。 */
    function format_date($value, string $format = 'Y-m-d'): string
    {
        if (is_blank($value)) {
            return '';
        }
        $timestamp = is_numeric($value) ? (int) $value : strtotime((string) $value);

        return $timestamp === false ? '' : date($format, $timestamp);
    }
}
`;

/**
 * 企业官网建表脚本（包层固化，覆盖模型产出）。
 * 关键：骨架 BaseModel 全局启用 SoftDelete，所有表必须有 deleted_at；
 * settings 用 setting_key/setting_value（与 SettingService 一致）。
 * 2026-12-03 修复：模型产出的 schema 曾缺 deleted_at，导致首页 500。
 */
const SCHEMA_SQL = `-- 企业官网内容管理系统 MySQL 8.4 表结构（骨架固化，2026-12-03）
-- 使用前请确保数据库 corporate_site 已创建，应用用户为 corporate_app

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS \`yc_news_categories\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(100) NOT NULL,
  \`sort\` INT NOT NULL DEFAULT 0,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_news\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`title\` VARCHAR(200) NOT NULL,
  \`category_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`summary\` VARCHAR(500) DEFAULT NULL,
  \`content\` TEXT,
  \`cover_image\` VARCHAR(255) DEFAULT NULL,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'published',
  \`published_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_news_category\` (\`category_id\`),
  KEY \`idx_news_status_published\` (\`status\`, \`published_at\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_product_categories\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`parent_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`level\` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  \`path\` VARCHAR(500) NOT NULL DEFAULT '',
  \`name\` VARCHAR(100) NOT NULL,
  \`sort\` INT NOT NULL DEFAULT 0,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'enabled',
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_product_category_name\` (\`name\`, \`deleted_at\`),
  KEY \`idx_product_category_status\` (\`status\`, \`sort\`),
  KEY \`idx_product_categories_parent\` (\`parent_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_products\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(200) NOT NULL,
  \`category\` VARCHAR(50) DEFAULT NULL,
  \`category_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`ancestor_ids\` VARCHAR(500) NOT NULL DEFAULT '',
  \`summary\` VARCHAR(500) DEFAULT NULL,
  \`content\` TEXT,
  \`cover_image\` VARCHAR(255) DEFAULT NULL,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'on_sale',
  \`featured\` TINYINT NOT NULL DEFAULT 0,
  \`published_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_products_category\` (\`category_id\`),
  KEY \`idx_products_ancestors\` (\`ancestor_ids\`),
  KEY \`idx_products_status\` (\`status\`),
  KEY \`idx_products_featured\` (\`featured\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_cases\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`title\` VARCHAR(200) NOT NULL,
  \`client\` VARCHAR(100) DEFAULT NULL,
  \`summary\` VARCHAR(500) DEFAULT NULL,
  \`content\` TEXT,
  \`cover_image\` VARCHAR(255) DEFAULT NULL,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'published',
  \`featured\` TINYINT NOT NULL DEFAULT 0,
  \`published_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_cases_status\` (\`status\`),
  KEY \`idx_cases_featured\` (\`featured\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_files\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`category\` VARCHAR(20) NOT NULL DEFAULT 'image' COMMENT 'image/video/audio/document',
  \`original_name\` VARCHAR(255) NOT NULL,
  \`saved_name\` VARCHAR(255) NOT NULL,
  \`path\` VARCHAR(500) NOT NULL,
  \`url\` VARCHAR(500) NOT NULL,
  \`mime\` VARCHAR(100) DEFAULT NULL,
  \`ext\` VARCHAR(20) DEFAULT NULL,
  \`size\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`width\` INT NOT NULL DEFAULT 0,
  \`height\` INT NOT NULL DEFAULT 0,
  \`hash\` VARCHAR(64) NOT NULL,
  \`uploader_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_files_category\` (\`category\`),
  KEY \`idx_files_hash\` (\`hash\`),
  KEY \`idx_files_created\` (\`created_at\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文件资源库';

CREATE TABLE IF NOT EXISTS \`yc_operation_logs\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`admin_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '操作管理员ID',
  \`action\` VARCHAR(100) NOT NULL COMMENT '操作动作',
  \`target_type\` VARCHAR(50) DEFAULT NULL COMMENT '对象类型',
  \`target_id\` BIGINT UNSIGNED DEFAULT NULL COMMENT '对象ID',
  \`detail\` TEXT COMMENT '操作摘要JSON',
  \`ip\` VARCHAR(64) DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_operation_logs_admin\` (\`admin_id\`),
  KEY \`idx_operation_logs_created\` (\`created_at\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='后台操作日志';

CREATE TABLE IF NOT EXISTS \`yc_settings\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`setting_key\` VARCHAR(100) NOT NULL,
  \`setting_value\` TEXT,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_settings_key\` (\`setting_key\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`yc_admins\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`username\` VARCHAR(100) NOT NULL,
  \`password_hash\` VARCHAR(255) NOT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_admins_username\` (\`username\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- RBAC 四表（2026-12-03 用户确认：默认有角色体系，角色可从后台继续新增）
CREATE TABLE IF NOT EXISTS \`yc_role\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(64) NOT NULL COMMENT '角色名称',
  \`code\` VARCHAR(64) NOT NULL COMMENT '角色标识，权限判断用',
  \`remark\` VARCHAR(255) NULL DEFAULT NULL,
  \`sort\` INT NOT NULL DEFAULT 0,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'enabled' COMMENT 'enabled/disabled',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  \`deleted_at\` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_role_code\` (\`code\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色';

CREATE TABLE IF NOT EXISTS \`yc_rule\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`parent_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '父节点，0 为根',
  \`title\` VARCHAR(64) NOT NULL COMMENT '节点标题',
  \`node\` VARCHAR(255) NOT NULL COMMENT '权限节点，如 news/index',
  \`type\` VARCHAR(20) NOT NULL DEFAULT 'menu' COMMENT 'menu/action',
  \`sort\` INT NOT NULL DEFAULT 0,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'enabled' COMMENT 'enabled/disabled',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  \`deleted_at\` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_rule_node\` (\`node\`),
  KEY \`idx_rule_parent\` (\`parent_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='权限节点';

CREATE TABLE IF NOT EXISTS \`yc_admin_role\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`admin_id\` BIGINT UNSIGNED NOT NULL,
  \`role_id\` BIGINT UNSIGNED NOT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`deleted_at\` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_admin_role_pair\` (\`admin_id\`, \`role_id\`),
  KEY \`idx_admin_role_role\` (\`role_id\`),
  CONSTRAINT \`fk_admin_role_admin\` FOREIGN KEY (\`admin_id\`) REFERENCES \`yc_admins\` (\`id\`) ON DELETE CASCADE,
  CONSTRAINT \`fk_admin_role_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`yc_role\` (\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='管理员-角色';

CREATE TABLE IF NOT EXISTS \`yc_role_rule\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`role_id\` BIGINT UNSIGNED NOT NULL,
  \`rule_id\` BIGINT UNSIGNED NOT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`deleted_at\` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_role_rule_pair\` (\`role_id\`, \`rule_id\`),
  KEY \`idx_role_rule_rule\` (\`rule_id\`),
  CONSTRAINT \`fk_role_rule_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`yc_role\` (\`id\`) ON DELETE CASCADE,
  CONSTRAINT \`fk_role_rule_rule\` FOREIGN KEY (\`rule_id\`) REFERENCES \`yc_rule\` (\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色-权限节点';

INSERT IGNORE INTO \`yc_role\` (\`name\`, \`code\`, \`remark\`, \`sort\`, \`status\`)
  VALUES ('普通用户', 'user', '默认只读角色，未授权节点不可访问后台操作', 10, 'enabled'),
         ('管理员', 'super', '默认全权角色，super 标识沿用权限判断常量', 0, 'enabled');
`;

/** 包层固化 composer.json：公开站模板由 app\service\PublicView 用 think\Template 渲染，必须声明该依赖。 */
const COMPOSER_JSON = `{
  "name": "corporate-site/full",
  "description": "企业官网内容管理系统",
  "type": "project",
  "require": {
    "php": ">=8.0",
    "topthink/framework": "^8.0",
    "topthink/think-orm": "^3.0",
    "topthink/think-template": "^3.0"
  },
  "autoload": {
    "psr-4": {
      "app\\\\": "app"
    }
  },
  "config": {
    "optimize-autoloader": true
  },
  "minimum-stability": "stable",
  "prefer-stable": true
}
`;

/**
 * 包层固化 .env.example：config/database.php 用 env('DB_HOST') 等扁平变量（ThinkPHP 8），
 * 模型产出的 [DATABASE] 段式变量名读不到，会导致连错库。
 */
const ENV_EXAMPLE = `# 复制为 .env 并填写本地值；不要提交真实密码
APP_DEBUG = true
DEFAULT_TIMEZONE = Asia/Shanghai

DB_TYPE = mysql
DB_HOST = 127.0.0.1
DB_NAME = corporate_site
DB_USER = corporate_app
DB_PASSWORD = your_local_password_here
DB_PORT = 3306
DB_CHARSET = utf8mb4

[SESSION]
NAME = corporate_session
`;

/** 包层固化 README：命令名与环境变量写法与实际骨架一致。 */
const README = `# 企业官网内容管理系统（corporate-site-full）

基于 ThinkPHP 8 + MySQL 8.4 的企业官网，公开站服务端渲染（用 topthink/think-template 的 {extend}/{block}/{volist} 模板语法，由 app\\service\\PublicView 渲染），后台为 Vue 3 + Vite 5 + Element Plus 2.13.2 单页应用。

## 目录结构

\`\`\`
app/                      ThinkPHP 应用
  controller/             公开站控制器（调 PublicView::fetch 渲染模板）
  controller/api/         后台 API 控制器
  service/PublicView.php  公开站模板渲染封装
  middleware/             中间件（AdminAuth、Csrf）
  model/                  模型（BaseModel 全局启用 SoftDelete）
  middleware.php          全局中间件注册
config/                   配置
  view.php                type=php（公开站不走 view()，由 PublicView 独立渲染）
database/schema.sql       MySQL 建表脚本（6 表均含 deleted_at）
public/                   公开站入口与静态资源
  static/site.css         公开站样式（骨架注入）
  favicon.svg             站点图标
resources/admin/          后台 SPA 源码（不在 web 根下）
  index.html
  src/
  package.json
  vite.config.js
view/                     公开站 Think 模板（{extend}/{block}/{volist}）
\`\`\`

## 环境要求

- PHP 8.0+（含 pdo_mysql）
- MySQL 8.4（建议 caching_sha2_password 认证）
- Node.js 18+（仅构建后台）
- Composer（安装 ThinkPHP 8 / think-template / think-orm 依赖）

## 安装步骤

1. 安装 PHP 依赖（含 think-template）：

   \`\`\`bash
   composer install
   \`\`\`

2. 创建数据库并导入表结构：

   \`\`\`bash
   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS corporate_site DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   mysql -u root -p corporate_site < database/schema.sql
   \`\`\`

3. 创建应用用户并授权（认证插件用 caching_sha2_password，适配 MySQL 8.4）：

   \`\`\`sql
   CREATE USER IF NOT EXISTS 'corporate_app'@'127.0.0.1' IDENTIFIED WITH caching_sha2_password BY '换成你自己的密码';
   GRANT ALL PRIVILEGES ON corporate_site.* TO 'corporate_app'@'127.0.0.1';
   FLUSH PRIVILEGES;
   \`\`\`

4. 复制环境文件并填写本地数据库密码（**必须是 DB_* 扁平变量，不要用 [DATABASE] 段式**）：

   \`\`\`bash
   cp .env.example .env
   \`\`\`

   编辑 \`.env\`：

   \`\`\`ini
   APP_DEBUG = true
   DB_TYPE = mysql
   DB_HOST = 127.0.0.1
   DB_NAME = corporate_site
   DB_USER = corporate_app
   DB_PASSWORD = 你上面设置的密码
   DB_PORT = 3306
   DB_CHARSET = utf8mb4
   \`\`\`

   \`prefix\` 不用写，config/database.php 固定为 \`yc_\`。不要提交 \`.env\`。

5. 构建后台 SPA：

   \`\`\`bash
   cd resources/admin
   npm install
   npm run build
   \`\`\`

   构建输出到 \`public/admin/dist\`。构建后 \`public/admin\` 下应只有 \`dist\`。

6. 创建首个管理员（一次性本地 CLI，隐藏密码输入）：

   \`\`\`bash
   php think admin:bootstrap
   \`\`\`

   按提示输入用户名和密码。密码使用 PHP \`password_hash\` 存储，不会打印或记录。

7. 启动开发服务器：

   \`\`\`bash
   php think run
   \`\`\`

   公开站：\`http://127.0.0.1:8000/\`
   后台：\`http://127.0.0.1:8000/admin/\`

## 说明

- 公开站只展示已发布新闻、在售产品、已发布案例。
- 后台 API 位于 \`/api/admin\`，除登录/登出/CSRF 外均需认证。
- 状态变更请求需携带 CSRF token（请求头 \`X-CSRF-Token\`）。
- 未提供自助注册。
- 未包含锁文件、node_modules、vendor、构建产物或部署配置。
- 未执行任何命令或连接数据库；以上步骤需在本地手动完成。
- 若 ThinkPHP 8 的某些目录/API 约定与本文不一致，请以官方文档为准。
`;

/** 统一文件资源库：图片/视频/音频/文档共用上传、入库、引用检查与删除。 */
const CORPORATE_FILE_SERVICE = `<?php
declare(strict_types=1);

namespace app\\service;

use app\\exception\\ApiException;
use think\\facade\\App;
use think\\facade\\Db;
use think\\file\\UploadedFile;

class FileService extends ContentService
{
    protected string $table = 'files';
    protected string $alias = 'f';

    protected array $filterRules = [
        'keyword' => ['field' => 'f.original_name', 'type' => 'like'],
        'category' => ['field' => 'f.category', 'type' => 'enum', 'values' => ['image', 'video', 'audio', 'document']],
        'ext' => ['field' => 'f.ext', 'type' => 'eq'],
    ];

    protected array $sortRules = ['id' => 'f.id', 'created_at' => 'f.created_at', 'size' => 'f.size'];
    protected string $defaultSort = 'f.id desc';

    public function categories(): array
    {
        return SystemSettingsService::categoryOptions();
    }

    public function upload($file, string $category, int $uploaderId): array
    {
        if (!$file instanceof UploadedFile || !$file->isValid()) {
            throw ApiException::param('请选择有效的上传文件');
        }
        $global = SystemSettingsService::all()[SystemSettingsService::KEY_UPLOAD_GLOBAL];
        if (!$global['enabled']) {
            throw ApiException::param('系统已关闭文件上传');
        }
        $originalName = basename((string) $file->getOriginalName());
        $ext = strtolower((string) pathinfo($originalName, PATHINFO_EXTENSION));
        $category = $this->resolveCategory($category, $ext);
        $config = SystemSettingsService::categoryConfig($category);
        if (!$config) {
            throw ApiException::param('文件分类已停用：' . $category);
        }
        if (!in_array($ext, $config['formats'], true)) {
            throw ApiException::param($config['label'] . '仅支持：' . implode('、', $config['formats']));
        }
        $mime = strtolower(strtok((string) $file->getMime(), ';') ?: '');
        $expectedMime = SystemSettingsService::mimeForExt($category, $ext);
        if ($expectedMime === '' || $mime !== $expectedMime) {
            throw ApiException::param('文件类型与扩展名不匹配');
        }
        $maxSize = min((int) $config['max_size'], (int) $global['max_file_size_mb'] * 1048576);
        $size = (int) $file->getSize();
        if ($size <= 0 || $size > $maxSize) {
            throw ApiException::param('文件过大或内容为空');
        }
        $hash = md5_file($file->getRealPath());
        if ($hash === false) {
            throw ApiException::param('无法读取文件内容');
        }
        if ($global['hash_dedupe']) {
            $existing = Db::name($this->table)->where('hash', $hash)->whereNull('deleted_at')->find();
            if ($existing) return $existing;
        }

        $date = date('Ymd');
        $relativeDir = 'uploads/' . $config['dir'] . '/' . $date;
        $absoluteDir = App::getRootPath() . 'public' . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativeDir);
        if (!is_dir($absoluteDir) && !mkdir($absoluteDir, 0755, true) && !is_dir($absoluteDir)) {
            throw ApiException::business('创建上传目录失败');
        }
        $savedName = bin2hex(random_bytes(16)) . '.' . $ext;
        if (!$file->move($absoluteDir, $savedName)) {
            throw ApiException::business('文件保存失败');
        }
        $width = 0;
        $height = 0;
        if ($category === 'image') {
            $info = @getimagesize($absoluteDir . DIRECTORY_SEPARATOR . $savedName);
            if (is_array($info)) { $width = (int) ($info[0] ?? 0); $height = (int) ($info[1] ?? 0); }
        }
        $path = $relativeDir . '/' . $savedName;
        $data = [
            'category' => $category,
            'original_name' => mb_substr($originalName, 0, 255),
            'saved_name' => $savedName,
            'path' => $path,
            'url' => '/' . $path,
            'mime' => $mime,
            'ext' => $ext,
            'size' => $size,
            'width' => $width,
            'height' => $height,
            'hash' => $hash,
            'uploader_id' => $uploaderId,
            'created_at' => now(),
            'updated_at' => now(),
        ];
        $data['id'] = (int) Db::name($this->table)->insertGetId($data);
        return $data;
    }

    public function delete(int $id): int
    {
        $row = $this->find($id);
        if (!$row) throw ApiException::notFound('文件不存在');
        $url = (string) ($row['url'] ?? '');
        if ($url !== '' && $this->isReferenced($url)) {
            throw ApiException::business('该文件已被正文或封面引用，不能删除');
        }
        $affected = $this->softDelete($id);
        $path = (string) ($row['path'] ?? '');
        if ($path !== '') {
            $absolute = App::getRootPath() . 'public' . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $path);
            if (is_file($absolute)) @unlink($absolute);
        }
        return $affected;
    }

    private function resolveCategory(string $category, string $ext): string
    {
        $options = SystemSettingsService::categoryOptions();
        $category = trim($category);
        if ($category !== '') {
            foreach ($options as $option) {
                if ($option['value'] === $category) return $category;
            }
            throw ApiException::param('文件分类不存在或已停用');
        }
        foreach ($options as $option) {
            if (in_array($ext, $option['formats'], true)) return $option['value'];
        }
        throw ApiException::param('不支持的文件类型');
    }

    private function isReferenced(string $url): bool
    {
        foreach (['news', 'products', 'cases'] as $table) {
            if (Db::name($table)->whereNull('deleted_at')->where('cover_image', $url)->count() > 0) return true;
            if (Db::name($table)->whereNull('deleted_at')->where('content', 'like', '%' . $url . '%')->count() > 0) return true;
        }
        return false;
    }
}
`;

const CORPORATE_FILE_CONTROLLER = `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\service\\FileService;
use app\\service\\OperationLogger;

class File extends \\app\\BaseController
{
    private FileService $service;

    public function __construct() { $this->service = new FileService(); }

    public function index()
    {
        return $this->success($this->service->paginate(request()->param()));
    }

    public function categories()
    {
        return $this->success(['list' => $this->service->categories()]);
    }

    public function show($id)
    {
        return $this->success($this->service->find((int) $id));
    }

    public function upload()
    {
        $category = (string) request()->param('category', '');
        $row = $this->service->upload(request()->file('file'), $category, $this->currentAdminId());
        return $this->success($row, '上传成功');
    }

    public function delete($id)
    {
        $this->service->delete((int) $id);
        OperationLogger::log(request(), 'file.delete', 'file', (int) $id, ['id' => (int) $id]);
        return $this->success(null, 'ok');
    }
}
`;

const CORPORATE_FILE_MODEL = `<?php
declare(strict_types=1);

namespace app\\model;

class File extends BaseModel
{
    protected $name = 'files';

    protected $type = [
        'id' => 'integer',
        'size' => 'integer',
        'width' => 'integer',
        'height' => 'integer',
        'uploader_id' => 'integer',
    ];
}
`;

const CORPORATE_FILE_MIGRATION = `-- 企业官网统一文件资源库：图片/视频/音频/文档（骨架固化）
CREATE TABLE IF NOT EXISTS \`yc_files\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`category\` VARCHAR(20) NOT NULL DEFAULT 'image' COMMENT 'image/video/audio/document',
  \`original_name\` VARCHAR(255) NOT NULL,
  \`saved_name\` VARCHAR(255) NOT NULL,
  \`path\` VARCHAR(500) NOT NULL,
  \`url\` VARCHAR(500) NOT NULL,
  \`mime\` VARCHAR(100) DEFAULT NULL,
  \`ext\` VARCHAR(20) DEFAULT NULL,
  \`size\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`width\` INT NOT NULL DEFAULT 0,
  \`height\` INT NOT NULL DEFAULT 0,
  \`hash\` VARCHAR(64) NOT NULL,
  \`uploader_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_files_category\` (\`category\`),
  KEY \`idx_files_hash\` (\`hash\`),
  KEY \`idx_files_created\` (\`created_at\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文件资源库';
`;

const CORPORATE_FILE_API = `import { request } from '../utils/request';

export function listFiles(params) { return request('get', '/api/admin/files', params); }
export function getFile(id) { return request('get', '/api/admin/files/' + id); }
export function listFileCategories() { return request('get', '/api/admin/files/categories'); }

export function uploadFile(file, category) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('category', category || '');
  return request('post', '/api/admin/files/upload', formData);
}

export function deleteFile(id) { return request('delete', '/api/admin/files/' + id); }
`;

const CORPORATE_FILE_UTILS = `export const FILE_CATEGORY_OPTIONS = [
  { value: 'image', label: '图片', accept: '.jpg,.jpeg,.png,.gif,.webp,image/*' },
  { value: 'video', label: '视频', accept: '.mp4,video/mp4' },
  { value: 'audio', label: '音频', accept: '.mp3,audio/mpeg' },
  { value: 'document', label: '文档', accept: '.txt,.docx,.xlsx,.pdf' }
];

export function fileCategoryLabel(value) {
  return FILE_CATEGORY_OPTIONS.find((item) => item.value === value)?.label || '未知';
}

export function acceptForCategory(value) {
  return FILE_CATEGORY_OPTIONS.find((item) => item.value === value)?.accept || '*/*';
}

export function formatFileSize(bytes) {
  const size = Number(bytes || 0);
  if (size <= 0) return '-';
  if (size < 1024) return size + ' B';
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
  return (size / 1024 / 1024).toFixed(1) + ' MB';
}

export function validateUploadFile(file, config, label) {
  if (!file) return '请先选择文件';
  const formats = Array.isArray(config?.formats) && config.formats.length
    ? config.formats
    : (Array.isArray(config?.ext) ? config.ext : []);
  const ext = String(file.name || '').split('.').pop().toLowerCase();
  if (formats.length && !formats.includes(ext)) {
    return (label || '文件') + '仅支持：' + formats.join('、');
  }
  const maxMb = Number(config?.max_size_mb || 0);
  if (maxMb > 0 && Number(file.size || 0) > maxMb * 1024 * 1024) {
    return (label || '文件') + '不能超过 ' + maxMb + ' MB（当前 ' + formatFileSize(file.size) + '）';
  }
  return '';
}
`;

const CORPORATE_FILE_PICKER = `<template>
  <el-dialog v-model="visible" :title="title" width="920px" top="6vh">
    <div class="picker-toolbar">
      <el-radio-group v-model="category" @change="onCategoryChange">
        <el-radio-button v-for="item in availableCategories" :key="item.value" :value="item.value">{{ item.label }}</el-radio-button>
      </el-radio-group>
      <el-input v-model="keyword" class="picker-search" placeholder="搜索文件名" clearable @keyup.enter="load(1)" />
      <el-button @click="load(1)">搜索</el-button>
      <el-upload ref="uploadRef" :auto-upload="false" :show-file-list="false" :accept="currentAccept" :on-change="handleFileChange">
        <template #trigger><el-button>选择本地文件</el-button></template>
      </el-upload>
      <el-button v-if="pending" type="primary" :disabled="!pending || !!pendingError" :loading="uploading" @click="uploadPending">上传</el-button>
    </div>
    <div v-if="pending" class="upload-pending">
      <span class="upload-pending__name">{{ pending.name }}</span>
      <span class="upload-pending__size">{{ formatFileSize(pending.size) }} / 上限 {{ currentMaxSizeMb }} MB</span>
      <el-button link type="danger" @click="clearPending">移除</el-button>
    </div>
    <el-table :data="rows" v-loading="loading" height="360" border :row-class-name="rowClassName" @row-click="chooseRow">
      <el-table-column width="52">
        <template #default="{ row }">
          <span class="picker-check" :class="{ 'is-selected': isSelected(row) }">
            <span v-if="isSelected(row)" class="picker-check-mark">✓</span>
          </span>
        </template>
      </el-table-column>
      <el-table-column label="预览" width="86">
        <template #default="{ row }">
          <img v-if="row.category === 'image'" class="picker-thumb" :class="{ 'is-selected': isSelected(row) }" :src="row.url" alt="" />
          <span v-else class="picker-file-type" :class="{ 'is-selected': isSelected(row) }">{{ String(row.ext || 'file').toUpperCase() }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="original_name" label="文件名" min-width="180" show-overflow-tooltip />
      <el-table-column label="分类" width="90"><template #default="{ row }">{{ fileCategoryLabel(row.category) }}</template></el-table-column>
      <el-table-column label="大小" width="100"><template #default="{ row }">{{ formatFileSize(row.size) }}</template></el-table-column>
      <el-table-column label="上传时间" width="150"><template #default="{ row }">{{ formatDateTime(row.created_at) }}</template></el-table-column>
    </el-table>
    <template #footer>
      <div class="picker-footer">
        <PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" />
        <div class="picker-actions">
          <el-button @click="visible = false">取消</el-button>
          <el-button type="primary" :disabled="!selected" @click="confirm">选用</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>
<script setup>
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import PaginationBar from './PaginationBar.vue';
import { listFileCategories, listFiles, uploadFile } from '../api/file.api';
import { acceptForCategory, fileCategoryLabel, FILE_CATEGORY_OPTIONS, formatFileSize, validateUploadFile } from '../utils/files';
import { formatDateTime } from '../utils/datetime';

const props = defineProps({ title: { type: String, default: '选择文件' }, categories: { type: Array, default: () => [] } });
const emit = defineEmits(['select']);
const visible = ref(false);
const category = ref('');
const keyword = ref('');
const rows = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(12);
const loading = ref(false);
const uploading = ref(false);
const selected = ref(null);
const pending = ref(null);
const pendingError = ref('');
const uploadRef = ref(null);
const categoryOptions = ref(FILE_CATEGORY_OPTIONS);
const availableCategories = computed(() => {
  const options = categoryOptions.value.length ? categoryOptions.value : FILE_CATEGORY_OPTIONS;
  if (!props.categories || props.categories.length === 0) return options;
  return options.filter((item) => props.categories.includes(item.value));
});
const currentConfig = computed(() => availableCategories.value.find((item) => item.value === category.value) || null);
const currentAccept = computed(() => currentConfig.value?.accept || acceptForCategory(category.value));
const currentMaxSizeMb = computed(() => currentConfig.value?.max_size_mb || '—');
function isSelected(row) { return Boolean(selected.value && row && selected.value.id === row.id); }
function chooseRow(row) { selected.value = row; }
function rowClassName({ row }) { return isSelected(row) ? 'picker-selected-row' : ''; }

async function loadCategoryOptions() {
  try {
    const res = await listFileCategories();
    const categories = res.data?.['list'] || [];
    categoryOptions.value = categories.length ? categories : FILE_CATEGORY_OPTIONS;
  } catch (e) {
    categoryOptions.value = FILE_CATEGORY_OPTIONS;
  }
}

async function open(preferred = '') {
  await loadCategoryOptions();
  const wanted = String(preferred || '');
  category.value = availableCategories.value.some((item) => item.value === wanted) ? wanted : (availableCategories.value[0]?.value || 'image');
  keyword.value = '';
  selected.value = null;
  pending.value = null;
  pendingError.value = '';
  visible.value = true;
  load(1);
}
async function load(target = page.value) {
  loading.value = true;
  try {
    const res = await listFiles({ page: target, page_size: pageSize.value, category: category.value, keyword: keyword.value });
    rows.value = res.data?.list || [];
    total.value = Number(res.data?.total || 0);
    page.value = Number(res.data?.page || target);
  } catch (e) { ElMessage.error(e.message || '文件列表加载失败'); }
  finally { loading.value = false; }
}
function setPageSize(size) { pageSize.value = size; load(1); }
function clearPending() {
  pending.value = null;
  pendingError.value = '';
  if (uploadRef.value) uploadRef.value.clearFiles();
}
function onCategoryChange() { clearPending(); load(1); }
function handleFileChange(item) {
  const file = item.raw || null;
  if (!file) return;
  const message = validateUploadFile(file, currentConfig.value, currentConfig.value?.label);
  if (message) {
    ElMessage.warning(message);
    pending.value = null;
    pendingError.value = message;
    if (uploadRef.value) uploadRef.value.clearFiles();
    return;
  }
  pending.value = file;
  pendingError.value = '';
}
async function uploadPending() {
  if (!pending.value || pendingError.value) { ElMessage.warning(pendingError.value || '请先选择本地文件'); return; }
  uploading.value = true;
  try {
    const res = await uploadFile(pending.value, category.value);
    selected.value = res.data || null;
    ElMessage.success('上传成功');
    pending.value = null;
    pendingError.value = '';
    if (uploadRef.value) uploadRef.value.clearFiles();
    await load(1);
  } catch (e) { ElMessage.error(e.message || '上传失败'); }
  finally { uploading.value = false; }
}
function confirm() {
  if (!selected.value) { ElMessage.warning('请先选择文件'); return; }
  emit('select', selected.value.url || '', selected.value);
  visible.value = false;
}
defineExpose({ open });
</script>
<style scoped>
.picker-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
.upload-pending { display: flex; align-items: center; gap: 12px; padding: 8px 12px; margin-bottom: 12px; border: 1px solid var(--el-border-color-light); border-radius: var(--card-radius); background: var(--el-fill-color-lighter); }
.upload-pending__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.upload-pending__size { color: var(--el-text-color-secondary); font-size: 12px; }
.picker-search { width: 220px; }
.picker-check { width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--border-color); border-radius: 50%; color: #fff; }
.picker-check.is-selected { background: var(--el-color-primary); border-color: var(--el-color-primary); }
.picker-check-mark { font-size: 12px; line-height: 1; }
.picker-thumb { width: 52px; height: 42px; object-fit: cover; border: 2px solid transparent; border-radius: 4px; }
.picker-thumb.is-selected { border-color: var(--el-color-primary); box-shadow: 0 0 0 2px var(--el-color-primary-light-8); }
.picker-file-type { display: inline-flex; align-items: center; justify-content: center; min-width: 52px; height: 42px; border: 1px solid transparent; border-radius: 4px; font-size: 12px; color: var(--el-text-color-secondary); }
.picker-file-type.is-selected { border-color: var(--el-color-primary); color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
.picker-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.picker-actions { display: flex; gap: 8px; }
:deep(.picker-selected-row) > td.el-table__cell { background: var(--el-table-row-hover-bg-color) !important; }
</style>
`;

const CORPORATE_FILE_VIEW = `<template>
  <PageContainer title="文件管理" description="统一管理正文图片、封面图、视频、音频和文档">
    <template #search>
      <el-form inline :model="filters" @submit.prevent="search">
        <el-form-item>
          <el-select v-model="filters.category" class="ctrl" placeholder="全部分类" clearable @change="search">
            <el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item><el-input v-model="filters.keyword" class="ctrl" placeholder="搜索文件名" clearable @keyup.enter="search" /></el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </template>
    <template #toolbar>
      <el-radio-group v-model="uploadCategory" @change="onUploadCategoryChange">
        <el-radio-button v-for="item in categoryOptions" :key="item.value" :value="item.value">{{ item.label }}</el-radio-button>
      </el-radio-group>
      <el-upload ref="uploadRef" :auto-upload="false" :show-file-list="false" :accept="currentAccept" :on-change="handleFileChange">
        <template #trigger><el-button type="primary">选择文件</el-button></template>
      </el-upload>
      <el-button type="success" :disabled="!pending || !!pendingError" :loading="uploading" @click="uploadPending">上传</el-button>
      <div v-if="pending" class="upload-pending">
        <span class="upload-pending__name">{{ pending.name }}</span>
        <span class="upload-pending__size">{{ formatFileSize(pending.size) }} / 上限 {{ currentMaxSizeMb }} MB</span>
        <el-button link type="danger" @click="clearPending">移除</el-button>
      </div>
    </template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column label="预览" width="88">
        <template #default="{ row }">
          <img v-if="row.category === 'image'" class="file-thumb" :src="row.url" alt="" />
          <span v-else class="file-kind">{{ String(row.ext || 'file').toUpperCase() }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="original_name" label="文件名" min-width="190" show-overflow-tooltip />
      <el-table-column label="分类" width="90"><template #default="{ row }">{{ fileCategoryLabel(row.category) }}</template></el-table-column>
      <el-table-column label="大小" width="100"><template #default="{ row }">{{ formatFileSize(row.size) }}</template></el-table-column>
      <el-table-column label="尺寸" width="110"><template #default="{ row }">{{ row.category === 'image' && row.width ? row.width + ' × ' + row.height : '-' }}</template></el-table-column>
      <el-table-column label="上传时间" width="160"><template #default="{ row }">{{ formatDateTime(row.created_at) }}</template></el-table-column>
      <el-table-column prop="uploader_id" label="上传者" width="90" />
      <el-table-column label="URL" min-width="220" show-overflow-tooltip><template #default="{ row }">{{ row.url }}</template></el-table-column>
      <el-table-column label="操作" width="190" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openPreview(row)">预览</el-button>
          <el-button link type="primary" @click="copyUrl(row)">复制 URL</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" /></template>
  </PageContainer>
  <el-dialog v-model="previewVisible" :title="preview?.original_name || '文件预览'" width="800px">
    <div v-if="preview" class="preview-body">
      <img v-if="preview.category === 'image'" :src="preview.url" class="preview-image" alt="" />
      <video v-else-if="preview.category === 'video'" :src="preview.url" class="preview-media" controls />
      <audio v-else-if="preview.category === 'audio'" class="preview-audio" :src="preview.url" controls />
      <el-link v-else type="primary" :href="preview.url" target="_blank">打开文档</el-link>
      <div class="preview-url">{{ preview.url }}</div>
    </div>
  </el-dialog>
</template>
<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { useTable } from '../../composables/useTable';
import { deleteFile, listFileCategories, listFiles, uploadFile } from '../../api/file.api';
import { fileCategoryLabel, FILE_CATEGORY_OPTIONS, formatFileSize, validateUploadFile } from '../../utils/files';
import { formatDateTime } from '../../utils/datetime';

const filters = reactive({ category: '', keyword: '' });
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listFiles(Object.assign({}, params, filters)), 12);
const categoryOptions = ref(FILE_CATEGORY_OPTIONS);
const uploadCategory = ref('image');
const pending = ref(null);
const pendingError = ref('');
const uploading = ref(false);
const uploadRef = ref(null);
const previewVisible = ref(false);
const preview = ref(null);
const currentConfig = computed(() => categoryOptions.value.find((item) => item.value === uploadCategory.value) || null);
const currentAccept = computed(() => currentConfig.value?.accept || '*/*');
const currentMaxSizeMb = computed(() => currentConfig.value?.max_size_mb || '—');

onMounted(async () => {
  try {
    const res = await listFileCategories();
    const categories = res.data?.['list'] || [];
    if (categories.length) {
      categoryOptions.value = categories;
      if (!categories.some((item) => item.value === uploadCategory.value)) {
        uploadCategory.value = categories[0].value;
      }
    }
  } catch (e) {
    categoryOptions.value = FILE_CATEGORY_OPTIONS;
  }
});

function search() { page.value = 1; return load(1); }
function reset() { filters.category = ''; filters.keyword = ''; search(); }
function clearPending() {
  pending.value = null;
  pendingError.value = '';
  if (uploadRef.value) uploadRef.value.clearFiles();
}
function onUploadCategoryChange() { clearPending(); search(); }
function handleFileChange(item) {
  const file = item.raw || null;
  if (!file) return;
  const message = validateUploadFile(file, currentConfig.value, currentConfig.value?.label);
  if (message) {
    ElMessage.warning(message);
    pending.value = null;
    pendingError.value = message;
    if (uploadRef.value) uploadRef.value.clearFiles();
    return;
  }
  pending.value = file;
  pendingError.value = '';
}
async function uploadPending() {
  if (!pending.value || pendingError.value) { ElMessage.warning(pendingError.value || '请先选择文件'); return; }
  uploading.value = true;
  try {
    await uploadFile(pending.value, uploadCategory.value);
    ElMessage.success('上传成功');
    pending.value = null;
    pendingError.value = '';
    if (uploadRef.value) uploadRef.value.clearFiles();
    await search();
  } catch (e) { ElMessage.error(e.message || '上传失败'); }
  finally { uploading.value = false; }
}
function openPreview(row) { preview.value = row; previewVisible.value = true; }
async function copyUrl(row) {
  try { await navigator.clipboard.writeText(row.url); ElMessage.success('URL 已复制'); }
  catch (e) { ElMessage.warning('复制失败，请手动复制 URL'); }
}
async function remove(row) {
  try {
    await ElMessageBox.confirm('确认删除文件「' + row.original_name + '」？', '提示', { type: 'warning' });
    await deleteFile(row.id);
    ElMessage.success('已删除');
    await load(page.value);
  } catch (e) { if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '删除失败'); }
}
</script>
<style scoped>
.file-thumb { width: 54px; height: 42px; object-fit: cover; border-radius: 4px; }
.file-kind { font-size: 12px; color: var(--el-text-color-secondary); }
.upload-pending { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border: 1px solid var(--el-border-color-light); border-radius: var(--card-radius); background: var(--el-fill-color-lighter); }
.upload-pending__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.upload-pending__size { color: var(--el-text-color-secondary); font-size: 12px; }
.preview-body { display: flex; flex-direction: column; gap: 12px; }
.preview-image { max-width: 100%; max-height: 520px; object-fit: contain; }
.preview-media { width: 100%; max-height: 520px; }
.preview-audio { width: 100%; }
.preview-url { font-size: 12px; color: var(--el-text-color-secondary); word-break: break-all; }
</style>
`;

export function injectSkeleton(files, options = {}) {
  const base = baseInjectSkeleton(files, { allowedCommands: ALLOWED_COMMANDS });
  const map = new Map(base.files.map((file) => [file.path, file]));
  const cssPath = 'public/static/site.css';
  const css = renderPublicSiteCss(options.visualSpec);
  const injected = [...base.injected];
  const overwritten = [...base.overwritten];

  const existing = map.get(cssPath);
  if (!existing) injected.push(cssPath);
  else if (existing.content !== css) overwritten.push(cssPath);
  map.set(cssPath, { path: cssPath, content: css });

  const consolePath = 'config/console.php';
  const existingConsole = map.get(consolePath);
  if (!existingConsole) injected.push(consolePath);
  else if (existingConsole.content !== CONSOLE_CONFIG) overwritten.push(consolePath);
  map.set(consolePath, { path: consolePath, content: CONSOLE_CONFIG });

  // 企业官网 RBAC 固定文件：完整角色校验 + 引导绑定 + 存量管理员首次登录自动绑定。
  for (const [filePath, content] of [
    ['app/middleware/AdminAuth.php', CORPORATE_ADMIN_AUTH],
    ['app/command/AdminBootstrap.php', CORPORATE_ADMIN_BOOTSTRAP],
    ['app/service/AuthService.php', CORPORATE_AUTH_SERVICE],
    ['resources/admin/src/views/Login.vue', CORPORATE_ADMIN_LOGIN],
    ['resources/admin/src/layouts/AdminLayout.vue', CORPORATE_ADMIN_LAYOUT],
    ['resources/admin/src/utils/request.js', CORPORATE_REQUEST_JS],
    ['app/validate/BaseValidate.php', CORPORATE_BASE_VALIDATE],
    ['app/controller/api/News.php', CORPORATE_NEWS_CONTROLLER],
    ['app/controller/api/Product.php', CORPORATE_PRODUCT_CONTROLLER],
    ['app/service/ProductCategoryService.php', CORPORATE_PRODUCT_CATEGORY_SERVICE],
    ['app/validate/ProductCategoryValidate.php', CORPORATE_PRODUCT_CATEGORY_VALIDATE],
    ['app/controller/api/ProductCategory.php', CORPORATE_PRODUCT_CATEGORY_CONTROLLER],
    ['database/migrations/006_product_categories.sql', CORPORATE_PRODUCT_CATEGORY_MIGRATION],
    ['database/migrations/007_product_category_tree.sql', CORPORATE_PRODUCT_CATEGORY_TREE_MIGRATION],
    ['resources/admin/src/api/product-category.api.js', CORPORATE_PRODUCT_CATEGORY_API],
    ['resources/admin/src/views/product-categories/index.vue', CORPORATE_PRODUCT_CATEGORY_VIEW],
    ['app/controller/api/CaseController.php', CORPORATE_CASE_CONTROLLER],
    ['app/controller/api/User.php', CORPORATE_USER_CONTROLLER],
    ['app/controller/api/Role.php', CORPORATE_ROLE_CONTROLLER],
    ['app/service/RoleService.php', CORPORATE_ROLE_SERVICE],
    ['route/app.php', CORPORATE_ROUTE],
    ['resources/admin/src/router.js', CORPORATE_ROUTER],
    ['resources/admin/src/utils/status.js', CORPORATE_STATUS_UTIL],
    ['resources/admin/src/utils/admin.js', CORPORATE_ADMIN_STATE],
    ['resources/admin/src/utils/menuIcons.js', CORPORATE_MENU_ICONS],
    ['resources/admin/src/utils/datetime.js', CORPORATE_DATETIME_UTIL],
    ['resources/admin/src/components/StatusTag.vue', CORPORATE_STATUS_TAG],
    ['resources/admin/src/api/users.api.js', CORPORATE_USERS_API],
    ['resources/admin/src/api/roles.api.js', CORPORATE_ROLES_API],
    ['resources/admin/src/views/users/index.vue', CORPORATE_USERS_VIEW],
    ['resources/admin/src/views/roles/index.vue', CORPORATE_ROLE_VIEW],
    ['resources/admin/src/views/profile/index.vue', CORPORATE_PROFILE_VIEW],
    ['resources/admin/src/views/dashboard/index.vue', CORPORATE_DASHBOARD_VIEW],
    ['resources/admin/src/components/RichTextEditor.vue', CORPORATE_RICH_EDITOR],
    ['resources/admin/src/views/news/index.vue', CORPORATE_NEWS_INDEX],
    ['resources/admin/src/views/news/form.vue', CORPORATE_NEWS_FORM],
    ['resources/admin/src/views/products/index.vue', CORPORATE_PRODUCTS_INDEX],
    ['resources/admin/src/views/products/form.vue', CORPORATE_PRODUCT_FORM],
    ['resources/admin/src/views/cases/index.vue', CORPORATE_CASES_INDEX],
    ['resources/admin/src/views/categories/index.vue', CORPORATE_CATEGORIES_INDEX],
    ['app/service/FileService.php', CORPORATE_FILE_SERVICE],
    ['app/controller/api/File.php', CORPORATE_FILE_CONTROLLER],
    ['app/model/File.php', CORPORATE_FILE_MODEL],
    ['database/migrations/002_files.sql', CORPORATE_FILE_MIGRATION],
    ['resources/admin/src/api/file.api.js', CORPORATE_FILE_API],
    ['resources/admin/src/utils/files.js', CORPORATE_FILE_UTILS],
    ['resources/admin/src/components/FilePicker.vue', CORPORATE_FILE_PICKER],
    ['resources/admin/src/views/files/index.vue', CORPORATE_FILE_VIEW]
  ]) {
    const existing = map.get(filePath);
    if (!existing) injected.push(filePath);
    else if (existing.content !== content) overwritten.push(filePath);
    map.set(filePath, { path: filePath, content });
  }

  // 后台页面壳与令牌：固化 view 模板依赖 PageContainer，且需完整布局令牌（骨架版仅有 3 个）。
  const componentPath = 'resources/admin/src/components/PageContainer.vue';
  if (!map.has(componentPath)) injected.push(componentPath);
  else if (map.get(componentPath).content !== PAGE_CONTAINER) overwritten.push(componentPath);
  map.set(componentPath, { path: componentPath, content: PAGE_CONTAINER });

  const tokensPath = 'resources/admin/src/styles/tokens.css';
  const adminTokens = ADMIN_TOKENS.replace('__PUBLIC_BRAND__', '#2563eb');
  if (!map.has(tokensPath)) injected.push(tokensPath);
  else if (map.get(tokensPath).content !== adminTokens) overwritten.push(tokensPath);
  map.set(tokensPath, { path: tokensPath, content: adminTokens });

  // 建表脚本由骨架固化：模型产出的 schema 缺 deleted_at 会导致所有走模型的查询 500
  const schemaPath = 'database/schema.sql';
  if (!map.has(schemaPath)) injected.push(schemaPath);
  else if (map.get(schemaPath).content !== SCHEMA_SQL) overwritten.push(schemaPath);
  map.set(schemaPath, { path: schemaPath, content: SCHEMA_SQL });

  // 三份模型产出易错文件由骨架固化：命令名、DB_* 变量、think-template 依赖
  const fixedFiles = [
    ['app/common.php', CORPORATE_COMMON_PHP],
    ['composer.json', COMPOSER_JSON],
    ['.env.example', ENV_EXAMPLE],
    ['README.md', README]
  ];
  for (const [filePath, content] of fixedFiles) {
    if (!map.has(filePath)) injected.push(filePath);
    else if (map.get(filePath).content !== content) overwritten.push(filePath);
    map.set(filePath, { path: filePath, content });
  }

  const merged = [...map.values()].sort((a, b) => a.path.localeCompare(b.path));
  return { files: merged, injected, overwritten, removed: [...base.removed] };
}

const REQUIRED_FILES = [
  'think',
  'public/index.php',
  'route/app.php',
  'app/middleware.php',
  'public/static/site.css',
  'database/migrations/006_product_categories.sql',
  'database/migrations/007_product_category_tree.sql',
  'app/service/ProductCategoryService.php',
  'resources/admin/src/views/product-categories/index.vue',
  'resources/admin/index.html',
  'resources/admin/vite.config.js',
  'resources/admin/package.json'
];

/** 企业官网公开页只展示已发布内容，不暴露草稿/后台数据。 */
function checkPublicContent(files, problems) {
  for (const file of files) {
    if (!file.path.startsWith('view/')) continue;
    if (/\bdraft\b/i.test(file.content) && /news|product|case/i.test(file.content)) {
      problems.push(`${file.path} 公开模板出现草稿(draft)关键词；公开页只展示 published/on_sale 内容`);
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

  // site.css 必须由骨架注入，不得残留 visual_spec 占位符
  const siteCss = byPath.get('public/static/site.css');
  if (siteCss && /__[A-Z_]+__/.test(siteCss)) {
    problems.push('public/static/site.css 存在未替换的 visual_spec 占位符');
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

  checkPublicContent(files, problems);

  return problems;
}
