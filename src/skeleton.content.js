/**
 * 所有新项目强制拥有的内容骨架：内容管理域（新闻分类 / 新闻管理）/ 文件管理。
 *
 * 来源：2026-12-03 用户明确要求“所有新建项目都要有新闻分类和新闻管理，文件管理也必须有”。
 * 这些文件在内核层无条件注入，preset（如 corporate-site）可用同名文件覆盖为更丰富的实现。
 */

export const CONTENT_MODULE_FILES = {
  'app/controller/api/Dashboard.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\service\\SystemInfoService;

/**
 * 后台仪表盘：内容概览 + 系统状态。
 * 使用 class_exists 兼容不同 preset 的模型集合，缺模块时计数为 0。
 */
class Dashboard extends \\app\\BaseController
{
    public function index()
    {
        $data = [
            'news' => $this->countModel('app\\model\\News'),
            'products' => $this->countModel('app\\model\\Product'),
            'cases' => $this->countModel('app\\model\\CaseStudy'),
            'system' => SystemInfoService::detect(),
        ];

        return $this->success($data);
    }

    private function countModel(string $class): int
    {
        return class_exists($class) ? (int) $class::count() : 0;
    }
}
`,

  'app/service/SystemInfoService.php': `<?php
declare(strict_types=1);

namespace app\\service;

use think\\facade\\App;
use think\\facade\\Db;

/**
 * 后台仪表盘系统信息采集。
 *
 * 只返回运维可感知的非敏感信息：版本、数据库类型/库名、组件支持与业务能力。
 * 不返回账号、密码、主机、端口、绝对路径或 phpinfo 内容。
 */
class SystemInfoService
{
    /** 组件白名单：只检测已知能力，不做全量扩展枚举。 */
    private const COMPONENTS = [
        ['key' => 'pdo_mysql', 'name' => 'MySQL PDO 驱动', 'required' => true, 'note' => '数据库连接必需'],
        ['key' => 'mbstring',  'name' => 'mbstring 多字节支持', 'required' => true, 'note' => '中文内容处理必需'],
        ['key' => 'fileinfo',  'name' => 'fileinfo 文件类型识别', 'required' => true, 'note' => '上传 MIME 校验必需'],
        ['key' => 'session',   'name' => 'Session 支持', 'required' => true, 'note' => '后台登录态必需'],
        ['key' => 'openssl',   'name' => 'OpenSSL', 'required' => true, 'note' => '安全通信与哈希支持'],
        ['key' => 'gd',        'name' => 'GD 图像处理', 'required' => false, 'note' => '可选：图片缩略图增强'],
        ['key' => 'curl',      'name' => 'cURL', 'required' => false, 'note' => '可选：外部接口调用'],
        ['key' => 'zip',       'name' => 'Zip', 'required' => false, 'note' => '可选：压缩包处理'],
    ];

    public static function detect(): array
    {
        $notices = [];

        $database     = self::database($notices);
        $runtime      = self::runtime();
        $components   = self::components();
        $capabilities = self::capabilities($notices);

        $missingRequired = array_filter($components, static function (array $item): bool {
            return $item['required'] && !$item['supported'];
        });

        $healthy = $database['connection'] === 'ok'
            && $capabilities['upload_directory_writable']
            && count($missingRequired) === 0;

        return [
            'checked_at'   => date('Y-m-d H:i:s'),
            'status'       => $healthy ? 'healthy' : 'degraded',
            'runtime'      => $runtime,
            'database'     => $database,
            'components'   => $components,
            'capabilities' => $capabilities,
            'notices'      => array_values(array_unique($notices)),
        ];
    }

    private static function runtime(): array
    {
        try {
            $version = (string) App::version();
        } catch (\\Throwable $e) {
            $version = \\think\\App::VERSION;
        }

        return [
            'php_version' => PHP_VERSION,
            'framework'   => 'ThinkPHP ' . ($version !== '' ? $version : \\think\\App::VERSION),
            'app_env'     => config('app.app_debug') ? 'dev' : 'prod',
            'timezone'    => (string) config('app.default_timezone', date_default_timezone_get()),
        ];
    }

    /**
     * @param array<int, string> $notices
     * @return array<string, mixed>
     */
    private static function database(array &$notices): array
    {
        $config    = config('database') ?: [];
        $default   = (string) ($config['default'] ?? 'mysql');
        $conn      = $config['connections'][$default] ?? [];
        $version   = '';
        $connected = false;

        try {
            $rows    = Db::query('SELECT VERSION() AS version');
            $version = (string) ($rows[0]['version'] ?? '');
            $connected = true;
        } catch (\\Throwable $e) {
            $notices[] = '数据库连接失败，请检查数据库配置与服务状态。';
        }

        return [
            'type'       => (string) ($conn['type'] ?? $default),
            'name'       => (string) ($conn['database'] ?? ''),
            'version'    => $version,
            'charset'    => (string) ($conn['charset'] ?? ''),
            'prefix'     => (string) ($conn['prefix'] ?? ''),
            'connection' => $connected ? 'ok' : 'error',
        ];
    }

    /** @return array<int, array<string, mixed>> */
    private static function components(): array
    {
        $result = [];
        foreach (self::COMPONENTS as $component) {
            $result[] = [
                'key'       => $component['key'],
                'name'      => $component['name'],
                'required'  => $component['required'],
                'supported' => extension_loaded($component['key']),
                'note'      => $component['note'],
            ];
        }

        return $result;
    }

    /**
     * @param array<int, string> $notices
     * @return array<string, mixed>
     */
    private static function capabilities(array &$notices): array
    {
        try {
            $all       = SystemSettingsService::all();
            $global    = $all[SystemSettingsService::KEY_UPLOAD_GLOBAL];
            $maintain  = $all[SystemSettingsService::KEY_MAINTENANCE];
            $categories = SystemSettingsService::categoryOptions();
            $enabledCategories = count(array_filter($categories, static function (array $item): bool {
                return !empty($item['enabled']);
            }));
        } catch (\\Throwable $e) {
            $global = ['enabled' => false];
            $maintain = ['log_retention_days' => 0];
            $enabledCategories = 0;
            $notices[] = '系统设置读取失败，上传与日志配置显示为默认值。';
        }

        $uploadDir = App::getRootPath() . 'public' . DIRECTORY_SEPARATOR . 'uploads';
        $writable  = (is_dir($uploadDir) && is_writable($uploadDir))
            || (!is_dir($uploadDir) && is_writable(dirname($uploadDir)));

        if (!empty($global['enabled']) && !$writable) {
            $notices[] = '上传目录不可写，文件上传将无法保存。';
        }

        $commands = config('console.commands') ?: [];

        return [
            'upload_enabled'            => !empty($global['enabled']),
            'enabled_file_categories'   => $enabledCategories,
            'log_retention_days'        => (int) ($maintain['log_retention_days'] ?? 0),
            'log_cleanup_registered'    => isset($commands['log:cleanup']),
            'richeditor_enabled'        => is_file(App::getRootPath() . 'resources/admin/src/components/RichTextEditor.vue'),
            'upload_directory_writable' => $writable,
        ];
    }
}
`,

  'app/controller/api/NewsCategory.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\BaseController;
use app\\service\\OperationLogger;
use app\\validate\\NewsCategoryValidate;
use think\\facade\\Db;
use think\\Response;

class NewsCategory extends BaseController
{
    public function index(): Response
    {
        $rows = Db::name('news_categories')
            ->whereNull('deleted_at')
            ->order('id', 'asc')
            ->select()
            ->toArray();

        return $this->success($rows);
    }

    public function store(): Response
    {
        $name = (new NewsCategoryValidate())->forCreate(request()->post());
        $id = (int) Db::name('news_categories')->insertGetId([
            'name' => $name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        OperationLogger::log(request(), 'news_category.create', 'news_category', $id, ['name' => $name]);

        return $this->success(['id' => $id], '已新增');
    }

    public function update(int $id): Response
    {
        $row = Db::name('news_categories')->where('id', $id)->whereNull('deleted_at')->find();
        if (!$row) {
            return $this->fail(404, '分类不存在');
        }

        $name = (new NewsCategoryValidate())->forUpdate(request()->post());
        Db::name('news_categories')->where('id', $id)->update([
            'name' => $name,
            'updated_at' => now(),
        ]);
        OperationLogger::log(request(), 'news_category.update', 'news_category', $id, ['name' => $name]);

        return $this->success(null, '已更新');
    }

    public function delete(int $id): Response
    {
        $row = Db::name('news_categories')->where('id', $id)->whereNull('deleted_at')->find();
        if (!$row) {
            return $this->fail(404, '分类不存在');
        }

        $used = (int) Db::name('news')->where('category_id', $id)->whereNull('deleted_at')->count();
        if ($used > 0) {
            return $this->fail(422, '该分类下还有新闻，不能删除');
        }

        Db::name('news_categories')->where('id', $id)->update([
            'deleted_at' => now(),
            'updated_at' => now(),
        ]);
        OperationLogger::log(request(), 'news_category.delete', 'news_category', $id, ['id' => $id]);

        return $this->success(null, '已删除');
    }
}
`,

  'app/controller/api/News.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\BaseController;
use app\\service\\OperationLogger;
use app\\validate\\NewsValidate;
use think\\facade\\Db;
use think\\Response;

class News extends BaseController
{
    public function index(): Response
    {
        $query = Db::name('news')->alias('n')
            ->leftJoin('news_categories c', 'c.id = n.category_id')
            ->field('n.*, c.name AS category_name')
            ->whereNull('n.deleted_at');

        $keyword = trim((string) request()->get('keyword', ''));
        if ($keyword !== '') {
            $query->whereLike('n.title', '%' . $keyword . '%');
        }

        $categoryId = (int) request()->get('category_id', 0);
        if ($categoryId > 0) {
            $query->where('n.category_id', $categoryId);
        }

        $status = (string) request()->get('status', '');
        if (in_array($status, ['draft', 'published'], true)) {
            $query->where('n.status', $status);
        }

        $query->order('n.id', 'desc');

        return $this->success($this->paginate($query, 10));
    }

    public function show(int $id): Response
    {
        $row = Db::name('news')->where('id', $id)->whereNull('deleted_at')->find();
        if (!$row) {
            return $this->fail(404, '新闻不存在');
        }

        return $this->success($row);
    }

    public function store(): Response
    {
        $data = (new NewsValidate())->forCreate(request()->post());
        $data['created_at'] = now();
        $data['updated_at'] = now();
        $id = (int) Db::name('news')->insertGetId($data);
        OperationLogger::log(request(), 'news.create', 'news', $id, ['title' => $data['title']]);

        return $this->success(['id' => $id], '已新增');
    }

    public function update(int $id): Response
    {
        $row = Db::name('news')->where('id', $id)->whereNull('deleted_at')->find();
        if (!$row) {
            return $this->fail(404, '新闻不存在');
        }

        $data = (new NewsValidate())->forUpdate(request()->post());
        $data['updated_at'] = now();
        Db::name('news')->where('id', $id)->update($data);
        OperationLogger::log(request(), 'news.update', 'news', $id, ['title' => $data['title']]);

        return $this->success(null, '已更新');
    }

    public function delete(int $id): Response
    {
        $row = Db::name('news')->where('id', $id)->whereNull('deleted_at')->find();
        if (!$row) {
            return $this->fail(404, '新闻不存在');
        }

        Db::name('news')->where('id', $id)->update([
            'deleted_at' => now(),
            'updated_at' => now(),
        ]);
        OperationLogger::log(request(), 'news.delete', 'news', $id, ['id' => $id]);

        return $this->success(null, '已删除');
    }
}
`,

  'app/controller/api/File.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\BaseController;
use app\\service\\FileService;
use app\\service\\OperationLogger;

class File extends BaseController
{
    private FileService $service;

    public function __construct()
    {
        $this->service = new FileService();
    }

    public function index(): Response
    {
        return $this->success($this->service->paginate(request()->param()));
    }

    public function categories(): Response
    {
        return $this->success(['list' => $this->service->categories()]);
    }

    public function show(int $id): Response
    {
        return $this->success($this->service->find($id));
    }

    public function upload(): Response
    {
        $category = (string) request()->param('category', '');
        $row = $this->service->upload(request()->file('file'), $category, $this->currentAdminId());
        OperationLogger::log(request(), 'file.upload', 'file', (int) ($row['id'] ?? 0), ['name' => $row['original_name'] ?? '', 'category' => $row['category'] ?? '']);

        return $this->success($row, '上传成功');
    }

    public function delete(int $id): Response
    {
        $this->service->delete($id);
        OperationLogger::log(request(), 'file.delete', 'file', $id, ['id' => $id]);

        return $this->success(null, '已删除');
    }
}
`,

  'app/validate/NewsCategoryValidate.php': `<?php
declare(strict_types=1);

namespace app\\validate;

class NewsCategoryValidate extends BaseValidate
{
    public function forCreate(array $input): string
    {
        return $this->normalize($input);
    }

    public function forUpdate(array $input): string
    {
        return $this->normalize($input);
    }

    private function normalize(array $input): string
    {
        $name = $this->requireText($input['name'] ?? '', '分类名称必填');
        if (mb_strlen($name) > 50) {
            $this->fail('分类名称不能超过 50 字符');
        }

        return $name;
    }
}
`,

  'app/validate/NewsValidate.php': `<?php
declare(strict_types=1);

namespace app\\validate;

use think\\facade\\Db;

class NewsValidate extends BaseValidate
{
    public function forCreate(array $input): array
    {
        return $this->normalize($input);
    }

    public function forUpdate(array $input): array
    {
        return $this->normalize($input);
    }

    private function normalize(array $input): array
    {
        $title = $this->requireText($input['title'] ?? '', '新闻标题必填');
        $categoryId = $this->intValue($input['category_id'] ?? 0);
        if ($categoryId <= 0 || !Db::name('news_categories')->where('id', $categoryId)->whereNull('deleted_at')->find()) {
            $this->fail('请选择有效的新闻分类');
        }

        $status = $this->requireInList(
            (string) ($input['status'] ?? 'draft'),
            ['draft', 'published'],
            '状态无效'
        );

        return [
            'title' => $title,
            'category_id' => $categoryId,
            'summary' => $this->text($input['summary'] ?? ''),
            'cover_image' => $this->text($input['cover_image'] ?? ''),
            'content' => is_string($input['content'] ?? '') ? (string) $input['content'] : '',
            'status' => $status,
            'published_at' => $status === 'published' ? now() : null,
        ];
    }
}
`,

  'app/service/FileService.php': `<?php
declare(strict_types=1);

namespace app\\service;

use app\\exception\\ApiException;
use think\\facade\\App;
use think\\facade\\Db;
use think\\file\\UploadedFile;

class FileService extends BaseService
{
    private const CATEGORIES = [
        'image' => ['label' => '图片', 'dir' => 'images', 'ext' => ['jpg', 'jpeg', 'png', 'gif', 'webp'], 'mime' => ['image/jpeg', 'image/png', 'image/gif', 'image/webp'], 'max_size' => 5242880, 'accept' => '.jpg,.jpeg,.png,.gif,.webp,image/*'],
        'video' => ['label' => '视频', 'dir' => 'videos', 'ext' => ['mp4'], 'mime' => ['video/mp4'], 'max_size' => 104857600, 'accept' => '.mp4,video/mp4'],
        'audio' => ['label' => '音频', 'dir' => 'audios', 'ext' => ['mp3'], 'mime' => ['audio/mpeg', 'audio/mp3'], 'max_size' => 20971520, 'accept' => '.mp3,audio/mpeg'],
        'document' => ['label' => '文档', 'dir' => 'documents', 'ext' => ['txt', 'docx', 'xlsx', 'pdf'], 'mime' => ['text/plain', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], 'max_size' => 20971520, 'accept' => '.txt,.docx,.xlsx,.pdf'],
    ];

    public function categories(): array
    {
        return SystemSettingsService::categoryOptions();
    }

    public function paginate(array $input): array
    {
        $query = Db::name('files')->alias('f')->whereNull('f.deleted_at');
        $keyword = trim((string) ($input['keyword'] ?? ''));
        if ($keyword !== '') {
            $query->whereLike('f.original_name', '%' . $keyword . '%');
        }
        $category = (string) ($input['category'] ?? '');
        if ($category !== '') {
            $query->where('f.category', $category);
        }

        $size = max(1, min(100, (int) ($input['page_size'] ?? 10)));
        $page = max(1, (int) ($input['page'] ?? 1));
        $total = (int) (clone $query)->count();
        $list = $query->page($page, $size)->order('f.id', 'desc')->select()->toArray();

        return ['list' => $list, 'total' => $total, 'page' => $page, 'page_size' => $size];
    }

    public function find(int $id): ?array
    {
        $row = Db::name('files')->where('id', $id)->whereNull('deleted_at')->find();

        return $row ? $row->toArray() : null;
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
            $existing = Db::name('files')->where('hash', $hash)->whereNull('deleted_at')->find();
            if ($existing) {
                return $existing;
            }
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
            if (is_array($info)) {
                $width = (int) ($info[0] ?? 0);
                $height = (int) ($info[1] ?? 0);
            }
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
        $data['id'] = (int) Db::name('files')->insertGetId($data);

        return $data;
    }

    public function delete(int $id): int
    {
        $row = $this->find($id);
        if (!$row) {
            throw ApiException::notFound('文件不存在');
        }

        $url = (string) ($row['url'] ?? '');
        if ($url !== '' && $this->isReferenced($url)) {
            throw ApiException::business('该文件已被正文或封面引用，不能删除');
        }

        $affected = (int) Db::name('files')->where('id', $id)->update([
            'deleted_at' => now(),
            'updated_at' => now(),
        ]);
        $path = (string) ($row['path'] ?? '');
        if ($path !== '') {
            $absolute = App::getRootPath() . 'public' . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $path);
            if (is_file($absolute)) {
                @unlink($absolute);
            }
        }

        return $affected;
    }

    private function resolveCategory(string $category, string $ext): string
    {
        $options = SystemSettingsService::categoryOptions();
        $category = trim($category);
        if ($category !== '') {
            foreach ($options as $option) {
                if ($option['value'] === $category) {
                    return $category;
                }
            }
            throw ApiException::param('文件分类不存在或已停用');
        }
        foreach ($options as $option) {
            if (in_array($ext, $option['formats'], true)) {
                return $option['value'];
            }
        }

        throw ApiException::param('不支持的文件类型');
    }

    private function isReferenced(string $url): bool
    {
        foreach (['news', 'products'] as $table) {
            if (Db::name($table)->whereNull('deleted_at')->where('cover_image', $url)->count() > 0) {
                return true;
            }
            if (Db::name($table)->whereNull('deleted_at')->where('content', 'like', '%' . $url . '%')->count() > 0) {
                return true;
            }
        }

        return false;
    }
}
`,

  'app/model/News.php': `<?php
declare(strict_types=1);

namespace app\\model;

class News extends BaseModel
{
    protected $name = 'news';

    protected $type = ['id' => 'integer', 'category_id' => 'integer'];
}
`,

  'app/model/NewsCategory.php': `<?php
declare(strict_types=1);

namespace app\\model;

class NewsCategory extends BaseModel
{
    protected $name = 'news_categories';

    protected $type = ['id' => 'integer'];
}
`,

  'app/model/File.php': `<?php
declare(strict_types=1);

namespace app\\model;

class File extends BaseModel
{
    protected $name = 'files';

    protected $type = ['id' => 'integer', 'size' => 'integer', 'width' => 'integer', 'height' => 'integer', 'uploader_id' => 'integer'];
}
`,

  'database/migrations/003_content_modules.sql': `-- 所有新项目强制内容模块：新闻分类、新闻、文件资源（2026-12-03）
CREATE TABLE IF NOT EXISTS \`yc_news_categories\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(50) NOT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='新闻分类';

CREATE TABLE IF NOT EXISTS \`yc_news\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`title\` VARCHAR(200) NOT NULL,
  \`category_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  \`summary\` VARCHAR(500) DEFAULT NULL,
  \`cover_image\` VARCHAR(500) DEFAULT NULL,
  \`content\` LONGTEXT,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'draft',
  \`published_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_news_category\` (\`category_id\`),
  KEY \`idx_news_status\` (\`status\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='新闻';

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
  KEY \`idx_files_hash\` (\`hash\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文件资源库';
`,

  'resources/admin/src/utils/request.js': `let csrfToken = '';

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
`,

  'resources/admin/src/utils/datetime.js': `export function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(String(value).replace(/-/g, '/'));
  if (Number.isNaN(date.getTime())) return '-';
  const pad = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}
`,

  'resources/admin/src/utils/status.js': `export function statusOptions(type) {
  if (type === 'news') {
    return [{ value: 'draft', label: '草稿' }, { value: 'published', label: '发布' }];
  }
  if (type === 'product') {
    return [{ value: 'draft', label: '草稿' }, { value: 'on_sale', label: '上架' }, { value: 'off_sale', label: '下架' }];
  }
  return [];
}

export function statusLabel(type, value) {
  return statusOptions(type).find((item) => item.value === value)?.label || value || '-';
}
`,

  'resources/admin/src/utils/files.js': `export const FILE_CATEGORY_OPTIONS = [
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
`,

  'resources/admin/src/api/news-category.api.js': `import { request } from '../utils/request';

export function listNewsCategories() { return request('get', '/api/admin/news-categories'); }
export function createNewsCategory(payload) { return request('post', '/api/admin/news-categories', payload); }
export function updateNewsCategory(id, payload) { return request('put', '/api/admin/news-categories/' + id, payload); }
export function deleteNewsCategory(id) { return request('delete', '/api/admin/news-categories/' + id); }
`,

  'resources/admin/src/api/news.api.js': `import { request } from '../utils/request';

export function listNews(params) { return request('get', '/api/admin/news', params); }
export function getNews(id) { return request('get', '/api/admin/news/' + id); }
export function createNews(payload) { return request('post', '/api/admin/news', payload); }
export function updateNews(id, payload) { return request('put', '/api/admin/news/' + id, payload); }
export function deleteNews(id) { return request('delete', '/api/admin/news/' + id); }
`,

  'resources/admin/src/api/dashboard.api.js': `import { request } from '../utils/request';

export function dashboard() { return request('get', '/api/admin/dashboard'); }
`,

  'resources/admin/src/views/dashboard/index.vue': `<template>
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
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <h2 class="section-title">系统状态</h2>
          <div class="section-actions">
            <el-tag :type="statusMeta.type" effect="dark" size="small">{{ statusMeta.text }}</el-tag>
            <span v-if="system" class="checked-at">检测于 {{ system.checked_at }}</span>
            <el-button size="small" :loading="loading" @click="load">
              <el-icon><Refresh /></el-icon><span>刷新</span>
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
                  <el-tag :type="row.required ? 'warning' : 'info'" size="small">{{ row.required ? '必需' : '可选' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="支持状态" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.supported ? 'success' : 'danger'" size="small">{{ row.supported ? '已支持' : '未支持' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="note" label="说明" min-width="220" />
            </el-table>
          </article>

          <article class="info-card info-card--full">
            <div class="info-card__title"><el-icon><Tools /></el-icon><span>业务能力</span></div>
            <div class="capability-grid">
              <div class="capability-item"><span>文件上传</span><el-tag :type="system.capabilities.upload_enabled ? 'success' : 'warning'" size="small">{{ system.capabilities.upload_enabled ? '已开启' : '已关闭' }}</el-tag></div>
              <div class="capability-item"><span>启用文件分类</span><strong>{{ system.capabilities.enabled_file_categories }}</strong></div>
              <div class="capability-item"><span>日志保留天数</span><strong>{{ system.capabilities.log_retention_days }}</strong></div>
              <div class="capability-item"><span>日志清理命令</span><el-tag :type="system.capabilities.log_cleanup_registered ? 'success' : 'warning'" size="small">{{ yesNo(system.capabilities.log_cleanup_registered) }}</el-tag></div>
              <div class="capability-item"><span>富文本编辑器</span><el-tag :type="system.capabilities.richeditor_enabled ? 'success' : 'warning'" size="small">{{ yesNo(system.capabilities.richeditor_enabled) }}</el-tag></div>
              <div class="capability-item"><span>上传目录可写</span><el-tag :type="system.capabilities.upload_directory_writable ? 'success' : 'danger'" size="small">{{ yesNo(system.capabilities.upload_directory_writable) }}</el-tag></div>
            </div>
          </article>
        </template>
      </section>
    </div>
  </PageContainer>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { Cpu, Coin, Document, Goods, Monitor, Refresh, Tools } from '@element-plus/icons-vue';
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

function yesNo(value) { return value ? '是' : '否'; }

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
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 112px;
  padding: 18px;
  border: 1px solid var(--border-color);
  border-radius: var(--card-radius);
  background: var(--card-bg);
  box-shadow: var(--card-shadow);
}
.stat-card__icon {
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
.stat-card__value { margin-top: 6px; font-size: 28px; font-weight: 700; color: var(--el-text-color-primary); }
.stat-card__title, .stat-card__hint { font-size: 12px; color: var(--el-text-color-secondary); }
.stat-card--news { --stat-color: var(--el-color-primary); --stat-soft: var(--el-color-primary-light-9); }
.stat-card--products { --stat-color: var(--el-color-success); --stat-soft: var(--el-color-success-light-9); }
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
.info-card__title { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; font-size: 14px; font-weight: 600; color: var(--el-text-color-primary); }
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
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.capability-item strong { font-size: 16px; color: var(--el-text-color-primary); }
@media (max-width: 768px) { .info-grid { grid-template-columns: 1fr; } }
</style>
`,

  'resources/admin/src/api/file.api.js': `import { request } from '../utils/request';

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
`,

  'resources/admin/src/components/PageContainer.vue': `<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <div class="page-header__title">{{ title }}</div>
        <div v-if="description" class="page-header__desc">{{ description }}</div>
      </div>
      <div class="page-header__actions"><slot name="toolbar" /></div>
    </div>
    <div v-if="$slots.search" class="page-search"><slot name="search" /></div>
    <div class="page-body"><slot /></div>
    <div v-if="$slots.footer" class="page-footer"><slot name="footer" /></div>
  </div>
</template>
<script setup>
defineProps({ title: { type: String, default: '' }, description: { type: String, default: '' } });
</script>
`,

  'resources/admin/src/components/RichTextEditor.vue': `<template>
  <div class="rich-editor">
    <Toolbar class="rich-editor__toolbar" :editor="editorRef" :defaultConfig="toolbarConfig" mode="default" />
    <Editor v-model="innerValue" class="rich-editor__body" :defaultConfig="editorConfig" mode="default" @on-created="handleCreated" />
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
onBeforeUnmount(() => { if (editorRef.value) editorRef.value.destroy(); });
</script>
<style scoped>
.rich-editor { border: 1px solid var(--border-color); border-radius: var(--ctrl-radius); background: #fff; overflow: hidden; }
.rich-editor__toolbar { border-bottom: 1px solid var(--border-color); }
.rich-editor :deep(.w-e-toolbar) { flex-wrap: wrap; }
.rich-editor :deep(.w-e-text-container), .rich-editor :deep(.w-e-scroll), .rich-editor :deep([data-slate-editor]) { min-height: 320px; }
.rich-editor :deep(.w-e-text-container [data-slate-editor]) { padding: 12px 16px; line-height: 1.7; }
</style>
`,

  'resources/admin/src/components/FilePicker.vue': `<template>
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
          <span class="picker-check" :class="{ 'is-selected': isSelected(row) }"><span v-if="isSelected(row)" class="picker-check-mark">✓</span></span>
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
`,

  'resources/admin/src/views/news-categories/index.vue': `<template>
  <PageContainer title="新闻分类" description="维护新闻栏目分类">
    <template #toolbar><el-button type="primary" @click="openCreate">新增分类</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="90" />
      <el-table-column prop="name" label="分类名称" min-width="180" />
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" /></template>
  </PageContainer>
  <el-dialog v-model="visible" :title="editing ? '编辑分类' : '新增分类'" width="480px">
    <el-form label-width="90px">
      <el-form-item label="分类名称"><el-input v-model="form.name" placeholder="请输入分类名称" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>
<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { useTable } from '../../composables/useTable';
import { createNewsCategory, deleteNewsCategory, listNewsCategories, updateNewsCategory } from '../../api/news-category.api';
const { list, total, page, pageSize, loading, load, setPageSize } = useTable(listNewsCategories);
const visible = ref(false);
const editing = ref(false);
const saving = ref(false);
const form = reactive({ id: 0, name: '' });
onMounted(() => load(1));
function openCreate() { editing.value = false; form.id = 0; form.name = ''; visible.value = true; }
function openEdit(row) { editing.value = true; form.id = row.id; form.name = row.name; visible.value = true; }
async function save() {
  if (!form.name) { ElMessage.warning('请填写分类名称'); return; }
  saving.value = true;
  try {
    if (editing.value) await updateNewsCategory(form.id, { name: form.name });
    else await createNewsCategory({ name: form.name });
    ElMessage.success('已保存');
    visible.value = false;
    await load(page.value);
  } catch (e) { ElMessage.error(e.message || '保存失败'); }
  finally { saving.value = false; }
}
async function remove(row) {
  try {
    await ElMessageBox.confirm('确认删除分类「' + row.name + '」？', '提示', { type: 'warning' });
    await deleteNewsCategory(row.id);
    ElMessage.success('已删除');
    await load(page.value);
  } catch (e) { if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '删除失败'); }
}
</script>
`,

  'resources/admin/src/views/news/index.vue': `<template>
  <PageContainer title="新闻管理" description="维护新闻内容与发布状态">
    <template #search>
      <el-input v-model="filters.keyword" class="ctrl" placeholder="搜索标题" clearable @keyup.enter="search" />
      <el-select v-model="filters.category_id" class="ctrl" placeholder="全部分类" clearable>
        <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
      </el-select>
      <el-select v-model="filters.status" class="ctrl" placeholder="全部状态" clearable>
        <el-option v-for="item in statusOptions('news')" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-button @click="search">查询</el-button>
    </template>
    <template #toolbar><el-button type="primary" @click="router.push('/admin/news/create')">新增新闻</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
      <el-table-column prop="category_name" label="分类" width="140" />
      <el-table-column label="状态" width="100"><template #default="{ row }"><el-tag :type="row.status === 'published' ? 'success' : 'info'">{{ statusLabel('news', row.status) }}</el-tag></template></el-table-column>
      <el-table-column label="发布时间" width="160"><template #default="{ row }">{{ formatDateTime(row.published_at || row.created_at) }}</template></el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button link type="primary" @click="router.push('/admin/news/edit/' + row.id)">编辑</el-button>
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
import { useTable } from '../../composables/useTable';
import { deleteNews, listNews } from '../../api/news.api';
import { listNewsCategories } from '../../api/news-category.api';
import { statusLabel, statusOptions } from '../../utils/status';
import { formatDateTime } from '../../utils/datetime';
const router = useRouter();
const filters = reactive({ keyword: '', category_id: 0, status: '' });
const categories = ref([]);
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listNews(Object.assign({}, params, filters)));
onMounted(async () => {
  const res = await listNewsCategories();
  categories.value = res.data || [];
  await load(1);
});
function search() { page.value = 1; return load(1); }
async function remove(row) {
  try {
    await ElMessageBox.confirm('确认删除新闻「' + row.title + '」？', '提示', { type: 'warning' });
    await deleteNews(row.id);
    ElMessage.success('已删除');
    await load(page.value);
  } catch (e) { if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '删除失败'); }
}
</script>
`,

  'resources/admin/src/views/news/form.vue': `<template>
  <PageContainer :title="isEdit ? '编辑新闻' : '新增新闻'" description="完整新闻内容维护">
    <el-form label-width="100px">
      <el-form-item label="标题"><el-input v-model="form.title" placeholder="请输入新闻标题" /></el-form-item>
      <el-form-item label="分类">
        <el-select v-model="form.category_id" class="ctrl wide">
          <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="摘要"><el-input v-model="form.summary" type="textarea" :rows="3" /></el-form-item>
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
      <el-form-item label="状态">
        <el-radio-group v-model="form.status" class="status-radios">
          <el-radio v-for="opt in statusOptions('news')" :key="opt.value" :value="opt.value">{{ opt.label }}</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="内容"><RichTextEditor v-model="form.content" /></el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
        <el-button @click="router.push('/admin/news')">返回</el-button>
      </el-form-item>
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
import { uploadFile } from '../../api/file.api';
import { getNews, createNews, updateNews } from '../../api/news.api';
import { listNewsCategories } from '../../api/news-category.api';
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
  const res = await listNewsCategories();
  categories.value = res.data || [];
  if (!isEdit.value && categories.value.length) form.category_id = categories.value[0].id;
  if (isEdit.value) {
    const detail = await getNews(id.value);
    Object.assign(form, {
      title: detail.data?.title || '', category_id: Number(detail.data?.category_id) || 0,
      summary: detail.data?.summary || '', cover_image: detail.data?.cover_image || '',
      status: detail.data?.status || 'draft', content: detail.data?.content || ''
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
    ElMessage.success('已保存');
    router.push('/admin/news');
  } catch (e) { ElMessage.error(e.message || '保存失败'); }
  finally { saving.value = false; }
}
</script>
<style scoped>
.wide { width: 100%; }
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
`,

  'resources/admin/src/views/files/index.vue': `<template>
  <PageContainer title="文件管理" description="统一管理图片、视频、音频和文档">
    <template #search>
      <el-select v-model="filters.category" class="ctrl" placeholder="全部分类" clearable>
        <el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-input v-model="filters.keyword" class="ctrl" placeholder="搜索文件名" clearable @keyup.enter="search" />
      <el-button @click="search">查询</el-button>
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
      <el-table-column label="上传时间" width="160"><template #default="{ row }">{{ formatDateTime(row.created_at) }}</template></el-table-column>
      <el-table-column label="URL" min-width="220" show-overflow-tooltip><template #default="{ row }">{{ row.url }}</template></el-table-column>
      <el-table-column label="操作" width="120">
        <template #default="{ row }"><el-button link type="danger" @click="remove(row)">删除</el-button></template>
      </el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" /></template>
  </PageContainer>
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
</style>
`,

  'app/controller/api/Log.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\BaseController;
use think\\facade\\Db;

class Log extends BaseController
{
    public function index(): \\think\\Response
    {
        $query = Db::name('operation_logs')->alias('l')
            ->leftJoin('admins a', 'a.id = l.admin_id')
            ->field('l.*, a.username AS admin_username')
            ->whereNull('l.deleted_at');

        $keyword = trim((string) request()->get('keyword', ''));
        if ($keyword !== '') {
            $query->where(function ($q) use ($keyword) {
                $q->whereLike('l.action', '%' . $keyword . '%')
                    ->whereOr('l.detail', 'like', '%' . $keyword . '%')
                    ->whereOr('a.username', 'like', '%' . $keyword . '%');
            });
        }

        $action = trim((string) request()->get('action', ''));
        if ($action !== '') {
            $query->whereLike('l.action', '%' . $action . '%');
        }

        $adminId = (int) request()->get('admin_id', 0);
        if ($adminId > 0) {
            $query->where('l.admin_id', $adminId);
        }

        $start = trim((string) request()->get('start_date', ''));
        if ($start !== '') {
            $query->where('l.created_at', '>=', $start . ' 00:00:00');
        }
        $end = trim((string) request()->get('end_date', ''));
        if ($end !== '') {
            $query->where('l.created_at', '<=', $end . ' 23:59:59');
        }

        $query->order('l.id', 'desc');
        $data = $this->paginate($query, 10);
        foreach ($data['list'] as &$row) {
            $detail = json_decode((string) ($row['detail'] ?? ''), true);
            $row['detail_text'] = is_array($detail) ? json_encode($detail, JSON_UNESCAPED_UNICODE) : (string) ($row['detail'] ?? '');
        }
        unset($row);

        return $this->success($data);
    }
}
`,

  'app/model/OperationLog.php': `<?php
declare(strict_types=1);

namespace app\\model;

class OperationLog extends BaseModel
{
    protected $name = 'operation_logs';

    protected $type = ['id' => 'integer', 'admin_id' => 'integer', 'target_id' => 'integer'];
}
`,

  'app/command/OperationLogCleanup.php': `<?php
declare(strict_types=1);

namespace app\\command;

use app\\service\\SystemSettingsService;
use think\\console\\Command;
use think\\facade\\Db;
use Throwable;

class OperationLogCleanup extends Command
{
    protected function configure(): void
    {
        $this->setName('log:cleanup')->setDescription('清理超过保留天数的操作日志');
    }

    protected function execute($input, $output): int
    {
        $days = 180;
        try {
            $maintenance = SystemSettingsService::all()[SystemSettingsService::KEY_MAINTENANCE];
            if ((int) ($maintenance['log_retention_days'] ?? 0) > 0) {
                $days = (int) $maintenance['log_retention_days'];
            }
        } catch (Throwable $e) {
            $days = 180;
        }

        $count = Db::name('operation_logs')
            ->where('created_at', '<', date('Y-m-d H:i:s', time() - $days * 86400))
            ->delete();

        $output->writeln('cleaned operation logs: ' . $count);
        return self::SUCCESS;
    }
}
`,

  'database/migrations/004_operation_logs.sql': `-- 所有项目强制日志管理：后台操作日志（2026-12-03）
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
`,

  'resources/admin/src/api/log.api.js': `import { request } from '../utils/request';

export function listLogs(params) { return request('get', '/api/admin/logs', params); }
`,

  'resources/admin/src/views/logs/index.vue': `<template>
  <PageContainer title="日志管理" description="查看后台关键操作记录">
    <template #search>
      <el-form inline :model="filters" class="log-search" @submit.prevent="search">
        <el-form-item><el-input v-model="filters.keyword" class="ctrl log-keyword" placeholder="搜索动作/管理员/摘要" clearable @keyup.enter="search" /></el-form-item>
        <el-form-item><el-input v-model="filters.action" class="ctrl log-action" placeholder="动作，例如 news.create" clearable @keyup.enter="search" /></el-form-item>
        <el-form-item><el-input v-model="filters.admin_id" class="ctrl log-admin" placeholder="管理员 ID" clearable @keyup.enter="search" /></el-form-item>
        <el-form-item><el-date-picker v-model="dateRange" class="log-date" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" /></el-form-item>
        <el-form-item><el-button type="primary" @click="search">查询</el-button><el-button @click="reset">重置</el-button></el-form-item>
      </el-form>
    </template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="90" />
      <el-table-column prop="admin_username" label="操作人" width="130"><template #default="{ row }">{{ row.admin_username || ('管理员 #' + row.admin_id) }}</template></el-table-column>
      <el-table-column prop="action" label="动作" width="180" />
      <el-table-column label="对象" width="150"><template #default="{ row }">{{ row.target_type || '-' }}{{ row.target_id ? ' #' + row.target_id : '' }}</template></el-table-column>
      <el-table-column prop="detail_text" label="摘要" min-width="220" show-overflow-tooltip />
      <el-table-column prop="ip" label="IP" width="140" />
      <el-table-column label="操作时间" width="160"><template #default="{ row }">{{ formatDateTime(row.created_at) }}</template></el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" /></template>
  </PageContainer>
</template>
<script setup>
import { onMounted, reactive, ref } from 'vue';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { useTable } from '../../composables/useTable';
import { listLogs } from '../../api/log.api';
import { formatDateTime } from '../../utils/datetime';
const filters = reactive({ keyword: '', action: '', admin_id: '', start_date: '', end_date: '' });
const dateRange = ref([]);
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listLogs(Object.assign({}, params, filters)));
function applyDates() {
  filters.start_date = dateRange.value?.[0] || '';
  filters.end_date = dateRange.value?.[1] || '';
}
function search() { applyDates(); page.value = 1; return load(1); }
function reset() {
  filters.keyword = '';
  filters.action = '';
  filters.admin_id = '';
  filters.start_date = '';
  filters.end_date = '';
  dateRange.value = [];
  search();
}
onMounted(() => load(1));
</script>
<style scoped>
.log-search { display: flex; flex-wrap: wrap; align-items: center; row-gap: 12px; }
.log-search :deep(.el-form-item) { margin-right: 20px; margin-bottom: 0; }
.log-search :deep(.el-form-item:last-child) { margin-right: 0; }
.log-search :deep(.el-form-item__content) { display: flex; align-items: center; gap: 8px; }
.log-keyword { width: 220px; }
.log-action { width: 200px; }
.log-admin { width: 140px; }
.log-date { width: 260px; }
</style>
`,

  'app/service/SystemSettingsService.php': `<?php
