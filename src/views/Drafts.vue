<template>
  <div class="page">
    <div class="head"><h2>草稿箱</h2></div>
    <div v-loading="loading">
      <div class="draft-list" v-if="drafts.length">
        <div
          v-for="d in drafts"
          :key="d.id"
          class="draft-row"
          @click="$router.push(`/write/${d.id}`)"
        >
          <div class="draft-cover" v-if="d.coverUrl">
            <img :src="d.coverUrl" :alt="d.title" />
          </div>
          <div class="draft-body">
            <h3>{{ d.title || '无标题' }}</h3>
            <p class="draft-summary" v-if="d.summary">{{ d.summary }}</p>
            <p class="draft-summary" v-else-if="d.contentPreview">{{ d.contentPreview }}</p>
            <span class="draft-time">{{ formatDate(d.updatedAt) }}</span>
          </div>
          <div class="draft-actions" @click.stop>
            <el-button size="small" type="primary" @click="$router.push(`/publish/${d.id}`)">发布</el-button>
            <el-button size="small" @click.stop="handleDelete(d)">删除</el-button>
          </div>
        </div>
      </div>
      <el-empty v-if="!loading && !drafts.length" description="暂无草稿" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { listDrafts, deleteWork } from '@/api/content'
import type { WorkSimpleVO } from '@/types'
import { formatDate } from '@/utils/date'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const drafts = ref<WorkSimpleVO[]>([])
const loading = ref(false)

async function fetch() {
  loading.value = true
  try {
    const res = await listDrafts()
    drafts.value = res.data ?? []
  } finally {
    loading.value = false
  }
}

async function handleDelete(d: WorkSimpleVO) {
  try {
    await ElMessageBox.confirm('确定删除草稿"' + (d.title || '无标题') + '"吗？删除后不可恢复。', '删除确认', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await deleteWork(d.id)
    drafts.value = drafts.value.filter(w => w.id !== d.id)
    ElMessage.success('草稿已删除')
  } catch {}
}

onMounted(fetch)
</script>

<style scoped>
.page { max-width: 720px; margin: 0 auto; padding: 48px 24px; }
.head { margin-bottom: 24px; }
.head h2 { font-size: 24px; font-weight: 700; color: #1a1a1a; margin: 0; }

.draft-list { display: flex; flex-direction: column; }
.draft-row {
  display: flex; align-items: center; gap: 14px; padding: 16px 0;
  border-bottom: 1px solid #e8e8e8; cursor: pointer;
  transition: background 0.15s;
}
.draft-row:hover { background: rgba(0,0,0,0.01); }

.draft-cover { flex-shrink: 0; width: 96px; height: 64px; border-radius: 6px; overflow: hidden; border: 1px solid #e8e8e8; }
.draft-cover img { width: 100%; height: 100%; object-fit: cover; }

.draft-body { flex: 1; min-width: 0; }
.draft-body h3 { font-size: 16px; font-weight: 600; color: #2c2c2c; margin: 0 0 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.draft-summary { font-size: 13px; color: #999; margin: 0 0 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.draft-time { font-size: 12px; color: #bbb; }

.draft-actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
