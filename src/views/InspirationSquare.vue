<template>
  <div class="square-page">
    <div class="square-layout">
      <!-- 左侧：内容区 -->
      <main class="center-content">
        <!-- 标签栏 -->
        <div class="tab-bar">
          <div class="tabs">
            <span class="tab" :class="{ active: activeTab === 'NEWEST' }" @click="activeTab = 'NEWEST'; fetch()">最新</span>
            <span class="tab" :class="{ active: activeTab === 'HOTTEST' }" @click="activeTab = 'HOTTEST'; fetch()">最热</span>
            <span class="tab" :class="{ active: activeTab === 'TOPIC' }" @click="activeTab = 'TOPIC'; fetchTopics()">话题</span>
          </div>
        </div>

        <!-- 话题卡片 -->
        <div v-if="activeTab === 'TOPIC'" v-loading="topicLoading">
          <div class="topic-create-card" @click="showTopicDialog = true">
            <el-icon :size="18"><Plus /></el-icon>
            <span>创建话题</span>
          </div>
          <div class="topic-grid">
            <div class="topic-card" v-for="t in topicList" :key="t.id" @click="$router.push(`/topic/${t.id}`)">
            <div class="topic-card-cover">
              <img v-if="t.coverUrl" :src="t.coverUrl" :alt="t.name" />
              <span v-else class="topic-card-icon">#</span>
            </div>
            <div class="topic-card-body">
              <h3>{{ t.name }}</h3>
              <p v-if="t.description">{{ t.description }}</p>
              <span class="topic-card-count">{{ t.workCount }} 篇作品</span>
            </div>
          </div>
          <el-empty v-if="!topicLoading && !topicList.length" description="暂无话题，发布作品时可以创建" />
          </div>

          <!-- 创建话题弹窗 -->
          <el-dialog v-model="showTopicDialog" title="创建话题" width="420px">
            <el-form label-position="top">
              <el-form-item label="话题名称">
                <el-input v-model="newTopicName" placeholder="给你的作文题取个名字" maxlength="30" />
              </el-form-item>
              <el-form-item label="写作说明（可选）">
                <el-input v-model="newTopicDesc" type="textarea" :rows="3" placeholder="简单描述写作要求，让创作者知道写什么" maxlength="150" show-word-limit />
              </el-form-item>
            </el-form>
            <template #footer>
              <el-button @click="showTopicDialog = false">取消</el-button>
              <el-button type="primary" :disabled="!newTopicName.trim()" :loading="creatingTopic" @click="handleCreateTopic">创建</el-button>
            </template>
          </el-dialog>
        </div>

        <!-- 帖子列表 -->
        <div v-else v-loading="loading">
          <article class="post-card" v-for="w in works" :key="w.id" @click="$router.push(`/work/${w.id}`)">
            <div class="post-header">
              <div class="post-user">
                <el-avatar :size="48" :src="w.author?.avatarUrl" v-if="!w.isMasterpiece" class="user-avatar" @click.stop="$router.push(`/profile/${w.author.id}`)">{{ w.author?.nickname?.charAt(0) }}</el-avatar>
                <el-avatar :size="48" v-else icon="UserFilled" class="user-avatar" />
                <div class="user-info">
                  <div class="user-name-row">
                    <span class="user-name" @click.stop="$router.push(`/profile/${w.author?.id}`)">{{ w.isMasterpiece ? w.originalAuthor : w.author?.nickname }}</span>
                    <span v-if="w.isMasterpiece" class="verified-icon">V</span>
                  </div>
                  <div class="post-meta">
                    <span class="post-tag" v-if="w.isMasterpiece">名家</span>
                    <span class="post-tag insp" v-if="w.isInspiration">灵感</span>
                    <span class="post-tag ai" v-if="w.source === 'AI_GENERATED'">AI 生成</span>
                  </div>
                </div>
              </div>
              <button v-if="!w.isMasterpiece" class="follow-btn" :class="{ following: followingIds.has(w.author?.id) }" :disabled="followLoading.has(w.author?.id)" @click="doFollow(w.author?.id, $event)">
                <el-icon v-if="!followingIds.has(w.author?.id)" :size="14"><Plus /></el-icon>
                {{ followingIds.has(w.author?.id) ? '已关注' : '关注' }}
              </button>
            </div>

            <div class="post-content">
              <h3 class="post-title">{{ w.title }}</h3>
              <p v-if="w.summary || w.contentPreview" class="post-text">{{ w.summary || w.contentPreview }}</p>
            </div>

            <div class="post-media" v-if="w.coverUrl">
              <div class="media-grid single">
                <div class="media-item"><img :src="w.coverUrl" :alt="w.title" /></div>
              </div>
            </div>

            <div class="post-footer">
              <div class="post-action" @click.stop="$router.push(`/work/${w.id}`)"><el-icon :size="18"><View /></el-icon><span>{{ w.viewCount }}</span></div>
              <div class="post-action" :class="{ liked: likedIds.has(w.id) }" @click.stop="toggleLikeWork(w)"><el-icon :size="18"><Star /></el-icon><span>{{ w.likeCount }}</span></div>
              <div class="post-action" @click.stop="$router.push(`/work/${w.id}`)"><el-icon :size="18"><ChatDotRound /></el-icon><span>{{ w.commentCount }}</span></div>
              <div class="post-action" @click.stop="$router.push(`/work/${w.id}`)"><el-icon :size="18"><Link /></el-icon><span>{{ w.inspirationRefCount || 0 }}</span></div>
            </div>
          </article>
        </div>
        <div class="loading-hint" v-if="loading && !works.length">加载中...</div>
        <el-empty v-if="!loading && !works.length" description="暂无作品" />
        <div class="pager" v-if="activeTab !== 'TOPIC' && total > pageSize">
          <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="fetch" />
        </div>
      </main>

      <!-- 右侧边栏 -->
      <aside class="right-sidebar">
        <div class="widget">
          <div class="widget-header">
            <h3 class="widget-title">热门话题</h3>
          </div>
          <div class="hot-list">
            <div class="hot-item" v-for="(t, i) in topicList.slice(0, 6)" :key="t.id" @click="$router.push(`/topic/${t.id}`)">
              <span class="hot-rank" :class="{ top3: i < 3 }">{{ i + 1 }}</span>
              <div class="hot-content">
                <span class="hot-title">{{ t.name }}</span>
                <span class="hot-value">{{ t.workCount }}篇</span>
              </div>
            </div>
            <div v-if="!topicList.length" style="padding:12px;text-align:center;color:#999;font-size:13px">暂无话题</div>
          </div>
        </div>

        <div class="widget">
          <div class="widget-header">
            <h3 class="widget-title">热门作品</h3>
          </div>
          <div class="hot-list" v-loading="trendLoading">
            <div class="hot-item" v-for="(w, i) in trendWorks" :key="w.id" @click="$router.push(`/work/${w.id}`)">
              <span class="hot-rank" :class="{ top3: i < 3 }">{{ i + 1 }}</span>
              <div class="hot-content">
                <span class="hot-title">{{ w.title }}</span>
                <span class="hot-value">{{ w.viewCount }} 阅读</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listWorks, listTopics, createTopic, type TopicVO } from '@/api/content'
