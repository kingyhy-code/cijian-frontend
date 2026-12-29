<template>
  <div class="shell">
    <!-- ====== 顶部导航栏 ====== -->
    <header class="topbar">
      <div class="topbar-inner">
        <!-- 左侧：Logo + 导航 -->
        <div class="topbar-left">
          <img src="/logo.png" class="brand-icon" @click="$router.push('/')" alt="辞间" />

          <router-link to="/" class="logo">辞间</router-link>

          <nav class="nav-links">
            <router-link to="/library" class="nav-link" :class="{ active: route.path.startsWith('/library') }">书库</router-link>
            <router-link to="/square" class="nav-link" :class="{ active: route.path.startsWith('/square') }">广场</router-link>
            <router-link to="/wenzi" class="nav-link" :class="{ active: route.path.startsWith('/wenzi') }">问字</router-link>
            <router-link to="/study" class="nav-link" :class="{ active: route.path.startsWith('/study') }">学习</router-link>
          </nav>
        </div>

        <!-- 中间：搜索框（检索书库） -->
        <div class="topbar-center">
          <el-input
            v-model="searchQ"
            placeholder="搜索书库..."
            size="default"
            clearable
            @keyup.enter="goSearch"
            :prefix-icon="Search"
          />
        </div>

        <!-- 右侧：操作图标 -->
        <div class="topbar-right">
          <template v-if="userStore.isLoggedIn">
            <span class="icon-btn" title="写作品" @click="$router.push('/write')">
              <el-icon :size="20"><Edit /></el-icon>
            </span>
            <el-dropdown trigger="click">
              <el-avatar :size="32" :src="userStore.userInfo?.avatarUrl" class="avatar-btn">
                {{ userStore.userInfo?.nickname?.charAt(0) }}
              </el-avatar>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="$router.push('/drafts')">草稿箱</el-dropdown-item>
                  <el-dropdown-item @click="$router.push(`/profile/${userStore.userInfo?.id}`)">个人空间</el-dropdown-item>
                  <el-dropdown-item @click="$router.push('/settings')">设置</el-dropdown-item>
                  <el-dropdown-item v-if="userStore.isAdmin" @click="$router.push('/admin')">运营后台</el-dropdown-item>
                  <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <template v-else>
            <router-link :to="loginLink" class="login-link">登录</router-link>
            <router-link :to="registerLink" class="register-link">注册</router-link>
          </template>
        </div>
      </div>
    </header>

    <!-- ====== 主内容区 ====== -->
    <main class="content">
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </main>

  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { Search, Edit } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const searchQ = ref('')

/** 登录/注册链接带上当前路径，登录后能回到原页面 */
const loginLink = computed(() => ({
  name: 'Login',
  query: route.fullPath === '/' ? {} : { redirect: route.fullPath },
}))
const registerLink = computed(() => ({
  name: 'Register',
  query: route.fullPath === '/' ? {} : { redirect: route.fullPath },
}))

function handleLogout() { userStore.logout() }

function goSearch() {
  const q = searchQ.value.trim()
  if (q) router.push({ name: 'Library', query: { keyword: q } })
}
</script>

<style scoped>
.shell { min-height: 100vh; background: var(--bg-page); }

/* ====== 顶部导航栏 ====== */
.topbar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
  height: 64px; background: var(--bg-card);
  border-bottom: 1px solid var(--border-color);
}
.topbar-inner {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: space-between; padding: 0 32px;
}

/* 左侧 */
.topbar-left { display: flex; align-items: center; gap: 14px; }
.logo {
  font-size: 24px; font-weight: 600; color: var(--text-primary);
  text-decoration: none; white-space: nowrap; letter-spacing: 0.04em;
}
.brand-icon { cursor: pointer; height: 84px; width: auto; object-fit: contain; }

.nav-links { display: flex; gap: 8px; }
.nav-link {
  padding: 10px 20px; border-radius: var(--radius-sm); font-size: 17px;
  color: var(--text-secondary); text-decoration: none; white-space: nowrap;
  transition: color 0.1s, background 0.1s;
}
.nav-link:hover { color: var(--text-primary); background: rgba(0,0,0,0.03); }
.nav-link.active { color: var(--text-primary); font-weight: 500; }

/* 中间搜索 */
.topbar-center { width: 320px; flex-shrink: 0; }
.topbar-center :deep(.el-input__wrapper) {
  border-radius: 20px; background: var(--bg-page); border: 1px solid var(--border-color); box-shadow: none;
}

/* 右侧 */
.topbar-right { display: flex; align-items: center; gap: 8px; }
.icon-btn {
  display: flex; align-items: center; justify-content: center;
  width: 42px; height: 42px; border-radius: var(--radius-sm);
  color: var(--text-secondary); cursor: pointer;
  transition: color 0.1s, background 0.1s;
}
.icon-btn:hover { color: var(--text-primary); background: rgba(0,0,0,0.04); }
.avatar-btn { cursor: pointer; }

.login-link, .register-link {
  font-size: 17px; text-decoration: none; padding: 10px 20px; border-radius: var(--radius-sm);
}
.login-link { color: var(--text-secondary); }
.login-link:hover { color: var(--text-primary); }
.register-link { color: var(--bg-card); background: var(--text-primary); }
.register-link:hover { opacity: 0.85; }

/* ====== 主内容区 ====== */
.content { padding-top: 64px; }

