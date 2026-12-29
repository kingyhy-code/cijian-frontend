<template>
  <div class="page" v-loading="loading">
    <!-- 基本资料卡 -->
    <div class="card profile-card" v-if="user">
      <el-avatar :size="72" :src="user.avatarUrl">{{ user.nickname?.charAt(0) }}</el-avatar>
      <h2>{{ user.nickname }}</h2>
      <p class="bio" v-if="user.bio">{{ user.bio }}</p>
      <p class="muted">@{{ user.username }}</p>
      <p class="muted-sm">加入于 {{ formatDate(user.createdAt) }}</p>
      <div v-if="isSelf" class="actions">
        <router-link to="/settings" class="link-btn">编辑资料</router-link>
        <el-button type="danger" plain size="small" @click="handleLogout">退出登录</el-button>
      </div>
      <div v-else-if="userStore.isLoggedIn" class="actions">
        <el-button :type="isFollowing ? 'default' : 'primary'" size="small" @click="handleFollow" :loading="followLoading">
          {{ isFollowing ? '已关注' : '关注' }}
        </el-button>
      </div>
    </div>
    <el-empty v-if="!loading && !user" description="用户不存在" />

    <!-- 自己的空间：关注 / 粉丝 / 收藏 -->
    <div class="card" v-if="user && isSelf">
      <el-tabs v-model="tab" @tab-change="onTab">
        <el-tab-pane label="我关注的" name="following">
          <div v-if="following.length" class="user-list">
            <div v-for="f in following" :key="f.id" class="user-row" @click="$router.push(`/profile/${f.userInfo.id}`)">
              <el-avatar :size="36" :src="f.userInfo.avatarUrl">{{ f.userInfo.nickname?.charAt(0) }}</el-avatar>
              <span class="user-name">{{ f.userInfo.nickname }}</span>
            </div>
          </div>
          <el-empty v-else description="还没有关注任何人" :image-size="60" />
        </el-tab-pane>
        <el-tab-pane label="我的粉丝" name="followers">
          <div v-if="followers.length" class="user-list">
            <div v-for="f in followers" :key="f.id" class="user-row" @click="$router.push(`/profile/${f.userInfo.id}`)">
              <el-avatar :size="36" :src="f.userInfo.avatarUrl">{{ f.userInfo.nickname?.charAt(0) }}</el-avatar>
              <span class="user-name">{{ f.userInfo.nickname }}</span>
            </div>
          </div>
          <el-empty v-else description="还没有粉丝" :image-size="60" />
        </el-tab-pane>
        <el-tab-pane label="我的收藏" name="collections">
          <div v-if="collections.length" class="work-list">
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
import { ref, computed, onMounted } from 'vue'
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
const userId = Number(route.params.id)
const user = ref<UserVO | null>(null)
const loading = ref(false)
const isSelf = computed(() => userStore.userInfo?.id === userId)

const isFollowing = ref(false)
const followLoading = ref(false)
async function checkFollowState() {
  if (!userStore.isLoggedIn || isSelf.value) return
  try { isFollowing.value = (await checkFollow(userId)).data ?? false } catch {}
}
async function handleFollow() {
  if (!userStore.isLoggedIn) { ElMessage.warning('请先登录'); return }
  followLoading.value = true
  try {
    const res = await toggleFollow({ followedId: userId })
    isFollowing.value = res.data ?? false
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
const loadedTabs = new Set<string>()
async function onTab(name: string | number) {
  if (!isSelf.value || loadedTabs.has(String(name))) return
  loadedTabs.add(String(name))
  try {
    if (name === 'following') following.value = (await listFollowing(userId)).data?.records ?? []
    else if (name === 'followers') followers.value = (await listFollowers(userId)).data?.records ?? []
    else if (name === 'collections') collections.value = (await listCollections(1)).data?.records ?? []
  } catch {}
}

onMounted(async () => {
  loading.value = true
  try {
    const r = await getUserById(userId)
    user.value = r.data
  } catch { user.value = null } finally { loading.value = false }
  checkFollowState()
  if (isSelf.value) onTab('following')
})
</script>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; max-width: 760px; margin: 0 auto; }
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.profile-card { text-align: center; }
.profile-card h2 { margin: 12px 0 4px; font-size: 22px; font-weight: 600; color: var(--text-primary); }
.bio { color: var(--text-secondary); margin: 4px 0; }
.muted { color: var(--text-secondary); font-size: 13px; margin: 2px 0; }
.muted-sm { color: var(--text-disabled); font-size: 12px; margin: 2px 0; }
.actions { margin-top: 12px; display: flex; gap: 8px; justify-content: center; }
.link-btn { font-size: 13px; color: var(--accent-amber, #b07a3a); text-decoration: none; padding: 5px 14px; border: 1px solid var(--accent-amber, #b07a3a); border-radius: var(--radius-sm, 6px); display: inline-block; }

.user-list, .work-list { display: flex; flex-direction: column; gap: 4px; padding-top: 4px; }
.user-row, .work-row { display: flex; align-items: center; gap: 12px; padding: 10px 4px; border-bottom: 1px solid var(--border-color, #eee); cursor: pointer; }
.user-row:hover, .work-row:hover { background: rgba(0,0,0,0.02); }
.user-name, .work-title { flex: 1; font-size: 14px; color: var(--text-primary); }
.user-time, .work-time { font-size: 12px; color: var(--text-disabled); }
</style>
