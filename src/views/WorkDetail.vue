<template>
  <div class="reader-shell" :data-theme="theme" :style="{ '--reader-fontsize': fontSize + 'px' }">
    <!-- 右侧工具栏 -->
    <div class="reader-toolbar">
      <button class="tool-btn" @click="toggleTheme" :title="theme === 'light' ? '夜间模式' : '日间模式'">
        <svg viewBox="0 0 24 24" class="tool-icon">
          <path v-if="theme === 'light'" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          <circle v-else cx="12" cy="12" r="5" fill="currentColor"/>
        </svg>
        <span>{{ theme === 'light' ? '夜间' : '日间' }}</span>
      </button>

      <button class="tool-btn" @click="showFontPanel = !showFontPanel">
        <svg viewBox="0 0 24 24" class="tool-icon">
          <polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>
        </svg>
        <span>字号</span>
      </button>

      <button class="tool-btn" @click="scrollToTop">
        <svg viewBox="0 0 24 24" class="tool-icon">
          <polyline points="18 15 12 9 6 15"/>
        </svg>
        <span>顶部</span>
      </button>

      <button class="tool-btn" @click="openAiChat" :class="{ active: aiSidebar }">
        <img src="/ai-mascot.png" class="tool-ai-img" alt="AI" />
        <span>AI</span>
      </button>

      <button class="tool-btn" @click="downloadWork">
        <svg viewBox="0 0 24 24" class="tool-icon">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        <span>下载</span>
      </button>
    </div>

    <!-- 字号面板 -->
    <div class="font-panel" :class="{ show: showFontPanel }">
      <span>字号</span>
      <div class="font-options">
        <button class="size-btn" @click="changeFontSize(-2)">A-</button>
        <span class="size-val">{{ fontSize }}px</span>
        <button class="size-btn" @click="changeFontSize(2)">A+</button>
      </div>
    </div>

    <!-- 主内容区 -->
    <div class="reader-main" :class="{ 'has-ai': aiSidebar }">
      <div class="reader-topbar">
        <span class="reader-back" @click="$router.back()"><el-icon :size="20"><Back /></el-icon></span>
        <span class="reader-title" v-if="work">{{ work.title }}</span>
      </div>

      <div class="reader-content" v-loading="loading">
        <template v-if="work">
          <article class="reader-article" :style="{ fontSize: fontSize + 'px' }">
            <header class="article-head">
              <div class="article-tags">
                <span v-if="work.isInspiration" class="tag inspiration">灵感</span>
                <span v-if="work.isMasterpiece" class="tag masterpiece">名家</span>
                <span v-if="work.originalAuthor" class="tag author-tag">{{ work.originalAuthor }}</span>
              </div>
              <h1>{{ work.title }}</h1>
              <div class="article-meta">
                <span v-if="work.isMasterpiece" class="author" style="cursor:default">
                  <el-avatar :size="28" icon="UserFilled" />
                  <span>{{ work.originalAuthor || '名家' }}</span>
                </span>
                <span v-else class="author" @click="$router.push(`/profile/${work.author.id}`)">
                  <el-avatar :size="28" :src="work.author.avatarUrl">{{ work.author.nickname?.charAt(0) }}</el-avatar>
                  <span>{{ work.author.nickname }}</span>
                </span>
                <span class="meta-right">
                  <span>{{ formatDateTime(work.publishedAt) }}</span>
                  <span><el-icon><View /></el-icon> {{ work.viewCount }}</span>
                  <span><el-icon><Star /></el-icon> {{ work.likeCount }}</span>
                  <span><el-icon><ChatDotRound /></el-icon> {{ work.commentCount }}</span>
                </span>
              </div>
            </header>

            <div class="article-body" v-html="renderedContent" @mouseup="onTextSelect" />

            <div class="article-footer" v-if="work.topicName">
              <span>话题：<router-link :to="`/topic/${work.topicId}`">{{ work.topicName }}</router-link></span>
            </div>
            <div class="article-footer" v-if="work.inspirationFrom">
              <span>灵感来源：<router-link :to="`/work/${work.inspirationFrom}`">查看源作品</router-link></span>
            </div>
          </article>

          <!-- 划句弹窗 -->
          <div class="sentence-popup" :class="{ expanded: sentencePopup.expanded }"
            v-if="sentencePopup.visible"
            :style="{ top: sentencePopup.top + 'px', left: sentencePopup.left + 'px' }">
            <template v-if="!sentencePopup.expanded">
              <span class="sp-text">「{{ sentencePopup.text.length > 30 ? sentencePopup.text.slice(0, 30) + '...' : sentencePopup.text }}」</span>
              <el-button size="small" type="primary" @click="expandChat('deep')">深度赏析</el-button>
              <el-button size="small" type="success" @click="expandChat('subtext')">潜台词</el-button>
              <el-button size="small" @click="expandChat('free')">提问</el-button>
              <el-button size="small" type="warning" @click="collectSentence" :loading="sentencePopup.loading">收藏</el-button>
            </template>
            <template v-else>
              <div class="sp-chat-head">
                <span class="sp-chat-title">{{ sentencePopup.mode === 'deep' ? '深度赏析' : sentencePopup.mode === 'subtext' ? '潜台词解读' : '自由提问' }}</span>
                <span class="sp-chat-close" @click="sentencePopup.expanded = false; chatMessages = []">✕</span>
              </div>
              <div class="sp-chat-body">
                <div class="sp-sel-text">「{{ sentencePopup.text.length > 80 ? sentencePopup.text.slice(0, 80) + '…' : sentencePopup.text }}」</div>
                <div class="sp-chat-msgs" ref="msgListRef">
                  <div v-for="(m, i) in chatMessages" :key="i" class="chat-msg" :class="m.role"><div class="msg-content">{{ m.content }}</div></div>
                  <div v-if="chatLoading" class="chat-msg assistant"><div class="msg-content typing">...</div></div>
                </div>
                <div class="sp-chat-input">
                  <el-input v-model="chatInput" placeholder="追问..." size="small" @keyup.enter="sendChat" />
                  <el-button size="small" type="primary" :loading="chatLoading" @click="sendChat">发送</el-button>
                </div>
              </div>
            </template>
          </div>

          <!-- 互动栏 -->
          <div class="action-bar" v-if="userStore.isLoggedIn">
            <el-button :type="liked ? 'primary' : 'default'" @click="toggleLikeFn" :icon="Star" text>{{ liked ? '已赞' : '点赞' }} ({{ work.likeCount }})</el-button>
            <el-button text @click="showCommentBox = true" :icon="ChatDotRound">评论</el-button>
            <el-button text @click="toggleCollect" :icon="Folder">{{ collected ? '已收藏' : '收藏' }}</el-button>
            <el-button v-if="work.isInspiration && !isAuthor" text :icon="Edit" @click="createDerivedWork">基于此创作</el-button>
              <el-button v-if="isAuthor" text @click="$router.push(`/write/${work.id}`)" :icon="Edit">编辑</el-button>
          </div>

          <!-- 评论 -->
          <section class="comments" v-if="comments.length > 0 || showCommentBox">
            <h3>评论 ({{ work.commentCount }})</h3>
            <div class="comment-input" v-if="showCommentBox">
              <el-input v-model="commentText" type="textarea" :rows="2" placeholder="写下你的评论..." />
              <div class="comment-actions">
                <el-button size="small" @click="showCommentBox = false">取消</el-button>
                <el-button size="small" type="primary" :loading="submittingComment" @click="submitComment">发表</el-button>
              </div>
            </div>
            <div v-for="c in comments" :key="c.id" class="comment-item">
              <div class="comment-avatar"><el-avatar :size="28" :src="c.userInfo.avatarUrl">{{ c.userInfo.nickname?.charAt(0) }}</el-avatar></div>
              <div class="comment-body">
                <div class="comment-header"><span class="comment-author">{{ c.userInfo.nickname }}</span><span class="comment-time">{{ fromNow(c.createdAt) }}</span></div>
                <p class="comment-content">{{ c.content }}</p>
                <div v-for="child in c.children" :key="child.id" class="comment-reply"><span class="reply-author">{{ child.userInfo.nickname }}</span>：{{ child.content }}</div>
              </div>
            </div>
          </section>
        </template>
        <el-empty v-if="!loading && !work" description="作品不存在" />
      </div>
    </div>

    <!-- AI 对话侧边栏 -->
    <aside class="ai-panel" :class="{ open: aiSidebar }">
      <div class="ai-panel-head">
        <img src="/ai-mascot.png" class="ai-panel-logo" alt="AI" />
        <span>AI 导读</span>
        <span class="ai-panel-close" @click="aiSidebar = false"><el-icon :size="20"><Close /></el-icon></span>
      </div>
      <div class="ai-panel-msgs" ref="sbMsgListRef">
        <div v-if="loadingStep" class="chat-msg assistant"><div class="msg-content typing">思考中...</div></div>
        <template v-for="(m, i) in sbMessages" :key="i">
          <div class="chat-msg" :class="m.role"><div class="msg-content" v-html="m.html || m.content"></div></div>
        </template>
      </div>
      <div class="ai-panel-input">
        <el-input v-model="sbInput" :placeholder="inputPlaceholder" @keyup.enter="sendSbMessage" :disabled="loadingStep" />
        <el-button type="primary" :loading="loadingStep" :disabled="!sbInput.trim()" @click="sendSbMessage">发送</el-button>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useEditorStore } from '@/stores/editor'
