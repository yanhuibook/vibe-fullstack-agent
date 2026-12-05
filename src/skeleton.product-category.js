/** 企业官网内容管理域：产品分类固定文件（2026-12-05）。 */

export const CORPORATE_PRODUCT_CATEGORY_SERVICE = `<?php
declare(strict_types=1);

namespace app\\service;

use think\\facade\\Db;

class ProductCategoryService extends ContentService
{
    protected string \$table = 'product_categories';
    protected string \$alias = 'c';

    protected array \$filterRules = [
        'keyword' => ['field' => 'c.name', 'type' => 'like'],
        'status'  => ['field' => 'c.status', 'type' => 'enum', 'values' => ['enabled', 'disabled']],
    ];

    protected array \$sortRules = [
        'id'   => 'c.id',
        'name' => 'c.name',
        'sort' => 'c.sort',
    ];

    protected string \$defaultSort = 'c.sort asc, c.id asc';

    public function paginate(array \$input): array
    {
        return \$this->list(Db::name(\$this->table)->alias(\$this->alias)->whereNull('c.deleted_at'), \$input);
    }

    public function enabledOptions(): array
    {
        return Db::name(\$this->table)
            ->whereNull('deleted_at')
            ->where('status', 'enabled')
            ->order('sort', 'asc')
            ->order('id', 'asc')
            ->field('id, name')
            ->select()
            ->toArray();
    }

    public function existsName(string \$name, int \$excludeId = 0): bool
    {
        \$query = Db::name(\$this->table)->where('name', \$name)->whereNull('deleted_at');
        if (\$excludeId > 0) {
            \$query->where('id', '<>', \$excludeId);
        }
        return (int) \$query->count() > 0;
    }

    public function referencedCount(int \$id): int
    {
        return (int) Db::name('products')->where('category_id', \$id)->whereNull('deleted_at')->count();
    }
}
`;

export const CORPORATE_PRODUCT_CATEGORY_VALIDATE = `<?php
declare(strict_types=1);

namespace app\\validate;

class ProductCategoryValidate extends BaseValidate
{
    /** @return array{name: string, sort: int, status: string} */
    public function forSave(array \$data): array
    {
        \$name = \$this->requireText(\$data['name'] ?? '', '分类名称不能为空');
        if (mb_strlen(\$name) > 100) {
            \$this->fail('分类名称不能超过 100 字符');
        }

        return [
            'name'   => \$name,
            'sort'   => \$this->requireNonNegativeInt(\$data['sort'] ?? 0, '排序不能为负数'),
            'status' => \$this->requireInList((string) (\$data['status'] ?? 'enabled'), ['enabled', 'disabled'], '分类状态无效'),
        ];
    }
}
`;

export const CORPORATE_PRODUCT_CATEGORY_CONTROLLER = `<?php
declare(strict_types=1);

namespace app\\controller\\api;

use app\\exception\\ApiException;
use app\\service\\OperationLogger;
use app\\service\\ProductCategoryService;
use app\\validate\\ProductCategoryValidate;

class ProductCategory extends \\app\\BaseController
{
    private ProductCategoryService \$service;

    public function __construct()
    {
        \$this->service = new ProductCategoryService();
    }

    public function index()
    {
        return \$this->success(\$this->service->paginate(request()->param()));
    }

    public function options()
    {
        return \$this->success(['list' => \$this->service->enabledOptions()]);
    }

    public function store()
    {
        \$data = (new ProductCategoryValidate())->forSave(request()->param());
        if (\$this->service->existsName(\$data['name'])) {
            throw ApiException::param('分类名称已存在');
        }
        \$id = \$this->service->transaction(fn () => \$this->service->create(\$data + ['created_at' => now(), 'updated_at' => now()]));
        OperationLogger::log(request(), 'product_category.create', 'product_category', (int) \$id, ['name' => \$data['name']]);

        return \$this->success(['id' => (int) \$id]);
    }

    public function update(\$id)
    {
        \$id = (int) \$id;
        \$data = (new ProductCategoryValidate())->forSave(request()->param());
        if (\$this->service->existsName(\$data['name'], \$id)) {
            throw ApiException::param('分类名称已存在');
        }
        \$this->service->transaction(fn () => \$this->service->update(\$id, \$data + ['updated_at' => now()]));
        OperationLogger::log(request(), 'product_category.update', 'product_category', \$id, ['name' => \$data['name']]);

        return \$this->success(null, 'ok');
    }

    public function delete(\$id)
    {
        \$id = (int) \$id;
        if (\$this->service->referencedCount(\$id) > 0) {
            throw ApiException::param('该分类下还有产品，不能删除');
        }
        \$this->service->transaction(fn () => \$this->service->softDelete(\$id));
        OperationLogger::log(request(), 'product_category.delete', 'product_category', \$id, ['id' => \$id]);

        return \$this->success(null, 'ok');
    }
}
`;

