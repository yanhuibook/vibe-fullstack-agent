<?php
use app\controller\AdminEntry;
use app\controller\api\Auth;
use app\controller\api\Category;
use app\controller\api\Dashboard;
use app\controller\api\File as ApiFile;
use app\controller\api\Log;
use app\controller\api\News;
use app\controller\api\NewsCategory;
use app\controller\api\Product;
use app\controller\api\Settings;
use app\controller\api\SystemSettings;
use app\controller\api\Warning;
use app\controller\Index;
use app\middleware\AdminAuth;
use think\facade\Route;

// 路由使用 [类::class, '方法'] 的数组形式，
// 避免字符串形式（如 'Api\Auth/login'）被当作字面类名解析。

// 公开站点
Route::get('/', [Index::class, 'index']);
Route::get('/help', [Index::class, 'help']);
Route::get('/contact', [Index::class, 'contact']);

// 管理后台 SPA 入口（静态资源由 public/admin/dist 提供）
Route::get('/admin/login', [AdminEntry::class, 'index']);
Route::get('/admin/<path>', [AdminEntry::class, 'index'])->pattern(['path' => '.*']);

// 认证接口：必须在 AdminAuth 保护组之外，否则登录请求本身会被鉴权拒绝
Route::post('api/admin/login', [Auth::class, 'login']);
Route::post('api/admin/logout', [Auth::class, 'logout']);
Route::get('api/admin/csrf', [Auth::class, 'csrf']);

// 需要登录的接口
// completeMatch() 必须保留：ThinkPHP 默认 route_complete_match=false，规则按前缀匹配，
// 会让 products/<id>、products/<id>/stock、products/<id>/movements、settings/restore-defaults
// 被前面的 products、settings 规则吞掉（实测库存调整打进 store() 并返回「商品名称必填」）。
// 加上后 api/admin 下每个规则都要求路径完全匹配，新增子路径不会再被父路径截走。
Route::group('api/admin', function () {
{{routes}}
})->middleware([AdminAuth::class])->completeMatch();