import { getWorkById, incrementViewCount } from '@/api/content'
import { guideChatCompanion, chatCompanion } from '@/api/ai'
import { Close } from '@element-plus/icons-vue'
import { createComment, listComments, toggleLike, checkLike, addCollection, removeCollection, checkCollection, listCollections } from '@/api/interaction'
import type { WorkVO, CommentVO } from '@/types'
import { formatDateTime, fromNow } from '@/utils/date'
import { Star, ChatDotRound, View, Folder, Edit, Back } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const route = useRoute(); const router = useRouter(); const userStore = useUserStore()
const editorStore = useEditorStore()
const workId = computed(() => Number(route.params.id))
const work = ref<WorkVO | null>(null)
const loading = ref(false)
const comments = ref<CommentVO[]>([])
const liked = ref(false); const collected = ref(false)
const showCommentBox = ref(false); const commentText = ref(''); const submittingComment = ref(false)

// ── 阅读设置 ──
const theme = ref(localStorage.getItem('reader-theme') || 'light')
const fontSize = ref(Number(localStorage.getItem('reader-fontsize')) || 18)
const showFontPanel = ref(false)
function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  localStorage.setItem('reader-theme', theme.value)
}
function changeFontSize(delta: number) {
  fontSize.value = Math.max(12, Math.min(28, fontSize.value + delta))
  localStorage.setItem('reader-fontsize', String(fontSize.value))
}
function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }) }
function downloadWork() {
  if (!work.value) return
  const text = `${work.value.title}\n${work.value.originalAuthor ? '作者：' + work.value.originalAuthor : ''}\n\n${work.value.content}`
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = `${work.value.title}.txt`; a.click()
  URL.revokeObjectURL(url)
}

