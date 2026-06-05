<template>
  <div class="page">
    <!-- 话题头部 -->
    <div class="topic-hero" v-if="topic">
      <h1># {{ topic.name }}</h1>
      <p v-if="topic.description" class="topic-desc">{{ topic.description }}</p>
      <div class="topic-meta">
        <span>{{ topic.workCount }} 篇作品</span>
        <el-button type="primary" size="small" @click="$router.push({ name: 'WorkEditor', query: { topicId: String(topic.id) } })">
          <el-icon :size="14"><Edit /></el-icon> 我也写一篇
        </el-button>
      </div>
    </div>

    <!-- 作品列表 -->
    <div class="work-list" v-loading="loading">
      <article class="post-card" v-for="w in works" :key="w.id" @click="$router.push(`/work/${w.id}`)">
        <div class="post-header">
          <div class="post-user">
            <el-avatar :size="40" :src="w.author?.avatarUrl" v-if="!w.isMasterpiece" class="user-avatar">{{ w.author?.nickname?.charAt(0) }}</el-avatar>
            <el-avatar :size="40" v-else icon="UserFilled" class="user-avatar" />
            <div class="user-info">
              <span class="user-name">{{ w.isMasterpiece ? w.originalAuthor : w.author?.nickname }}</span>
              <span class="post-meta"><span v-if="w.isMasterpiece">名家</span><span v-if="w.isInspiration">灵感</span></span>
            </div>
          </div>
        </div>
        <div class="post-content">
          <h3>{{ w.title }}</h3>
          <p v-if="w.summary || w.contentPreview">{{ w.summary || w.contentPreview }}</p>
        </div>
        <div class="post-media" v-if="w.coverUrl">
          <img :src="w.coverUrl" :alt="w.title" />
        </div>
        <div class="post-bar">
          <span><el-icon :size="16"><View /></el-icon> {{ w.viewCount }}</span>
          <span><el-icon :size="16"><Star /></el-icon> {{ w.likeCount }}</span>
          <span><el-icon :size="16"><ChatDotRound /></el-icon> {{ w.commentCount }}</span>
        </div>
      </article>
    </div>
    <el-empty v-if="!loading && !works.length" description="还没有作品，来做第一个吧" />
    <div class="pager" v-if="total > pageSize">
      <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="fetch" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getWorksByTopic, listTopics, type TopicVO } from '@/api/content'
import type { WorkSimpleVO } from '@/types'
import { View, Star, ChatDotRound, Edit } from '@element-plus/icons-vue'

const route = useRoute()
const topicId = Number(route.params.topicId)
const topic = ref<TopicVO | null>(null)
const works = ref<WorkSimpleVO[]>([])
const loading = ref(false); const pageNum = ref(1); const pageSize = ref(12); const total = ref(0)

onMounted(async () => {
  try { const r = await listTopics(); topic.value = (r.data || []).find(t => t.id === topicId) || null } catch {}
  fetch()
})

async function fetch() {
  loading.value = true
  try { const res = await getWorksByTopic(topicId, { pageNum: pageNum.value, pageSize: pageSize.value }); works.value = res.data?.records || []; total.value = res.data?.total || 0 } finally { loading.value = false }
}
</script>

<style scoped>
.page { max-width: 700px; margin: 0 auto; padding: 40px 24px; }

.topic-hero { text-align: center; margin-bottom: 36px; padding: 32px 24px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; }
.topic-hero h1 { font-size: 28px; font-weight: 700; color: var(--text-primary); margin: 0 0 12px; }
.topic-desc { font-size: 15px; color: var(--text-secondary); margin: 0 0 20px; line-height: 1.8; }
.topic-meta { display: flex; align-items: center; justify-content: center; gap: 16px; font-size: 14px; color: var(--text-disabled); }

.work-list { display: flex; flex-direction: column; gap: 12px; min-height: 200px; }
.post-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; cursor: pointer; transition: border-color 0.15s; }
.post-card:hover { border-color: var(--accent-amber); }
.post-header { display: flex; align-items: center; margin-bottom: 12px; }
.post-user { display: flex; align-items: center; gap: 10px; }
.user-avatar { border: 1px solid var(--border-color); flex-shrink: 0; }
.user-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.post-meta { font-size: 12px; color: var(--text-disabled); display: flex; gap: 4px; }
.post-content h3 { font-size: 17px; font-weight: 600; color: var(--text-primary); margin: 0 0 6px; }
.post-content p { font-size: 14px; color: var(--text-secondary); margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.6; }
.post-media { margin-top: 10px; border-radius: 10px; overflow: hidden; }
.post-media img { width: 100%; max-height: 300px; object-fit: cover; display: block; }
.post-bar { display: flex; gap: 20px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-color); font-size: 13px; color: var(--text-disabled); }
.post-bar span { display: flex; align-items: center; gap: 4px; }
</style>
