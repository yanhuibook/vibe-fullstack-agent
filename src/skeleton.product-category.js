/** 企业官网内容管理域：产品分类固定文件（2026-12-05）。 */

export const CORPORATE_PRODUCT_CATEGORY_SERVICE = `<?php
declare(strict_types=1);

namespace app\\service;

use app\\exception\\ApiException;
use think\\facade\\Db;

class ProductCategoryService extends ContentService
{
    public const MAX_LEVEL = 3;

    protected string \$table = 'product_categories';
    protected string \$alias = 'c';

    protected array \$filterRules = [
        'keyword' => ['field' => 'c.name', 'type' => 'like'],
        'status'  => ['field' => 'c.status', 'type' => 'enum', 'values' => ['enabled', 'disabled']],
    ];

    protected array \$sortRules = [
        'id'    => 'c.id',
        'name'  => 'c.name',
        'sort'  => 'c.sort',
        'level' => 'c.level',
    ];

    protected string \$defaultSort = 'c.level asc, c.sort asc, c.id asc';

    public function paginate(array \$input): array
    {
        return \$this->list(Db::name(\$this->table)->alias(\$this->alias)->whereNull('c.deleted_at'), \$input);
    }

    public function enabledOptions(): array
    {
        \$rows = Db::name(\$this->table)
            ->whereNull('deleted_at')
            ->where('status', 'enabled')
            ->order('sort', 'asc')
            ->order('id', 'asc')
            ->field('id, parent_id, level, path, name')
            ->select()
            ->toArray();

        \$parentIds = Db::name(\$this->table)->whereNull('deleted_at')->where('parent_id', '>', 0)->column('parent_id');
        \$parentIdSet = [];
        foreach (\$parentIds as \$parentId) {
            \$parentIdSet[(int) \$parentId] = true;
        }

        foreach (\$rows as &\$row) {
            \$row['id'] = (int) \$row['id'];
            \$row['parent_id'] = (int) (\$row['parent_id'] ?? 0);
            \$row['level'] = (int) (\$row['level'] ?? 1);
            if ((string) (\$row['path'] ?? '') === '') {
                \$row['path'] = (string) \$row['name'];
            }
            \$row['leaf'] = !isset(\$parentIdSet[\$row['id']]);
        }
        unset(\$row);

        return \$rows;
    }

    /** @param array<string, mixed> \$data */
    public function buildSaveData(array \$data, int \$excludeId = 0): array
    {
        \$parentId = max(0, (int) (\$data['parent_id'] ?? 0));
        \$level = 1;
        \$path = (string) \$data['name'];

        if (\$parentId > 0) {
            if (\$parentId === \$excludeId || \$this->isDescendant(\$parentId, \$excludeId)) {
                throw ApiException::param('父级分类不能选择自己或自己的子分类');
            }
            \$parent = Db::name(\$this->table)->whereNull('deleted_at')->find(\$parentId);
            if (!\$parent || (\$parent['status'] ?? '') !== 'enabled') {
                throw ApiException::param('请选择有效的父级分类');
            }
            \$parentLevel = (int) (\$parent['level'] ?? 1);
            if (\$parentLevel >= self::MAX_LEVEL) {
                throw ApiException::param('产品分类最多支持三级');
            }
            \$level = \$parentLevel + 1;
            \$parentPath = trim((string) (\$parent['path'] ?? ''));
            \$parentName = (string) (\$parent['name'] ?? '');
            \$prefix = \$parentPath !== '' ? \$parentPath : \$parentName;
            \$path = (\$prefix !== '' ? \$prefix . ' / ' : '') . \$data['name'];
        }

        return array_merge(\$data, [
            'parent_id' => \$parentId,
            'level' => \$level,
            'path' => \$path,
        ]);
    }

    public function refreshDescendants(int \$id): void
    {
        \$parent = \$this->find(\$id);
        if (!\$parent) {
            return;
        }
        \$children = Db::name(\$this->table)
            ->whereNull('deleted_at')
            ->where('parent_id', \$id)
            ->order('sort', 'asc')
            ->order('id', 'asc')
            ->select()
            ->toArray();
        \$parentPath = trim((string) (\$parent['path'] ?? ''));
        \$prefix = \$parentPath !== '' ? \$parentPath : (string) (\$parent['name'] ?? '');

        foreach (\$children as \$child) {
            \$childId = (int) \$child['id'];
            \$childPath = (\$prefix !== '' ? \$prefix . ' / ' : '') . (string) (\$child['name'] ?? '');
            Db::name(\$this->table)->where('id', \$childId)->update([
                'level' => (int) (\$parent['level'] ?? 1) + 1,
                'path' => \$childPath,
                'updated_at' => now(),
            ]);
            \$this->refreshDescendants(\$childId);
        }
    }

    public function existsName(string \$name, int \$excludeId = 0): bool
    {
        \$query = Db::name(\$this->table)->where('name', \$name)->whereNull('deleted_at');
        if (\$excludeId > 0) {
            \$query->where('id', '<>', \$excludeId);
        }
        return (int) \$query->count() > 0;
    }

    public function childrenCount(int \$id): int
    {
        return (int) Db::name(\$this->table)->where('parent_id', \$id)->whereNull('deleted_at')->count();
    }

    public function referencedCount(int \$id): int
    {
        return (int) Db::name('products')->where('category_id', \$id)->whereNull('deleted_at')->count();
    }

    public function isSelectable(int \$id): bool
    {
        if (\$id <= 0) {
            return false;
        }
        foreach (\$this->enabledOptions() as \$row) {
            if ((int) \$row['id'] === \$id) {
                return !empty(\$row['leaf']);
            }
        }
        return false;
    }

    public function ancestorIds(int \$id): string
    {
        \$ids = [];
        \$current = (int) Db::name(\$this->table)->whereNull('deleted_at')->where('id', \$id)->value('parent_id');
        \$seen = [];
        while (\$current > 0 && !isset(\$seen[\$current])) {
            \$ids[] = \$current;
            \$seen[\$current] = true;
            \$current = (int) Db::name(\$this->table)->whereNull('deleted_at')->where('id', \$current)->value('parent_id');
        }
        return implode(',', array_reverse(\$ids));
    }

    private function isDescendant(int \$candidateParentId, int \$id): bool
    {
        if (\$id <= 0) {
            return false;
        }
        \$current = \$candidateParentId;
        \$seen = [];
        while (\$current > 0 && !isset(\$seen[\$current])) {
            if (\$current === \$id) {
                return true;
            }
            \$seen[\$current] = true;
            \$current = (int) Db::name(\$this->table)->whereNull('deleted_at')->where('id', \$current)->value('parent_id');
        }
        return false;
    }
}
`;