// ── AI 导读 ──
const aiSidebar = ref(false)
interface SbMsg { role: string; content: string; html?: string }
const chatCache: Record<number, SbMsg[]> = {}
const sbMessages = ref<SbMsg[]>([])
const sbInput = ref(''); const sbMsgListRef = ref<HTMLElement | null>(null); const loadingStep = ref(false)
const inputPlaceholder = '输入消息...'
function openAiChat() {
  aiSidebar.value = !aiSidebar.value
  if (aiSidebar.value && !sbMessages.value.length) startGuide()
}
async function startGuide() {
  if (!work.value) return
  loadingStep.value = true
  try {
    const r = await guideChatCompanion({ title: work.value.title, author: work.value.originalAuthor || work.value.author.nickname, isClassic: !!work.value.isMasterpiece, workContent: work.value.content || '', message: '', history: [] })
    sbMessages.value.push({ role: 'assistant', content: toChatHtml(r.data?.reply || '') })
  } catch { ElMessage.error('启动导读失败') } finally { loadingStep.value = false; scrollSbChat() }
}
async function sendSbMessage() {
  const text = sbInput.value.trim(); if (!text || loadingStep.value) return
  sbInput.value = ''; sbMessages.value.push({ role: 'user', content: text }); loadingStep.value = true; scrollSbChat()
  try {
    const r = await guideChatCompanion({ title: work.value!.title, author: work.value!.originalAuthor || work.value!.author.nickname, isClassic: !!work.value!.isMasterpiece, workContent: work.value!.content || '', message: text, history: sbMessages.value.slice(0, -1).map(m => ({ role: m.role, content: m.content })) })
    sbMessages.value.push({ role: 'assistant', content: toChatHtml(r.data?.reply || '') })
  } catch { ElMessage.error('发送失败') } finally { loadingStep.value = false; scrollSbChat() }
}
function toChatHtml(text: string) { return text.replace(/\n/g, '<br/>') }
function scrollSbChat() { setTimeout(() => { if (sbMsgListRef.value) sbMsgListRef.value.scrollTop = sbMsgListRef.value.scrollHeight }, 50) }

