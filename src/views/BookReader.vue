<template>
  <div class="reader-page" :data-theme="theme" v-loading="loading">
    <template v-if="book">
      <div class="reader-card">
        <div class="reader-head">
          <span
            class="reader-back" role="button" tabindex="0"
            @click="$router.push('/library')" @keydown.enter="$router.push('/library')"
          >
            <el-icon :size="18"><Back /></el-icon> 返回书库
          </span>
          <div class="reader-tools">
            <button class="tool" @click="changeFontSize(-2)" title="减小字号">A-</button>
            <span class="tool-val">{{ fontSize }}</span>
            <button class="tool" @click="changeFontSize(2)" title="增大字号">A+</button>
            <button class="tool" @click="toggleTheme" :title="theme === 'light' ? '夜间模式' : '日间模式'">
              <el-icon :size="16"><Moon v-if="theme === 'light'" /><Sunny v-else /></el-icon>
            </button>
            <el-button type="primary" size="small" round @click="companionVisible = true">✦ 阅读伴侣</el-button>
          </div>
        </div>

        <header class="reader-title">
          <h1>{{ book.title }}</h1>
          <p class="reader-author">{{ book.author }} · {{ book.category }}</p>
        </header>

        <div class="reader-body" :style="{ fontSize: fontSize + 'px' }">
          <p v-for="(para, i) in paragraphs" :key="i" class="reader-para">{{ para }}</p>
        </div>

        <!-- 上/下篇：按书库顺序续读，不用退回书库重新找 -->
        <nav v-if="neighbors.prev || neighbors.next" class="reader-nav">
          <span
            v-if="neighbors.prev" class="nav-link" role="button" tabindex="0"
            @click="router.push('/library/' + neighbors.prev.id)"
            @keydown.enter="router.push('/library/' + neighbors.prev.id)"
          >← 上一篇《{{ neighbors.prev.title }}》</span>
          <span v-else class="nav-link nav-placeholder" />
          <span
            v-if="neighbors.next" class="nav-link next" role="button" tabindex="0"
            @click="router.push('/library/' + neighbors.next.id)"
            @keydown.enter="router.push('/library/' + neighbors.next.id)"
          >下一篇《{{ neighbors.next.title }}》→</span>
        </nav>
      </div>

      <!-- 阅读伴侣：对话式导读（chatStream 流式） -->
      <el-drawer v-model="companionVisible" title="✦ 阅读伴侣" size="400px">
        <div class="companion-box">
          <div class="companion-msgs" ref="msgBox">
            <div v-if="!messages.length && !streaming" class="empty-hint">
              问问教练这段文字的写作背景、技法或赏析角度
            </div>
            <div v-for="(m, i) in messages" :key="i" class="c-msg" :class="{ me: m.role === 'user' }">
              {{ m.content }}
            </div>
            <div v-if="streaming" class="c-msg">{{ streaming }}</div>
          </div>
          <div class="companion-input">
            <el-input v-model="question" placeholder="想问点什么…" :disabled="asking" @keydown.enter="ask" />
            <el-button type="primary" :loading="asking" @click="ask">发送</el-button>
          </div>
        </div>
      </el-drawer>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch, onBeforeUnmount, onDeactivated } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getBookDetail, getBookList, type BookDetail } from '@/api/book'
import { guideChatCompanion } from '@/api/ai'
import { Back, Moon, Sunny } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
/** 同一路由只换参数时组件会被复用（不会重新 mount），必须监听 id 变化重新拉取，否则一直停留在第一篇 */
const bookId = computed(() => Number(route.params.id))
const book = ref<BookDetail | null>(null)
const loading = ref(false)
/** 书库中的上/下一篇（读完一篇可直接续读，不用退回书库再找） */
const neighbors = ref<{ prev?: { id: number; title: string }; next?: { id: number; title: string } }>({})

