<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">创作广场</h2>
        <p class="page-sub">看看大家最近写了什么，也把你的作品分享出来</p>
      </div>
      <el-button type="primary" round @click="$router.push('/write')">开始写作</el-button>
    </div>

    <div class="tab-bar">
      <button class="tab" :class="{ active: tab === 'newest' }" @click="switchTab('newest')">最新</button>
      <button class="tab" :class="{ active: tab === 'hot' }" @click="switchTab('hot')">最热</button>
    </div>

    <!-- 骨架屏：首屏加载用占位卡代替空白遮罩 -->
    <div v-if="loading && !works.length" class="work-list">
      <article v-for="n in 4" :key="n" class="work-card sk-card">
        <div class="sk-line lg sk-w40" />
        <div class="sk-line sk-body" />
        <div class="sk-line sk-w80 sk-body" />
        <div class="sk-meta">
          <div class="sk-dot" />
          <div class="sk-line sk-w20" />
          <div class="sk-line sk-w15 sk-push" />
        </div>
      </article>
    </div>

    <div v-else v-loading="loading" class="work-list">
      <el-empty v-if="!loading && !works.length" description="还没有作品，来写下第一篇吧">
        <el-button type="primary" @click="$router.push('/write')">去写作</el-button>
      </el-empty>
      <article v-for="w in works" :key="w.id" class="work-card" @click="goWork(w.id)">
        <div class="card-top">
          <h3>{{ w.title }}</h3>
          <span v-if="w.source === 'AI_GENERATED'" class="tag amber">AI 辅助生成</span>
        </div>
        <p class="summary">{{ w.summary || w.contentPreview || '（暂无摘要）' }}</p>
        <div class="meta">
          <el-avatar :size="24" :src="w.author.avatarUrl ?? undefined" class="meta-avatar" @click.stop="goProfile(w.author.id)">
            {{ w.author.nickname?.charAt(0) }}
          </el-avatar>
          <span class="author" @click.stop="goProfile(w.author.id)">{{ w.author.nickname }}</span>
          <span class="time">{{ formatDate(w.publishedAt) }}</span>
          <span class="meta-spacer"></span>
          <span class="stat"><el-icon><View /></el-icon> {{ w.viewCount }}</span>
          <span class="stat" :class="{ liked: likedIds.has(w.id) }" @click.stop="onLike(w)">
            <el-icon><Star /></el-icon> {{ w.likeCount }}
          </span>
          <span class="stat"><el-icon><ChatDotRound /></el-icon> {{ w.commentCount }}</span>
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
import { View, Star, ChatDotRound } from '@element-plus/icons-vue'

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
.page { max-width: 820px; }

.tab-bar { display: flex; gap: 24px; border-bottom: 1px solid var(--border-color); margin-bottom: 20px; }
.tab {
  background: none; border: none; padding: 10px 2px; font-size: var(--fs-base); color: var(--text-secondary);
  cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px;
  transition: color 0.15s, border-color 0.15s;
}
.tab:hover { color: var(--text-primary); }
.tab.active { color: var(--accent); font-weight: 600; border-bottom-color: var(--accent); }

.work-list { display: flex; flex-direction: column; gap: 14px; }
.work-card {
  padding: 20px 24px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.work-card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); transform: translateY(-2px); }

/* 骨架屏（.sk-line/.sk-dot 与宽度类在 main.css 全局） */
.sk-card { cursor: default; }
.sk-card:hover { border-color: var(--border-color); box-shadow: var(--shadow-sm); transform: none; }
.sk-body { margin-top: 12px; }
.sk-meta { display: flex; align-items: center; gap: 10px; margin-top: 16px; }
.sk-push { margin-left: auto; }

.card-top { display: flex; align-items: center; gap: 10px; }
.card-top h3 {
  margin: 0; font-family: var(--font-serif);
  font-size: var(--fs-lg); font-weight: 600; color: var(--text-primary);
  transition: color 0.15s;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.work-card:hover .card-top h3 { color: var(--accent); }

.summary {
  margin: 10px 0 14px; font-size: var(--fs-base); line-height: 1.8; color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

.meta { display: flex; align-items: center; gap: 8px; font-size: var(--fs-xs); color: var(--text-disabled); }
.meta-avatar { cursor: pointer; flex-shrink: 0; }
.author { color: var(--text-secondary); cursor: pointer; }
.author:hover { color: var(--accent); }
.time { margin-left: 4px; }
.meta-spacer { flex: 1; }
.stat {
  display: inline-flex; align-items: center; gap: 3px;
  margin-left: 10px; color: var(--text-disabled);
  transition: color 0.15s;
}
.stat:hover { color: var(--text-primary); }
.stat.liked { color: var(--accent-rouge); }

.el-pagination { margin-top: 28px; justify-content: center; }
</style>