// ── 微观划词 ──
const chatMessages = ref<{ role: string; content: string }[]>([]); const chatInput = ref(''); const chatLoading = ref(false)
const selectedText = ref(''); const msgListRef = ref<HTMLElement | null>(null)
const sentencePopup = reactive({ visible: false, top: 0, left: 0, text: '', sentenceIndex: 0, loading: false, mode: '' as string, expanded: false })

function onTextSelect(e: MouseEvent) {
  const sel = window.getSelection(); const text = sel?.toString().trim()
  if (!text || text.length < 2) { sentencePopup.visible = false; sentencePopup.expanded = false; return }
  selectedText.value = text
  const target = e.target as HTMLElement; const card = target.closest('.reader-article') as HTMLElement
  if (!card) return
  const paragraphs = card.querySelectorAll('.article-body p'); let idx = 0
  const anchor = sel?.anchorNode; if (anchor) paragraphs.forEach((p, i) => { if (p.contains(anchor)) idx = i })
  sentencePopup.text = text; sentencePopup.sentenceIndex = idx
  const cardRect = card.getBoundingClientRect(); const range = sel!.getRangeAt(0).getBoundingClientRect()
  let left = range.left; let top = range.top - 12
  if (left + 400 > cardRect.right) left = cardRect.right - 400
  if (left < cardRect.left + 12) left = cardRect.left + 12
  if (top < cardRect.top) top = range.bottom + 12
  sentencePopup.left = left; sentencePopup.top = top; sentencePopup.visible = true
}
function expandChat(mode: string) {
  sentencePopup.mode = mode; sentencePopup.expanded = true
  const card = document.querySelector('.reader-article') as HTMLElement
  if (card) { const cardRect = card.getBoundingClientRect(); const vh = window.innerHeight; const popupH = 400
    if (sentencePopup.top - popupH < 0) sentencePopup.top = Math.min(cardRect.bottom - popupH - 12, vh - popupH - 12)
    if (sentencePopup.top + popupH > vh) sentencePopup.top = Math.max(vh - popupH - 12, cardRect.top + 12)
  }
  chatMessages.value = []; chatInput.value = ''
  const prompts: Record<string, string> = { deep: '请深度赏析这句话，分析其修辞手法、语言特色和在文中的作用。', subtext: '请解读这句话的潜台词和隐含意味，它可能表达了什么言外之意？', free: '' }
  const q = prompts[mode] || ''; chatMessages.value.push({ role: 'user', content: q || '我想聊聊这句话' }); chatLoading.value = true; scrollChat()
  chatCompanion({ text: sentencePopup.text, messages: [], question: q || undefined })
    .then(r => { chatMessages.value.push({ role: 'assistant', content: r.data?.reply || '(无回复)' }) })
    .catch(() => ElMessage.error('对话失败')).finally(() => { chatLoading.value = false; scrollChat() })
}
async function collectSentence() {
  if (!work.value) return; sentencePopup.loading = true
  try { await addCollection({ collectionType: 3, targetId: work.value.id, workId: work.value.id, sentenceIndex: sentencePopup.sentenceIndex, note: sentencePopup.text }); ElMessage.success('句子已收藏'); sentencePopup.visible = false } catch {} finally { sentencePopup.loading = false }
}
async function sendChat() {
  if (!selectedText.value || chatLoading.value) return; const q = chatInput.value.trim(); chatInput.value = ''
  chatMessages.value.push({ role: 'user', content: q || '请分析这段文字' }); chatLoading.value = true; scrollChat()
  try { const r = await chatCompanion({ text: selectedText.value, messages: chatMessages.value.slice(0, -1), question: q || undefined }); chatMessages.value.push({ role: 'assistant', content: r.data?.reply || '(无回复)' }) } catch { ElMessage.error('对话失败') } finally { chatLoading.value = false; scrollChat() }
}
function scrollChat() { setTimeout(() => { if (msgListRef.value) msgListRef.value.scrollTop = msgListRef.value.scrollHeight }, 50) }