declare(strict_types=1);

namespace app\\service;

use think\\facade\\Db;

class SystemSettingsService extends BaseService
{
    public const KEY_UPLOAD_GLOBAL = 'system.upload.global';
    public const KEY_UPLOAD_CATEGORIES = 'system.upload.categories';
    public const KEY_MAINTENANCE = 'system.maintenance';
    public const CATEGORY_META = [
        'image' => ['label' => '图片', 'dir' => 'images', 'formats' => ['jpg', 'jpeg', 'png', 'gif', 'webp'], 'max_size_mb' => 5, 'mime' => ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'gif' => 'image/gif', 'webp' => 'image/webp']],
        'video' => ['label' => '视频', 'dir' => 'videos', 'formats' => ['mp4'], 'max_size_mb' => 100, 'mime' => ['mp4' => 'video/mp4']],
        'audio' => ['label' => '音频', 'dir' => 'audios', 'formats' => ['mp3'], 'max_size_mb' => 20, 'mime' => ['mp3' => 'audio/mpeg', 'mpeg' => 'audio/mpeg']],
        'document' => ['label' => '文档', 'dir' => 'documents', 'formats' => ['txt', 'docx', 'xlsx', 'pdf'], 'max_size_mb' => 20, 'mime' => ['txt' => 'text/plain', 'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'pdf' => 'application/pdf']],
    ];

    public static function defaults(): array
    {
        $categories = [];
        foreach (self::CATEGORY_META as $value => $meta) {
            $categories[$value] = ['enabled' => true, 'formats' => $meta['formats'], 'max_size_mb' => $meta['max_size_mb']];
        }
        return [
            self::KEY_UPLOAD_GLOBAL => ['enabled' => true, 'max_file_size_mb' => 100, 'max_files' => 5, 'hash_dedupe' => true],
            self::KEY_UPLOAD_CATEGORIES => $categories,
            self::KEY_MAINTENANCE => ['log_retention_days' => 180, 'log_settings_changes' => true],
        ];
    }

    public static function all(): array
    {
        $result = self::defaults();
        $rows = Db::name('settings')->whereIn('setting_key', array_keys($result))->whereNull('deleted_at')->select();
        foreach ($rows as $row) {
            $key = (string) ($row['setting_key'] ?? '');
            if (!array_key_exists($key, $result)) continue;
            $decoded = json_decode((string) ($row['setting_value'] ?? ''), true);
            if (is_array($decoded)) $result[$key] = array_replace_recursive($result[$key], $decoded);
        }
        return $result;
    }

    public static function uploadConfig(): array
    {
        return ['global' => self::all()[self::KEY_UPLOAD_GLOBAL], 'categories' => self::categoryOptions()];
    }

    public static function categoryOptions(): array
    {
        $configured = self::all()[self::KEY_UPLOAD_CATEGORIES];
        $options = [];
        foreach (self::CATEGORY_META as $value => $meta) {
            $setting = $configured[$value] ?? [];
            if (!(bool) ($setting['enabled'] ?? true)) continue;
            $formats = array_values(array_intersect((array) ($setting['formats'] ?? $meta['formats']), $meta['formats']));
            if (empty($formats)) $formats = $meta['formats'];
            $maxMb = max(1, (int) ($setting['max_size_mb'] ?? $meta['max_size_mb']));
            $mimes = [];
            foreach ($formats as $ext) { $mimes[] = $meta['mime'][$ext] ?? 'application/octet-stream'; }
            $options[] = ['value' => $value, 'label' => $meta['label'], 'dir' => $meta['dir'], 'enabled' => true, 'formats' => $formats, 'ext' => $formats, 'mime' => array_values(array_unique($mimes)), 'accept' => '.' . implode(',.', $formats), 'max_size' => $maxMb * 1048576, 'max_size_mb' => $maxMb];
        }
        return $options;
    }

    public static function categoryConfig(string $category): ?array
    {
        foreach (self::categoryOptions() as $option) { if ($option['value'] === $category) return $option; }
        return null;
    }

    public static function mimeForExt(string $category, string $ext): string
    {
        $ext = strtolower($ext);
        return (string) (self::CATEGORY_META[$category]['mime'][$ext] ?? '');
    }

    public static function save(array $payload): array
    {
        foreach ($payload as $key => $value) {
            $json = json_encode($value, JSON_UNESCAPED_UNICODE);
            $existing = Db::name('settings')->where('setting_key', $key)->whereNull('deleted_at')->find();
            if ($existing) {
                Db::name('settings')->where('id', (int) $existing['id'])->update(['setting_value' => $json, 'updated_at' => now()]);
            } else {
                Db::name('settings')->insert(['setting_key' => $key, 'setting_value' => $json, 'created_at' => now(), 'updated_at' => now()]);
            }
        }
        return self::all();
    }
}
`,

  'app/validate/SystemSettingsValidate.php': `<?php
declare(strict_types=1);

namespace app\\validate;

use app\\service\\SystemSettingsService;

class SystemSettingsValidate extends BaseValidate
{
    public function forSave(array $input): array
    {
        $globalInput = is_array($input['global'] ?? null) ? $input['global'] : [];
        $maxFileMb = $this->boundInt($globalInput['max_file_size_mb'] ?? 100, 1, 1024, '全局单文件上限需在 1-1024MB 之间');
        $global = ['enabled' => $this->boolValue($globalInput['enabled'] ?? true), 'max_file_size_mb' => $maxFileMb, 'max_files' => $this->boundInt($globalInput['max_files'] ?? 5, 1, 20, '单次上传数量需在 1-20 之间'), 'hash_dedupe' => $this->boolValue($globalInput['hash_dedupe'] ?? true)];

        $categories = [];
        $categoriesInput = is_array($input['categories'] ?? null) ? $input['categories'] : [];
        foreach (SystemSettingsService::CATEGORY_META as $value => $meta) {
            $item = is_array($categoriesInput[$value] ?? null) ? $categoriesInput[$value] : [];
            $rawFormats = is_array($item['formats'] ?? null) ? $item['formats'] : $meta['formats'];
            $formats = [];
            foreach ($rawFormats as $format) {
                $format = strtolower(trim((string) $format));
                if (in_array($format, $meta['formats'], true) && !in_array($format, $formats, true)) $formats[] = $format;
            }
            if (empty($formats)) $this->fail($meta['label'] . '至少保留一种允许格式');
            $categories[$value] = ['enabled' => $this->boolValue($item['enabled'] ?? true), 'formats' => $formats, 'max_size_mb' => $this->boundInt($item['max_size_mb'] ?? $meta['max_size_mb'], 1, $maxFileMb, $meta['label'] . '单文件大小不能超过全局上限')];
        }

        $maintenanceInput = is_array($input['maintenance'] ?? null) ? $input['maintenance'] : [];
        $maintenance = ['log_retention_days' => $this->boundInt($maintenanceInput['log_retention_days'] ?? 180, 1, 3650, '日志保留天数需在 1-3650 之间'), 'log_settings_changes' => $this->boolValue($maintenanceInput['log_settings_changes'] ?? true)];

        return [SystemSettingsService::KEY_UPLOAD_GLOBAL => $global, SystemSettingsService::KEY_UPLOAD_CATEGORIES => $categories, SystemSettingsService::KEY_MAINTENANCE => $maintenance];
    }

