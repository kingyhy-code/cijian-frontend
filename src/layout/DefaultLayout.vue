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
            <el-popover
              placement="bottom-end" :width="330" trigger="click"
              @show="loadNotifications"
            >
              <template #reference>
                <span class="bell-btn" title="通知">
                  <el-badge :value="unread" :max="99" :hidden="!unread" :offset="[-2, 2]">
                    <el-icon :size="19"><Bell /></el-icon>
                  </el-badge>
                </span>
              </template>
              <div class="notif-panel">
                <div class="notif-head">
                  <span class="notif-title">通知</span>
                  <span v-if="unread" class="notif-action" @click="readAll">全部已读</span>
                </div>
                <p v-if="!notifications.length" class="notif-empty">还没有新消息，去广场逛逛吧</p>
                <div v-else class="notif-list">
                  <div
                    v-for="n in notifications" :key="n.id"
                    class="notif-item" :class="{ unread: !n.read }"
                    @click="openNotification(n)"
                  >
                    <el-avatar :size="28" :src="n.actor.avatarUrl ?? undefined">
                      {{ n.actor.nickname?.charAt(0) }}
                    </el-avatar>
                    <div class="notif-body">
                      <p><b>{{ n.actor.nickname }}</b>{{ notifText(n) }}</p>
                      <span>{{ fromNow(n.createdAt) }}</span>
                    </div>
                    <span v-if="!n.read" class="notif-dot" />
                  </div>
                </div>
              </div>
            </el-popover>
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
            v-for="n in mobileNavs"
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

    <!-- ====== 移动端底部导航（拇指可达，替代隐藏起来的顶部导航） ====== -->
    <nav class="tabbar">
      <router-link
        v-for="t in tabs" :key="t.path" :to="t.path"
        class="tabbar-item" :class="{ active: isActive(t.path) }"
      >
        <el-icon :size="20"><component :is="t.icon" /></el-icon>
        <span>{{ t.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getUnreadCount, listNotifications, markAllRead, type AppNotification } from '@/api/notification'
import { fromNow } from '@/utils/date'
import {
  Search, Edit, Menu, HomeFilled, Reading, EditPen, ChatDotRound, Notebook, Bell,
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const searchQ = ref('')
const mobileMenu = ref(false)

// 导航收敛：问字并进「学习」枢纽（学习中心内可直接跳问字），顶部只留三条主线
const navs = [
  { path: '/library', label: '书库' },
  { path: '/square', label: '广场' },
  { path: '/study', label: '学习' },
]

// 抽屉里补齐桌面导航收掉的入口（问字 / 草稿箱），移动端仍能直达
const mobileNavs = [
  ...navs,
  { path: '/wenzi', label: '问字 · AI 教练' },
  { path: '/drafts', label: '草稿箱' },
]

// 移动端底部导航：首页 / 书库 / 写作 / 广场 / 学习
const tabs = [
  { path: '/', label: '首页', icon: HomeFilled },
  { path: '/library', label: '书库', icon: Reading },
  { path: '/write', label: '写作', icon: EditPen },
  { path: '/square', label: '广场', icon: ChatDotRound },
  { path: '/study', label: '学习', icon: Notebook },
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

// ── 通知：顶栏红点 + 点击展开最近 10 条 ──
const unread = ref(0)
const notifications = ref<AppNotification[]>([])

function notifText(n: AppNotification) {
  if (n.type === 'follow') return ' 关注了你'
  if (n.type === 'like') return ` 赞了你的作品《${n.postTitle || '作品'}》`
  if (n.type === 'reply') return ` 回复了你：${n.content || ''}`
  return ` 评论了你的作品《${n.postTitle || '作品'}》：${n.content || ''}`
}

async function loadUnread() {
  if (!userStore.isLoggedIn) { unread.value = 0; return }
  try {
    const r = await getUnreadCount()
    unread.value = Number(r.data ?? 0)
  } catch { unread.value = 0 }
}

async function loadNotifications() {
  if (!userStore.isLoggedIn) { notifications.value = []; return }
  try {
    const r = await listNotifications(1, 10)
    notifications.value = r.data ?? []
  } catch { notifications.value = [] }
}

async function readAll() {
  try {
    await markAllRead()
    unread.value = 0
    notifications.value = notifications.value.map((n) => ({ ...n, read: true }))
  } catch { /* 标记失败保留红点，下次打开再试 */ }
}

function openNotification(n: AppNotification) {
  if (n.postId) router.push(`/work/${n.postId}`)
  else router.push(`/profile/${n.actor.id}`)
}

let unreadTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  loadUnread()
  // 通知不追求实时，60 秒轮询一次足够；页面不可见时不打请求
  unreadTimer = setInterval(() => {
    if (document.visibilityState === 'visible') loadUnread()
  }, 60000)
})
onBeforeUnmount(() => { if (unreadTimer) clearInterval(unreadTimer) })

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

/* ── 通知铃铛 ── */
.bell-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 34px; height: 34px; border-radius: var(--radius-full);
  color: var(--text-secondary); cursor: pointer; transition: background 0.15s, color 0.15s;
}
.bell-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

.notif-panel { margin: -4px; }
.notif-head {
  display: flex; align-items: baseline; justify-content: space-between;
  padding: 6px 10px 10px; border-bottom: 1px solid var(--border-color);
}
.notif-title { font-size: var(--fs-sm); font-weight: 600; color: var(--text-primary); }
.notif-action { font-size: var(--fs-xs); color: var(--accent); cursor: pointer; }
.notif-action:hover { color: var(--accent-hover); }
.notif-empty { margin: 0; padding: 28px 0; text-align: center; font-size: var(--fs-xs); color: var(--text-disabled); }

.notif-list { max-height: 340px; overflow-y: auto; padding: 6px 0 2px; }
.notif-item {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 9px 10px; border-radius: var(--radius-sm); cursor: pointer;
  transition: background 0.15s;
}
.notif-item:hover { background: var(--bg-subtle); }
.notif-item.unread .notif-body p { color: var(--text-primary); }
.notif-body { min-width: 0; flex: 1; }
.notif-body p {
  margin: 0 0 3px; font-size: var(--fs-xs); line-height: 1.65; color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.notif-body b { color: var(--text-primary); font-weight: 600; }
.notif-body span { font-size: 11px; color: var(--text-disabled); }
.notif-dot {
  flex-shrink: 0; width: 6px; height: 6px; margin-top: 6px;
  border-radius: 50%; background: var(--accent-rouge);
}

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

/* ====== 移动端底部导航 ====== */
.tabbar { display: none; }
.tabbar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 11px;
  color: var(--text-disabled);
  transition: color 0.15s;
}
.tabbar-item.active { color: var(--accent); }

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

  /* 底部导航：留给拇指，内容区补足高度避免被遮住最后一行 */
  .content { padding-bottom: 64px; }
  .tabbar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 1000;
    display: grid; grid-template-columns: repeat(5, 1fr);
    height: calc(56px + env(safe-area-inset-bottom));
    padding-bottom: env(safe-area-inset-bottom);
    background: rgba(255, 253, 249, 0.96);
    backdrop-filter: saturate(1.4) blur(12px);
    -webkit-backdrop-filter: saturate(1.4) blur(12px);
    border-top: 1px solid var(--border-color);
  }
}
</style>
