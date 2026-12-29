<template>
  <div class="reader-page" v-loading="loading">
    <template v-if="book">
      <div class="reader-head">
        <el-button text @click="$router.push('/library')">← 返回书库</el-button>
        <div class="reader-meta">
          <h2>{{ book.title }}</h2>
          <span class="reader-author">{{ book.author }} · {{ book.category }}</span>
        </div>
        <el-button type="primary" plain size="small" @click="companionVisible = true">✦ 问 AI</el-button>
      </div>

      <div class="reader-body">
        <p v-for="(para, i) in paragraphs" :key="i" class="reader-para">{{ para }}</p>
      </div>

      <!-- 阅读伴侣：对话式导读（chatStream 流式） -->
      <el-drawer v-model="companionVisible" title="✦ 阅读伴侣" size="380px">
        <div class="companion-box">
          <div class="companion-msgs" ref="msgBox">
            <div v-for="(m, i) in messages" :key="i" class="c-msg" :class="{ me: m.role === 'user' }">
              {{ m.content }}
            </div>
            <div v-if="streaming" class="c-msg">{{ streaming }}</div>
            <div v-if="!messages.length && !streaming" class="empty-hint">
              问问教练这段文字的写作背景、技法或赏析角度
            </div>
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
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getBookDetail, type BookDetail } from '@/api/book'
import { guideChatCompanion } from '@/api/ai'

const route = useRoute()
const bookId = Number(route.params.id)
const book = ref<BookDetail | null>(null)
const loading = ref(false)

const paragraphs = computed(() => (book.value?.content || '').split('\n\n').filter(p => p.trim()))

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

onMounted(async () => {
  loading.value = true
  try {
    const r = await getBookDetail(bookId)
    book.value = r.data
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.reader-page { max-width: 760px; margin: 0 auto; padding: 24px 20px 60px; }
.reader-head { display: flex; align-items: center; gap: 14px; margin-bottom: 24px; }
.reader-meta { flex: 1; }
.reader-meta h2 { margin: 0 0 4px; font-size: 22px; }
.reader-author { color: var(--text-secondary, #888); font-size: 13px; }
.reader-body { line-height: 2; font-size: 16px; }
.reader-para { text-indent: 2em; margin: 0 0 18px; }
.companion-box { display: flex; flex-direction: column; height: 100%; }
.companion-msgs { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; }
.c-msg { background: var(--el-fill-color-light, #f5f7fa); padding: 10px 12px; border-radius: 10px; font-size: 14px; white-space: pre-wrap; }
.c-msg.me { background: var(--el-color-primary-light-9, #ecf5ff); align-self: flex-end; max-width: 85%; }
.companion-input { display: flex; gap: 8px; padding-top: 10px; border-top: 1px solid var(--border-color, #eee); }
.empty-hint { text-align: center; color: var(--text-secondary, #999); padding: 24px 0; font-size: 13px; }
</style>