import { toggleFollow, checkFollow, toggleLike } from '@/api/interaction'
import type { WorkSimpleVO } from '@/types'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { View, Star, ChatDotRound, Plus, Link } from '@element-plus/icons-vue'

const userStore = useUserStore()
const activeTab = ref('NEWEST')
const works = ref<WorkSimpleVO[]>([]); const loading = ref(false)
const pageNum = ref(1); const pageSize = ref(12); const total = ref(0)
const followingIds = ref<Set<number>>(new Set())
const followLoading = ref<Set<number>>(new Set())
const likedIds = ref<Set<number>>(new Set())

async function toggleLikeWork(w: WorkSimpleVO) {
  if (!userStore.isLoggedIn) return ElMessage.warning('请先登录')
  try {
    const r = await toggleLike({ targetType: 1, targetId: w.id, workId: w.id })
    const liked = r.data
    if (liked) { likedIds.value.add(w.id); w.likeCount++ }
    else { likedIds.value.delete(w.id); w.likeCount-- }
  } catch {}
}

const topicList = ref<TopicVO[]>([]); const topicLoading = ref(false)
const showTopicDialog = ref(false); const newTopicName = ref(''); const newTopicDesc = ref(''); const creatingTopic = ref(false)

async function handleCreateTopic() {
  const name = newTopicName.value.trim(); if (!name) return
  creatingTopic.value = true
  try { await createTopic(name, newTopicDesc.value.trim() || undefined); ElMessage.success('话题已创建'); showTopicDialog.value = false; newTopicName.value = ''; newTopicDesc.value = ''; fetchTopics() }
  catch { ElMessage.error('创建失败') } finally { creatingTopic.value = false }
}

