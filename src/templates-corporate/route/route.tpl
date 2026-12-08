<?php
declare(strict_types=1);

use app\controller\About;
use app\controller\AdminEntry;
use app\controller\CaseController;
use app\controller\Contact;
use app\controller\Index;
use app\controller\News as PublicNews;
use app\controller\Product as PublicProduct;
use app\controller\api\Auth;
use app\controller\api\CaseController as ApiCase;
use app\controller\api\Dashboard;
use app\controller\api\News as ApiNews;
use app\controller\api\NewsCategory;
use app\controller\api\Product as ApiProduct;
use app\controller\api\ProductCategory as ApiProductCategory;
use app\controller\api\Settings;
use app\middleware\AdminAuth;
use think\facade\Route;

// 公开站：server-rendered 页面
Route::get('/', [Index::class, 'index']);
Route::get('/news', [PublicNews::class, 'index']);
Route::get('/news/<id>', [PublicNews::class, 'read']);
Route::get('/products', [PublicProduct::class, 'index']);
Route::get('/products/<id>', [PublicProduct::class, 'read']);
Route::get('/cases', [CaseController::class, 'index']);
Route::get('/cases/<id>', [CaseController::class, 'read']);
Route::get('/about', [About::class, 'index']);
Route::get('/contact', [Contact::class, 'index']);

// 后台 SPA 入口（静态资源由 public/admin/dist 提供）
Route::get('/admin/login', [AdminEntry::class, 'index']);
Route::get('/admin/<path>', [AdminEntry::class, 'index'])->pattern(['path' => '.*']);

// 登录/登出/CSRF 在鉴权组之外，否则登录请求会被中间件拦截
Route::post('api/admin/login', [Auth::class, 'login']);
Route::post('api/admin/logout', [Auth::class, 'logout']);
Route::get('api/admin/csrf', [Auth::class, 'csrf']);

// 后台 API：数组可调用式 + 鉴权中间件 + completeMatch 防止子路径被前缀吞掉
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

    Route::get('settings', [Settings::class, 'index']);
    Route::post('settings', [Settings::class, 'save']);
})->middleware([AdminAuth::class])->completeMatch();
