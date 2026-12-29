<template>
  <div class="shell">
    <!-- ====== 顶部导航栏 ====== -->
    <header class="topbar">
      <div class="topbar-inner">
        <!-- 左侧：Logo + 导航 -->
        <div class="topbar-left">
          <span class="hamburger" @click="mobileMenu = true" title="菜单">
            <el-icon :size="20"><Menu /></el-icon>
          </span>

          <img src="/logo.png" class="brand-icon" @click="$router.push('/')" alt="辞间" />
          <router-link to="/" class="logo">辞间</router-link>

          <nav class="nav-links">
            <router-link
              v-for="n in navs"
              :key="n.path"
              :to="n.path"
              class="nav-link"
              :class="{ active: isActive(n.path) }"
            >{{ n.label }}</router-link>
          </nav>
        </div>

        <!-- 中间：搜索框（检索书库） -->
        <div class="topbar-center">
          <el-input
            v-model="searchQ"
            placeholder="搜索名篇与作品…"
            clearable
            @keyup.enter="goSearch"
            :prefix-icon="Search"
          />
        </div>

        <!-- 右侧：操作 -->
        <div class="topbar-right">
          <template v-if="userStore.isLoggedIn">
            <router-link to="/write" class="write-btn">
              <el-icon :size="16"><Edit /></el-icon>
              <span>写作</span>
            </router-link>
            <el-dropdown trigger="click">
              <el-avatar :size="34" :src="userStore.userInfo?.avatarUrl ?? undefined" class="avatar-btn">
                {{ userStore.userInfo?.nickname?.charAt(0) }}
              </el-avatar>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="$router.push('/drafts')">草稿箱</el-dropdown-item>
                  <el-dropdown-item @click="$router.push(`/profile/${userStore.userInfo?.id}`)">个人空间</el-dropdown-item>
                  <el-dropdown-item @click="$router.push('/settings')">设置</el-dropdown-item>
                  <el-dropdown-item v-if="userStore.isAdmin" divided @click="$router.push('/admin')">运营后台</el-dropdown-item>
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

    <!-- ====== 移动端抽屉菜单 ====== -->
    <el-drawer v-model="mobileMenu" direction="ltr" size="260px" :with-header="false">
      <div class="m-menu">
        <div class="m-brand">
          <img src="/logo.png" alt="辞间" />
          <span>辞间</span>
        </div>
        <el-input
          v-model="searchQ"
          placeholder="搜索名篇与作品…"
          clearable
          @keyup.enter="goSearch(); mobileMenu = false"
          :prefix-icon="Search"
        />
        <nav class="m-nav">
          <router-link
            v-for="n in navs"
            :key="n.path"
            :to="n.path"
            class="m-nav-link"
            :class="{ active: isActive(n.path) }"
            @click="mobileMenu = false"
          >{{ n.label }}</router-link>
        </nav>
      </div>
    </el-drawer>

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
import { Search, Edit, Menu } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const searchQ = ref('')
const mobileMenu = ref(false)

const navs = [
  { path: '/library', label: '书库' },
  { path: '/square', label: '广场' },
  { path: '/wenzi', label: '问字' },
  { path: '/study', label: '学习' },
]

function isActive(path: string) {
  return route.path === path || route.path.startsWith(path + '/')
}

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
  // 全站搜索：名篇 + 广场作品都在 /search 里，书库页内搜索只负责书库内检索
  if (q) router.push({ name: 'Search', query: { q } })
}
</script>

<style scoped>
.shell { min-height: 100vh; background: var(--bg-page); }

/* ====== 顶部导航栏 ====== */
.topbar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
  height: var(--topbar-h);
  background: rgba(255, 253, 249, 0.92);
  backdrop-filter: saturate(1.4) blur(12px);
  -webkit-backdrop-filter: saturate(1.4) blur(12px);
  border-bottom: 1px solid var(--border-color);
}
.topbar-inner {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 0 32px;
}