async function fetchTopics() {
  topicLoading.value = true
  try { const r = await listTopics(); topicList.value = r.data || [] } catch {}
  finally { topicLoading.value = false }
}

const trendWorks = ref<WorkSimpleVO[]>([]); const trendLoading = ref(false)

onMounted(() => { fetch(); fetchTrends(); fetchTopics() })

async function fetch() {
  loading.value = true
  try {
    const res = await listWorks({ pageNum: pageNum.value, pageSize: pageSize.value, sortBy: activeTab.value })
    works.value = res.data?.records || []; total.value = res.data?.total || 0
    // check follow status for authors
    const ids = works.value.filter(w => !w.isMasterpiece).map(w => w.author?.id).filter(Boolean) as number[]
    for (const id of ids) {
      try { const r = await checkFollow(id); if (r.data) followingIds.value.add(id) } catch {}
    }
  } finally { loading.value = false }
}

async function doFollow(authorId: number, e: Event) {
  e.stopPropagation()
  if (followLoading.value.has(authorId)) return
  followLoading.value.add(authorId)
  try {
    await toggleFollow({ followedId: authorId })
    if (followingIds.value.has(authorId)) followingIds.value.delete(authorId)
    else followingIds.value.add(authorId)
  } catch {} finally { followLoading.value.delete(authorId) }
}

async function fetchTrends() {
  trendLoading.value = true
  try {
    const res = await listWorks({ pageNum: 1, pageSize: 8, sortBy: 'HOTTEST' })
    trendWorks.value = res.data?.records || []
  } catch { trendWorks.value = [] } finally { trendLoading.value = false }
}
</script>