/* ====== 通知面板 ====== */
.notif-overlay {
  position: fixed; inset: 0; z-index: 2000;
  display: flex; justify-content: center; align-items: flex-start; padding-top: 80px;
}
.notif-overlay::before { content: ''; position: absolute; inset: 0; background: rgba(26,26,26,0.15); }
.notif-panel {
  position: relative; width: 700px; max-width: 95vw; height: 560px;
  max-height: calc(100vh - 120px); background: var(--bg-card);
  border: 1px solid var(--border-color); border-radius: var(--radius-md);
  box-shadow: 0 4px 24px rgba(0,0,0,0.08); display: flex; flex-direction: column; overflow: hidden;
}
.notif-panel-head { display: flex; justify-content: space-between; align-items: center; padding: 14px 20px; border-bottom: 1px solid var(--border-color); flex-shrink: 0; }
.notif-panel-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.notif-panel-close { cursor: pointer; color: var(--text-disabled); padding: 4px; border-radius: var(--radius-sm); }
.notif-panel-close:hover { color: var(--text-primary); background: rgba(0,0,0,0.04); }

.notif-tabs { display: flex; gap: 2px; padding: 12px 20px; flex-wrap: wrap; flex-shrink: 0; border-bottom: 1px solid var(--border-color); }
.notif-tab { padding: 4px 12px; border-radius: 20px; font-size: 13px; color: var(--text-secondary); cursor: pointer; transition: all 0.1s; }
.notif-tab:hover { color: var(--text-primary); background: rgba(0,0,0,0.03); }
.notif-tab.active { color: var(--text-primary); background: rgba(0,0,0,0.06); font-weight: 600; }
.notif-tab em { font-style: normal; font-size: 11px; color: var(--text-primary); margin-left: 2px; }

.notif-list { display: flex; flex-direction: column; gap: 2px; flex: 1; overflow-y: auto; padding: 0 20px 12px; }
.notif-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: var(--radius-sm); cursor: pointer; }
.notif-item:hover { background: rgba(0,0,0,0.02); }
.notif-item.unread { background: rgba(217,119,6,0.04); }
.notif-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.notif-text { font-size: 13px; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.notif-text b { color: var(--text-primary); }
.notif-time { font-size: 11px; color: var(--text-disabled); }
.notif-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent-rouge); flex-shrink: 0; }
.notif-footer { padding: 8px 20px; display: flex; justify-content: flex-end; border-top: 1px solid var(--border-color); }

.msg-panel { display: flex; flex: 1; min-height: 0; border-top: 1px solid var(--border-color); }
.msg-left { width: 200px; flex-shrink: 0; border-right: 1px solid var(--border-color); overflow-y: auto; display: flex; flex-direction: column; background: var(--bg-page); }
.msg-left-head { padding: 12px; font-size: 13px; font-weight: 600; color: var(--text-disabled); flex-shrink: 0; }
.msg-user { display: flex; align-items: center; gap: 8px; padding: 10px 12px; cursor: pointer; }
.msg-user:hover { background: rgba(0,0,0,0.02); }
.msg-user.active { background: rgba(217,119,6,0.06); }
.msg-user-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; overflow: hidden; }
.msg-user-name { font-size: 13px; color: var(--text-primary); font-weight: 500; }
.msg-user-preview { font-size: 12px; color: var(--text-disabled); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.msg-right { flex: 1; display: flex; flex-direction: column; min-width: 0; background: var(--bg-card); }
.msg-right-head { display: flex; align-items: center; padding: 10px 14px; border-bottom: 1px solid var(--border-color); flex-shrink: 0; font-size: 14px; font-weight: 600; color: var(--text-primary); background: var(--bg-page); }
.msg-right-body { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; }
.msg-bubble { display: flex; }
.msg-bubble.me { justify-content: flex-end; }
.bubble-text { max-width: 75%; padding: 10px 14px; border-radius: 12px; font-size: 14px; line-height: 1.55; word-break: break-word; background: #F0F0F0; color: var(--text-primary); }
.msg-bubble.me .bubble-text { background: #1A1A1A; color: #FFF; border-bottom-right-radius: 4px; }
.msg-bubble:not(.me) .bubble-text { border-bottom-left-radius: 4px; }
.msg-right-input { padding: 10px 14px; border-top: 1px solid var(--border-color); flex-shrink: 0; background: var(--bg-page); }
.msg-right-input :deep(.el-input__wrapper) { border-radius: 20px; background: var(--bg-card); border: 1px solid var(--border-color); box-shadow: none !important; }
.msg-send { color: #1A1A1A; cursor: pointer; font-size: 13px; font-weight: 600; padding: 2px 8px; border-radius: var(--radius-sm); }
.msg-send:hover { background: rgba(0,0,0,0.06); }
.msg-send:hover { background: rgba(217,119,6,0.08); }
.msg-send { color: #1A1A1A; cursor: pointer; font-size: 13px; font-weight: 600; padding: 2px 8px; border-radius: var(--radius-sm); }
.msg-send:hover { background: rgba(0,0,0,0.06); }
.msg-right-empty { flex: 1; display: flex; align-items: center; justify-content: center; color: var(--text-disabled); font-size: 14px; }

@media (max-width: 768px) {
  .topbar-inner { gap: 8px; padding: 0 12px; }
  .nav-links { display: none; }
  .topbar-center { max-width: 200px; }
  .logo { font-size: 20px; }
}
</style>