    private function boolValue($value): bool
    {
        if (is_bool($value)) return $value;
        return in_array(strtolower((string) $value), ['1', 'true', 'yes', 'on'], true);
    }

    private function boundInt($value, int $min, int $max, string $message): int
    {
        $int = $this->intValue($value);
        if ($int < $min || $int > $max) $this->fail($message);
        return $int;
    }
}
`,

  'app/controller/api/SystemSettings.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\service\\OperationLogger;
use app\\service\\SystemSettingsService;
use app\\validate\\SystemSettingsValidate;
use think\\Request;

class SystemSettings extends \\app\\BaseController
{
    public function index()
    {
        return $this->success(SystemSettingsService::all());
    }

    public function upload()
    {
        return $this->success(SystemSettingsService::uploadConfig());
    }

    public function save()
    {
        $before = SystemSettingsService::all();
        /** @var Request $request */
        $request = request();
        $payload = (new SystemSettingsValidate())->forSave($request->param());
        $settings = SystemSettingsService::save($payload);
        if (!empty($before[SystemSettingsService::KEY_MAINTENANCE]['log_settings_changes'])) {
            OperationLogger::log($request, 'system_settings.update', 'settings', 0, ['keys' => array_keys($payload)]);
        }
        return $this->success($settings, '已保存');
    }
}
`,