export const CORPORATE_PRODUCT_CATEGORY_VALIDATE = `<?php
declare(strict_types=1);

namespace app\\validate;

class ProductCategoryValidate extends BaseValidate
{
    /** @return array{name: string, parent_id: int, sort: int, status: string} */
    public function forSave(array \$data): array
    {
        \$name = \$this->requireText(\$data['name'] ?? '', '分类名称不能为空');
        if (mb_strlen(\$name) > 100) {
            \$this->fail('分类名称不能超过 100 字符');
        }

        return [
            'name'      => \$name,
            'parent_id' => \$this->requireNonNegativeInt(\$data['parent_id'] ?? 0, '父级分类无效'),
            'sort'      => \$this->requireNonNegativeInt(\$data['sort'] ?? 0, '排序不能为负数'),
            'status'    => \$this->requireInList((string) (\$data['status'] ?? 'enabled'), ['enabled', 'disabled'], '分类状态无效'),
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
        \$data = \$this->service->buildSaveData(\$data);
        \$id = \$this->service->transaction(fn () => \$this->service->create(\$data + ['created_at' => now(), 'updated_at' => now()]));
        OperationLogger::log(request(), 'product_category.create', 'product_category', (int) \$id, ['name' => \$data['name'], 'parent_id' => \$data['parent_id']]);

        return \$this->success(['id' => (int) \$id]);
    }

    public function update(\$id)
    {
        \$id = (int) \$id;
        \$data = (new ProductCategoryValidate())->forSave(request()->param());
        if (\$this->service->existsName(\$data['name'], \$id)) {
            throw ApiException::param('分类名称已存在');
        }
        \$data = \$this->service->buildSaveData(\$data, \$id);
        \$this->service->transaction(function () use (\$id, \$data): void {
            \$this->service->update(\$id, \$data + ['updated_at' => now()]);
            \$this->service->refreshDescendants(\$id);
        });
        OperationLogger::log(request(), 'product_category.update', 'product_category', \$id, ['name' => \$data['name'], 'parent_id' => \$data['parent_id']]);

        return \$this->success(null, 'ok');
    }

    public function delete(\$id)
    {
        \$id = (int) \$id;
        if (\$this->service->childrenCount(\$id) > 0) {
            throw ApiException::param('该分类下还有子分类，不能删除');
        }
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

export const CORPORATE_PRODUCT_CATEGORY_TREE_MIGRATION = `-- 产品分类树：分类最多三级，产品只挂叶子分类（2026-12-05）
-- MySQL 8 幂等 ALTER：先查 information_schema，再 PREPARE 动态执行；禁止 MariaDB 专有 IF NOT EXISTS。

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_product_categories\` ADD COLUMN \`parent_id\` BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER \`id\`') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_product_categories' AND COLUMN_NAME = 'parent_id');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_product_categories\` ADD COLUMN \`level\` TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER \`parent_id\`') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_product_categories' AND COLUMN_NAME = 'level');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_product_categories\` ADD COLUMN \`path\` VARCHAR(500) NOT NULL DEFAULT '''' AFTER \`level\`') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_product_categories' AND COLUMN_NAME = 'path');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_product_categories\` ADD KEY \`idx_product_categories_parent\` (\`parent_id\`)') FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_product_categories' AND INDEX_NAME = 'idx_product_categories_parent');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_products\` ADD COLUMN \`ancestor_ids\` VARCHAR(500) NOT NULL DEFAULT '''' AFTER \`category_id\`') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_products' AND COLUMN_NAME = 'ancestor_ids');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0, 'SELECT 1', 'ALTER TABLE \`yc_products\` ADD KEY \`idx_products_ancestors\` (\`ancestor_ids\`)') FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'yc_products' AND INDEX_NAME = 'idx_products_ancestors');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE \`yc_product_categories\` SET \`level\` = 1 WHERE \`deleted_at\` IS NULL AND (\`level\` = 0 OR \`level\` IS NULL);
UPDATE \`yc_product_categories\` SET \`path\` = \`name\` WHERE \`deleted_at\` IS NULL AND (\`path\` IS NULL OR \`path\` = '');
`;

