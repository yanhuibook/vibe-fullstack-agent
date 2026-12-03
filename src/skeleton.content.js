/**
 * 所有新项目强制拥有的内容骨架：新闻分类 / 新闻管理 / 文件管理。
 *
 * 来源：2026-12-03 用户明确要求“所有新建项目都要有新闻分类和新闻管理，文件管理也必须有”。
 * 这些文件在内核层无条件注入，preset（如 corporate-site）可用同名文件覆盖为更丰富的实现。
 */

export const CONTENT_MODULE_FILES = {
  'app/controller/api/NewsCategory.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\BaseController;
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

        return $this->success(null, '已删除');
    }
}
`,

  'app/controller/api/News.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\BaseController;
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

        return $this->success(null, '已删除');
    }
}
`,

  'app/controller/api/File.php': `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\BaseController;
use app\\service\\FileService;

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

        return $this->success($row, '上传成功');
    }

    public function delete(int $id): Response
    {
        $this->service->delete($id);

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
        $result = [];
        foreach (self::CATEGORIES as $value => $config) {
            $result[] = ['value' => $value, 'label' => $config['label'], 'accept' => $config['accept'], 'max_size' => $config['max_size'], 'ext' => $config['ext']];
        }

        return $result;
    }

    public function paginate(array $input): array
    {
        $query = Db::name('files')->alias('f')->whereNull('f.deleted_at');
        $keyword = trim((string) ($input['keyword'] ?? ''));
        if ($keyword !== '') {
            $query->whereLike('f.original_name', '%' . $keyword . '%');
        }
        $category = (string) ($input['category'] ?? '');
        if (isset(self::CATEGORIES[$category])) {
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

        $originalName = basename((string) $file->getOriginalName());
        $ext = strtolower((string) pathinfo($originalName, PATHINFO_EXTENSION));
        $category = $this->resolveCategory($category, $ext);
        $config = self::CATEGORIES[$category];
        if (!in_array($ext, $config['ext'], true)) {
            throw ApiException::param($config['label'] . '仅支持：' . implode('、', $config['ext']));
        }

        $mime = strtolower(strtok((string) $file->getMime(), ';') ?: '');
        if (!in_array($mime, $config['mime'], true)) {
            throw ApiException::param('文件类型与扩展名不匹配');
        }

        $size = (int) $file->getSize();
        if ($size <= 0 || $size > $config['max_size']) {
            throw ApiException::param('文件过大或内容为空');
        }

        $hash = md5_file($file->getRealPath());
        if ($hash === false) {
            throw ApiException::param('无法读取文件内容');
        }
        $existing = Db::name('files')->where('hash', $hash)->whereNull('deleted_at')->find();
        if ($existing) {
            return $existing->toArray();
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
        $category = trim($category);
        if ($category !== '') {
            if (!isset(self::CATEGORIES[$category])) {
                throw ApiException::param('未知的文件分类');
            }
            return $category;
        }
        foreach (self::CATEGORIES as $value => $config) {
            if (in_array($ext, $config['ext'], true)) {
                return $value;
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
      <el-radio-group v-model="category" @change="load(1)">
        <el-radio-button v-for="item in availableCategories" :key="item.value" :value="item.value">{{ item.label }}</el-radio-button>
      </el-radio-group>
      <el-input v-model="keyword" class="picker-search" placeholder="搜索文件名" clearable @keyup.enter="load(1)" />
      <el-button @click="load(1)">搜索</el-button>
      <el-upload ref="uploadRef" :auto-upload="false" :show-file-list="false" :accept="currentAccept" :on-change="handleFileChange">
        <template #trigger><el-button>选择本地文件</el-button></template>
      </el-upload>
      <el-button type="primary" :disabled="!pending" :loading="uploading" @click="uploadPending">上传</el-button>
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
import { listFiles, uploadFile } from '../api/file.api';
import { acceptForCategory, fileCategoryLabel, FILE_CATEGORY_OPTIONS, formatFileSize } from '../utils/files';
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
const uploadRef = ref(null);
const availableCategories = computed(() => props.categories && props.categories.length ? FILE_CATEGORY_OPTIONS.filter((item) => props.categories.includes(item.value)) : FILE_CATEGORY_OPTIONS);
const currentAccept = computed(() => acceptForCategory(category.value));
function isSelected(row) { return Boolean(selected.value && row && selected.value.id === row.id); }
function chooseRow(row) { selected.value = row; }
function rowClassName({ row }) { return isSelected(row) ? 'picker-selected-row' : ''; }
function open(preferred = '') {
  const wanted = String(preferred || '');
  category.value = availableCategories.value.some((item) => item.value === wanted) ? wanted : (availableCategories.value[0]?.value || 'image');
  keyword.value = '';
  selected.value = null;
  pending.value = null;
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
function handleFileChange(item) { pending.value = item.raw || null; }
async function uploadPending() {
  if (!pending.value) { ElMessage.warning('请先选择本地文件'); return; }
  uploading.value = true;
  try {
    const res = await uploadFile(pending.value, category.value);
    selected.value = res.data || null;
    ElMessage.success('上传成功');
    pending.value = null;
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
        <el-option v-for="item in FILE_CATEGORY_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-input v-model="filters.keyword" class="ctrl" placeholder="搜索文件名" clearable @keyup.enter="search" />
      <el-button @click="search">查询</el-button>
    </template>
    <template #toolbar>
      <el-radio-group v-model="uploadCategory">
        <el-radio-button v-for="item in FILE_CATEGORY_OPTIONS" :key="item.value" :value="item.value">{{ item.label }}</el-radio-button>
      </el-radio-group>
      <el-upload ref="uploadRef" :auto-upload="false" :show-file-list="false" :accept="acceptForCategory(uploadCategory)" :on-change="handleFileChange">
        <template #trigger><el-button type="primary">选择文件</el-button></template>
      </el-upload>
      <el-button type="success" :disabled="!pending" :loading="uploading" @click="uploadPending">上传</el-button>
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
import { reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { useTable } from '../../composables/useTable';
import { deleteFile, listFiles, uploadFile } from '../../api/file.api';
import { acceptForCategory, fileCategoryLabel, FILE_CATEGORY_OPTIONS, formatFileSize } from '../../utils/files';
import { formatDateTime } from '../../utils/datetime';
const filters = reactive({ category: '', keyword: '' });
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listFiles(Object.assign({}, params, filters)), 12);
const uploadCategory = ref('image');
const pending = ref(null);
const uploading = ref(false);
const uploadRef = ref(null);
function search() { page.value = 1; return load(1); }
function handleFileChange(file) { pending.value = file.raw || null; }
async function uploadPending() {
  if (!pending.value) { ElMessage.warning('请先选择文件'); return; }
  uploading.value = true;
  try {
    await uploadFile(pending.value, uploadCategory.value);
    ElMessage.success('上传成功');
    pending.value = null;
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
</style>
`,

};
