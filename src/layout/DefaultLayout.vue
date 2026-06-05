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
          </nav>
        </div>

        <!-- 中间：搜索框 -->
        <div class="topbar-center">
          <el-input
            v-model="searchQ"
            placeholder="搜索作品..."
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
            <el-badge :value="unreadTotal" :hidden="unreadTotal === 0">
              <span class="icon-btn" title="消息" @click="showNotifications = true">
                <el-icon :size="20"><Bell /></el-icon>
              </span>
            </el-badge>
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
            <router-link to="/login" class="login-link">登录</router-link>
            <router-link to="/register" class="register-link">注册</router-link>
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

    <!-- ====== 通知/私信面板 ====== -->
    <div class="notif-overlay" v-if="showNotifications" @click.self="showNotifications = false">
      <div class="notif-panel" @click.stop>
        <div class="notif-panel-head">
          <span class="notif-panel-title">{{ dialogTitle }}</span>
          <span class="notif-panel-close" @click="showNotifications = false"><el-icon :size="18"><Close /></el-icon></span>
        </div>
        <div class="notif-tabs">
          <span v-for="t in notifTabs" :key="t.key" class="notif-tab" :class="{ active: notifTab === t.key }" @click="switchTab(t.key)">
            {{ t.label }}<em v-if="t.count"> {{ t.count }}</em>
          </span>
        </div>
        <div class="notif-list" v-if="notifTab !== 'MESSAGE' && filteredNotifs.length">
          <div v-for="n in filteredNotifs" :key="n.id" class="notif-item" :class="{ unread: !n.isRead }" @click="handleNotifClick(n)">
            <el-avatar :size="32" :src="n.senderAvatar">{{ n.senderName?.charAt(0) }}</el-avatar>
            <div class="notif-body">
              <span class="notif-text"><b>{{ n.senderName }}</b> {{ typeLabel(n.type) }}{{ n.content }}</span>
              <span class="notif-time">{{ formatNotifTime(n.createdAt) }}</span>
            </div>
            <span v-if="!n.isRead" class="notif-dot"></span>
          </div>
        </div>
        <el-empty v-if="notifTab !== 'MESSAGE' && !filteredNotifs.length" description="暂无通知" />
        <div v-if="notifTab === 'ALL' && filteredNotifs.length" class="notif-footer">
          <el-button @click="markAllRead" size="small" text>全部已读</el-button>
        </div>
        <div class="msg-panel" v-if="notifTab === 'MESSAGE'">
          <div class="msg-left">
            <div class="msg-left-head">会话</div>
            <div v-for="c in conversations" :key="c.id" class="msg-user" :class="{ active: msgConv?.id === c.id, unread: c.unreadCount > 0 }" @click="openMsgConv(c)">
              <el-avatar :size="36" :src="c.otherUserAvatar">{{ c.otherUserName?.charAt(0) }}</el-avatar>
              <div class="msg-user-body">
                <span class="msg-user-name">{{ c.otherUserName }}</span>
                <span class="msg-user-preview">{{ c.lastMessage || '暂无消息' }}</span>
              </div>
              <el-badge v-if="c.unreadCount" :value="c.unreadCount" />
            </div>
            <el-empty v-if="!conversations.length" description="暂无会话" :image-size="40" />
          </div>
          <div class="msg-right">
            <template v-if="msgConv">
            <div class="msg-right-head">{{ msgConv.otherUserName }}</div>
            <div class="msg-right-body" ref="msgBody">
              <div v-for="m in msgMessages" :key="m.id" class="msg-bubble" :class="{ me: m.senderId === myUid }">
                <div class="bubble-text">{{ m.content }}</div>
              </div>
              <div v-if="!msgMessages.length" style="text-align:center;color:var(--text-disabled);padding:32px;">发送第一条消息吧</div>
            </div>
            <div class="msg-right-input">
              <el-input v-model="msgText" placeholder="输入消息..." size="small" @keydown.enter="sendMsg">
                <template #suffix><span class="msg-send" @click="sendMsg">发送</span></template>
              </el-input>
            </div>
            </template>
            <div v-else class="msg-right-empty">点击左侧会话开始聊天</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import { Search, Edit, Bell, Close } from '@element-plus/icons-vue'
import { listNotifications, countUnreadNotifications, markNotificationRead, countUnreadMessages,
         listConversations, getMessages, sendMessage, markMessagesRead, type NotificationVO, type ConversationVO, type MessageVO } from '@/api/notification'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const searchQ = ref('')

function handleLogout() { userStore.logout() }

function goSearch() {
  if (searchQ.value.trim()) {
    router.push({ name: 'Search', query: { q: searchQ.value.trim() } })
  }
}