export const CORPORATE_PRODUCT_CATEGORY_API = `import { request } from '../utils/request';

export function listProductCategories(params) { return request('get', '/api/admin/product-categories', params); }
export async function productCategoryOptions(options = {}) {
  const res = await request('get', '/api/admin/product-categories/options', options.params || undefined);
  const list = res.data?.list ?? [];
  return options.includeParents ? list : list.filter((item) => item.leaf !== false);
}
export function createProductCategory(payload) { return request('post', '/api/admin/product-categories', payload); }
export function updateProductCategory(id, payload) { return request('put', '/api/admin/product-categories/' + id, payload); }
export function deleteProductCategory(id) { return request('delete', '/api/admin/product-categories/' + id); }
`;

export const CORPORATE_PRODUCT_CATEGORY_VIEW = `<template>
  <PageContainer title="产品分类" description="最多三级分类，新增产品时只能选择启用叶子分类">
    <template #search>
      <el-form inline :model="filters" @submit.prevent="search">
        <el-form-item>
          <el-input v-model="filters.keyword" class="ctrl" placeholder="搜索分类名称" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item>
          <el-select v-model="filters.status" class="ctrl" placeholder="全部状态" clearable @change="search">
            <el-option label="启用" value="enabled" />
            <el-option label="停用" value="disabled" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </template>
    <template #toolbar><el-button type="primary" @click="openCreate">新增分类</el-button></template>
    <el-table :data="list" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="分类名称" />
      <el-table-column label="层级" width="80"><template #default="{ row }">{{ Number(row.level) || 1 }} 级</template></el-table-column>
      <el-table-column label="完整路径"><template #default="{ row }">{{ row.path || row.name }}</template></el-table-column>
      <el-table-column prop="sort" label="排序" width="80" />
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
  <el-dialog v-model="dialog" :title="editing ? '编辑分类' : '新增分类'" width="480px">
    <el-form :model="form" label-width="80px">
      <el-form-item label="父级分类">
        <el-select v-model="form.parent_id" class="ctrl" placeholder="顶级分类" clearable>
          <el-option label="顶级分类" :value="0" />
          <el-option v-for="item in parentOptions" :key="item.id" :label="item.path || item.name" :value="Number(item.id)" />
        </el-select>
      </el-form-item>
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
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import PageContainer from '../../components/PageContainer.vue';
import PaginationBar from '../../components/PaginationBar.vue';
import { useTable } from '../../composables/useTable';
import { formatDateTime } from '../../utils/datetime';
import { listProductCategories, createProductCategory, updateProductCategory, deleteProductCategory, productCategoryOptions } from '../../api/product-category.api';

const filters = reactive({ keyword: '', status: '' });
const { list, total, page, pageSize, loading, load, setPageSize } = useTable((params) => listProductCategories({ ...params, ...filters }), 10);
const dialog = ref(false);
const saving = ref(false);
const editing = ref(null);
const allCategoryOptions = ref([]);
const excludedParentIds = ref([]);
const form = reactive({ name: '', parent_id: 0, sort: 0, status: 'enabled' });

const parentOptions = computed(() => allCategoryOptions.value.filter((item) => !excludedParentIds.value.includes(Number(item.id))));

function search() { load(1); }
function reset() { filters.keyword = ''; filters.status = ''; search(); }
function collectDescendantIds(rootId, rows) {
  const ids = new Set([Number(rootId)]);
  let changed = true;
  while (changed) {
    changed = false;
    rows.forEach((item) => {
      const id = Number(item.id);
      const parentId = Number(item.parent_id) || 0;
      if (parentId && ids.has(parentId) && !ids.has(id)) {
        ids.add(id);
        changed = true;
      }
    });
  }
  return Array.from(ids);
}
async function loadParentOptions() {
  allCategoryOptions.value = await productCategoryOptions({ includeParents: true });
}
function openCreate() {
  editing.value = null;
  excludedParentIds.value = [];
  Object.assign(form, { name: '', parent_id: 0, sort: 0, status: 'enabled' });
  dialog.value = true;
}
function openEdit(row) {
  editing.value = row.id;
  excludedParentIds.value = collectDescendantIds(row.id, allCategoryOptions.value);
  Object.assign(form, { name: row.name || '', parent_id: Number(row.parent_id) || 0, sort: Number(row.sort) || 0, status: row.status || 'enabled' });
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
    await Promise.all([load(), loadParentOptions()]);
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
    await Promise.all([load(), loadParentOptions()]);
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败');
  }
}
onMounted(async () => {
  await Promise.all([load(1), loadParentOptions()]);
});
</script>
`;