  'database/migrations/005_system_settings.sql': `-- 所有项目强制系统设置默认值（2026-12-03）
INSERT IGNORE INTO \`yc_settings\` (\`setting_key\`, \`setting_value\`, \`created_at\`, \`updated_at\`) VALUES
('system.upload.global', '{"enabled":true,"max_file_size_mb":100,"max_files":5,"hash_dedupe":true}', NOW(), NOW()),
('system.upload.categories', '{"image":{"enabled":true,"formats":["jpg","jpeg","png","gif","webp"],"max_size_mb":5},"video":{"enabled":true,"formats":["mp4"],"max_size_mb":100},"audio":{"enabled":true,"formats":["mp3"],"max_size_mb":20},"document":{"enabled":true,"formats":["txt","docx","xlsx","pdf"],"max_size_mb":20}}', NOW(), NOW()),
('system.maintenance', '{"log_retention_days":180,"log_settings_changes":true}', NOW(), NOW());
`,

  'resources/admin/src/api/system-settings.api.js': `import { request } from '../utils/request';

export function getSystemSettings() { return request('get', '/api/admin/system-settings'); }
export function getUploadSettings() { return request('get', '/api/admin/system-settings/upload'); }
export function saveSystemSettings(payload) { return request('post', '/api/admin/system-settings', payload); }
`,

