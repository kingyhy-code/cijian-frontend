<template>
  <div class="page">
    <h2>内容审核</h2>
    <div class="tabs">
      <button :class="{ active: filter === 0 }" @click="filter = 0; fetch()">待审</button>
      <button :class="{ active: filter === 1 }" @click="filter = 1; fetch()">已通过</button>
      <button :class="{ active: filter === 2 }" @click="filter = 2; fetch()">已驳回</button>
    </div>
    <div class="list" v-loading="loading">
      <div v-for="w in works" :key="w.id" class="item">
        <div class="info">
          <h3>{{ w.title }}</h3>
          <span class="meta">作者 ID: {{ w.authorId }} · {{ w.createTime }}</span>
        </div>
        <div class="actions" v-if="w.status === 0">
          <el-button size="small" type="success" @click="approve(w.id)">通过</el-button>
          <el-button size="small" type="danger" @click="reject(w.id)">驳回</el-button>
        </div>
        <el-tag v-else :type="w.status === 1 ? 'success' : 'danger'" size="small">
          {{ w.status === 1 ? '已通过' : '已驳回' }}
        </el-tag>
        <el-popconfirm title="确定软删除？" @confirm="remove(w.id, w.title)"><template #reference><el-button size="small" type="danger" plain>删除</el-button></template></el-popconfirm>
        <el-popconfirm title="彻底物理删除？不可恢复！" @confirm="forceRemove(w.id)"><template #reference><el-button size="small" type="danger">彻底删除</el-button></template></el-popconfirm>
      </div>
      <el-empty v-if="!loading && !works.length" description="暂无数据" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getPendingWorks, getAllWorks, approveWork, rejectWork, deleteWork, forceDeleteWork, type OpWork } from '@/api/operation'
import { ElMessage } from 'element-plus'

const filter = ref(0)
const works = ref<OpWork[]>([])
const loading = ref(false)

onMounted(() => fetch())
async function fetch() {
  loading.value = true
  try {
    const res = filter.value === 0 ? await getPendingWorks() : await getAllWorks(filter.value)
    works.value = res.data?.records || []
  } finally { loading.value = false }
}
async function approve(id: number) {
  await approveWork(id); ElMessage.success('已通过'); fetch()
}
async function reject(id: number) {
  await rejectWork(id); ElMessage.success('已驳回'); fetch()
}
async function remove(id: number, _title: string) {
  await deleteWork(id); ElMessage.success('已删除'); fetch()
}
async function forceRemove(id: number) {
  await forceDeleteWork(id); ElMessage.success('已彻底删除'); fetch()
}
</script>

<style scoped>
.page h2 { font-size: 22px; font-weight: 700; color: #e0e0e0; margin: 0 0 20px; }
.tabs { display: flex; gap: 2px; margin-bottom: 20px; }
.tabs button { padding: 8px 18px; border: none; background: transparent; border-radius: 8px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); font-size: 14px; color: #888; cursor: pointer; }
.tabs button:hover { background: rgba(255,255,255,0.06); }
.tabs button.active { color: #a78bfa; font-weight: 600; background: rgba(167,139,250,0.1); }
.list { display: flex; flex-direction: column; gap: 8px; }
.item { display: flex; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.06); border-radius: 10px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); padding: 16px 20px; border: 1px solid rgba(255,255,255,0.12); }
.info h3 { font-size: 15px; font-weight: 600; color: #e0e0e0; margin: 0 0 4px; }
.meta { font-size: 12px; color: #666; }
.actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
