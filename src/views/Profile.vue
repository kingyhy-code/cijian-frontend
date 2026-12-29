<template>
  <div class="page" v-loading="loading">
    <div class="card profile-card" v-if="user">
      <el-avatar :size="72" :src="user.avatarUrl">{{ user.nickname?.charAt(0) }}</el-avatar>
      <h2>{{ user.nickname }}</h2>
      <p class="bio" v-if="user.bio">{{ user.bio }}</p>
      <p class="muted">@{{ user.username }}</p>
      <p class="muted-sm">加入于 {{ formatDate(user.createdAt) }}</p>
      <div v-if="isSelf" class="self-actions">
        <router-link to="/settings" class="link-btn">编辑资料</router-link>
        <el-button type="danger" plain size="small" @click="handleLogout">退出登录</el-button>
      </div>
      <div v-else class="other-actions">
        <el-button :type="isFollowing ? 'default' : 'primary'" size="small" @click="handleFollow" :loading="followLoading">
          {{ isFollowing ? '已关注' : '关注' }}
        </el-button>
        <el-button v-if="isFollowing" type="primary" size="small" @click="handleSendMessage">
          私信
        </el-button>
      </div>
    </div>

    <div class="stats" v-if="stats">
      <div class="stat" v-for="s in statItems(stats)" :key="s.label">
        <span class="stat-num">{{ s.value }}</span>
        <span class="stat-lbl">{{ s.label }}</span>
      </div>
    </div>

    <div class="card" v-if="tagStats.length">
      <h3>常写标签</h3>
      <div class="tags">
        <el-tag v-for="t in tagStats" :key="t.tagName" @click="$router.push(`/tag/${t.tagName}`)" style="cursor:pointer"> {{ t.tagName }} ({{ t.count }}) </el-tag>
      </div>
    </div>

    <div class="card" v-if="lianciReport">
      <h3>炼词窗报告</h3>
      <div class="lianci">
        <span>采纳建议：{{ lianciReport.totalAdopted }} 次</span>
        <span v-for="(cnt, level) in lianciReport.levelBreakdown" :key="level"> L{{ level }}：{{ cnt }} 次 </span>
      </div>
      <div v-if="lianciReport.topReplacementWords.length">
        <h4>常用替换词</h4>
        <el-tag v-for="w in lianciReport.topReplacementWords" :key="w.word" style="margin:4px"> {{ w.word }} ({{ w.count }}) </el-tag>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getUserById } from '@/api/user'
import { getUserStats, getUserTagStats, getLianciReport } from '@/api/profile'
import type { UserVO, UserStatsVO, TagStatVO, LianciReportVO } from '@/types'
import { formatDate } from '@/utils/date'
import { ElMessage, ElMessageBox } from 'element-plus'
import { toggleFollow, checkFollow } from '@/api/interaction'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const userId = Number(route.params.id)
const user = ref<UserVO | null>(null)
const stats = ref<UserStatsVO | null>(null)
const tagStats = ref<TagStatVO[]>([])
const lianciReport = ref<LianciReportVO | null>(null)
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
async function handleSendMessage() {
  if (!userStore.isLoggedIn) return
  // 触发导航栏通知弹窗切换到私信
  ;(window as any).__openMsgChat = userId
  const bell = document.querySelector('.msg-badge .icon-btn') as HTMLElement
  if (bell) bell.click()
}

async function handleLogout() {
  try {
    await ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning' })
    userStore.logout()
    router.push('/')
  } catch {}
}

function statItems(s: UserStatsVO) { return [{ label: '作品', value: s.workCount }, { label: '获赞', value: s.totalLikeCount }, { label: '金句', value: s.sentencePraiseCount }, { label: '被引用', value: s.inspirationRefCount }] }

onMounted(async () => {
  loading.value = true
  try {
    const [uR, sR, tR, lR] = await Promise.allSettled([getUserById(userId), getUserStats(userId), getUserTagStats(userId), getLianciReport(userId)])
    if (uR.status === 'fulfilled') user.value = uR.value.data
    if (sR.status === 'fulfilled') stats.value = sR.value.data
    if (tR.status === 'fulfilled') tagStats.value = tR.value.data || []
    if (lR.status === 'fulfilled') lianciReport.value = lR.value.data
  } finally { loading.value = false }
  checkFollowState()
})
</script>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; }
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
.self-actions { margin-top: 12px; display: flex; gap: 8px; justify-content: center; }
.other-actions { margin-top: 12px; display: flex; gap: 8px; justify-content: center; }
.link-btn { font-size: 13px; color: var(--accent-amber); text-decoration: none; padding: 5px 14px; border: 1px solid var(--accent-amber); border-radius: var(--radius-sm); display: inline-block; }
.link-btn:hover { background: rgba(217, 119, 6, 0.06); }
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.stat {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 20px; text-align: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.stat-num { display: block; font-size: 26px; font-weight: 600; color: var(--accent-amber); }
.stat-lbl { display: block; font-size: 12px; color: var(--text-secondary); margin-top: 2px; }
.card h3 { font-size: 16px; font-weight: 600; color: #e0e0e0; margin: 0 0 12px; }
.card h4 { font-size: 13px; color: #888; margin: 12px 0 6px; }
.tags, .lianci { display: flex; gap: 8px; flex-wrap: wrap; font-size: 13px; color: #666; }
</style>
