<template>
  <div class="page">
    <!-- 骨架屏：首屏资料加载占位 -->
    <div v-if="loading" class="card profile-card">
      <div class="sk-dot sk-avatar" />
      <div class="sk-line lg sk-w40 sk-center sk-gap" />
      <div class="sk-line sk-w60 sk-center sk-gap" />
      <div class="sk-line sk-w30 sk-center sk-gap" />
    </div>
    <!-- 基本资料卡 -->
    <div class="card profile-card" v-else-if="user">
      <el-avatar :size="72" :src="user.avatarUrl ?? undefined">{{ user.nickname?.charAt(0) }}</el-avatar>
      <h2>{{ user.nickname }}</h2>
      <p class="bio" v-if="user.bio">{{ user.bio }}</p>
      <p class="muted">@{{ user.username }}</p>
      <p class="muted-sm">加入于 {{ formatDate(user.createdAt) }}</p>
      <!-- 关注/粉丝数：他人主页只展示数字，自己的空间可点击直接切到对应页签 -->
      <div class="stats-row">
        <span class="stat-item" :class="{ clickable: isSelf }" @click="isSelf && gotoFollowTab('following')">
          <b>{{ user.followingCount ?? 0 }}</b><i>关注</i>
        </span>
        <span class="stat-line" />
        <span class="stat-item" :class="{ clickable: isSelf }" @click="isSelf && gotoFollowTab('followers')">
          <b>{{ user.followerCount ?? 0 }}</b><i>粉丝</i>
        </span>
      </div>
      <div v-if="isSelf" class="actions">
        <el-button type="primary" plain size="small" @click="$router.push('/settings')">编辑资料</el-button>
        <el-button type="danger" plain size="small" @click="handleLogout">退出登录</el-button>
      </div>
      <div v-else-if="userStore.isLoggedIn" class="actions">
        <el-button :type="isFollowing ? 'default' : 'primary'" size="small" @click="handleFollow" :loading="followLoading">
          {{ isFollowing ? '已关注' : '关注' }}
        </el-button>
      </div>
    </div>
    <el-empty v-else description="用户不存在" />

    <!-- 自己的空间：关注 / 粉丝 / 收藏 -->
    <div class="card" v-if="user && isSelf">
      <el-tabs v-model="tab" @tab-change="onTab">
        <el-tab-pane label="我关注的" name="following">
          <div v-if="tabLoading" class="user-list">
            <div v-for="n in 3" :key="n" class="user-row sk-row">
              <div class="sk-dot sk-dot-lg" />
              <div class="sk-line sk-w30" />
            </div>
          </div>
          <div v-else-if="following.length" class="user-list">
            <div v-for="f in following" :key="f.id" class="user-row" @click="$router.push(`/profile/${f.userInfo.id}`)">
              <el-avatar :size="36" :src="f.userInfo.avatarUrl ?? undefined">{{ f.userInfo.nickname?.charAt(0) }}</el-avatar>
              <span class="user-name">{{ f.userInfo.nickname }}</span>
            </div>
          </div>
          <el-empty v-else description="还没有关注任何人" :image-size="60" />
        </el-tab-pane>
        <el-tab-pane label="我的粉丝" name="followers">
          <div v-if="tabLoading" class="user-list">
            <div v-for="n in 3" :key="n" class="user-row sk-row">
              <div class="sk-dot sk-dot-lg" />
              <div class="sk-line sk-w30" />
            </div>
          </div>
          <div v-else-if="followers.length" class="user-list">
            <div v-for="f in followers" :key="f.id" class="user-row" @click="$router.push(`/profile/${f.userInfo.id}`)">
              <el-avatar :size="36" :src="f.userInfo.avatarUrl ?? undefined">{{ f.userInfo.nickname?.charAt(0) }}</el-avatar>
              <span class="user-name">{{ f.userInfo.nickname }}</span>
            </div>
          </div>
          <el-empty v-else description="还没有粉丝" :image-size="60" />
        </el-tab-pane>
        <el-tab-pane label="我的收藏" name="collections">
          <div v-if="tabLoading" class="work-list">
            <div v-for="n in 3" :key="n" class="work-row sk-row">
              <div class="sk-line sk-w40" />
              <div class="sk-line sk-w20" />
            </div>
          </div>
          <div v-else-if="collections.length" class="work-list">
            <div v-for="c in collections" :key="c.id" class="work-row" @click="$router.push(`/work/${c.workId}`)">
              <span class="work-title">{{ c.workTitle || '已删除作品' }}</span>
              <span class="work-time">{{ formatDate(c.createdAt) }}</span>
            </div>
          </div>
          <el-empty v-else description="还没有收藏作品" :image-size="60" />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getUserById } from '@/api/user'
import { toggleFollow, checkFollow, listFollowing, listFollowers, listCollections } from '@/api/interaction'
import type { UserVO, FollowVO, CollectVO } from '@/types'
import { formatDate } from '@/utils/date'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
/** 同一路由只换参数时组件会被复用（不会重新 mount），所以 id 必须响应式，否则从自己主页点进别人主页仍显示自己的资料 */
const userId = computed(() => Number(route.params.id))
const user = ref<UserVO | null>(null)
const loading = ref(false)
const isSelf = computed(() => String(userStore.userInfo?.id ?? '') === String(userId.value))

