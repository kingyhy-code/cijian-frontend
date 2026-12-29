<template>
  <div class="page">
    <h2>书库管理</h2>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate" :icon="Plus">添加书籍</el-button>
      <el-select v-model="filterCountry" placeholder="按分类筛选" clearable style="width: 160px; margin-left: 12px" @change="fetch">
        <el-option v-for="c in countries" :key="c" :label="c" :value="c" />
      </el-select>
    </div>

    <el-dialog v-model="showForm" :title="editingId ? '编辑书籍' : '添加书籍'" width="720px" destroy-on-close>
      <el-form :model="form" label-position="top">
        <el-row :gutter="16">
          <el-col :span="14"><el-form-item label="书名" required><el-input v-model="form.title" maxlength="40" show-word-limit placeholder="如：匆匆（最多 40 字）" /></el-form-item></el-col>
          <el-col :span="10"><el-form-item label="分类"><el-select v-model="form.country" placeholder="选择分类（散文/散文诗…）" clearable filterable allow-create style="width: 100%"><el-option v-for="c in countries" :key="c" :label="c" :value="c" /></el-select></el-form-item></el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8"><el-form-item label="作者" required><el-input v-model="form.author" placeholder="如：朱自清" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="简介"><el-input v-model="form.summary" type="textarea" :rows="2" maxlength="120" show-word-limit placeholder="简短介绍（最多 120 字，书库卡片整段展示）" /></el-form-item>
        <el-form-item label="正文" required><el-input v-model="form.content" type="textarea" :rows="12" placeholder="书籍正文（段落以空行分隔）..." /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showForm = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">{{ editingId ? '保存' : '发布' }}</el-button>
      </template>
    </el-dialog>

    <div class="list" v-loading="loading">
      <div v-for="w in works" :key="w.id" class="item">
        <div class="info">
          <h3>
            {{ w.title }}
            <span class="author">{{ w.originalAuthor || '' }}</span>
            <el-tag v-if="w.country" size="small" type="info" style="margin-left: 6px">{{ w.country }}</el-tag>
          </h3>
          <span class="meta">入库时间 {{ w.createTime?.slice(0, 10) }}</span>
        </div>
        <div class="actions">
          <el-button size="small" @click="edit(w)">编辑</el-button>
          <el-popconfirm title="删除后该书将下架并向量重建，确定？" @confirm="del(w.id)"><template #reference><el-button size="small" type="danger" plain>删除</el-button></template></el-popconfirm>
        </div>
      </div>
      <el-empty v-if="!loading && !works.length" description="暂无书籍" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { listMasterpieces, createMasterpiece, updateMasterpiece, deleteMasterpiece, getMasterpieceCountries, type MasterpieceVO } from '@/api/operation'
import { getBookDetail } from '@/api/book'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

const works = ref<MasterpieceVO[]>([]); const loading = ref(false); const showForm = ref(false); const saving = ref(false); const editingId = ref(0)
const countries = ref<string[]>([]); const filterCountry = ref('')
const form = reactive({ title: '', content: '', author: '', country: '', summary: '' })

onMounted(() => { fetch(); loadMeta() })
async function loadMeta() {
  try { countries.value = (await getMasterpieceCountries()).data || [] } catch {}
}
async function fetch() {
  loading.value = true
  try { works.value = (await listMasterpieces(1, 100, filterCountry.value || undefined)).data?.records || [] } finally { loading.value = false }
}

function openCreate() { editingId.value = 0; resetForm(); showForm.value = true }
function resetForm() { form.title = ''; form.content = ''; form.author = ''; form.country = ''; form.summary = '' }

/** 编辑：列表接口不含正文全文，先拉书籍详情补齐 */
async function edit(w: MasterpieceVO) {
  editingId.value = w.id
  form.title = w.title; form.author = w.originalAuthor || ''; form.summary = w.summary || ''
  form.country = w.country || ''; form.content = w.content
  if (!form.content) {
    try { form.content = (await getBookDetail(w.id)).data?.content || '' } catch {}
  }
  showForm.value = true
}

async function handleSave() {
  if (!form.title || !form.content || !form.author) return ElMessage.warning('书名、作者和正文必填')
  saving.value = true
  try {
    if (editingId.value) {
      await updateMasterpiece(editingId.value, { ...form } as Record<string, unknown>)
      ElMessage.success('已更新，向量已自动重建')
    } else {
      await createMasterpiece(form)
      ElMessage.success('已发布，向量已自动重建')
    }
    showForm.value = false; fetch(); loadMeta()
  } finally { saving.value = false }
}

async function del(id: number) {
  await deleteMasterpiece(id); ElMessage.success('已删除'); fetch(); loadMeta()
}
</script>

<style scoped>
.page { max-width: none; padding: 0; }
.page h2 { font-family: var(--font-serif); font-size: 22px; font-weight: 600; color: var(--text-primary); margin: 0 0 20px; }
.toolbar { margin-bottom: 16px; display: flex; align-items: center; }
.list { display: flex; flex-direction: column; gap: 10px; }
.item {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm);
  padding: 16px 20px; transition: border-color 0.15s, box-shadow 0.15s;
}
.item:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); }
.info { min-width: 0; }
.info h3 { font-size: 15px; font-weight: 600; color: var(--text-primary); margin: 0 0 4px; }
.author { font-weight: 400; color: var(--accent-amber); font-size: 13px; margin-left: 6px; }
.meta { font-size: 12px; color: var(--text-disabled); }
.actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