export const CORPORATE_PRODUCT_CATEGORY_MIGRATION = `-- 产品分类：内容管理分组新增产品分类，产品改用 category_id 关联（2026-12-05）

CREATE TABLE IF NOT EXISTS \`yc_product_categories\` (
  \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(100) NOT NULL,
  \`sort\` INT NOT NULL DEFAULT 0,
  \`status\` VARCHAR(20) NOT NULL DEFAULT 'enabled',
  \`created_at\` DATETIME DEFAULT NULL,
  \`updated_at\` DATETIME DEFAULT NULL,
  \`deleted_at\` DATETIME DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_product_category_name\` (\`name\`, \`deleted_at\`),
  KEY \`idx_product_category_status\` (\`status\`, \`sort\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_products\` ADD COLUMN \`category_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER \`category\`') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_products' AND COLUMN_NAME = 'category_id');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_products\` ADD KEY \`idx_products_category\` (\`category_id\`)') FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_products' AND INDEX_NAME = 'idx_products_category');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE \`yc_products\` p
  INNER JOIN \`yc_product_categories\` c ON c.\`name\` = p.\`category\` AND c.\`deleted_at\` IS NULL
SET p.\`category_id\` = c.\`id\`
WHERE p.\`category_id\` = 0 AND p.\`category\` IS NOT NULL AND p.\`category\` <> '';
`;

export const CORPORATE_PRODUCT_CATEGORY_API = `import { request } from '../utils/request';

export function listProductCategories(params) { return request('get', '/api/admin/product-categories', params); }
export async function productCategoryOptions() {
  const res = await request('get', '/api/admin/product-categories/options');
  return res.data?.list ?? [];
}
export function createProductCategory(payload) { return request('post', '/api/admin/product-categories', payload); }
export function updateProductCategory(id, payload) { return request('put', '/api/admin/product-categories/' + id, payload); }
export function deleteProductCategory(id) { return request('delete', '/api/admin/product-categories/' + id); }
`;

export const CORPORATE_PRODUCT_CATEGORY_VIEW = `<template>
  <PageContainer title="产品分类" description="统一维护产品分类，新增产品时从这里选择">
    <template #search>
      <el-input v-model="filters.keyword" class="ctrl" placeholder="搜索分类名称" clearable @keyup.enter="search" />
      <el-select v-model="filters.status" class="ctrl" placeholder="全部状态" clearable @change="search">
        <el-option label="启用" value="enabled" />
        <el-option label="停用" value="disabled" />
      </el-select>
      <el-button @click="search">查询</el-button>
      <el-button @click="reset">重置</el-button>
    </template>
    <template #toolbar><el-button type="primary" @click="openCreate">新增分类</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="分类名称" />
      <el-table-column prop="sort" label="排序" width="100" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'enabled' ? 'success' : 'info'">{{ row.status === 'enabled' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="180"><template #default="{ row }">{{ formatDateTime(row.created_at) }}</template></el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer><PaginationBar :total="total" :page="page" :page-size="pageSize" @change="load" @size-change="setPageSize" /></template>
  </PageContainer>
  <el-dialog v-model="dialog" :title="editing ? '编辑分类' : '新增分类'" width="420px">
    <el-form :model="form" label-width="80px">
      <el-form-item label="名称"><el-input v-model="form.name" maxlength="100" /></el-form-item>
      <el-form-item label="排序"><el-input-number v-model="form.sort" :min="0" /></el-form-item>
      <el-form-item label="状态">
        <el-radio-group v-model="form.status">
          <el-radio value="enabled">启用</el-radio>
          <el-radio value="disabled">停用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer><el-button @click="dialog = false">取消</el-button><el-button type="primary" :loading="saving" @click="save">确定</el-button></template>
  </el-dialog>
</template>
<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { useTable } from '../../composables/useTable';
import { formatDateTime } from '../../utils/datetime';
import { listProductCategories, createProductCategory, updateProductCategory, deleteProductCategory } from '../../api/product-category.api';

const filters = reactive({ keyword: '', status: '' });
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listProductCategories({ ...params, ...filters }), 10);
const dialog = ref(false);
const saving = ref(false);
const editing = ref(null);
const form = reactive({ name: '', sort: 0, status: 'enabled' });

function search() { load(1); }
function reset() { filters.keyword = ''; filters.status = ''; search(); }
function openCreate() {
  editing.value = null;
  Object.assign(form, { name: '', sort: 0, status: 'enabled' });
  dialog.value = true;
}
function openEdit(row) {
  editing.value = row.id;
  Object.assign(form, { name: row.name || '', sort: Number(row.sort) || 0, status: row.status || 'enabled' });
  dialog.value = true;
}
async function save() {
  if (!form.name) { ElMessage.warning('请填写分类名称'); return; }
  saving.value = true;
  try {
    if (editing.value) await updateProductCategory(editing.value, { ...form });
    else await createProductCategory({ ...form });
    ElMessage.success(editing.value ? '已更新' : '已新增');
    dialog.value = false;
    await load();
  } catch (e) {
    ElMessage.error(e.message || '保存失败');
  } finally {
    saving.value = false;
  }
}
async function remove(row) {
  try {
    await ElMessageBox.confirm('确认删除分类「' + row.name + '」？', '提示', { type: 'warning' });
    await deleteProductCategory(row.id);
    ElMessage.success('已删除');
    await load();
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败');
  }
}
onMounted(() => load(1));
</script>
`;
