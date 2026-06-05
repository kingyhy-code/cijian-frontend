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
        <router-link to="/admin/review" class="nav-item" :class="{ active: $route.path === '/admin/review' }">
          <el-icon :size="16"><Checked /></el-icon> 内容审核
        </router-link>
        <router-link to="/admin/words" class="nav-item" :class="{ active: $route.path === '/admin/words' }">
          <el-icon :size="16"><Warning /></el-icon> 敏感词库
        </router-link>
        <router-link to="/admin/masterpiece" class="nav-item" :class="{ active: $route.path === '/admin/masterpiece' }">
          <el-icon :size="16"><Medal /></el-icon> 书库
        </router-link>
        <router-link to="/admin/tags" class="nav-item" :class="{ active: $route.path === '/admin/tags' }">
          <el-icon :size="16"><Collection /></el-icon> 标签管理
        </router-link>
        <router-link to="/admin/users" class="nav-item" :class="{ active: $route.path === '/admin/users' }">
          <el-icon :size="16"><User /></el-icon> 用户管理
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
import { DataAnalysis, Checked, Warning, User, Back, Medal, Collection } from '@element-plus/icons-vue'

const route = useRoute()
const titles: Record<string, string> = {
  AdminDashboard: '运营看板', AdminReview: '内容审核', AdminWords: '敏感词库', AdminMasterpiece: '书库', AdminTags: '标签管理', AdminUsers: '用户管理',
}
const pageTitle = computed(() => titles[route.name as string] || '运营后台')
</script>

<style scoped>
.admin-shell { display: flex; min-height: 100vh; }

.sidebar {
  width: 220px; flex-shrink: 0;
  background: #1A1A1A; color: #FFF;
  display: flex; flex-direction: column;
  padding: 24px 16px 16px;
  border-right: 1px solid #333;
}
.brand {
  display: flex; align-items: center; gap: 8px;
  color: #FFF; text-decoration: none;
  font-size: 16px; font-weight: 600; margin-bottom: 32px; padding: 0 8px;
}
.nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.nav-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 12px; border-radius: var(--radius-sm);
  color: rgba(255, 255, 255, 0.5); text-decoration: none; font-size: 14px;
}
.nav-item:hover { color: #FFF; background: rgba(255, 255, 255, 0.06); }
.nav-item.active { color: #FFF; background: var(--accent-amber); }
.sidebar-footer { padding: 0 8px; }
.back-link {
  display: flex; align-items: center; gap: 6px;
  color: rgba(255, 255, 255, 0.3); text-decoration: none; font-size: 13px;
}
.back-link:hover { color: rgba(255, 255, 255, 0.6); }

.main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.topbar {
  background: var(--bg-page);
  border-bottom: 1px solid var(--border-color);
  padding: 16px 32px;
}
.topbar h1 { font-size: 20px; font-weight: 600; color: var(--text-primary); margin: 0; }
.content { flex: 1; padding: 32px; }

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
