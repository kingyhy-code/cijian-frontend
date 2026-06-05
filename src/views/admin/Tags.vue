<template>
  <div class="page">
    <h2>标签管理</h2>

    <div class="toolbar">
      <el-input v-model="newTagName" placeholder="输入新标签名" style="width: 260px" @keyup.enter="addTag" />
      <el-button type="primary" style="margin-left: 12px" @click="addTag" :icon="Plus">添加标签</el-button>
    </div>

    <div class="list" v-loading="loading">
      <div v-for="t in tags" :key="t.id" class="item">
        <div class="info">
          <span class="name">{{ t.name }}</span>
          <span class="count">{{ t.useCount }} 个作品使用</span>
        </div>
        <div class="actions">
          <el-button size="small" @click="startEdit(t)">编辑</el-button>
          <el-popconfirm title="确定删除该标签？关联将一并清除。" @confirm="remove(t.id)"><template #reference><el-button size="small" type="danger">删除</el-button></template></el-popconfirm>
        </div>
      </div>
      <el-empty v-if="!loading && !tags.length" description="暂无标签" />
    </div>

    <el-dialog v-model="showEdit" title="编辑标签" width="400px">
      <el-input v-model="editName" placeholder="标签名" />
      <template #footer>
        <el-button @click="showEdit = false">取消</el-button>
        <el-button type="primary" @click="saveEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listTags, createTag, updateTag, deleteTag, type TagVO } from '@/api/operation'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

const tags = ref<TagVO[]>([]); const loading = ref(false); const newTagName = ref('')
const showEdit = ref(false); const editName = ref(''); const editingId = ref(0)

onMounted(() => fetch())
async function fetch() {
  loading.value = true
  try { tags.value = (await listTags(1, 200)).data?.records || [] } finally { loading.value = false }
}

async function addTag() {
  const name = newTagName.value.trim()
  if (!name) return ElMessage.warning('请输入标签名')
  await createTag(name); ElMessage.success('已添加'); newTagName.value = ''; fetch()
}

function startEdit(t: TagVO) {
  editingId.value = t.id; editName.value = t.name; showEdit.value = true
}

async function saveEdit() {
  const name = editName.value.trim()
  if (!name) return ElMessage.warning('请输入标签名')
  await updateTag(editingId.value, name); ElMessage.success('已更新'); showEdit.value = false; fetch()
}

async function remove(id: number) {
  await deleteTag(id); ElMessage.success('已删除'); fetch()
}
</script>

<style scoped>
.page h2 { font-size: 22px; font-weight: 700; color: #e0e0e0; margin: 0 0 20px; }
.toolbar { margin-bottom: 16px; display: flex; align-items: center; }
.list { display: flex; flex-direction: column; gap: 8px; }
.item { display: flex; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.06); border-radius: 10px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); padding: 14px 20px; border: 1px solid rgba(255,255,255,0.12); }
.info { display: flex; align-items: center; gap: 12px; }
.name { font-size: 15px; font-weight: 600; color: #e0e0e0; }
.count { font-size: 12px; color: #666; }
.actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