// ====== 通知 + 私信 ======
const myUid = computed(() => userStore.userInfo?.id ?? 0)
const showNotifications = ref(false)
const notifications = ref<NotificationVO[]>([])
const notifTab = ref('ALL')
const notifTabs = computed(() => {
  const map: Record<string, number> = {}
  notifications.value.forEach(n => {
    if (!n.isRead) { map['ALL'] = (map['ALL'] || 0) + 1; map[n.type] = (map[n.type] || 0) + 1 }
  })
  if (unreadMsgCount.value) map['MESSAGE'] = (map['MESSAGE'] || 0) + unreadMsgCount.value
  return [
    { key: 'ALL', label: '全部', count: map['ALL'] || 0 },
    { key: 'LIKE', label: '点赞', count: map['LIKE'] || 0 },
    { key: 'COLLECT', label: '收藏', count: map['COLLECT'] || 0 },
    { key: 'COMMENT', label: '评论', count: map['COMMENT'] || 0 },
    { key: 'FOLLOW', label: '关注', count: map['FOLLOW'] || 0 },
    { key: 'MESSAGE', label: '私信', count: map['MESSAGE'] || 0 },
  ]
})
const filteredNotifs = computed(() => {
  if (notifTab.value === 'ALL') return notifications.value
  if (notifTab.value === 'MESSAGE') return []
  return notifications.value.filter(n => n.type === notifTab.value)
})
const dialogTitle = computed(() => notifTab.value === 'MESSAGE' ? '私信' : '消息通知')
const unreadNotifCount = ref(0)
const unreadMsgCount = ref(0)
const unreadTotal = computed(() => unreadNotifCount.value + unreadMsgCount.value)

const conversations = ref<ConversationVO[]>([])
const msgConv = ref<ConversationVO | null>(null)
const msgMessages = ref<MessageVO[]>([])
const msgText = ref('')
const msgBody = ref<HTMLElement>()

function typeLabel(t: string) {
  const map: Record<string, string> = {
    LIKE: '赞了你的作品', COLLECT: '收藏了你的作品', COMMENT: '评论了你的作品',
    REPLY: '回复了你的评论', FOLLOW: '关注了你', MESSAGE: '给你发了私信: ',
  }
  return map[t] || ''
}

async function fetchUnreadCounts() {
  if (!userStore.isLoggedIn) return
  try { const r = await countUnreadNotifications(); unreadNotifCount.value = r.data ?? 0 } catch {}
  try { const r = await countUnreadMessages(); unreadMsgCount.value = r.data ?? 0 } catch {}
}

async function fetchNotifications() {
  try { const r = await listNotifications(1, 50); notifications.value = r.data ?? [] } catch {}
}

watch(() => userStore.isLoggedIn, (v) => { if (v) { fetchUnreadCounts(); setInterval(fetchUnreadCounts, 30000) } }, { immediate: true })

watch(showNotifications, async (v) => {
  if (v) {
    notifTab.value = 'ALL'; msgConv.value = null; fetchNotifications()
    const uid = (window as any).__openMsgChat
    if (uid) {
      delete (window as any).__openMsgChat
      await loadConversations()
      switchTab('MESSAGE')
      await nextTick()
      const c = conversations.value.find(c => c.otherUserId === uid)
      if (c) openMsgConv(c)
    }
  }
})

function switchTab(key: string) { notifTab.value = key; if (key === 'MESSAGE') loadConversations() }
async function loadConversations() { try { conversations.value = (await listConversations()).data ?? [] } catch {} }

async function openMsgConv(c: ConversationVO) {
  msgConv.value = c
  try { msgMessages.value = (await getMessages(c.id)).data ?? [] } catch { msgMessages.value = [] }
  if (c.unreadCount > 0) { try { await markMessagesRead(c.id); c.unreadCount = 0; fetchUnreadCounts() } catch {} }
  nextTick(() => { if (msgBody.value) msgBody.value.scrollTop = msgBody.value.scrollHeight })
}

async function sendMsg() {
  const text = msgText.value.trim()
  if (!text || !msgConv.value) return
  try {
    const r = await sendMessage(msgConv.value.otherUserId, text)
    if (r.data) {
      msgMessages.value = [...msgMessages.value, r.data]
      if (msgConv.value.id === 0 && r.data.conversationId) { msgConv.value.id = r.data.conversationId; loadConversations() }
    }
    msgText.value = ''
    nextTick(() => { if (msgBody.value) msgBody.value.scrollTop = msgBody.value.scrollHeight })
  } catch (e: any) { ElMessage.error(e?.response?.data?.message || '发送失败') }
}

function handleNotifClick(n: NotificationVO) {
  if (!n.isRead) { markNotificationRead(n.id); n.isRead = 1; if (unreadNotifCount.value > 0) unreadNotifCount.value-- }
  if (n.type === 'MESSAGE') { switchTab('MESSAGE'); return }
  showNotifications.value = false
  if (n.targetType === 'work' && n.targetId) router.push(`/work/${n.targetId}`)
  else if (n.type === 'FOLLOW') router.push(`/profile/${n.senderId}`)
}

function markAllRead() {
  filteredNotifs.value.filter(n => !n.isRead).forEach(n => { markNotificationRead(n.id); n.isRead = 1 })
  unreadNotifCount.value = 0
}

function formatNotifTime(t: string) {
  const d = new Date(t); const now = new Date(); const diff = now.getTime() - d.getTime()
  if (isNaN(d.getTime())) return ''
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return t.slice(0, 10)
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