/** 阅读进度本地记忆：按书 id 分别存滚动位置，退出后回来能接着读 */
function scrollKey(id: number) {
  return `reader-scroll-${id}`
}
let lastId = 0
function saveScroll(id: number) {
  if (id <= 0) return
  const top = Math.round(window.scrollY)
  localStorage.setItem(scrollKey(id), String(top))
  // 首页「继续阅读」用：最近在读的书 + 粗略进度（按可滚动高度估算）
  const b: BookDetail | null = book.value
  if (!b || b.id !== id) return
  const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  const percent = Math.min(99, Math.max(1, Math.round((top / scrollable) * 100)))
  localStorage.setItem('reader-last', JSON.stringify({
    id, title: b.title, author: b.author, percent, at: Date.now(),
  }))
}

const paragraphs = computed(() => (book.value?.content || '').split('\n\n').filter(p => p.trim()))

// ── 阅读设置：与作品阅读页共用同一份本地偏好 ──
const theme = ref(localStorage.getItem('reader-theme') || 'light')
const fontSize = ref(Number(localStorage.getItem('reader-fontsize')) || 18)
function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  localStorage.setItem('reader-theme', theme.value)
}
function changeFontSize(delta: number) {
  fontSize.value = Math.max(12, Math.min(28, fontSize.value + delta))
  localStorage.setItem('reader-fontsize', String(fontSize.value))
}

const companionVisible = ref(false)
const messages = ref<{ role: string; content: string }[]>([])
const question = ref('')
const asking = ref(false)
const streaming = ref('')
const msgBox = ref<HTMLElement>()

async function ask() {
  const q = question.value.trim()
  if (!q || asking.value) return
  question.value = ''
  messages.value.push({ role: 'user', content: q })
  asking.value = true
  streaming.value = ''
  await nextTick(scrollBottom)
  try {
    const r = await guideChatCompanion({
      title: book.value?.title || '',
      author: book.value?.author || '',
      isClassic: true,
      workContent: book.value?.content || '',
      message: q,
      history: messages.value.slice(0, -1),
    })
    messages.value.push({ role: 'assistant', content: r.data?.reply || '(无回复)' })
  } catch {
    messages.value.push({ role: 'assistant', content: '(对话失败，请重试)' })
  } finally {
    asking.value = false
    streaming.value = ''
    await nextTick(scrollBottom)
  }
}

function scrollBottom() {
  if (msgBox.value) msgBox.value.scrollTop = msgBox.value.scrollHeight
}

async function loadBook() {
  const id = bookId.value
  // 离开阅读页时路由参数已不存在（Number(undefined)=NaN），必须直接跳过，
  // 否则会请求 /api/book/NaN 并把后端 500「系统繁忙」弹给用户
  if (!Number.isFinite(id) || id <= 0) return
  // 切篇前先把上一篇的阅读位置存下来
  if (lastId) saveScroll(lastId)
  lastId = id
  loading.value = true
  // 换书时清空阅读伴侣对话，避免上一篇的问答带到新一篇
  messages.value = []
  try {
    const r = await getBookDetail(id)
    book.value = r.data
    await nextTick()
    // 恢复本篇上次读到的位置（首次阅读回到顶部）
    const saved = Number(localStorage.getItem(scrollKey(id)) || 0)
    window.scrollTo({ top: saved > 0 ? saved : 0 })
  } finally {
    loading.value = false
  }
  loadNeighbors(id)
}

/** 取书库列表算上/下篇；失败不影响阅读，只是不显示导航 */
async function loadNeighbors(id: number) {
  try {
    const r = await getBookList({ page: 1, size: 50 })
    const list = r.data.records
    const i = list.findIndex((b) => b.id === id)
    neighbors.value = {
      prev: i > 0 ? { id: list[i - 1].id, title: list[i - 1].title } : undefined,
      next: i >= 0 && i < list.length - 1 ? { id: list[i + 1].id, title: list[i + 1].title } : undefined,
    }
  } catch {
    neighbors.value = {}
  }
}

