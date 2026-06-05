<template>
  <div class="page">
    <h2>用户管理</h2>
    <div class="list" v-loading="loading">
      <div v-for="u in users" :key="u.id" class="item">
        <div class="info">
          <h3>{{ u.nickname }} <el-tag :type="u.status === 1 ? 'success' : 'danger'" size="small">{{ u.status === 1 ? '正常' : '禁用' }}</el-tag></h3>
          <span class="meta">{{ u.email }} · {{ u.createTime }}</span>
        </div>
        <div class="actions">
          <el-button v-if="u.status !== 0" size="small" type="danger" plain @click="disable(u.id)">禁用</el-button>
          <el-button v-if="u.status !== 1" size="small" type="success" plain @click="enable(u.id)">启用</el-button>
          <el-popconfirm title="确定软删除该用户？" @confirm="remove(u.id, u.nickname)"><template #reference><el-button size="small" type="danger" plain>删除</el-button></template></el-popconfirm>
          <el-popconfirm title="彻底物理删除？用户所有数据将被清空！" @confirm="forceRemove(u.id)"><template #reference><el-button size="small" type="danger">彻底删除</el-button></template></el-popconfirm>
        </div>
      </div>
      <el-empty v-if="!loading && !users.length" description="暂无用户" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listUsers, disableUser, enableUser, deleteUser, forceDeleteUser, type OpUser } from '@/api/operation'
import { ElMessage, ElMessageBox } from 'element-plus'

const users = ref<OpUser[]>([]); const loading = ref(false)

onMounted(() => fetch())
async function fetch() {
  loading.value = true
  try { users.value = (await listUsers(1, 100)).data?.records || [] } finally { loading.value = false }
}
async function disable(id: number) {
  try { await ElMessageBox.confirm('确定禁用该用户？', '提示', { type: 'warning' }) } catch { return }
  await disableUser(id); ElMessage.success('已禁用'); fetch()
}
async function enable(id: number) {
  await enableUser(id); ElMessage.success('已启用'); fetch()
}
async function remove(id: number, _name: string) {
  await deleteUser(id); ElMessage.success('已删除'); fetch()
}
async function forceRemove(id: number) {
  await forceDeleteUser(id); ElMessage.success('已彻底删除'); fetch()
}
</script>

<style scoped>
.page h2 { font-size: 22px; font-weight: 700; color: #e0e0e0; margin: 0 0 20px; }
.list { display: flex; flex-direction: column; gap: 8px; }
.item { display: flex; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.06); border-radius: 10px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); padding: 16px 20px; border: 1px solid rgba(255,255,255,0.12); }
.info h3 { font-size: 15px; font-weight: 600; color: #e0e0e0; margin: 0 0 4px; display: flex; align-items: center; gap: 8px; }
.meta { font-size: 12px; color: #666; }
.actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