const isAuthor = computed(() => work.value && !work.value.isMasterpiece && userStore.userInfo?.id === work.value.author.id)
const renderedContent = computed(() => {
  if (!work.value) return ''; return work.value.content.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>').replace(/^/, '<p>').replace(/$/, '</p>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
})

async function loadWork() {
  // 保存当前对话到缓存
  const prevId = work.value ? (work.value as any).id : 0
  if (prevId && sbMessages.value.length) chatCache[prevId] = [...sbMessages.value]

  loading.value = true; work.value = null; comments.value = []
  try { const res = await getWorkById(workId.value); work.value = res.data; incrementViewCount(workId.value).catch(() => {}); await Promise.all([fetchComments(), checkStates()]) } finally { loading.value = false }

  // 恢复缓存对话或开启新导读
  const cached = chatCache[workId.value]
  if (cached) { sbMessages.value = cached; scrollSbChat() }
  else { sbMessages.value = [] }
  if (aiSidebar.value && !sbMessages.value.length) { await nextTick(); startGuide() }
}
onMounted(loadWork)
watch(() => route.params.id, (newId) => { if (newId && Number(newId) && route.name === 'WorkDetail') loadWork() })
async function fetchComments() { try { const res = await listComments(workId.value); comments.value = res.data || [] } catch { comments.value = [] } }
async function checkStates() { if (!userStore.isLoggedIn) return; try { const [l, c] = await Promise.all([checkLike(1, workId.value), checkCollection(1, workId.value)]); liked.value = l.data; collected.value = c.data } catch {} }
function createDerivedWork() {
  editorStore.setDraft({ inspirationFrom: workId.value, inspirationFromTitle: work.value?.title || '' })
  router.push({ name: 'WorkEditor', query: { inspirationFrom: String(workId.value) } })
}

async function toggleLikeFn() { if (!userStore.isLoggedIn) return ElMessage.warning('请先登录'); try { const res = await toggleLike({ targetType: 1, targetId: workId.value, workId: workId.value }); liked.value = res.data; if (work.value) work.value.likeCount += liked.value ? 1 : -1 } catch {} }
async function toggleCollect() { if (!userStore.isLoggedIn) return ElMessage.warning('请先登录'); try { if (collected.value) { const res = await listCollections(); const item = (res.data || []).find(c => c.targetId === workId.value && c.collectionType === 1); if (item) await removeCollection(item.id) } else { await addCollection({ collectionType: 1, targetId: workId.value, workId: workId.value }) }; collected.value = !collected.value; ElMessage.success(collected.value ? '已收藏' : '已取消收藏') } catch {} }
async function submitComment() { if (!commentText.value.trim()) return; submittingComment.value = true; try { await createComment({ workId: workId.value, content: commentText.value }); ElMessage.success('评论成功'); commentText.value = ''; showCommentBox.value = false; if (work.value) work.value.commentCount++; await fetchComments() } finally { submittingComment.value = false } }
</script>

<style scoped>
/* ── 主题 ── */
.reader-shell {
  --rd-bg: #e8e8e8; --rd-card: #f7f7f7; --rd-text: #2c2c2c;
  --rd-secondary: #999; --rd-border: #e0e0e0; --rd-shadow: rgba(0,0,0,0.06);
  --rd-tooltip-bg: rgba(0,0,0,0.8); --rd-tooltip-color: #fff;
  background: var(--rd-bg); min-height: calc(100vh - 64px); position: relative;
  transition: background 0.3s;
}
.reader-shell[data-theme="dark"] {
  --rd-bg: #1a1a1a; --rd-card: #262626; --rd-text: #d9d9d9;
  --rd-secondary: #888; --rd-border: #333; --rd-shadow: rgba(0,0,0,0.3);
  --rd-tooltip-bg: rgba(255,255,255,0.9); --rd-tooltip-color: #1a1a1a;
}