watch(bookId, loadBook, { immediate: true })
// 列表页被 keep-alive 缓存，离开时不会触发 onBeforeUnmount，必须再挂 onDeactivated 才能存下进度
onBeforeUnmount(() => saveScroll(lastId))
onDeactivated(() => saveScroll(lastId))
</script>

<style scoped>
.reader-page {
  --rd-bg: var(--bg-page);
  --rd-card: var(--bg-card);
  --rd-text: var(--text-primary);
  --rd-secondary: var(--text-secondary);
  --rd-border: var(--border-color);
  min-height: calc(100vh - var(--topbar-h));
  background: var(--rd-bg);
  padding: 32px 20px 72px;
  transition: background 0.3s;
}
.reader-page[data-theme="dark"] {
  --rd-bg: #1c1b19;
  --rd-card: #24221f;
  --rd-text: #d8d4cb;
  --rd-secondary: #8d887d;
  --rd-border: #38352f;
}

.reader-card {
  max-width: 780px;
  margin: 0 auto;
  background: var(--rd-card);
  border: 1px solid var(--rd-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px 48px 56px;
  transition: background 0.3s, border-color 0.3s;
}

.reader-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding-bottom: 16px; border-bottom: 1px solid var(--rd-border);
}
.reader-back {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: var(--fs-sm); color: var(--rd-secondary); cursor: pointer;
}
.reader-back:hover { color: var(--accent); }
.reader-tools { display: flex; align-items: center; gap: 6px; }
.tool {
  height: 28px; min-width: 28px; padding: 0 6px;
  display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--rd-border); border-radius: var(--radius-sm);
  background: transparent; color: var(--rd-secondary);
  font-size: var(--fs-xs); cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.tool:hover { border-color: var(--accent); color: var(--accent); }
.tool-val { font-size: var(--fs-xs); color: var(--rd-secondary); min-width: 22px; text-align: center; }

.reader-title { text-align: center; margin: 36px 0 32px; }
.reader-title h1 {
  font-family: var(--font-serif);
  font-size: 30px; font-weight: 600; color: var(--rd-text);
  margin: 0 0 10px; line-height: 1.4;
}
.reader-author { margin: 0; font-size: var(--fs-sm); color: var(--rd-secondary); }

.reader-body {
  font-family: var(--font-serif);
  line-height: 2;
  color: var(--rd-text);
}
.reader-para { text-indent: 2em; margin: 0 0 1.2em; }

/* 上/下篇导航 */
.reader-nav {
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  margin-top: 36px; padding-top: 18px; border-top: 1px solid var(--rd-border);
}
.nav-link {
  font-size: var(--fs-sm); color: var(--rd-secondary); cursor: pointer;
  transition: color 0.15s; border-radius: var(--radius-xs);
}
.nav-link:hover { color: var(--accent); }
.nav-link.next { text-align: right; }
.nav-placeholder { flex: 1; }
/* 键盘可达性：可点击元素聚焦时给出可见轮廓 */
.reader-back:focus-visible, .nav-link:focus-visible, .tool:focus-visible {
  outline: 2px solid var(--accent); outline-offset: 3px;
}

/* ── 阅读伴侣 ── */
.companion-box { display: flex; flex-direction: column; height: 100%; }
.companion-msgs { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; }
.c-msg {
  max-width: 88%;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: var(--fs-base);
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}
.c-msg.me {
  align-self: flex-end;
  background: var(--accent);
  color: var(--text-inverse);
  border-bottom-right-radius: var(--radius-xs);
}
.c-msg:not(.me) { border-bottom-left-radius: var(--radius-xs); }
.companion-input { display: flex; gap: 8px; padding-top: 12px; border-top: 1px solid var(--border-color); }

@media (max-width: 768px) {
  .reader-page { padding: 16px 12px 56px; }
  .reader-card { padding: 16px 20px 40px; border-radius: var(--radius-md); }
  .reader-title { margin: 24px 0 20px; }
  .reader-title h1 { font-size: 24px; }
}
</style>
