<template>
  <div class="page">
    <h2>书库作品管理</h2>

    <div class="toolbar">
      <el-button type="primary" @click="openCreate" :icon="Plus">添加书库作品</el-button>
      <el-select v-model="filterCountry" placeholder="按国别筛选" clearable style="width: 160px; margin-left: 12px" @change="fetch">
        <el-option v-for="c in countries" :key="c" :label="c" :value="c" />
      </el-select>
    </div>

    <el-dialog v-model="showForm" :title="editingId ? '编辑' : '添加书库作品'" width="720px" destroy-on-close>
      <el-form :model="form" label-position="top">
        <el-row :gutter="16">
          <el-col :span="14"><el-form-item label="作品标题" required><el-input v-model="form.title" placeholder="作品标题" /></el-form-item></el-col>
          <el-col :span="5"><el-form-item label="国别"><el-select v-model="form.country" placeholder="选择国别" clearable filterable allow-create><el-option v-for="c in countries" :key="c" :label="c" :value="c" /></el-select></el-form-item></el-col>
          <el-col :span="5"><el-form-item label="朝代"><el-input v-model="form.dynasty" placeholder="如：唐、宋" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8"><el-form-item label="原作者" required><el-input v-model="form.author" placeholder="如：李白" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="题材标签"><el-select v-model="form.tagNames" placeholder="选择标签（可多选）" multiple filterable allow-create style="width: 100%"><el-option v-for="t in allTags" :key="t.id" :label="`${t.name}（${t.useCount}）`" :value="t.name" /></el-select></el-form-item>
        <el-form-item label="摘要"><el-input v-model="form.summary" type="textarea" :rows="2" placeholder="简短介绍" /></el-form-item>
        <el-form-item label="正文" required><el-input v-model="form.content" type="textarea" :rows="12" placeholder="作品正文..." /></el-form-item>
        <el-form-item label="封面图">
          <el-upload class="cover-upload" :auto-upload="true" :show-file-list="false" :http-request="handleUpload" accept="image/*">
            <img v-if="form.coverUrl" :src="form.coverUrl" class="cover-preview" />
            <el-button v-else><el-icon :size="16"><Plus /></el-icon> 上传封面</el-button>
          </el-upload>
          <el-input v-if="form.coverUrl" v-model="form.coverUrl" placeholder="或直接输入URL" style="margin-top: 8px" size="small" />
        </el-form-item>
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
          <span class="meta">{{ w.createTime?.slice(0, 10) }} · {{ w.viewCount }} 阅读</span>
        </div>
        <div class="actions">
          <el-button size="small" @click="edit(w)">编辑</el-button>
          <el-popconfirm title="确定软删除？" @confirm="del(w.id)"><template #reference><el-button size="small" type="danger" plain>删除</el-button></template></el-popconfirm>
          <el-popconfirm title="彻底物理删除？不可恢复！" @confirm="forceDel(w.id)"><template #reference><el-button size="small" type="danger">彻底删除</el-button></template></el-popconfirm>
        </div>
      </div>
      <el-empty v-if="!loading && !works.length" description="暂无书库作品" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { listMasterpieces, createMasterpiece, updateMasterpiece, deleteMasterpiece, forceDeleteMasterpiece, getMasterpieceCountries, listTags, uploadImage, type MasterpieceVO, type TagVO } from '@/api/operation'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import type { UploadRequestOptions } from 'element-plus'

const works = ref<MasterpieceVO[]>([]); const loading = ref(false); const showForm = ref(false); const saving = ref(false); const editingId = ref(0)
const countries = ref<string[]>([]); const allTags = ref<TagVO[]>([]); const filterCountry = ref('')
const form = reactive({ title: '', content: '', author: '', dynasty: '', country: '', summary: '', coverUrl: '', tagNames: [] as string[] })

onMounted(() => { fetch(); loadMeta() })
async function loadMeta() {
  try { countries.value = (await getMasterpieceCountries()).data || []; allTags.value = (await listTags()).data?.records || [] } catch {}
}
async function fetch() {
  loading.value = true
  try { works.value = (await listMasterpieces(1, 100, filterCountry.value || undefined)).data?.records || [] } finally { loading.value = false }
}

function parseAuthor(raw: string | null) {
  if (!raw) return { author: '', dynasty: '' }
  const m = raw.match(/^〔(.+?)〕(.+)$/)
  return m ? { dynasty: m[1], author: m[2] } : { author: raw, dynasty: '' }
}

function openCreate() { editingId.value = 0; resetForm(); showForm.value = true }
function resetForm() { form.title = ''; form.content = ''; form.author = ''; form.dynasty = ''; form.country = ''; form.summary = ''; form.coverUrl = ''; form.tagNames = [] }

function edit(w: MasterpieceVO) {
  editingId.value = w.id
  const p = parseAuthor(w.originalAuthor)
  form.title = w.title; form.content = w.content; form.author = p.author
  form.dynasty = p.dynasty; form.summary = w.summary || ''; form.coverUrl = w.coverUrl || ''
  form.country = w.country || ''
  form.tagNames = []  // 后端暂不返回 tagNames，编辑时保持为空
  showForm.value = true
}

async function handleSave() {
  if (!form.title || !form.content || !form.author) return ElMessage.warning('标题、原作者和正文必填')
  saving.value = true
  try {
    const payload = { ...form, tagNames: form.tagNames.length ? form.tagNames : undefined }
    if (editingId.value) {
      await updateMasterpiece(editingId.value, payload as Record<string, unknown>)
      ElMessage.success('已更新')
    } else {
      await createMasterpiece(payload)
      ElMessage.success('已发布')
    }
    showForm.value = false; fetch(); loadMeta()
  } finally { saving.value = false }
}

async function handleUpload(options: UploadRequestOptions) {
  try {
    const res = await uploadImage(options.file as File)
    if (res.code === 200) { form.coverUrl = res.data.url; ElMessage.success('已上传') }
    else ElMessage.error(res.message || '上传失败')
  } catch { ElMessage.error('上传失败') }
}

async function del(id: number) {
  await deleteMasterpiece(id); ElMessage.success('已删除'); fetch()
}
async function forceDel(id: number) {
  await forceDeleteMasterpiece(id); ElMessage.success('已彻底删除'); fetch()
}
</script>

<style scoped>
.page h2 { font-size: 22px; font-weight: 700; color: #e0e0e0; margin: 0 0 20px; }
.toolbar { margin-bottom: 16px; display: flex; align-items: center; }
.list { display: flex; flex-direction: column; gap: 8px; }
.item { display: flex; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.06); border-radius: 10px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); padding: 16px 20px; border: 1px solid rgba(255,255,255,0.12); }
.info h3 { font-size: 15px; font-weight: 600; color: #e0e0e0; margin: 0 0 4px; }
.author { font-weight: 400; color: #E6A23C; font-size: 13px; margin-left: 6px; }
.meta { font-size: 12px; color: #666; }
.actions { display: flex; gap: 8px; flex-shrink: 0; }
.cover-upload { display: inline-block; }
.cover-preview { width: 120px; height: 80px; object-fit: cover; border-radius: 6px; border: 1px solid rgba(255,255,255,0.12); cursor: pointer; }
</style>