/* 左侧 */
.topbar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.hamburger {
  display: none; align-items: center; justify-content: center;
  width: 36px; height: 36px; border-radius: var(--radius-sm);
  color: var(--text-secondary); cursor: pointer;
}
.hamburger:hover { background: var(--bg-hover); color: var(--text-primary); }

.brand-icon { cursor: pointer; height: 34px; width: auto; object-fit: contain; flex-shrink: 0; }
.logo {
  font-family: var(--font-serif);
  font-size: 22px; font-weight: 600; color: var(--text-primary);
  text-decoration: none; white-space: nowrap; letter-spacing: 0.08em;
  margin-right: 8px;
}

.nav-links { display: flex; gap: 2px; }
.nav-link {
  padding: 7px 14px; border-radius: var(--radius-sm); font-size: var(--fs-base);
  color: var(--text-secondary); text-decoration: none; white-space: nowrap;
  transition: color 0.15s, background 0.15s;
}
.nav-link:hover { color: var(--text-primary); background: var(--bg-hover); }
.nav-link.active { color: var(--accent); background: var(--accent-soft); font-weight: 500; }

/* 中间搜索 */
.topbar-center { width: 300px; flex-shrink: 0; }
.topbar-center :deep(.el-input__wrapper) {
  border-radius: var(--radius-full);
  background: var(--bg-subtle);
  box-shadow: none;
  transition: background 0.15s, box-shadow 0.15s;
}
.topbar-center :deep(.el-input__wrapper.is-focus) {
  background: var(--bg-card);
  box-shadow: 0 0 0 1px var(--accent) inset;
}
.topbar-center :deep(.el-input__inner) { height: 36px; font-size: var(--fs-base); }

/* 右侧 */
.topbar-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
.write-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 34px; padding: 0 14px; border-radius: var(--radius-full);
  background: var(--accent); color: var(--text-inverse);
  font-size: var(--fs-sm); font-weight: 500; white-space: nowrap;
  transition: background 0.15s;
}
.write-btn:hover { background: var(--accent-hover); }
.avatar-btn { cursor: pointer; border: 1px solid var(--border-color); }

.login-link, .register-link {
  font-size: var(--fs-base); text-decoration: none;
  height: 34px; padding: 0 16px; border-radius: var(--radius-full);
  display: inline-flex; align-items: center;
}
.login-link { color: var(--text-secondary); }
.login-link:hover { color: var(--text-primary); background: var(--bg-hover); }
.register-link { color: var(--text-inverse); background: var(--accent); font-weight: 500; }
.register-link:hover { background: var(--accent-hover); }

/* ====== 主内容区 ====== */
.content { padding-top: var(--topbar-h); }

/* ====== 移动端抽屉 ====== */
.m-menu { display: flex; flex-direction: column; gap: 18px; padding: 8px 4px; }
.m-brand { display: flex; align-items: center; gap: 8px; }
.m-brand img { height: 34px; width: auto; }
.m-brand span { font-family: var(--font-serif); font-size: 20px; font-weight: 600; letter-spacing: 0.08em; }
.m-nav { display: flex; flex-direction: column; gap: 2px; }
.m-nav-link {
  padding: 10px 12px; border-radius: var(--radius-sm);
  font-size: var(--fs-base); color: var(--text-secondary);
}
.m-nav-link:hover { background: var(--bg-hover); color: var(--text-primary); }
.m-nav-link.active { background: var(--accent-soft); color: var(--accent); font-weight: 500; }

@media (max-width: 1024px) {
  .topbar-center { width: 220px; }
}
@media (max-width: 768px) {
  .topbar-inner { padding: 0 14px; gap: 10px; }
  .hamburger { display: flex; }
  .nav-links { display: none; }
  .topbar-center { display: none; }
  .logo { font-size: 19px; margin-right: 0; }
  .write-btn span { display: none; }
  .write-btn { padding: 0 10px; }
}
</style>