/* ── 右侧工具栏 ── */
.reader-toolbar { position: fixed; right: 20px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 2px; z-index: 100; }
.tool-btn {
  width: 56px; height: 64px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  background: transparent; border: none; cursor: pointer; color: var(--rd-secondary); transition: all 0.2s; border-radius: 8px;
}
.tool-btn:hover { background: rgba(128,128,128,0.1); color: var(--rd-text); }
.tool-btn.active { color: #c23531; }
.tool-icon { width: 20px; height: 20px; stroke: currentColor; stroke-width: 1.5; fill: none; }
.tool-btn span { font-size: 12px; }
.tool-ai-img { width: 26px; height: 26px; object-fit: contain; }

/* 字号面板 */
.font-panel { position: fixed; right: 80px; top: 50%; transform: translateY(-50%) scale(0.9); background: var(--rd-card); border: 1px solid var(--rd-border); border-radius: 12px; padding: 16px 20px; box-shadow: 0 8px 24px rgba(0,0,0,0.12); opacity: 0; visibility: hidden; transition: all 0.2s; z-index: 99; display: flex; flex-direction: column; gap: 12px; font-size: 14px; color: var(--rd-text); }
.font-panel.show { opacity: 1; visibility: visible; transform: translateY(-50%) scale(1); }
.font-options { display: flex; align-items: center; gap: 14px; }
.size-btn { width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--rd-border); background: transparent; color: var(--rd-text); cursor: pointer; font-size: 15px; transition: all 0.15s; }
.size-btn:hover { border-color: var(--rd-text); }
.size-val { font-size: 14px; color: var(--rd-secondary); min-width: 36px; text-align: center; }

/* ── 主内容 ── */
.reader-main { max-width: 900px; margin: 0 auto; padding: 24px 80px 60px; min-height: calc(100vh - 64px); background: var(--rd-card); box-shadow: 0 2px 8px var(--rd-shadow); transition: margin-right 0.25s; }
.reader-main.has-ai { margin-right: 420px; }
.reader-topbar { display: flex; align-items: center; gap: 12px; padding: 12px 0 24px; }
.reader-back { cursor: pointer; color: var(--rd-text); display: flex; align-items: center; transition: opacity 0.2s; }
.reader-back:hover { opacity: 0.6; }
.reader-title { font-size: 16px; font-weight: 500; color: var(--rd-text); }