<style scoped>
.square-page { background: #f0f2f5; min-height: calc(100vh - 64px); }

.square-layout {
  max-width: 1100px; margin: 0 auto; padding: 20px;
  display: flex; gap: 16px; align-items: flex-start;
}

/* ── 标签栏 ── */
.tab-bar {
  background: #fff; border-radius: 8px; padding: 0 20px; margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04); display: flex; align-items: center; height: 50px;
}
.tabs { display: flex; gap: 24px; }
.tab {
  padding: 14px 4px; cursor: pointer; font-size: 15px; color: #666;
  border-bottom: 2px solid transparent; transition: all 0.2s; font-weight: 500;
}
.tab:hover { color: #1a1a1a; }
.tab.active { color: #5ba4e6; border-bottom-color: #5ba4e6; font-weight: 600; }

/* ── 帖子卡片 ── */
.center-content { flex: 1; min-width: 0; }

.post-card {
  background: #fff; border-radius: 8px; padding: 20px; margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04); transition: box-shadow 0.2s; cursor: pointer;
}
.post-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }

.post-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 4px; }
.follow-btn {
  padding: 6px 16px; border: 1px solid #5ba4e6; color: #5ba4e6; background: transparent;
  border-radius: 16px; font-size: 13px; cursor: pointer; transition: all 0.2s;
  display: flex; align-items: center; gap: 4px; font-weight: 500; flex-shrink: 0;
}
.follow-btn:hover { background: rgba(91,164,230,0.08); }
.follow-btn.following { border-color: #ddd; color: #999; background: #f5f5f5; }
.follow-btn:hover { background: rgba(91,164,230,0.08); }
.post-user { display: flex; gap: 12px; }
.user-avatar { border: 1px solid #e6e6e6; flex-shrink: 0; cursor: pointer; }
.user-info { display: flex; flex-direction: column; gap: 4px; }
.user-name-row { display: flex; align-items: center; gap: 6px; }
.user-name { font-size: 15px; font-weight: 600; color: #1a1a1a; }
.user-name:hover { color: #5ba4e6; }
.verified-icon { width: 16px; height: 16px; border-radius: 50%; background: #ffc300; color: #fff; font-size: 10px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.post-meta { font-size: 13px; color: #999; display: flex; gap: 6px; align-items: center; }
.post-tag { font-size: 11px; padding: 1px 6px; border-radius: 4px; background: #f0f2f5; color: #999; }
.post-tag.insp { background: rgba(91,164,230,0.08); color: #5ba4e6; }
.post-tag.ai { background: rgba(139,125,214,0.12); color: #8b7dd6; }

.post-content { margin-left: 60px; margin-bottom: 12px; }
.post-title { font-size: 16px; font-weight: 600; color: #1a1a1a; margin: 0 0 6px; line-height: 1.4; }
.post-text { font-size: 15px; line-height: 1.8; color: #1a1a1a; margin: 0; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }

.post-media { margin-left: 60px; margin-bottom: 12px; }
.media-grid { border-radius: 8px; overflow: hidden; }
.media-grid.single { max-width: 400px; }
.media-item { position: relative; background: #f0f2f5; overflow: hidden; cursor: pointer; }
.media-item img { width: 100%; display: block; object-fit: cover; max-height: 300px; transition: transform 0.3s; }
.media-item:hover img { transform: scale(1.03); }

.post-footer { margin-left: 60px; display: flex; align-items: center; padding-top: 12px; border-top: 1px solid #f0f2f5; }
.post-action { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; cursor: pointer; color: #999; font-size: 13px; transition: all 0.2s; border-radius: 4px; }
.post-action:hover { color: #5ba4e6; background: rgba(91,164,230,0.08); }
.post-action.liked { color: #e74c3c; }

/* ── 右侧边栏 ── */
.right-sidebar { width: 280px; flex-shrink: 0; position: sticky; top: 76px; display: flex; flex-direction: column; gap: 12px; }

.widget { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
.widget-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.widget-title { font-size: 16px; font-weight: 600; color: #1a1a1a; margin: 0; }

.hot-list { display: flex; flex-direction: column; gap: 10px; }
.hot-item { display: flex; align-items: center; gap: 10px; cursor: pointer; padding: 4px 0; }
.hot-rank { width: 20px; text-align: center; font-size: 15px; font-weight: 700; font-style: italic; color: #999; flex-shrink: 0; }
.hot-rank.top3 { color: #ff3b30; }
.hot-content { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; }
.hot-title { font-size: 14px; color: #1a1a1a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hot-item:hover .hot-title { color: #5ba4e6; }
.hot-value { font-size: 12px; color: #999; flex-shrink: 0; }

/* ── 话题卡片 ── */
.topic-create-card {
  display: flex; align-items: center; gap: 8px;
  padding: 14px 18px; margin-bottom: 12px;
  background: #fff; border: 1px dashed #ddd; border-radius: 10px;
  cursor: pointer; font-size: 14px; color: #5ba4e6;
  transition: all 0.15s;
}
.topic-create-card:hover { border-color: #5ba4e6; background: #f8fbfe; }

.topic-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.topic-card {
  background: #fff; border-radius: 12px; padding: 20px; cursor: pointer;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04); transition: box-shadow 0.2s;
  display: flex; gap: 16px; align-items: center;
}
.topic-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
.topic-card-cover {
  width: 72px; height: 72px; border-radius: 12px; flex-shrink: 0;
  background: linear-gradient(135deg, #e8f0fe, #d4e4fc);
  display: flex; align-items: center; justify-content: center; overflow: hidden;
}
.topic-card-cover img { width: 100%; height: 100%; object-fit: cover; }
.topic-card-icon { font-size: 32px; font-weight: 800; color: #5ba4e6; }
.topic-card-body { flex: 1; min-width: 0; }
.topic-card-body h3 { font-size: 16px; font-weight: 600; color: #1a1a1a; margin: 0 0 4px; }
.topic-card-body p { font-size: 13px; color: #999; margin: 0 0 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.topic-card-count { font-size: 12px; color: #5ba4e6; font-weight: 500; }

@media (max-width: 900px) {
  .right-sidebar { display: none; }
}
@media (max-width: 640px) {
  .square-layout { padding: 12px; }
  .post-card { padding: 14px; }
  .post-content, .post-media, .post-footer { margin-left: 0; }
  .post-title { font-size: 15px; }
}
</style>