  'resources/admin/src/views/system-settings/index.vue': `<template>
  <PageContainer title="系统设置" description="配置后台运行规则与上传限制">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="文件上传" name="upload">
        <el-form :model="form" label-width="160px" class="settings-form">
          <div class="section-title">全局上传设置</div>
          <el-form-item label="允许文件上传"><el-switch v-model="form.global.enabled" /></el-form-item>
          <el-form-item label="全局单文件上限"><el-input-number v-model="form.global.max_file_size_mb" :min="1" :max="1024" :disabled="!form.global.enabled" /><span class="unit">MB</span></el-form-item>
          <el-form-item label="单次最多上传"><el-input-number v-model="form.global.max_files" :min="1" :max="20" :disabled="!form.global.enabled" /><span class="unit">个</span></el-form-item>
          <el-form-item label="相同文件去重"><el-switch v-model="form.global.hash_dedupe" :disabled="!form.global.enabled" /></el-form-item>
          <div class="section-title">分类上传设置</div>
          <div class="category-grid">
            <div v-for="meta in categoryMeta" :key="meta.value" class="category-card">
              <div class="card-header"><span>{{ meta.label }}</span><el-switch v-model="form.categories[meta.value].enabled" :disabled="!form.global.enabled" /></div>
              <el-form-item label="允许格式" label-width="86px">
                <el-checkbox-group v-model="form.categories[meta.value].formats" :disabled="!form.global.enabled || !form.categories[meta.value].enabled">
                  <el-checkbox v-for="format in meta.formats" :key="format" :value="format">{{ format }}</el-checkbox>
                </el-checkbox-group>
              </el-form-item>
              <el-form-item label="单文件上限" label-width="86px"><el-input-number v-model="form.categories[meta.value].max_size_mb" :min="1" :max="form.global.max_file_size_mb" :disabled="!form.global.enabled || !form.categories[meta.value].enabled" /><span class="unit">MB</span></el-form-item>
            </div>
          </div>
        </el-form>
      </el-tab-pane>
      <el-tab-pane label="运行维护" name="maintenance">
        <el-form :model="form" label-width="180px" class="settings-form">
          <el-form-item label="日志保留天数"><el-input-number v-model="form.maintenance.log_retention_days" :min="1" :max="3650" /><span class="unit">天</span></el-form-item>
          <el-form-item label="记录系统设置变更"><el-switch v-model="form.maintenance.log_settings_changes" /></el-form-item>
          <el-alert type="info" :closable="false" title="日志清理" description="日志保留天数由 log:cleanup 命令读取；禁用分类或格式只影响新上传，不影响已有文件访问。" />
        </el-form>
      </el-tab-pane>
    </el-tabs>
    <template #footer><el-button type="primary" :loading="saving" @click="save">保存设置</el-button></template>
  </PageContainer>
</template>
<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import { getSystemSettings, saveSystemSettings } from '../../api/system-settings.api';
const categoryMeta = [{ value: 'image', label: '图片', formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }, { value: 'video', label: '视频', formats: ['mp4'] }, { value: 'audio', label: '音频', formats: ['mp3'] }, { value: 'document', label: '文档', formats: ['txt', 'docx', 'xlsx', 'pdf'] }];
const activeTab = ref('upload');
const saving = ref(false);
const form = reactive({ global: { enabled: true, max_file_size_mb: 100, max_files: 5, hash_dedupe: true }, categories: { image: { enabled: true, formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'], max_size_mb: 5 }, video: { enabled: true, formats: ['mp4'], max_size_mb: 100 }, audio: { enabled: true, formats: ['mp3'], max_size_mb: 20 }, document: { enabled: true, formats: ['txt', 'docx', 'xlsx', 'pdf'], max_size_mb: 20 } }, maintenance: { log_retention_days: 180, log_settings_changes: true } });
onMounted(async () => {
  const res = await getSystemSettings();
  const data = res.data || {};
  Object.assign(form.global, data['system.upload.global'] || {});
  for (const meta of categoryMeta) Object.assign(form.categories[meta.value], (data['system.upload.categories'] || {})[meta.value] || {});
  Object.assign(form.maintenance, data['system.maintenance'] || {});
});
async function save() {
  saving.value = true;
  try {
    await saveSystemSettings({ global: form.global, categories: form.categories, maintenance: form.maintenance });
    ElMessage.success('已保存');
  } catch (e) { ElMessage.error(e.message || '保存失败'); }
  finally { saving.value = false; }
}
</script>
<style scoped>
.settings-form { max-width: 960px; }
.section-title { margin: 4px 0 16px; padding-left: 10px; border-left: 3px solid var(--el-color-primary); font-weight: 600; }
.category-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; width: 100%; }
.category-card { padding: 16px; border: 1px solid var(--border-color); border-radius: var(--card-radius); background: var(--el-fill-color-lighter); }
.card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; font-weight: 600; }
.unit { margin-left: 8px; color: var(--el-text-color-secondary); }
.settings-form :deep(.el-input-number) { width: 220px; }
</style>
`
};
