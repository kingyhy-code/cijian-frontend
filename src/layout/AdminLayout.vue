<template>
  <div class="admin-shell">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <router-link to="/admin" class="brand">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
        <span>辞间后台</span>
      </router-link>
      <nav class="nav">
        <router-link to="/admin" class="nav-item" :class="{ active: $route.path === '/admin' }">
          <el-icon :size="16"><DataAnalysis /></el-icon> 运营看板
        </router-link>
        <router-link to="/admin/masterpiece" class="nav-item" :class="{ active: $route.path === '/admin/masterpiece' }">
          <el-icon :size="16"><Medal /></el-icon> 书库
        </router-link>
        <router-link to="/admin/users" class="nav-item" :class="{ active: $route.path === '/admin/users' }">
          <el-icon :size="16"><User /></el-icon> 用户管理
        </router-link>
        <router-link to="/admin/tasks" class="nav-item" :class="{ active: $route.path === '/admin/tasks' }">
          <el-icon :size="16"><Monitor /></el-icon> 任务运维
        </router-link>
      </nav>
      <div class="sidebar-footer">
        <router-link to="/" class="back-link">
          <el-icon :size="14"><Back /></el-icon> 返回社区
        </router-link>
      </div>
    </aside>

    <!-- 主内容 -->
    <div class="main">
      <header class="topbar">
        <h1>{{ pageTitle }}</h1>
      </header>
      <div class="content">
        <router-view />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { DataAnalysis, User, Back, Medal, Monitor } from '@element-plus/icons-vue'

const route = useRoute()
const titles: Record<string, string> = {
  AdminDashboard: '运营看板', AdminMasterpiece: '书库', AdminUsers: '用户管理', AdminTasks: '任务运维',
}
const pageTitle = computed(() => titles[route.name as string] || '运营后台')
</script>

<style scoped>
.admin-shell { display: flex; min-height: 100vh; background: var(--bg-page); }

.sidebar {
  width: 220px; flex-shrink: 0;
  background: #262420; color: #FFF;
  display: flex; flex-direction: column;
  padding: 24px 16px 16px;
}
.brand {
  display: flex; align-items: center; gap: 8px;
  color: #FFF; text-decoration: none;
  font-family: var(--font-serif);
  font-size: 17px; font-weight: 600; letter-spacing: 0.06em;
  margin-bottom: 32px; padding: 0 8px;
}
.nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.nav-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 12px; border-radius: var(--radius-sm);
  color: rgba(255, 255, 255, 0.55); text-decoration: none; font-size: 14px;
  transition: color 0.15s, background 0.15s;
}
.nav-item:hover { color: #FFF; background: rgba(255, 255, 255, 0.07); }
.nav-item.active { color: #FFF; background: var(--accent); font-weight: 500; }
.sidebar-footer { padding: 0 8px; }
.back-link {
  display: flex; align-items: center; gap: 6px;
  color: rgba(255, 255, 255, 0.4); text-decoration: none; font-size: 13px;
}
.back-link:hover { color: rgba(255, 255, 255, 0.75); }

.main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.topbar {
  background: var(--bg-card);
  border-bottom: 1px solid var(--border-color);
  padding: 18px 32px;
}
.topbar h1 {
  font-family: var(--font-serif);
  font-size: 20px; font-weight: 600; color: var(--text-primary); margin: 0;
}
.content { flex: 1; padding: 28px 32px 48px; }

@media (max-width: 768px) {
  .admin-shell { flex-direction: column; }
  .sidebar { width: 100%; padding: 12px 16px; flex-direction: row; align-items: center; flex-wrap: wrap; gap: 8px; }
  .brand { margin-bottom: 0; font-size: 14px; }
  .nav { flex-direction: row; flex-wrap: wrap; gap: 2px; }
  .nav-item { font-size: 12px; padding: 6px 10px; }
  .sidebar-footer { display: none; }
  .topbar { padding: 12px 16px; }
  .topbar h1 { font-size: 16px; }
  .content { padding: 16px; }
}
</style>
