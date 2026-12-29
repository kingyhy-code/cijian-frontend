<template>
  <div class="page">
    <h2>用户管理</h2>
    <div class="list" v-loading="loading">
      <div v-for="u in users" :key="u.id" class="item">
        <div class="info">
          <h3>{{ u.nickname }} <el-tag :type="u.status === 1 ? 'success' : 'danger'" size="small">{{ u.status === 1 ? '正常' : '禁用' }}</el-tag></h3>
          <span class="meta">@{{ u.username }} · {{ u.role }} · {{ u.createTime }}</span>
        </div>
        <div class="actions">
          <el-button v-if="u.status !== 2" size="small" type="danger" plain @click="disable(u.id)">禁用</el-button>
          <el-button v-if="u.status !== 1" size="small" type="success" plain @click="enable(u.id)">启用</el-button>
        </div>
      </div>
      <el-empty v-if="!loading && !users.length" description="暂无用户" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listUsers, disableUser, enableUser, type OpUser } from '@/api/operation'
import { ElMessage, ElMessageBox } from 'element-plus'

const users = ref<OpUser[]>([]); const loading = ref(false)

onMounted(() => fetch())
async function fetch() {
  loading.value = true
  try { users.value = (await listUsers(1, 100)).data?.records || [] } finally { loading.value = false }
}
async function disable(id: number) {
  try { await ElMessageBox.confirm('确定禁用该用户？禁用后该用户无法登录。', '提示', { type: 'warning' }) } catch { return }
  await disableUser(id); ElMessage.success('已禁用'); fetch()
}
async function enable(id: number) {
  await enableUser(id); ElMessage.success('已启用'); fetch()
}
</script>

<style scoped>
.page { max-width: none; padding: 0; }
.page h2 { font-family: var(--font-serif); font-size: 22px; font-weight: 600; color: var(--text-primary); margin: 0 0 20px; }
.list { display: flex; flex-direction: column; gap: 10px; }
.item {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm);
  padding: 16px 20px; transition: border-color 0.15s, box-shadow 0.15s;
}
.item:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); }
.info { min-width: 0; }
.info h3 { font-size: 15px; font-weight: 600; color: var(--text-primary); margin: 0 0 4px; display: flex; align-items: center; gap: 8px; }
.meta { font-size: 12px; color: var(--text-disabled); }
.actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