.reader-article { padding: 0 0 32px; }
.article-head { margin-bottom: 32px; padding-bottom: 20px; border-bottom: 1px solid var(--rd-border); }
.article-head h1 { font-size: 28px; font-weight: 700; color: var(--rd-text); margin: 8px 0; line-height: 1.4; }
.article-tags { display: flex; gap: 6px; margin-bottom: 4px; }
.tag { font-size: 11px; padding: 2px 8px; border-radius: 2px; }
.tag.inspiration { background: rgba(217,119,6,0.1); color: #d97706; }
.tag.masterpiece { background: rgba(107,142,110,0.1); color: #6b8e6e; }
.tag.author-tag { background: rgba(194,123,123,0.1); color: #c27b7b; }
.article-meta { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: var(--rd-secondary); }
.author { display: flex; align-items: center; gap: 8px; cursor: pointer; color: var(--rd-text); }
.author:hover { opacity: 0.7; }
.meta-right { display: flex; gap: 14px; align-items: center; }
.meta-right span { display: flex; align-items: center; gap: 2px; }
.article-body { font-size: var(--reader-fontsize); line-height: 2; color: var(--rd-text); }
.article-body :deep(p) { margin-bottom: 1.5em; text-indent: 2em; }
.article-footer { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--rd-border); font-size: 13px; color: var(--rd-secondary); }
.article-footer a { color: var(--rd-text); text-decoration: underline; }

/* ── 互动 ── */
.action-bar { display: flex; gap: 8px; flex-wrap: wrap; padding: 12px 0; margin-bottom: 16px; border-top: 1px solid var(--rd-border); }
.action-bar :deep(.el-button) { color: var(--rd-secondary) !important; }
.action-bar :deep(.el-button:hover) { color: var(--rd-text) !important; }
.action-bar :deep(.el-button--primary) { color: #c23531 !important; }
.comments { padding-top: 20px; border-top: 1px solid var(--rd-border); }
.comments h3 { margin-bottom: 16px; color: var(--rd-text); }
.comment-input { margin-bottom: 20px; }
.comment-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
.comment-item { display: flex; gap: 10px; padding: 12px 0; border-bottom: 1px solid var(--rd-border); }
.comment-body { flex: 1; }
.comment-header { display: flex; justify-content: space-between; margin-bottom: 4px; }
.comment-author { font-weight: 500; font-size: 13px; color: var(--rd-text); }
.comment-time { font-size: 12px; color: var(--rd-secondary); }
.comment-content { font-size: 14px; line-height: 1.6; color: var(--rd-secondary); }
.comment-reply { font-size: 13px; color: var(--rd-secondary); background: var(--rd-bg); padding: 6px 10px; border-radius: 4px; margin-top: 6px; }
.reply-author { color: #c23531; font-weight: 500; }

/* ── AI 侧边栏 ── */
.ai-panel {
  position: fixed; top: 64px; right: -400px; bottom: 0; z-index: 1500;
  width: 380px; background: #fafaf8; border-left: 1px solid var(--rd-border);
  display: flex; flex-direction: column; transition: right 0.25s;
}
.ai-panel.open { right: 0; }
.ai-panel-head { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--rd-border); flex-shrink: 0; font-size: 15px; font-weight: 600; color: var(--rd-text); background: #fff; }
.ai-panel-logo { height: 24px; width: auto; object-fit: contain; }
.ai-panel-close { margin-left: auto; cursor: pointer; color: #555; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid #ddd; transition: all 0.15s; flex-shrink: 0; }
.ai-panel-close:hover { background: #f0f0f0; border-color: #bbb; color: #222; }
.ai-panel-msgs { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.ai-panel-input { display: flex; gap: 8px; padding: 10px 14px; border-top: 1px solid var(--rd-border); flex-shrink: 0; background: #fff; }
.ai-panel-input .el-input { flex: 1; }

/* ── 聊天气泡 ── */
.chat-msg { max-width: 90%; }
.chat-msg.user { align-self: flex-end; }
.chat-msg.user .msg-content { background: #ede9fe; border-radius: 16px 16px 4px 16px; color: #4c1d95; padding: 12px 16px; font-size: 15px; line-height: 1.7; }
.chat-msg.assistant .msg-content { background: #fff; border-radius: 16px 16px 16px 4px; color: #333; padding: 12px 16px; font-size: 15px; line-height: 1.8; white-space: pre-wrap; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
.chat-msg.assistant .msg-content :deep(b) { color: #1a1a1a; font-weight: 600; }
.msg-content.typing { color: #999; font-style: italic; }

/* ── 划句弹窗 ── */
.sentence-popup { position: fixed; z-index: 3000; background: var(--rd-card); border: 1px solid var(--rd-border); border-radius: 8px; padding: 8px 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.12); display: flex; align-items: center; gap: 8px; font-size: 13px; max-width: 420px; }
.sentence-popup.expanded { flex-direction: column; align-items: stretch; padding: 0; width: 360px; max-height: 400px; overflow: hidden; }
.sp-text { color: var(--rd-secondary); max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sp-chat-head { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-bottom: 1px solid var(--rd-border); }
.sp-chat-title { font-size: 13px; font-weight: 600; color: var(--rd-text); }
.sp-chat-close { cursor: pointer; color: var(--rd-secondary); font-size: 14px; }
.sp-chat-body { padding: 10px 14px; display: flex; flex-direction: column; gap: 8px; overflow: hidden; flex: 1; }
.sp-sel-text { font-size: 12px; color: #c23531; background: rgba(167,139,250,0.06); padding: 6px 8px; border-radius: 4px; line-height: 1.5; }
.sp-chat-msgs { display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow-y: auto; }
.sp-chat-input { display: flex; gap: 4px; }

@media (max-width: 768px) {
  .reader-main { padding: 16px 20px 60px; margin-right: 0 !important; }
  .reader-toolbar { right: 8px; }
  .ai-panel.open { width: 100vw; right: 0; }
}
</style>
