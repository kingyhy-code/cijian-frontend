<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2>创作广场</h2>
        <p class="sub">看看大家最近写了什么，也把你的作品分享出来</p>
      </div>
      <el-button type="primary" round @click="$router.push('/write')">开始写作</el-button>
    </div>

    <div class="tab-bar">
      <button class="tab" :class="{ active: tab === 'newest' }" @click="switchTab('newest')">最新</button>
      <button class="tab" :class="{ active: tab === 'hot' }" @click="switchTab('hot')">最热</button>
    </div>

    <div v-loading="loading" class="work-list">
      <el-empty v-if="!loading && !works.length" description="还没有作品，来写下第一篇吧">
        <el-button type="primary" @click="$router.push('/write')">去写作</el-button>
      </el-empty>
      <article v-for="w in works" :key="w.id" class="work-card" @click="goWork(w.id)">
        <div class="card-top">
          <h3>{{ w.title }}</h3>
          <span v-if="w.source === 'AI_GENERATED'" class="ai-tag">AI 辅助生成</span>
        </div>
        <p class="summary">{{ w.summary || w.contentPreview || '（暂无摘要）' }}</p>
        <div class="meta">
          <span class="author" @click.stop="goProfile(w.author.id)">{{ w.author.nickname }}</span>
          <span class="dot">·</span>
          <span>{{ formatDate(w.publishedAt) }}</span>
          <span class="meta-spacer"></span>
          <span class="stat">浏览 {{ w.viewCount }}</span>
          <span class="stat" :class="{ liked: likedIds.has(w.id), likedColor: true }" @click.stop="onLike(w)">
            赞 {{ w.likeCount }}
          </span>
          <span class="stat">评论 {{ w.commentCount }}</span>
        </div>
      </article>
    </div>

    <el-pagination
      v-if="tab === 'newest' && total > size"
      background
      layout="prev, pager, next"
      :total="total"
      :page-size="size"
      :current-page="page"
      @current-change="onPage"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { listWorks } from '@/api/content'
import { toggleLike } from '@/api/interaction'
import { useUserStore } from '@/stores/user'
import type { WorkSimpleVO } from '@/types'
import { formatDate } from '@/utils/date'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

const tab = ref<'newest' | 'hot'>('newest')
const works = ref<WorkSimpleVO[]>([])
const loading = ref(false)
const page = ref(1)
const size = 10
const total = ref(0)
const likedIds = ref<Set<number>>(new Set())

async function load() {
  loading.value = true
  try {
    if (tab.value === 'newest') {
      const res = await listWorks({ pageNum: page.value, pageSize: size, feedType: 'newest' })
      works.value = res.data?.records ?? []
      total.value = res.data?.total ?? 0
    } else {
      // 最热：取一页较多数据，按 点赞*3 + 浏览 + 评论*2 客户端排序取前 10
      const res = await listWorks({ pageNum: 1, pageSize: 50, feedType: 'newest' })
      const list = [...(res.data?.records ?? [])]
      list.sort((a, b) => (b.likeCount * 3 + b.viewCount + b.commentCount * 2) - (a.likeCount * 3 + a.viewCount + a.commentCount * 2))
      works.value = list.slice(0, 10)
    }
  } catch {
    works.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function switchTab(t: 'newest' | 'hot') {
  if (tab.value === t) return
  tab.value = t
  page.value = 1
  load()
}

function onPage(p: number) {
  page.value = p
  load()
}

function goWork(id: number) { router.push(`/work/${id}`) }
function goProfile(id: number) { router.push(`/profile/${id}`) }

async function onLike(w: WorkSimpleVO) {
  if (!userStore.isLoggedIn) { ElMessage.warning('请先登录'); return }
  try {
    const r = await toggleLike({ targetType: 1, targetId: w.id })
    const nowLiked = !!r.data
    if (nowLiked) { likedIds.value.add(w.id); w.likeCount++ }
    else { likedIds.value.delete(w.id); w.likeCount = Math.max(0, w.likeCount - 1) }
  } catch {}
}

onMounted(load)
</script>

<style scoped>
.page { max-width: 820px; margin: 0 auto; padding: 36px 24px 64px; }
.page-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.page-head h2 { font-size: 26px; font-weight: 700; color: var(--text-primary, #1a1a1a); margin: 0 0 4px; }
.sub { font-size: 13px; color: #999; margin: 0; }

.tab-bar { display: flex; gap: 20px; border-bottom: 1px solid var(--border-color, #e8e8e8); margin-bottom: 8px; }
.tab {
  background: none; border: none; padding: 10px 2px; font-size: 15px; color: #888;
  cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.tab.active { color: var(--text-primary, #1a1a1a); font-weight: 600; border-bottom-color: var(--text-primary, #1a1a1a); }

.work-list { display: flex; flex-direction: column; }
.work-card { padding: 20px 4px; border-bottom: 1px solid var(--border-color, #eee); cursor: pointer; }
.work-card:hover h3 { color: #b07a3a; }
.card-top { display: flex; align-items: center; gap: 10px; }
.card-top h3 { margin: 0; font-size: 18px; font-weight: 600; color: var(--text-primary, #1f1f1f); transition: color 0.15s; }
.ai-tag { font-size: 11px; color: #b07a3a; background: #fbf3e6; border-radius: 10px; padding: 1px 8px; }

.summary { margin: 8px 0 10px; font-size: 14px; line-height: 1.7; color: #777; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #aaa; }
.meta .author { color: #666; cursor: pointer; }
.meta .author:hover { color: #b07a3a; }
.meta-spacer { flex: 1; }
.stat { margin-left: 8px; }
.likedColor.liked { color: #e05656; }

.el-pagination { margin-top: 24px; justify-content: center; }
</style>