const isFollowing = ref(false)
const followLoading = ref(false)
async function checkFollowState() {
  if (!userStore.isLoggedIn || isSelf.value) return
  try { isFollowing.value = (await checkFollow(userId.value)).data ?? false } catch {}
}
async function handleFollow() {
  if (!userStore.isLoggedIn) { ElMessage.warning('请先登录'); return }
  followLoading.value = true
  try {
    const res = await toggleFollow({ followedId: userId.value })
    isFollowing.value = res.data ?? false
    // 关注状态变化后同步粉丝数，避免数字要刷新页面才更新
    if (user.value) {
      const base = user.value.followerCount ?? 0
      user.value.followerCount = Math.max(0, base + (isFollowing.value ? 1 : -1))
    }
    ElMessage.success(isFollowing.value ? '已关注' : '已取消关注')
  } catch {} finally { followLoading.value = false }
}
async function handleLogout() {
  try {
    await ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning' })
    userStore.logout()
    router.push('/')
  } catch {}
}

// 我的空间 tabs（仅自己）
const tab = ref('following')
const following = ref<FollowVO[]>([])
const followers = ref<FollowVO[]>([])
const collections = ref<CollectVO[]>([])
const tabLoading = ref(false)
const loadedTabs = new Set<string>()
async function onTab(name: string | number) {
  if (!isSelf.value || loadedTabs.has(String(name))) return
  loadedTabs.add(String(name))
  tabLoading.value = true
  try {
    if (name === 'following') following.value = (await listFollowing(userId.value)).data?.records ?? []
    else if (name === 'followers') followers.value = (await listFollowers(userId.value)).data?.records ?? []
    else if (name === 'collections') collections.value = (await listCollections(1)).data?.records ?? []
  } catch {
  } finally { tabLoading.value = false }
}

/** 点关注/粉丝数字：切到自己空间的对应页签（列表已加载则直接切，未加载会拉取） */
function gotoFollowTab(name: 'following' | 'followers') {
  tab.value = name
  onTab(name)
}

/** 加载（或切换）某个用户的空间；换人时重置上一个用户的状态，避免关注按钮/页签显示错人 */
async function loadUser() {
  const id = userId.value
  if (!Number.isFinite(id) || id <= 0) { user.value = null; return }
  loading.value = true
  user.value = null
  isFollowing.value = false
  following.value = []
  followers.value = []
  collections.value = []
  loadedTabs.clear()
  tab.value = 'following'
  try {
    const r = await getUserById(id)
    user.value = r.data
  } catch { user.value = null } finally { loading.value = false }
  checkFollowState()
  if (isSelf.value) onTab('following')
}

watch(userId, loadUser, { immediate: true })
</script>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; max-width: var(--content-narrow); }
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 24px;
  box-shadow: var(--shadow-sm);
}
.profile-card { text-align: center; padding: 32px 24px; }
.profile-card h2 {
  margin: 14px 0 4px; font-family: var(--font-serif);
  font-size: 24px; font-weight: 600; color: var(--text-primary);
}
.bio { color: var(--text-secondary); margin: 4px 0; }
.muted { color: var(--text-secondary); font-size: var(--fs-sm); margin: 2px 0; }
.muted-sm { color: var(--text-disabled); font-size: var(--fs-xs); margin: 2px 0; }
.actions { margin-top: 16px; display: flex; gap: 8px; justify-content: center; }

/* 关注 / 粉丝数 */
.stats-row { display: flex; align-items: center; justify-content: center; gap: 18px; margin: 14px 0 2px; }
.stat-item { display: inline-flex; align-items: baseline; gap: 4px; }
.stat-item b { font-size: 18px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.stat-item i { font-style: normal; font-size: var(--fs-xs); color: var(--text-disabled); }
.stat-item.clickable { cursor: pointer; }
.stat-item.clickable:hover b, .stat-item.clickable:hover i { color: var(--accent); }
.stat-line { width: 1px; height: 16px; background: var(--border-color); }

.user-list, .work-list { display: flex; flex-direction: column; gap: 2px; padding-top: 4px; }
.user-row, .work-row {
  display: flex; align-items: center; gap: 12px; padding: 10px 8px;
  border-radius: var(--radius-sm);
  border-bottom: 1px solid var(--border-color); cursor: pointer;
  transition: background 0.15s;
}
.user-row:hover, .work-row:hover { background: var(--bg-hover); }
.user-name, .work-title { flex: 1; font-size: var(--fs-base); color: var(--text-primary); }
.user-time, .work-time { font-size: var(--fs-xs); color: var(--text-disabled); }

/* 骨架屏（.sk-line/.sk-dot 与宽度类在 main.css 全局） */
.sk-avatar { width: 72px; height: 72px; margin: 0 auto; }
.sk-center { margin-left: auto; margin-right: auto; }
.sk-gap { margin-top: 12px; }
.sk-dot-lg { width: 36px; height: 36px; }
.sk-row { cursor: default; }
.sk-row:hover { background: transparent; }
</style>
